import type { Metadata } from "next";
import { LoginFlow } from "@/components/auth/login-flow";
import { getCurrentUser } from "@/lib/auth/session";
import { firstParam, type SearchParamsInput } from "@/lib/search-params";
import { safeNextPath } from "@/lib/utils";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false },
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<SearchParamsInput> }) {
  const query = await searchParams;
  const next = safeNextPath(firstParam(query.next), "/");
  const user = await getCurrentUser();
  if (user) redirect(next !== "/" ? next : user.role === "ADMIN" ? "/admin" : "/account");

  return <LoginFlow next={next} devMode={process.env.NODE_ENV !== "production"} />;
}
