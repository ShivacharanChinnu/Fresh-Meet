import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DeliveryCheck } from "./delivery-check";

// One photo, one title, one button, then the delivery check.
export function Hero({ pincode, etaMinutes, serviceable }: { pincode: string | null; etaMinutes: number | null; serviceable: boolean }) {
  return (
    <section className="relative isolate overflow-hidden bg-brand-900 text-white">
      <div className="absolute inset-0 -z-10">
        <Image src="/images/mutton-curry.jpg" alt="" fill priority sizes="100vw" className="object-cover opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-900 via-brand-900/75 to-brand-800/40" />
      </div>

      <div className="mx-auto max-w-7xl px-5 pt-12 pb-24 sm:px-6 sm:pt-20 sm:pb-28 lg:px-8">
        <h1 className="max-w-2xl text-4xl leading-tight font-black tracking-tight sm:text-6xl">Order fresh meat</h1>
        <p className="mt-3 text-lg text-white/90">Goat, mutton and chicken, delivered to you.</p>
        <Link
          href="/shop"
          className="mt-7 inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-white px-7 text-lg font-black text-brand-800 shadow-lift transition active:scale-[0.98] hover:bg-amber-50"
        >
          Order now <ArrowRight className="h-5 w-5" aria-hidden />
        </Link>
      </div>

      <div className="relative z-10 mx-auto -mt-12 max-w-7xl px-4 pb-2 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-xl">
          <DeliveryCheck initialPincode={pincode} serviceable={serviceable} etaMinutes={etaMinutes} />
        </div>
      </div>
    </section>
  );
}
