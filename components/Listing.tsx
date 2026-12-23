import Link from "next/link";
import { categories, filterProducts, products, type Filter } from "@/lib/catalog";
import { colorFamily } from "@/lib/format";
import { AutoForm } from "./AutoForm";
import { FilterSheet } from "./FilterSheet";
import { Icon } from "./Icon";
import { Grid } from "./ProductCard";

export type Search = Promise<Record<string, string | string[] | undefined>>;
export async function readFilter(sp: Search): Promise<Filter> {
  const s = await sp, one = (k: string) => (typeof s[k] === "string" ? (s[k] as string).slice(0, 80) : undefined) || undefined;
  return { q: one("q"), warna: one("warna"), urut: one("urut"), stok: one("stok"), promo: one("promo") };
}

const DOT: Record<string, string> = { Hitam: "#151515", Putih: "#ffffff", "Abu-abu": "#8f8f8f", Krem: "#e6d5bd", Cokelat: "#7a5238", Merah: "#8e1f2f", "Merah muda": "#e3a5ad", Kuning: "#ecd27a", Hijau: "#5f7350", Biru: "#33507c", Ungu: "#7a5a8c" };

export async function Listing({ title, intro, filter, path }: { title: string; intro?: string; filter: Filter; path: string }) {
  const [all, cats] = await Promise.all([products(), categories()]);
  const base = filterProducts(all, { kategori: filter.kategori, q: filter.q });
  const items = filterProducts(all, filter);
  const colors = [...new Set(base.flatMap((p) => p.variants.map((v) => colorFamily(v.color_hex))))].sort();
  if (filter.warna && !colors.includes(filter.warna)) colors.push(filter.warna);
  const active = [filter.warna, filter.stok, filter.promo].filter(Boolean).length;
  return (
    <div className="wrap page">
      <nav className="crumb" aria-label="Posisi halaman"><Link href="/">Beranda</Link><Icon name="right" />{filter.kategori ? <><Link href="/produk">Semua hijab</Link><Icon name="right" /><span>{title}</span></> : <span>Semua hijab</span>}</nav>
      <AutoForm action={path} className="shelf">
        {filter.q && <input type="hidden" name="q" value={filter.q} />}
        <div className="shelf-head">
          <div><h1 className="plain">{title}</h1>{intro && <p className="lead">{intro}</p>}</div>
          <div className="shelf-tools">
            <span className="count">{items.length} produk</span>
            <label className="sort">Urutkan <select name="urut" defaultValue={filter.urut ?? ""}><option value="">Terbaru</option><option value="termurah">Harga terendah</option><option value="termahal">Harga tertinggi</option></select></label>
          </div>
        </div>
        <FilterSheet active={active}>
          <nav className="filter-cats" aria-label="Kategori">
            <Link href="/produk" aria-current={!filter.kategori ? "page" : undefined}>Semua hijab<Icon name="right" /></Link>
            {cats.map((c) => <Link key={c.id} href={`/kategori/${c.slug}`} aria-current={filter.kategori === c.slug ? "page" : undefined}>{c.name}<Icon name="right" /></Link>)}
          </nav>
          <fieldset><legend>Warna{filter.warna && `: ${filter.warna}`}</legend>
            <div className="hues">
              <label className="all"><input type="radio" name="warna" value="" defaultChecked={!filter.warna} /><span>Semua</span></label>
              {colors.map((c) => <label key={c} title={c} style={{ background: DOT[c] ?? "#ccc", color: ["Putih", "Krem", "Kuning", "Merah muda"].includes(c) ? "#000" : "#fff" }}><input type="radio" name="warna" value={c} defaultChecked={filter.warna === c} aria-label={c} /><Icon name="check" /></label>)}
            </div>
          </fieldset>
          <fieldset><legend>Ketersediaan</legend>
            <label className="check"><input type="checkbox" name="stok" value="ada" defaultChecked={!!filter.stok} />Hanya yang ada stok</label>
            {(filter.promo || base.some((p) => p.promo)) && <label className="check"><input type="checkbox" name="promo" value="ya" defaultChecked={!!filter.promo} />Hanya yang diskon</label>}
          </fieldset>
          {active > 0 && <Link className="btn wide" href={path + (filter.q ? `?q=${encodeURIComponent(filter.q)}` : "")}>Hapus filter</Link>}
        </FilterSheet>
        <noscript><button className="btn small">Terapkan</button></noscript>
        <div className="shelf-items">{items.length ? <Grid items={items} eager={2} /> : (
          <div className="empty"><p>Belum ada produk yang cocok. Coba kata lain atau hapus filternya.</p><Link href="/produk" className="btn">Lihat semua produk</Link></div>
        )}</div>
      </AutoForm>
    </div>
  );
}
