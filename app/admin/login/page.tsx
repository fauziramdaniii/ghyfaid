import { LoginForm } from "@/components/admin/Forms";
export const metadata = { title: "Masuk admin", robots: { index: false } };
export default function Page() { return <main className="adm-login"><div><img src="/logo-ghyfaid.webp" alt="Ghyfa ID" width={652} height={114} /><h1>Masuk admin</h1><LoginForm /></div></main>; }
