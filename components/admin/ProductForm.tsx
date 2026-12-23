"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveProduct, type ProductInput } from "@/app/admin/actions";

type V = ProductInput["variants"][number];
type Form = Omit<ProductInput, "variants"> & { variants: V[] };
const blank = (from?: V): V => ({ id: null, color: "", color_hex: "#8b5e7d", size: from?.size ?? "Satu ukuran", price: from?.price ?? 0, compare_price: from?.compare_price ?? null, stock: 0, buffer: from?.buffer ?? 1, image_url: "", active: true });
const num = (s: string) => Math.max(0, Math.trunc(Number(s) || 0));

export function ProductForm({ initial, categories }: { initial: Form | null; categories: { id: number; name: string }[] }) {
  const router = useRouter();
  const [f, setF] = useState<Form>(initial ?? { id: null, name: "", category_id: categories[0].id, description: "", material: "", weight_g: 150, image_url: "", gallery: "", supplier_url: "", active: true, featured: false, variants: [blank()] });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (x: Partial<Form>) => { setF({ ...f, ...x }); setMsg(null); };
  const setV = (i: number, x: Partial<V>) => set({ variants: f.variants.map((v, j) => (j === i ? { ...v, ...x } : v)) });
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      const r = await saveProduct(f);
      if ("error" in r) setMsg({ ok: false, text: r.error });
      else if (!f.id) router.push(`/admin/produk/${r.id}`);
      else { setMsg({ ok: true, text: "Produk disimpan." }); router.refresh(); }
    } catch { setMsg({ ok: false, text: "Produk belum tersimpan. Periksa koneksi lalu coba lagi." }); }
    setBusy(false);
  }
  return (
    <form onSubmit={submit} className="gap">
      <section className="panel fields">
        <label>Nama produk<input required value={f.name} onChange={(e) => set({ name: e.target.value })} /></label>
        <label>Kategori<select value={f.category_id} onChange={(e) => set({ category_id: Number(e.target.value) })}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label className="full">Deskripsi<textarea rows={4} value={f.description} onChange={(e) => set({ description: e.target.value })} /></label>
        <label>Bahan<input value={f.material} onChange={(e) => set({ material: e.target.value })} /></label>
        <label>Berat per barang (gram)<input type="number" min={1} required value={f.weight_g || ""} onChange={(e) => set({ weight_g: num(e.target.value) })} /></label>
        <label>Alamat foto utama (boleh kosong)<input value={f.image_url ?? ""} onChange={(e) => set({ image_url: e.target.value })} placeholder="https://..." /></label>
        <label className="full">Foto lain (satu alamat per baris)<textarea rows={3} value={f.gallery} onChange={(e) => set({ gallery: e.target.value })} /></label>
        <label>Tautan produk supplier<input value={f.supplier_url ?? ""} onChange={(e) => set({ supplier_url: e.target.value })} placeholder="https://www.tokopedia.com/..." /></label>
        <label className="check"><input type="checkbox" checked={f.active} onChange={(e) => set({ active: e.target.checked })} />Tampil di toko</label>
        <label className="check"><input type="checkbox" checked={f.featured} onChange={(e) => set({ featured: e.target.checked })} />Masuk Pilihan Ghyfa</label>
      </section>
      <h2>Varian</h2>
      <div className="tbl"><table>
        <thead><tr><th>Nama warna</th><th>Warna</th><th>Ukuran</th><th>Harga</th><th>Harga coret</th><th>Stok awal</th><th>Alamat foto</th><th>Dijual</th></tr></thead>
        <tbody>{f.variants.map((v, i) => (
          <tr key={v.id ?? `n${i}`}>
            <td><input required aria-label="Nama warna" value={v.color} onChange={(e) => setV(i, { color: e.target.value })} style={{ minWidth: 120 }} /></td>
            <td><input type="color" aria-label="Warna" value={v.color_hex} onChange={(e) => setV(i, { color_hex: e.target.value })} /></td>
            <td><input required aria-label="Ukuran" value={v.size} onChange={(e) => setV(i, { size: e.target.value })} style={{ minWidth: 120 }} /></td>
            <td><input type="number" min={1} required aria-label="Harga" value={v.price || ""} onChange={(e) => setV(i, { price: num(e.target.value) })} style={{ minWidth: 100 }} /></td>
            <td><input type="number" min={1} aria-label="Harga coret" value={v.compare_price ?? ""} onChange={(e) => setV(i, { compare_price: num(e.target.value) || null })} style={{ minWidth: 100 }} /></td>
            <td>{v.id ? <span>{v.stock} <small>(ubah di Stok)</small></span> : <input type="number" min={0} aria-label="Stok" value={v.stock} onChange={(e) => setV(i, { stock: num(e.target.value) })} />}</td>
            <td><input aria-label="Alamat foto varian" value={v.image_url ?? ""} onChange={(e) => setV(i, { image_url: e.target.value })} style={{ minWidth: 140 }} /></td>
            <td>{v.id ? <input type="checkbox" aria-label="Dijual" checked={v.active} onChange={(e) => setV(i, { active: e.target.checked })} /> : f.variants.length > 1 && <button type="button" className="link" onClick={() => set({ variants: f.variants.filter((_, j) => j !== i) })}>Hapus</button>}</td>
          </tr>))}</tbody>
      </table></div>
      <div className="bar"><button type="button" className="btn ghost" onClick={() => set({ variants: [...f.variants, blank(f.variants.at(-1))] })}>Tambah varian</button><button className="btn" disabled={busy}>{busy ? "Menyimpan..." : "Simpan produk"}</button></div>
      {msg && <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "okmsg" : "error"}>{msg.text}</p>}
    </form>
  );
}
