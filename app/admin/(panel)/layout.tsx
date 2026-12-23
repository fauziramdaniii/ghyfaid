import Link from "next/link";
import { AdminNav } from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/auth";
import { logout } from "../actions";
export const metadata = { title: "Admin", robots: { index: false } };
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="adm">
      <header className="adm-top"><div className="wrap">
        <Link href="/admin" className="adm-logo"><img src="/logo-ghyfaid.webp" alt="Ghyfa ID" width={652} height={114} /><span>Admin</span></Link>
        <AdminNav />
        <div className="adm-out"><Link href="/" target="_blank">Lihat toko</Link><form action={logout}><button className="link">Keluar</button></form></div>
      </div></header>
      <main className="wrap sec">{children}</main>
    </div>
  );
}
