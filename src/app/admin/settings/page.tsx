import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/session";
import { getSettings } from "@/lib/settings";
import { PageHeader } from "@/components/admin/admin-ui";
import { SettingsForm } from "@/components/admin/settings-form";

export const metadata: Metadata = {
  title: "Settings",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requireAdmin();
  const settings = await getSettings();
  return (
    <>
      <PageHeader title="Settings" description="Site-wide switches, the announcement bar and payment options." />
      <SettingsForm initial={{ announcement: settings.announcement, orderingEnabled: settings.orderingEnabled, upiId: settings.upiId }} />
    </>
  );
}
