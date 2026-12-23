"use client";
import Link from "next/link";
import { justAdded, useCart } from "@/lib/cart-store";
export function CartLink() {
  const n = useCart().reduce((a, i) => a + i.qty, 0);
  return (
    <Link href="/keranjang" className="cart-link" aria-label={`Keranjang, ${n} barang`}>
      <svg key={n} className={justAdded() ? "bump" : undefined} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 10V7a3 3 0 0 1 6 0v3" strokeLinecap="round" /></svg>
      {n > 0 && <b>{n}</b>}
    </Link>
  );
}
