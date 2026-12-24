"use client";
import { useActionState } from "react";
import { login, resetPassword, saveProfile, signUp, type FormState } from "@/app/(shop)/akun-actions";
import type { Customer } from "@/lib/customers";
import { PROVINCES } from "@/lib/provinces";

const START: FormState = {};
const Note = ({ s }: { s: FormState }) => <>{s.error && <p className="error" role="alert">{s.error}</p>}{s.ok && <p className="stock" role="status">{s.ok}</p>}</>;

export function LoginForm({ ke }: { ke?: string }) {
  const [s, action, busy] = useActionState(login, START);
  return (
    <form action={action} className="stack">
      <input type="hidden" name="ke" value={ke ?? ""} />
      <label>Email<input name="email" type="email" required autoComplete="email" defaultValue={s.values?.email} /></label>
      <label>Password<input name="password" type="password" required autoComplete="current-password" /></label>
      <Note s={s} />
      <button className="btn wide" disabled={busy}>{busy ? "Memeriksa..." : "Masuk"}</button>
    </form>
  );
}
export function SignUpForm({ ke }: { ke?: string }) {
  const [s, action, busy] = useActionState(signUp, START);
  return (
    <form action={action} className="stack">
      <input type="hidden" name="ke" value={ke ?? ""} />
      <label>Nama lengkap<input name="name" required minLength={2} maxLength={80} autoComplete="name" defaultValue={s.values?.name} /></label>
      <label>Nomor HP<input name="phone" required type="tel" autoComplete="tel" placeholder="0812..." defaultValue={s.values?.phone} /></label>
      <label>Email<input name="email" type="email" required maxLength={120} autoComplete="email" defaultValue={s.values?.email} /></label>
      <label>Password, minimal 8 karakter<input name="password" type="password" required minLength={8} maxLength={100} autoComplete="new-password" /></label>
      <Note s={s} />
      <button className="btn wide" disabled={busy}>{busy ? "Membuat akun..." : "Daftar"}</button>
    </form>
  );
}
export function ResetForm({ token }: { token: string }) {
  const [s, action, busy] = useActionState(resetPassword, START);
  return (
    <form action={action} className="stack">
      <input type="hidden" name="token" value={token} />
      <label>Password baru, minimal 8 karakter<input name="password" type="password" required minLength={8} maxLength={100} autoComplete="new-password" /></label>
      <Note s={s} />
      <button className="btn wide" disabled={busy}>Simpan password</button>
    </form>
  );
}
export function ProfileForm({ me }: { me: Customer }) {
  const [s, action, busy] = useActionState(saveProfile, START);
  const v = { ...me, ...s.values };
  return (
    <form action={action} className="stack">
      <label>Nama lengkap<input name="name" required minLength={2} maxLength={80} autoComplete="name" defaultValue={v.name} /></label>
      <label>Nomor HP<input name="phone" required type="tel" autoComplete="tel" defaultValue={v.phone} /></label>
      <label>Alamat lengkap<textarea name="address" required minLength={8} maxLength={300} rows={3} autoComplete="street-address" placeholder="Jalan, nomor rumah, RT/RW, kelurahan" defaultValue={v.address} /></label>
      <label>Provinsi<select key={v.province} name="province" required defaultValue={v.province}><option value="" disabled>Pilih provinsi</option>{PROVINCES.map((p) => <option key={p}>{p}</option>)}</select></label>
      <label>Kota atau kabupaten<input name="city" required autoComplete="address-level2" defaultValue={v.city} /></label>
      <label>Kecamatan<input name="district" required defaultValue={v.district} /></label>
      <label>Kode pos<input name="postal_code" required inputMode="numeric" pattern="\d{5}" maxLength={5} autoComplete="postal-code" defaultValue={v.postal_code} /></label>
      <Note s={s} />
      <button className="btn" disabled={busy}>{busy ? "Menyimpan..." : "Simpan alamat"}</button>
    </form>
  );
}
