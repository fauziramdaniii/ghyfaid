import Link from "next/link";
import { filterProducts, products, type Filter } from "@/lib/catalog";
import { colorFamily } from "@/lib/format";
import { AutoForm } from "./AutoForm";
import { Grid } from "./ProductCard";

export type Search = Promise<Record<string, string | string[] | undefined>>;
export async function readFilter(sp: Search): Promise<Filter> {
  const s = await sp, one = (k: string) => (typeof s[k] === "string" ? (s[k] as string).slice(0, 80) : undefined) || undefined;
  return { q: one("q"), warna: one("warna"), urut: one("urut"), stok: one("stok"), promo: one("promo") };
}

export async function Listing({ title, intro, filter, path }: { title: string; intro?: string; filter: Filter; path: string }) {
  const all = await products();
  const base = filterProducts(all, { kategori: filter.kategori, q: filter.q });
  const items = filterProducts(all, filter);
  const colors = [...new Set(base.flatMap((p) => p.variants.map((v) => colorFamily(v.color_hex))))].sort();
  if (filter.warna && !colors.includes(filter.warna)) colors.push(filter.warna);
  return (
    <section className="wrap sec">
      <h1>{title}</h1>
      {intro && <p className="lead">{intro}</p>}
      <AutoForm action={path} className="filters">
        {filter.q && <input type="hidden" name="q" value={filter.q} />}
        <label>Warna<select name="warna" defaultValue={filter.warna ?? ""}><option value="">Semua warna</option>{colors.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label>Urutkan<select name="urut" defaultValue={filter.urut ?? ""}><option value="">Terbaru</option><option value="termurah">Harga terendah</option><option value="termahal">Harga tertinggi</option></select></label>
        <label className="check"><input type="checkbox" name="stok" value="ada" defaultChecked={!!filter.stok} />Hanya yang ada stok</label>
        {(filter.promo || base.some((p) => p.promo)) && <label className="check"><input type="checkbox" name="promo" value="ya" defaultChecked={!!filter.promo} />Hanya yang diskon</label>}
        <noscript><button className="btn small">Terapkan</button></noscript>
      </AutoForm>
      {items.length ? <><p className="count">{items.length} produk</p><Grid items={items} eager={2} /></> : (
        <div className="empty"><p>Belum ada produk yang cocok. Coba kata lain atau hapus filternya.</p><Link href="/produk" className="btn">Lihat semua produk</Link></div>
      )}
    </section>
  );
}
