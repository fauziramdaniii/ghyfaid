import { query } from "./db";
import { paymentIsMock } from "./payment";

const DAY = 864e5;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const valid = (s: unknown): s is string => typeof s === "string" && /^20\d\d-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s)) && iso(Date.parse(s)) === s;
export type Range = { from: string; to: string; days: number };

/** Tanggal dalam WIB, kedua ujungnya ikut dihitung. */
export function presets(now = Date.now()) {
  const today = iso(now + 7 * 36e5), t = Date.parse(today), first = today.slice(0, 8) + "01";
  const lastEnd = iso(Date.parse(first) - DAY);
  return [
    { label: "Hari ini", from: today, to: today }, { label: "7 hari", from: iso(t - 6 * DAY), to: today }, { label: "30 hari", from: iso(t - 29 * DAY), to: today },
    { label: "Bulan ini", from: first, to: today }, { label: "Bulan lalu", from: lastEnd.slice(0, 8) + "01", to: lastEnd },
  ];
}
export function readRange(from: unknown, to: unknown): Range {
  let [a, b] = valid(from) && valid(to) ? [from, to].sort() : [presets()[2].from, presets()[2].to];
  if (Date.parse(b) - Date.parse(a) > 365 * DAY) a = iso(Date.parse(b) - 365 * DAY);
  return { from: a, to: b, days: (Date.parse(b) - Date.parse(a)) / DAY + 1 };
}
export const previous = (r: Range): Range => ({ from: iso(Date.parse(r.from) - r.days * DAY), to: iso(Date.parse(r.from) - DAY), days: r.days });

// Pesanan dihitung pada tanggal bayar. Begitu pembayaran asli aktif, pesanan simulasi tidak ikut.
const PAID = `o.paid_at >= $1::date::timestamp at time zone 'Asia/Jakarta' and o.paid_at < ($2::date + 1)::timestamp at time zone 'Asia/Jakarta'
  and ($3 or o.payment_provider <> 'simulasi')`;
const SOLD = `${PAID} and o.status <> 'batal'`;
const args = (r: Range) => [r.from, r.to, paymentIsMock()];

export type Totals = { orders: number; subtotal: number; discount: number; net: number; shipping: number; shipping_discount: number; received: number; qty: number; promo_cut: number; cancelled: number; cancelled_total: number };
export async function totals(r: Range): Promise<Totals> {
  const [[o], [i], [c]] = await Promise.all([
    query(`select count(*)::int as orders, coalesce(sum(o.subtotal),0)::float8 as subtotal, coalesce(sum(o.discount),0)::float8 as discount, coalesce(sum(o.subtotal - o.discount),0)::float8 as net,
      coalesce(sum(o.shipping_cost),0)::float8 as shipping, coalesce(sum(o.shipping_discount),0)::float8 as shipping_discount, coalesce(sum(o.total),0)::float8 as received from orders o where ${SOLD}`, args(r)),
    query(`select coalesce(sum(oi.qty),0)::int as qty, coalesce(sum(greatest(0, oi.base_price - oi.price)::bigint * oi.qty),0)::float8 as promo_cut from order_items oi join orders o on o.id = oi.order_id where ${SOLD}`, args(r)),
    query(`select count(*)::int as cancelled, coalesce(sum(o.total),0)::float8 as cancelled_total from orders o where ${PAID} and o.status = 'batal'`, args(r)),
  ]);
  return { ...o, ...i, ...c } as Totals;
}
export type Day = { day: string; net: number; orders: number };
export async function daily(r: Range): Promise<Day[]> {
  const rows = await query<Day>(`select to_char(o.paid_at at time zone 'Asia/Jakarta', 'YYYY-MM-DD') as day, sum(o.subtotal - o.discount)::float8 as net, count(*)::int as orders from orders o where ${SOLD} group by 1`, args(r));
  return Array.from({ length: r.days }, (_, i) => iso(Date.parse(r.from) + i * DAY)).map((day) => rows.find((x) => x.day === day) ?? { day, net: 0, orders: 0 });
}
type Line = { name: string; label: string; qty: number; amount: number; orders: number };
export const byProduct = (r: Range) => query<Line>(
  `select max(p.name) as name, sum(oi.qty)::int as qty, sum(oi.price::bigint * oi.qty)::float8 as amount from order_items oi join orders o on o.id = oi.order_id
   join variants v on v.id = oi.variant_id join products p on p.id = v.product_id where ${SOLD} group by p.id order by qty desc, amount desc`, args(r));
export const byVariant = (r: Range) => query<Line>(
  `select max(oi.product_name) as name, max(oi.variant_label) as label, sum(oi.qty)::int as qty, sum(oi.price::bigint * oi.qty)::float8 as amount from order_items oi join orders o on o.id = oi.order_id
   where ${SOLD} group by oi.variant_id order by qty desc, amount desc limit 10`, args(r));
export const byVoucher = (r: Range) => query<Line & { cut: number }>(
  `select max(o.voucher_code) as name, count(*)::int as orders, sum(o.discount + o.shipping_discount)::float8 as cut, sum(o.subtotal - o.discount)::float8 as amount from orders o where ${SOLD} and o.voucher_id is not null group by o.voucher_id order by orders desc`, args(r));
export const byPayment = (r: Range) => query<Line>(
  `select coalesce(o.payment_type, 'lainnya') as name, count(*)::int as orders, sum(o.total)::float8 as amount from orders o where ${SOLD} group by 1 order by orders desc`, args(r));

/** Satu baris per pesanan. Titik koma dan BOM supaya langsung rapi di Excel berbahasa Indonesia. */
export async function csv(r: Range) {
  const rows = await query(
    `select o.*, to_char(o.paid_at at time zone 'Asia/Jakarta', 'YYYY-MM-DD HH24:MI') as paid, i.qty, i.items from orders o
     join lateral (select sum(oi.qty)::int as qty, string_agg(oi.product_name || ' (' || oi.variant_label || ') x' || oi.qty, ', ' order by oi.id) as items from order_items oi where oi.order_id = o.id) i on true
     where ${PAID} order by o.paid_at, o.id`, args(r));
  const cell = (v: unknown) => {
    if (typeof v === "number") return String(v);
    const s = String(v ?? "");
    // Tanda kutip di depan mencegah teks dari pembeli dibaca sebagai rumus.
    return `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`;
  };
  const head = ["Pesanan", "Dibayar (WIB)", "Status", "Kota", "Barang", "Jumlah", "Subtotal", "Voucher", "Potongan voucher", "Ongkir", "Potongan ongkir", "Total dibayar", "Metode bayar"];
  const lines = rows.map((o) => [o.code, o.paid, o.status, o.city, o.items, o.qty, o.subtotal, o.voucher_code, o.discount, o.shipping_cost, o.shipping_discount, o.total, o.payment_type]);
  return "\uFEFF" + [head, ...lines].map((l) => l.map(cell).join(";")).join("\r\n") + "\r\n";
}
