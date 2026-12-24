import { randomBytes, randomInt } from "node:crypto";
import { query, tx, type Query, type Row } from "./db";
import { cartVariants, lockVariants } from "./catalog";
import { UserError } from "./errors";
import { getRates } from "./shipping";
import { lockVoucher, voucherDiscount } from "./vouchers";
import { createPayment, paymentIsMock, paymentMinutes } from "./payment";

export type OrderInput = {
  items: { id: number; qty: number }[];
  name: string; phone: string; email: string; address: string; district: string; city: string; province: string; postal_code: string; note: string;
  courier: string; voucher?: string; expectedTotal: number; customerId?: number | null;
};
export { UserError };

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () => "GH-" + Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
const event = (q: Query, id: number, status: string, note = "") =>
  q("insert into order_events(order_id, status, note) values ($1,$2,$3)", [id, status, note]);

export async function placeOrder(input: OrderInput) {
  const ids = input.items.map((i) => i.id);
  if (!ids.length || new Set(ids).size !== ids.length) throw new UserError("Keranjang tidak valid. Muat ulang halaman lalu coba lagi.");
  const summarize = (vs: Awaited<ReturnType<typeof lockVariants>>) => {
    const lines = input.items.map((i) => {
      const v = vs.find((x) => x.id === i.id);
      if (!v) throw new UserError("Ada produk yang sudah tidak dijual. Periksa keranjang kamu.");
      if (v.available < i.qty) throw new UserError(`Stok ${v.product_name} ${v.color} tinggal ${v.available}. Ubah jumlahnya di keranjang.`);
      return { variant_id: v.id, product_name: v.product_name, variant_label: `${v.color}, ${v.size}`, price: v.price, base_price: v.base_price, qty: i.qty, weight: v.weight_g * i.qty };
    });
    return { lines, subtotal: lines.reduce((n, l) => n + l.price * l.qty, 0), weight: lines.reduce((n, l) => n + l.weight, 0) };
  };

  // Ongkir diminta sebelum mengunci stok supaya kunci tidak menunggu layanan luar.
  const pre = summarize(await cartVariants(ids));
  const rate = (await getRates(input.postal_code, pre.weight, pre.subtotal)).find((r) => `${r.code}:${r.service}` === input.courier);
  if (!rate) throw new UserError("Kurir yang dipilih tidak tersedia lagi. Pilih kurir lain.");

  const { order, lines } = await tx(async (q) => {
    const s = summarize(await lockVariants(q, ids));
    const voucher = input.voucher ? await lockVoucher(q, input.voucher, input.phone) : null;
    const cut = voucher ? voucherDiscount(voucher, s.subtotal, rate.price) : { discount: 0, shipping_discount: 0 };
    if ("error" in cut) throw new UserError(cut.error);
    const total = s.subtotal - cut.discount + rate.price - cut.shipping_discount;
    if (total !== input.expectedTotal || s.weight !== pre.weight) throw new UserError("Harga, promo, atau ongkir baru saja berubah. Muat ulang halaman untuk melihat total terbaru.");
    const [order] = await q(
      `insert into orders(code, token, status, name, phone, email, address, district, city, province, postal_code, note,
        courier_code, courier_service, courier_label, shipping_cost, subtotal, total, weight_g, payment_provider, expires_at, voucher_id, voucher_code, discount, shipping_discount, customer_id)
       values ($1,$2,'menunggu_bayar',$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19, now() + make_interval(mins => $20::int), $21, $22, $23, $24, $25) returning *`,
      [newCode(), randomBytes(16).toString("hex"), input.name, input.phone, input.email, input.address, input.district, input.city, input.province,
        input.postal_code, input.note, rate.code, rate.service, rate.label, rate.price, s.subtotal, total, s.weight, paymentIsMock() ? "simulasi" : "midtrans", paymentMinutes(),
        voucher?.id ?? null, voucher?.code ?? null, cut.discount, cut.shipping_discount, input.customerId ?? null]);
    for (const l of s.lines) {
      await q("insert into order_items(order_id, variant_id, product_name, variant_label, price, qty, base_price) values ($1,$2,$3,$4,$5,$6,$7)",
        [order.id, l.variant_id, l.product_name, l.variant_label, l.price, l.qty, l.base_price]);
    }
    await event(q, order.id, "menunggu_bayar");
    return { order, lines: s.lines };
  });

  try {
    const url = await createPayment(order as any, lines);
    await query("update orders set payment_url = $2 where id = $1", [order.id, url]);
    return { code: order.code as string, token: order.token as string, url };
  } catch (e) {
    console.error("Gagal membuat pembayaran", order.code, e);
    await changeStatus(order.code, "batal", { note: "Halaman pembayaran gagal dibuat" });
    throw new UserError("Halaman pembayaran sedang bermasalah dan pesanan belum dibuat. Coba lagi beberapa menit lagi.");
  }
}

