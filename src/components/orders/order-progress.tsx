import { Ban, BadgeCheck, ChefHat, ClipboardCheck, PackageCheck, Truck, type LucideIcon } from "lucide-react";
import { clsx } from "clsx";
import { type OrderStatus, progressIndex } from "@/lib/order-status";

type ProgressStep = { status: Exclude<OrderStatus, "CANCELLED">; label: string; icon: LucideIcon };

const STEPS: ProgressStep[] = [
  { status: "PLACED", label: "Placed", icon: ClipboardCheck },
  { status: "CONFIRMED", label: "Confirmed", icon: BadgeCheck },
  { status: "PREPARING", label: "Cutting fresh", icon: ChefHat },
  { status: "OUT_FOR_DELIVERY", label: "On the way", icon: Truck },
  { status: "DELIVERED", label: "Delivered", icon: PackageCheck },
];

// Vertical on phones, horizontal from small screens up. Done steps are filled, the current one is ringed.
export function OrderProgress({ status }: { status: OrderStatus }) {
  if (status === "CANCELLED") {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-red-50 p-4 text-red-800 ring-1 ring-red-200">
        <Ban className="h-6 w-6 shrink-0" aria-hidden />
        <p className="text-base font-bold">This order was cancelled.</p>
      </div>
    );
  }

  const current = progressIndex(status);

  return (
    <ol aria-label="Order progress" className="flex flex-col sm:flex-row">
      {STEPS.map((step, index) => {
        const done = index < current || (index === current && step.status === "DELIVERED");
        const active = index === current && step.status !== "DELIVERED";
        const isLast = index === STEPS.length - 1;
        const Icon = step.icon;

        return (
          <li
            key={step.status}
            aria-current={index === current ? "step" : undefined}
            className="relative flex gap-4 pb-7 last:pb-0 sm:flex-1 sm:flex-col sm:items-center sm:pb-0 sm:text-center"
          >
            {!isLast && (
              <span
                aria-hidden
                className={clsx(
                  "absolute left-5 top-11 h-[calc(100%-2.75rem)] w-0.5 sm:top-5 sm:left-[calc(50%+1.5rem)] sm:h-0.5 sm:w-[calc(100%-3rem)]",
                  index < current ? "bg-brand-500" : "bg-stone-200",
                )}
              />
            )}
            <span
              className={clsx(
                "relative grid h-10 w-10 shrink-0 place-items-center rounded-2xl transition",
                done && "bg-brand-600 text-white shadow-glow",
                active && "bg-brand-600 text-white shadow-glow ring-4 ring-brand-200",
                !done && !active && "bg-stone-200 text-stone-500",
              )}
            >
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <span className="pt-1.5 sm:pt-3">
              <span className={clsx("block text-base font-bold", done || active ? "text-ink" : "text-stone-400")}>{step.label}</span>
              {active && <span className="block text-sm font-semibold text-brand-700">Happening now</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
