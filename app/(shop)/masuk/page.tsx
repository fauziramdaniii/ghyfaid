import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/AccountForms";
import { currentCustomer, loginRequired } from "@/lib/customer-session";
export const metadata = { title: "Masuk", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ ke?: string | string[] }> }) {
  const buy = (await searchParams).ke === "checkout", q = buy ? "?ke=checkout" : "";
  if (await currentCustomer()) redirect(buy ? "/checkout" : "/akun");
  return (
    <section className="fokus wrap page narrow">
      <h1>Masuk</h1>
      <p className="lead">{buy && loginRequired() ? "Masuk dulu untuk melanjutkan ke checkout. Isi keranjangmu tetap tersimpan." : "Lihat riwayat pesanan dan pakai alamat yang tersimpan saat checkout."}</p>
      <LoginForm ke={buy ? "checkout" : undefined} />
      <p className="swap">Belum punya akun? <Link href={`/daftar${q}`}>Daftar</Link></p>
      <p className="swap"><Link href="/lupa-password">Lupa password?</Link></p>
    </section>
  );
}
