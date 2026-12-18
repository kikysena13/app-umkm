# Full Build Prompt — UMKM Finance

Anda adalah senior full-stack engineer. Bangun aplikasi web **UMKM Finance** secara end-to-end di repository ini. Aplikasi ditujukan untuk pemilik UMKM di Indonesia untuk mencatat pemasukan/pengeluaran, mengelola kategori dan anggaran, serta membaca laporan keuangan.

## Aturan kerja

- Gunakan kode yang sudah ada; jangan membuat proyek baru atau menghapus konfigurasi yang tidak terkait.
- Baca desain pada folder `DESIGN/` sebelum mulai. Desain tersebut adalah acuan visual utama untuk setiap halaman dan state modal.
- Gunakan Bahasa Indonesia untuk semua teks antarmuka, pesan validasi, empty state, serta respons API yang ditampilkan ke pengguna.
- Jangan meminta kredensial atau menulis secret ke repository. Gunakan `BACKEND/.env` yang sudah ada secara lokal dan pertahankan `.env` tidak terlacak Git.
- Jangan menjalankan migrasi atau mengubah database produksi. Database dapat belum tersedia. Pastikan aplikasi tetap dapat di-build tanpa koneksi database.
- Jalankan lint/build setelah implementasi dan perbaiki error yang Anda sebabkan.

## Teknologi yang wajib dipakai

### Frontend (`FRONTEND`)

- React 19 + TypeScript + Vite
- React Router
- Tailwind CSS v4
- TanStack React Query untuk server state
- Zustand untuk state lokal/global yang benar-benar diperlukan
- Axios melalui `src/services/api.ts`
- Zod untuk validasi form
- Lucide React untuk ikon
- Recharts untuk grafik
- date-fns untuk tanggal

### Backend (`BACKEND`)

- Node.js + Express + TypeScript (ESM / NodeNext)
- Prisma Client + MySQL
- Zod untuk validasi request
- JWT dalam HTTP-only cookie
- bcryptjs untuk password
- cookie-parser, cors, helmet, dotenv

## Sumber data dan database

- Skema Prisma yang menjadi sumber kebenaran: `BACKEND/prisma/schema.prisma`.
- Skrip MySQL manual: `BACKEND/sql/001_initial_schema.sql`.
- Database bernama `umkm_finance`.
- Jangan membuat tabel/kolom yang bertentangan dengan schema Prisma.
- Semua nominal wajib memakai `Decimal` di backend/database, bukan float.
- Semua query keuangan wajib dibatasi `businessId` dan wajib memverifikasi bahwa pengguna adalah anggota bisnis tersebut.
- Transaksi memakai soft delete (`deletedAt`, `deletedByUserId`), bukan penghapusan fisik.

## Arsitektur target

### Frontend

Pertahankan dan lengkapi struktur berikut:

```text
FRONTEND/src/
  components/
    ui/                 # Button, Input, Modal, Select, Badge, Card, EmptyState, dll.
    layout/             # AppLayout, Sidebar, Topbar, MobileNav
    shared/             # Currency, DateRange, ConfirmationDialog, Loading/Error states
  pages/
    auth/               # Login, Register
    dashboard/
    transactions/
    categories/
    reports/
    budgets/
    settings/
  hooks/
  routes/
  services/
  stores/
  types/
  utils/
```

### Backend

Gunakan modular monolith. Setiap domain harus mempunyai route, controller, service, repository, validation, dan types bila relevan:

```text
BACKEND/src/
  config/
  middlewares/
  modules/
    auth/
    users/
    businesses/
    transactions/
    categories/
    budgets/
    reports/
  utils/
  types/
  app.ts
  server.ts
```

Tanggung jawab:

- `routes`: definisi endpoint dan middleware.
- `controller`: parsing HTTP request/response saja.
- `service`: business rules dan otorisasi.
- `repository`: seluruh akses Prisma/database.
- `validation`: schema Zod request.
- `types`: DTO dan tipe spesifik domain.

## Desain dan pengalaman pengguna

