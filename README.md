# Web toko Ghyfa ID

Toko online hijab: katalog, pencarian dan filter, varian warna/ukuran, keranjang, checkout, ongkir, pembayaran, lacak pesanan, dan admin. Dibuat dengan Next.js dan Postgres. Tampilan toko dan admin mengikuti template [Shopco](https://github.com/mohammadoftadeh/next-ecommerce-shopco) (MIT), ditulis ulang tanpa Tailwind, Redux, dan Framer Motion supaya ringan di HP. Lisensi pihak ketiga ada di folder `LICENSES`.

Gambar di `public/toko` adalah foto produk yang latarnya dihapus: `hero.webp` untuk halaman depan dan `kategori-<slug>.webp` untuk kartu kategori. Kategori tanpa gambar di sana memakai foto produk pertamanya.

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

## Voucher, promo, dan laporan

- **Promo** (Admin > Promo) memotong harga produk dalam persen selama waktunya. Harga normal di halaman Produk tidak berubah. Kalau satu produk kena beberapa promo, dipakai diskon terbesar. Harganya dibulatkan ke bawah ke Rp100.
- **Voucher** (Admin > Voucher) dimasukkan pembeli saat checkout: persen, nominal, atau potongan ongkir. Satu voucher per pesanan, dan boleh dipakai untuk barang yang sedang promo. Kuota terpakai sejak pesanan dibuat, lalu kembali kalau pesanan batal atau tidak dibayar.
- **Laporan** (Admin > Laporan) menghitung pesanan menurut tanggal bayar dalam WIB. Pesanan yang dibatalkan setelah dibayar tidak masuk penjualan. Setelah kunci Midtrans diisi, pesanan simulasi tidak ikut dihitung.

Setelah memperbarui kode, jalankan `npm run setup -- --tanpa-contoh` sekali. Perintah ini menambah tabel dan kolom baru tanpa mengubah data yang ada.

## Akun pembeli

- Pembeli bisa daftar dan masuk dengan email dan password. Halaman **Akun saya** berisi riwayat pesanan dan alamat yang terisi sendiri saat checkout.
- `WAJIB_LOGIN=true` mewajibkan akun sebelum checkout. Dengan `false`, pembeli boleh memesan tanpa akun. Katalog dan keranjang selalu terbuka. Jalankan ulang server setelah mengubahnya.
- Riwayat hanya memuat pesanan yang dibuat saat sudah masuk. Pesanan tanpa akun tetap dibuka lewat Lacak pesanan.
- Toko belum mengirim email, jadi alamat email tidak diverifikasi. Untuk pelanggan yang lupa password, buat tautannya di **Admin > Pelanggan** lalu kirim lewat WhatsApp. Isi `WHATSAPP` supaya pembeli bisa menghubungi toko dari halaman Lupa password.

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

Laporan laba (harga modal belum dicatat), unggah foto langsung dari admin (sekarang memakai alamat foto), email notifikasi, dan pelacakan posisi paket otomatis.
