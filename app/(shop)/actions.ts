"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { cartVariants } from "@/lib/catalog";
import { findVoucher, type VoucherRule } from "@/lib/vouchers";
import { currentCustomer, loginRequired } from "@/lib/customer-session";
import { saveAddress } from "@/lib/customers";
import { query } from "@/lib/db";
import { normalPhone } from "@/lib/format";
import { markPaid, placeOrder, UserError } from "@/lib/orders";
import { paymentIsMock } from "@/lib/payment";
import { getRates } from "@/lib/shipping";

const Items = z.array(z.object({ id: z.number().int().positive(), qty: z.number().int().min(1).max(99) })).max(50);
const Postal = z.string().regex(/^\d{5}$/, "Kode pos harus 5 angka");

export async function priceCart(input: unknown) {
  const items = Items.parse(input);
  if (!items.length) return [];
  return (await cartVariants(items.map((i) => i.id))).map((v) => ({
    id: v.id, name: v.product_name, slug: v.slug, kind: v.category_slug, color: v.color, color_hex: v.color_hex, size: v.size,
    price: v.price, compare: v.promo ? v.base_price : null, available: v.available, image_url: v.image_url, weight: v.weight_g,
  }));
}
export type CartLine = Awaited<ReturnType<typeof priceCart>>[number];

export async function rates(input: unknown, postal: unknown) {
  const items = Items.parse(input);
  const p = Postal.safeParse(postal);
  if (!p.success) return { error: "Kode pos harus 5 angka." };
  const vs = await cartVariants(items.map((i) => i.id));
  const sum = (f: (v: (typeof vs)[number]) => number) => items.reduce((n, i) => { const v = vs.find((x) => x.id === i.id); return n + (v ? f(v) * i.qty : 0); }, 0);
  const weight = sum((v) => v.weight_g);
  if (!weight) return { error: "Keranjang kosong." };
  try {
    const list = await getRates(p.data, weight, sum((v) => v.price));
    return list.length ? { rates: list } : { error: "Belum ada kurir untuk kode pos ini. Periksa lagi kode posnya." };
  } catch (e) {
    console.error("Gagal cek ongkir", e);
    return { error: "Ongkir belum bisa dihitung. Coba lagi sebentar lagi." };
  }
}

export async function checkVoucher(code: unknown): Promise<{ error: string } | { voucher: VoucherRule }> {
  const c = z.string().trim().min(1).max(30).safeParse(code);
  if (!c.success) return { error: "Isi kode vouchernya dulu." };
  try {
    const { code, kind, value, max_discount, min_subtotal } = await findVoucher(c.data);
    return { voucher: { code, kind, value, max_discount, min_subtotal } };
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    throw e;
  }
}

const text = (min: number, max: number, msg: string) => z.string().trim().min(min, msg).max(max, msg);
const Order = z.object({
  items: Items.min(1, "Keranjang kosong."),
  name: text(2, 80, "Isi nama penerima."),
  phone: z.string().transform(normalPhone).pipe(z.string().regex(/^62\d{8,13}$/, "Nomor HP belum benar.")),
  email: z.email("Email belum benar.").max(120),
  address: text(8, 300, "Isi alamat lengkap."),
  district: text(2, 80, "Isi kecamatan."), city: text(2, 80, "Isi kota atau kabupaten."), province: text(2, 80, "Isi provinsi."),
  postal_code: Postal, note: z.string().trim().max(200), courier: z.string().min(3, "Pilih kurir dulu.").max(60), voucher: z.string().trim().max(30).optional(), simpan: z.literal("on").optional(), expectedTotal: z.number().int().positive(),
});
export async function checkout(input: unknown): Promise<{ error: string } | { url: string }> {
  const p = Order.safeParse(input);
  if (!p.success) return { error: p.error.issues[0].message };
  try {
    const me = await currentCustomer();
    if (!me && loginRequired()) return { error: "Kamu perlu masuk dulu. Muat ulang halaman ini untuk masuk, isi keranjangmu tetap tersimpan." };
    const { url } = await placeOrder({ ...p.data, customerId: me?.id });
    // Pesanan sudah jadi, jadi gagal menyimpan alamat tidak boleh menggagalkannya.
    if (me && p.data.simpan) await saveAddress(me.id, p.data).catch((e) => console.error("Alamat tidak tersimpan", e));
    return { url };
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    console.error("Checkout gagal", e);
    return { error: "Pesanan belum bisa dibuat. Coba lagi sebentar lagi." };
  }
}

export async function track(_: unknown, form: FormData) {
  const code = String(form.get("kode") ?? "").trim().toUpperCase(), phone = normalPhone(String(form.get("hp") ?? ""));
  const [o] = await query("select code, token from orders where code = $1 and phone = $2", [code, phone]);
  if (!o) return "Pesanan tidak ditemukan. Periksa nomor pesanan dan nomor HP yang dipakai saat memesan.";
  redirect(`/pesanan/${o.code}?t=${o.token}`);
}

export async function mockPay(form: FormData) {
  if (!paymentIsMock() || process.env.SITE_LIVE === "true") throw new Error("Simulasi tidak aktif");
  const code = String(form.get("code")), token = String(form.get("token"));
  const [o] = await query("select total from orders where code = $1 and token = $2", [code, token]);
  if (o) await markPaid(code, o.total, "simulasi");
  redirect(`/pesanan/${encodeURIComponent(code)}?t=${encodeURIComponent(token)}`);
}
