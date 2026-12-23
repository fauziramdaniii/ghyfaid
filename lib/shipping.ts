export type Rate = { code: string; service: string; label: string; duration: string; price: number };
export const shippingIsMock = () => !process.env.BITESHIP_API_KEY;

export async function getRates(postal: string, weightG: number, value: number): Promise<Rate[]> {
  if (shippingIsMock()) {
    if (process.env.SITE_LIVE === "true") throw new Error("BITESHIP_API_KEY belum diisi");
    // Tarif contoh, bukan tarif kurir sebenarnya.
    const kg = Math.max(1, Math.ceil((weightG - 300) / 1000));
    const zone = Number(postal[0]);
    const base = [11000, 14000, 32000, 30000, 12000, 15000, 18000, 34000, 36000, 42000][zone];
    return [
      { code: "contoh", service: "hemat", label: "Kurir Contoh Hemat", duration: "3-5 hari", price: base * kg },
      { code: "contoh", service: "reguler", label: "Kurir Contoh Reguler", duration: "2-3 hari", price: (base + 4000) * kg },
    ];
  }
  const origin = Number(process.env.ORIGIN_POSTAL_CODE);
  if (!origin) throw new Error("ORIGIN_POSTAL_CODE belum diisi");
  const res = await fetch("https://api.biteship.com/v1/rates/couriers", {
    method: "POST", signal: AbortSignal.timeout(15000),
    headers: { authorization: process.env.BITESHIP_API_KEY!, "content-type": "application/json" },
    body: JSON.stringify({
      origin_postal_code: origin, destination_postal_code: Number(postal),
      couriers: process.env.COURIERS || "jne,jnt,sicepat,anteraja",
      items: [{ name: "Hijab", value, weight: weightG, quantity: 1 }],
    }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.success) throw new Error(`Biteship ${res.status}: ${data?.error ?? "respons tidak dikenal"}`);
  return (data.pricing as any[]).map((p) => ({
    code: p.courier_code, service: p.courier_service_code,
    label: `${p.courier_name} ${p.courier_service_name}`, duration: String(p.duration ?? "").replace("days", "hari").replace("hours", "jam"), price: p.price,
  })).sort((a, b) => a.price - b.price);
}
