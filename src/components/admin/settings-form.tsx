"use client";

import { useState } from "react";
import { saveSettings } from "@/actions/admin/promotions";
import { Button } from "@/components/ui/button";
import { Field, Input, Toggle } from "@/components/ui/field";
import { useRunAction } from "@/hooks/use-action";
import { settingsInput } from "@/lib/validation";

export function SettingsForm({
  initial,
}: {
  initial: { announcement: string; orderingEnabled: boolean; upiId: string };
}) {
  const { run, pending } = useRunAction();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<"announcement" | "upiId", string>>>({});

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = settingsInput.safeParse(values);
    if (!parsed.success) {
      const next: Partial<Record<"announcement" | "upiId", string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === "announcement" || key === "upiId") next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    run(() => saveSettings(parsed.data), { success: "Settings saved" });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <section className="space-y-5 rounded-2xl border border-stone-200/70 bg-white p-6 shadow-card">
        <div>
          <h2 className="text-lg font-bold text-ink">Store status</h2>
          <p className="mt-1 text-sm text-stone-600">Use the master switch to pause every store at once, for example during a power cut or a holiday.</p>
        </div>
        <Toggle
          checked={values.orderingEnabled}
          onChange={(value) => setValues((current) => ({ ...current, orderingEnabled: value }))}
          label="Accept orders across the site"
          description={values.orderingEnabled ? "Customers can place orders." : "Checkout is paused. Customers see a message."}
        />
      </section>

      <section className="space-y-5 rounded-2xl border border-stone-200/70 bg-white p-6 shadow-card">
        <div>
          <h2 className="text-lg font-bold text-ink">Announcement bar</h2>
          <p className="mt-1 text-sm text-stone-600">Shown at the top of every page. Leave blank to hide it. Use it for festival timings or offers.</p>
        </div>
        <Field label="Message" htmlFor="set-announcement" error={errors.announcement} hint={`${values.announcement.length}/200`}>
          <Input
            id="set-announcement"
            value={values.announcement}
            maxLength={200}
            invalid={Boolean(errors.announcement)}
            onChange={(event) => setValues((current) => ({ ...current, announcement: event.target.value }))}
            placeholder="Bakrid pre-orders open. Book your cuts today."
          />
        </Field>
      </section>

      <section className="space-y-5 rounded-2xl border border-stone-200/70 bg-white p-6 shadow-card">
        <div>
          <h2 className="text-lg font-bold text-ink">Payments</h2>
          <p className="mt-1 text-sm text-stone-600">
            Cash on delivery is always on. Add your UPI ID to also offer UPI on delivery. Customers then see the option at checkout.
          </p>
        </div>
        <Field label="UPI ID" htmlFor="set-upi" error={errors.upiId} hint="For example yourname@bank. Leave blank to turn UPI off.">
          <Input
            id="set-upi"
            value={values.upiId}
            invalid={Boolean(errors.upiId)}
            onChange={(event) => setValues((current) => ({ ...current, upiId: event.target.value.trim() }))}
            placeholder="name@bank"
          />
        </Field>
      </section>

      <div className="flex justify-end">
        <Button type="submit" size="lg" pending={pending}>
          Save settings
        </Button>
      </div>
    </form>
  );
}
