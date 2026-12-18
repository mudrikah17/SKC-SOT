# Audit dan rancangan schema database SKC-SOT

Status: rancangan untuk review; belum diterapkan atau diuji pada server MySQL.
Workspace yang diperiksa hanya `SKC-SOT/backend`. Tidak ada file yang dibaca atau disalin dari `sot_backend`.

## Kesimpulan

- Query repository menyentuh 19 tabel. Rincian kolom turunan-query ada pada matriks berikut.
- Workspace ini tidak memiliki DDL inti, migration runner, atau seed. File SQL yang ditemukan hanya migrasi `002_auth_sessions.sql` dan `003_master_unique_names.sql`.
- Rancangan DDL ada di [`database/schema/CORE_SCHEMA_DRAFT.sql`](../database/schema/CORE_SCHEMA_DRAFT.sql). File itu berisi tabel tanpa data awal. Itu artefak review, bukan schema yang telah diverifikasi; jangan jalankan sebelum keputusan atas asumsi bertanda † dan pemeriksaan versi server.
- Implementasi backend mengharuskan nama schema diberikan melalui `DB_NAME`; proyek tidak menetapkan nama. Untuk database lokal yang terpisah, `skc_sot_test` adalah usulan nama saja.

## Kolom dan bukti repository

Kolom di bawah adalah kolom yang dipakai query, insert, update, atau migrasi. DDL menambah tipe dan constraint sebagai rancangan; bukti query tidak selalu cukup untuk memastikan semua detail fisiknya.

| Tabel | Kolom yang dipakai | Bukti utama |
|---|---|---|
| `users` | `id`, `full_name`, `email`, `role_code`, `password_hash`, `is_active` | [`usersRepository.js`](../src/repositories/usersRepository.js), [`authRepository.js`](../src/repositories/authRepository.js), [`provision-user.js`](../scripts/provision-user.js) |
| `roles` | `role_code`, `role_name` | [`usersRepository.js`](../src/repositories/usersRepository.js), [`authRepository.js`](../src/repositories/authRepository.js) |
| `auth_sessions` | `id`, `user_id`, `expires_at`, `revoked_at`, `created_at` | [`002_auth_sessions.sql`](../database/migrations/002_auth_sessions.sql), [`authRepository.js`](../src/repositories/authRepository.js) |
| `products` | `id`, `product_code`, `product_name`, `unit_name`, `minimum_stock`, `buy_price`, `sell_price`, `is_archived`, `created_at`, `updated_at` | [`productRepository.js`](../src/repositories/productRepository.js), [`salesRepository.js`](../src/repositories/salesRepository.js), [`procurementRepository.js`](../src/repositories/procurementRepository.js) |
| `customers` | `id`, `customer_code`, `customer_name`, `email`, `phone`, `address`, `is_archived`, `created_at`, `updated_at` | [`customerRepository.js`](../src/repositories/customerRepository.js), [`salesRepository.js`](../src/repositories/salesRepository.js) |
| `suppliers` | `id`, `supplier_name`, `email`, `phone`, `address`, `is_archived`, `created_at`, `updated_at` | [`supplierRepository.js`](../src/repositories/supplierRepository.js), [`procurementRepository.js`](../src/repositories/procurementRepository.js) |
| `purchases` | `id`, `purchase_number`, `supplier_id`, `supplier_name_snapshot`, `purchase_date`, `transaction_status`, `total_amount`, `created_at`, `updated_at` | [`procurementRepository.js`](../src/repositories/procurementRepository.js), [`financeRepository.js`](../src/repositories/financeRepository.js), [`dashboardRepository.js`](../src/repositories/dashboardRepository.js), [`reportsRepository.js`](../src/repositories/reportsRepository.js) |
| `purchase_items` | `id`, `purchase_id`, `product_id`, `product_name_snapshot`, `ordered_quantity`, `unit_cost`, `arrived_quantity`, `saleable_received_quantity` | [`procurementRepository.js`](../src/repositories/procurementRepository.js), [`settingsRepository.js`](../src/repositories/settingsRepository.js) |
| `purchase_receipts` | `id`, `purchase_id`, `purchase_item_id`, `receipt_date`, `arrived_quantity`, `damaged_quantity`, `note`, `receiver_user_id`, `receiver_name_snapshot` | [`procurementRepository.js`](../src/repositories/procurementRepository.js), [`dashboardRepository.js`](../src/repositories/dashboardRepository.js), [`settingsRepository.js`](../src/repositories/settingsRepository.js) |
| `purchase_payments` | `id`, `purchase_id`, `account_id`, `payment_date`, `amount` | [`financeRepository.js`](../src/repositories/financeRepository.js), [`dashboardRepository.js`](../src/repositories/dashboardRepository.js), [`reportsRepository.js`](../src/repositories/reportsRepository.js) |
| `sales` | `id`, `invoice_number`, `shipment_number`, `customer_id`, `customer_name_snapshot`, `sale_date`, `due_date`, `transaction_status`, `discount_amount`, `tax_rate`, `total_amount`, `created_at`, `updated_at` | [`salesRepository.js`](../src/repositories/salesRepository.js), [`dashboardRepository.js`](../src/repositories/dashboardRepository.js), [`reportsRepository.js`](../src/repositories/reportsRepository.js) |
| `sale_items` | `id`, `sale_id`, `product_id`, `product_name_snapshot`, `quantity`, `unit_price`, `unit_cost_snapshot` | [`salesRepository.js`](../src/repositories/salesRepository.js), [`reportsRepository.js`](../src/repositories/reportsRepository.js) |
| `sale_payments` | `id`, `sale_id`, `account_id`, `payment_date`, `amount`, `note` | [`salesRepository.js`](../src/repositories/salesRepository.js), [`dashboardRepository.js`](../src/repositories/dashboardRepository.js), [`reportsRepository.js`](../src/repositories/reportsRepository.js) |
| `inventory_movements` | `id`, `product_id`, `movement_date`, `movement_type`, `quantity_delta`, `reference_id`, `reason` | [`procurementRepository.js`](../src/repositories/procurementRepository.js), [`salesRepository.js`](../src/repositories/salesRepository.js), [`dashboardRepository.js`](../src/repositories/dashboardRepository.js), [`reportsRepository.js`](../src/repositories/reportsRepository.js) |
| `cash_accounts` | `id`, `account_name`, `account_type`, `opening_balance`, `is_active` | [`financeRepository.js`](../src/repositories/financeRepository.js), [`salesRepository.js`](../src/repositories/salesRepository.js), [`settingsRepository.js`](../src/repositories/settingsRepository.js) |
| `cash_transactions` | `id`, `account_id`, `transaction_date`, `transaction_type`, `direction`, `amount`, `reference_id`, `pair_id`, `category_name`, `description` | [`financeRepository.js`](../src/repositories/financeRepository.js), [`salesRepository.js`](../src/repositories/salesRepository.js), [`dashboardRepository.js`](../src/repositories/dashboardRepository.js), [`reportsRepository.js`](../src/repositories/reportsRepository.js) |
| `expenses` | `id`, `expense_date`, `category_name`, `amount`, `transaction_status`, `account_id`, `note` | [`financeRepository.js`](../src/repositories/financeRepository.js), [`dashboardRepository.js`](../src/repositories/dashboardRepository.js), [`reportsRepository.js`](../src/repositories/reportsRepository.js) |
| `expense_categories` | `category_name`, `is_active` | [`financeRepository.js`](../src/repositories/financeRepository.js), [`settingsRepository.js`](../src/repositories/settingsRepository.js) |
| `app_settings` | `setting_key`, `setting_value`, `updated_by` | [`settingsRepository.js`](../src/repositories/settingsRepository.js), [`salesRepository.js`](../src/repositories/salesRepository.js), [`procurementRepository.js`](../src/repositories/procurementRepository.js) |

