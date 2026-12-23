"use client";
import { useEffect, useMemo, useState } from "react";
import { priceCart, type CartLine } from "@/app/(shop)/actions";
import { useCart } from "@/lib/cart-store";

/** Isi keranjang dengan harga dan stok terbaru dari server. lines = null selama memuat. */
export function useCartLines() {
  const items = useCart();
  const ids = items.map((i) => i.id).join(",");
  const [data, setData] = useState<CartLine[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    setFailed(false);
    priceCart(ids ? ids.split(",").map((id) => ({ id: Number(id), qty: 1 })) : []).then((d) => live && setData(d), () => live && setFailed(true));
    return () => { live = false; };
  }, [ids]);
  return useMemo(() => {
    const ready = data && items.every((i) => data.some((d) => d.id === i.id));
    const lines = data ? items.flatMap((i) => { const d = data.find((x) => x.id === i.id); return d ? [{ ...d, qty: i.qty }] : []; }) : null;
    return { items, lines, failed, missing: data && !ready ? items.filter((i) => !data.some((d) => d.id === i.id)) : [], subtotal: lines?.reduce((n, l) => n + l.price * l.qty, 0) ?? 0, ok: !!lines?.length && !!ready && lines.every((l) => l.qty <= l.available) };
  }, [items, data, failed]);
}
