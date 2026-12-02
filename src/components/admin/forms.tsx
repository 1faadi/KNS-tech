"use client";

import { createContext, startTransition, use, useActionState } from "react";
import type { FormState } from "@/app/admin/actions";

const Ctx = createContext<{ state: FormState; pending: boolean }>({ state: {}, pending: false });

/**
 * Form bound to a server action. Submits via onSubmit (not <form action>) so React does NOT
 * reset the fields after a validation error: admins keep what they typed.
 */
export function AdminForm({
  action,
  children,
  className = "space-y-4",
}: {
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => formAction(fd));
      }}
    >
      {state.message && (
        <p role={state.ok ? "status" : "alert"} className={`rounded-lg px-3 py-2 text-sm ${state.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
          {state.message}
        </p>
      )}
      <Ctx value={{ state, pending }}>{children}</Ctx>
    </form>
  );
}

export function Field({
  name,
  label,
  hint,
  children,
}: {
  name: string;
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  const error = use(Ctx).state.errors?.[name];
  // Wrapping <label> (children come from Server Components, so no cloneElement/ids here).
  // Hint + error sit outside the label so they don't leak into the field's accessible name.
  // <select>s pass their own aria-label, since a wrapped select's name would include its options.
  return (
    <div>
      <label className="block">
        <span className="block text-sm font-medium text-slate-700 mb-1">{label}</span>
        {children}
      </label>
      {hint && !error && <p className="text-xs text-slate-600 mt-1">{hint}</p>}
      {error && <p role="alert" className="text-sm text-red-600 mt-1">{error}</p>}
    </div>
  );
}

export function FieldError({ name }: { name: string }) {
  const error = use(Ctx).state.errors?.[name];
  return error ? <p role="alert" className="text-sm text-red-600">{error}</p> : null;
}

export function Submit({ children, className = "btn-primary" }: { children: React.ReactNode; className?: string }) {
  const { pending } = use(Ctx);
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? "Saving…" : children}
    </button>
  );
}

/** Submit button for plain <form action={serverAction}> that asks first. */
export function ConfirmSubmit({ message, children, className = "btn-outline text-red-700" }: { message: string; children: React.ReactNode; className?: string }) {
  return (
    <button type="submit" className={className} onClick={(e) => !confirm(message) && e.preventDefault()}>
      {children}
    </button>
  );
}
