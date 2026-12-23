import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/ProductForm";
import { requireAdmin } from "@/lib/auth";
import { categories, products } from "@/lib/catalog";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const cats = await categories();
  const p = id === "baru" ? null : /^\d{1,9}$/.test(id) ? (await products({ id: Number(id), includeInactive: true }))[0] : undefined;
  if (p === undefined) notFound();
  return (
    <div className="gap">
      <p><Link href="/admin/produk">Semua produk</Link></p>
      <div className="bar"><h1>{p ? p.name : "Produk baru"}</h1>{p?.active && <Link href={`/produk/${p.slug}`} target="_blank">Lihat di toko</Link>}</div>
      <ProductForm key={p ? `${p.id}-${p.variants.length}` : "baru"} categories={cats.map(({ id, name }) => ({ id, name }))} initial={p && {
        id: p.id, name: p.name, category_id: p.category_id, description: p.description, material: p.material, weight_g: p.weight_g, image_url: p.image_url ?? "", gallery: p.gallery, supplier_url: p.supplier_url ?? "", active: p.active, featured: p.featured,
        variants: p.variants.map((v) => ({ id: v.id, color: v.color, color_hex: v.color_hex, size: v.size, price: v.base_price, compare_price: v.base_compare, stock: v.stock, buffer: v.buffer, image_url: v.image_url ?? "", active: v.active })) }} />
    </div>
  );
}
