import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/auth/session";
import { AdminNav } from "@/components/admin/admin-nav";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireAdmin();

  return (
    <div className="min-h-screen lg:pl-64">
      <AdminNav name={user.name ?? user.phone ?? user.email ?? "Admin"} />
      <div className="mx-auto max-w-6xl px-4 pt-5 pb-12 sm:px-6 lg:px-8 lg:pt-8">{children}</div>
    </div>
  );
}
