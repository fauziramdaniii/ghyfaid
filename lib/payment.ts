import { createHash, timingSafeEqual } from "node:crypto";

export const paymentIsMock = () => !process.env.MIDTRANS_SERVER_KEY;
export const siteUrl = () => (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
export const paymentMinutes = () => Number(process.env.PAYMENT_MINUTES) || 180;

type PayOrder = { code: string; token: string; total: number; shipping_cost: number; discount: number; shipping_discount: number; voucher_code: string | null; name: string; phone: string; email: string };
type PayItem = { variant_id: number; product_name: string; variant_label: string; price: number; qty: number };

export async function createPayment(o: PayOrder, items: PayItem[]): Promise<string> {
  if (paymentIsMock()) {
    if (process.env.SITE_LIVE === "true") throw new Error("MIDTRANS_SERVER_KEY belum diisi");
    return `/bayar-simulasi/${o.code}?t=${o.token}`;
  }
  const host = process.env.MIDTRANS_PRODUCTION === "true" ? "app.midtrans.com" : "app.sandbox.midtrans.com";
  const res = await fetch(`https://${host}/snap/v1/transactions`, {
    method: "POST", signal: AbortSignal.timeout(20000),
    headers: {
      accept: "application/json", "content-type": "application/json",
      authorization: "Basic " + Buffer.from(process.env.MIDTRANS_SERVER_KEY + ":").toString("base64"),
    },
    body: JSON.stringify({
      transaction_details: { order_id: o.code, gross_amount: o.total },
      item_details: [
        ...items.map((i) => ({ id: String(i.variant_id), price: i.price, quantity: i.qty, name: `${i.product_name} ${i.variant_label}`.slice(0, 50) })),
        { id: "ONGKIR", price: o.shipping_cost, quantity: 1, name: "Ongkos kirim" },
        // Midtrans menolak transaksi kalau jumlah item tidak sama dengan totalnya, jadi potongan ditulis sebagai item minus.
        ...(o.discount + o.shipping_discount > 0 ? [{ id: "VOUCHER", price: -(o.discount + o.shipping_discount), quantity: 1, name: `Voucher ${o.voucher_code}`.slice(0, 50) }] : []),
      ],
      customer_details: { first_name: o.name, phone: o.phone, email: o.email },
      expiry: { unit: "minutes", duration: paymentMinutes() },
      page_expiry: { unit: "minutes", duration: paymentMinutes() },
      callbacks: { finish: `${siteUrl()}/pesanan/${o.code}?t=${o.token}` },
    }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.redirect_url) throw new Error(`Midtrans ${res.status}: ${JSON.stringify(data?.error_messages ?? data)}`);
  return data.redirect_url;
}

export type Notif = { order_id: string; status_code: string; gross_amount: string; signature_key: string; transaction_status: string; fraud_status?: string; payment_type?: string };
export function validSignature(n: Notif, key = process.env.MIDTRANS_SERVER_KEY) {
  if (!key) return false;
  const want = createHash("sha512").update(n.order_id + n.status_code + n.gross_amount + key).digest();
  const got = Buffer.from(String(n.signature_key), "hex");
  return got.length === want.length && timingSafeEqual(got, want);
}
