# IMPLEMENTATION_PLAN â€” SKC

Versi: 1.0 Â· Status: Disetujui Â· Tanggal: 1 November 2026
Acuan kebutuhan: PRD.md. Acuan visual: UI-GUIDELINE.md.

## Teknologi
React + Vite + TypeScript; React Router; CSS token; Context + reducer; localStorage; React Hook Form + Zod; Recharts; Lucide React; Vitest; CSS print. Pilih versi kompatibel saat inisialisasi dan kunci lockfile. Tidak ada backend/deployment dalam cakupan.

## Struktur
| Path | Fungsi |
|---|---|
| docs/PRD.md | Kebutuhan dan batas |
| docs/UI-GUIDELINE.md | Visual/interaksi |
| docs/IMPLEMENTATION_PLAN.md | Tugas, validasi, progres |
| AGENTS.md | Kontrak agen |
| prompts/START.md | Prompt eksekusi awal |
| src/app/ | Router, provider, shell |
| src/components/ | Komponen bersama |
| src/features/ | Modul/halaman |
| src/domain/ | Tipe, aturan, selector |
| src/data/ | Seed |
| src/storage/ | Persistensi, versi, impor/reset |
| src/styles/ | Token, global, responsif, print |
| src/test/ | Tes aturan bisnis |

## Sumber kebenaran dan token
PRD menentukan kebutuhan; UI-GUIDELINE menentukan desain; dokumen ini menentukan urutan. Konflik substantif: hentikan bagian terkait dan minta keputusan. Fitur baru harus disetujui sebelum memperbarui SOT dan kode. Prompt merujuk ID tugas/kebutuhan; jangan menyalin seluruh dokumen berulang. Baca ketiga SOT saat pertama mulai, lalu hanya bagian dan file relevan. Simpan handoff ringkas di bagian Progres, bukan dokumen SOT keempat.

## Model data
Pengguna/peran/profil; produk/pelanggan/pemasok/kategori; penjualan dan barisnya/penerimaan pembayaran; pembelian dan barisnya/penerimaan barang/pembayaran; pergerakan dan penyesuaian stok; akun/mutasi/transfer/biaya; konfigurasi.

ID internal unik berbeda dari nomor dokumen. Rupiah disimpan numerik, format di UI. Nama/harga transaksi memakai snapshot. Perhitungan stok/saldo/piutang/utang terpusat pada transaksi valid. Dataset memakai schemaVersion. Impor memvalidasi struktur, referensi, ID, nominal dan konsistensi sebelum penggantian. Reset/impor mengganti data dengan konfirmasi. Kredensial demo tidak memakai data rahasia nyata.

## Sprint dan backlog
Sprint adalah satu fase implementasi; akhir setiap sprint wajib review/persetujuan sebelum lanjut. Pekerjaan internal dalam sprint yang sudah diizinkan boleh diteruskan tanpa pertanyaan rutin.

### Sprint 1 â€” Fondasi dan arah visual
| ID | Tugas | Penerimaan |
|---|---|---|
| FND-01 | Inisialisasi stack | Dev server dan build berhasil, lockfile tersedia |
| FND-02 | Token/komponen dasar | Button, Field, Badge, Card, feedback mengikuti UI |
| FND-03 | Shell/router | Sidebar, topbar, breadcrumb, drawer, halaman 404 |
| FND-04 | Login/peran demo | Login/logout; route/menu mengikuti lima peran |
| FND-05 | Seed/persistensi/dashboard | Seed valid; reload bertahan; KPI/grafik dari selector |

Preview: Login, Dashboard desktop/ponsel, navigasi peran. Modul mendatang ditandai belum tersedia. Tidak mengimplementasikan CRUD modul mendatang.

### Sprint 2 â€” Master
| ID | Tugas |
|---|---|
| MST-01 | Produk: daftar/search/filter/form/detail/arsip |
| MST-02 | Pelanggan: daftar/form/detail/kontak/piutang/riwayat |
| MST-03 | Pemasok sederhana melalui Pembelian |
| MST-04 | Pengguna: tambah/edit/nonaktifkan/peran dan izin aksi |

Penerimaan: REQ-02/03 dan referensi pemasok REQ-05; validasi kode unik, referensi aktif, arsip master terpakai. Produk tidak mengubah stok langsung lewat edit master.

