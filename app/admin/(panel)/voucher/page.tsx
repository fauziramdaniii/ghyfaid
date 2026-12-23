import Link from "next/link";
import { Badge } from "@/components/admin/Badge";
import { requireAdmin } from "@/lib/auth";
import { periodState, rupiah, tanggal } from "@/lib/format";
import { voucherLabel } from "@/lib/voucher-rule";
import { vouchers } from "@/lib/vouchers";
export default async function Page() {
  await requireAdmin();
  const list = await vouchers();
  return (
    <div className="gap">
      <div className="bar"><h1>Voucher</h1><Link href="/admin/voucher/baru" className="btn">Buat voucher</Link></div>
      <p className="lead">Pembeli memasukkan kodenya saat checkout, satu voucher per pesanan.</p>
      {list.length ? <div className="tbl"><table>
        <thead><tr><th>Kode</th><th>Potongan</th><th className="n">Minimal belanja</th><th className="n">Terpakai</th><th>Berlaku sampai</th><th>Status</th></tr></thead>
        <tbody>{list.map((v) => { const s = periodState(v); return <tr key={v.id}><td><Link href={`/admin/voucher/${v.id}`}>{v.code}</Link></td><td>{voucherLabel(v)}</td><td className="n">{v.min_subtotal ? rupiah(v.min_subtotal) : "Tidak ada"}</td><td className="n">{v.used}{v.quota && ` dari ${v.quota}`}</td><td>{v.ends_at ? tanggal(v.ends_at) : "Tanpa batas"}</td><td><Badge>{s === "Berjalan" && v.quota && v.used >= v.quota ? "Kuota habis" : s}</Badge></td></tr>; })}</tbody>
      </table></div> : <p className="panel">Belum ada voucher.</p>}
    </div>
  );
}
