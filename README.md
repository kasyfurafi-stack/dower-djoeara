# Sistem Kasir Mie Djoeara
Stack: React (Vite) + Node/Express + MySQL. Pembayaran: **tunai** & **QRIS** (QRIS dikonfirmasi manual oleh kasir; tanpa integrasi pihak ketiga).

## Menjalankan lokal
1. Pasang Node 18+ dan MySQL 8.
2. `mysql -u root -p < database/schema.sql`
3. `cd backend && cp .env.example .env` → isi `JWT_SECRET`, `ADMIN_PASSWORD`, dan kredensial DB.
4. `npm install && npm run seed && npm start` (API di :4000; seed membuat akun admin dari .env)
5. Terminal lain: `cd frontend && npm install && npm run dev` → buka http://localhost:5173
6. Login admin → tambah menu/harga (data asli dari mitra) dan akun kasir (`POST /api/users`).

## Asumsi (ubah bila mitra berbeda)
- Kategori awal "Makanan"/"Minuman" hanya contoh; tanpa pajak/diskon; tanpa upload foto menu.
- Kasir hanya melihat riwayat miliknya; pembatalan hanya admin, wajib alasan, tercatat (tidak dihapus).
- Laporan hanya menghitung status `lunas`.
- Backup: `mysqldump -u root -p mie_djoeara > backup_$(date +%F).sql` (jadwalkan via cron/Task Scheduler).


## Pembaruan tampilan dan transaksi

Lihat `CARA-UPDATE-DAN-MENJALANKAN.txt` untuk langkah migrasi database, menjalankan aplikasi, ekspor laporan, dan mencetak nota.
