import type { Metadata } from "next";
import { Listing, readFilter, type Search } from "@/components/Listing";

export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const { q } = await readFilter(searchParams);
  return { title: q ? `Hasil pencarian ${q}` : "Semua hijab", alternates: { canonical: "/produk" }, ...(q ? { robots: { index: false } } : {}) };
}
export default async function Page({ searchParams }: { searchParams: Search }) {
  const f = await readFilter(searchParams);
  return <Listing key={JSON.stringify(f)} title={f.q ? `Hasil untuk “${f.q}”` : "Semua hijab"} filter={f} path="/produk" />;
}
