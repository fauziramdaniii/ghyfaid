import Link from "next/link";
export default function NotFound() { return <main className="wrap sec empty"><h1>Halaman tidak ditemukan</h1><p>Tautannya mungkin salah atau produknya sudah tidak dijual.</p><Link href="/produk" className="btn">Lihat semua hijab</Link></main>; }
