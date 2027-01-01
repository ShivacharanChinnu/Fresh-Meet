import Link from "next/link";
import { Leaf } from "lucide-react";
import { clsx } from "clsx";
import { BRAND } from "@/lib/config";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={clsx(
        "grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-400 via-brand-600 to-brand-800 text-white shadow-glow ring-2 ring-white/70 transition group-hover:scale-105",
        className,
      )}
    >
      <Leaf className="h-5 w-5" strokeWidth={2.6} aria-hidden />
    </span>
  );
}

export function Logo({ variant = "default", className }: { variant?: "default" | "light"; className?: string }) {
  const light = variant === "light";
  return (
    <Link href="/" className={clsx("group inline-flex shrink-0 items-center gap-2.5", className)} aria-label={`${BRAND.name} home`}>
      <LogoMark className="max-[379px]:hidden" />
      <span className="leading-none">
        <span className={clsx("block whitespace-nowrap text-[17px] font-black tracking-tight", light ? "text-white" : "text-ink")}>
          {BRAND.name}
        </span>
        <span className={clsx("mt-1 hidden text-[10px] font-semibold tracking-[0.16em] uppercase sm:block", light ? "text-white/60" : "text-stone-500")}>
          {BRAND.tagline}
        </span>
      </span>
    </Link>
  );
}
