import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { query, tx } from "./db";
import { UserError } from "./errors";

export type Address = { name: string; phone: string; address: string; district: string; city: string; province: string; postal_code: string };
export type Customer = Address & { id: number; email: string };
export const SESSION_DAYS = 30;
const RESET_HOURS = 24;

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const token = () => randomBytes(32).toString("hex");
const cleanEmail = (s: string) => s.trim().toLowerCase();
const derive = (password: string, salt: string) =>
  new Promise<Buffer>((ok, no) => scrypt(password, salt, 64, { N: 2 ** 15, r: 8, p: 1, maxmem: 2 ** 26 }, (e, key) => (e ? no(e) : ok(key))));
async function hash(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await derive(password, salt)).toString("hex")}`;
}

export async function register(c: { name: string; email: string; phone: string; password: string }) {
  const [r] = await query<{ id: number }>("insert into customers(email, password_hash, name, phone) values ($1,$2,$3,$4) on conflict (email) do nothing returning id",
    [cleanEmail(c.email), await hash(c.password), c.name, c.phone]);
  if (!r) throw new UserError("Email ini sudah terdaftar. Silakan masuk.");
  return r.id;
}
export async function authenticate(email: string, password: string) {
  const [c] = await query<{ id: number; password_hash: string }>("select id, password_hash from customers where email = $1", [cleanEmail(email)]);
  // Email yang tidak terdaftar tetap dihitung, supaya lamanya jawaban tidak membocorkan siapa yang punya akun.
  const [salt, want] = (c?.password_hash ?? `${"0".repeat(32)}:${"0".repeat(128)}`).split(":");
  return timingSafeEqual(await derive(password, salt), Buffer.from(want, "hex")) && c ? c.id : null;
}

/** Yang disimpan di database hanya hash-nya, jadi isi tabel tidak bisa dipakai untuk masuk. */
export async function openSession(id: number) {
  const t = token();
  await query("delete from customer_sessions where expires_at < now()");
  await query("insert into customer_sessions(token_hash, customer_id, expires_at) values ($1, $2, now() + make_interval(days => $3::int))", [sha(t), id, SESSION_DAYS]);
  return t;
}
export async function closeSession(t: string) { await query("delete from customer_sessions where token_hash = $1", [sha(t)]); }
export async function sessionCustomer(t: string) {
  const [c] = await query<Customer>(`select c.id, c.email, c.name, c.phone, c.address, c.district, c.city, c.province, c.postal_code
    from customer_sessions s join customers c on c.id = s.customer_id where s.token_hash = $1 and s.expires_at > now()`, [sha(t)]);
  return c ?? null;
}

export async function saveAddress(id: number, a: Address) {
  await query("update customers set name=$2, phone=$3, address=$4, district=$5, city=$6, province=$7, postal_code=$8 where id=$1",
    [id, a.name, a.phone, a.address, a.district, a.city, a.province, a.postal_code]);
}
/** Hanya pesanan yang dibuat saat masuk. Pesanan tamu tidak dicocokkan lewat email karena email belum diverifikasi. */
export const customerOrders = (id: number) => query(
  `select o.code, o.token, o.status, o.total, o.created_at, (select string_agg(i.product_name || ' (' || i.variant_label || ') × ' || i.qty, ', ' order by i.id) from order_items i where i.order_id = o.id) as items
   from orders o where o.customer_id = $1 order by o.created_at desc limit 50`, [id]);

export async function createReset(id: number) {
  const t = token();
  const [r] = await query("update customers set reset_hash = $2, reset_expires = now() + make_interval(hours => $3::int) where id = $1 returning id", [id, sha(t), RESET_HOURS]);
  return r ? t : null;
}
export async function resetValid(t: string) {
  return (await query("select 1 from customers where reset_hash = $1 and reset_expires > now()", [sha(t)])).length > 0;
}
export async function useReset(t: string, password: string) {
  const h = await hash(password);
  return tx(async (q) => {
    const [c] = await q<{ id: number }>("update customers set password_hash = $2, reset_hash = null, reset_expires = null where reset_hash = $1 and reset_expires > now() returning id", [sha(t), h]);
    if (!c) return null;
    await q("delete from customer_sessions where customer_id = $1", [c.id]);
    return c.id;
  });
}
