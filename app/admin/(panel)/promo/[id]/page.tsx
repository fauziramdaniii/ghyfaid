import Link from "next/link";
import { notFound } from "next/navigation";
import { PromoForm } from "@/components/admin/PromoForms";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { toWib } from "@/lib/format";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const p = id === "baru" ? null : /^\d{1,9}$/.test(id) ? (await query("select * from promos where id = $1", [Number(id)]))[0] : undefined;
  if (p === undefined) notFound();
  const [products, picked] = await Promise.all([
    query<{ id: number; name: string }>("select id, name from products order by name"),
    query<{ product_id: number }>("select product_id from promo_products where promo_id = $1", [p?.id ?? 0]),
  ]);
  return (
    <div className="gap">
      <p><Link href="/admin/promo">Semua promo</Link></p>
      <h1>{p ? p.name : "Promo baru"}</h1>
      <PromoForm products={products} v={p ? { id: p.id, name: p.name, percent: p.percent, all_products: p.all_products, active: p.active, starts_at: toWib(p.starts_at), ends_at: toWib(p.ends_at), products: picked.map((x) => x.product_id) }
        : { id: null, name: "", percent: null, all_products: false, active: true, starts_at: toWib(new Date()), ends_at: "", products: [] }} />
    </div>
  );
}
