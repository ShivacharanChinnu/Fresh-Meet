"use client";

import { useRef } from "react";
import { ArrowUpDown } from "lucide-react";

// Submits the surrounding GET form when the sort order changes. Works without JavaScript too.
export function SortSelect({ value }: { value: string }) {
  const ref = useRef<HTMLSelectElement>(null);
  return (
    <label className="relative inline-flex h-11 items-center gap-2 rounded-2xl bg-white px-3.5 ring-1 ring-stone-200 shadow-sm">
      <ArrowUpDown className="h-4 w-4 text-brand-600" aria-hidden />
      <span className="sr-only">Sort by</span>
      <select
        ref={ref}
        name="sort"
        defaultValue={value}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        className="h-full bg-transparent pr-1 text-sm font-bold text-ink focus:outline-none"
      >
        <option value="popular">Popular first</option>
        <option value="price-asc">Cheapest first</option>
        <option value="price-desc">Costliest first</option>
        <option value="name">A to Z</option>
      </select>
    </label>
  );
}
