import type { MetadataRoute } from "next";
import { categories, products } from "@/lib/catalog";
import { siteUrl } from "@/lib/payment";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [cs, ps] = await Promise.all([categories(), products()]);
  return ["", "/produk", ...cs.map((c) => `/kategori/${c.slug}`), ...ps.map((p) => `/produk/${p.slug}`)].map((u) => ({ url: siteUrl() + u }));
}
