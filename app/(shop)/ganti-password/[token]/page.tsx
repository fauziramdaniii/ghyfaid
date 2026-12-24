import Link from "next/link";
import { ResetForm } from "@/components/AccountForms";
import { resetValid } from "@/lib/customers";
export const metadata = { title: "Password baru", robots: { index: false }, referrer: "no-referrer" as const };
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <section className="fokus wrap page narrow">
      <h1>Password baru</h1>
      {(await resetValid(token)) ? <ResetForm token={token} /> : <><p className="lead">Tautan ini sudah dipakai atau kedaluwarsa.</p><p className="swap"><Link href="/lupa-password">Minta tautan baru</Link></p></>}
    </section>
  );
}
