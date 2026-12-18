# Arsitektur UMKM Finance

Proyek memakai modular monolith: frontend dan backend dipisahkan, sementara seluruh domain API berada dalam satu aplikasi Express.

## Domain backend

- `auth`: registrasi, login, logout, dan token.
- `users`: profil pengguna.
- `businesses`: UMKM dan keanggotaan.
- `transactions`, `categories`, `budgets`, dan `reports`: inti pengelolaan keuangan.

Setiap endpoint menggunakan prefix `/api/v1`. Pengembangan modul berikutnya menambahkan `controller`, `service`, `repository`, `validation`, dan `types` di folder modulnya.

## Aturan data

Database MySQL menggunakan Prisma. Nominal memakai `Decimal(15,2)`, transaksi selalu terikat pada bisnis, dan akses bisnis harus diverifikasi melalui `BusinessMember` sebelum query data keuangan dijalankan.
