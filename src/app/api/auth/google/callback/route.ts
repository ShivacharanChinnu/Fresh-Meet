import { NextResponse, type NextRequest } from "next/server";
import {
  decodeAttempt,
  exchangeGoogleCode,
  fetchGoogleProfile,
  GOOGLE_STATE_COOKIE,
  googleConfigured,
  siteBase,
} from "@/lib/auth/google";
import { resolveGoogleAccount } from "@/lib/auth/google-account";
import { issueSession, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth/session";
import { safeNextPath } from "@/lib/utils";

function toLogin(code: string): NextResponse {
  const response = NextResponse.redirect(new URL(`/login?error=${code}`, siteBase()));
  response.cookies.delete({ name: GOOGLE_STATE_COOKIE, path: "/api/auth/google" });
  return response;
}

export async function GET(request: NextRequest) {
  if (!googleConfigured()) return toLogin("google-unavailable");
  if (request.nextUrl.searchParams.has("error")) return toLogin("google-cancelled");

  const attempt = decodeAttempt(request.cookies.get(GOOGLE_STATE_COOKIE)?.value);
  const code = request.nextUrl.searchParams.get("code");
  if (!attempt || !code || request.nextUrl.searchParams.get("state") !== attempt.state) {
    return toLogin("google-failed");
  }

  let profile;
  try {
    profile = await fetchGoogleProfile(await exchangeGoogleCode(code, attempt.verifier));
  } catch (error) {
    console.error("Google sign-in failed", error);
    return toLogin("google-failed");
  }
  if (!profile.emailVerified) return toLogin("google-unverified");

  const account = await resolveGoogleAccount(profile);
  if (!account.ok) return toLogin("disabled");

  const session = await issueSession(account.userId);
  const next = safeNextPath(attempt.next, "/");
  const destination = account.needsPhone
    ? `/complete-profile?next=${encodeURIComponent(next)}`
    : next !== "/"
      ? next
      : account.role === "ADMIN"
        ? "/admin"
        : "/account";

  const response = NextResponse.redirect(new URL(destination, siteBase()));
  response.cookies.delete({ name: GOOGLE_STATE_COOKIE, path: "/api/auth/google" });
  response.cookies.set(SESSION_COOKIE, session.token, sessionCookieOptions(session.expiresAt));
  return response;
}
