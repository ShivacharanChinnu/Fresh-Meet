import { UNIT_META, type Unit } from "./units";

// Plain (non-component) form defaults and types, shared by server pages and the client product form.

export type GroupOption = { id: string; label: string };

export type ProductFormValues = {
  name: string;
  slug: string;
  description: string;
  servingHint: string;
  imageUrl: string;
  categoryId: string;
  unit: Unit;
  priceRupees: string;
  minQty: string;
  stepQty: string;
  maxQty: string;
  tags: string;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: string;
};

export function emptyProductValues(groups: GroupOption[]): ProductFormValues {
  const unit: Unit = "KG";
  return {
    name: "",
    slug: "",
    description: "",
    servingHint: "",
    imageUrl: "",
    categoryId: groups[0]?.id ?? "",
    unit,
    priceRupees: "",
    minQty: String(UNIT_META[unit].defaultMin),
    stepQty: String(UNIT_META[unit].defaultStep),
    maxQty: String(UNIT_META[unit].defaultMax),
    tags: "",
    isFeatured: false,
    isActive: true,
    sortOrder: "0",
  };
}
