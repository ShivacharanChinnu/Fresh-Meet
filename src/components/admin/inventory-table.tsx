"use client";

import { useMemo, useState } from "react";
import { saveInventory } from "@/actions/admin/operations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { useRunAction } from "@/hooks/use-action";
import { UNIT_META, isUnit, type Unit } from "@/lib/units";
import { cn } from "@/lib/utils";

export type InventoryRow = {
  productId: string;
  name: string;
  groupName: string;
  speciesName: string;
  unit: string;
  isActive: boolean;
  isAvailable: boolean;
  stockDisplay: string; // in kg / L / count, "" = unlimited
};

type RowState = { isAvailable: boolean; stock: string };

export function InventoryTable({ storeId, rows }: { storeId: string; rows: InventoryRow[] }) {
  const [baseline, setBaseline] = useState<Record<string, RowState>>(() =>
    Object.fromEntries(rows.map((row) => [row.productId, { isAvailable: row.isAvailable, stock: row.stockDisplay }])),
  );
  const [state, setState] = useState<Record<string, RowState>>(baseline);
  const [query, setQuery] = useState("");
  const { run, pending } = useRunAction();

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return rows.filter((row) => !term || row.name.toLowerCase().includes(term) || row.groupName.toLowerCase().includes(term));
  }, [rows, query]);

  const dirtyIds = rows.filter((row) => {
    const current = state[row.productId];
    const base = baseline[row.productId];
    return current && base && (current.isAvailable !== base.isAvailable || current.stock !== base.stock);
  });

  const patch = (productId: string, change: Partial<RowState>) => {
    setState((current) => ({ ...current, [productId]: { ...current[productId], ...change } }));
  };

  const setAllVisible = (isAvailable: boolean) => {
    setState((current) => {
      const next = { ...current };
      for (const row of visible) next[row.productId] = { ...next[row.productId], isAvailable };
      return next;
    });
  };

  const save = () => {
    const payload = rows.map((row) => {
      const current = state[row.productId];
      const parsed = current.stock.trim() === "" ? null : Number(current.stock);
      return {
        productId: row.productId,
        isAvailable: current.isAvailable,
        stockUnits: parsed === null || !Number.isFinite(parsed) ? null : parsed,
      };
    });
    if (payload.some((row) => row.stockUnits !== null && row.stockUnits < 0)) return;
    run(
      () => saveInventory({ storeId, rows: payload }),
      {
        success: "Stock and availability saved",
        onSuccess: () => setBaseline({ ...state }),
      },
    );
  };

  return (
    <section className="space-y-4 rounded-2xl border border-stone-200/70 bg-white p-6 shadow-card">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-lg font-bold text-ink">Availability and stock</h2>
          <p className="mt-1 text-sm text-stone-600">
            Leave stock empty for unlimited. Stock is in kg for weighed cuts and in pieces for counted items, and goes down with each order.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setAllVisible(true)}>Mark shown as available</Button>
          <Button variant="outline" size="sm" onClick={() => setAllVisible(false)}>Pause shown items</Button>
        </div>
      </div>

      <div>
        <label htmlFor="inv-search" className="sr-only">Filter items</label>
        <Input id="inv-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filter by name or group" className="max-w-sm" />
      </div>

      <div className="overflow-hidden rounded-xl border border-stone-200">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-sm">
            <thead className="bg-stone-50 text-left text-xs font-bold tracking-wider text-stone-500 uppercase">
              <tr>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3 text-center">Available</th>
                <th className="px-4 py-3">Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {visible.map((row) => {
                const current = state[row.productId];
                const unit: Unit = isUnit(row.unit) ? row.unit : "KG";
                const dirty = dirtyIds.some((item) => item.productId === row.productId);
                return (
                  <tr key={row.productId} className={cn(dirty && "bg-amber-50/60", !row.isActive && "opacity-60")}>
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-ink">{row.name}</p>
                      <p className="text-xs text-stone-500">
                        {row.speciesName} · {row.groupName}
                        {!row.isActive && " · hidden in catalogue"}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <input
                        type="checkbox"
                        aria-label={`${row.name} available`}
                        checked={current.isAvailable}
                        onChange={(event) => patch(row.productId, { isAvailable: event.target.checked })}
                        className="h-5 w-5 accent-brand-600"
                      />
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <label htmlFor={`stock-${row.productId}`} className="sr-only">Stock for {row.name}</label>
                        <Input
                          id={`stock-${row.productId}`}
                          type="number"
                          inputMode="decimal"
                          min={0}
                          step={unit === "KG" || unit === "LITRE" ? 0.25 : 1}
                          value={current.stock}
                          placeholder="Unlimited"
                          onChange={(event) => patch(row.productId, { stock: event.target.value })}
                          className="h-9 w-32 py-1.5"
                        />
                        <span className="text-xs text-stone-500">{unit === "KG" ? "kg" : unit === "LITRE" ? "L" : UNIT_META[unit].plural}</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {dirtyIds.length > 0 && (
        <div className="sticky bottom-24 flex items-center justify-between gap-3 rounded-xl bg-ink p-3 pl-4 text-white shadow-lift md:static md:bg-stone-900">
          <p className="text-sm"><strong>{dirtyIds.length}</strong> unsaved {dirtyIds.length === 1 ? "change" : "changes"}</p>
          <Button pending={pending} onClick={save}>Save stock</Button>
        </div>
      )}
    </section>
  );
}
