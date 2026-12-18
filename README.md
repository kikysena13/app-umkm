# UMKM Finance

Aplikasi manajemen keuangan UMKM berbasis React, Express, Prisma, dan MySQL.

## Fitur utama

- Dashboard ringkasan, arus kas, pengeluaran kategori, dan anggaran pada periode yang dipilih.
- Transaksi pemasukan/pengeluaran dengan pencarian, filter, soft delete, dan validasi.
- Kategori pemasukan/pengeluaran dengan arsip otomatis saat masih digunakan.
- Anggaran per kategori dan periode.
- Laporan ringkasan serta data arus kas harian, pengeluaran kategori, ekspor cetak/PDF, dan CSV yang dapat dibuka di Excel.
- Profil usaha, anggota tim, undangan melalui tautan berbatas waktu, dan peran akses.
- Desain responsif desktop, tablet, dan mobile dengan bottom navigation.

## Alur akun dan usaha

1. Buka aplikasi; pengguna yang belum masuk diarahkan ke `/login`.
2. Pengguna baru memilih **Daftar**. Akun dibuat dan sesi masuk dibuat melalui cookie HTTP-only.
3. Setelah daftar/masuk, pengguna tanpa usaha diarahkan ke `/onboarding` untuk mendaftarkan usaha.
4. Usaha dan keanggotaan `OWNER` disimpan dalam satu transaksi database. Setelah itu halaman aplikasi terbuka.
5. Katalog produk belum termasuk tahap ini; produk belum dimodelkan pada schema Prisma maupun skrip SQL.
6. Pemilik/admin dapat membuat tautan undangan 7 hari untuk email tertentu. Undangan harus diterima setelah masuk atau mendaftar menggunakan email tersebut.

Pengguna tidak perlu ditambahkan langsung dengan SQL. Gunakan halaman **Daftar** agar password di-hash dan sesi dibuat dengan benar.

## Menjalankan aplikasi

1. Saat MySQL sudah tersedia, jalankan [skrip inisialisasi](./BACKEND/sql/001_initial_schema.sql) melalui MySQL Workbench.
2. Salin `BACKEND/.env.example` menjadi `BACKEND/.env`, lalu isi koneksi MySQL dan `JWT_SECRET`.
2. Salin `FRONTEND/.env.example` menjadi `FRONTEND/.env` bila URL API perlu diubah.
3. Jalankan `npm run dev` dari `BACKEND` dan `FRONTEND` pada terminal terpisah.

Backend tersedia di `http://localhost:4000`; pemeriksaan kesehatan tersedia pada `/health`.

## Variabel environment

### BACKEND/.env

```env
NODE_ENV=development
PORT=4000
DATABASE_URL="mysql://USER:PASSWORD@localhost:3306/umkm_finance"
JWT_SECRET="ganti-dengan-rahasia-random-minimal-16-karakter"
FRONTEND_URL=http://localhost:5173
```

### FRONTEND/.env

```env
VITE_API_URL=http://localhost:4000/api/v1
```

Jangan commit `.env`. File `.env.example` tersedia sebagai templat.

## Perintah verifikasi

```powershell
Set-Location FRONTEND
npm run lint
npm run build

Set-Location ../BACKEND
npm run build
npm run prisma:validate
```

## Struktur

- `FRONTEND`: aplikasi React, routing, layanan API, dan halaman UI.
- `BACKEND`: REST API Express yang dipisah per modul bisnis.
- `BACKEND/prisma`: schema, migrasi, dan konfigurasi database.
- `docs`: dokumentasi keputusan arsitektur.
