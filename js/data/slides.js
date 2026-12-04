/*
 * Slide animasi per pelajaran ("modul ringkas" yang dibaca sebelum materi).
 * Setiap sub-materi di halaman pelajaran punya minimal satu slide di sini.
 *
 * Jenis slide:
 *   cover    { title, sub }
 *   points   { title, items: [[judul, penjelasan]] }
 *   steps    { title, items: [[judul, penjelasan]] }   // berurutan, bernomor
 *   formula  { title, data, cell, formula, caption }    // rumus diketik, range disorot, hasil dihitung mesin rumus
 *   compare  { title, a: {label, code, text}, b: {...} }
 *   big      { title, value, caption }
 *   table    { title, head: [a, b], rows: [[a, b]] }
 *   recap    { items: [...] }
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

  const S = {};

  /* ============================== PEMULA ============================== */

  S['antarmuka'] = [
    { t: 'cover', title: 'Mengenal lembar kerja Excel', sub: 'Sebelum menulis rumus, kenali dulu tempat kamu bekerja: workbook, worksheet, sel, dan range.' },
    { t: 'points', title: 'Tiga lapis struktur', items: [
      ['Workbook', 'Satu file Excel (.xlsx). Isinya bisa banyak lembar.'],
      ['Worksheet', 'Satu lembar kerja, tampil sebagai tab di bawah layar.'],
      ['Sel', 'Kotak pertemuan kolom dan baris. Di sinilah data dan rumus disimpan.'],
    ] },
    { t: 'formula', title: 'Alamat sel: huruf kolom, lalu nomor baris', data: [[H('Nama'), H('Kota'), H('Nilai')], ['Rina', 'Bandung', 88], ['Dimas', 'Jakarta', 74], ['Sari', 'Medan', 91]], cell: 'E2', formula: '=C3', caption: 'Nilai Dimas ada di kolom C baris 3, jadi alamatnya `C3`. Rumus `=C3` menampilkan isi sel itu.' },
    { t: 'big', title: 'Range', value: 'A1:C5', caption: 'Titik dua berarti "sampai". Range ini mencakup 3 kolom × 5 baris = 15 sel.' },
    { t: 'table', title: 'Bentuk range lainnya', head: ['Tulisan', 'Artinya'], rows: [
      ['`C2:C4`', 'Sel C2 sampai C4 dalam satu kolom'],
      ['`B:B`', 'Seluruh kolom B'],
      ['`3:3`', 'Seluruh baris 3'],
      ['`A1:A5,C1:C5`', 'Dua range terpisah, dipisah koma'],
      ['Klik + `Ctrl` + klik', 'Memilih range yang tidak bersebelahan'],
    ] },
    { t: 'formula', title: 'Range dipakai di dalam fungsi', data: [[H('Nama'), H('Kota'), H('Nilai')], ['Rina', 'Bandung', 88], ['Dimas', 'Jakarta', 74], ['Sari', 'Medan', 91]], cell: 'E2', formula: '=SUM(C2:C4)', caption: 'Satu range `C2:C4` mewakili tiga sel sekaligus. Inilah alasan range penting dipahami sejak awal.' },
    { t: 'steps', title: 'Bagian layar yang dipakai setiap hari', items: [
      ['Ribbon', 'Deretan tab perintah di atas: Home, Insert, Formulas, Data.'],
      ['Name Box', 'Menampilkan alamat sel aktif. Ketik alamat di sini untuk melompat.'],
      ['Formula Bar', 'Menampilkan isi asli sel, termasuk rumusnya.'],
      ['Tab sheet', 'Pindah lembar, klik kanan untuk mengganti nama atau warna.'],
      ['Status Bar', 'Menjumlah dan merata-rata sel yang dipilih secara otomatis.'],
    ] },
    { t: 'table', title: 'Bergerak dengan keyboard', head: ['Tombol', 'Hasilnya'], rows: [
      ['`Enter` / `Tab`', 'Turun satu sel / geser ke kanan'],
      ['`Ctrl` + panah', 'Melompat ke ujung blok data'],
      ['`Ctrl` + `Shift` + panah', 'Memilih sampai ujung blok data'],
      ['`Ctrl` + `Home` / `Ctrl` + `End`', 'Ke A1 / ke sel terakhir yang terpakai'],
      ['`Ctrl` + `PgDn` / `PgUp`', 'Pindah ke sheet berikutnya / sebelumnya'],
    ] },
    { t: 'compare', title: 'Memilih seluruh kolom atau baris', a: { label: 'Kolom', code: 'Ctrl + Space', text: 'Memilih seluruh kolom tempat sel aktif berada.' }, b: { label: 'Baris', code: 'Shift + Space', text: 'Memilih seluruh baris tempat sel aktif berada.' } },
    { t: 'recap', items: ['File = workbook, tab = worksheet', 'Alamat sel ditulis kolom dulu: `C3`', 'Range memakai titik dua: `A1:C5`; koma memisah range', 'Name Box untuk melompat, Formula Bar menampilkan isi asli', '`Ctrl` + panah melompat ke ujung data'] },
  ];

  S['input-data'] = [
    { t: 'cover', title: 'Mengisi dan mengedit data', sub: 'Excel membaca setiap isian sebagai jenis nilai tertentu. Jenisnya menentukan apa yang bisa dihitung.' },
    { t: 'points', title: 'Empat jenis isi sel', items: [
      ['Angka', 'Bisa dihitung. Otomatis rata kanan.'],
      ['Teks', 'Label dan keterangan. Otomatis rata kiri.'],
      ['Tanggal', 'Sebenarnya angka serial yang diberi format tanggal.'],
      ['Logika', 'TRUE atau FALSE, hasil perbandingan.'],
    ] },
    { t: 'big', title: 'Tanggal adalah angka', value: '45292', caption: 'Inilah 1 Januari 2024 di mata Excel: jumlah hari sejak 1 Januari 1900. Karena itu tanggal bisa dijumlah dan dikurangi.' },
    { t: 'formula', title: 'Menambah hari ke sebuah tanggal', data: [[H('Tugas'), H('Mulai'), H('Tenggat')], ['Laporan', dt('2024-04-04')], ['Presentasi', dt('2024-04-12')]], cell: 'C2', formula: '=B2+7', caption: 'Karena tanggal adalah angka, `+7` berarti tujuh hari kemudian.' },
    { t: 'points', title: 'Kapan angka berubah jadi teks', items: [
      ['Diawali apostrof', '`\'0812` disimpan sebagai teks, nol di depan tetap ada.'],
      ['Hasil impor', 'Data dari sistem lain sering membawa spasi atau tanda kutip tersembunyi.'],
      ['Segitiga hijau', 'Tanda "Number Stored as Text" di pojok kiri atas sel.'],
      ['Akibatnya', '`SUM` melewati sel itu tanpa pesan error, jadi total terlihat benar padahal kurang.'],
    ] },
    { t: 'compare', title: 'Simpan sebagai angka atau teks?', a: { label: 'Angka', code: 'Harga, jumlah, nilai', text: 'Semua yang akan dihitung: dijumlah, dirata-rata, dibandingkan.' }, b: { label: 'Teks', code: 'NIK, no. HP, kode pos', text: 'Angka yang tidak dihitung. NIK 16 digit harus teks karena Excel hanya menyimpan 15 digit angka.' } },
    { t: 'formula', title: 'Mengubah teks-angka kembali menjadi angka', data: [[H('Impor'), H('Angka')], ['125'], ['80']], cell: 'B2', formula: '=VALUE(A2)', caption: '`VALUE` mengubah teks yang berisi angka menjadi angka sungguhan, sehingga bisa dijumlah.' },
    { t: 'table', title: 'Mengedit isi sel', head: ['Tombol', 'Hasilnya'], rows: [
      ['`F2` atau klik dua kali', 'Masuk mode edit tanpa menghapus isi'],
      ['`Esc`', 'Batal, isi lama kembali'],
      ['`Delete`', 'Menghapus isi, format tetap'],
      ['`Alt` + `Enter`', 'Baris baru di dalam satu sel'],
      ['`Ctrl` + `Enter`', 'Mengisi semua sel terpilih dengan isian yang sama'],
      ['`Ctrl` + `Z`', 'Membatalkan langkah terakhir'],
    ] },
    { t: 'table', title: 'AutoFill: seret kotak kecil di pojok sel', head: ['Isi awal', 'Hasil saat diseret'], rows: [
      ['`1`', '1, 1, 1… (tahan `Ctrl` untuk 1, 2, 3…)'],
      ['`1` dan `2`', '1, 2, 3, 4… mengikuti selisihnya'],
      ['`Jan` / `Senin`', 'Bulan / hari berikutnya'],
      ['Rumus', 'Rumus disalin dan referensinya bergeser'],
      ['Klik dua kali kotak kecil', 'Mengisi ke bawah sepanjang data di sebelahnya'],
    ] },
    { t: 'steps', title: 'Flash Fill: Excel meniru contohmu', items: [
      ['Tulis satu contoh', 'Misalnya `Budi` di sebelah `Budi Santoso`.'],
      ['Pindah ke sel di bawahnya', 'Masih di kolom yang sama.'],
      ['Tekan `Ctrl` + `E`', 'Excel mengisi sisanya dengan pola yang sama.'],
      ['Periksa hasilnya', 'Hasil Flash Fill adalah nilai tetap, tidak ikut berubah jika sumber diubah.'],
    ] },
    { t: 'recap', items: ['Angka rata kanan, teks rata kiri', 'Tanggal disimpan sebagai angka serial', 'Kode seperti NIK dan no. HP disimpan sebagai teks', '`F2` mengedit, `Esc` membatalkan', 'AutoFill melanjutkan pola, Flash Fill meniru contoh'] },
  ];

  S['rumus-dasar'] = [
    { t: 'cover', title: 'Rumus pertamamu', sub: 'Setiap rumus diawali tanda sama dengan. Setelah itu, Excel menghitung untukmu.' },
    { t: 'table', title: 'Operator', head: ['Operator', 'Arti'], rows: [['`+`  `-`', 'Tambah, kurang'], ['`*`  `/`', 'Kali, bagi'], ['`^`', 'Pangkat'], ['`%`', 'Persen: `=20%` sama dengan 0,2'], ['`&`', 'Menggabungkan teks'], ['`=`  `<>`  `>`  `<`  `>=`  `<=`', 'Membandingkan, hasilnya TRUE/FALSE']] },
    { t: 'compare', title: 'Mana dihitung duluan', a: { label: 'Tanpa kurung', code: '=2+3*4 → 14', text: 'Perkalian dikerjakan lebih dulu.' }, b: { label: 'Dengan kurung', code: '=(2+3)*4 → 20', text: 'Yang di dalam kurung dikerjakan lebih dulu.' } },
    { t: 'steps', title: 'Urutan yang dipakai Excel', items: [['Kurung', '( )'], ['Tanda negatif dan persen', '-  %'], ['Pangkat', '^'], ['Kali dan bagi', '* /'], ['Tambah dan kurang', '+ -'], ['Gabung teks, lalu perbandingan', '& lalu = < >']] },
    { t: 'formula', title: 'Kurung menentukan hasil', data: [[H('Produk'), H('Harga'), H('Diskon'), H('Bayar')], ['Kopi', rp(85000), pct(0.1)], ['Teh', rp(45000), pct(0.2)]], cell: 'D2', formula: '=B2*(1-C2)', fmt: '#,##0', caption: 'Tanpa kurung, `=B2*1-C2` menghitung `B2*1` dulu lalu dikurangi 0,1. Kurung memastikan diskon dihitung dari harga.' },
    { t: 'formula', title: 'Rujuk sel, jangan ketik angkanya', data: [[H('Produk'), H('Harga'), H('Qty'), H('Total')], ['Kopi', rp(85000), 12], ['Teh', rp(45000), 20], ['Cokelat', rp(60000), 15]], cell: 'D2', formula: '=B2*C2', fmt: '#,##0', caption: 'Kalau harga di B2 berubah, total ikut berubah. Angka yang diketik langsung di rumus tidak bisa begitu.' },
    { t: 'formula', title: 'Perbandingan menghasilkan TRUE atau FALSE', data: [[H('Produk'), H('Stok'), H('Minimum'), H('Aman?')], ['Kopi', 12, 20], ['Teh', 45, 20]], cell: 'D2', formula: '=B2>=C2', caption: 'Stok Kopi 12 kurang dari 20, jadi hasilnya FALSE. Hasil seperti ini nanti dipakai di dalam `IF`.' },
    { t: 'points', title: 'Kesalahan yang sering terjadi', items: [
      ['Lupa tanda `=`', 'Excel menganggapnya teks biasa, tidak dihitung.'],
      ['Mengetik hasil hitungan', 'Angka mati tidak ikut berubah saat data berubah.'],
      ['Mengetik `x` atau `:` untuk kali dan bagi', 'Excel memakai `*` dan `/`.'],
      ['Kurung tidak seimbang', 'Setiap kurung buka harus punya kurung tutup.'],
    ] },
    { t: 'recap', items: ['Rumus selalu diawali `=`', 'Rujuk sel agar hasil ikut berubah', 'Kali dan bagi didahulukan dari tambah dan kurang', 'Pakai kurung untuk mengatur urutan', 'Perbandingan menghasilkan TRUE/FALSE'] },
  ];

  S['referensi-sel'] = [
    { t: 'cover', title: 'Referensi relatif, absolut, dan campuran', sub: 'Rahasia rumus yang bisa disalin ke ratusan baris tanpa salah.' },
    { t: 'formula', title: 'Relatif: alamat ikut bergeser', data: [[H('Produk'), H('Harga'), H('Qty'), H('Total')], ['Kopi', rp(85000), 12], ['Teh', rp(45000), 20], ['Cokelat', rp(60000), 15]], cell: 'D2', formula: '=B2*C2', fmt: '#,##0', caption: 'Disalin ke D3, rumus otomatis menjadi `=B3*C3`. Itulah yang kita mau untuk perhitungan per baris.' },
    { t: 'compare', title: 'Saat rumus disalin satu baris ke bawah', a: { label: 'Relatif', code: '=B4*B1  →  =B5*B2', text: 'Semua alamat ikut bergeser. B2 bukan sel kurs, jadi hasilnya salah.' }, b: { label: 'Absolut', code: '=B4*$B$1  →  =B5*$B$1', text: 'Tanda $ mengunci B1, jadi kurs tetap dipakai.' } },
    { t: 'formula', title: 'Absolut: mengunci sel kurs', data: [[H('Kurs USD'), rp(15800)], [], [H('Produk'), H('USD'), H('IDR')], ['Lisensi', 49], ['Kursus', 120]], cell: 'C4', formula: '=B4*$B$1', fmt: '#,##0', caption: '`B4` boleh bergeser ke B5, B6…, tapi `$B$1` selalu menunjuk sel kurs.' },
    { t: 'table', title: 'Empat bentuk referensi', head: ['Bentuk', 'Yang terkunci'], rows: [['`B1`', 'Tidak ada (relatif)'], ['`$B$1`', 'Kolom dan baris (absolut)'], ['`B$1`', 'Baris saja (campuran)'], ['`$B1`', 'Kolom saja (campuran)']] },
    { t: 'formula', title: 'Campuran: satu rumus untuk seluruh tabel perkalian', data: [[null, H(1), H(2), H(3)], [H(1)], [H(2)], [H(3)]], cell: 'B2', formula: '=$A2*B$1', caption: '`$A` mengunci kolom angka di kiri, `$1` mengunci baris angka di atas. Disalin ke kanan dan ke bawah, rumus tetap mengambil pasangan yang benar.' },
    { t: 'steps', title: 'Cara cepat menulis $ dengan F4', items: [['Letakkan kursor pada alamat', 'Misalnya pada `B1` di dalam rumus.'], ['Tekan F4 sekali', '`$B$1`'], ['Tekan lagi', '`B$1`'], ['Tekan lagi', '`$B1`'], ['Tekan lagi', 'Kembali ke `B1`']] },
    { t: 'points', title: 'Kapan memakai yang mana', items: [
      ['Relatif', 'Perhitungan per baris: total, selisih, persentase per baris.'],
      ['Absolut', 'Satu sel konstanta: kurs, tarif pajak, target.'],
      ['Campuran', 'Tabel dua arah, misalnya harga × persentase di kepala kolom.'],
      ['Range tabel lookup', 'Selalu dikunci, misalnya `$A$2:$B$50`.'],
    ] },
    { t: 'recap', items: ['Relatif bergeser saat disalin', '`$` mengunci bagian di belakangnya', 'Kunci sel yang berisi konstanta: kurs, pajak, target', 'Campuran untuk tabel dua arah', '`F4` mengganti jenis referensi'] },
  ];

  S['fungsi-dasar'] = [
    { t: 'cover', title: 'Fungsi dasar: SUM sampai COUNT', sub: 'Fungsi adalah rumus siap pakai. Kamu cukup memberi data, Excel yang menghitung.' },
    { t: 'big', title: 'Bentuk fungsi', value: '=NAMA(argumen1, argumen2)', caption: 'Nama fungsi, kurung buka, argumen dipisah koma, kurung tutup.' },
    { t: 'compare', title: 'Koma atau titik koma?', a: { label: 'Pengaturan Inggris', code: '=ROUND(A2,2)', text: 'Argumen dipisah koma, desimal memakai titik.' }, b: { label: 'Pengaturan Indonesia', code: '=ROUND(A2;2)', text: 'Argumen dipisah titik koma, desimal memakai koma. Fungsinya sama persis.' } },
    { t: 'formula', title: 'Menjumlahkan satu kolom', data: [[H('Siswa'), H('Nilai')], ['Andi', 78], ['Bela', 92], ['Citra', 85], ['Dodi', 64], ['Eka', 75]], cell: 'B7', formula: '=SUM(B2:B6)', caption: 'Satu range menggantikan `=B2+B3+B4+B5+B6`.' },
    { t: 'table', title: 'Lima fungsi yang paling sering dipakai', head: ['Fungsi', 'Hasil'], rows: [['`SUM`', 'Jumlah'], ['`AVERAGE`', 'Rata-rata'], ['`MIN` / `MAX`', 'Nilai terkecil / terbesar'], ['`COUNT`', 'Banyak sel berisi angka'], ['`COUNTA`', 'Banyak sel yang tidak kosong']] },
    { t: 'formula', title: 'Rata-rata', data: [[H('Siswa'), H('Nilai')], ['Andi', 78], ['Bela', 92], ['Citra', 85], ['Dodi', 64], ['Eka', 75]], cell: 'B7', formula: '=AVERAGE(B2:B6)', caption: 'Jumlah dibagi banyak data: 394 / 5. Ganti `AVERAGE` dengan `MIN` atau `MAX` untuk nilai terendah atau tertinggi.' },
    { t: 'formula', title: 'Kosong tidak sama dengan nol', data: [[H('Siswa'), H('Nilai')], ['Andi', 78], ['Bela'], ['Citra', 85], ['Dodi', 0]], cell: 'D2', formula: '=AVERAGE(B2:B5)', fmt: '0.00', caption: 'Nilai Bela kosong dan dilewati, nilai Dodi 0 tetap dihitung: (78+85+0) / 3. Isi 0 hanya jika memang nol, bukan untuk data yang belum ada.' },
    { t: 'formula', title: 'COUNT atau COUNTA?', data: [[H('Siswa'), H('Nilai')], ['Andi', 78], ['Bela', 'Sakit'], ['Citra', 85], ['Dodi']], cell: 'D2', formula: '=COUNT(B2:B5)', caption: '`COUNT` hanya menghitung angka, jadi hasilnya 2. `COUNTA(B2:B5)` menghasilkan 3 karena "Sakit" juga terisi.' },
    { t: 'steps', title: 'AutoSum dengan Alt + =', items: [['Klik sel tepat di bawah angka', 'Atau tepat di kanannya.'], ['Tekan `Alt` + `=`', 'Excel menulis `=SUM(...)` dan menebak range-nya.'], ['Periksa range yang disorot', 'Tebakan berhenti di sel kosong pertama.'], ['Tekan `Enter`', 'Panah kecil di tombol AutoSum juga punya Average, Count, Max, Min.']] },
    { t: 'recap', items: ['Fungsi = nama + argumen dalam kurung', 'Pemisah argumen bisa koma atau titik koma, tergantung pengaturan', 'SUM, AVERAGE, MIN, MAX, COUNT', 'Sel kosong dilewati, angka 0 tetap dihitung', '`Alt` + `=` memasukkan AutoSum'] },
  ];

  S['format-sel'] = [
    { t: 'cover', title: 'Format sel', sub: 'Membuat angka mudah dibaca tanpa mengubah nilainya.' },
    { t: 'big', title: 'Yang tampil berbeda dengan yang dihitung', value: '0.256 → 26%', caption: 'Nilai di dalam sel tetap 0.256. Rumus yang merujuknya memakai nilai asli, bukan yang terlihat.' },
    { t: 'formula', title: 'Bukti: angka yang dibulatkan tampilannya', data: [[H('Item'), H('Nilai')], ['A', { v: 1.4, f: '0' }], ['B', { v: 1.4, f: '0' }], ['C', { v: 1.4, f: '0' }]], cell: 'B5', formula: '=SUM(B2:B4)', caption: 'Setiap sel tampil 1, tapi isinya 1,4. Totalnya 4,2, jadi tidak sama dengan 1+1+1 yang terlihat. Pakai `ROUND` bila nilainya memang perlu dibulatkan.' },
    { t: 'formula', title: 'ROUND mengubah nilai, bukan hanya tampilan', data: [[H('Asli'), H('Dibulatkan')], [1234.567], [89.995]], cell: 'B2', formula: '=ROUND(A2,2)', caption: 'Angka 2 berarti dua angka di belakang koma. `ROUND(A2,-3)` membulatkan ke ribuan.' },
    { t: 'table', title: 'Kode format yang sering dipakai', head: ['Kode', 'Contoh tampilan'], rows: [['`#,##0`', '1,250,000'], ['`#,##0.00`', '1,250,000.00'], ['`0.0%`', '25.6%'], ['`dd/mm/yyyy`', '05/03/2024'], ['`"Rp"#,##0`', 'Rp1,250,000'], ['`0000`', '0042']] },
    { t: 'table', title: 'Arti simbol dalam kode format', head: ['Simbol', 'Artinya'], rows: [['`0`', 'Digit wajib, ditampilkan walau nol'], ['`#`', 'Digit jika ada, tidak menambah nol'], ['`,` pada `#,##0`', 'Pemisah ribuan'], ['`"teks"`', 'Teks tetap, misalnya satuan'], ['`;`', 'Memisah format positif;negatif;nol']] },
    { t: 'formula', title: 'Memformat lewat rumus dengan TEXT', data: [[H('Kode'), H('Tampil')], [42], [7]], cell: 'B2', formula: '=TEXT(A2,"0000")', caption: '`TEXT` menghasilkan teks dengan format tertentu. Cocok untuk kode yang harus empat digit. Hasilnya teks, jadi tidak untuk dihitung lagi.' },
    { t: 'steps', title: 'Membuka Format Cells', items: [['Pilih selnya', 'Bisa satu kolom sekaligus.'], ['`Ctrl` + `1`', 'Membuka jendela Format Cells.'], ['Tab Number → Custom', 'Ketik kode format di kotak Type.'], ['Lihat contoh di atasnya', 'Sample menunjukkan tampilan sebelum disimpan.']] },
    { t: 'compare', title: 'Hindari Merge & Center', a: { label: 'Merge & Center', code: 'Sel A1:D1 digabung', text: 'Sort, filter, salin, dan memilih kolom jadi bermasalah.' }, b: { label: 'Center Across Selection', code: 'Ctrl + 1 → Alignment', text: 'Judul tampil di tengah, tapi sel tetap terpisah. Aman untuk olah data.' } },
    { t: 'recap', items: ['Format tidak mengubah nilai asli', '`ROUND` mengubah nilai, format hanya tampilan', '`Ctrl` + `1` membuka Format Cells', '`#,##0` untuk ribuan, `0%` untuk persen', 'Pakai Center Across Selection, bukan merge'] },
  ];

  S['urut-filter'] = [
    { t: 'cover', title: 'Mengurutkan dan memfilter', sub: 'Menemukan jawaban dari data tanpa menulis satu rumus pun.' },
    { t: 'points', title: 'Bentuk data yang siap diolah', items: [
      ['Satu baris judul', 'Setiap kolom punya nama yang jelas.'],
      ['Tanpa baris kosong', 'Baris kosong memotong data saat diurutkan.'],
      ['Satu jenis per kolom', 'Kolom tanggal berisi tanggal saja.'],
      ['Satu baris = satu catatan', 'Jangan ada subtotal di tengah data.'],
      ['Tanpa merge', 'Sel gabungan membuat sort dan filter gagal.'],
    ] },
    { t: 'steps', title: 'Sort satu kolom', items: [['Klik satu sel di kolom itu', 'Jangan memilih kolomnya saja.'], ['Data → A→Z atau Z→A', 'Untuk angka: kecil ke besar atau sebaliknya.'], ['Seluruh baris ikut pindah', 'Excel mengenali seluruh blok data.']] },
    { t: 'compare', title: 'Bahaya memilih satu kolom saja', a: { label: 'Salah', code: 'Pilih kolom B → Sort', text: 'Jika memilih "Continue with the current selection", hanya kolom B yang teracak. Nama dan nilai jadi tidak cocok.' }, b: { label: 'Benar', code: 'Klik satu sel → Sort', text: 'Atau pilih "Expand the selection" agar semua kolom ikut.' } },
    { t: 'steps', title: 'Sort bertingkat dengan Custom Sort', items: [['Data → Sort', 'Membuka jendela Custom Sort.'], ['Level pertama', 'Misalnya Kota, A sampai Z.'], ['Add Level', 'Misalnya Penjualan, terbesar ke terkecil.'], ['OK', 'Data diurutkan per kota, lalu per penjualan di dalam tiap kota.']] },
    { t: 'table', title: 'Filter sesuai jenis kolom', head: ['Kolom', 'Pilihan filter'], rows: [['Teks', 'Centang nilai, atau Text Filters → Contains'], ['Angka', 'Number Filters → Greater Than, Top 10'], ['Tanggal', 'Dikelompokkan per tahun dan bulan'], ['Semua', 'Filter by Color'], ['Hapus filter', 'Data → Clear, atau `Ctrl` + `Shift` + `L` lagi']] },
    { t: 'formula', title: 'Total ikut filter', data: [[H('Kota'), H('Penjualan')], ['Jakarta', rp(1020000)], ['Bandung', rp(900000)], ['Surabaya', rp(680000)], ['Jakarta', rp(900000)]], cell: 'B6', formula: '=SUBTOTAL(9,B2:B5)', fmt: '#,##0', caption: 'Angka 9 berarti SUM. Bedanya, `SUBTOTAL` mengabaikan baris yang disembunyikan filter.' },
    { t: 'table', title: 'Kode SUBTOTAL yang berguna', head: ['Kode', 'Hitungan'], rows: [['`1`', 'AVERAGE'], ['`2` / `3`', 'COUNT / COUNTA'], ['`9`', 'SUM'], ['`4` / `5`', 'MAX / MIN'], ['`109`', 'SUM yang juga melewati baris yang di-hide manual']] },
    { t: 'formula', title: 'Cek duplikat sebelum dihapus', data: [[H('Email'), H('Ganda?')], ['rina@mail.id'], ['dimas@mail.id'], ['rina@mail.id'], ['sari@mail.id']], cell: 'B2', formula: '=COUNTIF($A$2:$A$5,A2)>1', caption: 'TRUE berarti email itu muncul lebih dari sekali. Periksa dulu baris-baris ini sebelum dihapus.' },
    { t: 'steps', title: 'Hapus duplikat', items: [['Salin data asli dulu', 'Remove Duplicates menghapus permanen.'], ['Data → Remove Duplicates', 'Pilih kolom penentu duplikat.'], ['Pilih kolom dengan cermat', 'Semua kolom dicentang = baris harus sama persis.'], ['Baca laporannya', 'Excel memberi tahu berapa baris yang dihapus.']] },
    { t: 'recap', items: ['Rapikan struktur data sebelum dianalisis', 'Klik satu sel, jangan pilih satu kolom saja saat sort', 'Custom Sort untuk urutan bertingkat', '`Ctrl` + `Shift` + `L` untuk filter', '`SUBTOTAL` menghitung baris yang terlihat saja', 'Cek duplikat dengan COUNTIF sebelum menghapus'] },
  ];

  /* ============================= MENENGAH ============================= */

  S['logika-if'] = [
    { t: 'cover', title: 'Logika dengan IF', sub: 'Membuat Excel mengambil keputusan: jika syarat terpenuhi, lakukan ini; jika tidak, lakukan itu.' },
    { t: 'big', title: 'Membaca IF', value: '=IF(syarat, jika_benar, jika_salah)', caption: 'Baca sebagai: "jika syarat benar, tampilkan ini; jika tidak, tampilkan itu."' },
    { t: 'table', title: 'Menulis syarat', head: ['Syarat', 'Benar jika'], rows: [['`B2>=75`', 'B2 minimal 75'], ['`B2<>0`', 'B2 bukan nol'], ['`A2="Jakarta"`', 'A2 berisi Jakarta (huruf besar-kecil tidak berpengaruh)'], ['`C2=""`', 'C2 kosong'], ['`B2>C2`', 'B2 lebih besar dari C2']] },
    { t: 'formula', title: 'Lulus atau remedial', data: [[H('Siswa'), H('Nilai'), H('Status')], ['Andi', 82], ['Bela', 68], ['Citra', 75]], cell: 'C2', formula: '=IF(B2>=75,"Lulus","Remedial")', caption: 'Teks hasil harus diapit tanda kutip. Angka hasil tidak perlu kutip.' },
    { t: 'formula', title: 'Hasil IF bisa berupa perhitungan', data: [[H('Sales'), H('Penjualan'), H('Bonus')], ['Rina', rp(12000000)], ['Dimas', rp(8000000)]], cell: 'C2', formula: '=IF(B2>=10000000,B2*5%,0)', fmt: '#,##0', caption: 'Bonus 5% hanya untuk penjualan minimal 10 juta. Yang tidak memenuhi mendapat 0.' },
    { t: 'formula', title: 'AND: semua syarat harus benar', data: [[H('Siswa'), H('Teori'), H('Praktik'), H('Lolos')], ['Andi', 82, 90], ['Bela', 88, 70], ['Citra', 75, 76]], cell: 'D2', formula: '=IF(AND(B2>=75,C2>=75),"Ya","Tidak")', caption: 'Bela gagal karena praktiknya 70, walaupun teorinya tinggi.' },
    { t: 'formula', title: 'OR: cukup salah satu benar', data: [[H('Pelanggan'), H('Member'), H('Belanja'), H('Diskon')], ['Rina', 'Ya', rp(150000)], ['Dimas', 'Tidak', rp(600000)], ['Sari', 'Tidak', rp(200000)]], cell: 'D2', formula: '=IF(OR(B2="Ya",C2>=500000),"Dapat","Tidak")', caption: 'Rina dapat karena member, Dimas dapat karena belanja di atas 500 ribu. Sari tidak memenuhi keduanya.' },
    { t: 'compare', title: 'Lebih dari dua hasil', a: { label: 'IF bertingkat', code: '=IF(B2>=85,"A",IF(B2>=70,"B","C"))', text: 'IF di dalam IF. Bekerja di semua versi, tapi cepat sulit dibaca.' }, b: { label: 'IFS', code: '=IFS(B2>=85,"A",B2>=70,"B",TRUE,"C")', text: 'Pasangan syarat-hasil berderet. Tersedia di Excel 2019 ke atas.' } },
    { t: 'formula', title: 'IFS untuk banyak tingkat', data: [[H('Siswa'), H('Nilai'), H('Predikat')], ['Andi', 91], ['Bela', 78], ['Citra', 62]], cell: 'C2', formula: '=IFS(B2>=85,"A",B2>=70,"B",TRUE,"C")', caption: 'Syarat diperiksa berurutan dari kiri. `TRUE` di akhir menangkap semua sisanya.' },
    { t: 'points', title: 'Kesalahan yang sering terjadi', items: [
      ['Urutan syarat terbalik', 'Jika `B2>=70` ditulis sebelum `B2>=85`, nilai 91 berhenti di B.'],
      ['Angka diberi kutip', '`"75"` adalah teks, bukan angka 75.'],
      ['Lupa hasil jika_salah', 'Hasilnya FALSE, bukan kosong. Tulis `""` untuk kosong.'],
    ] },
    { t: 'recap', items: ['`IF(syarat, benar, salah)`', 'Teks hasil diapit kutip, angka tidak', 'AND: semua benar. OR: salah satu benar', 'IFS untuk banyak tingkat', 'Urutkan syarat dari yang paling ketat'] },
  ];

  S['fungsi-kondisional'] = [
    { t: 'cover', title: 'COUNTIF, SUMIF, dan kawan-kawan', sub: 'Menghitung dan menjumlah hanya baris yang memenuhi kriteria.' },
    { t: 'formula', title: 'COUNTIF: berapa transaksi di Jakarta?', data: [[H('Kota'), H('Penjualan')], ['Jakarta', rp(1020000)], ['Bandung', rp(900000)], ['Jakarta', rp(1125000)], ['Surabaya', rp(680000)]], cell: 'D2', formula: '=COUNTIF(A2:A5,"Jakarta")', caption: 'Range yang diperiksa, lalu kriterianya.' },
    { t: 'formula', title: 'SUMIF: total penjualan Jakarta', data: [[H('Kota'), H('Penjualan')], ['Jakarta', rp(1020000)], ['Bandung', rp(900000)], ['Jakarta', rp(1125000)], ['Surabaya', rp(680000)]], cell: 'D2', formula: '=SUMIF(A2:A5,"Jakarta",B2:B5)', fmt: '#,##0', caption: 'Range kriteria, kriteria, lalu range yang dijumlahkan.' },
    { t: 'compare', title: 'Urutan argumen berbeda', a: { label: 'SUMIF', code: '=SUMIF(kriteria_range, kriteria, sum_range)', text: 'Range yang dijumlah ada di belakang.' }, b: { label: 'SUMIFS', code: '=SUMIFS(sum_range, range1, krit1, range2, krit2)', text: 'Range yang dijumlah ada di depan, lalu pasangan range-kriteria.' } },
    { t: 'formula', title: 'SUMIFS: dua kriteria sekaligus', data: [[H('Kota'), H('Produk'), H('Penjualan')], ['Jakarta', 'Kopi', rp(1020000)], ['Bandung', 'Kopi', rp(900000)], ['Jakarta', 'Teh', rp(450000)], ['Jakarta', 'Kopi', rp(760000)]], cell: 'E2', formula: '=SUMIFS(C2:C5,A2:A5,"Jakarta",B2:B5,"Kopi")', fmt: '#,##0', caption: 'Hanya baris yang memenuhi kedua kriteria: Jakarta dan Kopi.' },
    { t: 'formula', title: 'COUNTIFS dengan rentang angka', data: [[H('Siswa'), H('Nilai')], ['Andi', 82], ['Bela', 68], ['Citra', 75], ['Dodi', 91]], cell: 'D2', formula: '=COUNTIFS(B2:B5,">=70",B2:B5,"<85")', caption: 'Range yang sama boleh dipakai dua kali untuk membuat batas bawah dan batas atas.' },
    { t: 'table', title: 'Menulis syarat', head: ['Kriteria', 'Artinya'], rows: [['`"Jakarta"`', 'Sama dengan Jakarta'], ['`">=100"`', 'Lebih dari atau sama dengan 100'], ['`"<>Bandung"`', 'Selain Bandung'], ['`"Ja*"`', 'Diawali "Ja" (`*` = teks apa saja)'], ['`"?????"`', 'Tepat lima karakter (`?` = satu karakter)'], ['`"<>"`', 'Tidak kosong']] },
    { t: 'formula', title: 'Kriteria dari isi sel', data: [[H('Siswa'), H('Nilai'), null, H('Batas'), 80], ['Andi', 82], ['Bela', 68], ['Citra', 75], ['Dodi', 91]], cell: 'E2', formula: '=COUNTIF(B2:B5,">="&E1)', caption: 'Operator ditulis dalam kutip, lalu disambung dengan `&` ke sel. Ganti E1, hasilnya ikut berubah.' },
    { t: 'points', title: 'Keluarga lainnya', items: [['AVERAGEIF / AVERAGEIFS', 'Rata-rata baris yang memenuhi kriteria.'], ['MAXIFS / MINIFS', 'Nilai terbesar dan terkecil berkriteria.'], ['COUNTBLANK', 'Banyak sel kosong.'], ['Semua range sama panjang', 'Range kriteria dan range hasil harus punya jumlah baris yang sama.']] },
    { t: 'formula', title: 'MAXIFS: penjualan terbesar di Jakarta', data: [[H('Kota'), H('Penjualan')], ['Jakarta', rp(1020000)], ['Bandung', rp(900000)], ['Jakarta', rp(1125000)], ['Surabaya', rp(680000)]], cell: 'D2', formula: '=MAXIFS(B2:B5,A2:A5,"Jakarta")', fmt: '#,##0', caption: 'Pola argumennya sama dengan SUMIFS: range hasil di depan.' },
    { t: 'recap', items: ['COUNTIF menghitung, SUMIF menjumlah', 'Versi -IFS: range hasil ditulis paling depan', 'Kriteria perbandingan ditulis dalam kutip', '`*` dan `?` untuk pola teks', 'Gabung dengan sel memakai `&`'] },
  ];

  S['fungsi-teks'] = [
    { t: 'cover', title: 'Mengolah teks', sub: 'Membersihkan, memotong, dan menggabungkan teks yang datang berantakan.' },
    { t: 'formula', title: 'Merapikan spasi dan huruf', data: [[H('Nama mentah'), H('Bersih')], ['  budi   santoso '], ['SITI rahma']], cell: 'B2', formula: '=PROPER(TRIM(A2))', caption: '`TRIM` membuang spasi berlebih, `PROPER` membuat huruf awal setiap kata kapital.' },
    { t: 'table', title: 'Fungsi untuk merapikan', head: ['Fungsi', 'Kegunaan'], rows: [['`TRIM`', 'Spasi di awal, akhir, dan spasi ganda di tengah'], ['`UPPER`', 'Semua huruf kapital'], ['`LOWER`', 'Semua huruf kecil'], ['`PROPER`', 'Huruf awal setiap kata kapital'], ['`SUBSTITUTE`', 'Mengganti teks tertentu dengan teks lain']] },
    { t: 'formula', title: 'Mengganti karakter dengan SUBSTITUTE', data: [[H('No. HP'), H('Rapi')], ['0812-3456-7890'], ['0857-1111-2222']], cell: 'B2', formula: '=SUBSTITUTE(A2,"-","")', caption: 'Semua tanda strip diganti teks kosong, jadi tanda strip terhapus.' },
    { t: 'formula', title: 'Memotong dari kiri', data: [[H('Kode'), H('Kota')], ['JKT-0142'], ['BDG-0087']], cell: 'B2', formula: '=LEFT(A2,3)', caption: 'Ambil 3 karakter pertama. `RIGHT(A2,4)` mengambil 4 karakter terakhir.' },
    { t: 'formula', title: 'Memotong dari tengah', data: [[H('Kode'), H('Nomor')], ['JKT-0142'], ['BDG-0087']], cell: 'B2', formula: '=MID(A2,5,4)', caption: 'Mulai dari karakter ke-5, ambil 4 karakter. Tanda strip ada di posisi ke-4.' },
    { t: 'formula', title: 'Panjang tidak tetap? Cari posisinya', data: [[H('Nama'), H('Depan')], ['Budi Santoso'], ['Rahmawati Putri']], cell: 'B2', formula: '=LEFT(A2,FIND(" ",A2)-1)', caption: '`FIND` mencari posisi spasi, lalu `LEFT` mengambil semua karakter sebelumnya. `LEN` menghitung panjang teks.' },
    { t: 'formula', title: 'Menyambung dengan &', data: [[H('Depan'), H('Belakang'), H('Lengkap')], ['Budi', 'Santoso'], ['Siti', 'Rahma']], cell: 'C2', formula: '=A2&" "&B2', caption: 'Operator `&` menyambung teks. Spasi ditulis sebagai `" "`.' },
    { t: 'formula', title: 'Menyambung banyak sel dengan TEXTJOIN', data: [[H('Peserta')], ['Rina'], ['Dimas'], [], ['Sari']], cell: 'C2', formula: '=TEXTJOIN(", ",TRUE,A2:A5)', caption: 'Argumen pertama pemisahnya. `TRUE` berarti sel kosong dilewati.' },
    { t: 'points', title: 'Perlu diingat', items: [['Hasil selalu teks', '`LEFT("2024",2)` menghasilkan teks "20", bukan angka 20.'], ['Ubah ke angka', 'Bungkus dengan `VALUE` atau kalikan 1.'], ['Angka dalam teks kehilangan format', 'Pakai `TEXT(A2,"#,##0")` saat menyambung angka.']] },
    { t: 'recap', items: ['Bersihkan dulu dengan TRIM', 'UPPER, LOWER, PROPER mengubah huruf', 'Potong dengan LEFT, RIGHT, MID; cari posisi dengan FIND', 'Gabung dengan `&` atau TEXTJOIN', 'Hasil fungsi teks selalu berupa teks'] },
  ];

  S['tanggal-waktu'] = [
    { t: 'cover', title: 'Tanggal dan waktu', sub: 'Menghitung umur, durasi, tenggat, dan akhir bulan.' },
    { t: 'compare', title: 'Tanggal dan jam di mata Excel', a: { label: 'Tanggal', code: '01/01/2024 = 45292', text: 'Bilangan bulat: jumlah hari sejak 1900.' }, b: { label: 'Jam', code: '12:00 = 0,5', text: 'Pecahan dari satu hari. 06:00 = 0,25.' } },
    { t: 'formula', title: 'Membuat tanggal dari angka', data: [[H('Tahun'), H('Bulan'), H('Hari'), H('Tanggal')], [2024, 3, 5], [2024, 12, 31]], cell: 'D2', formula: '=DATE(A2,B2,C2)', caption: '`DATE` menyusun tanggal dari tiga angka. Cocok untuk data yang tahun, bulan, dan harinya terpisah.' },
    { t: 'formula', title: 'Memecah tanggal', data: [[H('Tanggal'), H('Bulan')], [dt('2024-03-05')], [dt('2024-11-20')]], cell: 'B2', formula: '=MONTH(A2)', caption: '`YEAR`, `MONTH`, dan `DAY` mengambil bagian tanggal. Hasilnya angka biasa.' },
    { t: 'table', title: 'Fungsi tanggal penting', head: ['Fungsi', 'Hasil'], rows: [['`TODAY()`', 'Tanggal hari ini, berubah setiap hari'], ['`WEEKDAY(A2,2)`', 'Nomor hari: Senin = 1, Minggu = 7'], ['`DATEDIF(A2,B2,"Y")`', 'Selisih dalam tahun penuh'], ['`NETWORKDAYS`', 'Hari kerja di antara dua tanggal'], ['`WORKDAY`', 'Tanggal setelah sekian hari kerja']] },
    { t: 'formula', title: 'Selisih hari', data: [[H('Proyek'), H('Mulai'), H('Selesai'), H('Durasi')], ['Desain', dt('2024-03-04'), dt('2024-04-07')], ['Uji coba', dt('2024-04-08'), dt('2024-05-06')]], cell: 'D2', formula: '=C2-B2', caption: 'Mengurangi dua tanggal menghasilkan jumlah hari.' },
    { t: 'formula', title: 'Umur dalam tahun penuh', data: [[H('Nama'), H('Lahir'), H('Per tanggal'), H('Umur')], ['Rina', dt('2001-08-17'), dt('2024-06-30')], ['Dimas', dt('1999-01-02'), dt('2024-06-30')]], cell: 'D2', formula: '=DATEDIF(B2,C2,"Y")', caption: '`"Y"` tahun penuh, `"M"` bulan penuh, `"D"` hari. Rina belum berulang tahun di bulan Agustus, jadi umurnya 22.' },
    { t: 'formula', title: 'Hari kerja di antara dua tanggal', data: [[H('Mulai'), H('Selesai'), H('Hari kerja')], [dt('2024-07-01'), dt('2024-07-31')]], cell: 'C2', formula: '=NETWORKDAYS(A2,B2)', caption: 'Sabtu dan Minggu tidak dihitung. Argumen ketiga bisa diisi range tanggal libur nasional.' },
    { t: 'formula', title: 'Akhir bulan', data: [[H('Tanggal faktur'), H('Akhir bulan')], [dt('2024-02-10')], [dt('2024-03-21')]], cell: 'B2', formula: '=EOMONTH(A2,0)', caption: 'Angka 0 berarti bulan yang sama. Angka 1 berarti akhir bulan berikutnya. Tahun kabisat ikut diperhitungkan.' },
    { t: 'formula', title: 'Jatuh tempo beberapa bulan lagi', data: [[H('Mulai kontrak'), H('Berakhir')], [dt('2024-01-31')], [dt('2024-05-15')]], cell: 'B2', formula: '=EDATE(A2,3)', caption: '`EDATE` menggeser tanggal tepat 3 bulan. 31 Januari menjadi 30 April karena April hanya 30 hari.' },
    { t: 'recap', items: ['Tanggal = angka hari, jam = pecahan hari', 'Selisih tanggal = jumlah hari', 'DATE menyusun, YEAR/MONTH/DAY memecah', 'DATEDIF untuk umur, NETWORKDAYS untuk hari kerja', 'EOMONTH dan EDATE untuk menggeser bulan', 'TODAY berubah setiap kali file dibuka'] },
  ];

  S['vlookup'] = [
    { t: 'cover', title: 'VLOOKUP', sub: 'Mengambil data dari tabel lain berdasarkan kunci, seperti mencari harga dari kode produk.' },
    { t: 'big', title: 'Pola VLOOKUP', value: '=VLOOKUP(cari, tabel, kolom_ke, FALSE)', caption: 'FALSE berarti harus sama persis. Hampir selalu ini yang kamu butuhkan.' },
    { t: 'table', title: 'Empat bagian VLOOKUP', head: ['Argumen', 'Isinya'], rows: [['cari', 'Nilai kunci, misalnya kode produk di D2'], ['tabel', 'Range tabel; kunci harus di kolom paling kiri'], ['kolom_ke', 'Nomor kolom hasil, dihitung dari kiri tabel (1, 2, 3…)'], ['FALSE', 'Pencocokan persis. TRUE = mencari rentang']] },
    { t: 'formula', title: 'Mencari harga produk', data: [[H('Produk'), H('Harga'), null, H('Cari'), H('Harga')], ['Kopi', rp(85000), null, 'Teh'], ['Teh', rp(45000)], ['Cokelat', rp(60000)]], cell: 'E2', formula: '=VLOOKUP(D2,A2:B4,2,FALSE)', fmt: '#,##0', caption: 'Teh dicari di kolom pertama tabel, lalu Excel mengambil kolom ke-2 dari baris itu.' },
    { t: 'compare', title: 'Kunci tabel dengan $', a: { label: 'Tanpa $', code: '=VLOOKUP(D3,A3:B5,2,FALSE)', text: 'Disalin ke bawah, tabel ikut bergeser dan baris pertama tertinggal. Hasilnya #N/A.' }, b: { label: 'Dengan $', code: '=VLOOKUP(D3,$A$2:$B$4,2,FALSE)', text: 'Hanya kunci yang bergeser. Tabel tetap utuh.' } },
    { t: 'formula', title: 'Mencari rentang nilai dengan TRUE', data: [[H('Batas'), H('Predikat'), null, H('Nilai'), H('Predikat')], [0, 'D', null, 78], [60, 'C'], [70, 'B'], [85, 'A']], cell: 'E2', formula: '=VLOOKUP(D2,A2:B5,2,TRUE)', caption: '78 tidak ada di tabel, jadi Excel mengambil batas terbesar yang tidak melebihi 78, yaitu 70. Kolom batas wajib urut naik.' },
    { t: 'formula', title: 'Pesan rapi saat tidak ketemu', data: [[H('Produk'), H('Harga'), null, H('Cari'), H('Harga')], ['Kopi', rp(85000), null, 'Susu'], ['Teh', rp(45000)], ['Cokelat', rp(60000)]], cell: 'E2', formula: '=IFNA(VLOOKUP(D2,A2:B4,2,FALSE),"Tidak ada")', caption: 'Susu tidak ada di tabel. `IFNA` mengganti #N/A dengan pesan yang lebih jelas.' },
    { t: 'points', title: 'Batasan VLOOKUP', items: [['Hanya ke kanan', 'Kolom kunci harus paling kiri.'], ['Nomor kolom kaku', 'Menyisipkan kolom bisa mengubah hasil.'], ['Ambil yang pertama', 'Data ganda hanya diambil yang paling atas.'], ['Spasi tersembunyi', '"Teh " dengan spasi tidak sama dengan "Teh". Bersihkan dengan TRIM.']] },
    { t: 'recap', items: ['Kunci di kolom pertama tabel', 'Gunakan FALSE untuk pencocokan persis', 'TRUE untuk rentang, tabel urut naik', 'Kunci range tabel dengan `$`', 'IFNA untuk pesan saat tidak ketemu', 'Untuk data baru, XLOOKUP lebih fleksibel'] },
  ];

  S['excel-table'] = [
    { t: 'cover', title: 'Excel Table', sub: 'Mengubah range biasa menjadi tabel yang tumbuh sendiri.' },
    { t: 'steps', title: 'Membuat tabel', items: [['Klik satu sel di data', 'Data harus punya baris judul.'], ['Ctrl + T', 'Pastikan "My table has headers" dicentang.'], ['Beri nama', 'Table Design → Table Name, misalnya `Penjualan`, tanpa spasi.']] },
    { t: 'points', title: 'Yang berubah setelah jadi tabel', items: [['Tumbuh otomatis', 'Baris baru di bawahnya langsung masuk ke rumus, grafik, dan PivotTable.'], ['Rumus terisi sendiri', 'Satu rumus di kolom baru langsung turun ke semua baris.'], ['Judul tetap terlihat', 'Saat menggulir, nama kolom menggantikan huruf A, B, C.'], ['Filter dan gaya', 'Langsung tersedia tanpa diatur.']] },
    { t: 'compare', title: 'Range biasa vs Excel Table', a: { label: 'Range biasa', code: '=SUM(D2:D100)', text: 'Baris ke-101 tidak ikut terhitung sampai rumusnya diubah.' }, b: { label: 'Excel Table', code: '=SUM(Penjualan[Total])', text: 'Seluruh kolom Total, berapa pun barisnya.' } },
    { t: 'table', title: 'Menulis nama kolom (structured reference)', head: ['Rumus', 'Artinya'], rows: [['`=SUM(Penjualan[Total])`', 'Jumlah seluruh kolom Total'], ['`=[@Qty]*[@Harga]`', 'Qty kali Harga di baris yang sama'], ['`=COUNTA(Penjualan[Kota])`', 'Banyak baris data'], ['`Penjualan[#Headers]`', 'Baris judul tabel']] },
    { t: 'steps', title: 'Total Row', items: [['Klik di dalam tabel', 'Tab Table Design muncul.'], ['Centang Total Row', 'Baris total muncul di paling bawah.'], ['Pilih hitungan per kolom', 'Sum, Average, Count, Max lewat panah di sel total.'], ['Ikut filter', 'Total Row memakai SUBTOTAL, jadi hanya baris yang terlihat yang dihitung.']] },
    { t: 'steps', title: 'Slicer: tombol filter yang mudah', items: [['Table Design → Insert Slicer', 'Pilih kolom, misalnya Kota.'], ['Klik tombol di slicer', 'Tabel langsung tersaring.'], ['`Ctrl` + klik', 'Memilih beberapa nilai sekaligus.'], ['Tombol hapus filter', 'Di pojok kanan atas slicer.']] },
    { t: 'recap', items: ['`Ctrl` + `T` membuat tabel', 'Beri nama tabel yang jelas, tanpa spasi', 'Rujukan memakai nama kolom, `[@Kolom]` untuk baris yang sama', 'Total Row mengikuti filter', 'Slicer membuat filter mudah diklik'] },
  ];

  S['cf-validasi'] = [
    { t: 'cover', title: 'Conditional Formatting dan Data Validation', sub: 'Menyorot yang penting dan mencegah data salah sejak diketik.' },
    { t: 'points', title: 'Mewarnai otomatis', items: [['Highlight Cells Rules', 'Lebih besar, lebih kecil, di antara, teks berisi, duplikat.'], ['Top/Bottom Rules', '10 teratas, di atas rata-rata.'], ['Data Bars dan Color Scales', 'Membandingkan besar nilai secara visual.'], ['Icon Sets', 'Panah atau lampu untuk naik-turun.']] },
    { t: 'steps', title: 'Membuat aturan sederhana', items: [['Pilih range angka', 'Misalnya kolom Stok.'], ['Home → Conditional Formatting', 'Highlight Cells Rules → Less Than.'], ['Isi batas dan warna', 'Misalnya kurang dari 20, merah muda.'], ['Kelola aturan', 'Manage Rules untuk mengubah, menghapus, atau mengatur urutan.']] },
    { t: 'formula', title: 'Seluruh baris dengan rumus', data: [[H('Produk'), H('Stok'), H('Min'), H('Sorot?')], ['Kopi', 12, 20], ['Teh', 45, 20], ['Gula', 8, 10]], cell: 'D2', formula: '=B2<C2', caption: 'Rumus yang menghasilkan TRUE akan diberi warna. Uji dulu rumusnya di sel seperti ini sebelum dipindah ke aturan.' },
    { t: 'compare', title: 'Kenapa `$B2`, bukan `B2`?', a: { label: '=B2<C2', code: 'Pilih A2:C4', text: 'Untuk sel kolom A, Excel membaca A2<B2. Kolomnya ikut bergeser, jadi warnanya acak.' }, b: { label: '=$B2<$C2', code: 'Pilih A2:C4', text: 'Kolom dikunci, baris tetap bergeser. Seluruh baris diwarnai berdasarkan kolom Stok.' } },
    { t: 'table', title: 'Jenis Data Validation', head: ['Allow', 'Membatasi isian'], rows: [['List', 'Dropdown dari daftar pilihan'], ['Whole number / Decimal', 'Angka dalam rentang tertentu'], ['Date', 'Tanggal dalam rentang tertentu'], ['Text length', 'Panjang teks, misalnya NIK 16 karakter'], ['Custom', 'Rumus apa pun yang menghasilkan TRUE']] },
    { t: 'steps', title: 'Membuat dropdown', items: [['Pilih sel tujuan', 'Misalnya kolom Kota.'], ['Data → Data Validation', 'Pilih Allow: List.'], ['Isi Source', 'Ketik `Jakarta,Bandung,Surabaya` atau rujuk range daftar.'], ['Tab Input Message dan Error Alert', 'Pesan petunjuk saat sel dipilih, dan pesan saat isian ditolak.']] },
    { t: 'formula', title: 'Validasi Custom: menolak kode ganda', data: [[H('Kode'), H('Boleh?')], ['K-01'], ['K-02'], ['K-01']], cell: 'B4', formula: '=COUNTIF($A$2:$A$4,A4)=1', caption: 'Rumus ini dipasang di Data Validation → Custom. K-01 kedua menghasilkan FALSE, jadi isiannya ditolak.' },
    { t: 'points', title: 'Batas yang perlu diketahui', items: [['Hanya saat mengetik', 'Data yang di-paste bisa melewati validasi.'], ['Circle Invalid Data', 'Data → Data Validation → Circle Invalid Data untuk menandai yang sudah terlanjur salah.'], ['Gaya Error Alert', 'Stop menolak, Warning dan Information masih mengizinkan.']] },
    { t: 'recap', items: ['CF mengubah tampilan, bukan nilai', 'Aturan rumus memakai referensi campuran `$B2`', 'Manage Rules untuk mengatur aturan', 'Validation List membuat dropdown', 'Custom untuk aturan berbasis rumus', 'Paste bisa melewati validasi'] },
  ];

  S['grafik'] = [
    { t: 'cover', title: 'Grafik yang tepat', sub: 'Pilih bentuk grafik dari pertanyaan yang ingin dijawab.' },
    { t: 'table', title: 'Pilih dari pertanyaan', head: ['Pertanyaan', 'Grafik'], rows: [['Mana yang paling besar?', 'Bar / column'], ['Bagaimana trennya?', 'Line'], ['Seberapa besar bagiannya?', 'Stacked bar, pie untuk 2–4 bagian'], ['Apakah dua hal berhubungan?', 'Scatter'], ['Bagaimana sebarannya?', 'Histogram']] },
    { t: 'compare', title: 'Pie atau bar?', a: { label: 'Pie', code: '2–4 bagian', text: 'Hanya untuk bagian dari satu keseluruhan, dengan sedikit potongan yang jelas berbeda.' }, b: { label: 'Bar', code: '5 kategori ke atas', text: 'Panjang batang lebih mudah dibandingkan daripada sudut potongan.' } },
    { t: 'steps', title: 'Membuat grafik', items: [['Pilih data beserta judulnya', 'Termasuk baris judul.'], ['Alt + F1', 'Grafik default langsung muncul di lembar ini. F11 membuatnya di sheet baru.'], ['Insert → Recommended Charts', 'Untuk memilih bentuk lain.'], ['Tombol + di samping grafik', 'Menambah judul, label data, dan legend.']] },
    { t: 'points', title: 'Bagian grafik yang perlu diatur', items: [['Judul', 'Tulis kesimpulannya, misalnya "Penjualan Jakarta naik 20%".'], ['Label data', 'Menggantikan gridline bila angkanya sedikit.'], ['Legend', 'Hapus jika hanya satu seri.'], ['Urutan', 'Urutkan bar dari besar ke kecil.']] },
    { t: 'points', title: 'Grafik yang jujur', items: [['Sumbu mulai dari nol', 'Wajib untuk bar dan column. Line boleh tidak, asal diberi label jelas.'], ['Satu pesan per grafik', 'Tulis judul sebagai kesimpulan.'], ['Kurangi hiasan', 'Hapus efek 3D, bayangan, dan gridline yang tidak perlu.'], ['Dua satuan berbeda', 'Combo chart dengan sumbu kedua, diberi label yang jelas.']] },
    { t: 'steps', title: 'Sparklines: grafik mini di dalam sel', items: [['Pilih sel tujuan', 'Misalnya kolom di kanan data bulanan.'], ['Insert → Sparklines', 'Pilih Line, Column, atau Win/Loss.'], ['Isi Data Range', 'Range angka per baris, misalnya B2:M10.'], ['Tandai titik penting', 'Sparkline → High Point dan Low Point.']] },
    { t: 'recap', items: ['Mulai dari pertanyaan', 'Bar untuk perbandingan, line untuk tren', 'Pie hanya untuk 2–4 bagian', 'Sumbu bar dimulai dari nol', 'Judul grafik berisi kesimpulan', 'Sparklines untuk tren per baris'] },
  ];

  /* =============================== MAHIR =============================== */

  S['index-match'] = [
    { t: 'cover', title: 'INDEX dan MATCH', sub: 'Pasangan lookup yang bisa mencari ke segala arah.' },
    { t: 'formula', title: 'MATCH: di posisi ke berapa?', data: [[H('Nama'), H('Divisi')], ['Rina', 'Keuangan'], ['Dimas', 'IT'], ['Sari', 'Pemasaran']], cell: 'D2', formula: '=MATCH("Sari",A2:A4,0)', caption: 'Sari ada di posisi ke-3 dalam range. Angka 0 berarti pencocokan persis.' },
    { t: 'table', title: 'Argumen ketiga MATCH', head: ['match_type', 'Artinya'], rows: [['`0`', 'Persis. Hampir selalu ini'], ['`1`', 'Nilai terbesar yang ≤ dicari, data urut naik'], ['`-1`', 'Nilai terkecil yang ≥ dicari, data urut turun']] },
    { t: 'formula', title: 'INDEX: ambil isi posisi tertentu', data: [[H('Nama'), H('Divisi')], ['Rina', 'Keuangan'], ['Dimas', 'IT'], ['Sari', 'Pemasaran']], cell: 'D2', formula: '=INDEX(B2:B4,3)', caption: 'Ambil isi baris ke-3 dari range B2:B4.' },
    { t: 'formula', title: 'Digabung: lookup ke kiri pun bisa', data: [[H('Nama'), H('ID'), null, H('Cari ID'), H('Nama')], ['Rina', 'K-01', null, 'K-03'], ['Dimas', 'K-02'], ['Sari', 'K-03']], cell: 'E2', formula: '=INDEX(A2:A4,MATCH(D2,B2:B4,0))', caption: 'MATCH mencari posisi ID, INDEX mengambil nama di posisi itu, walaupun kolom nama ada di kiri.' },
    { t: 'compare', title: 'Dibanding VLOOKUP', a: { label: 'VLOOKUP', code: '=VLOOKUP(D2,A2:C9,3,FALSE)', text: 'Nomor kolom 3 diketik manual. Menyisipkan kolom bisa merusaknya.' }, b: { label: 'INDEX + MATCH', code: '=INDEX(C2:C9,MATCH(D2,A2:A9,0))', text: 'Kolom hasil dirujuk langsung. Aman saat kolom disisipkan.' } },
    { t: 'formula', title: 'Baris dan kolom sekaligus', data: [[H('Kota'), H('Jan'), H('Feb'), H('Mar')], ['Jakarta', 120, 135, 150], ['Bandung', 90, 95, 110], ['Medan', 70, 82, 88], [], [H('Kota'), 'Bandung'], [H('Bulan'), 'Feb']], cell: 'B8', formula: '=INDEX(B2:D4,MATCH(B6,A2:A4,0),MATCH(B7,B1:D1,0))', caption: 'MATCH pertama mencari baris Bandung, MATCH kedua mencari kolom Feb. INDEX mengambil titik pertemuannya.' },
    { t: 'recap', items: ['MATCH mencari posisi, 0 untuk persis', 'INDEX mengambil isi di posisi itu', 'Tidak bergantung urutan kolom', 'Aman saat kolom disisipkan', 'Dua MATCH untuk lookup dua arah'] },
  ];

  S['xlookup'] = [
    { t: 'cover', title: 'XLOOKUP', sub: 'Lookup modern: satu fungsi untuk semua arah, dengan pesan jika data tidak ada.' },
    { t: 'big', title: 'Bentuk dasar', value: '=XLOOKUP(cari, kolom_cari, kolom_hasil)', caption: 'Kolom cari dan kolom hasil ditulis terpisah, jadi arah tidak lagi jadi masalah. Pencocokan persis secara bawaan.' },
    { t: 'formula', title: 'Mencari ke kiri tanpa trik', data: [[H('Nama'), H('ID'), null, H('Cari'), H('Nama')], ['Rina', 'K-01', null, 'K-02'], ['Dimas', 'K-02'], ['Sari', 'K-03']], cell: 'E2', formula: '=XLOOKUP(D2,B2:B4,A2:A4)', caption: 'Kolom hasil (A) ada di kiri kolom cari (B). VLOOKUP tidak bisa, XLOOKUP bisa.' },
    { t: 'formula', title: 'Kalau tidak ketemu', data: [[H('ID'), H('Nama'), null, H('Cari'), H('Hasil')], ['K-01', 'Rina', null, 'K-09'], ['K-02', 'Dimas'], ['K-03', 'Sari']], cell: 'E2', formula: '=XLOOKUP(D2,A2:A4,B2:B4,"Tidak ditemukan")', caption: 'K-09 tidak ada di tabel, jadi yang tampil adalah argumen keempat, bukan #N/A.' },
    { t: 'table', title: 'Argumen opsional lain', head: ['Argumen', 'Nilai dan artinya'], rows: [['ke-5 match_mode', '`0` persis, `-1` persis atau lebih kecil, `1` persis atau lebih besar, `2` wildcard'], ['ke-6 search_mode', '`1` dari atas, `-1` dari bawah']] },
    { t: 'formula', title: 'Rentang nilai dengan match_mode -1', data: [[H('Batas'), H('Predikat'), null, H('Nilai'), H('Predikat')], [0, 'D', null, 78], [60, 'C'], [70, 'B'], [85, 'A']], cell: 'E2', formula: '=XLOOKUP(D2,A2:A5,B2:B5,"",-1)', caption: '78 tidak ada, jadi diambil batas yang lebih kecil terdekat: 70 → B.' },
    { t: 'formula', title: 'Mencari yang terakhir', data: [[H('Tanggal'), H('Pelanggan'), H('Status')], [dt('2024-05-02'), 'Rina', 'Baru'], [dt('2024-05-09'), 'Dimas', 'Baru'], [dt('2024-05-20'), 'Rina', 'Ulang'], [], [H('Cari'), 'Rina']], cell: 'B7', formula: '=XLOOKUP(B6,B2:B4,C2:C4,,0,-1)', caption: 'Argumen keenam `-1` mencari dari bawah, jadi yang diambil transaksi terbaru Rina.' },
    { t: 'formula', title: 'Beberapa kolom sekaligus', data: [[H('ID'), H('Nama'), H('Divisi'), null, H('Cari')], ['K-01', 'Rina', 'Keuangan', null, 'K-03'], ['K-02', 'Dimas', 'IT'], ['K-03', 'Sari', 'Pemasaran']], cell: 'F2', formula: '=XLOOKUP(E2,A2:A4,B2:C4)', caption: 'Kolom hasil B2:C4 berisi dua kolom, jadi hasilnya tumpah ke dua sel: nama dan divisi.' },
    { t: 'compare', title: 'Dibanding VLOOKUP', a: { label: 'VLOOKUP', code: '=VLOOKUP(D2,A2:B4,2,FALSE)', text: 'Nomor kolom, hanya ke kanan, perlu FALSE.' }, b: { label: 'XLOOKUP', code: '=XLOOKUP(D2,A2:A4,B2:B4)', text: 'Kolom langsung dirujuk, ke segala arah, persis secara bawaan. Ada di Excel 2021 dan 365.' } },
    { t: 'recap', items: ['Pencocokan persis secara bawaan', 'Argumen ke-4 menggantikan IFNA', 'match_mode -1 untuk rentang nilai', 'search_mode -1 untuk mencari dari bawah', 'Kolom hasil boleh lebih dari satu'] },
  ];

  S['dynamic-array'] = [
    { t: 'cover', title: 'Dynamic array', sub: 'Satu rumus, banyak hasil. Hasilnya tumpah (spill) ke sel di sekitarnya.' },
    { t: 'formula', title: 'UNIQUE: daftar tanpa duplikat', data: [[H('Kota')], ['Jakarta'], ['Bandung'], ['Jakarta'], ['Surabaya'], ['Bandung']], cell: 'C2', formula: '=UNIQUE(A2:A6)', caption: 'Rumus hanya ditulis di C2. Sisanya adalah hasil spill, dan akan menyesuaikan jika data berubah.' },
    { t: 'formula', title: 'FILTER: baris yang memenuhi syarat', data: [[H('Produk'), H('Unit')], ['Kopi', 12], ['Teh', 25], ['Cokelat', 8], ['Gula', 30]], cell: 'D2', formula: '=FILTER(A2:B5,B2:B5>=12)', caption: 'Semua baris dengan unit minimal 12, lengkap dua kolom.' },
    { t: 'formula', title: 'FILTER dengan dua syarat', data: [[H('Produk'), H('Kota'), H('Unit')], ['Kopi', 'Jakarta', 12], ['Teh', 'Bandung', 25], ['Cokelat', 'Jakarta', 8], ['Gula', 'Jakarta', 30]], cell: 'E2', formula: '=FILTER(A2:A5,(B2:B5="Jakarta")*(C2:C5>=10),"Tidak ada")', caption: '`*` berarti DAN, `+` berarti ATAU. Argumen ketiga tampil bila tidak ada baris yang lolos.' },
    { t: 'formula', title: 'SORT: mengurutkan dengan rumus', data: [[H('Nilai')], [78], [92], [64], [85]], cell: 'C2', formula: '=SORT(A2:A5,1,-1)', caption: 'Kolom ke-1, urutan -1 berarti menurun, dari besar ke kecil.' },
    { t: 'formula', title: 'SORTBY: urutkan berdasarkan kolom lain', data: [[H('Nama'), H('Nilai')], ['Andi', 78], ['Bela', 92], ['Citra', 64], ['Dodi', 85]], cell: 'D2', formula: '=SORTBY(A2:A5,B2:B5,-1)', caption: 'Yang ditampilkan nama, tapi urutannya mengikuti nilai. Kolom nilai tidak perlu ikut tampil.' },
    { t: 'formula', title: 'SEQUENCE: deret angka', data: [[H('No')]], cell: 'A2', formula: '=SEQUENCE(5)', caption: '`SEQUENCE(baris, kolom, mulai, langkah)`. `SEQUENCE(5)` menghasilkan 1 sampai 5.' },
    { t: 'formula', title: 'Rumus bisa ditumpuk', data: [[H('Kota')], ['Medan'], ['Bandung'], ['Medan'], ['Jakarta'], ['Bandung']], cell: 'C2', formula: '=SORT(UNIQUE(A2:A6))', caption: 'Ambil yang unik, lalu urutkan. Cocok untuk membuat daftar kategori otomatis.' },
    { t: 'points', title: 'Merujuk hasil spill', items: [['Rujukan `C2#`', 'Tanda pagar merujuk seluruh hasil spill dari C2, berapa pun panjangnya.'], ['Contoh', '`=COUNTA(C2#)` menghitung berapa kota unik.'], ['#SPILL!', 'Muncul jika ada isi yang menghalangi area tumpahan. Kosongkan areanya.'], ['Tidak bisa di dalam Excel Table', 'Rumus spill harus diletakkan di luar tabel.']] },
    { t: 'recap', items: ['UNIQUE, FILTER, SORT, SORTBY, SEQUENCE', 'Tulis rumus di satu sel saja', 'FILTER: `*` untuk DAN, `+` untuk ATAU', '`C2#` merujuk seluruh hasil spill', 'Kosongkan area di bawahnya agar tidak #SPILL!'] },
  ];

  S['sumproduct'] = [
    { t: 'cover', title: 'SUMPRODUCT', sub: 'Mengalikan berpasangan lalu menjumlah. Sekaligus cara menghitung dengan kondisi rumit.' },
    { t: 'formula', title: 'Kali per baris lalu jumlah', data: [[H('Produk'), H('Qty'), H('Harga')], ['Kopi', 12, rp(85000)], ['Teh', 20, rp(45000)], ['Cokelat', 15, rp(60000)]], cell: 'C5', formula: '=SUMPRODUCT(B2:B4,C2:C4)', fmt: '#,##0', caption: '12 × 85,000 + 20 × 45,000 + 15 × 60,000, dalam satu sel tanpa kolom bantu.' },
    { t: 'formula', title: 'Rata-rata berbobot', data: [[H('Komponen'), H('Nilai'), H('Bobot')], ['Tugas', 80, pct(0.3)], ['UTS', 75, pct(0.3)], ['UAS', 90, pct(0.4)]], cell: 'C5', formula: '=SUMPRODUCT(B2:B4,C2:C4)', caption: 'Setiap nilai dikalikan bobotnya, lalu dijumlah. Bobot totalnya 100%.' },
    { t: 'formula', title: 'Bobot yang totalnya bukan 100%', data: [[H('Mata kuliah'), H('Nilai'), H('SKS')], ['Kalkulus', 3.5, 4], ['Statistika', 4, 3], ['Bahasa', 3, 2]], cell: 'C5', formula: '=SUMPRODUCT(B2:B4,C2:C4)/SUM(C2:C4)', fmt: '0.00', caption: 'Inilah cara menghitung IPK: nilai × SKS dijumlah, lalu dibagi total SKS.' },
    { t: 'formula', title: 'Syarat sebagai array', data: [[H('Kota'), H('Unit')], ['Jakarta', 12], ['Bandung', 20], ['Jakarta', 25], ['Surabaya', 8]], cell: 'D2', formula: '=SUMPRODUCT((A2:A5="Jakarta")*B2:B5)', caption: 'Perbandingan menghasilkan TRUE/FALSE, yang saat dikalikan menjadi 1/0. Hanya baris Jakarta yang terhitung.' },
    { t: 'formula', title: 'Syarat rumit: ATAU dan bagian teks', data: [[H('Kode'), H('Kota'), H('Unit')], ['JKT-01', 'Jakarta', 12], ['BDG-02', 'Bandung', 20], ['JKT-03', 'Jakarta', 25], ['SBY-04', 'Surabaya', 8]], cell: 'E2', formula: '=SUMPRODUCT(((B2:B5="Bandung")+(B2:B5="Surabaya"))*C2:C5)', caption: '`+` berarti ATAU. Syarat yang SUMIFS tidak bisa langsung, misalnya `LEFT(A2:A5,3)="JKT"`, juga bisa ditulis begini.' },
    { t: 'compare', title: 'SUMIFS vs SUMPRODUCT', a: { label: 'SUMIFS', code: '=SUMIFS(C2:C5,B2:B5,"Jakarta")', text: 'Lebih cepat dan mudah dibaca. Pakai ini untuk syarat DAN yang biasa.' }, b: { label: 'SUMPRODUCT', code: '=SUMPRODUCT((B2:B5="Jakarta")*C2:C5)', text: 'Untuk syarat ATAU, fungsi pada range, atau perkalian antar kolom.' } },
    { t: 'recap', items: ['Kali berpasangan, lalu jumlah', 'Ukuran semua range harus sama', 'Rata-rata berbobot dibagi total bobot', 'Syarat dikalikan (`*` DAN, `+` ATAU)', 'Untuk kasus biasa, SUMIFS lebih mudah dibaca'] },
  ];

  S['error-handling'] = [
    { t: 'cover', title: 'Menangani error', sub: 'Membaca arti setiap error, lalu menanganinya dengan rapi.' },
    { t: 'table', title: 'Arti kode error', head: ['Error', 'Penyebab umum'], rows: [['`#DIV/0!`', 'Pembagian dengan nol atau sel kosong'], ['`#N/A`', 'Data yang dicari tidak ditemukan'], ['`#VALUE!`', 'Jenis data salah, misalnya teks dikali angka'], ['`#REF!`', 'Sel yang dirujuk sudah dihapus'], ['`#NAME?`', 'Nama fungsi salah ketik atau teks tanpa kutip'], ['`#NUM!`', 'Angka tidak mungkin, misalnya akar dari bilangan negatif'], ['`#SPILL!`', 'Area hasil spill terhalang'], ['`#####`', 'Bukan error: kolom terlalu sempit']] },
    { t: 'formula', title: 'Contoh #VALUE!', data: [[H('Qty'), H('Harga'), H('Total')], [12, rp(85000)], ['dua', rp(45000)]], cell: 'C3', formula: '=A3*B3', caption: '"dua" adalah teks. Perbaiki datanya menjadi angka 2, jangan disembunyikan.' },
    { t: 'formula', title: 'IFERROR: ganti error dengan nilai lain', data: [[H('Target'), H('Realisasi'), H('Capaian')], [100, 120], [0, 50], [80, 75]], cell: 'C3', formula: '=IFERROR(B3/A3,"-")', caption: 'Target 0 membuat pembagian error. IFERROR menggantinya dengan tanda strip.' },
    { t: 'formula', title: 'IFNA untuk lookup', data: [[H('ID'), H('Nama'), null, H('Cari'), H('Hasil')], ['K-01', 'Rina', null, 'K-07'], ['K-02', 'Dimas']], cell: 'E2', formula: '=IFNA(VLOOKUP(D2,A2:B3,2,FALSE),"Tidak ada")', caption: 'Hanya #N/A yang diganti. Error lain, misalnya #REF! karena tabel terhapus, tetap terlihat.' },
    { t: 'compare', title: 'IFERROR atau IFNA?', a: { label: 'IFERROR', code: '=IFERROR(rumus, "-")', text: 'Menangkap semua jenis error, termasuk salah ketik yang seharusnya diperbaiki.' }, b: { label: 'IFNA', code: '=IFNA(XLOOKUP(...), "Tidak ada")', text: 'Hanya menangkap #N/A. Lebih aman untuk lookup.' } },
    { t: 'steps', title: 'Melacak sumber error', items: [['Klik sel yang error', 'Ikon peringatan kuning memberi petunjuk singkat.'], ['Formulas → Trace Precedents', 'Panah menunjukkan sel yang dipakai rumus ini.'], ['Formulas → Evaluate Formula', 'Menjalankan rumus selangkah demi selangkah.'], ['Pilih bagian rumus, tekan F9', 'Melihat hasil bagian itu. Tekan Esc agar rumus tidak berubah.'], ['Trace Dependents', 'Melihat sel lain yang ikut terdampak.']] },
    { t: 'recap', items: ['Baca dulu jenis errornya', '`#####` hanya kolom yang terlalu sempit', 'Perbaiki penyebab sebelum menyembunyikan', 'IFNA untuk lookup, IFERROR seperlunya', 'Trace Precedents dan Evaluate Formula untuk menelusuri'] },
  ];

  S['let-lambda'] = [
    { t: 'cover', title: 'LET dan LAMBDA', sub: 'Memberi nama pada bagian rumus, lalu membuat fungsi buatan sendiri.' },
    { t: 'big', title: 'Nama dalam rumus', value: '=LET(nama, nilai, perhitungan)', caption: 'Hitung sekali, beri nama, lalu pakai berkali-kali. Pasangan nama-nilai boleh lebih dari satu.' },
    { t: 'formula', title: 'Diskon untuk transaksi besar', data: [[H('Qty'), H('Harga'), H('Bayar')], [20, rp(85000)], [12, rp(45000)]], cell: 'C2', formula: '=LET(total,A2*B2,IF(total>1000000,total*0.9,total))', fmt: '#,##0', caption: '`total` dihitung sekali lalu dipakai tiga kali. Rumus lebih pendek dan lebih mudah dibaca.' },
    { t: 'compare', title: 'Tanpa LET vs dengan LET', a: { label: 'Tanpa LET', code: '=IF(A2*B2>1000000,A2*B2*0.9,A2*B2)', text: '`A2*B2` ditulis tiga kali. Jika rumusnya berubah, ketiganya harus diubah.' }, b: { label: 'Dengan LET', code: '=LET(total,A2*B2,IF(total>1000000,total*0.9,total))', text: 'Cukup diubah di satu tempat.' } },
    { t: 'formula', title: 'Beberapa nama sekaligus', data: [[H('Nilai')], [78], [92], [64], [85]], cell: 'C2', formula: '=LET(rata,AVERAGE(A2:A5),maks,MAX(A2:A5),maks-rata)', caption: 'Dua nama, `rata` dan `maks`, lalu perhitungan terakhir memakai keduanya: selisih nilai tertinggi dari rata-rata.' },
    { t: 'points', title: 'Kapan LET berguna', items: [['Bagian yang diulang', 'Lookup atau perhitungan yang sama dipakai beberapa kali.'], ['Rumus panjang', 'Nama seperti `total` atau `pajak` membuat rumus seperti kalimat.'], ['Aturan nama', 'Tidak boleh mirip alamat sel seperti `A1`, dan tidak boleh berspasi.']] },
    { t: 'steps', title: 'LAMBDA: membuat fungsi sendiri', items: [['Tulis dan uji', '`=LAMBDA(x, x*1.11)(100)` di sebuah sel.'], ['Formulas → Name Manager', 'Buat nama baru, misalnya `PPN`.'], ['Isi Refers to', 'Dengan `=LAMBDA(x, x*1.11)`.'], ['Pakai seperti fungsi biasa', '`=PPN(B2)` di sel mana pun dalam workbook.']] },
    { t: 'points', title: 'Tentang LAMBDA', items: [['Parameter dulu, perhitungan terakhir', '`=LAMBDA(harga, qty, harga*qty)`.'], ['Hanya di workbook itu', 'Fungsi tersimpan di Name Manager file tersebut.'], ['Versi Excel', 'LET dan LAMBDA tersedia di Excel 365 dan Excel 2024.']] },
    { t: 'recap', items: ['LET memberi nama pada nilai antara', 'Mengurangi perhitungan berulang', 'Boleh beberapa pasangan nama-nilai', 'LAMBDA membuat fungsi sendiri', 'Simpan LAMBDA lewat Name Manager'] },
  ];

  S['pivottable'] = [
    { t: 'cover', title: 'PivotTable', sub: 'Meringkas ribuan baris dalam beberapa klik, tanpa rumus.' },
    { t: 'steps', title: 'Membuat PivotTable', items: [['Klik satu sel di data', 'Lebih baik lagi jika data sudah menjadi Excel Table.'], ['Insert → PivotTable', 'Pilih New Worksheet.'], ['Seret field ke area', 'Rows, Columns, Values, Filters.']] },
    { t: 'table', title: 'Empat area PivotTable', head: ['Area', 'Isinya'], rows: [['Rows', 'Kategori yang jadi baris, misalnya Kota'], ['Columns', 'Kategori yang jadi kolom, misalnya Produk'], ['Values', 'Angka yang diringkas: Sum, Count, Average'], ['Filters', 'Saringan untuk seluruh tabel']] },
    { t: 'formula', title: 'Yang dikerjakan PivotTable, versi rumus', data: [[H('Kota'), H('Penjualan')], ['Jakarta', rp(1020000)], ['Bandung', rp(900000)], ['Jakarta', rp(1125000)], ['Bandung', rp(680000)]], cell: 'D2', formula: '=SUMIF(A2:A5,"Jakarta",B2:B5)', fmt: '#,##0', caption: 'Pivot dengan Kota di Rows dan Penjualan di Values menghitung ini untuk setiap kota sekaligus.' },
    { t: 'steps', title: 'Mengganti jenis hitungan', items: [['Klik angka di area Values', 'Lalu klik kanan.'], ['Value Field Settings', 'Pilih Sum, Count, Average, Max, atau Min.'], ['Number Format', 'Atur format ribuan dari tombol di jendela yang sama.'], ['Perhatikan "Count of"', 'Jika kolom angka berisi teks atau sel kosong, Excel memakai Count, bukan Sum.']] },
    { t: 'table', title: 'Show Values As', head: ['Pilihan', 'Menjawab'], rows: [['% of Grand Total', 'Berapa porsi tiap kota dari total?'], ['% of Column Total', 'Porsi di dalam tiap kolom'], ['Difference From', 'Naik-turun dibanding bulan sebelumnya'], ['Running Total In', 'Total kumulatif dari awal tahun']] },
    { t: 'steps', title: 'Kelompokkan tanggal', items: [['Taruh Tanggal di Rows', 'Excel baru sering mengelompokkannya otomatis.'], ['Klik kanan salah satu tanggal', 'Pilih Group.'], ['Pilih Months dan Years', 'Pilih keduanya agar Januari 2023 dan Januari 2024 tidak tergabung.']] },
    { t: 'points', title: 'Refresh', items: [['Tidak berubah sendiri', 'PivotTable menyimpan salinan data. Setelah data berubah, klik kanan → Refresh.'], ['`Alt` + `F5`', 'Refresh pivot yang aktif.'], ['`Ctrl` + `Alt` + `F5`', 'Refresh All: semua pivot dan koneksi data.'], ['Data baru di bawah', 'Ikut masuk otomatis hanya jika sumbernya Excel Table.']] },
    { t: 'recap', items: ['Data rapi dulu, baru pivot', 'Rows dan Columns untuk kategori, Values untuk angka', 'Value Field Settings mengganti Sum/Count/Average', 'Show Values As untuk persentase', 'Group tanggal per bulan dan tahun', 'Refresh setelah data berubah'] },
  ];

  S['power-query'] = [
    { t: 'cover', title: 'Power Query dan alur kerja dashboard', sub: 'Membersihkan data sekali, lalu cukup menekan Refresh setiap bulan.' },
    { t: 'steps', title: 'Memulai Power Query', items: [['Data → Get Data', 'From File → From Workbook, From Text/CSV, atau From Folder.'], ['Atau From Table/Range', 'Untuk data yang sudah ada di file ini.'], ['Transform Data', 'Membuka Power Query Editor, bukan langsung memuat.'], ['Close & Load To', 'Pilih Table, PivotTable Report, atau Only Create Connection.']] },
    { t: 'table', title: 'Langkah yang sering dipakai', head: ['Transformasi', 'Kegunaan'], rows: [['Remove Rows', 'Membuang baris kosong atau judul ganda'], ['Use First Row as Headers', 'Menjadikan baris pertama sebagai judul'], ['Change Type', 'Memastikan tanggal dan angka benar'], ['Transform → Format → Trim', 'Membuang spasi berlebih'], ['Split Column', 'Memecah satu kolom jadi beberapa'], ['Replace Values', 'Mengganti nilai salah ketik'], ['Fill Down', 'Mengisi sel kosong dengan nilai di atasnya'], ['Group By', 'Meringkas seperti PivotTable']] },
    { t: 'compare', title: 'Unpivot: dari melebar menjadi memanjang', a: { label: 'Sebelum', code: 'Kota | Jan | Feb | Mar', text: 'Satu kolom per bulan. Sulit difilter dan di-pivot.' }, b: { label: 'Sesudah', code: 'Kota | Bulan | Nilai', text: 'Pilih kolom Kota → Unpivot Other Columns. Siap untuk PivotTable.' } },
    { t: 'compare', title: 'Menggabungkan tabel', a: { label: 'Append', code: 'Jan + Feb + Mar', text: 'Menumpuk tabel ke bawah. Kolomnya harus sama.' }, b: { label: 'Merge', code: 'Penjualan ← Produk', text: 'Menambah kolom dari tabel lain berdasarkan kunci, seperti VLOOKUP.' } },
    { t: 'big', title: 'Setiap langkah tercatat', value: 'Applied Steps', caption: 'Power Query mengingat semua langkah. Data bulan baru cukup diganti, lalu Refresh All.' },
    { t: 'steps', title: 'Dashboard yang bisa di-refresh', items: [['Data mentah', 'File sumber, tidak diedit manual.'], ['Power Query', 'Membersihkan dan menggabungkan.'], ['Lembar perhitungan', 'PivotTable atau SUMIFS.'], ['Dashboard', 'KPI, 2–4 grafik, dan Slicer.'], ['Bulan berikutnya', 'Ganti file sumber, tekan `Ctrl` + `Alt` + `F5`.']] },
    { t: 'recap', items: ['Jangan edit data mentah', 'Get Data → Transform Data untuk membuka editor', 'Transformasi tercatat di Applied Steps', 'Unpivot untuk data bulanan melebar', 'Append menumpuk, Merge menyamping', 'Refresh All memperbarui semuanya'] },
  ];

  global.SLIDES = S;
})(window);
