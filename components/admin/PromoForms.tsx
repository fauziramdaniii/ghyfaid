"use client";
import { startTransition, useActionState, useState } from "react";
import { savePromo, saveVoucher } from "@/app/admin/actions";

type Period = { id: number | null; starts_at: string; ends_at: string; active: boolean };
export type VoucherInit = Period & { code: string; kind: string; value: number | null; max_discount: number | null; min_subtotal: number; quota: number | null; per_phone: number | null };
export type PromoInit = Period & { name: string; percent: number | null; all_products: boolean; products: number[] };

/** Isian tidak dikosongkan saat server menolak, karena formulirnya dikirim lewat onSubmit dan bukan atribut action. */
function useSave(save: (_: unknown, f: FormData) => Promise<string>) {
  const [error, run, busy] = useActionState(save, "");
  return { error, busy, onSubmit: (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); startTransition(() => run(f)); } };
}

function PeriodFields({ v }: { v: Period }) {
  return <>
    <label>Mulai (WIB)<input type="datetime-local" name="starts_at" defaultValue={v.starts_at} /></label>
    <label>Selesai (WIB, kosongkan kalau tanpa batas)<input type="datetime-local" name="ends_at" defaultValue={v.ends_at} /></label>
    <label className="check full"><input type="checkbox" name="active" defaultChecked={v.active} />Aktif</label>
    <input type="hidden" name="id" value={v.id ?? ""} />
  </>;
}
export function VoucherForm({ v }: { v: VoucherInit }) {
  const { error, busy, onSubmit } = useSave(saveVoucher);
  const [kind, setKind] = useState(v.kind);
  return (
    <form onSubmit={onSubmit} className="gap">
      <section className="panel fields">
        <label>Kode voucher<input name="code" required minLength={3} maxLength={20} defaultValue={v.code} placeholder="GHYFA10" style={{ textTransform: "uppercase" }} /></label>
        <label>Jenis<select name="kind" value={kind} onChange={(e) => setKind(e.target.value)}><option value="persen">Diskon persen</option><option value="nominal">Potongan rupiah</option><option value="ongkir">Potongan ongkir</option></select></label>
        <label>{kind === "persen" ? "Besar diskon (%)" : kind === "nominal" ? "Besar potongan (Rp)" : "Potongan ongkir paling besar (Rp)"}<input type="number" name="value" required min={1} max={kind === "persen" ? 100 : undefined} defaultValue={v.value ?? ""} /></label>
        {kind === "persen" && <label>Potongan maksimal (Rp, boleh kosong)<input type="number" name="max_discount" min={1} defaultValue={v.max_discount ?? ""} /></label>}
        <label>Minimal belanja (Rp, boleh kosong)<input type="number" name="min_subtotal" min={0} defaultValue={v.min_subtotal || ""} /></label>
        <label>Kuota pesanan (boleh kosong)<input type="number" name="quota" min={1} defaultValue={v.quota ?? ""} /></label>
        <label>Batas per nomor HP (boleh kosong)<input type="number" name="per_phone" min={1} defaultValue={v.per_phone ?? ""} /></label>
        <PeriodFields v={v} />
      </section>
      {error && <p className="error" role="alert">{error}</p>}
      <div><button className="btn" disabled={busy}>{busy ? "Menyimpan..." : "Simpan voucher"}</button></div>
    </form>
  );
}
export function PromoForm({ v, products }: { v: PromoInit; products: { id: number; name: string }[] }) {
  const { error, busy, onSubmit } = useSave(savePromo);
  const [scope, setScope] = useState(v.all_products ? "semua" : "pilihan");
  return (
    <form onSubmit={onSubmit} className="gap">
      <section className="panel fields">
        <label>Nama promo<input name="name" required minLength={3} maxLength={80} defaultValue={v.name} placeholder="Promo akhir tahun" /></label>
        <label>Diskon (%)<input type="number" name="percent" required min={1} max={90} defaultValue={v.percent ?? ""} /></label>
        <PeriodFields v={v} />
        <label>Berlaku untuk<select name="scope" value={scope} onChange={(e) => setScope(e.target.value)}><option value="pilihan">Produk pilihan</option><option value="semua">Semua produk</option></select></label>
        {scope === "pilihan" && <fieldset className="full"><legend>Produk</legend><div className="picks">{products.map((p) => <label key={p.id} className="check"><input type="checkbox" name="products" value={p.id} defaultChecked={v.products.includes(p.id)} />{p.name}</label>)}</div></fieldset>}
      </section>
      {error && <p className="error" role="alert">{error}</p>}
      <div><button className="btn" disabled={busy}>{busy ? "Menyimpan..." : "Simpan promo"}</button></div>
    </form>
  );
}