### Sprint 3 â€” Persediaan/pembelian
| ID | Tugas |
|---|---|
| INV-01 | Daftar stok dan indikator minimum |
| INV-02 | Kartu stok dan pergerakan |
| INV-03 | Penyesuaian beralasan, blok stok negatif |
| PUR-01 | Draf/konfirmasi pembelian multi-item |
| PUR-02 | Penerimaan sesuai sisa jumlah; status penerimaan |
| PUR-03 | Tagihan/utang/detail dan pembatalan sesuai dependensi |

Penerimaan: REQ-05/08; draf tanpa efek; penerimaan tidak ganda; utang terpisah dari stok. UI pembayaran diselesaikan Sprint 5.

### Sprint 4 â€” Penjualan/invoice
| ID | Tugas |
|---|---|
| SAL-01 | Daftar/filter/draf penjualan multi-item |
| SAL-02 | Diskon/pajak/konfirmasi dan validasi stok |
| SAL-03 | Detail invoice, jatuh tempo dan cetak |
| SAL-04 | Penerimaan sebagian/lunas, mutasi akun, sisa piutang |
| SAL-05 | Pembatalan dan pembalikan sesuai dependensi |

Penerimaan: REQ-04; total konsisten, stok berkurang sekali; pembayaran masuk akun yang dipilih. Saldo dan fungsi mutasi inti tersedia untuk pembayaran; halaman penuh Kas & Bank Sprint 5.

### Sprint 5 â€” Keuangan/biaya
| ID | Tugas |
|---|---|
| FIN-01 | Akun kas/bank, saldo awal, mutasi |
| FIN-02 | Penerimaan/pengeluaran manual dengan kategori/sumber jelas |
| FIN-03 | Transfer dua akun, referensi berpasangan |
| FIN-04 | Pembayaran pembelian sebagian/lunas |
| FIN-05 | Kategori/biaya, posting/pembatalan, pembalikan mutasi terkait |

Penerimaan: REQ-06/07; transfer tidak menjadi pendapatan/biaya; pembayaran tidak melebihi utang; mutasi otomatis tidak dapat diedit sebagai transaksi manual.

### Sprint 6 â€” Laporan/pengaturan
| ID | Tugas |
|---|---|
| RPT-01 | Laporan penjualan/pembelian/biaya dengan periode/filter |
| RPT-02 | Arus kas, piutang/utang, estimasi laba kotor |
| RPT-03 | Ekspor CSV sesuai hasil filter dan dashboard final |
| SET-01 | Profil/logo dan preferensi |
| SET-02 | Penomoran dokumen/pajak default |
| SET-03 | JSON impor/ekspor berversi dan reset |
| SET-04 | Konfigurasi integrasi berlabel Simulasi, tanpa request eksternal |

Penerimaan: REQ-09/10; laporan berasal dari transaksi yang sama; impor rusak ditolak tanpa perubahan data aktif; nomor historis tetap.

### Sprint 7 â€” Validasi akhir
| ID | Tugas |
|---|---|
| QA-01 | Skenario end-to-end seluruh modul/peran |
| QA-02 | Responsif desktop/tablet/ponsel |
| QA-03 | Keyboard, modal, fokus, label, kontras |
| QA-04 | Regresi domain/persistensi/CSV/print/build |
| QA-05 | Perbaikan dan panduan menjalankan dalam dokumen ini |

Penerimaan: seluruh AC di PRD, tidak ada fitur inti yang masih placeholder. Laporkan keterbatasan faktual.

## Aturan transaksi
Subtotal = jumlah qty Ã— harga. Diskon divalidasi tidak melebihi subtotal; pajak opsional dihitung dari subtotal setelah diskon; total = dasar tersebut + pajak. Bulatkan hasil diskon dan pajak ke rupiah terdekat secara konsisten. Detail bentuk input diskon dapat dipilih dalam implementasi, tanpa memperluas lingkup.

Fungsi domain terpusat memeriksa stok, hak akses, status dan referensi sebelum menyusun perubahan. Terapkan seluruh perubahan transaksi dalam satu pembaruan state/payload persistensi agar tidak tersimpan sebagian. Pembayaran positif dan <= sisa; penerimaan <= sisa barang; operasi ganda dicegah. Transfer dua mutasi satu referensi. Histori terposting immutable; pembatalan dengan reversal dan prasyarat dependensi. Jangan membuat saldo/stok terpisah yang menyimpang dari ledger.

Estimasi laba kotor memakai snapshot harga beli saat penjualan dikonfirmasi (lihat BUS-10); bukan FIFO atau akuntansi penuh. Gagal tulis localStorage: jangan melaporkan sukses; tampilkan kegagalan dan pertahankan kondisi konsisten.

