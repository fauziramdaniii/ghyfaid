import Link from "next/link";
import { SalesChart } from "@/components/admin/SalesChart";
import { requireAdmin } from "@/lib/auth";
import { rupiah } from "@/lib/format";
import { paymentIsMock } from "@/lib/payment";
import { byPayment, byProduct, byVariant, byVoucher, daily, presets, previous, readRange, totals } from "@/lib/report";

const Table = ({ title, head, rows, empty }: { title: string; head: string[]; rows: (string | number)[][]; empty: string }) => (
  <section className="gap" style={{ gap: 10 }}><h2>{title}</h2>{rows.length ? <div className="tbl"><table>
    <thead><tr>{head.map((h, i) => <th key={h} className={i ? "n" : undefined}>{h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={j ? "n" : undefined}>{c}</td>)}</tr>)}</tbody>
  </table></div> : <p className="panel">{empty}</p>}</section>
);
const pay = (s: string) => ({ qris: "QRIS", bank_transfer: "Virtual account", echannel: "Mandiri Bill", gopay: "GoPay", shopeepay: "ShopeePay", credit_card: "Kartu", cstore: "Gerai", simulasi: "Simulasi" })[s] ?? s;

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const s = await searchParams, r = readRange(s.dari, s.sampai), prev = previous(r);
  const [t, before, days, products, variants, vouchers, payments] = await Promise.all([totals(r), totals(prev), daily(r), byProduct(r), byVariant(r), byVoucher(r), byPayment(r)]);
  const change = (now: number, old: number) => {
    if (!old) return `${r.days} hari sebelumnya: belum ada`;
    const p = Math.round(((now - old) / old) * 100);
    return p === 0 ? `Sama dengan ${r.days} hari sebelumnya` : `${p > 0 ? "Naik" : "Turun"} ${Math.abs(p)}% dari ${r.days} hari sebelumnya`;
  };
  const avg = (x: typeof t) => (x.orders ? Math.round(x.net / x.orders) : 0);
  const qs = `dari=${r.from}&sampai=${r.to}`;
  return (
    <div className="gap">
      <div className="bar"><h1>Laporan penjualan</h1><a className="btn ghost" href={`/admin/laporan/csv?${qs}`}>Unduh CSV</a></div>
      <nav className="tabs" aria-label="Rentang waktu">{presets().map((p) => <Link key={p.label} href={`/admin/laporan?dari=${p.from}&sampai=${p.to}`} aria-current={p.from === r.from && p.to === r.to ? "page" : undefined}>{p.label}</Link>)}</nav>
      <form key={qs} className="range"><label>Dari<input type="date" name="dari" defaultValue={r.from} required /></label><label>Sampai<input type="date" name="sampai" defaultValue={r.to} required /></label><button className="btn ghost">Terapkan</button></form>
      {paymentIsMock() && <p className="warn">Pembayaran masih simulasi, jadi angka di sini berasal dari pesanan uji coba. Pesanan ini tidak ikut dihitung setelah Midtrans aktif.</p>}
      <div className="kpis">
        <div className="panel"><span>Penjualan bersih</span><b>{rupiah(t.net)}</b><small>{change(t.net, before.net)}</small></div>
        <div className="panel"><span>Pesanan dibayar</span><b>{t.orders}</b><small>{change(t.orders, before.orders)}</small></div>
        <div className="panel"><span>Barang terjual</span><b>{t.qty}</b><small>{change(t.qty, before.qty)}</small></div>
        <div className="panel"><span>Rata-rata per pesanan</span><b>{rupiah(avg(t))}</b><small>{change(avg(t), avg(before))}</small></div>
      </div>
      <section className="panel"><h2>Penjualan bersih per hari</h2><SalesChart days={days} /></section>
      <div className="two">
        <Table title="Produk terlaris" head={["Produk", "Terjual", "Nilai"]} rows={products.map((x) => [x.name, x.qty, rupiah(x.amount)])} empty="Belum ada penjualan di rentang ini." />
        <section className="panel">
          <h2>Rincian uang</h2>
          <p className="row"><span>Harga barang<small>setelah promo</small></span><span>{rupiah(t.subtotal)}</span></p>
          <p className="row"><span>Potongan voucher</span><span>{t.discount ? "-" : ""}{rupiah(t.discount)}</span></p>
          <p className="row"><b>Penjualan bersih</b><b>{rupiah(t.net)}</b></p>
          <p className="row"><span>Ongkir</span><span>{rupiah(t.shipping)}</span></p>
          <p className="row"><span>Potongan ongkir<small>ditanggung toko</small></span><span>{t.shipping_discount ? "-" : ""}{rupiah(t.shipping_discount)}</span></p>
          <hr />
          <p className="row"><b>Dibayar pembeli</b><b>{rupiah(t.received)}</b></p>
          <p className="hint">Belum dikurangi biaya Midtrans dan harga modal. Potongan promo di rentang ini {rupiah(t.promo_cut)}.</p>
          {t.cancelled > 0 && <p className="hint">{t.cancelled} pesanan senilai {rupiah(t.cancelled_total)} dibatalkan setelah dibayar dan tidak dihitung.</p>}
        </section>
      </div>
      <Table title="10 varian terlaris" head={["Varian", "Terjual", "Nilai"]} rows={variants.map((x) => [`${x.name}, ${x.label}`, x.qty, rupiah(x.amount)])} empty="Belum ada penjualan di rentang ini." />
      <Table title="Voucher" head={["Kode", "Pesanan", "Total potongan", "Penjualan bersih"]} rows={vouchers.map((x) => [x.name, x.orders, rupiah(x.cut), rupiah(x.amount)])} empty="Belum ada voucher yang dipakai di rentang ini." />
      <Table title="Metode bayar" head={["Metode", "Pesanan", "Dibayar pembeli"]} rows={payments.map((x) => [pay(x.name), x.orders, rupiah(x.amount)])} empty="Belum ada pembayaran di rentang ini." />
    </div>
  );
}
