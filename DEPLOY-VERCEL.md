# Deploy Sistem Kasir Mie Djoeara — Vercel + TiDB Cloud (gratis)

Ringkasan: **frontend React** dan **backend Express** di-host di satu project Vercel
(satu domain, HTTPS otomatis), **database MySQL** di TiDB Cloud Serverless (free).

```
Browser ──► https://<project>.vercel.app  (React static + /api/* serverless)
                                   │
                                   └──► TiDB Cloud Serverless (MySQL, TLS)
```

---

## File yang sudah disiapkan

| File | Fungsi |
|---|---|
| `package.json` (root) | dependency backend agar serverless Vercel bisa jalan |
| `vercel.json` | build frontend + output `frontend/dist` |
| `api/[...path].js` | meneruskan semua `/api/*` ke Express dengan path asli |
| `database/tidb-schema.sql` | schema tanpa `CREATE DATABASE` (dipakai TiDB) |
| `database/tidb-seed.sql` | akun admin & kasir default (password sudah di-hash) |

> `backend/server.js` tidak perlu diubah: sudah ada `module.exports = app` dan
> `app.listen` hanya jalan saat dijalankan langsung (`require.main === module`).

> **Catatan:** `backend/package.json` sengaja di-rename menjadi `backend/package.json.bak`.
> Tujuannya agar Vercel tidak mendeteksi `backend` sebagai "service" kedua (yang membuat
> CLI memaksa mode *Services* dan bentrok dengan `vercel.json`). Dependency backend sudah
> dipindah ke `package.json` di root, jadi deploy tetap jalan. Kalau mau menjalankan
> backend secara lokal: rename balik file `.bak` lalu `npm install` di folder `backend`.

---

## BAGIAN 1 — Siapkan database gratis (TiDB Cloud Serverless)

1. Buka https://tidbcloud.com → daftar (bisa pakai Google/GitHub).
2. **Create Cluster** → pilih **Serverless** → plan **Free**.
3. Pilih region **`us-east-1` (Virginia)** — paling dekat dengan region default
   fungsi Vercel Hobby (Washington DC), supaya query tidak lambat.
4. Setelah cluster jadi, buka **Connect** → tab **General** (atau Node.js), catat:
   - **Host**  contoh: `gateway01.us-east-1.prod.aws.tidbcloud.com`
   - **Port**  `4000`
   - **User**  contoh: `3AbC123xyz.root`
   - **Password** (klik *Generate password* lalu simpan)
   - **Database** `test`
5. Buka **SQL Editor**, jalankan isi file **`database/tidb-schema.sql`**
   (copy-paste seluruhnya → Run).
6. Masih di SQL Editor, jalankan isi file **`database/tidb-seed.sql`**
   (membuat akun default).
7. Cek: `SELECT username, role FROM users;` → harus ada 2 baris.

> Akun default: **admin** `owner mie djoeara` / `hanyaowner12`,
> **kasir** `kasir mie djoeara` / `kasirdjoeara34`.
> Ganti password setelah login pertama.

---

## BAGIAN 2 — Deploy ke Vercel

Repo asli ini milik akun GitHub orang lain, jadi cara paling aman **deploy langsung
dari folder lokal** (tidak perlu push ke GitHub).

### 2a. Install & login Vercel CLI (sekali saja)

```powershell
npm install -g vercel
vercel login
```

### 2b. Deploy dari folder project

```powershell
cd C:\BELAJAR\META\dower-djoeara
vercel
```

Jawab pertanyaan interaktif:
- *Set up and deploy?* → **Y**
- *Which scope?* → pilih akun Anda
- *Link to existing project?* → **N**
- *Project name* → mis. `kasir-mie-djoeara`
- *Directory* → tekan **Enter** (root folder ini)

Setelah selesai akan muncul URL preview `https://kasir-mie-djoeara-xxxx.vercel.app`.

### 2c. Isi Environment Variables

