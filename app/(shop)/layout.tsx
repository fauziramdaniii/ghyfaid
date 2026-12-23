import Link from "next/link";
import { CartLink } from "@/components/CartLink";
import { categories } from "@/lib/catalog";
import { paymentIsMock } from "@/lib/payment";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const cats = await categories();
  const wa = process.env.WHATSAPP;
  return (
    <>
      <a className="skip" href="#isi">Langsung ke isi</a>
      {paymentIsMock() && <p className="demo">Mode uji coba. Pesanan tidak dikirim.</p>}
      <header className="top">
        <div className="wrap top-row">
          <Link href="/" className="logo">Ghyfa<span> ID</span></Link>
          <form action="/produk" className="search" role="search">
            <input name="q" type="search" placeholder="Cari hijab atau warna" aria-label="Cari produk" />
          </form>
          <CartLink />
        </div>
        <nav className="wrap cats" aria-label="Kategori">
          <Link href="/produk">Semua</Link>
          {cats.map((c) => <Link key={c.id} href={`/kategori/${c.slug}`}>{c.name}</Link>)}
        </nav>
      </header>
      <main id="isi">{children}</main>
      <footer className="foot">
        <div className="wrap foot-row">
          <p className="logo">Ghyfa<span> ID</span></p>
          <nav aria-label="Bantuan">
            <Link href="/lacak">Lacak pesanan</Link>
            <Link href="/produk">Semua produk</Link>
            {wa && <a href={`https://wa.me/${wa}`}>Chat WhatsApp</a>}
          </nav>
        </div>
      </footer>
    </>
  );
}
