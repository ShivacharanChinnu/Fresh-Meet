// Colour families used by categories. Class names are written out in full so Tailwind can detect them.
export const ACCENTS = {
  amber: {
    gradient: "from-amber-400 via-orange-500 to-orange-700",
    soft: "bg-amber-50 text-amber-800 ring-amber-200",
    solid: "bg-amber-500",
  },
  rose: {
    gradient: "from-rose-500 via-red-600 to-red-800",
    soft: "bg-rose-50 text-rose-800 ring-rose-200",
    solid: "bg-rose-600",
  },
  orange: {
    gradient: "from-orange-400 via-orange-500 to-red-500",
    soft: "bg-orange-50 text-orange-800 ring-orange-200",
    solid: "bg-orange-500",
  },
  sky: {
    gradient: "from-sky-400 via-sky-500 to-blue-700",
    soft: "bg-sky-50 text-sky-800 ring-sky-200",
    solid: "bg-sky-500",
  },
  emerald: {
    gradient: "from-emerald-400 via-emerald-600 to-teal-800",
    soft: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    solid: "bg-emerald-600",
  },
  stone: {
    gradient: "from-stone-500 via-stone-700 to-stone-900",
    soft: "bg-stone-100 text-stone-800 ring-stone-200",
    solid: "bg-stone-700",
  },
} as const;

export type AccentKey = keyof typeof ACCENTS;
export type AccentStyle = (typeof ACCENTS)[AccentKey];

export function accentOf(value: string | null | undefined): AccentStyle {
  return value && value in ACCENTS ? ACCENTS[value as AccentKey] : ACCENTS.rose;
}
