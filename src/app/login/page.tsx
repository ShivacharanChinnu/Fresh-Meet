import type { Metadata } from "next";
import { LoginFlow } from "@/components/auth/login-flow";
import { googleConfigured } from "@/lib/auth/google";
import { getCurrentUser } from "@/lib/auth/session";
import { smsConfigured } from "@/lib/auth/sms";
import { firstParam, type SearchParamsInput } from "@/lib/search-params";
import { safeNextPath } from "@/lib/utils";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false },
};

const NOTICES: Record<string, string> = {
  "google-cancelled": "Google sign-in was cancelled. You can try again.",
  "google-failed": "We could not sign you in with Google. Please try again.",
  "google-unverified": "Your Google email is not verified. Verify it in Google and try again.",
  "google-unavailable": "Google sign-in is not available right now. Please try again shortly.",
  disabled: "This account is disabled. Please contact the store.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<SearchParamsInput> }) {
  const query = await searchParams;
  const next = safeNextPath(firstParam(query.next), "/");
  const user = await getCurrentUser();
  if (user) redirect(next !== "/" ? next : user.role === "ADMIN" ? "/admin" : "/account");

  const errorCode = firstParam(query.error);
  const notice = errorCode ? (NOTICES[errorCode] ?? null) : null;

  return (
    <LoginFlow
      next={next}
      devMode={process.env.NODE_ENV !== "production"}
      googleEnabled={googleConfigured()}
      phoneEnabled={smsConfigured()}
      notice={notice}
    />
  );
}
