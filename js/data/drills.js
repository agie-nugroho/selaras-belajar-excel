/*
 * Latihan per fungsi: satu fungsi, beberapa soal pendek berlatar pekerjaan kantor.
 * Bentuk soal sama dengan latihan di pelajaran (lihat lessons.js), ditambah:
 *   role  admin | analis | keuangan | sales   (jalur kerja yang paling relevan)
 *   lv    Mudah | Sedang | Sulit
 * Jawaban dihitung dari "solution" oleh mesin rumus, jadi tidak ada angka manual.
 * Dimuat terpisah oleh app.js (lazyData 'drills').
 */
(function (global) {
  'use strict';

  const XL = global.XL;
  const { table, putAll, H, RP, DT, PCT } = global.CURRICULUM.kit;
  const d = XL.dateSerial;

  /** Satu soal. Data diberi label di sel tertentu lewat "labels". */
  const S = (o) => {
    if (o.labels) { putAll(o.data, o.labels.map(([a, v]) => [a, H(v)])); delete o.labels; }
    return o;
  };

  /* ---------------- Data kecil yang dipakai ulang ---------------- */

  const TRX = () => table(['Tanggal', 'Sales', 'Kota', 'Produk', 'Nilai'], [
    [d('2025-02-03'), 'Andi', 'Jakarta', 'Kopi', 1250000],
    [d('2025-02-04'), 'Bela', 'Bandung', 'Teh', 640000],
    [d('2025-02-05'), 'Citra', 'Surabaya', 'Kopi', 980000],
    [d('2025-02-07'), 'Andi', 'Bandung', 'Cokelat', 455000],
    [d('2025-02-10'), 'Bela', 'Jakarta', 'Kopi', 1710000],
    [d('2025-02-11'), 'Andi', 'Jakarta', 'Teh', 520000],
    [d('2025-02-13'), 'Citra', 'Bandung', 'Kopi', 1120000],
    [d('2025-02-17'), 'Bela', 'Surabaya', 'Cokelat', 760000],
    [d('2025-02-19'), 'Andi', 'Surabaya', 'Kopi', 1340000],
    [d('2025-02-21'), 'Citra', 'Jakarta', 'Teh', 395000],
  ], [DT, null, null, null, RP]);
  const TRX_W = [88, 60, 76, 64, 92, 24];

  const SPEND = () => table(['Tanggal', 'Kategori', 'Nominal'], [
    [d('2025-01-06'), 'Transport', 185000],
    [d('2025-01-09'), 'Konsumsi', 420000],
    [d('2025-01-14'), 'ATK', 265000],
    [d('2025-01-20'), 'Transport', 240000],
    [d('2025-01-27'), 'Konsumsi', 310000],
    [d('2025-02-03'), 'ATK', 150000],
    [d('2025-02-10'), 'Transport', 95000],
    [d('2025-02-17'), 'Konsumsi', 515000],
    [d('2025-02-24'), 'Transport', 130000],
  ], [DT, null, RP]);

  const STAFF = () => table(['ID', 'Nama', 'Divisi', 'Ekstensi'], [
    ['K-104', 'Rina', 'Keuangan', 211],
    ['P-212', 'Dimas', 'Pemasaran', 305],
    ['O-087', 'Sari', 'Operasional', 118],
    ['K-118', 'Bayu', 'Keuangan', 214],
    ['T-301', 'Lala', 'Teknologi', 402],
    ['H-020', 'Yudi', 'HR', 120],
  ]);

  /* ---------------- Kategori dan fungsi ---------------- */

  const categories = [
    {
      id: 'dasar', name: 'Hitung Dasar', level: 'pemula',
      desc: 'Total, rata-rata, jumlah data, nilai terbesar dan terkecil. Dipakai hampir di setiap laporan.',
      fns: [
        {
          name: 'SUM', use: 'Total pengeluaran, omzet, atau gaji dalam satu rumus.',
          soal: [
            S({ title: 'Total belanja ATK', role: 'admin', lv: 'Mudah', prompt: 'Kamu diminta merekap belanja ATK bulan ini untuk diajukan ke atasan. Di <code>B7</code>, hitung total biaya semua barang.', data: table(['Barang', 'Biaya'], [['Kertas HVS', 245000], ['Tinta printer', 380000], ['Map plastik', 60000], ['Pulpen', 85000], ['Stapler', 120000]], [null, RP]), labels: [['A7', 'Total']], answer: 'B7', answerFormat: RP, requires: ['SUM'], solution: '=SUM(B2:B6)', widths: [110, 96], hint: 'Ketik =SUM( lalu blok B2 sampai B6.', explain: 'Kalau ada barang baru di tengah range, totalnya ikut berubah.' }),
            S({ title: 'Omzet bulanan per sales', role: 'sales', lv: 'Mudah', prompt: 'Supervisor ingin tahu omzet sebulan tiap sales. Di <code>F2</code>, jumlahkan penjualan minggu 1 sampai 4 untuk Andi, lalu salin sampai <code>F4</code>.', data: table(['Sales', 'Minggu 1', 'Minggu 2', 'Minggu 3', 'Minggu 4', 'Total'], [['Andi', 4200000, 3850000, 5100000, 4600000], ['Bela', 3900000, 4450000, 4100000, 5250000], ['Citra', 5600000, 4900000, 3700000, 4300000]], [null, RP, RP, RP, RP]), answer: 'F2', fill: 'F4', answerFormat: RP, requires: ['SUM'], solution: '=SUM(B2:E2)', widths: [60, 86, 86, 86, 86, 96], hint: 'Range satu baris: B2:E2. Saat disalin ke bawah, barisnya ikut bergeser.', explain: 'Referensi relatif membuat satu rumus cukup untuk semua baris.' }),
            S({ title: 'Total biaya gaji', role: 'keuangan', lv: 'Sedang', prompt: 'Bagian keuangan butuh total biaya gaji bulan ini, termasuk tunjangan dan lembur. Di <code>B8</code>, jumlahkan semua angka di <code>B2:D6</code> dengan satu rumus.', data: table(['Nama', 'Gaji Pokok', 'Tunjangan', 'Lembur'], [['Rina', 6500000, 750000, 420000], ['Dimas', 5800000, 600000, 0], ['Sari', 5200000, 600000, 310000], ['Bayu', 7100000, 900000, 0], ['Lala', 6900000, 750000, 560000]], [null, RP, RP, RP]), labels: [['A8', 'Total biaya']], answer: 'B8', answerFormat: RP, requires: ['SUM'], solution: '=SUM(B2:D6)', widths: [84, 96, 90, 84], hint: 'SUM bisa menerima range dua dimensi: dari pojok kiri atas sampai pojok kanan bawah.', explain: 'Satu range B2:D6 sudah mencakup tiga kolom sekaligus, tanpa perlu menjumlah per kolom.' }),
          ],
        },
        {
          name: 'AVERAGE', use: 'Rata-rata nilai, rating, atau penjualan.',
          soal: [
            S({ title: 'Rata-rata rating produk', role: 'analis', lv: 'Mudah', prompt: 'Tim produk ingin satu angka ringkas dari ulasan pelanggan. Di <code>B8</code>, hitung rata-rata rating.', data: table(['Produk', 'Rating'], [['Kopi Susu', 4.5], ['Teh Melati', 3.8], ['Cokelat', 4.2], ['Matcha', 4.9], ['Kopi Hitam', 3.5], ['Lemon Tea', 4.0]]), labels: [['A8', 'Rata-rata']], answer: 'B8', answerFormat: '0.00', requires: ['AVERAGE'], solution: '=AVERAGE(B2:B7)', widths: [96, 64], hint: '=AVERAGE(B2:B7)', explain: 'AVERAGE menjumlahkan lalu membagi dengan banyaknya angka.' }),
            S({ title: 'Rata-rata jam lembur', role: 'admin', lv: 'Mudah', prompt: 'Data lembur Sari belum masuk. Di <code>B8</code>, hitung rata-rata jam lembur dari <code>B2:B6</code>. Perhatikan bagaimana sel kosong diperlakukan.', data: table(['Nama', 'Jam Lembur'], [['Rina', 6], ['Dimas', 10], ['Sari', null], ['Bayu', 4], ['Lala', 8]]), labels: [['A8', 'Rata-rata']], answer: 'B8', answerFormat: '0.0', requires: ['AVERAGE'], solution: '=AVERAGE(B2:B6)', widths: [72, 90], hint: 'Pakai range penuh B2:B6. AVERAGE mengabaikan sel kosong.', explain: 'Sel kosong tidak dihitung, jadi pembaginya 4 orang. Kalau Sari memang tidak lembur, isi 0 supaya ikut dihitung.' }),
            S({ title: 'Rata-rata per kuartal', role: 'sales', lv: 'Sedang', prompt: 'Di <code>E2</code>, hitung rata-rata penjualan bulanan Andi selama Januari sampai Maret, lalu salin sampai <code>E4</code>.', data: table(['Sales', 'Jan', 'Feb', 'Mar', 'Rata-rata'], [['Andi', 17500000, 19200000, 21100000], ['Bela', 18400000, 16900000, 20300000], ['Citra', 15800000, 18700000, 17600000]], [null, RP, RP, RP]), answer: 'E2', fill: 'E4', answerFormat: RP, requires: ['AVERAGE'], solution: '=AVERAGE(B2:D2)', widths: [60, 92, 92, 92, 96], hint: 'Range satu baris B2:D2, lalu salin ke bawah.', explain: 'Rata-rata bulanan lebih adil dibanding total kalau jumlah bulannya berbeda.' }),
          ],
        },
        {
          name: 'COUNT', use: 'Menghitung sel yang berisi angka.',
          soal: [
            S({ title: 'Peserta yang sudah tes', role: 'admin', lv: 'Mudah', prompt: 'Sebagian pelamar belum mengikuti tes, kolomnya masih bertulisan "belum". Di <code>B9</code>, hitung berapa pelamar yang sudah punya nilai.', data: table(['Pelamar', 'Nilai Tes'], [['Ayu', 78], ['Rizky', 'belum'], ['Hana', 85], ['Fajar', 90], ['Nadia', 'belum'], ['Tomi', 66], ['Wulan', 72]]), labels: [['A9', 'Sudah tes']], answer: 'B9', requires: ['COUNT'], solution: '=COUNT(B2:B8)', widths: [72, 76], hint: 'COUNT hanya menghitung angka, teks "belum" dilewati.', explain: 'COUNT cocok untuk menghitung data yang sudah terisi angka.' }),
            S({ title: 'Invoice yang sudah bernominal', role: 'keuangan', lv: 'Mudah', prompt: 'Nominal invoice yang kosong berarti belum ditagih. Di <code>C10</code>, hitung jumlah invoice yang sudah punya nominal.', data: table(['Invoice', 'Pelanggan', 'Nominal'], [['INV-031', 'PT Sinar', 4500000], ['INV-032', 'CV Maju', null], ['INV-033', 'PT Laut', 2750000], ['INV-034', 'Toko Abadi', 1200000], ['INV-035', 'PT Sinar', null], ['INV-036', 'CV Karya', 3300000], ['INV-037', 'Toko Abadi', 980000]], [null, null, RP]), labels: [['B10', 'Sudah ditagih']], answer: 'C10', requires: ['COUNT'], solution: '=COUNT(C2:C8)', widths: [72, 92, 92], hint: '=COUNT(C2:C8)', explain: 'Sel kosong tidak dihitung oleh COUNT.' }),
          ],
        },
        {
          name: 'COUNTA', use: 'Menghitung sel yang tidak kosong, termasuk teks.',
          soal: [
            S({ title: 'Jumlah pendaftar rapat', role: 'admin', lv: 'Mudah', prompt: 'Daftar hadir rapat diisi dari baris 2 ke bawah, dan masih ada baris kosong di bawahnya. Di <code>D2</code>, hitung jumlah nama di <code>A2:A12</code>.', data: table(['Nama', 'Divisi', null, 'Jumlah'], [['Rina', 'Keuangan'], ['Dimas', 'Pemasaran'], ['Sari', 'Operasional'], ['Bayu', 'Keuangan'], ['Lala', 'Teknologi'], ['Yudi', 'HR'], ['Wulan', 'Pemasaran']]), answer: 'D2', requires: ['COUNTA'], solution: '=COUNTA(A2:A12)', size: [13, 5], widths: [72, 92, 24, 72], hint: 'COUNTA menghitung sel yang berisi apa saja, termasuk teks.', explain: 'Range sengaja dibuat lebih panjang supaya pendaftar baru langsung ikut terhitung.' }),
            S({ title: 'Responden tanpa email', role: 'analis', lv: 'Sedang', prompt: 'Di survei pelanggan, email boleh dikosongkan. Di <code>E2</code>, hitung berapa responden yang <strong>tidak</strong> mengisi email.', data: table(['Responden', 'Email', null, null, 'Tanpa email'], [['R-01', 'ayu@contoh.id'], ['R-02', null], ['R-03', 'hana@contoh.id'], ['R-04', null], ['R-05', null], ['R-06', 'tomi@contoh.id'], ['R-07', 'nadia@contoh.id'], ['R-08', null]]), answer: 'E2', requires: ['COUNTA'], solution: '=COUNTA(A2:A9)-COUNTA(B2:B9)', widths: [80, 120, 24, 24, 92], hint: 'Jumlah responden dikurangi jumlah email yang terisi. Keduanya bisa dihitung dengan COUNTA.', explain: 'Selisih dua COUNTA memberi jumlah data yang kosong. COUNTBLANK juga bisa dipakai.' }),
          ],
        },
        {
          name: 'MAX', use: 'Nilai terbesar: transaksi tertinggi atau tanggal terbaru.',
          soal: [
            S({ title: 'Transaksi terbesar', role: 'sales', lv: 'Mudah', prompt: 'Di <code>H2</code>, cari nilai transaksi terbesar bulan ini dari kolom Nilai.', data: TRX(), labels: [['H1', 'Terbesar']], answer: 'H2', answerFormat: RP, requires: ['MAX'], solution: '=MAX(E2:E11)', widths: TRX_W.concat([24, 92]), hint: '=MAX(E2:E11)', explain: 'MAX mengembalikan nilainya. Untuk tahu siapa sales-nya, pakai lookup.' }),
            S({ title: 'Pembelian terakhir', role: 'admin', lv: 'Sedang', prompt: 'Tanggal di Excel sebenarnya angka. Di <code>E2</code>, cari tanggal pembelian ATK paling baru.', data: SPEND(), labels: [['E1', 'Terakhir']], answer: 'E2', answerFormat: DT, requires: ['MAX'], solution: '=MAX(A2:A10)', widths: [88, 80, 86, 24, 92], hint: 'Tanggal terbaru adalah angka terbesar di kolom tanggal.', explain: 'Karena tanggal disimpan sebagai angka, MAX dan MIN juga bekerja untuk tanggal.' }),
          ],
        },
        {
          name: 'MIN', use: 'Nilai terkecil: harga termurah atau stok paling sedikit.',
          soal: [
            S({ title: 'Penawaran termurah', role: 'keuangan', lv: 'Mudah', prompt: 'Lima vendor mengirim penawaran untuk pengadaan kursi kantor. Di <code>B8</code>, cari harga penawaran termurah.', data: table(['Vendor', 'Penawaran'], [['Vendor A', 18750000], ['Vendor B', 17900000], ['Vendor C', 19300000], ['Vendor D', 18200000], ['Vendor E', 18050000]], [null, RP]), labels: [['A8', 'Termurah']], answer: 'B8', answerFormat: RP, requires: ['MIN'], solution: '=MIN(B2:B6)', widths: [80, 96], hint: '=MIN(B2:B6)', explain: 'Harga termurah belum tentu pilihan terbaik, tapi jadi patokan negosiasi.' }),
            S({ title: 'Rentang nilai transaksi', role: 'analis', lv: 'Sedang', prompt: 'Di <code>H2</code>, hitung rentang nilai transaksi, yaitu selisih nilai terbesar dan terkecil.', data: TRX(), labels: [['H1', 'Rentang']], answer: 'H2', answerFormat: RP, requires: ['MAX', 'MIN'], solution: '=MAX(E2:E11)-MIN(E2:E11)', widths: TRX_W.concat([24, 92]), hint: 'MAX(...) dikurangi MIN(...) dengan range yang sama.', explain: 'Rentang adalah ukuran sebaran paling sederhana, tapi mudah terpengaruh satu nilai ekstrem.' }),
          ],
        },
      ],
    },
    {
      id: 'angka', name: 'Pembulatan & Angka', level: 'pemula',
      desc: 'Membulatkan rupiah, menghitung kebutuhan kemasan, dan sisa bagi.',
      fns: [
        {
          name: 'ROUND', use: 'Membulatkan ke rupiah, ke ribuan, atau ke jumlah desimal tertentu.',
          soal: [
            S({ title: 'PPN dibulatkan ke rupiah', role: 'keuangan', lv: 'Mudah', prompt: 'PPN 11% sering menghasilkan sen. Di <code>C2</code>, hitung PPN dari harga di <code>B2</code> dan bulatkan ke rupiah terdekat. Salin sampai <code>C5</code>.', data: table(['Barang', 'Harga', 'PPN 11%'], [['Monitor', 1575350], ['Keyboard', 289990], ['Mouse', 154500], ['Headset', 412750]], [null, RP]), answer: 'C2', fill: 'C5', answerFormat: RP, requires: ['ROUND'], solution: '=ROUND(B2*11%,0)', widths: [80, 92, 86], hint: 'ROUND(B2*11%, 0). Angka 0 artinya tanpa desimal.', explain: 'Membulatkan di rumus membuat total yang dijumlah sama dengan yang tercetak di faktur.' }),
            S({ title: 'Rata-rata satu desimal', role: 'analis', lv: 'Mudah', prompt: 'Laporan hanya menampilkan satu angka di belakang koma. Di <code>B8</code>, hitung rata-rata skor kepuasan lalu bulatkan ke 1 desimal dalam satu rumus.', data: table(['Cabang', 'Skor'], [['Jakarta', 8.37], ['Bandung', 7.92], ['Surabaya', 8.61], ['Medan', 7.48], ['Makassar', 8.05], ['Semarang', 7.76]]), labels: [['A8', 'Rata-rata']], answer: 'B8', answerFormat: '0.0', requires: ['ROUND', 'AVERAGE'], solution: '=ROUND(AVERAGE(B2:B7),1)', widths: [80, 60], hint: 'Bungkus AVERAGE dengan ROUND: ROUND(AVERAGE(...), 1).', explain: 'Format sel hanya mengubah tampilan, sedangkan ROUND benar-benar mengubah nilainya.' }),
            S({ title: 'Harga jual ke ribuan', role: 'sales', lv: 'Sedang', prompt: 'Harga jual dibulatkan ke ribuan terdekat supaya mudah dibaca di katalog. Di <code>C2</code>, bulatkan harga di <code>B2</code> ke ribuan, lalu salin sampai <code>C5</code>.', data: table(['Produk', 'Harga Hitung', 'Harga Katalog'], [['Kopi 250 g', 68450], ['Teh 100 g', 32700], ['Cokelat 200 g', 54480], ['Matcha 100 g', 87520]], [null, RP]), answer: 'C2', fill: 'C5', answerFormat: RP, requires: ['ROUND'], solution: '=ROUND(B2,-3)', widths: [92, 96, 100], hint: 'Digit negatif membulatkan ke kiri koma: -3 berarti ke ribuan.', explain: 'ROUND(angka, -3) membulatkan ke ribuan, -2 ke ratusan.' }),
          ],
        },
        {
          name: 'ROUNDUP', use: 'Membulatkan ke atas: jumlah dus, kendaraan, atau kemasan yang dibutuhkan.',
          soal: [
            S({ title: 'Dus kertas yang dipesan', role: 'admin', lv: 'Mudah', prompt: 'Satu dus berisi 5 rim kertas. Di <code>C2</code>, hitung berapa dus yang harus dipesan untuk kebutuhan rim di <code>B2</code>, lalu salin sampai <code>C5</code>.', data: table(['Divisi', 'Kebutuhan Rim', 'Dus'], [['Keuangan', 12], ['HR', 7], ['Pemasaran', 15], ['Operasional', 9]]), answer: 'C2', fill: 'C5', requires: ['ROUNDUP'], solution: '=ROUNDUP(B2/5,0)', widths: [96, 104, 56], hint: 'Bagi dengan 5, lalu bulatkan ke atas tanpa desimal.', explain: 'Kebutuhan 12 rim tidak cukup dengan 2 dus, jadi selalu bulatkan ke atas.' }),
            S({ title: 'Mobil untuk outing', role: 'admin', lv: 'Sedang', prompt: 'Kapasitas satu mobil ada di <code>E2</code>. Di <code>C2</code>, hitung jumlah mobil yang perlu disewa untuk tiap acara, lalu salin sampai <code>C4</code>.', data: table(['Acara', 'Peserta', 'Mobil', null, 'Kapasitas'], [['Outing HR', 27, null, null, 12], ['Kunjungan Pabrik', 14], ['Gathering', 41]]), answer: 'C2', fill: 'C4', requires: ['ROUNDUP'], solution: '=ROUNDUP(B2/$E$2,0)', widths: [120, 64, 56, 24, 76], hint: 'Kunci sel kapasitas dengan $E$2 supaya tidak bergeser saat disalin.', explain: 'Gabungan ROUNDUP dan referensi absolut sering dipakai untuk perencanaan logistik.' }),
          ],
        },
        {
          name: 'ROUNDDOWN', use: 'Membulatkan ke bawah: bonus, paket utuh, atau batas maksimal.',
          soal: [
            S({ title: 'Bonus dibulatkan ke bawah', role: 'keuangan', lv: 'Mudah', prompt: 'Bonus 7,5% dari penjualan dibulatkan ke bawah ke ribuan. Di <code>C2</code>, hitung bonus dari penjualan di <code>B2</code>, lalu salin sampai <code>C4</code>.', data: table(['Sales', 'Penjualan', 'Bonus'], [['Andi', 58450000], ['Bela', 61270000], ['Citra', 47930000]], [null, RP]), answer: 'C2', fill: 'C4', answerFormat: RP, requires: ['ROUNDDOWN'], solution: '=ROUNDDOWN(B2*7.5%,-3)', widths: [60, 100, 92], hint: 'ROUNDDOWN(B2*7.5%, -3)', explain: 'ROUNDDOWN tidak pernah menaikkan angka, jadi aman untuk batas pembayaran.' }),
            S({ title: 'Paket souvenir utuh', role: 'admin', lv: 'Sedang', prompt: 'Satu paket souvenir butuh jumlah barang di kolom C. Di <code>D2</code>, hitung berapa paket utuh yang bisa dibuat dari stok di <code>B2</code>. Salin sampai <code>D4</code>.', data: table(['Barang', 'Stok', 'Per Paket', 'Paket Utuh'], [['Gantungan kunci', 250, 2], ['Notes kecil', 130, 1], ['Stiker', 500, 6]]), answer: 'D2', fill: 'D4', requires: ['ROUNDDOWN'], solution: '=ROUNDDOWN(B2/C2,0)', widths: [120, 56, 72, 80], hint: 'Bagi stok dengan kebutuhan per paket, lalu bulatkan ke bawah.', explain: 'Sisa yang tidak cukup untuk satu paket bisa dihitung dengan MOD.' }),
          ],
        },
        {
          name: 'MOD', use: 'Sisa hasil bagi: barang yang tersisa atau menit di luar jam penuh.',
          soal: [
            S({ title: 'Sisa setelah dikemas per lusin', role: 'admin', lv: 'Mudah', prompt: 'Barang dikemas per lusin (12). Di <code>C2</code>, hitung sisa barang yang tidak masuk kemasan, lalu salin sampai <code>C4</code>.', data: table(['Barang', 'Jumlah', 'Sisa'], [['Pulpen', 150], ['Pensil', 96], ['Spidol', 61]]), answer: 'C2', fill: 'C4', requires: ['MOD'], solution: '=MOD(B2,12)', widths: [72, 64, 56], hint: 'MOD(jumlah, 12)', explain: 'Hasil 0 berarti semua barang pas masuk kemasan.' }),
            S({ title: 'Durasi rapat dalam jam dan menit', role: 'analis', lv: 'Sedang', prompt: 'Durasi rapat tercatat dalam menit. Di <code>C2</code>, tampilkan sisa menit setelah dikurangi jam penuh (misalnya 135 menit menjadi 15). Salin sampai <code>C5</code>.', data: table(['Rapat', 'Menit', 'Sisa Menit'], [['Mingguan', 135], ['Evaluasi', 90], ['Briefing', 45], ['Strategi', 200]]), answer: 'C2', fill: 'C5', requires: ['MOD'], solution: '=MOD(B2,60)', widths: [80, 60, 84], hint: 'Satu jam = 60 menit. Ambil sisanya dengan MOD.', explain: 'Jam penuhnya didapat dengan INT(B2/60).' }),
          ],
        },
      ],
    },
    {
      id: 'kondisional', name: 'Hitung Bersyarat', level: 'menengah',
      desc: 'Menghitung, menjumlah, dan merata-rata hanya data yang memenuhi syarat. Inti dari rekap dan laporan.',
      fns: [
        {
          name: 'COUNTIF', use: 'Berapa data yang memenuhi satu syarat.',
          soal: [
            S({ title: 'Jumlah hari hadir', role: 'admin', lv: 'Mudah', prompt: 'Kode absensi: H hadir, I izin, S sakit, A alpa. Di <code>E2</code>, hitung jumlah hari hadir (H) Rina selama dua minggu.', data: putAll(table(['Tanggal', 'Status'], [[d('2025-03-03'), 'H'], [d('2025-03-04'), 'H'], [d('2025-03-05'), 'I'], [d('2025-03-06'), 'H'], [d('2025-03-07'), 'H'], [d('2025-03-10'), 'S'], [d('2025-03-11'), 'H'], [d('2025-03-12'), 'H'], [d('2025-03-13'), 'A'], [d('2025-03-14'), 'H']], [DT]), [['E1', H('Hadir')]]), answer: 'E2', requires: ['COUNTIF'], solution: '=COUNTIF(B2:B11,"H")', widths: [88, 60, 24, 24, 64], hint: 'COUNTIF(range, "H"). Teks kriteria ditulis dalam tanda kutip.', explain: 'COUNTIF tidak membedakan huruf besar dan kecil.' }),
            S({ title: 'Rekap absensi per kode', role: 'admin', lv: 'Sedang', prompt: 'Buat rekap absensi. Di <code>E2</code>, hitung berapa kali kode di <code>D2</code> muncul, lalu salin sampai <code>E5</code>.', data: putAll(table(['Tanggal', 'Status'], [[d('2025-03-03'), 'H'], [d('2025-03-04'), 'H'], [d('2025-03-05'), 'I'], [d('2025-03-06'), 'H'], [d('2025-03-07'), 'H'], [d('2025-03-10'), 'S'], [d('2025-03-11'), 'H'], [d('2025-03-12'), 'H'], [d('2025-03-13'), 'A'], [d('2025-03-14'), 'H']], [DT]), [['D1', H('Kode')], ['E1', H('Jumlah')], ['D2', 'H'], ['D3', 'I'], ['D4', 'S'], ['D5', 'A']]), answer: 'E2', fill: 'E5', requires: ['COUNTIF'], solution: '=COUNTIF($B$2:$B$11,D2)', widths: [88, 60, 24, 52, 64], hint: 'Kriteria diambil dari sel D2. Kunci range data dengan $.', explain: 'Mengambil kriteria dari sel membuat satu rumus bisa dipakai untuk semua kode.' }),
            S({ title: 'Transaksi di atas 1 juta', role: 'sales', lv: 'Sedang', prompt: 'Di <code>H2</code>, hitung berapa transaksi yang nilainya lebih dari Rp1.000.000.', data: TRX(), labels: [['H1', '> 1 juta']], answer: 'H2', requires: ['COUNTIF'], solution: '=COUNTIF(E2:E11,">1000000")', widths: TRX_W.concat([24, 80]), hint: 'Kriteria pembanding ditulis sebagai teks: ">1000000".', explain: 'Operator seperti >, <, >=, dan <> ditulis di dalam tanda kutip.' }),
          ],
        },
        {
          name: 'SUMIF', use: 'Menjumlah data yang memenuhi satu syarat, misalnya per kategori.',
          soal: [
            S({ title: 'Penjualan kota Jakarta', role: 'sales', lv: 'Mudah', prompt: 'Di <code>H2</code>, jumlahkan nilai transaksi yang terjadi di Jakarta.', data: TRX(), labels: [['H1', 'Jakarta']], answer: 'H2', answerFormat: RP, requires: ['SUMIF'], solution: '=SUMIF(C2:C11,"Jakarta",E2:E11)', widths: TRX_W.concat([24, 96]), hint: 'SUMIF(range_kota, "Jakarta", range_nilai)', explain: 'Range kriteria dan range yang dijumlah harus sama panjang.' }),
            S({ title: 'Pengeluaran per kategori', role: 'keuangan', lv: 'Sedang', prompt: 'Rekap kas kecil per kategori. Di <code>F2</code>, jumlahkan nominal untuk kategori di <code>E2</code>, lalu salin sampai <code>F4</code>.', data: putAll(SPEND(), [['E1', H('Kategori')], ['F1', H('Total')], ['E2', 'Transport'], ['E3', 'Konsumsi'], ['E4', 'ATK']]), answer: 'F2', fill: 'F4', answerFormat: RP, requires: ['SUMIF'], solution: '=SUMIF($B$2:$B$10,E2,$C$2:$C$10)', widths: [88, 80, 86, 24, 80, 92], hint: 'Kriteria dari E2, kedua range dikunci dengan $.', explain: 'Ini bentuk rekap paling umum di bagian keuangan.' }),
            S({ title: 'Piutang belum lunas', role: 'keuangan', lv: 'Sedang', prompt: 'Di <code>C10</code>, jumlahkan nominal invoice yang statusnya "Belum".', data: table(['Invoice', 'Pelanggan', 'Nominal', 'Status'], [['INV-031', 'PT Sinar', 4500000, 'Lunas'], ['INV-032', 'CV Maju', 2100000, 'Belum'], ['INV-033', 'PT Laut', 2750000, 'Belum'], ['INV-034', 'Toko Abadi', 1200000, 'Lunas'], ['INV-035', 'PT Sinar', 3900000, 'Belum'], ['INV-036', 'CV Karya', 3300000, 'Lunas'], ['INV-037', 'Toko Abadi', 980000, 'Belum']], [null, null, RP]), labels: [['B10', 'Belum lunas']], answer: 'C10', answerFormat: RP, requires: ['SUMIF'], solution: '=SUMIF(D2:D8,"Belum",C2:C8)', widths: [72, 92, 92, 64], hint: 'Kriteria di kolom D, yang dijumlah kolom C.', explain: 'Angka ini adalah total piutang yang masih harus ditagih.' }),
          ],
        },
        {
          name: 'AVERAGEIF', use: 'Rata-rata untuk satu kelompok saja.',
          soal: [
            S({ title: 'Rata-rata nilai tes posisi Admin', role: 'admin', lv: 'Mudah', prompt: 'Di <code>C11</code>, hitung rata-rata nilai tes pelamar untuk posisi "Admin".', data: table(['Pelamar', 'Posisi', 'Nilai'], [['Ayu', 'Admin', 78], ['Rizky', 'Kasir', 70], ['Hana', 'Admin', 85], ['Fajar', 'Gudang', 66], ['Nadia', 'Admin', 90], ['Tomi', 'Kasir', 74], ['Wulan', 'Admin', 72], ['Gilang', 'Gudang', 81]]), labels: [['B11', 'Rata-rata Admin']], answer: 'C11', answerFormat: '0.0', requires: ['AVERAGEIF'], solution: '=AVERAGEIF(B2:B9,"Admin",C2:C9)', widths: [72, 120, 60], hint: 'AVERAGEIF(range_posisi, "Admin", range_nilai)', explain: 'Hanya baris dengan posisi Admin yang dirata-rata.' }),
            S({ title: 'Rata-rata transaksi per kota', role: 'analis', lv: 'Sedang', prompt: 'Di <code>I2</code>, hitung rata-rata nilai transaksi untuk kota di <code>H2</code>, lalu salin sampai <code>I4</code>.', data: putAll(TRX(), [['H1', H('Kota')], ['I1', H('Rata-rata')], ['H2', 'Jakarta'], ['H3', 'Bandung'], ['H4', 'Surabaya']]), answer: 'I2', fill: 'I4', answerFormat: RP, requires: ['AVERAGEIF'], solution: '=AVERAGEIF($C$2:$C$11,H2,$E$2:$E$11)', widths: TRX_W.concat([24, 76, 92]), hint: 'Kriteria dari H2, kunci kedua range.', explain: 'Rata-rata per kelompok membantu membandingkan kota dengan jumlah transaksi yang berbeda.' }),
          ],
        },
        {
          name: 'COUNTIFS', use: 'Menghitung data dengan dua syarat atau lebih.',
          soal: [
            S({ title: 'Transaksi Andi di Jakarta', role: 'sales', lv: 'Sedang', prompt: 'Di <code>H2</code>, hitung berapa transaksi yang dilakukan Andi di Jakarta.', data: TRX(), labels: [['H1', 'Andi-Jakarta']], answer: 'H2', requires: ['COUNTIFS'], solution: '=COUNTIFS(B2:B11,"Andi",C2:C11,"Jakarta")', widths: TRX_W.concat([24, 96]), hint: 'Pasangan range dan kriteria: (B2:B11,"Andi") lalu (C2:C11,"Jakarta").', explain: 'Semua syarat di COUNTIFS harus terpenuhi sekaligus.' }),
            S({ title: 'Sering terlambat di divisi Keuangan', role: 'admin', lv: 'Sulit', prompt: 'HR ingin memberi pembinaan. Di <code>F2</code>, hitung karyawan divisi Keuangan yang terlambat lebih dari 3 kali bulan ini.', data: table(['Nama', 'Divisi', 'Terlambat', null, null, 'Jumlah'], [['Rina', 'Keuangan', 5], ['Dimas', 'Pemasaran', 4], ['Sari', 'Operasional', 1], ['Bayu', 'Keuangan', 2], ['Lala', 'Teknologi', 6], ['Yudi', 'Keuangan', 4], ['Wulan', 'Pemasaran', 0], ['Gilang', 'Keuangan', 3]]), answer: 'F2', requires: ['COUNTIFS'], solution: '=COUNTIFS(B2:B9,"Keuangan",C2:C9,">3")', widths: [72, 96, 80, 24, 24, 64], hint: 'Syarat kedua memakai pembanding: ">3".', explain: 'Lebih dari 3 berarti 3 tidak ikut. Pakai ">=3" kalau 3 juga dihitung.' }),
          ],
        },
        {
          name: 'SUMIFS', use: 'Menjumlah dengan beberapa syarat, misalnya produk dan kota sekaligus.',
          soal: [
            S({ title: 'Penjualan kopi di Bandung', role: 'sales', lv: 'Sedang', prompt: 'Di <code>H2</code>, jumlahkan nilai transaksi produk Kopi di kota Bandung.', data: TRX(), labels: [['H1', 'Kopi Bandung']], answer: 'H2', answerFormat: RP, requires: ['SUMIFS'], solution: '=SUMIFS(E2:E11,C2:C11,"Bandung",D2:D11,"Kopi")', widths: TRX_W.concat([24, 100]), hint: 'Di SUMIFS, range yang dijumlah ditulis paling depan.', explain: 'Urutan argumen SUMIFS berbeda dengan SUMIF: range jumlah di depan.' }),
            S({ title: 'Pengeluaran dalam rentang tanggal', role: 'keuangan', lv: 'Sulit', prompt: 'Tanggal awal ada di <code>F2</code> dan tanggal akhir di <code>G2</code>. Di <code>H2</code>, jumlahkan nominal pengeluaran di antara kedua tanggal itu, termasuk tanggal batasnya.', data: putAll(SPEND(), [['F1', H('Dari')], ['G1', H('Sampai')], ['H1', H('Total')], ['F2', { v: d('2025-01-01'), f: DT }], ['G2', { v: d('2025-01-31'), f: DT }]]), answer: 'H2', answerFormat: RP, requires: ['SUMIFS'], solution: '=SUMIFS(C2:C10,A2:A10,">="&F2,A2:A10,"<="&G2)', widths: [88, 80, 86, 24, 24, 88, 88, 92], hint: 'Gabungkan operator dengan sel memakai &: ">="&F2 dan "<="&G2.', explain: 'Dengan tanggal di sel, rekap bulan lain cukup dengan mengganti F2 dan G2.' }),
          ],
        },
      ],
    },
    {
      id: 'logika', name: 'Logika & Keputusan', level: 'menengah',
      desc: 'Memberi status, kategori, atau angka berbeda sesuai kondisi data.',
      fns: [
        {
          name: 'IF', use: 'Satu keputusan: kalau benar tulis ini, kalau salah tulis itu.',
          soal: [
            S({ title: 'Status stok ATK', role: 'admin', lv: 'Mudah', prompt: 'Di <code>D2</code>, tulis "Pesan" jika stok lebih kecil dari batas minimum, selain itu "Aman". Salin sampai <code>D6</code>.', data: table(['Barang', 'Stok', 'Minimum', 'Status'], [['Kertas HVS', 4, 10], ['Tinta printer', 6, 3], ['Map plastik', 25, 20], ['Pulpen', 8, 24], ['Amplop', 50, 30]]), answer: 'D2', fill: 'D6', requires: ['IF'], solution: '=IF(B2<C2,"Pesan","Aman")', widths: [104, 52, 72, 64], hint: 'IF(B2<C2, "Pesan", "Aman")', explain: 'Status otomatis seperti ini bisa diberi warna dengan Conditional Formatting.' }),
            S({ title: 'Lulus atau mengulang', role: 'analis', lv: 'Mudah', prompt: 'Nilai minimal lulus pelatihan adalah 70. Di <code>C2</code>, tulis "Lulus" atau "Mengulang", lalu salin sampai <code>C7</code>.', data: table(['Peserta', 'Nilai', 'Hasil'], [['Ayu', 78], ['Rizky', 64], ['Hana', 70], ['Fajar', 91], ['Nadia', 69], ['Tomi', 83]]), answer: 'C2', fill: 'C7', requires: ['IF'], solution: '=IF(B2>=70,"Lulus","Mengulang")', widths: [72, 56, 84], hint: 'Pakai >= supaya nilai 70 ikut lulus.', explain: 'Perhatikan batasnya: > dan >= memberi hasil berbeda untuk nilai tepat 70.' }),
            S({ title: 'Diskon belanja grosir', role: 'sales', lv: 'Sedang', prompt: 'Pembelian minimal Rp1.000.000 dapat diskon 5%. Di <code>C2</code>, hitung nilai diskonnya (0 jika tidak dapat), lalu salin sampai <code>C6</code>.', data: table(['Pelanggan', 'Belanja', 'Diskon'], [['Toko Abadi', 1250000], ['CV Maju', 780000], ['PT Sinar', 2400000], ['Warung Bu Ani', 1000000], ['Toko Rejeki', 995000]], [null, RP]), answer: 'C2', fill: 'C6', answerFormat: RP, requires: ['IF'], solution: '=IF(B2>=1000000,B2*5%,0)', widths: [108, 92, 84], hint: 'Hasil IF boleh berupa perhitungan: B2*5%.', explain: 'Hasil IF tidak harus teks, bisa angka atau rumus lain.' }),
          ],
        },
        {
          name: 'AND', use: 'Semua syarat harus terpenuhi.',
          soal: [
            S({ title: 'Bonus kehadiran', role: 'admin', lv: 'Sedang', prompt: 'Bonus kehadiran diberikan jika hadir minimal 20 hari <strong>dan</strong> tidak pernah terlambat. Di <code>D2</code>, tulis "Ya" atau "Tidak", lalu salin sampai <code>D6</code>.', data: table(['Nama', 'Hadir', 'Terlambat', 'Bonus'], [['Rina', 22, 0], ['Dimas', 21, 2], ['Sari', 19, 0], ['Bayu', 20, 0], ['Lala', 18, 1]]), answer: 'D2', fill: 'D6', requires: ['IF', 'AND'], solution: '=IF(AND(B2>=20,C2=0),"Ya","Tidak")', widths: [72, 56, 80, 56], hint: 'AND(B2>=20, C2=0) dipakai sebagai syarat di dalam IF.', explain: 'AND bernilai TRUE hanya jika semua syaratnya benar.' }),
            S({ title: 'Cek nilai yang tidak masuk akal', role: 'analis', lv: 'Mudah', prompt: 'Skor survei seharusnya 0 sampai 100. Di <code>C2</code>, tampilkan TRUE jika skor valid, lalu salin sampai <code>C7</code>.', data: table(['Responden', 'Skor', 'Valid?'], [['R-01', 85], ['R-02', 105], ['R-03', 0], ['R-04', -3], ['R-05', 64], ['R-06', 100]]), answer: 'C2', fill: 'C7', requires: ['AND'], solution: '=AND(B2>=0,B2<=100)', widths: [84, 56, 64], hint: 'Dua syarat: B2>=0 dan B2<=100.', explain: 'Kolom bantu seperti ini cepat menemukan salah input sebelum data dianalisis.' }),
          ],
        },
        {
          name: 'OR', use: 'Cukup salah satu syarat terpenuhi.',
          soal: [
            S({ title: 'Pengeluaran yang perlu ditinjau', role: 'keuangan', lv: 'Sedang', prompt: 'Pengeluaran ditinjau jika nominalnya di atas Rp5.000.000 <strong>atau</strong> kategorinya "Lainnya". Di <code>D2</code>, tulis "Tinjau" atau "OK", lalu salin sampai <code>D7</code>.', data: table(['No', 'Kategori', 'Nominal', 'Cek'], [['P-01', 'Transport', 850000], ['P-02', 'Lainnya', 300000], ['P-03', 'Peralatan', 7250000], ['P-04', 'Konsumsi', 1200000], ['P-05', 'Lainnya', 5600000], ['P-06', 'ATK', 410000]], [null, null, RP]), answer: 'D2', fill: 'D7', requires: ['IF', 'OR'], solution: '=IF(OR(C2>5000000,B2="Lainnya"),"Tinjau","OK")', widths: [52, 88, 92, 64], hint: 'OR(C2>5000000, B2="Lainnya") sebagai syarat IF.', explain: 'OR bernilai TRUE jika minimal satu syarat benar.' }),
            S({ title: 'Pelanggan area prioritas', role: 'sales', lv: 'Mudah', prompt: 'Area prioritas adalah Jakarta dan Surabaya. Di <code>C2</code>, tampilkan TRUE jika kota pelanggan termasuk area prioritas, lalu salin sampai <code>C7</code>.', data: table(['Pelanggan', 'Kota', 'Prioritas?'], [['Toko Abadi', 'Jakarta'], ['CV Maju', 'Bandung'], ['PT Sinar', 'Surabaya'], ['Warung Bu Ani', 'Medan'], ['Toko Rejeki', 'Jakarta'], ['PT Laut', 'Semarang']]), answer: 'C2', fill: 'C7', requires: ['OR'], solution: '=OR(B2="Jakarta",B2="Surabaya")', widths: [108, 80, 80], hint: 'OR(B2="Jakarta", B2="Surabaya")', explain: 'Hasil TRUE/FALSE ini bisa langsung dipakai sebagai filter.' }),
          ],
        },
        {
          name: 'IFS', use: 'Banyak tingkatan tanpa IF bersarang: grade, tier, atau kategori.',
          soal: [
            S({ title: 'Grade penilaian kinerja', role: 'admin', lv: 'Sedang', prompt: 'Grade: A jika skor ≥ 85, B jika ≥ 70, C jika ≥ 55, selain itu D. Di <code>C2</code>, isi grade lalu salin sampai <code>C7</code>.', data: table(['Nama', 'Skor', 'Grade'], [['Rina', 88], ['Dimas', 72], ['Sari', 55], ['Bayu', 49], ['Lala', 85], ['Yudi', 69]]), answer: 'C2', fill: 'C7', requires: ['IFS'], solution: '=IFS(B2>=85,"A",B2>=70,"B",B2>=55,"C",TRUE,"D")', widths: [72, 56, 56], hint: 'Mulai dari syarat tertinggi. Pasangan terakhir TRUE,"D" menangkap sisanya.', explain: 'IFS berhenti di syarat pertama yang benar, jadi urutannya penting.' }),
            S({ title: 'Tarif komisi bertingkat', role: 'sales', lv: 'Sedang', prompt: 'Komisi: 5% jika penjualan ≥ 50 juta, 3% jika ≥ 25 juta, selain itu 1%. Di <code>C2</code>, isi tarif komisinya lalu salin sampai <code>C6</code>.', data: table(['Sales', 'Penjualan', 'Tarif'], [['Andi', 58450000], ['Bela', 25000000], ['Citra', 47930000], ['Doni', 12800000], ['Eka', 50000000]], [null, RP]), answer: 'C2', fill: 'C6', answerFormat: PCT, requires: ['IFS'], solution: '=IFS(B2>=50000000,5%,B2>=25000000,3%,TRUE,1%)', widths: [60, 100, 60], hint: 'Persen boleh ditulis 5% atau 0.05.', explain: 'Tarif di kolom terpisah memudahkan pengecekan sebelum dikalikan dengan penjualan.' }),
          ],
        },
        {
          name: 'IFERROR', use: 'Mengganti pesan error dengan nilai yang lebih rapi.',
          soal: [
            S({ title: 'Pertumbuhan tanpa #DIV/0!', role: 'analis', lv: 'Mudah', prompt: 'Produk baru belum punya penjualan bulan lalu, sehingga pembagiannya error. Di <code>D2</code>, hitung pertumbuhan <code>C2/B2-1</code>, dan tampilkan "-" jika error. Salin sampai <code>D5</code>.', data: table(['Produk', 'Bulan Lalu', 'Bulan Ini', 'Tumbuh'], [['Kopi', 12500000, 14100000], ['Teh', 8200000, 7650000], ['Matcha', 0, 3200000], ['Cokelat', 6400000, 6400000]], [null, RP, RP]), answer: 'D2', fill: 'D5', answerFormat: PCT, requires: ['IFERROR'], solution: '=IFERROR(C2/B2-1,"-")', widths: [72, 96, 96, 64], hint: 'IFERROR(rumus, "-")', explain: 'Tanda "-" lebih jujur daripada 0%, karena pertumbuhannya memang tidak bisa dihitung.' }),
            S({ title: 'Cari divisi, aman dari ID salah', role: 'admin', lv: 'Sedang', prompt: 'Di <code>G2</code>, cari divisi untuk ID di <code>F2</code> dari tabel karyawan. Jika ID tidak ada, tampilkan "Tidak ditemukan". Salin sampai <code>G4</code>.', data: putAll(STAFF(), [['F1', H('Cari ID')], ['G1', H('Divisi')], ['F2', 'O-087'], ['F3', 'X-999'], ['F4', 'T-301']]), answer: 'G2', fill: 'G4', requires: ['IFERROR', 'VLOOKUP'], solution: '=IFERROR(VLOOKUP(F2,$A$2:$D$7,3,FALSE),"Tidak ditemukan")', widths: [60, 60, 96, 68, 24, 72, 120], hint: 'Bungkus VLOOKUP(F2,$A$2:$D$7,3,FALSE) dengan IFERROR.', explain: 'Pesan yang jelas lebih mudah dipahami rekan kerja daripada #N/A.' }),
          ],
        },
      ],
    },
    {
      id: 'teks', name: 'Mengolah Teks', level: 'menengah',
      desc: 'Merapikan nama, memotong kode, dan menggabungkan teks dari data formulir atau sistem lain.',
      fns: [
        {
          name: 'LEFT', use: 'Mengambil beberapa karakter dari kiri, misalnya kode depan.',
          soal: [
            S({ title: 'Kode divisi dari ID', role: 'admin', lv: 'Mudah', prompt: 'Tiga huruf pertama ID karyawan adalah kode divisi. Di <code>B2</code>, ambil kode divisinya lalu salin sampai <code>B6</code>.', data: table(['ID Karyawan', 'Kode Divisi'], [['KEU-0142'], ['HRD-0021'], ['MKT-0310'], ['OPS-0087'], ['KEU-0155']]), answer: 'B2', fill: 'B6', requires: ['LEFT'], solution: '=LEFT(A2,3)', widths: [104, 96], hint: 'LEFT(A2, 3)', explain: 'Kode yang punya pola tetap mudah dipecah dengan LEFT, MID, dan RIGHT.' }),
            S({ title: 'Tahun dari nomor dokumen', role: 'keuangan', lv: 'Sedang', prompt: 'Nomor dokumen diawali tahun. Di <code>B2</code>, ambil 4 karakter pertama lalu salin sampai <code>B5</code>.', data: table(['No Dokumen', 'Tahun'], [['2024-PO-0193'], ['2025-PO-0007'], ['2025-INV-0031'], ['2023-PO-0412']]), answer: 'B2', fill: 'B5', requires: ['LEFT'], solution: '=LEFT(A2,4)', widths: [120, 60], hint: 'LEFT(A2, 4)', explain: 'Hasil LEFT berupa teks. Pakai VALUE jika ingin dijadikan angka.' }),
          ],
        },
        {
          name: 'RIGHT', use: 'Mengambil beberapa karakter dari kanan, misalnya nomor urut.',
          soal: [
            S({ title: 'Empat digit akhir nomor HP', role: 'admin', lv: 'Mudah', prompt: 'Untuk verifikasi via telepon, cukup tampilkan 4 digit terakhir. Di <code>C2</code>, ambil 4 digit terakhir nomor HP lalu salin sampai <code>C5</code>.', data: table(['Nama', 'No HP', '4 Digit'], [['Rina', '081234567890'], ['Dimas', '085711223344'], ['Sari', '081398765432'], ['Bayu', '087855501234']]), answer: 'C2', fill: 'C5', requires: ['RIGHT'], solution: '=RIGHT(B2,4)', widths: [64, 112, 64], hint: 'RIGHT(B2, 4)', explain: 'Menampilkan sebagian nomor juga menjaga privasi data pribadi.' }),
            S({ title: 'Nomor urut invoice sebagai angka', role: 'keuangan', lv: 'Sedang', prompt: 'Di <code>B2</code>, ambil 4 digit terakhir nomor invoice dan jadikan angka dengan VALUE, lalu salin sampai <code>B5</code>.', data: table(['No Invoice', 'Urut'], [['INV/2025/0031'], ['INV/2025/0032'], ['INV/2025/0108'], ['INV/2025/1004']]), answer: 'B2', fill: 'B5', requires: ['RIGHT', 'VALUE'], solution: '=VALUE(RIGHT(A2,4))', widths: [120, 56], hint: 'VALUE(RIGHT(A2, 4))', explain: 'Sebagai angka, nomor urut bisa diurutkan dan dicari yang terbesar.' }),
          ],
        },
        {
          name: 'MID', use: 'Mengambil teks dari tengah: kode kategori atau bulan di dalam kode.',
          soal: [
            S({ title: 'Kategori dari kode barang', role: 'admin', lv: 'Sedang', prompt: 'Kode barang berpola ATK-PLP-001: bagian tengah (karakter ke-5, 3 huruf) adalah kategori. Di <code>B2</code>, ambil kategorinya lalu salin sampai <code>B5</code>.', data: table(['Kode Barang', 'Kategori'], [['ATK-PLP-001'], ['ATK-KRT-014'], ['ATK-MAP-007'], ['ATK-TNT-003']]), answer: 'B2', fill: 'B5', requires: ['MID'], solution: '=MID(A2,5,3)', widths: [112, 76], hint: 'MID(teks, posisi_awal, jumlah_karakter) = MID(A2, 5, 3)', explain: 'Posisi dihitung dari 1, termasuk tanda strip.' }),
            S({ title: 'Bulan dari kode transaksi', role: 'analis', lv: 'Sulit', prompt: 'Kode transaksi berpola TRX20250314-77 (TRX + tahun + bulan + tanggal). Di <code>B2</code>, ambil 2 digit bulan sebagai angka, lalu salin sampai <code>B5</code>.', data: table(['Kode', 'Bulan'], [['TRX20250314-77'], ['TRX20250102-05'], ['TRX20251230-41'], ['TRX20250611-12']]), answer: 'B2', fill: 'B5', requires: ['MID', 'VALUE'], solution: '=VALUE(MID(A2,8,2))', widths: [128, 56], hint: 'Bulan mulai di karakter ke-8. Bungkus dengan VALUE.', explain: 'Hitung posisinya pelan-pelan: T-R-X (3) + 2025 (4), jadi bulan mulai di karakter ke-8.' }),
          ],
        },
        {
          name: 'LEN', use: 'Menghitung panjang teks untuk mengecek format.',
          soal: [
            S({ title: 'Panjang nomor HP', role: 'admin', lv: 'Mudah', prompt: 'Di <code>C2</code>, hitung jumlah digit nomor HP, lalu salin sampai <code>C5</code>.', data: table(['Nama', 'No HP', 'Panjang'], [['Rina', '081234567890'], ['Dimas', '08571122334'], ['Sari', '0813987654321'], ['Bayu', '087855501234']]), answer: 'C2', fill: 'C5', requires: ['LEN'], solution: '=LEN(B2)', widths: [64, 120, 64], hint: 'LEN(B2)', explain: 'Panjang yang berbeda dari biasanya bisa jadi tanda salah ketik.' }),
            S({ title: 'Validasi panjang kode pelanggan', role: 'analis', lv: 'Sedang', prompt: 'Kode pelanggan yang benar panjangnya 8 karakter. Di <code>B2</code>, tulis "Valid" atau "Cek", lalu salin sampai <code>B6</code>.', data: table(['Kode', 'Status'], [['PLG00123'], ['PLG0124'], ['PLG00125'], ['PLG000126'], ['PLG00127']]), answer: 'B2', fill: 'B6', requires: ['LEN', 'IF'], solution: '=IF(LEN(A2)=8,"Valid","Cek")', widths: [96, 60], hint: 'IF(LEN(A2)=8, "Valid", "Cek")', explain: 'Cek format sederhana sebelum data dipakai untuk lookup.' }),
          ],
        },
        {
          name: 'TRIM', use: 'Membuang spasi berlebih dari data hasil formulir atau salinan.',
          soal: [
            S({ title: 'Rapikan nama dari formulir', role: 'admin', lv: 'Mudah', prompt: 'Nama dari formulir online sering punya spasi berlebih. Di <code>B2</code>, rapikan spasinya lalu salin sampai <code>B5</code>.', data: table(['Nama Asli', 'Rapi'], [['  Budi   Santoso '], ['Ayu  Lestari'], [' Hana Pertiwi'], ['Fajar    Nugraha  ']]), answer: 'B2', fill: 'B5', requires: ['TRIM'], solution: '=TRIM(A2)', widths: [140, 120], hint: 'TRIM(A2)', explain: 'TRIM membuang spasi di awal dan akhir, dan menyisakan satu spasi di antara kata.' }),
            S({ title: 'Hitung spasi yang berlebih', role: 'analis', lv: 'Sedang', prompt: 'Di <code>B2</code>, hitung berapa karakter spasi berlebih di tiap nama (panjang asli dikurangi panjang setelah dirapikan). Salin sampai <code>B5</code>.', data: table(['Nama Asli', 'Spasi Lebih'], [['  Budi   Santoso '], ['Ayu  Lestari'], [' Hana Pertiwi'], ['Fajar Nugraha']]), answer: 'B2', fill: 'B5', requires: ['LEN', 'TRIM'], solution: '=LEN(A2)-LEN(TRIM(A2))', widths: [140, 92], hint: 'LEN(A2) - LEN(TRIM(A2))', explain: 'Hasil di atas 0 menandai data yang perlu dibersihkan sebelum dipakai lookup.' }),
          ],
        },
        {
          name: 'PROPER', use: 'Huruf besar di awal setiap kata, cocok untuk nama.',
          soal: [
            S({ title: 'Kapitalisasi nama', role: 'admin', lv: 'Mudah', prompt: 'Di <code>B2</code>, ubah nama agar setiap kata diawali huruf besar, lalu salin sampai <code>B5</code>.', data: table(['Nama Asli', 'Rapi'], [['rina AGUSTINA'], ['DIMAS pratama'], ['sari wulandari'], ['BAYU SAPUTRA']]), answer: 'B2', fill: 'B5', requires: ['PROPER'], solution: '=PROPER(A2)', widths: [130, 130], hint: 'PROPER(A2)', explain: 'Nama yang seragam lebih rapi untuk surat dan sertifikat.' }),
            S({ title: 'Rapikan nama pelanggan', role: 'sales', lv: 'Sedang', prompt: 'Data pelanggan berantakan: spasi berlebih dan huruf campur. Di <code>B2</code>, rapikan sekaligus dengan PROPER dan TRIM, lalu salin sampai <code>B5</code>.', data: table(['Nama Asli', 'Rapi'], [['  toko   ABADI '], ['cv   maju jaya'], [' WARUNG bu ani'], ['pt sinar  ']]), answer: 'B2', fill: 'B5', requires: ['PROPER', 'TRIM'], solution: '=PROPER(TRIM(A2))', widths: [130, 120], hint: 'PROPER(TRIM(A2))', explain: 'Fungsi dalam dikerjakan dulu, baru yang luar. Perhatikan PT dan CV ikut menjadi Pt dan Cv, jadi singkatan perlu dicek lagi.' }),
          ],
        },
        {
          name: 'CONCAT', use: 'Menggabungkan beberapa teks menjadi satu.',
          soal: [
            S({ title: 'Nama lengkap', role: 'admin', lv: 'Mudah', prompt: 'Di <code>C2</code>, gabungkan nama depan dan nama belakang dengan satu spasi di tengah, lalu salin sampai <code>C5</code>.', data: table(['Depan', 'Belakang', 'Nama Lengkap'], [['Rina', 'Agustina'], ['Dimas', 'Pratama'], ['Sari', 'Wulandari'], ['Bayu', 'Saputra']]), answer: 'C2', fill: 'C5', requires: ['CONCAT'], solution: '=CONCAT(A2," ",B2)', widths: [64, 88, 128], hint: 'CONCAT(A2, " ", B2). Spasi ditulis sebagai teks " ".', explain: 'Operator & memberi hasil yang sama: A2&" "&B2.' }),
            S({ title: 'Kode pesanan per kota', role: 'sales', lv: 'Sedang', prompt: 'Kode pesanan dibentuk dari 3 huruf pertama kota dalam huruf besar, tanda strip, lalu nomor. Contoh: JAK-1043. Di <code>D2</code>, buat kodenya lalu salin sampai <code>D5</code>.', data: table(['Pelanggan', 'Kota', 'Nomor', 'Kode'], [['Toko Abadi', 'Jakarta', 1043], ['CV Maju', 'Bandung', 1044], ['PT Sinar', 'Surabaya', 1045], ['Warung Bu Ani', 'Medan', 1046]]), answer: 'D2', fill: 'D5', requires: ['CONCAT', 'LEFT', 'UPPER'], solution: '=CONCAT(UPPER(LEFT(B2,3)),"-",C2)', widths: [108, 76, 60, 84], hint: 'UPPER(LEFT(B2,3)) menghasilkan huruf besar, lalu gabungkan dengan "-" dan C2.', explain: 'Menyusun kode dari kolom lain membuat penomoran konsisten.' }),
          ],
        },
        {
          name: 'TEXT', use: 'Mengubah angka atau tanggal menjadi teks berformat.',
          soal: [
            S({ title: 'Nama bulan dari tanggal', role: 'analis', lv: 'Sedang', prompt: 'Untuk rekap bulanan, di <code>B2</code> tampilkan nama bulan dari tanggal di <code>A2</code> (misalnya "Maret"), lalu salin sampai <code>B5</code>.', data: table(['Tanggal', 'Bulan'], [[d('2025-03-14')], [d('2025-01-02')], [d('2025-12-30')], [d('2025-06-11')]], [DT]), answer: 'B2', fill: 'B5', requires: ['TEXT'], solution: '=TEXT(A2,"mmmm")', widths: [92, 96], hint: 'TEXT(A2, "mmmm"). Kode "mmm" memberi singkatan.', explain: 'Hasil TEXT berupa teks, cocok untuk label tetapi tidak untuk dihitung.' }),
            S({ title: 'Kalimat tagihan', role: 'keuangan', lv: 'Sedang', prompt: 'Di <code>C2</code>, buat kalimat seperti "PT Sinar: Rp 4,500,000" dari nama di <code>A2</code> dan nominal di <code>B2</code>. Salin sampai <code>C4</code>.', data: table(['Pelanggan', 'Nominal', 'Kalimat'], [['PT Sinar', 4500000], ['CV Maju', 2100000], ['PT Laut', 2750000]], [null, RP]), answer: 'C2', fill: 'C4', requires: ['TEXT'], solution: '=A2&": Rp "&TEXT(B2,"#,##0")', widths: [84, 92, 180], hint: 'A2 & ": Rp " & TEXT(B2, "#,##0")', explain: 'Tanpa TEXT, angka yang digabung kehilangan pemisah ribuannya.' }),
          ],
        },
        {
          name: 'SUBSTITUTE', use: 'Mengganti bagian teks tertentu.',
          soal: [
            S({ title: 'Seragamkan nama kota', role: 'admin', lv: 'Mudah', prompt: 'Sebagian data menulis "Jkt". Di <code>B2</code>, ganti "Jkt" menjadi "Jakarta", lalu salin sampai <code>B5</code>.', data: table(['Alamat', 'Rapi'], [['Jkt Selatan'], ['Jkt Barat'], ['Bandung'], ['Jkt Pusat']]), answer: 'B2', fill: 'B5', requires: ['SUBSTITUTE'], solution: '=SUBSTITUTE(A2,"Jkt","Jakarta")', widths: [100, 128], hint: 'SUBSTITUTE(A2, "Jkt", "Jakarta")', explain: 'SUBSTITUTE membedakan huruf besar dan kecil.' }),
            S({ title: 'Hapus tanda strip di nomor', role: 'analis', lv: 'Sedang', prompt: 'Nomor telepon ditulis dengan strip. Di <code>B2</code>, hapus semua tanda strip lalu salin sampai <code>B5</code>.', data: table(['No Telepon', 'Bersih'], [['0812-3456-7890'], ['0857-1122-3344'], ['021-555-0199'], ['0878-5550-1234']]), answer: 'B2', fill: 'B5', requires: ['SUBSTITUTE'], solution: '=SUBSTITUTE(A2,"-","")', widths: [120, 112], hint: 'Ganti "-" dengan teks kosong "".', explain: 'Format yang seragam membuat pencarian dan pencocokan data lebih akurat.' }),
          ],
        },
      ],
    },
    {
      id: 'tanggal', name: 'Tanggal & Tenggat', level: 'menengah',
      desc: 'Masa kerja, jatuh tempo, hari kerja, dan rekap per bulan.',
      fns: [
        {
          name: 'YEAR', use: 'Mengambil tahun dari tanggal.',
          soal: [
            S({ title: 'Tahun masuk karyawan', role: 'admin', lv: 'Mudah', prompt: 'Di <code>C2</code>, ambil tahun dari tanggal masuk lalu salin sampai <code>C6</code>.', data: table(['Nama', 'Tanggal Masuk', 'Tahun'], [['Rina', d('2019-08-12')], ['Dimas', d('2021-02-01')], ['Sari', d('2017-11-20')], ['Bayu', d('2023-05-08')], ['Lala', d('2020-09-14')]], [null, DT]), answer: 'C2', fill: 'C6', requires: ['YEAR'], solution: '=YEAR(B2)', widths: [64, 108, 60], hint: 'YEAR(B2)', explain: 'Hasilnya angka, jadi bisa langsung dipakai COUNTIF untuk rekap per tahun.' }),
            S({ title: 'Lama bergabung dalam tahun kalender', role: 'admin', lv: 'Sedang', prompt: 'Tahun laporan ada di <code>F2</code>. Di <code>C2</code>, hitung selisih tahun laporan dengan tahun masuk, lalu salin sampai <code>C6</code>.', data: table(['Nama', 'Tanggal Masuk', 'Selisih Tahun', null, null, 'Tahun Laporan'], [['Rina', d('2019-08-12'), null, null, null, 2025], ['Dimas', d('2021-02-01')], ['Sari', d('2017-11-20')], ['Bayu', d('2023-05-08')], ['Lala', d('2020-09-14')]], [null, DT]), answer: 'C2', fill: 'C6', requires: ['YEAR'], solution: '=$F$2-YEAR(B2)', widths: [64, 108, 96, 24, 24, 104], hint: 'Kunci F2 dengan $F$2.', explain: 'Ini hanya selisih tahun kalender. Untuk masa kerja yang tepat, pakai DATEDIF.' }),
          ],
        },
        {
          name: 'MONTH', use: 'Mengambil bulan dari tanggal, dasar rekap bulanan.',
          soal: [
            S({ title: 'Kolom bantu bulan', role: 'keuangan', lv: 'Mudah', prompt: 'Untuk rekap kas kecil per bulan, di <code>D2</code> ambil nomor bulan dari tanggal di <code>A2</code>, lalu salin sampai <code>D10</code>.', data: putAll(SPEND(), [['D1', H('Bulan')]]), answer: 'D2', fill: 'D10', requires: ['MONTH'], solution: '=MONTH(A2)', widths: [88, 80, 86, 60], hint: 'MONTH(A2)', explain: 'Dengan kolom bantu bulan, total per bulan cukup dihitung dengan SUMIF.' }),
            S({ title: 'Kuartal dari tanggal', role: 'keuangan', lv: 'Sedang', prompt: 'Di <code>C2</code>, tentukan kuartal (1 sampai 4) dari tanggal di <code>A2</code>, lalu salin sampai <code>C7</code>.', data: table(['Tanggal', 'Keterangan', 'Kuartal'], [[d('2025-01-15'), 'Sewa kantor'], [d('2025-03-31'), 'Pajak'], [d('2025-04-01'), 'Gaji'], [d('2025-08-17'), 'Acara'], [d('2025-10-05'), 'Servis AC'], [d('2025-12-20'), 'Bonus']], [DT]), answer: 'C2', fill: 'C7', requires: ['MONTH', 'ROUNDUP'], solution: '=ROUNDUP(MONTH(A2)/3,0)', widths: [88, 96, 64], hint: 'Bagi bulan dengan 3, lalu bulatkan ke atas.', explain: 'Bulan 1 sampai 3 menjadi kuartal 1, bulan 4 sampai 6 kuartal 2, dan seterusnya.' }),
          ],
        },
        {
          name: 'DATEDIF', use: 'Selisih dua tanggal dalam tahun, bulan, atau hari.',
          soal: [
            S({ title: 'Masa kerja dalam tahun', role: 'admin', lv: 'Sedang', prompt: 'Tanggal acuan ada di <code>F2</code>. Di <code>C2</code>, hitung masa kerja dalam tahun penuh lalu salin sampai <code>C6</code>.', data: table(['Nama', 'Tanggal Masuk', 'Masa Kerja', null, null, 'Per Tanggal'], [['Rina', d('2019-08-12'), null, null, null, { v: d('2025-06-30'), f: DT }], ['Dimas', d('2021-02-01')], ['Sari', d('2017-11-20')], ['Bayu', d('2023-05-08')], ['Lala', d('2020-09-14')]], [null, DT]), answer: 'C2', fill: 'C6', requires: ['DATEDIF'], solution: '=DATEDIF(B2,$F$2,"Y")', widths: [64, 108, 84, 24, 24, 92], hint: 'DATEDIF(mulai, akhir, "Y"). Kunci $F$2.', explain: 'Kode "Y" menghitung tahun penuh, jadi belum genap setahun tidak dihitung.' }),
            S({ title: 'Lama kontrak dalam bulan', role: 'admin', lv: 'Sedang', prompt: 'Di <code>D2</code>, hitung lama kontrak dalam bulan penuh dari tanggal mulai ke tanggal selesai, lalu salin sampai <code>D5</code>.', data: table(['Nama', 'Mulai', 'Selesai', 'Bulan'], [['Wulan', d('2025-01-06'), d('2025-07-05')], ['Gilang', d('2024-10-01'), d('2025-09-30')], ['Tomi', d('2025-03-17'), d('2025-06-16')], ['Nadia', d('2025-02-01'), d('2026-01-31')]], [null, DT, DT]), answer: 'D2', fill: 'D5', requires: ['DATEDIF'], solution: '=DATEDIF(B2,C2,"M")', widths: [64, 88, 88, 56], hint: 'DATEDIF(B2, C2, "M")', explain: 'Kontrak 6 Januari sampai 5 Juli belum genap 6 bulan menurut DATEDIF.' }),
          ],
        },
        {
          name: 'EOMONTH', use: 'Tanggal akhir bulan, dipakai untuk jatuh tempo dan tutup buku.',
          soal: [
            S({ title: 'Jatuh tempo akhir bulan', role: 'keuangan', lv: 'Mudah', prompt: 'Tagihan jatuh tempo di akhir bulan yang sama dengan tanggal invoice. Di <code>C2</code>, hitung jatuh temponya lalu salin sampai <code>C5</code>.', data: table(['Invoice', 'Tanggal', 'Jatuh Tempo'], [['INV-031', d('2025-02-12')], ['INV-032', d('2025-04-03')], ['INV-033', d('2025-06-30')], ['INV-034', d('2024-02-08')]], [null, DT]), answer: 'C2', fill: 'C5', answerFormat: DT, requires: ['EOMONTH'], solution: '=EOMONTH(B2,0)', widths: [72, 88, 100], hint: 'EOMONTH(B2, 0). Angka 0 artinya bulan yang sama.', explain: 'EOMONTH otomatis tahu Februari 2024 punya 29 hari.' }),
            S({ title: 'Tempo akhir bulan berikutnya', role: 'keuangan', lv: 'Sedang', prompt: 'Supplier memberi tempo sampai akhir bulan berikutnya. Di <code>C2</code>, hitung tanggal jatuh temponya lalu salin sampai <code>C5</code>.', data: table(['PO', 'Tanggal', 'Jatuh Tempo'], [['PO-193', d('2025-01-20')], ['PO-194', d('2025-03-05')], ['PO-195', d('2025-11-28')], ['PO-196', d('2025-12-10')]], [null, DT]), answer: 'C2', fill: 'C5', answerFormat: DT, requires: ['EOMONTH'], solution: '=EOMONTH(B2,1)', widths: [64, 88, 100], hint: 'Argumen kedua 1 berarti satu bulan ke depan.', explain: 'Untuk PO bulan Desember, hasilnya pindah ke Januari tahun berikutnya.' }),
          ],
        },
        {
          name: 'EDATE', use: 'Tanggal beberapa bulan sebelum atau sesudahnya.',
          soal: [
            S({ title: 'Akhir masa percobaan', role: 'admin', lv: 'Mudah', prompt: 'Masa percobaan karyawan baru 3 bulan. Di <code>C2</code>, hitung tanggal evaluasinya lalu salin sampai <code>C5</code>.', data: table(['Nama', 'Mulai Kerja', 'Evaluasi'], [['Wulan', d('2025-01-06')], ['Gilang', d('2025-02-17')], ['Tomi', d('2025-03-31')], ['Nadia', d('2025-11-30')]], [null, DT]), answer: 'C2', fill: 'C5', answerFormat: DT, requires: ['EDATE'], solution: '=EDATE(B2,3)', widths: [64, 96, 92], hint: 'EDATE(B2, 3)', explain: 'EDATE menyesuaikan tanggal 31 ke akhir bulan jika bulan tujuannya lebih pendek.' }),
            S({ title: 'Kontrak berakhir', role: 'admin', lv: 'Sedang', prompt: 'Di <code>D2</code>, hitung tanggal berakhir kontrak dari tanggal mulai dan durasi (bulan) di kolom C. Salin sampai <code>D5</code>.', data: table(['Nama', 'Mulai', 'Durasi', 'Berakhir'], [['Wulan', d('2025-01-06'), 6], ['Gilang', d('2024-10-01'), 12], ['Tomi', d('2025-03-17'), 3], ['Nadia', d('2025-02-01'), 24]], [null, DT]), answer: 'D2', fill: 'D5', answerFormat: DT, requires: ['EDATE'], solution: '=EDATE(B2,C2)', widths: [64, 88, 60, 92], hint: 'Jumlah bulan diambil dari C2.', explain: 'Gabungkan dengan Conditional Formatting untuk menandai kontrak yang hampir habis.' }),
          ],
        },
        {
          name: 'WEEKDAY', use: 'Nomor hari dalam seminggu, untuk menandai akhir pekan.',
          soal: [
            S({ title: 'Nomor hari', role: 'admin', lv: 'Mudah', prompt: 'Di <code>B2</code>, tampilkan nomor hari dengan Senin = 1 sampai Minggu = 7, lalu salin sampai <code>B6</code>.', data: table(['Tanggal', 'Hari ke-'], [[d('2025-03-03')], [d('2025-03-07')], [d('2025-03-08')], [d('2025-03-09')], [d('2025-03-12')]], [DT]), answer: 'B2', fill: 'B6', requires: ['WEEKDAY'], solution: '=WEEKDAY(A2,2)', widths: [92, 72], hint: 'WEEKDAY(A2, 2). Tipe 2 membuat Senin = 1.', explain: 'Tanpa argumen kedua, Excel menghitung Minggu sebagai hari pertama.' }),
            S({ title: 'Tandai hari libur akhir pekan', role: 'admin', lv: 'Sedang', prompt: 'Di <code>C2</code>, tulis "Libur" jika tanggal jatuh di Sabtu atau Minggu, selain itu "Kerja". Salin sampai <code>C6</code>.', data: table(['Tanggal', 'Agenda', 'Hari'], [[d('2025-03-07'), 'Rapat'], [d('2025-03-08'), 'Outing'], [d('2025-03-09'), 'Piket'], [d('2025-03-10'), 'Audit'], [d('2025-03-15'), 'Pelatihan']], [DT]), answer: 'C2', fill: 'C6', requires: ['IF', 'WEEKDAY'], solution: '=IF(WEEKDAY(A2,2)>5,"Libur","Kerja")', widths: [92, 84, 64], hint: 'Dengan tipe 2, Sabtu = 6 dan Minggu = 7.', explain: 'Hari libur nasional tidak terdeteksi WEEKDAY. Untuk itu pakai NETWORKDAYS dengan daftar libur.' }),
          ],
        },
        {
          name: 'NETWORKDAYS', use: 'Jumlah hari kerja di antara dua tanggal.',
          soal: [
            S({ title: 'Hari kerja proyek', role: 'admin', lv: 'Mudah', prompt: 'Di <code>D2</code>, hitung jumlah hari kerja (Senin sampai Jumat) dari tanggal mulai sampai selesai, lalu salin sampai <code>D4</code>.', data: table(['Proyek', 'Mulai', 'Selesai', 'Hari Kerja'], [['Audit stok', d('2025-03-03'), d('2025-03-14')], ['Rekrutmen', d('2025-04-07'), d('2025-04-30')], ['Pindah kantor', d('2025-05-19'), d('2025-05-23')]], [null, DT, DT]), answer: 'D2', fill: 'D4', requires: ['NETWORKDAYS'], solution: '=NETWORKDAYS(B2,C2)', widths: [104, 88, 88, 84], hint: 'NETWORKDAYS(B2, C2)', explain: 'Tanggal mulai dan selesai ikut dihitung jika jatuh di hari kerja.' }),
            S({ title: 'Hari kerja dengan tanggal merah', role: 'keuangan', lv: 'Sulit', prompt: 'Daftar tanggal merah ada di <code>F2:F3</code>. Di <code>D2</code>, hitung hari kerja tanpa tanggal merah itu, lalu salin sampai <code>D4</code>.', data: table(['Periode', 'Mulai', 'Selesai', 'Hari Kerja', null, 'Tanggal Merah'], [['Maret', d('2025-03-01'), d('2025-03-31'), null, null, { v: d('2025-03-28'), f: DT }], ['April', d('2025-04-01'), d('2025-04-30'), null, null, { v: d('2025-04-18'), f: DT }], ['Mei', d('2025-05-01'), d('2025-05-31')]], [null, DT, DT]), answer: 'D2', fill: 'D4', requires: ['NETWORKDAYS'], solution: '=NETWORKDAYS(B2,C2,$F$2:$F$3)', widths: [64, 88, 88, 84, 24, 104], hint: 'Argumen ketiga adalah range tanggal libur, dikunci dengan $.', explain: 'Jumlah hari kerja sering dipakai untuk menghitung gaji harian dan target harian.' }),
          ],
        },
      ],
    },
    {
      id: 'lookup', name: 'Cari Data (Lookup)', level: 'menengah',
      desc: 'Mengambil data dari tabel lain berdasarkan kode atau nama: harga, divisi, target, dan sebagainya.',
      fns: [
        {
          name: 'VLOOKUP', use: 'Mencari ke bawah di kolom pertama, lalu mengambil kolom di kanannya.',
          soal: [
            S({ title: 'Divisi dari ID karyawan', role: 'admin', lv: 'Mudah', prompt: 'Di <code>G2</code>, cari divisi karyawan dengan ID di <code>F2</code>.', data: putAll(STAFF(), [['F1', H('Cari ID')], ['G1', H('Divisi')], ['F2', 'K-118']]), answer: 'G2', requires: ['VLOOKUP'], solution: '=VLOOKUP(F2,A2:D7,3,FALSE)', widths: [60, 60, 96, 68, 24, 72, 96], hint: 'VLOOKUP(F2, A2:D7, 3, FALSE). Divisi ada di kolom ke-3 tabel.', explain: 'FALSE berarti harus sama persis. Hampir semua lookup kode memakai FALSE.' }),
            S({ title: 'Isi harga dari daftar harga', role: 'sales', lv: 'Sedang', prompt: 'Di <code>C2</code>, ambil harga satuan produk dari daftar harga di <code>F1:G5</code>, lalu salin sampai <code>C6</code>.', data: putAll(table(['Pesanan', 'Produk', 'Harga'], [['P-01', 'Teh'], ['P-02', 'Kopi'], ['P-03', 'Matcha'], ['P-04', 'Kopi'], ['P-05', 'Cokelat']]), [['F1', H('Produk')], ['G1', H('Harga')], ['F2', 'Kopi'], ['G2', { v: 85000, f: RP }], ['F3', 'Teh'], ['G3', { v: 45000, f: RP }], ['F4', 'Cokelat'], ['G4', { v: 60000, f: RP }], ['F5', 'Matcha'], ['G5', { v: 92000, f: RP }]]), answer: 'C2', fill: 'C6', answerFormat: RP, requires: ['VLOOKUP'], solution: '=VLOOKUP(B2,$F$2:$G$5,2,FALSE)', widths: [64, 76, 80, 24, 24, 76, 80], hint: 'Kunci tabel harga: $F$2:$G$5.', explain: 'Tanpa $, tabel ikut bergeser saat disalin dan sebagian hasil menjadi #N/A.' }),
            S({ title: 'Tarif berdasarkan rentang', role: 'keuangan', lv: 'Sulit', prompt: 'Tabel di <code>E2:F5</code> berisi batas bawah omzet dan tarif fee. Di <code>C2</code>, cari tarif yang berlaku untuk omzet di <code>B2</code> dengan pencarian perkiraan, lalu salin sampai <code>C6</code>.', data: putAll(table(['Mitra', 'Omzet', 'Tarif'], [['Mitra A', 3500000], ['Mitra B', 12000000], ['Mitra C', 25000000], ['Mitra D', 48000000], ['Mitra E', 9999999]], [null, RP]), [['E1', H('Mulai dari')], ['F1', H('Tarif')], ['E2', { v: 0, f: RP }], ['F2', { v: 0.02, f: PCT }], ['E3', { v: 10000000, f: RP }], ['F3', { v: 0.015, f: '0.0%' }], ['E4', { v: 25000000, f: RP }], ['F4', { v: 0.01, f: PCT }], ['E5', { v: 50000000, f: RP }], ['F5', { v: 0.005, f: '0.0%' }]]), answer: 'C2', fill: 'C6', answerFormat: '0.0%', requires: ['VLOOKUP'], solution: '=VLOOKUP(B2,$E$2:$F$5,2,TRUE)', widths: [72, 96, 60, 24, 96, 60], hint: 'Argumen terakhir TRUE. Kolom batas bawah harus urut naik.', explain: 'TRUE mengambil baris terakhir yang batasnya masih di bawah atau sama dengan omzet.' }),
          ],
        },
        {
          name: 'HLOOKUP', use: 'Mencari ke samping di baris pertama, untuk tabel yang mendatar.',
          soal: [
            S({ title: 'Target bulan tertentu', role: 'sales', lv: 'Sedang', prompt: 'Target bulanan disusun mendatar. Di <code>B5</code>, cari target untuk bulan di <code>A5</code>.', data: [[H('Bulan'), H('Jan'), H('Feb'), H('Mar'), H('Apr'), H('Mei'), H('Jun')], [H('Target'), { v: 50000000, f: RP }, { v: 52000000, f: RP }, { v: 55000000, f: RP }, { v: 53000000, f: RP }, { v: 58000000, f: RP }, { v: 60000000, f: RP }], [], [H('Bulan'), H('Target')], ['Apr']], answer: 'B5', answerFormat: RP, requires: ['HLOOKUP'], solution: '=HLOOKUP(A5,B1:G2,2,FALSE)', widths: [64, 92, 92, 92, 92, 92, 92], hint: 'HLOOKUP(A5, B1:G2, 2, FALSE). Target ada di baris ke-2 tabel.', explain: 'HLOOKUP sama dengan VLOOKUP, hanya arahnya mendatar.' }),
            S({ title: 'Petugas piket', role: 'admin', lv: 'Sedang', prompt: 'Jadwal piket disusun per hari secara mendatar. Di <code>B5</code>, cari petugas piket untuk hari di <code>A5</code>.', data: [[H('Hari'), H('Senin'), H('Selasa'), H('Rabu'), H('Kamis'), H('Jumat')], [H('Petugas'), 'Rina', 'Dimas', 'Sari', 'Bayu', 'Lala'], [], [H('Hari'), H('Petugas')], ['Kamis']], answer: 'B5', requires: ['HLOOKUP'], solution: '=HLOOKUP(A5,B1:F2,2,FALSE)', widths: [72, 72, 72, 72, 72, 72], hint: 'Tabelnya B1:F2, ambil baris ke-2.', explain: 'Ganti isi A5 dan hasilnya ikut berubah.' }),
          ],
        },
        {
          name: 'INDEX', use: 'Mengambil nilai di posisi baris dan kolom tertentu.',
          soal: [
            S({ title: 'Antrean ke-n', role: 'admin', lv: 'Mudah', prompt: 'Daftar antrean tamu ada di <code>A2:A8</code>. Di <code>D2</code>, ambil nama di urutan yang tertulis di <code>C2</code>.', data: table(['Antrean', null, 'Urutan', 'Nama'], [['Ayu', null, 3], ['Rizky'], ['Hana'], ['Fajar'], ['Nadia'], ['Tomi'], ['Wulan']]), answer: 'D2', requires: ['INDEX'], solution: '=INDEX(A2:A8,C2)', widths: [80, 24, 64, 80], hint: 'INDEX(range, nomor_urut)', explain: 'INDEX menjawab pertanyaan "apa isi posisi ke-n?".' }),
            S({ title: 'Ambil dari tabel dua arah', role: 'analis', lv: 'Sedang', prompt: 'Tabel <code>B2:D4</code> berisi penjualan per kota (baris) dan bulan (kolom). Di <code>G3</code>, ambil nilai di baris <code>G1</code> dan kolom <code>G2</code>.', data: [[null, H('Jan'), H('Feb'), H('Mar'), null, H('Baris'), 2], [H('Jakarta'), { v: 12500000, f: RP }, { v: 13100000, f: RP }, { v: 14800000, f: RP }, null, H('Kolom'), 3], [H('Bandung'), { v: 8400000, f: RP }, { v: 9200000, f: RP }, { v: 8900000, f: RP }, null, H('Nilai')], [H('Surabaya'), { v: 10300000, f: RP }, { v: 9700000, f: RP }, { v: 11250000, f: RP }]], answer: 'G3', answerFormat: RP, requires: ['INDEX'], solution: '=INDEX(B2:D4,G1,G2)', widths: [76, 92, 92, 92, 24, 60, 96], hint: 'INDEX(tabel, baris, kolom)', explain: 'Nomor baris dan kolom dihitung dari dalam range, bukan dari lembar.' }),
            S({ title: 'Lookup ke kiri dengan INDEX MATCH', role: 'keuangan', lv: 'Sulit', prompt: 'Di <code>G2</code>, cari ID karyawan untuk nama di <code>F2</code>. ID ada di kiri kolom nama, jadi VLOOKUP tidak bisa dipakai.', data: putAll(STAFF(), [['F1', H('Nama')], ['G1', H('ID')], ['F2', 'Lala']]), answer: 'G2', requires: ['INDEX', 'MATCH'], solution: '=INDEX(A2:A7,MATCH(F2,B2:B7,0))', widths: [60, 60, 96, 68, 24, 64, 64], hint: 'MATCH mencari posisi nama di B2:B7, INDEX mengambil ID di posisi itu dari A2:A7.', explain: 'Pasangan INDEX MATCH bisa mencari ke arah mana pun.' }),
          ],
        },
        {
          name: 'MATCH', use: 'Mencari posisi suatu nilai dalam daftar.',
          soal: [
            S({ title: 'Posisi produk di daftar', role: 'analis', lv: 'Mudah', prompt: 'Di <code>D2</code>, cari urutan ke berapa produk di <code>C2</code> dalam daftar <code>A2:A7</code>.', data: table(['Produk', null, 'Cari', 'Posisi'], [['Kopi Susu', null, 'Matcha'], ['Teh Melati'], ['Cokelat'], ['Matcha'], ['Kopi Hitam'], ['Lemon Tea']]), answer: 'D2', requires: ['MATCH'], solution: '=MATCH(C2,A2:A7,0)', widths: [96, 24, 72, 60], hint: 'MATCH(C2, A2:A7, 0). Angka 0 berarti sama persis.', explain: 'MATCH memberi posisi, bukan isinya. Itulah kenapa sering dipasangkan dengan INDEX.' }),
            S({ title: 'Peringkat sales di papan', role: 'sales', lv: 'Sedang', prompt: 'Papan peringkat sudah urut dari penjualan tertinggi. Di <code>E2</code>, cari peringkat sales yang namanya di <code>D2</code>.', data: table(['Sales', 'Penjualan', null, 'Nama', 'Peringkat'], [['Bela', 61270000, null, 'Citra'], ['Andi', 58450000], ['Citra', 47930000], ['Doni', 32800000], ['Eka', 21500000]], [null, RP]), answer: 'E2', requires: ['MATCH'], solution: '=MATCH(D2,A2:A6,0)', widths: [60, 96, 24, 64, 72], hint: 'Posisi di daftar yang sudah urut sama dengan peringkatnya.', explain: 'Kalau daftarnya belum urut, pakai RANK.EQ.' }),
          ],
        },
        {
          name: 'XLOOKUP', level: 'mahir', use: 'Lookup modern: ke kiri atau kanan, dengan pesan jika tidak ditemukan.',
          soal: [
            S({ title: 'Nomor ekstensi', role: 'admin', lv: 'Mudah', prompt: 'Di <code>G2</code>, cari nomor ekstensi telepon untuk nama di <code>F2</code>.', data: putAll(STAFF(), [['F1', H('Nama')], ['G1', H('Ekstensi')], ['F2', 'Sari']]), answer: 'G2', requires: ['XLOOKUP'], solution: '=XLOOKUP(F2,B2:B7,D2:D7)', widths: [60, 60, 96, 68, 24, 64, 72], hint: 'XLOOKUP(dicari, kolom_cari, kolom_hasil)', explain: 'XLOOKUP tidak butuh nomor kolom, jadi tidak rusak saat kolom disisipkan.' }),
            S({ title: 'Harga dengan pesan tidak ditemukan', role: 'sales', lv: 'Sedang', prompt: 'Di <code>E2</code>, cari harga produk di <code>D2</code>. Jika tidak ada, tampilkan "Tidak ada". Salin sampai <code>E4</code>.', data: putAll(table(['Produk', 'Harga'], [['Kopi', 85000], ['Teh', 45000], ['Cokelat', 60000], ['Matcha', 92000]], [null, RP]), [['D1', H('Cari')], ['E1', H('Harga')], ['D2', 'Teh'], ['D3', 'Susu'], ['D4', 'Matcha']]), answer: 'E2', fill: 'E4', answerFormat: RP, requires: ['XLOOKUP'], solution: '=XLOOKUP(D2,$A$2:$A$5,$B$2:$B$5,"Tidak ada")', widths: [76, 80, 24, 72, 88], hint: 'Argumen keempat XLOOKUP adalah nilai jika tidak ditemukan.', explain: 'Tidak perlu lagi membungkus dengan IFERROR.' }),
            S({ title: 'Cari ID dari nama', role: 'analis', lv: 'Sulit', prompt: 'Di <code>G2</code>, cari ID karyawan untuk nama di <code>F2</code> (ID ada di kiri). Jika nama tidak ada, tampilkan "-". Salin sampai <code>G3</code>.', data: putAll(STAFF(), [['F1', H('Nama')], ['G1', H('ID')], ['F2', 'Yudi'], ['F3', 'Agus']]), answer: 'G2', fill: 'G3', requires: ['XLOOKUP'], solution: '=XLOOKUP(F2,$B$2:$B$7,$A$2:$A$7,"-")', widths: [60, 60, 96, 68, 24, 64, 64], hint: 'Kolom hasil boleh di kiri kolom cari.', explain: 'Inilah kelebihan utama XLOOKUP dibanding VLOOKUP.' }),
          ],
        },
      ],
    },
  ];

  /* ---------------- Nama, slug, dan level tiap fungsi ---------------- */

  const fnList = [];
  for (const cat of categories) {
    for (const fn of cat.fns) {
      fn.slug = fn.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      fn.id = 'fn-' + fn.slug; // dipakai untuk kunci progres dan XP: ex:fn-sum:0
      fn.cat = cat;
      fn.level = fn.level || cat.level;
      fnList.push(fn);
    }
  }

  const roles = {
    admin: 'Admin',
    analis: 'Analis',
    keuangan: 'Keuangan',
    sales: 'Sales',
  };

  global.DRILLS = { categories, fns: fnList, roles };
})(window);
