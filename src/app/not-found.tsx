import Link from "next/link";
import { Beef } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-6 py-16 text-center">
      <span className="grid h-20 w-20 place-items-center rounded-3xl bg-brand-50 text-brand-600">
        <Beef className="h-10 w-10" aria-hidden />
      </span>
      <p className="mt-6 text-sm font-bold tracking-[0.2em] text-brand-600 uppercase">404</p>
      <h1 className="mt-2 text-3xl font-black tracking-tight text-ink">We could not find that page</h1>
      <p className="mt-3 text-stone-600">It may have moved, or the cut may no longer be on the menu.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className={buttonClasses({ size: "lg" })}>
          Back to home
        </Link>
        <Link href="/shop" className={buttonClasses({ size: "lg", variant: "outline" })}>
          Browse the menu
        </Link>
      </div>
    </div>
  );
}
