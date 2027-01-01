import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

export function SearchForm({
  className,
  defaultValue,
  autoFocus,
  size = "md",
}: {
  className?: string;
  defaultValue?: string;
  autoFocus?: boolean;
  size?: "md" | "lg";
}) {
  return (
    <form action="/search" role="search" className={cn("relative", className)}>
      <label htmlFor="site-search" className="sr-only">
        Search for meat
      </label>
      <Search
        className={cn(
          "pointer-events-none absolute top-1/2 -translate-y-1/2 text-brand-500",
          size === "lg" ? "left-5 h-6 w-6" : "left-4 h-5 w-5",
        )}
        aria-hidden
      />
      <input
        id="site-search"
        name="q"
        type="search"
        defaultValue={defaultValue}
        autoFocus={autoFocus}
        placeholder="Search mutton, chicken, keema…"
        autoComplete="off"
        enterKeyHint="search"
        className={cn(
          "w-full rounded-2xl border border-stone-200 bg-white text-base text-ink shadow-sm transition placeholder:text-stone-400 focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-100",
          size === "lg" ? "h-16 pr-5 pl-14 text-lg" : "h-12 pr-4 pl-12",
        )}
      />
    </form>
  );
}
