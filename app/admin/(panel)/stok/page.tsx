import { StockForm } from "@/components/admin/Forms";
import { requireAdmin } from "@/lib/auth";
import { products } from "@/lib/catalog";
export default async function Page() {
  await requireAdmin();
  const rows = (await products({ includeInactive: true })).filter((p) => p.active).flatMap((p) => p.variants.filter((v) => v.active).map((v) => ({
    id: v.id, name: p.name, label: `${v.color}, ${v.size}`, hex: v.color_hex, stock: v.stock, buffer: v.buffer, reserved: v.reserved, available: v.available, supplier: p.supplier_url })));
  return (
    <div className="gap">
      <h1>Stok</h1>
      <p className="lead">Isi “Stok supplier” sesuai angka di Tokopedia. Yang bisa dijual adalah stok itu dikurangi cadangan dan pesanan yang belum diproses.</p>
      <StockForm rows={rows} />
    </div>
  );
}
