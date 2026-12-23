import Link from "next/link";
import type { Product } from "@/lib/catalog";
import { rupiah } from "@/lib/format";
import { Art } from "./Art";

export function ProductCard({ p, eager }: { p: Product; eager?: boolean }) {
  const colors = [...new Map(p.variants.map((v) => [v.color, v.color_hex]))];
  const lead = p.variants.find((v) => v.available > 0) ?? p.variants[0];
  const varied = p.variants.some((v) => v.price !== p.price);
  return (
    <Link href={`/produk/${p.slug}`} className={`card${p.available ? "" : " sold"}`}>
      <div className="card-img">
        <Art src={p.image_url ?? lead.image_url} color={lead.color_hex} kind={p.category_slug} alt={`${p.name} warna ${lead.color}`} eager={eager} />
        {!p.available && <span className="flag">Habis</span>}
        {p.available > 0 && p.promo && <span className="flag promo">Diskon {p.promo}%</span>}
      </div>
      <h3>{p.name}</h3>
      <p className="price">{varied && <small>mulai </small>}{rupiah(p.price)} {p.compare && p.compare > p.price && <s>{rupiah(p.compare)}</s>}</p>
      <p className="dots" aria-label={`${colors.length} warna`}>
        {colors.slice(0, 5).map(([name, hex]) => <i key={name} style={{ background: hex }} />)}
        <span>{colors.length} warna</span>
      </p>
    </Link>
  );
}
export const Grid = ({ items, eager = 0 }: { items: Product[]; eager?: number }) =>
  <div className="grid">{items.map((p, i) => <ProductCard key={p.id} p={p} eager={i < eager} />)}</div>;
