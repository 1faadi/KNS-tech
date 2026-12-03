import { Suspense } from "react";
import { LoginCard } from "@/components/admin/AuthCard";

const NOTICES: Record<string, string> = {
  config: "Supabase is not configured. Set the Supabase env vars to use the admin panel.",
  forbidden: "Your account does not have admin access.",
  link: "That link is invalid or expired. Request a new one.",
};

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <Suspense fallback={null}>
      <Login searchParams={searchParams} />
    </Suspense>
  );
}

async function Login({ searchParams }: { searchParams: PageProps<"/admin/login">["searchParams"] }) {
  const sp = await searchParams;
  return (
    <LoginCard
      next={typeof sp.next === "string" ? sp.next : ""}
      notice={typeof sp.e === "string" ? NOTICES[sp.e] : undefined}
    />
  );
}
