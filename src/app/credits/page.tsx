import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ExternalLink } from "lucide-react";
import { PHOTO_CREDITS } from "@/lib/photo-credits";

export const metadata: Metadata = {
  title: "Photo credits",
  description: "Who took the photos used on this site.",
};

export default function CreditsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 pb-10 sm:px-6 lg:px-8">
      <Link href="/" className="inline-flex h-11 items-center gap-1 rounded-xl pr-3 font-bold text-stone-600 hover:text-ink">
        <ChevronLeft className="h-5 w-5" aria-hidden /> Home
      </Link>
      <h1 className="mt-3 text-3xl font-black tracking-tight text-ink sm:text-4xl">Photo credits</h1>
      <p className="mt-2 text-base leading-relaxed text-stone-600">
        Thank you to the photographers who shared these pictures. They are used under Creative Commons licences, and each
        one is credited below.
      </p>

      <ul className="mt-8 space-y-3">
        {PHOTO_CREDITS.map((credit) => (
          <li key={credit.file} className="flex gap-4 rounded-3xl bg-white p-3 shadow-card ring-1 ring-stone-200/70 sm:p-4">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-stone-200">
              <Image src={`/images/${credit.file}`} alt="" fill sizes="80px" className="object-cover" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-ink">{credit.subject}</p>
              <p className="mt-0.5 text-sm text-stone-600">
                Photo by {credit.creator} · {credit.license}
              </p>
              <a
                href={credit.source}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex h-9 items-center gap-1.5 text-sm font-bold text-brand-700 hover:text-brand-800"
              >
                View original <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              </a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
