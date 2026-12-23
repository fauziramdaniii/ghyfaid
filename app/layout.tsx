import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bodoni-moda/wght.css";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-500.css";
import "@fontsource/poppins/latin-600.css";
import "./globals.css";
import { siteUrl } from "@/lib/payment";

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: "Ghyfa ID | Hijab untuk setiap hari", template: "%s | Ghyfa ID" },
    description: "Pashmina, segi empat, dan hijab instan Ghyfa ID. Pilih warna, cek ongkir, dan bayar dengan QRIS, virtual account, atau e-wallet.",
    openGraph: { siteName: "Ghyfa ID", locale: "id_ID", type: "website" },
    robots: process.env.SITE_LIVE === "true" ? undefined : { index: false, follow: false },
  };
}
export const viewport: Viewport = { themeColor: "#ffffff" };
export const dynamic = "force-dynamic";

export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="id"><body>{children}</body></html>;
}
