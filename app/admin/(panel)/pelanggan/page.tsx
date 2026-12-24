import { ResetLink } from "@/components/admin/ResetLink";
import { Icon } from "@/components/Icon";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { tanggal } from "@/lib/format";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  await requireAdmin();
  const s = await searchParams, q = typeof s.q === "string" ? s.q.trim() : "";
  const rows = await query(`select c.id, c.name, c.email, c.phone, c.created_at, (select count(*)::int from orders o where o.customer_id = c.id) as orders from customers c
    where $1 = '' or c.name ilike '%'||$1||'%' or c.email ilike '%'||$1||'%' or c.phone like '%'||$1||'%' order by c.created_at desc limit 200`, [q]);
  return (
    <div className="gap">
      <div className="bar"><h1>Pelanggan</h1><form className="search" role="search"><Icon name="search" /><input name="q" type="search" defaultValue={q} placeholder="Nama, email, atau HP" aria-label="Cari pelanggan" /></form></div>
      <p className="hint">Untuk pelanggan yang lupa password. Kirim tautannya hanya kalau permintaannya datang dari nomor HP yang terdaftar.</p>
      {rows.length ? (
        <div className="tbl"><table>
          <thead><tr><th>Pelanggan</th><th>Nomor HP</th><th className="n">Pesanan</th><th>Terdaftar</th><th>Lupa password</th></tr></thead>
          <tbody>{rows.map((c) => <tr key={c.id}><td><b>{c.name}</b><br /><small>{c.email}</small></td><td>{c.phone}</td><td className="n">{c.orders}</td><td>{tanggal(c.created_at)}</td><td><ResetLink id={c.id} phone={c.phone} /></td></tr>)}</tbody>
        </table></div>
      ) : <p className="panel">Belum ada pelanggan di sini.</p>}
    </div>
  );
}
