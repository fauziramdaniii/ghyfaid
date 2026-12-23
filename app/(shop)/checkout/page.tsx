import { CheckoutForm } from "@/components/CheckoutForm";
export const metadata = { title: "Checkout", robots: { index: false } };
export default function Page() { return <section className="wrap sec"><h1>Checkout</h1><CheckoutForm /></section>; }
