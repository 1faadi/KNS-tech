import { UserMinus } from "lucide-react";
import { removeAdmin } from "@/app/admin/actions";
import { ConfirmAction } from "@/components/admin/forms";
import { AddAdminModal } from "@/components/admin/TaxonomyForms";
import { formatDate, PageHeader, tbl } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";

// Admin is per-request (session + live data): allowed to block on navigation.
export const instant = false;

export const metadata = { title: "Team" };

export default async function Team() {
  const { sb, user } = await requireAdmin();
  const { data: admins } = await sb.from("admins").select("user_id,email,created_at").order("created_at");

  return (
    <>
      <PageHeader title="Team">
        <AddAdminModal />
      </PageHeader>
      <div className={tbl.wrap}>
        <table className={tbl.table}>
          <thead>
            <tr>
              <th className={tbl.th}>Email</th>
              <th className={tbl.th}>Added</th>
              <th className={`${tbl.th} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {(admins ?? []).map((a) => (
              <tr key={a.user_id} className="hover:bg-slate-50/60">
                <td className={tbl.td}>
                  <span className="font-medium text-slate-900">{a.email}</span>
                  {a.user_id === user.id && <span className="ml-2 rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-800">You</span>}
                </td>
                <td className={`${tbl.td} text-slate-600`}>{formatDate(a.created_at)}</td>
                <td className={`${tbl.td} text-right`}>
                  {a.user_id !== user.id && (
                    <ConfirmAction
                      title="Remove admin access?"
                      description={<><strong>{a.email}</strong> will no longer be able to sign in to the admin panel.</>}
                      confirmLabel="Remove"
                      action={removeAdmin.bind(null, a.user_id)}
                      trigger={
                        <button type="button" aria-label={`Remove ${a.email}`} title="Remove" className="inline-grid size-8 place-items-center rounded-lg text-slate-600 hover:bg-red-50 hover:text-red-700">
                          <UserMinus className="size-4" />
                        </button>
                      }
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
