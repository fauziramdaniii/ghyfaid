import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/CheckoutForm";
import { currentCustomer, loginRequired } from "@/lib/customer-session";
export const metadata = { title: "Checkout", robots: { index: false } };
export default async function Page() {
  const me = await currentCustomer();
  if (!me && loginRequired()) redirect("/masuk?ke=checkout");
  return <section className="fokus wrap page"><h1>Checkout</h1><CheckoutForm me={me} /></section>;
}
