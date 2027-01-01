import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";

// Standard OpenID Connect authorization-code flow with PKCE. No extra SDK is needed.
const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo";

export const GOOGLE_STATE_COOKIE = "taaza_google_oauth";
export const GOOGLE_CALLBACK_PATH = "/api/auth/google/callback";

const attemptSchema = z.object({
  state: z.string().min(10),
  verifier: z.string().min(40),
  next: z.string(),
});
export type OAuthAttempt = z.infer<typeof attemptSchema>;

const profileSchema = z.object({
  sub: z.string().min(1),
  email: z.email(),
  email_verified: z.boolean(),
  name: z.string().optional(),
});
export type GoogleProfile = { sub: string; email: string; emailVerified: boolean; name: string | null };

export function siteBase(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

function credentials(): { clientId: string; clientSecret: string } | null {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

export function googleConfigured(): boolean {
  return credentials() !== null;
}

export function newOAuthAttempt(next: string): OAuthAttempt & { challenge: string } {
  const verifier = randomBytes(32).toString("base64url");
  return {
    state: randomBytes(24).toString("base64url"),
    verifier,
    next,
    challenge: createHash("sha256").update(verifier).digest("base64url"),
  };
}

export function authorizeUrl(attempt: { state: string; challenge: string }): string | null {
  const creds = credentials();
  if (!creds) return null;
  const params = new URLSearchParams({
    client_id: creds.clientId,
    redirect_uri: `${siteBase()}${GOOGLE_CALLBACK_PATH}`,
    response_type: "code",
    scope: "openid email profile",
    state: attempt.state,
    code_challenge: attempt.challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  });
  return `${AUTH_URL}?${params}`;
}

export function encodeAttempt(attempt: OAuthAttempt): string {
  return Buffer.from(JSON.stringify(attempt)).toString("base64url");
}

export function decodeAttempt(value: string | undefined): OAuthAttempt | null {
  if (!value) return null;
  try {
    const parsed = attemptSchema.safeParse(JSON.parse(Buffer.from(value, "base64url").toString("utf8")));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function exchangeGoogleCode(code: string, verifier: string): Promise<string> {
  const creds = credentials();
  if (!creds) throw new Error("Google sign-in is not configured");
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: creds.clientId,
      client_secret: creds.clientSecret,
      redirect_uri: `${siteBase()}${GOOGLE_CALLBACK_PATH}`,
      grant_type: "authorization_code",
      code_verifier: verifier,
    }),
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Google token exchange failed with status ${response.status}`);
  const data = (await response.json()) as { access_token?: string };
  if (!data.access_token) throw new Error("Google token response had no access token");
  return data.access_token;
}

export async function fetchGoogleProfile(accessToken: string): Promise<GoogleProfile> {
  const response = await fetch(USERINFO_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Google userinfo failed with status ${response.status}`);
  const parsed = profileSchema.parse(await response.json());
  return {
    sub: parsed.sub,
    email: parsed.email.toLowerCase(),
    emailVerified: parsed.email_verified,
    name: parsed.name?.trim() || null,
  };
}
