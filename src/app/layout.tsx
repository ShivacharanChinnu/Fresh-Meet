import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { BRAND } from "@/lib/config";
import { getCurrentUser } from "@/lib/auth/session";
import { getCatalog } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { getDeliveryPincode } from "@/lib/request";
import { ToastProvider } from "@/components/ui/toast";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { MobileNav } from "@/components/layout/mobile-nav";
import { StoreShell } from "@/components/layout/store-shell";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${BRAND.name} · ${BRAND.tagline}`,
    template: `%s · ${BRAND.name}`,
  },
  description: BRAND.description,
  applicationName: BRAND.name,
  appleWebApp: { capable: true, title: BRAND.name, statusBarStyle: "default" },
  formatDetection: { telephone: false },
  openGraph: {
    title: `${BRAND.name} · ${BRAND.tagline}`,
    description: BRAND.description,
    siteName: BRAND.name,
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#c0302a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [user, catalog, settings, pincode] = await Promise.all([
    getCurrentUser(),
    getCatalog(),
    getSettings(),
    getDeliveryPincode(),
  ]);

  return (
    <html lang="en-IN" data-scroll-behavior="smooth">
      <body className="font-sans antialiased">
        <ToastProvider>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-xl focus:bg-ink focus:px-4 focus:py-3 focus:text-white"
          >
            Skip to content
          </a>
          <StoreShell
            header={
              <>
                <AnnouncementBar message={settings.announcement} />
                <SiteHeader
                  species={catalog.species}
                  user={user ? { name: user.name, phone: user.phone, role: user.role } : null}
                  pincode={pincode}
                />
              </>
            }
            footer={<SiteFooter species={catalog.species} />}
            tabs={<MobileNav isSignedIn={Boolean(user)} />}
          >
            {children}
          </StoreShell>
        </ToastProvider>
      </body>
    </html>
  );
}
