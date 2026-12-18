# Inisialisasi MySQL

Skrip [001_initial_schema.sql](./001_initial_schema.sql) membuat database `umkm_finance`, semua tabel, indeks, view, dan stored procedure untuk dashboard. Tidak ada perintah `DROP` di dalamnya.

## Menjalankan dengan MySQL Workbench

1. Buat koneksi ke MySQL server lokal Anda.
2. Buka `001_initial_schema.sql`.
3. Jalankan seluruh skrip (ikon petir).
4. Salin `../.env.example` menjadi `../.env`, lalu atur `DATABASE_URL` dengan akun MySQL Anda.

Contoh:

```env
DATABASE_URL="mysql://root:password_anda@localhost:3306/umkm_finance"
```

## Setelah database tersedia

Jalankan perintah berikut dari folder `BACKEND`:

```powershell
npm run prisma:generate
npm run dev
```

Jangan menjalankan `npm run prisma:migrate` setelah skrip SQL ini diterapkan kecuali Anda memutuskan Prisma menjadi satu-satunya pengelola struktur database. Pilih salah satu pendekatan agar Prisma dan MySQL tidak membuat migrasi yang tumpang tindih.
