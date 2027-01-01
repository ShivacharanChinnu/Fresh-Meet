"use client";

import { useMemo, useState } from "react";
import { Check, Search } from "lucide-react";
import { clsx } from "clsx";
import { updatePrices } from "@/actions/admin/catalog";
import { Button } from "@/components/ui/button";
import { useRunAction } from "@/hooks/use-action";
import { formatPaise } from "@/lib/money";
import { formatUnitSuffix, isUnit } from "@/lib/units";

export type PriceRow = {
  id: string;
  name: string;
  unit: string;
  groupName: string;
  speciesName: string;
  priceRupees: number;
  isActive: boolean;
};

const MIN_PRICE = 1;
const MAX_PRICE = 100000;

type Draft = { changed: boolean; invalid: boolean };

function draftOf(row: PriceRow, raw: string | undefined): Draft {
  if (raw === undefined) return { changed: false, invalid: false };
  const value = Number(raw);
  const invalid = raw.trim() === "" || !Number.isFinite(value) || value < MIN_PRICE || value > MAX_PRICE;
  return { changed: !invalid && value !== row.priceRupees, invalid };
}

// Div-based rows (not a table) so every line stays readable and tappable on a phone.
export function PriceEditor({ rows }: { rows: PriceRow[] }) {
  const [query, setQuery] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const { run, pending } = useRunAction();

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((row) => `${row.name} ${row.groupName} ${row.speciesName}`.toLowerCase().includes(term));
  }, [rows, query]);

  const sections = useMemo(() => {
    const bySpecies = new Map<string, Map<string, PriceRow[]>>();
    for (const row of visible) {
      const groups = bySpecies.get(row.speciesName) ?? new Map<string, PriceRow[]>();
      const list = groups.get(row.groupName) ?? [];
      list.push(row);
      groups.set(row.groupName, list);
      bySpecies.set(row.speciesName, groups);
    }
    return [...bySpecies];
  }, [visible]);

  const { changes, invalidCount } = useMemo(() => {
    const list: Array<{ productId: string; priceRupees: number }> = [];
    let invalid = 0;
    for (const row of rows) {
      const raw = drafts[row.id];
      const state = draftOf(row, raw);
      if (state.invalid) invalid += 1;
      else if (state.changed && raw !== undefined) list.push({ productId: row.id, priceRupees: Number(raw) });
    }
    return { changes: list, invalidCount: invalid };
  }, [rows, drafts]);

  const hasPending = changes.length > 0 || invalidCount > 0;

  const save = () => {
    if (changes.length === 0 || invalidCount > 0) return;
    run(() => updatePrices({ updates: changes }), {
      success: `Saved ${changes.length} price ${changes.length === 1 ? "change" : "changes"}`,
      onSuccess: () => setDrafts({}),
    });
  };

  return (
    <div className={clsx(hasPending ? "pb-36" : "pb-6", "lg:pb-28")}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-stone-400" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search a cut, e.g. chops"
            aria-label="Search products"
            autoComplete="off"
            className="h-12 w-full rounded-2xl border border-stone-300 bg-white pr-4 pl-12 text-base text-ink shadow-sm placeholder:text-stone-400 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
          />
        </div>
        <p className="text-sm font-medium text-stone-600 tabular-nums">
          Showing {visible.length} of {rows.length} items
        </p>
      </div>

      {sections.length === 0 && (
        <p className="mt-10 text-center text-base text-stone-500">No items match &ldquo;{query}&rdquo;.</p>
      )}

      {sections.map(([species, groups]) => (
        <section key={species} className="mt-8" aria-labelledby={`species-${species}`}>
          <h2 id={`species-${species}`} className="text-xl font-black tracking-tight text-ink">
            {species}
          </h2>
          <div className="mt-3 space-y-4">
            {[...groups].map(([group, items]) => (
              <div key={group} className="overflow-hidden rounded-2xl border border-stone-200/70 bg-white shadow-card">
                <p className="border-b border-stone-100 bg-stone-50 px-4 py-2.5 text-xs font-black tracking-wider text-stone-500 uppercase">
                  {group}
                </p>
                <ul className="divide-y divide-stone-100">
                  {items.map((row) => (
                    <PriceLine
                      key={row.id}
                      row={row}
                      raw={drafts[row.id]}
                      onChange={(value) => setDrafts((current) => ({ ...current, [row.id]: value }))}
                    />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      ))}

      {hasPending && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 px-4 py-3 shadow-lift backdrop-blur lg:left-64">
          <div className="mx-auto flex max-w-3xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-bold text-ink" role="status">
              {invalidCount > 0
                ? `Fix ${invalidCount} ${invalidCount === 1 ? "price" : "prices"} (₹1 to ₹${MAX_PRICE.toLocaleString("en-IN")}) to save`
                : `${changes.length} ${changes.length === 1 ? "price" : "prices"} ready to save`}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setDrafts({})} disabled={pending} className="flex-1 sm:flex-none">
                Discard
              </Button>
              <Button
                onClick={save}
                pending={pending}
                disabled={invalidCount > 0 || changes.length === 0}
                icon={<Check className="h-5 w-5" aria-hidden />}
                className="flex-1 sm:flex-none"
              >
                Save prices
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PriceLine({ row, raw, onChange }: { row: PriceRow; raw: string | undefined; onChange: (value: string) => void }) {
  const state = draftOf(row, raw);
  const suffix = formatUnitSuffix(isUnit(row.unit) ? row.unit : "KG");
  const shown = raw ?? String(row.priceRupees);

  return (
    <li
      className={clsx(
        "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 transition sm:grid-cols-[minmax(0,1fr)_7rem_9rem] sm:gap-4",
        state.changed && "bg-brand-50/60",
        state.invalid && "bg-red-50/70",
      )}
    >
      <div className="min-w-0">
        <p className="truncate font-bold text-ink">{row.name}</p>
        <p className="text-xs text-stone-500">
          per {suffix}
          {!row.isActive && (
            <span className="ml-2 rounded-full bg-stone-200 px-2 py-0.5 font-bold text-stone-700">Hidden from shop</span>
          )}
        </p>
      </div>
      <p className="hidden text-sm text-stone-500 tabular-nums sm:block">Now {formatPaise(Math.round(row.priceRupees * 100))}</p>
      <label className="relative block w-32 sm:w-full">
        <span className="sr-only">
          New price per {suffix} for {row.name}
        </span>
        <span aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-base font-bold text-stone-500">
          ₹
        </span>
        <input
          type="number"
          inputMode="decimal"
          step="0.5"
          min={MIN_PRICE}
          max={MAX_PRICE}
          value={shown}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={state.invalid || undefined}
          className="h-12 w-full rounded-xl border border-stone-300 bg-white pr-3 pl-8 text-right text-lg font-black text-ink tabular-nums focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100 aria-[invalid=true]:border-red-400"
        />
      </label>
    </li>
  );
}
