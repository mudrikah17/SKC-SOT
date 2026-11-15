# PRD — SKC

Versi: 1.0 · Status: Disetujui · Tanggal: 1 November 2026

**Sistem Informasi Pengelolaan Penjualan dan Biaya Operasional pada PT. Shelvindo Kurnia Cemerlang Menggunakan Metode Scrum Agile Berbasis Website.**

## Tujuan dan cakupan
Front-end React + Vite untuk mencoba pengelolaan penjualan, pembelian, persediaan, kas/bank, dan biaya dalam satu website. Data dummy dapat diubah dan disimpan pada browser. Pola administrasi terinspirasi Mekari Jurnal dengan identitas visual sendiri.

Asumsi: distribusi LPG, produk utama LPG 50 kg, satuan tabung, rupiah, tanggal Indonesia. Semua identitas contoh fiktif. Tabung kosong/isi, deposit, nomor seri, dan pelacakan aset tabung belum termasuk.

## Peran
| Peran | Akses |
|---|---|
| Admin | Seluruh modul, pengguna, pengaturan |
| Staf Penjualan | Pelanggan, penjualan, invoice, penerimaan pembayaran |
| Staf Gudang | Lihat produk, penerimaan dan pergerakan stok, penyesuaian |
| Staf Keuangan | Pembelian, pemasok, kas/bank, biaya, pembayaran, laporan |
| Pimpinan | Dashboard dan laporan, hanya baca |

Login dan pembatasan akses adalah simulasi front-end, bukan autentikasi produksi. Route dan aksi sama-sama memeriksa peran. Peran hanya boleh melihat data referensi yang diperlukan untuk tugasnya.

## Kebutuhan fungsional
| ID | Modul | Kebutuhan |
|---|---|---|
| REQ-01 | Dashboard | KPI penjualan, pembelian, biaya, kas/bank, piutang; grafik tren; transaksi terbaru; stok rendah |
| REQ-02 | Login dan pengguna | Login/logout dengan validasi kata sandi terhadap kredensial lokal; tambah/edit/nonaktifkan pengguna dan peran; lupa kata sandi hanya simulasi lokal yang diberi label jelas |
| REQ-03 | Produk dan pelanggan | Pencarian/filter, tambah/edit/arsip; kode unik, satuan, harga beli/jual, stok minimum; kontak/alamat pelanggan |
| REQ-04 | Penjualan dan invoice | Multi-produk, diskon, pajak opsional, draf/konfirmasi/pembatalan, jatuh tempo, pembayaran sebagian/lunas, cetak |
| REQ-05 | Pembelian | Pemasok sederhana, transaksi pembelian, penerimaan barang, tagihan dan pembayaran |
| REQ-06 | Kas dan bank | Akun, saldo awal, penerimaan/pengeluaran, transfer, mutasi |
| REQ-07 | Biaya operasional | Kategori, nominal, tanggal, akun bayar, catatan dan referensi bukti; tambah/edit draf, posting/pembatalan |
| REQ-08 | Persediaan | Stok masuk/keluar otomatis, penyesuaian beralasan, kartu stok, stok minimum |
| REQ-09 | Laporan | Penjualan, pembelian, biaya, arus kas, piutang/utang, estimasi laba kotor; periode/filter; CSV |
| REQ-10 | Pengaturan | Profil/logo, nomor dokumen, pajak default, preferensi, impor/ekspor JSON, reset; integrasi simulasi |

