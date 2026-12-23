import { CartView } from "@/components/CartView";
export const metadata = { title: "Keranjang", robots: { index: false } };
export default function Page() { return <section className="wrap page"><h1>Keranjang</h1><CartView /></section>; }
