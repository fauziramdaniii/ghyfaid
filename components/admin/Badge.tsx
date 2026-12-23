const TONE: Record<string, string> = {
  "Menunggu pembayaran": "wait", "Sudah dibayar": "good", "Sedang disiapkan": "move", "Dalam pengiriman": "move", Selesai: "good", Dibatalkan: "bad", "Batas bayar terlewat": "",
  Berjalan: "good", Terjadwal: "move", "Kuota habis": "bad", Ya: "good",
};
export const Badge = ({ children }: { children: string }) => <span className={`badge ${TONE[children] ?? ""}`}>{children}</span>;
