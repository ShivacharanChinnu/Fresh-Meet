"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Refreshes server data on an interval while the page is visible. Cheap and keeps the tracker live.
export function LiveRefresh({ intervalMs = 20_000 }: { intervalMs?: number }) {
  const router = useRouter();

  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [router, intervalMs]);

  return null;
}
