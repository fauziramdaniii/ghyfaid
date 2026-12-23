import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Listing, readFilter, type Search } from "@/components/Listing";
import { categories } from "@/lib/catalog";

type Props = { params: Promise<{ slug: string }>; searchParams: Search };
const find = async (p: Props["params"]) => { const { slug } = await p; return (await categories()).find((c) => c.slug === slug) ?? notFound(); };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await find(params);
  return { title: `Hijab ${c.name}`, description: c.description || undefined, alternates: { canonical: `/kategori/${c.slug}` } };
}
export default async function Page({ params, searchParams }: Props) {
  const c = await find(params);
  const f = await readFilter(searchParams);
  return <Listing key={JSON.stringify(f)} title={c.name} intro={c.description} filter={{ ...f, kategori: c.slug }} path={`/kategori/${c.slug}`} />;
}
