/** Memasukkan produk dari file JSON. Aman dijalankan ulang: produk dicocokkan lewat slug, varian lewat warna dan ukuran. */
import { readFileSync } from "node:fs";
import { db, tx } from "../lib/db";
import { SCHEMA } from "../lib/schema";

type In = {
  slug: string; name: string; category: string; description: string; material: string; weight_g: number; featured: boolean; image_url: string; gallery: string[];
  variants: { color: string; color_hex: string; size: string; price: number; compare_price: number | null; stock: number; image_url: string }[];
};
async function main() {
  const file = process.argv[2];
  if (!file) throw new Error("Cara pakai: npm run import -- produk.json");
  const list: In[] = JSON.parse(readFileSync(file, "utf8"));
  const d = await db();
  await d.exec(SCHEMA);
  let n = 0;
  await tx(async (q) => {
    // Dimasukkan dari belakang supaya urutan "Terbaru" di toko sama dengan urutan di file.
    for (const p of [...list].reverse()) {
      const [c] = await q("select id from categories where name = $1", [p.category]);
      if (!c) throw new Error(`Kategori "${p.category}" belum ada. Jalankan npm run setup -- --tanpa-contoh dulu.`);
      const [r] = await q(
        `insert into products(slug,name,category_id,description,material,weight_g,featured,image_url,gallery) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         on conflict (slug) do update set name=excluded.name, category_id=excluded.category_id, description=excluded.description, material=excluded.material,
           weight_g=excluded.weight_g, featured=excluded.featured, image_url=excluded.image_url, gallery=excluded.gallery returning id`,
        [p.slug, p.name, c.id, p.description, p.material, p.weight_g, p.featured, p.image_url || null, p.gallery.join("\n")]);
      for (const v of p.variants) {
        await q(
          `insert into variants(product_id,color,color_hex,size,price,compare_price,stock,image_url) values ($1,$2,$3,$4,$5,$6,$7,$8)
           on conflict (product_id,color,size) do update set color_hex=excluded.color_hex, price=excluded.price, compare_price=excluded.compare_price, stock=excluded.stock, image_url=excluded.image_url`,
          [r.id, v.color, v.color_hex, v.size, v.price, v.compare_price, v.stock, v.image_url || null]);
        n++;
      }
    }
  });
  console.log(`${list.length} produk dan ${n} varian masuk.`);
  await d.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
