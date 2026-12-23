import Link from "next/link";
import { Badge } from "@/components/admin/Badge";
import { requireAdmin } from "@/lib/auth";
import { products } from "@/lib/catalog";
import { rupiah } from "@/lib/format";
export default async function Page() {
  await requireAdmin();
  const list = await products({ includeInactive: true });
  return (
    <div className="gap">
      <div className="bar"><h1>Produk</h1><Link href="/admin/produk/baru" className="btn">Tambah produk</Link></div>
      <div className="tbl"><table>
        <thead><tr><th>Produk</th><th>Kategori</th><th className="n">Harga mulai</th><th className="n">Varian</th><th className="n">Bisa dijual</th><th>Tampil</th></tr></thead>
        <tbody>{list.map((p) => <tr key={p.id}><td><Link href={`/admin/produk/${p.id}`}>{p.name}</Link></td><td>{p.category}</td><td className="n">{rupiah(p.price)}{p.promo && <><br /><small>diskon {p.promo}%</small></>}</td><td className="n">{p.variants.length}</td><td className="n">{p.available}</td><td><Badge>{p.active ? "Ya" : "Disembunyikan"}</Badge></td></tr>)}</tbody>
      </table></div>
    </div>
  );
}
