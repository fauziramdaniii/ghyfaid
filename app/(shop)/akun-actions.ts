"use server";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { currentCustomer, signIn, signOut } from "@/lib/customer-session";
import { authenticate, register, saveAddress, useReset } from "@/lib/customers";
import { UserError } from "@/lib/errors";
import { normalPhone } from "@/lib/format";
import { PROVINCES } from "@/lib/provinces";

/** Isian dikembalikan saat ada yang salah, supaya pembeli tidak mengetik ulang. Password tidak ikut. */
export type FormState = { error?: string; ok?: string; values?: Record<string, string> };
const text = (min: number, max: number, msg: string) => z.string().trim().min(min, msg).max(max, msg);
const phone = z.string().transform(normalPhone).pipe(z.string().regex(/^62\d{8,13}$/, "Nomor HP belum benar."));
const password = z.string().min(8, "Password minimal 8 karakter.").max(100, "Password terlalu panjang.");
const Register = z.object({ name: text(2, 80, "Isi nama."), email: z.string().trim().pipe(z.email("Email belum benar.").max(120)), phone, password });
const Profile = z.object({
  name: text(2, 80, "Isi nama."), phone, address: text(8, 300, "Isi alamat lengkap."), district: text(2, 80, "Isi kecamatan."),
  city: text(2, 80, "Isi kota atau kabupaten."), province: z.enum(PROVINCES, "Pilih provinsi."), postal_code: z.string().regex(/^\d{5}$/, "Kode pos harus 5 angka."),
});
// Hanya tujuan yang dikenal, supaya tautan masuk tidak bisa dipakai untuk mengarahkan pembeli ke situs lain.
const goal = (form: FormData) => (form.get("ke") === "checkout" ? "/checkout" : "/akun");
const read = (form: FormData) => {
  const { password: _, ...values } = Object.fromEntries([...form].filter(([k, v]) => typeof v === "string" && !k.startsWith("$"))) as Record<string, string>;
  return values;
};

// Pembatas sederhana per server: 8 kali gagal per email dalam 10 menit.
const fails = new Map<string, number[]>();
const recent = (key: string) => (fails.get(key) ?? []).filter((t) => t > Date.now() - 600_000);

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const values = read(form), key = (values.email ?? "").trim().toLowerCase().slice(0, 120);
  if (recent(key).length >= 8) return { error: "Terlalu banyak percobaan. Coba lagi 10 menit lagi.", values };
  const id = await authenticate(key, String(form.get("password") ?? "").slice(0, 100));
  if (!id) {
    if (fails.size > 5000) for (const k of fails.keys()) if (!recent(k).length) fails.delete(k);
    fails.set(key, [...recent(key), Date.now()]);
    return { error: "Email atau password salah.", values };
  }
  fails.delete(key);
  await signIn(id);
  redirect(goal(form));
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const p = Register.safeParse(Object.fromEntries(form)), values = read(form);
  if (!p.success) return { error: p.error.issues[0].message, values };
  try {
    await signIn(await register(p.data));
  } catch (e) {
    if (e instanceof UserError) return { error: e.message, values };
    throw e;
  }
  redirect(goal(form));
}

export async function logout() { await signOut(); redirect("/"); }

export async function saveProfile(_: FormState, form: FormData): Promise<FormState> {
  const me = await currentCustomer();
  if (!me) redirect("/masuk");
  const p = Profile.safeParse(Object.fromEntries(form)), values = read(form);
  if (!p.success) return { error: p.error.issues[0].message, values };
  await saveAddress(me.id, p.data);
  refresh();
  return { ok: "Alamat disimpan.", values };
}

export async function resetPassword(_: FormState, form: FormData): Promise<FormState> {
  const p = password.safeParse(form.get("password"));
  if (!p.success) return { error: p.error.issues[0].message };
  const id = await useReset(String(form.get("token") ?? ""), p.data);
  if (!id) return { error: "Tautan ini sudah dipakai atau kedaluwarsa. Minta tautan baru." };
  await signIn(id);
  redirect("/akun");
}
