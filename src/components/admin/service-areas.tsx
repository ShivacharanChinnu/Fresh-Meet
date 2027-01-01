"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { deleteServiceArea, saveServiceArea } from "@/actions/admin/operations";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Field, Input, Toggle } from "@/components/ui/field";
import { useRunAction } from "@/hooks/use-action";
import { serviceAreaInput } from "@/lib/validation";

export type AreaRow = {
  id: string;
  pincode: string;
  locality: string | null;
  extraMinutes: number;
  deliveryFeeRupees: number | null;
  isActive: boolean;
};

export function ServiceAreas({ storeId, areas }: { storeId: string; areas: AreaRow[] }) {
  const { run, pending } = useRunAction();
  const [pincode, setPincode] = useState("");
  const [locality, setLocality] = useState("");
  const [extra, setExtra] = useState("0");
  const [fee, setFee] = useState("");
  const [active, setActive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const add = () => {
    const parsed = serviceAreaInput.safeParse({
      storeId,
      pincode,
      locality: locality || undefined,
      extraMinutes: Number(extra || 0),
      deliveryFeeRupees: fee === "" ? null : Number(fee),
      isActive: active,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the details");
      return;
    }
    setError(null);
    run(() => saveServiceArea(parsed.data), {
      success: `Now delivering to ${parsed.data.pincode}`,
      onSuccess: () => {
        setPincode("");
        setLocality("");
        setExtra("0");
        setFee("");
      },
    });
  };

  return (
    <section className="space-y-5 rounded-2xl border border-stone-200/70 bg-white p-6 shadow-card">
      <div>
        <h2 className="text-lg font-bold text-ink">Delivery pincodes</h2>
        <p className="mt-1 text-sm text-stone-600">
          Customers can only order from a store that serves their pincode. Extra minutes lengthen the estimate for that area.
        </p>
      </div>

      {areas.length === 0 ? (
        <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">This store does not deliver anywhere yet. Add a pincode below.</p>
      ) : (
        <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200">
          {areas.map((area) => (
            <li key={area.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="font-bold tabular-nums text-ink">
                  {area.pincode}
                  {area.locality && <span className="ml-2 text-sm font-medium text-stone-600">{area.locality}</span>}
                </p>
                <p className="text-xs text-stone-500">
                  +{area.extraMinutes} min
                  {area.deliveryFeeRupees !== null ? ` · fee ₹${area.deliveryFeeRupees}` : " · store fee"}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {area.isActive ? <Badge tone="success" dot>Serving</Badge> : <Badge tone="neutral">Paused</Badge>}
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    if (window.confirm(`Stop delivering to ${area.pincode}?`)) run(() => deleteServiceArea(area.id), { success: "Pincode removed" });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-stone-600 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden /> Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="rounded-xl bg-stone-50 p-4">
        <p className="mb-4 text-sm font-semibold text-ink">Add or update a pincode</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Field label="Pincode" htmlFor="a-pin" required>
            <Input id="a-pin" inputMode="numeric" maxLength={6} value={pincode} onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))} />
          </Field>
          <Field label="Locality" htmlFor="a-loc">
            <Input id="a-loc" value={locality} onChange={(e) => setLocality(e.target.value)} />
          </Field>
          <Field label="Extra minutes" htmlFor="a-extra">
            <Input id="a-extra" type="number" min={0} value={extra} onChange={(e) => setExtra(e.target.value)} />
          </Field>
          <Field label="Fee override (₹)" htmlFor="a-fee" hint="Blank uses the store fee">
            <Input id="a-fee" type="number" min={0} value={fee} onChange={(e) => setFee(e.target.value)} />
          </Field>
          <div className="flex items-end">
            <Button onClick={add} pending={pending} block>
              Save pincode
            </Button>
          </div>
        </div>
        <div className="mt-4">
          <Toggle checked={active} onChange={setActive} label="Serving this pincode" description="Pause to stop orders from this pincode without deleting it." />
        </div>
        {error && (
          <p role="alert" className="mt-3 text-sm font-medium text-red-600">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
