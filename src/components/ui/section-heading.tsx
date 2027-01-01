import type { ReactNode } from "react";
import { clsx } from "clsx";

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  className,
  align = "left",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  align?: "left" | "center";
}) {
  return (
    <div
      className={clsx(
        "flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between",
        align === "center" && "text-center sm:flex-col sm:items-center sm:justify-center",
        className,
      )}
    >
      <div className={clsx(align === "center" && "max-w-2xl")}>
        {eyebrow && <p className="text-xs font-bold tracking-[0.18em] text-brand-600 uppercase">{eyebrow}</p>}
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">{title}</h2>
        {description && <p className="mt-2 text-sm leading-6 text-stone-600 sm:text-base">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
