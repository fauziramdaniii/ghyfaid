import { query, type Query } from "./db";
import { colorFamily } from "./format";

export type Variant = {
  id: number; product_id: number; color: string; color_hex: string; size: string;
  /** price sudah termasuk promo; base_price harga normal yang diatur di admin. */
  price: number; compare_price: number | null; base_price: number; base_compare: number | null; promo: number | null; stock: number; buffer: number; reserved: number;
  available: number; image_url: string | null; active: boolean;
};
export type Product = {
  id: number; slug: string; name: string; category: string; category_slug: string; category_id: number;
  description: string; material: string; weight_g: number; image_url: string | null; gallery: string;
  active: boolean; featured: boolean; supplier_url: string | null; created_at: Date;
  variants: Variant[]; price: number; compare: number | null; promo: number | null; available: number;
};
export type Category = { id: number; slug: string; name: string; description: string };

/**
 * Stok yang boleh dijual = stok supplier - cadangan - yang sedang ditahan pesanan.
 * Pesanan menahan stok sejak dibuat sampai diproses (saat itu stok supplier dikurangi),
 * jadi angka stok supplier boleh ditimpa kapan saja tanpa menghilangkan pesanan yang berjalan.
 */
export const RESERVED = `coalesce((select sum(oi.qty) from order_items oi join orders o on o.id = oi.order_id
  where oi.variant_id = v.id and (o.status = 'dibayar' or (o.status = 'menunggu_bayar' and o.expires_at > now()))), 0)::int`;
/** Promo yang sedang berjalan. Kalau satu produk kena beberapa promo, dipakai yang potongannya terbesar.
 *  Harga coretnya harga normal, supaya cocok dengan persen diskon yang tertulis. */
export const PROMO_ON = "pr.active and pr.starts_at <= now() and (pr.ends_at is null or pr.ends_at > now())";
const VARIANT_SQL = `select v.id, v.product_id, v.color, v.color_hex, v.size, v.stock, v.buffer, v.image_url, v.active,
  v.price as base_price, v.compare_price as base_compare, d.percent as promo,
  case when d.percent is null then v.price else least(v.price, greatest(100, (v.price::bigint * (100 - d.percent) / 10000 * 100)::int)) end as price,
  case when d.percent is null then v.compare_price else v.price end as compare_price,
  ${RESERVED} as reserved, greatest(0, v.stock - v.buffer - ${RESERVED})::int as available
  from variants v left join lateral (select max(pr.percent) as percent from promos pr where ${PROMO_ON}
    and (pr.all_products or exists (select 1 from promo_products pp where pp.promo_id = pr.id and pp.product_id = v.product_id))) d on true`;

export const categories = () => query<Category>("select * from categories order by sort, name");

export async function products(opts: { includeInactive?: boolean; slug?: string; id?: number } = {}): Promise<Product[]> {
  const rows = await query<Product>(
    `select p.*, c.name as category, c.slug as category_slug from products p join categories c on c.id = p.category_id
     where ($1 or p.active) and ($2::text is null or p.slug = $2) and ($3::int is null or p.id = $3)
     order by p.created_at desc, p.id desc`,
    [!!opts.includeInactive, opts.slug ?? null, opts.id ?? null]);
  if (!rows.length) return [];
  const vs = await query<Variant>(
    `${VARIANT_SQL} where v.product_id = any($1::int[]) and ($2 or v.active) order by v.id`,
    [rows.map((r) => r.id), !!opts.includeInactive]);
  const byProduct = Map.groupBy(vs, (v) => v.product_id);
  return rows.map((p) => {
    const variants = byProduct.get(p.id) ?? [];
    const cheapest = [...variants].sort((a, b) => a.price - b.price)[0];
    return { ...p, variants, price: cheapest?.price ?? 0, compare: cheapest?.compare_price ?? null, promo: cheapest?.promo ?? null, available: variants.reduce((n, v) => n + v.available, 0) };
  }).filter((p) => opts.includeInactive || p.variants.length > 0);
}

export type Filter = { q?: string; warna?: string; urut?: string; stok?: string; promo?: string; kategori?: string };
export function filterProducts(list: Product[], f: Filter) {
  const words = (f.q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const out = list.filter((p) => {
    const text = [p.name, p.category, p.material, ...p.variants.map((v) => v.color)].join(" ").toLowerCase();
    return (!f.kategori || p.category_slug === f.kategori)
      && words.every((w) => text.includes(w))
      && (!f.warna || p.variants.some((v) => colorFamily(v.color_hex) === f.warna && (!f.stok || v.available > 0)))
      && (!f.promo || p.promo !== null)
      && (!f.stok || p.available > 0);
  });
  if (f.urut === "termurah") out.sort((a, b) => a.price - b.price);
  else if (f.urut === "termahal") out.sort((a, b) => b.price - a.price);
  return out;
}

export async function lockVariants(q: Query, ids: number[]) {
  // Dua langkah: kunci dulu, baru hitung, supaya hitungan melihat pesanan yang baru saja selesai disimpan.
  await q("select id from variants where id = any($1::int[]) order by id for update", [ids]);
  return cartVariants(ids, q);
}
export type CartVariant = Variant & { product_name: string; slug: string; category_slug: string; weight_g: number };
export const cartVariants = (ids: number[], q: Query = query) => q<CartVariant>(
  `select x.*, p.name as product_name, p.slug, p.weight_g, c.slug as category_slug, coalesce(x.image_url, p.image_url) as image_url
   from (${VARIANT_SQL}) x join products p on p.id = x.product_id join categories c on c.id = p.category_id
   where x.id = any($1::int[]) and x.active and p.active`, [ids]);

/** Diskon terbesar yang sedang berjalan dan benar-benar mengenai produk yang tampil di toko. */
export async function topPromo(): Promise<number | null> {
  const [r] = await query<{ percent: number | null }>(`select max(pr.percent)::int as percent from promos pr where ${PROMO_ON}
    and exists (select 1 from products p where p.active and (pr.all_products or exists (select 1 from promo_products pp where pp.promo_id = pr.id and pp.product_id = p.id)))`);
  return r?.percent ?? null;
}
