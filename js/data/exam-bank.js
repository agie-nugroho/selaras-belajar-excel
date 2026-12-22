/*
 * Tambahan soal ujian per materi SQL dan Supply Chain, supaya tiap materi punya
 * minimal 12 soal pilihan ganda (dicek oleh tests/cert.test.js).
 * Bentuk: id pelajaran -> [pertanyaan, jawaban benar, pengecoh, pengecoh, pengecoh].
 * Posisi jawaban benar diputar otomatis di bawah.
 */
(function (global) {
  'use strict';

  const SQL = {
    // Dasar SQL
    select: [['Apa yang ditentukan bagian `FROM` pada sebuah query?', 'Tabel asal datanya', 'Kolom yang ditampilkan', 'Jumlah baris hasil', 'Urutan baris hasil']],
    kolom: [['Query mana yang menampilkan hanya kolom `nama` dan `kota` dari `pelanggan`?', 'SELECT nama, kota FROM pelanggan;', 'SELECT nama kota FROM pelanggan;', 'SELECT * FROM nama, kota;', 'FROM pelanggan (nama, kota);']],
    urut: [['Tanpa tulisan ASC atau DESC, `ORDER BY harga` mengurutkan dari…', 'Harga terkecil ke terbesar', 'Harga terbesar ke terkecil', 'Baris terbaru ke terlama', 'Nama A sampai Z']],
    where: [['Syarat mana yang mengambil produk berharga 50000 sampai 100000, termasuk kedua batasnya?', 'WHERE harga BETWEEN 50000 AND 100000', 'WHERE harga > 50000 AND harga < 100000', 'WHERE harga = 50000 AND harga = 100000', 'WHERE harga IN (50000, 100000)']],

    // Meringkas Data
    agregat: [
      ['Fungsi mana yang menghitung rata-rata kolom `harga`?', 'AVG(harga)', 'SUM(harga)', 'COUNT(harga)', 'MAX(harga)'],
      ['Kolom `nilai` berisi 10, 20, NULL. Apa hasil `AVG(nilai)`?', '15', '10', '30', 'NULL'],
      ['Query `SELECT MAX(harga) FROM produk` menghasilkan berapa baris?', 'Satu baris', 'Sebanyak jumlah produk', 'Satu baris per kategori', 'Tidak ada baris'],
    ],
    'group-by': [
      ['Tabel pelanggan berisi 8 orang dari 5 kota. Berapa baris hasil `SELECT kota, COUNT(*) FROM pelanggan GROUP BY kota`?', '5', '8', '1', '13'],
      ['Di mana `GROUP BY` ditulis terhadap `WHERE` dan `ORDER BY`?', 'Setelah WHERE, sebelum ORDER BY', 'Sebelum WHERE', 'Setelah ORDER BY', 'Sebelum FROM'],
    ],
    'group-dua': [
      ['Apa arti `GROUP BY tanggal, status`?', 'Satu kelompok untuk tiap pasangan tanggal dan status', 'Satu kelompok per tanggal saja', 'Dua tabel hasil yang terpisah', 'Kelompok per status, lalu diurutkan menurut tanggal'],
      ['Ada 3 tanggal, dan tiap tanggal punya pesanan selesai serta batal. Berapa baris hasil `GROUP BY tanggal, status`?', '6', '3', '2', '5'],
    ],
    having: [
      ['Apa beda `WHERE` dan `HAVING`?', 'WHERE menyaring baris sebelum dikelompokkan, HAVING menyaring kelompoknya', 'WHERE untuk angka, HAVING untuk teks', 'HAVING dikerjakan sebelum WHERE', 'Tidak ada bedanya'],
      ['Kamu ingin kategori yang rata-rata harganya di atas 60000. Bagian mana yang tepat setelah `GROUP BY kategori`?', 'HAVING AVG(harga) > 60000', 'WHERE AVG(harga) > 60000', 'HAVING harga = 60000', 'ORDER BY AVG(harga) > 60000'],
    ],

    // Menggabungkan Tabel
    'inner-join': [
      ['Apa fungsi bagian `ON` pada sebuah JOIN?', 'Menentukan kolom yang dipakai untuk mencocokkan baris', 'Memilih kolom yang ditampilkan', 'Mengurutkan hasil gabungan', 'Menamai tabel hasil'],
      ['Satu pelanggan punya 3 pesanan. Berapa baris pelanggan itu muncul setelah di-JOIN ke `pesanan`?', '3', '1', '4', '0'],
    ],
    'join-agregat': [
      ['Kamu butuh total qty terjual per nama produk. Tabel mana yang digabung?', 'detail_pesanan dan produk', 'pelanggan dan produk', 'pesanan dan pelanggan', 'produk saja'],
      ['Setelah `detail_pesanan JOIN produk`, bagian mana yang membuat totalnya keluar per produk?', 'GROUP BY nama produk', 'ORDER BY nama produk', 'WHERE nama produk', 'LIMIT 1'],
    ],
    omzet: [
      ['Harga ada di `produk`, qty ada di `detail_pesanan`. Rumus omzetnya…', 'SUM(qty * harga)', 'SUM(qty) + SUM(harga)', 'SUM(qty) * SUM(harga)', 'COUNT(qty * harga)'],
      ['Mengapa laporan omzet memakai `WHERE status = \'selesai\'`?', 'Supaya pesanan batal dan yang belum selesai tidak ikut terhitung', 'Supaya query berjalan dua kali', 'Supaya harganya ikut berubah', 'Karena JOIN wajib memakai WHERE'],
    ],
    'left-join': [
      ['Pada `pelanggan LEFT JOIN pesanan`, baris mana yang pasti ikut?', 'Semua baris pelanggan', 'Semua baris pesanan saja', 'Hanya yang cocok di kedua tabel', 'Hanya yang tidak cocok'],
      ['Untuk menghitung pesanan tiap pelanggan setelah LEFT JOIN, mengapa memakai `COUNT(pesanan.id)` dan bukan `COUNT(*)`?', 'Supaya pelanggan tanpa pesanan terhitung 0, bukan 1', 'Supaya hasilnya urut', 'Karena COUNT(*) tidak boleh dipakai dengan JOIN', 'Supaya nama pelanggan ikut tampil'],
    ],
    'tanpa-pasangan': [['Kamu ingin daftar produk yang belum pernah terjual. Tabel mana yang ditulis di sisi kiri LEFT JOIN?', 'produk', 'detail_pesanan', 'pesanan', 'pelanggan']],

    // Logika dengan CASE
    case: [
      ['Apa hasil CASE bila tidak ada syarat yang cocok dan `ELSE` tidak ditulis?', 'NULL', '0', 'Teks kosong', 'Error'],
      ['Kata apa yang menutup sebuah ekspresi CASE?', 'END', 'STOP', 'ELSE', 'CLOSE'],
      ['Syarat `WHEN harga >= 50000` ditulis sebelum `WHEN harga >= 100000`. Label apa yang didapat produk berharga 120000?', 'Label dari syarat 50000', 'Label dari syarat 100000', 'Kedua label sekaligus', 'NULL'],
    ],
    'case-kelompok': [
      ['Kolom mana yang ditulis di GROUP BY untuk menghitung pelanggan per label `wilayah` hasil CASE?', 'Label wilayah hasil CASE', 'Kolom kota asli', 'Kolom id pelanggan', 'Kolom nama pelanggan'],
      ['CASE memberi label "Jakarta" atau "Luar Jakarta" ke 8 pelanggan dari 5 kota. Berapa baris setelah dikelompokkan menurut label itu?', '2', '5', '8', '1'],
    ],
    'case-agregat': [
      ['Mana yang menghitung jumlah pesanan selesai dan batal dalam satu baris hasil?', 'Dua SUM(CASE …), satu untuk tiap status', 'Dua WHERE dalam satu query', 'GROUP BY status', 'ORDER BY status'],
      ['Status 5 pesanan: selesai, batal, selesai, dikirim, selesai. Apa hasil `SUM(CASE WHEN status = \'selesai\' THEN 1 ELSE 0 END)`?', '3', '5', '2', '1'],
    ],
    'case-urut': [
      ['Mengapa CASE dipakai di ORDER BY?', 'Untuk urutan yang bukan abjad, misalnya Teh dulu baru Kopi', 'Untuk menyaring baris', 'Untuk menghapus duplikat', 'Untuk mengubah isi tabel'],
      ['Pada `ORDER BY CASE kategori WHEN \'Teh\' THEN 1 WHEN \'Kopi\' THEN 2 ELSE 3 END`, kategori Cokelat muncul…', 'Setelah Teh dan Kopi', 'Paling atas', 'Di antara Teh dan Kopi', 'Tidak muncul sama sekali'],
      ['Apa yang terjadi pada data di tabel setelah query dengan CASE di ORDER BY dijalankan?', 'Tidak berubah, hanya urutan hasilnya', 'Kolom kategori berisi angka', 'Barisnya pindah tempat secara permanen', 'Baris dengan ELSE terhapus'],
    ],

    // Subquery dan CTE
    subquery: [
      ['Pada perbandingan `harga > ( … )`, subquery di dalam kurung sebaiknya menghasilkan…', 'Satu nilai', 'Satu tabel penuh', 'Dua kolom', 'Daftar nama'],
      ['Mengapa `WHERE harga > AVG(harga)` ditolak?', 'WHERE memeriksa baris satu per satu, sebelum rata-rata dihitung', 'AVG hanya untuk teks', 'harga harus ditulis dua kali', 'WHERE tidak menerima tanda >'],
    ],
    'subquery-in': [
      ['Kapan `IN (SELECT …)` dipakai, bukan `= (SELECT …)`?', 'Saat subquery bisa menghasilkan banyak nilai', 'Saat subquery menghasilkan satu angka', 'Saat tabelnya hanya satu', 'Saat hasilnya perlu diurutkan'],
      ['Apa hasil `SELECT nama FROM pelanggan WHERE id IN (SELECT pelanggan_id FROM pesanan)`?', 'Pelanggan yang pernah memesan', 'Pelanggan yang belum pernah memesan', 'Semua pesanan', 'Semua pelanggan'],
      ['Seorang pelanggan punya 3 pesanan. Berapa kali namanya muncul pada query `WHERE id IN (SELECT pelanggan_id FROM pesanan)`?', '1 kali', '3 kali', '0 kali', '4 kali'],
    ],
    cte: [
      ['Di mana `WITH … AS ( … )` ditulis?', 'Di awal, sebelum SELECT utama', 'Di akhir, setelah ORDER BY', 'Di dalam WHERE', 'Setelah FROM'],
      ['Apa keuntungan utama CTE dibanding subquery yang bertumpuk?', 'Langkahnya terbaca dari atas ke bawah dan punya nama', 'Datanya tersimpan selamanya', 'Tidak perlu menulis FROM', 'Hasilnya selalu terurut'],
    ],
    'cte-bertingkat': [
      ['Bagaimana menulis dua CTE dalam satu query?', 'Satu kata WITH, kedua CTE dipisah koma', 'Dua kata WITH berurutan', 'Dipisah dengan titik koma', 'Dipisah dengan kata AND'],
      ['CTE kedua boleh membaca dari…', 'Tabel asli maupun CTE pertama', 'Tabel asli saja', 'CTE ketiga yang ditulis di bawahnya', 'Hasil query utama'],
      ['CTE `per_kota` berisi jumlah pelanggan tiap kota. Cara mengambil kota dengan jumlah terbanyak, termasuk yang seri?', 'WHERE jumlah = (SELECT MAX(jumlah) FROM per_kota)', 'WHERE jumlah = MAX(jumlah)', 'LIMIT MAX(jumlah)', 'GROUP BY MAX(jumlah)'],
    ],

    // Tanggal dan Waktu
    'tanggal-saring': [
      ['Mengapa format 2024-05-20 enak untuk disaring dan diurutkan?', 'Urutan teksnya sama dengan urutan kalender', 'Lebih pendek dari format lain', 'Harinya ditulis lebih dulu', 'Komputer tidak mengenal format lain'],
      ['Syarat mana yang mengambil semua pesanan tahun 2024?', "tanggal >= '2024-01-01' AND tanggal < '2025-01-01'", "tanggal = '2024'", "tanggal > '2024-12-31'", "tanggal BETWEEN '2024' AND '2024'"],
    ],
    'tanggal-bulan': [
      ["Apa hasil `strftime('%Y-%m', '2024-05-20')`?", '2024-05', '05-2024', '2024-20', 'Mei 2024'],
      ['Kamu ingin jumlah pesanan per bulan. Apa yang ditulis di GROUP BY?', 'Tahun dan bulan dari tanggalnya', 'Tanggal lengkapnya', 'Id pesanan', 'Statusnya'],
      ["Mengapa meringkas dengan `'%Y-%m'` lebih aman daripada `'%m'` saja?", 'Mei 2023 dan Mei 2024 tidak tercampur', 'Hasilnya lebih cepat keluar', "Karena '%m' tidak dikenal", 'Supaya harinya ikut tampil'],
    ],
    'tanggal-selisih': [
      ['Apa kegunaan `julianday()` di SQLite?', 'Mengubah tanggal menjadi angka hari supaya bisa dikurangkan', 'Menampilkan nama hari', 'Mengambil bulan dari tanggal', 'Mengisi tanggal hari ini'],
      ["Berapa hasil `julianday('2024-05-20') - julianday('2024-05-15')`?", '5', '-5', '35', '15'],
      ['Supaya selisihnya positif, tanggal mana yang ditulis di depan?', 'Tanggal yang lebih akhir', 'Tanggal yang lebih awal', 'Tanggal hari ini selalu', 'Urutannya tidak berpengaruh'],
    ],
    'tanggal-tambah': [
      ["Apa hasil `date('2024-05-30', '+3 days')`?", '2024-06-02', '2024-05-33', '2024-06-03', '2024-08-30'],
      ['Pesanan dijanjikan tiba 7 hari setelah tanggal pesan. Rumus mana yang tepat?', "date(tanggal, '+7 days')", 'tanggal + 7', "date('+7 days')", "strftime('%d', 7)"],
      ["Apa hasil `date('2024-03-01', '-1 day')`? Tahun 2024 kabisat.", '2024-02-29', '2024-02-28', '2024-02-30', '2024-03-00'],
    ],

    // Merapikan Teks dan Data Kosong
    'teks-rapi': [
      ['Di kolom kota ada "jakarta", "Jakarta", dan "JAKARTA". Cara menghitungnya sebagai satu kota?', 'GROUP BY UPPER(kota)', 'GROUP BY kota', 'ORDER BY kota', 'DISTINCT kota'],
      ["Apa yang dilakukan `TRIM('  Budi Santoso ')`?", 'Membuang spasi di kedua ujung saja', 'Membuang semua spasi', 'Membuang spasi di antara kata', 'Mengubah huruf menjadi kecil'],
    ],
    'teks-potong': [
      ["Apa hasil `SUBSTR('KOPI-001', 1, 4)`?", 'KOPI', 'OPI-', '-001', 'K'],
      ["Apa hasil `'Budi' || ' - ' || 'Solo'`?", 'Budi - Solo', 'BudiSolo', 'Budi || Solo', '0'],
      ["Kolom `kota` sebuah baris berisi NULL. Apa hasil `nama || ' dari ' || kota` di baris itu?", 'NULL', "Nama diikuti ' dari '", 'Nama saja', 'Error'],
    ],
    null: [
      ['Apa arti NULL di sebuah kolom?', 'Nilainya tidak ada atau belum diketahui', 'Angka nol', 'Teks kosong', 'Datanya salah ketik'],
      ['Mengapa `WHERE telepon = NULL` tidak menghasilkan baris?', 'Perbandingan dengan NULL tidak pernah benar, jadi pakai IS NULL', 'NULL harus ditulis huruf kecil', 'NULL harus diapit tanda kutip', 'Kolom telepon tidak boleh disaring'],
      ['Syarat mana yang mengambil pelanggan yang teleponnya terisi?', 'telepon IS NOT NULL', 'telepon != NULL', 'telepon = NOT NULL', "telepon IS 'isi'"],
    ],
    coalesce: [
      ['Apa hasil `COALESCE(NULL, NULL, 7, 9)`?', '7', '9', 'NULL', '16'],
      ['Pelanggan tanpa belanja mendapat `SUM(qty)` berisi NULL. Cara menampilkannya sebagai 0?', 'COALESCE(SUM(qty), 0)', 'SUM(qty) + 0', 'SUM(qty, 0)', 'COUNT(qty) = 0'],
    ],

    // Window Function
    rank: [
      ['Apa yang dilakukan `ORDER BY` di dalam `OVER ( … )` pada RANK?', 'Menentukan dasar urutan peringkatnya', 'Mengurutkan tampilan hasil akhir', 'Menyaring baris', 'Mengelompokkan baris jadi satu'],
      ['Nilainya 90, 90, dan 80. Apa hasil DENSE_RANK() dari yang terbesar?', '1, 1, 2', '1, 1, 3', '1, 2, 3', '2, 2, 3'],
      ['Apa beda window function dan GROUP BY?', 'Window function mempertahankan semua baris', 'Window function hanya untuk tanggal', 'GROUP BY menambah jumlah baris', 'Tidak ada bedanya'],
    ],
    nomor: [
      ['Apa arti `PARTITION BY kategori` di dalam OVER?', 'Hitungannya dimulai ulang untuk tiap kategori', 'Hasilnya dipecah jadi beberapa tabel', 'Kategori kosong dibuang', 'Baris diurutkan menurut kategori saja'],
      ['Nilainya 90, 90, dan 80. Apa hasil ROW_NUMBER() dari yang terbesar?', '1, 2, 3', '1, 1, 3', '1, 1, 2', '2, 2, 3'],
      ['Cara mengambil satu produk termurah di tiap kategori dengan ROW_NUMBER?', 'Beri nomor per kategori di CTE, lalu saring nomor 1', 'Tulis LIMIT 1 di akhir query', 'Tulis WHERE ROW_NUMBER() = 1 langsung', 'Pakai GROUP BY nomor'],
    ],
    'running-total': [['Apa yang terjadi bila `ORDER BY` dihapus dari `SUM(jumlah) OVER (ORDER BY hari)`?', 'Semua baris berisi total keseluruhan', 'Query menjadi error', 'Semua baris berisi 0', 'Totalnya tetap bertambah per hari']],
    lag: [
      ['Apa yang diambil `LAG(omzet) OVER (ORDER BY bulan)`?', 'Omzet bulan sebelumnya', 'Omzet bulan berikutnya', 'Omzet terkecil', 'Total omzet sampai bulan itu'],
      ['Apa hasil LAG di baris pertama?', 'NULL, karena belum ada baris sebelumnya', '0', 'Nilai baris itu sendiri', 'Nilai baris terakhir'],
      ['Omzet Januari 100 dan Februari 130. Apa hasil `omzet - LAG(omzet) OVER (ORDER BY bulan)` di baris Februari?', '30', '-30', '230', '130'],
    ],

    // Analisis Bisnis
    union: [
      ['Apa syarat dua SELECT yang digabung dengan UNION?', 'Jumlah kolomnya sama', 'Nama tabelnya sama', 'Jumlah barisnya sama', 'Keduanya harus memakai WHERE'],
      ['SELECT pertama menghasilkan 4 baris, yang kedua 3 baris, dan 2 baris di antaranya kembar. Berapa baris hasil UNION ALL?', '7', '5', '4', '2'],
    ],
    'laporan-bulanan': [
      ['Satu pesanan bisa berisi beberapa produk. Cara menghitung jumlah pesanannya setelah JOIN ke `detail_pesanan`?', 'COUNT(DISTINCT pesanan.id)', 'COUNT(*)', 'SUM(pesanan.id)', 'MAX(pesanan.id)'],
      ['Laporan omzet per bulan butuh kolom apa saja?', 'Bulan pesanan, qty, dan harga', 'Nama pelanggan dan kota', 'Status dan id pelanggan', 'Kategori saja'],
      ['Omzet sebuah bulan Rp6.000.000 dari 40 pesanan. Berapa rata-rata nilai per pesanan?', 'Rp150.000', 'Rp240.000', 'Rp15.000', 'Rp600.000'],
    ],
    persen: [
      ['Mengapa ditulis `COUNT(*) * 100.0 / total` dan bukan `COUNT(*) / total * 100`?', 'Pembagian dua bilangan bulat bisa membuang angka desimalnya', 'Supaya hasilnya terurut', 'Karena 100 tidak dikenal SQL', 'Supaya totalnya ikut berubah'],
      ['Dari 20 pesanan, 3 batal. Berapa persentase batalnya?', '15%', '3%', '17%', '60%'],
      ['Apa hasil `SUM(COUNT(*)) OVER ()` setelah `GROUP BY status`?', 'Jumlah seluruh pesanan dari semua status', 'Jumlah status yang berbeda', 'Jumlah pesanan status pertama', 'Rata-rata pesanan per status'],
    ],
    'pelanggan-setia': [
      ['Pelanggan setia didefinisikan sebagai yang punya minimal 2 pesanan selesai. Bagian mana yang menyaringnya?', 'HAVING COUNT(*) >= 2', 'WHERE COUNT(*) >= 2', 'LIMIT 2', 'ORDER BY COUNT(*) DESC'],
      ['Mengapa `GROUP BY pelanggan.id` lebih aman daripada `GROUP BY pelanggan.nama`?', 'Dua orang bisa punya nama yang sama', 'Nama tidak bisa dikelompokkan', 'Id selalu terurut abjad', 'Supaya nama tidak ikut tampil'],
      ['Label `CASE WHEN COUNT(*) >= 2 THEN \'Setia\' ELSE \'Baru\' END` dihitung untuk…', 'Tiap kelompok pelanggan', 'Tiap baris pesanan', 'Seluruh tabel sekaligus', 'Pelanggan pertama saja'],
    ],
  };

  const SCM = {
    // Manajemen Persediaan
    'tinjauan-berkala': [['Pemakaian 10 unit per hari, dicek tiap 7 hari, lead time 3 hari, stok pengaman 20 unit. Berapa stok targetnya?', '120 unit', '100 unit', '90 unit', '50 unit']],

    // Operasi Gudang
    slotting: [
      ['Apa ukuran utama untuk menentukan barang yang ditaruh paling dekat area kirim?', 'Seberapa sering barang itu diambil', 'Seberapa mahal harganya', 'Seberapa baru barangnya', 'Abjad nama barangnya'],
      ['Barang X diambil 60 kali sehari. Lokasinya dipindah dari 30 meter ke 10 meter (sekali jalan). Berapa jalan yang dihemat per hari, pergi pulang?', '2.400 meter', '1.200 meter', '600 meter', '1.800 meter'],
    ],
    picking: [
      ['Apa risiko utama mengambil beberapa pesanan sekaligus (batch)?', 'Barang tertukar saat dipilah', 'Jarak jalan bertambah jauh', 'Pesanan tidak bisa dicatat', 'Rak jadi kosong'],
      ['Pada cara zona, tiap petugas…', 'Menjaga satu area dan mengambil barang di area itu saja', 'Menyelesaikan satu pesanan dari awal sampai akhir', 'Mengambil barang yang paling mahal', 'Hanya bekerja saat stok opname'],
    ],
    'stok-opname': [['Sistem mencatat 500 unit, di rak ada 490 unit. Berapa selisihnya terhadap catatan sistem?', '2%', '10%', '5%', '1%']],

    // Pembelian dan Pemasok
    'biaya-total': [['Total biaya membeli 1.000 unit adalah Rp9.800.000, tetapi 20 unit cacat. Berapa biaya per unit layak pakai?', 'Rp10.000', 'Rp9.800', 'Rp9.600', 'Rp10.200']],
    diskon: [
      ['Apa yang dibandingkan saat menilai tawaran diskon jumlah?', 'Total biaya setahun dari tiap pilihan', 'Harga per unitnya saja', 'Nama pemasoknya', 'Warna kemasannya'],
      ['Apa arti MOQ?', 'Jumlah minimum yang harus dipesan ke pemasok', 'Jumlah maksimum stok di gudang', 'Tanggal paling lambat membayar', 'Biaya simpan per unit'],
    ],
    menilai: [['Bobot harga 60% dan mutu 40%. Pemasok A mendapat nilai harga 80 dan mutu 90. Berapa nilai totalnya?', '84', '85', '86', '170']],

    // Perencanaan Produksi
    sop: [
      ['Apa hasil utama rapat S&OP?', 'Satu rencana yang disepakati semua bagian', 'Daftar harga baru', 'Laporan stok opname', 'Jadwal libur karyawan'],
      ['Strategi "level" berarti…', 'Produksi tetap setiap bulan dan kelebihannya disimpan', 'Produksi mengikuti permintaan tiap bulan', 'Produksi berhenti saat permintaan turun', 'Semua barang dibeli dari luar'],
    ],
    mrp: [
      ['Apa isi Bill of Materials (BOM)?', 'Daftar komponen dan jumlahnya untuk satu produk', 'Daftar pelanggan', 'Tagihan dari pemasok', 'Jadwal pengiriman'],
      ['Akan dirakit 30 meja. Tiap meja butuh 4 kaki, dan stok kaki ada 50. Berapa kaki yang perlu dibeli?', '70', '120', '170', '50'],
    ],
    'leher-botol': [
      ['Kapasitas tiap tahap per jam: potong 80, jahit 50, kemas 120. Berapa hasil jalurnya per jam?', '50', '80', '120', '250'],
      ['Jalur tadi dibatasi tahap jahit. Langkah mana yang menaikkan hasilnya?', 'Menambah kapasitas jahit', 'Menambah mesin potong', 'Menambah meja kemas', 'Mempercepat tahap potong'],
    ],
    takt: [
      ['Waktu kerja tersedia 480 menit dan permintaan 120 unit sehari. Berapa takt time-nya?', '4 menit', '0,25 menit', '40 menit', '360 menit'],
      ['Satu unit butuh 24 menit kerja dan takt time-nya 6 menit. Berapa pekerja yang dibutuhkan?', '4 orang', '6 orang', '18 orang', '144 orang'],
    ],

    // Transportasi dan Distribusi
    muatan: [
      ['Truk muat 3.000 kg dan 12 m³. Satu dus beratnya 10 kg dan ukurannya 0,06 m³. Berapa dus yang muat?', '200 dus', '300 dus', '500 dus', '100 dus'],
      ['Muatan bantal biasanya lebih dulu menghabiskan…', 'Ruang truk', 'Daya angkut berat', 'Waktu sopir', 'Bahan bakar'],
    ],
    transit: [
      ['Ada 5 pemasok dan 8 toko. Berapa rute bila semua pemasok mengirim langsung ke semua toko?', '40', '13', '8', '3'],
      ['Ada 5 pemasok dan 8 toko. Berapa rute bila semuanya lewat satu gudang transit?', '13', '40', '5', '26'],
    ],
    'last-mile': [
      ['Mengapa kilometer terakhir sering paling mahal per paket?', 'Muatannya terpecah ke banyak alamat', 'Jaraknya paling jauh', 'Selalu memakai pesawat', 'Paketnya selalu paling berat'],
      ['Apa yang menurunkan biaya antar per paket?', 'Lebih banyak paket dalam satu kawasan', 'Lebih sedikit paket per perjalanan', 'Alamat yang makin berjauhan', 'Antaran ulang'],
      ['Dari 100 paket, 12 gagal di antaran pertama. Berapa tingkat berhasilnya?', '88%', '12%', '112%', '76%'],
    ],
  };

  let n = 0;
  const toBank = (src) => Object.entries(src).flatMap(([l, list]) => list.map(([q, ...o]) => {
    const answer = n++ % 4;
    const [right, ...rest] = o;
    return { l, q, options: [...rest.slice(0, answer), right, ...rest.slice(answer)], answer };
  }));
  const T = global.SELARAS_TRACKS;
  T.sql.exam.push(...toBank(SQL));
  T.scm.exam = [
    ...T.scm.courses.flatMap((c) => c.chapters.flatMap((h) => h.lessons).flatMap((l) => l.tasks.filter((t) => t.options).map((t) => ({ l: l.id, ...t })))),
    ...toBank(SCM),
  ];
})(typeof window !== 'undefined' ? window : globalThis);
