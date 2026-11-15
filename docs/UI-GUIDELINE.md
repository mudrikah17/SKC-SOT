# UI-GUIDELINE — SKC

Versi: 1.0 · Status: Disetujui · Acuan: PRD.md

## UI-01 — Konsep

Administrasi LPG modern, hangat, rapi, futuristik. Merah dominan sebagai identitas, tombol primer dan navigasi aktif; cream/putih dominan pada bidang kerja. Kuning LPG sebagai aksen; sage, mint dan matcha sebagai pendukung. Geometri ringan, ikon garis, panel berlapis dan transisi halus; hindari efek yang mengganggu tabel dan form.

## UI-02 — Token warna

| Token               | Hex     | Fungsi                            |
| ------------------- | ------- | --------------------------------- |
| brand-primary       | #B42332 | Aksi utama, merek, navigasi aktif |
| brand-primary-hover | #941C29 | Hover primer                      |
| brand-accent        | #F4C542 | Kuning LPG, sorotan               |
| sage                | #A8B99A | Pendukung, grafik                 |
| mint                | #DDF3E4 | Latar positif                     |
| matcha              | #526347 | Teks hijau dan grafik             |
| background          | #FAF7EF | Cream halaman                     |
| surface             | #FFFFFF | Kartu, tabel, form                |
| text-primary        | #252823 | Teks utama                        |
| text-secondary      | #62685F | Metadata                          |
| border              | #E4E5DC | Pembatas                          |
| danger              | #B42318 | Error dan tindakan berisiko       |

Teks putih pada merah, teks gelap pada kuning, matcha pada mint. Error memakai pesan dan ikon agar berbeda dari merah merek. Target kontras WCAG AA diverifikasi saat implementasi.

## UI-03 — Tipografi dan ruang

Plus Jakarta Sans dengan fallback system-ui, sans-serif; jika memungkinkan gunakan font lokal, tanpa ketergantungan jaringan saat runtime.
| Elemen | Ukuran | Bobot |
|---|---|---|
| Judul halaman | 28px | 600 |
| KPI | 30–32px | 700 |
| Judul bagian | 18px | 600 |
| Isi/form | 14px | 400 |
| Header tabel | 12–13px | 600 |
| Keterangan | 12px | 400 |

Jarak 4/8/12/16/24/32/48px. Radius input 10px, kartu 16px, modal 20px. Shadow ringan. Uang rata kanan dengan tabular numerals, contoh Rp12.500.000. Tanggal 01 Nov 2026.

## UI-04 — Kerangka dan responsif

Sidebar desktop 248px, dapat diperkecil. Logo awal monogram SKC + nama perusahaan. Topbar: breadcrumb, Mode Demo, pengguna. Urutan konten: judul/deskripsi → aksi → filter → konten → feedback.

Menu: Dashboard, Penjualan, Pembelian, Persediaan, Kas & Bank, Biaya Operasional, Data Master (Produk/Pelanggan), Laporan, Pengaturan (termasuk Pengguna). Pemasok diakses melalui Pembelian. Menu mengikuti peran.

Tablet/ponsel: sidebar drawer, KPI 2/1 kolom, form 1 kolom, tabel scroll horizontal; identitas baris tetap terlihat bila memungkinkan. Aksi tidak menutup konten. Breakpoint mengikuti kebutuhan konten, diuji pada lebar 1440, 1024, 768 dan 390px.

## UI-05 — Preview susunan layar

| Halaman    | Susunan                                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------- |
| Login      | Panel cream, geometri tabung merah-kuning; form putih, email/password, Masuk, akun demo                       |
| Dashboard  | Sapaan/periode; 4 KPI; grafik; kas/piutang; transaksi terbaru/stok rendah                                     |
| Produk     | Tambah; search/filter; kode, nama, satuan, harga beli/jual, stok, status; detail/kartu stok                   |
| Pelanggan  | Daftar/kontak/alamat/piutang; detail dan riwayat transaksi/pembayaran                                         |
| Penjualan  | Tab status; periode/pelanggan; nomor, tanggal, total, sisa, status; detail                                    |
| Invoice    | Perusahaan/pelanggan; nomor/tanggal/jatuh tempo; item; subtotal/diskon/pajak/total; pembayaran/catatan; Cetak |
| Pembelian  | Daftar; pemasok/item; detail; status penerimaan terpisah dari pembayaran                                      |
| Kas & Bank | Kartu saldo akun; penerimaan/pengeluaran/transfer; tabel mutasi/detail                                        |
| Biaya      | Ringkasan; kategori/filter; daftar; form kategori, nominal, akun, tanggal, catatan, referensi                 |
| Persediaan | Ringkasan; produk/stok minimum; pergerakan; kartu stok/penyesuaian                                            |
| Laporan    | Jenis; periode/filter; ringkasan; tabel; CSV                                                                  |
| Pengaturan | Perusahaan, pengguna, penomoran, pajak, preferensi, data demo, integrasi simulasi                             |

