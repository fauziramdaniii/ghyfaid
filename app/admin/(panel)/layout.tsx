import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { logout } from "../actions";
export const metadata = { title: "Admin", robots: { index: false } };
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="adm">
      <nav className="adm-top" aria-label="Admin"><div className="wrap">
        <b>Admin Ghyfa</b><Link href="/admin">Pesanan</Link><Link href="/admin/produk">Produk</Link><Link href="/admin/stok">Stok</Link><Link href="/admin/voucher">Voucher</Link><Link href="/admin/promo">Promo</Link><Link href="/admin/laporan">Laporan</Link><Link href="/" target="_blank">Lihat toko</Link>
        <form action={logout}><button className="link">Keluar</button></form>
      </div></nav>
      <main className="wrap sec">{children}</main>
    </div>
  );
}
