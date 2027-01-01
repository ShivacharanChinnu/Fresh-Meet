"use client";

import { useRouter } from "next/navigation";
import { Phone, Repeat, X } from "lucide-react";
import { cancelMyOrder } from "@/actions/orders";
import { Button, buttonClasses } from "@/components/ui/button";
import { useRunAction } from "@/hooks/use-action";
import { setCartQuantity } from "@/hooks/use-cart";
import { BRAND } from "@/lib/config";

// Reorder copies the items into the cart. Prices are recalculated there, so old prices never carry over.
export function CustomerOrderActions({
  orderId,
  canCancel,
  items,
}: {
  orderId: string;
  canCancel: boolean;
  items: Array<{ productId: string; quantity: number }>;
}) {
  const router = useRouter();
  const { run, pending } = useRunAction();
  const phone = BRAND.supportPhone.replace(/\s/g, "");

  const reorder = () => {
    for (const item of items) setCartQuantity(item.productId, item.quantity);
    router.push("/cart");
  };

  const cancel = () => {
    if (!window.confirm("Cancel this order? This cannot be undone.")) return;
    run(() => cancelMyOrder({ orderId }), { success: "Your order was cancelled" });
  };

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <Button variant="secondary" size="lg" onClick={reorder} disabled={items.length === 0} icon={<Repeat className="h-5 w-5" aria-hidden />}>
        Order again
      </Button>
      <a href={`tel:${phone}`} className={buttonClasses({ variant: "outline", size: "lg" })}>
        <Phone className="h-5 w-5" aria-hidden /> Call the store
      </a>
      {canCancel ? (
        <Button
          variant="outline"
          size="lg"
          pending={pending}
          onClick={cancel}
          className="text-red-700 ring-red-200 hover:bg-red-50 hover:ring-red-300"
          icon={<X className="h-5 w-5" aria-hidden />}
        >
          Cancel order
        </Button>
      ) : null}
    </div>
  );
}
