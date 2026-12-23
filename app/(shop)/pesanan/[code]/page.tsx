import { notFound } from "next/navigation";
import { Art } from "@/components/Art";
import { rupiah, STATUS, tanggal } from "@/lib/format";
import { expireOverdue, getOrder } from "@/lib/orders";

export const metadata = { title: "Pesanan", robots: { index: false }, referrer: "no-referrer" as const };
const STEPS = ["menunggu_bayar", "dibayar", "diproses", "dikirim", "selesai"];

export default async function Page({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ t?: string | string[] }> }) {
  const { code } = await params, { t } = await searchParams;
  if (typeof t !== "string") notFound();
  await expireOverdue();
  const o = await getOrder(code, t);
  if (!o) notFound();
  const at = STEPS.indexOf(o.status);
  const when = (s: string) => o.events.findLast((e) => e.status === s)?.created_at;
  return (
    <section className="fokus wrap page">
      <h1>{STATUS[o.status]}</h1>
      <p className="lead">Pesanan <b>{o.code}</b>. Simpan nomor ini untuk melacak pesanan.</p>
      {o.status === "menunggu_bayar" && o.payment_url && (
        <div className="callout"><p>Bayar <b>{rupiah(o.total)}</b> sebelum {tanggal(o.expires_at)}. Stok kamu ditahan sampai waktu itu.</p><a className="btn" href={o.payment_url}>Bayar sekarang</a></div>)}
      {o.status === "kedaluwarsa" && <p className="callout">Pesanan ini ditutup karena belum dibayar sampai batas waktunya. Kamu bisa memesan lagi dari katalog.</p>}
      <div className="two">
        <div>
          {at >= 0 && <ol className="steps">{STEPS.map((s, i) => <li key={s} className={i <= at ? "done" : ""} aria-current={i === at ? "step" : undefined}><b>{STATUS[s]}</b>{i <= at && when(s) && <small>{tanggal(when(s))}</small>}</li>)}</ol>}
          {o.waybill && <p className="callout"><span>Resi {o.courier_label}: <b>{o.waybill}</b></span></p>}
          <h2>Dikirim ke</h2>
          <address>{o.name}<br />{o.address}<br />{o.district}, {o.city}, {o.province} {o.postal_code}</address>
        </div>
        <aside className="sum">
          <h2>Rincian</h2>
          {o.items.map((i) => <div key={i.id} className="row mini"><Art src={i.image_url} color={i.color_hex} kind={i.category_slug} alt="" /><span>{i.product_name}<small>{i.variant_label} × {i.qty}</small></span><span>{rupiah(i.price * i.qty)}</span></div>)}
          <hr />
          {o.discount > 0 && <p className="row"><span>Voucher<small>{o.voucher_code}</small></span><span>-{rupiah(o.discount)}</span></p>}
          <p className="row"><span>Ongkir<small>{o.courier_label}</small></span><span>{rupiah(o.shipping_cost)}</span></p>
          {o.shipping_discount > 0 && <p className="row"><span>Potongan ongkir<small>{o.voucher_code}</small></span><span>-{rupiah(o.shipping_discount)}</span></p>}
          <p className="row total"><span>Total</span><b>{rupiah(o.total)}</b></p>
        </aside>
      </div>
    </section>
  );
}
