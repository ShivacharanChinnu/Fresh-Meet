"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// False during server rendering and the first client render, true afterwards.
// Used to avoid hydration mismatches for values that only exist in the browser.
export function useIsClient(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
