import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { isUnit } from "@/lib/units";
import { PageHeader } from "@/components/admin/admin-ui";
import { StoreForm, type StoreFormValues } from "@/components/admin/store-form";
import { ServiceAreas } from "@/components/admin/service-areas";
import { InventoryTable, type InventoryRow } from "@/components/admin/inventory-table";
import { fromBaseQuantity } from "@/lib/units";

export const metadata: Metadata = {
  title: "Manage store",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

export default async function StoreDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;

  const store = await db.store.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      phone: true,
      addressLine: true,
      locality: true,
      city: true,
      pincode: true,
      opensAt: true,
      closesAt: true,
      prepMinutes: true,
      travelMinutes: true,
      slotMinutes: true,
      slotCapacity: true,
      minOrderPaise: true,
      deliveryFeePaise: true,
      freeDeliveryAbovePaise: true,
      isActive: true,
      isAcceptingOrders: true,
      areas: {
        orderBy: { pincode: "asc" },
        select: { id: true, pincode: true, locality: true, extraMinutes: true, deliveryFeePaise: true, isActive: true },
      },
    },
  });
  if (!store) notFound();

  const [products, stock] = await Promise.all([
    db.product.findMany({
      orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        unit: true,
        isActive: true,
        category: { select: { name: true, parent: { select: { name: true } } } },
      },
    }),
    db.storeProduct.findMany({
      where: { storeId: id },
      select: { productId: true, isAvailable: true, stockQty: true },
    }),
  ]);
  const stockByProduct = new Map(stock.map((row) => [row.productId, row]));

  const inventoryRows: InventoryRow[] = products.map((product) => {
    const unit = isUnit(product.unit) ? product.unit : "KG";
    const row = stockByProduct.get(product.id);
    return {
      productId: product.id,
      name: product.name,
      groupName: product.category.name,
      speciesName: product.category.parent?.name ?? product.category.name,
      unit,
      isActive: product.isActive,
      isAvailable: row?.isAvailable ?? false,
      stockDisplay: row?.stockQty === null || row?.stockQty === undefined ? "" : String(fromBaseQuantity(unit, row.stockQty)),
    };
  });

  const initial: StoreFormValues = {
    name: store.name,
    phone: store.phone,
    addressLine: store.addressLine,
    locality: store.locality,
    city: store.city,
    pincode: store.pincode,
    opensAt: store.opensAt,
    closesAt: store.closesAt,
    prepMinutes: String(store.prepMinutes),
    travelMinutes: String(store.travelMinutes),
    slotMinutes: String(store.slotMinutes) as "15" | "30" | "60",
    slotCapacity: String(store.slotCapacity),
    minOrderRupees: String(store.minOrderPaise / 100),
    deliveryFeeRupees: String(store.deliveryFeePaise / 100),
    freeDeliveryAboveRupees: String(store.freeDeliveryAbovePaise / 100),
    isActive: store.isActive,
    isAcceptingOrders: store.isAcceptingOrders,
  };

  return (
    <>
      <Link href="/admin/stores" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-stone-600 hover:text-ink">
        <ChevronLeft className="h-4 w-4" aria-hidden /> All stores
      </Link>
      <PageHeader title={store.name} description="Details, delivery pincodes and what this store sells." />

      <div className="space-y-8">
        <StoreForm id={store.id} initial={initial} />
        <ServiceAreas
          storeId={store.id}
          areas={store.areas.map((area) => ({
            id: area.id,
            pincode: area.pincode,
            locality: area.locality,
            extraMinutes: area.extraMinutes,
            deliveryFeeRupees: area.deliveryFeePaise === null ? null : area.deliveryFeePaise / 100,
            isActive: area.isActive,
          }))}
        />
        <InventoryTable storeId={store.id} rows={inventoryRows} />
      </div>
    </>
  );
}
