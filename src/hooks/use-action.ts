"use client";

import { useCallback, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ActionResult } from "@/lib/action-result";
import { useToast } from "@/components/ui/toast";

type RunOptions<T> = {
  success?: string;
  onSuccess?: (data: T) => void;
  onError?: (error: string) => void;
  refresh?: boolean;
};

// Runs a server action inside a transition, reports the outcome with a toast and refreshes server data.
export function useRunAction() {
  const router = useRouter();
  const toast = useToast();
  const [pending, startTransition] = useTransition();

  const run = useCallback(
    <T,>(action: () => Promise<ActionResult<T>>, options: RunOptions<T> = {}) => {
      startTransition(async () => {
        let result: ActionResult<T>;
        try {
          result = await action();
        } catch (error) {
          console.error(error);
          result = { ok: false, error: "Something went wrong. Please try again." };
        }

        if (!result.ok) {
          toast.show(result.error, "error");
          options.onError?.(result.error);
          return;
        }
        if (options.success) toast.show(options.success, "success");
        options.onSuccess?.(result.data);
        if (options.refresh !== false) router.refresh();
      });
    },
    [router, toast],
  );

  return { run, pending };
}
