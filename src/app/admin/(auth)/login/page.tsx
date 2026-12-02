import { Suspense } from "react";
import { Logo } from "@/components/Logo";
import { forgotPassword, signIn } from "@/app/admin/actions";
import { AdminForm, Field, Submit } from "@/components/admin/forms";

const NOTICES: Record<string, string> = {
  config: "Supabase is not configured. Set the Supabase env vars to use the admin panel.",
  forbidden: "Your account does not have admin access.",
  link: "That link is invalid or expired. Request a new one below.",
};

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-sm p-6 space-y-5">
      <div>
        <Logo tagline className="mb-4" />
        <h1 className="text-2xl font-bold">Admin sign in</h1>
      </div>
      <Suspense>
        <LoginForms searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function LoginForms({ searchParams }: { searchParams: PageProps<"/admin/login">["searchParams"] }) {
  const sp = await searchParams;
  const e = typeof sp.e === "string" ? NOTICES[sp.e] : undefined;
  const next = typeof sp.next === "string" ? sp.next : "";
  return (
    <>
      {e && <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{e}</p>}
      <AdminForm action={signIn}>
        <input type="hidden" name="next" value={next} />
        <Field name="email" label="Email">
          <input name="email" type="email" required autoComplete="username" className="input" />
        </Field>
        <Field name="password" label="Password">
          <input name="password" type="password" required autoComplete="current-password" className="input" />
        </Field>
        <Submit className="btn-primary w-full">Sign in</Submit>
      </AdminForm>
      <details className="text-sm">
        <summary className="cursor-pointer text-brand-700">Forgot password?</summary>
        <div className="pt-3">
          <AdminForm action={forgotPassword} className="space-y-3">
            <Field name="email" label="Account email">
              <input name="email" type="email" required className="input" />
            </Field>
            <Submit className="btn-outline w-full">Send reset link</Submit>
          </AdminForm>
        </div>
      </details>
    </>
  );
}
