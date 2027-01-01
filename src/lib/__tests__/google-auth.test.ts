import { createHash } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { authorizeUrl, decodeAttempt, encodeAttempt, newOAuthAttempt } from "../auth/google";

afterEach(() => {
  delete process.env.GOOGLE_CLIENT_ID;
  delete process.env.GOOGLE_CLIENT_SECRET;
  delete process.env.NEXT_PUBLIC_SITE_URL;
});

describe("google sign-in helpers", () => {
  it("derives the PKCE challenge from the verifier using S256", () => {
    const attempt = newOAuthAttempt("/checkout");
    expect(attempt.challenge).toBe(createHash("sha256").update(attempt.verifier).digest("base64url"));
    expect(attempt.next).toBe("/checkout");
  });

  it("round-trips the attempt through the cookie value", () => {
    const { state, verifier, next } = newOAuthAttempt("/");
    expect(decodeAttempt(encodeAttempt({ state, verifier, next }))).toEqual({ state, verifier, next });
  });

  it("rejects cookies that are missing or malformed", () => {
    expect(decodeAttempt(undefined)).toBeNull();
    expect(decodeAttempt("not-base64-json")).toBeNull();
    expect(decodeAttempt(Buffer.from('{"state":"x"}').toString("base64url"))).toBeNull();
  });

  it("builds an authorization URL only when Google is configured", () => {
    const attempt = newOAuthAttempt("/");
    expect(authorizeUrl(attempt)).toBeNull();

    process.env.GOOGLE_CLIENT_ID = "client-id.apps.googleusercontent.com";
    process.env.GOOGLE_CLIENT_SECRET = "secret";
    process.env.NEXT_PUBLIC_SITE_URL = "https://example.com/";
    const url = new URL(String(authorizeUrl(attempt)));
    expect(url.origin + url.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(url.searchParams.get("redirect_uri")).toBe("https://example.com/api/auth/google/callback");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("state")).toBe(attempt.state);
  });
});
