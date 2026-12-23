import { notFound, redirect } from "next/navigation";
import { mockPay } from "../../actions";
import { rupiah } from "@/lib/format";
import { getOrder } from "@/lib/orders";
import { paymentIsMock } from "@/lib/payment";
export const metadata = { title: "Simulasi pembayaran", robots: { index: false } };
export default async function Page({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ t?: string | string[] }> }) {
  const { code } = await params, { t } = await searchParams;
  if (!paymentIsMock() || process.env.SITE_LIVE === "true" || typeof t !== "string") notFound();
  const o = await getOrder(code, t);
  if (!o) notFound();
  if (o.status !== "menunggu_bayar") redirect(`/pesanan/${code}?t=${t}`);
  return (
    <section className="fokus wrap page narrow">
      <h1>Simulasi pembayaran</h1>
      <p className="lead">Halaman ini menggantikan Midtrans selama uji coba. Tidak ada uang yang berpindah.</p>
      <p className="row total"><span>Pesanan {o.code}</span><b>{rupiah(o.total)}</b></p>
      <form action={mockPay} className="stack"><input type="hidden" name="code" value={code} /><input type="hidden" name="token" value={t} /><button className="btn wide">Anggap sudah dibayar</button></form>
      <p><a href={`/pesanan/${code}?t=${t}`}>Bayar nanti</a></p>
    </section>
  );
}
