import { addAdmin, removeAdmin } from "@/app/admin/actions";
import { AdminForm, ConfirmSubmit, Field, Submit } from "@/components/admin/forms";
import { Flash, formatDate, PageHeader, tbl } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";

// Admin is per-request (session + live data): allowed to block on navigation.
export const instant = false;

export const metadata = { title: "Team" };

export default async function Team({ searchParams }: PageProps<"/admin/team">) {
  const { sb, user } = await requireAdmin();
  const [{ data: admins }, sp] = await Promise.all([
    sb.from("admins").select("user_id,email,created_at").order("created_at"),
    searchParams,
  ]);

  return (
    <>
      <PageHeader title="Team" />
      <Flash sp={sp} />
      <div className={`${tbl.wrap} mb-6`}>
        <table className={tbl.table}>
          <thead>
            <tr>
              <th className={tbl.th}>Email</th>
              <th className={tbl.th}>Added</th>
              <th className={tbl.th}><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {(admins ?? []).map((a) => (
              <tr key={a.user_id}>
                <td className={tbl.td}>{a.email} {a.user_id === user.id && <span className="text-xs text-slate-600">(you)</span>}</td>
                <td className={tbl.td}>{formatDate(a.created_at)}</td>
                <td className={tbl.td}>
                  {a.user_id !== user.id && (
                    <form action={removeAdmin}>
                      <input type="hidden" name="user_id" value={a.user_id} />
                      <ConfirmSubmit message={`Remove admin access for ${a.email}?`} className="text-sm text-red-700 hover:underline">Remove</ConfirmSubmit>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="max-w-lg rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold mb-1">Add admin</h2>
        <p className="text-sm text-slate-600 mb-4">Creates a login with this temporary password. Share it privately; they can change it under Account.</p>
        <AdminForm action={addAdmin}>
          <Field name="email" label="Email">
            <input name="email" type="email" required autoComplete="off" className="input" />
          </Field>
          <Field name="password" label="Temporary password" hint="At least 8 characters.">
            <input name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
          </Field>
          <Field name="confirm" label="Confirm password">
            <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className="input" />
          </Field>
          <Submit>Add admin</Submit>
        </AdminForm>
      </div>
    </>
  );
}
