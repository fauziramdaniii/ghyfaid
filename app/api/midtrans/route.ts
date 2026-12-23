import { expireOrder, markPaid } from "@/lib/orders";
import { validSignature, type Notif } from "@/lib/payment";

export async function POST(req: Request) {
  const n = (await req.json().catch(() => null)) as Notif | null;
  if (!n?.order_id || !validSignature(n)) return Response.json({ error: "tanda tangan tidak valid" }, { status: 403 });
  const paid = n.transaction_status === "settlement" || (n.transaction_status === "capture" && n.fraud_status === "accept");
  if (paid) {
    const result = await markPaid(n.order_id, Math.round(Number(n.gross_amount)), n.payment_type ?? "midtrans");
    if (result === "jumlah_beda") console.error("Jumlah pembayaran tidak cocok", n.order_id, n.gross_amount);
  } else if (n.transaction_status === "expire" || n.transaction_status === "cancel") {
    await expireOrder(n.order_id);
  }
  return Response.json({ ok: true });
}
