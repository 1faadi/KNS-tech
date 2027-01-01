"use client";

import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, startTransition, use, useActionState, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult, FormState } from "@/app/admin/actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const Ctx = createContext<{ state: FormState; pending: boolean }>({ state: {}, pending: false });

/** Toast a result and follow its redirect (or refresh in place). */
function useHandleResult() {
  const router = useRouter();
  return (r: ActionResult, onSuccess?: () => void) => {
    if (r.ok) {
      if (r.message) toast.success(r.message);
      onSuccess?.();
      if (r.redirectTo) router.push(r.redirectTo);
      else router.refresh();
    } else if (r.message && !r.errors) {
      toast.error(r.message);
    }
  };
}

/**
 * Form bound to a server action. Submits via onSubmit (not <form action>) so React does NOT
 * reset the fields after a validation error: admins keep what they typed. Field errors show
 * under each field; success shows a toast and follows `redirectTo` (back to the table).
 */
export function AdminForm({
  action,
  children,
  className = "space-y-4",
  onSuccess,
}: {
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  children: React.ReactNode;
  className?: string;
  onSuccess?: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const handle = useHandleResult();
  const last = useRef<FormState>(state);
  useEffect(() => {
    if (state === last.current) return;
    last.current = state;
    handle(state, onSuccess);
  }, [state, handle, onSuccess]);

  const showBanner = !state.ok && (state.errors ? Object.keys(state.errors).length > 0 : !!state.message);
  return (
    <form
      className={className}
      noValidate={false}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => formAction(fd));
      }}
    >
      {showBanner && (
        <p role="alert" className="col-span-full rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.errors ? "Please fix the fields marked below." : state.message}
        </p>
      )}
      <Ctx value={{ state, pending }}>{children}</Ctx>
    </form>
  );
}

export function Field({ name, label, hint, children }: { name: string; label: string; hint?: string; children: React.ReactNode }) {
  const error = use(Ctx).state.errors?.[name];
  // Wrapping <label> (children come from Server Components, so no cloneElement/ids here).
  // Hint + error sit outside the label so they don't leak into the field's accessible name.
  return (
    <div className={error ? "[&_.input]:border-red-500 [&_.input]:ring-2 [&_.input]:ring-red-500/15" : undefined}>
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
        {children}
      </label>
      {hint && !error && <p className="mt-1 text-xs text-slate-600">{hint}</p>}
      {error && <p role="alert" className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}

export function FieldError({ name }: { name: string }) {
  const error = use(Ctx).state.errors?.[name];
  return error ? <p role="alert" className="text-sm text-red-600">{error}</p> : null;
}

export function Submit({ children, className = "btn-primary", disabled = false }: { children: React.ReactNode; className?: string; disabled?: boolean }) {
  const { pending } = use(Ctx);
  return (
    <button type="submit" disabled={pending || disabled} className={className}>
      {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {pending ? "Saving…" : children}
    </button>
  );
}

/**
 * Password input with a show/hide (eye) toggle. `label` names the input explicitly, because the
 * eye button sits inside the field's <label> and would otherwise leak into the input's name.
 */
export function PasswordInput({ className, label, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  const [show, setShow] = useState(false);
  return (
    <span className="relative block">
      <input {...props} aria-label={label} type={show ? "text" : "password"} className={cn("input pr-11", className)} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Hide password" : "Show password"}
        aria-pressed={show}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-slate-500 hover:text-slate-800"
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </span>
  );
}

/**
 * Confirmation modal for destructive actions (shadcn AlertDialog).
 * Calls the server action, toasts the result and follows its redirect / refreshes the table.
 */
export function ConfirmAction({
  title,
  description,
  confirmLabel = "Delete",
  action,
  trigger,
  destructive = true,
}: {
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  action: () => Promise<ActionResult>;
  trigger: React.ReactNode;
  destructive?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTx] = useTransition();
  const handle = useHandleResult();
  return (
    <AlertDialog open={open} onOpenChange={(o) => !pending && setOpen(o)}>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent className="bg-white sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription className="text-slate-600">{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending} className="btn-outline h-10">Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={pending}
            className={cn("btn h-10", destructive ? "bg-red-700 text-white hover:bg-red-800" : "bg-brand-700 text-white hover:bg-brand-800")}
            onClick={(e) => {
              e.preventDefault();
              startTx(async () => {
                const r = await action();
                if (r.ok) setOpen(false);
                handle(r);
              });
            }}
          >
            {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {pending ? "Working…" : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Modal wrapper for create/edit forms. The form closes itself on success. */
export function FormModal({
  title,
  description,
  trigger,
  children,
  wide = false,
}: {
  title: string;
  description?: string;
  trigger: React.ReactNode;
  children: (close: () => void) => React.ReactNode;
  wide?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className={cn("max-h-[calc(100dvh-2rem)] overflow-y-auto bg-white p-5 sm:p-6", wide ? "sm:max-w-2xl" : "sm:max-w-md")}>
        <DialogHeader className="pr-8 text-left">
          <DialogTitle className="text-lg font-semibold text-slate-900">{title}</DialogTitle>
          {description ? <DialogDescription className="text-slate-600">{description}</DialogDescription> : <DialogDescription className="sr-only">{title}</DialogDescription>}
        </DialogHeader>
        {open && children(() => setOpen(false))}
      </DialogContent>
    </Dialog>
  );
}
