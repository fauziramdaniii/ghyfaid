import Link from "next/link";
import { notFound } from "next/navigation";
import { VoucherForm } from "@/components/admin/PromoForms";
import { requireAdmin } from "@/lib/auth";
import { toWib } from "@/lib/format";
import { vouchers } from "@/lib/vouchers";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const v = id === "baru" ? null : /^\d{1,9}$/.test(id) ? (await vouchers(Number(id)))[0] : undefined;
  if (v === undefined) notFound();
  return (
    <div className="gap">
      <p><Link href="/admin/voucher">Semua voucher</Link></p>
      <h1>{v ? v.code : "Voucher baru"}</h1>
      <VoucherForm v={v ? { id: v.id, code: v.code, kind: v.kind, value: v.value, max_discount: v.max_discount, min_subtotal: v.min_subtotal, quota: v.quota, per_phone: v.per_phone, active: v.active, starts_at: toWib(v.starts_at), ends_at: toWib(v.ends_at) }
        : { id: null, code: "", kind: "persen", value: null, max_discount: null, min_subtotal: 0, quota: null, per_phone: 1, active: true, starts_at: toWib(new Date()), ends_at: "" }} />
    </div>
  );
}
