"use client";

import { useState } from "react";
import { toggleCoupon } from "@/actions/admin/promotions";
import { Button } from "@/components/ui/button";
import { useRunAction } from "@/hooks/use-action";

export function CouponToggle({ id, active }: { id: string; active: boolean }) {
  const [value, setValue] = useState(active);
  const { run, pending } = useRunAction();
  return (
    <Button
      variant={value ? "outline" : "secondary"}
      size="sm"
      pending={pending}
      onClick={() => {
        const next = !value;
        setValue(next);
        run(() => toggleCoupon(id, next), {
          success: next ? "Coupon is live" : "Coupon switched off",
          onError: () => setValue(!next),
        });
      }}
    >
      {value ? "Switch off" : "Switch on"}
    </Button>
  );
}
