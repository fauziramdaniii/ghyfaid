import { query, type Query } from "./db";
import { UserError } from "./errors";
import type { VoucherRule } from "./voucher-rule";
export { voucherDiscount, type VoucherRule } from "./voucher-rule";

export type Voucher = VoucherRule & { id: number; quota: number | null; per_phone: number | null; starts_at: Date; ends_at: Date | null; active: boolean; used: number };
// Kuota terpakai sejak pesanan dibuat, dan kembali sendiri kalau pesanan batal atau lewat batas bayar.
const USED = "(o.status not in ('batal','kedaluwarsa','menunggu_bayar') or (o.status = 'menunggu_bayar' and o.expires_at > now()))";
const SELECT = `select w.*, (select count(*) from orders o where o.voucher_id = w.id and ${USED})::int as used from vouchers w`;

export const vouchers = (id?: number) => query<Voucher>(`${SELECT} where $1::int is null or w.id = $1 order by w.created_at desc, w.id desc`, [id ?? null]);

export async function findVoucher(code: string, q: Query = query) {
  const [v] = await q<Voucher>(`${SELECT} where w.code = upper($1)`, [code.trim()]);
  if (!v || !v.active) throw new UserError("Kode voucher tidak ditemukan.");
  if (new Date(v.starts_at) > new Date()) throw new UserError("Voucher ini belum mulai berlaku.");
  if (v.ends_at && new Date(v.ends_at) <= new Date()) throw new UserError("Voucher ini sudah berakhir.");
  if (v.quota && v.used >= v.quota) throw new UserError("Kuota voucher ini sudah habis.");
  return v;
}
/** Mengunci voucher sampai pesanan tersimpan, supaya kuotanya tidak terlampaui oleh pesanan yang masuk bersamaan. */
export async function lockVoucher(q: Query, code: string, phone: string) {
  await q("select id from vouchers where code = upper($1) for update", [code.trim()]);
  const v = await findVoucher(code, q);
  if (v.per_phone) {
    const [{ n }] = await q<{ n: number }>(`select count(*)::int as n from orders o where o.voucher_id = $1 and o.phone = $2 and ${USED}`, [v.id, phone]);
    if (n >= v.per_phone) throw new UserError("Nomor HP ini sudah memakai voucher tersebut sampai batasnya. Hapus vouchernya untuk melanjutkan.");
  }
  return v;
}