Implementasikan desain dari folder `DESIGN` secara responsif dan setia pada layoutnya:

- Desktop: sidebar kiri, topbar, kartu ringkasan, tabel, grafik, modal.
- Tablet dan mobile: layout mengikuti `02 · Dashboard seluler.png` dan `16 · Dashboard tablet.png`; sidebar berubah menjadi navigasi ringkas/bottom navigation yang mudah dipakai.
- Warna utama hijau emerald, tampilan bersih, kontras aksesibel, fokus keyboard terlihat, dan state hover/disabled/loading lengkap.
- Format rupiah: `Rp 12.500.000`; tanggal Indonesia seperti `18 Des 2026`.
- Gunakan komponen reusable; jangan menduplikasi markup modal, button, form field, atau tabel.

## Fitur frontend yang harus selesai

### 1. Autentikasi

- Halaman `Masuk` mengikuti `08 · Masuk.png`.
- Halaman `Daftar` mengikuti `09 · Daftar.png`.
- Validasi form real-time dengan Zod.
- Login, register, logout, fetch current user, protected routes, dan redirect yang benar.

### 2. Layout aplikasi

- Sidebar: Dashboard, Transaksi, Kategori, Laporan, Anggaran, Pengaturan.
- Business switcher dan menu akun seperti desain.
- Topbar dengan pemilih periode, notifikasi (boleh placeholder), dan CTA `Tambah Transaksi`.

### 3. Dashboard

Ikuti `01 · Dashboard.png`:

- Ringkasan pemasukan, pengeluaran, saldo bersih, dan sisa anggaran.
- Grafik arus kas per periode.
- Donut pengeluaran per kategori.
- Lima transaksi terbaru.
- Ringkasan penggunaan anggaran beserta status aman/hampir habis/melebihi batas.

### 4. Transaksi

- Daftar, pencarian, filter rentang tanggal, jenis, kategori, sorting, pagination.
- Tambah transaksi mengikuti `10 · Tambah transaksi.png`.
- Edit transaksi mengikuti `17 · Edit transaksi.png`.
- State nominal tidak valid mengikuti `11 · Nominal tidak valid.png`.
- Konfirmasi hapus mengikuti `12 · Hapus transaksi.png` dan gunakan soft delete.
- Field: jenis, nominal, kategori, tanggal, deskripsi, metode pembayaran, dan usaha.

### 5. Kategori

- Daftar kategori pemasukan dan pengeluaran sesuai `04 · Kategori.png`.
- Tambah/edit kategori menurut `13 · Tambah kategori.png`.
- Simpan nama, jenis transaksi, ikon, dan warna.
- Jangan izinkan kategori dihapus bila masih dipakai transaksi; gunakan arsip bila diperlukan.

### 6. Anggaran

- Halaman sesuai `06 · Anggaran.png`.
- Tambah/edit sesuai `14 · Atur anggaran.png`.
- Anggaran per kategori pengeluaran dan periode.
- Tampilkan nominal dialokasikan, terpakai, sisa, persentase, dan status: `Aman`, `Hampir habis`, `Melebihi batas`.

### 7. Laporan

- Filter periode.
- Ringkasan pemasukan/pengeluaran/saldo, grafik, pengeluaran per kategori, dan tabel laporan.
- Tombol ekspor boleh ditampilkan sebagai disabled/coming soon bila export file belum diimplementasikan; jangan buat tombol yang terlihat berhasil tetapi tidak bekerja.

### 8. Pengaturan

- Profil usaha: nama, jenis usaha, deskripsi.
- Profil pengguna dan ganti password.
- Daftar anggota tim, role badge, ubah role, dan undang anggota seperti `07 · Pengaturan.png`.
- Role dan batasan akses:
  - OWNER: seluruh akses termasuk bisnis dan anggota.
  - ADMIN: mengelola transaksi/kategori/anggaran, tetapi tidak dapat menghapus owner.
  - CASHIER: tambah dan lihat transaksi; tidak mengelola anggota/anggaran.
  - STAFF: hanya melihat data yang diizinkan.

