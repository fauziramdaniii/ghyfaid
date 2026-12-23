import Link from "next/link";
import { Art } from "@/components/Art";
import { Grid } from "@/components/ProductCard";
import { categories, products } from "@/lib/catalog";

export const metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const [cats, all] = await Promise.all([categories(), products()]);
  const ready = all.filter((p) => p.available > 0);
  const featured = ready.filter((p) => p.featured).slice(0, 4);
  const fresh = ready.filter((p) => !featured.includes(p)).slice(0, 8);
  const heroes = ready.filter((p) => p.featured).slice(-3).map((p) => ({ p, v: p.variants.find((v) => v.available > 0)! }));
  return (
    <>
      <section className="hero">
        <div className="wrap hero-row">
          <div>
            <h1>Hijab yang nyaman dari pagi sampai malam</h1>
            <p>Pilih warnanya, lihat stoknya, lalu bayar dengan QRIS, virtual account, atau e-wallet.</p>
            <Link href="/produk" className="btn">Lihat semua hijab</Link>
          </div>
          {heroes.length > 0 && (
            <div className="hero-art" aria-hidden>
              {heroes.map(({ p, v }) => <Art key={p.id} src={p.image_url ?? v.image_url} color={v.color_hex} kind={p.category_slug} alt="" eager />)}
            </div>
          )}
        </div>
      </section>
      <section className="wrap sec">
        <h2>Belanja per kategori</h2>
        <div className="cat-grid">
          {cats.map((c) => {
            const items = all.filter((p) => p.category_id === c.id);
            const v = items[0]?.variants[0];
            return (
              <Link key={c.id} href={`/kategori/${c.slug}`} className="cat">
                <span className="box"><Art color={v?.color_hex ?? "#8f7a66"} src={items[0]?.image_url} kind={c.slug} alt="" /></span>
                <span>{c.name}</span>
              </Link>
            );
          })}
        </div>
      </section>
      {featured.length > 0 && <section className="wrap sec"><h2>Pilihan Ghyfa</h2><Grid items={featured} /></section>}
      {fresh.length > 0 && <section className="wrap sec"><h2>Terbaru</h2><Grid items={fresh} /></section>}
    </>
  );
}
