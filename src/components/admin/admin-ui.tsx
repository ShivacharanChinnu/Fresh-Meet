import { clsx } from "clsx";
import type { ReactNode } from "react";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-ink sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-stone-600">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  hint,
  icon,
  tone = "brand",
}: {
  label: string;
  value: string;
  hint?: string;
  icon: ReactNode;
  tone?: "brand" | "emerald" | "amber" | "sky" | "stone";
}) {
  const tones = {
    brand: "bg-brand-50 text-brand-700",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    sky: "bg-sky-50 text-sky-700",
    stone: "bg-stone-100 text-stone-700",
  };
  return (
    <div className="rounded-2xl border border-stone-200/70 bg-white p-5 shadow-card">
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold tracking-wider text-stone-500 uppercase">{label}</p>
        <span className={clsx("grid h-9 w-9 place-items-center rounded-xl", tones[tone])}>{icon}</span>
      </div>
      <p className="mt-3 text-3xl font-black tracking-tight text-ink tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
    </div>
  );
}

export function TableShell({ children, className }: { children: ReactNode; className?: string }) {
  // Containment keeps a wide table inside its own scroll area instead of widening the whole page on phones.
  return (
    <div className={clsx("contain-layout contain-paint overflow-hidden rounded-2xl border border-stone-200/70 bg-white shadow-card", className)}>
      <div className="overflow-x-auto">{children}</div>
    </div>
  );
}
