import { db, tx } from "../lib/db";
import { SCHEMA } from "../lib/schema";
import { slugify } from "../lib/format";

const CATS = [
  ["Pashmina", "Panjang dan mudah dibentuk, dari gaya santai sampai acara."],
  ["Segi Empat", "Ukuran klasik yang rapi untuk kerja, kuliah, dan harian."],
  ["Instan", "Tinggal pakai, tanpa jarum pentul."],
  ["Inner", "Dalaman yang menahan hijab tetap di tempatnya."],
];
type C = [string, string, number];
const P: { name: string; cat: string; mat: string; w: number; price: number; was?: number; sizes?: string[]; feat?: boolean; desc: string; colors: C[] }[] = [
  { name: "Pashmina Ceruty Contoh", cat: "Pashmina", mat: "Ceruty baby doll", w: 150, price: 49000, was: 59000, feat: true, desc: "Jatuh lembut dengan tekstur halus. Panjangnya cukup untuk menutup dada dengan beberapa gaya lilitan.", colors: [["Dusty Plum", "#8B5E7D", 14], ["Mocca", "#A07E64", 9], ["Sage", "#94A38B", 3], ["Hitam", "#1F1C20", 22]] },
  { name: "Pashmina Viscose Contoh", cat: "Pashmina", mat: "Viscose", w: 180, price: 65000, feat: true, desc: "Bahan ringan yang tidak licin, jadi lebih mudah ditata tanpa banyak jarum.", colors: [["Terakota", "#B4694C", 7], ["Biru Denim", "#5E7694", 11], ["Krem", "#E2D3BC", 6]] },
  { name: "Pashmina Lace Contoh", cat: "Pashmina", mat: "Viscose dengan tepi renda", w: 170, price: 79000, was: 89000, desc: "Tepi renda tipis untuk tampilan yang lebih rapi di acara keluarga.", colors: [["Burgundy", "#6E2436", 5], ["Peach", "#EBB9A2", 0], ["Lilac", "#B9A5CE", 8]] },
  { name: "Segi Empat Voal Contoh", cat: "Segi Empat", mat: "Voal", w: 110, price: 39000, feat: true, sizes: ["110x110 cm", "130x130 cm"], desc: "Tegak di dahi dan mudah dirapikan. Tersedia dalam dua ukuran.", colors: [["Putih Gading", "#F3EEE4", 10], ["Navy", "#26324F", 12], ["Rose", "#CF9095", 6]] },
  { name: "Segi Empat Motif Contoh", cat: "Segi Empat", mat: "Voal printing", w: 115, price: 55000, desc: "Warna lembut untuk dipadukan dengan atasan polos.", colors: [["Olive", "#767A50", 4], ["Ungu Muda", "#A991BE", 9]] },
  { name: "Instan Jersey Contoh", cat: "Instan", mat: "Jersey", w: 200, price: 59000, was: 69000, feat: true, sizes: ["M", "L"], desc: "Lentur dan menyerap keringat, cocok untuk aktivitas seharian.", colors: [["Hitam", "#1F1C20", 15], ["Abu Tua", "#66646A", 6], ["Maroon", "#702F3B", 2]] },
  { name: "Instan Pet Contoh", cat: "Instan", mat: "Jersey dengan pet lembut", w: 210, price: 62000, desc: "Pet lembut menjaga bentuk di dahi tanpa perlu ciput.", colors: [["Cokelat Susu", "#B4937A", 8], ["Biru Muda", "#A7BFD6", 7]] },
  { name: "Inner Ninja Contoh", cat: "Inner", mat: "Rayon spandek", w: 60, price: 25000, desc: "Menutup leher dan telinga, tetap ringan dipakai lama.", colors: [["Hitam", "#1F1C20", 30], ["Krem", "#E2D3BC", 18]] },
];

async function main() {
  const d = await db();
  await d.exec(SCHEMA);
  const [{ n }] = await d.query<{ n: number }>("select count(*)::int as n from categories");
  if (n > 0) console.log("Tabel sudah siap, data yang ada tidak diubah.");
  else {
    const empty = process.argv.includes("--tanpa-contoh");
    await tx(async (q) => {
      const cat: Record<string, number> = {};
      for (const [i, [name, desc]] of CATS.entries()) {
        const [r] = await q("insert into categories(slug,name,description,sort) values ($1,$2,$3,$4) returning id", [slugify(name), name, desc, i]);
        cat[name] = r.id;
      }
      if (empty) return;
      for (const p of P) {
        const [r] = await q("insert into products(slug,name,category_id,description,material,weight_g,featured) values ($1,$2,$3,$4,$5,$6,$7) returning id",
          [slugify(p.name), p.name, cat[p.cat], p.desc, p.mat, p.w, !!p.feat]);
        for (const [color, hex, stock] of p.colors) for (const [i, size] of (p.sizes ?? ["Satu ukuran"]).entries()) {
          await q("insert into variants(product_id,color,color_hex,size,price,compare_price,stock) values ($1,$2,$3,$4,$5,$6,$7)",
            [r.id, color, hex, size, p.price + i * 10000, p.was ? p.was + i * 10000 : null, stock]);
        }
      }
    });
    console.log(empty ? "Tabel dan kategori siap." : "Tabel dan data contoh siap.");
  }
  await d.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
