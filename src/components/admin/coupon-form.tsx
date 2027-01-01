"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveCoupon } from "@/actions/admin/promotions";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Toggle } from "@/components/ui/field";
import { useRunAction } from "@/hooks/use-action";
import { couponInput } from "@/lib/validation";

type Values = {
  code: string;
  title: string;
  kind: "PERCENT" | "FLAT";
  value: string;
  maxDiscountRupees: string;
  minOrderRupees: string;
  usageLimit: string;
  expiresOn: string;
  isActive: boolean;
};

export function CouponForm() {
  const router = useRouter();
  const { run, pending } = useRunAction();
  const [values, setValues] = useState<Values>({
    code: "",
    title: "",
    kind: "PERCENT",
    value: "10",
    maxDiscountRupees: "100",
    minOrderRupees: "0",
    usageLimit: "",
    expiresOn: "",
    isActive: true,
  });
  const [errors, setErrors] = useState<Partial<Record<keyof Values, string>>>({});

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = couponInput.safeParse({
      code: values.code,
      title: values.title,
      kind: values.kind,
      value: Number(values.value),
      maxDiscountRupees: values.kind === "PERCENT" && values.maxDiscountRupees !== "" ? Number(values.maxDiscountRupees) : null,
      minOrderRupees: Number(values.minOrderRupees || 0),
      usageLimit: values.usageLimit === "" ? null : Number(values.usageLimit),
      expiresOn: values.expiresOn || null,
      isActive: values.isActive,
    });
    if (!parsed.success) {
      const next: Partial<Record<keyof Values, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof Values | undefined;
        if (key && !next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    run(() => saveCoupon(parsed.data), {
      success: "Coupon created",
      refresh: false,
      onSuccess: () => {
        router.push("/admin/coupons");
        router.refresh();
      },
    });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-6 rounded-2xl border border-stone-200/70 bg-white p-6 shadow-card">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Code" htmlFor="cp-code" required error={errors.code} hint="3–20 letters or numbers. Customers type this.">
          <Input id="cp-code" value={values.code} invalid={Boolean(errors.code)} onChange={(e) => set("code", e.target.value.toUpperCase())} placeholder="EID20" className="uppercase tracking-wide" />
        </Field>
        <Field label="Internal title" htmlFor="cp-title" required error={errors.title} hint="Shown to the customer when applied">
          <Input id="cp-title" value={values.title} invalid={Boolean(errors.title)} onChange={(e) => set("title", e.target.value)} placeholder="20% off festival orders" />
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Discount type" htmlFor="cp-kind" required>
          <Select id="cp-kind" value={values.kind} onChange={(e) => set("kind", e.target.value as "PERCENT" | "FLAT")}>
            <option value="PERCENT">Percentage off</option>
            <option value="FLAT">Flat amount off</option>
          </Select>
        </Field>
        <Field label={values.kind === "PERCENT" ? "Percent (1–100)" : "Amount (₹)"} htmlFor="cp-value" required error={errors.value}>
          <Input id="cp-value" type="number" min={1} value={values.value} invalid={Boolean(errors.value)} onChange={(e) => set("value", e.target.value)} />
        </Field>
        {values.kind === "PERCENT" && (
          <Field label="Maximum discount (₹)" htmlFor="cp-max" error={errors.maxDiscountRupees} hint="Leave blank for no cap">
            <Input id="cp-max" type="number" min={1} value={values.maxDiscountRupees} invalid={Boolean(errors.maxDiscountRupees)} onChange={(e) => set("maxDiscountRupees", e.target.value)} />
          </Field>
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Minimum order (₹)" htmlFor="cp-min" error={errors.minOrderRupees}>
          <Input id="cp-min" type="number" min={0} value={values.minOrderRupees} invalid={Boolean(errors.minOrderRupees)} onChange={(e) => set("minOrderRupees", e.target.value)} />
        </Field>
        <Field label="Total uses" htmlFor="cp-limit" error={errors.usageLimit} hint="Blank for unlimited">
          <Input id="cp-limit" type="number" min={1} value={values.usageLimit} invalid={Boolean(errors.usageLimit)} onChange={(e) => set("usageLimit", e.target.value)} />
        </Field>
        <Field label="Expires on" htmlFor="cp-expiry" error={errors.expiresOn} hint="Valid until the end of this day (IST)">
          <Input id="cp-expiry" type="date" value={values.expiresOn} invalid={Boolean(errors.expiresOn)} onChange={(e) => set("expiresOn", e.target.value)} />
        </Field>
      </div>

      <Toggle checked={values.isActive} onChange={(value) => set("isActive", value)} label="Live immediately" description="You can switch it off any time from the coupons list." />

      <div className="flex justify-end gap-3 border-t border-stone-100 pt-5">
        <Button variant="ghost" onClick={() => router.push("/admin/coupons")}>
          Cancel
        </Button>
        <Button type="submit" pending={pending}>
          Create coupon
        </Button>
      </div>
    </form>
  );
}
