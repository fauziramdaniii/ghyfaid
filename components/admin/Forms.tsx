"use client";
import { useActionState, useState } from "react";
import { login, moveOrder, saveStock } from "@/app/admin/actions";

export function LoginForm() {
  const [error, action, busy] = useActionState(login, null as string | null);
  return (
    <form action={action} className="stack">
      <label>Password<input name="password" type="password" required autoComplete="current-password" /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn" disabled={busy}>Masuk</button>
    </form>
  );
}

export function MoveOrder({ code, status, paid }: { code: string; status: string; paid: boolean }) {
  const [error, action, busy] = useActionState(moveOrder, "");
  const [sure, setSure] = useState(false);
  const canCancel = ["menunggu_bayar", "dibayar", "diproses"].includes(status);
  if (!canCancel && status !== "dikirim") return null;
  return (
    <section className="panel">
      <h2>Langkah berikutnya</h2>
      {status === "menunggu_bayar" && <p>Menunggu pembeli membayar. Statusnya berubah sendiri setelah pembayaran masuk.</p>}
      {status !== "menunggu_bayar" && (
        <form action={action} className="gap">
          <input type="hidden" name="code" value={code} />
          <input type="hidden" name="to" value={status === "dibayar" ? "diproses" : status === "diproses" ? "dikirim" : "selesai"} />
          {status === "dibayar" && <p>Pesan barangnya ke supplier dulu, lalu tandai diproses. Stok akan berkurang.</p>}
          {status === "diproses" && <label>Nomor resi<input name="waybill" required maxLength={60} /></label>}
          <button className="btn" disabled={busy}>{status === "dibayar" ? "Tandai diproses" : status === "diproses" ? "Simpan resi dan kirim" : "Tandai selesai"}</button>
        </form>)}
      {canCancel && (sure ? (
        <form action={action} className="gap"><input type="hidden" name="code" value={code} /><input type="hidden" name="to" value="batal" />
          <p className="warn">{paid ? "Uang pembeli harus kamu kembalikan sendiri lewat Midtrans atau transfer." : "Pesanan akan ditutup dan stoknya dilepas."}</p>
          <div className="bar"><button className="btn ghost" disabled={busy}>Ya, batalkan pesanan</button><button type="button" className="link" onClick={() => setSure(false)}>Tidak jadi</button></div></form>
      ) : <button className="link" onClick={() => setSure(true)}>Batalkan pesanan</button>)}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}

type Row = { id: number; name: string; label: string; hex: string; stock: number; buffer: number; reserved: number; available: number; supplier: string | null };
function NumberCell({ field, id, value, label }: { field: string; id: number; value: number; label: string }) {
  const k = `${field}_${id}`;
  return <td className="n"><input type="hidden" name={`awal_${k}`} value={value} /><input key={value} type="number" min={0} name={k} defaultValue={value} aria-label={label} /></td>;
}
export function StockForm({ rows }: { rows: Row[] }) {
  const [msg, action, busy] = useActionState(saveStock, "");
  return (
    <form action={action} className="gap">
      <div className="tbl"><table>
        <thead><tr><th>Varian</th><th className="n">Stok supplier</th><th className="n">Cadangan</th><th className="n">Dipesan</th><th className="n">Bisa dijual</th><th>Sumber</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.id}><td>{r.name}<br /><b>{r.label}</b></td>
            <NumberCell field="stock" id={r.id} value={r.stock} label={`Stok ${r.name} ${r.label}`} /><NumberCell field="buffer" id={r.id} value={r.buffer} label={`Cadangan ${r.name} ${r.label}`} />
            <td className="n">{r.reserved}</td><td className="n"><b>{r.available}</b></td><td>{r.supplier ? <a href={r.supplier} target="_blank" rel="noreferrer">Buka</a> : "Belum diisi"}</td></tr>))}</tbody>
      </table></div>
      <div className="buybar" style={{ background: "#faf8fb", position: "sticky", alignItems: "center" }}><button className="btn" disabled={busy}>{busy ? "Menyimpan..." : "Simpan stok"}</button>{msg && <p role="status" className="okmsg">{msg}</p>}</div>
    </form>
  );
}