## Seed
Lima akun demo/peran; LPG 50 kg utama; pelanggan/pemasok fiktif; kas/bank; beberapa periode transaksi; biaya transportasi/listrik/administrasi/pemeliharaan. Skenario lunas/sebagian/jatuh tempo/draf/stok rendah. Tanggal relatif terhadap acuan inisialisasi, disimpan agar tidak bergeser setiap reload. Generate menggunakan model/aturan yang sama, bukan angka dashboard terpisah.

## Validasi dan Definition of Done
Tes otomatis bermakna untuk total/diskon/pajak/pembulatan, stok, penerimaan, pembayaran parsial, transfer, reversal, duplikasi dan impor. Tes sesuai fitur yang baru dikerjakan; jangan menulis tes kosmetik yang menyalin implementasi. Uji reload/reset/penolakan data rusak, menu/route/aksi peran, responsif, keyboard, CSV dan invoice. Jalankan typecheck/build serta tes relevan, laporkan hasil sebenarnya.

Sprint selesai bila tugas aktif terpenuhi, alur utama/gagal diperiksa, build berhasil, tanpa error runtime yang diketahui pada alur aktif, UI konsisten, persistensi valid. Berikan preview, cara mencoba, perubahan, hasil validasi, keterbatasan; perbarui progres; lalu berhenti untuk persetujuan.

## Kontrak persetujuan
Dokumentasi telah disetujui; pengemasan bukan izin menjalankan seluruh aplikasi. START.md ketika dikirim pengguna mengizinkan Sprint 1 saja. Akhir sprint menunggu persetujuan spesifik berikutnya. Backend, deployment, integrasi nyata di luar cakupan.

## Progres / handoff
| Fase | Status |
|---|---|
| PRD | Disetujui |
| UI-GUIDELINE | Disetujui |
| IMPLEMENTATION_PLAN | Disetujui |
| Sprint 1 | FND-01-FND-05: parse fix, typecheck, build, and tests verified; review remains open |
| Sprint 2 | MST-01-MST-04: implementasi selesai, menunggu review pengguna |
| Revisi UI Sprint 2 | Tampilan dan UI-GUIDELINE diperbarui, menunggu review |
| Sprint 3 | INV-01-INV-03/PUR-01-PUR-03: implementasi selesai, menunggu review |
| Revisi Login Lokal | AUTH-01/UI-11: implementasi selesai untuk review; typecheck/build/12 tes lulus |
| Sprint 4 | SAL-01-SAL-05: implementasi selesai untuk review; diizinkan 4 November 2026 |
| Sprint 5 | FIN-01-FIN-05: implementasi selesai untuk review; typecheck/build/17 tes lulus |
| Sprint 6 | RPT-01-RPT-03 / SET-01-SET-04: selesai untuk review 5 November 2026 |
| Revisi pasca Sprint 6 | Selesai untuk review; typecheck/build/33 tes lulus 8 November 2026 |
| Sprint 7 | QA-01-QA-05 selesai untuk review; 38/38 tes dan build lulus 8 November 2026 |

Format pembaruan: sprint/ID tugas; status; file penting; pemeriksaan dan hasil; kendala faktual; keputusan; fase berikutnya yang menunggu persetujuan. Jangan menandai fase disetujui tanpa instruksi pengguna.

### Handoff Sprint 1
- FND-01-FND-05 tetap dalam review. Parse error JSX di `src/app/App.tsx` diperbaiki dengan penutup `/>` untuk ikon KPI ReceiptText dan ChartNoAxesCombined. Sprint 2-7 tetap menunggu persetujuan.
- File utama: `src/app/App.tsx`, `src/data/seed.ts`, `src/domain/`, `src/storage/`, `src/styles.css`.
- Pemeriksaan: typecheck lulus; build produksi lulus (peringatan bundle 617 kB); 2 tes selector/persistensi lulus pada salinan bersih dengan lockfile yang sama. Dev server siap dan HTTP halaman utama serta modul App merespons 200; pemeriksaan visual browser tidak tersedia. npm ci pada folder OneDrive terhalang EPERM saat menghapus binding native lama, sehingga instalasi lokal perlu dijalankan ulang setelah berkas tidak terkunci.




