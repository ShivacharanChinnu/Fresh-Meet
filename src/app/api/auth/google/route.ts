import { NextResponse, type NextRequest } from "next/server";
import { authorizeUrl, encodeAttempt, GOOGLE_STATE_COOKIE, googleConfigured, newOAuthAttempt, siteBase } from "@/lib/auth/google";
import { safeNextPath } from "@/lib/utils";

export async function GET(request: NextRequest) {
  if (!googleConfigured()) return NextResponse.redirect(new URL("/login?error=google-unavailable", siteBase()));

  const next = safeNextPath(request.nextUrl.searchParams.get("next"), "/");
  const attempt = newOAuthAttempt(next);
  const url = authorizeUrl(attempt);
  if (!url) return NextResponse.redirect(new URL("/login?error=google-unavailable", siteBase()));

  const response = NextResponse.redirect(url);
  response.cookies.set(GOOGLE_STATE_COOKIE, encodeAttempt(attempt), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth/google",
    maxAge: 10 * 60,
  });
  return response;
}
