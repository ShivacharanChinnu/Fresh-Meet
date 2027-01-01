import { SkeletonBlock } from "@/components/ui/price";

export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8" aria-busy="true" aria-label="Loading">
      <SkeletonBlock className="h-10 w-72" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="overflow-hidden rounded-2xl border border-stone-200/70 bg-white">
            <SkeletonBlock className="aspect-[4/3] rounded-none" />
            <div className="space-y-3 p-4">
              <SkeletonBlock className="h-3 w-1/3" />
              <SkeletonBlock className="h-4 w-4/5" />
              <SkeletonBlock className="h-8 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