### Handoff Sprint 2
- MST-01-MST-04 selesai untuk review; Sprint 3-7 belum diizinkan.
- File utama: `src/features/MasterPages.tsx`, `src/domain/master.ts`, `src/storage/store.ts`, `src/domain/types.ts`, `src/data/seed.ts`, `src/app/App.tsx`, `src/styles.css`.
- Fitur: daftar/search/filter, tambah/edit/arsip produk/pelanggan/pemasok, harga dan stok minimum; stok tidak disunting melalui master. Pemasok tersedia di menu Pembelian. Data pelanggan menampilkan informasi kontak dan riwayat invoice/piutang secara ringkas. Pengguna dapat ditambah/diedit/dinonaktifkan dan diberi peran; hanya Admin yang dapat mengelolanya. Validasi kode/email/nama duplikat, nilai nonnegatif, referensi arsip, akun sendiri, dan Admin terakhir.
- Penyimpanan schema v2 memigrasikan v1 sambil mempertahankan transaksi dan menyimpan data hasil migrasi.
- Verifikasi terakhir sebelum handoff: typecheck, build, 6 tes lulus; server Vite HTTP 200 untuk root dan modul App, yang memuat Login/Dashboard/halaman master. Browser visual/otomasi interaksi tidak tersedia.
### Handoff revisi UI Sprint 2
- Revisi UI yang diminta diselesaikan tanpa melanjutkan Sprint 3 dan tanpa mereset atau menulis ulang data localStorage.
- UI-GUIDELINE UI-10 ditambahkan sesuai persetujuan pengguna: tipografi 100% zoom, kepadatan tabel/form, toolbar pencarian/filter, pengelompokan navigasi, label status, detail pelanggan, dan pemakaian komponen bersama.
- File utama: `src/styles.css`, `src/components/ui.tsx`, `src/features/MasterPages.tsx`, `src/app/App.tsx`, dan `docs/UI-GUIDELINE.md`.
- Verifikasi: typecheck lulus; build lulus (bundle JS 635 kB, peringatan chunk >500 kB); 6 tes lulus. Server Vite mengirim HTTP 200 untuk root, App, master, dan CSS; modul memuat detail pelanggan serta pengelompokan Data Master. Preview visual/klik browser tidak dapat dilakukan pada lingkungan ini. localStorage tidak direset.
### Handoff Sprint 3
- INV-01-INV-03 dan PUR-01-PUR-03 selesai untuk review. Sprint 4-7 belum diizinkan.
- File utama: `src/domain/inventory.ts`, `src/domain/inventory.test.ts`, `src/domain/types.ts`, `src/data/seed.ts`, `src/storage/store.ts`, `src/features/InventoryPage.tsx`, `src/features/PurchasesPage.tsx`, `src/app/App.tsx`.
- Persediaan: indikator produk/stok rendah, pencarian/filter, kartu pergerakan, penyesuaian stok dengan alasan, dan blok stok negatif. Penerimaan pembelian menambah stok lewat pergerakan tercatat.
- Pembelian multi-item: draf tidak mengubah stok/utang; konfirmasi membentuk utang; penerimaan parsial tidak menggandakan jumlah dan terpisah dari pembayaran; detail serta pembatalan tersedia. Pembelian yang sudah menerima barang diblokir dari pembatalan agar histori stok tidak menyimpang. Pembayaran tetap lingkup Sprint 5.
- Persistensi schema v3 memigrasikan schema v1/v2, mempertahankan transaksi, menambahkan snapshot saldo awal ke kartu stok, dan menyimpan bentuk baru.
- Verifikasi: typecheck lulus; 10 tes pada 4 berkas lulus; build produksi lulus dengan peringatan bundle JS 661 kB (>500 kB); Vite mengirim HTTP 200 untuk root, App, InventoryPage, PurchasesPage, dan domain inventory. Pengujian visual/klik melalui browser tidak tersedia.
### Handoff Revisi Login Lokal
- Perubahan login lokal AUTH-01/UI-11 telah disetujui. SOT PRD, UI-GUIDELINE, dan IMPLEMENTATION_PLAN diperbarui sebelum perubahan kode.
- Cakupan adalah email/kata sandi tervalidasi, hapus login cepat/badge berulang, lupa kata sandi simulasi lokal, migrasi kredensial tanpa menghapus data bisnis, dan tes login/peran/pemulihan/persistensi.
- Sprint 4 belum diizinkan; Sprint 5 juga tidak diizinkan.
- File utama: `src/domain/credentials.ts`, `src/domain/credentials.test.ts`, `src/domain/types.ts`, `src/data/seed.ts`, `src/storage/store.ts`, `src/storage/store.test.ts`, `src/features/MasterPages.tsx`, `src/app/App.tsx`, dan `src/styles.css`.
- Migrasi schema v1-v3 ke v4 menambahkan hash kredensial lokal bagi akun lama tanpa mengubah identitas akun atau data bisnis; akun yang dibuat di fitur Pengguna memiliki kata sandi yang ditetapkan saat pembuatan. Hash lokal bukan autentikasi produksi.
- Akun uji fiktif: `admin@skc.demo`, `sales@skc.demo`, `gudang@skc.demo`, `keuangan@skc.demo`, `pimpinan@skc.demo`; kata sandi awal untuk akun seed: `SKC!2026`. Pengguna dapat mengganti kata sandi lewat simulasi â€œLupa kata sandi?â€ yang tidak mengirim email dan tidak memverifikasi identitas.
- Verifikasi: `npm.cmd run typecheck` lulus; `npm.cmd run build` lulus dengan peringatan bundle JS 665 kB (>500 kB); `npm.cmd test` lulus, 12 tes dalam 5 berkas termasuk kredensial, peran akun hasil login, perubahan kata sandi, migrasi, persistensi, selector, dan stok. Tes memerlukan izin tambahan di sandbox Windows/OneDrive karena pembacaan config Vitest diblokir dalam sandbox standar.
- Pemeriksaan browser visual/klik tidak tersedia; jalankan `npm.cmd run dev` lalu buka `http://localhost:5173`. Login hanya menyimpan sesi akun, dan saat reload peran dibaca ulang dari akun lokal aktif.
- Status: revisi siap direview; Sprint 4-7 tetap menunggu persetujuan eksplisit.

