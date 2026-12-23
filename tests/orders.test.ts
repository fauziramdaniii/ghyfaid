/** Uji aturan stok dan pembayaran. Pakai database terpisah: TEST_DATABASE_URL (Postgres) atau PGlite sementara. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
delete process.env.DATABASE_URL; delete process.env.MIDTRANS_SERVER_KEY; delete process.env.BITESHIP_API_KEY; process.env.SITE_LIVE = "false";
if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
else process.env.PGLITE_DIR = mkdtempSync(join(tmpdir(), "ghyfa-"));

async function main() {
  const { db, query } = await import("../lib/db");
  const { SCHEMA } = await import("../lib/schema");
  const { placeOrder, markPaid, changeStatus, getOrder, expireOverdue, UserError } = await import("../lib/orders");
  const { cartVariants } = await import("../lib/catalog");
  const { validSignature } = await import("../lib/payment");
  const d = await db();
  await d.exec("drop table if exists order_events, order_items, orders, variants, products, categories cascade;" + SCHEMA);
  await query("insert into categories(slug,name) values ('a','A')");
  await query("insert into products(slug,name,category_id,weight_g) values ('p','P',1,200)");
  await query("insert into variants(product_id,color,color_hex,size,price,stock,buffer) values (1,'Hitam','#000000','S',50000,6,1)");
  const avail = async () => (await cartVariants([1]))[0].available;
  const stock = async () => (await query("select stock from variants where id=1"))[0].stock;
  const make = (qty: number, over = {}) => placeOrder({ items: [{ id: 1, qty }], name: "Uji", phone: "62811", email: "a@example.com", address: "Jl", district: "K", city: "B", province: "J", postal_code: "40111", note: "", courier: "contoh:hemat", expectedTotal: 50000 * qty + 12000, ...over });

  assert.equal(await avail(), 5, "cadangan 1 tidak ikut dijual");
  await assert.rejects(make(6), UserError);
  await assert.rejects(make(1, { expectedTotal: 1 }), UserError, "total dari browser tidak dipercaya");
  assert.equal(await avail(), 5);

  const race = await Promise.allSettled(Array.from({ length: 8 }, () => make(1)));
  assert.equal(race.filter((r) => r.status === "fulfilled").length, 5, "8 pembeli bersamaan, hanya 5 yang dapat");
  assert.equal(await avail(), 0);
  const codes = race.flatMap((r) => (r.status === "fulfilled" ? [r.value.code] : []));

  assert.equal(await markPaid(codes[0], 1, "qris"), "jumlah_beda");
  assert.equal(await markPaid(codes[0], 62000, "qris"), "ok");
  assert.equal(await markPaid(codes[0], 62000, "qris"), "sudah", "notifikasi ganda aman");
  await assert.rejects(changeStatus(codes[0], "dikirim"), UserError);
  await changeStatus(codes[0], "diproses");
  assert.deepEqual([await stock(), await avail()], [5, 0], "diproses mengurangi stok, ketersediaan tetap");
  await assert.rejects(changeStatus(codes[0], "dikirim"), UserError, "resi wajib");
  await changeStatus(codes[0], "dikirim", { waybill: "X1" });

  await query("update orders set expires_at = now() - interval '1 minute' where code = $1", [codes[1]]);
  assert.equal(await avail(), 1, "lewat batas bayar melepas stok");
  await expireOverdue();
  assert.equal((await getOrder(codes[1]))!.status, "kedaluwarsa");
  await markPaid(codes[1], 62000, "va");
  const late = (await getOrder(codes[1]))!;
  assert.deepEqual([late.status, late.needs_check], ["dibayar", true], "bayar terlambat ditandai");

  await markPaid(codes[2], 62000, "va");
  await changeStatus(codes[2], "diproses");
  await changeStatus(codes[2], "batal");
  assert.equal(await stock(), 5, "batal setelah diproses mengembalikan stok");
  assert.equal(await getOrder(codes[2], "salah"), null, "token wajib cocok");

  const n = { order_id: "A", status_code: "200", gross_amount: "10000.00", transaction_status: "settlement", signature_key: createHash("sha512").update("A20010000.00rahasia").digest("hex") };
  assert.ok(validSignature(n, "rahasia"));
  assert.ok(!validSignature({ ...n, gross_amount: "1.00" }, "rahasia"));
  await d.close();
  console.log("Semua uji lolos");
}
main().catch((e) => { console.error(e); process.exit(1); });
