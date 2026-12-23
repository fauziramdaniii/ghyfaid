"use client";
import Link from "next/link";
import { cart } from "@/lib/cart-store";
import { rupiah } from "@/lib/format";
import { Art } from "./Art";
import { Icon } from "./Icon";
import { useCartLines } from "./useCartLines";

export function CartView() {
  const { items, lines, missing, subtotal, ok, failed } = useCartLines();
  if (failed) return <p className="error" role="alert">Keranjang belum bisa dimuat. Periksa koneksi lalu muat ulang halaman.</p>;
  if (!lines) return <p className="lead">Memuat keranjang...</p>;
  if (!items.length) return <div className="empty"><p>Keranjangmu masih kosong.</p><Link href="/produk" className="btn">Pilih hijab</Link></div>;
  return (
    <div className="two cart">
      <ul className="lines">
        {missing.map((m) => <li key={m.id} className="line"><p className="error">Satu produk sudah tidak dijual.</p><button className="link" onClick={() => cart.set(m.id, 0)}>Hapus</button></li>)}
        {lines.map((l) => (
          <li key={l.id} className="line">
            <Link href={`/produk/${l.slug}`} className="thumb"><Art src={l.image_url} color={l.color_hex} kind={l.kind} alt={l.name} /></Link>
            <div className="line-body">
              <Link href={`/produk/${l.slug}`}><b>{l.name}</b></Link>
              <span className="hint">{l.color}, {l.size}</span>
              <span className="price">{rupiah(l.price)} {l.compare && l.compare > l.price && <s>{rupiah(l.compare)}</s>}</span>
              {l.qty > l.available && <span className="error">{l.available ? `Stok tinggal ${l.available}, kurangi jumlahnya.` : "Stok habis, hapus dari keranjang."}</span>}
              <div className="qty">
                <button aria-label={`Kurangi ${l.name}`} onClick={() => cart.set(l.id, l.qty - 1)} disabled={l.qty <= 1}>−</button>
                <output>{l.qty}</output>
                <button aria-label={`Tambah ${l.name}`} onClick={() => cart.set(l.id, l.qty + 1)} disabled={l.qty >= l.available}>+</button>
              </div>
              <button className="link drop-line" aria-label={`Hapus ${l.name}`} onClick={() => cart.set(l.id, 0)}>Hapus</button>
            </div>
          </li>))}
      </ul>
      <aside className="sum">
        <h2>Ringkasan belanja</h2>
        <p className="row"><span>Subtotal</span><b>{rupiah(subtotal)}</b></p>
        <p className="hint">Voucher dan ongkir dihitung di langkah berikutnya.</p>
        {ok ? <Link href="/checkout" className="btn wide go">Lanjut ke checkout<Icon name="arrow" /></Link> : <button className="btn wide" disabled>Lanjut ke checkout</button>}
      </aside>
    </div>
  );
}