### Handoff Sprint 5
- FIN-01-FIN-05 selesai untuk review setelah izin langsung pengguna. Sprint 4 tidak dikerjakan; Sprint 6-7 belum diizinkan.
- File utama: `src/domain/finance.ts`, `src/domain/finance.test.ts`, `src/domain/types.ts`, `src/data/seed.ts`, `src/storage/store.ts`, `src/storage/store.test.ts`, `src/domain/inventory.ts`, `src/features/FinancePages.tsx`, `src/features/PurchasesPage.tsx`, `src/app/App.tsx`, dan `src/styles.css`.
- Akun kas/bank memiliki saldo awal dan saldo berjalan dari mutasi. Penerimaan/pengeluaran manual wajib berisi sumber/kategori dan keterangan; transfer menghasilkan dua mutasi berpasangan tanpa mengubah saldo gabungan; pembayaran pembelian mendukung parsial/lunas dan dibatasi sisa utang/saldo akun; biaya punya draf, edit, kategori, posting, pembatalan dan mutasi pembalik. Mutasi otomatis tidak dapat diedit langsung. Pembelian berbayar tidak dapat dibatalkan tanpa pembalikan pembayaran.
- Seed biaya lama dimigrasikan sebagai biaya terposting; saldo awal akun migrasi disusun agar saldo akhir tetap sama dengan `cash` lama. Migrasi schema v1-v4 ke v5 mempertahankan transaksi, akun, kredensial, biaya, dan saldo localStorage yang sudah ada; kolom pembayaran pembelian lama diisi nol.
- Verifikasi: typecheck (`npm.cmd run typecheck`) lulus; build (`npm.cmd run build`) lulus dengan peringatan chunk JS 687 kB (>500 kB); tes (`npm.cmd test`) lulus: 17 tes pada 6 berkas. Tes tambahan meliputi pasangan transfer, batas saldo, pembayaran utang, pembalikan biaya, peran, dan migrasi.
- Preview visual/klik browser tidak tersedia. Cara mencoba: jalankan `npm.cmd run dev`, login dengan akun lokal, buka Kas & Bank atau Biaya Operasional. Pembayaran penerimaan penjualan belum tersedia karena berada pada Sprint 4; tidak dibuat sebagai bagian Sprint 5.
- Status: siap direview; tunggu persetujuan pengguna sebelum sprint berikutnya.

### Revisi Sprint 4 dan tambahan terkait Sprint 5 â€” 4 November 2026
- Pengguna mengizinkan Sprint 4 (SAL-01â€“SAL-05) serta detail penerimaan/pembayaran pembelian dan ekspor `.xlsx` pada Kas & Bank/Biaya Operasional. Sprint 6â€“7 tetap menunggu persetujuan.
- Perubahan SOT untuk REQ-04/05/06/07, aturan BUS pembayaran/reversal, dan UI tabel/filter/ekspor disetujui sebelum pekerjaan lanjutan pada kode.
- Status audit awal: Sprint 5 sudah memiliki mutasi kas dan pembayaran pembelian, tetapi histori pembayaran pembelian belum berupa event bersama; Sprint 4 belum memiliki modul transaksi penjualan. Model lokal saat ini schema v5.
- Status: selesai untuk review; Sprint 6-7 tidak dikerjakan dan menunggu persetujuan eksplisit.

