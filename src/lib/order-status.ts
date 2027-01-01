export const ORDER_STATUSES = [
  "PLACED",
  "CONFIRMED",
  "PREPARING",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ACTIVE_STATUSES: readonly OrderStatus[] = ["PLACED", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY"];
export const CUSTOMER_CANCELLABLE: readonly OrderStatus[] = ["PLACED", "CONFIRMED"];

// Allowed transitions. Anything else is rejected, which keeps the timeline honest.
export const STATUS_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PLACED: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PREPARING", "CANCELLED"],
  PREPARING: ["OUT_FOR_DELIVERY", "CANCELLED"],
  OUT_FOR_DELIVERY: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

export const STATUS_META: Record<OrderStatus, { label: string; tone: "info" | "warning" | "brand" | "success" | "neutral" | "danger"; customerText: string }> = {
  PLACED: { label: "Order placed", tone: "info", customerText: "We have received your order." },
  CONFIRMED: { label: "Confirmed", tone: "info", customerText: "The store confirmed your order." },
  PREPARING: { label: "Being prepared", tone: "warning", customerText: "Your meat is being cleaned and cut fresh." },
  OUT_FOR_DELIVERY: { label: "Out for delivery", tone: "brand", customerText: "Your rider is on the way." },
  DELIVERED: { label: "Delivered", tone: "success", customerText: "Delivered. Enjoy your meal!" },
  CANCELLED: { label: "Cancelled", tone: "danger", customerText: "This order was cancelled." },
};

// Step index used by the progress tracker (CANCELLED is handled separately).
export const PROGRESS_STEPS: readonly OrderStatus[] = ["PLACED", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"];

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return STATUS_TRANSITIONS[from].includes(to);
}

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

export function progressIndex(status: OrderStatus): number {
  return PROGRESS_STEPS.indexOf(status);
}
