"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Smartphone, XCircle } from "lucide-react";
import { saveMobileNumber } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { useRunAction } from "@/hooks/use-action";

export function CompleteProfileForm({ name, next }: { name: string | null; next: string }) {
  const router = useRouter();
  const { run, pending } = useRunAction();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const firstName = name?.trim().split(/\s+/)[0];

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!/^[6-9]\d{9}$/.test(value)) {
      setError("Please type your 10-digit mobile number");
      return;
    }
    setError(null);
    run(() => saveMobileNumber({ phone: `+91${value}` }), {
      onSuccess: () => router.replace(next),
      onError: (message) => setError(message),
    });
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-10 sm:px-6">
      <div className="rounded-3xl bg-white p-6 shadow-card ring-1 ring-stone-200/70 sm:p-8">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-brand-50 text-brand-600">
          <Smartphone className="h-8 w-8" aria-hidden />
        </div>

        <div className="mt-6 text-center">
          <h1 className="text-2xl font-black tracking-tight text-ink">Add your mobile number</h1>
          <p className="mt-2 text-base text-stone-600">
            {firstName ? `Hi ${firstName}! ` : "Hi! "}
            We call this number only about your delivery.
          </p>
        </div>

        <form onSubmit={submit} noValidate className="mt-6 space-y-6">
          <div>
            <label htmlFor="profile-mobile" className="mb-2 block text-sm font-semibold text-stone-800">
              Mobile number
            </label>
            <div className="flex gap-2">
              <span className="flex h-14 shrink-0 items-center rounded-2xl bg-stone-100 px-4 text-lg font-black text-stone-700">+91</span>
              <input
                id="profile-mobile"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={10}
                placeholder="98765 43210"
                value={value}
                onChange={(event) => setValue(event.target.value.replace(/\D/g, ""))}
                aria-invalid={Boolean(error) || undefined}
                className="h-14 min-w-0 flex-1 rounded-2xl border border-stone-300 bg-white px-4 text-lg font-semibold text-ink tabular-nums placeholder:text-stone-400 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100 aria-[invalid=true]:border-red-400"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="flex items-center gap-2 text-sm font-semibold text-red-600">
              <XCircle className="h-4 w-4 shrink-0" aria-hidden /> {error}
            </p>
          )}

          <Button type="submit" size="lg" block pending={pending} icon={<CheckCircle2 className="h-5 w-5" aria-hidden />}>
            Save and continue
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-stone-500">Your name and email from Google are already saved.</p>
      </div>
    </div>
  );
}