export async function markPaid(code: string, amount: number, type: string) {
  return tx(async (q) => {
    const [o] = await q("select * from orders where code = $1 for update", [code]);
    if (!o) return "tidak_ada";
    if (o.total !== amount) return "jumlah_beda";
    if (o.paid_at) return "sudah";
    // Uang yang masuk setelah pesanan ditutup tetap dicatat, lalu ditandai agar admin memeriksa stoknya.
    const late = o.status !== "menunggu_bayar" || new Date(o.expires_at) < new Date();
    await q("update orders set status = 'dibayar', paid_at = now(), payment_type = $2, needs_check = $3 where id = $1", [o.id, type, late]);
    await event(q, o.id, "dibayar", late ? "Pembayaran masuk setelah pesanan ditutup" : "");
    return "ok";
  });
}

export async function expireOrder(code: string) {
  await tx(async (q) => {
    const [o] = await q("update orders set status = 'kedaluwarsa' where code = $1 and status = 'menunggu_bayar' returning id", [code]);
    if (o) await event(q, o.id, "kedaluwarsa");
  });
}
export async function expireOverdue() {
  for (const o of await query("select code from orders where status = 'menunggu_bayar' and expires_at < now()")) await expireOrder(o.code);
}

export const NEXT: Record<string, string[]> = {
  menunggu_bayar: ["batal"], dibayar: ["diproses", "batal"], diproses: ["dikirim", "batal"], dikirim: ["selesai"],
};
export async function changeStatus(code: string, to: string, opts: { waybill?: string; note?: string } = {}) {
  await tx(async (q) => {
    const [o] = await q("select * from orders where code = $1 for update", [code]);
    if (!o) throw new UserError("Pesanan tidak ditemukan.");
    if (!NEXT[o.status]?.includes(to)) throw new UserError("Status pesanan sudah berubah. Muat ulang halaman.");
    if (to === "dikirim" && !opts.waybill) throw new UserError("Isi nomor resi dulu.");
    const items = await q("select variant_id, qty from order_items where order_id = $1 order by variant_id", [o.id]);
    if (to === "diproses") for (const i of items) await q("update variants set stock = greatest(0, stock - $2) where id = $1", [i.variant_id, i.qty]);
    if (to === "batal" && o.status === "diproses") for (const i of items) await q("update variants set stock = stock + $2 where id = $1", [i.variant_id, i.qty]);
    await q("update orders set status = $2, waybill = coalesce($3, waybill), needs_check = false where id = $1", [o.id, to, opts.waybill ?? null]);
    await event(q, o.id, to, opts.note ?? "");
  });
}

export async function getOrder(code: string, token?: string) {
  const [o] = await query("select * from orders where code = $1 and ($2::text is null or token = $2)", [code, token ?? null]);
  if (!o) return null;
  const items = await query(
    `select oi.*, v.color_hex, coalesce(v.image_url, p.image_url) as image_url, p.supplier_url, p.slug, c.slug as category_slug, v.stock
     from order_items oi join variants v on v.id = oi.variant_id join products p on p.id = v.product_id join categories c on c.id = p.category_id
     where order_id = $1 order by oi.id`, [o.id]);
  const events = await query("select * from order_events where order_id = $1 order by id", [o.id]);
  return { ...o, items, events } as Row & { items: Row[]; events: Row[] };
}
