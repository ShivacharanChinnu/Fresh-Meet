import { db } from "@/lib/db";
import type { GoogleProfile } from "./google";

export type GoogleAccount =
  | { ok: true; userId: string; role: string; needsPhone: boolean }
  | { ok: false; reason: "disabled" };

// Customers are created on first Google sign-in. The seeded admin is linked once, by its verified email,
// so the store owner can sign in with Google without an SMS code.
export async function resolveGoogleAccount(profile: GoogleProfile): Promise<GoogleAccount> {
  let user = await db.user.findUnique({ where: { googleSub: profile.sub } });

  if (!user) {
    const adminMatch = await db.user.findFirst({
      where: { role: "ADMIN", googleSub: null, email: { equals: profile.email, mode: "insensitive" } },
    });
    user = adminMatch
      ? await db.user.update({ where: { id: adminMatch.id }, data: { googleSub: profile.sub } })
      : await db.user.create({
          data: { googleSub: profile.sub, email: profile.email, name: profile.name, role: "CUSTOMER" },
        });
  }

  if (!user.isActive) return { ok: false, reason: "disabled" };

  user = await db.user.update({
    where: { id: user.id },
    data: {
      lastLoginAt: new Date(),
      name: user.name ?? profile.name,
      email: user.email ?? profile.email,
    },
  });
  return { ok: true, userId: user.id, role: user.role, needsPhone: user.phone === null && user.role !== "ADMIN" };
}
