# UMKM Finance

Aplikasi manajemen keuangan UMKM berbasis React, Express, Prisma, dan MySQL.

## Menjalankan aplikasi

1. Salin `BACKEND/.env.example` menjadi `BACKEND/.env`, lalu isi koneksi MySQL dan `JWT_SECRET`.
2. Salin `FRONTEND/.env.example` menjadi `FRONTEND/.env` bila URL API perlu diubah.
3. Jalankan `npm run dev` dari `BACKEND` dan `FRONTEND` pada terminal terpisah.

Backend tersedia di `http://localhost:4000`; pemeriksaan kesehatan tersedia pada `/health`.

## Struktur

- `FRONTEND`: aplikasi React, routing, layanan API, dan halaman UI.
- `BACKEND`: REST API Express yang dipisah per modul bisnis.
- `BACKEND/prisma`: schema, migrasi, dan konfigurasi database.
- `docs`: dokumentasi keputusan arsitektur.
