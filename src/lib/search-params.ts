export type SearchParamsInput = Record<string, string | string[] | undefined>;

export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function intParam(value: string | string[] | undefined, fallback: number, max = 10_000): number {
  const parsed = Number.parseInt(firstParam(value) ?? "", 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(parsed, max);
}

export const SORT_OPTIONS = ["popular", "price-asc", "price-desc", "name"] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];

export function sortParam(value: string | string[] | undefined): SortOption {
  const candidate = firstParam(value);
  return (SORT_OPTIONS as readonly string[]).includes(candidate ?? "") ? (candidate as SortOption) : "popular";
}

export const PAGE_SIZE = 24;
