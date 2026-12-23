"use client";
import Link from "next/link";
import { useState } from "react";
import { cart, useCart } from "@/lib/cart-store";
import { rupiah } from "@/lib/format";
import { Photo } from "./Gallery";

type V = { id: number; color: string; color_hex: string; size: string; price: number; compare_price: number | null; promo: number | null; available: number; image_url: string | null };
export function Buy({ name, kind, image, gallery, variants, children }: { name: string; kind: string; image: string | null; gallery: string[]; variants: V[]; children: React.ReactNode }) {
  const [id, setId] = useState((variants.find((v) => v.available > 0) ?? variants[0]).id);
  const [msg, setMsg] = useState("");
  const [photo, setPhoto] = useState(image);
  const [all, setAll] = useState(false);
  const inCart = useCart().find((i) => i.id === id)?.qty ?? 0;
  const v = variants.find((x) => x.id === id)!;
  const soldColor = (c: string) => !variants.some((x) => x.color === c && x.available > 0);
  const colors = [...new Map(variants.map((x) => [x.color, x]))].map(([c, x]) => ({ c, hex: x.color_hex, img: x.image_url })).sort((a, b) => Number(soldColor(a.c)) - Number(soldColor(b.c)));
  const LIMIT = 12;
  const shownColors = all || colors.length <= LIMIT + 3 ? colors : colors.filter((x, i) => i < LIMIT || x.c === v.color);
  const sizes = variants.filter((x) => x.color === v.color);
  const pick = (x: V) => { setId(x.id); setMsg(""); if (x.image_url) setPhoto(x.image_url); };
  const pickColor = (c: string) => {
    const o = variants.filter((x) => x.color === c);
    pick(o.find((x) => x.size === v.size && x.available > 0) ?? o.find((x) => x.available > 0) ?? o[0]);
  };
  return (
    <div className="pdp">
      <div className="pdp-img">
        <Photo src={photo ?? v.image_url} color={v.color_hex} kind={kind} alt={photo === v.image_url ? `${name} warna ${v.color}` : name} />
        {image && gallery.length > 0 && <div className="thumbs">{[image, ...gallery].map((g, i) => (
          <button key={g} aria-label={`Foto ${i + 1}`} aria-current={photo === g} onClick={() => setPhoto(g)}><img src={g} alt="" width={64} height={64} loading="lazy" /></button>))}</div>}
      </div>
      <div>
        <h1>{name}</h1>
        <p className="price big">{rupiah(v.price)} {v.compare_price && v.compare_price > v.price && <s>{rupiah(v.compare_price)}</s>}{v.promo && <span className="tag">Diskon {v.promo}%</span>}</p>
        <fieldset>
          <legend>Warna: <b>{v.color}</b></legend>
          <div className="swatches">{shownColors.map(({ c, hex, img }) => (
            <label key={c} className={soldColor(c) ? "off" : ""} title={c}>
              <input type="radio" name="warna" checked={c === v.color} onChange={() => pickColor(c)} />{img ? <img src={img} alt="" width={32} height={32} loading="lazy" /> : <i style={{ background: hex }} />}<span>{c}{soldColor(c) && " (habis)"}</span>
            </label>))}</div>
          {shownColors.length < colors.length && <button className="link" onClick={() => setAll(true)}>Lihat semua {colors.length} warna</button>}
        </fieldset>
        <fieldset>
          <legend>{variants.every((x) => /ukuran|cm|^[SMLX]+$/i.test(x.size)) ? "Ukuran" : "Model"}</legend>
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
