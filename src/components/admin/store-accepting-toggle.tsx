"use client";

import { useState } from "react";
import { toggleStoreAccepting } from "@/actions/admin/operations";
import { Toggle } from "@/components/ui/field";
import { useRunAction } from "@/hooks/use-action";

export function StoreAcceptingToggle({ storeId, checked }: { storeId: string; checked: boolean }) {
  const [value, setValue] = useState(checked);
  const { run, pending } = useRunAction();

  return (
    <Toggle
      checked={value}
      disabled={pending}
      label={value ? "Accepting orders" : "Orders paused"}
      description="Turn off to stop new orders from this store."
      onChange={(next) => {
        setValue(next);
        run(() => toggleStoreAccepting(storeId, next), {
          success: next ? "Store is accepting orders" : "Orders paused for this store",
          onError: () => setValue(!next),
        });
      }}
    />
  );
}
