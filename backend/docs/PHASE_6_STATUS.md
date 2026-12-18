# Backend Phase 6 — Kas/Bank, Pembayaran Pemasok & Biaya

Status: implementasi selesai dan mock-tested; menunggu review phase gate. MySQL nyata belum dikonfirmasi atau diuji.

## Checklist

- [x] Daftar/detail/buat/perbarui akun kas/bank; saldo dihitung dari opening balance ditambah ledger. Opening balance immutable setelah pembuatan.
- [x] Mutasi kas manual terparameterisasi; akun harus aktif, nominal Rupiah bulat positif, dan saldo tidak boleh negatif.
- [x] Transfer mengunci kedua akun terurut, membuat transfer-out/in dengan pair ID yang sama dan atomik; total gabungan net-zero.
- [x] Pembayaran hanya untuk pembelian confirmed, tidak melebihi sisa utang atau saldo akun; purchase payment dan cash outflow ditulis atomik.
- [x] Kategori biaya; expense draft/edit/post/cancel. Draft tidak memengaruhi ledger; post menulis satu outflow; pembatalan posted membuat reversal inflow atomik.
- [x] Role read Admin Utama/Staf Keuangan/Pimpinan; mutasi Admin Utama/Staf Keuangan.
- [x] Tes mock untuk validasi, saldo/payable, pasangan transfer, workflow biaya, SQL parameter binding, role routes dan rollback.

## Verification and limitations

- `npm test`: 57/57 lulus.
- `node --check` untuk semua JavaScript di `src/`, `scripts/`, dan `tests/`: lulus.
- Tidak ada database dibuat, migrasi atau seed dijalankan; tidak ada query yang diklaim berhasil di MySQL nyata.
- Perlu verifikasi MySQL 8 setelah instance dan database existing dikonfirmasi, mencakup SQL compatibility, FK/check, transaction locks/isolation, concurrent balance/payable checks dan DECIMAL/date mapping.
- Phase 5 tertunda: reversal pembayaran penjualan belum ditentukan dalam schema/API; pembatalan sale yang sudah dibayar tetap ditolak. PDF invoice dan surat jalan belum tersedia; dokumen saat ini JSON.

## Phase gate

Phase 6 selesai untuk review. Jangan mulai Phase 7 sebelum persetujuan pengguna.