## Alur dan aturan bisnis
- BUS-01: Draf tidak memengaruhi stok, saldo, piutang, atau utang.
- BUS-02: Konfirmasi penjualan mengurangi stok dan membentuk tagihan; stok negatif diblokir.
- BUS-03: Pembayaran penjualan menambah saldo akun dan mengurangi piutang.
- BUS-04: Konfirmasi pembelian membentuk utang. Penerimaan barang menambah stok sesuai jumlah diterima. Pembayaran mengurangi saldo dan utang.
- BUS-05: Penerimaan barang dan pembayaran tidak diterapkan dua kali. Jumlah diterima tidak melebihi sisa pesanan; pembayaran positif dan tidak melebihi sisa tagihan.
- BUS-06: Transfer mencatat mutasi keluar/masuk berpasangan; bukan pendapatan atau biaya.
- BUS-07: Transaksi terposting tidak diedit langsung. Pembatalan membalik dampaknya dan mempertahankan histori. Selesaikan/balik transaksi turunan terlebih dahulu.
- BUS-08: Data master yang digunakan transaksi diarsipkan, bukan dihapus. Harga/nama pada histori memakai snapshot transaksi.
- BUS-09: Stok, saldo, piutang, utang, dashboard, dan laporan memakai sumber transaksi yang sama.
- BUS-10: Estimasi laba kotor = penjualan setelah diskon tanpa pajak dikurangi harga pokok snapshot barang terjual. Snapshot memakai harga beli produk saat konfirmasi penjualan. Bukan metode akuntansi persediaan penuh.
- BUS-11: Form memvalidasi nilai wajib, angka, batas diskon/pajak, dan referensi. Pembulatan rupiah konsisten di seluruh aplikasi.

## Data demo dan keluaran
- DATA-01: Seed pengguna tiap peran, produk, pelanggan, pemasok, akun, transaksi, biaya dan kategori; contoh lunas, sebagian, jatuh tempo, draf, stok rendah.
- DATA-02: CRUD memperbarui seluruh tampilan terkait; bertahan setelah reload menggunakan localStorage browser yang sama.
- DATA-03: Reset dengan konfirmasi; ekspor/impor JSON berversi dan tervalidasi sebelum penggantian data.
- DATA-04: Ekspor laporan CSV dan cetak invoice melalui browser.
- DATA-05: Integrasi hanya konfigurasi simulasi, tanpa koneksi API.

## Arah UI
Modern, futuristik, estetis, mudah dibaca. Identitas merah dominan, aksen kuning tabung LPG 50 kg, pendukung sage/mint/matcha, latar cream. Desktop prioritas, tablet/ponsel tetap dapat digunakan. Status memakai teks dan ikon.

## Batas cakupan
Tidak mencakup backend, database server, autentikasi produksi, payment gateway, WhatsApp otomatis, pajak resmi, integrasi Mekari nyata, buku besar, neraca, akuntansi berpasangan, atau deployment. Laporan keuangan adalah ringkasan operasional data demo.

## Kriteria penerimaan
- AC-01: Semua modul tersedia pada akhir proyek, tanpa halaman buntu; CRUD, pencarian, filter, validasi bekerja.
- AC-02: Penjualan, penerimaan, pembayaran, biaya dan pembatalan konsisten sesuai BUS-01–11.
- AC-03: Reload mempertahankan data; reset mengembalikan seed; impor rusak ditolak tanpa merusak data aktif.
- AC-04: Empty/error/loading/success state, konfirmasi, responsif, keyboard dan peran berfungsi.
- AC-05: CSV dan invoice cetak dapat digunakan; build produksi berhasil.

## Scrum dan SOT
Sprint mencakup backlog, hasil demonstrasi, validasi, review, persetujuan sebelum sprint berikutnya. Hanya PRD.md, UI-GUIDELINE.md, IMPLEMENTATION_PLAN.md merupakan SOT. AGENTS.md dan prompt adalah pendamping. Perubahan lingkup harus disetujui dan memperbarui SOT sebelum kode terkait diubah.

## AUTH-01 � Perilaku login prototipe lokal, disetujui 2 November 2026
- Login mencocokkan email dan kata sandi dengan kredensial lokal; akun tidak bisa masuk hanya dengan email atau kata sandi sembarang. Peran berasal dari akun yang cocok.
- Login tidak menyediakan pemilih peran/masuk cepat. Akun uji memakai identitas fiktif dan kredensial lokal yang didokumentasikan sebagai data uji.
- Lupa kata sandi hanya simulasi lokal. Aplikasi tidak mengirim email, tidak membuktikan kepemilikan akun, dan tidak menyediakan pemulihan yang aman. UI harus menyatakan batas ini, meminta kata sandi baru, dan tidak pernah menampilkan kata sandi lama.
- Kredensial disimpan sebagai hash lokal, bukan kata sandi yang dapat dibaca. Ini hanya prototipe front-end; bukan autentikasi atau penyimpanan produksi.
- Migrasi kredensial wajib mempertahankan pengguna, produk, pelanggan, pemasok, transaksi, stok, dan data bisnis lama di localStorage. Tidak boleh mereset dataset ketika menaikkan versi schema.
- Ketentuan ini tidak mengizinkan Sprint 4/5, backend, API, atau integrasi eksternal.

