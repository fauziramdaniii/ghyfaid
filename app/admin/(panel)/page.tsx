import Link from "next/link";
import { Badge } from "@/components/admin/Badge";
import { requireAdmin } from "@/lib/auth";
import { Icon } from "@/components/Icon";
import { query } from "@/lib/db";
import { rupiah, STATUS, tanggal } from "@/lib/format";
import { expireOverdue } from "@/lib/orders";

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string | string[]; q?: string | string[] }> }) {
  await requireAdmin();
  await expireOverdue();
  const s = await searchParams;
  const status = typeof s.status === "string" && STATUS[s.status] ? s.status : null, q = typeof s.q === "string" ? s.q.trim() : "";
  const [counts, orders] = await Promise.all([
    query<{ status: string; n: number }>("select status, count(*)::int as n from orders group by status"),
    query(`select * from orders where ($1::text is null or status = $1) and ($2 = '' or code ilike '%'||$2||'%' or name ilike '%'||$2||'%' or phone like '%'||$2||'%')
      order by created_at desc limit 200`, [status, q]),
  ]);
  const count = (k: string) => counts.find((c) => c.status === k)?.n ?? 0;
  return (
    <div className="gap">
      <div className="bar"><h1>Pesanan</h1><form className="search" role="search"><Icon name="search" /><input name="q" type="search" defaultValue={q} placeholder="Nomor, nama, atau HP" aria-label="Cari pesanan" /></form></div>
      <nav className="tabs" aria-label="Status">
        <Link href="/admin" aria-current={!status ? "page" : undefined}>Semua</Link>
        {Object.entries(STATUS).map(([k, v]) => <Link key={k} href={`/admin?status=${k}`} aria-current={status === k ? "page" : undefined}>{v} ({count(k)})</Link>)}
      </nav>
      {orders.length ? (
        <div className="tbl"><table>
          <thead><tr><th>Pesanan</th><th>Pembeli</th><th>Status</th><th className="n">Total</th><th>Masuk</th></tr></thead>
          <tbody>{orders.map((o) => <tr key={o.id}><td><Link href={`/admin/pesanan/${o.code}`}>{o.code}</Link></td><td>{o.name}<br /><small>{o.city}</small></td><td><Badge>{STATUS[o.status]}</Badge>{o.needs_check && <><br /><b className="error">Perlu dicek</b></>}</td><td className="n">{rupiah(o.total)}</td><td>{tanggal(o.created_at)}</td></tr>)}</tbody>
        </table></div>
      ) : <p className="panel">Belum ada pesanan di sini.</p>}
    </div>
  );
}