### 9. State pengalaman pengguna

- Implementasikan loading skeleton, error retry, empty state, toast sukses/gagal, dan state tanpa transaksi sesuai `15 · Keadaan data.png`.
- Jangan gunakan mock success untuk operasi yang gagal atau belum tersambung API.

## REST API (`/api/v1`)

Implementasikan respons konsisten:

```json
{
  "success": true,
  "message": "Pesan yang jelas",
  "data": {}
}
```

Endpoint minimum:

```text
POST   /auth/register
POST   /auth/login
POST   /auth/logout
GET    /auth/me

GET    /users/me
PATCH  /users/me
PATCH  /users/me/password

GET    /businesses
POST   /businesses
GET    /businesses/:businessId
PATCH  /businesses/:businessId
GET    /businesses/:businessId/members
POST   /businesses/:businessId/invitations
PATCH  /businesses/:businessId/members/:memberId

GET    /transactions
POST   /transactions
GET    /transactions/:transactionId
PATCH  /transactions/:transactionId
DELETE /transactions/:transactionId

GET    /categories
POST   /categories
PATCH  /categories/:categoryId
DELETE /categories/:categoryId

GET    /budgets
POST   /budgets
PATCH  /budgets/:budgetId

GET    /reports/summary
GET    /reports/cash-flow
GET    /reports/category-expenses
```

Aturan API:

- Validasi semua body, params, dan query menggunakan Zod.
- Kirim error validasi dengan status 400 dan pesan lapangan yang jelas.
- Gunakan middleware `requireAuth` dan `requireBusinessAccess`.
- Cookie JWT harus `httpOnly`, `sameSite: 'lax'`, dan `secure` hanya pada production.
- Konfigurasi CORS hanya memperbolehkan `FRONTEND_URL` dan `credentials: true`.
- Catat operasi create/update/delete penting ke `audit_logs`.
- Seluruh list endpoint mendukung pagination terkontrol dan tidak memuat semua data tanpa batas.

## Urutan implementasi

1. Audit struktur yang ada dan pastikan frontend/backend dapat build.
2. Buat design system/layout/routing/protected routes frontend.
3. Lengkapi environment config, Prisma client singleton, middleware auth/error, dan struktur backend modular.
4. Implementasikan auth dan user profile.
5. Implementasikan bisnis, role, dan pemilihan usaha aktif.
6. Implementasikan kategori dan transaksi lengkap.
7. Implementasikan anggaran, dashboard, dan laporan.
8. Hubungkan semua layar frontend ke API dengan React Query.
9. Tambahkan data kosong/loading/error, kemudian uji lint dan build.

## Kriteria selesai

- `npm run lint` dan `npm run build` di `FRONTEND` berhasil.
- `npm run build` di `BACKEND` berhasil.
- Tidak ada TypeScript `any` yang tidak perlu, kredensial hard-coded, atau request API tanpa penanganan error.
- UI sesuai gambar di folder `DESIGN`, responsif, dan seluruh fitur inti memiliki alur yang nyata.
- Dokumentasikan cara menjalankan aplikasi dan variabel environment yang dibutuhkan di `README.md`.
- Sebelum mengubah file, jelaskan singkat rencana; setelah selesai, rangkum file yang dibuat/diubah dan hasil verifikasi.

## Kontrak data frontend

Gunakan tipe TypeScript yang eksplisit untuk seluruh DTO. Jangan mengekspos `passwordHash`, JWT, atau field audit internal ke frontend.

```ts
type ApiResponse<T> = {
  success: boolean
  message: string
  data: T
}

type PaginatedResponse<T> = ApiResponse<{
  items: T[]
  pagination: {
    page: number
    limit: number
    totalItems: number
    totalPages: number
  }
}>

type TransactionType = 'INCOME' | 'EXPENSE'
type PaymentMethod =
  | 'CASH'
  | 'BANK_TRANSFER'
  | 'DEBIT_CARD'
  | 'CREDIT_CARD'
  | 'QRIS'
  | 'EWALLET'
  | 'OTHER'
type MemberRole = 'OWNER' | 'ADMIN' | 'CASHIER' | 'STAFF'
```

