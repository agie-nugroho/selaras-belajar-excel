/*
 * Contoh rumus bergerak di dalam materi: rumus diketik, sel yang dipakai
 * diwarnai, lalu hasilnya dihitung oleh mesin rumus.
 * Ditaruh di isi pelajaran (lessons.js) dengan <div data-demo="nomor"></div>;
 * nomor = urutan di daftar pelajaran itu, mulai dari 0.
 * Teks di antara `backtick` ditampilkan sebagai kode.
 */
(function (global) {
  'use strict';

  const XL = global.XL;
  const d = XL.dateSerial;
  const H = (v) => ({ v, s: 'h' });
  const rp = (v) => ({ v, f: '#,##0' });
  const dt = (v) => ({ v: d(v), f: 'dd/mm/yyyy' });
  const pct = (v) => ({ v, f: '0%' });

  const D = {};

  /* ============================== PEMULA ============================== */

  D['kenalan-excel'] = [
    { title: 'Excel menghitung untukmu', data: [[H('Barang'), H('Harga'), H('Jumlah'), H('Total')], ['Kopi', rp(15000), 2], ['Teh', rp(8000), 3]], cell: 'D2', formula: '=B2*C2', fmt: '#,##0', caption: 'Harga kopi ada di `B2`, jumlahnya di `C2`. Tanda `*` berarti kali. Di lembar ini 30,000 dibaca tiga puluh ribu.' },
  ];

  D['antarmuka'] = [
    { title: 'Alamat sel: huruf kolom, lalu nomor baris', data: [[H('Nama'), H('Kota'), H('Skor KPI')], ['Rina', 'Bandung', 88], ['Dimas', 'Jakarta', 74], ['Sari', 'Medan', 91]], cell: 'E2', formula: '=C3', caption: 'Skor Dimas ada di kolom C baris 3, jadi alamatnya `C3`. Rumus `=C3` menampilkan isi sel itu.' },
    { title: 'Range dipakai di dalam fungsi', data: [[H('Nama'), H('Kota'), H('Skor KPI')], ['Rina', 'Bandung', 88], ['Dimas', 'Jakarta', 74], ['Sari', 'Medan', 91]], cell: 'E2', formula: '=SUM(C2:C4)', caption: 'Satu range `C2:C4` mewakili tiga sel sekaligus. Inilah alasan range penting dipahami sejak awal.' },
  ];

  D['input-data'] = [
    { title: 'Menambah hari ke sebuah tanggal', data: [[H('Tugas'), H('Mulai'), H('Tenggat')], ['Laporan', dt('2024-04-04')], ['Presentasi', dt('2024-04-12')]], cell: 'C2', formula: '=B2+7', caption: 'Karena tanggal adalah angka, `+7` berarti tujuh hari kemudian.' },
    { title: 'Mengubah teks-angka kembali menjadi angka', data: [[H('Impor'), H('Angka')], ['125'], ['80']], cell: 'B2', formula: '=VALUE(A2)', caption: '`VALUE` mengubah teks yang berisi angka menjadi angka sungguhan, sehingga bisa dijumlah.' },
  ];

  D['rumus-dasar'] = [
    { title: 'Kurung menentukan hasil', data: [[H('Produk'), H('Harga'), H('Diskon'), H('Bayar')], ['Kopi', rp(85000), pct(0.1)], ['Teh', rp(45000), pct(0.2)]], cell: 'D2', formula: '=B2*(1-C2)', fmt: '#,##0', caption: 'Tanpa kurung, `=B2*1-C2` menghitung `B2*1` dulu lalu dikurangi 0,1. Kurung memastikan diskon dihitung dari harga.' },
    { title: 'Rujuk sel, jangan ketik angkanya', data: [[H('Produk'), H('Harga'), H('Qty'), H('Total')], ['Kopi', rp(85000), 12], ['Teh', rp(45000), 20], ['Cokelat', rp(60000), 15]], cell: 'D2', formula: '=B2*C2', fmt: '#,##0', caption: 'Kalau harga di B2 berubah, total ikut berubah. Angka yang diketik langsung di rumus tidak bisa begitu.' },
    { title: 'Perbandingan menghasilkan TRUE atau FALSE', data: [[H('Produk'), H('Stok'), H('Minimum'), H('Aman?')], ['Kopi', 12, 20], ['Teh', 45, 20]], cell: 'D2', formula: '=B2>=C2', caption: 'Stok Kopi 12 kurang dari 20, jadi hasilnya FALSE. Hasil seperti ini nanti dipakai di dalam `IF`.' },
  ];

  D['referensi-sel'] = [
    { title: 'Relatif: alamat ikut bergeser', data: [[H('Produk'), H('Harga'), H('Qty'), H('Total')], ['Kopi', rp(85000), 12], ['Teh', rp(45000), 20], ['Cokelat', rp(60000), 15]], cell: 'D2', formula: '=B2*C2', fmt: '#,##0', caption: 'Disalin ke D3, rumus otomatis menjadi `=B3*C3`. Itulah yang kita mau untuk perhitungan per baris.' },
    { title: 'Absolut: mengunci sel kurs', data: [[H('Kurs USD'), rp(15800)], [], [H('Produk'), H('USD'), H('IDR')], ['Lisensi', 49], ['Kursus', 120]], cell: 'C4', formula: '=B4*$B$1', fmt: '#,##0', caption: '`B4` boleh bergeser ke B5, B6…, tapi `$B$1` selalu menunjuk sel kurs.' },
    { title: 'Campuran: satu rumus untuk seluruh tabel perkalian', data: [[null, H(1), H(2), H(3)], [H(1)], [H(2)], [H(3)]], cell: 'B2', formula: '=$A2*B$1', caption: '`$A` mengunci kolom angka di kiri, `$1` mengunci baris angka di atas. Disalin ke kanan dan ke bawah, rumus tetap mengambil pasangan yang benar.' },
  ];

  D['fungsi-dasar'] = [
    { title: 'Menjumlahkan satu kolom', data: [[H('Karyawan'), H('Skor')], ['Andi', 78], ['Bela', 92], ['Citra', 85], ['Dodi', 64], ['Eka', 75]], cell: 'B7', formula: '=SUM(B2:B6)', caption: 'Satu range menggantikan `=B2+B3+B4+B5+B6`.' },
    { title: 'Rata-rata', data: [[H('Karyawan'), H('Skor')], ['Andi', 78], ['Bela', 92], ['Citra', 85], ['Dodi', 64], ['Eka', 75]], cell: 'B7', formula: '=AVERAGE(B2:B6)', caption: 'Jumlah dibagi banyak data: 394 / 5. Ganti `AVERAGE` dengan `MIN` atau `MAX` untuk nilai terendah atau tertinggi.' },
    { title: 'Kosong tidak sama dengan nol', data: [[H('Karyawan'), H('Skor')], ['Andi', 78], ['Bela'], ['Citra', 85], ['Dodi', 0]], cell: 'D2', formula: '=AVERAGE(B2:B5)', fmt: '0.00', caption: 'Skor Bela kosong dan dilewati, skor Dodi 0 tetap dihitung: (78+85+0) / 3. Isi 0 hanya jika memang nol, bukan untuk data yang belum ada.' },
    { title: 'COUNT atau COUNTA?', data: [[H('Karyawan'), H('Skor')], ['Andi', 78], ['Bela', 'Cuti'], ['Citra', 85], ['Dodi']], cell: 'D2', formula: '=COUNT(B2:B5)', caption: '`COUNT` hanya menghitung angka, jadi hasilnya 2. `COUNTA(B2:B5)` menghasilkan 3 karena "Cuti" juga terisi.' },
  ];

  D['format-sel'] = [
    { title: 'Bukti: angka yang dibulatkan tampilannya', data: [[H('Item'), H('Nilai')], ['A', { v: 1.4, f: '0' }], ['B', { v: 1.4, f: '0' }], ['C', { v: 1.4, f: '0' }]], cell: 'B5', formula: '=SUM(B2:B4)', caption: 'Setiap sel tampil 1, tapi isinya 1,4. Totalnya 4,2, jadi tidak sama dengan 1+1+1 yang terlihat. Pakai `ROUND` bila nilainya memang perlu dibulatkan.' },
    { title: 'ROUND mengubah nilai, bukan hanya tampilan', data: [[H('Asli'), H('Dibulatkan')], [1234.567], [89.995]], cell: 'B2', formula: '=ROUND(A2,2)', caption: 'Angka 2 berarti dua angka di belakang koma. `ROUND(A2,-3)` membulatkan ke ribuan.' },
    { title: 'Memformat lewat rumus dengan TEXT', data: [[H('Kode'), H('Tampil')], [42], [7]], cell: 'B2', formula: '=TEXT(A2,"0000")', caption: '`TEXT` menghasilkan teks dengan format tertentu. Cocok untuk kode yang harus empat digit. Hasilnya teks, jadi tidak untuk dihitung lagi.' },
  ];

  D['urut-filter'] = [
    { title: 'Total ikut filter', data: [[H('Kota'), H('Penjualan')], ['Jakarta', rp(1020000)], ['Bandung', rp(900000)], ['Surabaya', rp(680000)], ['Jakarta', rp(900000)]], cell: 'B6', formula: '=SUBTOTAL(9,B2:B5)', fmt: '#,##0', caption: 'Angka 9 berarti SUM. Bedanya, `SUBTOTAL` mengabaikan baris yang disembunyikan filter.' },
  ];

  /* ============================= MENENGAH ============================= */

  D['logika-if'] = [
    { title: 'Target tercapai atau belum', data: [[H('Karyawan'), H('Skor'), H('Status')], ['Andi', 82], ['Bela', 68], ['Citra', 75]], cell: 'C2', formula: '=IF(B2>=75,"Tercapai","Belum")', caption: 'Teks hasil harus diapit tanda kutip. Angka hasil tidak perlu kutip.' },
    { title: 'Hasil IF bisa berupa perhitungan', data: [[H('Sales'), H('Penjualan'), H('Bonus')], ['Rina', rp(12000000)], ['Dimas', rp(8000000)]], cell: 'C2', formula: '=IF(B2>=10000000,B2*5%,0)', fmt: '#,##0', caption: 'Bonus 5% hanya untuk penjualan minimal 10 juta. Yang tidak memenuhi mendapat 0.' },
    { title: 'AND: semua syarat harus benar', data: [[H('Kandidat'), H('Tes tulis'), H('Praktik'), H('Lolos')], ['Andi', 82, 90], ['Bela', 88, 70], ['Citra', 75, 76]], cell: 'D2', formula: '=IF(AND(B2>=75,C2>=75),"Ya","Tidak")', caption: 'Bela gagal karena praktiknya 70, walaupun teorinya tinggi.' },
    { title: 'OR: cukup salah satu benar', data: [[H('Pelanggan'), H('Member'), H('Belanja'), H('Diskon')], ['Rina', 'Ya', rp(150000)], ['Dimas', 'Tidak', rp(600000)], ['Sari', 'Tidak', rp(200000)]], cell: 'D2', formula: '=IF(OR(B2="Ya",C2>=500000),"Dapat","Tidak")', caption: 'Rina dapat karena member, Dimas dapat karena belanja di atas 500 ribu. Sari tidak memenuhi keduanya.' },
    { title: 'IFS untuk banyak tingkat', data: [[H('Karyawan'), H('Skor'), H('Kategori')], ['Andi', 91], ['Bela', 78], ['Citra', 62]], cell: 'C2', formula: '=IFS(B2>=85,"A",B2>=70,"B",TRUE,"C")', caption: 'Syarat diperiksa berurutan dari kiri. `TRUE` di akhir menangkap semua sisanya.' },
  ];

  D['fungsi-kondisional'] = [
    { title: 'COUNTIF: berapa transaksi di Jakarta?', data: [[H('Kota'), H('Penjualan')], ['Jakarta', rp(1020000)], ['Bandung', rp(900000)], ['Jakarta', rp(1125000)], ['Surabaya', rp(680000)]], cell: 'D2', formula: '=COUNTIF(A2:A5,"Jakarta")', caption: 'Tulis kolom yang diperiksa, lalu syaratnya.' },
    { title: 'SUMIF: total penjualan Jakarta', data: [[H('Kota'), H('Penjualan')], ['Jakarta', rp(1020000)], ['Bandung', rp(900000)], ['Jakarta', rp(1125000)], ['Surabaya', rp(680000)]], cell: 'D2', formula: '=SUMIF(A2:A5,"Jakarta",B2:B5)', fmt: '#,##0', caption: 'Kolom yang diperiksa, syaratnya, lalu kolom yang dijumlahkan.' },
    { title: 'SUMIFS: dua syarat sekaligus', data: [[H('Kota'), H('Produk'), H('Penjualan')], ['Jakarta', 'Kopi', rp(1020000)], ['Bandung', 'Kopi', rp(900000)], ['Jakarta', 'Teh', rp(450000)], ['Jakarta', 'Kopi', rp(760000)]], cell: 'E2', formula: '=SUMIFS(C2:C5,A2:A5,"Jakarta",B2:B5,"Kopi")', fmt: '#,##0', caption: 'Hanya baris yang memenuhi kedua syarat: Jakarta dan Kopi.' },
    { title: 'COUNTIFS dengan rentang angka', data: [[H('Karyawan'), H('Skor')], ['Andi', 82], ['Bela', 68], ['Citra', 75], ['Dodi', 91]], cell: 'D2', formula: '=COUNTIFS(B2:B5,">=70",B2:B5,"<85")', caption: 'Range yang sama boleh dipakai dua kali untuk membuat batas bawah dan batas atas.' },
    { title: 'Syarat diambil dari sel', data: [[H('Karyawan'), H('Skor'), null, H('Batas'), 80], ['Andi', 82], ['Bela', 68], ['Citra', 75], ['Dodi', 91]], cell: 'E2', formula: '=COUNTIF(B2:B5,">="&E1)', caption: 'Operator ditulis dalam kutip, lalu disambung dengan `&` ke sel. Ganti E1, hasilnya ikut berubah.' },
    { title: 'MAXIFS: penjualan terbesar di Jakarta', data: [[H('Kota'), H('Penjualan')], ['Jakarta', rp(1020000)], ['Bandung', rp(900000)], ['Jakarta', rp(1125000)], ['Surabaya', rp(680000)]], cell: 'D2', formula: '=MAXIFS(B2:B5,A2:A5,"Jakarta")', fmt: '#,##0', caption: 'Susunannya sama dengan SUMIFS: kolom yang dihitung ditulis paling depan.' },
  ];

  D['fungsi-teks'] = [
    { title: 'Merapikan spasi dan huruf', data: [[H('Nama mentah'), H('Bersih')], ['  budi   santoso '], ['SITI rahma']], cell: 'B2', formula: '=PROPER(TRIM(A2))', caption: '`TRIM` membuang spasi berlebih, `PROPER` membuat huruf awal setiap kata kapital.' },
    { title: 'Mengganti karakter dengan SUBSTITUTE', data: [[H('No. HP'), H('Rapi')], ['0812-3456-7890'], ['0857-1111-2222']], cell: 'B2', formula: '=SUBSTITUTE(A2,"-","")', caption: 'Semua tanda strip diganti teks kosong, jadi tanda strip terhapus.' },
    { title: 'Memotong dari kiri', data: [[H('Kode'), H('Kota')], ['JKT-0142'], ['BDG-0087']], cell: 'B2', formula: '=LEFT(A2,3)', caption: 'Ambil 3 karakter pertama. `RIGHT(A2,4)` mengambil 4 karakter terakhir.' },
    { title: 'Memotong dari tengah', data: [[H('Kode'), H('Nomor')], ['JKT-0142'], ['BDG-0087']], cell: 'B2', formula: '=MID(A2,5,4)', caption: 'Mulai dari karakter ke-5, ambil 4 karakter. Tanda strip ada di posisi ke-4.' },
    { title: 'Panjang tidak tetap? Cari posisinya', data: [[H('Nama'), H('Depan')], ['Budi Santoso'], ['Rahmawati Putri']], cell: 'B2', formula: '=LEFT(A2,FIND(" ",A2)-1)', caption: '`FIND` mencari posisi spasi, lalu `LEFT` mengambil semua karakter sebelumnya. `LEN` menghitung panjang teks.' },
    { title: 'Menyambung dengan &', data: [[H('Depan'), H('Belakang'), H('Lengkap')], ['Budi', 'Santoso'], ['Siti', 'Rahma']], cell: 'C2', formula: '=A2&" "&B2', caption: 'Operator `&` menyambung teks. Spasi ditulis sebagai `" "`.' },
    { title: 'Menyambung banyak sel dengan TEXTJOIN', data: [[H('Peserta')], ['Rina'], ['Dimas'], [], ['Sari']], cell: 'C2', formula: '=TEXTJOIN(", ",TRUE,A2:A5)', caption: 'Argumen pertama pemisahnya. `TRUE` berarti sel kosong dilewati.' },
  ];

  D['tanggal-waktu'] = [
    { title: 'Membuat tanggal dari angka', data: [[H('Tahun'), H('Bulan'), H('Hari'), H('Tanggal')], [2024, 3, 5], [2024, 12, 31]], cell: 'D2', formula: '=DATE(A2,B2,C2)', caption: '`DATE` menyusun tanggal dari tiga angka. Cocok untuk data yang tahun, bulan, dan harinya terpisah.' },
    { title: 'Memecah tanggal', data: [[H('Tanggal'), H('Bulan')], [dt('2024-03-05')], [dt('2024-11-20')]], cell: 'B2', formula: '=MONTH(A2)', caption: '`YEAR`, `MONTH`, dan `DAY` mengambil bagian tanggal. Hasilnya angka biasa.' },
    { title: 'Selisih hari', data: [[H('Proyek'), H('Mulai'), H('Selesai'), H('Durasi')], ['Desain', dt('2024-03-04'), dt('2024-04-07')], ['Uji coba', dt('2024-04-08'), dt('2024-05-06')]], cell: 'D2', formula: '=C2-B2', caption: 'Mengurangi dua tanggal menghasilkan jumlah hari.' },
    { title: 'Umur dalam tahun penuh', data: [[H('Nama'), H('Lahir'), H('Per tanggal'), H('Umur')], ['Rina', dt('2001-08-17'), dt('2024-06-30')], ['Dimas', dt('1999-01-02'), dt('2024-06-30')]], cell: 'D2', formula: '=DATEDIF(B2,C2,"Y")', caption: '`"Y"` tahun penuh, `"M"` bulan penuh, `"D"` hari. Rina belum berulang tahun di bulan Agustus, jadi umurnya 22.' },
    { title: 'Hari kerja di antara dua tanggal', data: [[H('Mulai'), H('Selesai'), H('Hari kerja')], [dt('2024-07-01'), dt('2024-07-31')]], cell: 'C2', formula: '=NETWORKDAYS(A2,B2)', caption: 'Sabtu dan Minggu tidak dihitung. Argumen ketiga bisa diisi range tanggal libur nasional.' },
    { title: 'Akhir bulan', data: [[H('Tanggal faktur'), H('Akhir bulan')], [dt('2024-02-10')], [dt('2024-03-21')]], cell: 'B2', formula: '=EOMONTH(A2,0)', caption: 'Angka 0 berarti bulan yang sama. Angka 1 berarti akhir bulan berikutnya. Tahun kabisat ikut diperhitungkan.' },
    { title: 'Jatuh tempo beberapa bulan lagi', data: [[H('Mulai kontrak'), H('Berakhir')], [dt('2024-01-31')], [dt('2024-05-15')]], cell: 'B2', formula: '=EDATE(A2,3)', caption: '`EDATE` menggeser tanggal tepat 3 bulan. 31 Januari menjadi 30 April karena April hanya 30 hari.' },
  ];

  D['vlookup'] = [
    { title: 'Mencari harga produk', data: [[H('Produk'), H('Harga'), null, H('Cari'), H('Harga')], ['Kopi', rp(85000), null, 'Teh'], ['Teh', rp(45000)], ['Cokelat', rp(60000)]], cell: 'E2', formula: '=VLOOKUP(D2,A2:B4,2,FALSE)', fmt: '#,##0', caption: 'Teh dicari di kolom pertama tabel, lalu Excel mengambil kolom ke-2 dari baris itu.' },
    { title: 'Mencari rentang skor dengan TRUE', data: [[H('Batas'), H('Kategori'), null, H('Skor'), H('Kategori')], [0, 'D', null, 78], [60, 'C'], [70, 'B'], [85, 'A']], cell: 'E2', formula: '=VLOOKUP(D2,A2:B5,2,TRUE)', caption: '78 tidak ada di tabel, jadi Excel mengambil batas terbesar yang tidak melebihi 78, yaitu 70. Kolom batas wajib urut naik.' },
    { title: 'Pesan rapi saat tidak ketemu', data: [[H('Produk'), H('Harga'), null, H('Cari'), H('Harga')], ['Kopi', rp(85000), null, 'Susu'], ['Teh', rp(45000)], ['Cokelat', rp(60000)]], cell: 'E2', formula: '=IFNA(VLOOKUP(D2,A2:B4,2,FALSE),"Tidak ada")', caption: 'Susu tidak ada di tabel. `IFNA` mengganti #N/A dengan pesan yang lebih jelas.' },
  ];

  D['cf-validasi'] = [
    { title: 'Seluruh baris dengan rumus', data: [[H('Produk'), H('Stok'), H('Min'), H('Sorot?')], ['Kopi', 12, 20], ['Teh', 45, 20], ['Gula', 8, 10]], cell: 'D2', formula: '=B2<C2', caption: 'Rumus yang menghasilkan TRUE akan diberi warna. Uji dulu rumusnya di sel seperti ini sebelum dipindah ke aturan.' },
    { title: 'Validasi Custom: menolak kode ganda', data: [[H('Kode'), H('Boleh?')], ['K-01'], ['K-02'], ['K-01']], cell: 'B4', formula: '=COUNTIF($A$2:$A$4,A4)=1', caption: 'Rumus ini dipasang di Data Validation → Custom. K-01 kedua menghasilkan FALSE, jadi isiannya ditolak.' },
  ];

  /* =============================== MAHIR =============================== */

  D['index-match'] = [
    { title: 'MATCH: di posisi ke berapa?', data: [[H('Nama'), H('Divisi')], ['Rina', 'Keuangan'], ['Dimas', 'IT'], ['Sari', 'Pemasaran']], cell: 'D2', formula: '=MATCH("Sari",A2:A4,0)', caption: 'Sari ada di urutan ke-3. Angka 0 berarti harus sama persis.' },
    { title: 'INDEX: ambil isi posisi tertentu', data: [[H('Nama'), H('Divisi')], ['Rina', 'Keuangan'], ['Dimas', 'IT'], ['Sari', 'Pemasaran']], cell: 'D2', formula: '=INDEX(B2:B4,3)', caption: 'Ambil isi urutan ke-3 dari B2 sampai B4.' },
    { title: 'Digabung: mengambil ke kiri pun bisa', data: [[H('Nama'), H('ID'), null, H('Cari ID'), H('Nama')], ['Rina', 'K-01', null, 'K-03'], ['Dimas', 'K-02'], ['Sari', 'K-03']], cell: 'E2', formula: '=INDEX(A2:A4,MATCH(D2,B2:B4,0))', caption: 'MATCH mencari posisi ID, INDEX mengambil nama di posisi itu, walaupun kolom nama ada di kiri.' },
    { title: 'Baris dan kolom sekaligus', data: [[H('Kota'), H('Jan'), H('Feb'), H('Mar')], ['Jakarta', 120, 135, 150], ['Bandung', 90, 95, 110], ['Medan', 70, 82, 88], [], [H('Kota'), 'Bandung'], [H('Bulan'), 'Feb']], cell: 'B8', formula: '=INDEX(B2:D4,MATCH(B6,A2:A4,0),MATCH(B7,B1:D1,0))', caption: 'MATCH pertama mencari baris Bandung, MATCH kedua mencari kolom Feb. INDEX mengambil titik pertemuannya.' },
  ];

  D['xlookup'] = [
    { title: 'Mencari ke kiri tanpa trik', data: [[H('Nama'), H('ID'), null, H('Cari'), H('Nama')], ['Rina', 'K-01', null, 'K-02'], ['Dimas', 'K-02'], ['Sari', 'K-03']], cell: 'E2', formula: '=XLOOKUP(D2,B2:B4,A2:A4)', caption: 'Kolom hasil (A) ada di kiri kolom cari (B). VLOOKUP tidak bisa, XLOOKUP bisa.' },
    { title: 'Kalau tidak ketemu', data: [[H('ID'), H('Nama'), null, H('Cari'), H('Hasil')], ['K-01', 'Rina', null, 'K-09'], ['K-02', 'Dimas'], ['K-03', 'Sari']], cell: 'E2', formula: '=XLOOKUP(D2,A2:A4,B2:B4,"Tidak ditemukan")', caption: 'K-09 tidak ada di tabel, jadi yang tampil adalah pesan buatanmu, bukan #N/A.' },
    { title: 'Mencari rentang skor', data: [[H('Batas'), H('Kategori'), null, H('Skor'), H('Kategori')], [0, 'D', null, 78], [60, 'C'], [70, 'B'], [85, 'A']], cell: 'E2', formula: '=XLOOKUP(D2,A2:A5,B2:B5,"",-1)', caption: '78 tidak ada, jadi diambil batas yang lebih kecil terdekat: 70 → B.' },
    { title: 'Mencari yang terakhir', data: [[H('Tanggal'), H('Pelanggan'), H('Status')], [dt('2024-05-02'), 'Rina', 'Baru'], [dt('2024-05-09'), 'Dimas', 'Baru'], [dt('2024-05-20'), 'Rina', 'Ulang'], [], [H('Cari'), 'Rina']], cell: 'B7', formula: '=XLOOKUP(B6,B2:B4,C2:C4,,0,-1)', caption: 'Angka `-1` di bagian terakhir berarti mencari dari bawah, jadi yang diambil transaksi terbaru Rina.' },
    { title: 'Beberapa kolom sekaligus', data: [[H('ID'), H('Nama'), H('Divisi'), null, H('Cari')], ['K-01', 'Rina', 'Keuangan', null, 'K-03'], ['K-02', 'Dimas', 'IT'], ['K-03', 'Sari', 'Pemasaran']], cell: 'F2', formula: '=XLOOKUP(E2,A2:A4,B2:C4)', caption: 'Kolom hasil B2:C4 berisi dua kolom, jadi hasilnya tumpah ke dua sel: nama dan divisi.' },
  ];

  D['dynamic-array'] = [
    { title: 'UNIQUE: daftar tanpa duplikat', data: [[H('Kota')], ['Jakarta'], ['Bandung'], ['Jakarta'], ['Surabaya'], ['Bandung']], cell: 'C2', formula: '=UNIQUE(A2:A6)', caption: 'Rumusnya hanya ditulis di C2. Sel di bawahnya terisi sendiri, dan ikut berubah kalau datanya berubah.' },
    { title: 'FILTER: baris yang memenuhi syarat', data: [[H('Produk'), H('Unit')], ['Kopi', 12], ['Teh', 25], ['Cokelat', 8], ['Gula', 30]], cell: 'D2', formula: '=FILTER(A2:B5,B2:B5>=12)', caption: 'Semua baris dengan unit minimal 12, lengkap dua kolom.' },
    { title: 'FILTER dengan dua syarat', data: [[H('Produk'), H('Kota'), H('Unit')], ['Kopi', 'Jakarta', 12], ['Teh', 'Bandung', 25], ['Cokelat', 'Jakarta', 8], ['Gula', 'Jakarta', 30]], cell: 'E2', formula: '=FILTER(A2:A5,(B2:B5="Jakarta")*(C2:C5>=10),"Tidak ada")', caption: '`*` berarti DAN, `+` berarti ATAU. Pesan di bagian ketiga muncul kalau tidak ada baris yang cocok.' },
    { title: 'SORT: mengurutkan dengan rumus', data: [[H('Nilai')], [78], [92], [64], [85]], cell: 'C2', formula: '=SORT(A2:A5,1,-1)', caption: 'Urutkan berdasarkan kolom ke-1. Angka -1 berarti dari besar ke kecil.' },
    { title: 'SORTBY: urutkan berdasarkan kolom lain', data: [[H('Nama'), H('Nilai')], ['Andi', 78], ['Bela', 92], ['Citra', 64], ['Dodi', 85]], cell: 'D2', formula: '=SORTBY(A2:A5,B2:B5,-1)', caption: 'Yang ditampilkan nama, tapi urutannya mengikuti nilai. Kolom nilai tidak perlu ikut tampil.' },
    { title: 'SEQUENCE: deret angka', data: [[H('No')]], cell: 'A2', formula: '=SEQUENCE(5)', caption: '`SEQUENCE(baris, kolom, mulai, langkah)`. `SEQUENCE(5)` menghasilkan 1 sampai 5.' },
    { title: 'Rumus bisa ditumpuk', data: [[H('Kota')], ['Medan'], ['Bandung'], ['Medan'], ['Jakarta'], ['Bandung']], cell: 'C2', formula: '=SORT(UNIQUE(A2:A6))', caption: 'Ambil yang unik, lalu urutkan. Cocok untuk membuat daftar kategori otomatis.' },
  ];

  D['sumproduct'] = [
    { title: 'Kali per baris lalu jumlah', data: [[H('Produk'), H('Qty'), H('Harga')], ['Kopi', 12, rp(85000)], ['Teh', 20, rp(45000)], ['Cokelat', 15, rp(60000)]], cell: 'C5', formula: '=SUMPRODUCT(B2:B4,C2:C4)', fmt: '#,##0', caption: '12 × 85,000 + 20 × 45,000 + 15 × 60,000, dalam satu sel tanpa kolom bantu.' },
    { title: 'Rata-rata berbobot', data: [[H('Komponen'), H('Skor'), H('Bobot')], ['Kehadiran', 80, pct(0.3)], ['Penilaian atasan', 75, pct(0.3)], ['Target', 90, pct(0.4)]], cell: 'C5', formula: '=SUMPRODUCT(B2:B4,C2:C4)', caption: 'Setiap skor dikalikan bobotnya, lalu dijumlah. Bobot totalnya 100%.' },
    { title: 'Bobot yang totalnya bukan 100%', data: [[H('Supplier'), H('Rating'), H('Order')], ['CV Maju', 3.5, 4], ['PT Sinar', 4, 3], ['UD Jaya', 3, 2]], cell: 'C5', formula: '=SUMPRODUCT(B2:B4,C2:C4)/SUM(C2:C4)', fmt: '0.00', caption: 'Rating rata-rata supplier ditimbang jumlah order: rating × order dijumlah, lalu dibagi total order.' },
    { title: 'Menjumlahkan dengan syarat', data: [[H('Kota'), H('Unit')], ['Jakarta', 12], ['Bandung', 20], ['Jakarta', 25], ['Surabaya', 8]], cell: 'D2', formula: '=SUMPRODUCT((A2:A5="Jakarta")*B2:B5)', caption: 'Baris Jakarta dikali 1, baris lain dikali 0. Jadi hanya Jakarta yang terjumlah.' },
    { title: 'Syarat rumit: ATAU dan bagian teks', data: [[H('Kode'), H('Kota'), H('Unit')], ['JKT-01', 'Jakarta', 12], ['BDG-02', 'Bandung', 20], ['JKT-03', 'Jakarta', 25], ['SBY-04', 'Surabaya', 8]], cell: 'E2', formula: '=SUMPRODUCT(((B2:B5="Bandung")+(B2:B5="Surabaya"))*C2:C5)', caption: '`+` berarti ATAU. Syarat yang SUMIFS tidak bisa langsung, misalnya `LEFT(A2:A5,3)="JKT"`, juga bisa ditulis begini.' },
  ];

  D['error-handling'] = [
    { title: 'Contoh #VALUE!', data: [[H('Qty'), H('Harga'), H('Total')], [12, rp(85000)], ['dua', rp(45000)]], cell: 'C3', formula: '=A3*B3', caption: '"dua" adalah teks. Perbaiki datanya menjadi angka 2, jangan disembunyikan.' },
    { title: 'IFERROR: ganti error dengan nilai lain', data: [[H('Target'), H('Realisasi'), H('Capaian')], [100, 120], [0, 50], [80, 75]], cell: 'C3', formula: '=IFERROR(B3/A3,"-")', caption: 'Target 0 membuat pembagian error. IFERROR menggantinya dengan tanda strip.' },
    { title: 'IFNA untuk lookup', data: [[H('ID'), H('Nama'), null, H('Cari'), H('Hasil')], ['K-01', 'Rina', null, 'K-07'], ['K-02', 'Dimas']], cell: 'E2', formula: '=IFNA(VLOOKUP(D2,A2:B3,2,FALSE),"Tidak ada")', caption: 'Hanya #N/A yang diganti. Error lain, misalnya #REF! karena tabel terhapus, tetap terlihat.' },
  ];

  D['pivottable'] = [
    { title: 'Yang dikerjakan PivotTable, versi rumus', data: [[H('Kota'), H('Penjualan')], ['Jakarta', rp(1020000)], ['Bandung', rp(900000)], ['Jakarta', rp(1125000)], ['Bandung', rp(680000)]], cell: 'D2', formula: '=SUMIF(A2:A5,"Jakarta",B2:B5)', fmt: '#,##0', caption: 'Pivot dengan Kota di Rows dan Penjualan di Values menghitung ini untuk setiap kota sekaligus.' },
  ];

  D['persen-pembulatan'] = [
    { title: 'Persen perubahan', data: [[H('Produk'), H('Februari'), H('Maret'), H('Perubahan')], ['Kopi', rp(8000000), rp(10000000)], ['Teh', rp(5000000), rp(4500000)]], cell: 'D2', formula: '=(C2-B2)/B2', fmt: '0%', caption: 'Selisih dibagi angka lama. Hasil negatif berarti turun.' },
    { title: 'Porsi dari total', data: [[H('Produk'), H('Penjualan'), H('Porsi')], ['Kopi', rp(10000000)], ['Teh', rp(4500000)], ['Cokelat', rp(4000000)], ['Roti', rp(2500000)]], cell: 'C2', formula: '=B2/SUM($B$2:$B$5)', fmt: '0%', caption: 'Kunci range total dengan `$` supaya tidak bergeser saat disalin ke bawah.' },
    { title: 'Diskon lalu PPN 11%', data: [[H('Barang'), H('Harga'), H('Diskon'), H('Harga akhir')], ['Sepatu', rp(349000), pct(0.15)]], cell: 'D2', formula: '=ROUND(B2*(1-C2)*(1+11%),-2)', fmt: '#,##0', caption: 'Harga × (1 − diskon) × (1 + PPN), lalu dibulatkan ke ratusan.' },
    { title: 'Berapa kardus yang dibutuhkan?', data: [[H('Pesanan'), H('Unit'), H('Isi/Kardus'), H('Kardus')], ['PO-101', 130, 24], ['PO-102', 48, 24]], cell: 'D2', formula: '=ROUNDUP(B2/C2,0)', caption: '130 ÷ 24 = 5,4. Kardus tidak boleh kurang, jadi bulatkan ke atas menjadi 6.' },
  ];

  D['ringkasan-statistik'] = [
    { title: 'Median nilai transaksi', data: [[H('ID'), H('Nilai')], ['T01', rp(45000)], ['T02', rp(128000)], ['T03', rp(76000)], ['T04', rp(52000)], ['T05', rp(210000)]], cell: 'D2', formula: '=MEDIAN(B2:B6)', fmt: '#,##0', caption: 'Setelah diurutkan, nilai tengahnya 76.000. Rata-ratanya 102.200 karena satu transaksi 210.000.' },
    { title: 'Tertinggi per kelompok', data: [[H('Cabang'), H('Nilai')], ['Bandung', rp(45000)], ['Jakarta', rp(128000)], ['Bandung', rp(210000)], ['Jakarta', rp(64000)]], cell: 'D2', formula: '=MAXIFS(B2:B5,A2:A5,"Bandung")', fmt: '#,##0', caption: 'Susunannya sama dengan SUMIFS. Kalau tidak ada yang cocok, hasilnya 0.' },
    { title: 'Ada berapa di setiap rentang?', data: [[H('Nilai'), null, H('Dari'), H('Sampai'), H('Jumlah')], [rp(45000), null, rp(0), rp(50000)], [rp(76000), null, rp(50000), rp(100000)], [rp(30000)], [rp(98000)], [rp(47000)]], cell: 'E2', formula: '=COUNTIFS($A$2:$A$6,">="&C2,$A$2:$A$6,"<"&D2)', caption: 'Batas bawah memakai `>=`, batas atas memakai `<`, supaya nilai di batas hanya masuk satu kelompok.' },
  ];

  D['membersihkan-data'] = [
    { title: 'Harga teks menjadi angka', data: [[H('Produk'), H('Harga (teks)'), H('Harga')], ['Kemeja', 'Rp 125.000'], ['Sabuk', 'Rp 1.250.000']], cell: 'C2', formula: '=VALUE(SUBSTITUTE(SUBSTITUTE(B2,"Rp ",""),".",""))', fmt: '#,##0', caption: 'Buang "Rp " dan titik ribuan, lalu ubah dengan VALUE.' },
    { title: 'Tanggal teks menjadi tanggal', data: [[H('ID'), H('Tanggal (teks)'), H('Tanggal')], ['F-01', '05/03/2026'], ['F-02', '28/02/2026']], cell: 'C2', formula: '=DATE(RIGHT(B2,4),MID(B2,4,2),LEFT(B2,2))', fmt: 'dd/mm/yyyy', caption: 'Susun ulang dari tahun, bulan, dan hari supaya tidak ada tebakan format.' },
    { title: 'Tandai data ganda', data: [[H('No Pesanan'), H('Cek')], ['ORD-1041'], ['ORD-1042'], ['ORD-1041'], ['ORD-1043']], cell: 'B2', formula: '=IF(COUNTIF($A$2:$A$5,A2)>1,"Ganda","Unik")', caption: 'Tandai dulu, periksa, baru hapus. Dua transaksi sama belum tentu salah input.' },
  ];

  D['jadwal-tenggat'] = [
    { title: 'Tenggat berdasarkan hari kerja', data: [[H('Tiket'), H('Masuk'), H('SLA'), H('Tenggat')], ['TK-301', dt('2026-03-27'), 3]], cell: 'D2', formula: '=WORKDAY(B2,C2)', fmt: 'dd/mm/yyyy', caption: 'Masuk Jumat, SLA 3 hari kerja. Sabtu dan Minggu dilewati, tenggatnya Rabu.' },
    { title: 'Dengan daftar libur', data: [[H('Masuk'), H('SLA'), H('Tenggat'), null, H('Libur')], [dt('2026-04-02'), 1, null, null, dt('2026-04-03')], [null, null, null, null, dt('2026-04-06')]], cell: 'C2', formula: '=WORKDAY(A2,B2,E2:E3)', fmt: 'dd/mm/yyyy', caption: 'Jumat dan Senin libur, jadi tiket hari Kamis baru jatuh tempo Selasa.' },
    { title: 'Keterlambatan tidak negatif', data: [[H('Faktur'), H('Jatuh tempo'), H('Telat'), null, H('Per tanggal')], ['INV-501', dt('2026-03-20'), null, null, dt('2026-03-31')], ['INV-503', dt('2026-04-15'), null, null, null]], cell: 'C2', formula: '=MAX(0,$E$2-B2)', caption: 'Tagihan yang belum jatuh tempo bernilai 0, bukan minus.' },
    { title: 'IFS untuk kategori', data: [[H('Faktur'), H('Telat'), H('Kategori')], ['INV-502', 49], ['INV-504', 93]], cell: 'C2', formula: '=IFS(B2=0,"Lancar",B2<=30,"1-30 hari",B2<=60,"31-60 hari",TRUE,">60 hari")', caption: 'Urutkan syarat dari yang terkecil. IFS berhenti di syarat pertama yang benar.' },
  ];

  D['peringkat-topn'] = [
    { title: 'Peringkat dengan COUNTIF', data: [[H('Sales'), H('Penjualan'), H('Peringkat')], ['Rina', rp(48500000)], ['Dimas', rp(52300000)], ['Bayu', rp(52300000)], ['Lala', rp(61000000)]], cell: 'C2', formula: '=COUNTIF($B$2:$B$5,">"&B2)+1', caption: 'Peringkat = jumlah nilai yang lebih tinggi + 1. Nilai seri mendapat peringkat sama.' },
    { title: 'Peringkat di dalam kelompok', data: [[H('Cabang'), H('Penjualan'), H('Peringkat')], ['Bandung', rp(48500000)], ['Jakarta', rp(52300000)], ['Bandung', rp(57400000)], ['Jakarta', rp(66700000)]], cell: 'C2', formula: '=COUNTIFS($A$2:$A$5,A2,$B$2:$B$5,">"&B2)+1', caption: 'Tambah syarat cabang yang sama, sehingga setiap cabang punya juara 1 sendiri.' },
    { title: 'Tiga besar otomatis', data: [[H('Sales'), H('Penjualan'), null, H('Top 3')], ['Rina', rp(48500000)], ['Dimas', rp(52300000)], ['Sari', rp(39800000)], ['Lala', rp(61000000)], ['Tono', rp(27400000)]], cell: 'D2', formula: '=INDEX(SORTBY(A2:A6,B2:B6,-1),SEQUENCE(3))', caption: 'SORTBY mengurutkan dari yang terbesar, SEQUENCE(3) mengambil tiga baris pertama.' },
  ];

  D['analisis-tren'] = [
    { title: 'Total berjalan', data: [[H('Bulan'), H('Penjualan'), H('Kumulatif')], ['Jan', rp(182000000)], ['Feb', rp(175000000)], ['Mar', rp(214000000)]], cell: 'C2', formula: '=SUM($B$2:B2)', fmt: '#,##0', caption: 'Awal range dikunci, ujungnya ikut bergeser saat disalin ke bawah.' },
    { title: 'Pertumbuhan bulan ke bulan', data: [[H('Bulan'), H('Penjualan'), H('MoM')], ['Jan', rp(182000000)], ['Feb', rp(175000000)], ['Mar', rp(214000000)]], cell: 'C3', formula: '=(B3-B2)/B2', fmt: '0%', caption: 'Mulai baris kedua. Januari tidak punya pembanding, jadi dibiarkan kosong.' },
    { title: 'Rata-rata bergerak 3 bulan', data: [[H('Bulan'), H('Penjualan'), H('Rata-rata 3 bln')], ['Jan', rp(182000000)], ['Feb', rp(175000000)], ['Mar', rp(214000000)], ['Apr', rp(198000000)]], cell: 'C4', formula: '=AVERAGE(B2:B4)', fmt: '#,##0', caption: 'Menghaluskan naik-turun bulanan supaya arah utamanya terlihat.' },
  ];

  D['studi-kasus'] = [
    { title: 'Rata-rata lama kirim per kurir', data: [[H('Kurir'), H('Lama Kirim'), null, H('Kurir'), H('Rata-rata')], ['Kurir A', 2, null, 'Kurir A'], ['Kurir C', 5, null, 'Kurir C'], ['Kurir A', 1], ['Kurir C', 6], ['Kurir A', 3]], cell: 'E2', formula: '=AVERAGEIF($A$2:$A$6,D2,$B$2:$B$6)', fmt: '0.0', caption: 'Nama kurir di satu kolom, hasil hitungannya di sebelahnya.' },
    { title: 'Persen pesanan terlambat', data: [[H('Kurir'), H('Lama Kirim'), null, H('Kurir'), H('% Telat')], ['Kurir A', 2, null, 'Kurir A'], ['Kurir C', 5, null, 'Kurir C'], ['Kurir A', 4], ['Kurir C', 6], ['Kurir A', 3]], cell: 'E2', formula: '=COUNTIFS($A$2:$A$6,D2,$B$2:$B$6,">3")/COUNTIF($A$2:$A$6,D2)', fmt: '0%', caption: 'Jumlah yang terlambat dibagi jumlah semua pesanan kurir itu.' },
  ];

  D['cek-hasil'] = [
    { title: 'Total kontrol', data: [[H('Cabang'), H('Jan'), H('Feb'), H('Total')], ['Bandung', 120, 135, 255], ['Bekasi', 98, 104, 202], [H('Total'), 218, 239]], cell: 'D4', formula: '=SUM(D2:D3)=SUM(B4:C4)', caption: 'Jumlah kolom Total harus sama dengan jumlah baris Total. TRUE berarti cocok.' },
    { title: 'Cari baris yang salah', data: [[H('Cabang'), H('Jan'), H('Feb'), H('Mar'), H('Total'), H('Selisih')], ['Bandung', 120, 135, 128, 383], ['Bogor', 143, 150, 139, 423]], cell: 'F3', formula: '=E3-SUM(B3:D3)', caption: 'Selisih −9. Selisih yang habis dibagi 9 biasanya berasal dari dua digit yang tertukar.' },
  ];

  D['rekap-bulanan'] = [
    { title: 'Total Januari', data: [[H('Tanggal'), H('Nilai'), null, H('Bulan'), H('Total')], [dt('2026-01-04'), rp(1250000), null, { v: d('2026-01-01'), f: 'mmm yyyy' }], [dt('2026-01-30'), rp(760000)], [dt('2026-02-02'), rp(1120000)]], cell: 'E2', formula: '=SUMIFS(B2:B4,A2:A4,">="&D2,A2:A4,"<"&EDATE(D2,1))', fmt: '#,##0', caption: 'Transaksi 2 Februari tidak ikut karena tidak sebelum 1 Februari.' },
    { title: 'Kolom bantu bulan', data: [[H('Tanggal'), H('Bulan')], [dt('2026-03-18')]], cell: 'B2', formula: '=EOMONTH(A2,-1)+1', fmt: 'dd/mm/yyyy', caption: 'Akhir bulan sebelumnya ditambah satu hari = tanggal 1 bulan ini.' },
  ];

  D['analisis-pareto'] = [
    { title: 'Peringkat dengan RANK.EQ', data: [[H('Produk'), H('Penjualan'), H('Peringkat')], ['Kopi Susu', rp(18400000)], ['Latte', rp(12600000)], ['Matcha', rp(9300000)], ['Donat', rp(1600000)]], cell: 'C2', formula: '=RANK.EQ(B2,$B$2:$B$5)', caption: 'Penjualan terbesar otomatis mendapat peringkat 1.' },
    { title: 'Porsi kumulatif', data: [[H('Produk'), H('Penjualan'), H('Kumulatif')], ['Kopi Susu', rp(18400000)], ['Latte', rp(12600000)], ['Matcha', rp(9300000)], ['Donat', rp(1600000)]], cell: 'C3', formula: '=SUM($B$2:B3)/SUM($B$2:$B$5)', fmt: '0%', caption: 'Awal range dikunci, akhirnya ikut turun. Hasilnya total berjalan dalam persen.' },
  ];

  D['fungsi-keuangan'] = [
    { title: 'Cicilan pinjaman', data: [[H('Keterangan'), H('Nilai')], ['Pokok', rp(120000000)], ['Bunga/tahun', pct(0.09)], ['Tenor (bulan)', 36], ['Cicilan']], cell: 'B5', formula: '=PMT(B3/12,B4,-B2)', fmt: '#,##0', caption: 'Pokok ditulis negatif supaya cicilan tampil positif.' },
    { title: 'NPV proyek', data: [[H('Tahun'), H('Arus kas')], [0, rp(-500000000)], [1, rp(120000000)], [2, rp(150000000)], [3, rp(150000000)], [4, rp(160000000)], [5, rp(170000000)]], cell: 'D2', formula: '=NPV(10%,B3:B7)+B2', fmt: '#,##0', caption: 'Investasi tahun 0 ditambahkan di luar fungsi NPV. Positif berarti layak dipertimbangkan.' },
  ];

  global.DEMOS = D;
})(typeof window !== 'undefined' ? window : globalThis);
