"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CartLink } from "./CartLink";
import { Icon } from "./Icon";

const Search = ({ id }: { id: string }) => (
  <form action="/produk" className="search" role="search">
    <Icon name="search" />
    <input id={id} name="q" type="search" placeholder="Cari hijab atau warna" aria-label="Cari produk" />
  </form>
);

export function Nav({ cats }: { cats: { slug: string; name: string }[] }) {
  const path = usePathname();
  const menu = useRef<HTMLDialogElement>(null);
  const [find, setFind] = useState(false);
  useEffect(() => { menu.current?.close(); setFind(false); }, [path]);
  useEffect(() => { if (find) document.getElementById("cari-hp")?.focus(); }, [find]);
  const links = <>
    <Link href="/produk?promo=ya">Diskon</Link>
    <Link href="/#terbaru">Terbaru</Link>
    <Link href="/lacak">Lacak pesanan</Link>
  </>;
  return (
    <header className="top">
      <div className="wrap top-row">
        <button className="icon-btn only-m" aria-label="Buka menu" onClick={() => menu.current?.showModal()}><Icon name="menu" /></button>
        <Link href="/" className="logo"><img src="/logo-ghyfaid.webp" alt="Ghyfa ID" width={652} height={114} /></Link>
        <nav className="menu" aria-label="Utama">
          <div className="drop">
            <Link href="/produk">Belanja <Icon name="down" /></Link>
            <div className="drop-list">
              <Link href="/produk">Semua hijab</Link>
              {cats.map((c) => <Link key={c.slug} href={`/kategori/${c.slug}`}>{c.name}</Link>)}
            </div>
          </div>
          {links}
        </nav>
        <Search id="cari" />
        <button className="icon-btn only-m push" aria-label="Cari" aria-expanded={find} onClick={() => setFind(!find)}><Icon name="search" /></button>
        <Link href="/akun" className="icon-btn" aria-label="Akun saya"><Icon name="user" /></Link>
        <CartLink />
      </div>
      {find && <div className="wrap find"><Search id="cari-hp" /></div>}
      <dialog ref={menu} className="sheet" aria-label="Menu" onClick={(e) => { if (e.target === e.currentTarget || (e.target as Element).closest("a")) menu.current?.close(); }}>
        <nav className="sheet-in" aria-label="Menu">
          <div className="bar"><img src="/logo-ghyfaid.webp" alt="" width={132} height={23} /><button className="icon-btn" aria-label="Tutup menu" onClick={() => menu.current?.close()}><Icon name="close" /></button></div>
          <Link href="/produk">Semua hijab</Link>
          {cats.map((c) => <Link key={c.slug} href={`/kategori/${c.slug}`}>{c.name}</Link>)}
          <hr />
          {links}
        </nav>
      </dialog>
    </header>
  );
}
