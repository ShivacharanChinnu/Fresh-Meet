export const UNITS = ["KG", "LITRE", "PIECE", "PACK", "DOZEN"] as const;
export type Unit = (typeof UNITS)[number];

type UnitMeta = {
  label: string;
  singular: string;
  plural: string;
  // Scaled units (kg, litre) are priced per 1000 base units and quantities are stored in g / ml.
  scaled: boolean;
  defaultMin: number;
  defaultStep: number;
  defaultMax: number;
};

export const UNIT_META: Record<Unit, UnitMeta> = {
  KG: { label: "kg", singular: "kg", plural: "kg", scaled: true, defaultMin: 250, defaultStep: 250, defaultMax: 5000 },
  LITRE: { label: "L", singular: "L", plural: "L", scaled: true, defaultMin: 250, defaultStep: 250, defaultMax: 5000 },
  PIECE: { label: "pc", singular: "piece", plural: "pieces", scaled: false, defaultMin: 1, defaultStep: 1, defaultMax: 20 },
  PACK: { label: "pack", singular: "pack", plural: "packs", scaled: false, defaultMin: 1, defaultStep: 1, defaultMax: 20 },
  DOZEN: { label: "dozen", singular: "dozen", plural: "dozen", scaled: false, defaultMin: 1, defaultStep: 1, defaultMax: 20 },
};

export const UNIT_LABELS: Record<Unit, string> = {
  KG: "Per kg",
  LITRE: "Per litre",
  PIECE: "Per piece",
  PACK: "Per pack",
  DOZEN: "Per dozen",
};

export function isUnit(value: string): value is Unit {
  return (UNITS as readonly string[]).includes(value);
}

export function isScaledUnit(unit: Unit): boolean {
  return UNIT_META[unit].scaled;
}

function trimNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/\.?0+$/, "");
}

// Quantity in base units (grams, ml or count) as a human label.
export function formatQuantity(quantity: number, unit: Unit): string {
  if (unit === "KG") return quantity >= 1000 ? `${trimNumber(quantity / 1000)} kg` : `${quantity} g`;
  if (unit === "LITRE") return quantity >= 1000 ? `${trimNumber(quantity / 1000)} L` : `${quantity} ml`;
  const meta = UNIT_META[unit];
  return `${quantity} ${quantity === 1 ? meta.singular : meta.plural}`;
}

export function formatUnitSuffix(unit: Unit): string {
  return UNIT_META[unit].label;
}

// Price for a given quantity. Scaled units are priced per 1000 base units (per kg / per litre).
export function lineTotalPaise(unitPricePaise: number, quantity: number, unit: Unit): number {
  return isScaledUnit(unit) ? Math.round((unitPricePaise * quantity) / 1000) : unitPricePaise * quantity;
}

// Admin enters kg / litres, storage uses grams / ml.
export function toBaseQuantity(unit: Unit, displayValue: number): number {
  return isScaledUnit(unit) ? Math.round(displayValue * 1000) : Math.round(displayValue);
}

export function fromBaseQuantity(unit: Unit, baseValue: number): number {
  return isScaledUnit(unit) ? Number((baseValue / 1000).toFixed(3)) : baseValue;
}
