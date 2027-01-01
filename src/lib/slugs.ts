// Returns `base`, or `base-2`, `base-3`... whichever is free.
export async function findFreeSlug(base: string, isTaken: (slug: string) => Promise<boolean>): Promise<string> {
  const root = base || "item";
  if (!(await isTaken(root))) return root;
  for (let suffix = 2; suffix < 100; suffix++) {
    const candidate = `${root}-${suffix}`;
    if (!(await isTaken(candidate))) return candidate;
  }
  return `${root}-${Date.now().toString(36)}`;
}

export function normalizeTags(raw: string | undefined): string {
  if (!raw) return "";
  const tags = raw
    .split(",")
    .map((tag) => tag.trim().toLowerCase().replace(/\s+/g, "-"))
    .filter(Boolean);
  return [...new Set(tags)].slice(0, 10).join(",");
}
