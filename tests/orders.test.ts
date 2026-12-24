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
  await d.exec("drop table if exists customer_sessions, customers, order_events, order_items, orders, vouchers, promo_products, promos, variants, products, categories cascade;" + SCHEMA);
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

  // Promo: harga turun selama berjalan, dan harga normal tetap tersimpan.
  await query("insert into products(slug,name,category_id,weight_g) values ('p2','P2',1,200)");
  await query("insert into variants(product_id,color,color_hex,size,price,compare_price,stock,buffer) values (2,'Krem','#eeeeee','S',69079,92105,50,0)");
  const v2 = async () => (await cartVariants([2]))[0];
  await query("insert into promos(name,percent,all_products,starts_at) values ('Nanti',50,true,now() + interval '1 day')");
  assert.equal((await v2()).price, 69079, "promo terjadwal belum berlaku");
  await query("insert into promos(name,percent) values ('Pilihan',20)");
  await query("insert into promo_products values (2,2)");
  await query("insert into promos(name,percent,all_products) values ('Semua',10,true)");
  const pv = await v2();
  assert.deepEqual([pv.price, pv.compare_price, pv.base_price, pv.promo], [55200, 69079, 69079, 20], "diskon terbesar yang dipakai, dibulatkan ke bawah");
  assert.equal((await cartVariants([1]))[0].promo, 10);
  const buy = (over = {}) => make(1, { items: [{ id: 2, qty: 2 }], expectedTotal: 110400 + 12000, ...over });
  await assert.rejects(buy({ expectedTotal: 69079 * 2 + 12000 }), UserError, "harga sebelum promo ditolak");

  // Voucher
  const { voucherDiscount } = await import("../lib/voucher-rule");
  const rule = { code: "X", kind: "persen" as const, value: 10, max_discount: 5000, min_subtotal: 20000 };
  assert.deepEqual(voucherDiscount(rule, 100000, 9000), { discount: 5000, shipping_discount: 0 });
  assert.ok("error" in voucherDiscount(rule, 19999, 0));
  assert.deepEqual(voucherDiscount({ ...rule, kind: "nominal", value: 90000 }, 30000, 9000), { discount: 30000, shipping_discount: 0 }, "potongan tidak melebihi belanja");
  await query("insert into vouchers(code,kind,value,max_discount,quota,per_phone) values ('HEMAT10','persen',10,10000,2,1), ('ONGKIR','ongkir',20000,null,null,null)");
  await query("insert into vouchers(code,kind,value,ends_at) values ('LAMA','nominal',5000,now() - interval '1 day')");
  await query("insert into vouchers(code,kind,value,active) values ('MATI','nominal',5000,false)");
  for (const voucher of ["LAMA", "MATI", "TIDAKADA"]) await assert.rejects(buy({ voucher, expectedTotal: 117400 }), UserError);
  await assert.rejects(buy({ voucher: "HEMAT10" }), UserError, "total tanpa potongan ditolak");
  const a = await buy({ voucher: "hemat10", phone: "62801", expectedTotal: 112400 });
  await assert.rejects(buy({ voucher: "HEMAT10", phone: "62801", expectedTotal: 112400 }), /Nomor HP/);
  const rush = await Promise.allSettled(["62802", "62803", "62804", "62805"].map((phone) => buy({ voucher: "HEMAT10", phone, expectedTotal: 112400 })));
  assert.equal(rush.filter((r) => r.status === "fulfilled").length, 1, "kuota 2 tidak terlampaui oleh pesanan bersamaan");
  await changeStatus(a.code, "batal");
  const again = await buy({ voucher: "HEMAT10", phone: "62801", expectedTotal: 112400 });
  const ship = await buy({ voucher: "ONGKIR", expectedTotal: 110400 });
  const so = (await getOrder(ship.code))!;
  assert.deepEqual([so.total, so.discount, so.shipping_discount, so.items[0].base_price], [110400, 0, 12000, 69079]);

  // Laporan: hanya yang dibayar dan tidak batal, menurut tanggal WIB.
  const { totals, daily, byVoucher, byProduct, csv, readRange, previous } = await import("../lib/report");
  await query("update orders set paid_at = null, status = 'batal' where code not in ($1,$2)", [again.code, ship.code]);
  await markPaid(again.code, 112400, "qris"); await markPaid(ship.code, 110400, "qris");
  await query("update orders set paid_at = '2026-01-09T17:30:00Z' where code = $1", [again.code]);
  await query("update orders set paid_at = '2026-01-10T16:59:00Z' where code = $1", [ship.code]);
  const r = readRange("2026-01-10", "2026-01-10"), t = await totals(r);
  assert.deepEqual([t.orders, t.qty, t.subtotal, t.discount, t.net, t.shipping_discount, t.received], [2, 4, 220800, 10000, 210800, 12000, 222800]);
  assert.equal(t.promo_cut, (69079 - 55200) * 4);
  assert.equal((await totals(previous(r))).orders, 0, "00.30 WIB masuk hari berikutnya, bukan tanggal UTC");
  assert.deepEqual((await daily(readRange("2026-01-09", "2026-01-11"))).map((x) => x.orders), [0, 2, 0]);
  assert.equal((await byVoucher(r)).length, 2);
  assert.equal((await byProduct(r))[0].qty, 4);
  await query("update orders set city = '=1+1;\"x' where code = $1", [ship.code]);
  assert.ok((await csv(r)).includes(`"'=1+1;""x"`), "teks pembeli tidak menjadi rumus");
  await changeStatus(ship.code, "batal");
  const after = await totals(r);
  assert.deepEqual([after.orders, after.cancelled, after.cancelled_total], [1, 1, 110400]);
  process.env.MIDTRANS_SERVER_KEY = "x";
  assert.equal((await totals(r)).orders, 0, "simulasi tidak dihitung setelah pembayaran asli aktif");
  delete process.env.MIDTRANS_SERVER_KEY;

  // Akun pembeli
  const c = await import("../lib/customers");
  const me = await c.register({ name: "Sari", email: "Sari@Example.com", phone: "62812", password: "rahasia-1" });
  await assert.rejects(c.register({ name: "X", email: "sari@example.com", phone: "62813", password: "rahasia-2" }), UserError, "email sama beda huruf besar ditolak");
  assert.equal(await c.authenticate("sari@example.com", "salah"), null);
  assert.equal(await c.authenticate("tidakada@example.com", "rahasia-1"), null);
  assert.equal(await c.authenticate(" SARI@example.com", "rahasia-1"), me);
  const [saved] = await query("select password_hash from customers where id = $1", [me]);
  assert.ok(!saved.password_hash.includes("rahasia-1"));
  const s1 = await c.openSession(me), s2 = await c.openSession(me);
  assert.equal((await c.sessionCustomer(s1))!.email, "sari@example.com");
  assert.ok(!("password_hash" in (await c.sessionCustomer(s1))!), "hash password tidak ikut terkirim ke browser");
  assert.equal(await c.sessionCustomer("palsu"), null);
  await c.closeSession(s1);
  assert.equal(await c.sessionCustomer(s1), null);
  await query("update vouchers set active = false"); await query("update promos set active = false"); await query("update variants set stock = 50 where id = 1");
  const mine = await make(1, { customerId: me });
  await make(1, { email: "sari@example.com", phone: "62812" });
  assert.deepEqual((await c.customerOrders(me)).map((o) => o.code), [mine.code], "pesanan tamu dengan email sama tidak ikut terlihat");
  const old = (await c.createReset(me))!, token = (await c.createReset(me))!;
  assert.equal(await c.useReset(old, "baru-sekali"), null, "tautan lama mati setelah dibuat yang baru");
  assert.equal(await c.useReset(token, "baru-sekali"), me);
  assert.equal(await c.useReset(token, "baru-lagi-1"), null, "tautan hanya sekali pakai");
  assert.equal(await c.sessionCustomer(s2), null, "ganti password mengeluarkan semua perangkat");
  assert.equal(await c.authenticate("sari@example.com", "baru-sekali"), me);
  const stale = (await c.createReset(me))!;
  await query("update customers set reset_expires = now() - interval '1 minute' where id = $1", [me]);
  assert.equal(await c.useReset(stale, "terlambat-1"), null);

  await d.close();
  console.log("Semua uji lolos");
}
main().catch((e) => { console.error(e); process.exit(1); });
