import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/time";
import { PageHeader, TableShell } from "@/components/admin/admin-ui";

export const metadata: Metadata = {
  title: "Audit log",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  await requireAdmin();
  const entries = await db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  const actorIds = [...new Set(entries.map((entry) => entry.actorId).filter((value): value is string => Boolean(value)))];
  const actors = actorIds.length
    ? await db.user.findMany({ where: { id: { in: actorIds } }, select: { id: true, name: true, phone: true } })
    : [];
  const actorById = new Map(actors.map((actor) => [actor.id, actor]));

  return (
    <>
      <PageHeader title="Audit log" description="Every price, product, store, coupon and order change, with who made it and when. Latest 200 shown." />
      {entries.length === 0 ? (
        <p className="text-sm text-stone-600">No changes recorded yet.</p>
      ) : (
        <TableShell>
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-stone-50 text-left text-xs font-bold tracking-wider text-stone-500 uppercase">
              <tr>
                <th className="px-4 py-3">When</th>
                <th className="px-4 py-3">Who</th>
                <th className="px-4 py-3">Change</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {entries.map((entry) => {
                const actor = entry.actorId ? actorById.get(entry.actorId) : undefined;
                return (
                  <tr key={entry.id}>
                    <td className="px-4 py-3 whitespace-nowrap text-stone-600 tabular-nums">{formatDateTime(entry.createdAt)}</td>
                    <td className="px-4 py-3 text-stone-700">{actor ? (actor.name ?? actor.phone) : "System"}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{entry.summary}</p>
                      <p className="text-xs text-stone-500">{entry.action}</p>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableShell>
      )}
    </>
  );
}
