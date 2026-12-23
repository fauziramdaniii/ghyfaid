"use client";
import Link from "next/link";
import { useState } from "react";
import { cart, useCart } from "@/lib/cart-store";
import { rupiah } from "@/lib/format";
import { Art } from "./Art";

type V = { id: number; color: string; color_hex: string; size: string; price: number; compare_price: number | null; available: number; image_url: string | null };
export function Buy({ name, kind, image, variants, children }: { name: string; kind: string; image: string | null; variants: V[]; children: React.ReactNode }) {
  const [id, setId] = useState((variants.find((v) => v.available > 0) ?? variants[0]).id);
  const [msg, setMsg] = useState("");
  const inCart = useCart().find((i) => i.id === id)?.qty ?? 0;
  const v = variants.find((x) => x.id === id)!;
  const colors = [...new Map(variants.map((x) => [x.color, x.color_hex]))];
  const sizes = variants.filter((x) => x.color === v.color);
  const pick = (x: V) => { setId(x.id); setMsg(""); };
  const pickColor = (c: string) => {
    const o = variants.filter((x) => x.color === c);
    pick(o.find((x) => x.size === v.size && x.available > 0) ?? o.find((x) => x.available > 0) ?? o[0]);
  };
  const soldColor = (c: string) => !variants.some((x) => x.color === c && x.available > 0);
  return (
    <div className="pdp">
      <div className="pdp-img"><Art src={v.image_url ?? image} color={v.color_hex} kind={kind} alt={`${name} warna ${v.color}`} eager /></div>
      <div>
        <h1>{name}</h1>
        <p className="price big">{rupiah(v.price)} {v.compare_price && v.compare_price > v.price && <s>{rupiah(v.compare_price)}</s>}</p>
        <fieldset>
          <legend>Warna: <b>{v.color}</b></legend>
          <div className="swatches">{colors.map(([c, hex]) => (
            <label key={c} className={soldColor(c) ? "off" : ""} title={c}>
              <input type="radio" name="warna" checked={c === v.color} onChange={() => pickColor(c)} /><i style={{ background: hex }} /><span>{c}{soldColor(c) && " (habis)"}</span>
            </label>))}</div>
        </fieldset>
        <fieldset>
          <legend>Ukuran</legend>
          <div className="chips">{sizes.map((x) => (
            <label key={x.id} className={x.available ? "" : "off"}><input type="radio" name="ukuran" checked={x.id === id} onChange={() => pick(x)} /><span>{x.size}</span></label>))}</div>
        </fieldset>
        <p className={`stock${v.available && v.available <= 5 ? " low" : ""}`}>{v.available ? (v.available <= 5 ? `Tinggal ${v.available}` : "Stok tersedia") : "Stok habis untuk pilihan ini"}</p>
        <div className="buybar">
          <button className="btn wide" disabled={!v.available} onClick={() => setMsg(cart.add(v.id, v.available) ? "Masuk keranjang." : "Jumlah di keranjang sudah sama dengan stok yang ada.")}>{v.available ? "Tambah keranjang" : "Stok habis"}</button>
          {inCart > 0 && <Link href="/keranjang" className="btn ghost">Keranjang ({inCart})</Link>}
        </div>
        <p role="status" className="status">{msg}</p>
        <div className="about">{children}</div>
      </div>
    </div>
  );
}
