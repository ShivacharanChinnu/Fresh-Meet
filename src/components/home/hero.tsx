import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock, Leaf, Truck, Wallet } from "lucide-react";
import { BRAND } from "@/lib/config";
import { DeliveryCheck } from "./delivery-check";

// The first screen: one photo, one promise, one big button, and the pincode check right below it.
export function Hero({ pincode, etaMinutes, serviceable }: { pincode: string | null; etaMinutes: number | null; serviceable: boolean }) {
  return (
    <section className="relative isolate overflow-hidden bg-brand-900 text-white">
      <div className="absolute inset-0 -z-10">
        <Image
          src="/images/mutton-curry.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-900 via-brand-900/75 to-brand-800/40" />
      </div>

      <div className="mx-auto max-w-7xl px-5 pt-10 pb-20 sm:px-6 sm:pt-16 sm:pb-24 lg:px-8 lg:pt-24 lg:pb-28">
        <p className="animate-fade-up inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-2 text-sm font-bold ring-1 ring-white/25 backdrop-blur">
          <Leaf className="h-4 w-4 text-emerald-300" aria-hidden /> Cut fresh every morning
        </p>
        <h1 className="animate-fade-up mt-5 max-w-3xl text-[2.5rem] leading-[1.02] font-black tracking-tight text-balance sm:text-6xl lg:text-7xl">
          Fresh meat at <span className="text-amber-200">your door</span>, cut the way you like.
        </h1>
        <p className="animate-fade-up mt-4 max-w-xl text-lg leading-snug text-white/90 [animation-delay:80ms]">
          Pick your meat, choose a time, and pay when it arrives.
        </p>

        <div className="animate-fade-up mt-7 flex flex-col gap-3 [animation-delay:140ms] sm:flex-row">
          <Link
            href="/shop"
            className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-white px-7 text-lg font-black text-brand-800 shadow-lift transition active:scale-[0.98] hover:bg-amber-50"
          >
            Order now <ArrowRight className="h-5 w-5" aria-hidden />
          </Link>
          {pincode && serviceable && etaMinutes !== null && (
            <span className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-white/15 px-5 text-base font-bold ring-1 ring-white/25 backdrop-blur">
              <Clock className="h-5 w-5 text-amber-200" aria-hidden /> Reaches you in about {etaMinutes} min
            </span>
          )}
        </div>

        <ul className="mt-9 grid max-w-2xl grid-cols-3 gap-2 text-center text-xs font-bold sm:gap-3 sm:text-sm">
          {[
            { icon: Truck, text: "Free delivery above ₹600" },
            { icon: Clock, text: "Choose your time" },
            { icon: Wallet, text: "Cash or UPI" },
          ].map((item) => (
            <li key={item.text} className="flex flex-col items-center gap-2 rounded-2xl bg-white/10 px-2 py-3.5 ring-1 ring-white/15 backdrop-blur">
              <item.icon className="h-6 w-6 text-amber-200" aria-hidden />
              <span className="leading-tight">{item.text}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative z-10 mx-auto -mt-12 max-w-7xl px-4 pb-2 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-xl">
          <DeliveryCheck initialPincode={pincode} serviceable={serviceable} etaMinutes={etaMinutes} />
        </div>
      </div>
      <span className="sr-only">{BRAND.name} delivers fresh meat across the city.</span>
    </section>
  );
}