### Handoff Sprint 4 (SAL-01 sampai SAL-05) - 4 November 2026
- Siap direview: pengiriman multi-item dengan satu surat jalan dan invoice; jatuh tempo satu bulan kalender yang dapat diubah; riwayat piutang/utang; penerimaan pembelian bertahap dengan nama staf; ekspor XLSX terfilter untuk mutasi dan biaya. Sprint 6-7 belum diizinkan.
- File utama: `src/domain/sales.ts` dan `sales.test.ts`, `src/domain/finance.ts` dan `finance.test.ts`, `src/domain/inventory.ts` dan `inventory.test.ts`, `src/domain/xlsx.ts` dan `xlsx.test.ts`, `src/storage/store.ts` dan `store.test.ts`, `src/features/SalesPage.tsx`, `PurchasesPage.tsx`, `FinancePages.tsx`, `src/domain/types.ts`, `src/data/seed.ts`, `src/app/App.tsx`, dan `src/styles.css`.
- Schema localStorage menjadi v6. Migrasi mempertahankan ID transaksi, akun, saldo total, dan stok. Pembayaran lama menjadi event riwayat; penerimaan lama tanpa nama menampilkan Belum tercatat. Data tidak direset.
- Kas & Bank menghitung saldo berjalan per akun, termasuk saldo sebelum periode. Nominal XLSX berupa angka. Ekspor biaya mengikuti filter tanggal/kategori dan hanya memuat biaya terposting.
- Pemeriksaan akhir: typecheck lulus; 24/24 tes lulus pada 8 berkas, termasuk pengiriman dua produk/pengurangan stok sekali, jatuh tempo akhir bulan, pembayaran cicilan sampai lunas, pembayaran pembelian pada ledger bersama, penerimaan dengan nama staf, filter ekspor/saldo berjalan, angka XLSX, migrasi, dan reload. Build produksi lulus; bundle JS 723.95 kB. Server lokal memberi HTTP 200 untuk `/`, App, Penjualan, Pembelian, dan Keuangan. Browser visual/interaktif tidak tersedia, sehingga klik login/dashboard, tampilan perangkat, cetak, dan unduh tidak diuji langsung.
- Cara mencoba: jalankan `npm.cmd run dev`, buka `http://localhost:5173`, masuk sebagai `admin@skc.demo` dengan kata sandi `SKC!2026`, lalu buka Penjualan, Pembelian, Kas & Bank, atau Biaya Operasional dan ekspor setelah mengatur filter.
- Batasan: XLSX memakai writer OOXML lokal dan lulus tes struktur, tetapi belum dibuka di Microsoft Excel/LibreOffice. Data lama tanpa pemetaan akun diarahkan ke satu akun migrasi agar saldo total tetap sama.
- PRD dan UI-GUIDELINE diperbarui untuk penjualan, pembayaran, ekspor, dan layout tabel. IMPLEMENTATION_PLAN mencatat Sprint 4. Berhenti di sini untuk review.
### Mulai Sprint 6 - 4 November 2026
- Pengguna menyetujui Sprint 6 setelah review Sprint 4. Lingkup aktif: RPT-01-RPT-03 dan SET-01-SET-04 sesuai SOT. Sprint 7 belum diizinkan.
- Audit awal: route Laporan dan Pengaturan masih menuju placeholder; selectors dashboard sudah tersedia. Periksa model/penyimpanan sebelum menambah laporan, pengaturan profil/nomor/pajak/preferensi, impor/ekspor JSON, dan reset.
- SOT kebutuhan sudah ada; belum ada perubahan kebutuhan yang perlu ditambahkan. Progres Sprint 6 dicatat sebelum implementasi.
### Handoff Sprint 6 - 5 November 2026
- RPT-01-RPT-03 dan SET-01-SET-04 selesai untuk review. Sprint 7 tetap menunggu persetujuan.
- Laporan mencakup penjualan, pembelian, biaya, arus kas, piutang, utang, dan estimasi laba kotor dengan filter periode serta ekspor CSV. Dashboard memakai selector dari transaksi lokal.
- Pengaturan memuat profil/logo lokal, awalan dokumen, pajak bawaan, preferensi tabel/tanggal, integrasi berlabel Simulasi, ekspor/impor JSON berversi, serta reset terkonfirmasi. Migrasi schema v6 ke v7 mengisi pengaturan awal sambil mempertahankan transaksi, stok, akun, mutasi, pembayaran, pengguna, serta kredensial.
- File utama: `src/domain/reports.ts` dan `reports.test.ts`, `src/domain/settings.ts` dan `settings.test.ts`, `src/features/ReportsPage.tsx`, `SettingsPage.tsx`, `src/storage/store.ts` dan `store.test.ts`, `src/domain/types.ts`, `src/data/seed.ts`, `src/app/App.tsx`, dan `src/styles.css`.
- Verifikasi terakhir: `npm.cmd run build` lulus (mencakup `tsc -b` dan Vite); bundle JS 745.38 kB dengan peringatan chunk >500 kB. `npm.cmd test`: 31/31 tes lulus pada 10 berkas, termasuk filter laporan, agregasi, backup JSON, validasi, dan migrasi. Typecheck eksplisit sebelumnya lulus.
- Browser visual/interaktif tidak tersedia. Cara mencoba: jalankan `npm.cmd run dev`, masuk sebagai Admin, buka `/reports`, pilih jenis/periode lalu Ekspor CSV; buka `/settings` untuk mengubah preferensi/profil, ekspor/impor cadangan atau reset lokal.
- Status: berhenti untuk review Sprint 6. Sprint 7 tidak dikerjakan.

