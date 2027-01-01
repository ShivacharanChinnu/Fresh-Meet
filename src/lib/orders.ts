import { Prisma } from "@prisma/client";
import { db } from "./db";
import { writeAudit } from "./audit";
import { CUSTOMER_CANCELLABLE, canTransition, STATUS_META, isOrderStatus, type OrderStatus } from "./order-status";

type Tx = Prisma.TransactionClient;

export class OrderError extends Error {}

type Actor = { type: "ADMIN"; userId: string } | { type: "CUSTOMER"; userId: string };

// Moves an order to a new status. Cancelling returns stock and coupon usage in the same transaction.
export async function changeOrderStatus(params: {
  orderId: string;
  to: OrderStatus;
  actor: Actor;
  note?: string | null;
}): Promise<void> {
  const { orderId, to, actor } = params;
  const note = params.note?.trim() || null;

  await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        number: true,
        userId: true,
        status: true,
        storeId: true,
        couponCode: true,
        items: { select: { productId: true, quantity: true } },
      },
    });
    if (!order) throw new OrderError("Order not found");
    if (actor.type === "CUSTOMER" && order.userId !== actor.userId) throw new OrderError("Order not found");
    if (!isOrderStatus(order.status)) throw new OrderError("This order has an unknown status");

    const from = order.status;
    if (!canTransition(from, to)) {
      throw new OrderError(`An order that is ${STATUS_META[from].label.toLowerCase()} cannot be marked ${STATUS_META[to].label.toLowerCase()}`);
    }
    if (actor.type === "CUSTOMER" && !CUSTOMER_CANCELLABLE.includes(from) && to === "CANCELLED") {
      throw new OrderError("This order can no longer be cancelled. Please contact the store.");
    }
    if (actor.type === "CUSTOMER" && to !== "CANCELLED") {
      throw new OrderError("Customers can only cancel orders");
    }

    const now = new Date();
    const data: Prisma.OrderUpdateManyMutationInput = { status: to };
    if (to === "DELIVERED") {
      data.deliveredAt = now;
      data.paymentStatus = "PAID";
    }
    if (to === "CANCELLED") {
      data.cancelledAt = now;
      data.cancelReason = note;
    }

    // Optimistic guard: only one concurrent update can move the order out of `from`.
    const result = await tx.order.updateMany({ where: { id: orderId, status: from }, data });
    if (result.count !== 1) {
      throw new OrderError("This order was just updated by someone else. Refresh and try again.");
    }

    if (to === "CANCELLED") {
      await restockOrder(tx, order);
    }

    await tx.orderEvent.create({
      data: {
        orderId,
        status: to,
        note,
        actor: actor.type,
      },
    });

    if (actor.type === "ADMIN") {
      await writeAudit(
        {
          actorId: actor.userId,
          action: "order.status",
          entityType: "Order",
          entityId: orderId,
          summary: `${order.number}: ${STATUS_META[from].label} → ${STATUS_META[to].label}${note ? ` (${note})` : ""}`,
        },
        tx,
      );
    }
  });
}

async function restockOrder(
  tx: Tx,
  order: { storeId: string; couponCode: string | null; items: Array<{ productId: string; quantity: number }> },
) {
  for (const item of order.items) {
    await tx.storeProduct.updateMany({
      where: { storeId: order.storeId, productId: item.productId, stockQty: { not: null } },
      data: { stockQty: { increment: item.quantity } },
    });
  }
  if (order.couponCode) {
    await tx.coupon.updateMany({
      where: { code: order.couponCode, usedCount: { gt: 0 } },
      data: { usedCount: { decrement: 1 } },
    });
  }
}
