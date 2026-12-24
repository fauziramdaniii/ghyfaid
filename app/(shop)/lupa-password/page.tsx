import Link from "next/link";
export const metadata = { title: "Lupa password", robots: { index: false } };
export default function Page() {
  const wa = process.env.WHATSAPP;
  return (
    <section className="fokus wrap page narrow">
      <h1>Lupa password</h1>
      <p className="lead">Hubungi kami dari nomor HP yang terdaftar di akunmu. Kami akan mengirim tautan untuk membuat password baru.</p>
      <div className="stack">
        {wa && <a className="btn" href={`https://wa.me/${wa}?text=${encodeURIComponent("Halo, saya lupa password akun Ghyfa ID.")}`}>Chat WhatsApp</a>}
        <p className="swap"><Link href="/masuk">Kembali ke halaman masuk</Link></p>
      </div>
    </section>
  );
}
