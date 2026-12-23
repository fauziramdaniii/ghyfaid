import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Buy } from "@/components/Buy";
import { Icon } from "@/components/Icon";
import { Rail } from "@/components/ProductCard";
import { Tabs } from "@/components/Tabs";
import { products } from "@/lib/catalog";
import { siteUrl } from "@/lib/payment";

type Props = { params: Promise<{ slug: string }> };
const load = cache(async (slug: string) => (await products({ slug }))[0]);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await load((await params).slug);
  if (!p) return {};
  return { title: p.name, description: p.description.slice(0, 155), alternates: { canonical: `/produk/${p.slug}` }, openGraph: p.image_url ? { images: [p.image_url] } : undefined };
}

export default async function Page({ params }: Props) {
  const p = await load((await params).slug);
  if (!p) notFound();
  const related = (await products()).filter((x) => x.id !== p.id && x.available > 0).sort((a, b) => Number(b.category_id === p.category_id) - Number(a.category_id === p.category_id)).slice(0, 4);
  const url = `${siteUrl()}/produk/${p.slug}`, prices = p.variants.map((v) => v.price);
  const image = p.image_url ?? p.variants.find((v) => v.image_url)?.image_url;
  const sizes = [...new Set(p.variants.map((v) => v.size))], colors = [...new Set(p.variants.map((v) => v.color))];
  const ld = [
    { "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.description, material: p.material || undefined, image: image ? new URL(image, siteUrl()).href : undefined, brand: { "@type": "Brand", name: "Ghyfa ID" },
      offers: { "@type": "AggregateOffer", priceCurrency: "IDR", lowPrice: Math.min(...prices), highPrice: Math.max(...prices), offerCount: p.variants.length, availability: `https://schema.org/${p.available ? "InStock" : "OutOfStock"}`, url } },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: p.category, item: `${siteUrl()}/kategori/${p.category_slug}` }, { "@type": "ListItem", position: 2, name: p.name, item: url }] },
  ];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <div className="wrap page">
        <nav className="crumb" aria-label="Posisi halaman"><Link href="/">Beranda</Link><Icon name="right" /><Link href={`/kategori/${p.category_slug}`}>{p.category}</Link><Icon name="right" /><span>{p.name}</span></nav>
        <Buy name={p.name} kind={p.category_slug} image={p.image_url} gallery={p.gallery.split("\n").filter(Boolean)} description={p.description}
          variants={p.variants.map(({ id, color, color_hex, size, price, compare_price, promo, available, image_url }) => ({ id, color, color_hex, size, price, compare_price, promo, available, image_url }))} />
        <Tabs tabs={[
          { label: "Detail produk", body: <dl className="spec">
            {p.material && <><dt>Bahan</dt><dd>{p.material}</dd></>}
            <dt>Ukuran atau model</dt><dd>{sizes.join(", ")}</dd>
            <dt>Pilihan warna</dt><dd>{colors.join(", ")}</dd>
          </dl> },
          { label: "Pengiriman dan bayar", body: <dl className="spec">
            <dt>Ongkir</dt><dd>Muncul di checkout setelah kode pos diisi, lalu kamu pilih kurirnya.</dd>
            <dt>Pembayaran</dt><dd>QRIS, virtual account, atau e-wallet.</dd>
            <dt>Status pesanan</dt><dd>Cek di <Link href="/lacak">Lacak pesanan</Link> dengan nomor pesanan dan nomor HP.</dd>
          </dl> },
        ]} />
      </div>
      <Rail title="Mungkin kamu suka" items={related} />
    </>
  );
}