### Mulai revisi pasca Sprint 6 - 7 November 2026
- Pengguna menyetujui revisi akses/peran, login tanpa pemulihan palsu, pencarian pelanggan, penerimaan barang bermasalah, navigasi keuangan, dan input Rupiah. Sprint 7 tetap menunggu ACC terpisah.
- PRD dan UI-GUIDELINE diperbarui sebelum kode. Integrasi autentikasi/email pemulihan nyata tidak diimplementasikan; rencana dan kebutuhan dicatat di PRD untuk persetujuan terpisah.
- Audit kode dimulai dari `src/app/App.tsx`, `MasterPages.tsx`, `PurchasesPage.tsx`, `SalesPage.tsx`, `FinancePages.tsx`, domain akses/penyimpanan, dan tes terkait. Migrasi harus mempertahankan ID, transaksi, stok, saldo, dan histori serta mengamankan Admin Utama aktif terakhir.


### Handoff revisi pasca Sprint 6 - 8 November 2026
- Status: revisi yang disetujui selesai untuk review; Sprint 7 belum dimulai.
- Selesai: login email/kata sandi dengan pilihan peran yang hanya memeriksa kecocokan; arahan lupa kata sandi ke pengelola; migrasi schema v8; filter/status pengguna dan perlindungan Admin Utama terakhir; izin menu/route/domain; laporan yang dibatasi menurut peran; pencarian pelanggan pada draf; penerimaan barang rusak dan pencatatan staf; input Rupiah Kas & Bank.
- Migrasi: menerima schema 1-8, mempertahankan ID pengguna/kredensial dan data bisnis. Peran lama Admin dipetakan deterministik menjadi Admin Utama; Sales/Staf Penjualan menjadi Admin Operasional nonaktif. Tes membuktikan hash kredensial Admin lama tetap dapat login setelah migrasi dan histori penjualan, stok, akun, serta mutasi tetap utuh. Tidak ada reset localStorage.
- Pemeriksaan alur: penerimaan 45 datang/2 rusak menghasilkan 43 stok layak jual, status Diterima dengan catatan, nama penerima tersimpan, dan utang tidak berubah. Typecheck lulus; build produksi lulus dengan peringatan chunk JavaScript 753.77 kB (>500 kB); 33/33 tes pada 10 berkas lulus.
- Belum dapat dituntaskan di front-end lokal: pengiriman tautan/kode pemulihan email. PRD mencatat backend autentikasi dan layanan email sebagai kebutuhan integrasi serta memerlukan persetujuan terpisah. UI hanya menyarankan menghubungi pengelola akun.
- Pemeriksaan browser visual/interaktif tidak dijalankan pada sesi ini. Untuk uji manual: `npm.cmd run dev`, buka `http://localhost:5173`, gunakan `admin@skc.demo` dengan kata sandi uji `SKC!2026`, pilih Admin Utama; uji pilihan peran tidak cocok, lalu cek Pengguna, Penjualan, Pembelian/Penerimaan, Kas & Bank, dan Laporan sesuai peran.
- File utama: `src/storage/store.ts`, `src/storage/store.test.ts`, `src/app/App.tsx`, `src/domain/inventory.ts`, `src/domain/inventory.test.ts`, `src/features/PurchasesPage.tsx`, `src/features/FinancePages.tsx`, `src/features/ReportsPage.tsx`, `src/components/ui.tsx`. PRD dan UI-GUIDELINE telah diperbarui sebelum implementasi.
- Status: berhenti untuk review. Sprint 7 menunggu persetujuan eksplisit.


