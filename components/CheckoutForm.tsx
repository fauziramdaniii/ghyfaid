"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { checkout, rates } from "@/app/(shop)/actions";
import { cart } from "@/lib/cart-store";
import { rupiah } from "@/lib/format";
import type { Rate } from "@/lib/shipping";
import { useCartLines } from "./useCartLines";

const PROV = "Aceh,Bali,Banten,Bengkulu,DI Yogyakarta,DKI Jakarta,Gorontalo,Jambi,Jawa Barat,Jawa Tengah,Jawa Timur,Kalimantan Barat,Kalimantan Selatan,Kalimantan Tengah,Kalimantan Timur,Kalimantan Utara,Kepulauan Bangka Belitung,Kepulauan Riau,Lampung,Maluku,Maluku Utara,Nusa Tenggara Barat,Nusa Tenggara Timur,Papua,Papua Barat,Papua Barat Daya,Papua Pegunungan,Papua Selatan,Papua Tengah,Riau,Sulawesi Barat,Sulawesi Selatan,Sulawesi Tengah,Sulawesi Tenggara,Sulawesi Utara,Sumatera Barat,Sumatera Selatan,Sumatera Utara".split(",");

export function CheckoutForm() {
  const { items, lines, subtotal, ok, failed } = useCartLines();
  const [postal, setPostal] = useState("");
  const [opts, setOpts] = useState<Rate[] | null>(null);
  const [courier, setCourier] = useState("");
  const [rateMsg, setRateMsg] = useState("Isi kode pos untuk melihat ongkir.");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const leaving = useRef(false);
  const itemsKey = JSON.stringify(items);

  useEffect(() => {
    if (leaving.current) return;
    setOpts(null); setCourier("");
    if (!/^\d{5}$/.test(postal) || itemsKey === "[]") { setRateMsg("Isi kode pos untuk melihat ongkir."); return; }
    let live = true;
    setRateMsg("Menghitung ongkir...");
    rates(JSON.parse(itemsKey), postal).then((r) => {
      if (!live) return;
      if ("rates" in r && r.rates) { setOpts(r.rates); setCourier(`${r.rates[0].code}:${r.rates[0].service}`); setRateMsg(""); }
      else setRateMsg(r.error!);
    }, () => live && setRateMsg("Ongkir belum bisa dihitung. Periksa koneksi lalu coba lagi."));
    return () => { live = false; };
  }, [postal, itemsKey]);

  const ship = opts?.find((r) => `${r.code}:${r.service}` === courier);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ship) { setError("Isi kode pos dan pilih kurir dulu."); return; }
    setBusy(true); setError("");
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    try {
      const r = await checkout({ ...f, items, courier, expectedTotal: subtotal + ship.price });
      if ("error" in r) { setError(r.error); setBusy(false); return; }
      leaving.current = true;
      cart.clear();
      window.location.assign(r.url);
    } catch { setError("Koneksi terputus. Periksa halaman Lacak pesanan sebelum mencoba lagi."); setBusy(false); }
  }
  if (leaving.current) return <p className="lead">Membuka halaman pembayaran...</p>;
  if (failed) return <p className="error" role="alert">Keranjang belum bisa dimuat. Muat ulang halaman.</p>;
  if (!lines) return <p className="lead">Memuat keranjang...</p>;
  if (!ok) return <div className="empty"><p>{items.length ? "Ada barang di keranjang yang stoknya berubah." : "Keranjangmu masih kosong."}</p><Link href={items.length ? "/keranjang" : "/produk"} className="btn">{items.length ? "Periksa keranjang" : "Pilih hijab"}</Link></div>;
  return (
    <form className="two" onSubmit={submit}>
      <div className="fields">
        <h2>Penerima</h2>
        <label>Nama lengkap<input name="name" required minLength={2} maxLength={80} autoComplete="name" /></label>
        <label>Nomor HP<input name="phone" required type="tel" inputMode="tel" autoComplete="tel" placeholder="0812..." /></label>
        <label>Email<input name="email" required type="email" autoComplete="email" /></label>
        <h2>Alamat pengiriman</h2>
        <label className="full">Alamat lengkap<textarea name="address" required minLength={8} maxLength={300} rows={3} autoComplete="street-address" placeholder="Jalan, nomor rumah, RT/RW, kelurahan" /></label>
        <label>Provinsi<select name="province" required defaultValue=""><option value="" disabled>Pilih provinsi</option>{PROV.map((p) => <option key={p}>{p}</option>)}</select></label>
        <label>Kota atau kabupaten<input name="city" required autoComplete="address-level2" /></label>
        <label>Kecamatan<input name="district" required /></label>
        <label>Kode pos<input name="postal_code" required inputMode="numeric" pattern="\d{5}" maxLength={5} autoComplete="postal-code" value={postal} onChange={(e) => setPostal(e.target.value.replace(/\D/g, ""))} /></label>
        <label className="full">Catatan (boleh kosong)<input name="note" maxLength={200} /></label>
        <h2>Kurir</h2>
        <div className="full" aria-live="polite">
          {rateMsg && <p className="hint">{rateMsg}</p>}
          <div className="options">{opts?.map((r) => { const k = `${r.code}:${r.service}`; return (
            <label key={k}><input type="radio" name="kurir" checked={courier === k} onChange={() => setCourier(k)} /><span><b>{r.label}</b><small>{r.duration}</small></span><b>{rupiah(r.price)}</b></label>); })}</div>
        </div>
      </div>
      <aside className="sum">
        <h2>Ringkasan</h2>
        {lines.map((l) => <p key={l.id} className="row"><span>{l.name}<small>{l.color}, {l.size} × {l.qty}</small></span><span>{rupiah(l.price * l.qty)}</span></p>)}
        <hr />
        <p className="row"><span>Subtotal</span><span>{rupiah(subtotal)}</span></p>
        <p className="row"><span>Ongkir</span><span>{ship ? rupiah(ship.price) : "Belum dihitung"}</span></p>
        <p className="row total"><span>Total</span><b>{rupiah(subtotal + (ship?.price ?? 0))}</b></p>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn wide" disabled={busy || !ship}>{busy ? "Membuat pesanan..." : "Bayar sekarang"}</button>
        <p className="hint">QRIS, virtual account, dan e-wallet dipilih di halaman berikutnya.</p>
      </aside>
    </form>
  );
}
