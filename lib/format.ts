export const rupiah = (n: number) => "Rp" + new Intl.NumberFormat("id-ID").format(n);
export const tanggal = (d: Date | string) =>
  new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(d)) + " WIB";
export const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const normalPhone = (s: string) => s.replace(/\D/g, "").replace(/^0/, "62").replace(/^8/, "628");

export const STATUS: Record<string, string> = {
  menunggu_bayar: "Menunggu pembayaran", dibayar: "Sudah dibayar", diproses: "Sedang disiapkan",
  dikirim: "Dalam pengiriman", selesai: "Selesai", batal: "Dibatalkan", kedaluwarsa: "Batas bayar terlewat",
};

/** Kelompok warna untuk filter, dihitung dari kode warna supaya admin tidak perlu mengisinya. */
export function colorFamily(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (l < 0.16) return "Hitam";
  if (l > 0.9) return "Putih";
  const s = d / (1 - Math.abs(2 * l - 1) || 1);
  if (s < 0.1) return "Abu-abu";
  const h = (60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4)) % 360;
  if (h >= 330 || h < 14) return l > 0.55 ? "Merah muda" : "Merah";
  if (h < 50) return l > 0.7 ? "Krem" : "Cokelat";
  if (h < 70) return "Kuning";
  if (h < 170) return "Hijau";
  if (h < 255) return "Biru";
  return "Ungu";
}

/** Isian datetime-local di admin selalu berarti waktu WIB, di mana pun servernya berjalan. */
export const fromWib = (s: string) => (s ? new Date(`${s.slice(0, 16)}:00+07:00`) : null);
export const toWib = (d: Date | string | null) => (d ? new Date(+new Date(d) + 7 * 36e5).toISOString().slice(0, 16) : "");
/** Keadaan voucher atau promo saat ini. */
export function periodState(p: { active: boolean; starts_at: Date | string; ends_at: Date | string | null }, now = Date.now()) {
  if (!p.active) return "Nonaktif";
  if (+new Date(p.starts_at) > now) return "Terjadwal";
  return p.ends_at && +new Date(p.ends_at) <= now ? "Berakhir" : "Berjalan";
}
