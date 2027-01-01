"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, ArrowRight } from "lucide-react";
import { updateOrderStatus } from "@/actions/admin/operations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { useRunAction } from "@/hooks/use-action";
import { STATUS_META, STATUS_TRANSITIONS, type OrderStatus } from "@/lib/order-status";

const ACTION_LABELS: Partial<Record<OrderStatus, string>> = {
  CONFIRMED: "Confirm order",
  PREPARING: "Start preparing",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Mark delivered & paid",
  CANCELLED: "Cancel order",
};

export function OrderStatusActions({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const { run, pending } = useRunAction();
  const next = STATUS_TRANSITIONS[status];

  if (next.length === 0) {
    return <p className="text-sm text-stone-600">No further actions. This order is {STATUS_META[status].label.toLowerCase()}.</p>;
  }

  const move = (to: OrderStatus) => {
    if (to === "CANCELLED" && !window.confirm("Cancel this order? Stock and coupon usage will be restored.")) return;
    run(
      () => updateOrderStatus({ orderId, status: to, note: note.trim() || undefined }),
      {
        success: `Order moved to ${STATUS_META[to].label.toLowerCase()}`,
        onSuccess: () => {
          setNote("");
          router.refresh();
        },
      },
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {next
          .filter((to) => to !== "CANCELLED")
          .map((to) => (
            <Button key={to} size="lg" pending={pending} onClick={() => move(to)} icon={<ArrowRight className="h-4 w-4" aria-hidden />}>
              {ACTION_LABELS[to] ?? STATUS_META[to].label}
            </Button>
          ))}
        {next.includes("CANCELLED") && (
          <Button variant="danger" size="lg" pending={pending} onClick={() => move("CANCELLED")} icon={<Ban className="h-4 w-4" aria-hidden />}>
            Cancel order
          </Button>
        )}
      </div>
      <div>
        <label htmlFor="status-note" className="mb-1.5 block text-sm font-medium text-stone-700">
          Note for the timeline <span className="font-normal text-stone-400">(optional)</span>
        </label>
        <Input id="status-note" value={note} maxLength={200} onChange={(event) => setNote(event.target.value)} placeholder="e.g. Rider assigned: Ravi, 98xxxx" />
      </div>
    </div>
  );
}
