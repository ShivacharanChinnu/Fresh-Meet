"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveStore } from "@/actions/admin/operations";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Toggle } from "@/components/ui/field";
import { useRunAction } from "@/hooks/use-action";
import { storeInput } from "@/lib/validation";

export type StoreFormValues = {
  name: string;
  phone: string;
  addressLine: string;
  locality: string;
  city: string;
  pincode: string;
  opensAt: string;
  closesAt: string;
  prepMinutes: string;
  travelMinutes: string;
  slotMinutes: "15" | "30" | "60";
  slotCapacity: string;
  minOrderRupees: string;
  deliveryFeeRupees: string;
  freeDeliveryAboveRupees: string;
  isActive: boolean;
  isAcceptingOrders: boolean;
};

export function StoreForm({ id, initial }: { id?: string; initial: StoreFormValues }) {
  const router = useRouter();
  const { run, pending } = useRunAction();
  const [values, setValues] = useState<StoreFormValues>(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof StoreFormValues, string>>>({});

  const set = <K extends keyof StoreFormValues>(key: K, value: StoreFormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = storeInput.safeParse({
      id,
      name: values.name,
      phone: values.phone,
      addressLine: values.addressLine,
      locality: values.locality,
      city: values.city,
      pincode: values.pincode,
      opensAt: values.opensAt,
      closesAt: values.closesAt,
      prepMinutes: Number(values.prepMinutes),
      travelMinutes: Number(values.travelMinutes),
      slotMinutes: Number(values.slotMinutes) as 15 | 30 | 60,
      slotCapacity: Number(values.slotCapacity),
      minOrderRupees: Number(values.minOrderRupees),
      deliveryFeeRupees: Number(values.deliveryFeeRupees),
      freeDeliveryAboveRupees: Number(values.freeDeliveryAboveRupees),
      isActive: values.isActive,
      isAcceptingOrders: values.isAcceptingOrders,
    });
    if (!parsed.success) {
      const next: Partial<Record<keyof StoreFormValues, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof StoreFormValues | undefined;
        if (key && !next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    run(() => saveStore(parsed.data), {
      success: id ? "Store saved" : "Store added",
      refresh: false,
      onSuccess: (data) => {
        if (!id) router.replace(`/admin/stores/${data.id}`);
        else router.refresh();
      },
    });
  };

  const text = (key: keyof StoreFormValues, label: string, options?: { required?: boolean; hint?: string; type?: string; placeholder?: string; inputMode?: "numeric" | "tel" | "decimal" }) => (
    <Field label={label} htmlFor={`s-${key}`} required={options?.required} error={errors[key]} hint={options?.hint}>
      <Input
        id={`s-${key}`}
        type={options?.type ?? "text"}
        inputMode={options?.inputMode}
        value={String(values[key])}
        placeholder={options?.placeholder}
        invalid={Boolean(errors[key])}
        onChange={(event) => set(key, event.target.value as StoreFormValues[typeof key])}
      />
    </Field>
  );

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <section className="space-y-5 rounded-2xl border border-stone-200/70 bg-white p-6 shadow-card">
        <h2 className="text-lg font-bold text-ink">Store details</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          {text("name", "Store name", { required: true, placeholder: "Taaza Maans Main Store" })}
          {text("phone", "Store phone", { required: true, inputMode: "tel", hint: "Customers can call this number" })}
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {text("addressLine", "Address", { required: true })}
          {text("locality", "Locality", { required: true })}
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          {text("city", "City", { required: true })}
          {text("pincode", "Store pincode", { required: true, inputMode: "numeric" })}
        </div>
      </section>

      <section className="space-y-5 rounded-2xl border border-stone-200/70 bg-white p-6 shadow-card">
        <div>
          <h2 className="text-lg font-bold text-ink">Hours and delivery timing</h2>
          <p className="mt-1 text-sm text-stone-600">Delivery times are calculated from these values and the pincode&apos;s extra minutes.</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-4">
          <Field label="Opens" htmlFor="s-opensAt" error={errors.opensAt}>
            <Input id="s-opensAt" type="time" value={values.opensAt} invalid={Boolean(errors.opensAt)} onChange={(e) => set("opensAt", e.target.value)} />
          </Field>
          <Field label="Closes" htmlFor="s-closesAt" error={errors.closesAt}>
            <Input id="s-closesAt" type="time" value={values.closesAt} invalid={Boolean(errors.closesAt)} onChange={(e) => set("closesAt", e.target.value)} />
          </Field>
          {text("prepMinutes", "Prep time (min)", { inputMode: "numeric", hint: "Cutting and packing" })}
          {text("travelMinutes", "Travel time (min)", { inputMode: "numeric", hint: "Base ride time" })}
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Delivery window length" htmlFor="s-slotMinutes" error={errors.slotMinutes} hint="Customers choose one of these windows">
            <Select id="s-slotMinutes" value={values.slotMinutes} onChange={(e) => set("slotMinutes", e.target.value as "15" | "30" | "60")}>
              <option value="15">15 minutes</option>
              <option value="30">30 minutes</option>
              <option value="60">60 minutes</option>
            </Select>
          </Field>
          {text("slotCapacity", "Orders per window", { inputMode: "numeric", hint: "Stops overbooking when a window is full" })}
        </div>
      </section>

      <section className="space-y-5 rounded-2xl border border-stone-200/70 bg-white p-6 shadow-card">
        <h2 className="text-lg font-bold text-ink">Delivery charges</h2>
        <div className="grid gap-5 sm:grid-cols-3">
          {text("minOrderRupees", "Minimum order (₹)", { inputMode: "decimal" })}
          {text("deliveryFeeRupees", "Delivery fee (₹)", { inputMode: "decimal", hint: "Can be overridden per pincode" })}
          {text("freeDeliveryAboveRupees", "Free delivery above (₹)", { inputMode: "decimal", hint: "Use 0 to turn off" })}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <Toggle checked={values.isActive} onChange={(value) => set("isActive", value)} label="Store is active" description="Inactive stores are hidden from checkout." />
        <Toggle checked={values.isAcceptingOrders} onChange={(value) => set("isAcceptingOrders", value)} label="Accepting orders" description="Pause to stop new orders without changing hours." />
      </section>

      <div className="sticky bottom-24 flex justify-end md:static">
        <Button type="submit" size="lg" pending={pending}>
          {id ? "Save store" : "Add store"}
        </Button>
      </div>
    </form>
  );
}
