import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Plus, Store as StoreIcon } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/admin/admin-ui";
import { StoreAcceptingToggle } from "@/components/admin/store-accepting-toggle";

export const metadata: Metadata = {
  title: "Stores",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

export default async function AdminStoresPage() {
  await requireAdmin();
  const stores = await db.store.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      addressLine: true,
      locality: true,
      city: true,
      pincode: true,
      opensAt: true,
      closesAt: true,
      isActive: true,
      isAcceptingOrders: true,
      _count: { select: { areas: true, storeProducts: true } },
    },
  });

  return (
    <>
      <PageHeader
        title="Stores & stock"
        description="Each store has its own hours, delivery pincodes, availability and stock."
        actions={
          <Link href="/admin/stores/new" className={buttonClasses({})}>
            <Plus className="h-4 w-4" aria-hidden /> Add store
          </Link>
        }
      />

      {stores.length === 0 ? (
        <Card className="text-center">
          <p className="font-semibold text-ink">No stores yet</p>
          <p className="mt-1 text-sm text-stone-600">Add your first store to start taking orders.</p>
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {stores.map((store) => (
            <Card key={store.id} className="flex flex-col gap-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                    <StoreIcon className="h-5 w-5" aria-hidden />
                  </span>
                  <div>
                    <h2 className="font-bold text-ink">{store.name}</h2>
                    <p className="mt-0.5 flex items-center gap-1.5 text-sm text-stone-600">
                      <MapPin className="h-3.5 w-3.5" aria-hidden /> {store.addressLine}, {store.locality}, {store.city} {store.pincode}
                    </p>
                  </div>
                </div>
                {store.isActive ? <Badge tone="success" dot>Active</Badge> : <Badge tone="neutral">Inactive</Badge>}
              </div>
              <dl className="grid grid-cols-3 gap-3 text-sm">
                <Stat label="Hours" value={`${store.opensAt}–${store.closesAt}`} />
                <Stat label="Pincodes" value={String(store._count.areas)} />
                <Stat label="Items" value={String(store._count.storeProducts)} />
              </dl>
              <StoreAcceptingToggle storeId={store.id} checked={store.isAcceptingOrders} />
              <Link href={`/admin/stores/${store.id}`} className="text-sm font-semibold text-brand-700 hover:text-brand-800">
                Manage pincodes, stock and settings →
              </Link>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-stone-50 p-3">
      <dt className="text-[11px] font-bold tracking-wider text-stone-500 uppercase">{label}</dt>
      <dd className="mt-0.5 font-bold text-ink tabular-nums">{value}</dd>
    </div>
  );
}
