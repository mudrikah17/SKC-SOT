# AGENTS.md — Kontrak awal SKC

## Tujuan
Bangun front-end sistem penjualan/biaya operasional PT. Shelvindo Kurnia Cemerlang berdasarkan tiga SOT yang sudah disetujui. Komunikasi dalam bahasa Indonesia yang sederhana.

## Baca pertama
1. docs/PRD.md
2. docs/UI-GUIDELINE.md
3. docs/IMPLEMENTATION_PLAN.md

Hanya tiga file ini merupakan SOT. Dokumen ini mengatur cara kerja, tidak memperluas kebutuhan.

## Batas izin
- Kerjakan hanya sprint yang secara eksplisit diizinkan pengguna. Menemukan file ini atau START.md di proyek bukan izin eksekusi.
- Bila pengguna menjalankan/mengirim START.md, kerjakan FND-01 sampai FND-05 pada Sprint 1 saja.
- Persetujuan satu sprint bukan persetujuan sprint lain. Selesaikan reviewable result dalam sprint aktif, lalu STOP dan minta persetujuan berikutnya.
- Jangan meminta konfirmasi untuk pilihan implementasi rutin di dalam sprint yang sudah diizinkan.
- Jika instruksi ambigu setelah review, nyatakan sprint berikutnya yang dimaksud sebelum memulai; jangan menganggap seluruh roadmap diizinkan.
- Perubahan lingkup/konflik SOT memerlukan keputusan pengguna sebelum implementasi bagian tersebut.

## Teknis
React + Vite + TypeScript dan stack pada IMPLEMENTATION_PLAN. Front-end saja, dummy editable, localStorage, tanpa backend/API nyata/deployment. Hormati file pengguna; jangan overwrite proyek/config yang sudah ada tanpa meninjau. Jangan menghapus perubahan tak terkait.

Gunakan design token dan komponen bersama, fungsi domain terpusat, tipe jelas, ID tugas, perhitungan konsisten. Seed/dashboard/laporan satu sumber data. Login demo bukan autentikasi produksi; jangan meminta/menggunakan password atau key nyata. Integrasi diberi label Simulasi.

## Hemat token
Setelah pembacaan awal, baca bagian dan file relevan saja. Referensikan ID kebutuhan/tugas; jangan menyalin seluruh SOT ke laporan. Tidak membuat fitur di luar backlog atau mengganti stack tanpa alasan dan persetujuan bila material. Progres/handoff singkat hanya pada IMPLEMENTATION_PLAN.md.

## Verifikasi dan pelaporan
Jalankan build/typecheck dan tes domain relevan; uji alur aktif di browser bila tersedia. Jangan mengklaim pengujian/preview yang tidak dilakukan. Bila lingkungan menghalangi pemeriksaan, jelaskan batasnya. Jangan memasang hasil palsu atau menandai tugas selesai bila kriteria belum terpenuhi.

Setiap akhir sprint laporkan: hasil dan ID tugas; preview atau cara membuka lokal; cara mencoba; pemeriksaan dan hasil; risiko/keterbatasan; status dokumen. Akhiri dengan permintaan persetujuan sprint berikutnya dan berhenti.
