import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const catalog = await getCatalog();
  const now = new Date();

  const staticPages = ["/", "/shop", "/search", "/credits"].map((path) => ({
    url: `${base}${path}`,
    lastModified: now,
  }));
  const speciesPages = catalog.species.map((species) => ({
    url: `${base}/shop/${species.slug}`,
    lastModified: now,
  }));
  const productPages = catalog.products.map((product) => ({
    url: `${base}/product/${product.slug}`,
    lastModified: new Date(product.priceUpdatedAt),
  }));

  return [...staticPages, ...speciesPages, ...productPages];
}
