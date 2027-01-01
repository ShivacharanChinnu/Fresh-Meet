import { db } from "./db";
import type { GroupOption } from "./product-defaults";

// Shared admin queries. Kept out of page files because Next.js only allows page-specific exports there.
export async function loadProductGroups(): Promise<GroupOption[]> {
  const groups = await db.category.findMany({
    where: { parentId: { not: null } },
    orderBy: [{ parent: { sortOrder: "asc" } }, { sortOrder: "asc" }],
    select: { id: true, name: true, parent: { select: { name: true } } },
  });
  return groups.map((group) => ({ id: group.id, label: `${group.parent?.name ?? ""} → ${group.name}` }));
}
