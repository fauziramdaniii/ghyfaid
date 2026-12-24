import Link from "next/link";
import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/AccountForms";
import { Badge } from "@/components/admin/Badge";
import { currentCustomer } from "@/lib/customer-session";
import { customerOrders } from "@/lib/customers";
import { rupiah, STATUS, tanggal } from "@/lib/format";
import { expireOverdue } from "@/lib/orders";
import { logout } from "../akun-actions";

export const metadata = { title: "Akun saya", robots: { index: false } };
export default async function Page() {
  const me = await currentCustomer();
  if (!me) redirect("/masuk");
  await expireOverdue();
  const orders = await customerOrders(me.id);
  return (
    <section className="fokus wrap page">
      <h1>Akun saya</h1>
      <div className="bar"><p className="lead">{me.name}, {me.email}</p><form action={logout}><button className="link">Keluar</button></form></div>
      <div className="two">
        <div>
          <h2>Pesanan</h2>
          {orders.length ? (
            <div className="order-list">{orders.map((o) => (
              <Link key={o.code} href={`/pesanan/${o.code}?t=${o.token}`}>
                <span className="bar"><b>{o.code}</b><Badge>{STATUS[o.status]}</Badge></span>
                <span>{o.items}</span>
                <span className="row"><small>{tanggal(o.created_at)}</small><b>{rupiah(o.total)}</b></span>
              </Link>))}</div>
          ) : <div className="empty"><p>Belum ada pesanan dari akun ini.</p><Link href="/produk" className="btn">Pilih hijab</Link></div>}
        </div>
        <aside className="sum"><h2>Alamat tersimpan</h2><ProfileForm me={me} /></aside>
      </div>
    </section>
  );
}