## Revisi review pasca Sprint 6 — 7 November 2026
Bagian ini memperbarui dan, bila bertentangan, menggantikan peran/akses, AUTH-01, serta kebutuhan terkait REQ-02/03/04/05/06/08/09/10 di atas. Cakupan revisi yang disetujui pengguna tidak mengizinkan pengerjaan Sprint 7.

### Peran dan kontrol akses
- Peran aktif: Admin Utama, Admin Operasional, Staf Gudang, Staf Keuangan, Pimpinan. Peran lama Staf Penjualan dinonaktifkan saat migrasi, tetapi akun dan seluruh histori tetap disimpan. Pekerjaan penjualan lama menjadi tanggung jawab Admin Operasional.
- Login memvalidasi email dan kata sandi lokal; pemilih peran hanya memeriksa kecocokan dengan akun dan tidak memberi kewenangan. Akun nonaktif tidak dapat masuk. Daftar pengguna menyediakan filter Aktif, Nonaktif, Semua; Admin Utama dapat mengaktifkan kembali akun.
- Admin Utama dapat melihat semua modul, mengekspor, mengelola akun/peran dan pengaturan perusahaan. Pengelolaan pengguna/peran dan pengaturan perusahaan hanya untuk Admin Utama. Harus selalu ada sekurangnya satu Admin Utama aktif; akun Admin Utama aktif terakhir tidak boleh dinonaktifkan atau diturunkan perannya.
- Admin Operasional menangani pelanggan, produk, pesanan pembelian, pengiriman, surat jalan, dan invoice; hanya memiliki profil akun, kata sandi, dan preferensi pribadi pada Pengaturan Akun.
- Staf Gudang menangani penerimaan fisik barang dan persediaan. Staf Keuangan menangani penagihan/penerimaan pembayaran, pembayaran pemasok, kas dan biaya. Pimpinan hanya dapat membaca Dashboard, laporan Penjualan/Pembelian/Persediaan/Kas & Bank/Biaya, melihat detail, memfilter, dan mengekspor.
- Izin berlaku pada menu, route langsung, domain/action mutasi, dan ekspor, bukan hanya pada penyajian tombol. Kedua Admin dapat mengekspor modul yang dapat mereka akses. Pimpinan tidak dapat mengubah data operasional.

### Login, pemulihan, dan integrasi email
- UI Login menyediakan pilihan label peran; ketidakcocokan dengan peran akun yang berhasil diautentikasi menampilkan pesan dan tidak membuat sesi. Teks produk menggunakan identitas aplikasi operasional SKC, tanpa menyebut proyek tugas kuliah.
- Alur penggantian kata sandi tanpa bukti kepemilikan dihapus. Sampai layanan autentikasi/email tersedia, UI hanya mengarahkan pengguna menghubungi pengelola akun. Jangan membuat kode/tautan/email atau verifikasi simulasi.
- Kebutuhan integrasi masa depan: backend autentikasi dan layanan email transaksional untuk token sekali pakai/tautan bertanda tangan, kedaluwarsa, sekali pakai, pembatasan percobaan, pencatatan audit, dan perubahan kredensial aman. Integrasi ini di luar cakupan revisi front-end dan memerlukan persetujuan serta keputusan desain/keamanan terpisah.
- Migrasi mempertahankan ID akun dan kredensial lokal yang ada selain menonaktifkan peran Staf Penjualan; histori dan relasi transaksi tidak dihapus. Migrasi menjamin Admin Utama aktif minimal satu, memakai pemetaan akun Admin lama yang deterministik.

