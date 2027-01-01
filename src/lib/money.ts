import { CURRENCY } from "./config";

const wholeFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: CURRENCY,
  maximumFractionDigits: 0,
});

const decimalFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: CURRENCY,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// All money in the database is integer paise. Display rounds nothing, it only chooses the format.
export function formatPaise(paise: number): string {
  return paise % 100 === 0 ? wholeFormatter.format(paise / 100) : decimalFormatter.format(paise / 100);
}

export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

export function paiseToRupees(paise: number): number {
  return Number((paise / 100).toFixed(2));
}
