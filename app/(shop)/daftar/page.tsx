import Link from "next/link";
import { redirect } from "next/navigation";
import { SignUpForm } from "@/components/AccountForms";
import { currentCustomer, loginRequired } from "@/lib/customer-session";
export const metadata = { title: "Daftar", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ ke?: string | string[] }> }) {
  const buy = (await searchParams).ke === "checkout", q = buy ? "?ke=checkout" : "";
  if (await currentCustomer()) redirect(buy ? "/checkout" : "/akun");
  return (
    <section className="fokus wrap page narrow">
      <h1>Daftar</h1>
      <p className="lead">{buy && loginRequired() ? "Buat akun untuk melanjutkan ke checkout. Isi keranjangmu tetap tersimpan." : "Lihat riwayat pesanan dan pakai alamat yang tersimpan saat checkout."}</p>
      <SignUpForm ke={buy ? "checkout" : undefined} />
      <p className="swap">Sudah punya akun? <Link href={`/masuk${q}`}>Masuk</Link></p>
    </section>
  );
}
