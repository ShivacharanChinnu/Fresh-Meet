"use client";

import { useEffect, useRef, useState, useTransition, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, MessageCircle, Smartphone } from "lucide-react";
import { requestOtp, verifyOtp } from "@/actions/auth";
import { Button, buttonClasses } from "@/components/ui/button";
import { normalizePhone } from "@/lib/validation";
import { BRAND } from "@/lib/config";

const CODE_LENGTH = 6;
const RESEND_SECONDS = 30;

// Google's own "G" mark, as required by its sign-in branding guidelines.
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

function displayPhone(normalized: string): string {
  const national = normalized.replace(/^\+91/, "");
  return `+91 ${national.slice(0, 5)} ${national.slice(5)}`;
}

// Phone number, then a 6-digit code. Works with iOS one-time-code autofill and with pasting.
export function LoginFlow({
  next,
  devMode,
  googleEnabled = false,
  phoneEnabled = true,
  notice = null,
}: {
  next: string;
  devMode: boolean;
  googleEnabled?: boolean;
  phoneEnabled?: boolean;
  notice?: string | null;
}) {
  const router = useRouter();
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phoneInput, setPhoneInput] = useState("");
  const [phone, setPhone] = useState<string | null>(null);
  const [digits, setDigits] = useState<string[]>(() => Array.from({ length: CODE_LENGTH }, () => ""));
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [pending, startTransition] = useTransition();
  const boxes = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const sendCode = (normalized: string) => {
    setError(null);
    startTransition(async () => {
      const result = await requestOtp({ phone: normalized });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setPhone(normalized);
      setDigits(Array.from({ length: CODE_LENGTH }, () => ""));
      setCooldown(RESEND_SECONDS);
      setStep("code");
      window.setTimeout(() => boxes.current[0]?.focus(), 60);
    });
  };

  const onPhoneSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = normalizePhone(phoneInput);
    if (!normalized) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }
    sendCode(normalized);
  };

  const submitCode = (code: string) => {
    if (!phone || pending) return;
    setError(null);
    startTransition(async () => {
      const result = await verifyOtp({ phone, code });
      if (!result.ok) {
        setError(result.error);
        setDigits(Array.from({ length: CODE_LENGTH }, () => ""));
        boxes.current[0]?.focus();
        return;
      }
      const target = next !== "/" ? next : result.data.role === "ADMIN" ? "/admin" : "/account";
      router.replace(target);
      router.refresh();
    });
  };

  // Fills from a starting box. A pasted or auto-filled code spreads across all boxes.
  const fillFrom = (start: number, chars: string) => {
    const updated = [...digits];
    let index = start;
    for (const char of chars) {
      if (index >= CODE_LENGTH) break;
      updated[index] = char;
      index += 1;
    }
    setDigits(updated);
    boxes.current[Math.min(index, CODE_LENGTH - 1)]?.focus();
    if (updated.every(Boolean)) submitCode(updated.join(""));
  };

  const onDigitChange = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, "");
    if (clean.length === 0) {
      const updated = [...digits];
      updated[index] = "";
      setDigits(updated);
      return;
    }
    fillFrom(index, clean);
  };

  const onDigitKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      boxes.current[index - 1]?.focus();
    }
  };

  const onPaste = (index: number, event: ClipboardEvent<HTMLInputElement>) => {
    const text = event.clipboardData.getData("text").replace(/\D/g, "");
    if (text.length === 0) return;
    event.preventDefault();
    fillFrom(index, text);
  };

  const code = digits.join("");

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-10 sm:px-6">
      <div className="rounded-3xl bg-white p-6 shadow-card ring-1 ring-stone-200/70 sm:p-8">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-brand-50 text-brand-600">
          {step === "phone" ? <Smartphone className="h-8 w-8" aria-hidden /> : <MessageCircle className="h-8 w-8" aria-hidden />}
        </div>

        {step === "phone" ? (
          <div className="mt-6 space-y-6">
            <div className="text-center">
              <h1 className="text-2xl font-black tracking-tight text-ink">Sign in to continue</h1>
              <p className="mt-2 text-base text-stone-600">
                {googleEnabled
                  ? "Sign in with your Google account. Then add your mobile number so we can reach you about deliveries."
                  : "Enter your mobile number. We will send you a 6-digit code. No password needed."}
              </p>
            </div>

            {notice && (
              <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-center text-sm font-semibold text-red-700">
                {notice}
              </p>
            )}

            {googleEnabled && (
              <a
                href={`/api/auth/google?next=${encodeURIComponent(next)}`}
                className={buttonClasses({ variant: "primary", size: "lg", block: true })}
              >
                <GoogleMark />
                Continue with Google
              </a>
            )}

            {googleEnabled && phoneEnabled && (
              <div className="flex items-center gap-3 text-xs font-bold tracking-wide text-stone-400 uppercase" aria-hidden>
                <span className="h-px flex-1 bg-stone-200" />
                or use mobile number
                <span className="h-px flex-1 bg-stone-200" />
              </div>
            )}

            {phoneEnabled && (
            <form onSubmit={onPhoneSubmit} noValidate className="space-y-6">
            <div>
              <label htmlFor="login-phone" className="mb-2 block text-sm font-semibold text-stone-800">
                Mobile number
              </label>
              <div className="flex gap-2">
                <span className="flex h-14 shrink-0 items-center rounded-2xl bg-stone-100 px-4 text-lg font-black text-stone-700">+91</span>
                <input
                  id="login-phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="98765 43210"
                  value={phoneInput}
                  onChange={(event) => setPhoneInput(event.target.value)}
                  aria-invalid={Boolean(error) || undefined}
                  className="h-14 min-w-0 flex-1 rounded-2xl border border-stone-300 bg-white px-4 text-lg font-semibold text-ink tabular-nums placeholder:text-stone-400 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100 aria-[invalid=true]:border-red-400"
                />
              </div>
            </div>

            {error && <ErrorText message={error} />}
            {devMode && <DevHint />}

            <Button type="submit" size="lg" block pending={pending}>
              Send code
            </Button>
            </form>
            )}

            {!googleEnabled && !phoneEnabled && (
              <p className="rounded-2xl bg-stone-100 px-4 py-3 text-center text-sm font-semibold text-stone-700">
                Sign-in is getting ready. Please check back shortly.
              </p>
            )}
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            <div className="text-center">
              <h1 className="text-2xl font-black tracking-tight text-ink">Enter the code</h1>
              <p className="mt-2 text-base text-stone-600">
                We sent a 6-digit code to <span className="font-bold text-ink tabular-nums">{phone ? displayPhone(phone) : ""}</span>
              </p>
            </div>

            <div className="flex justify-center gap-2 sm:gap-3" role="group" aria-label="6-digit code">
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(element) => {
                    boxes.current[index] = element;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  aria-label={`Digit ${index + 1}`}
                  value={digit}
                  disabled={pending}
                  onChange={(event) => onDigitChange(index, event.target.value)}
                  onKeyDown={(event) => onDigitKeyDown(index, event)}
                  onPaste={(event) => onPaste(index, event)}
                  onFocus={(event) => event.target.select()}
                  className={`h-14 w-10 rounded-2xl border-2 bg-white text-center text-2xl font-black text-ink tabular-nums transition focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100 disabled:opacity-60 sm:h-16 sm:w-14 ${
                    digit ? "border-brand-400" : "border-stone-300"
                  }`}
                />
              ))}
            </div>

            {error && <ErrorText message={error} />}

            <Button size="lg" block pending={pending} disabled={code.length !== CODE_LENGTH} onClick={() => submitCode(code)} icon={<Check className="h-5 w-5" aria-hidden />}>
              Verify and continue
            </Button>

            <div className="flex items-center justify-between gap-3 text-sm">
              <button
                type="button"
                onClick={() => {
                  setStep("phone");
                  setError(null);
                }}
                className="inline-flex h-11 items-center rounded-xl px-3 font-bold text-stone-600 hover:bg-stone-100"
              >
                Change number
              </button>
              <button
                type="button"
                disabled={cooldown > 0 || pending || !phone}
                onClick={() => phone && sendCode(phone)}
                className="inline-flex h-11 items-center rounded-xl px-3 font-bold text-brand-700 hover:bg-brand-50 disabled:cursor-not-allowed disabled:text-stone-400 disabled:hover:bg-transparent"
              >
                {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="mt-6 text-center text-sm text-stone-500">
        Need help? Call us at{" "}
        <a href={`tel:${BRAND.supportPhone.replace(/\s/g, "")}`} className="font-bold text-brand-700">
          {BRAND.supportPhone}
        </a>
      </p>
    </div>
  );
}

function ErrorText({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-2xl bg-red-50 p-3.5 text-center text-sm font-semibold text-red-700 ring-1 ring-red-200">
      {message}
    </p>
  );
}

function DevHint() {
  return (
    <p className="rounded-2xl bg-amber-50 p-3.5 text-center text-sm text-amber-900 ring-1 ring-amber-200">
      <span className="font-bold">Test mode:</span> no SMS is sent yet. The code is printed in the server terminal.
    </p>
  );
}
