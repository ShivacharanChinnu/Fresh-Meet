"use client";

import { useState } from "react";
import { Briefcase, House, MapPin, Pencil, Plus, Trash } from "lucide-react";
import { deleteAddress } from "@/actions/addresses";
import { AddressForm } from "@/components/checkout/address-form";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useRunAction } from "@/hooks/use-action";

export type AddressRow = {
  id: string;
  label: "Home" | "Work" | "Other";
  fullName: string;
  phone: string;
  line1: string;
  landmark?: string;
  locality: string;
  city: string;
  pincode: string;
};

const MAX_ADDRESSES = 10;
const NEW = "new";

export function AddressManager({ addresses }: { addresses: AddressRow[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const { run, pending } = useRunAction();
  const atLimit = addresses.length >= MAX_ADDRESSES;

  const remove = (row: AddressRow) => {
    if (!window.confirm(`Remove this ${row.label.toLowerCase()} address?`)) return;
    run(() => deleteAddress(row.id), { success: "Address removed" });
  };

  return (
    <div className="space-y-4">
      {addresses.length === 0 && editing !== NEW && (
        <EmptyState
          icon={<MapPin className="h-8 w-8" aria-hidden />}
          title="No saved addresses yet"
          description="Save where you want your meat delivered. It only takes a moment."
          action={
            <Button size="lg" onClick={() => setEditing(NEW)} icon={<Plus className="h-5 w-5" aria-hidden />}>
              Add an address
            </Button>
          }
        />
      )}

      {addresses.map((row) => {
        if (editing === row.id) {
          return (
            <div key={row.id} className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-stone-200/70 sm:p-6">
              <h2 className="mb-5 text-lg font-black text-ink">Edit address</h2>
              <AddressForm
                formId={`address-${row.id}`}
                initial={{ ...row, landmark: row.landmark ?? "" }}
                submitLabel="Save changes"
                onSaved={() => setEditing(null)}
                onCancel={() => setEditing(null)}
              />
            </div>
          );
        }

        const Icon = row.label === "Work" ? Briefcase : row.label === "Other" ? MapPin : House;
        return (
          <article key={row.id} className="flex gap-4 rounded-3xl bg-white p-4 shadow-card ring-1 ring-stone-200/70 sm:p-5">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700">
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-black text-ink">{row.label}</p>
              <p className="mt-0.5 text-base leading-snug text-stone-700">
                {row.line1}
                {row.landmark ? `, ${row.landmark}` : ""}, {row.locality}, {row.city} {row.pincode}
              </p>
              <p className="mt-1 text-sm text-stone-500">
                {row.fullName} · {row.phone}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => setEditing(row.id)}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-stone-100 px-4 text-sm font-bold text-ink transition hover:bg-stone-200 disabled:opacity-50"
                >
                  <Pencil className="h-4 w-4" aria-hidden /> Edit
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => remove(row)}
                  className="inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                >
                  <Trash className="h-4 w-4" aria-hidden /> Remove
                </button>
              </div>
            </div>
          </article>
        );
      })}

      {editing === NEW ? (
        <div className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-stone-200/70 sm:p-6">
          <h2 className="mb-5 text-lg font-black text-ink">New address</h2>
          <AddressForm
            formId="address-new"
            submitLabel="Save address"
            onSaved={() => setEditing(null)}
            onCancel={() => setEditing(null)}
          />
        </div>
      ) : (
        addresses.length > 0 && (
          <Button
            variant="outline"
            size="lg"
            block
            disabled={atLimit}
            onClick={() => setEditing(NEW)}
            icon={<Plus className="h-5 w-5" aria-hidden />}
          >
            {atLimit ? `You can save up to ${MAX_ADDRESSES} addresses` : "Add another address"}
          </Button>
        )
      )}
    </div>
  );
}