### Operasi
- Pengiriman Baru menyediakan pencarian pelanggan aktif berdasarkan nama/kode, hasil pilihan, dan status kosong “Pelanggan tidak ditemukan”. Pencarian tetap dapat dipakai saat mengedit draf dan tidak menghapus baris produk. Satu pengiriman tetap menghasilkan satu SJ dan satu invoice.
- Admin Operasional membuat/mengonfirmasi pesanan pembelian. Hanya Staf Gudang yang mengonfirmasi penerimaan fisik. Setiap penerimaan menyimpan jumlah datang, jumlah bermasalah, catatan masalah, tanggal, dan identitas staf yang login. Jumlah bermasalah tidak boleh melebihi jumlah datang; stok layak jual bertambah sebesar datang dikurangi bermasalah. Penerimaan parsial didukung; penerimaan lengkap dengan masalah berstatus “Diterima dengan catatan”. Catatan kerusakan tidak mengubah utang. Status barang dan status pembayaran tetap terpisah.
- Staf Keuangan mendarat di Penagihan, dengan navigasi Penagihan, Pembayaran Pemasok, Kas & Biaya. Ketiga tampilan menggunakan model/ledger yang sama dengan modul saat ini. Pembayaran pelanggan dan pemasok hanya dibuat sekali, memperbarui sisa tagihan/utang dan mutasi akun secara atomik, serta tidak melebihi sisa.
- Input nominal Kas & Bank memakai pemformat rupiah langsung (misalnya 50000 menjadi Rp50.000,00) untuk saldo awal, penerimaan/pengeluaran, transfer, dan pembayaran pembelian. Nilai domain/localStorage dan ekspor XLSX tetap numerik.
- Catatan penerimaan bermasalah memengaruhi stok layak jual, tetapi bukan nilai utang pemasok. Relasi, saldo, stok, dan histori lama harus tetap dapat dibuka setelah migrasi/reload.

## SAL-01 sampai SAL-05 / FIN-04 dan ekspor keuangan (disetujui 4 November 2026)
- Satu pengiriman terkonfirmasi memiliki satu surat jalan dan satu invoice yang terhubung ke transaksi multi-produk. Draf tidak mengubah stok; konfirmasi mengurangi stok satu kali; cetak dokumen tidak mengubah stok.
- Daftar penjualan memiliki satu baris per pengiriman dengan tanggal, nomor surat jalan/invoice, pelanggan, jatuh tempo, status, sisa tagihan, dan total. Filter: rentang tanggal, pelanggan, status.
- Jatuh tempo bawaan adalah satu bulan kalender setelah pengiriman. Jika tanggal kalender tidak ada, gunakan hari terakhir bulan. Status mengikuti riwayat pembayaran: Menunggu Pembayaran, Cicilan, atau Lunas. Penanda lewat jatuh tempo tidak menghilangkan status Cicilan.
- Detail memuat barang, harga, total, surat jalan, invoice, dan riwayat pembayaran. Surat jalan dan invoice dapat dicetak terpisah. Pembayaran harus positif dan tidak melebihi sisa; saldo akun bertambah dan piutang berkurang satu kali. Pembatalan memakai pembalikan dan mengharuskan transaksi terkait dibalik lebih dahulu.
- Riwayat penerimaan barang dan pembayaran pembelian dipisahkan. Setiap penerimaan mencatat staf; penerimaan lama tanpa nama menampilkan Belum tercatat. Total pembelian, jumlah dibayar, sisa utang, dan status dihitung dari riwayat pembayaran.
- Kas & Bank dan Biaya Operasional menyediakan filter periode dan akun/kategori serta ekspor XLSX sesuai filter. Nominal disimpan sebagai angka. Saldo berjalan per akun menghitung saldo dan mutasi sebelum awal periode.
- Migrasi mempertahankan transaksi, stok, saldo, akun, dan riwayat pembayaran lama. Aplikasi tetap front-end/localStorage; Sprint 6-7 menunggu persetujuan terpisah.
