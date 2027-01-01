import { clsx } from "clsx";
import { formatPaise } from "@/lib/money";
import { formatUnitSuffix } from "@/lib/units";
import type { Unit } from "@/lib/units";

export function Price({
  paise,
  unit,
  className,
  suffixClassName,
}: {
  paise: number;
  unit?: Unit;
  className?: string;
  suffixClassName?: string;
}) {
  return (
    <span className={clsx("tabular-nums", className)}>
      {formatPaise(paise)}
      {unit && <span className={clsx("ml-0.5 text-[0.7em] font-medium text-stone-500", suffixClassName)}>/{formatUnitSuffix(unit)}</span>}
    </span>
  );
}

export function SkeletonBlock({ className }: { className?: string }) {
  return <div aria-hidden className={clsx("skeleton rounded-xl", className)} />;
}
