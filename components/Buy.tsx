"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { cart, useCart } from "@/lib/cart-store";
import { rupiah } from "@/lib/format";
import { Photo } from "./Gallery";
import { flyToCart } from "./Motion";

type V = { id: number; color: string; color_hex: string; size: string; price: number; compare_price: number | null; promo: number | null; available: number; image_url: string | null };
export function Buy({ name, kind, image, gallery, description, variants }: { name: string; kind: string; image: string | null; gallery: string[]; description: string; variants: V[] }) {
  const [id, setId] = useState((variants.find((v) => v.available > 0) ?? variants[0]).id);
  const [msg, setMsg] = useState("");
  const [photo, setPhoto] = useState(image);
  const [all, setAll] = useState(false);
  const [qty, setQty] = useState(1);
  const pic = useRef<HTMLDivElement>(null);
  const inCart = useCart().find((i) => i.id === id)?.qty ?? 0;
  const v = variants.find((x) => x.id === id)!;
  const soldColor = (c: string) => !variants.some((x) => x.color === c && x.available > 0);
  const colors = [...new Map(variants.map((x) => [x.color, x]))].map(([c, x]) => ({ c, hex: x.color_hex, img: x.image_url })).sort((a, b) => Number(soldColor(a.c)) - Number(soldColor(b.c)));
  const LIMIT = 12;
  const shownColors = all || colors.length <= LIMIT + 3 ? colors : colors.filter((x, i) => i < LIMIT || x.c === v.color);
  const sizes = variants.filter((x) => x.color === v.color);
  const pick = (x: V) => { setId(x.id); setMsg(""); setQty(1); if (x.image_url) setPhoto(x.image_url); };
  const pickColor = (c: string) => {
    const o = variants.filter((x) => x.color === c);
    pick(o.find((x) => x.size === v.size && x.available > 0) ?? o.find((x) => x.available > 0) ?? o[0]);
  };
  const photos = image ? [image, ...gallery] : gallery;
  const add = () => {
    const left = v.available - inCart;
    if (left < 1 || !cart.add(v.id, v.available, Math.min(qty, left))) { setMsg("Jumlah di keranjang sudah sama dengan stok yang ada."); return; }
    setMsg(qty > left ? `Hanya ${left} yang ditambahkan, sesuai sisa stok.` : "Masuk keranjang.");
    setQty(1);
    flyToCart([...(pic.current?.querySelectorAll(".pdp-img>.art,.photo .art:not(.next),.photo .next[data-in]") ?? [])].at(-1) ?? null);
  };
  return (
    <div className="pdp">
      <div className={`pdp-img${photos.length > 1 ? "" : " one"}`} ref={pic}>
        <Photo src={photo ?? v.image_url} color={v.color_hex} kind={kind} alt={photo === v.image_url ? `${name} warna ${v.color}` : name} />
        {photos.length > 1 && <div className="thumbs">{photos.map((g, i) => (
          <button key={g} aria-label={`Foto ${i + 1}`} aria-current={photo === g} onClick={() => setPhoto(g)}><img src={g} alt="" width={152} height={152} loading="lazy" /></button>))}</div>}
      </div>
      <div className="pdp-info">
        <h1>{name}</h1>
        <p className="price big">{rupiah(v.price)} {v.compare_price && v.compare_price > v.price && <s>{rupiah(v.compare_price)}</s>} {v.promo && <span className="tag" aria-label={`Diskon ${v.promo}%`}>-{v.promo}%</span>}</p>
        <p className="lead">{description}</p>
        <fieldset>
          <legend>Warna: <b>{v.color}</b></legend>
          <div className="swatches">{shownColors.map(({ c, hex, img }) => (
            <label key={c} className={soldColor(c) ? "off" : ""} title={soldColor(c) ? `${c} (habis)` : c}>
              <input type="radio" name="warna" checked={c === v.color} onChange={() => pickColor(c)} aria-label={soldColor(c) ? `${c}, habis` : c} /><span>{img ? <img src={img} alt="" width={44} height={44} loading="lazy" /> : <i style={{ background: hex }} />}</span>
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
          <div className="qty"><button aria-label="Kurangi jumlah" disabled={qty <= 1} onClick={() => setQty(qty - 1)}>−</button><output aria-label="Jumlah">{qty}</output><button aria-label="Tambah jumlah" disabled={qty >= v.available} onClick={() => setQty(qty + 1)}>+</button></div>
          <button className="btn wide" disabled={!v.available} onClick={add}>{v.available ? "Tambah keranjang" : "Stok habis"}</button>
        </div>
        <p role="status" className="status">{msg} {inCart > 0 && <Link href="/keranjang">Lihat keranjang ({inCart})</Link>}</p>
      </div>
    </div>
  );
}
