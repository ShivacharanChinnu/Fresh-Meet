"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

// The shop chrome (header, footer, bottom tabs) is hidden inside the admin console, which has its own navigation.
export function StoreShell({
  header,
  footer,
  tabs,
  children,
}: {
  header: ReactNode;
  footer: ReactNode;
  tabs: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const inAdmin = pathname === "/admin" || pathname.startsWith("/admin/");

  if (inAdmin) {
    return (
      <main id="main" className="min-h-screen bg-stone-50">
        {children}
      </main>
    );
  }

  return (
    <>
      {header}
      <main id="main" className="min-h-[70vh] pb-28 md:pb-0">
        {children}
      </main>
      {footer}
      {tabs}
    </>
  );
}
