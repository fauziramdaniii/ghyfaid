import { cookies } from "next/headers";
import { closeSession, openSession, SESSION_DAYS, sessionCustomer } from "./customers";

const COOKIE = "ghyfa_akun";
export const loginRequired = () => process.env.WAJIB_LOGIN === "true";
export async function currentCustomer() {
  const t = (await cookies()).get(COOKIE)?.value;
  return t ? sessionCustomer(t) : null;
}
export async function signIn(id: number) {
  (await cookies()).set(COOKIE, await openSession(id), {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: SESSION_DAYS * 86400, secure: (process.env.SITE_URL ?? "").startsWith("https"),
  });
}
export async function signOut() {
  const jar = await cookies(), t = jar.get(COOKIE)?.value;
  if (t) await closeSession(t);
  jar.delete(COOKIE);
}
