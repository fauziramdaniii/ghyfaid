import { rupiah } from "./format";
export type VoucherRule = { code: string; kind: "persen" | "nominal" | "ongkir"; value: number; max_discount: number | null; min_subtotal: number };

/** Dipakai di browser untuk menampilkan potongan, dan dihitung ulang di server saat pesanan dibuat. */
export function voucherDiscount(v: VoucherRule, subtotal: number, shipping: number): { discount: number; shipping_discount: number } | { error: string } {
  if (subtotal < v.min_subtotal) return { error: `Voucher ini berlaku untuk belanja minimal ${rupiah(v.min_subtotal)}.` };
  if (v.kind === "ongkir") return { discount: 0, shipping_discount: Math.min(v.value, shipping) };
  const cut = v.kind === "persen" ? Math.min(Math.floor((subtotal * v.value) / 100), v.max_discount ?? Infinity) : v.value;
  return { discount: Math.min(cut, subtotal), shipping_discount: 0 };
}
export const voucherLabel = (v: VoucherRule) =>
  v.kind === "persen" ? `Diskon ${v.value}%${v.max_discount ? `, maksimal ${rupiah(v.max_discount)}` : ""}` : v.kind === "nominal" ? `Potongan ${rupiah(v.value)}` : `Potongan ongkir ${rupiah(v.value)}`;