Cara mudah: **Vercel Dashboard → project → Settings → Environment Variables**,
tambahkan (scope: Production, Preview, Development):

| Key | Value |
|---|---|
| `DB_HOST` | host TiDB Anda |
| `DB_PORT` | `4000` |
| `DB_USER` | user TiDB Anda |
| `DB_PASS` | password TiDB Anda |
| `DB_NAME` | `test` |
| `DB_SSL` | `true` |
| `DB_SSL_REJECT_UNAUTHORIZED` | `false` (lihat catatan TLS di bawah) |
| `DB_CONN_LIMIT` | `3` |
| `JWT_SECRET` | string acak panjang (lihat cara di bawah) |

Buat `JWT_SECRET` acak:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Atau lewat CLI (ulangi per key):

```powershell
vercel env add JWT_SECRET production
```

> **Catatan TLS:** TiDB Cloud mewajibkan TLS. Jika muncul error
> `self-signed certificate in certificate chain` / `unable to verify the first certificate`,
> set `DB_SSL_REJECT_UNAUTHORIZED=false`. Koneksi tetap terenkripsi, hanya verifikasi
> CA dilewati.

### 2d. Deploy production

```powershell
vercel --prod
```

Environment variable baru **wajib redeploy** agar terbaca.

---

## BAGIAN 3 — Verifikasi

1. Buka `https://<project>.vercel.app/api/health` → harus `{"ok":true}`.
2. Buka `https://<project>.vercel.app` → muncul halaman login.
3. Login sebagai **admin** (`owner mie djoeara` / `hanyaowner12`), lalu:
   - tambah kategori & menu,
   - buat akun kasir baru (menu *Akun*),
   - uji transaksi tunai & QRIS.
4. Selesai — URL itu yang dikumpulkan untuk tugas.

---

## Troubleshooting

| Gejala | Penyebab & solusi |
|---|---|
| Halaman putih / 404 di `/` | `outputDirectory` salah; pastikan `vercel.json` seperti di repo ini, lalu redeploy |
| `/api/health` 500 `Database tidak dapat dihubungi` | `DB_HOST/DB_USER/DB_PASS/DB_NAME` salah, atau IP/region salah. Cek ulang dari menu *Connect* TiDB |
| Error `JWT_SECRET belum diisi` di log | env `JWT_SECRET` belum diset / belum redeploy |
| `ER_ACCESS_DENIED_ERROR` | password TiDB salah atau user kurang suffix `.root` |
| `self-signed certificate` | set `DB_SSL_REJECT_UNAUTHORIZED=false` |
| Login selalu "tidak sesuai" | `tidb-seed.sql` belum dijalankan, atau password diubah |
| Perubahan env tidak berefek | jalankan `vercel --prod` lagi |

---

## Batasan Vercel Hobby (gratis) yang perlu diketahui

- **Khusus non-komersial** — cocok untuk tugas. Untuk usaha nyata pakai plan Pro.
- Fungsi serverless *cold start* → request pertama bisa terasa lambat.
- Tiap request membuka koneksi DB baru (pool kecil); `DB_CONN_LIMIT=3` cukup.
- File lokal tidak persisten — app ini tidak menyimpan upload ke disk
  (foto menu memakai URL), jadi aman.
- Timeout fungsi 10 detik (Hobby) — cukup untuk operasi kasir.

---

## Alternatif cepat (tanpa CLI): GitHub + Dashboard Vercel

1. Buat repo baru di akun GitHub Anda, lalu:
   ```powershell
   cd C:\BELAJAR\META\dower-djoeara
   git remote set-url origin https://github.com/<USERNAME>/kasir-mie-djoeara.git
   git add -A
   git commit -m "Siap deploy Vercel + TiDB"
   git push -u origin main
   ```
2. Buka https://vercel.com/new → **Import** repo tersebut → isi Environment Variables
   seperti tabel di atas → **Deploy**.