### Mulai Sprint 7 - 8 November 2026
- Pengguna mengizinkan QA-01 sampai QA-05 sesuai SOT. Fokus: skenario end-to-end lokal, akses lima peran, regresi build/persistensi, serta perbaikan bug yang menghambat alur. Sprint tidak menambah modul bisnis baru.
- Pemeriksaan awal menemukan dashboard menampilkan akses cepat Penjualan/Persediaan kepada peran yang tidak memiliki izin dan pesan bahwa modul masih menunggu sprint meski sudah berfungsi. Audit lanjutan mencakup filter aksi pada Penjualan/Pembelian, akses domain, responsif, dan persistensi.
- Data localStorage tidak direset. Pemeriksaan browser manual/visual akan dibedakan dari tes otomatis dan HTTP smoke test; jangan mengklaim klik browser bila browser interaktif tidak tersedia.


### Handoff Sprint 7 - 8 November 2026
- QA-01 sampai QA-05 selesai untuk review; data localStorage tidak direset. Tidak ada Sprint 8.
- Temuan dan perbaikan: Dashboard tidak lagi menyebut modul aktif sebagai menunggu sprint, tautan cepat mengikuti peran, staf gudang tidak melihat KPI/biaya penjualan, harga beli produk, dan angka pembayaran pembelian yang tidak diperlukan, Penagihan menyembunyikan draf/batal, dan cetak SJ/invoice hanya muncul untuk transaksi terkonfirmasi. Dialog kini memindahkan fokus saat dibuka, membatasi Tab di dalam dialog, mendukung Escape, dan mengembalikan fokus setelah ditutup.
- Tes tambahan: matrix izin lima peran dan alur gabungan Admin Operasional membuat/mengonfirmasi pengiriman, Staf Keuangan mencatat cicilan sampai lunas, pembelian diterima bertahap oleh Staf Gudang dengan barang bermasalah, pembayaran pemasok, lalu reload storage. Suite akhir: 38/38 tes lulus pada 12 berkas.
- Pemeriksaan akhir: `npm.cmd run typecheck` lulus; `npm.cmd test` lulus; `npm.cmd run build` lulus dengan peringatan ukuran bundle JavaScript 756.65 kB (>500 kB). Smoke test server Vite memberi HTTP 200 untuk `/`, `/src/app/App.tsx`, `/src/features/SalesPage.tsx`, `/src/features/PurchasesPage.tsx`, `/reports`, `/billing`, `/purchase`, dan `/cash`. Tidak ada browser automation yang terpasang/tersedia, jadi klik visual, cetak, ekspor unduhan, dan tampilan desktop/tablet/ponsel belum disahkan melalui browser nyata.
- Saran untuk review akhir (belum diimplementasikan): pecah bundle besar per modul; jalankan pemeriksaan visual desktop/ponsel dan pembaca layar di browser; terapkan preferensi akun pribadi (kepadatan tabel/format tanggal) secara konsisten ke seluruh halaman.
- Cara mencoba: `npm.cmd run dev`, lalu buka `http://localhost:5173`. Akun awal tiap peran tercantum pada ringkasan hasil Sprint; setiap akun seed memakai kata sandi uji fiktif `SKC!2026`.
- Status: menunggu review akhir pengguna.

### Verifikasi ulang Sprint 1 — 7 Desember 2026
- Prompt eksekusi ini mengizinkan Sprint 1 saja. Audit menemukan FND-01 sampai FND-05 sudah tersedia dalam implementasi SKC schema v8; tidak ada fondasi yang diinisialisasi ulang dan modul sprint lanjutan tidak diubah.
- Typecheck: `npm.cmd run typecheck` lulus. Tes: `npm.cmd test` lulus, 38/38 tes pada 12 berkas. Build: `npm.cmd run build` lulus; bundle JS 756.65 kB dan Vite memberi peringatan chunk >500 kB.
- Bukti yang tercakup: selector dashboard, persistensi/migrasi/reload storage, credentials lokal, dan access matrix memiliki tes. Tidak tersedia browser interaktif pada sesi ini; login/logout klik nyata, preview visual desktop/ponsel, cetak, dan ekspor unduhan tidak diuji manual pada verifikasi ini.
- Sprint 1 siap direview; catatan ini bukan persetujuan Sprint 2. Berhenti menunggu review pengguna.
