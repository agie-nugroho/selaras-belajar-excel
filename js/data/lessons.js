/*
 * Kurikulum: level, pelajaran, latihan, dan kuis.
 * Nilai yang diharapkan pada latihan dihitung dari rumus "solution",
 * jadi tidak ada angka jawaban yang ditulis manual.
 */
(function (global) {
  'use strict';

  const XL = global.XL;
  const d = XL.dateSerial;
  const RP = '#,##0';
  const DT = 'dd/mm/yyyy';
  const PCT = '0%';

  const H = (v) => ({ v, s: 'h' });

  /** Membuat data tabel: baris judul + baris data dengan format per kolom. */
  function table(headers, rows, formats) {
    return [
      headers.map((h) => (h === null ? null : H(h))),
      ...rows.map((r) => r.map((v, j) => (formats && formats[j] && v !== null && v !== undefined ? { v, f: formats[j] } : v))),
    ];
  }

  /** Menaruh nilai di alamat tertentu (mis. 'G2') pada data 2D. */
  function put(data, address, value) {
    const { r, c } = XL.parseAddress(address);
    while (data.length <= r) data.push([]);
    const row = data[r];
    while (row.length < c) row.push(null);
    row[c] = value;
    return data;
  }

  function putAll(data, entries) {
    for (const [addr, val] of entries) put(data, addr, val);
    return data;
  }

  /* ---------------- Dataset bersama ---------------- */

  const SALES_ROWS = [
    [d('2024-01-03'), 'Jakarta', 'Kopi', 12, 1020000],
    [d('2024-01-05'), 'Bandung', 'Teh', 20, 900000],
    [d('2024-01-08'), 'Surabaya', 'Kopi', 8, 680000],
    [d('2024-01-10'), 'Jakarta', 'Cokelat', 15, 900000],
    [d('2024-01-14'), 'Bandung', 'Kopi', 18, 1530000],
    [d('2024-01-17'), 'Jakarta', 'Teh', 25, 1125000],
    [d('2024-01-21'), 'Surabaya', 'Cokelat', 10, 600000],
    [d('2024-01-24'), 'Bandung', 'Kopi', 9, 765000],
    [d('2024-01-27'), 'Jakarta', 'Kopi', 14, 1190000],
    [d('2024-01-30'), 'Surabaya', 'Teh', 30, 1350000],
  ];
  const salesTable = () => table(['Tanggal', 'Kota', 'Produk', 'Unit', 'Penjualan'], SALES_ROWS, [DT, null, null, null, RP]);
  const SALES_WIDTHS = [92, 86, 76, 52, 96, 24];

  const EMPLOYEES = () => table(['Nama', 'Divisi', 'ID'], [
    ['Rina', 'Keuangan', 'K-104'],
    ['Dimas', 'Pemasaran', 'P-212'],
    ['Sari', 'Operasional', 'O-087'],
    ['Bayu', 'Keuangan', 'K-118'],
    ['Lala', 'Teknologi', 'T-301'],
  ]);

  /* ---------------- Level ---------------- */

  const levels = [
    { id: 'pemula', num: 'I', name: 'Pemula', desc: 'Mulai dari apa itu Excel, lalu bekal kerja harian: mengisi dan merapikan data, rumus dasar, persen, format angka, filter, dan Excel Table.' },
    { id: 'menengah', num: 'II', name: 'Menengah', desc: 'Pekerjaan rekap kantor: IF, SUMIF/COUNTIF, teks, tanggal dan tenggat, VLOOKUP/XLOOKUP, PivotTable, dan grafik.', why: 'Isinya yang paling sering ditanya di tes kerja admin, staf keuangan, dan analis: VLOOKUP/XLOOKUP, SUMIFS, dan PivotTable. Rekap yang biasanya makan berjam-jam selesai dalam hitungan menit.' },
    { id: 'mahir', num: 'III', name: 'Mahir', desc: 'Analisis dan laporan otomatis: INDEX-MATCH, FILTER/SORT, SUMPRODUCT, Top N, Pareto, tren, keuangan, dan Power Query.', why: 'Bekal analis dan staf laporan: Top N, Pareto, cicilan dan NPV, sampai laporan yang memperbarui diri sendiri tanpa copy-paste.' },
  ];

  /* ---------------- Pelajaran ---------------- */

  const lessons = [
    /* ========================== PEMULA ========================== */
    {
      id: 'kenalan-excel',
      level: 'pemula',
      // Pengantar: tidak menjadi syarat sertifikat, jadi tidak ada di cert_lessons (SQL).
      intro: true,
      title: 'Apa itu Excel dan data?',
      summary: 'Untuk kamu yang benar-benar baru: arti Excel, data, tabel, dan rumus, dengan contoh warung sehari-hari.',
      minutes: 8,
      goals: ['Bisa menjelaskan apa itu data dan apa itu Excel', 'Tahu bedanya baris, kolom, dan sel', 'Menulis rumus pertamamu'],
      body: `
<p>Bayangkan kamu punya warung. Setiap ada yang membeli, kamu catat di buku: tanggalnya, barangnya, harganya.</p>
<p>Akhir bulan kamu ingin tahu totalnya. Dengan buku, kamu harus membuka halaman satu per satu dan menghitung pakai kalkulator. Dengan Excel, catatan yang sama bisa dijumlahkan dalam beberapa detik.</p>
<p>Di pelajaran ini belum ada yang perlu dihafal. Kita kenali dulu arti kata-kata yang akan sering muncul.</p>

<h2>Apa itu data?</h2>
<p><strong>Data</strong> adalah catatan tentang sesuatu. Bentuknya bisa tulisan, angka, atau tanggal.</p>
<ul>
<li>Nama pembeli: <em>Rina</em></li>
<li>Barang yang dibeli: <em>Kopi</em></li>
<li>Harga: <em>15000</em></li>
<li>Tanggal beli: <em>17/08/2024</em></li>
</ul>
<p>Satu catatan saja belum banyak gunanya. Kalau sudah terkumpul, data bisa menjawab pertanyaan: barang apa yang paling laku? Berapa pemasukan minggu ini?</p>
<aside class="note"><p class="note-label">Data ada di sekitarmu</p><p>Daftar kontak di HP, mutasi rekening, absen kelas, dan struk belanja semuanya data.</p></aside>

<h2>Apa itu Excel?</h2>
<p><strong>Excel</strong> adalah aplikasi buatan Microsoft untuk mencatat data di dalam kotak-kotak, lalu menghitungnya. Aplikasi jenis ini disebut <strong>spreadsheet</strong>, artinya lembar kerja berbentuk tabel. Google Sheets juga termasuk spreadsheet, dan cara pakainya mirip.</p>
<p>Di tempat kerja, Excel biasanya dipakai untuk:</p>
<ul>
<li>mencatat penjualan, stok barang, atau absensi;</li>
<li>menghitung total, rata-rata, gaji, atau diskon;</li>
<li>mencari satu data di antara ribuan baris;</li>
<li>membuat laporan dan grafik.</li>
</ul>
<p>Bingung bedanya dengan Word? Word untuk menulis, seperti surat. Excel untuk data yang perlu dihitung, diurutkan, atau dicari.</p>
<aside class="note"><p class="note-label">Belum punya Excel?</p><p>Tidak apa-apa. Lembar latihan di Selaras berjalan di browser dan cara kerjanya mirip Excel.</p></aside>

<h2>Tabel, baris, kolom, dan sel</h2>
<p>Supaya mudah dihitung, data disusun dalam <strong>tabel</strong>. Ini contoh catatan warung tadi:</p>
<figure class="fig" data-fig="data-tabel"></figure>
<ul>
<li><strong>Baris</strong> berjajar dari kiri ke kanan. Satu baris berisi satu catatan, misalnya satu pembelian.</li>
<li><strong>Kolom</strong> berjajar dari atas ke bawah. Satu kolom berisi satu jenis keterangan, misalnya semua harga.</li>
<li><strong>Sel</strong> adalah satu kotak, tempat baris dan kolom bertemu.</li>
<li><strong>Judul kolom</strong> ada di baris paling atas. Isinya memberi tahu arti angka atau tulisan di bawahnya.</li>
</ul>
<p>Setiap sel punya nama: huruf kolomnya, lalu nomor barisnya. Harga teh ada di kolom B baris 3, jadi namanya <code>B3</code>.</p>

<h2>Apa itu rumus?</h2>
<p><strong>Rumus</strong> adalah perintah supaya Excel menghitung. Rumus selalu diawali tanda sama dengan <code>=</code>. Tanpa tanda itu, Excel menganggap kamu sedang menulis catatan biasa.</p>
<p>Di dalam rumus, tulis nama selnya, bukan angkanya. Lihat contohnya:</p>
<div data-demo="0"></div>
<p>Rumus tadi dibaca: "ambil isi B2, kalikan dengan isi C2". Kalau harganya berubah, totalnya ikut berubah sendiri.</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Tanda</th><th>Artinya</th><th>Contoh</th></tr></thead>
<tbody>
<tr><td><code>+</code></td><td>Tambah</td><td><code>=B2+B3</code></td></tr>
<tr><td><code>-</code></td><td>Kurang</td><td><code>=B2-B3</code></td></tr>
<tr><td><code>*</code></td><td>Kali</td><td><code>=B2*C2</code></td></tr>
<tr><td><code>/</code></td><td>Bagi</td><td><code>=B2/C2</code></td></tr>
</tbody></table></div>
<p>Nanti kamu juga bertemu kata <strong>fungsi</strong>. Fungsi adalah rumus siap pakai yang sudah punya nama. Contohnya <code>SUM</code> untuk menjumlahkan banyak sel sekaligus.</p>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Data = catatan. Excel = aplikasi untuk mencatat dan menghitung data.</li>
<li>Baris ke samping, kolom ke bawah, sel = satu kotak.</li>
<li>Rumus selalu diawali <code>=</code>.</li>
</ul></div>
`,
      exercises: [
        {
          title: 'Rumus pertamamu',
          prompt: 'Ini pemasukan warung selama dua hari. Klik sel <code>B4</code>, lalu ketik rumus yang menambahkan pemasukan Senin (<code>B2</code>) dan Selasa (<code>B3</code>). Tekan Enter, lalu tekan Periksa. Di lembar ini 150,000 dibaca seratus lima puluh ribu.',
          data: [...table(['Hari', 'Pemasukan'], [['Senin', 150000], ['Selasa', 200000]], [null, RP]), [H('Total')]],
          size: [6, 4],
          widths: [90, 110],
          answer: 'B4',
          answerFormat: RP,
          solution: '=B2+B3',
          hint: 'Awali dengan tanda sama dengan. Tulis nama sel pertama, tanda tambah, lalu nama sel kedua.',
          explain: 'Kamu baru saja menulis rumus. Excel mengambil isi B2 dan B3, lalu menjumlahkannya.',
        },
        {
          title: 'Harga dikali jumlah',
          prompt: 'Ada yang membeli 3 bungkus kopi. Di sel <code>D2</code>, hitung totalnya: harga (<code>B2</code>) dikali jumlah (<code>C2</code>). Tanda kali di Excel adalah bintang <code>*</code>.',
          data: table(['Barang', 'Harga', 'Jumlah', 'Total'], [['Kopi', 15000, 3]], [null, RP]),
          size: [5, 5],
          widths: [80, 80, 70, 90],
          answer: 'D2',
          answerFormat: RP,
          solution: '=B2*C2',
          hint: 'Sama seperti soal tadi, hanya tandanya diganti bintang.',
          explain: 'Coba pikirkan: kalau jumlahnya jadi 5, kamu tidak perlu menulis rumus baru. Totalnya berubah sendiri.',
        },
      ],
      quiz: [
        { q: 'Mana yang termasuk data?', options: ['Hanya angka', 'Hanya tulisan di komputer', 'Catatan seperti nama, harga, dan tanggal', 'Hanya tabel di Excel'], answer: 2, explain: 'Data adalah catatan tentang sesuatu. Bentuknya bisa tulisan, angka, atau tanggal.' },
        { q: 'Pekerjaan mana yang paling cocok dikerjakan dengan Excel?', options: ['Menulis surat lamaran', 'Menghitung total penjualan sebulan', 'Mengedit foto', 'Mengirim pesan'], answer: 1, explain: 'Excel dibuat untuk data yang perlu dihitung, diurutkan, atau dicari.' },
        { q: 'Dalam tabel penjualan, satu baris biasanya berisi…', options: ['Satu catatan lengkap, misalnya satu pembelian', 'Semua harga', 'Semua nama barang', 'Judul file'], answer: 0, explain: 'Satu baris = satu catatan. Kumpulan semua harga ada di satu kolom.' },
        { q: 'Tanda apa yang selalu ada di awal rumus?', options: ['+', '#', '=', '*'], answer: 2, explain: 'Tanpa tanda sama dengan, Excel menganggap isinya catatan biasa dan tidak menghitungnya.' },
      ],
    },
    {
      id: 'antarmuka',
      level: 'pemula',
      title: 'Mengenal lembar kerja Excel',
      summary: 'Kenalan dulu dengan layar Excel: kotak-kotaknya, namanya, dan bagian yang akan kamu pakai setiap hari.',
      minutes: 10,
      goals: ['Tahu bedanya workbook, worksheet, dan sel', 'Bisa membaca alamat seperti B3 atau A1:C5', 'Tahu kegunaan Name Box, Formula Bar, Ribbon, dan Status Bar'],
      body: `
<p>Bayangkan Excel sebagai buku catatan. Satu bukunya disebut <strong>workbook</strong>, yaitu file Excel yang kamu simpan. Halaman-halamannya disebut <strong>worksheet</strong>. Kamu bisa pindah halaman lewat tab di bagian bawah layar.</p>
<figure class="fig" data-fig="excel-window"></figure>
<p>Belum perlu menghafal semua tombolnya. Di pelajaran ini kamu cukup kenal bagian yang paling sering dipakai.</p>

<h2>Sel dan alamatnya</h2>
<p>Setiap halaman Excel berisi kotak-kotak. Satu kotak disebut <strong>sel</strong>. Di sel inilah kamu mengetik data.</p>
<p>Supaya tidak tertukar, setiap sel punya alamat. Mirip nomor kursi bioskop: huruf dulu, baru angka. Huruf menunjukkan <strong>kolom</strong> (berjajar ke samping), angka menunjukkan <strong>baris</strong> (berjajar ke bawah). Kotak di kolom C baris 7 beralamat <code>C7</code>.</p>
<figure class="fig" data-fig="cell-address"></figure>
<p>Alamat ini bisa dipakai untuk memanggil isi sel. Lihat contohnya:</p>
<div data-demo="0"></div>

<h2>Range: sekelompok sel</h2>
<p>Kadang kamu perlu menyebut banyak sel sekaligus. Cukup tulis sel pertama dan sel terakhir, lalu pisahkan dengan titik dua. Baca titik dua sebagai kata "sampai". Sekelompok sel seperti ini disebut <strong>range</strong>.</p>
<ul>
<li><code>B2:B8</code> = dari B2 sampai B8, jadi 7 sel ke bawah.</li>
<li><code>A1:C5</code> = dari A1 sampai C5, jadi 3 kolom × 5 baris = 15 sel.</li>
<li><code>B:B</code> = seluruh kolom B. <code>3:3</code> = seluruh baris 3.</li>
</ul>
<p>Range membuat rumus jadi pendek. Daripada menyebut tiga sel satu per satu, tulis satu range saja:</p>
<div data-demo="1"></div>

<h2>Bagian layar yang paling sering dipakai</h2>
<ul>
<li><strong>Ribbon</strong>: deretan menu di atas, seperti Home, Insert, dan Data. Hampir semua tombol ada di sini.</li>
<li><strong>Name Box</strong>: kotak kecil di kiri atas. Isinya alamat sel yang sedang kamu klik. Ketik <code>D200</code> di situ lalu Enter, dan kamu langsung pindah ke sana.</li>
<li><strong>Formula Bar</strong>: kotak panjang bertanda <em>fx</em>. Sel menampilkan <em>hasilnya</em>, sedangkan Formula Bar menampilkan <em>rumus aslinya</em>.</li>
<li><strong>Status Bar</strong>: baris paling bawah. Blok beberapa angka, lalu lihat ke bawah. Jumlah dan rata-ratanya sudah muncul tanpa rumus.</li>
</ul>
<aside class="note"><p class="note-label">Coba di sini</p><p>Lembar latihan di situs ini bekerja seperti Excel. Klik satu sel, lalu lihat alamatnya di kotak kiri atas dan isinya di kotak <em>fx</em>.</p></aside>

<h2>Bergerak dengan keyboard</h2>
<p>Untuk data sedikit, mouse sudah cukup. Untuk data ratusan baris, keyboard jauh lebih cepat. Mulai dari yang ini dulu:</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Tombol</th><th>Yang terjadi</th></tr></thead>
<tbody>
<tr><td><kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd></td><td>Pindah satu sel</td></tr>
<tr><td><kbd>Ctrl</kbd> + panah</td><td>Lompat ke ujung data</td></tr>
<tr><td><kbd>Shift</kbd> + panah</td><td>Memblok beberapa sel</td></tr>
<tr><td><kbd>Ctrl</kbd> + <kbd>Home</kbd></td><td>Kembali ke A1</td></tr>
<tr><td><kbd>F2</kbd></td><td>Mengubah isi sel tanpa menghapusnya</td></tr>
<tr><td><kbd>Ctrl</kbd> + <kbd>PgDn</kbd> / <kbd>PgUp</kbd></td><td>Pindah ke worksheet berikutnya / sebelumnya</td></tr>
</tbody></table></div>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Workbook = buku, worksheet = halaman, sel = kotak.</li>
<li>Alamat sel selalu huruf dulu, baru angka: <code>C7</code>.</li>
<li>Titik dua berarti "sampai": <code>A1:C5</code>.</li>
</ul></div>
`,
      exercises: [
        {
          title: 'Merujuk satu sel',
          prompt: 'Rumus bisa mengambil isi sel lain. Di sel <code>E2</code>, ambil skor KPI milik Dimas dengan menulis tanda sama dengan diikuti alamat sel yang berisi skornya.',
          data: putAll(table(['Nama', 'Kota', 'Skor KPI'], [['Rina', 'Bandung', 88], ['Dimas', 'Jakarta', 74], ['Sari', 'Medan', 91]]), [['D2', H('Skor Dimas')]]),
          size: [6, 6],
          widths: [80, 80, 60, 96, 80],
          answer: 'E2',
          solution: '=C3',
          hint: 'Dimas ada di baris 3, dan skor ada di kolom C.',
          explain: 'Rumus <code>=C3</code> berarti "tampilkan isi sel C3". Kalau skor di C3 berubah, E2 ikut berubah.',
        },
      ],
      quiz: [
        { q: 'Sel di kolom D dan baris 12 ditulis sebagai…', options: ['12D', 'D12', 'D:12', 'R12D'], answer: 1, explain: 'Huruf kolom ditulis lebih dulu, lalu nomor baris.' },
        { q: 'Berapa banyak sel di dalam range B2:C5?', options: ['6', '7', '8', '10'], answer: 2, explain: 'B2:C5 mencakup 2 kolom (B, C) × 4 baris (2–5) = 8 sel.' },
        { q: 'Di mana kamu bisa melihat rumus asli dari sel yang menampilkan hasil perhitungan?', options: ['Name Box', 'Status Bar', 'Formula Bar', 'Tab worksheet'], answer: 2, explain: 'Sel menampilkan hasil, sedangkan Formula Bar menampilkan isi aslinya.' },
      ],
    },
    {
      id: 'input-data',
      level: 'pemula',
      title: 'Memasukkan dan mengedit data',
      summary: 'Cara mengisi data dengan benar, supaya angka bisa dihitung dan pekerjaan mengetik jadi lebih sedikit.',
      minutes: 14,
      goals: ['Mengenali angka, teks, tanggal, dan TRUE/FALSE', 'Tahu kenapa ada angka yang tidak mau dijumlah', 'Mengisi banyak sel sekaligus dengan AutoFill dan Flash Fill'],
      body: `
<p>Pernah menjumlahkan satu kolom angka, tapi hasilnya 0? Biasanya rumusnya tidak salah. Excel mengira angkamu itu tulisan.</p>
<p>Karena itu, sebelum belajar rumus, kita pastikan dulu datanya masuk dengan benar.</p>

<h2>Empat jenis isi sel</h2>
<p>Excel membagi isi sel menjadi empat jenis. Cara termudah mengenalinya: lihat posisinya di dalam kotak.</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Jenis</th><th>Contoh</th><th>Posisi di sel</th></tr></thead>
<tbody>
<tr><td>Angka</td><td>15000, 3,5, -20</td><td>Menempel ke kanan</td></tr>
<tr><td>Teks (tulisan)</td><td>Jakarta, K-104</td><td>Menempel ke kiri</td></tr>
<tr><td>Tanggal</td><td>17/08/2024</td><td>Menempel ke kanan</td></tr>
<tr><td>Logika (benar/salah)</td><td>TRUE, FALSE</td><td>Di tengah</td></tr>
</tbody></table></div>
<p>Tanggal ikut ke kanan karena bagi Excel tanggal adalah angka, yaitu hitungan hari. Enaknya, tanggal jadi bisa ditambah dan dikurangi:</p>
<div data-demo="0"></div>
<aside class="note note--warn"><p class="note-label">Angka yang menyamar jadi teks</p><p>Data dari aplikasi lain sering berisi "angka" yang disimpan sebagai teks. Cirinya: menempel ke kiri, kadang ada segitiga hijau kecil di pojok sel. Excel tidak ikut menjumlahkannya.</p></aside>
<p>Kalau ketemu yang seperti itu, ubah dulu menjadi angka dengan <code>VALUE</code>:</p>
<div data-demo="1"></div>

<h2>Kapan angka justru harus jadi teks</h2>
<p>Coba ketik nomor HP <code>08123456789</code>. Angka 0 di depannya hilang, karena bagi Excel angka memang tidak diawali nol.</p>
<p>Solusinya, ketik tanda petik satu dulu: <code>'08123456789</code>. Petiknya tidak akan terlihat, tapi nolnya aman.</p>
<p>Hal yang sama berlaku untuk NIK dan nomor rekening. Excel hanya mengingat 15 digit pertama sebuah angka, jadi digit ke-16 NIK berubah menjadi 0 kalau tidak disimpan sebagai teks.</p>
<aside class="note"><p class="note-label">Cara gampang memutuskan</p><p>Tanya diri sendiri: "Apakah angka ini akan dijumlahkan?" Kalau tidak, seperti nomor HP, NIK, dan kode pos, simpan sebagai teks.</p></aside>

<h2>Mengedit isi sel</h2>
<ul>
<li>Klik sel lalu langsung mengetik: isi lama <strong>diganti semua</strong>.</li>
<li>Tekan <kbd>F2</kbd> atau klik dua kali: kamu bisa <strong>mengubah sebagian</strong> saja.</li>
<li><kbd>Enter</kbd> menyimpan lalu turun. <kbd>Tab</kbd> menyimpan lalu ke kanan.</li>
<li><kbd>Esc</kbd> batal mengubah.</li>
<li><kbd>Ctrl</kbd> + <kbd>Z</kbd> mengembalikan langkah terakhir. Bisa ditekan berkali-kali, jadi jangan takut salah.</li>
</ul>
<p>Mau menulis dua baris di dalam satu sel? Tekan <kbd>Alt</kbd> + <kbd>Enter</kbd>.</p>

<h2>AutoFill: mengisi pola tanpa mengetik</h2>
<p>Klik satu sel dan perhatikan pojok kanan bawahnya. Ada kotak kecil di situ. Tarik kotak itu ke bawah, dan Excel melanjutkan isinya untukmu. Fitur ini namanya <strong>AutoFill</strong>.</p>
<figure class="fig" data-fig="autofill"></figure>
<ul>
<li>Ketik <code>Senin</code>, tarik: muncul Selasa, Rabu, dan seterusnya.</li>
<li>Ketik <code>1</code> dan <code>2</code>, blok keduanya, tarik: muncul 3, 4, 5.</li>
<li>Kalau isinya rumus, rumusnya ikut disalin ke baris lain.</li>
</ul>
<p>Datanya panjang? Klik dua kali kotak kecil itu. Excel mengisi sampai baris terakhir.</p>

<h2>Flash Fill: Excel menebak dari contohmu</h2>
<p>Kolom A berisi email seperti <em>budi.santoso@contoh.id</em>. Kamu hanya butuh bagian sebelum tanda @. Tidak perlu mengetiknya satu per satu:</p>
<ol>
<li>Ketik satu contoh di B2: <em>budi.santoso</em>.</li>
<li>Pindah ke B3.</li>
<li>Tekan <kbd>Ctrl</kbd> + <kbd>E</kbd>. Baris lainnya terisi sendiri.</li>
</ol>
<p>Yang perlu diingat, hasil Flash Fill adalah tulisan biasa. Kalau email di kolom A berubah, kolom B tidak ikut berubah. Nanti di level Menengah kamu belajar cara yang ikut berubah otomatis.</p>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Angka menempel ke kanan, teks menempel ke kiri.</li>
<li>Nomor HP dan NIK disimpan sebagai teks. Awali dengan tanda petik satu.</li>
<li>Tarik kotak kecil di pojok sel untuk mengisi pola.</li>
</ul></div>
`,
      exercises: [
        {
          title: 'Menghitung jatuh tempo',
          prompt: 'Karena tanggal adalah angka, kamu bisa menambahkannya. Jatuh tempo pembayaran adalah 30 hari setelah tanggal faktur. Tulis rumus di <code>C2</code>. Rumusmu akan diuji untuk semua baris sampai <code>C4</code>.',
          data: table(['No. Faktur', 'Tgl Faktur', 'Jatuh Tempo'], [['INV-001', d('2024-03-12')], ['INV-002', d('2024-03-20')], ['INV-003', d('2024-03-28')]], [null, DT]),
          size: [6, 5],
          widths: [92, 100, 104],
          answer: 'C2',
          fill: 'C4',
          answerFormat: DT,
          solution: '=B2+30',
          hint: 'Ambil tanggal di kolom B lalu tambahkan 30.',
          explain: 'Tanggal 12/03/2024 disimpan Excel sebagai angka, jadi <code>=B2+30</code> menghasilkan tanggal 30 hari kemudian.',
        },
      ],
      quiz: [
        { q: 'Bagaimana Excel menyimpan tanggal?', options: ['Sebagai teks', 'Sebagai angka: hitungan hari sejak 1 Januari 1900', 'Sebagai TRUE atau FALSE', 'Sebagai gambar'], answer: 1, explain: 'Tanggal disimpan sebagai angka lalu ditampilkan dalam bentuk tanggal. Karena itu dua tanggal bisa dikurangkan.' },
        { q: 'Kamu mengetik 08123456789 dan Excel menampilkan 8123456789. Cara yang tepat untuk mempertahankan angka nol di depan?', options: ['Memperlebar kolom', 'Mengetik tanda petik satu di depan, atau memformat sel sebagai Text', 'Memakai rumus SUM', 'Menekan Ctrl + E'], answer: 1, explain: 'Nomor HP tidak dihitung, jadi simpan sebagai teks.' },
        { q: 'Pintasan untuk Flash Fill adalah…', options: ['Ctrl + F', 'Ctrl + D', 'Ctrl + E', 'Ctrl + L'], answer: 2, explain: 'Ctrl + E menjalankan Flash Fill. Ctrl + D adalah fill down.' },
      ],
    },
    {
      id: 'rumus-dasar',
      level: 'pemula',
      title: 'Rumus pertama dan operator',
      summary: 'Menulis rumus pertamamu: tambah, kurang, kali, bagi, dan cara membuat hasilnya berubah otomatis.',
      minutes: 15,
      goals: ['Menulis rumus yang diawali tanda =', 'Memakai tanda + − * / ^ % dan &', 'Tahu mana yang dihitung duluan dan kapan perlu tanda kurung'],
      body: `
<p>Rumus adalah perintah supaya Excel menghitung untukmu. Semua rumus diawali tanda sama dengan (<code>=</code>).</p>
<p>Ketik <code>10+5</code>, dan Excel hanya menampilkan tulisan "10+5". Ketik <code>=10+5</code>, dan Excel menjawab 15. Jadi kalau rumusmu tidak jalan, cek tanda <code>=</code> dulu.</p>

<h2>Operator</h2>
<p>Tanda hitung di Excel sedikit berbeda dari yang biasa kita tulis di kertas. Kali memakai bintang, bagi memakai garis miring.</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Tanda</th><th>Arti</th><th>Contoh</th><th class="num">Hasil</th></tr></thead>
<tbody>
<tr><td><code>+</code> <code>-</code></td><td>Tambah, kurang</td><td><code>=10-4</code></td><td class="num">6</td></tr>
<tr><td><code>*</code></td><td>Kali (bukan huruf x)</td><td><code>=6*3</code></td><td class="num">18</td></tr>
<tr><td><code>/</code></td><td>Bagi (bukan tanda :)</td><td><code>=12/4</code></td><td class="num">3</td></tr>
<tr><td><code>%</code></td><td>Persen</td><td><code>=200*15%</code></td><td class="num">30</td></tr>
<tr><td><code>^</code></td><td>Pangkat</td><td><code>=2^3</code></td><td class="num">8</td></tr>
<tr><td><code>&amp;</code></td><td>Menyambung tulisan</td><td><code>="No-"&amp;7</code></td><td class="num">No-7</td></tr>
</tbody></table></div>
<p>Ada juga tanda untuk membandingkan: <code>&gt;</code> lebih besar, <code>&lt;</code> lebih kecil, <code>&gt;=</code> lebih besar atau sama, <code>&lt;=</code> lebih kecil atau sama, dan <code>&lt;&gt;</code> tidak sama. Jawabannya hanya dua: TRUE (benar) atau FALSE (salah).</p>
<div data-demo="2"></div>

<h2>Mana yang dihitung duluan</h2>
<p>Aturannya sama seperti pelajaran matematika di sekolah: kali dan bagi dulu, baru tambah dan kurang.</p>
<ol class="trace" aria-label="Cara Excel menghitung =10+5*2">
<li><code>=10+5*2</code><span>Rumus yang ditulis</span></li>
<li><code>=10+10</code><span>5*2 dikerjakan dulu</span></li>
<li><code>20</code><span>Hasil</span></li>
</ol>
<p>Kalau kamu mau tambahnya duluan, beri tanda kurung. Isi kurung selalu dikerjakan paling awal.</p>
<ol class="trace" aria-label="Cara Excel menghitung =(10+5)*2">
<li><code>=(10+5)*2</code><span>Ada tanda kurung</span></li>
<li><code>=15*2</code><span>Isi kurung dikerjakan dulu</span></li>
<li><code>30</code><span>Hasil</span></li>
</ol>
<p>Contoh nyatanya, menghitung harga setelah diskon:</p>
<div data-demo="0"></div>
<aside class="note"><p class="note-label">Kalau ragu</p><p>Tambahkan saja tanda kurung. Rumus jadi lebih mudah dibaca dan hasilnya pasti seperti yang kamu maksud. Contoh: untuk minus dari 2 pangkat 2, tulis <code>=-(2^2)</code>, karena <code>=-2^2</code> di Excel hasilnya 4.</p></aside>

<h2>Ambil angka dari sel, jangan diketik ulang</h2>
<p>Harga kopi Rp85.000 ada di B2. Jumlahnya 12 ada di C2. Kamu bisa menulis totalnya dengan dua cara, dan hari ini hasilnya sama. Besok harganya naik jadi Rp90.000. Apa yang terjadi?</p>
<ul>
<li><code>=85000*12</code> tetap 1.020.000. Salah, dan sering tidak ada yang sadar.</li>
<li><code>=B2*C2</code> langsung berubah menjadi 1.080.000.</li>
</ul>
<div data-demo="1"></div>
<p>Jadi biasakan menunjuk sel, bukan mengetik angkanya. Untuk angka yang bisa berubah seperti pajak, kurs, atau target, siapkan satu sel khusus.</p>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Rumus selalu diawali <code>=</code>.</li>
<li>Kali dan bagi dihitung dulu. Pakai kurung untuk mengubah urutannya.</li>
<li>Tunjuk selnya, jangan ketik ulang angkanya.</li>
</ul></div>
`,
      exercises: [
        {
          title: 'Total setelah diskon',
          prompt: 'Hitung total di <code>E2</code>: harga × jumlah, lalu dikurangi diskon. Diskon di kolom D sudah dalam bentuk persen. Rumusmu akan diuji sampai <code>E5</code>.',
          data: table(['Produk', 'Harga', 'Qty', 'Diskon', 'Total'], [
            ['Pena', 4500, 24, 0.05], ['Buku tulis', 7000, 36, 0.1], ['Map plastik', 3000, 50, 0], ['Spidol', 12000, 10, 0.15],
          ], [null, RP, null, PCT]),
          size: [7, 6],
          widths: [96, 72, 48, 64, 92],
          answer: 'E2',
          fill: 'E5',
          answerFormat: RP,
          solution: '=B2*C2*(1-D2)',
          hint: 'Harga setelah diskon 10% sama dengan harga × (1 − 10%).',
          explain: 'Tanda kurung pada <code>(1-D2)</code> memastikan pengurangan dihitung sebelum perkalian.',
        },
        {
          title: 'Rata-rata tanpa fungsi',
          prompt: 'Di <code>B7</code>, hitung rata-rata harga keempat produk tanpa memakai fungsi: jumlahkan B2 sampai B5, lalu bagi 4.',
          data: putAll(table(['Produk', 'Harga'], [['Pena', 4500], ['Buku tulis', 7000], ['Map plastik', 3000], ['Spidol', 12000]], [null, RP]), [['A7', H('Rata-rata')]]),
          size: [8, 4],
          widths: [96, 80],
          answer: 'B7',
          answerFormat: '#,##0.##',
          solution: '=(B2+B3+B4+B5)/4',
          hint: 'Tanpa tanda kurung, hanya B5 yang dibagi 4.',
          explain: 'Tanda kurung membuat penjumlahan selesai lebih dulu. Di pelajaran berikutnya kamu akan memakai <code>AVERAGE</code> untuk hal ini.',
        },
      ],
      quiz: [
        { q: 'Apa hasil dari =2+3*4?', options: ['20', '14', '24', '9'], answer: 1, explain: 'Perkalian dihitung lebih dulu: 3*4 = 12, lalu ditambah 2.' },
        { q: 'Operator untuk menggabungkan teks adalah…', options: ['+', '&', '#', '|'], answer: 1, explain: '="Halo "&"Dunia" menghasilkan Halo Dunia.' },
        { q: 'Kenapa =B2*C2 lebih baik daripada =85000*12?', options: ['Lebih cepat dihitung', 'Hasilnya ikut berubah saat data berubah, dan sumber angkanya bisa ditelusuri', 'Excel tidak bisa mengalikan angka langsung', 'Tidak ada bedanya'], answer: 1, explain: 'Rumus yang merujuk sel tetap benar saat datanya berubah.' },
      ],
    },
    {
      id: 'referensi-sel',
      level: 'pemula',
      title: 'Referensi relatif, absolut, dan campuran',
      summary: 'Kenapa rumus kadang kacau setelah disalin, dan cara mencegahnya dengan tanda $.',
      minutes: 18,
      goals: ['Tahu apa yang terjadi pada alamat sel saat rumus disalin', 'Mengunci alamat sel dengan tanda $', 'Memakai F4 supaya tidak mengetik $ sendiri'],
      body: `
<p>Kamu menulis <code>=B2*C2</code> di baris 2, lalu menyalinnya sampai baris 100. Di baris 3 rumusnya otomatis menjadi <code>=B3*C3</code>, di baris 4 menjadi <code>=B4*C4</code>, dan seterusnya. Praktis sekali.</p>
<p>Masalahnya, kadang ada satu sel yang <em>tidak boleh</em> ikut berubah. Di sinilah tanda <code>$</code> dipakai.</p>

<h2>Referensi relatif: ikut bergeser</h2>
<p>Alamat biasa seperti <code>B2</code> akan bergeser saat rumusnya disalin. Rumus turun satu baris, alamatnya juga turun satu baris. Istilahnya <strong>referensi relatif</strong>.</p>
<figure class="fig" data-fig="ref-relative"></figure>
<p>Ini yang kamu mau saat setiap baris menghitung datanya sendiri, misalnya harga × jumlah:</p>
<div data-demo="0"></div>

<h2>Referensi absolut: dikunci dengan $</h2>
<p>Sekarang bayangkan kurs dolar hanya ada di satu sel, yaitu <code>B1</code>. Semua baris harus memakai sel itu.</p>
<p>Kalau kamu menulis <code>=B4*B1</code> lalu menyalinnya ke bawah, baris berikutnya menjadi <code>=B5*B2</code>. Padahal B2 kosong, jadi hasilnya 0.</p>
<p>Solusinya, kunci alamatnya dengan tanda dolar: <code>$B$1</code>. Bayangkan <code>$</code> sebagai gembok. Ke mana pun rumus disalin, alamat itu tetap di tempatnya. Istilahnya <strong>referensi absolut</strong>.</p>
<figure class="fig" data-fig="ref-absolute"></figure>
<div data-demo="1"></div>

<h2>Referensi campuran: kunci separuh</h2>
<p>Gemboknya bisa dipasang di satu sisi saja. Tanda <code>$</code> mengunci apa pun yang ada tepat di belakangnya.</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Tulisan</th><th>Yang dikunci</th></tr></thead>
<tbody>
<tr><td><code>B1</code></td><td>Tidak ada</td></tr>
<tr><td><code>$B$1</code></td><td>Kolom B dan baris 1</td></tr>
<tr><td><code>$B1</code></td><td>Kolom B saja</td></tr>
<tr><td><code>B$1</code></td><td>Baris 1 saja</td></tr>
</tbody></table></div>
<p>Kapan dipakai? Saat satu rumus disalin ke kanan <em>dan</em> ke bawah. Contoh paling gampang adalah tabel perkalian. Angka di kiri selalu ada di kolom A, angka di atas selalu ada di baris 1:</p>
<div data-demo="2"></div>
<p>Kalau bagian ini masih terasa membingungkan, tidak apa-apa. Yang paling sering dipakai sehari-hari adalah <code>$B$1</code>.</p>
<aside class="note"><p class="note-label">Pintasan F4</p><p>Tidak perlu mengetik <code>$</code> sendiri. Saat menulis rumus, klik alamatnya lalu tekan <kbd>F4</kbd>. Tekan lagi untuk berganti: <code>$B$1</code>, <code>B$1</code>, <code>$B1</code>, lalu kembali ke <code>B1</code>. Di laptop kadang harus <kbd>Fn</kbd> + <kbd>F4</kbd>. Di Mac: <kbd>Cmd</kbd> + <kbd>T</kbd>.</p></aside>

<h2>Cara cepat menentukan $</h2>
<p>Sebelum menyalin rumus, lihat setiap alamat di dalamnya dan tanyakan:</p>
<ol>
<li>"Apakah semua baris harus memakai sel yang sama?" Kalau ya, kunci penuh: <code>$B$1</code>.</li>
<li>Kalau rumusnya juga disalin ke kanan: "Apakah kolomnya harus tetap?" Kalau ya, taruh <code>$</code> di depan hurufnya.</li>
</ol>
<p>Setelah menyalin, klik satu sel hasil salinan di baris paling bawah lalu cek rumusnya. Kalau alamatnya masih benar, berarti aman.</p>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Tanpa <code>$</code>, alamat ikut bergeser saat disalin.</li>
<li><code>$B$1</code> selalu menunjuk ke B1.</li>
<li>Tekan <kbd>F4</kbd> untuk memasang <code>$</code>.</li>
</ul></div>
`,
      exercises: [
        {
          title: 'Konversi kurs dengan sel terkunci',
          prompt: 'Kurs ada di <code>B1</code>. Tulis rumus di <code>C4</code> untuk mengubah harga USD ke rupiah. Rumus yang sama akan disalin sampai <code>C7</code>, jadi pastikan rujukan ke kurs tidak ikut bergeser.',
          data: [
            [H('Kurs USD'), { v: 15800, f: RP }],
            [],
            [H('Produk'), H('Harga (USD)'), H('Harga (IDR)')],
            ['Lisensi software', 49], ['Kursus online', 120], ['Domain', 15], ['Hosting', 36],
          ],
          size: [9, 5],
          widths: [120, 96, 104],
          answer: 'C4',
          fill: 'C7',
          answerFormat: RP,
          solution: '=B4*$B$1',
          hint: 'Harga di kolom B boleh bergeser, tapi kurs di B1 harus dikunci dengan $.',
          explain: 'Tanpa <code>$</code>, rumus di C5 akan menjadi <code>=B5*B2</code> dan hasilnya salah karena B2 bukan sel kurs.',
        },
        {
          title: 'Tabel perkalian',
          prompt: 'Tulis satu rumus di <code>B2</code> yang mengalikan angka di kolom A dengan angka di baris 1. Rumus itu akan disalin ke seluruh range <code>B2:F6</code>.',
          data: [
            [null, H(1), H(2), H(3), H(4), H(5)],
            [H(1)], [H(2)], [H(3)], [H(4)], [H(5)],
          ],
          size: [8, 7],
          widths: [52, 52, 52, 52, 52, 52, 52],
          answer: 'B2',
          fill: 'F6',
          solution: '=$A2*B$1',
          hint: 'Kunci kolom A untuk angka di kiri, dan kunci baris 1 untuk angka di atas.',
          explain: '<code>$A2</code> selalu membaca kolom A, <code>B$1</code> selalu membaca baris 1. Satu rumus cukup untuk 25 sel.',
        },
      ],
      quiz: [
        { q: 'Referensi mana yang mengunci kolom saja?', options: ['$A$1', 'A$1', '$A1', 'A1'], answer: 2, explain: 'Tanda $ di depan huruf kolom mengunci kolom. Barisnya tetap bisa bergeser.' },
        { q: 'Sel B2 berisi =A1. Jika disalin ke B5, rumusnya menjadi…', options: ['=A1', '=A4', '=B4', '=A5'], answer: 1, explain: 'Disalin 3 baris ke bawah, jadi A1 menjadi A4. Kolom tidak berubah karena disalin di kolom yang sama.' },
        { q: 'Tombol untuk berganti jenis referensi saat mengedit rumus di Windows adalah…', options: ['F2', 'F4', 'F9', 'F11'], answer: 1, explain: 'F4 berganti antara relatif, absolut, dan campuran.' },
      ],
    },
    {
      id: 'fungsi-dasar',
      level: 'pemula',
      title: 'Fungsi dasar: SUM, AVERAGE, COUNT, MIN, MAX',
      summary: 'Menjumlah, mencari rata-rata, nilai terbesar, dan menghitung banyaknya data tanpa mengetik sel satu per satu.',
      minutes: 16,
      goals: ['Membaca bentuk fungsi: nama, kurung, dan isinya', 'Memakai SUM, AVERAGE, MIN, MAX, COUNT, dan COUNTA', 'Tahu bedanya sel kosong dengan angka 0'],
      body: `
<p>Menjumlahkan 100 sel dengan <code>=B2+B3+B4+…</code> itu melelahkan, dan gampang ada yang terlewat.</p>
<p>Untungnya Excel punya <strong>fungsi</strong>, yaitu rumus siap pakai. Kamu tinggal menyebut namanya dan menunjukkan datanya.</p>

<h2>Bentuk sebuah fungsi</h2>
<pre class="syntax"><code>=SUM(B2:B8)</code></pre>
<p>Cara membacanya: "jumlahkan B2 sampai B8".</p>
<ul>
<li><code>SUM</code> adalah nama fungsinya, artinya jumlahkan.</li>
<li>Di dalam kurung, kamu menunjukkan data mana yang dihitung. Isi kurung ini disebut <strong>argumen</strong>.</li>
<li>Kalau isinya lebih dari satu, pisahkan dengan koma: <code>=SUM(B2:B8, D2:D8)</code>.</li>
</ul>
<aside class="note"><p class="note-label">Koma atau titik koma?</p><p>Kalau Excel-mu memakai pengaturan Indonesia, pemisahnya titik koma: <code>=SUM(B2:B8; D2:D8)</code>. Materi di sini memakai koma, tapi latihannya menerima keduanya.</p></aside>

<h2>Lima fungsi yang paling sering dipakai</h2>
<p>Bayangkan kamu admin HR yang merekap skor KPI tim tiap akhir bulan. Mulai dari yang paling terkenal, menjumlahkan skor lima karyawan:</p>
<div data-demo="0"></div>
<p>Fungsi lain bentuknya sama persis. Kamu tinggal mengganti namanya:</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Fungsi</th><th>Yang dicari</th><th class="num">Hasil untuk data di atas</th></tr></thead>
<tbody>
<tr><td><code>SUM</code></td><td>Jumlah</td><td class="num">394</td></tr>
<tr><td><code>AVERAGE</code></td><td>Rata-rata</td><td class="num">78,8</td></tr>
<tr><td><code>MAX</code></td><td>Nilai terbesar</td><td class="num">92</td></tr>
<tr><td><code>MIN</code></td><td>Nilai terkecil</td><td class="num">64</td></tr>
<tr><td><code>COUNT</code></td><td>Ada berapa sel yang berisi angka</td><td class="num">5</td></tr>
</tbody></table></div>
<div data-demo="1"></div>
<p>Ada satu lagi: <code>COUNTA</code>. Bedanya, <code>COUNT</code> hanya menghitung sel berisi angka, sedangkan <code>COUNTA</code> menghitung semua sel yang ada isinya, termasuk tulisan. Jadi untuk menghitung jumlah nama, pakai <code>COUNTA</code>.</p>
<div data-demo="3"></div>

<h2>Kosong tidak sama dengan nol</h2>
<p>Seorang karyawan cuti saat penilaian KPI. Skornya dikosongkan atau diisi 0? Hasilnya beda jauh:</p>
<ul>
<li>80, <em>kosong</em>, 100 → rata-ratanya 90. Sel kosong dilewati, jadi dibagi 2.</li>
<li>80, 0, 100 → rata-ratanya 60. Angka 0 ikut dihitung, jadi dibagi 3.</li>
</ul>
<div data-demo="2"></div>
<p>Pegangannya: kalau datanya belum ada, kosongkan. Isi 0 hanya kalau angkanya memang nol.</p>

<h2>AutoSum</h2>
<p>Cara tercepat menjumlahkan: klik sel tepat di bawah deretan angka, lalu tekan <kbd>Alt</kbd> + <kbd>=</kbd>. Excel langsung menulis rumus <code>SUM</code> untukmu. Tinggal tekan Enter.</p>
<p>Sebelum Enter, lihat dulu sel mana yang diblok. Kalau ada baris kosong di tengah data, Excel sering berhenti di situ dan angka di atasnya tidak ikut terjumlah.</p>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Bentuk fungsi: <code>=NAMA(data)</code>.</li>
<li><code>COUNT</code> untuk angka, <code>COUNTA</code> untuk semua yang terisi.</li>
<li>Sel kosong dilewati, angka 0 tetap dihitung.</li>
</ul></div>
`,
      exercises: (function () {
        const base = () => putAll(table(['Nama', 'Skor KPI'], [
          ['Andi', 78], ['Bela', 92], ['Citra', null], ['Dodi', 'Cuti'], ['Eka', 65], ['Fajar', 88], ['Gita', 71],
        ]), [['D2', H('Total skor')], ['D3', H('Rata-rata')], ['D4', H('Ikut dinilai')], ['D5', H('Skor tertinggi')]]);
        const common = { size: [10, 6], widths: [72, 64, 20, 120, 80] };
        return [
          Object.assign({ title: 'Total skor tim', prompt: 'Di <code>E2</code>, jumlahkan semua skor di range <code>B2:B8</code>.', data: base(), answer: 'E2', solution: '=SUM(B2:B8)', requires: ['SUM'], hint: 'Pakai SUM dengan range B2:B8.', explain: 'SUM mengabaikan sel kosong (Citra) dan teks (Cuti).' }, common),
          Object.assign({ title: 'Rata-rata tim', prompt: 'Di <code>E3</code>, hitung rata-rata skor karyawan yang ikut dinilai.', data: base(), answer: 'E3', answerFormat: '#,##0.00', solution: '=AVERAGE(B2:B8)', requires: ['AVERAGE'], hint: 'AVERAGE otomatis mengabaikan sel kosong dan teks.', explain: 'AVERAGE membagi total dengan 5 (jumlah angka), bukan 7 (jumlah baris).' }, common),
          Object.assign({ title: 'Karyawan yang dinilai', prompt: 'Di <code>E4</code>, hitung berapa karyawan yang punya skor berupa angka.', data: base(), answer: 'E4', solution: '=COUNT(B2:B8)', requires: ['COUNT'], hint: 'Fungsi mana yang hanya menghitung angka?', explain: 'COUNT hanya menghitung angka. COUNTA akan menghitung "Cuti" juga, sehingga hasilnya 6.' }, common),
          Object.assign({ title: 'Skor tertinggi', prompt: 'Di <code>E5</code>, cari skor tertinggi.', data: base(), answer: 'E5', solution: '=MAX(B2:B8)', requires: ['MAX'], hint: 'Kebalikan dari MIN.', explain: 'MAX menampilkan angka terbesar dari sel yang kamu pilih.' }, common),
        ];
      })(),
      quiz: [
        { q: 'Range A1:A5 berisi: 10, (kosong), "N/A", 20, 0. Berapa hasil =COUNT(A1:A5)?', options: ['2', '3', '4', '5'], answer: 1, explain: 'Angkanya 10, 20, dan 0. Nol tetap angka.' },
        { q: 'Untuk data yang sama, berapa hasil =AVERAGE(A1:A5)?', options: ['6', '10', '15', '7.5'], answer: 1, explain: '(10 + 20 + 0) / 3 = 10. Sel kosong dan teks diabaikan, tapi nol ikut dihitung.' },
        { q: 'Pintasan AutoSum adalah…', options: ['Ctrl + S', 'Alt + =', 'Ctrl + Shift + S', 'F9'], answer: 1, explain: 'Alt + = menyisipkan fungsi SUM dengan range yang ditebak otomatis.' },
      ],
    },
    {
      id: 'persen-pembulatan',
      level: 'pemula',
      title: 'Persentase dan pembulatan',
      summary: 'Menghitung diskon, pajak, kenaikan, dan porsi tanpa bingung harus dibagi dengan apa, lalu membulatkan hasilnya.',
      minutes: 18,
      goals: ['Menghitung porsi dari total dan persen naik-turun', 'Menghitung harga setelah diskon dan PPN', 'Memilih cara membulatkan yang tepat'],
      body: `
<p>Diskon, pajak, kenaikan penjualan, semuanya memakai persen. Rumusnya pendek. Yang sering bikin salah cuma satu: dibagi dengan angka yang mana.</p>
<p>Kita bahas satu per satu dengan angka sederhana.</p>

<h2>Persen adalah angka biasa</h2>
<p>25% artinya 25 dari 100, atau 0,25. Bagi Excel keduanya sama saja. Jadi <code>=B2*25%</code> hasilnya sama dengan <code>=B2*0.25</code>.</p>
<aside class="note note--warn"><p class="note-label">Kok jadi 2500%?</p><p>Ini terjadi kalau kamu mengetik 25 dulu, baru memberi format persen. Ketik langsung <code>25%</code> supaya aman.</p></aside>

<h2>Tiga rumus persen yang paling sering dipakai</h2>
<p><strong>1. Porsi: berapa persen bagian ini dari semuanya?</strong> Bagi bagiannya dengan total.</p>
<div data-demo="1"></div>
<p>Perhatikan tanda <code>$</code> pada totalnya. Total harus dikunci supaya tidak bergeser saat rumus disalin ke bawah.</p>
<p><strong>2. Perubahan: naik atau turun berapa persen?</strong> Angka baru dikurangi angka lama, lalu dibagi angka lama.</p>
<p><strong>3. Harga setelah naik atau turun.</strong> Diskon 15% berarti kamu membayar sisanya: <code>=B2*(1-15%)</code>. Naik 15% berarti <code>=B2*(1+15%)</code>.</p>

<h2>Persen perubahan: bagi dengan angka lama</h2>
<p>Penjualan bulan lalu 8 juta, bulan ini 10 juta. Naik 2 juta. Berapa persen? Bandingkan dengan titik awalnya, yaitu 8 juta:</p>
<ol class="trace" aria-label="Cara menghitung persen kenaikan">
<li><code>=(10000000-8000000)/8000000</code><span>(baru − lama) ÷ lama</span></li>
<li><code>=2000000/8000000</code><span>Naik 2 juta dari 8 juta</span></li>
<li><code>25%</code><span>Hasil setelah diberi format persen</span></li>
</ol>
<div data-demo="0"></div>
<p>Kesalahan yang sering terjadi adalah membaginya dengan angka baru (2 ÷ 10 = 20%). Ingat: selalu bagi dengan angka <strong>lama</strong>. Kalau hasilnya minus, berarti turun.</p>
<aside class="note"><p class="note-label">Naik 5% atau 5 poin?</p><p>Margin naik dari 20% ke 25%. Selisihnya 5 <strong>poin persen</strong>. Tapi kalau dibandingkan dengan margin lama, naiknya 25%. Di laporan, tulis dengan jelas yang mana maksudmu.</p></aside>

<h2>Diskon bertingkat dan PPN</h2>
<p>Harga Rp200.000, diskon 15%. Yang dibayar: <code>=200000*(1-15%)</code> = Rp170.000. Pajak (PPN) 11% dihitung dari harga setelah diskon: <code>=170000*(1+11%)</code> = Rp188.700.</p>
<div data-demo="2"></div>
<p>Bagaimana dengan "diskon 10% + 5%"? Ini <strong>bukan</strong> diskon 15%. Diskon kedua dihitung dari harga yang sudah dipotong, jadi rumusnya <code>=B2*(1-10%)*(1-5%)</code>. Pembeli membayar 85,5%, bukan 85%.</p>
<p>Satu lagi yang sering ditanyakan: harga Rp111.000 sudah termasuk PPN, berapa harga aslinya? Bagi, jangan dikurangi: <code>=111000/(1+11%)</code> = Rp100.000.</p>

<h2>Membulatkan</h2>
<p>Excel punya beberapa cara membulatkan. Pilih sesuai kebutuhanmu. Contohnya untuk angka 12.345,678:</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Rumus</th><th class="num">Hasil</th><th>Dipakai saat</th></tr></thead>
<tbody>
<tr><td><code>=ROUND(A1,2)</code></td><td class="num">12.345,68</td><td>Pembulatan biasa, 2 angka di belakang koma</td></tr>
<tr><td><code>=ROUND(A1,-3)</code></td><td class="num">12.000</td><td>Dibulatkan ke ribuan terdekat</td></tr>
<tr><td><code>=ROUNDUP(A1,0)</code></td><td class="num">12.346</td><td>Selalu ke atas, misalnya jumlah kardus yang harus dibeli</td></tr>
<tr><td><code>=ROUNDDOWN(A1,0)</code></td><td class="num">12.345</td><td>Selalu ke bawah, misalnya paket utuh yang bisa dibuat</td></tr>
</tbody></table></div>
<p>Angka kedua di dalam kurung menentukan sampai mana dibulatkan: 2 berarti dua angka di belakang koma, 0 berarti bilangan bulat, -3 berarti ribuan.</p>
<div data-demo="3"></div>
<p>Bagaimana kalau barang harus dibagi ke beberapa wadah? Ada 17 kardus dan setiap rak muat 5. <code>=INT(17/5)</code> memberi 3 rak penuh, dan <code>=MOD(17,5)</code> memberi sisanya, 2 kardus.</p>
<aside class="note"><p class="note-label">Menyembunyikan koma bukan membulatkan</p><p>Tombol <em>Decrease Decimal</em> hanya mengubah tampilan. Angka aslinya tetap dihitung, jadi totalnya bisa beda Rp1 dari yang terlihat. Untuk tagihan, bulatkan dengan <code>ROUND</code>.</p></aside>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Naik-turun selalu dibagi angka <strong>lama</strong>.</li>
<li>Diskon 10% + 5% tidak sama dengan 15%.</li>
<li>Harga sebelum pajak: bagi dengan <code>(1+11%)</code>.</li>
</ul></div>
`,
      exercises: (function () {
        const sales = () => table(['Produk', 'Februari', 'Maret', 'Perubahan', 'Porsi Maret'], [
          ['Kopi', 8000000, 10000000], ['Teh', 5000000, 4500000], ['Cokelat', 3200000, 4000000], ['Roti', 2500000, 2500000], ['Jus', 1800000, 2700000],
        ], [null, RP, RP]);
        const common = { size: [8, 7], widths: [72, 96, 96, 88, 92] };
        return [
          Object.assign({ title: 'Persen perubahan', prompt: 'Di <code>D2</code>, hitung persen perubahan penjualan Maret dibanding Februari. Diuji sampai <code>D6</code>.', data: sales(), answer: 'D2', fill: 'D6', answerFormat: PCT, solution: '=(C2-B2)/B2', hint: 'Kurangi angka baru dengan angka lama, lalu bagi dengan angka lama. Jangan lupa tanda kurung.', explain: 'Teh turun 10% sehingga hasilnya negatif. Roti tidak berubah, jadi 0%.' }, common),
          Object.assign({ title: 'Porsi dari total', prompt: 'Di <code>E2</code>, hitung porsi penjualan Maret tiap produk terhadap total Maret. Diuji sampai <code>E6</code>, jadi pastikan range totalnya dikunci.', data: sales(), answer: 'E2', fill: 'E6', answerFormat: PCT, requires: ['SUM'], solution: '=C2/SUM($C$2:$C$6)', hint: 'Bagi C2 dengan SUM kolom C. Kunci range SUM dengan tanda $.', explain: 'Jumlah semua porsi selalu 100%. Kalau tidak, ada referensi yang ikut bergeser.' }, common),
          { title: 'Harga akhir dengan PPN', prompt: 'Di <code>D2</code>, hitung harga akhir: harga dipotong diskon, lalu ditambah PPN 11%, dan dibulatkan ke ratusan terdekat. Diuji sampai <code>D5</code>.', data: table(['Barang', 'Harga', 'Diskon', 'Harga Akhir'], [['Sepatu', 349000, 0.15], ['Tas', 275000, 0.1], ['Jaket', 425000, 0.2], ['Topi', 89000, 0]], [null, RP, PCT]), size: [7, 6], widths: [72, 92, 64, 104], answer: 'D2', fill: 'D5', answerFormat: RP, requires: ['ROUND'], solution: '=ROUND(B2*(1-C2)*(1+11%),-2)', hint: 'Harga × (1 − diskon) × (1 + 11%), lalu bungkus dengan ROUND(…,-2).', explain: '−2 membulatkan ke ratusan. Sepatu: 349.000 × 0,85 × 1,11 = 329.296,5 menjadi 329.300.' },
          { title: 'Kardus yang dibutuhkan', prompt: 'Setiap pesanan dikemas dalam kardus. Di <code>D2</code>, hitung jumlah kardus yang dibutuhkan. Kardus tidak boleh kurang. Diuji sampai <code>D5</code>.', data: table(['Pesanan', 'Unit', 'Isi/Kardus', 'Kardus'], [['PO-101', 130, 24], ['PO-102', 48, 24], ['PO-103', 7, 12], ['PO-104', 250, 40]]), size: [7, 6], widths: [72, 56, 80, 64], answer: 'D2', fill: 'D5', requires: ['ROUNDUP'], solution: '=ROUNDUP(B2/C2,0)', hint: 'Bagi unit dengan isi per kardus, lalu bulatkan selalu ke atas.', explain: '130 ÷ 24 = 5,4. ROUND akan memberi 5 dan 10 unit tidak terkemas, jadi pakai ROUNDUP.' },
        ];
      })(),
      quiz: [
        { q: 'Penjualan naik dari 40 juta ke 50 juta. Rumus persen kenaikan yang benar?', options: ['=(50-40)/50', '=(50-40)/40', '=50/40', '=40/50-1'], answer: 1, explain: 'Selisih dibagi angka lama: 10 ÷ 40 = 25%.' },
        { q: 'Harga Rp100.000 diskon 10% lalu diskon tambahan 10%. Harga akhirnya…', options: ['Rp80.000', 'Rp81.000', 'Rp90.000', 'Rp82.000'], answer: 1, explain: '100.000 × 0,9 × 0,9 = 81.000. Diskon bertingkat dikalikan, bukan dijumlahkan.' },
        { q: 'Kamu perlu menghitung jumlah bus untuk 130 peserta, satu bus 40 kursi. Fungsi yang tepat?', options: ['ROUND', 'ROUNDDOWN', 'ROUNDUP', 'INT'], answer: 2, explain: '130 ÷ 40 = 3,25. Butuh 4 bus, jadi selalu bulatkan ke atas.' },
        { q: 'Hasil =ROUND(15750,-3) adalah…', options: ['15.000', '15.700', '15.800', '16.000'], answer: 3, explain: '−3 membulatkan ke ribuan terdekat. 15.750 lebih dekat ke 16.000.' },
      ],
    },
    {
      id: 'format-sel',
      level: 'pemula',
      title: 'Format sel dan angka',
      summary: 'Mengatur tampilan angka supaya enak dibaca, tanpa salah mengira angkanya ikut berubah.',
      minutes: 14,
      goals: ['Tahu bahwa format hanya mengubah tampilan', 'Menulis kode format seperti #,##0 dan 0.0%', 'Membulatkan angka sungguhan dengan ROUND'],
      body: `
<p>Format itu seperti baju. Angka 1234567 bisa memakai baju "Rp 1.234.567" atau "1.234.567,00", tapi orangnya tetap sama. Excel selalu menghitung angka aslinya, bukan bajunya.</p>
<p>Untuk mengganti format, blok selnya lalu tekan <kbd>Ctrl</kbd> + <kbd>1</kbd> dan pilih tab <em>Number</em>.</p>

<h2>Yang tampil belum tentu yang dihitung</h2>
<p>Coba lihat contoh ini. Tiga sel sama-sama menampilkan angka 1, tapi totalnya bukan 3:</p>
<div data-demo="0"></div>
<p>Kok bisa? Isi aslinya 1,4. Format menyembunyikan angka di belakang koma, tapi Excel tetap menghitungnya.</p>
<p>Kalau angkanya memang harus bulat, misalnya untuk tagihan, bulatkan angkanya dengan <code>ROUND</code>, jangan hanya tampilannya:</p>
<div data-demo="1"></div>
<div class="table-wrap"><table class="data">
<thead><tr><th>Rumus</th><th class="num">Hasil</th><th>Dibulatkan ke</th></tr></thead>
<tbody>
<tr><td><code>=ROUND(1234.567, 2)</code></td><td class="num">1234,57</td><td>2 angka di belakang koma</td></tr>
<tr><td><code>=ROUND(1234.567, 0)</code></td><td class="num">1235</td><td>Bilangan bulat</td></tr>
<tr><td><code>=ROUND(1234.567, -3)</code></td><td class="num">1000</td><td>Ribuan terdekat</td></tr>
</tbody></table></div>

<h2>Kode format</h2>
<p>Mau tampilan sendiri, misalnya ada "Rp" di depan? Di jendela <kbd>Ctrl</kbd> + <kbd>1</kbd>, pilih <em>Custom</em> lalu tulis kodenya. Coba ubah kode di bawah dan lihat tampilannya berubah:</p>
<div data-widget="numfmt"></div>
<div class="table-wrap"><table class="data">
<thead><tr><th>Kode</th><th>Artinya</th><th>1234,5 tampil sebagai</th></tr></thead>
<tbody>
<tr><td><code>0</code></td><td>Tanpa koma</td><td>1235</td></tr>
<tr><td><code>#,##0</code></td><td>Ada pemisah ribuan</td><td>1,235</td></tr>
<tr><td><code>#,##0.00</code></td><td>Selalu dua angka di belakang koma</td><td>1,234.50</td></tr>
<tr><td><code>"Rp" #,##0</code></td><td>Tulisan di dalam tanda kutip ikut tampil</td><td>Rp 1,235</td></tr>
<tr><td><code>0%</code></td><td>Tampil sebagai persen</td><td>123450%</td></tr>
</tbody></table></div>
<p>Kalau Excel-mu memakai pengaturan Indonesia, ribuannya tampil dengan titik: 1.235. Di banyak komputer kodenya pun ikut tertukar, menjadi <code>#.##0</code>.</p>
<p>Ada juga fungsi <code>TEXT</code> untuk memberi format lewat rumus. Berguna untuk membuat kode yang panjangnya harus sama:</p>
<div data-demo="2"></div>
<aside class="note note--warn"><p class="note-label">Jebakan persen</p><p>Mengetik 15 lalu memberi format persen menghasilkan 1500%. Ketik langsung <code>15%</code>.</p></aside>

<h2>Hindari Merge &amp; Center di area data</h2>
<p>Menggabungkan sel memang membuat judul terlihat rapi. Masalahnya, data di bawahnya jadi susah diurutkan, disaring, dan disalin.</p>
<p>Ada cara lain yang tampilannya sama: blok sel judulnya, tekan <kbd>Ctrl</kbd> + <kbd>1</kbd>, buka tab <em>Alignment</em>, lalu di <em>Horizontal</em> pilih <em>Center Across Selection</em>.</p>
<p>Bonus satu lagi, <strong>Format Painter</strong> (ikon kuas di tab Home). Klik sel yang sudah rapi, klik kuas, lalu klik sel tujuan. Formatnya langsung tertular. Klik dua kali kuasnya kalau mau dipakai berkali-kali.</p>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Format mengubah tampilan, bukan angkanya.</li>
<li>Butuh angka yang benar-benar bulat? Pakai <code>ROUND</code>.</li>
<li>Jangan gabungkan sel di area data.</li>
</ul></div>
`,
      exercises: [
        {
          title: 'Membulatkan ke ribuan',
          prompt: 'Total di kolom D harus dibulatkan ke ribuan terdekat, bukan sekadar ditampilkan bulat. Tulis rumus di <code>D2</code> yang mengalikan harga dan qty lalu membulatkannya. Diuji sampai <code>D4</code>.',
          data: table(['Paket', 'Harga', 'Qty', 'Total'], [['Paket A', 12345.67, 3], ['Paket B', 8999.5, 7], ['Paket C', 15250.25, 2]], [null, '#,##0.00']),
          size: [6, 5],
          widths: [80, 96, 48, 92],
          answer: 'D2',
          fill: 'D4',
          answerFormat: RP,
          requires: ['ROUND'],
          solution: '=ROUND(B2*C2,-3)',
          hint: 'Digit −3 membulatkan ke ribuan.',
          explain: 'Hasil <code>ROUND</code> benar-benar bernilai bulat, sehingga total keseluruhan tidak akan selisih karena pecahan yang tersembunyi.',
        },
      ],
      quiz: [
        { q: 'Sel berisi 0.125 dan diformat 0%. Apa yang dipakai Excel saat sel ini dikalikan 100?', options: ['13', '12.5', '0.13', '1250%'], answer: 1, explain: 'Format hanya tampilan. Nilai aslinya tetap 0.125, jadi hasilnya 12.5.' },
        { q: 'Pintasan membuka dialog Format Cells adalah…', options: ['Ctrl + F', 'Ctrl + 1', 'Ctrl + Shift + F', 'Alt + F1'], answer: 1, explain: 'Ctrl + 1 membuka Format Cells.' },
        { q: 'Alternatif yang lebih aman daripada Merge & Center untuk judul di atas tabel adalah…', options: ['Wrap Text', 'Center Across Selection', 'Format Painter', 'AutoFit'], answer: 1, explain: 'Center Across Selection memberi tampilan yang sama tanpa menggabungkan sel.' },
      ],
    },
    {
      id: 'urut-filter',
      level: 'pemula',
      title: 'Menata, mengurutkan, dan memfilter data',
      summary: 'Menyusun data dengan rapi, mengurutkan, menyaring yang perlu saja, dan menjumlah hasil saringannya.',
      minutes: 14,
      goals: ['Tahu bentuk data yang rapi', 'Mengurutkan data, termasuk bertingkat', 'Menyaring data dan menjumlahkan yang terlihat saja'],
      body: `
<p>Bos bertanya, "Penjualan di Bandung bulan ini berapa?" Kamu tidak perlu mencarinya baris per baris. Cukup urutkan atau saring datanya.</p>
<p>Syaratnya satu: datanya harus rapi dulu. Kita mulai dari situ.</p>

<h2>Bentuk data yang siap diolah</h2>
<figure class="fig" data-fig="tidy-data"></figure>
<ul>
<li>Baris pertama berisi judul kolom, dan setiap judul berbeda.</li>
<li>Satu baris untuk satu catatan, misalnya satu transaksi.</li>
<li>Satu kolom untuk satu jenis informasi. Jangan tulis "Jakarta - Kopi" di satu sel. Pisahkan kota dan produknya.</li>
<li>Tidak ada baris kosong di tengah data.</li>
</ul>
<p>Baris kosong itu yang paling sering bikin masalah. Excel mengira datanya sudah habis di situ, jadi baris di bawahnya tidak ikut terurut atau tersaring.</p>

<h2>Mengurutkan (Sort)</h2>
<p>Klik satu sel di dalam data, lalu buka <em>Data → Sort</em>. Pilih kolomnya, pilih urutannya, selesai.</p>
<p>Mau bertingkat? Misalnya kota dari A ke Z, lalu di setiap kota penjualannya dari yang terbesar. Klik <em>Add Level</em> dan tambahkan kolom kedua.</p>
<aside class="note note--warn"><p class="note-label">Jangan blok satu kolom saja</p><p>Kalau kamu hanya memblok kolom nama lalu mengurutkannya, nama dan nilainya bisa tertukar pasangan. Saat Excel bertanya, pilih <em>Expand the selection</em> supaya seluruh baris ikut pindah.</p></aside>

<h2>Menyaring (Filter)</h2>
<p>Tekan <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>L</kbd>. Muncul tombol panah di setiap judul kolom. Klik panahnya, lalu centang yang ingin kamu lihat. Bisa juga memakai syarat, misalnya "lebih dari 1.000.000".</p>
<p>Baris lain tidak dihapus, hanya disembunyikan. Coba urutkan dan saring data ini, lalu perhatikan dua total di bawahnya:</p>
<div data-widget="sortfilter"></div>

<h2>Total yang ikut filter</h2>
<p>Tadi kamu melihat dua total yang berbeda. <code>SUM</code> tetap menjumlahkan semua baris, termasuk yang sedang disembunyikan filter. Kalau mau yang terlihat saja, pakai <code>SUBTOTAL</code>:</p>
<div data-demo="0"></div>
<p>Angka 9 di depan artinya "jumlahkan". Angka 1 untuk rata-rata, 3 untuk menghitung banyaknya isi, 4 untuk yang terbesar, dan 5 untuk yang terkecil. Tidak perlu dihafal, karena Excel menampilkan daftarnya saat kamu mengetik.</p>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Satu baris satu catatan, tanpa baris kosong.</li>
<li>Filter menyembunyikan, bukan menghapus.</li>
<li>Total yang ikut filter: <code>=SUBTOTAL(9, data)</code>.</li>
</ul></div>
`,
      exercises: [],
      quiz: [
        { q: 'Pintasan untuk menyalakan atau mematikan AutoFilter adalah…', options: ['Ctrl + F', 'Ctrl + Shift + L', 'Alt + F', 'Ctrl + T'], answer: 1, explain: 'Ctrl + Shift + L. Ctrl + T membuat Excel Table, yang juga otomatis punya filter.' },
        { q: 'Data difilter sehingga hanya baris Jakarta yang terlihat. Rumus mana yang menjumlahkan penjualan yang terlihat saja?', options: ['=SUM(E2:E11)', '=SUBTOTAL(9,E2:E11)', '=COUNT(E2:E11)', '=SUMIF(E2:E11)'], answer: 1, explain: 'SUBTOTAL mengabaikan baris yang tersembunyi oleh filter. SUM tidak.' },
        { q: 'Kenapa baris kosong di tengah data sebaiknya dihindari?', options: ['Membuat file lebih besar', 'Excel bisa menganggapnya sebagai batas data, sehingga Sort dan Filter hanya memproses sebagian', 'Membuat rumus lebih lambat', 'Tidak ada masalah'], answer: 1, explain: 'Excel mendeteksi wilayah data dari sel yang bersambung.' },
      ],
    },
    {
      id: 'data-besar',
      level: 'pemula',
      title: 'Bekerja dengan data besar dan banyak sheet',
      summary: 'Trik supaya tidak pusing dan tidak capek menggulir saat datamu ribuan baris.',
      minutes: 15,
      goals: ['Menjaga judul kolom tetap terlihat', 'Berpindah dan memblok data besar tanpa menarik mouse', 'Mengambil data dari sheet lain dan memberi nama pada sel'],
      body: `
<p>Data 20 baris masih enak dilihat. Data 2.000 baris? Judulnya hilang saat digulir, dan memblok datanya bikin pegal.</p>
<p>Lima trik di bawah ini yang paling terasa manfaatnya.</p>

<h2>Freeze Panes: judul tetap di atas</h2>
<p>Saat menggulir ke baris 800, kamu lupa kolom ini isinya apa. Kunci saja judulnya supaya selalu terlihat:</p>
<ol>
<li>Klik sel <code>B2</code>.</li>
<li>Pilih <em>View → Freeze Panes → Freeze Panes</em>.</li>
<li>Baris 1 dan kolom A sekarang diam di tempat.</li>
</ol>
<p>Aturannya gampang: semua yang ada <strong>di atas</strong> dan <strong>di kiri</strong> sel yang kamu klik akan terkunci. Mau mengunci baris 1 saja? Pakai <em>Freeze Top Row</em>.</p>

<h2>Navigasi dan memilih data dengan cepat</h2>
<div class="table-wrap"><table class="data">
<thead><tr><th>Tombol</th><th>Yang terjadi</th></tr></thead>
<tbody>
<tr><td><kbd>Ctrl</kbd> + <kbd>↓</kbd></td><td>Lompat ke baris terakhir data</td></tr>
<tr><td><kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>↓</kbd></td><td>Memblok sampai baris terakhir</td></tr>
<tr><td><kbd>Ctrl</kbd> + <kbd>A</kbd></td><td>Memblok seluruh data</td></tr>
<tr><td><kbd>Ctrl</kbd> + <kbd>Spasi</kbd> / <kbd>Shift</kbd> + <kbd>Spasi</kbd></td><td>Memblok satu kolom / satu baris penuh</td></tr>
<tr><td><kbd>F5</kbd></td><td>Pindah ke alamat yang kamu ketik</td></tr>
</tbody></table></div>
<aside class="note"><p class="note-label">Berhenti di tengah jalan?</p><p><kbd>Ctrl</kbd> + <kbd>↓</kbd> berhenti kalau ketemu sel kosong. Jadi kalau datamu 900 baris tapi berhenti di baris 214, ada data yang bolong di situ. Lumayan, sekalian mengecek data.</p></aside>

<h2>Find &amp; Replace untuk merapikan massal</h2>
<p>Ada ratusan tulisan "Jkt" yang harus jadi "Jakarta"? Tekan <kbd>Ctrl</kbd> + <kbd>H</kbd>. Isi kotak pertama dengan "Jkt", kotak kedua dengan "Jakarta", lalu klik <em>Replace All</em>.</p>
<p>Supaya aman, klik <em>Options</em> dan centang <em>Match entire cell contents</em>. Dengan begitu, hanya sel yang isinya persis "Jkt" yang diganti.</p>

<h2>Rumus antar-sheet</h2>
<p>Datanya ada di halaman lain? Tulis nama sheet, tanda seru, lalu alamat selnya:</p>
<pre class="syntax"><code>=Januari!B2
='Penjualan Jan'!B2
=SUM(Januari!E2:E500)</code></pre>
<p>Baris pertama dibaca: "ambil isi B2 dari sheet Januari". Kalau nama sheet-nya memakai spasi, apit dengan tanda petik satu seperti di baris kedua.</p>
<p>Tidak mau repot mengetik? Ketik <code>=</code>, klik tab sheet tujuan, klik selnya, lalu Enter. Excel menuliskan alamatnya untukmu.</p>

<h2>Memberi nama pada range</h2>
<p>Coba bandingkan dua rumus ini. Mana yang lebih mudah dimengerti?</p>
<pre class="syntax"><code>=B2*Pengaturan!$C$4
=B2*TarifPPN</code></pre>
<p>Excel mengizinkan kamu memberi nama pada sel. Klik selnya, ketik nama di Name Box (kotak kiri atas), lalu Enter. Namanya tidak boleh memakai spasi.</p>
<p>Enaknya lagi, nama sudah terkunci otomatis, jadi tidak perlu tanda <code>$</code>. Untuk mengubah atau menghapusnya, buka <em>Formulas → Name Manager</em>.</p>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Freeze Panes mengunci yang ada di atas dan di kiri sel aktif.</li>
<li><kbd>Ctrl</kbd> + panah untuk lompat, tambah <kbd>Shift</kbd> untuk memblok.</li>
<li>Data di sheet lain: <code>=NamaSheet!B2</code>.</li>
</ul></div>
`,
      exercises: [],
      quiz: [
        { q: 'Kamu ingin baris 1 dan kolom A tetap terlihat saat menggulir. Sel mana yang diklik sebelum Freeze Panes?', options: ['A1', 'A2', 'B2', 'B1'], answer: 2, explain: 'Freeze Panes mengunci semua baris di atas dan semua kolom di kiri sel aktif.' },
        { q: 'Penulisan yang benar untuk sel B2 di sheet bernama Penjualan Jan adalah…', options: ['=Penjualan Jan!B2', "='Penjualan Jan'!B2", '=[Penjualan Jan]B2', '="Penjualan Jan"!B2'], answer: 1, explain: 'Nama sheet berspasi diapit tanda petik satu, lalu tanda seru.' },
        { q: 'Ctrl + ↓ berhenti di baris 214, padahal data sampai baris 900. Kemungkinan penyebabnya?', options: ['File rusak', 'Ada sel kosong di kolom itu', 'Freeze Panes aktif', 'Filter belum dipasang'], answer: 1, explain: 'Ctrl + panah berhenti di batas antara sel berisi dan sel kosong.' },
      ],
    },
    {
      id: 'excel-table',
      level: 'pemula',
      title: 'Excel Table dan structured reference',
      summary: 'Satu pintasan, Ctrl + T, yang membuat tabelmu memanjang sendiri setiap ada data baru.',
      minutes: 12,
      goals: ['Mengubah data menjadi Excel Table dengan Ctrl + T', 'Membaca rumus yang memakai nama kolom', 'Menambah baris total dan tombol filter'],
      body: `
<p>Setiap kali menambah data, kamu harus memperbaiki rumus totalnya supaya baris baru ikut terhitung? Ada cara supaya itu terjadi sendiri.</p>
<p>Klik satu sel di dalam data, tekan <kbd>Ctrl</kbd> + <kbd>T</kbd>, lalu OK. Datamu sekarang menjadi <strong>Excel Table</strong>.</p>
<figure class="fig" data-fig="table-grow"></figure>

<h2>Yang berubah setelah jadi tabel</h2>
<ul>
<li><strong>Memanjang sendiri.</strong> Ketik data tepat di bawah tabel, dan baris itu langsung masuk. Rumus dan grafik yang memakai tabel ini ikut menghitungnya.</li>
<li><strong>Rumus terisi sendiri.</strong> Tulis rumus di satu sel, dan satu kolom penuh ikut terisi.</li>
<li><strong>Judul tetap terlihat.</strong> Saat digulir ke bawah, nama kolom menggantikan huruf A, B, C.</li>
<li><strong>Tombol filter</strong> langsung muncul di setiap judul.</li>
</ul>
<p>Setelah itu, beri nama tabelnya di <em>Table Design → Table Name</em>, misalnya <code>tblPenjualan</code>. Nama ini nanti dipakai di rumus.</p>

<h2>Rumus memakai nama kolom</h2>
<p>Di dalam tabel, rumus menyebut nama kolomnya, bukan alamat selnya. Jadi rumusnya bisa dibaca seperti kalimat:</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Cara biasa</th><th>Di dalam tabel</th><th>Dibaca</th></tr></thead>
<tbody>
<tr><td><code>=B2*C2</code></td><td><code>=[@Harga]*[@Qty]</code></td><td>Harga di baris ini × Qty di baris ini</td></tr>
<tr><td><code>=SUM(E2:E11)</code></td><td><code>=SUM(tblPenjualan[Penjualan])</code></td><td>Jumlahkan kolom Penjualan</td></tr>
</tbody></table></div>
<p>Tanda <code>@</code> artinya "di baris yang sama". Kamu tidak perlu mengetik semua ini. Saat menulis rumus, klik saja selnya, dan Excel yang menuliskan namanya.</p>

<h2>Total Row dan Slicer</h2>
<p>Centang <em>Total Row</em> di tab Table Design. Muncul satu baris total di bawah tabel. Klik selnya untuk memilih jumlah, rata-rata, atau banyaknya data. Saat tabel disaring, totalnya ikut berubah.</p>
<p>Mau tombol filter yang lebih enak diklik? Pilih <em>Insert Slicer</em>. Hasilnya tombol-tombol besar, cocok untuk laporan yang dipakai orang lain.</p>
<aside class="note"><p class="note-label">Praktikkan di Excel</p><p>Lembar latihan di situs ini belum mengenal nama kolom tabel. Jadi untuk pelajaran ini, coba langsung di Excel-mu.</p></aside>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li><kbd>Ctrl</kbd> + <kbd>T</kbd> mengubah data menjadi tabel.</li>
<li>Data baru otomatis ikut terhitung.</li>
<li><code>[@Harga]</code> berarti kolom Harga di baris ini.</li>
</ul></div>
`,
      exercises: [],
      quiz: [
        { q: 'Pintasan untuk membuat Excel Table adalah…', options: ['Ctrl + T', 'Ctrl + Shift + T', 'Alt + T', 'Ctrl + E'], answer: 0, explain: 'Klik satu sel di dalam data, tekan Ctrl + T, lalu OK. Ctrl + E adalah Flash Fill.' },
        { q: 'Di dalam tabel, [@Qty] berarti…', options: ['Seluruh kolom Qty', 'Nilai Qty di baris yang sama dengan rumus', 'Total kolom Qty', 'Judul kolom Qty'], answer: 1, explain: 'Simbol @ berarti "baris ini".' },
        { q: 'Keuntungan utama memakai tabel sebagai sumber PivotTable adalah…', options: ['PivotTable jadi berwarna', 'Baris baru otomatis ikut terbaca saat PivotTable di-refresh', 'PivotTable tidak perlu di-refresh', 'File lebih kecil'], answer: 1, explain: 'Range tabel meluas otomatis, jadi sumber data PivotTable tidak perlu diubah manual.' },
      ],
    },
    {
      id: 'cek-hasil',
      level: 'pemula',
      title: 'Memeriksa hasil hitungan sendiri',
      summary: 'Cara mengecek angka sebelum laporan dikirim, supaya kamu yang menemukan salahnya lebih dulu.',
      minutes: 15,
      goals: ['Mengecek total dengan dua cara hitung', 'Membandingkan dua angka dengan rumus', 'Menemukan rumus yang datanya kurang'],
      body: `
<p>Rumus yang salah tetap menampilkan angka, dan angkanya sering terlihat masuk akal. Excel tidak akan memberi tahu kalau ada satu baris yang lupa dijumlahkan.</p>
<p>Jadi biasakan mengecek sebentar sebelum mengirim. Ini empat caranya, dan semuanya cepat.</p>

<h2>Total kontrol: hitung dua kali dengan jalan berbeda</h2>
<p>Tabel ini punya total ke samping (per cabang) dan total ke bawah (per bulan):</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Cabang</th><th>Jan</th><th>Feb</th><th>Total</th></tr></thead>
<tbody>
<tr><td>Bandung</td><td>120</td><td>135</td><td>255</td></tr>
<tr><td>Bekasi</td><td>98</td><td>104</td><td>202</td></tr>
<tr><td><strong>Total</strong></td><td>218</td><td>239</td><td>?</td></tr>
</tbody></table></div>
<p>Jumlahkan kolom Total: 255 + 202 = 457. Jumlahkan baris Total: 218 + 239 = 457. Sama, berarti aman. Kalau berbeda, pasti ada yang salah di salah satu sel.</p>
<p>Excel bisa mengeceknya untukmu:</p>
<div data-demo="0"></div>

<h2>Membandingkan dua angka dengan tanda =</h2>
<p>Rumus tadi punya dua tanda <code>=</code>. Yang pertama memulai rumus. Yang kedua bertanya, "apakah kiri sama dengan kanan?" Jawabannya <code>TRUE</code> kalau sama, <code>FALSE</code> kalau beda.</p>
<p>Kalau hasilnya FALSE, cari tahu bedanya berapa dan di baris mana. Kurangkan saja:</p>
<div data-demo="1"></div>
<p>Hasil 0 berarti cocok. Kalau bukan 0, itulah besar kesalahannya. Kalau selisihnya habis dibagi 9, curigai dua angka yang tertukar, misalnya 54 terketik 45.</p>
<aside class="note note--warn"><p class="note-label">Angka dengan koma</p><p>Komputer kadang menyimpan angka desimal dengan selisih yang sangat kecil, sehingga dua angka yang terlihat sama dianggap beda. Bulatkan dulu keduanya: <code>=ROUND(A1,2)=ROUND(B1,2)</code>.</p></aside>

<h2>Hitung cepat lewat status bar</h2>
<p>Tidak mau menulis rumus? Blok angkanya, lalu lihat baris paling bawah jendela Excel. Jumlah, rata-rata, dan banyaknya data langsung muncul.</p>
<ul>
<li>Cocokkan <em>Sum</em> di sana dengan total di laporanmu.</li>
<li>Lihat juga <em>Numerical Count</em>. Klik kanan baris itu kalau belum muncul. Kalau kamu memblok 50 baris tapi angkanya hanya 48, ada 2 sel yang kosong atau berisi teks.</li>
</ul>

<h2>Menelusuri rumus</h2>
<p>Yang paling sering terjadi bukan salah fungsi, tapi datanya kurang. Datamu sudah sampai baris 50, rumusnya masih <code>=SUM(B2:B40)</code>. Cara menemukannya:</p>
<ol>
<li>Klik sel rumusnya, tekan <kbd>F2</kbd>. Excel memberi kotak berwarna pada data yang dihitung. Lihat apakah semuanya masuk.</li>
<li>Tekan <kbd>Ctrl</kbd> + <kbd>&#96;</kbd> (tombol di kiri angka 1) untuk menampilkan semua rumus sekaligus. Angka yang diketik manual langsung ketahuan. Tekan lagi untuk kembali.</li>
<li>Buka <em>Formulas → Trace Precedents</em>. Excel menggambar panah dari data ke rumusnya.</li>
</ol>
<aside class="note"><p class="note-label">Sebelum klik kirim</p><p>Hitung satu baris dengan kalkulator, cocokkan totalnya dengan sumber data, dan pastikan tidak ada angka ketikan di kolom rumus.</p></aside>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Hitung total lewat dua jalan. Hasilnya harus sama.</li>
<li>Selisih 0 berarti cocok.</li>
<li><kbd>F2</kbd> menunjukkan data mana saja yang dihitung.</li>
</ul></div>
`,
      exercises: (function () {
        const rekap = () => table(['Cabang', 'Jan', 'Feb', 'Mar', 'Total'], [
          ['Bandung', 120, 135, 128, 383],
          ['Bekasi', 98, 104, 110, 312],
          ['Bogor', 143, 150, 139, 423],
          ['Depok', 87, 92, 95, 274],
          ['Total', 448, 481, 472],
        ]);
        const common = { size: [9, 7], widths: [80, 52, 52, 52, 60, 72, 72] };
        return [
          Object.assign({ title: 'Total kontrol', prompt: 'Kolom Total (E) diketik tangan oleh rekan kerja. Di <code>B8</code>, periksa apakah jumlah <code>E2:E5</code> sama dengan jumlah baris Total <code>B6:D6</code>. Hasilnya harus TRUE atau FALSE.', data: putAll(rekap(), [['A8', H('Cocok?')]]), answer: 'B8', solution: '=SUM(E2:E5)=SUM(B6:D6)', requires: ['SUM'], hint: 'Tulis dua SUM yang dipisahkan tanda =.', explain: 'Hasilnya FALSE: 1.392 dibanding 1.401. Ada total baris yang salah ketik. Soal berikutnya mencari barisnya.' }, common),
          Object.assign({ title: 'Cari baris yang salah', prompt: 'Di <code>F2</code>, periksa apakah Jan + Feb + Mar sama dengan nilai di kolom Total. Diuji sampai <code>F5</code>.', data: putAll(rekap(), [['F1', H('Cek')]]), answer: 'F2', fill: 'F5', solution: '=SUM(B2:D2)=E2', requires: ['SUM'], hint: 'Bandingkan SUM(B2:D2) dengan E2.', explain: 'Bogor bernilai FALSE: totalnya 432, tetapi yang diketik 423. Angka yang tertukar seperti ini sering terjadi saat input manual.' }, common),
          Object.assign({ title: 'Besar selisihnya', prompt: 'Di <code>G2</code>, hitung selisih kolom Total dikurangi jumlah Jan sampai Mar. Diuji sampai <code>G5</code>.', data: putAll(rekap(), [['G1', H('Selisih')]]), answer: 'G2', fill: 'G5', solution: '=E2-SUM(B2:D2)', requires: ['SUM'], hint: 'E2 dikurangi SUM(B2:D2).', explain: 'Bogor selisih −9. Selisih yang habis dibagi 9 adalah tanda khas dua digit yang tertukar (432 menjadi 423).' }, common),
        ];
      })(),
      quiz: [
        { q: 'Rumus =SUM(E2:E5)=SUM(B6:D6) menghasilkan…', options: ['Total kedua range', 'TRUE atau FALSE', 'Selisih kedua total', 'Error karena ada dua tanda ='], answer: 1, explain: 'Tanda = kedua adalah operator pembanding, jadi hasilnya nilai logika.' },
        { q: 'Data bertambah sampai baris 60, tetapi total masih =SUM(B2:B50). Cara tercepat menemukannya?', options: ['Mengetik ulang semua data', 'Klik sel total lalu tekan F2 untuk melihat bingkai range', 'Mengganti font', 'Menghapus baris 51 sampai 60'], answer: 1, explain: 'F2 memperlihatkan range yang dirujuk. Bingkai yang berhenti di baris 50 langsung terlihat.' },
        { q: '=E2-SUM(B2:D2) menghasilkan 0. Artinya…', options: ['Total di E2 cocok dengan jumlah Jan sampai Mar', 'Rumusnya error', 'Semua datanya nol', 'Ada baris yang tersembunyi'], answer: 0, explain: 'Selisih 0 berarti kedua cara menghitung memberi angka yang sama. Angka lain menunjukkan besar kesalahannya.' },
      ],
    },
    /* ========================== MENENGAH ========================== */
    {
      id: 'logika-if',
      level: 'menengah',
      title: 'Logika: IF, AND, OR, dan IFS',
      summary: 'Membuat Excel bisa memilih jawaban sendiri: target tercapai atau belum, dapat bonus atau tidak.',
      minutes: 20,
      goals: ['Menulis rumus IF dengan syarat dan dua jawaban', 'Menggabungkan beberapa syarat dengan AND dan OR', 'Memberi banyak tingkatan (A, B, C, D) dengan IFS'],
      body: `
<p>Setiap hari kamu membuat keputusan seperti ini: "Kalau hujan, bawa payung. Kalau tidak, tidak usah." <code>IF</code> adalah cara menuliskan kalimat itu di Excel.</p>
<p>Contohnya di kantor: kalau skor KPI-nya 75 ke atas tulis "Tercapai", kalau tidak tulis "Belum". Ratusan karyawan selesai dalam satu tarikan rumus.</p>

<h2>Cara membaca IF</h2>
<pre class="syntax"><code>=IF(B2&gt;=75, "Tercapai", "Belum")</code></pre>
<p>Isinya tiga bagian, dipisahkan koma:</p>
<ol>
<li><strong>Syaratnya:</strong> <code>B2&gt;=75</code>. Apakah skornya 75 atau lebih?</li>
<li><strong>Jawaban kalau ya:</strong> <code>"Tercapai"</code></li>
<li><strong>Jawaban kalau tidak:</strong> <code>"Belum"</code></li>
</ol>
<figure class="fig" data-fig="if-flow"></figure>
<div data-demo="0"></div>
<p>Tulisan di dalam rumus harus diapit tanda kutip. Kalau lupa, muncul pesan <code>#NAME?</code>. Angka tidak perlu kutip.</p>
<p>Jawabannya juga boleh berupa hitungan. Misalnya bonus 5% hanya untuk yang penjualannya minimal 10 juta:</p>
<div data-demo="1"></div>

<h2>Dua syarat sekaligus: AND dan OR</h2>
<p>Kadang syaratnya lebih dari satu. Ada dua kemungkinan:</p>
<ul>
<li><code>AND</code>: <strong>semua</strong> syarat harus terpenuhi. "Tes tulis <em>dan</em> tes praktik kandidat minimal 75."</li>
<li><code>OR</code>: <strong>salah satu</strong> saja cukup. "Member <em>atau</em> belanja minimal 500 ribu."</li>
</ul>
<p>Keduanya ditulis di bagian syarat, yaitu bagian pertama IF. Ini contoh AND:</p>
<div data-demo="2"></div>
<p>Dan ini contoh OR:</p>
<div data-demo="3"></div>

<h2>Lebih dari dua hasil</h2>
<p>Bagaimana kalau jawabannya banyak, seperti kategori kinerja A, B, dan C? Pakai <code>IFS</code>. Tulis syarat dan jawabannya berpasangan:</p>
<div data-demo="4"></div>
<p>Excel memeriksa dari kiri dan <strong>berhenti di syarat pertama yang benar</strong>. Misalnya untuk skor 78:</p>
<ol class="trace" aria-label="Cara IFS menilai angka 78">
<li><code>78&gt;=85</code><span>Tidak, lanjut</span></li>
<li><code>78&gt;=70</code><span>Ya, berhenti di sini</span></li>
<li><code>"B"</code><span>Hasil</span></li>
</ol>
<p>Karena itu, mulailah dari batas yang paling tinggi. <code>TRUE</code> di akhir artinya "selain itu semua". Kalau lupa menulisnya, angka yang tidak cocok dengan syarat mana pun menampilkan <code>#N/A</code>.</p>
<p>Excel 2016 ke bawah belum punya IFS. Gantinya, tulis IF di dalam IF: <code>=IF(B2&gt;=85,"A",IF(B2&gt;=70,"B","C"))</code>.</p>
<aside class="note"><p class="note-label">Simpan batasnya di sel</p><p>Target KPI bisa berubah tahun depan. Tulis angka 75 di satu sel, misalnya <code>H1</code>, lalu pakai <code>$H$1</code> di rumus. Nanti cukup ganti satu sel.</p></aside>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li><code>=IF(syarat, jawaban kalau ya, jawaban kalau tidak)</code>.</li>
<li>AND: semua harus benar. OR: cukup salah satu.</li>
<li>IFS: mulai dari batas tertinggi, tutup dengan <code>TRUE</code>.</li>
</ul></div>
`,
      exercises: (function () {
        const base = () => table(['Nama', 'Skor', 'Hadir', 'Status', 'Kategori', 'Bonus'], [
          ['Rina', 82, 0.95], ['Dimas', 68, 0.9], ['Sari', 91, 0.7], ['Bayu', 75, 0.85], ['Lala', 55, 1], ['Tono', 79, 0.78],
        ], [null, null, PCT]);
        const common = { size: [9, 7], widths: [64, 52, 56, 88, 56, 88] };
        return [
          Object.assign({ title: 'Target tercapai atau belum', prompt: 'Di <code>D2</code>, tampilkan <code>"Tercapai"</code> jika skor minimal 75, selain itu <code>"Belum"</code>. Diuji sampai <code>D7</code>.', data: base(), answer: 'D2', fill: 'D7', requires: ['IF'], solution: '=IF(B2>=75,"Tercapai","Belum")', hint: 'Minimal 75 berarti lebih besar atau sama dengan: >=', explain: 'Bayu dengan skor tepat 75 tetap tercapai karena memakai <code>&gt;=</code>, bukan <code>&gt;</code>.' }, common),
          Object.assign({ title: 'Kategori kinerja', prompt: 'Di <code>E2</code>, beri kategori: A jika ≥ 85, B jika ≥ 75, C jika ≥ 60, selain itu D. Boleh memakai IFS atau IF bertingkat. Diuji sampai <code>E7</code>.', data: base(), answer: 'E2', fill: 'E7', solution: '=IFS(B2>=85,"A",B2>=75,"B",B2>=60,"C",TRUE,"D")', hint: 'Mulai dari batas tertinggi. Akhiri IFS dengan TRUE,"D".', explain: 'Urutan penting: kalau kondisi ≥ 60 diperiksa lebih dulu, skor 91 akan mendapat C.' }, common),
          Object.assign({ title: 'Syarat ganda', prompt: 'Bonus diberikan jika skor ≥ 75 <strong>dan</strong> kehadiran ≥ 80%. Di <code>F2</code>, tampilkan <code>"Ya"</code> atau <code>"Tidak"</code>. Diuji sampai <code>F7</code>.', data: base(), answer: 'F2', fill: 'F7', requires: ['IF', 'AND'], solution: '=IF(AND(B2>=75,C2>=0.8),"Ya","Tidak")', hint: 'Masukkan AND(…) sebagai kondisi IF. 80% bisa ditulis 0.8 atau 80%.', explain: 'Sari punya skor tertinggi, tapi kehadirannya 70%, jadi AND bernilai FALSE.' }, common),
        ];
      })(),
      quiz: [
        { q: 'B2 berisi 70. Apa hasil =IF(B2>=75,"Tercapai","Belum")?', options: ['"Tercapai"', '"Belum"', '70', 'TRUE'], answer: 1, explain: '70 tidak lebih dari atau sama dengan 75, jadi syaratnya salah dan IF mengambil hasil jika salah: "Belum".' },
        { q: 'Kondisi mana yang benar jika A1 = 5?', options: ['AND(A1>3, A1>10)', 'OR(A1>10, A1<3)', 'AND(A1>=5, A1<10)', 'NOT(A1=5)'], answer: 2, explain: '5 >= 5 benar dan 5 < 10 benar, jadi AND bernilai TRUE.' },
        { q: 'Rumus =IF(B2>=75,Tercapai,"Belum") menghasilkan error. Penyebabnya?', options: ['IF tidak menerima teks', 'Tercapai tidak diapit tanda kutip', 'Harus memakai titik koma', 'Kondisinya terbalik'], answer: 1, explain: 'Teks harus diapit tanda kutip ganda. Tanpa kutip, Excel mencari nama "Tercapai" dan memberi #NAME?.' },
      ],
    },
    {
      id: 'fungsi-kondisional',
      level: 'menengah',
      title: 'COUNTIF, SUMIF, dan saudara-saudaranya',
      summary: 'Menghitung dan menjumlahkan data tertentu saja, misalnya hanya penjualan di Jakarta.',
      minutes: 22,
      goals: ['Menghitung banyaknya data dengan COUNTIF', 'Menjumlahkan data yang memenuhi syarat dengan SUMIF dan SUMIFS', 'Mengambil syarat dari sel lain'],
      body: `
<p>"Berapa kali toko Jakarta bertransaksi? Totalnya berapa?" Kamu bisa menyaring lalu menjumlahkannya sendiri. Tapi kalau kotanya ada sepuluh, capek juga.</p>
<p>Fungsi di pelajaran ini menjawabnya dengan satu rumus. Intinya: "hitung, tapi hanya yang memenuhi syarat".</p>

<h2>COUNTIF dan SUMIF: satu syarat</h2>
<p><code>COUNTIF</code> menghitung <strong>ada berapa</strong> baris yang cocok. Cukup beri tahu dua hal: lihat di kolom mana, dan cari apa.</p>
<div data-demo="0"></div>
<p><code>SUMIF</code> <strong>menjumlahkan</strong> angka dari baris yang cocok. Tambahkan satu hal lagi: kolom mana yang dijumlahkan.</p>
<figure class="fig" data-fig="sumif"></figure>
<div data-demo="1"></div>

<h2>SUMIFS dan COUNTIFS: beberapa syarat</h2>
<p>Syaratnya dua, misalnya Jakarta <em>dan</em> Kopi? Pakai versi yang berakhiran S. Huruf S berarti syaratnya boleh banyak.</p>
<div data-demo="2"></div>
<p>Cara membacanya per potong:</p>
<ol class="trace" aria-label="Cara membaca SUMIFS">
<li><code>C2:C5</code><span>Kolom yang dijumlahkan</span></li>
<li><code>A2:A5, "Jakarta"</code><span>Syarat 1: kotanya Jakarta</span></li>
<li><code>B2:B5, "Kopi"</code><span>Syarat 2: produknya Kopi</span></li>
</ol>
<p>Sebuah baris hanya dijumlahkan kalau memenuhi <strong>semua</strong> syarat. Pastikan semua kolom dimulai dan berakhir di baris yang sama. Di sini sama-sama baris 2 sampai 5.</p>
<p>Dengan cara yang sama, kamu bisa menghitung data di antara dua angka:</p>
<div data-demo="3"></div>
<aside class="note note--warn"><p class="note-label">Awas, urutannya beda</p><p>Di <code>SUMIF</code>, kolom yang dijumlahkan ada di <strong>belakang</strong>. Di <code>SUMIFS</code>, ada di <strong>depan</strong>. Supaya tidak bingung, pakai saja SUMIFS terus, walaupun syaratnya hanya satu.</p></aside>

<h2>Menulis syarat</h2>
<div class="table-wrap"><table class="data">
<thead><tr><th>Ditulis</th><th>Artinya</th></tr></thead>
<tbody>
<tr><td><code>"Jakarta"</code></td><td>Sama dengan Jakarta. Huruf besar atau kecil sama saja.</td></tr>
<tr><td><code>"&lt;&gt;Jakarta"</code></td><td>Selain Jakarta</td></tr>
<tr><td><code>"&gt;1000000"</code></td><td>Lebih dari satu juta</td></tr>
<tr><td><code>"Ko*"</code></td><td>Diawali "Ko", misalnya Kopi dan Korma. Tanda * berarti "apa saja".</td></tr>
<tr><td><code>"&lt;&gt;"</code></td><td>Yang tidak kosong</td></tr>
</tbody></table></div>
<p>Kalau batasnya ada di sel lain, tanda pembandingnya tetap di dalam kutip, lalu disambung ke selnya dengan <code>&amp;</code>:</p>
<div data-demo="4"></div>
<p>Jangan tulis <code>"&gt;=E1"</code> dengan E1 di dalam kutip. Excel akan mengira kamu mencari tulisan "E1".</p>

<h2>Keluarga lainnya</h2>
<p>Setelah paham SUMIFS, tiga fungsi ini langsung bisa kamu pakai karena cara menulisnya sama:</p>
<ul>
<li><code>AVERAGEIFS</code>: rata-ratanya.</li>
<li><code>MAXIFS</code>: yang terbesar.</li>
<li><code>MINIFS</code>: yang terkecil.</li>
</ul>
<div data-demo="5"></div>
<p>MAXIFS dan MINIFS ada di Excel 2019 ke atas.</p>
<p>Bagaimana kalau syaratnya "Jakarta <em>atau</em> Bandung"? Jumlahkan saja dua SUMIFS, satu untuk Jakarta dan satu untuk Bandung.</p>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>COUNTIF = ada berapa. SUMIF = jumlahnya berapa.</li>
<li>SUMIFS: kolom yang dijumlahkan ditulis paling depan.</li>
<li>Syarat dari sel: <code>"&gt;="&amp;E1</code>.</li>
</ul></div>
`,
      exercises: (function () {
        const base = () => putAll(salesTable(), [
          ['G2', H('Transaksi Jakarta')], ['G3', H('Kopi di Bandung')], ['G4', H('Batas')], ['H4', { v: 1000000, f: RP }],
          ['G5', H('Di atas batas')], ['G6', H('Rata-rata unit teh')],
        ]);
        const common = { size: [13, 9], widths: SALES_WIDTHS.concat([136, 96]) };
        return [
          Object.assign({ title: 'Hitung transaksi per kota', prompt: 'Di <code>H2</code>, hitung jumlah transaksi di Jakarta.', data: base(), answer: 'H2', requires: ['COUNTIF'], solution: '=COUNTIF(B2:B11,"Jakarta")', hint: 'Range-nya kolom Kota, syaratnya "Jakarta".', explain: 'COUNTIF menghitung baris yang kolom Kota-nya berisi Jakarta.' }, common),
          Object.assign({ title: 'Dua syarat', prompt: 'Di <code>H3</code>, jumlahkan penjualan <strong>Kopi</strong> di <strong>Bandung</strong>.', data: base(), answer: 'H3', answerFormat: RP, requires: ['SUMIFS'], solution: '=SUMIFS(E2:E11,B2:B11,"Bandung",C2:C11,"Kopi")', hint: 'SUMIFS(range_dijumlah, range_kota, "Bandung", range_produk, "Kopi")', explain: 'Hanya baris yang memenuhi kedua syarat yang dijumlahkan.' }, common),
          Object.assign({ title: 'Syarat dari sel lain', prompt: 'Batas penjualan ada di <code>H4</code>. Di <code>H5</code>, hitung berapa transaksi yang penjualannya <strong>lebih dari</strong> batas itu. Rujuk sel H4, jangan ketik angkanya.', data: base(), answer: 'H5', requires: ['COUNTIF'], solution: '=COUNTIF(E2:E11,">"&H4)', hint: 'Gabungkan operator dan referensi: ">"&H4', explain: 'Ubah angka di H4, dan hasilnya ikut berubah. Coba di Lab.' }, common),
          Object.assign({ title: 'Rata-rata bersyarat', prompt: 'Di <code>H6</code>, hitung rata-rata <strong>unit</strong> untuk produk Teh.', data: base(), answer: 'H6', requires: ['AVERAGEIF'], solution: '=AVERAGEIF(C2:C11,"Teh",D2:D11)', hint: 'AVERAGEIF(range_syarat, syarat, range_dirata)', explain: 'Boleh juga memakai AVERAGEIFS(D2:D11,C2:C11,"Teh"). Latihan ini meminta AVERAGEIF.' }, common),
        ];
      })(),
      quiz: [
        { q: 'Kamu ingin syarat "lebih dari angka di sel F1". Cara menulisnya di COUNTIF adalah…', options: ['">F1"', '">"&F1', '>F1', '"F1>"'], answer: 1, explain: 'Tanda > ditulis dalam kutip, lalu disambung ke F1 dengan &. Kalau ditulis ">F1", Excel mencari teks "F1".' },
        { q: 'Pada =SUMIFS(E2:E11, B2:B11, "Bandung"), bagian E2:E11 adalah…', options: ['Kolom yang diperiksa syaratnya', 'Syaratnya', 'Kolom yang dijumlah', 'Banyaknya syarat'], answer: 2, explain: 'Di SUMIFS, kolom yang dijumlah ditulis paling depan. Setelah itu baru pasangan kolom syarat dan syaratnya.' },
        { q: 'Syarat "*kopi*" cocok dengan teks mana?', options: ['Hanya "kopi"', 'Teks yang mengandung "kopi" di mana saja', 'Teks yang diawali "kopi"', 'Teks yang persis 4 huruf'], answer: 1, explain: 'Tanda * di kedua sisi berarti boleh ada karakter apa pun sebelum dan sesudah "kopi".' },
      ],
    },
    {
      id: 'fungsi-teks',
      level: 'menengah',
      title: 'Mengolah teks',
      summary: 'Merapikan nama yang berantakan, memotong kode, dan menyambung tulisan secara otomatis.',
      minutes: 22,
      goals: ['Merapikan spasi dan huruf besar-kecil', 'Mengambil sebagian tulisan dengan LEFT, RIGHT, dan MID', 'Menyambung tulisan dengan & dan TEXTJOIN'],
      body: `
<p>Data yang diketik orang jarang rapi. Ada "SITI rahma", ada "budi  santoso" dengan spasi dobel. Kalau hanya 5 baris, perbaiki manual saja. Kalau 500 baris, serahkan ke rumus.</p>

<h2>Merapikan</h2>
<div data-demo="0"></div>
<p>Rumus tadi memakai dua fungsi sekaligus, satu di dalam yang lain. Excel mengerjakan bagian <strong>paling dalam</strong> dulu:</p>
<ol class="trace" aria-label="Cara Excel menghitung PROPER(TRIM(A2))">
<li><code>A2</code><span>"  budi   santoso "</span></li>
<li><code>TRIM(…)</code><span>Spasi berlebih dibuang: "budi santoso"</span></li>
<li><code>PROPER(…)</code><span>Huruf awal dibesarkan: "Budi Santoso"</span></li>
</ol>
<p>Teman-temannya:</p>
<ul>
<li><code>UPPER</code>: semua huruf besar. "jkt" menjadi "JKT".</li>
<li><code>LOWER</code>: semua huruf kecil. Cocok untuk email.</li>
<li><code>SUBSTITUTE</code>: mengganti satu tulisan dengan tulisan lain. Kalau penggantinya kosong (<code>""</code>), artinya dihapus.</li>
</ul>
<div data-demo="1"></div>

<h2>Memotong teks</h2>
<p>Kode <code>JKT-0142-KP</code> berisi tiga informasi: kota, nomor, dan jenis barang. Bayangkan kamu punya gunting. Kamu bisa memotong dari kiri, dari kanan, atau dari tengah.</p>
<figure class="fig" data-fig="text-slice"></figure>
<p><code>LEFT</code> mengambil beberapa huruf dari kiri. <code>RIGHT</code> sama, tapi dari kanan.</p>
<div data-demo="2"></div>
<p><code>MID</code> mengambil dari tengah. Beri tahu dua hal: mulai dari huruf ke berapa, dan ambil berapa huruf.</p>
<div data-demo="3"></div>
<aside class="note note--warn"><p class="note-label">Hasilnya tulisan, bukan angka</p><p>"0142" hasil potongan tadi adalah teks. Kalau mau dihitung, ubah dulu dengan <code>=VALUE(MID(A2,5,4))</code>.</p></aside>
<p>Lalu bagaimana kalau panjangnya berbeda-beda? Nama depan "Budi" 4 huruf, "Rahmawati" 9 huruf. Caranya, cari dulu letak spasinya dengan <code>FIND</code>, lalu ambil semua huruf sebelum spasi:</p>
<div data-demo="4"></div>
<p>Ada <code>-1</code> di situ supaya spasinya tidak ikut terambil. Di Microsoft 365 ada cara yang lebih singkat: <code>=TEXTBEFORE(A2," ")</code>.</p>

<h2>Menyambung teks</h2>
<p>Kebalikan dari memotong. Pakai tanda <code>&amp;</code> sebagai lem:</p>
<div data-demo="5"></div>
<p>Kalau yang disambung banyak sel, <code>TEXTJOIN</code> lebih praktis. Kamu cukup menyebut pemisahnya sekali:</p>
<div data-demo="6"></div>
<p>Satu hal yang sering mengagetkan: angka yang disambung ke tulisan kehilangan titik ribuannya. <code>="Total: "&amp;1250000</code> tampil "Total: 1250000". Pakai <code>TEXT</code> untuk merapikannya: <code>="Total: "&amp;TEXT(1250000,"#,##0")</code>.</p>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li><code>TRIM</code> membuang spasi berlebih, <code>PROPER</code> merapikan huruf.</li>
<li><code>LEFT</code>, <code>MID</code>, <code>RIGHT</code> memotong dari kiri, tengah, kanan.</li>
<li><code>&amp;</code> menyambung tulisan.</li>
</ul></div>
`,
      exercises: (function () {
        const base = () => table(['Nama mentah', 'Email', 'SKU', 'Nama rapi', 'Username', 'Kota', 'Nomor'], [
          ['  budi   santoso ', 'budi.santoso@contoh.id', 'JKT-0142-KP'],
          ['SITI rahma', 'siti.r@contoh.id', 'BDG-0087-TH'],
          ['ahmad  fauzi', 'a.fauzi@contoh.id', 'SBY-0210-CK'],
          ['dewi LESTARI  ', 'dewi@contoh.id', 'JKT-0033-KP'],
        ]);
        const common = { size: [7, 8], widths: [124, 168, 100, 112, 104, 52, 60] };
        return [
          Object.assign({ title: 'Merapikan nama', prompt: 'Di <code>D2</code>, bersihkan spasi berlebih lalu jadikan huruf awal setiap kata kapital. Diuji sampai <code>D5</code>.', data: base(), answer: 'D2', fill: 'D5', requires: ['TRIM', 'PROPER'], solution: '=PROPER(TRIM(A2))', hint: 'Tumpuk dua fungsi: PROPER(TRIM(…))', explain: 'TRIM dikerjakan lebih dulu karena berada di dalam, lalu hasilnya diberikan ke PROPER.' }, common),
          Object.assign({ title: 'Username dari email', prompt: 'Di <code>E2</code>, ambil teks sebelum tanda <code>@</code>. Panjang username berbeda-beda, jadi cari posisi @ terlebih dahulu. Diuji sampai <code>E5</code>.', data: base(), answer: 'E2', fill: 'E5', solution: '=LEFT(B2,FIND("@",B2)-1)', hint: 'FIND("@",B2) memberi posisi @. Ambil karakter sebanyak posisi itu dikurangi 1.', explain: 'Kamu juga bisa memakai <code>TEXTBEFORE(B2,"@")</code> di Microsoft 365.' }, common),
          Object.assign({ title: 'Kode kota', prompt: 'Tiga huruf pertama SKU adalah kode kota. Tampilkan di <code>F2</code>, diuji sampai <code>F5</code>.', data: base(), answer: 'F2', fill: 'F5', solution: '=LEFT(C2,3)', hint: 'LEFT(teks, 3)', explain: 'Untuk pola dengan panjang tetap, LEFT, RIGHT, dan MID sudah cukup.' }, common),
          Object.assign({ title: 'Nomor urut', prompt: 'Nomor urut adalah 4 karakter mulai posisi ke-5 SKU. Tampilkan di <code>G2</code>, diuji sampai <code>G5</code>.', data: base(), answer: 'G2', fill: 'G5', requires: ['MID'], solution: '=MID(C2,5,4)', hint: 'MID(teks, posisi_awal, jumlah)', explain: 'Hasilnya teks "0142". Angka nol di depan tetap terjaga.' }, common),
        ];
      })(),
      quiz: [
        { q: 'Apa hasil =LEN(TRIM("  data  analis  "))?', options: ['16', '12', '11', '10'], answer: 2, explain: 'TRIM menyisakan "data analis": 10 huruf dan 1 spasi, jadi panjangnya 11.' },
        { q: 'B2 berisi rina@contoh.id. Rumus mana yang menghasilkan rina?', options: ['=LEFT(B2, FIND("@", B2) - 1)', '=LEFT(B2, FIND("@", B2))', '=RIGHT(B2, 4)', '=MID(B2, 5, 4)'], answer: 0, explain: 'FIND menemukan @ di posisi 5. LEFT mengambil 5 − 1 = 4 huruf dari kiri. Tanpa − 1, tanda @ ikut terambil.' },
        { q: '=MID("JKT-0142-KP", 5, 4) menghasilkan "0142" berupa teks. Supaya bisa dijumlah, rumusnya dibungkus dengan…', options: ['TRIM', 'VALUE', 'TEXT', 'LEN'], answer: 1, explain: 'VALUE mengubah teks berisi angka menjadi angka sungguhan.' },
      ],
    },
    {
      id: 'membersihkan-data',
      level: 'menengah',
      title: 'Membersihkan data mentah',
      summary: 'Menemukan dan memperbaiki data yang bermasalah: angka jadi teks, tanggal kacau, data ganda, dan sel kosong.',
      minutes: 22,
      goals: ['Mengecek data sebelum mengolahnya', 'Mengubah tulisan seperti "Rp 125.000" menjadi angka', 'Menandai data ganda tanpa buru-buru menghapus'],
      body: `
<p>Ibarat memasak, sayurnya harus dicuci dulu. Data dari aplikasi lain atau formulir online juga begitu, hampir selalu ada yang perlu dibersihkan sebelum dipakai.</p>
<p>Untungnya masalahnya itu-itu saja, jadi cara memperbaikinya bisa kamu pakai berulang kali.</p>

<h2>Periksa dulu sebelum mengubah</h2>
<p>Jangan langsung membetulkan. Cari tahu dulu apa yang salah, dengan rumus pendek ini:</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Yang ingin kamu tahu</th><th>Rumusnya</th></tr></thead>
<tbody>
<tr><td>Ada berapa sel kosong?</td><td><code>=COUNTBLANK(D2:D500)</code></td></tr>
<tr><td>Ada berapa yang benar-benar angka?</td><td><code>=COUNT(D2:D500)</code></td></tr>
<tr><td>Ada berapa yang terisi?</td><td><code>=COUNTA(D2:D500)</code></td></tr>
<tr><td>Ada ejaan yang beda-beda?</td><td><code>=UNIQUE(C2:C500)</code></td></tr>
</tbody></table></div>
<p>Kalau yang terisi ada 499 tapi yang berupa angka hanya 480, berarti ada 19 "angka" yang sebenarnya tulisan. Excel tidak ikut menjumlahkannya.</p>

<h2>Angka yang tersimpan sebagai teks</h2>
<p>Harga yang ditulis <code>Rp 125.000</code> sering dianggap tulisan oleh Excel. Kita buang dulu "Rp" dan titiknya, lalu ubah menjadi angka:</p>
<ol class="trace" aria-label="Mengubah Rp 125.000 menjadi angka">
<li><code>SUBSTITUTE(B2,"Rp ","")</code><span>Buang "Rp": sisa "125.000"</span></li>
<li><code>SUBSTITUTE(…,".","")</code><span>Buang titik: sisa "125000"</span></li>
<li><code>VALUE(…)</code><span>Jadikan angka: 125000</span></li>
</ol>
<div data-demo="0"></div>
<aside class="note note--warn"><p class="note-label">Titik dan koma</p><p>Di Indonesia, 1.250 berarti seribu dua ratus lima puluh. Di banyak aplikasi luar negeri, 1.250 berarti satu koma dua lima. Setelah mengubah data, cocokkan beberapa baris dengan angka aslinya.</p></aside>

<h2>Tanggal yang tidak terbaca</h2>
<p>05/03/2026 itu 5 Maret atau 3 Mei? Tergantung pengaturan komputernya. Supaya tidak menebak, ambil tahun, bulan, dan harinya satu per satu, lalu susun ulang dengan <code>DATE</code>:</p>
<div data-demo="1"></div>
<p>Urutan di dalam <code>DATE</code> selalu tahun, bulan, hari. Hasilnya tanggal sungguhan yang bisa diurutkan dan dihitung.</p>

<h2>Data ganda</h2>
<p>Ada dua baris yang sama persis. Hapus salah satu? Jangan dulu. Bisa jadi pelanggannya memang membeli dua kali. Tandai dulu, lalu periksa:</p>
<div data-demo="2"></div>
<p>Rumusnya menghitung berapa kali nomor itu muncul. Kalau lebih dari sekali, beri tanda "Ganda". Setelah kamu yakin, hapus lewat <em>Data → Remove Duplicates</em>.</p>

<h2>Sel kosong</h2>
<p>Kosong bisa punya arti berbeda. Kolom Diskon yang kosong mungkin berarti tidak ada diskon. Kolom Kota yang kosong berarti datanya belum diketahui. Jadi jangan langsung diisi 0 semua.</p>
<ul>
<li>Kalau artinya memang nol: <code>=IF(D2="", 0, D2)</code></li>
<li>Kalau belum diketahui: <code>=IF(C2="", "Tidak diketahui", C2)</code></li>
<li>Kalau ragu: biarkan kosong, dan sebutkan di laporan ada berapa baris yang tidak lengkap.</li>
</ul>
<aside class="note"><p class="note-label">Simpan data aslinya</p><p>Bersihkan di kolom atau sheet baru. Kalau ada yang salah, kamu masih punya data aslinya.</p></aside>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Periksa dulu, baru perbaiki.</li>
<li>Bandingkan <code>COUNT</code> dan <code>COUNTA</code> untuk menemukan angka palsu.</li>
<li>Data ganda: tandai, periksa, baru hapus.</li>
</ul></div>
`,
      exercises: (function () {
        return [
          { title: 'Harga teks menjadi angka', prompt: 'Kolom B berisi harga dari hasil ekspor, misalnya "Rp 125.000". Di <code>C2</code>, ubah menjadi angka. Diuji sampai <code>C7</code>.', data: table(['Produk', 'Harga (teks)', 'Harga'], [['Kemeja', 'Rp 125.000'], ['Celana', 'Rp 189.500'], ['Kaos', 'Rp 79.000'], ['Jaket', 'Rp 349.000'], ['Topi', 'Rp 45.000'], ['Sabuk', 'Rp 1.250.000']]), size: [9, 5], widths: [72, 104, 96], answer: 'C2', fill: 'C7', answerFormat: RP, requires: ['VALUE', 'SUBSTITUTE'], solution: '=VALUE(SUBSTITUTE(SUBSTITUTE(B2,"Rp ",""),".",""))', hint: 'Buang "Rp " dan semua titik dengan dua SUBSTITUTE, lalu bungkus dengan VALUE.', explain: 'Sabuk Rp 1.250.000 punya dua titik. SUBSTITUTE mengganti semuanya sekaligus.' },
          { title: 'Tanggal teks menjadi tanggal', prompt: 'Kolom B berisi tanggal dalam bentuk teks hari/bulan/tahun. Di <code>C2</code>, ubah menjadi tanggal sungguhan. Diuji sampai <code>C6</code>.', data: table(['ID', 'Tanggal (teks)', 'Tanggal'], [['F-01', '05/03/2026'], ['F-02', '28/02/2026'], ['F-03', '11/12/2025'], ['F-04', '01/04/2026'], ['F-05', '30/01/2026']]), size: [8, 5], widths: [56, 104, 96], answer: 'C2', fill: 'C6', answerFormat: DT, requires: ['DATE'], solution: '=DATE(RIGHT(B2,4),MID(B2,4,2),LEFT(B2,2))', hint: 'DATE(tahun, bulan, hari). Tahun = RIGHT(B2,4), bulan = MID(B2,4,2), hari = LEFT(B2,2).', explain: 'Tanggal 28/02 tidak mungkin dibaca sebagai bulan ke-28, jadi data seperti ini sering membuat Excel gagal mengenali tanggal.' },
          { title: 'Tandai data ganda', prompt: 'Di <code>D2</code>, tulis "Ganda" jika No Pesanan muncul lebih dari sekali di kolom A, selain itu "Unik". Diuji sampai <code>D9</code>.', data: table(['No Pesanan', 'Pelanggan', 'Total', 'Cek'], [['ORD-1041', 'Rina', 215000], ['ORD-1042', 'Dimas', 98000], ['ORD-1043', 'Sari', 145000], ['ORD-1042', 'Dimas', 98000], ['ORD-1044', 'Bayu', 310000], ['ORD-1045', 'Lala', 76000], ['ORD-1041', 'Rina', 215000], ['ORD-1046', 'Tono', 120000]], [null, null, RP]), size: [11, 6], widths: [88, 72, 80, 64], answer: 'D2', fill: 'D9', requires: ['COUNTIF'], solution: '=IF(COUNTIF($A$2:$A$9,A2)>1,"Ganda","Unik")', hint: 'COUNTIF menghitung berapa kali A2 muncul di seluruh kolom A. Kunci range-nya.', explain: 'Empat baris tertandai Ganda: dua pasang pesanan yang tercatat dua kali.' },
        ];
      })(),
      quiz: [
        { q: 'COUNTA(D2:D100) = 99, tetapi COUNT(D2:D100) = 93. Artinya…', options: ['Ada 6 sel kosong', 'Ada 6 sel berisi teks, mungkin angka yang tersimpan sebagai teks', 'Ada 6 data ganda', 'Rumusnya salah'], answer: 1, explain: 'COUNTA menghitung semua sel terisi, COUNT hanya angka. Selisihnya adalah sel berisi teks.' },
        { q: 'Kamu ingin menandai kemunculan kedua dan seterusnya saja. Rumus di baris 2 yang tepat?', options: ['=COUNTIF($A$2:$A$500,A2)', '=COUNTIF($A$2:A2,A2)', '=COUNTIF(A2,A2)', '=COUNTA($A$2:A2)'], answer: 1, explain: 'Range yang tumbuh $A$2:A2 hanya menghitung sampai baris itu, jadi kemunculan pertama selalu bernilai 1.' },
        { q: 'Kolom "Kota" punya 40 sel kosong. Tindakan yang paling tepat?', options: ['Isi dengan 0', 'Hapus semua barisnya', 'Beri label seperti "Tidak diketahui" dan sebutkan jumlahnya di laporan', 'Isi dengan kota yang paling sering muncul tanpa catatan'], answer: 2, explain: 'Kategori kosong bukan angka 0. Menghapus baris bisa membuang data penjualan yang sah.' },
      ],
    },
    {
      id: 'tanggal-waktu',
      level: 'menengah',
      title: 'Bekerja dengan tanggal',
      summary: 'Menghitung umur, lama kerja, jatuh tempo, dan jumlah hari kerja tanpa melihat kalender.',
      minutes: 20,
      goals: ['Menyusun dan memecah tanggal', 'Menghitung selisih hari, umur, dan hari kerja', 'Mencari akhir bulan dan jatuh tempo'],
      body: `
<p>Berapa hari lagi proyek selesai? Berapa umur karyawan ini? Semuanya bisa dihitung Excel, karena bagi Excel tanggal adalah angka. Angka 1 berarti 1 Januari 1900, angka 2 berarti 2 Januari 1900, dan terus bertambah satu setiap hari.</p>
<figure class="fig" data-fig="date-serial"></figure>
<p>Kamu tidak perlu hafal angkanya. Cukup ingat bahwa tanggal bisa ditambah dan dikurangi.</p>

<h2>Membuat dan memecah tanggal</h2>
<p>Kadang tahun, bulan, dan harinya ada di kolom terpisah. Gabungkan dengan <code>DATE</code>:</p>
<div data-demo="0"></div>
<p>Sebaliknya, kamu juga bisa mengambil satu bagiannya saja. Berguna untuk membuat laporan per bulan:</p>
<div data-demo="1"></div>
<ul>
<li><code>YEAR</code> mengambil tahun, <code>MONTH</code> bulan, <code>DAY</code> tanggalnya.</li>
<li><code>=WEEKDAY(A2, 2)</code> memberi tahu hari ke berapa: 1 untuk Senin sampai 7 untuk Minggu.</li>
<li><code>=TODAY()</code> menampilkan tanggal hari ini, dan berubah sendiri setiap hari.</li>
</ul>

<h2>Menghitung selisih</h2>
<p>Mau tahu jaraknya berapa hari? Kurangkan saja:</p>
<div data-demo="2"></div>
<p>Untuk umur atau masa kerja, pakai <code>DATEDIF</code>. Huruf terakhirnya menentukan satuannya: <code>"Y"</code> untuk tahun, <code>"M"</code> untuk bulan.</p>
<div data-demo="3"></div>
<p><code>DATEDIF</code> tidak muncul di daftar saran saat kamu mengetik. Ketik saja sampai selesai, tetap jalan.</p>
<p>Kalau yang dihitung hanya hari kerja, Senin sampai Jumat, pakai <code>NETWORKDAYS</code>:</p>
<div data-demo="4"></div>
<aside class="note note--warn"><p class="note-label">Hati-hati dengan TODAY()</p><p>Hasilnya berubah setiap hari, jadi laporan yang dibuka minggu depan angkanya bisa beda. Untuk laporan, ketik tanggalnya di satu sel lalu pakai sel itu di rumus.</p></aside>

<h2>Akhir bulan dan jatuh tempo</h2>
<p>Akhir bulan ini tanggal 28, 30, atau 31? Biarkan <code>EOMONTH</code> yang menjawab:</p>
<div data-demo="5"></div>
<p>Angka di belakangnya menggeser bulan: <code>0</code> bulan ini, <code>1</code> bulan depan, <code>-1</code> bulan lalu.</p>
<p>Untuk cicilan atau kontrak yang jatuh tempo beberapa bulan lagi di tanggal yang sama, pakai <code>EDATE</code>:</p>
<div data-demo="6"></div>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Tanggal bisa dikurangi langsung: <code>=C2-B2</code>.</li>
<li>Umur: <code>=DATEDIF(lahir, sekarang, "Y")</code>.</li>
<li><code>EOMONTH</code> untuk akhir bulan, <code>EDATE</code> untuk beberapa bulan lagi.</li>
</ul></div>
`,
      exercises: (function () {
        const base = () => putAll(table(['Karyawan', 'Tgl lahir', 'Mulai', 'Akhir', 'Usia', 'Bln mulai', 'Hari kerja', 'Gajian 1'], [
          ['Arif', d('1990-05-14'), d('2024-02-05'), d('2024-08-30')],
          ['Bunga', d('1996-11-02'), d('2024-03-18'), d('2024-12-20')],
          ['Candra', d('1988-01-25'), d('2024-01-08'), d('2024-06-28')],
          ['Dinda', d('2000-07-09'), d('2024-07-01'), d('2025-01-31')],
        ], [null, DT, DT, DT]), [['J1', H('Tgl acuan')], ['K1', { v: d('2024-12-31'), f: DT }]]);
        const common = { size: [7, 11], widths: [72, 86, 86, 86, 48, 68, 76, 88, 16, 80, 86] };
        return [
          Object.assign({ title: 'Usia dalam tahun', prompt: 'Di <code>E2</code>, hitung usia dalam tahun penuh pada tanggal acuan di <code>K1</code>. Diuji sampai <code>E5</code>, jadi kunci rujukan ke K1.', data: base(), answer: 'E2', fill: 'E5', requires: ['DATEDIF'], solution: '=DATEDIF(B2,$K$1,"Y")', hint: 'DATEDIF(tgl_lahir, $K$1, "Y")', explain: 'Memakai sel acuan, bukan TODAY(), membuat hasilnya bisa diperiksa ulang kapan saja.' }, common),
          Object.assign({ title: 'Bulan mulai kerja', prompt: 'Di <code>F2</code>, ambil angka bulan dari tanggal mulai. Diuji sampai <code>F5</code>.', data: base(), answer: 'F2', fill: 'F5', requires: ['MONTH'], solution: '=MONTH(C2)', hint: 'MONTH(tanggal)', explain: 'Angka bulan berguna untuk mengelompokkan data per bulan dengan SUMIFS atau PivotTable.' }, common),
          Object.assign({ title: 'Hari kerja kontrak', prompt: 'Di <code>G2</code>, hitung jumlah hari kerja (Senin–Jumat) dari tanggal mulai sampai akhir. Diuji sampai <code>G5</code>.', data: base(), answer: 'G2', fill: 'G5', requires: ['NETWORKDAYS'], solution: '=NETWORKDAYS(C2,D2)', hint: 'NETWORKDAYS(mulai, akhir)', explain: 'Untuk mengecualikan libur nasional, tambahkan daftar tanggal libur sebagai bagian ketiga.' }, common),
          Object.assign({ title: 'Gajian pertama', prompt: 'Gaji dibayar setiap akhir bulan. Di <code>H2</code>, tentukan tanggal gajian pertama: akhir bulan dari tanggal mulai. Diuji sampai <code>H5</code>.', data: base(), answer: 'H2', fill: 'H5', answerFormat: DT, requires: ['EOMONTH'], solution: '=EOMONTH(C2,0)', hint: 'EOMONTH(tanggal, 0) memberi akhir bulan yang sama.', explain: 'EOMONTH menangani panjang bulan yang berbeda dan tahun kabisat secara otomatis.' }, common),
        ];
      })(),
      quiz: [
        { q: 'A1 berisi 10/01/2024 dan B1 berisi 25/01/2024. Apa hasil =B1-A1?', options: ['15', '16', '25/01/2024', '#VALUE!'], answer: 0, explain: 'Tanggal adalah angka, jadi selisihnya 15 hari.' },
        { q: 'Rumus untuk tanggal terakhir bulan lalu dari tanggal di A1 adalah…', options: ['=EOMONTH(A1,0)', '=EOMONTH(A1,-1)', '=EDATE(A1,-1)', '=MONTH(A1)-1'], answer: 1, explain: 'EOMONTH dengan −1 memberi akhir bulan sebelumnya.' },
        { q: 'Kenapa sebaiknya menyimpan tanggal acuan di sel daripada memakai TODAY() di setiap rumus?', options: ['TODAY() tidak akurat', 'Hasilnya tetap sama saat dibuka ulang dan mudah diubah di satu tempat', 'TODAY() tidak bisa dipakai di DATEDIF', 'Agar file lebih kecil'], answer: 1, explain: 'TODAY() dihitung ulang setiap kali file dibuka.' },
      ],
    },
    {
      id: 'jadwal-tenggat',
      level: 'menengah',
      title: 'Tenggat, SLA, dan umur piutang',
      summary: 'Menghitung kapan pekerjaan harus selesai, tagihan mana yang telat, dan telatnya berapa lama.',
      minutes: 18,
      goals: ['Menentukan tenggat berdasarkan hari kerja dengan WORKDAY', 'Menghitung keterlambatan tanpa angka minus', 'Mengelompokkan tagihan berdasarkan lama telatnya'],
      body: `
<p>"Selesai dalam 3 hari kerja" terdengar mudah. Tapi kalau pekerjaannya masuk hari Jumat, apalagi Senin libur, hitungannya jadi membingungkan.</p>
<p>Di pelajaran ini Excel yang menghitungnya. Kita juga akan membuat daftar tagihan yang telat, seperti yang dipakai di bagian keuangan.</p>

<h2>Tenggat berdasarkan hari kerja</h2>
<p><code>WORKDAY</code> menghitung maju beberapa hari kerja. Sabtu dan Minggu otomatis dilewati. Di contoh ini SLA berarti batas waktu yang dijanjikan:</p>
<div data-demo="0"></div>
<p>Ada tanggal merah? Tulis tanggal liburnya di beberapa sel, lalu masukkan sebagai bagian ketiga:</p>
<div data-demo="1"></div>
<p>Pilih rumus sesuai kebutuhanmu:</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Yang kamu cari</th><th>Rumusnya</th></tr></thead>
<tbody>
<tr><td>Tanggal setelah 3 hari kerja</td><td><code>=WORKDAY(B2, 3)</code></td></tr>
<tr><td>Ada berapa hari kerja di antara dua tanggal</td><td><code>=NETWORKDAYS(B2, C2)</code></td></tr>
<tr><td>Tanggal setelah 30 hari biasa</td><td><code>=B2 + 30</code></td></tr>
<tr><td>Akhir bulan depan</td><td><code>=EOMONTH(B2, 1)</code></td></tr>
</tbody></table></div>
<aside class="note"><p class="note-label">Simpan daftar libur di satu tempat</p><p>Tulis semua tanggal libur di satu sheet, lalu beri nama <code>Libur</code>. Rumusnya tinggal <code>=WORKDAY(B2, 3, Libur)</code>. Tahun depan cukup perbarui daftarnya.</p></aside>

<h2>Keterlambatan yang tidak negatif</h2>
<p>Lama telat = tanggal laporan dikurangi jatuh tempo. Masalahnya, tagihan yang <em>belum</em> jatuh tempo hasilnya minus. Padahal maksudnya cuma "belum telat".</p>
<p>Triknya pakai <code>MAX</code>. Fungsi ini memilih angka yang lebih besar antara 0 dan hasil hitungan, jadi yang minus berubah menjadi 0:</p>
<div data-demo="2"></div>
<p>Perhatikan bahwa tanggal laporannya diketik di sel, bukan memakai <code>TODAY()</code>. Dengan begitu, laporan akhir Maret tetap sama walaupun dibuka bulan depan.</p>

<h2>Laporan umur piutang</h2>
<p>Piutang adalah uang yang belum dibayar pelanggan. Bagian keuangan mengelompokkannya berdasarkan lama telat, supaya tahu siapa yang harus ditagih duluan. Kita pakai <code>IFS</code> yang sudah kamu pelajari:</p>
<div data-demo="3"></div>
<p>Contoh untuk satu tagihan:</p>
<ol class="trace" aria-label="Contoh perhitungan umur piutang">
<li><code>31/03/2026 − 10/02/2026</code><span>Tanggal laporan − jatuh tempo</span></li>
<li><code>49 hari</code><span>Lama telatnya</span></li>
<li><code>"31-60 hari"</code><span>Masuk kelompok ini</span></li>
</ol>
<p>Setelah semua tagihan punya kelompok, jumlahkan nilainya per kelompok dengan <code>SUMIF</code>. Kelompok yang telat lebih dari 60 hari biasanya paling dulu ditanyakan atasan.</p>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li><code>WORKDAY</code> memberi tanggal, <code>NETWORKDAYS</code> memberi jumlah hari.</li>
<li><code>MAX(0, …)</code> mengubah angka minus menjadi 0.</li>
<li>Tanggal laporan ditulis di sel, jangan pakai <code>TODAY()</code>.</li>
</ul></div>
`,
      exercises: (function () {
        const libur = [['F1', H('Libur kantor')], ['F2', { v: d('2026-04-03'), f: DT }], ['F3', { v: d('2026-04-06'), f: DT }]];
        return [
          { title: 'Tenggat SLA tiket', prompt: 'Setiap tiket harus selesai dalam jumlah hari kerja di kolom C. Di <code>D2</code>, hitung tanggal tenggatnya dengan memperhitungkan libur di <code>F2:F3</code>. Diuji sampai <code>D6</code>.', data: putAll(table(['Tiket', 'Masuk', 'SLA (hari)', 'Tenggat'], [['TK-301', d('2026-03-30'), 3], ['TK-302', d('2026-04-01'), 2], ['TK-303', d('2026-04-02'), 1], ['TK-304', d('2026-03-27'), 5], ['TK-305', d('2026-04-07'), 3]], [null, DT, null]), libur), size: [8, 7], widths: [64, 96, 72, 96, 24, 104], answer: 'D2', fill: 'D6', answerFormat: DT, requires: ['WORKDAY'], solution: '=WORKDAY(B2,C2,$F$2:$F$3)', hint: 'WORKDAY(tanggal masuk, SLA, daftar libur). Kunci range libur dengan $.', explain: 'TK-303 masuk Kamis 2 April dengan SLA 1 hari. Jumat 3 April libur, Sabtu dan Minggu dilewati, Senin 6 April juga libur, jadi tenggatnya Selasa 7 April.' },
          { title: 'Hari keterlambatan', prompt: 'Tanggal laporan ada di <code>H1</code>. Di <code>D2</code>, hitung berapa hari tagihan sudah lewat jatuh tempo. Tagihan yang belum jatuh tempo harus bernilai 0. Diuji sampai <code>D7</code>.', data: putAll(table(['Faktur', 'Nilai', 'Jatuh Tempo', 'Telat (hari)'], [['INV-501', 4500000, d('2026-03-20')], ['INV-502', 12750000, d('2026-02-10')], ['INV-503', 2300000, d('2026-04-15')], ['INV-504', 8900000, d('2025-12-28')], ['INV-505', 650000, d('2026-03-31')], ['INV-506', 3100000, d('2026-01-25')]], [null, RP, DT]), [['G1', H('Per tanggal')], ['H1', { v: d('2026-03-31'), f: DT }]]), size: [9, 9], widths: [72, 96, 96, 88, 24, 24, 88, 96], answer: 'D2', fill: 'D7', requires: ['MAX'], solution: '=MAX(0,$H$1-C2)', hint: 'Tanggal laporan dikurangi jatuh tempo, lalu ambil yang lebih besar antara hasil itu dan 0.', explain: 'INV-503 baru jatuh tempo 15 April, jadi tanpa MAX hasilnya −15.' },
          { title: 'Kategori umur piutang', prompt: 'Di <code>E2</code>, kelompokkan tagihan: 0 hari = "Lancar", 1–30 = "1-30 hari", 31–60 = "31-60 hari", di atas 60 = "&gt;60 hari". Diuji sampai <code>E7</code>.', data: table(['Faktur', 'Nilai', 'Jatuh Tempo', 'Telat (hari)', 'Kategori'], [['INV-501', 4500000, d('2026-03-20'), 11], ['INV-502', 12750000, d('2026-02-10'), 49], ['INV-503', 2300000, d('2026-04-15'), 0], ['INV-504', 8900000, d('2025-12-28'), 93], ['INV-505', 650000, d('2026-03-31'), 0], ['INV-506', 3100000, d('2026-01-25'), 65]], [null, RP, DT]), size: [9, 7], widths: [72, 96, 96, 88, 96], answer: 'E2', fill: 'E7', requires: ['IFS'], solution: '=IFS(D2=0,"Lancar",D2<=30,"1-30 hari",D2<=60,"31-60 hari",TRUE,">60 hari")', hint: 'IFS(D2=0,"Lancar", D2<=30,"1-30 hari", D2<=60,"31-60 hari", TRUE,">60 hari")', explain: 'Karena IFS berhenti di syarat pertama yang benar, D2<=60 hanya tercapai oleh nilai yang sudah lebih dari 30.' },
        ];
      })(),
      quiz: [
        { q: 'Tiket masuk Jumat, SLA 2 hari kerja, tanpa libur. Tenggatnya hari…', options: ['Minggu', 'Senin', 'Selasa', 'Rabu'], answer: 2, explain: 'Sabtu dan Minggu dilewati. Hari kerja pertama Senin, kedua Selasa.' },
        { q: 'Mengapa tanggal laporan sebaiknya ditulis di satu sel, bukan memakai TODAY()?', options: ['TODAY() lebih lambat', 'Supaya laporan per tanggal tertentu tidak berubah saat dibuka di hari lain', 'TODAY() tidak bisa dikurangi', 'Supaya bisa diformat'], answer: 1, explain: 'TODAY() berubah setiap hari, sehingga angka laporan lama ikut berubah.' },
        { q: 'Jatuh tempo 20 April, tanggal laporan 31 Maret. Hasil =MAX(0,laporan−jatuh_tempo) adalah…', options: ['−20', '0', '20', '#NUM!'], answer: 1, explain: 'Selisihnya −20, dan MAX memilih 0 karena tagihan belum telat.' },
      ],
    },
    {
      id: 'vlookup',
      level: 'menengah',
      title: 'VLOOKUP dan HLOOKUP',
      summary: 'Mengambil nama, harga, atau info lain dari tabel lain berdasarkan kodenya.',
      minutes: 22,
      goals: ['Menulis VLOOKUP dan paham keempat bagiannya', 'Tahu kapan memakai FALSE dan kapan TRUE', 'Tahu penyebab VLOOKUP yang gagal'],
      body: `
<p>Di restoran, kamu melihat nama menu lalu menggeser mata ke kanan untuk melihat harganya. <code>VLOOKUP</code> melakukan hal yang sama: cari sesuatu di kolom paling kiri, lalu ambil isi kolom di sebelah kanannya.</p>
<figure class="fig" data-fig="vlookup"></figure>

<h2>Empat bagian VLOOKUP</h2>
<div data-demo="0"></div>
<p>Rumus itu menjawab empat pertanyaan:</p>
<dl class="args">
<dt><code>D2</code></dt><dd><strong>Cari apa?</strong> Cari isi D2, yaitu Teh.</dd>
<dt><code>A2:B4</code></dt><dd><strong>Cari di mana?</strong> Di tabel ini. Yang dicari harus ada di <strong>kolom paling kiri</strong>.</dd>
<dt><code>2</code></dt><dd><strong>Ambil kolom ke berapa?</strong> Kolom kedua dari tabel itu, yaitu Harga.</dd>
<dt><code>FALSE</code></dt><dd><strong>Harus sama persis?</strong> Ya.</dd>
</dl>
<ol class="trace" aria-label="Cara VLOOKUP mencari Teh">
<li><code>"Teh"</code><span>Yang dicari</span></li>
<li><code>A2:A4</code><span>Ketemu di baris ke-2 tabel</span></li>
<li><code>kolom 2</code><span>Geser ke kolom kedua, ambil harganya</span></li>
</ol>
<aside class="note note--warn"><p class="note-label">Jangan lupa FALSE</p><p>Kalau bagian terakhir tidak ditulis, Excel mencari yang <em>mirip-mirip</em>. Hasilnya bisa salah tanpa peringatan apa pun. Untuk mencari nama atau kode, selalu tulis <code>FALSE</code>.</p></aside>

<h2>Kunci tabelnya dengan $</h2>
<p>Rumus ini biasanya disalin ke bawah untuk banyak baris. Kalau tabelnya tidak dikunci, <code>A2:B4</code> ikut turun menjadi <code>A3:B5</code>, dan baris atas tabel jadi tidak terbaca. Akibatnya muncul <code>#N/A</code>.</p>
<p>Jadi sebelum menyalin, kunci dulu tabelnya: <code>$A$2:$B$4</code>. Klik alamatnya lalu tekan <kbd>F4</kbd>.</p>

<h2>Mencari rentang angka</h2>
<p>Kapan <code>TRUE</code> dipakai? Saat yang dicari berupa rentang. Misalnya skor kinerja 70 sampai 84 masuk kategori B, atau omzet tertentu dapat tier komisi tertentu. Tabelnya cukup berisi batas bawah, diurutkan dari kecil ke besar:</p>
<div data-demo="1"></div>
<p>Bayangkan naik tangga: 78 sudah melewati anak tangga 70, tapi belum sampai 85. Jadi berhenti di 70, yaitu B.</p>

<h2>Batasan VLOOKUP</h2>
<ul>
<li>Hanya bisa mengambil ke <strong>kanan</strong>. Kalau kolom yang mau diambil ada di kiri, VLOOKUP tidak bisa.</li>
<li>Kalau ada kolom baru disisipkan di tabel, angka kolomnya bisa jadi salah.</li>
<li>Kalau muncul <code>#N/A</code>, artinya tidak ketemu. Cek apakah ada spasi yang tidak terlihat, atau kodenya di satu tabel berupa angka dan di tabel lain berupa teks.</li>
</ul>
<p>Kalau memang datanya tidak ada, tampilkan pesan yang lebih ramah dengan <code>IFNA</code>:</p>
<div data-demo="2"></div>
<p>Ada juga <code>HLOOKUP</code>, untuk tabel yang judulnya menyamping. Batasan tadi sudah diperbaiki oleh XLOOKUP di pelajaran berikutnya.</p>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Cari apa, di mana, kolom ke berapa, harus sama persis?</li>
<li>Yang dicari harus ada di kolom paling kiri.</li>
<li>Kunci tabel dengan <code>$</code> dan tulis <code>FALSE</code>.</li>
</ul></div>
`,
      exercises: [
        {
          title: 'Mengambil harga dari tabel master',
          prompt: 'Di <code>C2</code>, ambil harga satuan dari tabel master <code>F2:H6</code> berdasarkan kode di kolom A. Diuji sampai <code>C5</code>.',
          data: putAll(table(['Kode', 'Qty', 'Harga satuan'], [['KP-01', 3], ['TH-02', 5], ['CK-03', 2], ['KP-04', 4]]), [
            ['F1', H('Kode')], ['G1', H('Produk')], ['H1', H('Harga')],
            ['F2', 'KP-01'], ['G2', 'Kopi Arabika'], ['H2', { v: 85000, f: RP }],
            ['F3', 'TH-02'], ['G3', 'Teh Melati'], ['H3', { v: 45000, f: RP }],
            ['F4', 'CK-03'], ['G4', 'Cokelat Bubuk'], ['H4', { v: 60000, f: RP }],
            ['F5', 'KP-04'], ['G5', 'Kopi Robusta'], ['H5', { v: 70000, f: RP }],
            ['F6', 'GL-05'], ['G6', 'Gula Aren'], ['H6', { v: 30000, f: RP }],
          ]),
          size: [8, 9],
          widths: [64, 44, 100, 20, 20, 64, 112, 80],
          answer: 'C2',
          fill: 'C5',
          answerFormat: RP,
          requires: ['VLOOKUP'],
          solution: '=VLOOKUP(A2,$F$2:$H$6,3,FALSE)',
          hint: 'Harga ada di kolom ke-3 tabel master. Kunci range tabel dengan $.',
          explain: 'Kolom ke-3 dihitung dari F (kolom pertama tabel master), bukan dari kolom A lembar kerja.',
        },
        {
          title: 'Kategori kinerja dari rentang skor',
          prompt: 'Di <code>C2</code>, tentukan kategori kinerja memakai tabel batas di <code>E2:F6</code> dengan VLOOKUP yang mencari rentang skor. Diuji sampai <code>C6</code>.',
          data: putAll(table(['Nama', 'Skor', 'Kategori'], [['Rina', 78], ['Dimas', 49], ['Sari', 91], ['Bayu', 60], ['Lala', 84]]), [
            ['E1', H('Batas bawah')], ['F1', H('Kategori')],
            ['E2', 0], ['F2', 'E'], ['E3', 50], ['F3', 'D'], ['E4', 60], ['F4', 'C'], ['E5', 70], ['F5', 'B'], ['E6', 85], ['F6', 'A'],
          ]),
          size: [8, 7],
          widths: [64, 52, 56, 20, 92, 56],
          answer: 'C2',
          fill: 'C6',
          requires: ['VLOOKUP'],
          solution: '=VLOOKUP(B2,$E$2:$F$6,2,TRUE)',
          hint: 'Isi bagian keempat dengan TRUE untuk mencari rentang.',
          explain: 'Bayu dengan skor tepat 60 mendapat C karena batas bawahnya 60. Lala (84) mendapat B karena belum mencapai 85.',
        },
      ],
      quiz: [
        { q: 'VLOOKUP(A2,$F$2:$I$20,3,FALSE) mengambil data dari kolom…', options: ['C', 'H', 'I', 'F'], answer: 1, explain: 'Kolom ke-3 dari tabel yang dimulai di F adalah H (F=1, G=2, H=3).' },
        { q: 'Kapan argumen keempat VLOOKUP sebaiknya TRUE?', options: ['Saat mencari kode produk', 'Saat mencari rentang, dengan kolom pertama terurut naik', 'Saat tabelnya besar', 'Tidak pernah'], answer: 1, explain: 'Mode perkiraan dirancang untuk rentang seperti grade atau tarif bertingkat.' },
        { q: 'VLOOKUP menghasilkan #N/A padahal kodenya terlihat ada di tabel. Penyebab yang paling mungkin?', options: ['Rumus belum disimpan', 'Ada spasi tersembunyi, atau angka di satu sisi tersimpan sebagai teks', 'Tabel terlalu besar', 'Harus memakai HLOOKUP'], answer: 1, explain: 'Bagi Excel, "KP-01" dan "KP-01 " adalah dua nilai berbeda. TRIM dan VALUE membantu menyamakannya.' },
      ],
    },
    {
      id: 'xlookup',
      level: 'menengah',
      free: true, // contoh gratis dari level berbayar
      title: 'XLOOKUP',
      summary: 'Cara mencari data yang lebih baru dan lebih gampang daripada VLOOKUP.',
      minutes: 18,
      goals: ['Menulis XLOOKUP dengan tiga bagian wajib', 'Menampilkan pesan sendiri saat data tidak ketemu', 'Mencari data terakhir dan mengambil beberapa kolom sekaligus'],
      body: `
<p>VLOOKUP punya beberapa kelemahan: harus menghitung nomor kolom, tidak bisa mengambil ke kiri, dan sering lupa menulis FALSE. <code>XLOOKUP</code> membereskan semuanya.</p>
<p>XLOOKUP ada di Microsoft 365 dan Excel 2021 ke atas. Kalau file-mu akan dibuka di Excel yang lebih lama, pakai INDEX-MATCH di level Mahir.</p>

<h2>Bentuk dasarnya</h2>
<pre class="syntax"><code>=XLOOKUP(cari apa, di kolom mana, ambil dari kolom mana)</code></pre>
<figure class="fig" data-fig="xlookup"></figure>
<div data-demo="0"></div>
<p>Dibaca: "cari K-02 di kolom ID, lalu ambil isi kolom Nama di baris yang sama". Tidak ada nomor kolom, tidak perlu FALSE, dan kolom yang diambil boleh ada di sebelah mana saja.</p>

<h2>Kalau tidak ketemu</h2>
<p>Daripada muncul <code>#N/A</code>, tulis pesanmu sendiri di bagian keempat:</p>
<div data-demo="1"></div>

<h2>Bagian opsional lainnya</h2>
<p>Ada dua bagian lagi yang boleh dilewati kalau tidak perlu:</p>
<dl class="args">
<dt>Bagian ke-5</dt><dd><strong>Cara mencocokkan.</strong> <code>0</code> berarti harus sama persis, dan ini yang dipakai kalau tidak diisi. <code>-1</code> berarti boleh mengambil angka di bawahnya yang paling dekat. <code>2</code> membolehkan tanda <code>*</code> untuk "apa saja".</dd>
<dt>Bagian ke-6</dt><dd><strong>Arah mencari.</strong> <code>1</code> dari atas, <code>-1</code> dari bawah.</dd>
</dl>
<p>Contoh <code>-1</code> di bagian kelima, untuk mencari kategori dari skor:</p>
<div data-demo="2"></div>

<h2>Mencari yang terakhir</h2>
<p>Rina sudah beberapa kali bertransaksi. Kamu butuh yang paling baru. Kalau datanya urut dari yang lama ke yang baru, suruh Excel mencari dari bawah:</p>
<div data-demo="3"></div>

<h2>Mengambil beberapa kolom sekaligus</h2>
<p>Butuh nama <em>dan</em> divisinya? Cukup satu rumus. Pilih dua kolom di bagian "ambil dari mana", dan hasilnya mengisi dua sel ke kanan:</p>
<div data-demo="4"></div>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Cari apa, di kolom mana, ambil dari kolom mana.</li>
<li>Bagian keempat berisi pesan kalau tidak ketemu.</li>
<li><code>-1</code> di bagian keenam mencari dari bawah.</li>
</ul></div>
`,
      exercises: (function () {
        const emp = (id) => putAll(EMPLOYEES(), [['E1', H('Cari ID')], ['F1', id], ['E2', H('Hasil')]]);
        const common = { size: [8, 8], widths: [64, 96, 60, 20, 76, 104, 96] };
        const trx = () => putAll(table(['Tanggal', 'Pelanggan', 'Nominal'], [
          [d('2024-02-01'), 'Toko Sinar', 450000], [d('2024-02-03'), 'CV Maju', 1200000], [d('2024-02-07'), 'Toko Sinar', 320000],
          [d('2024-02-10'), 'Warung Bu Tini', 150000], [d('2024-02-14'), 'CV Maju', 980000], [d('2024-02-18'), 'Toko Sinar', 610000],
          [d('2024-02-21'), 'Warung Bu Tini', 175000], [d('2024-02-25'), 'CV Maju', 1340000],
        ], [DT, null, RP]), [['E1', H('Pelanggan')], ['F1', 'Toko Sinar'], ['E2', H('Terakhir')]]);
        return [
          Object.assign({ title: 'XLOOKUP dasar', prompt: 'Di <code>F2</code>, cari nama karyawan dengan ID di <code>F1</code>.', data: emp('T-301'), answer: 'F2', requires: ['XLOOKUP'], solution: '=XLOOKUP(F1,C2:C6,A2:A6)', hint: 'XLOOKUP(yang_dicari, kolom_ID, kolom_nama)', explain: 'Tiga bagian saja sudah cukup untuk mencari yang sama persis.' }, common),
          Object.assign({ title: 'Jika tidak ditemukan', prompt: 'ID di <code>F1</code> tidak ada di tabel. Ubah rumusnya agar <code>F2</code> menampilkan teks <code>Tidak ditemukan</code> dan bukan pesan error.', data: emp('K-999'), answer: 'F2', requires: ['XLOOKUP'], solution: '=XLOOKUP(F1,C2:C6,A2:A6,"Tidak ditemukan")', hint: 'Isi bagian keempat dengan "Tidak ditemukan".', explain: 'Tanpa bagian keempat, hasilnya #N/A.' }, common),
          Object.assign({ title: 'Transaksi terakhir', prompt: 'Di <code>F2</code>, ambil nominal transaksi <strong>terakhir</strong> pelanggan di <code>F1</code>. Data terurut berdasarkan tanggal.', data: trx(), answer: 'F2', answerFormat: RP, requires: ['XLOOKUP'], solution: '=XLOOKUP(F1,B2:B9,C2:C9,,0,-1)', size: [11, 7], widths: [86, 120, 92, 20, 84, 96], hint: 'Angka −1 di bagian keenam mencari dari bawah. Bagian yang tidak dipakai cukup dikosongkan, komanya tetap ditulis: ,,0,-1', explain: 'Kalau mencari dari atas, yang ketemu adalah transaksi pertama (450,000), bukan yang terakhir.' }, common),
        ];
      })(),
      quiz: [
        { q: 'Mode pencocokan bawaan XLOOKUP adalah…', options: ['Perkiraan', 'Tepat', 'Wildcard', 'Tergantung data'], answer: 1, explain: 'Berbeda dengan VLOOKUP, bawaan XLOOKUP adalah pencarian tepat.' },
        { q: 'Argumen yang membuat XLOOKUP mencari dari bawah adalah…', options: ['match_mode = -1', 'search_mode = -1', 'if_not_found = -1', 'return_array terbalik'], answer: 1, explain: 'search_mode −1 mencari dari elemen terakhir ke pertama.' },
        { q: 'Kapan sebaiknya tetap memakai INDEX-MATCH?', options: ['Saat file harus bisa dibuka di Excel 2019 atau lebih lama', 'Saat datanya teks', 'Saat ingin mencari ke kiri', 'Tidak pernah'], answer: 0, explain: 'XLOOKUP hanya ada di Excel 2021 dan Microsoft 365.' },
      ],
    },
    {
      id: 'error-handling',
      level: 'menengah',
      title: 'Membaca dan menangani error',
      summary: 'Memahami arti #N/A, #VALUE!, dan kawan-kawannya, lalu memperbaikinya dengan tenang.',
      minutes: 16,
      goals: ['Tahu arti setiap pesan error', 'Memakai IFERROR dan IFNA di tempat yang tepat', 'Mencari bagian rumus yang bermasalah'],
      body: `
<p>Pesan seperti <code>#VALUE!</code> memang bikin kaget. Tapi sebenarnya Excel sedang membantu: ia memberi tahu apa yang salah. Kamu hanya perlu tahu cara membacanya.</p>

<h2>Arti setiap kode</h2>
<div class="table-wrap"><table class="data">
<thead><tr><th>Pesan</th><th>Maksud Excel</th><th>Yang perlu dicek</th></tr></thead>
<tbody>
<tr><td><code>#N/A</code></td><td>"Tidak ketemu."</td><td>Apakah yang dicari memang ada di tabel?</td></tr>
<tr><td><code>#DIV/0!</code></td><td>"Tidak bisa dibagi nol."</td><td>Apakah pembaginya 0 atau kosong?</td></tr>
<tr><td><code>#VALUE!</code></td><td>"Ini tulisan, bukan angka."</td><td>Apakah ada tulisan yang ikut dihitung?</td></tr>
<tr><td><code>#REF!</code></td><td>"Selnya sudah tidak ada."</td><td>Apakah ada baris atau kolom yang dihapus?</td></tr>
<tr><td><code>#NAME?</code></td><td>"Aku tidak kenal nama ini."</td><td>Salah ketik nama fungsi, atau lupa tanda kutip?</td></tr>
<tr><td><code>#NUM!</code></td><td>"Angkanya tidak mungkin."</td><td>Misalnya akar dari angka minus</td></tr>
<tr><td><code>#SPILL!</code></td><td>"Tempatnya terisi."</td><td>Kosongkan sel di bawah atau di kanan rumus</td></tr>
<tr><td><code>#####</code></td><td>"Kolomnya kesempitan."</td><td>Ini bukan error. Lebarkan saja kolomnya.</td></tr>
</tbody></table></div>
<p>Contohnya, ada yang mengetik "dua" di kolom jumlah:</p>
<div data-demo="0"></div>

<h2>IFERROR dan IFNA</h2>
<p>Kadang error memang wajar. Misalnya targetnya belum diisi, jadi belum bisa dibagi. <code>IFERROR</code> artinya: "kalau hasilnya error, tampilkan ini saja".</p>
<div data-demo="1"></div>
<p>Tapi hati-hati. IFERROR menutupi <strong>semua</strong> error, termasuk yang menandakan rumusmu rusak. Laporan terlihat baik-baik saja, padahal ada yang salah.</p>
<p>Untuk VLOOKUP dan pencarian lain, lebih aman memakai <code>IFNA</code>. Yang ditutupi hanya "tidak ketemu". Error lain tetap terlihat.</p>
<div data-demo="2"></div>
<aside class="note"><p class="note-label">Jangan diganti 0</p><p>Kalau error diganti 0, rata-ratanya ikut turun. Pakai <code>"-"</code> saja, karena AVERAGE melewati tulisan.</p></aside>

<h2>Melacak sumber masalah</h2>
<p>Rumusnya panjang dan kamu tidak tahu salahnya di mana? Coba ini:</p>
<ul>
<li><strong>Jalankan pelan-pelan.</strong> <em>Formulas → Evaluate Formula</em> menghitung rumus satu langkah demi satu langkah. Kamu bisa melihat di langkah mana error muncul.</li>
<li><strong>Cek sebagian.</strong> Blok sepotong rumus di Formula Bar, lalu tekan <kbd>F9</kbd>. Excel menampilkan hasil potongan itu. Setelah selesai tekan <kbd>Esc</kbd>, supaya rumusmu tidak berubah.</li>
<li><strong>Lihat asalnya.</strong> <em>Formulas → Trace Precedents</em> menggambar panah ke sel-sel yang dipakai.</li>
</ul>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Baca pesannya dulu, baru perbaiki.</li>
<li><code>IFNA</code> untuk pencarian, <code>IFERROR</code> untuk error yang memang wajar.</li>
<li>Kalau datanya yang salah, perbaiki datanya. Jangan disembunyikan.</li>
</ul></div>
`,
      exercises: [
        {
          title: 'Pembagian yang aman',
          prompt: 'Di <code>D2</code>, hitung capaian (penjualan ÷ target). Jika terjadi error, tampilkan <code>-</code>. Diuji sampai <code>D5</code>.',
          data: table(['Cabang', 'Penjualan', 'Target', 'Capaian'], [['Jakarta', 120, 100], ['Bandung', 90, 0], ['Surabaya', 75, 80], ['Medan', 60, null]]),
          size: [7, 5],
          widths: [88, 80, 64, 80],
          answer: 'D2',
          fill: 'D5',
          answerFormat: PCT,
          requires: ['IFERROR'],
          solution: '=IFERROR(B2/C2,"-")',
          hint: 'IFERROR(B2/C2, "-")',
          explain: 'Bandung (target 0) dan Medan (target kosong) sama-sama menghasilkan #DIV/0! tanpa IFERROR.',
        },
        {
          title: 'Lookup yang tidak menyembunyikan error lain',
          prompt: 'Di <code>B2</code>, ambil nama produk dari tabel <code>E2:F4</code> dengan VLOOKUP. Jika kode tidak ada, tampilkan <code>Tidak terdaftar</code>. Pakai IFNA, bukan IFERROR. Diuji sampai <code>B5</code>.',
          data: putAll(table(['Kode', 'Produk'], [['KP-01'], ['ZZ-99'], ['TH-02'], ['CK-03']]), [
            ['E1', H('Kode')], ['F1', H('Nama')], ['E2', 'KP-01'], ['F2', 'Kopi Arabika'], ['E3', 'TH-02'], ['F3', 'Teh Melati'], ['E4', 'CK-03'], ['F4', 'Cokelat Bubuk'],
          ]),
          size: [7, 7],
          widths: [72, 120, 20, 20, 64, 112],
          answer: 'B2',
          fill: 'B5',
          requires: ['IFNA', 'VLOOKUP'],
          solution: '=IFNA(VLOOKUP(A2,$E$2:$F$4,2,FALSE),"Tidak terdaftar")',
          hint: 'IFNA(VLOOKUP(A2, $E$2:$F$4, 2, FALSE), "Tidak terdaftar")',
          explain: 'Jika suatu saat tabel master terhapus, IFNA tetap menampilkan #REF! sehingga masalahnya terlihat.',
        },
      ],
      quiz: [
        { q: 'Rumus =SUMM(A1:A5) menghasilkan error…', options: ['#VALUE!', '#NAME?', '#REF!', '#N/A'], answer: 1, explain: 'SUMM bukan nama fungsi yang dikenal.' },
        { q: 'Kenapa IFNA lebih aman daripada IFERROR untuk VLOOKUP?', options: ['Lebih cepat', 'Hanya menangkap "tidak ditemukan", sehingga error lain tetap terlihat', 'IFERROR tidak bisa dipakai dengan VLOOKUP', 'IFNA bisa memperbaiki data'], answer: 1, explain: 'Error seperti #REF! menandakan rumus rusak dan sebaiknya tidak tersembunyi.' },
        { q: 'Sel menampilkan ##### setelah diisi tanggal. Artinya…', options: ['Rumus error', 'Kolom terlalu sempit untuk menampilkan isinya', 'Tanggal tidak valid', 'File rusak'], answer: 1, explain: 'Perlebar kolom. Jika tetap ####, kemungkinan tanggalnya bernilai negatif.' },
      ],
    },
    {
      id: 'cf-validasi',
      level: 'menengah',
      title: 'Conditional Formatting dan Data Validation',
      summary: 'Membuat sel berwarna sendiri saat ada yang penting, dan menolak isian yang salah.',
      minutes: 16,
      goals: ['Memberi warna otomatis pada sel', 'Mewarnai satu baris penuh dengan rumus', 'Membuat pilihan dropdown dan batas isian'],
      body: `
<p>Stok tinggal sedikit, selnya otomatis merah. Ada yang mengetik "Jkt" padahal harusnya "Jakarta", Excel langsung menolak. Dua-duanya bisa kamu atur sendiri.</p>
<p>Yang pertama namanya <strong>Conditional Formatting</strong>, yang kedua <strong>Data Validation</strong>.</p>

<h2>Mewarnai sel otomatis</h2>
<p>Blok datanya, lalu buka <em>Home → Conditional Formatting</em>. Pilihannya:</p>
<ul>
<li><strong>Highlight Cells Rules</strong>: warnai yang lebih dari atau kurang dari angka tertentu, atau yang datanya ganda.</li>
<li><strong>Top/Bottom Rules</strong>: warnai 10 teratas atau yang di atas rata-rata.</li>
<li><strong>Data Bars</strong>: beri batang di dalam sel. Makin besar angkanya, makin panjang batangnya.</li>
<li><strong>Color Scales</strong>: warna berubah perlahan dari angka kecil ke besar.</li>
</ul>
<p>Coba ganti-ganti aturannya di sini:</p>
<div data-widget="cf"></div>

<h2>Mewarnai seluruh baris dengan rumus</h2>
<p>Kalau yang diwarnai hanya sel angkanya, kadang susah melihat itu barang yang mana. Lebih enak kalau satu baris ikut berwarna. Untuk itu perlu rumus yang jawabannya TRUE atau FALSE:</p>
<div data-demo="0"></div>
<p>Kalau rumusnya sudah benar, pasang sebagai aturan warna:</p>
<ol>
<li>Blok seluruh datanya tanpa judul, misalnya <code>A2:C4</code>.</li>
<li>Pilih <em>Conditional Formatting → New Rule → Use a formula to determine which cells to format</em>.</li>
<li>Tulis rumus untuk baris pertama saja: <code>=$B2&lt;$C2</code></li>
<li>Pilih warnanya, lalu OK.</li>
</ol>
<p>Tanda <code>$</code> di depan huruf kolom itu penting. Fungsinya supaya semua sel di baris itu mengecek kolom B dan C yang sama.</p>

<h2>Mencegah salah input</h2>
<p>Lebih baik mencegah daripada membersihkan. Cara membuat pilihan dropdown:</p>
<ol>
<li>Blok sel yang mau diberi pilihan.</li>
<li>Buka <em>Data → Data Validation</em>.</li>
<li>Di <em>Allow</em>, pilih <em>List</em>.</li>
<li>Di <em>Source</em>, ketik pilihannya: <code>Jakarta,Bandung,Surabaya</code></li>
</ol>
<p>Selain <em>List</em>, ada juga <em>Whole number</em> untuk membatasi angka (misalnya 1 sampai 1000), <em>Date</em> untuk membatasi tanggal, dan <em>Custom</em> untuk memakai rumus sendiri. Contohnya menolak kode yang sudah pernah dipakai:</p>
<div data-demo="1"></div>
<p>Isi juga tab <em>Error Alert</em> dengan pesan yang jelas, misalnya "Isi angka 1 sampai 1000".</p>
<aside class="note note--warn"><p class="note-label">Masih bisa ditembus</p><p>Aturan ini hanya memeriksa yang diketik. Data yang <em>ditempel</em> (paste) bisa lolos, jadi tetap cek sesekali.</p></aside>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Conditional Formatting memberi warna, Data Validation menjaga isian.</li>
<li>Mewarnai satu baris: rumus dengan <code>$</code> di depan huruf kolom.</li>
<li>Dropdown membuat penulisan data selalu seragam.</li>
</ul></div>
`,
      exercises: [
        {
          title: 'Rumus untuk aturan sorot',
          prompt: 'Sebelum dipasang sebagai aturan Conditional Formatting, uji rumusnya di sel. Di <code>F2</code>, tulis rumus yang bernilai TRUE jika kota adalah Jakarta <strong>dan</strong> penjualan lebih dari 1.000.000. Kunci kolomnya dengan $. Diuji sampai <code>F11</code>.',
          data: putAll(salesTable(), [['F1', H('Sorot?')]]),
          size: [13, 7],
          widths: SALES_WIDTHS.slice(0, 5).concat([72]),
          answer: 'F2',
          fill: 'F11',
          requires: ['AND'],
          solution: '=AND($B2="Jakarta",$E2>1000000)',
          hint: 'AND($B2="Jakarta", $E2>1000000)',
          explain: 'Rumus yang sama bisa langsung dipakai di New Rule → Use a formula, dengan range A2:E11 dipilih.',
        },
      ],
      quiz: [
        { q: 'Untuk menyorot seluruh baris berdasarkan nilai di kolom E, rumus aturan sebaiknya memakai…', options: ['E2', '$E$2', '$E2', 'E$2'], answer: 2, explain: 'Kolom dikunci agar semua sel di baris memeriksa kolom E, tapi baris dibiarkan relatif.' },
        { q: 'Cara paling efektif mencegah variasi penulisan nama kota adalah…', options: ['Conditional Formatting', 'Data Validation dengan List', 'Find & Replace setiap minggu', 'Memperlebar kolom'], answer: 1, explain: 'Dropdown hanya mengizinkan nilai yang sudah ditentukan.' },
        { q: 'Rumus aturan Conditional Formatting harus menghasilkan…', options: ['Angka', 'Teks', 'TRUE atau FALSE', 'Warna'], answer: 2, explain: 'Format diterapkan pada sel yang rumusnya bernilai TRUE.' },
      ],
    },
    {
      id: 'rekap-bulanan',
      level: 'menengah',
      title: 'Rekap bulanan dari data transaksi harian',
      summary: 'Mengubah ratusan transaksi harian menjadi total per bulan yang siap dilaporkan.',
      minutes: 18,
      goals: ['Menjumlahkan transaksi per bulan dengan SUMIFS', 'Membuat kolom bulan sebagai bantuan', 'Membandingkan bulan dengan adil lewat rata-rata harian'],
      body: `
<p>Catatan kasirmu berisi tanggal dan nilai transaksi. Lalu atasan bertanya, "Januari dapat berapa? Februari?" Padahal tidak ada kolom bulan di datamu.</p>
<p>Tenang, Excel bisa menjumlahkannya berdasarkan tanggal.</p>

<h2>SUMIFS dengan rentang tanggal</h2>
<p>Transaksi Januari berarti transaksi yang tanggalnya <strong>mulai 1 Januari</strong> dan <strong>sebelum 1 Februari</strong>. Itu dua syarat, jadi kita pakai <code>SUMIFS</code>.</p>
<p>Tulis dulu tanggal 1 setiap bulan di tabel ringkasan. Setelah itu rumusnya begini:</p>
<div data-demo="0"></div>
<ol class="trace" aria-label="Cara kerja syarat tanggal">
<li><code>"&gt;="&amp;D2</code><span>Mulai dari 1 Januari</span></li>
<li><code>"&lt;"&amp;EDATE(D2,1)</code><span>Sebelum sebulan kemudian, 1 Februari</span></li>
<li><code>SUMIFS</code><span>Jumlahkan yang cocok dengan keduanya</span></li>
</ol>
<p>Di data aslimu, kunci kolomnya dengan <code>$</code> supaya rumusnya bisa disalin ke bulan lain.</p>
<aside class="note"><p class="note-label">Kenapa tidak "sampai 31 Januari"?</p><p>Kalau catatannya menyimpan jam juga, transaksi 31 Januari pukul 14.00 bisa tidak terhitung. "Sebelum 1 Februari" selalu aman.</p></aside>

<h2>Kolom bantu bulan</h2>
<p>Cara lain: tambahkan satu kolom yang berisi bulan transaksinya. Rumus ini mengubah tanggal apa pun menjadi tanggal 1 di bulan yang sama:</p>
<div data-demo="1"></div>
<p>Setelah ada kolom ini, totalnya cukup dihitung dengan <code>SUMIF</code>. Cara ini enak kalau kamu membuat banyak laporan dari data yang sama.</p>
<p>Kalau hanya butuh tulisannya, <code>=TEXT(A2,"yyyy-mm")</code> menghasilkan teks seperti 2026-03.</p>

<h2>Rata-rata per hari yang adil</h2>
<p>Februari 28 hari, Maret 31 hari. Wajar kalau total Februari lebih kecil. Supaya adil, bagi totalnya dengan jumlah hari di bulan itu:</p>
<pre class="syntax"><code>=E2/DAY(EOMONTH(D2,0))</code></pre>
<p><code>EOMONTH</code> memberi tanggal terakhir bulan itu, misalnya 31 Maret. <code>DAY</code> mengambil angkanya, 31. Itulah jumlah harinya.</p>
<p>Kalau tokomu tutup Sabtu dan Minggu, ganti pembaginya dengan jumlah hari kerja: <code>NETWORKDAYS(D2, EOMONTH(D2,0))</code>.</p>

<h2>Total sejak awal tahun</h2>
<p>Laporan bulanan sering meminta total dari Januari sampai bulan ini. Istilahnya <em>year to date</em> atau YTD. Rumusnya sama seperti tadi, hanya tanggal awalnya diganti 1 Januari:</p>
<pre class="syntax"><code>=SUMIFS(B2:B500, A2:A500, "&gt;="&amp;DATE(YEAR(D2),1,1), A2:A500, "&lt;"&amp;EDATE(D2,1))</code></pre>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Satu bulan = mulai tanggal 1, sebelum tanggal 1 bulan berikutnya.</li>
<li><code>EDATE(D2,1)</code> maju satu bulan.</li>
<li>Bandingkan bulan dengan rata-rata per hari, bukan hanya totalnya.</li>
</ul></div>
`,
      exercises: (function () {
        const trx = [
          ['2026-01-04', 'Bandung', 1250000], ['2026-01-11', 'Bekasi', 980000], ['2026-01-19', 'Bandung', 1430000], ['2026-01-30', 'Depok', 760000],
          ['2026-02-02', 'Bekasi', 1120000], ['2026-02-14', 'Bandung', 1580000], ['2026-02-21', 'Depok', 690000], ['2026-02-28', 'Bekasi', 1040000],
          ['2026-03-01', 'Bandung', 1310000], ['2026-03-09', 'Depok', 820000], ['2026-03-18', 'Bekasi', 1260000], ['2026-03-31', 'Bandung', 1650000],
        ];
        const base = () => table(['Tanggal', 'Cabang', 'Nilai'], trx.map(([t, c, v]) => [d(t), c, v]), [DT, null, RP]);
        const bulan = [['F1', H('Bulan')], ['F2', { v: d('2026-01-01'), f: 'mmm yyyy' }], ['F3', { v: d('2026-02-01'), f: 'mmm yyyy' }], ['F4', { v: d('2026-03-01'), f: 'mmm yyyy' }]];
        const common = { size: [15, 9], widths: [88, 76, 88, 92, 24, 80, 92, 88] };
        return [
          Object.assign({ title: 'Total per bulan', prompt: 'Di <code>G2</code>, jumlahkan Nilai transaksi untuk bulan di <code>F2</code> dengan SUMIFS dan dua syarat tanggal. Diuji sampai <code>G4</code>.', data: putAll(base(), [...bulan, ['G1', H('Total')]]), answer: 'G2', fill: 'G4', answerFormat: RP, solution: '=SUMIFS($C$2:$C$13,$A$2:$A$13,">="&F2,$A$2:$A$13,"<"&EDATE(F2,1))', requires: ['SUMIFS', 'EDATE'], hint: 'Syarat pertama ">="&F2, syarat kedua "<"&EDATE(F2,1). Kunci range data dengan $.', explain: 'Januari 4.420.000, Februari 4.430.000, Maret 5.040.000. Transaksi 31 Maret ikut terhitung karena batasnya sebelum 1 April.' }, common),
          Object.assign({ title: 'Kolom bantu bulan', prompt: 'Di <code>D2</code>, tulis tanggal 1 dari bulan transaksi di <code>A2</code>. Diuji sampai <code>D13</code>.', data: putAll(base(), [['D1', H('Bulan')]]), answer: 'D2', fill: 'D13', answerFormat: DT, solution: '=EOMONTH(A2,-1)+1', requires: ['EOMONTH'], hint: 'Akhir bulan sebelumnya ditambah satu hari.', explain: 'Semua transaksi Februari sekarang punya nilai 01/02/2026 yang sama, sehingga mudah dijumlah dengan SUMIF atau dikelompokkan PivotTable.' }, common),
          Object.assign({ title: 'Rata-rata per hari', prompt: 'Total bulanan sudah ada di kolom G. Di <code>H2</code>, hitung rata-rata penjualan per hari kalender untuk bulan itu. Diuji sampai <code>H4</code>.', data: putAll(base(), [...bulan, ['G1', H('Total')], ['G2', { v: 4420000, f: RP }], ['G3', { v: 4430000, f: RP }], ['G4', { v: 5040000, f: RP }], ['H1', H('Per hari')]]), answer: 'H2', fill: 'H4', answerFormat: RP, solution: '=G2/DAY(EOMONTH(F2,0))', requires: ['DAY', 'EOMONTH'], hint: 'Jumlah hari dalam sebulan = DAY(EOMONTH(F2,0)).', explain: 'Total Februari hampir sama dengan Januari, tetapi per harinya lebih tinggi (sekitar 158 ribu dibanding 143 ribu) karena Februari hanya 28 hari.' }, common),
        ];
      })(),
      quiz: [
        { q: 'F2 berisi 01/03/2026. Syarat tanggal yang tepat untuk transaksi bulan Maret?', options: ['">="&F2 dan "<"&EDATE(F2,1)', '"="&F2', '">"&F2 dan "<"&EOMONTH(F2,0)', '"<="&F2'], answer: 0, explain: 'Mulai 1 Maret dan sebelum 1 April. Pilihan ketiga melewatkan 1 Maret dan 31 Maret.' },
        { q: '=EOMONTH(A2,-1)+1 dengan A2 = 17/05/2026 menghasilkan…', options: ['31/05/2026', '01/05/2026', '30/04/2026', '01/06/2026'], answer: 1, explain: 'EOMONTH(A2,-1) = 30/04/2026, ditambah 1 menjadi 01/05/2026.' },
        { q: 'Kenapa total Februari sebaiknya dibandingkan dalam bentuk rata-rata per hari?', options: ['Karena Februari selalu libur', 'Karena jumlah harinya lebih sedikit, sehingga totalnya tidak sebanding', 'Karena SUMIFS tidak bisa menghitung Februari', 'Tidak perlu, total sudah cukup'], answer: 1, explain: '28 hari dibanding 31 hari membuat total bulanan tidak setara.' },
      ],
    },
    {
      id: 'pivottable',
      level: 'menengah',
      title: 'PivotTable',
      summary: 'Meringkas ribuan baris dalam hitungan detik dengan menyeret nama kolom, tanpa rumus.',
      minutes: 20,
      goals: ['Membuat PivotTable dan mengisi empat kotaknya', 'Mengganti jumlah menjadi rata-rata, banyaknya data, atau persen', 'Mengelompokkan tanggal dan memperbarui hasilnya'],
      body: `
<p>"Total penjualan setiap kota, untuk setiap produk, berapa?" Dengan rumus, kamu perlu banyak SUMIFS. Dengan <strong>PivotTable</strong>, kamu tinggal menyeret nama kolom.</p>
<figure class="fig" data-fig="pivot-flow"></figure>
<p>Datamu yang asli tidak berubah sama sekali, jadi bebas mencoba-coba.</p>

<h2>Membuat PivotTable</h2>
<ol>
<li>Klik satu sel di dalam data. Pastikan ada baris judul dan tidak ada baris kosong.</li>
<li>Pilih <em>Insert → PivotTable</em>, lalu OK.</li>
<li>Di panel kanan, seret nama kolom ke salah satu dari empat kotak.</li>
</ol>
<div class="table-wrap"><table class="data">
<thead><tr><th>Kotak</th><th>Gunanya</th><th>Contoh</th></tr></thead>
<tbody>
<tr><td>Rows</td><td>Daftar ke bawah di sebelah kiri</td><td>Kota</td></tr>
<tr><td>Columns</td><td>Daftar ke samping di bagian atas</td><td>Produk</td></tr>
<tr><td>Values</td><td>Angka yang dihitung</td><td>Penjualan</td></tr>
<tr><td>Filters</td><td>Menyaring seluruh tabel</td><td>Bulan</td></tr>
</tbody></table></div>
<p>Cara tercepat memahaminya adalah mencoba. Ganti pilihan di bawah dan lihat hasilnya:</p>
<div data-widget="pivot"></div>
<p>Di balik layar, PivotTable melakukan hal yang sama seperti rumus ini, tapi untuk semua kota sekaligus:</p>
<div data-demo="0"></div>

<h2>Mengganti jenis hitungan</h2>
<p>Klik kanan salah satu angkanya:</p>
<ul>
<li><em>Summarize Values By</em>: ganti jumlah menjadi rata-rata, banyaknya data, terbesar, atau terkecil.</li>
<li><em>Show Values As → % of Grand Total</em>: lihat porsinya dalam persen.</li>
</ul>
<p>Kalau PivotTable malah menampilkan <em>Count</em> padahal kamu mau <em>Sum</em>, biasanya ada sel kosong atau angka yang tersimpan sebagai teks di datamu.</p>

<h2>Mengelompokkan tanggal</h2>
<p>Punya ratusan tanggal dan mau melihat per bulan? Taruh tanggalnya di Rows, klik kanan salah satunya, pilih <em>Group</em>, lalu pilih bulan, kuartal, atau tahun.</p>

<h2>Jangan lupa Refresh</h2>
<p>Ini yang paling sering terlupa. PivotTable <strong>tidak</strong> berubah sendiri saat datamu berubah. Klik kanan lalu pilih <em>Refresh</em>.</p>
<p>Supaya baris baru juga ikut terbaca, ubah dulu datamu menjadi Excel Table dengan <kbd>Ctrl</kbd> + <kbd>T</kbd>.</p>
<aside class="note"><p class="note-label">PivotTable atau rumus?</p><p>PivotTable enak untuk mencari jawaban dengan cepat. Rumus lebih cocok untuk laporan yang bentuknya tetap dan harus selalu terbaru tanpa Refresh.</p></aside>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Rows ke bawah, Columns ke samping, Values angkanya.</li>
<li>Data berubah? Klik kanan, <em>Refresh</em>.</li>
<li>Data aslimu selalu aman.</li>
</ul></div>
`,
      exercises: [],
      quiz: [
        { q: 'Untuk menampilkan total penjualan per kota, field Kota diletakkan di area…', options: ['Values', 'Rows', 'Filters', 'Tidak perlu'], answer: 1, explain: 'Kota menjadi label baris, dan Penjualan diletakkan di Values.' },
        { q: 'Data sumber bertambah 50 baris. Apa yang perlu dilakukan agar PivotTable ikut berubah?', options: ['Tidak perlu apa-apa', 'Refresh, dan pastikan range sumber mencakup baris baru', 'Membuat PivotTable baru', 'Menyimpan ulang file'], answer: 1, explain: 'PivotTable perlu di-refresh. Jika sumbernya Excel Table, range-nya meluas otomatis.' },
        { q: 'Pilihan untuk melihat porsi setiap kota terhadap total adalah…', options: ['Summarize Values By → Count', 'Show Values As → % of Grand Total', 'Group', 'Sort A–Z'], answer: 1, explain: '% of Grand Total membagi setiap nilai dengan total keseluruhan.' },
      ],
    },
    {
      id: 'grafik',
      level: 'menengah',
      title: 'Memilih grafik yang tepat',
      summary: 'Memilih grafik yang pas supaya orang langsung paham maksud datamu.',
      minutes: 12,
      goals: ['Memilih jenis grafik sesuai pertanyaannya', 'Membuat grafik yang jujur dan mudah dibaca', 'Membuat grafik mini di dalam sel'],
      body: `
<p>Grafik yang bagus membuat orang paham dalam beberapa detik. Kuncinya bukan warna atau efeknya, tapi memilih bentuk yang tepat.</p>
<p>Jadi sebelum membuat grafik, tanya dulu: "Aku mau menunjukkan apa?"</p>

<h2>Pilih dari pertanyaannya</h2>
<figure class="fig" data-fig="chart-types"></figure>
<div class="table-wrap"><table class="data">
<thead><tr><th>Mau menunjukkan apa?</th><th>Pakai grafik</th></tr></thead>
<tbody>
<tr><td>Mana yang paling besar</td><td><strong>Batang</strong> (bar atau column), urutkan dari yang terbesar</td></tr>
<tr><td>Naik atau turun dari waktu ke waktu</td><td><strong>Garis</strong> (line)</td></tr>
<tr><td>Porsi dari total</td><td><strong>Lingkaran</strong> (pie), kalau bagiannya 2 sampai 5 saja</td></tr>
<tr><td>Hubungan dua hal, misalnya iklan dan penjualan</td><td><strong>Titik</strong> (scatter)</td></tr>
<tr><td>Sebaran, misalnya skor KPI satu divisi</td><td><strong>Histogram</strong></td></tr>
<tr><td>Dua angka beda satuan, misalnya rupiah dan persen</td><td><strong>Gabungan</strong> (combo)</td></tr>
</tbody></table></div>
<p>Kalau bingung, pakai grafik batang. Hampir selalu aman.</p>
<p>Satu catatan untuk grafik titik: dua hal yang naik bersamaan belum tentu saling menyebabkan. Penjualan es dan payung bisa sama-sama naik karena cuacanya.</p>

<h2>Membuat grafik</h2>
<ol>
<li>Blok datanya, termasuk judul kolomnya.</li>
<li>Pilih <em>Insert → Recommended Charts</em>.</li>
<li>Pilih yang cocok, lalu OK.</li>
</ol>
<p>Mau lebih cepat? Blok datanya lalu tekan <kbd>Alt</kbd> + <kbd>F1</kbd>.</p>

<h2>Grafik yang jujur</h2>
<p>Dua grafik ini datanya sama. Tapi yang kiri terlihat seperti naik drastis, karena sumbunya dimulai dari 90, bukan dari 0:</p>
<figure class="fig" data-fig="chart-axis"></figure>
<p>Supaya grafikmu jujur dan enak dibaca:</p>
<ul>
<li>Grafik batang harus mulai dari angka 0.</li>
<li>Jangan pakai efek 3D, karena ukurannya jadi terlihat berbeda.</li>
<li>Tulis kesimpulannya di judul. "Bandung paling banyak menjual kopi" lebih jelas daripada "Penjualan per kota".</li>
<li>Pakai satu warna kuat untuk yang penting, sisanya abu-abu.</li>
</ul>

<h2>Sparklines: grafik mini di dalam sel</h2>
<p>Punya tabel 20 toko dan mau melihat tren masing-masing? Tidak perlu 20 grafik. <em>Insert → Sparklines</em> membuat garis kecil di dalam satu sel, tepat di samping datanya.</p>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Bandingkan: batang. Waktu: garis. Porsi: lingkaran.</li>
<li>Grafik batang selalu mulai dari 0.</li>
<li>Judul grafik berisi kesimpulannya.</li>
</ul></div>
`,
      exercises: [],
      quiz: [
        { q: 'Kamu ingin menunjukkan perubahan penjualan bulanan selama dua tahun. Grafik yang paling tepat?', options: ['Pie', 'Line', 'Scatter', 'Donut'], answer: 1, explain: 'Line chart menunjukkan tren dari waktu ke waktu.' },
        { q: 'Pie chart cocok jika…', options: ['Ada 15 kategori', 'Ada sedikit bagian yang membentuk satu total', 'Datanya deret waktu', 'Ingin membandingkan dua variabel'], answer: 1, explain: 'Dengan banyak potongan, mata sulit membandingkan sudut.' },
        { q: 'Kenapa sumbu grafik column sebaiknya dimulai dari nol?', options: ['Aturan Excel', 'Agar tinggi batang sebanding dengan nilainya dan perbedaan tidak terlihat berlebihan', 'Agar grafik lebih berwarna', 'Agar legenda muncul'], answer: 1, explain: 'Panjang batang adalah cara pembaca membandingkan nilai.' },
      ],
    },
    /* ========================== MAHIR ========================== */
    {
      id: 'index-match',
      level: 'mahir',
      title: 'INDEX dan MATCH',
      summary: 'Dua fungsi sederhana yang digabung untuk mencari data ke arah mana pun, di semua versi Excel.',
      minutes: 22,
      goals: ['Memakai MATCH untuk mencari urutan', 'Memakai INDEX untuk mengambil isinya', 'Menggabungkan keduanya untuk mencari ke kiri dan mencari di tabel dua arah'],
      body: `
<p>VLOOKUP tidak bisa mengambil data di sebelah kiri. XLOOKUP bisa, tapi tidak ada di Excel lama. INDEX-MATCH bisa dipakai di mana saja.</p>
<p>Kelihatannya rumit karena ada dua fungsi. Padahal masing-masing tugasnya gampang: satu <strong>mencari tempatnya</strong>, satu lagi <strong>mengambil isinya</strong>.</p>

<h2>MATCH: di urutan ke berapa?</h2>
<p>Bayangkan kamu mencari nama di daftar absen. "Sari nomor berapa, ya?" Itulah tugas <code>MATCH</code>. Jawabannya berupa nomor urut.</p>
<div data-demo="0"></div>
<p>Angka 0 di belakang berarti harus sama persis. Hampir selalu pakai 0.</p>

<h2>INDEX: apa isi urutan ke sekian?</h2>
<p><code>INDEX</code> kebalikannya. Kamu memberi nomor urut, dan ia memberi tahu isinya. "Nomor 3 divisinya apa?"</p>
<div data-demo="1"></div>

<h2>Digabung</h2>
<p>Sekarang gabungkan. Nomor urut dari MATCH langsung dipakai oleh INDEX:</p>
<figure class="fig" data-fig="index-match"></figure>
<div data-demo="2"></div>
<ol class="trace" aria-label="Cara INDEX-MATCH bekerja">
<li><code>MATCH(D2, B2:B4, 0)</code><span>K-03 ada di urutan ke-3</span></li>
<li><code>INDEX(A2:A4, 3)</code><span>Ambil nama di urutan ke-3</span></li>
<li><code>"Sari"</code><span>Hasil</span></li>
</ol>
<p>Kolom nama ada di sebelah kiri kolom ID, dan tetap ketemu. Kalau nanti ada kolom baru disisipkan di tabel, rumusnya juga tidak rusak.</p>
<aside class="note note--warn"><p class="note-label">Harus sejajar</p><p>Kedua kolom harus mulai dan berakhir di baris yang sama, misalnya sama-sama baris 2 sampai 4. Kalau tidak, yang terambil adalah baris yang salah.</p></aside>

<h2>Mencari di baris dan kolom sekaligus</h2>
<p>Punya tabel dengan kota di samping dan bulan di atas? Seperti mencari jam di jadwal kereta: cari barisnya, cari kolomnya, lalu lihat titik temunya. Pakai dua MATCH:</p>
<div data-demo="3"></div>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li><code>MATCH</code> memberi nomor urut, <code>INDEX</code> memberi isinya.</li>
<li><code>=INDEX(yang diambil, MATCH(yang dicari, tempat mencari, 0))</code>.</li>
<li>Kedua kolom harus sama panjang.</li>
</ul></div>
`,
      exercises: [
        {
          title: 'Lookup ke kiri',
          prompt: 'ID karyawan ada di kolom C, di sebelah kanan nama. Di <code>F2</code>, cari nama karyawan dengan ID yang tertulis di <code>F1</code>.',
          data: putAll(EMPLOYEES(), [['E1', H('Cari ID')], ['F1', 'O-087'], ['E2', H('Nama')]]),
          size: [8, 7],
          widths: [64, 96, 60, 20, 76, 88],
          answer: 'F2',
          requires: ['INDEX', 'MATCH'],
          solution: '=INDEX(A2:A6,MATCH(F1,C2:C6,0))',
          hint: 'MATCH(F1, C2:C6, 0) memberi posisi. INDEX(A2:A6, posisi) mengambil namanya.',
          explain: 'VLOOKUP tidak bisa melakukan ini karena kolom ID tidak berada di paling kiri.',
        },
        {
          title: 'Lookup dua arah',
          prompt: 'Di <code>H3</code>, ambil penjualan untuk kota di <code>H1</code> dan kuartal di <code>H2</code> dari tabel <code>A1:E5</code>.',
          data: putAll(table(['Kota', 'Q1', 'Q2', 'Q3', 'Q4'], [
            ['Jakarta', 420, 455, 510, 590], ['Bandung', 310, 298, 342, 380], ['Surabaya', 265, 281, 300, 296], ['Medan', 190, 204, 221, 248],
          ]), [['G1', H('Kota')], ['H1', 'Surabaya'], ['G2', H('Kuartal')], ['H2', 'Q3'], ['G3', H('Penjualan')]]),
          size: [7, 9],
          widths: [80, 52, 52, 52, 52, 20, 76, 80],
          answer: 'H3',
          requires: ['INDEX', 'MATCH'],
          solution: '=INDEX(B2:E5,MATCH(H1,A2:A5,0),MATCH(H2,B1:E1,0))',
          hint: 'INDEX(isi_tabel, MATCH(kota,…), MATCH(kuartal,…))',
          explain: 'Ganti isi H1 atau H2, dan hasilnya langsung mengikuti.',
        },
      ],
      quiz: [
        { q: 'Apa hasil =MATCH("C",{"A","B","C","D"},0)?', options: ['"C"', '3', '2', '#N/A'], answer: 1, explain: 'MATCH mengembalikan posisi, bukan nilai.' },
        { q: 'Keunggulan INDEX-MATCH dibanding VLOOKUP adalah…', options: ['Bisa mencari ke kiri dan tidak bergantung pada nomor kolom', 'Selalu lebih cepat dalam semua kasus', 'Tidak butuh argumen', 'Bisa membuat grafik'], answer: 0, explain: 'Kolom pencarian dan hasil ditentukan terpisah.' },
        { q: 'Argumen ketiga MATCH untuk pencarian tepat adalah…', options: ['1', '-1', '0', 'TRUE'], answer: 2, explain: '0 untuk tepat. 1 dan −1 untuk perkiraan pada data terurut.' },
      ],
    },
    {
      id: 'dynamic-array',
      level: 'mahir',
      title: 'Dynamic array: FILTER, SORT, UNIQUE',
      summary: 'Satu rumus yang mengisi banyak sel sekaligus: menyaring, mengurutkan, dan membuang data ganda.',
      minutes: 24,
      goals: ['Paham kenapa satu rumus bisa mengisi banyak sel', 'Menyaring data dengan FILTER', 'Mengurutkan dan mengambil daftar unik dengan SORT dan UNIQUE'],
      body: `
<p>Biasanya satu rumus mengisi satu sel. Di Microsoft 365 dan Excel 2021, ada rumus yang jawabannya berupa <em>daftar</em>. Kamu menulisnya di satu sel saja, dan sel di bawahnya ikut terisi sendiri. Istilahnya <strong>spill</strong>, artinya tumpah.</p>
<figure class="fig" data-fig="spill"></figure>
<aside class="note note--warn"><p class="note-label">Kalau muncul #SPILL!</p><p>Artinya tempat untuk jawabannya sudah terisi. Kosongkan sel yang menghalangi, dan hasilnya langsung muncul.</p></aside>

<h2>UNIQUE: daftar tanpa duplikat</h2>
<p>Kolom kota berisi Jakarta, Bandung, Jakarta lagi, dan seterusnya. Kamu cuma mau tahu ada kota apa saja:</p>
<div data-demo="0"></div>

<h2>FILTER: baris yang memenuhi syarat</h2>
<p>Sama seperti tombol Filter, tapi hasilnya muncul di tempat lain dan ikut berubah saat datanya berubah. Beri tahu dua hal: data mana yang mau ditampilkan, dan syaratnya apa.</p>
<div data-demo="1"></div>
<p>Kalau syaratnya dua, apit masing-masing dengan kurung lalu beri tanda:</p>
<ul>
<li><code>*</code> artinya <strong>dan</strong>: keduanya harus terpenuhi.</li>
<li><code>+</code> artinya <strong>atau</strong>: salah satu cukup.</li>
</ul>
<div data-demo="2"></div>

<h2>SORT dan SORTBY: mengurutkan</h2>
<p>Angka terakhir menentukan arahnya: <code>1</code> dari kecil ke besar, <code>-1</code> dari besar ke kecil.</p>
<div data-demo="3"></div>
<p><code>SORTBY</code> mengurutkan satu kolom berdasarkan kolom <em>lain</em>. Misalnya menampilkan nama, tapi urut dari nilai tertinggi:</p>
<div data-demo="4"></div>
<p>Fungsi-fungsi ini juga bisa digabung. Ini daftar kota tanpa dobel, sekaligus urut abjad:</p>
<div data-demo="6"></div>

<h2>SEQUENCE: deret angka</h2>
<p>Butuh nomor urut 1, 2, 3, dan seterusnya? Tidak perlu diketik:</p>
<div data-demo="5"></div>
<p>Bisa juga untuk tanggal. <code>=DATE(2024,1,1)+SEQUENCE(31)-1</code> menghasilkan semua tanggal di bulan Januari 2024.</p>

<h2>Merujuk seluruh hasil spill</h2>
<p>Bagaimana kalau hasil yang tumpah tadi mau dihitung lagi, padahal panjangnya bisa berubah? Tambahkan tanda <code>#</code> setelah alamat sel rumusnya. Contoh: <code>=COUNTA(H2#)</code> menghitung seluruh hasil yang dimulai dari H2.</p>
<p>Lembar latihan di situs ini belum mendukung tanda <code>#</code>, jadi coba bagian ini langsung di Excel.</p>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li><code>UNIQUE</code> membuang yang dobel, <code>FILTER</code> menyaring, <code>SORT</code> mengurutkan.</li>
<li>Tanda <code>*</code> berarti dan, <code>+</code> berarti atau.</li>
<li><code>#SPILL!</code> berarti tempatnya harus dikosongkan.</li>
</ul></div>
`,
      exercises: (function () {
        const common = { size: [14, 12], widths: SALES_WIDTHS.concat([92, 86, 76, 52, 96, 40]) };
        return [
          Object.assign({ title: 'Daftar kota unik', prompt: 'Di <code>G2</code>, tampilkan daftar kota tanpa duplikat. Sel di bawahnya akan terisi sendiri.', data: putAll(salesTable(), [['G1', H('Kota unik')]]), answer: 'G2', requires: ['UNIQUE'], solution: '=UNIQUE(B2:B11)', hint: 'UNIQUE(kolom_kota)', explain: 'Tambahkan satu transaksi dari kota baru di Lab, dan daftar ini langsung bertambah.' }, common),
          Object.assign({ title: 'Transaksi besar', prompt: 'Di <code>G2</code>, tampilkan seluruh baris data (kolom A sampai E) yang penjualannya minimal 1.000.000.', data: salesTable(), answer: 'G2', requires: ['FILTER'], solution: '=FILTER(A2:E11,E2:E11>=1000000)', hint: 'FILTER(A2:E11, kondisi_pada_kolom_E)', explain: 'Tampilan tanggal dan angkanya mengikuti kolom aslinya.' }, common),
          Object.assign({ title: 'Dua kondisi sekaligus', prompt: 'Di <code>G2</code>, tampilkan baris transaksi <strong>Kopi</strong> di <strong>Jakarta</strong>.', data: salesTable(), answer: 'G2', requires: ['FILTER'], solution: '=FILTER(A2:E11,(B2:B11="Jakarta")*(C2:C11="Kopi"))', hint: 'Apit setiap syarat dengan kurung, lalu kalikan keduanya. Tanda * berarti "dan".', explain: 'Baris yang memenuhi dua syarat bernilai 1 × 1 = 1 dan ditampilkan. Selain itu hasilnya 0, jadi tidak ikut.' }, common),
          Object.assign({ title: 'Urutkan dari terbesar', prompt: 'Di <code>G2</code>, tampilkan seluruh data (A2:E11) diurutkan berdasarkan penjualan dari terbesar.', data: salesTable(), answer: 'G2', requires: ['SORT'], solution: '=SORT(A2:E11,5,-1)', hint: 'Penjualan ada di kolom ke-5. Angka −1 berarti dari besar ke kecil.', explain: 'Data asli tidak berubah. Yang terurut hanya hasil rumusnya.' }, common),
        ];
      })(),
      quiz: [
        { q: 'Rumus menampilkan #SPILL!. Penyebab paling umum?', options: ['Rumus salah ketik', 'Ada data di area tempat hasil akan diisi', 'Versi Excel terlalu baru', 'Datanya tidak terurut'], answer: 1, explain: 'Kosongkan area yang menghalangi, dan hasilnya akan muncul.' },
        { q: 'Kondisi FILTER untuk "Jakarta ATAU Bandung" ditulis…', options: ['(B2:B11="Jakarta")*(B2:B11="Bandung")', '(B2:B11="Jakarta")+(B2:B11="Bandung")', 'AND(B2:B11="Jakarta",B2:B11="Bandung")', 'B2:B11="Jakarta,Bandung"'], answer: 1, explain: 'Penjumlahan bernilai lebih dari 0 jika salah satu kondisi benar.' },
        { q: '=SORT(A2:C20,3,-1) mengurutkan berdasarkan…', options: ['Kolom A menaik', 'Kolom C menurun', 'Baris ke-3', 'Kolom C menaik'], answer: 1, explain: 'Indeks 3 adalah kolom ketiga dari range, dan −1 berarti menurun.' },
      ],
    },
    {
      id: 'sumproduct',
      level: 'mahir',
      title: 'SUMPRODUCT dan logika array',
      summary: 'Mengalikan lalu menjumlahkan sekaligus, cocok untuk total belanja, skor kinerja berbobot, dan rating rata-rata supplier.',
      minutes: 18,
      goals: ['Menghitung total harga × jumlah dalam satu sel', 'Menghitung skor kinerja yang bobotnya berbeda', 'Menjumlahkan dengan syarat yang tidak bisa dilakukan SUMIFS'],
      body: `
<p>Di kasir, setiap barang dihitung harga × jumlah, lalu semuanya ditotal. <code>SUMPRODUCT</code> melakukan dua langkah itu sekaligus. Namanya pun begitu: <em>product</em> artinya hasil kali, <em>sum</em> artinya jumlah.</p>

<h2>Kalikan per baris, lalu jumlahkan</h2>
<figure class="fig" data-fig="sumproduct"></figure>
<div data-demo="0"></div>
<ol class="trace" aria-label="Cara SUMPRODUCT menghitung">
<li><code>12×85.000 + 20×45.000 + 15×60.000</code><span>Kalikan setiap baris</span></li>
<li><code>1.020.000 + 900.000 + 900.000</code><span>Hasil kalinya</span></li>
<li><code>2.820.000</code><span>Jumlahkan</span></li>
</ol>
<p>Kamu tidak perlu membuat kolom tambahan untuk hasil kalinya.</p>

<h2>Rata-rata berbobot</h2>
<p>Dalam penilaian kinerja, pencapaian target biasanya lebih berpengaruh daripada kehadiran. Kalau memakai <code>AVERAGE</code>, semuanya dianggap sama penting. Jadi kalikan setiap skor dengan bobotnya:</p>
<div data-demo="1"></div>
<p>Kalau total bobotnya bukan 100%, bagi hasilnya dengan jumlah bobot. Contohnya rating rata-rata supplier, dengan jumlah order sebagai bobotnya:</p>
<div data-demo="2"></div>

<h2>Menjumlah dengan syarat yang rumit</h2>
<p>SUMPRODUCT juga bisa menjumlahkan dengan syarat. Triknya begini: syarat yang benar dihitung sebagai 1, yang salah dihitung sebagai 0. Angka yang dikali 0 hasilnya 0, jadi tidak ikut terjumlah.</p>
<div data-demo="3"></div>
<p>Syaratnya boleh lebih dari satu. Tanda <code>+</code> berarti atau:</p>
<div data-demo="4"></div>

<h2>SUMIFS atau SUMPRODUCT?</h2>
<p>Pegangan mudahnya:</p>
<ul>
<li><strong>Syaratnya tinggal dicocokkan</strong>, misalnya kota = Jakarta. Pakai <code>SUMIFS</code>, lebih mudah dibaca.</li>
<li><strong>Syaratnya harus dihitung dulu</strong>, misalnya bulan dari sebuah tanggal. Pakai <code>SUMPRODUCT</code>.</li>
</ul>
<pre class="syntax"><code>=SUMPRODUCT((MONTH(A2:A11)=1) * E2:E11)       <span class="opt">// hanya bulan Januari</span>
=SUMPRODUCT((LEFT(C2:C11,3)="JKT") * E2:E11)   <span class="opt">// kode diawali JKT</span></code></pre>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>SUMPRODUCT = kalikan per baris, lalu jumlahkan.</li>
<li>Rata-rata berbobot: bagi dengan jumlah bobotnya.</li>
<li>Syarat benar = 1, salah = 0.</li>
</ul></div>
`,
      exercises: [
        {
          title: 'Total pendapatan',
          prompt: 'Di <code>B8</code>, hitung total pendapatan (harga × unit untuk semua produk) dalam satu rumus, tanpa kolom bantu.',
          data: putAll(table(['Produk', 'Harga', 'Unit'], [['Kopi', 85000, 42], ['Teh', 45000, 75], ['Cokelat', 60000, 25], ['Gula Aren', 30000, 60], ['Susu', 25000, 90]], [null, RP]), [['A8', H('Pendapatan')]]),
          size: [9, 4],
          widths: [96, 88, 56],
          answer: 'B8',
          answerFormat: RP,
          requires: ['SUMPRODUCT'],
          solution: '=SUMPRODUCT(B2:B6,C2:C6)',
          hint: 'SUMPRODUCT(kolom_harga, kolom_unit)',
          explain: 'Satu rumus menggantikan lima perkalian ditambah satu SUM.',
        },
        {
          title: 'Skor kinerja tertimbang',
          prompt: 'Di <code>B6</code>, hitung skor kinerja akhir: setiap skor dikalikan bobotnya, dijumlahkan, lalu dibagi total bobot.',
          data: putAll(table(['Komponen', 'Skor', 'Bobot'], [['Kehadiran', 85, 0.2], ['Penilaian atasan', 78, 0.3], ['Target penjualan', 90, 0.5]], [null, null, PCT]), [['A6', H('Skor akhir')]]),
          size: [8, 4],
          widths: [128, 64, 64],
          answer: 'B6',
          answerFormat: '0.0',
          requires: ['SUMPRODUCT'],
          solution: '=SUMPRODUCT(B2:B4,C2:C4)/SUM(C2:C4)',
          hint: 'SUMPRODUCT(skor, bobot) / SUM(bobot)',
          explain: 'Target penjualan paling berpengaruh karena bobotnya terbesar.',
        },
        {
          title: 'Unit terjual di Jakarta',
          prompt: 'Di <code>H2</code>, hitung total <strong>unit</strong> yang terjual di Jakarta memakai SUMPRODUCT dengan syarat.',
          data: putAll(salesTable(), [['G2', H('Unit Jakarta')]]),
          size: [13, 9],
          widths: SALES_WIDTHS.concat([104, 72]),
          answer: 'H2',
          requires: ['SUMPRODUCT'],
          solution: '=SUMPRODUCT((B2:B11="Jakarta")*D2:D11)',
          hint: 'Kalikan (B2:B11="Jakarta") dengan kolom unit.',
          explain: 'Hasilnya sama dengan SUMIF(B2:B11,"Jakarta",D2:D11). Bedanya, SUMPRODUCT juga bisa dipakai untuk syarat yang lebih rumit.',
        },
      ],
      quiz: [
        { q: '=SUMPRODUCT({1,2,3},{4,5,6}) menghasilkan…', options: ['21', '32', '90', '15'], answer: 1, explain: '1×4 + 2×5 + 3×6 = 4 + 10 + 18 = 32.' },
        { q: 'Pada =SUMPRODUCT((B2:B11="Jakarta") * E2:E11), apa yang terjadi pada baris yang kotanya bukan Jakarta?', options: ['Dihapus dari data', 'Dikali 0, jadi tidak ikut dijumlah', 'Menghasilkan error', 'Dijumlah dua kali'], answer: 1, explain: 'Syarat yang salah bernilai FALSE, dan saat dikalikan FALSE dihitung sebagai 0.' },
        { q: 'Kasus mana yang butuh SUMPRODUCT karena tidak bisa dengan SUMIFS?', options: ['Total penjualan di Bandung', 'Total penjualan bulan Januari ketika kolomnya berisi tanggal lengkap dan tidak ada kolom bulan', 'Jumlah transaksi Kopi', 'Total di atas 1 juta'], answer: 1, explain: 'SUMIFS bisa memakai rentang tanggal, tapi tidak bisa menerapkan MONTH() pada setiap baris. SUMPRODUCT bisa.' },
      ],
    },
    {
      id: 'ringkasan-statistik',
      level: 'mahir',
      title: 'Ringkasan statistik untuk laporan',
      summary: 'Memilih angka yang benar-benar mewakili data, bukan yang menipu.',
      minutes: 20,
      goals: ['Tahu kapan memakai rata-rata dan kapan memakai median', 'Mencari nilai tertinggi dan terendah setiap kelompok', 'Menghitung berapa data di setiap rentang angka'],
      body: `
<p>"Rata-rata gaji di sini 14,8 juta." Kedengarannya enak. Padahal hampir semua karyawannya bergaji 5 sampai 7 juta. Kok bisa? Di pelajaran ini kamu belajar supaya tidak tertipu angka seperti itu.</p>

<h2>Rata-rata bisa menyesatkan</h2>
<p>Lima karyawan bergaji 5, 5, 6, 6, dan 7 juta. Satu direktur bergaji 60 juta. Karena ada satu angka yang sangat besar, rata-ratanya ikut tertarik naik:</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Ukuran</th><th class="num">Hasil</th><th>Cara menghitungnya</th></tr></thead>
<tbody>
<tr><td>Rata-rata (<code>AVERAGE</code>)</td><td class="num">14,8 juta</td><td>Semua dijumlah, dibagi 6 orang</td></tr>
<tr><td>Median (<code>MEDIAN</code>)</td><td class="num">6 juta</td><td>Diurutkan, lalu diambil yang di tengah</td></tr>
</tbody></table></div>
<p>Median lebih menggambarkan gaji orang kebanyakan di sana. Contoh lain dengan nilai transaksi:</p>
<div data-demo="0"></div>
<p>Untuk gaji, harga rumah, dan nilai belanja, coba hitung keduanya. Kalau bedanya jauh, berarti ada angka yang sangat besar atau sangat kecil. Cari tahu itu apa.</p>

<h2>Tertinggi dan terendah per kelompok</h2>
<p>"Transaksi terbesar di Bandung berapa?" Caranya sama seperti SUMIFS, hanya nama fungsinya yang berbeda:</p>
<div data-demo="1"></div>
<p>Yang terkecil memakai <code>MINIFS</code>, rata-ratanya memakai <code>AVERAGEIFS</code>.</p>
<p>Kalau MAXIFS atau MINIFS menghasilkan 0, bisa jadi memang tidak ada data yang cocok. Cek ejaannya.</p>

<h2>Distribusi frekuensi</h2>
<p>Namanya terdengar berat, tapi artinya sederhana: "ada berapa data di setiap rentang?" Misalnya berapa transaksi di bawah 50 ribu, dan berapa yang 50 sampai 100 ribu.</p>
<p>Tulis batas bawah dan batas atasnya, lalu hitung dengan <code>COUNTIFS</code>:</p>
<div data-demo="2"></div>
<p>Setelah selesai, jumlahkan semua kelompoknya. Hasilnya harus sama dengan banyaknya data. Kalau kurang, ada angka yang tidak masuk ke rentang mana pun.</p>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Ada angka yang terlalu besar atau kecil? Pakai median.</li>
<li><code>MAXIFS</code> dan <code>MINIFS</code> ditulis seperti SUMIFS.</li>
<li>Rentang: <code>&gt;=</code> untuk batas bawah, <code>&lt;</code> untuk batas atas.</li>
</ul></div>
`,
      exercises: (function () {
        const trx = () => table(['ID', 'Cabang', 'Nilai'], [
          ['T01', 'Bandung', 45000], ['T02', 'Jakarta', 128000], ['T03', 'Bandung', 76000], ['T04', 'Surabaya', 52000], ['T05', 'Jakarta', 39000], ['T06', 'Bandung', 210000],
          ['T07', 'Surabaya', 98000], ['T08', 'Jakarta', 64000], ['T09', 'Bandung', 30000], ['T10', 'Jakarta', 150000], ['T11', 'Surabaya', 47000], ['T12', 'Bandung', 88000],
        ], [null, null, RP]);
        return [
          { title: 'Median nilai transaksi', prompt: 'Di <code>F2</code>, hitung median nilai transaksi. Bandingkan dengan rata-ratanya di <code>F3</code> yang sudah tersedia.', data: putAll(trx(), [['E2', H('Median')], ['E3', H('Rata-rata')], ['F3', { v: '=AVERAGE(C2:C13)', f: RP }]]), size: [15, 7], widths: [48, 80, 88, 24, 80, 96], answer: 'F2', answerFormat: RP, requires: ['MEDIAN'], solution: '=MEDIAN(C2:C13)', hint: 'MEDIAN(range_nilai)', explain: 'Rata-rata lebih tinggi dari median karena satu transaksi 210 ribu menarik rata-rata ke atas.' },
          { title: 'Transaksi terbesar per cabang', prompt: 'Di <code>F2</code>, tampilkan nilai transaksi tertinggi untuk cabang yang tertulis di <code>E2</code>. Diuji sampai <code>F4</code>.', data: putAll(trx(), [['E1', H('Cabang')], ['F1', H('Tertinggi')], ['E2', 'Bandung'], ['E3', 'Jakarta'], ['E4', 'Surabaya']]), size: [15, 7], widths: [48, 80, 88, 24, 80, 96], answer: 'F2', fill: 'F4', answerFormat: RP, requires: ['MAXIFS'], solution: '=MAXIFS($C$2:$C$13,$B$2:$B$13,E2)', hint: 'MAXIFS(range_nilai, range_cabang, E2). Kunci kedua range dengan $.', explain: 'Merujuk E2 sebagai syarat membuat rumus yang sama bisa dipakai untuk semua cabang.' },
          { title: 'Distribusi frekuensi', prompt: 'Di <code>G2</code>, hitung jumlah transaksi yang nilainya mulai dari batas bawah (kolom E) dan kurang dari batas atas (kolom F). Diuji sampai <code>G5</code>.', data: putAll(trx(), [['E1', H('Dari')], ['F1', H('Sampai')], ['G1', H('Jumlah')], ['E2', { v: 0, f: RP }], ['F2', { v: 50000, f: RP }], ['E3', { v: 50000, f: RP }], ['F3', { v: 100000, f: RP }], ['E4', { v: 100000, f: RP }], ['F4', { v: 200000, f: RP }], ['E5', { v: 200000, f: RP }], ['F5', { v: 1000000, f: RP }]]), size: [15, 8], widths: [48, 80, 88, 24, 80, 80, 64], answer: 'G2', fill: 'G5', requires: ['COUNTIFS'], solution: '=COUNTIFS($C$2:$C$13,">="&E2,$C$2:$C$13,"<"&F2)', hint: 'Dua syarat pada range yang sama: ">="&E2 dan "<"&F2.', explain: 'Totalnya 12, sama dengan jumlah transaksi. Seandainya ada transaksi tepat 50.000, ia hanya masuk kelompok kedua karena batas atas memakai tanda <.' },
        ];
      })(),
      quiz: [
        { q: 'Data waktu tunggu (menit): 5, 6, 6, 7, 95. Ukuran yang paling mewakili waktu tunggu umum adalah…', options: ['Rata-rata (23,8)', 'Median (6)', 'Maksimum (95)', 'Total (119)'], answer: 1, explain: 'Satu nilai ekstrem (95) menarik rata-rata jauh ke atas. Median tetap 6.' },
        { q: 'MAXIFS tidak menemukan data yang cocok. Hasilnya…', options: ['#N/A', '0', 'Kosong', '#VALUE!'], answer: 1, explain: 'MAXIFS dan MINIFS mengembalikan 0 jika tidak ada data yang memenuhi syarat.' },
        { q: 'Kelompok "50.000 sampai 100.000" dihitung dengan COUNTIFS. Pasangan syarat yang tepat agar nilai 100.000 tidak terhitung dua kali adalah…', options: ['">=50000" dan "<=100000"', '">=50000" dan "<100000"', '">50000" dan "<100000"', '"=50000" dan "=100000"'], answer: 1, explain: 'Batas bawah memakai >= dan batas atas memakai <, sehingga 100.000 hanya masuk kelompok berikutnya.' },
      ],
    },
    {
      id: 'peringkat-topn',
      level: 'mahir',
      title: 'Peringkat dan daftar Top N',
      summary: 'Membuat juara 1, 2, 3 dan daftar teratas yang berubah sendiri saat datanya berubah.',
      minutes: 18,
      goals: ['Memberi peringkat dan paham apa yang terjadi kalau nilainya sama', 'Membuat peringkat per cabang atau per divisi', 'Menampilkan daftar teratas secara otomatis'],
      body: `
<p>"Siapa tiga sales terbaik bulan ini?" Kamu bisa mengurutkan datanya. Tapi besok datanya berubah, dan kamu harus mengurutkan lagi. Dengan rumus, peringkatnya berubah sendiri.</p>

<h2>Peringkat: RANK.EQ atau COUNTIF</h2>
<p>Cara berpikirnya sederhana. Kalau ada 2 orang yang nilainya lebih tinggi darimu, berarti kamu peringkat 3. Jadi: hitung yang lebih tinggi, lalu tambah 1.</p>
<div data-demo="0"></div>
<p>Ada juga fungsi siap pakai yang hasilnya sama: <code>=RANK.EQ(B2, $B$2:$B$5)</code>.</p>
<p>Kalau nilainya sama, peringkatnya juga sama. Di contoh itu Dimas dan Bayu sama-sama peringkat 2, dan berikutnya langsung peringkat 4.</p>
<p>Untuk yang terkecil jadi juara, misalnya waktu lari, ganti <code>"&gt;"</code> menjadi <code>"&lt;"</code>.</p>

<h2>Peringkat di dalam kelompok</h2>
<p>Mau setiap cabang punya juara 1 sendiri? Tambahkan satu syarat: hanya dibandingkan dengan cabang yang sama.</p>
<div data-demo="1"></div>

<h2>Daftar Top N yang selalu mutakhir</h2>
<p>Sekarang kita tampilkan namanya langsung. Langkahnya dua: urutkan semua dari yang terbesar, lalu ambil beberapa yang paling atas.</p>
<div data-demo="2"></div>
<ol class="trace" aria-label="Cara INDEX SORTBY SEQUENCE bekerja">
<li><code>SORTBY(A2:A6, B2:B6, -1)</code><span>Semua nama, urut dari penjualan terbesar</span></li>
<li><code>SEQUENCE(3)</code><span>Angka 1, 2, 3</span></li>
<li><code>INDEX(…, 1 sampai 3)</code><span>Ambil nama ke-1, ke-2, dan ke-3</span></li>
</ol>
<p>Di Microsoft 365 versi baru ada yang lebih pendek: <code>=TAKE(SORTBY(A2:A6, B2:B6, -1), 3)</code>. <code>TAKE</code> artinya "ambil sekian baris teratas".</p>
<aside class="note note--warn"><p class="note-label">Kalau nilainya sama di batas</p><p>Orang ke-4 yang nilainya sama dengan orang ke-3 tidak akan muncul. Kalau daftar ini untuk hadiah, tampilkan berdasarkan kolom peringkat: <code>=FILTER(A2:A6, C2:C6&lt;=3)</code>.</p></aside>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Peringkat = banyaknya yang lebih tinggi + 1.</li>
<li>Per kelompok: tambahkan syarat dengan <code>COUNTIFS</code>.</li>
<li>Daftar teratas: urutkan dengan <code>SORTBY</code>, lalu ambil yang di atas.</li>
</ul></div>
`,
      exercises: (function () {
        const sales = () => table(['Sales', 'Penjualan', 'Peringkat'], [['Rina', 48500000], ['Dimas', 52300000], ['Sari', 39800000], ['Bayu', 52300000], ['Lala', 61000000], ['Tono', 27400000], ['Wulan', 44100000], ['Fajar', 39800000]], [null, RP]);
        return [
          { title: 'Peringkat sales', prompt: 'Di <code>C2</code>, hitung peringkat penjualan (1 = tertinggi). Nilai yang sama mendapat peringkat yang sama. Diuji sampai <code>C9</code>.', data: sales(), size: [11, 6], widths: [64, 104, 80], answer: 'C2', fill: 'C9', requires: ['COUNTIF'], solution: '=COUNTIF($B$2:$B$9,">"&B2)+1', hint: 'Hitung berapa penjualan yang lebih besar dari B2, lalu tambah 1.', explain: 'Dimas dan Bayu sama-sama peringkat 2, jadi tidak ada peringkat 3.' },
          { title: 'Peringkat per cabang', prompt: 'Di <code>D2</code>, hitung peringkat penjualan <strong>di dalam cabangnya sendiri</strong>. Diuji sampai <code>D10</code>.', data: table(['Cabang', 'Sales', 'Penjualan', 'Peringkat'], [['Bandung', 'Rina', 48500000], ['Jakarta', 'Dimas', 52300000], ['Bandung', 'Sari', 39800000], ['Jakarta', 'Bayu', 66700000], ['Surabaya', 'Lala', 61000000], ['Bandung', 'Tono', 57400000], ['Surabaya', 'Wulan', 44100000], ['Jakarta', 'Fajar', 39800000], ['Surabaya', 'Gita', 50200000]], [null, null, RP]), size: [12, 6], widths: [80, 64, 104, 80], answer: 'D2', fill: 'D10', requires: ['COUNTIFS'], solution: '=COUNTIFS($A$2:$A$10,A2,$C$2:$C$10,">"&C2)+1', hint: 'COUNTIFS dengan dua syarat: cabang sama dengan A2, dan penjualan lebih besar dari C2.', explain: 'Setiap cabang punya peringkat 1 sampai 3 sendiri.' },
          { title: 'Tiga besar', prompt: 'Di <code>E2</code>, tampilkan nama 3 sales dengan penjualan tertinggi, berurutan dari yang terbesar. Hasilnya tumpah ke <code>E2:E4</code>.', data: putAll(table(['Sales', 'Penjualan'], [['Rina', 48500000], ['Dimas', 52300000], ['Sari', 39800000], ['Bayu', 58900000], ['Lala', 61000000], ['Tono', 27400000], ['Wulan', 44100000], ['Fajar', 35600000]], [null, RP]), [['E1', H('Top 3')]]), size: [11, 6], widths: [64, 104, 24, 24, 80], answer: 'E2', requires: ['SORTBY', 'SEQUENCE'], solution: '=INDEX(SORTBY(A2:A9,B2:B9,-1),SEQUENCE(3))', hint: 'INDEX(SORTBY(nama, penjualan, -1), SEQUENCE(3))', explain: 'Ubah angka penjualan Tono menjadi 70 juta, dan daftar Top 3 langsung berubah tanpa perlu mengurutkan ulang.' },
        ];
      })(),
      quiz: [
        { q: 'Nilai: 90, 85, 85, 70. Dengan =COUNTIF(range,">"&B2)+1, peringkat nilai 70 adalah…', options: ['3', '4', '2', '5'], answer: 1, explain: 'Ada 3 nilai yang lebih besar dari 70, jadi peringkatnya 3 + 1 = 4.' },
        { q: 'Kamu ingin peringkat waktu lari tercepat (detik terkecil = 1). Bagian yang diubah adalah…', options: ['+1 menjadi −1', '">" menjadi "<"', 'COUNTIF menjadi SUMIF', 'Range tidak dikunci'], answer: 1, explain: 'Hitung berapa waktu yang lebih kecil, karena yang lebih kecil lebih cepat.' },
        { q: 'Mengapa daftar Top 5 dengan rumus lebih baik daripada mengurutkan manual?', options: ['Lebih cepat dicetak', 'Ikut berubah otomatis saat data berubah', 'Tidak butuh data', 'Menghapus nilai seri'], answer: 1, explain: 'Rumus dihitung ulang setiap data berubah, jadi daftar tidak pernah basi.' },
      ],
    },
    {
      id: 'analisis-pareto',
      level: 'mahir',
      title: 'Analisis Pareto dan klasifikasi ABC',
      summary: 'Menemukan sedikit produk yang menghasilkan sebagian besar uang, supaya kamu tahu mana yang harus dijaga.',
      minutes: 20,
      goals: ['Mengurutkan produk dari yang paling menghasilkan', 'Menghitung persen yang terkumpul dan membaginya ke kelas A, B, C', 'Menghitung sumbangan beberapa produk teratas'],
      body: `
<p>Coba perhatikan warung kopi. Menunya 20, tapi yang laku keras biasanya itu-itu saja. Sedikit menu menghasilkan sebagian besar uangnya. Pola ini disebut <strong>Pareto</strong>, atau aturan 80/20.</p>
<p>Angkanya tidak harus persis 80/20. Yang penting, kamu tahu produk mana yang stoknya tidak boleh sampai habis.</p>

<h2>Langkah 1: urutkan dari yang terbesar</h2>
<p>Beri peringkat dulu, lalu urutkan datanya dari peringkat 1 ke bawah.</p>
<div data-demo="0"></div>

<h2>Langkah 2: porsi kumulatif</h2>
<p>Sekarang hitung: sampai produk ini, sudah terkumpul berapa persen dari total? Istilahnya <strong>porsi kumulatif</strong>. Rumusnya total berjalan dibagi total semuanya:</p>
<div data-demo="1"></div>
<p>Kopi Susu saja sudah 44%. Ditambah Latte, jadi 74%. Dua menu sudah menghasilkan hampir tiga perempat penjualan.</p>

<h2>Langkah 3: kelas A, B, C</h2>
<p>Dari persen tadi, bagi produknya menjadi tiga kelas:</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Kelas</th><th>Persen yang terkumpul</th><th>Yang dilakukan</th></tr></thead>
<tbody>
<tr><td>A</td><td>sampai 80%</td><td>Produk andalan. Stok jangan sampai kosong.</td></tr>
<tr><td>B</td><td>80% sampai 95%</td><td>Cukup dicek sebulan sekali.</td></tr>
<tr><td>C</td><td>di atas 95%</td><td>Pesan secukupnya, atau pertimbangkan untuk dikurangi.</td></tr>
</tbody></table></div>
<pre class="syntax"><code>=IFS(C2&lt;=80%, "A", C2&lt;=95%, "B", TRUE, "C")</code></pre>
<p>Batas 80% dan 95% hanya kebiasaan umum. Boleh kamu ubah sesuai usahamu.</p>

<h2>Kontribusi N item teratas</h2>
<p>Mau membuat kalimat seperti "3 dari 10 produk menyumbang 62% penjualan"? Pakai <code>LARGE</code>, yang mengambil angka terbesar ke-1, ke-2, dan seterusnya:</p>
<pre class="syntax"><code>=SUM(LARGE(B2:B11, SEQUENCE(3))) / SUM(B2:B11)</code></pre>
<p>Dibaca: "jumlahkan 3 angka terbesar, lalu bagi dengan total semuanya". Datanya tidak perlu diurutkan dulu. Kalimat seperti itu jauh lebih mudah dipahami atasan daripada tabel panjang.</p>
<aside class="note"><p class="note-label">Banyak laku atau banyak uang?</p><p>Produk murah bisa paling banyak terjual, tapi produk mahal yang paling banyak menghasilkan uang. Pilih ukurannya sesuai keputusan yang mau kamu ambil.</p></aside>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Urutkan dari yang terbesar, lalu hitung persen yang terkumpul.</li>
<li>Kelas A adalah produk yang paling harus dijaga.</li>
<li>80/20 adalah pola yang sering muncul, bukan aturan pasti.</li>
</ul></div>
`,
      exercises: (function () {
        const produk = [['Kopi Susu', 18400000], ['Americano', 6200000], ['Croissant', 3100000], ['Latte', 12600000], ['Teh Tarik', 4800000], ['Matcha', 9300000], ['Roti Bakar', 2400000], ['Cokelat', 5700000], ['Air Mineral', 900000], ['Donat', 1600000]];
        const sorted = produk.slice().sort((a, b) => b[1] - a[1]);
        const acak = () => table(['Produk', 'Penjualan', 'Peringkat'], produk, [null, RP]);
        const urut = (extra) => table(['Produk', 'Penjualan', 'Kumulatif', 'Kelas'], sorted.map((r, i) => (extra ? [r[0], r[1], extra[i]] : r)), [null, RP, PCT]);
        const cum = [];
        const total = sorted.reduce((s, r) => s + r[1], 0);
        sorted.reduce((s, r, i) => { cum[i] = (s + r[1]) / total; return s + r[1]; }, 0);
        const common = { size: [13, 7], widths: [96, 96, 80, 56, 24, 120, 72] };
        return [
          Object.assign({ title: 'Peringkat penjualan', prompt: 'Di <code>C2</code>, beri peringkat Penjualan setiap produk dengan RANK.EQ, peringkat 1 untuk yang terbesar. Diuji sampai <code>C11</code>.', data: acak(), answer: 'C2', fill: 'C11', solution: '=RANK.EQ(B2,$B$2:$B$11)', requires: ['RANK.EQ'], hint: 'RANK.EQ(B2, $B$2:$B$11). Kunci range-nya.', explain: 'Kopi Susu peringkat 1, Latte 2, Matcha 3. Air Mineral di peringkat 10.' }, common),
          Object.assign({ title: 'Porsi kumulatif', prompt: 'Data sudah diurutkan dari penjualan terbesar. Di <code>C2</code>, hitung sudah berapa persen dari total penjualan yang terkumpul sampai baris itu (porsi kumulatif). Diuji sampai <code>C11</code>.', data: urut(), answer: 'C2', fill: 'C11', answerFormat: PCT, solution: '=SUM($B$2:B2)/SUM($B$2:$B$11)', requires: ['SUM'], hint: 'Total berjalan SUM($B$2:B2) dibagi total keseluruhan SUM($B$2:$B$11).', explain: 'Tiga produk teratas sudah mencapai 62%, empat produk teratas 72%, dan produk kelima membuat porsinya melewati 80%.' }, common),
          Object.assign({ title: 'Kelas ABC', prompt: 'Porsi kumulatif ada di kolom C. Di <code>D2</code>, tulis "A" jika porsi kumulatif paling banyak 80%, "B" jika paling banyak 95%, selain itu "C". Diuji sampai <code>D11</code>.', data: urut(cum), answer: 'D2', fill: 'D11', solution: '=IFS(C2<=80%,"A",C2<=95%,"B",TRUE,"C")', requires: ['IFS'], hint: 'IFS dengan syarat dari yang paling kecil: C2<=80%, lalu C2<=95%, lalu TRUE.', explain: 'Empat produk masuk kelas A, tiga produk kelas B, dan tiga produk kelas C.' }, common),
          Object.assign({ title: 'Kontribusi 3 teratas', prompt: 'Data belum diurutkan. Di <code>F2</code>, hitung porsi total penjualan dari 3 produk terlaris memakai LARGE.', data: putAll(acak(), [['E2', 'Porsi 3 teratas']]), answer: 'F2', answerFormat: '0.0%', solution: '=SUM(LARGE(B2:B11,SEQUENCE(3)))/SUM(B2:B11)', requires: ['LARGE'], hint: 'LARGE(B2:B11, SEQUENCE(3)) memberi tiga nilai terbesar. Jumlahkan, lalu bagi total.', explain: 'Sekitar 62,0%. Tiga dari sepuluh produk menyumbang hampir dua pertiga penjualan.' }, common),
        ];
      })(),
      quiz: [
        { q: '=RANK.EQ(B2,$B$2:$B$11) memberi peringkat 1 untuk…', options: ['Nilai terkecil', 'Nilai terbesar', 'Baris pertama', 'Nilai yang paling sering muncul'], answer: 1, explain: 'Tanpa argumen urutan, RANK.EQ mengurutkan dari yang terbesar.' },
        { q: 'Kenapa rumus porsi kumulatif memakai $B$2:B2?', options: ['Supaya awal range tetap dan akhirnya ikut turun saat disalin', 'Supaya hasilnya persen', 'Karena SUM membutuhkan tanda $', 'Supaya baris 2 tidak ikut dihitung'], answer: 0, explain: 'Range yang tumbuh ini menghasilkan total berjalan.' },
        { q: 'Analisis berdasarkan unit dan berdasarkan rupiah memberi daftar kelas A yang berbeda. Sikap yang tepat?', options: ['Salah satunya pasti keliru', 'Pilih ukuran sesuai keputusan yang mau diambil', 'Rata-ratakan keduanya', 'Selalu pakai unit'], answer: 1, explain: 'Keputusan gudang cocok dengan unit, keputusan pendapatan cocok dengan rupiah atau laba.' },
      ],
    },
    {
      id: 'analisis-tren',
      level: 'mahir',
      title: 'Analisis tren dan pertumbuhan',
      summary: 'Membaca naik-turunnya penjualan dengan benar, tanpa panik dan tanpa terlalu cepat senang.',
      minutes: 20,
      goals: ['Membuat total yang terus bertambah setiap bulan', 'Menghitung naik-turun dibanding bulan lalu dan tahun lalu', 'Membedakan kenaikan sungguhan dari pengaruh musim'],
      body: `
<p>Penjualan Maret 120 juta. Bagus atau jelek? Belum tahu, karena belum ada pembandingnya. Angka baru punya arti kalau dibandingkan.</p>
<p>Di sini kamu belajar membuat pembanding itu.</p>

<h2>Total berjalan</h2>
<p>Seperti celengan: setiap bulan ditambah, dan kamu ingin tahu isinya sekarang berapa. Kuncinya, awal datanya dikunci dengan <code>$</code>, ujungnya dibiarkan ikut turun.</p>
<div data-demo="0"></div>
<p>Di baris 4, rumusnya menjadi <code>=SUM($B$2:B4)</code>, yaitu dari Januari sampai Maret.</p>

<h2>Pertumbuhan dari periode sebelumnya</h2>
<p>Rumusnya sama seperti persen perubahan: angka baru dikurangi angka lama, dibagi angka lama. Membandingkan dengan bulan lalu sering disingkat MoM (<em>month over month</em>).</p>
<div data-demo="1"></div>
<p>Bulan pertama dibiarkan kosong, karena tidak ada pembandingnya. Jangan diisi 0%, sebab 0% berarti "tidak berubah".</p>
<p>Bisa juga dibandingkan dengan bulan yang sama tahun lalu, misalnya Maret tahun ini dan Maret tahun lalu. Ini disebut YoY (<em>year over year</em>). Kalau datamu bulanan ke bawah, bandingkan dengan 12 baris di atasnya: <code>=(B14-B2)/B2</code>.</p>

<h2>Rata-rata bergerak meredam naik-turun</h2>
<p>Penjualan bulanan bisa naik-turun karena hal kecil, seperti promo atau banyaknya tanggal merah. Supaya arahnya lebih kelihatan, ambil rata-rata 3 bulan terakhir, lalu geser terus ke bawah:</p>
<div data-demo="2"></div>
<p>Di grafik, buat garis data asli tipis dan garis rata-ratanya tebal. Arahnya langsung terlihat.</p>

<h2>Hati-hati dengan musim</h2>
<p>Penjualan baju naik 40% menjelang Lebaran. Hebat? Belum tentu. Hampir setiap tahun memang begitu. Untuk usaha yang ramai di waktu tertentu, bandingkan dengan <strong>musim yang sama tahun lalu</strong>, bukan dengan bulan lalu.</p>
<p>Karena Lebaran maju beberapa hari setiap tahun, pastikan yang kamu bandingkan memang sama-sama masa menjelang Lebaran.</p>
<aside class="note note--warn"><p class="note-label">Persen besar dari angka kecil</p><p>Naik dari 2 menjadi 6 barang berarti naik 200%. Terdengar luar biasa, padahal hanya bertambah 4 barang. Selalu tulis angka aslinya di samping persennya.</p></aside>

<h2>Rangkuman tren dalam satu angka</h2>
<p>Ada yang bertanya, "Rata-rata naik berapa persen per bulan?" Jangan merata-ratakan persennya, karena kenaikan bulan ini dihitung dari hasil bulan sebelumnya. Cukup pakai angka pertama dan angka terakhir:</p>
<pre class="syntax"><code>=(B13/B2)^(1/11) - 1</code></pre>
<ul>
<li><code>B13/B2</code>: angka terakhir dibagi angka pertama.</li>
<li><code>11</code>: dari bulan ke-1 sampai bulan ke-12 ada 11 kali kenaikan.</li>
</ul>
<p>Jawabannya berarti: "kalau naiknya selalu sama, setiap bulan naik sekian persen". Istilah yang sering dipakai di laporan adalah CAGR, atau pertumbuhan majemuk.</p>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Total berjalan: <code>=SUM($B$2:B2)</code>.</li>
<li>Usaha musiman: bandingkan dengan tahun lalu.</li>
<li>Tulis persen bersama angka aslinya.</li>
</ul></div>
`,
      exercises: (function () {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
        const vals = [182, 175, 214, 198, 236, 251, 229, 244, 268, 259, 287, 342].map((v) => v * 1000000);
        const data = () => table(['Bulan', 'Penjualan', 'Kumulatif', 'MoM', 'Rata-rata 3 bln'], months.map((m, i) => [m, vals[i]]), [null, RP]);
        const common = { size: [15, 7], widths: [56, 104, 112, 64, 112] };
        return [
          Object.assign({ title: 'Total berjalan', prompt: 'Di <code>C2</code>, hitung total penjualan dari Januari sampai bulan itu. Diuji sampai <code>C13</code>.', data: data(), answer: 'C2', fill: 'C13', answerFormat: RP, requires: ['SUM'], solution: '=SUM($B$2:B2)', hint: 'SUM dengan awal range dikunci ($B$2) dan ujung range tidak dikunci (B2).', explain: 'C13 sama dengan total setahun.' }, common),
          Object.assign({ title: 'Pertumbuhan bulan ke bulan', prompt: 'Mulai <code>D3</code>, hitung persen pertumbuhan penjualan dibanding bulan sebelumnya. Januari dibiarkan kosong. Diuji sampai <code>D13</code>.', data: data(), answer: 'D3', fill: 'D13', answerFormat: PCT, solution: '=(B3-B2)/B2', hint: '(bulan ini − bulan lalu) ÷ bulan lalu', explain: 'Februari, April, Juli, dan Oktober negatif. Tanpa rata-rata bergerak, penurunan ini bisa terlihat mengkhawatirkan.' }, common),
          Object.assign({ title: 'Rata-rata bergerak 3 bulan', prompt: 'Mulai <code>E4</code>, hitung rata-rata penjualan 3 bulan terakhir (bulan itu dan dua bulan sebelumnya). Diuji sampai <code>E13</code>.', data: data(), answer: 'E4', fill: 'E13', answerFormat: RP, requires: ['AVERAGE'], solution: '=AVERAGE(B2:B4)', hint: 'Di E4, rata-ratakan B2:B4. Jangan kunci range-nya supaya ikut bergeser.', explain: 'Rata-rata bergerak naik setiap bulan, artinya trennya naik meski ada bulan yang turun.' }, common),
        ];
      })(),
      quiz: [
        { q: 'Rumus total berjalan yang benar di C2, lalu disalin ke bawah?', options: ['=SUM(B2:B2)', '=SUM($B$2:B2)', '=SUM($B$2:$B$2)', '=SUM(B$2:$B2)'], answer: 1, explain: 'Awal range dikunci, ujungnya ikut bergeser, sehingga range-nya tumbuh.' },
        { q: 'Toko baju mencatat kenaikan 60% di bulan menjelang Idulfitri. Pembanding yang paling adil adalah…', options: ['Bulan sebelumnya', 'Bulan yang sama tahun lalu', 'Rata-rata semua bulan', 'Bulan terendah'], answer: 1, explain: 'Perbandingan tahun ke tahun menghilangkan pengaruh musim yang terulang.' },
        { q: 'Mengapa sel MoM untuk bulan pertama sebaiknya dikosongkan, bukan 0%?', options: ['Supaya grafik lebih rapi', '0% berarti tidak berubah, padahal datanya tidak ada', 'Excel tidak bisa menghitungnya', 'Supaya total benar'], answer: 1, explain: 'Tidak ada data pembanding bukan berarti tidak ada perubahan.' },
      ],
    },
    {
      id: 'fungsi-keuangan',
      level: 'mahir',
      title: 'Fungsi keuangan: cicilan, tabungan, NPV, dan IRR',
      summary: 'Menghitung cicilan, tabungan, dan apakah sebuah usaha layak dimodali.',
      minutes: 24,
      goals: ['Menyamakan bunga dan jangka waktu sebelum menghitung', 'Menghitung cicilan dan hasil tabungan', 'Menilai apakah sebuah proyek menguntungkan'],
      body: `
<p>Pilih mana: dapat 10 juta hari ini, atau 10 juta tahun depan? Hampir semua orang memilih hari ini, karena uangnya bisa ditabung dan bertambah.</p>
<p>Jadi nilai uang dipengaruhi waktu. Semua fungsi di pelajaran ini berangkat dari situ.</p>

<h2>Dua aturan sebelum mulai</h2>
<ol>
<li><strong>Samakan satuannya.</strong> Cicilannya bulanan, jadi bunganya juga harus per bulan. Bunga 9% per tahun ditulis <code>9%/12</code>, dan 3 tahun ditulis 36 bulan.</li>
<li><strong>Perhatikan minusnya.</strong> Uang keluar dari kantongmu ditulis minus, uang masuk ditulis plus. Kalau hasilnya tampil minus, jangan panik. Rumusnya belum tentu salah.</li>
</ol>

<h2>Cicilan dengan PMT</h2>
<p>Pinjam 120 juta, bunga 9% per tahun, dicicil 36 bulan. Per bulan bayar berapa?</p>
<div data-demo="0"></div>
<p>Isi <code>PMT</code> ada tiga: bunga per bulan, berapa kali mencicil, dan besar pinjamannya. Hasilnya sekitar 3,82 juta per bulan. Selama 36 bulan totalnya sekitar 137,4 juta, jadi bunganya sekitar 17,4 juta.</p>
<aside class="note note--warn"><p class="note-label">Tanya dulu: bunga flat atau efektif?</p><p><code>PMT</code> memakai bunga <strong>efektif</strong>, yang dihitung dari sisa utang yang makin kecil. Banyak kredit kendaraan memakai bunga <strong>flat</strong>, yang dihitung dari pinjaman awal terus-menerus. Dengan angka 9% yang sama, bunga flat untuk pinjaman tadi menjadi 32,4 juta, hampir dua kali lipat.</p></aside>

<h2>Tabungan dengan FV</h2>
<p>Menabung 1 juta per bulan selama 2 tahun, dengan hasil 6% per tahun. Akhirnya jadi berapa?</p>
<pre class="syntax"><code>=FV(6%/12, 24, -1000000)</code></pre>
<p>Hasilnya sekitar 25,4 juta. Setorannya ditulis minus karena uangnya keluar dari kantongmu.</p>
<p>Kebalikannya adalah <code>PV</code>: uang yang akan diterima nanti, kalau dihitung dengan nilai hari ini jadi berapa.</p>

<h2>Menilai proyek dengan NPV</h2>
<p>Beli mesin 500 juta, lalu setiap tahun menghasilkan uang selama 5 tahun. Untung atau tidak? Jangan langsung dijumlahkan, karena uang 5 tahun lagi nilainya lebih kecil daripada uang sekarang.</p>
<p><code>NPV</code> mengubah semua uang masa depan itu menjadi nilai hari ini. Kamu menentukan persennya, misalnya 10%, yaitu hasil minimal yang kamu harapkan:</p>
<div data-demo="1"></div>
<p>Cara membacanya: kalau hasilnya <strong>plus</strong>, proyeknya menghasilkan lebih dari 10% per tahun. Kalau <strong>minus</strong>, belum sampai.</p>
<p>Perhatikan bahwa modal awal (B2) ditulis di luar kurung. Excel menganggap angka pertama di dalam NPV baru terjadi setahun lagi, sedangkan modal keluar hari ini.</p>

<h2>IRR: imbal hasil proyek</h2>
<p>"Jadi proyek ini hasilnya berapa persen per tahun?" Itu dijawab <code>IRR</code>:</p>
<pre class="syntax"><code>=IRR(B2:B7)</code></pre>
<p>Kali ini modal awalnya ikut dimasukkan. Kalau IRR-nya 15% dan target minimalmu 10%, proyeknya melewati target.</p>
<p>Untuk membandingkan proyek kecil dan proyek besar, lihat NPV juga. Proyek kecil bisa punya persen tinggi, padahal uang yang dihasilkan sedikit.</p>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Cicilan bulanan berarti bunga tahunan dibagi 12.</li>
<li><code>PMT</code> untuk cicilan, <code>FV</code> untuk tabungan.</li>
<li>NPV plus berarti hasilnya di atas target.</li>
</ul></div>
`,
      exercises: (function () {
        const pinjaman = () => table(['Keterangan', 'Nilai'], [['Pokok pinjaman', 120000000], ['Bunga per tahun', 0.09], ['Tenor (bulan)', 36], [null, null], ['Cicilan per bulan']], [null, RP]);
        const fixPct = (data, addr) => put(data, addr, { v: 0.09, f: PCT });
        const tabungan = () => putAll(table(['Keterangan', 'Nilai'], [['Setoran per bulan', 1000000], ['Imbal hasil per tahun', 0.06], ['Lama (bulan)', 24], [null, null], ['Saldo akhir']], [null, RP]), [['B3', { v: 0.06, f: PCT }]]);
        const kas = [-500000000, 120000000, 150000000, 150000000, 160000000, 170000000];
        const proyek = () => putAll(table(['Tahun', 'Arus kas'], kas.map((v, i) => [i, v]), [null, RP]), [['D1', H('Keterangan')], ['E1', H('Nilai')], ['D2', 'Biaya modal'], ['E2', { v: 0.1, f: PCT }]]);
        const common = { size: [10, 6], widths: [140, 120, 24, 110, 110] };
        return [
          Object.assign({ title: 'Cicilan bulanan', prompt: 'Di <code>B6</code>, hitung cicilan bulanan pinjaman dengan PMT. Bunga di <code>B3</code> adalah bunga per tahun, cicilannya bulanan.', data: fixPct(pinjaman(), 'B3'), answer: 'B6', answerFormat: RP, solution: '=PMT(B3/12,B4,-B2)', requires: ['PMT'], hint: 'Bunga per bulan B3/12, jumlah periode B4, dan pokok -B2 supaya hasilnya positif.', explain: 'Sekitar 3.815.968 per bulan. Totalnya selama 36 bulan sekitar 137,4 juta, jadi bunganya sekitar 17,4 juta.' }, common),
          Object.assign({ title: 'Saldo tabungan', prompt: 'Di <code>B6</code>, hitung saldo tabungan setelah 24 bulan dengan FV. Imbal hasil di <code>B3</code> per tahun, setorannya setiap bulan.', data: tabungan(), answer: 'B6', answerFormat: RP, solution: '=FV(B3/12,B4,-B2)', requires: ['FV'], hint: 'FV(B3/12, B4, -B2).', explain: 'Sekitar 25.431.955. Total setoran 24 juta, sisanya sekitar 1,4 juta adalah hasil bunganya.' }, common),
          Object.assign({ title: 'NPV proyek', prompt: 'Investasi awal tahun 0 ada di <code>B2</code>, arus kas tahun 1 sampai 5 di <code>B3:B7</code>, target hasil minimal (biaya modal) di <code>E2</code>. Di <code>E4</code>, hitung NPV proyek.', data: putAll(proyek(), [['D4', 'NPV']]), answer: 'E4', answerFormat: RP, solution: '=NPV(E2,B3:B7)+B2', requires: ['NPV'], hint: 'NPV hanya untuk tahun 1 sampai 5, lalu tambahkan B2 di luar fungsi.', explain: 'Sekitar 60,6 juta, positif. Dengan biaya modal 10%, proyek ini layak dipertimbangkan.' }, common),
          Object.assign({ title: 'IRR proyek', prompt: 'Di <code>E5</code>, hitung IRR proyek dari semua arus kas, termasuk investasi awal.', data: putAll(proyek(), [['D5', 'IRR']]), answer: 'E5', answerFormat: '0.0%', solution: '=IRR(B2:B7)', requires: ['IRR'], hint: 'IRR(B2:B7), mulai dari tahun 0.', explain: 'Sekitar 14,4%, lebih tinggi dari biaya modal 10%. Kesimpulannya sejalan dengan NPV yang positif.' }, common),
        ];
      })(),
      quiz: [
        { q: 'Bunga 12% per tahun, cicilan bulanan selama 2 tahun. Argumen PMT yang tepat?', options: ['PMT(12%, 2, ...)', 'PMT(12%/12, 24, ...)', 'PMT(12%, 24, ...)', 'PMT(1%, 2, ...)'], answer: 1, explain: 'Bunga dan periode harus dalam satuan yang sama: bulanan.' },
        { q: 'Kenapa investasi awal tahun 0 ditambahkan di luar fungsi NPV?', options: ['NPV tidak menerima angka negatif', 'NPV menganggap arus kas pertama terjadi di akhir periode 1', 'Supaya hasilnya persen', 'Tidak ada alasannya'], answer: 1, explain: 'Kalau dimasukkan ke range, investasi awal ikut didiskon satu periode.' },
        { q: 'Proyek punya IRR 8% dan biaya modal perusahaan 10%. Artinya…', options: ['Proyek menghasilkan lebih dari biaya modalnya', 'Proyek menghasilkan kurang dari biaya modalnya, sehingga NPV-nya negatif', 'NPV pasti nol', 'IRR tidak bisa dibandingkan dengan biaya modal'], answer: 1, explain: 'Bila IRR di bawah biaya modal, NPV pada biaya modal itu negatif.' },
      ],
    },
    {
      id: 'power-query',
      level: 'mahir',
      title: 'Power Query dan alur kerja dashboard',
      summary: 'Merapikan data sekali, lalu bulan depan cukup klik Refresh.',
      minutes: 18,
      goals: ['Tahu kegunaan Power Query', 'Mengenal langkah merapikan yang paling sering dipakai', 'Menyusun dashboard yang mudah diperbarui'],
      body: `
<p>Setiap awal bulan kamu menerima file baru, lalu mengulang hal yang sama: hapus kolom, rapikan nama, gabungkan dengan bulan lalu. Membosankan, dan gampang ada yang terlewat.</p>
<p><strong>Power Query</strong> mengingat langkah-langkahmu. Kamu mengerjakannya sekali. Bulan berikutnya cukup klik <em>Refresh</em>.</p>
<figure class="fig" data-fig="pq-pipeline"></figure>

<h2>Memulai</h2>
<ol>
<li>Buka <em>Data → Get Data</em>.</li>
<li>Pilih asal datanya: file Excel, CSV, atau satu folder berisi banyak file.</li>
<li>Klik <em>Transform Data</em>. Jendela Power Query terbuka.</li>
</ol>
<p>Di sebelah kanan ada daftar <strong>Applied Steps</strong>. Anggap saja ini resep masakan: semua yang kamu lakukan dicatat berurutan. Salah langkah? Hapus langkah itu dari daftar. File aslimu tidak pernah berubah.</p>

<h2>Langkah yang paling sering dipakai</h2>
<div class="table-wrap"><table class="data">
<thead><tr><th>Menu</th><th>Gunanya</th></tr></thead>
<tbody>
<tr><td>Change Type</td><td>Memastikan tanggal terbaca sebagai tanggal, angka sebagai angka</td></tr>
<tr><td>Remove Columns / Rows</td><td>Membuang kolom atau baris yang tidak dipakai</td></tr>
<tr><td>Trim</td><td>Membuang spasi berlebih</td></tr>
<tr><td>Split Column</td><td>Memecah "JKT-0142" menjadi dua kolom</td></tr>
<tr><td>Append Queries</td><td>Menumpuk data yang kolomnya sama, misalnya Januari dan Februari</td></tr>
<tr><td>Merge Queries</td><td>Mengambil kolom dari tabel lain, seperti VLOOKUP</td></tr>
<tr><td>Unpivot Columns</td><td>Mengubah kolom Jan, Feb, Mar menjadi baris ke bawah</td></tr>
</tbody></table></div>
<p>Unpivot paling berguna untuk tabel yang melebar ke samping. Setelah dibuat memanjang ke bawah, datanya jadi mudah diolah dengan PivotTable.</p>
<p>Kalau sudah selesai, klik <em>Close &amp; Load</em>. Hasilnya muncul sebagai tabel di sheet baru.</p>

<h2>Menyusun dashboard yang bisa di-refresh</h2>
<p>Dashboard adalah satu halaman yang menampilkan angka-angka penting. Susun dari belakang ke depan:</p>
<ol>
<li><strong>Data asli.</strong> Jangan diubah dengan tangan.</li>
<li><strong>Power Query.</strong> Merapikan datanya.</li>
<li><strong>Sheet hitungan.</strong> PivotTable atau rumus.</li>
<li><strong>Sheet dashboard.</strong> Beberapa angka utama dan 2 sampai 4 grafik.</li>
</ol>
<p>Bulan depan, ganti file datanya lalu klik <em>Data → Refresh All</em>. Semuanya ikut berubah.</p>
<aside class="note"><p class="note-label">Sebelum membuat dashboard</p><p>Tulis dulu 2 atau 3 pertanyaan yang ingin dijawab, misalnya "Kota mana yang turun bulan ini?" Kalau sebuah grafik tidak menjawab salah satunya, tidak perlu dipasang. Taruh angka terpenting di kiri atas.</p></aside>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Rapikan sekali, lalu cukup Refresh.</li>
<li>Append menumpuk ke bawah, Merge menambah kolom.</li>
<li>Mulai dashboard dari pertanyaannya, bukan dari grafiknya.</li>
</ul></div>
`,
      exercises: [],
      quiz: [
        { q: 'Di mana langkah-langkah transformasi Power Query tercatat?', options: ['Formula Bar', 'Applied Steps', 'Name Manager', 'Status Bar'], answer: 1, explain: 'Setiap langkah ada di panel Applied Steps dan bisa diubah kapan saja.' },
        { q: 'Tabel punya kolom Jan, Feb, Mar, …, Des. Transformasi untuk mengubahnya menjadi kolom Bulan dan Nilai adalah…', options: ['Append', 'Merge', 'Unpivot Columns', 'Split Column'], answer: 2, explain: 'Unpivot mengubah kolom-kolom menjadi baris.' },
        { q: 'Apa yang dilakukan saat data bulan baru tersedia, jika dashboard dibangun dengan Power Query?', options: ['Membuat ulang semua grafik', 'Mengganti atau menambah file sumber, lalu Refresh All', 'Menyalin data secara manual', 'Membuat PivotTable baru'], answer: 1, explain: 'Langkah transformasi dijalankan ulang secara otomatis.' },
      ],
    },
    {
      id: 'studi-kasus',
      level: 'mahir',
      title: 'Studi kasus: dari pertanyaan bisnis ke rekomendasi',
      summary: 'Memakai semua yang sudah kamu pelajari untuk menjawab satu pertanyaan kerja dari awal sampai akhir.',
      minutes: 25,
      goals: ['Mengubah pertanyaan yang umum menjadi pertanyaan yang bisa dihitung', 'Membuat satu tabel ringkasan yang menjawabnya', 'Menulis kesimpulan dengan jujur'],
      body: `
<p>Kamu sudah kenal banyak rumus. Di tempat kerja, yang dinilai bukan berapa banyak rumus yang kamu hafal, tapi apakah pertanyaannya terjawab.</p>
<p>Mari kita kerjakan satu kasus bersama, langkah demi langkah.</p>

<h2>Situasinya</h2>
<p>Kamu bekerja di toko online. Manajermu berkata: <em>"Banyak yang mengeluh soal pengiriman. Kurir mana yang harus kita kurangi?"</em></p>

<h2>Langkah 1: perjelas pertanyaannya</h2>
<p>"Banyak mengeluh" belum bisa dihitung. Ubah dulu menjadi pertanyaan yang jawabannya angka:</p>
<ol>
<li>Rata-rata berapa hari setiap kurir mengantar?</li>
<li>Berapa persen pesanannya yang telat (lebih dari 3 hari)?</li>
<li>Berapa rata-rata rating dari pelanggan?</li>
<li>Apakah pesanannya cukup banyak untuk dibandingkan?</li>
</ol>

<h2>Langkah 2: periksa datanya</h2>
<p>Jangan langsung menghitung. Cek dulu:</p>
<ul>
<li>Ada lama kirim yang kosong?</li>
<li>Ada pesanan yang tercatat dua kali?</li>
<li>Ada nama kurir yang ejaannya beda, seperti "JNE" dan "jne "?</li>
<li>Ada pesanan yang dibatalkan? Keluarkan dari hitungan, dan catat jumlahnya.</li>
</ul>

<h2>Langkah 3: buat tabel ringkasan</h2>
<p>Tulis nama kurir di satu kolom, lalu isi angkanya di sebelahnya. Mulai dari rata-rata lama kirim:</p>
<div data-demo="0"></div>
<p>Lalu persen yang telat:</p>
<div data-demo="1"></div>
<p>Rating dihitung dengan cara yang sama memakai <code>AVERAGEIF</code>, dan jumlah pesanan memakai <code>COUNTIF</code>. Satu tabel kecil ini sudah menjawab keempat pertanyaan tadi.</p>

<h2>Langkah 4: tulis temuan dengan jujur</h2>
<p>Tulis tiga hal: apa yang terjadi, seberapa besar, dan apa yang belum pasti.</p>
<aside class="note"><p class="note-label">Contoh temuan</p><p>"Kurir C telat di 4 dari 5 pesanannya, paling banyak di antara tiga kurir. Ratingnya juga paling rendah. Tapi Kurir C baru mengantar 5 dari 15 pesanan bulan ini, jadi sebaiknya dipantau sebulan lagi sebelum diputuskan."</p></aside>

<h2>Korelasi bukan sebab-akibat</h2>
<p>Kurir C sering telat. Apakah kurirnya yang lambat? Belum tentu. Mungkin Kurir C lebih sering dikirim ke luar Jawa. Dua hal yang muncul bersamaan belum tentu saling menyebabkan.</p>
<p>Jadi bandingkan kurir untuk tujuan yang sama. Di laporan, pisahkan mana yang <strong>terlihat di data</strong> dan mana yang <strong>masih dugaan</strong>.</p>

<h2>Langkah 5: rekomendasi yang bisa dijalankan</h2>
<p>Saran yang baik jelas harus melakukan apa dan bagaimana mengeceknya:</p>
<ul>
<li><strong>Lakukan apa:</strong> "Pindahkan pesanan ke Jawa dari Kurir C ke Kurir A selama satu bulan."</li>
<li><strong>Cek bagaimana:</strong> "Bandingkan persen telat dan rating sebelum dan sesudahnya."</li>
<li><strong>Apa yang belum pasti:</strong> "Datanya baru satu bulan dan belum dipisah per tujuan."</li>
</ul>
<p>Mau berlatih dengan data yang lebih besar? Buka <a href="#/dataset/pesanan-online">Pesanan Toko Online</a>, berisi 500 pesanan. Hitung lama kirim dari selisih tanggal kirim dan tanggal terima, lalu ulangi langkah di atas.</p>
<div class="recap"><p class="recap-title">Yang perlu kamu ingat</p><ul>
<li>Perjelas pertanyaannya dulu, baru buka Excel.</li>
<li>Periksa data sebelum menghitung.</li>
<li>Tulis juga apa yang belum pasti.</li>
</ul></div>
`,
      exercises: (function () {
        const orders = () => putAll(table(['Pesanan', 'Kurir', 'Lama Kirim', 'Rating'], [
          ['P-01', 'Kurir A', 2, 5], ['P-02', 'Kurir B', 3, 4], ['P-03', 'Kurir C', 5, 2], ['P-04', 'Kurir A', 1, 5], ['P-05', 'Kurir B', 4, 3],
          ['P-06', 'Kurir C', 6, 2], ['P-07', 'Kurir A', 3, 4], ['P-08', 'Kurir B', 2, 5], ['P-09', 'Kurir C', 4, 3], ['P-10', 'Kurir A', 2, 4],
          ['P-11', 'Kurir B', 5, 3], ['P-12', 'Kurir C', 3, 4], ['P-13', 'Kurir A', 4, 3], ['P-14', 'Kurir B', 2, 4], ['P-15', 'Kurir C', 7, 1],
        ]), [['F1', H('Kurir')], ['G1', H('Rata-rata Kirim')], ['H1', H('% Terlambat')], ['I1', H('Rating')], ['F2', 'Kurir A'], ['F3', 'Kurir B'], ['F4', 'Kurir C']]);
        const common = { size: [18, 10], widths: [56, 72, 80, 56, 24, 72, 112, 96, 64] };
        return [
          Object.assign({ title: 'Rata-rata lama kirim', prompt: 'Di <code>G2</code>, hitung rata-rata lama kirim (hari) untuk kurir di <code>F2</code>. Diuji sampai <code>G4</code>.', data: orders(), answer: 'G2', fill: 'G4', answerFormat: '0.0', requires: ['AVERAGEIF'], solution: '=AVERAGEIF($B$2:$B$16,F2,$C$2:$C$16)', hint: 'AVERAGEIF(range_kurir, F2, range_lama_kirim). Kunci kedua range.', explain: 'Kurir C rata-rata 5 hari, sekitar dua kali lipat Kurir A.' }, common),
          Object.assign({ title: 'Persen pesanan terlambat', prompt: 'Pesanan dianggap terlambat jika lama kirim lebih dari 3 hari. Di <code>H2</code>, hitung persen pesanan terlambat untuk kurir di <code>F2</code>. Diuji sampai <code>H4</code>.', data: orders(), answer: 'H2', fill: 'H4', answerFormat: PCT, requires: ['COUNTIFS', 'COUNTIF'], solution: '=COUNTIFS($B$2:$B$16,F2,$C$2:$C$16,">3")/COUNTIF($B$2:$B$16,F2)', hint: 'Jumlah pesanan kurir itu yang lama kirimnya ">3", dibagi jumlah semua pesanan kurir itu.', explain: 'Kurir C terlambat di 4 dari 5 pesanan (80%). Ingat batasannya: hanya 5 pesanan.' }, common),
          Object.assign({ title: 'Rata-rata rating', prompt: 'Di <code>I2</code>, hitung rata-rata rating pelanggan untuk kurir di <code>F2</code>. Diuji sampai <code>I4</code>.', data: orders(), answer: 'I2', fill: 'I4', answerFormat: '0.0', requires: ['AVERAGEIF'], solution: '=AVERAGEIF($B$2:$B$16,F2,$D$2:$D$16)', hint: 'Sama seperti rata-rata lama kirim, tetapi range yang dirata-rata adalah kolom D.', explain: 'Kurir dengan pengiriman paling lama juga punya rating terendah. Itu hubungan yang terlihat di data, belum tentu sebab-akibat.' }, common),
        ];
      })(),
      quiz: [
        { q: 'Manajer bertanya "kurir mana yang jelek?". Langkah pertama yang tepat adalah…', options: ['Langsung membuat grafik', 'Mengubahnya menjadi metrik terukur seperti % terlambat dan rating', 'Menghapus data yang aneh', 'Memilih kurir dengan pesanan paling sedikit'], answer: 1, explain: 'Pertanyaan yang belum terukur tidak bisa dijawab dengan data.' },
        { q: 'Kurir C terlambat 80%, tetapi hanya mengantar 5 pesanan. Cara melaporkannya yang paling jujur?', options: ['Kurir C pasti kurir terburuk', 'Sebutkan 80% bersama jumlah pesanannya, dan bahwa sampelnya kecil', 'Jangan dilaporkan', 'Bulatkan menjadi 100%'], answer: 1, explain: 'Persentase dari sampel kecil mudah berubah. Pembaca perlu tahu dasarnya.' },
        { q: 'Kurir yang lambat juga ratingnya rendah. Kesimpulan yang tepat adalah…', options: ['Lambatnya kurir pasti penyebab rating rendah', 'Keduanya berhubungan, tetapi penyebabnya perlu diperiksa, misalnya tujuan pengiriman', 'Rating tidak berguna', 'Data salah'], answer: 1, explain: 'Hubungan di data belum membuktikan sebab-akibat.' },
      ],
    },
  ];

  lessons.forEach((l, i) => { l.index = i; l.no = i + 1; });

  global.CURRICULUM = { levels, lessons, datasets: { SALES_ROWS }, kit: { table, put, putAll, H, RP, DT, PCT } };
})(window);