Gunakan mapping UI berikut tanpa menyimpan label Bahasa Indonesia sebagai enum database:

| Database/API | Label UI |
| --- | --- |
| `INCOME` | Pemasukan |
| `EXPENSE` | Pengeluaran |
| `CASH` | Tunai |
| `BANK_TRANSFER` | Transfer bank |
| `DEBIT_CARD` | Kartu debit |
| `CREDIT_CARD` | Kartu kredit |
| `QRIS` | QRIS |
| `EWALLET` | Dompet digital |
| `OTHER` | Lainnya |
| `OWNER` | Owner |
| `ADMIN` | Admin |
| `CASHIER` | Kasir |
| `STAFF` | Staff |

Semua format nominal harus dilakukan melalui helper `formatCurrencyIDR`. Input nominal tampil sebagai angka Rupiah yang mudah dibaca, tetapi API mengirim nominal sebagai string decimal yang valid, bukan nilai floating point JavaScript.

## Detail endpoint dan filter

### Konteks bisnis aktif

Semua endpoint yang mengakses data keuangan menerima `businessId` melalui query parameter `?businessId=...` atau route parameter yang konsisten. Pilih satu pola dan gunakan konsisten di seluruh aplikasi. Rekomendasi: gunakan `businessId` query parameter pada transaksi/kategori/anggaran/laporan agar business switcher mudah dipakai.

Untuk setiap request:

1. Ambil `userId` dari JWT.
2. Verifikasi membership pada `business_members`.
3. Terapkan role check yang diperlukan.
4. Jalankan query Prisma dengan `businessId` tersebut.

Jangan pernah menerima `userId`, `createdByUserId`, `role`, atau `deletedByUserId` dari request body sebagai sumber kebenaran.

### Transaksi

`GET /transactions?businessId=&page=1&limit=10&startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&type=INCOME|EXPENSE&categoryId=&search=&sortBy=transactionDate&sortOrder=desc`

- Batas `limit`: 1–100.
- Pencarian hanya pada deskripsi, nomor referensi, dan nama kategori.
- Default: tanggal terbaru lebih dahulu.
- Pastikan kategori yang dipilih milik bisnis yang sama dan `transactionType` kategori sama dengan tipe transaksi.
- Saat update/hapus, pastikan transaksi tersebut masih aktif dan ada di bisnis pengguna.

### Kategori

- `DELETE /categories/:categoryId` harus mengarsipkan kategori (`isArchived = true`) bila kategori pernah dipakai, bukan menghapusnya.
- Kategori yang diarsipkan tidak muncul pada pilihan tambah transaksi baru, tetapi tetap ditampilkan dengan benar pada transaksi lama dan laporan.

### Anggaran

- Hanya kategori `EXPENSE` yang dapat memiliki anggaran.
- Tolak period start yang lebih besar dari period end dan nominal `<= 0`.
- Hitung penggunaan anggaran dari transaksi pengeluaran yang aktif dalam periode anggaran; jangan menyimpan `usedAmount` sebagai kolom yang bisa berubah sendiri.
- Kategori yang sama tidak boleh memiliki anggaran dengan rentang periode identik.

### Dashboard dan laporan

- Dashboard menerima tanggal awal/akhir atau period bulan dan hanya membaca transaksi aktif.
- Saldo bersih = total pemasukan - total pengeluaran.
- Grafik arus kas mengembalikan periode waktu konsisten, termasuk hari/periode tanpa transaksi dengan nilai nol jika diperlukan untuk visualisasi.
- Pengeluaran per kategori hanya menggunakan transaksi `EXPENSE`.
- Perbandingan periode sebelumnya dihitung dari rentang waktu dengan panjang yang sama sebelum periode terpilih.

## Autentikasi dan otorisasi

