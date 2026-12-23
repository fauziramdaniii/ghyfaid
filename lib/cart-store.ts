"use client";
import { useSyncExternalStore } from "react";
export type CartItem = { id: number; qty: number };
const KEY = "ghyfa-keranjang", EMPTY: CartItem[] = [];
let raw: string | null = null, cached: CartItem[] = EMPTY;
let addedAt = 0;
/** Benar sesaat setelah barang ditambahkan, untuk gerakan kecil di ikon keranjang. */
export const justAdded = () => Date.now() - addedAt < 800;
const subs = new Set<() => void>();

function read(): CartItem[] {
  let now: string | null = null;
  try { now = localStorage.getItem(KEY); } catch {}
  if (now === raw) return cached;
  raw = now;
  try {
    const v = JSON.parse(now ?? "[]");
    cached = Array.isArray(v) ? v.filter((i) => Number.isInteger(i?.id) && Number.isInteger(i?.qty) && i.qty > 0) : EMPTY;
  } catch { cached = EMPTY; }
  return cached;
}
function write(items: CartItem[]) {
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch {}
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => {
  subs.add(f); window.addEventListener("storage", f);
  return () => { subs.delete(f); window.removeEventListener("storage", f); };
};
export const useCart = () => useSyncExternalStore(subscribe, read, () => EMPTY);
export const cart = {
  add(id: number, max: number, n = 1) {
    const items = read(), cur = items.find((i) => i.id === id);
    if ((cur?.qty ?? 0) + n > max) return false;
    addedAt = Date.now();
    write(cur ? items.map((i) => (i.id === id ? { ...i, qty: i.qty + n } : i)) : [...items, { id, qty: n }]);
    return true;
  },
  set: (id: number, qty: number) => write(qty < 1 ? read().filter((i) => i.id !== id) : read().map((i) => (i.id === id ? { id, qty } : i))),
  clear: () => write([]),
};
