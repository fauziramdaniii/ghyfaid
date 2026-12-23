import Link from "next/link";
import { Badge } from "@/components/admin/Badge";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { periodState, tanggal } from "@/lib/format";
export default async function Page() {
  await requireAdmin();
  const list = await query("select p.*, (select count(*) from promo_products x where x.promo_id = p.id)::int as n from promos p order by p.created_at desc, p.id desc");
  return (
    <div className="gap">
      <div className="bar"><h1>Promo</h1><Link href="/admin/promo/baru" className="btn">Buat promo</Link></div>
      <p className="lead">Harga di toko turun sendiri selama promo berjalan, lalu kembali normal setelah selesai.</p>
      {list.length ? <div className="tbl"><table>
        <thead><tr><th>Promo</th><th className="n">Diskon</th><th>Produk</th><th>Mulai</th><th>Selesai</th><th>Status</th></tr></thead>
        <tbody>{list.map((p) => <tr key={p.id}><td><Link href={`/admin/promo/${p.id}`}>{p.name}</Link></td><td className="n">{p.percent}%</td><td>{p.all_products ? "Semua produk" : `${p.n} produk`}</td><td>{tanggal(p.starts_at)}</td><td>{p.ends_at ? tanggal(p.ends_at) : "Tanpa batas"}</td><td><Badge>{periodState(p as any)}</Badge></td></tr>)}</tbody>
      </table></div> : <p className="panel">Belum ada promo.</p>}
    </div>
  );
}
