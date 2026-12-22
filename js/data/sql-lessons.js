/*
 * Sembilan materi Selaras SQL. Semua pelajaran memakai susunan yang sama supaya
 * mudah diikuti: inti, perumpamaan, penjelasan, contoh, cara baca, kesalahan umum,
 * dan ringkasan. Teks ditulis dengan `kode` dan **tebal**, lalu diubah jadi HTML.
 * Hasil contoh tidak ditulis di sini: js/tracks.js menjalankan query-nya langsung.
 */
(function (global) {
  'use strict';

  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const md = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  /** o: { inti, ibarat, isi[], sql, baca[[kode, arti]], awas, ingat[] } */
  const body = (o) => `<p>${md(o.inti)}</p>
<aside class="lx-box lx-box--ibarat"><strong>Ibaratnya</strong><p>${md(o.ibarat)}</p></aside>
${o.isi.map((p) => `<p>${md(p)}</p>`).join('\n')}
<h3>Contoh</h3>
<div class="lx-ex"><pre><code>${esc(o.sql)}</code></pre><div class="lx-out" aria-live="polite"></div></div>
<h3>Cara membacanya</h3>
<dl class="lx-baca">${o.baca.map(([k, v]) => `<div><dt><code>${esc(k)}</code></dt><dd>${md(v)}</dd></div>`).join('')}</dl>
<aside class="lx-box lx-box--awas"><strong>Sering keliru</strong><p>${md(o.awas)}</p></aside>
<div class="recap"><p class="recap-title">Yang perlu diingat</p><ul>${o.ingat.map((x) => `<li>${md(x)}</li>`).join('')}</ul></div>`;

  const L = (id, title, o, ...tasks) => ({ id, title, body: body(o), contoh: o.sql, tasks });
  const T = (prompt, start, solution, hint, ordered) => ({ prompt: md(prompt), start, solution, hint, ...(ordered ? { ordered: true } : {}) });
  const ch = (title, ...lessons) => ({ title, lessons });

  global.SQL_COURSES = [
    {
      id: 'sql-101', level: 'pemula', free: true,
      title: 'Dasar SQL',
      desc: 'Mulai dari nol: mengambil data, memilih kolom, mengurutkan, dan menyaring baris yang kamu butuhkan.',
      chapters: [
        ch('Mengambil data',
          L('select', 'SELECT: mengambil data', {
            inti: 'SQL adalah bahasa untuk **meminta data** dari database. Kamu tulis apa yang dibutuhkan, database yang mencarikan.',
            ibarat: 'Kamu datang ke gudang dan memberi catatan ke penjaga: "Tolong ambilkan semua isi rak produk." Catatan itu namanya **query**.',
            isi: ['Data di database disimpan dalam **tabel**, bentuknya sama seperti tabel di Excel. Satu **baris** berisi satu catatan (satu pelanggan), satu **kolom** berisi satu jenis informasi (nama, kota).', 'Query paling sederhana punya dua bagian: `SELECT` untuk kolom apa yang diambil, dan `FROM` untuk tabel mana. Tanda bintang `*` artinya "semua kolom".'],
            sql: 'SELECT *\nFROM pelanggan;',
            baca: [['SELECT *', 'Ambil semua kolom'], ['FROM pelanggan', 'dari tabel pelanggan'], [';', 'Tanda selesai. Boleh tidak ditulis kalau query-nya cuma satu']],
            awas: 'Nama tabel harus persis sama. `FROM pelangan` akan gagal karena kurang satu huruf.',
            ingat: ['`SELECT` memilih kolom, `FROM` memilih tabel.', '`*` berarti semua kolom.', 'Query hanya membaca. Data aslinya tidak berubah.'],
          }, T('Tampilkan semua kolom dari tabel `produk`.', 'SELECT ', 'SELECT * FROM produk', 'Polanya: SELECT * FROM nama_tabel.')),

          L('kolom', 'Memilih kolom', {
            inti: 'Kamu jarang butuh semua kolom. Sebutkan saja **nama kolom** yang ingin dilihat, dipisah koma.',
            ibarat: 'Di kantin kamu tidak memesan "semua menu". Kamu sebut: nasi, ayam, es teh.',
            isi: ['Urutan kolom di hasil mengikuti urutan yang kamu tulis.', 'Judul kolom bisa diganti dengan `AS`. Yang berubah hanya judul di hasil, nama kolom di tabel tetap sama.'],
            sql: 'SELECT nama, kota AS asal\nFROM pelanggan;',
            baca: [['SELECT nama,', 'Ambil kolom nama'], ['kota AS asal', 'lalu kolom kota, tapi tampilkan dengan judul "asal"'], ['FROM pelanggan', 'dari tabel pelanggan']],
            awas: 'Koma hanya di antara kolom. Koma sebelum `FROM`, seperti `SELECT nama, kota, FROM`, membuat query gagal.',
            ingat: ['Pisahkan kolom dengan koma.', 'Kolom terakhir tidak diikuti koma.', '`AS` mengganti judul kolom di hasil.'],
          }, T('Tampilkan kolom `nama` dan `harga` dari tabel `produk`.', 'SELECT ', 'SELECT nama, harga FROM produk', 'Tulis dua nama kolom dan pisahkan dengan koma.')),

          L('hitung', 'Membuat kolom hitungan', {
            inti: 'SQL bisa berhitung. Kolom baru dibuat langsung di `SELECT`, misalnya harga setelah diskon.',
            ibarat: 'Di Excel kamu menulis `=B2*0.9` lalu menariknya ke bawah. Di SQL cukup tulis sekali, semua baris ikut dihitung.',
            isi: ['Tanda hitungnya: `+` tambah, `-` kurang, `*` kali, `/` bagi.', 'Beri nama hasil hitungan dengan `AS`. Tanpa nama, judul kolomnya akan berisi rumus dan susah dibaca.'],
            sql: 'SELECT nama, harga, harga * 0.9 AS harga_diskon\nFROM produk;',
            baca: [['nama, harga', 'Tampilkan nama dan harga asli'], ['harga * 0.9', 'kalikan harga dengan 0,9 (diskon 10%)'], ['AS harga_diskon', 'beri judul harga_diskon']],
            awas: 'Angka desimal memakai titik, bukan koma. `0,9` dibaca sebagai dua kolom terpisah. Angka ribuan juga tidak memakai titik: tulis `50000`.',
            ingat: ['Hitungan ditulis di `SELECT`.', 'Selalu beri nama dengan `AS`.', 'Desimal memakai titik.'],
          }, T('Tampilkan `nama` dan harga untuk **3 buah** tiap produk (harga dikali 3). Beri judul `harga_3`.', 'SELECT nama, \nFROM produk', 'SELECT nama, harga * 3 AS harga_3 FROM produk', 'harga * 3 AS harga_3')),

          L('urut', 'Mengurutkan dan membatasi', {
            inti: '`ORDER BY` mengurutkan hasil. `LIMIT` membatasi berapa baris yang tampil.',
            ibarat: 'Mencari tiga sales dengan omzet tertinggi bulan ini: urutkan dari yang terbesar, lalu ambil tiga teratas.',
            isi: ['`ASC` mengurutkan dari kecil ke besar (A ke Z). `DESC` sebaliknya. Kalau tidak ditulis, database memakai `ASC`.', 'Tanpa `ORDER BY`, urutan baris tidak dijamin. Jadi kalau urutan penting, selalu tulis.'],
            sql: 'SELECT nama, bergabung\nFROM pelanggan\nORDER BY bergabung DESC\nLIMIT 3;',
            baca: [['ORDER BY bergabung', 'Urutkan berdasarkan tanggal bergabung'], ['DESC', 'dari yang paling baru'], ['LIMIT 3', 'ambil 3 baris pertama saja']],
            awas: '`LIMIT` tanpa `ORDER BY` hanya mengambil 3 baris sembarang, bukan 3 terbesar.',
            ingat: ['`DESC` = besar ke kecil, `ASC` = kecil ke besar.', 'Untuk "3 termahal": `ORDER BY` dulu, baru `LIMIT`.'],
          }, T('Tampilkan `nama` dan `harga` dari **3 produk termahal**, urut dari yang paling mahal.', 'SELECT nama, harga\nFROM produk\n', 'SELECT nama, harga FROM produk ORDER BY harga DESC LIMIT 3', 'Urutkan harga dengan DESC, lalu LIMIT 3.', true),
          T('Tampilkan `nama` semua pelanggan urut **A sampai Z**.', 'SELECT nama\nFROM pelanggan\n', 'SELECT nama FROM pelanggan ORDER BY nama', 'ORDER BY nama sudah otomatis A ke Z.', true))),

        ch('Menyaring baris',
          L('where', 'WHERE: menyaring baris', {
            inti: '`WHERE` hanya menampilkan baris yang **memenuhi syarat**.',
            ibarat: 'Seperti tombol Filter di Excel. Baris yang tidak cocok disembunyikan dari hasil.',
            isi: ['Tanda pembandingnya: `=` sama dengan, `<>` tidak sama dengan, `>` lebih dari, `<` kurang dari, `>=` minimal, `<=` maksimal.', 'Teks ditulis di antara kutip satu: `\'Jakarta\'`. Angka ditulis langsung tanpa kutip.'],
            sql: 'SELECT nama, harga\nFROM produk\nWHERE harga >= 60000;',
            baca: [['SELECT nama, harga', 'Tampilkan nama dan harga'], ['FROM produk', 'dari tabel produk'], ['WHERE harga >= 60000', 'tapi hanya yang harganya 60.000 atau lebih']],
            awas: 'Teks tanpa kutip, seperti `kota = Jakarta`, membuat database mencari kolom bernama Jakarta. Besar kecil huruf juga dihitung: `\'jakarta\'` tidak sama dengan `\'Jakarta\'`.',
            ingat: ['`WHERE` ditulis setelah `FROM`.', 'Teks pakai kutip satu, angka tidak.', 'Urutannya: SELECT, FROM, WHERE, ORDER BY, LIMIT.'],
          }, T('Tampilkan `nama` pelanggan yang tinggal di kota **Jakarta**.', 'SELECT nama\nFROM pelanggan\n', "SELECT nama FROM pelanggan WHERE kota = 'Jakarta'", "Teks memakai kutip satu: kota = 'Jakarta'."),
          T('Tampilkan `nama` dan `harga` produk yang harganya **di bawah 50.000**.', 'SELECT nama, harga\nFROM produk\n', 'SELECT nama, harga FROM produk WHERE harga < 50000', 'WHERE harga < 50000, tanpa titik ribuan.')),

          L('and-or', 'Menggabungkan syarat', {
            inti: '`AND` berarti **semua** syarat harus benar. `OR` berarti **salah satu** saja sudah cukup.',
            ibarat: 'Cari kos yang "dekat kampus DAN ada wifi" hasilnya sedikit. Cari yang "dekat kampus ATAU ada wifi" hasilnya lebih banyak.',
            isi: ['`IN` adalah cara singkat menulis banyak `OR` untuk kolom yang sama. `kategori IN (\'Kopi\', \'Teh\')` sama dengan `kategori = \'Kopi\' OR kategori = \'Teh\'`.', '`BETWEEN 40000 AND 60000` mengambil nilai dari 40.000 sampai 60.000. Angka awal dan akhirnya ikut dihitung.'],
            sql: "SELECT id, tanggal, status\nFROM pesanan\nWHERE status = 'selesai'\n  AND tanggal >= '2024-06-01';",
            baca: [["status = 'selesai'", 'Statusnya harus selesai'], ['AND', 'dan sekaligus'], ["tanggal >= '2024-06-01'", 'tanggalnya 1 Juni 2024 atau sesudahnya']],
            awas: 'Saat memakai `AND` dan `OR` bersamaan, beri tanda kurung. Tanpa kurung, `AND` dikerjakan lebih dulu dan hasilnya bisa tidak sesuai maksudmu.',
            ingat: ['`AND`: semua benar. `OR`: cukup satu.', '`IN` untuk daftar pilihan, `BETWEEN` untuk rentang.', 'Campur `AND` dan `OR`? Pakai kurung.'],
          }, T('Tampilkan `nama` dan `harga` produk berkategori **Kopi atau Teh** yang harganya **di bawah 50.000**.', 'SELECT nama, harga\nFROM produk\nWHERE ', "SELECT nama, harga FROM produk WHERE kategori IN ('Kopi','Teh') AND harga < 50000", "kategori IN ('Kopi', 'Teh') AND harga < 50000"),
          T('Tampilkan `nama` dan `harga` produk yang harganya **antara 40.000 dan 60.000**.', 'SELECT nama, harga\nFROM produk\nWHERE ', 'SELECT nama, harga FROM produk WHERE harga BETWEEN 40000 AND 60000', 'harga BETWEEN 40000 AND 60000')),

          L('like', 'Mencari potongan teks', {
            inti: '`LIKE` mencari teks yang **mirip pola** tertentu, saat kamu tidak tahu tulisan lengkapnya.',
            ibarat: 'Seperti mengetik sebagian nama di kolom cari kontak HP, lalu semua yang cocok muncul.',
            isi: ['Tanda `%` artinya "boleh huruf apa saja, berapa pun panjangnya".', 'Letak `%` menentukan artinya. `\'S%\'` diawali S, `\'%g\'` diakhiri g, dan `\'%Teh%\'` mengandung kata Teh di mana saja.'],
            sql: "SELECT nama\nFROM produk\nWHERE nama LIKE 'Kopi%';",
            baca: [['nama LIKE', 'Namanya cocok dengan pola'], ["'Kopi%'", 'diawali kata Kopi, setelah itu bebas']],
            awas: 'Jangan pakai `=` dengan `%`. `nama = \'%Teh%\'` mencari produk yang namanya benar-benar tertulis "%Teh%".',
            ingat: ['`%` = teks apa saja.', 'Kata di tengah: beri `%` di kiri dan kanan.'],
          }, T('Tampilkan `nama` produk yang namanya **mengandung kata "Teh"**.', 'SELECT nama\nFROM produk\nWHERE ', "SELECT nama FROM produk WHERE nama LIKE '%Teh%'", "Beri % di kiri dan kanan: '%Teh%'.")),

          L('unik', 'DISTINCT: tanpa pengulangan', {
            inti: '`DISTINCT` membuang baris yang sama, jadi setiap nilai hanya muncul sekali.',
            ibarat: 'Kamu bertanya "pelanggan kita dari kota mana saja?" Jawabannya daftar kota, bukan menyebut Jakarta tiga kali.',
            isi: ['Cocok untuk melihat pilihan apa saja yang ada di sebuah kolom sebelum kamu menyaringnya dengan `WHERE`.', 'Kalau kolomnya lebih dari satu, yang dianggap sama adalah kombinasi semua kolom itu.'],
            sql: 'SELECT DISTINCT kota\nFROM pelanggan;',
            baca: [['SELECT DISTINCT', 'Ambil nilai yang berbeda saja'], ['kota', 'dari kolom kota']],
            awas: '`DISTINCT` ditulis satu kali tepat setelah `SELECT`, bukan di depan tiap kolom.',
            ingat: ['`DISTINCT` membuang baris kembar.', 'Pakai untuk mengenal isi sebuah kolom.'],
          }, T('Tampilkan daftar `kategori` produk **tanpa pengulangan**.', 'SELECT \nFROM produk', 'SELECT DISTINCT kategori FROM produk', 'SELECT DISTINCT kategori'))),
      ],
    },
    {
      id: 'sql-ringkas', level: 'pemula', free: false,
      title: 'Meringkas Data',
      desc: 'Mengubah ratusan baris jadi angka yang bisa dibaca: jumlah, rata-rata, dan ringkasan per kelompok.',
      chapters: [
        ch('Satu angka',
          L('agregat', 'COUNT, SUM, AVG, MIN, MAX', {
            inti: 'Fungsi agregat mengubah **banyak baris menjadi satu angka**.',
            ibarat: 'Sama seperti `=SUM()` dan `=AVERAGE()` di baris paling bawah tabel Excel.',
            isi: ['`COUNT(*)` menghitung jumlah baris. `SUM` menjumlahkan, `AVG` mencari rata-rata, `MIN` nilai terkecil, dan `MAX` nilai terbesar.', 'Kalau ada `WHERE`, baris disaring dulu, baru dihitung.'],
            sql: 'SELECT COUNT(*) AS jumlah_produk,\n  MIN(harga) AS termurah,\n  MAX(harga) AS termahal\nFROM produk;',
            baca: [['COUNT(*)', 'Hitung ada berapa baris'], ['MIN(harga)', 'cari harga paling kecil'], ['MAX(harga)', 'cari harga paling besar']],
            awas: 'Jangan campur kolom biasa dengan agregat tanpa `GROUP BY`. `SELECT nama, MAX(harga)` membingungkan: satu angka, tapi nama yang mana?',
            ingat: ['Banyak baris masuk, satu angka keluar.', '`WHERE` bekerja sebelum penghitungan.'],
          }, T('Hitung **berapa pesanan** yang berstatus `selesai`.', 'SELECT COUNT(*)\nFROM pesanan\n', "SELECT COUNT(*) FROM pesanan WHERE status = 'selesai'", "Tambahkan WHERE status = 'selesai'."),
          T('Hitung **rata-rata harga** produk berkategori `Kopi`.', 'SELECT \nFROM produk\n', "SELECT AVG(harga) FROM produk WHERE kategori = 'Kopi'", "AVG(harga), lalu saring kategori = 'Kopi'."))),
        ch('Angka per kelompok',
          L('group-by', 'GROUP BY: ringkasan per kelompok', {
            inti: '`GROUP BY` mengumpulkan baris yang nilainya sama, lalu menghitung angka untuk **tiap kelompok**.',
            ibarat: 'Kamu memisahkan uang koin ke beberapa toples menurut nilainya, lalu menghitung isi tiap toples. Di Excel ini adalah PivotTable.',
            isi: ['Kata kuncinya biasanya "per" atau "tiap": jumlah pesanan **per** status, rata-rata harga **tiap** kategori. Kata setelah "per" itulah yang masuk ke `GROUP BY`.'],
            sql: 'SELECT status, COUNT(*) AS jumlah\nFROM pesanan\nGROUP BY status;',
            baca: [['GROUP BY status', 'Kumpulkan baris yang statusnya sama'], ['COUNT(*)', 'hitung isi tiap kumpulan'], ['SELECT status', 'tampilkan nama kumpulannya']],
            awas: 'Kolom di `SELECT` yang bukan hitungan harus ikut ditulis di `GROUP BY`. Kalau tidak, angkanya tidak jelas milik siapa.',
            ingat: ['"Per kota" berarti `GROUP BY kota`.', 'Satu kelompok menjadi satu baris hasil.'],
          }, T('Tampilkan `kota` dan **jumlah pelanggan** di tiap kota.', 'SELECT kota, COUNT(*) AS jumlah\nFROM pelanggan\n', 'SELECT kota, COUNT(*) AS jumlah FROM pelanggan GROUP BY kota', 'Tambahkan GROUP BY kota.'),
          T('Tampilkan `kategori` dan **harga termahal** di tiap kategori.', 'SELECT \nFROM produk\n', 'SELECT kategori, MAX(harga) FROM produk GROUP BY kategori', 'SELECT kategori, MAX(harga), lalu GROUP BY kategori.')),

          L('group-dua', 'Kelompok dari dua kolom', {
            inti: 'Kelompok boleh dibuat dari **lebih dari satu kolom**, misalnya per pelanggan dan per status.',
            ibarat: 'Cucian dipisah menurut warna, lalu tiap warna dipisah lagi menurut jenis baju.',
            isi: ['Tulis semua kolomnya di `GROUP BY`, dipisah koma. Setiap kombinasi yang ada di data menjadi satu baris hasil.'],
            sql: 'SELECT pelanggan_id, status, COUNT(*) AS jumlah\nFROM pesanan\nGROUP BY pelanggan_id, status\nORDER BY pelanggan_id;',
            baca: [['GROUP BY pelanggan_id, status', 'Satu kelompok untuk tiap pasangan pelanggan dan status'], ['COUNT(*)', 'hitung pesanan di tiap kelompok'], ['ORDER BY pelanggan_id', 'urutkan supaya mudah dibaca']],
            awas: 'Kombinasi yang tidak ada di data tidak muncul sebagai 0. Ia tidak tampil sama sekali.',
            ingat: ['Pisahkan kolom kelompok dengan koma.', 'Makin banyak kolom, makin kecil kelompoknya.'],
          }, T('Tampilkan `tanggal`, `status`, dan **jumlah pesanan** untuk tiap pasangan tanggal dan status.', 'SELECT tanggal, status, COUNT(*) AS jumlah\nFROM pesanan\n', 'SELECT tanggal, status, COUNT(*) FROM pesanan GROUP BY tanggal, status', 'GROUP BY tanggal, status')),

          L('having', 'HAVING: menyaring kelompok', {
            inti: '`HAVING` menyaring **hasil kelompok**, sedangkan `WHERE` menyaring baris sebelum dikelompokkan.',
            ibarat: '`WHERE` memilih siapa yang boleh ikut lomba. `HAVING` memilih tim mana yang lolos setelah skornya dihitung.',
            isi: ['Syarat seperti "pelanggan dengan minimal 2 pesanan" baru bisa dicek setelah pesanannya dihitung. Karena itu syaratnya ditaruh di `HAVING`.'],
            sql: 'SELECT pelanggan_id, COUNT(*) AS jumlah\nFROM pesanan\nGROUP BY pelanggan_id\nHAVING COUNT(*) >= 2;',
            baca: [['GROUP BY pelanggan_id', 'Kumpulkan pesanan tiap pelanggan'], ['COUNT(*)', 'hitung jumlahnya'], ['HAVING COUNT(*) >= 2', 'tampilkan hanya yang punya 2 pesanan atau lebih']],
            awas: '`WHERE COUNT(*) >= 2` akan gagal, karena saat `WHERE` bekerja jumlahnya belum dihitung.',
            ingat: ['Syarat untuk baris: `WHERE`.', 'Syarat untuk hasil hitungan: `HAVING`.', '`HAVING` ditulis setelah `GROUP BY`.'],
          }, T('Tampilkan `kota` dan jumlah pelanggannya, hanya untuk kota yang punya **lebih dari 1 pelanggan**.', 'SELECT kota, COUNT(*) AS jumlah\nFROM pelanggan\nGROUP BY kota\n', 'SELECT kota, COUNT(*) AS jumlah FROM pelanggan GROUP BY kota HAVING COUNT(*) > 1', 'HAVING COUNT(*) > 1'))),
      ],
    },
    {
      id: 'sql-join', level: 'menengah', free: false, freeLessons: ['inner-join'], // contoh gratis dari materi berbayar
      title: 'Menggabungkan Tabel',
      desc: 'Menyambung pelanggan, pesanan, dan produk dengan JOIN, sampai menemukan data yang tidak punya pasangan.',
      chapters: [
        ch('Menyambung tabel',
          L('inner-join', 'Mengenal JOIN', {
            inti: '`JOIN` menyambung dua tabel lewat **kolom yang isinya sama**.',
            ibarat: 'Di nota tertulis "nomor member 3". Untuk tahu siapa orangnya, kamu cari nomor 3 di buku member. JOIN melakukan itu untuk semua nota sekaligus. Di Excel ini VLOOKUP.',
            isi: ['Tabel `pesanan` tidak menyimpan nama pelanggan, hanya `pelanggan_id`. Angka itu menunjuk ke kolom `id` di tabel `pelanggan`.', 'Beri nama pendek untuk tiap tabel, misalnya `ps` dan `pl`, lalu tulis `pl.nama` supaya jelas kolom itu milik tabel mana.'],
            sql: 'SELECT ps.id, pl.nama, ps.status\nFROM pesanan ps\nJOIN pelanggan pl ON pl.id = ps.pelanggan_id;',
            baca: [['FROM pesanan ps', 'Mulai dari tabel pesanan, panggil dia ps'], ['JOIN pelanggan pl', 'sambungkan dengan tabel pelanggan, panggil pl'], ['ON pl.id = ps.pelanggan_id', 'pasangkan baris yang nomornya sama']],
            awas: 'Salah memasangkan kolom, misalnya `ON pl.id = ps.id`, tidak memunculkan error. Hasilnya tetap keluar tapi salah, jadi selalu cek kolom di `ON`.',
            ingat: ['`JOIN` menyebut tabel kedua, `ON` menyebut cara memasangkannya.', 'Hanya baris yang punya pasangan yang muncul.'],
          }, T('Tampilkan `id` pesanan, `nama` pelanggan, dan `tanggal` untuk setiap pesanan.', 'SELECT ps.id, pl.nama, ps.tanggal\nFROM pesanan ps\n', 'SELECT ps.id, pl.nama, ps.tanggal FROM pesanan ps JOIN pelanggan pl ON pl.id = ps.pelanggan_id', 'JOIN pelanggan pl ON pl.id = ps.pelanggan_id')),

          L('join-agregat', 'JOIN lalu meringkas', {
            inti: 'Hasil `JOIN` bisa langsung diringkas dengan `GROUP BY`, seolah-olah itu satu tabel besar.',
            ibarat: 'Gabungkan dulu dua daftar jadi satu, baru hitung totalnya.',
            isi: ['Kita ingin tahu barang terjual per kategori. Jumlahnya ada di `detail_pesanan`, nama kategorinya ada di `produk`. Jadi: sambungkan, lalu kelompokkan.'],
            sql: 'SELECT pr.kategori, SUM(d.qty) AS total_qty\nFROM detail_pesanan d\nJOIN produk pr ON pr.id = d.produk_id\nGROUP BY pr.kategori;',
            baca: [['JOIN produk pr ON …', 'Tempelkan data produk ke tiap baris pesanan'], ['GROUP BY pr.kategori', 'kumpulkan per kategori'], ['SUM(d.qty)', 'jumlahkan barang yang terjual']],
            awas: 'Urutannya tetap: `JOIN` dulu, lalu `WHERE`, lalu `GROUP BY`. `JOIN` setelah `GROUP BY` akan gagal.',
            ingat: ['JOIN menyatukan, GROUP BY meringkas.', 'Ambil angka dari tabel yang mencatat kejadian, ambil nama dari tabel datanya.'],
          }, T('Tampilkan `nama` produk dan **total qty** terjualnya (semua status), urut dari qty terbanyak. Kalau qty sama, urutkan nama A sampai Z.', 'SELECT pr.nama, SUM(d.qty) AS total_qty\nFROM detail_pesanan d\n', 'SELECT pr.nama, SUM(d.qty) AS total_qty FROM detail_pesanan d JOIN produk pr ON pr.id = d.produk_id GROUP BY pr.nama ORDER BY total_qty DESC, pr.nama', 'JOIN produk, GROUP BY pr.nama, lalu ORDER BY total_qty DESC, pr.nama.', true)),

          L('omzet', 'Menghitung omzet dari tiga tabel', {
            inti: 'Omzet adalah **jumlah barang dikali harga**. Datanya tersebar di tiga tabel, jadi kita butuh dua `JOIN`.',
            ibarat: 'Untuk menghitung total belanja, kamu butuh nota (apa yang dibeli), daftar harga, dan catatan apakah pesanannya jadi atau batal.',
            isi: ['`detail_pesanan` punya `qty`, `produk` punya `harga`, dan `pesanan` punya `status`. Sambungkan satu per satu: setiap tabel tambahan butuh satu `JOIN`.', 'Pesanan batal biasanya tidak dihitung sebagai omzet, jadi saring dengan `WHERE`.'],
            sql: 'SELECT d.pesanan_id, SUM(d.qty * pr.harga) AS omzet\nFROM detail_pesanan d\nJOIN produk pr ON pr.id = d.produk_id\nGROUP BY d.pesanan_id;',
            baca: [['d.qty * pr.harga', 'Hitung nilai tiap baris'], ['SUM(…)', 'jumlahkan semua baris'], ['GROUP BY d.pesanan_id', 'satu total untuk tiap pesanan']],
            awas: 'Jangan menulis `SUM(d.qty) * pr.harga`. Setiap produk harganya berbeda, jadi kalikan dulu per baris, baru jumlahkan.',
            ingat: ['Omzet = `SUM(qty * harga)`.', 'Tiga tabel berarti dua `JOIN`.', 'Saring pesanan batal.'],
          }, T('Tampilkan `id` pesanan dan **omzet**-nya, hanya untuk pesanan berstatus `selesai`.', 'SELECT ps.id, SUM(d.qty * pr.harga) AS omzet\nFROM pesanan ps\n', "SELECT ps.id, SUM(d.qty * pr.harga) FROM pesanan ps JOIN detail_pesanan d ON d.pesanan_id = ps.id JOIN produk pr ON pr.id = d.produk_id WHERE ps.status = 'selesai' GROUP BY ps.id", "Dua JOIN (detail_pesanan dan produk), WHERE ps.status = 'selesai', GROUP BY ps.id."))),
        ch('Data tanpa pasangan',
          L('left-join', 'LEFT JOIN: yang tidak cocok tetap ikut', {
            inti: '`LEFT JOIN` menampilkan **semua baris tabel pertama**, walaupun tidak punya pasangan di tabel kedua.',
            ibarat: 'Rekap absensi kantor: semua karyawan tetap tercantum di daftar. Yang tidak hadir kolomnya kosong, bukan dihapus dari daftar.',
            isi: ['`JOIN` biasa membuang pelanggan yang belum pernah memesan. Dengan `LEFT JOIN`, mereka tetap muncul dan kolom pesanannya berisi `NULL` (kosong).', 'Untuk menghitung pesanan, pakai `COUNT(ps.id)`. Sel kosong tidak ikut dihitung, jadi pelanggan tanpa pesanan mendapat angka 0.'],
            sql: 'SELECT pl.nama, ps.id AS pesanan\nFROM pelanggan pl\nLEFT JOIN pesanan ps ON ps.pelanggan_id = pl.id;',
            baca: [['FROM pelanggan pl', 'Tabel pertama: semua barisnya dipertahankan'], ['LEFT JOIN pesanan ps', 'tempelkan pesanan kalau ada'], ['ON ps.pelanggan_id = pl.id', 'pasangkan lewat nomor pelanggan']],
            awas: '`COUNT(*)` menghitung baris, termasuk baris yang kosong. Pelanggan tanpa pesanan akan tercatat 1, padahal seharusnya 0.',
            ingat: ['Tabel di `FROM` adalah yang dijaga utuh.', 'Tidak ada pasangan = `NULL`.', 'Pakai `COUNT(kolom)`, bukan `COUNT(*)`.'],
          }, T('Tampilkan `nama` **semua** pelanggan dan **jumlah pesanannya**, termasuk yang belum pernah memesan (jumlahnya 0).', 'SELECT pl.nama, COUNT(ps.id) AS jumlah_pesanan\nFROM pelanggan pl\n', 'SELECT pl.nama, COUNT(ps.id) FROM pelanggan pl LEFT JOIN pesanan ps ON ps.pelanggan_id = pl.id GROUP BY pl.id, pl.nama', 'LEFT JOIN pesanan ps ON ps.pelanggan_id = pl.id, lalu GROUP BY pl.id, pl.nama.')),

          L('tanpa-pasangan', 'Mencari yang belum punya pasangan', {
            inti: '`LEFT JOIN` ditambah `IS NULL` menemukan data yang **tidak punya pasangan**, misalnya pelanggan yang belum pernah beli.',
            ibarat: 'Dari daftar undangan, cari siapa yang belum mengisi buku tamu.',
            isi: ['Setelah `LEFT JOIN`, baris tanpa pasangan punya `NULL` di kolom tabel kedua. Tinggal saring baris yang kosong itu.', 'Contoh di bawah mencari produk yang belum pernah dipesan dalam jumlah 3 atau lebih sekaligus.'],
            sql: 'SELECT pr.nama\nFROM produk pr\nLEFT JOIN detail_pesanan d\n  ON d.produk_id = pr.id AND d.qty >= 3\nWHERE d.produk_id IS NULL;',
            baca: [['LEFT JOIN detail_pesanan d', 'Tempelkan pesanan ke tiap produk'], ['AND d.qty >= 3', 'yang jumlahnya minimal 3'], ['WHERE d.produk_id IS NULL', 'ambil produk yang tidak mendapat pasangan']],
            awas: 'Tulis `IS NULL`, bukan `= NULL`. Perbandingan dengan `=` tidak pernah cocok untuk sel kosong.',
            ingat: ['Pola: `LEFT JOIN` lalu `WHERE … IS NULL`.', 'Kosong dicek dengan `IS NULL`.'],
          }, T('Tampilkan `nama` pelanggan yang **belum pernah memesan** sama sekali.', 'SELECT pl.nama\nFROM pelanggan pl\n', 'SELECT pl.nama FROM pelanggan pl LEFT JOIN pesanan ps ON ps.pelanggan_id = pl.id WHERE ps.id IS NULL', 'LEFT JOIN pesanan, lalu WHERE ps.id IS NULL.'))),
      ],
    },
    {
      id: 'sql-case', level: 'menengah', free: false,
      title: 'Logika dengan CASE',
      desc: 'Memberi label otomatis, membuat kelas harga, dan menghitung dengan syarat, seperti IF di Excel.',
      chapters: [
        ch('Memberi label',
          L('case', 'CASE WHEN: IF-nya SQL', {
            inti: '`CASE` memberi label berdasarkan syarat: **kalau begini, tulis ini; selain itu, tulis itu**.',
            ibarat: 'Petugas parkir melihat kendaraan: kalau motor, ke kiri; kalau mobil, ke kanan; selain itu, tanya dulu.',
            isi: ['Syarat dicek dari atas ke bawah. Begitu ada yang cocok, sisanya dilewati.', '`ELSE` menangkap semua yang tidak cocok. `END` menutup CASE, dan `AS` memberi judul kolomnya.'],
            sql: "SELECT nama, harga,\n  CASE WHEN harga >= 80000 THEN 'Mahal'\n       WHEN harga >= 50000 THEN 'Sedang'\n       ELSE 'Murah' END AS kelas\nFROM produk;",
            baca: [["WHEN harga >= 80000 THEN 'Mahal'", 'Kalau harganya 80.000 ke atas, tulis Mahal'], ["WHEN harga >= 50000 THEN 'Sedang'", 'kalau tidak, tapi 50.000 ke atas, tulis Sedang'], ["ELSE 'Murah' END", 'sisanya Murah, selesai']],
            awas: 'Urutan syarat penting. Kalau `>= 50000` ditaruh paling atas, produk 120.000 juga akan berlabel Sedang.',
            ingat: ['Bentuknya: `CASE WHEN … THEN … ELSE … END`.', 'Syarat paling ketat ditaruh di atas.', 'Jangan lupa `END`.'],
          }, T("Tampilkan `id` pesanan dan kolom `keterangan`: `'Berhasil'` bila status `selesai`, `'Batal'` bila `batal`, selain itu `'Proses'`.", 'SELECT id,\n  CASE \n  END AS keterangan\nFROM pesanan', "SELECT id, CASE WHEN status = 'selesai' THEN 'Berhasil' WHEN status = 'batal' THEN 'Batal' ELSE 'Proses' END FROM pesanan", "CASE WHEN status = 'selesai' THEN 'Berhasil' WHEN status = 'batal' THEN 'Batal' ELSE 'Proses' END")),

          L('case-kelompok', 'Mengelompokkan dari label', {
            inti: 'Label dari `CASE` bisa dipakai di `GROUP BY`, jadi kamu membuat **kelompok sendiri**.',
            ibarat: 'Skor kinerja diubah jadi A, B, C, lalu kamu hitung berapa karyawan di tiap huruf.',
            isi: ['Kelompok yang kamu mau sering tidak ada di tabel, misalnya kelas harga. Buat dulu labelnya dengan `CASE`, lalu kelompokkan memakai judul kolomnya.'],
            sql: "SELECT CASE WHEN harga >= 60000 THEN 'Premium'\n            ELSE 'Biasa' END AS kelas,\n  COUNT(*) AS jumlah\nFROM produk\nGROUP BY kelas;",
            baca: [['CASE … END AS kelas', 'Beri label tiap produk'], ['GROUP BY kelas', 'kumpulkan menurut label'], ['COUNT(*)', 'hitung isi tiap label']],
            awas: 'Memakai judul buatan sendiri di `GROUP BY` berjalan di SQLite, MySQL, dan PostgreSQL. Di SQL Server kamu harus menulis ulang seluruh `CASE` di `GROUP BY`.',
            ingat: ['`CASE` membuat kelompok yang tidak ada di tabel.', 'Beri judul dengan `AS`, lalu pakai di `GROUP BY`.'],
          }, T("Hitung jumlah pelanggan per `wilayah`: `'Jakarta'` bila kotanya Jakarta, selain itu `'Luar Jakarta'`.", 'SELECT CASE \n  END AS wilayah,\n  COUNT(*) AS jumlah\nFROM pelanggan\n', "SELECT CASE WHEN kota = 'Jakarta' THEN 'Jakarta' ELSE 'Luar Jakarta' END AS wilayah, COUNT(*) FROM pelanggan GROUP BY wilayah", "CASE WHEN kota = 'Jakarta' THEN 'Jakarta' ELSE 'Luar Jakarta' END, lalu GROUP BY wilayah."))),
        ch('Menghitung dengan syarat',
          L('case-agregat', 'Hitungan bersyarat', {
            inti: '`CASE` di dalam `SUM` menghitung **hanya baris yang memenuhi syarat**.',
            ibarat: 'Beri nilai 1 untuk setiap yang cocok dan 0 untuk yang tidak, lalu jumlahkan. Di Excel ini COUNTIF.',
            isi: ['Keuntungannya, beberapa hitungan bisa dibuat sekaligus dalam satu baris hasil, masing-masing jadi kolom sendiri.'],
            sql: 'SELECT\n  SUM(CASE WHEN harga >= 50000 THEN 1 ELSE 0 END) AS mahal,\n  SUM(CASE WHEN harga < 50000 THEN 1 ELSE 0 END) AS murah\nFROM produk;',
            baca: [['CASE WHEN harga >= 50000 THEN 1 ELSE 0 END', 'Beri angka 1 kalau cocok, 0 kalau tidak'], ['SUM(…)', 'jumlahkan angka 1 itu'], ['AS mahal', 'hasilnya jumlah produk mahal']],
            awas: '`COUNT(CASE … ELSE 0 END)` menghitung semua baris, karena 0 tetap dianggap ada isinya. Pakai `SUM`.',
            ingat: ['Pola: `SUM(CASE WHEN syarat THEN 1 ELSE 0 END)`.', 'Satu syarat menjadi satu kolom.'],
          }, T('Untuk setiap `pelanggan_id`, tampilkan jumlah pesanan `selesai` dan jumlah pesanan `batal` (dua kolom).', "SELECT pelanggan_id,\n  SUM(CASE WHEN status = 'selesai' THEN 1 ELSE 0 END) AS selesai,\n  \nFROM pesanan\nGROUP BY pelanggan_id", "SELECT pelanggan_id, SUM(CASE WHEN status='selesai' THEN 1 ELSE 0 END), SUM(CASE WHEN status='batal' THEN 1 ELSE 0 END) FROM pesanan GROUP BY pelanggan_id", "Tambahkan kolom kedua dengan pola yang sama untuk status = 'batal'.")),

          L('case-urut', 'Mengurutkan sesuai keinginan', {
            inti: '`CASE` di `ORDER BY` membuat **urutan sendiri**, bukan sekadar A sampai Z.',
            ibarat: 'Antrean rumah sakit: yang darurat didahulukan, bukan yang namanya berawalan A.',
            isi: ['Beri tiap nilai sebuah angka urutan. Yang angkanya paling kecil tampil paling atas.'],
            sql: "SELECT id, status\nFROM pesanan\nORDER BY CASE status\n    WHEN 'dikirim' THEN 1\n    WHEN 'selesai' THEN 2\n    ELSE 3 END, id;",
            baca: [['CASE status', 'Lihat isi kolom status'], ["WHEN 'dikirim' THEN 1", 'dikirim mendapat nomor 1, jadi paling atas'], [', id', 'kalau statusnya sama, urutkan menurut id']],
            awas: 'Nilai yang tidak disebut dan tanpa `ELSE` menjadi kosong, dan di SQLite yang kosong tampil paling atas.',
            ingat: ['Angka kecil tampil lebih dulu.', 'Bentuk singkat: `CASE kolom WHEN nilai THEN …`.'],
          }, T("Tampilkan `nama` dan `kategori` produk dengan urutan kategori **Teh dulu, lalu Kopi, lalu lainnya**. Di dalam tiap kategori, urutkan `nama` A sampai Z.", 'SELECT nama, kategori\nFROM produk\nORDER BY CASE kategori\n', "SELECT nama, kategori FROM produk ORDER BY CASE kategori WHEN 'Teh' THEN 1 WHEN 'Kopi' THEN 2 ELSE 3 END, nama", "WHEN 'Teh' THEN 1 WHEN 'Kopi' THEN 2 ELSE 3 END, nama", true))),
      ],
    },
    {
      id: 'sql-subquery', level: 'menengah', free: false,
      title: 'Subquery dan CTE',
      desc: 'Memecah pertanyaan rumit menjadi langkah kecil: hasil query pertama dipakai oleh query berikutnya.',
      chapters: [
        ch('Query di dalam query',
          L('subquery', 'Subquery: jawab dulu yang di dalam', {
            inti: 'Subquery adalah **query di dalam tanda kurung**. Hasilnya dipakai oleh query di luarnya.',
            ibarat: 'Untuk mencari siapa yang nilainya di atas rata-rata, kamu harus tahu rata-ratanya dulu. Pertanyaan pertama menjawab pertanyaan kedua.',
            isi: ['Database mengerjakan bagian dalam kurung lebih dulu. Kalau hasilnya satu angka, angka itu bisa langsung dibandingkan dengan `>`, `<`, atau `=`.'],
            sql: "SELECT nama, bergabung\nFROM pelanggan\nWHERE bergabung < (\n  SELECT bergabung FROM pelanggan WHERE nama = 'Sari'\n);",
            baca: [["(SELECT bergabung … 'Sari')", 'Langkah 1: cari kapan Sari bergabung'], ['WHERE bergabung < (…)', 'Langkah 2: ambil pelanggan yang bergabung sebelum tanggal itu']],
            awas: 'Dengan `=`, `<`, atau `>`, subquery harus menghasilkan satu nilai saja. Kalau hasilnya banyak baris, pakai `IN`.',
            ingat: ['Yang di dalam kurung dikerjakan dulu.', 'Coba jalankan bagian dalam kurung sendirian untuk mengeceknya.'],
          }, T('Tampilkan `nama` dan `harga` produk yang harganya **di atas rata-rata** harga semua produk.', 'SELECT nama, harga\nFROM produk\nWHERE harga > ', 'SELECT nama, harga FROM produk WHERE harga > (SELECT AVG(harga) FROM produk)', 'harga > (SELECT AVG(harga) FROM produk)')),

          L('subquery-in', 'Subquery berupa daftar', {
            inti: 'Subquery yang menghasilkan **banyak baris** dipakai bersama `IN` (ada di daftar) atau `NOT IN` (tidak ada di daftar).',
            ibarat: 'Satpam mencocokkan nama tamu dengan daftar undangan. Ada di daftar, silakan masuk.',
            isi: ['Bagian dalam membuat daftar, bagian luar mencocokkan. Cara ini sering lebih mudah dibaca daripada `JOIN` kalau kamu tidak butuh kolom dari tabel kedua.'],
            sql: "SELECT nama, kota\nFROM pelanggan\nWHERE id IN (\n  SELECT pelanggan_id FROM pesanan WHERE status = 'batal'\n);",
            baca: [["SELECT pelanggan_id … 'batal'", 'Buat daftar pelanggan yang pernah batal'], ['WHERE id IN (…)', 'ambil pelanggan yang nomornya ada di daftar itu']],
            awas: '`NOT IN` memberi hasil kosong kalau daftarnya mengandung `NULL`. Kalau ragu, tambahkan `WHERE kolom IS NOT NULL` di dalam subquery.',
            ingat: ['Satu nilai: pakai `=` atau `>`.', 'Banyak nilai: pakai `IN`.'],
          }, T('Tampilkan `nama` pelanggan yang punya pesanan berstatus `dikirim`.', 'SELECT nama\nFROM pelanggan\nWHERE id IN (\n', "SELECT nama FROM pelanggan WHERE id IN (SELECT pelanggan_id FROM pesanan WHERE status = 'dikirim')", "SELECT pelanggan_id FROM pesanan WHERE status = 'dikirim'"))),
        ch('Memberi nama tiap langkah',
          L('cte', 'CTE: langkah yang diberi nama', {
            inti: '`WITH` menyimpan hasil query sementara dan **memberinya nama**, supaya bisa dipakai seperti tabel.',
            ibarat: 'Resep masak: "Siapkan bumbu halus." Setelah itu, resep cukup menyebut "masukkan bumbu halus" tanpa mengulang isinya.',
            isi: ['Query panjang jadi lebih mudah dibaca karena setiap langkah punya nama. Sebutan resminya CTE, singkatan dari Common Table Expression.', 'Tabel sementara ini hanya ada selama query berjalan. Database aslinya tidak bertambah tabel.'],
            sql: 'WITH omzet_pesanan AS (\n  SELECT d.pesanan_id, SUM(d.qty * pr.harga) AS omzet\n  FROM detail_pesanan d\n  JOIN produk pr ON pr.id = d.produk_id\n  GROUP BY d.pesanan_id\n)\nSELECT *\nFROM omzet_pesanan\nWHERE omzet > 150000;',
            baca: [['WITH omzet_pesanan AS (…)', 'Langkah 1: hitung omzet tiap pesanan, beri nama omzet_pesanan'], ['FROM omzet_pesanan', 'Langkah 2: pakai hasilnya seperti tabel biasa'], ['WHERE omzet > 150000', 'lalu saring yang di atas 150.000']],
            awas: 'Setelah kurung tutup, langsung tulis `SELECT` tanpa titik koma. Titik koma akan memutus query di tengah.',
            ingat: ['`WITH nama AS ( query )`.', 'Pilih nama yang menjelaskan isinya.'],
          }, T('Dengan CTE, hitung omzet tiap pelanggan dari pesanan `selesai`, lalu tampilkan `nama` dan `omzet` pelanggan yang omzetnya **di atas 200.000**.', "WITH omzet_pelanggan AS (\n  SELECT ps.pelanggan_id, SUM(d.qty * pr.harga) AS omzet\n  FROM pesanan ps\n  JOIN detail_pesanan d ON d.pesanan_id = ps.id\n  JOIN produk pr ON pr.id = d.produk_id\n  WHERE ps.status = 'selesai'\n  GROUP BY ps.pelanggan_id\n)\nSELECT ", "WITH o AS (SELECT ps.pelanggan_id, SUM(d.qty * pr.harga) AS omzet FROM pesanan ps JOIN detail_pesanan d ON d.pesanan_id = ps.id JOIN produk pr ON pr.id = d.produk_id WHERE ps.status = 'selesai' GROUP BY ps.pelanggan_id) SELECT pl.nama, o.omzet FROM o JOIN pelanggan pl ON pl.id = o.pelanggan_id WHERE o.omzet > 200000", 'SELECT pl.nama, o.omzet FROM omzet_pelanggan o JOIN pelanggan pl ON pl.id = o.pelanggan_id WHERE o.omzet > 200000')),

          L('cte-bertingkat', 'Beberapa langkah berurutan', {
            inti: 'Satu `WITH` boleh berisi **beberapa langkah**. Langkah kedua boleh memakai hasil langkah pertama.',
            ibarat: 'Jalur perakitan: meja pertama menyiapkan bahan, meja kedua memakai hasil meja pertama.',
            isi: ['Tulis `WITH` satu kali saja, lalu pisahkan tiap langkah dengan koma.'],
            sql: 'WITH jumlah AS (\n  SELECT pelanggan_id, COUNT(*) AS total\n  FROM pesanan\n  GROUP BY pelanggan_id\n),\nrata AS (\n  SELECT AVG(total) AS rata_rata FROM jumlah\n)\nSELECT j.pelanggan_id, j.total\nFROM jumlah j, rata r\nWHERE j.total > r.rata_rata;',
            baca: [['WITH jumlah AS (…)', 'Langkah 1: hitung pesanan tiap pelanggan'], [', rata AS (…)', 'Langkah 2: cari rata-rata dari langkah 1'], ['WHERE j.total > r.rata_rata', 'Langkah 3: ambil yang di atas rata-rata']],
            awas: 'Jangan menulis `WITH` dua kali. Langkah kedua cukup diawali koma dan namanya.',
            ingat: ['Satu `WITH`, banyak langkah, dipisah koma.', 'Uji tiap langkah satu per satu saat membuatnya.'],
          }, T("Buat langkah `per_kota` (jumlah pelanggan per kota), lalu tampilkan `kota` dan `jumlah` untuk kota dengan **jumlah terbanyak**.", 'WITH per_kota AS (\n  SELECT kota, COUNT(*) AS jumlah\n  FROM pelanggan\n  GROUP BY kota\n)\nSELECT ', 'WITH per_kota AS (SELECT kota, COUNT(*) AS jumlah FROM pelanggan GROUP BY kota) SELECT kota, jumlah FROM per_kota WHERE jumlah = (SELECT MAX(jumlah) FROM per_kota)', 'SELECT kota, jumlah FROM per_kota WHERE jumlah = (SELECT MAX(jumlah) FROM per_kota)'))),
      ],
    },
    {
      id: 'sql-tanggal', level: 'menengah', free: false,
      title: 'Tanggal dan Waktu',
      desc: 'Menyaring periode, meringkas per bulan, dan menghitung selisih hari untuk laporan rutin.',
      chapters: [
        ch('Membaca tanggal',
          L('tanggal-saring', 'Menyaring periode', {
            inti: 'Tanggal ditulis sebagai teks `\'tahun-bulan-hari\'`, misalnya `\'2024-05-17\'`, dan bisa dibandingkan seperti angka.',
            ibarat: 'Arsip yang diberi nama 2024-05-17 otomatis berurutan menurut waktu kalau disusun A sampai Z.',
            isi: ['Untuk mengambil satu bulan, pakai batas awal dengan `>=` dan batas akhir dengan `<` tanggal 1 bulan berikutnya. Cara ini aman untuk bulan berapa pun, tanpa mengingat jumlah harinya.'],
            sql: "SELECT id, tanggal, status\nFROM pesanan\nWHERE tanggal >= '2024-05-01'\n  AND tanggal < '2024-06-01';",
            baca: [["tanggal >= '2024-05-01'", 'Mulai 1 Mei 2024'], ["tanggal < '2024-06-01'", 'sampai sebelum 1 Juni 2024']],
            awas: 'Format `\'17-05-2024\'` tidak bisa dibandingkan dengan benar. Selalu pakai tahun di depan.',
            ingat: ['Format: `YYYY-MM-DD`.', 'Satu bulan: `>=` awal bulan, `<` awal bulan berikutnya.'],
          }, T('Tampilkan `id` dan `tanggal` pesanan sepanjang **Juni 2024**.', 'SELECT id, tanggal\nFROM pesanan\nWHERE ', "SELECT id, tanggal FROM pesanan WHERE tanggal >= '2024-06-01' AND tanggal < '2024-07-01'", "tanggal >= '2024-06-01' AND tanggal < '2024-07-01'")),

          L('tanggal-bulan', 'Meringkas per bulan', {
            inti: '`strftime` mengambil **bagian dari tanggal**, misalnya bulannya saja, supaya data bisa diringkas per bulan.',
            ibarat: 'Nota harian dimasukkan ke amplop bertuliskan nama bulan, lalu tiap amplop dihitung.',
            isi: ['Pola yang sering dipakai: `\'%Y-%m\'` untuk tahun dan bulan, `\'%Y\'` untuk tahun, `\'%m\'` untuk bulan.', 'Nama fungsi ini berbeda di tiap database. PostgreSQL memakai `TO_CHAR` atau `DATE_TRUNC`, MySQL memakai `DATE_FORMAT`. Idenya sama.'],
            sql: "SELECT strftime('%Y-%m', tanggal) AS bulan,\n  COUNT(*) AS jumlah\nFROM pesanan\nGROUP BY bulan\nORDER BY bulan;",
            baca: [["strftime('%Y-%m', tanggal)", 'Ubah 2024-05-17 menjadi 2024-05'], ['GROUP BY bulan', 'kumpulkan per bulan'], ['COUNT(*)', 'hitung pesanan di bulan itu']],
            awas: 'Jangan pakai `%m` saja kalau datanya lebih dari satu tahun. Mei 2023 dan Mei 2024 akan tercampur.',
            ingat: ['`\'%Y-%m\'` untuk laporan bulanan.', 'Beri judul dengan `AS`, lalu kelompokkan.'],
          }, T('Tampilkan **bulan bergabung** (format `2024-01`) dan **jumlah pelanggan** yang bergabung di bulan itu.', "SELECT strftime('%Y-%m', ) AS bulan,\n  COUNT(*) AS jumlah\nFROM pelanggan\n", "SELECT strftime('%Y-%m', bergabung) AS bulan, COUNT(*) FROM pelanggan GROUP BY bulan", "strftime('%Y-%m', bergabung), lalu GROUP BY bulan."))),
        ch('Menghitung waktu',
          L('tanggal-selisih', 'Selisih hari', {
            inti: '`julianday` mengubah tanggal menjadi angka, jadi dua tanggal bisa **dikurangkan** untuk mendapat selisih hari.',
            ibarat: 'Seperti nomor halaman buku. Dari halaman 40 ke halaman 52 berarti 12 halaman.',
            isi: ['Berguna untuk pertanyaan seperti "berapa lama sejak pelanggan bergabung sampai pesanan pertamanya?"'],
            sql: "SELECT nama, bergabung,\n  julianday('2024-06-30') - julianday(bergabung) AS hari\nFROM pelanggan;",
            baca: [["julianday('2024-06-30')", 'Angka untuk 30 Juni 2024'], ['- julianday(bergabung)', 'dikurangi angka tanggal bergabung'], ['AS hari', 'hasilnya jumlah hari']],
            awas: 'Mengurangkan teks tanggal secara langsung, `\'2024-06-30\' - bergabung`, hanya mengurangkan tahunnya dan menghasilkan 0.',
            ingat: ['Selisih = tanggal akhir dikurangi tanggal awal.', 'Bungkus keduanya dengan `julianday`.'],
          }, T('Tampilkan `id` pesanan, `nama` pelanggan, dan **jumlah hari** dari tanggal bergabung sampai tanggal pesanan.', 'SELECT ps.id, pl.nama,\n  \nFROM pesanan ps\nJOIN pelanggan pl ON pl.id = ps.pelanggan_id', 'SELECT ps.id, pl.nama, julianday(ps.tanggal) - julianday(pl.bergabung) FROM pesanan ps JOIN pelanggan pl ON pl.id = ps.pelanggan_id', 'julianday(ps.tanggal) - julianday(pl.bergabung)')),

          L('tanggal-tambah', 'Menambah hari', {
            inti: '`date(tanggal, \'+7 days\')` menghitung **tanggal baru**, misalnya jatuh tempo atau perkiraan sampai.',
            ibarat: 'Pinjam buku tanggal 3, batas kembali seminggu lagi. Kalender yang menghitung, bukan kamu.',
            isi: ['Tambahannya ditulis sebagai teks: `\'+7 days\'`, `\'-1 month\'`, atau `\'+1 year\'`. Pergantian bulan dihitung otomatis.'],
            sql: "SELECT id, tanggal,\n  date(tanggal, '+7 days') AS batas_bayar\nFROM pesanan;",
            baca: [['date(tanggal,', 'Mulai dari tanggal pesanan'], ["'+7 days')", 'maju 7 hari'], ['AS batas_bayar', 'beri judul batas_bayar']],
            awas: 'Menulis `tanggal + 7` tidak menambah hari. Database membaca teks itu sebagai angka tahun, jadi hasilnya 2031.',
            ingat: ['`date(kolom, \'+n days\')` untuk maju.', 'Pakai tanda minus untuk mundur.'],
          }, T('Tampilkan `id` dan **perkiraan sampai** (3 hari setelah `tanggal`) untuk pesanan berstatus `dikirim`.', "SELECT id, \nFROM pesanan\n", "SELECT id, date(tanggal, '+3 days') FROM pesanan WHERE status = 'dikirim'", "date(tanggal, '+3 days'), lalu WHERE status = 'dikirim'."))),
      ],
    },
    {
      id: 'sql-teks', level: 'menengah', free: false,
      title: 'Merapikan Teks dan Data Kosong',
      desc: 'Menyeragamkan tulisan, menggabung kolom, dan menangani sel kosong sebelum data dianalisis.',
      chapters: [
        ch('Merapikan teks',
          L('teks-rapi', 'Huruf besar, kecil, dan spasi', {
            inti: '`UPPER`, `LOWER`, dan `TRIM` membuat tulisan **seragam** supaya bisa dibandingkan.',
            ibarat: 'Bagi manusia "jakarta", "JAKARTA", dan " Jakarta " itu sama. Bagi komputer, itu tiga tulisan berbeda.',
            isi: ['`UPPER` mengubah jadi huruf besar semua, `LOWER` jadi kecil semua, dan `TRIM` membuang spasi di awal dan akhir.'],
            sql: 'SELECT nama, UPPER(nama) AS besar, LOWER(kota) AS kota_kecil\nFROM pelanggan;',
            baca: [['UPPER(nama)', 'Ubah nama jadi huruf besar semua'], ['LOWER(kota)', 'ubah kota jadi huruf kecil semua']],
            awas: 'Fungsi ini hanya mengubah tampilan hasil. Data di tabel tetap seperti semula.',
            ingat: ['Samakan dulu hurufnya sebelum membandingkan.', '`TRIM` membuang spasi yang tidak terlihat.'],
          }, T('Tampilkan `id` produk dan nama produk dalam **huruf besar semua**.', 'SELECT id, \nFROM produk', 'SELECT id, UPPER(nama) FROM produk', 'UPPER(nama)')),

          L('teks-potong', 'Memotong dan menggabung teks', {
            inti: '`SUBSTR` mengambil **sebagian huruf**, dan `||` **menyambung** beberapa teks.',
            ibarat: 'Membuat kode barang: ambil tiga huruf pertama kategori, lalu tempel nomornya.',
            isi: ['`SUBSTR(teks, 1, 3)` artinya mulai dari huruf ke-1, ambil 3 huruf. Di Excel ini LEFT atau MID.', 'Tanda `||` (dua garis tegak) menyambung teks, seperti `&` di Excel. `LENGTH` menghitung jumlah huruf.'],
            sql: "SELECT SUBSTR(kategori, 1, 3) || '-' || id AS kode, nama\nFROM produk;",
            baca: [['SUBSTR(kategori, 1, 3)', 'Ambil 3 huruf pertama kategori'], ["|| '-' || id", 'sambung dengan tanda strip dan nomor id'], ['AS kode', 'hasilnya kode produk, misalnya Kop-1']],
            awas: 'Di SQLite, tanda `+` untuk teks menghasilkan angka, bukan sambungan. Pakai `||`.',
            ingat: ['`SUBSTR(teks, mulai, berapa)`.', 'Hitungan huruf mulai dari 1.', '`||` menyambung teks.'],
          }, T("Tampilkan satu kolom berisi nama dan kota dengan bentuk `Rina (Jakarta)` untuk semua pelanggan.", 'SELECT \nFROM pelanggan', "SELECT nama || ' (' || kota || ')' FROM pelanggan", "nama || ' (' || kota || ')'"))),
        ch('Sel kosong',
          L('null', 'NULL: tidak ada isinya', {
            inti: '`NULL` berarti **datanya tidak ada**. Itu berbeda dengan angka 0 dan berbeda dengan teks kosong.',
            ibarat: 'Penjualan 0 berarti sales sudah lapor dan memang tidak ada yang terjual. NULL berarti laporannya belum masuk.',
            isi: ['`NULL` dicek dengan `IS NULL` (kosong) atau `IS NOT NULL` (ada isinya).', 'Hitungan yang melibatkan `NULL` hasilnya `NULL` juga. `SUM` dan `AVG` melewati sel kosong.'],
            sql: 'SELECT pl.nama, ps.id AS pesanan\nFROM pelanggan pl\nLEFT JOIN pesanan ps ON ps.pelanggan_id = pl.id\nWHERE ps.id IS NULL;',
            baca: [['LEFT JOIN pesanan ps', 'Tempelkan pesanan, yang tidak punya dibiarkan kosong'], ['WHERE ps.id IS NULL', 'ambil yang kosong saja']],
            awas: '`ps.id = NULL` tidak memunculkan error, tapi hasilnya selalu kosong. Pakai `IS NULL`.',
            ingat: ['`NULL` bukan 0.', 'Cek dengan `IS NULL` atau `IS NOT NULL`.'],
          }, T('Tampilkan `nama` pelanggan **tanpa pengulangan** yang **punya** pesanan, memakai `LEFT JOIN` dan `IS NOT NULL`.', 'SELECT DISTINCT pl.nama\nFROM pelanggan pl\nLEFT JOIN pesanan ps ON ps.pelanggan_id = pl.id\n', 'SELECT DISTINCT pl.nama FROM pelanggan pl LEFT JOIN pesanan ps ON ps.pelanggan_id = pl.id WHERE ps.id IS NOT NULL', 'WHERE ps.id IS NOT NULL')),

          L('coalesce', 'COALESCE: mengganti yang kosong', {
            inti: '`COALESCE` memberi **nilai pengganti** kalau datanya kosong.',
            ibarat: 'Kolom nomor HP kosong? Tulis "Belum diisi" supaya yang membaca laporan tidak bingung.',
            isi: ['`COALESCE(a, b)` dibaca "pakai a, kalau kosong pakai b". Boleh lebih dari dua pilihan, yang pertama berisi yang dipakai.'],
            sql: "SELECT pl.nama, COALESCE(MAX(ps.tanggal), 'Belum pernah') AS pesanan_terakhir\nFROM pelanggan pl\nLEFT JOIN pesanan ps ON ps.pelanggan_id = pl.id\nGROUP BY pl.id, pl.nama;",
            baca: [['MAX(ps.tanggal)', 'Cari tanggal pesanan paling akhir'], ["COALESCE(…, 'Belum pernah')", 'kalau tidak ada, tulis Belum pernah']],
            awas: 'Mengganti kosong dengan 0 mengubah rata-rata, karena angka 0 ikut dihitung. Pastikan 0 memang arti yang benar.',
            ingat: ['`COALESCE(nilai, pengganti)`.', 'Cocok dipasangkan dengan `LEFT JOIN`.'],
          }, T('Tampilkan `nama` semua pelanggan dan **total qty** barang dari pesanan `selesai`. Kalau belum ada, tampilkan **0**.', "SELECT pl.nama, SUM(d.qty) AS total_qty\nFROM pelanggan pl\nLEFT JOIN pesanan ps ON ps.pelanggan_id = pl.id AND ps.status = 'selesai'\nLEFT JOIN detail_pesanan d ON d.pesanan_id = ps.id\nGROUP BY pl.id, pl.nama", "SELECT pl.nama, COALESCE(SUM(d.qty), 0) FROM pelanggan pl LEFT JOIN pesanan ps ON ps.pelanggan_id = pl.id AND ps.status = 'selesai' LEFT JOIN detail_pesanan d ON d.pesanan_id = ps.id GROUP BY pl.id, pl.nama", 'Bungkus SUM: COALESCE(SUM(d.qty), 0)'))),
      ],
    },
    {
      id: 'sql-window', level: 'lanjutan', free: false,
      title: 'Window Function',
      desc: 'Peringkat, total berjalan, dan perbandingan dengan baris sebelumnya tanpa kehilangan detail baris.',
      chapters: [
        ch('Peringkat',
          L('rank', 'RANK: memberi peringkat', {
            inti: 'Window function menghitung sesuatu untuk tiap baris sambil **melihat baris lain**, dan semua baris tetap tampil.',
            ibarat: 'Rekap KPI: setiap karyawan punya barisnya sendiri, ditambah satu kolom "peringkat divisi" hasil melihat skor semua rekan satu divisi.',
            isi: ['Cirinya ada kata `OVER (…)`. Di dalam kurung kamu menulis cara melihatnya: `ORDER BY` untuk urutan, dan `PARTITION BY` untuk memulai lagi di tiap kelompok.', 'Bedanya dengan `GROUP BY`: `GROUP BY` menyatukan baris, window function tidak.'],
            sql: 'SELECT nama, kategori, harga,\n  RANK() OVER (PARTITION BY kategori ORDER BY harga DESC) AS peringkat\nFROM produk;',
            baca: [['RANK()', 'Beri nomor peringkat'], ['PARTITION BY kategori', 'mulai dari 1 lagi di tiap kategori'], ['ORDER BY harga DESC', 'yang termahal dapat nomor 1']],
            awas: 'Kalau ada nilai yang sama, `RANK` memberi nomor yang sama lalu melompat (1, 2, 2, 4). Mau tanpa lompatan? Pakai `DENSE_RANK`.',
            ingat: ['`OVER` adalah tanda window function.', '`PARTITION BY` = per kelompok.', 'Jumlah baris tidak berkurang.'],
          }, T('Tampilkan `nama`, `harga`, dan `peringkat` harga **seluruh produk** (termahal = 1) dengan `RANK()`.', 'SELECT nama, harga,\n  RANK() OVER () AS peringkat\nFROM produk', 'SELECT nama, harga, RANK() OVER (ORDER BY harga DESC) FROM produk', 'Isi OVER dengan ORDER BY harga DESC.')),

          L('nomor', 'Mengambil satu teratas per kelompok', {
            inti: '`ROW_NUMBER` memberi nomor urut. Saring nomor 1 untuk mendapat **yang teratas di tiap kelompok**.',
            ibarat: 'Sales terbaik dari tiap cabang. Bukan satu juara untuk seluruh perusahaan.',
            isi: ['Nomor dari window function tidak bisa langsung dipakai di `WHERE`, karena `WHERE` bekerja lebih dulu. Jadi simpan dulu dengan `WITH`, baru saring.'],
            sql: 'WITH urutan AS (\n  SELECT pelanggan_id, id, tanggal,\n    ROW_NUMBER() OVER (PARTITION BY pelanggan_id ORDER BY tanggal DESC) AS no\n  FROM pesanan\n)\nSELECT pelanggan_id, id, tanggal\nFROM urutan\nWHERE no = 1;',
            baca: [['PARTITION BY pelanggan_id', 'Nomori pesanan tiap pelanggan secara terpisah'], ['ORDER BY tanggal DESC', 'pesanan terbaru dapat nomor 1'], ['WHERE no = 1', 'ambil yang terbaru saja']],
            awas: '`WHERE ROW_NUMBER() OVER (…) = 1` akan gagal. Hitung dulu di dalam `WITH`.',
            ingat: ['Pola: nomori, simpan di `WITH`, saring `no = 1`.', 'Nomor `ROW_NUMBER` tidak pernah kembar.'],
          }, T('Tampilkan `kategori`, `nama`, dan `harga` **produk termurah** di tiap kategori.', 'WITH urutan AS (\n  SELECT kategori, nama, harga,\n    ROW_NUMBER() OVER () AS no\n  FROM produk\n)\nSELECT kategori, nama, harga\nFROM urutan\nWHERE no = 1', 'WITH u AS (SELECT kategori, nama, harga, ROW_NUMBER() OVER (PARTITION BY kategori ORDER BY harga) AS no FROM produk) SELECT kategori, nama, harga FROM u WHERE no = 1', 'OVER (PARTITION BY kategori ORDER BY harga)'))),
        ch('Dari waktu ke waktu',
          L('running-total', 'Total berjalan', {
            inti: 'Total berjalan menjumlahkan **dari baris pertama sampai baris ini**, terus bertambah ke bawah.',
            ibarat: 'Saldo tabungan. Setiap setor, angkanya bertambah dari saldo sebelumnya.',
            isi: ['Cukup beri `ORDER BY` di dalam `OVER`. Database akan menghitung dari awal sampai baris saat ini.'],
            sql: 'SELECT id, tanggal,\n  COUNT(*) OVER (ORDER BY tanggal) AS sampai_sekarang\nFROM pesanan;',
            baca: [['COUNT(*)', 'Hitung pesanan'], ['OVER (ORDER BY tanggal)', 'dari tanggal paling awal sampai baris ini']],
            awas: 'Tanpa `ORDER BY` di dalam `OVER`, semua baris mendapat angka yang sama, yaitu total keseluruhan.',
            ingat: ['`ORDER BY` di dalam `OVER` membuatnya berjalan.', 'Bisa dipakai dengan `SUM`, `COUNT`, atau `AVG`.'],
          }, T('Tampilkan `tanggal`, `id`, dan **jumlah pesanan selesai sampai tanggal itu**. Hanya pesanan `selesai`, urut dari yang paling lama.', 'SELECT tanggal, id,\n  COUNT(*) OVER (ORDER BY tanggal) AS kumulatif\nFROM pesanan\n', "SELECT tanggal, id, COUNT(*) OVER (ORDER BY tanggal) FROM pesanan WHERE status = 'selesai' ORDER BY tanggal", "Tambahkan WHERE status = 'selesai' dan ORDER BY tanggal.", true)),

          L('lag', 'LAG: melihat baris sebelumnya', {
            inti: '`LAG` mengambil nilai dari **baris sebelumnya**, jadi kamu bisa melihat naik atau turunnya.',
            ibarat: 'Menimbang badan tiap minggu dan membandingkannya dengan angka minggu lalu.',
            isi: ['`LAG(kolom)` melihat satu baris ke atas, `LEAD(kolom)` melihat satu baris ke bawah. Baris pertama tidak punya baris sebelumnya, jadi hasilnya `NULL`.'],
            sql: 'SELECT id, tanggal,\n  LAG(tanggal) OVER (ORDER BY tanggal) AS pesanan_sebelumnya\nFROM pesanan;',
            baca: [['LAG(tanggal)', 'Ambil tanggal dari baris sebelumnya'], ['OVER (ORDER BY tanggal)', '"sebelumnya" menurut urutan tanggal']],
            awas: 'Tanpa `ORDER BY` di dalam `OVER`, arti "sebelumnya" tidak jelas dan hasilnya bisa acak.',
            ingat: ['`LAG` ke belakang, `LEAD` ke depan.', 'Baris pertama bernilai `NULL`.'],
          }, T('Tampilkan `id`, `tanggal`, dan **jarak hari** dari pesanan sebelumnya (semua pesanan, menurut tanggal).', 'SELECT id, tanggal,\n  julianday(tanggal) - julianday() AS jarak\nFROM pesanan', 'SELECT id, tanggal, julianday(tanggal) - julianday(LAG(tanggal) OVER (ORDER BY tanggal)) FROM pesanan', 'julianday(LAG(tanggal) OVER (ORDER BY tanggal))'))),
      ],
    },
    {
      id: 'sql-bisnis', level: 'lanjutan', free: false,
      title: 'Analisis Bisnis',
      desc: 'Menjawab pertanyaan kantor sungguhan: produk penyumbang omzet, pelanggan setia, dan laporan bulanan.',
      chapters: [
        ch('Menyusun laporan',
          L('union', 'UNION: menumpuk hasil', {
            inti: '`UNION ALL` **menumpuk** hasil dua query jadi satu daftar ke bawah.',
            ibarat: 'Menempelkan laporan penjualan cabang A di atas laporan cabang B. `JOIN` menyambung ke samping, `UNION` menyambung ke bawah.',
            isi: ['Kedua query harus punya jumlah kolom yang sama, dengan urutan yang sama.', '`UNION ALL` menyimpan semua baris. `UNION` tanpa ALL membuang baris yang kembar.'],
            sql: "SELECT 'Jumlah pelanggan' AS info, COUNT(*) AS angka FROM pelanggan\nUNION ALL\nSELECT 'Jumlah produk', COUNT(*) FROM produk\nUNION ALL\nSELECT 'Jumlah pesanan', COUNT(*) FROM pesanan;",
            baca: [["SELECT 'Jumlah pelanggan' …", 'Baris pertama laporan'], ['UNION ALL', 'lalu tumpuk di bawahnya'], ["SELECT 'Jumlah produk' …", 'baris kedua, dan seterusnya']],
            awas: 'Judul kolom diambil dari query pertama. `ORDER BY` hanya boleh ditulis sekali, di paling akhir.',
            ingat: ['`JOIN` ke samping, `UNION` ke bawah.', 'Jumlah kolom harus sama.'],
          }, T("Buat dua baris: `'Selesai'` dengan jumlah pesanan selesai, dan `'Batal'` dengan jumlah pesanan batal, memakai `UNION ALL`.", "SELECT 'Selesai' AS info, COUNT(*) AS angka\nFROM pesanan WHERE status = 'selesai'\n", "SELECT 'Selesai', COUNT(*) FROM pesanan WHERE status = 'selesai' UNION ALL SELECT 'Batal', COUNT(*) FROM pesanan WHERE status = 'batal'", "UNION ALL SELECT 'Batal', COUNT(*) FROM pesanan WHERE status = 'batal'")),

          L('laporan-bulanan', 'Laporan omzet bulanan', {
            inti: 'Laporan bulanan menggabungkan yang sudah kamu pelajari: **JOIN, bulan, dan ringkasan** dalam satu query.',
            ibarat: 'Memasak satu hidangan dari bahan yang sudah disiapkan satu per satu.',
            isi: ['Cara menyusunnya: tentukan dulu satu baris hasil itu mewakili apa. Di sini, satu baris adalah satu bulan. Setelah itu tentukan angka yang ingin dilihat.'],
            sql: "SELECT strftime('%Y-%m', ps.tanggal) AS bulan,\n  COUNT(DISTINCT ps.id) AS pesanan,\n  SUM(d.qty * pr.harga) AS omzet\nFROM pesanan ps\nJOIN detail_pesanan d ON d.pesanan_id = ps.id\nJOIN produk pr ON pr.id = d.produk_id\nWHERE ps.status = 'selesai'\nGROUP BY bulan\nORDER BY bulan;",
            baca: [["strftime('%Y-%m', ps.tanggal)", 'Satu baris untuk satu bulan'], ['COUNT(DISTINCT ps.id)', 'hitung pesanan, masing-masing sekali'], ['SUM(d.qty * pr.harga)', 'jumlahkan nilainya']],
            awas: 'Setelah `JOIN` ke detail, satu pesanan bisa muncul di beberapa baris. `COUNT(*)` akan menghitungnya berkali-kali, jadi pakai `COUNT(DISTINCT ps.id)`.',
            ingat: ['Tentukan dulu: satu baris mewakili apa?', 'Waspadai hitungan ganda setelah JOIN.'],
          }, T('Tampilkan `kategori`, **jumlah pesanan** (tidak boleh dobel), dan **omzet** per kategori dari pesanan `selesai`.', 'SELECT pr.kategori,\n  \nFROM pesanan ps\nJOIN detail_pesanan d ON d.pesanan_id = ps.id\nJOIN produk pr ON pr.id = d.produk_id\n', "SELECT pr.kategori, COUNT(DISTINCT ps.id), SUM(d.qty * pr.harga) FROM pesanan ps JOIN detail_pesanan d ON d.pesanan_id = ps.id JOIN produk pr ON pr.id = d.produk_id WHERE ps.status = 'selesai' GROUP BY pr.kategori", "COUNT(DISTINCT ps.id), SUM(d.qty * pr.harga), WHERE ps.status = 'selesai', GROUP BY pr.kategori."))),
        ch('Mengambil keputusan',
          L('persen', 'Persentase dari total', {
            inti: 'Persentase menunjukkan **seberapa besar sumbangan** tiap bagian terhadap total.',
            ibarat: 'Angka "Rp520.000" belum berarti banyak. "35% dari seluruh omzet" langsung terasa besar kecilnya.',
            isi: ['`SUM(…) OVER ()` dengan kurung kosong menghasilkan total keseluruhan di setiap baris. Tinggal bagi nilai tiap baris dengan total itu.', 'Kalikan dengan `100.0`, bukan `100`. Adanya titik nol membuat SQLite menghitung dengan desimal.'],
            sql: 'SELECT kategori, COUNT(*) AS jumlah,\n  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 1) AS persen\nFROM produk\nGROUP BY kategori;',
            baca: [['COUNT(*) * 100.0', 'Jumlah tiap kategori dikali 100'], ['/ SUM(COUNT(*)) OVER ()', 'dibagi jumlah semua kategori'], ['ROUND(…, 1)', 'bulatkan satu angka di belakang koma']],
            awas: 'Di SQLite, `3 / 7` hasilnya 0 karena keduanya bilangan bulat. Pastikan ada angka desimal dalam hitungannya.',
            ingat: ['Bagian dibagi total, dikali `100.0`.', '`OVER ()` memberi total keseluruhan.'],
          }, T('Tampilkan `status`, jumlah pesanan, dan **persentasenya** dari semua pesanan, dibulatkan **1 angka** di belakang koma.', 'SELECT status, COUNT(*) AS jumlah,\n  \nFROM pesanan\nGROUP BY status', 'SELECT status, COUNT(*), ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 1) FROM pesanan GROUP BY status', 'ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 1)')),

          L('pelanggan-setia', 'Mengenali pelanggan setia', {
            inti: 'Pelanggan dinilai dari tiga hal: **kapan terakhir beli, seberapa sering, dan berapa banyak belanjanya**.',
            ibarat: 'Pemilik warung tahu siapa langganannya: yang baru kemarin datang, sering mampir, dan belanjanya banyak.',
            isi: ['Cara ini dikenal sebagai analisis RFM (Recency, Frequency, Monetary). Hasilnya dipakai untuk memutuskan siapa yang diberi promo atau disapa lagi.'],
            sql: "SELECT pl.nama,\n  MAX(ps.tanggal) AS terakhir,\n  COUNT(DISTINCT ps.id) AS berapa_kali,\n  SUM(d.qty * pr.harga) AS belanja\nFROM pelanggan pl\nJOIN pesanan ps ON ps.pelanggan_id = pl.id\nJOIN detail_pesanan d ON d.pesanan_id = ps.id\nJOIN produk pr ON pr.id = d.produk_id\nWHERE ps.status = 'selesai'\nGROUP BY pl.id, pl.nama\nORDER BY belanja DESC;",
            baca: [['MAX(ps.tanggal)', 'Kapan terakhir beli'], ['COUNT(DISTINCT ps.id)', 'berapa kali memesan'], ['SUM(d.qty * pr.harga)', 'total belanjanya']],
            awas: 'Toko kecil seperti ini datanya sedikit. Dua pesanan belum cukup untuk menyimpulkan seseorang setia, jadi sebut sebagai petunjuk, bukan kepastian.',
            ingat: ['Tiga ukuran: terakhir, seberapa sering, berapa banyak.', 'Kelompokkan per pelanggan.'],
          }, T("Tampilkan `nama`, jumlah pesanan `selesai`, dan `segmen`: `'Setia'` bila pesanannya **2 atau lebih**, selain itu `'Baru'`. Hanya pelanggan yang punya pesanan selesai.", "SELECT pl.nama, COUNT(*) AS jumlah,\n  CASE \n  END AS segmen\nFROM pelanggan pl\nJOIN pesanan ps ON ps.pelanggan_id = pl.id\nWHERE ps.status = 'selesai'\nGROUP BY pl.id, pl.nama", "SELECT pl.nama, COUNT(*), CASE WHEN COUNT(*) >= 2 THEN 'Setia' ELSE 'Baru' END FROM pelanggan pl JOIN pesanan ps ON ps.pelanggan_id = pl.id WHERE ps.status = 'selesai' GROUP BY pl.id, pl.nama", "CASE WHEN COUNT(*) >= 2 THEN 'Setia' ELSE 'Baru' END"))),
      ],
    },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