- Register membuat `User`, lalu dapat membuat `Business` pertama dan membership `OWNER` dalam satu Prisma transaction. Jika UI belum memiliki form bisnis saat daftar, buat bisnis hanya setelah onboarding yang eksplisit—jangan menciptakan data dummy tersembunyi.
- Password minimal 8 karakter; hash memakai bcryptjs. Jangan pernah log password.
- Login harus melakukan generic error (`Email atau kata sandi tidak sesuai`) agar email pengguna tidak dapat ditebak.
- JWT memuat sesedikit mungkin: `sub` (user ID) dan metadata token dasar. Atur expiry, misalnya 7 hari.
- Logout menghapus cookie dengan opsi yang sama seperti saat membuat cookie.
- Endpoint ganti password harus meminta password saat ini, lalu mencabut/menolak token lama sesuai mekanisme yang dipilih.
- Middleware role harus memiliki helper deklaratif seperti `requireRole('OWNER', 'ADMIN')`.

## Error handling dan keamanan

- Buat kelas error aplikasi yang memuat HTTP status dan kode error; central error handler menghasilkan bentuk respons konsisten.
- Jangan membocorkan stack trace, detail Prisma, URL koneksi, atau variabel environment pada respons production.
- Tangani `PrismaClientKnownRequestError` (unique constraint, record tidak ditemukan) menjadi respons 409/404 yang mudah dimengerti.
- Batasi body JSON ke ukuran wajar.
- Jangan gunakan raw SQL untuk input pengguna; gunakan Prisma atau prepared statement.
- Gunakan `helmet`, CORS credentials yang benar, cookie aman, dan validasi Zod.
- Pastikan `.env`, log, dan build output tidak masuk Git.
- Jangan menaruh `JWT_SECRET`, password database, atau token di file source, README, desain, test fixture, atau console log.

## Data awal dan pengalaman tanpa database

- Jangan membuat akun/password contoh otomatis pada environment production.
- Jika database belum dikonfigurasi, backend harus gagal dengan pesan startup yang jelas tentang `DATABASE_URL`; jangan diam-diam mengganti ke database in-memory.
- Frontend harus tetap menampilkan error state yang informatif ketika API tidak aktif, tanpa crash.
- Untuk pengembangan visual, mock data boleh berada pada file development terpisah dan tidak dipakai pada alur API produksi.

## Pengujian minimum

Tambahkan test yang realistis sesuai toolchain yang sudah tersedia atau, bila menambahkan test runner, lakukan secara minimal dan dokumentasikan. Prioritaskan:

1. Unit test helper format Rupiah/tanggal dan schema Zod penting.
2. Backend integration test untuk register/login, akses tanpa token, role tidak berhak, validasi transaksi, dan soft delete.
3. Test bahwa user bisnis A tidak dapat membaca/mengubah data bisnis B.
4. Test perhitungan dashboard dan penggunaan anggaran.

Jika test database tidak dapat dijalankan karena database lokal belum tersedia, jangan mengaku berhasil. Pastikan build/lint berhasil dan jelaskan perintah untuk menjalankan test setelah database test disiapkan.

## Checklist final sebelum handoff

- [ ] Semua screen utama dari folder `DESIGN` dapat dibuka melalui route.
- [ ] Semua form memiliki label, validasi, pesan error, tombol cancel, disabled state saat request berlangsung, dan toast hasil operasi.
- [ ] Modal dapat ditutup dengan tombol close, tombol cancel, dan Escape; fokus keyboard tidak keluar dari modal.
- [ ] Tidak ada data lintas bisnis yang bocor.
- [ ] Semua query list memiliki filter, pagination, dan urutan deterministik.
- [ ] `npm run lint` dan `npm run build` frontend berhasil.
- [ ] `npm run build` backend berhasil.
- [ ] `npm run prisma:validate` berhasil saat `DATABASE_URL` disediakan.
- [ ] README menjelaskan setup, import SQL atau migrasi Prisma (pilih satu strategi), dan cara menjalankan frontend/backend.
