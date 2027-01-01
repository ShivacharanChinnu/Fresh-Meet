import type { Metadata } from "next";
import { CartView } from "@/components/cart/cart-view";
import { SectionHeading } from "@/components/ui/section-heading";

export const metadata: Metadata = {
  title: "Your cart",
};

export default function CartPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 pb-10 sm:px-6 lg:px-8">
      <SectionHeading eyebrow="Cart" title="Your cart" description="Prices and delivery charges are confirmed at checkout." />
      <div className="mt-8">
        <CartView />
      </div>
    </div>
  );
}
