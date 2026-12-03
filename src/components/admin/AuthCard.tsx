"use client";

import { KeyRound, Lock, Mail, UserRound } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { forgotPassword, signIn } from "@/app/admin/actions";
import { AdminForm, Field, PasswordInput, Submit } from "./forms";

const noop = () => () => {};
/** Current year, read in the browser only (prerendering may not use the clock). */
export function CopyrightYear() {
  const year = useSyncExternalStore(noop, () => new Date().getFullYear(), () => null);
  return <span>{year}</span>;
}

function Card({ icon, title, subtitle, children }: { icon: React.ReactNode; title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_20px_60px_-20px_rgba(15,23,42,0.18)] sm:p-9">
      <div className="mx-auto grid size-20 place-items-center rounded-full bg-gradient-to-b from-slate-100 to-white ring-1 ring-slate-100">
        <div className="grid size-14 place-items-center rounded-full border border-slate-200 bg-white text-slate-800 shadow-sm">{icon}</div>
      </div>
      <h1 className="mt-5 text-center text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
      <p className="mt-1 text-center text-slate-600">{subtitle}</p>
      <div className="my-6 h-px bg-slate-200" />
      {children}
    </div>
  );
}

const iconInput = "input h-11 pl-10";
const IconWrap = ({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) => (
  <span className="relative block">
    <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">{icon}</span>
    {children}
  </span>
);

export function LoginCard({ next, notice }: { next: string; notice?: string }) {
  return (
    <Card icon={<UserRound className="size-6" />} title="Login to your account" subtitle="Enter your details to login.">
      {notice && <p role="alert" className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">{notice}</p>}
      <AdminForm action={signIn} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <Field name="email" label="Email address">
          <IconWrap icon={<Mail className="size-4" />}>
            <input name="email" type="email" autoComplete="username" placeholder="you@company.com" className={iconInput} />
          </IconWrap>
        </Field>
        <Field name="password" label="Password">
          <IconWrap icon={<Lock className="size-4" />}>
            <PasswordInput label="Password" name="password" autoComplete="current-password" placeholder="••••••••" className="h-11 pl-10" />
          </IconWrap>
        </Field>
        <div className="flex justify-end">
          <Link href="/admin/forgot-password" className="text-sm font-medium text-slate-800 underline underline-offset-4 hover:text-brand-700">
            Forgot password?
          </Link>
        </div>
        <Submit className="btn h-11 w-full bg-slate-900 text-white hover:bg-brand-800 focus-visible:outline-brand-700">Login</Submit>
      </AdminForm>
    </Card>
  );
}

export function ForgotCard() {
  return (
    <Card icon={<KeyRound className="size-6" />} title="Reset your password" subtitle="We'll email you a link to set a new password.">
      <AdminForm action={forgotPassword} className="space-y-4">
        <Field name="email" label="Email address">
          <IconWrap icon={<Mail className="size-4" />}>
            <input name="email" type="email" autoComplete="username" placeholder="you@company.com" className={iconInput} />
          </IconWrap>
        </Field>
        <Submit className="btn h-11 w-full bg-slate-900 text-white hover:bg-brand-800 focus-visible:outline-brand-700">Send reset link</Submit>
      </AdminForm>
      <p className="mt-6 text-center text-sm text-slate-600">
        Remembered it?{" "}
        <Link href="/admin/login" className="font-medium text-slate-900 underline underline-offset-4 hover:text-brand-700">Back to login</Link>
      </p>
    </Card>
  );
}

