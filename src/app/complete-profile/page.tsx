import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CompleteProfileForm } from "@/components/auth/complete-profile-form";
import { getCurrentUser } from "@/lib/auth/session";
import { firstParam, type SearchParamsInput } from "@/lib/search-params";
import { safeNextPath } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Add your mobile number",
  robots: { index: false },
};

export default async function CompleteProfilePage({ searchParams }: { searchParams: Promise<SearchParamsInput> }) {
  const query = await searchParams;
  const next = safeNextPath(firstParam(query.next), "/account");
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/complete-profile?next=${encodeURIComponent(next)}`)}`);
  if (user.phone || user.role === "ADMIN") redirect(next);

  return <CompleteProfileForm name={user.name} next={next} />;
}