Contoh ilustratif dashboard: penjualan Rp128.500.000; biaya Rp18.750.000; kas/bank Rp86.200.000; piutang Rp24.500.000. Angka ini hanya preview; nilai implementasi wajib dihitung dari dataset. Grafik penjualan merah, biaya matcha; panel perhatian berisi jatuh tempo dan stok rendah.

## UI-06 — Komponen dan interaksi

- Tombol primer merah, satu aksi paling menonjol per area. Sekunder putih berborder.
- Hapus/batal menampilkan label eksplisit dan dialog dampak.
- Form: label di atas, wajib, bantuan, error dekat kolom. Error pertama menerima fokus.
- Tabel: search/filter/pagination/jumlah hasil/menu aksi; filter berubah mengembalikan halaman pertama.
- Form transaksi: identitas → baris barang → perhitungan → tindakan.
- Detail: nomor/status/total/riwayat dan hanya aksi valid.
- Modal untuk aksi singkat; transaksi kompleks memakai halaman.
- Cegah klik simpan ganda selama pemrosesan. Notifikasi spesifik, misalnya Pembayaran berhasil dicatat.

## UI-07 — Status

| Status        | Visual                      |
| ------------- | --------------------------- |
| Draf          | Abu-abu, dokumen            |
| Dikonfirmasi  | Sage pucat, teks matcha     |
| Belum dibayar | Cream-kuning, teks gelap    |
| Sebagian      | Kuning pucat, sisa tagihan  |
| Lunas         | Mint, centang               |
| Jatuh tempo   | Merah pucat, jam/peringatan |
| Dibatalkan    | Abu-abu, batal              |
| Stok rendah   | Kuning pucat, peringatan    |

Penerimaan barang dan pembayaran adalah indikator terpisah. Warna selalu disertai teks/ikon.

## UI-08 — Keadaan layar dan aksesibilitas

Empty state memberi penjelasan dan aksi sesuai peran; hasil pencarian kosong menyediakan reset filter. Loading/skeleton hanya saat proses nyata. Kegagalan penyimpanan tidak boleh menghasilkan notifikasi sukses. Akses dibatasi menyediakan tautan kembali. Label input, nama aksesibel tombol ikon, fokus keyboard terlihat, focus trap/restore modal dan Escape. Animasi 150–200ms mengikuti prefers-reduced-motion. Satu keluarga ikon Lucide. Cetak invoice menyembunyikan navigasi, tombol dan elemen non-dokumen.

## UI-09 — Konsistensi

Token CSS menjadi acuan warna/jarak/radius. Gunakan komponen bersama Button, Field, DataTable, StatusBadge, KpiCard, Dialog dan Toast. Jangan menawarkan aksi yang belum berfungsi. Modul sprint mendatang ditandai Belum tersedia dan tidak dibuat seolah selesai.

## UI-10 � Revisi tampilan master, disetujui 2 November 2026

Ketentuan bagian ini memperbarui UI-03 sampai UI-06 dan UI-09 untuk tampilan Sprint 2. Tidak menambah kebutuhan bisnis atau mengubah identitas warna SKC.

- Pada zoom browser 100%, gunakan keluarga sans-serif yang konsisten. Isi tabel/form 14�16px, teks pendukung sekurangnya 12px, dan judul halaman 24�28px.
- Ambil screenshot Mekari yang dilampirkan sebagai acuan kerapihan dan kepadatan layout: kurangi ruang kosong dan padding berlebihan, atur lebar kolom agar mudah dipindai, dan gunakan toolbar yang menyatukan pencarian/filter. Tombol tambah menjadi aksi utama yang mudah dikenali. Warna merah LPG, kuning, cream, sage, mint, dan matcha tetap mengikuti token UI-02.
- Navigasi mengelompokkan Produk, Pelanggan, dan Pemasok dalam Data Master; Pengguna berada di Pengaturan. Modul aktif tidak menampilkan badge Soon. Modul yang belum tersedia tetap diberi label �Belum tersedia�.
- Rincian piutang dan histori pelanggan dibuka melalui detail/panel terpisah, bukan ditampilkan terbuka pada tabel utama.
- Gunakan komponen bersama (termasuk Button, Field, Card, Badge, dan Toolbar) supaya pola kontrol, jarak, serta tipografi konsisten.
- Revisi hanya menyentuh presentasi dan navigasi. Data localStorage yang sudah ada harus dipertahankan; jangan reset atau mengganti dataset pengguna.

