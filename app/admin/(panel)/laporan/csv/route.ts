import { isAdmin } from "@/lib/auth";
import { csv, readRange } from "@/lib/report";
export async function GET(req: Request) {
  if (!(await isAdmin())) return new Response("Masuk ke admin dulu.", { status: 401 });
  const p = new URL(req.url).searchParams, r = readRange(p.get("dari"), p.get("sampai"));
  return new Response(await csv(r), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="penjualan-${r.from}-sampai-${r.to}.csv"`, "cache-control": "no-store" } });
}
