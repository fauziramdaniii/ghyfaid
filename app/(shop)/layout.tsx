import Link from "next/link";
import { Motion } from "@/components/Motion";
import { Nav } from "@/components/Nav";
import { categories, topPromo } from "@/lib/catalog";
import { paymentIsMock } from "@/lib/payment";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [cats, promo] = await Promise.all([categories(), topPromo()]);
  const wa = process.env.WHATSAPP;
  return (
    <div className="shop">
      <a className="skip" href="#isi">Langsung ke isi</a>
      {paymentIsMock() && <p className="demo">Mode uji coba. Pesanan tidak dikirim.</p>}
      {promo && <p className="promo-bar">Diskon sampai {promo}% untuk produk pilihan. <Link href="/produk?promo=ya">Lihat diskon</Link></p>}
      <Nav cats={cats.map(({ slug, name }) => ({ slug, name }))} />
      <main id="isi">{children}</main>
      <footer className="foot">
        <div className="wrap"><section className="ask" data-rise="">
          <h2>Sudah tahu warna yang kamu cari?</h2>
          <form action="/produk"><input name="q" required placeholder="Misalnya hazel atau navy" aria-label="Cari warna" /><button className="btn white">Cari hijab</button></form>
        </section></div>
        <div className="wrap foot-row">
          <div className="foot-brand"><img src="/logo-ghyfaid.webp" alt="Ghyfa ID" width={652} height={114} loading="lazy" /><p>Elegance in every thread</p></div>
          <nav aria-label="Belanja"><h3>Belanja</h3><Link href="/produk">Semua hijab</Link>{cats.map((c) => <Link key={c.id} href={`/kategori/${c.slug}`}>{c.name}</Link>)}</nav>
          <nav aria-label="Bantuan"><h3>Bantuan</h3><Link href="/akun">Akun saya</Link><Link href="/lacak">Lacak pesanan</Link><Link href="/keranjang">Keranjang</Link>{wa && <a href={`https://wa.me/${wa}`}>Chat WhatsApp</a>}</nav>
          <nav aria-label="Toko lain"><h3>Toko lain</h3><a href="https://shopee.co.id/ghyfaid">Shopee</a></nav>
        </div>
        <div className="wrap foot-end"><span>Ghyfa ID</span><span>QRIS, virtual account, dan e-wallet</span></div>
      </footer>
      <Motion />
    </div>
  );
}
