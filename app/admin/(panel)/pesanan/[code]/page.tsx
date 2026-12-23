import Link from "next/link";
import { notFound } from "next/navigation";
import { MoveOrder } from "@/components/admin/Forms";
import { Badge } from "@/components/admin/Badge";
import { requireAdmin } from "@/lib/auth";
import { rupiah, STATUS, tanggal } from "@/lib/format";
import { getOrder } from "@/lib/orders";

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  await requireAdmin();
  const o = await getOrder((await params).code);
  if (!o) notFound();
  return (
    <div className="gap">
      <p><Link href="/admin">Semua pesanan</Link></p>
      <div className="bar"><h1>{o.code}</h1><Badge>{STATUS[o.status]}</Badge></div>
      {o.needs_check && <p className="warn">Pembayaran masuk setelah pesanan ditutup. Pastikan stoknya masih ada di supplier sebelum diproses, atau batalkan dan kembalikan uangnya.</p>}
      <div className="two">
        <div className="gap">
          <div className="tbl"><table>
            <thead><tr><th>Barang</th><th className="n">Jumlah</th><th className="n">Harga</th><th>Supplier</th></tr></thead>
            <tbody>{o.items.map((i) => <tr key={i.id}><td><b>{i.product_name}</b><br />{i.variant_label}</td><td className="n">{i.qty}</td><td className="n">{rupiah(i.price)}{i.base_price > i.price && <><br /><small><s>{rupiah(i.base_price)}</s></small></>}</td><td>{i.supplier_url ? <a href={i.supplier_url} target="_blank" rel="noreferrer">Buka supplier</a> : "Belum diisi"}</td></tr>)}</tbody>
          </table></div>
          <section className="panel"><h2>Kirim ke</h2><address>{o.name}<br />{o.phone}<br />{o.email}<br />{o.address}<br />{o.district}, {o.city}, {o.province} {o.postal_code}</address>{o.note && <p>Catatan: {o.note}</p>}</section>
          <section className="panel"><h2>Riwayat</h2>{o.events.map((e) => <p key={e.id}>{tanggal(e.created_at)}: {STATUS[e.status]}{e.note && ` (${e.note})`}</p>)}</section>
        </div>
        <div className="gap">
          <MoveOrder key={o.status} code={o.code} status={o.status} paid={!!o.paid_at} />
          <section className="panel">
            <p className="row"><span>Subtotal</span><span>{rupiah(o.subtotal)}</span></p>
            {o.discount > 0 && <p className="row"><span>Voucher<small>{o.voucher_code}</small></span><span>-{rupiah(o.discount)}</span></p>}
            <p className="row"><span>Ongkir<small>{o.courier_label}, {o.weight_g} gram</small></span><span>{rupiah(o.shipping_cost)}</span></p>
            {o.shipping_discount > 0 && <p className="row"><span>Potongan ongkir<small>{o.voucher_code}, ditanggung toko</small></span><span>-{rupiah(o.shipping_discount)}</span></p>}
            <p className="row total"><span>Total</span><b>{rupiah(o.total)}</b></p>
            <p className="hint">Pembayaran: {o.paid_at ? `${o.payment_type}, ${tanggal(o.paid_at)}` : "belum masuk"}</p>
            {o.waybill && <p>Resi: <b>{o.waybill}</b></p>}
          </section>
        </div>
      </div>
    </div>
  );
}