## Relasi dan transaksi

Relasi tabel yang disarankan pada rancangan DDL:

- `users.role_code` → `roles.role_code`; `auth_sessions.user_id` → `users.id`.
- `purchases.supplier_id` → `suppliers.id`; `purchase_items` menghubungkan pembelian dan produk; `purchase_receipts` menghubungkan header, item pembelian, serta user penerima; `purchase_payments` menghubungkan pembelian dan akun kas/bank.
- `sales.customer_id` → pelanggan; `sale_items` menghubungkan penjualan dan produk; `sale_payments` menghubungkan penjualan dan akun.
- `inventory_movements.product_id` → produk; `cash_transactions.account_id` → akun; `expenses` mengacu ke kategori biaya dan, setelah diposting, akun.
- `app_settings.updated_by` → user.

`reference_id` pada `inventory_movements` dan `cash_transactions` bersifat polimorfik menurut kode (referensinya dapat menunjuk entitas/event berbeda), sehingga rancangan tidak memasang foreign key untuk kolom itu. `pair_id` mengelompokkan dua sisi transfer; kode tidak menyediakan tabel pasangan terpisah.

Kode menggunakan transaksi InnoDB untuk pembuatan/pembaruan draft, konfirmasi/cancel, penerimaan, pembayaran, biaya, transfer, dan penguncian row. Stok dihitung dari `inventory_movements`; saldo akun dari opening balance dan `cash_transactions`; piutang/utang dari total dokumen dikurangi tabel pembayaran. Karena itu rancangan memakai FK RESTRICT pada histori utama dan tidak menghapus transaksi secara cascade. Pengecualian `auth_sessions` memakai cascade persis seperti migrasi 002. Ini rancangan relasional konservatif; tindakan FK selain yang eksplisit di migrasi perlu review.

## Tipe dan keputusan yang belum terbukti

