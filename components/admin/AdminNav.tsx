"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
const MENU = [["/admin", "Pesanan"], ["/admin/produk", "Produk"], ["/admin/stok", "Stok"], ["/admin/pelanggan", "Pelanggan"], ["/admin/voucher", "Voucher"], ["/admin/promo", "Promo"], ["/admin/laporan", "Laporan"]];
export function AdminNav() {
  const path = usePathname(), ref = useRef<HTMLElement>(null);
  // Di HP menunya bisa digeser, jadi menu yang aktif dibawa ke tengah.
  useEffect(() => { const n = ref.current, a = n?.querySelector<HTMLElement>("[aria-current]"); if (n && a) n.scrollLeft = a.offsetLeft - (n.clientWidth - a.offsetWidth) / 2; }, [path]);
  const on = (href: string) => (href === "/admin" ? path === href || path.startsWith("/admin/pesanan") : path.startsWith(href));
  return <nav ref={ref} className="adm-nav" aria-label="Admin">{MENU.map(([href, label]) => <Link key={href} href={href} aria-current={on(href) ? "page" : undefined}>{label}</Link>)}</nav>;
}