## UI-11 � Login prototipe lokal, disetujui 2 November 2026

- Login hanya menampilkan form email dan kata sandi. Hilangkan pemilih akun/peran dan masuk cepat; peran mengikuti akun tervalidasi.
- Hapus badge �Mode Demo� di topbar dan tulisan �Lingkungan demo� di sidebar. Login memberi keterangan singkat bahwa aplikasi adalah prototipe lokal.
- Sediakan �Lupa kata sandi?� sebagai simulasi lokal. Nyatakan tidak ada email yang dikirim dan pemulihan tidak aman. Form hanya menerima kata sandi baru; jangan menampilkan kata sandi lama.
- Kredensial dan akun uji harus fiktif, tersimpan lokal, dan diberi penjelasan prototipe tanpa klaim keamanan produksi.

## UI-12 - Penjualan, pembelian, dan ekspor keuangan (4 November 2026)
- Penjualan menampilkan satu baris per pengiriman berisi tanggal, surat jalan/invoice, pelanggan, jatuh tempo, status/sisa tagihan, dan total. Rentang tanggal, pelanggan, dan status ada pada satu toolbar.
- Rincian barang, pembayaran, penerimaan, dan aksi tambahan berada di Detail. Surat jalan dan invoice dicetak terpisah. Tabel ringkas dan mudah dibaca pada zoom 100%.
- Status penerimaan pembelian dipisahkan dari status pembayaran. Histori pembayaran dan nama staf penerima tersedia di Detail.
- Pertahankan layout Kas & Bank dengan toolbar filter dan satu tombol Ekspor Excel. Pertahankan form biaya saat ini dengan filter dan satu tombol Ekspor Excel di atas tabel.
- Hapus Belum tersedia pada modul aktif. Pertahankan warna SKC dan komponen bersama; teks tabel/form 14-16px dan teks pendukung minimal 12px.
## UI-13 - Revisi review pasca Sprint 6, disetujui 7 November 2026
- Login memakai bahasa produk operasional SKC. Pilihan peran ditempatkan di bawah form dan hanya memeriksa kecocokan akun; bukan tombol masuk cepat atau sumber hak akses. Hilangkan penyebutan proyek tugas kuliah.
- Pemulihan kata sandi yang tidak terverifikasi dihapus. Tampilkan arahan ringkas "Hubungi pengelola akun"; jangan tampilkan tombol kirim email/kode/tautan sebelum integrasi nyata disetujui dan tersedia.
- Navigasi mengikuti lima peran pada PRD. Untuk Staf Keuangan tampilkan Penagihan, Pembayaran Pemasok, Kas & Biaya; halaman awal adalah Penagihan. Pimpinan melihat Dashboard, Laporan, dan Pengaturan Akun saja. Admin Utama memiliki navigasi seluruh modul; Admin Operasional berfokus pada pekerjaan harian dan pengaturan pribadi.
- Daftar pengguna menyediakan filter Aktif, Nonaktif, Semua. Akun nonaktif tampak jelas dan Admin Utama memiliki aksi aktifkan kembali.
- Kolom pelanggan Pengiriman Baru dapat diketik dan dicari; hasil aktif ditampilkan sebagai pilihan. Saat mengedit draf, pencarian/seleksi tidak mengosongkan baris barang yang tersimpan.
- Detail penerimaan memperlihatkan jumlah datang, jumlah bermasalah, jumlah masuk stok layak jual, catatan, tanggal, dan nama Staf Gudang. Status Diterima dengan catatan terlihat bila pesanan lengkap tetapi ada barang bermasalah.
- Kolom nominal Kas & Bank memakai input terformat rupiah saat diketik; format tidak mengubah nilai numerik yang disimpan atau diekspor. Tabel tetap ringkas pada zoom 100%; detail dan histori tetap di panel Detail.
