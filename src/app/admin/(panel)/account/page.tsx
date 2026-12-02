import { changePassword } from "@/app/admin/actions";
import { AdminForm, Field, Submit } from "@/components/admin/forms";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";

// Admin is per-request (session + live data): allowed to block on navigation.
export const instant = false;

export const metadata = { title: "Account" };

export default async function Account() {
  const { user } = await requireAdmin();
  return (
    <>
      <PageHeader title="Account" />
      <div className="max-w-lg rounded-xl border border-slate-200 bg-white p-5">
        <p className="mb-4 text-sm text-slate-600">Signed in as <strong>{user.email}</strong></p>
        <h2 className="font-semibold mb-3">Change password</h2>
        <AdminForm action={changePassword}>
          <Field name="password" label="New password" hint="At least 8 characters.">
            <input name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
          </Field>
          <Field name="confirm" label="Confirm new password">
            <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className="input" />
          </Field>
          <Submit>Update password</Submit>
        </AdminForm>
      </div>
    </>
  );
}
