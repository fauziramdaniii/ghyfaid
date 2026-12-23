import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "ghyfa_admin";
const DAYS = 7;
const sha = (s: string) => createHash("sha256").update(s).digest();

function sign(exp: string) {
  const secret = process.env.SESSION_SECRET ?? "";
  if (secret.length < 32) throw new Error("SESSION_SECRET minimal 32 karakter");
  // Password ikut ditandatangani, jadi menggantinya langsung mengeluarkan semua sesi lama.
  return createHmac("sha256", secret).update(`${exp}.${process.env.ADMIN_PASSWORD}`).digest("hex");
}
export function passwordOk(input: string) {
  const want = process.env.ADMIN_PASSWORD;
  if (!want || want.length < 8) throw new Error("ADMIN_PASSWORD minimal 8 karakter");
  return timingSafeEqual(sha(input), sha(want));
}
export async function startSession() {
  const exp = String(Date.now() + DAYS * 864e5);
  (await cookies()).set(COOKIE, `${exp}.${sign(exp)}`, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: DAYS * 86400, secure: (process.env.SITE_URL ?? "").startsWith("https"),
  });
}
export const endSession = async () => { (await cookies()).delete(COOKIE); };
export async function isAdmin() {
  const [exp, sig] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return timingSafeEqual(sha(sig), sha(sign(exp)));
}
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
