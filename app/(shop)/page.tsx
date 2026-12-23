import { existsSync } from "node:fs";
import { join } from "node:path";
import Link from "next/link";
import { Art } from "@/components/Art";
import { Star } from "@/components/Icon";
import { CountUp } from "@/components/Motion";
import { Rail } from "@/components/ProductCard";
import { categories, products } from "@/lib/catalog";

export const metadata = { alternates: { canonical: "/" } };

/** Foto kategori tanpa latar ada di public/toko. Kategori baru yang belum punya memakai foto produk pertamanya. */
const cut = (slug: string) => (existsSync(join(process.cwd(), "public/toko", `kategori-${slug}.webp`)) ? `/toko/kategori-${slug}.webp` : null);

export default async function Home() {
  const [cats, all] = await Promise.all([categories(), products()]);
  const ready = all.filter((p) => p.available > 0);
  const deals = ready.filter((p) => p.promo).slice(0, 4);
  const featured = ready.filter((p) => p.featured && !deals.includes(p)).slice(0, 4);
  const fresh = ready.filter((p) => !featured.includes(p) && !deals.includes(p)).slice(0, 4);
  const colors = new Set(all.flatMap((p) => p.variants.map((v) => v.color.toLowerCase()))).size;
  const fabrics = [...new Set(all.map((p) => p.material).filter(Boolean))];
  const shown = cats.map((c) => ({ c, items: all.filter((p) => p.category_id === c.id) })).filter((x) => x.items.length);
  return (
    <>
      <section className="hero">
        <div className="wrap hero-row">
          <div className="hero-text">
            <h1>Hijab yang nyaman dari pagi sampai malam</h1>
            <p>Pilih warnanya, lihat stoknya, lalu bayar dengan QRIS, virtual account, atau e-wallet.</p>
            <Link href="/produk" className="btn">Belanja sekarang</Link>
            {all.length > 0 && <ul className="stats">
              <li><b><CountUp to={all.length} /></b>Model hijab</li>
              <li><b><CountUp to={colors} /></b>Pilihan warna</li>
              <li><b><CountUp to={shown.length} /></b>Kategori</li>
            </ul>}
          </div>
          <div className="hero-pic">
            <img src="/toko/hero.webp" alt="Model memakai Khiban Lace warna hitam" width={603} height={732} fetchPriority="high" />
            <Star className="star big" /><Star className="star small" />
          </div>
        </div>
      </section>
      {fabrics.length > 2 && (
        <div className="strip"><div className="strip-in">
          {[0, 1].map((n) => <ul key={n} aria-hidden={n > 0} aria-label={n ? undefined : "Bahan hijab"}>{fabrics.map((f) => <li key={f}>{f}</li>)}</ul>)}
        </div></div>
      )}
      <Rail id="terbaru" title="Terbaru" items={fresh} more="/produk" />
      {deals.length > 0 && <Rail title="Sedang diskon" items={deals} more="/produk?promo=ya" />}
      <Rail title="Pilihan Ghyfa" items={featured} more="/produk" />
      {shown.length > 0 && <div className="wrap"><section className="bento">
        <h2 data-rise="">Belanja per kategori</h2>
        <div className="bento-grid">
          {shown.map(({ c, items }) => {
            const src = cut(c.slug);
            return (
              <Link key={c.id} href={`/kategori/${c.slug}`} className={`tile${src ? " cut" : ""}`} data-rise="">
                <span>{c.name}<small>{items.length} produk</small></span>
                <Art color={items[0].variants[0].color_hex} src={src ?? items[0].image_url} kind={c.slug} alt="" />
              </Link>
            );
          })}
        </div>
      </section></div>}
    </>
  );
}