`CORE_SCHEMA_DRAFT.sql` hanya menambahkan kolom yang ditemukan dalam query atau migrasi. Tipe usulan diturunkan dari validasi layanan: ID string hingga 80 karakter (session ID `CHAR(36)` persis migrasi), kode/nama/email/telepon/alamat mengikuti batas validator, tanggal sebagai `DATE`, quantity sebagai integer, nilai Rupiah sebagai `DECIMAL(18,0)`, dan tarif pajak sebagai `DECIMAL(6,3)`. `quantity_delta` bertanda karena penjualan dan penyesuaian dapat menurunkan stok. `setting_value` memakai `JSON` karena repository menyimpan/membaca nilai JSON.

Hal-hal berikut belum ditetapkan oleh DDL inti atau tidak dapat dibuktikan penuh dari query:

- Panjang fisik tipe selain nilai eksplisit dalam migrasi dan validasi aplikasi; presisi `DECIMAL`, representasi JSON, nullability beberapa kolom, dan dukungan database harus disahkan pemilik schema.
- Default dan timestamp `created_at`/`updated_at`; kode memilih kolom tersebut dan mengandalkan waktu database, tetapi tidak ada DDL asalnya.
- FK dan aksi delete/update selain `auth_sessions_user` dari migrasi 002. `ON DELETE RESTRICT`, `SET NULL`, dan hubungan tabel lain pada draft adalah rekomendasi untuk mempertahankan histori, bukan fakta schema yang ada.
- Unique index pada nomor invoice, surat jalan, nomor pembelian, nama akun, nama kategori, nama peran dan email mengikuti perilaku/error handling serta kebutuhan nomor unik, tetapi tidak semua dinyatakan di migrasi. Review nama index dan duplicate policy sebelum penerapan.
- `account_type`, transaction status/type, direction dan `movement_type` disimpan sebagai varchar pada draft. Nilai yang diterima service adalah domain aplikasi; belum ada constraint `CHECK` dari schema resmi.
- Besaran Rupiah aplikasi dibatasi safe integer JavaScript. `DECIMAL(18,0)` perlu diuji agar hasil mysql2 dan agregat tetap sesuai batas tersebut.

Kode menyediakan lima role label; pasangan kode-role ada di `usersRepository.js`: `admin_utama`, `admin_operasional`, `staf_gudang`, `staf_keuangan`, `pimpinan`. Rancangan tidak memasukkan INSERT role atau user. Tanpa baris role (dan user yang sudah diprovisikan), login/pengelolaan pengguna belum berfungsi.

## Migrasi dan sumber schema/seed

- `002_auth_sessions.sql` membuat tabel `auth_sessions`, merujuk `users(id) VARCHAR(80)`, dan menetapkan charset/collation `utf8mb4_0900_ai_ci`. Definisi tabel `auth_sessions` dalam draft dicocokkan dengan file itu; bila keduanya diterapkan, `CREATE TABLE IF NOT EXISTS` pada migrasi 002 semestinya menjadi no-op, tetapi struktur harus tetap diperiksa secara manual.
- `003_master_unique_names.sql` menambahkan unique key untuk `products.product_name`, `customers.customer_name`, dan `suppliers.supplier_name`. Draft sengaja tidak mendefinisikan unique key nama tersebut supaya tidak bentrok dengan migrasi. Migrasi ini akan gagal jika nama duplikat sudah ada atau jika kolom/tabel berbeda.
- Tidak ada `001` atau schema lengkap di workspace `SKC-SOT/backend`. Pencarian file SQL dalam workspace tidak menemukan `demoData.sql`, file seed, atau DDL lain. Panduan `MYSQL_PREPARATION.md` menyebut path `sot_backend/.../demoData.sql`; file itu berada di luar scope workspace yang diminta dan tidak dipakai sebagai sumber schema atau seed.
- Tidak ada migration runner. Migrasi dimaksudkan untuk review/penerapan terpisah.

## Kompatibilitas server

Dokumentasi proyek menargetkan MySQL 8. Pool memakai `mysql2/promise`, `multipleStatements: false`, UTC dan `dateStrings: true`; query menggunakan prepared statements, `FOR UPDATE`, `LIMIT ?`, agregat DECIMAL, fungsi tanggal MySQL, dan JSON settings. Rancangan memakai InnoDB, JSON, boolean alias MySQL, serta collation `utf8mb4_0900_ai_ci` dari migration 002.

Periksa versi server XAMPP dahulu: beberapa distribusi XAMPP memakai MariaDB. Collation `utf8mb4_0900_ai_ci` adalah pilihan MySQL 8 dan mungkin tidak tersedia pada versi MariaDB yang dibundel; kompatibilitas MariaDB belum dinyatakan atau diuji proyek. Jangan mengganti collation diam-diam karena itu memengaruhi perbandingan dan uniqueness case-insensitive. Audit ini tidak menjalankan query atau menguji versi MySQL/MariaDB.

## Batas status

Rancangan ini belum diverifikasi dengan schema sumber, belum dieksekusi, belum diberi seed, dan belum diuji pada MySQL. Tidak ada database dibuat atau diubah. Sebelum penerapan, review tipe/constraint†, pastikan server target MySQL 8, buat schema uji terpisah, dan setujui sumber data awal serta akun Admin secara terpisah.
