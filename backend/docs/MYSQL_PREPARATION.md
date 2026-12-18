# Persiapan Integrasi MySQL — SKC Backend

**Status audit:** belum siap untuk koneksi ke database nyata. Panduan ini tidak membuat database/user, tidak mengubah data, dan tidak menjalankan migrasi atau seed.

## Temuan audit

- Kode memakai `mysql2/promise`, pool terbatas, `multipleStatements: false`, `decimalNumbers: false`, UTC, dan `dateStrings: true`. Opsi `dateStrings` didukung tipe opsi mysql2 yang terpasang.
- Query autentikasi/dashboard memakai `pool.execute()` dengan placeholder untuk nilai. Nama kolom dinamis pada pembaruan user berasal dari daftar kolom tetap. Query dashboard memakai `DATE_FORMAT`, agregasi, `UNION ALL`, `FOR UPDATE`, filter tanggal nullable, dan `LIMIT ?`. MySQL 8 mendukung parameter pada `LIMIT` dalam prepared statement; lihat [Prepared Statements](https://dev.mysql.com/doc/refman/8.0/en/sql-prepared-statements.html) dan [SELECT](https://dev.mysql.com/doc/refman/8.0/en/select.html). Alias `date` pada derived table tercantum sebagai keyword non-reserved pada [daftar keyword MySQL 8](https://dev.mysql.com/doc/refman/8.0/en/keywords.html).
- Pemeriksaan di atas adalah review sintaks statis. Belum ada eksekusi query pada server MySQL 8; perilaku tipe parameter `NULL`, agregat `DECIMAL`, `UNION` antar kolom bertipe berbeda, locking dan hasil seed masih perlu tes integrasi.
- Migrasi [002_auth_sessions.sql](../database/migrations/002_auth_sessions.sql) bergantung pada tabel `users` yang sudah ada dan memiliki `id VARCHAR(80)` dengan charset/collation yang sama. Hanya migrasi `002` yang tersedia; belum ada migrasi inti `001`, migration runner, tabel pencatat versi, pemeriksaan drift, atau pemeriksaan kesiapan schema pada health endpoint.
- `CREATE TABLE IF NOT EXISTS` tidak memperbaiki tabel lama yang strukturnya berbeda. Periksa nama tabel/kolom/index/FK sebelum menerapkan migrasi.
- Health endpoint hanya menjalankan `SELECT 1`; status `database: up` membuktikan koneksi query dasar, bukan bahwa tabel dan migrasi Phase 2 tersedia.
- Pool belum meneruskan opsi `ssl`. Jangan hubungkan konfigurasi ini ke MySQL remote melalui jaringan yang tidak dipercaya. Remote DB memerlukan konfigurasi TLS dengan validasi sertifikat sebelum dipakai.
- `DB_PASSWORD` kosong diterima oleh validasi saat ini. Untuk target nyata, gunakan akun aplikasi khusus dengan password yang dikelola aman; jangan memakai root. `AUTH_JWT_SECRET` wajib minimal 32 byte.
- CLI provisioning mengonfirmasi `DB_NAME`, tetapi tidak memverifikasi host, port, atau identitas server. Periksa nilai endpoint secara manual; konfirmasi nama saja tidak membedakan dua server dengan schema bernama sama.

## Environment yang diperlukan

Salin [`.env.example`](../.env.example) ke `.env` hanya setelah target database yang sudah ada dikonfirmasi. File `.env` diabaikan Git. Jangan mengirim atau melakukan commit secret.

| Variable | Syarat / arti |
|---|---|
| `DB_HOST` | Host dari pemilik/DBA target yang telah dikonfirmasi. |
| `DB_PORT` | Port MySQL; default `3306`. |
| `DB_USER` | Akun runtime khusus aplikasi, bukan root. |
| `DB_PASSWORD` | Password akun runtime. Kosong diterima kode, tetapi tidak disarankan untuk target nyata. |
| `DB_NAME` | Nama schema yang sudah ada; aplikasi tidak membuatnya. |
| `DB_CONNECTION_LIMIT` | Batas pool positif; default `10`. |
| `DB_CONNECT_TIMEOUT_MS` | Timeout koneksi positif; default `5000`. |
| `AUTH_JWT_SECRET` | Secret acak minimal 32 byte, disimpan di secret manager atau `.env` lokal. Nilai yang sama tidak boleh dipakai lintas lingkungan. |
| `NODE_ENV` | `development`, `test`, atau `production`; default kode `development`. |
| `HOST`, `PORT` | Bind server; default `127.0.0.1:3001`. Pertahankan loopback kecuali topologi deployment disetujui. |

Jangan memakai `.env.example` apa adanya untuk menjalankan server; nilai DB dan JWT memang kosong. Jangan membuat secret di dalam repo, chat, log, atau command history.

## Persiapan aman terhadap schema yang sudah ada

1. Minta pemilik/DBA mengonfirmasi host, port, versi MySQL 8.x, nama schema yang sudah ada, lingkungan (dev/staging/production), hak akses, jendela perubahan, dan backup/restore yang tersedia. Jangan menebak target dari hostname atau nama schema.
2. Gunakan akun runtime least-privilege. Fase 2 memerlukan baca user/role/session dan dashboard tables; operasi pengelolaan user/provisioning juga perlu `INSERT`/`UPDATE` pada tabel terkait. Akun runtime tidak perlu hak DDL. Penerapan migrasi harus dilakukan terpisah oleh operator dengan hak DDL yang disetujui.
3. Pada sesi yang diarahkan secara eksplisit ke schema tersebut, lakukan pemeriksaan baca-saja terlebih dahulu:

   ```sql
   SELECT VERSION(), DATABASE(), CURRENT_USER(),
          @@character_set_database, @@collation_database;

   SELECT TABLE_NAME, ENGINE, TABLE_COLLATION
   FROM information_schema.tables
   WHERE table_schema = DATABASE()
     AND table_name IN ('users','roles','auth_sessions','sales','sale_payments',
                        'purchases','expenses','cash_accounts','cash_transactions',
                        'products','inventory_movements');

   SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_KEY
   FROM information_schema.columns
   WHERE table_schema = DATABASE()
     AND table_name IN ('users','roles','auth_sessions')
   ORDER BY TABLE_NAME, ORDINAL_POSITION;
   ```

   Pemeriksaan itu belum dijalankan pada audit ini. Pastikan `users`, `roles`, dan semua tabel dashboard cocok dengan [demoData.sql](../../../sot_backend/database/demoData.sql); pastikan khususnya `users.id`, `password_hash`, `role_code`, `is_active`, primary key, engine InnoDB, serta charset/collation.
4. Periksa apakah `auth_sessions` sudah ada. Jika ada, cocokkan semua kolom, index, dan foreign key dengan migrasi `002`; jangan mengandalkan `IF NOT EXISTS` untuk membuktikan struktur cocok.
5. Setelah target dan schema diperiksa, backup/rollback disetujui, dan pengguna menyetujui langkah perubahan, operator dapat menerapkan migrasi `002_auth_sessions.sql` pada schema yang sama. **Jangan menjalankan `demoData.sql` terhadap database aktif**: file itu juga berisi INSERT demo. Tidak ada langkah ini yang dilakukan dalam audit.
6. Setelah migrasi disetujui, jalankan tes koneksi/readiness dan API integrasi pada schema test yang telah disediakan/diizinkan. Health `200` saja tidak cukup; uji query tabel wajib dan migration version secara terpisah.

## Provisioning akun

Akun seed memiliki `password_hash = NULL`; kata sandi frontend tidak berlaku di server. Provisioning tool hanya memperbarui akun yang sudah ada, mengaktifkannya, menyimpan hash Argon2id dan mencabut sesi lama dalam transaksi. Ia tidak membuat user atau database.

Jangan menjalankan `npm run provision-user` sampai operator memastikan `.env` menunjuk tepat ke endpoint/schema yang disetujui, migrasi sesi sudah cocok/diterapkan, dan email memang akun yang dimaksud. Argumen `--confirm-database` memeriksa nama schema saja, bukan identitas host. Password diminta tersembunyi di TTY atau dibaca dari stdin; jangan masukkan password sebagai argumen command.

## Pengujian integrasi yang masih diperlukan

Tes yang tersedia memakai mock/pool tiruan, bukan MySQL nyata. Sebelum integrasi dinyatakan siap, lakukan pada MySQL 8 dan schema test yang memang sudah disediakan serta disetujui:

- Koneksi pool memakai konfigurasi target; timeout, DB down, health response, dan shutdown pool.
- Migrasi `002` terhadap schema `users/roles` yang cocok, pengulangan migrasi, tabel `auth_sessions` yang sudah ada dengan struktur cocok, dan skenario drift/FK/collation yang tidak cocok (harus terdeteksi sebelum perubahan).
- Seluruh query Auth dan Users: email case, hash NULL/salah, user nonaktif, create/revoke/expiry session, perubahan role, disable, rollback, duplicate email, serta dua request paralel yang mencoba menonaktifkan/demote Admin Utama terakhir.
- Provisioning: akun ada/tidak ada, password terlalu pendek, target salah, rollback jika update sesi gagal, revokasi sesi, dan konfirmasi bahwa command tidak pernah menaruh password di argv/log.
- Seluruh query dashboard untuk setiap role dengan fixture SQL: totals seed, settlement, overdue, stok ledger, saldo kas (termasuk akun nonaktif sesuai perhitungan frontend), tren enam bulan, periode batas, tanggal bulan/kabisat, hasil kosong, dan kegiatan dari semua cabang `UNION ALL`.
- Presisi nilai `DECIMAL`, hasil tanggal dengan `dateStrings`, zona waktu UTC, placeholder nullable, `LIMIT ?`, charset/collation dan privilege akun runtime.
- Pemeriksaan TLS/sertifikat bila target remote; saat ini pool belum menyediakan konfigurasi SSL.

## Status audit ini

Target database belum dikonfirmasi; `.env` belum ada, environment DB/JWT tidak terpasang, dan `mysql`/`mysqld` tidak tersedia pada PATH. Tidak ada koneksi DB, migrasi, provisioning, seed, atau perubahan data yang dijalankan. Hasil tes otomatis mock yang tersedia: **27/27 lulus**; itu bukan hasil integrasi MySQL.

