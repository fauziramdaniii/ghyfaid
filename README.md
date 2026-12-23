# Web toko Ghyfa ID

Toko online hijab: katalog, pencarian dan filter, varian warna/ukuran, keranjang, checkout, ongkir, pembayaran, lacak pesanan, dan admin. Dibuat dengan Next.js dan Postgres. Warna dan huruf mengikuti logo Ghyfa ID (hitam putih, serif).

## Mencoba di komputer sendiri

Perlu Node.js 22 atau lebih baru.

```bash
npm install
cp .env.example .env      # isi ADMIN_PASSWORD dan SESSION_SECRET
npm run setup             # membuat tabel dan produk contoh
npm run build && npm start
```

Toko ada di http://localhost:3000 dan admin di http://localhost:3000/admin. Tanpa `DATABASE_URL`, data disimpan di folder `.data`; jangan jalankan `npm run setup` saat server menyala dalam mode ini.

`npm run setup -- --tanpa-contoh` hanya membuat tabel dan kategori. Untuk mengulang dari kosong di komputer sendiri, hapus folder `.data`.

## Memasukkan produk dari file

```bash
npm run setup -- --tanpa-contoh
npm run import -- produk.json
```

File JSON-nya sengaja tidak ada di repositori karena berisi angka stok. Foto produknya ada di `public/produk`. Menjalankan ulang akan menimpa harga dan stok sesuai isi file.

## Cara stok dihitung

Bisa dijual = stok supplier − cadangan − barang di pesanan yang belum diproses.

- Pesanan menahan stok sejak dibuat. Kalau tidak dibayar sampai batas waktu (`PAYMENT_MINUTES`), stoknya lepas sendiri.
- Saat pesanan ditandai **diproses** (barang sudah dipesan ke supplier), angka stok berkurang.
- Angka stok supplier di halaman **Admin > Stok** boleh diperbarui kapan saja tanpa merusak pesanan yang berjalan.
- Belum ada sinkron otomatis dari Tokopedia. Angkanya diisi manual.

## Sebelum toko dibuka

1. Siapkan Postgres, isi `DATABASE_URL`, lalu jalankan `npm run setup -- --tanpa-contoh`.
2. Isi `SITE_URL` dengan alamat https toko.
3. Midtrans: isi `MIDTRANS_SERVER_KEY`, dan atur Notification URL ke `<SITE_URL>/api/midtrans`. Uji dulu di sandbox, lalu ganti ke kunci produksi dan `MIDTRANS_PRODUCTION=true`.
4. Biteship: isi `BITESHIP_API_KEY`, `ORIGIN_POSTAL_CODE`, dan `COURIERS`.
5. Masukkan produk asli, lalu setel `SITE_LIVE=true`. Ini membuka pengindeksan Google dan mematikan semua simulasi.

Kunci dan password hanya ditaruh di `.env` atau pengaturan hosting, jangan di repositori.

## Uji

```bash
npm run typecheck
npm test                                  # database sementara
TEST_DATABASE_URL=postgres://... npm test # Postgres; ISI DATABASE INI DIHAPUS
```

## Belum ada

Voucher, laporan penjualan, unggah foto langsung dari admin (sekarang memakai alamat foto), email notifikasi, dan pelacakan posisi paket otomatis.
