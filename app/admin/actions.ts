"use server";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { endSession, passwordOk, requireAdmin, startSession } from "@/lib/auth";
import { query, tx } from "@/lib/db";
import { slugify } from "@/lib/format";
import { changeStatus, UserError } from "@/lib/orders";

const fails: number[] = [];
export async function login(_: unknown, form: FormData) {
  // Pembatas sederhana: paling banyak 30 percobaan gagal per 10 menit untuk satu server.
  const since = Date.now() - 600_000;
  while (fails.length && fails[0] < since) fails.shift();
  if (fails.length >= 30) return "Terlalu banyak percobaan. Coba lagi 10 menit lagi.";
  if (!passwordOk(String(form.get("password") ?? ""))) {
    fails.push(Date.now());
    await new Promise((r) => setTimeout(r, 700));
    return "Password salah.";
  }
  await startSession();
  redirect("/admin");
}
export async function logout() { await endSession(); redirect("/admin/login"); }

export async function moveOrder(_: unknown, form: FormData): Promise<string> {
  await requireAdmin();
  try {
    await changeStatus(String(form.get("code")), String(form.get("to")), { waybill: String(form.get("waybill") ?? "").trim().slice(0, 60) || undefined });
  } catch (e) {
    if (e instanceof UserError) return e.message;
    throw e;
  }
  refresh();
  return "";
}

export async function saveStock(_: unknown, form: FormData): Promise<string> {
  await requireAdmin();
  // Hanya angka yang diubah yang disimpan, supaya pesanan yang masuk saat halaman terbuka tidak tertimpa.
  const changes: { id: number; col: "stock" | "buffer"; to: number }[] = [];
  for (const [k, raw] of form) {
    const m = /^(stock|buffer)_(\d+)$/.exec(k);
    if (!m || raw === form.get(`awal_${k}`)) continue;
    const to = Number(raw);
    if (raw === "" || !Number.isInteger(to) || to < 0 || to > 100000) return "Stok harus angka bulat 0 atau lebih. Belum ada yang disimpan.";
    changes.push({ id: Number(m[2]), col: m[1] as "stock" | "buffer", to });
  }
  if (!changes.length) return "Tidak ada angka yang berubah.";
  await tx(async (q) => { for (const c of changes.sort((a, b) => a.id - b.id)) await q(`update variants set ${c.col} = $2 where id = $1`, [c.id, c.to]); });
  refresh();
  return `${changes.length} perubahan disimpan.`;
}

const url = z.string().trim().max(500).refine((s) => !s || /^https:\/\//.test(s) || /^\/(?!\/)/.test(s), "Alamat gambar harus diawali https:// atau /").transform((s) => s || null);
const VariantIn = z.object({
  id: z.number().int().positive().nullable(), color: z.string().trim().min(1, "Isi nama warna.").max(40), color_hex: z.string().regex(/^#[0-9a-f]{6}$/i),
  size: z.string().trim().min(1, "Isi ukuran.").max(40), price: z.number("Isi harga.").int().positive("Harga harus lebih dari 0.").max(100_000_000),
  compare_price: z.number().int().positive().nullable(), stock: z.number().int().min(0), buffer: z.number().int().min(0), image_url: url, active: z.boolean(),
});
const ProductIn = z.object({
  id: z.number().int().positive().nullable(), name: z.string().trim().min(3, "Isi nama produk.").max(120), category_id: z.number().int().positive(),
  description: z.string().trim().max(5000), material: z.string().trim().max(120), weight_g: z.number("Isi berat.").int().min(1, "Isi berat.").max(30000),
  image_url: url, gallery: z.string().max(5000).transform((s) => s.split("\n").map((x) => x.trim()).filter(Boolean)).refine((a) => a.every((x) => url.safeParse(x).success), "Alamat foto harus diawali https:// atau /").transform((a) => a.join("\n")),
  supplier_url: z.string().trim().max(500).refine((s) => !s || s.startsWith("https://"), "Tautan supplier harus diawali https://").transform((s) => s || null),
  active: z.boolean(), featured: z.boolean(), variants: z.array(VariantIn).min(1, "Tambahkan minimal satu varian.").max(200),
});
export type ProductInput = z.input<typeof ProductIn>;

export async function saveProduct(input: unknown): Promise<{ error: string } | { id: number }> {
  await requireAdmin();
  const parsed = ProductIn.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const p = parsed.data;
  const keys = p.variants.map((v) => `${v.color}|${v.size}`.toLowerCase());
  if (new Set(keys).size !== keys.length) return { error: "Ada dua varian dengan warna dan ukuran yang sama." };
  try {
    return { id: await tx(async (q) => {
      const fields = [p.name, p.category_id, p.description, p.material, p.weight_g, p.image_url, p.supplier_url, p.active, p.featured, p.gallery];
      let id = p.id;
      if (id) {
        const [r] = await q("update products set name=$1,category_id=$2,description=$3,material=$4,weight_g=$5,image_url=$6,supplier_url=$7,active=$8,featured=$9,gallery=$10 where id=$11 returning id", [...fields, id]);
        if (!r) throw new UserError("Produk tidak ditemukan.");
      } else {
        // Alamat halaman dibuat sekali dan tidak ikut berubah saat nama diganti, supaya tautan lama tetap hidup.
        const base = slugify(p.name) || "produk";
        const used = new Set((await q<{ slug: string }>("select slug from products where slug = $1 or slug like $1 || '-%'", [base])).map((r) => r.slug));
        let slug = base;
        for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;
        const [r] = await q("insert into products(name,category_id,description,material,weight_g,image_url,supplier_url,active,featured,gallery,slug) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning id", [...fields, slug]);
        id = r.id as number;
      }
      for (const v of p.variants) {
        const f = [v.color, v.color_hex, v.size, v.price, v.compare_price, v.buffer, v.image_url, v.active];
        if (v.id) await q("update variants set color=$1,color_hex=$2,size=$3,price=$4,compare_price=$5,buffer=$6,image_url=$7,active=$8 where id=$9 and product_id=$10", [...f, v.id, id]);
        else await q("insert into variants(color,color_hex,size,price,compare_price,buffer,image_url,active,product_id,stock) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)", [...f, id, v.stock]);
      }
      return id!;
    }) };
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    if ((e as any)?.code === "23505") return { error: "Ada dua varian dengan warna dan ukuran yang sama." };
    throw e;
  }
}
