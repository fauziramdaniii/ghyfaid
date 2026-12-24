import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/payment";
export const dynamic = "force-dynamic";
export default function robots(): MetadataRoute.Robots {
  if (process.env.SITE_LIVE !== "true") return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/keranjang", "/checkout", "/pesanan", "/akun", "/masuk", "/daftar", "/lupa-password", "/ganti-password"] }, sitemap: `${siteUrl()}/sitemap.xml` };
}
