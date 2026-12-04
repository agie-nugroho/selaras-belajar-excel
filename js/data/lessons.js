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
    { id: 'pemula', num: 'I', name: 'Pemula', desc: 'Mengenal lembar kerja, mengisi data, menulis rumus pertama, dan memakai fungsi dasar.' },
    { id: 'menengah', num: 'II', name: 'Menengah', desc: 'Logika IF, fungsi berkondisi, teks, tanggal, VLOOKUP, tabel, dan visualisasi.' },
    { id: 'mahir', num: 'III', name: 'Mahir', desc: 'INDEX-MATCH, XLOOKUP, dynamic array, SUMPRODUCT, LET, PivotTable, dan Power Query.' },
  ];

  /* ---------------- Pelajaran ---------------- */

  const lessons = [
    /* ========================== PEMULA ========================== */
    {
      id: 'antarmuka',
      level: 'pemula',
      title: 'Mengenal lembar kerja Excel',
      summary: 'Workbook, worksheet, sel, range, dan bagian-bagian layar yang akan kamu pakai setiap hari.',
      minutes: 10,
      goals: [
        'Membedakan workbook, worksheet, dan sel',
        'Membaca alamat sel dan range seperti B3 atau A1:C5',
        'Mengetahui fungsi Name Box, Formula Bar, Ribbon, dan Status Bar',
      ],
      body: `
<p>File Excel disebut <strong>workbook</strong>. Satu workbook bisa berisi beberapa <strong>worksheet</strong>, yaitu lembar-lembar yang tabnya terlihat di bagian bawah layar, seperti halaman dalam satu buku.</p>
<figure class="fig" data-fig="excel-window"></figure>

<h2>Sel dan alamatnya</h2>
<p>Worksheet berbentuk kotak-kotak. Kolom diberi huruf (A, B, C, …) dan baris diberi angka (1, 2, 3, …). Satu kotak disebut <strong>sel</strong>.</p>
<p>Nama sel adalah huruf kolom lalu nomor baris, seperti koordinat di peta. Kolom C baris 7 ditulis <code>C7</code>. Urutannya selalu huruf dulu: <code>7C</code> tidak dikenal Excel.</p>
<figure class="fig" data-fig="cell-address"></figure>

<h2>Range: sekelompok sel</h2>
<p>Kalau kamu ingin menyebut banyak sel sekaligus, pakai titik dua di antara sel pojok kiri atas dan pojok kanan bawah.</p>
<ul>
<li><code>A1:C5</code> artinya dari A1 sampai C5: 3 kolom × 5 baris = 15 sel.</li>
<li><code>B2:B8</code> artinya satu kolom, dari baris 2 sampai 8.</li>
</ul>
<p>Hampir semua fungsi Excel menerima range. <code>=SUM(B2:B8)</code> misalnya, menjumlahkan tujuh sel itu sekaligus.</p>

<h2>Bagian layar yang paling sering dipakai</h2>
<div class="table-wrap"><table class="data">
<thead><tr><th>Bagian</th><th>Kegunaan</th></tr></thead>
<tbody>
<tr><td>Ribbon</td><td>Deretan menu di atas (Home, Insert, Formulas, Data, View). Hampir semua perintah ada di sini.</td></tr>
<tr><td>Name Box</td><td>Kotak kecil di kiri atas yang menunjukkan alamat sel aktif. Ketik <code>D200</code> di situ lalu Enter untuk langsung melompat.</td></tr>
<tr><td>Formula Bar</td><td>Kotak panjang bertanda <em>fx</em>. Sel menampilkan <em>hasil</em>, Formula Bar menampilkan <em>isi aslinya</em>, termasuk rumus.</td></tr>
<tr><td>Status Bar</td><td>Baris paling bawah. Pilih beberapa angka, dan jumlah serta rata-ratanya langsung muncul di sini tanpa rumus.</td></tr>
</tbody></table></div>

<aside class="note"><p class="note-label">Coba di sini</p><p>Lembar latihan di situs ini bekerja seperti Excel. Klik sebuah sel lalu lihat alamatnya di kotak kiri atas dan isinya di kotak <em>fx</em>. Tahan <kbd>Shift</kbd> sambil menekan panah untuk memilih beberapa sel.</p></aside>

<h2>Bergerak dengan keyboard</h2>
<p>Mouse cukup untuk lembar kecil. Untuk data ratusan baris, keyboard jauh lebih cepat.</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Tombol</th><th>Fungsi</th></tr></thead>
<tbody>
<tr><td><kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd></td><td>Pindah satu sel</td></tr>
<tr><td><kbd>Ctrl</kbd> + panah</td><td>Lompat ke ujung data</td></tr>
<tr><td><kbd>Ctrl</kbd> + <kbd>Home</kbd></td><td>Kembali ke A1</td></tr>
<tr><td><kbd>Shift</kbd> + panah</td><td>Memperluas pilihan</td></tr>
<tr><td><kbd>F2</kbd></td><td>Mengedit isi sel tanpa menghapusnya</td></tr>
<tr><td><kbd>Ctrl</kbd> + <kbd>PgDn</kbd> / <kbd>PgUp</kbd></td><td>Pindah ke worksheet berikutnya / sebelumnya</td></tr>
</tbody></table></div>
`,
      exercises: [
        {
          title: 'Merujuk satu sel',
          prompt: 'Rumus bisa mengambil isi sel lain. Di sel <code>E2</code>, ambil nilai milik Dimas dengan menulis tanda sama dengan diikuti alamat sel yang berisi nilainya.',
          data: putAll(table(['Nama', 'Kota', 'Nilai'], [['Rina', 'Bandung', 88], ['Dimas', 'Jakarta', 74], ['Sari', 'Medan', 91]]), [['D2', H('Nilai Dimas')]]),
          size: [6, 6],
          widths: [80, 80, 60, 96, 80],
          answer: 'E2',
          solution: '=C3',
          hint: 'Dimas ada di baris 3, dan nilai ada di kolom C.',
          explain: 'Rumus <code>=C3</code> berarti "tampilkan isi sel C3". Kalau nilai di C3 berubah, E2 ikut berubah.',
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
      summary: 'Jenis data di Excel, cara mengedit dengan cepat, AutoFill, dan Flash Fill.',
      minutes: 14,
      goals: [
        'Mengenali empat jenis nilai: angka, teks, tanggal, dan logika',
        'Menghindari angka yang tersimpan sebagai teks',
        'Mengisi data berulang dengan AutoFill dan Flash Fill',
      ],
      body: `
<p>Excel tidak memperlakukan semua isi sel dengan cara yang sama. Angka bisa dijumlah, teks tidak. Kalau jenisnya keliru, rumus akan memberi hasil yang aneh, jadi pelajaran ini dimulai dari situ.</p>

<h2>Empat jenis isi sel</h2>
<div class="table-wrap"><table class="data">
<thead><tr><th>Jenis</th><th>Contoh</th><th>Ciri di layar</th></tr></thead>
<tbody>
<tr><td>Angka</td><td>15000, 3.5, -20</td><td>Rata kanan</td></tr>
<tr><td>Teks</td><td>Jakarta, K-104</td><td>Rata kiri</td></tr>
<tr><td>Tanggal</td><td>17/08/2024</td><td>Rata kanan, karena sebenarnya angka</td></tr>
<tr><td>Logika</td><td>TRUE, FALSE</td><td>Rata tengah</td></tr>
</tbody></table></div>
<p>Kenapa tanggal disebut angka? Excel menyimpan tanggal sebagai hitungan hari sejak 1 Januari 1900. Tanggal 1 Januari 2024 disimpan sebagai 45292. Itu sebabnya dua tanggal bisa dikurangkan untuk mendapat jumlah hari di antaranya.</p>

<aside class="note note--warn"><p class="note-label">Angka yang menyamar jadi teks</p><p>Data hasil ekspor sering berisi angka yang tersimpan sebagai teks. Tampilannya sama, tapi <code>SUM</code> melewatinya. Cirinya: rata kiri dan ada segitiga hijau kecil di pojok sel.</p></aside>

<h2>Kapan angka justru harus jadi teks</h2>
<p>Nomor HP <code>08123456789</code> yang diketik sebagai angka akan kehilangan nol di depannya menjadi 8123456789. Hal yang sama terjadi pada kode pos dan nomor induk yang diawali nol.</p>
<p>Solusinya, ketik tanda petik satu dulu: <code>'08123456789</code>. Petiknya tidak tampil, tapi isinya disimpan sebagai teks. Pegangannya: kalau sebuah nilai tidak akan pernah dijumlah atau dirata-rata, simpan sebagai teks.</p>

<h2>Mengedit isi sel</h2>
<ul>
<li>Langsung mengetik di sel akan <strong>mengganti</strong> seluruh isinya.</li>
<li><kbd>F2</kbd> atau klik dua kali untuk <strong>mengubah sebagian</strong> isi.</li>
<li><kbd>Enter</kbd> menyimpan lalu turun. <kbd>Tab</kbd> menyimpan lalu ke kanan. <kbd>Esc</kbd> membatalkan.</li>
<li><kbd>Ctrl</kbd> + <kbd>Z</kbd> membatalkan langkah terakhir. Bisa ditekan berkali-kali.</li>
</ul>

<h2>AutoFill: mengisi pola tanpa mengetik</h2>
<p>Di pojok kanan bawah sel aktif ada kotak kecil bernama <strong>fill handle</strong>. Seret kotak itu ke bawah, dan Excel melanjutkan polanya.</p>
<figure class="fig" data-fig="autofill"></figure>
<ul>
<li>Ketik <code>1</code> dan <code>2</code>, pilih keduanya, seret: muncul 3, 4, 5, ….</li>
<li>Ketik <code>Senin</code> lalu seret: muncul Selasa, Rabu, ….</li>
<li>Sel berisi rumus akan disalin, dan alamat di dalamnya ikut bergeser (dibahas di pelajaran Referensi).</li>
</ul>
<p>Klik dua kali fill handle untuk mengisi otomatis sampai baris terakhir data di kolom sebelahnya. <kbd>Ctrl</kbd> + <kbd>D</kbd> menyalin isi sel teratas ke sel-sel terpilih di bawahnya.</p>

<h2>Flash Fill: Excel menebak dari contohmu</h2>
<p>Kolom A berisi email seperti <em>budi.santoso@contoh.id</em>, dan kamu ingin mengambil nama penggunanya saja. Ketik <em>budi.santoso</em> di B2, pindah ke B3, lalu tekan <kbd>Ctrl</kbd> + <kbd>E</kbd>. Excel mengisi sisa baris dengan pola yang sama.</p>
<p>Hasil Flash Fill berupa teks biasa, bukan rumus. Kalau email di kolom A berubah, kolom B tidak ikut berubah. Untuk hasil yang selalu sinkron, pakai fungsi teks di level Menengah.</p>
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
          explain: 'Tanggal 12/03/2024 tersimpan sebagai nomor seri, sehingga <code>=B2+30</code> menghasilkan tanggal 30 hari kemudian.',
        },
      ],
      quiz: [
        { q: 'Bagaimana Excel menyimpan tanggal?', options: ['Sebagai teks', 'Sebagai nomor seri (angka)', 'Sebagai nilai TRUE/FALSE', 'Sebagai gambar'], answer: 1, explain: 'Tanggal adalah angka yang diberi format tampilan tanggal. Inilah sebabnya tanggal bisa dihitung.' },
        { q: 'Kamu mengetik 08123456789 dan Excel menampilkan 8123456789. Cara yang tepat untuk mempertahankan angka nol di depan?', options: ['Memperlebar kolom', 'Mengetik tanda petik satu di depan, atau memformat sel sebagai Text', 'Memakai rumus SUM', 'Menekan Ctrl + E'], answer: 1, explain: 'Nomor HP tidak dihitung, jadi simpan sebagai teks.' },
        { q: 'Pintasan untuk Flash Fill adalah…', options: ['Ctrl + F', 'Ctrl + D', 'Ctrl + E', 'Ctrl + L'], answer: 2, explain: 'Ctrl + E menjalankan Flash Fill. Ctrl + D adalah fill down.' },
      ],
    },

    {
      id: 'rumus-dasar',
      level: 'pemula',
      title: 'Rumus pertama dan operator',
      summary: 'Menulis rumus, operator aritmatika, urutan operasi, dan kenapa sebaiknya merujuk sel.',
      minutes: 15,
      goals: [
        'Menulis rumus yang diawali tanda =',
        'Memakai operator + − * / ^ % dan &',
        'Memahami urutan operasi dan fungsi tanda kurung',
      ],
      body: `
<p>Rumus adalah perintah hitung. Setiap rumus diawali tanda sama dengan (<code>=</code>). Tanpa tanda itu, Excel menganggap ketikanmu teks biasa: <code>10+5</code> tetap tampil sebagai "10+5", sedangkan <code>=10+5</code> tampil sebagai 15.</p>

<h2>Operator</h2>
<div class="table-wrap"><table class="data">
<thead><tr><th>Tanda</th><th>Arti</th><th>Contoh</th><th class="num">Hasil</th></tr></thead>
<tbody>
<tr><td><code>+</code> <code>-</code></td><td>Tambah, kurang</td><td><code>=10-4</code></td><td class="num">6</td></tr>
<tr><td><code>*</code></td><td>Kali (bukan huruf x)</td><td><code>=6*3</code></td><td class="num">18</td></tr>
<tr><td><code>/</code></td><td>Bagi (bukan tanda :)</td><td><code>=12/4</code></td><td class="num">3</td></tr>
<tr><td><code>^</code></td><td>Pangkat</td><td><code>=2^3</code></td><td class="num">8</td></tr>
<tr><td><code>%</code></td><td>Persen</td><td><code>=200*15%</code></td><td class="num">30</td></tr>
<tr><td><code>&amp;</code></td><td>Menyambung teks</td><td><code>="No-"&amp;7</code></td><td class="num">No-7</td></tr>
<tr><td><code>&gt;</code> <code>&lt;</code> <code>=</code> <code>&gt;=</code> <code>&lt;=</code> <code>&lt;&gt;</code></td><td>Membandingkan (<code>&lt;&gt;</code> = tidak sama)</td><td><code>=5&gt;3</code></td><td class="num">TRUE</td></tr>
</tbody></table></div>

<h2>Mana yang dihitung duluan</h2>
<p>Aturannya sama seperti di sekolah: kali dan bagi dikerjakan sebelum tambah dan kurang. Isi tanda kurung selalu dikerjakan paling awal.</p>
<ol class="trace" aria-label="Cara Excel menghitung =10+5*2">
<li><code>=10+5*2</code><span>Rumus yang ditulis</span></li>
<li><code>=10+10</code><span>5*2 dikerjakan dulu</span></li>
<li><code>20</code><span>Hasil</span></li>
</ol>
<ol class="trace" aria-label="Cara Excel menghitung =(10+5)*2">
<li><code>=(10+5)*2</code><span>Ada tanda kurung</span></li>
<li><code>=15*2</code><span>Isi kurung dikerjakan dulu</span></li>
<li><code>30</code><span>Hasil</span></li>
</ol>
<p>Kalau ragu, tambahkan tanda kurung. Rumusnya jadi lebih mudah dibaca dan tidak ada salahnya.</p>

<aside class="note note--warn"><p class="note-label">Satu pengecualian</p><p>Di Excel, <code>=-2^2</code> menghasilkan <strong>4</strong>, bukan −4. Tanda minus di depan angka dihitung lebih dulu daripada pangkat. Tulis <code>=-(2^2)</code> kalau yang kamu maksud −4.</p></aside>

<h2>Ambil angka dari sel, jangan diketik ulang</h2>
<p>Harga kopi Rp85.000 ada di B2 dan jumlahnya 12 di C2. Dua rumus ini memberi hasil yang sama hari ini:</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Rumus</th><th>Kalau harga di B2 berubah jadi 90.000</th></tr></thead>
<tbody>
<tr><td><code>=85000*12</code></td><td>Tetap 1.020.000. Salah, dan tidak ada yang sadar.</td></tr>
<tr><td><code>=B2*C2</code></td><td>Langsung menjadi 1.080.000.</td></tr>
</tbody></table></div>
<p>Rumus yang merujuk sel juga bisa diperiksa orang lain: klik selnya, dan terlihat dari mana angkanya berasal. Angka yang bisa berubah seperti tarif pajak, kurs, atau target sebaiknya disimpan di sel sendiri.</p>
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
          prompt: 'Di <code>B7</code>, hitung rata-rata harga keempat produk hanya dengan operator: jumlahkan B2 sampai B5, lalu bagi 4.',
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
      summary: 'Memahami tanda $ agar rumus tetap benar saat disalin ke banyak sel.',
      minutes: 18,
      goals: [
        'Menjelaskan apa yang terjadi pada referensi saat rumus disalin',
        'Mengunci kolom, baris, atau keduanya dengan tanda $',
        'Memakai F4 untuk berganti jenis referensi',
      ],
      body: `
<p>Kamu menulis <code>=B2*C2</code> di D2, lalu menyalinnya ke D3 sampai D100. Excel tidak menyalin teks <code>B2*C2</code> mentah-mentah. Ia menyesuaikan alamatnya per baris: D3 berisi <code>=B3*C3</code>, D4 berisi <code>=B4*C4</code>, dan seterusnya.</p>
<p>Biasanya itulah yang kamu mau. Tapi ada kalanya sebuah alamat <em>tidak boleh</em> bergeser. Pelajaran ini tentang cara mengaturnya.</p>

<h2>Referensi relatif: ikut bergeser</h2>
<p>Alamat biasa seperti <code>B2</code> disebut <strong>relatif</strong>. Excel mengingatnya sebagai arah, bukan alamat tetap. <code>=B2*C2</code> di D2 sebenarnya berarti "dua sel di kiri dikali satu sel di kiri, di baris yang sama". Ke mana pun disalin, arah itu yang dibawa.</p>
<figure class="fig" data-fig="ref-relative"></figure>

<h2>Referensi absolut: dikunci dengan $</h2>
<p>Sekarang kurs dolar ada di satu sel, <code>B1</code>, dan semua baris harus mengalikan dengan sel itu. Kalau kamu menulis <code>=B4*B1</code> lalu menyalinnya ke bawah, baris berikutnya menjadi <code>=B5*B2</code>. B2 kosong, jadi hasilnya 0.</p>
<p>Tanda dolar mengunci alamat. <code>$B$1</code> tetap menunjuk B1 ke mana pun rumus disalin.</p>
<figure class="fig" data-fig="ref-absolute"></figure>

<h2>Referensi campuran: kunci separuh</h2>
<p>Tanda <code>$</code> mengunci bagian yang ada tepat di belakangnya. Jadi kamu bisa mengunci kolomnya saja atau barisnya saja.</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Tulisan</th><th>Yang dikunci</th><th>Disalin 1 kanan, 1 bawah</th></tr></thead>
<tbody>
<tr><td><code>B1</code></td><td>Tidak ada</td><td><code>C2</code></td></tr>
<tr><td><code>$B$1</code></td><td>Kolom dan baris</td><td><code>$B$1</code></td></tr>
<tr><td><code>$B1</code></td><td>Kolom saja</td><td><code>$B2</code></td></tr>
<tr><td><code>B$1</code></td><td>Baris saja</td><td><code>C$1</code></td></tr>
</tbody></table></div>
<p>Referensi campuran dipakai saat satu rumus disalin ke kanan <em>dan</em> ke bawah, misalnya tabel perkalian. Angka kiri selalu di kolom A (<code>$A2</code>), angka atas selalu di baris 1 (<code>B$1</code>). Satu rumus <code>=$A2*B$1</code> cukup untuk seluruh tabel.</p>

<aside class="note"><p class="note-label">Pintasan F4</p><p>Saat mengetik rumus, taruh kursor di sebuah alamat lalu tekan <kbd>F4</kbd>. Setiap tekanan berganti: <code>B1</code> → <code>$B$1</code> → <code>B$1</code> → <code>$B1</code> → kembali ke <code>B1</code>. Di Mac: <kbd>Cmd</kbd> + <kbd>T</kbd>.</p></aside>

<h2>Cara cepat menentukan $</h2>
<p>Tanyakan dua hal untuk setiap alamat di rumusmu:</p>
<ol>
<li>Kalau rumus disalin <strong>ke bawah</strong>, apakah barisnya harus tetap? Jika ya, beri $ di depan angka baris.</li>
<li>Kalau rumus disalin <strong>ke kanan</strong>, apakah kolomnya harus tetap? Jika ya, beri $ di depan huruf kolom.</li>
</ol>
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
      summary: 'Struktur fungsi, lima fungsi agregat yang paling sering dipakai, dan perbedaan COUNT dengan COUNTA.',
      minutes: 16,
      goals: [
        'Membaca struktur fungsi: nama, kurung, argumen',
        'Memakai SUM, AVERAGE, MIN, MAX, COUNT, dan COUNTA',
        'Memahami bagaimana fungsi memperlakukan sel kosong dan teks',
      ],
      body: `
<p>Menjumlahkan 100 sel dengan <code>=B2+B3+B4+…</code> melelahkan dan gampang terlewat. Untuk itu ada <strong>fungsi</strong>, yaitu rumus siap pakai yang tinggal kamu beri data.</p>

<h2>Bentuk sebuah fungsi</h2>
<pre class="syntax"><code>=SUM(B2:B8)</code></pre>
<ul>
<li><code>SUM</code> adalah nama fungsinya, artinya "jumlahkan".</li>
<li>Di dalam kurung ada data yang diberikan ke fungsi. Istilahnya <strong>argumen</strong>.</li>
<li>Kalau argumennya lebih dari satu, pisahkan dengan koma: <code>=SUM(B2:B8, D2:D8)</code>.</li>
</ul>

<aside class="note"><p class="note-label">Koma atau titik koma?</p><p>Kalau Excel-mu memakai pengaturan bahasa Indonesia, pemisah argumennya titik koma: <code>=SUM(B2:B8; D2:D8)</code>. Ini karena koma dipakai untuk desimal. Materi di sini memakai koma, dan latihannya menerima keduanya.</p></aside>

<h2>Lima fungsi yang paling sering dipakai</h2>
<p>Contoh untuk nilai ujian 80, 65, 90, 75, 70 di <code>B2:B6</code>:</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Fungsi</th><th>Artinya</th><th>Rumus</th><th class="num">Hasil</th></tr></thead>
<tbody>
<tr><td><code>SUM</code></td><td>Jumlah</td><td><code>=SUM(B2:B6)</code></td><td class="num">380</td></tr>
<tr><td><code>AVERAGE</code></td><td>Rata-rata</td><td><code>=AVERAGE(B2:B6)</code></td><td class="num">76</td></tr>
<tr><td><code>MAX</code></td><td>Terbesar</td><td><code>=MAX(B2:B6)</code></td><td class="num">90</td></tr>
<tr><td><code>MIN</code></td><td>Terkecil</td><td><code>=MIN(B2:B6)</code></td><td class="num">65</td></tr>
<tr><td><code>COUNT</code></td><td>Banyaknya sel berisi angka</td><td><code>=COUNT(B2:B6)</code></td><td class="num">5</td></tr>
</tbody></table></div>
<p><code>COUNTA</code> mirip COUNT, tapi menghitung semua sel yang tidak kosong, termasuk teks. Pakai COUNTA untuk menghitung jumlah nama, dan COUNT untuk menghitung jumlah nilai angka.</p>

<h2>Kosong tidak sama dengan nol</h2>
<p>Fungsi-fungsi ini melewati sel kosong dan sel berisi teks. Angka 0 tetap ikut dihitung. Perbedaannya terasa pada rata-rata:</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Nilai tiga siswa</th><th class="num">AVERAGE</th></tr></thead>
<tbody>
<tr><td>80, (kosong), 100</td><td class="num">90</td></tr>
<tr><td>80, 0, 100</td><td class="num">60</td></tr>
</tbody></table></div>
<p>Kalau seorang siswa tidak ikut ujian, kosongkan selnya atau tulis "Absen". Angka 0 hanya untuk nilai yang memang nol.</p>

<h2>AutoSum</h2>
<p>Klik sel tepat di bawah kolom angka lalu tekan <kbd>Alt</kbd> + <kbd>=</kbd>. Excel menulis rumus <code>SUM</code> dan menebak range-nya. Periksa tebakannya sebelum menekan Enter, karena baris kosong di tengah data membuat range terpotong.</p>
`,
      exercises: (function () {
        const base = () => putAll(table(['Nama', 'Nilai'], [
          ['Andi', 78], ['Bela', 92], ['Citra', null], ['Dodi', 'Absen'], ['Eka', 65], ['Fajar', 88], ['Gita', 71],
        ]), [['D2', H('Total nilai')], ['D3', H('Rata-rata')], ['D4', H('Ikut ujian')], ['D5', H('Nilai tertinggi')]]);
        const common = { size: [10, 6], widths: [72, 64, 20, 120, 80] };
        return [
          Object.assign({ title: 'Total nilai', prompt: 'Di <code>E2</code>, jumlahkan semua nilai di range <code>B2:B8</code>.', data: base(), answer: 'E2', solution: '=SUM(B2:B8)', requires: ['SUM'], hint: 'Pakai SUM dengan range B2:B8.', explain: 'SUM mengabaikan sel kosong (Citra) dan teks (Absen).' }, common),
          Object.assign({ title: 'Rata-rata kelas', prompt: 'Di <code>E3</code>, hitung rata-rata nilai siswa yang ikut ujian.', data: base(), answer: 'E3', answerFormat: '#,##0.00', solution: '=AVERAGE(B2:B8)', requires: ['AVERAGE'], hint: 'AVERAGE otomatis mengabaikan sel kosong dan teks.', explain: 'AVERAGE membagi total dengan 5 (jumlah angka), bukan 7 (jumlah baris).' }, common),
          Object.assign({ title: 'Siswa yang ikut ujian', prompt: 'Di <code>E4</code>, hitung berapa siswa yang punya nilai berupa angka.', data: base(), answer: 'E4', solution: '=COUNT(B2:B8)', requires: ['COUNT'], hint: 'Fungsi mana yang hanya menghitung angka?', explain: 'COUNT hanya menghitung angka. COUNTA akan menghitung "Absen" juga, sehingga hasilnya 6.' }, common),
          Object.assign({ title: 'Nilai tertinggi', prompt: 'Di <code>E5</code>, cari nilai tertinggi.', data: base(), answer: 'E5', solution: '=MAX(B2:B8)', requires: ['MAX'], hint: 'Kebalikan dari MIN.', explain: 'MAX mengembalikan angka terbesar dalam range.' }, common),
        ];
      })(),
      quiz: [
        { q: 'Range A1:A5 berisi: 10, (kosong), "N/A", 20, 0. Berapa hasil =COUNT(A1:A5)?', options: ['2', '3', '4', '5'], answer: 1, explain: 'Angkanya 10, 20, dan 0. Nol tetap angka.' },
        { q: 'Untuk data yang sama, berapa hasil =AVERAGE(A1:A5)?', options: ['6', '10', '15', '7.5'], answer: 1, explain: '(10 + 20 + 0) / 3 = 10. Sel kosong dan teks diabaikan, tapi nol ikut dihitung.' },
        { q: 'Pintasan AutoSum adalah…', options: ['Ctrl + S', 'Alt + =', 'Ctrl + Shift + S', 'F9'], answer: 1, explain: 'Alt + = menyisipkan fungsi SUM dengan range yang ditebak otomatis.' },
      ],
    },

    {
      id: 'format-sel',
      level: 'pemula',
      title: 'Format sel dan angka',
      summary: 'Format mengubah tampilan, bukan nilai. Memahami ini mencegah banyak kesalahan laporan.',
      minutes: 14,
      goals: [
        'Memahami bahwa format hanya mengubah tampilan nilai',
        'Membaca kode format seperti #,##0 dan 0.0%',
        'Membulatkan nilai dengan ROUND saat hasilnya memang harus bulat',
      ],
      body: `
<p>Format mengatur bagaimana angka <em>tampil</em>: dengan pemisah ribuan, sebagai persen, sebagai tanggal. Ia tidak mengubah angka yang disimpan. Banyak salah hitung di laporan berawal dari lupa hal ini.</p>
<p>Dialog format dibuka dengan <kbd>Ctrl</kbd> + <kbd>1</kbd>, lalu tab <em>Number</em>.</p>

<h2>Yang tampil belum tentu yang dihitung</h2>
<p>Sel berisi <code>1234.567</code> diformat tanpa desimal. Di layar tampil <strong>1,235</strong>, tapi Excel tetap menghitung dengan 1234.567.</p>
<p>Akibatnya, total dari angka-angka yang tampak bulat bisa selisih satu dengan hitungan kalkulator. Kalau angkanya memang harus dibulatkan, misalnya tagihan tanpa sen, bulatkan nilainya dengan <code>ROUND</code>:</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Rumus</th><th class="num">Hasil</th><th>Dibulatkan ke</th></tr></thead>
<tbody>
<tr><td><code>=ROUND(1234.567, 2)</code></td><td class="num">1234.57</td><td>2 angka desimal</td></tr>
<tr><td><code>=ROUND(1234.567, 0)</code></td><td class="num">1235</td><td>Bilangan bulat</td></tr>
<tr><td><code>=ROUND(1234.567, -2)</code></td><td class="num">1200</td><td>Ratusan</td></tr>
<tr><td><code>=ROUND(1234.567, -3)</code></td><td class="num">1000</td><td>Ribuan</td></tr>
</tbody></table></div>
<p><code>ROUNDUP</code> selalu membulatkan ke atas dan <code>ROUNDDOWN</code> selalu ke bawah. Contohnya, kebutuhan 2,1 dus dibulatkan ke atas menjadi 3 dus.</p>

<h2>Kode format</h2>
<p>Pilihan <em>Custom</em> di Format Cells memakai kode. Coba ubah kode di bawah dan lihat tampilannya berubah.</p>
<div data-widget="numfmt"></div>
<div class="table-wrap"><table class="data">
<thead><tr><th>Kode</th><th>Artinya</th><th>1234.5 tampil</th></tr></thead>
<tbody>
<tr><td><code>0</code></td><td>Tanpa desimal</td><td>1235</td></tr>
<tr><td><code>#,##0</code></td><td>Dengan pemisah ribuan</td><td>1,235</td></tr>
<tr><td><code>#,##0.00</code></td><td>Selalu dua desimal</td><td>1,234.50</td></tr>
<tr><td><code>"Rp" #,##0</code></td><td>Teks dalam kutip ikut tampil</td><td>Rp 1,235</td></tr>
<tr><td><code>0%</code></td><td>Dikali 100, diberi %</td><td>123450%</td></tr>
</tbody></table></div>
<p>Dengan pengaturan Indonesia, pemisah ribuan tampil sebagai titik dan desimal sebagai koma. Kodenya tetap sama.</p>

<aside class="note note--warn"><p class="note-label">Jebakan persen</p><p>Format persen mengalikan tampilan dengan 100. Untuk 15%, ketik <code>0.15</code> atau langsung <code>15%</code>. Mengetik <code>15</code> lalu memberi format persen menghasilkan 1500%.</p></aside>

<h2>Hindari Merge &amp; Center di area data</h2>
<p>Sel yang digabung membuat Sort, Filter, dan salin-tempel bermasalah. Untuk judul di tengah beberapa kolom, pilih sel-selnya, tekan <kbd>Ctrl</kbd> + <kbd>1</kbd> → Alignment → Horizontal → <em>Center Across Selection</em>. Tampilannya sama, tanpa efek samping.</p>
<p><strong>Format Painter</strong> (ikon kuas di tab Home) menyalin format dari satu sel ke sel lain. Klik dua kali ikonnya agar bisa dipakai berulang, lalu tekan <kbd>Esc</kbd> untuk berhenti.</p>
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
      summary: 'Struktur data yang rapi, Sort bertingkat, AutoFilter, dan SUBTOTAL untuk baris yang terlihat.',
      minutes: 14,
      goals: [
        'Menyusun data dengan aturan satu baris satu catatan',
        'Mengurutkan data dengan satu atau beberapa kunci',
        'Memfilter data dan menghitung total baris yang terlihat',
      ],
      body: `
<p>Sort dan Filter hanya bekerja benar kalau datanya tersusun rapi. Jadi sebelum belajar tombolnya, kenali dulu bentuk data yang rapi.</p>

<h2>Bentuk data yang siap diolah</h2>
<figure class="fig" data-fig="tidy-data"></figure>
<ul>
<li>Satu baris judul di paling atas, dan setiap nama kolom berbeda.</li>
<li>Satu baris = satu catatan, misalnya satu transaksi.</li>
<li>Satu kolom = satu jenis informasi. Kota dan produk di kolom terpisah, bukan "Jakarta - Kopi".</li>
<li>Tidak ada baris kosong atau sel yang digabung di tengah data.</li>
<li>Total dan catatan diletakkan di luar blok data.</li>
</ul>
<p>Baris kosong adalah penyebab paling umum Sort atau Filter hanya memproses separuh data. Excel mengira tabel berakhir di baris kosong itu.</p>

<h2>Mengurutkan (Sort)</h2>
<p>Klik satu sel di dalam data, lalu <em>Data → Sort</em>. Kamu bisa mengurutkan bertingkat, misalnya Kota A–Z, lalu di dalam tiap kota, Penjualan dari terbesar. Pastikan <em>My data has headers</em> tercentang agar baris judul tidak ikut terurut.</p>

<h2>Menyaring (Filter)</h2>
<p>Tekan <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>L</kbd>. Tombol panah muncul di setiap judul kolom. Dari situ kamu bisa memilih nilai tertentu, atau memakai syarat seperti "lebih dari 1.000.000" dan "mengandung kata Kopi". Baris yang tidak cocok disembunyikan, tidak dihapus.</p>
<p>Coba urutkan dan saring data di bawah ini, lalu perhatikan dua total di bawah tabel.</p>
<div data-widget="sortfilter"></div>

<h2>Total yang ikut filter</h2>
<p><code>SUM</code> tetap menjumlahkan baris yang sedang disembunyikan oleh filter. Kalau kamu ingin total dari baris yang <em>terlihat</em> saja, pakai <code>SUBTOTAL</code>:</p>
<pre class="syntax"><code>=SUBTOTAL(9, E2:E11)</code></pre>
<p>Angka 9 berarti "jumlahkan". Kode lain: 1 rata-rata, 2 hitung angka, 3 hitung isi, 4 terbesar, 5 terkecil. Kalau ditambah 100 (misalnya <code>109</code>), baris yang kamu sembunyikan manual lewat Hide juga ikut dilewati.</p>

<h2>Menghapus data ganda</h2>
<p><em>Data → Remove Duplicates</em> menghapus baris yang sama persis berdasarkan kolom yang kamu pilih. Penghapusannya permanen, jadi kerjakan pada salinan data. Di level Mahir ada fungsi <code>UNIQUE</code> yang menampilkan daftar unik tanpa mengubah data asli.</p>
`,
      exercises: [],
      quiz: [
        { q: 'Pintasan untuk menyalakan atau mematikan AutoFilter adalah…', options: ['Ctrl + F', 'Ctrl + Shift + L', 'Alt + F', 'Ctrl + T'], answer: 1, explain: 'Ctrl + Shift + L. Ctrl + T membuat Excel Table, yang juga otomatis punya filter.' },
        { q: 'Data difilter sehingga hanya baris Jakarta yang terlihat. Rumus mana yang menjumlahkan penjualan yang terlihat saja?', options: ['=SUM(E2:E11)', '=SUBTOTAL(9,E2:E11)', '=COUNT(E2:E11)', '=SUMIF(E2:E11)'], answer: 1, explain: 'SUBTOTAL mengabaikan baris yang tersembunyi oleh filter. SUM tidak.' },
        { q: 'Kenapa baris kosong di tengah data sebaiknya dihindari?', options: ['Membuat file lebih besar', 'Excel bisa menganggapnya sebagai batas data, sehingga Sort dan Filter hanya memproses sebagian', 'Membuat rumus lebih lambat', 'Tidak ada masalah'], answer: 1, explain: 'Excel mendeteksi wilayah data dari sel yang bersambung.' },
      ],
    },

    /* ========================== MENENGAH ========================== */
    {
      id: 'logika-if',
      level: 'menengah',
      title: 'Logika: IF, AND, OR, dan IFS',
      summary: 'Membuat keputusan di dalam rumus: lulus atau remedial, dapat bonus atau tidak, grade A sampai D.',
      minutes: 20,
      goals: [
        'Menulis IF dengan kondisi, hasil benar, dan hasil salah',
        'Menggabungkan beberapa kondisi dengan AND dan OR',
        'Mengganti IF bertingkat dengan IFS yang lebih mudah dibaca',
      ],
      body: `
<p>Sejauh ini rumus selalu melakukan hal yang sama untuk setiap baris. <code>IF</code> membuat rumus bisa memilih: kalau nilainya 75 ke atas tulis "Lulus", kalau tidak tulis "Remedial".</p>

<h2>Cara membaca IF</h2>
<pre class="syntax"><code>=IF(B2&gt;=75, "Lulus", "Remedial")</code></pre>
<p>Bacalah seperti kalimat: <em>jika</em> B2 lebih dari atau sama dengan 75, <em>maka</em> "Lulus", <em>kalau tidak</em> "Remedial". Ada tiga bagian yang dipisah koma:</p>
<ol>
<li><strong>Syarat</strong> yang jawabannya benar atau salah: <code>B2&gt;=75</code></li>
<li><strong>Hasil jika benar</strong>: <code>"Lulus"</code></li>
<li><strong>Hasil jika salah</strong>: <code>"Remedial"</code></li>
</ol>
<figure class="fig" data-fig="if-flow"></figure>
<p>Teks di dalam rumus harus diberi tanda kutip ganda. Tanpa kutip, Excel mencari sesuatu bernama Lulus, tidak menemukannya, lalu menampilkan <code>#NAME?</code>. Angka tidak perlu kutip.</p>

<h2>Dua syarat sekaligus: AND dan OR</h2>
<div class="table-wrap"><table class="data">
<thead><tr><th>Fungsi</th><th>Benar jika…</th><th>Contoh</th></tr></thead>
<tbody>
<tr><td><code>AND</code></td><td><strong>semua</strong> syarat terpenuhi</td><td>Nilai ≥ 75 <em>dan</em> kehadiran ≥ 80%</td></tr>
<tr><td><code>OR</code></td><td><strong>salah satu</strong> syarat terpenuhi</td><td>Pelanggan VIP <em>atau</em> belanja &gt; 5 juta</td></tr>
</tbody></table></div>
<p>AND dan OR ditaruh di bagian syarat IF:</p>
<pre class="syntax"><code>=IF(AND(B2&gt;=75, C2&gt;=80%), "Dapat sertifikat", "-")
=IF(OR(D2="VIP", E2&gt;5000000), "Prioritas", "Reguler")</code></pre>

<h2>Lebih dari dua hasil</h2>
<p>Untuk grade A, B, C, D, pilihannya ada empat. <code>IFS</code> menuliskan pasangan syarat dan hasil satu per satu:</p>
<pre class="syntax"><code>=IFS(B2&gt;=85,"A", B2&gt;=75,"B", B2&gt;=60,"C", TRUE,"D")</code></pre>
<p>Excel memeriksa dari kiri dan berhenti di syarat pertama yang benar. Untuk nilai 78:</p>
<ol class="trace" aria-label="Cara IFS menilai angka 78">
<li><code>78&gt;=85</code><span>Salah, lanjut</span></li>
<li><code>78&gt;=75</code><span>Benar, berhenti</span></li>
<li><code>"B"</code><span>Hasil</span></li>
</ol>
<p>Karena berhenti di yang pertama benar, urutkan syarat dari batas tertinggi. <code>TRUE</code> di akhir artinya "selain semua di atas". Tanpa itu, nilai 40 tidak cocok dengan syarat mana pun dan menghasilkan <code>#N/A</code>.</p>
<p>Di Excel 2016 ke bawah belum ada IFS. Caranya dengan IF di dalam IF: <code>=IF(B2&gt;=85,"A",IF(B2&gt;=75,"B",IF(B2&gt;=60,"C","D")))</code>.</p>

<aside class="note"><p class="note-label">Simpan batas di sel</p><p>Daripada menulis 75 langsung di rumus, taruh di sel lain (misalnya <code>H1</code>) dan rujuk dengan <code>$H$1</code>. Kalau batas kelulusan berubah, cukup ubah satu sel.</p></aside>
`,
      exercises: (function () {
        const base = () => table(['Nama', 'Nilai', 'Hadir', 'Status', 'Grade', 'Sertifikat'], [
          ['Rina', 82, 0.95], ['Dimas', 68, 0.9], ['Sari', 91, 0.7], ['Bayu', 75, 0.85], ['Lala', 55, 1], ['Tono', 79, 0.78],
        ], [null, null, PCT]);
        const common = { size: [9, 7], widths: [64, 52, 56, 88, 56, 88] };
        return [
          Object.assign({ title: 'Lulus atau remedial', prompt: 'Di <code>D2</code>, tampilkan <code>"Lulus"</code> jika nilai minimal 75, selain itu <code>"Remedial"</code>. Diuji sampai <code>D7</code>.', data: base(), answer: 'D2', fill: 'D7', requires: ['IF'], solution: '=IF(B2>=75,"Lulus","Remedial")', hint: 'Minimal 75 berarti lebih besar atau sama dengan: >=', explain: 'Bayu dengan nilai tepat 75 lulus karena memakai <code>&gt;=</code>, bukan <code>&gt;</code>.' }, common),
          Object.assign({ title: 'Grade huruf', prompt: 'Di <code>E2</code>, beri grade: A jika ≥ 85, B jika ≥ 75, C jika ≥ 60, selain itu D. Boleh memakai IFS atau IF bertingkat. Diuji sampai <code>E7</code>.', data: base(), answer: 'E2', fill: 'E7', solution: '=IFS(B2>=85,"A",B2>=75,"B",B2>=60,"C",TRUE,"D")', hint: 'Mulai dari batas tertinggi. Akhiri IFS dengan TRUE,"D".', explain: 'Urutan penting: kalau kondisi ≥ 60 diperiksa lebih dulu, nilai 91 akan mendapat C.' }, common),
          Object.assign({ title: 'Syarat ganda', prompt: 'Sertifikat diberikan jika nilai ≥ 75 <strong>dan</strong> kehadiran ≥ 80%. Di <code>F2</code>, tampilkan <code>"Ya"</code> atau <code>"Tidak"</code>. Diuji sampai <code>F7</code>.', data: base(), answer: 'F2', fill: 'F7', requires: ['IF', 'AND'], solution: '=IF(AND(B2>=75,C2>=0.8),"Ya","Tidak")', hint: 'Masukkan AND(…) sebagai kondisi IF. 80% bisa ditulis 0.8 atau 80%.', explain: 'Sari punya nilai tertinggi, tapi kehadirannya 70%, jadi AND bernilai FALSE.' }, common),
        ];
      })(),
      quiz: [
        { q: 'Apa hasil =IF(10>20,"Ya")?', options: ['"Ya"', 'Kosong', 'FALSE', '#N/A'], answer: 2, explain: 'Jika argumen ketiga tidak diisi, IF mengembalikan FALSE saat kondisinya salah.' },
        { q: 'Kondisi mana yang benar jika A1 = 5?', options: ['AND(A1>3, A1>10)', 'OR(A1>10, A1<3)', 'AND(A1>=5, A1<10)', 'NOT(A1=5)'], answer: 2, explain: '5 >= 5 benar dan 5 < 10 benar, jadi AND bernilai TRUE.' },
        { q: 'Rumus =IF(B2>=75,Lulus,"Remedial") menghasilkan error. Penyebabnya?', options: ['IF tidak menerima teks', 'Lulus tidak diapit tanda kutip', 'Harus memakai titik koma', 'Kondisinya terbalik'], answer: 1, explain: 'Teks harus diapit tanda kutip ganda. Tanpa kutip, Excel mencari nama "Lulus" dan memberi #NAME?.' },
      ],
    },

    {
      id: 'fungsi-kondisional',
      level: 'menengah',
      title: 'COUNTIF, SUMIF, dan saudara-saudaranya',
      summary: 'Menghitung, menjumlah, dan merata-rata data yang memenuhi syarat, dengan satu atau banyak kriteria.',
      minutes: 22,
      goals: [
        'Menulis kriteria teks, angka, perbandingan, dan wildcard',
        'Memakai COUNTIFS, SUMIFS, dan AVERAGEIFS dengan banyak kriteria',
        'Mengambil kriteria dari sel lain dengan operator &',
      ],
      body: `
<p>Kamu punya 10 transaksi dari tiga kota. Berapa kali Bandung bertransaksi? Berapa total penjualan Bandung? Fungsi di pelajaran ini menjawabnya dengan satu rumus, tanpa memfilter dan menjumlah manual.</p>

<h2>COUNTIF dan SUMIF: satu syarat</h2>
<pre class="syntax"><code>=COUNTIF(B2:B11, "Bandung")
=SUMIF(B2:B11, "Bandung", E2:E11)</code></pre>
<p>Rumus SUMIF di atas dibaca: periksa kolom kota <code>B2:B11</code>, ambil baris yang isinya Bandung, lalu jumlahkan kolom penjualan <code>E2:E11</code> di baris-baris itu.</p>
<figure class="fig" data-fig="sumif"></figure>

<h2>SUMIFS dan COUNTIFS: beberapa syarat</h2>
<p>Total penjualan kopi di Bandung butuh dua syarat. Versi berakhiran <em>S</em> menerima pasangan kolom dan syarat sebanyak yang kamu perlukan:</p>
<pre class="syntax"><code>=SUMIFS(E2:E11, B2:B11, "Bandung", C2:C11, "Kopi")</code></pre>
<ol class="trace" aria-label="Cara membaca SUMIFS">
<li><code>E2:E11</code><span>Kolom yang dijumlah</span></li>
<li><code>B2:B11, "Bandung"</code><span>Syarat 1: kota Bandung</span></li>
<li><code>C2:C11, "Kopi"</code><span>Syarat 2: produk Kopi</span></li>
</ol>
<p>Baris dihitung hanya kalau memenuhi <strong>semua</strong> syarat. Semua kolom harus sama panjang, di sini sama-sama baris 2 sampai 11.</p>

<aside class="note note--warn"><p class="note-label">Urutannya terbalik</p><p>Di <code>SUMIF</code>, kolom yang dijumlah ada di <strong>akhir</strong>. Di <code>SUMIFS</code>, ada di <strong>awal</strong>. Supaya tidak bingung, pakai SUMIFS untuk semua kasus, termasuk yang syaratnya hanya satu.</p></aside>

<h2>Menulis syarat</h2>
<div class="table-wrap"><table class="data">
<thead><tr><th>Syarat</th><th>Artinya</th></tr></thead>
<tbody>
<tr><td><code>"Jakarta"</code></td><td>Sama dengan Jakarta (huruf besar/kecil tidak berpengaruh)</td></tr>
<tr><td><code>"&lt;&gt;Jakarta"</code></td><td>Selain Jakarta</td></tr>
<tr><td><code>"&gt;1000000"</code></td><td>Lebih dari satu juta</td></tr>
<tr><td><code>"&gt;="&amp;H4</code></td><td>Lebih dari atau sama dengan angka di sel H4</td></tr>
<tr><td><code>"Ko*"</code></td><td>Diawali "Ko". Tanda <code>*</code> mewakili huruf apa saja, berapa pun banyaknya</td></tr>
<tr><td><code>"&lt;&gt;"</code></td><td>Sel yang tidak kosong</td></tr>
</tbody></table></div>
<p>Perhatikan baris keempat. Kalau batasnya diambil dari sel, tanda pembanding ditulis dalam kutip lalu disambung dengan <code>&amp;</code>. Menulis <code>"&gt;=H4"</code> justru mencari teks "H4".</p>

<h2>Keluarga lainnya</h2>
<p><code>AVERAGEIFS</code> untuk rata-rata bersyarat, <code>MAXIFS</code> dan <code>MINIFS</code> untuk nilai terbesar dan terkecil bersyarat (Excel 2019 ke atas). Cara menulisnya sama dengan SUMIFS: kolom hasil dulu, lalu pasangan syarat.</p>
<p>Untuk syarat "Jakarta <em>atau</em> Bandung", jumlahkan dua SUMIFS: <code>=SUMIFS(E2:E11,B2:B11,"Jakarta")+SUMIFS(E2:E11,B2:B11,"Bandung")</code>.</p>
`,
      exercises: (function () {
        const base = () => putAll(salesTable(), [
          ['G2', H('Transaksi Jakarta')], ['G3', H('Kopi di Bandung')], ['G4', H('Batas')], ['H4', { v: 1000000, f: RP }],
          ['G5', H('Di atas batas')], ['G6', H('Rata-rata unit teh')],
        ]);
        const common = { size: [13, 9], widths: SALES_WIDTHS.concat([136, 96]) };
        return [
          Object.assign({ title: 'Hitung transaksi per kota', prompt: 'Di <code>H2</code>, hitung jumlah transaksi di Jakarta.', data: base(), answer: 'H2', requires: ['COUNTIF'], solution: '=COUNTIF(B2:B11,"Jakarta")', hint: 'Range-nya kolom Kota, kriterianya "Jakarta".', explain: 'COUNTIF menghitung baris yang kolom Kota-nya berisi Jakarta.' }, common),
          Object.assign({ title: 'Dua kriteria', prompt: 'Di <code>H3</code>, jumlahkan penjualan <strong>Kopi</strong> di <strong>Bandung</strong>.', data: base(), answer: 'H3', answerFormat: RP, requires: ['SUMIFS'], solution: '=SUMIFS(E2:E11,B2:B11,"Bandung",C2:C11,"Kopi")', hint: 'SUMIFS(range_dijumlah, range_kota, "Bandung", range_produk, "Kopi")', explain: 'Hanya baris yang memenuhi kedua kriteria yang dijumlahkan.' }, common),
          Object.assign({ title: 'Kriteria dari sel lain', prompt: 'Batas penjualan ada di <code>H4</code>. Di <code>H5</code>, hitung berapa transaksi yang penjualannya <strong>lebih dari</strong> batas itu. Rujuk sel H4, jangan ketik angkanya.', data: base(), answer: 'H5', requires: ['COUNTIF'], solution: '=COUNTIF(E2:E11,">"&H4)', hint: 'Gabungkan operator dan referensi: ">"&H4', explain: 'Ubah angka di H4, dan hasilnya ikut berubah. Coba di Lab.' }, common),
          Object.assign({ title: 'Rata-rata bersyarat', prompt: 'Di <code>H6</code>, hitung rata-rata <strong>unit</strong> untuk produk Teh.', data: base(), answer: 'H6', requires: ['AVERAGEIF'], solution: '=AVERAGEIF(C2:C11,"Teh",D2:D11)', hint: 'AVERAGEIF(range_kriteria, kriteria, range_dirata)', explain: 'Boleh juga memakai AVERAGEIFS(D2:D11,C2:C11,"Teh"). Latihan ini meminta AVERAGEIF.' }, common),
        ];
      })(),
      quiz: [
        { q: 'Kriteria untuk "lebih dari nilai di sel F1" ditulis…', options: ['">F1"', '">"&F1', '>F1', '"F1>"'], answer: 1, explain: 'Operator ditulis sebagai teks lalu digabung dengan referensi memakai &.' },
        { q: 'Di SUMIFS, argumen pertama adalah…', options: ['Range kriteria pertama', 'Kriteria pertama', 'Range yang dijumlahkan', 'Jumlah kriteria'], answer: 2, explain: 'SUMIFS(sum_range, criteria_range1, criteria1, …).' },
        { q: 'Kriteria "*kopi*" cocok dengan teks mana?', options: ['Hanya "kopi"', 'Teks yang mengandung "kopi" di mana saja', 'Teks yang diawali "kopi"', 'Teks yang persis 4 huruf'], answer: 1, explain: 'Tanda * di kedua sisi berarti boleh ada karakter apa pun sebelum dan sesudah "kopi".' },
      ],
    },

    {
      id: 'fungsi-teks',
      level: 'menengah',
      title: 'Mengolah teks',
      summary: 'Membersihkan nama, memotong kode, dan menggabungkan teks dengan rumus yang selalu sinkron.',
      minutes: 22,
      goals: [
        'Membersihkan spasi dan huruf kapital dengan TRIM, PROPER, UPPER, LOWER',
        'Memotong teks dengan LEFT, RIGHT, MID, dan mencari posisi dengan FIND',
        'Menggabungkan teks dengan &, CONCAT, dan TEXTJOIN',
      ],
      body: `
<p>Data hasil ketikan orang jarang rapi: ada spasi berlebih, huruf besar-kecil acak, kode yang perlu dipotong. Fungsi teks merapikannya. Karena hasilnya rumus, data baru yang masuk ikut rapi otomatis.</p>

<h2>Merapikan</h2>
<div class="table-wrap"><table class="data">
<thead><tr><th>Fungsi</th><th>Contoh</th><th>Hasil</th></tr></thead>
<tbody>
<tr><td><code>TRIM</code></td><td><code>=TRIM("  budi   santoso ")</code></td><td>budi santoso</td></tr>
<tr><td><code>PROPER</code></td><td><code>=PROPER("budi SANTOSO")</code></td><td>Budi Santoso</td></tr>
<tr><td><code>UPPER</code></td><td><code>=UPPER("jkt")</code></td><td>JKT</td></tr>
<tr><td><code>LOWER</code></td><td><code>=LOWER("Budi@Mail.com")</code></td><td>budi@mail.com</td></tr>
<tr><td><code>SUBSTITUTE</code></td><td><code>=SUBSTITUTE("0812-3456","-","")</code></td><td>08123456</td></tr>
</tbody></table></div>
<p>Fungsi bisa dibungkus fungsi lain. Pada <code>=PROPER(TRIM(A2))</code>, yang dikerjakan lebih dulu adalah bagian paling dalam:</p>
<ol class="trace" aria-label="Cara Excel menghitung PROPER(TRIM(A2))">
<li><code>A2</code><span>"  budi   SANTOSO "</span></li>
<li><code>TRIM(…)</code><span>"budi SANTOSO"</span></li>
<li><code>PROPER(…)</code><span>"Budi Santoso"</span></li>
</ol>

<h2>Memotong teks</h2>
<p>Kode barang <code>JKT-0142-KP</code> berisi tiga informasi: kota, nomor, dan jenis. Untuk mengambil bagiannya:</p>
<figure class="fig" data-fig="text-slice"></figure>
<div class="table-wrap"><table class="data">
<thead><tr><th>Rumus</th><th>Artinya</th><th>Hasil</th></tr></thead>
<tbody>
<tr><td><code>=LEFT(A2, 3)</code></td><td>3 huruf dari kiri</td><td>JKT</td></tr>
<tr><td><code>=MID(A2, 5, 4)</code></td><td>Mulai huruf ke-5, ambil 4</td><td>0142</td></tr>
<tr><td><code>=RIGHT(A2, 2)</code></td><td>2 huruf dari kanan</td><td>KP</td></tr>
<tr><td><code>=LEN(A2)</code></td><td>Panjang teks</td><td>11</td></tr>
</tbody></table></div>
<p>Kalau panjangnya tidak tetap, cari dulu posisi pemisahnya dengan <code>FIND</code>. Nama pengguna email adalah semua huruf sebelum tanda @:</p>
<pre class="syntax"><code>=LEFT(B2, FIND("@", B2) - 1)</code></pre>
<p>Untuk <em>rina@contoh.id</em>, FIND menemukan @ di posisi 5, jadi LEFT mengambil 5 − 1 = 4 huruf: <em>rina</em>. Di Microsoft 365 ada cara lebih singkat: <code>=TEXTBEFORE(B2, "@")</code>.</p>

<aside class="note note--warn"><p class="note-label">Hasilnya teks, bukan angka</p><p><code>MID</code> pada contoh tadi menghasilkan teks "0142". Kalau perlu dihitung, ubah jadi angka dengan <code>=VALUE(MID(A2,5,4))</code>.</p></aside>

<h2>Menyambung teks</h2>
<pre class="syntax"><code>=A2 &amp; " " &amp; B2                <span class="opt">// "Budi" dan "Santoso" → "Budi Santoso"</span>
=TEXTJOIN(", ", TRUE, A2:A6)   <span class="opt">// semua nama dalam satu sel, dipisah koma</span></code></pre>
<p>Angka yang disambung ke teks kehilangan formatnya: <code>="Total: "&amp;1250000</code> tampil "Total: 1250000". Pakai <code>TEXT</code> untuk mengatur tampilannya: <code>="Total: "&amp;TEXT(1250000,"#,##0")</code> tampil "Total: 1,250,000".</p>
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
        { q: 'Apa hasil =LEN(TRIM("  data  analis  "))?', options: ['16', '12', '11', '10'], answer: 1, explain: 'TRIM menghasilkan "data analis" (11 huruf + 1 spasi = 12 karakter).' },
        { q: 'Perbedaan FIND dan SEARCH adalah…', options: ['FIND lebih cepat', 'FIND peka huruf besar/kecil dan tidak mendukung wildcard, SEARCH sebaliknya', 'SEARCH hanya untuk angka', 'Tidak ada bedanya'], answer: 1, explain: 'FIND("a","ABC") gagal, SEARCH("a","ABC") menghasilkan 1.' },
        { q: '=TEXTJOIN("-",TRUE,"A","","B") menghasilkan…', options: ['A--B', 'A-B', 'AB', 'A-B-'], answer: 1, explain: 'TRUE berarti teks kosong dilewati.' },
      ],
    },

    {
      id: 'tanggal-waktu',
      level: 'menengah',
      title: 'Bekerja dengan tanggal',
      summary: 'Mengambil bagian tanggal, menghitung umur dan masa kerja, akhir bulan, dan hari kerja.',
      minutes: 20,
      goals: [
        'Memakai DATE, YEAR, MONTH, DAY, dan WEEKDAY',
        'Menghitung selisih tanggal dengan DATEDIF dan NETWORKDAYS',
        'Menentukan akhir bulan dengan EOMONTH',
      ],
      body: `
<p>Ingat dari pelajaran awal: Excel menyimpan tanggal sebagai angka hari. Akibatnya menyenangkan. Selisih dua tanggal adalah jumlah hari di antaranya, dan tanggal + 7 adalah seminggu kemudian.</p>
<figure class="fig" data-fig="date-serial"></figure>

<h2>Membuat dan memecah tanggal</h2>
<div class="table-wrap"><table class="data">
<thead><tr><th>Rumus</th><th>Hasil</th><th>Kegunaan</th></tr></thead>
<tbody>
<tr><td><code>=DATE(2024, 8, 17)</code></td><td>17/08/2024</td><td>Menyusun tanggal dari tahun, bulan, hari</td></tr>
<tr><td><code>=YEAR(A2)</code></td><td>2024</td><td>Mengambil tahunnya</td></tr>
<tr><td><code>=MONTH(A2)</code></td><td>8</td><td>Mengambil bulannya</td></tr>
<tr><td><code>=DAY(A2)</code></td><td>17</td><td>Mengambil tanggalnya</td></tr>
<tr><td><code>=WEEKDAY(A2, 2)</code></td><td>6</td><td>Hari ke berapa: 1 Senin … 7 Minggu</td></tr>
<tr><td><code>=TODAY()</code></td><td>tanggal hari ini</td><td>Berubah sendiri setiap hari</td></tr>
</tbody></table></div>
<p><code>DATE</code> juga membereskan angka yang kelewat batas: <code>=DATE(2024, 13, 1)</code> otomatis menjadi 1 Januari 2025.</p>

<h2>Menghitung selisih</h2>
<div class="table-wrap"><table class="data">
<thead><tr><th>Pertanyaan</th><th>Rumus</th></tr></thead>
<tbody>
<tr><td>Berapa hari dari A2 sampai B2?</td><td><code>=B2-A2</code></td></tr>
<tr><td>Berapa umurnya dalam tahun penuh?</td><td><code>=DATEDIF(lahir, acuan, "Y")</code></td></tr>
<tr><td>Berapa bulan penuh masa kerjanya?</td><td><code>=DATEDIF(mulai, akhir, "M")</code></td></tr>
<tr><td>Berapa hari kerja (Senin–Jumat)?</td><td><code>=NETWORKDAYS(mulai, akhir)</code></td></tr>
</tbody></table></div>
<p><code>DATEDIF</code> tidak muncul di daftar saran saat mengetik, tapi tetap berfungsi. <code>NETWORKDAYS</code> bisa diberi argumen ketiga berisi daftar tanggal libur nasional agar hari libur ikut dikecualikan.</p>

<aside class="note note--warn"><p class="note-label">Hati-hati dengan TODAY()</p><p>Rumus yang memakai <code>TODAY()</code> hasilnya berbeda besok. Untuk laporan yang perlu dicek ulang, tulis tanggal acuan di satu sel lalu rujuk sel itu.</p></aside>

<h2>Akhir bulan dan jatuh tempo</h2>
<p><code>=EOMONTH(A2, 0)</code> memberi tanggal terakhir di bulan yang sama dengan A2. Angka kedua menggeser bulan: <code>1</code> akhir bulan depan, <code>-1</code> akhir bulan lalu. Awal bulan bisa didapat dari <code>=EOMONTH(A2, -1) + 1</code>.</p>
<p><code>=EDATE(A2, 3)</code> memberi tanggal yang sama tiga bulan kemudian, berguna untuk jatuh tempo cicilan.</p>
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
          Object.assign({ title: 'Hari kerja kontrak', prompt: 'Di <code>G2</code>, hitung jumlah hari kerja (Senin–Jumat) dari tanggal mulai sampai akhir. Diuji sampai <code>G5</code>.', data: base(), answer: 'G2', fill: 'G5', requires: ['NETWORKDAYS'], solution: '=NETWORKDAYS(C2,D2)', hint: 'NETWORKDAYS(mulai, akhir)', explain: 'Untuk mengecualikan libur nasional, tambahkan range tanggal libur sebagai argumen ketiga.' }, common),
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
      id: 'vlookup',
      level: 'menengah',
      title: 'VLOOKUP dan HLOOKUP',
      summary: 'Mencari data dari tabel lain berdasarkan kode, dengan kecocokan tepat atau rentang nilai.',
      minutes: 22,
      goals: [
        'Menulis VLOOKUP dengan empat argumen',
        'Memilih antara pencarian tepat (FALSE) dan perkiraan (TRUE)',
        'Memahami keterbatasan VLOOKUP',
      ],
      body: `
<p>Tabel transaksi hanya berisi kode produk seperti <code>P02</code>. Nama dan harga produknya ada di tabel lain, yang biasa disebut tabel master. <code>VLOOKUP</code> mencari kode itu di tabel master lalu mengambilkan informasi yang kamu minta.</p>
<figure class="fig" data-fig="vlookup"></figure>

<h2>Empat bagian VLOOKUP</h2>
<pre class="syntax"><code>=VLOOKUP(A2, $F$2:$H$6, 3, FALSE)</code></pre>
<dl class="args">
<dt><code>A2</code></dt><dd>Apa yang dicari. Di sini kode produk.</dd>
<dt><code>$F$2:$H$6</code></dt><dd>Di tabel mana mencarinya. Kode harus ada di <strong>kolom pertama</strong> tabel ini.</dd>
<dt><code>3</code></dt><dd>Kolom ke berapa yang diambil, dihitung dari kolom pertama tabel. F = 1, G = 2, H = 3.</dd>
<dt><code>FALSE</code></dt><dd>Cari yang sama persis.</dd>
</dl>
<ol class="trace" aria-label="Cara VLOOKUP mencari P02">
<li><code>"P02"</code><span>Nilai yang dicari</span></li>
<li><code>F2:F6</code><span>Ditemukan di baris ke-2 tabel</span></li>
<li><code>kolom 3</code><span>Ambil isi kolom H di baris itu</span></li>
</ol>

<aside class="note note--warn"><p class="note-label">Jangan lupa FALSE</p><p>Kalau bagian keempat dikosongkan, VLOOKUP mencari nilai yang <em>mendekati</em>. Pada data yang tidak berurutan, hasilnya bisa salah tanpa pesan error apa pun. Untuk mencari kode, ID, atau nama, selalu tulis <code>FALSE</code>.</p></aside>

<h2>Kunci tabelnya dengan $</h2>
<p>Rumus VLOOKUP biasanya disalin ke bawah. Kalau tabel master tidak dikunci, <code>F2:H6</code> ikut bergeser menjadi <code>F3:H7</code>, <code>F4:H8</code>, dan seterusnya. Baris-baris bawah akhirnya mencari di tabel yang terpotong dan menghasilkan <code>#N/A</code>.</p>

<h2>Mencari rentang nilai</h2>
<p>Mode "mendekati" (<code>TRUE</code>) berguna untuk tabel rentang seperti grade, diskon bertingkat, atau tarif pajak. Kolom pertama berisi batas bawah, diurutkan dari kecil ke besar:</p>
<div class="table-wrap"><table class="data">
<thead><tr><th class="num">Batas bawah</th><th>Grade</th></tr></thead>
<tbody><tr><td class="num">0</td><td>E</td></tr><tr><td class="num">50</td><td>D</td></tr><tr><td class="num">60</td><td>C</td></tr><tr><td class="num">70</td><td>B</td></tr><tr><td class="num">85</td><td>A</td></tr></tbody></table></div>
<p>Untuk nilai 78, VLOOKUP turun dari atas dan berhenti di batas terakhir yang tidak melebihi 78, yaitu 70. Hasilnya B.</p>

<h2>Batasan VLOOKUP</h2>
<ul>
<li>Hanya bisa mengambil kolom di <strong>kanan</strong> kolom yang dicari.</li>
<li>Nomor kolom ditulis sebagai angka. Kalau ada kolom baru disisipkan di tabel master, angka 3 bisa menunjuk kolom yang salah.</li>
<li><code>#N/A</code> berarti tidak ketemu. Cek spasi tersembunyi, atau kode yang di satu tabel berupa angka dan di tabel lain berupa teks.</li>
</ul>
<p><code>HLOOKUP</code> sama persis, untuk tabel yang tersusun mendatar. Batasan di atas diatasi INDEX-MATCH dan XLOOKUP di level Mahir.</p>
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
          title: 'Grade berdasarkan rentang',
          prompt: 'Di <code>C2</code>, tentukan huruf mutu memakai tabel batas di <code>E2:F6</code> dengan pencarian perkiraan. Diuji sampai <code>C6</code>.',
          data: putAll(table(['Nama', 'Nilai', 'Huruf'], [['Rina', 78], ['Dimas', 49], ['Sari', 91], ['Bayu', 60], ['Lala', 84]]), [
            ['E1', H('Batas bawah')], ['F1', H('Huruf')],
            ['E2', 0], ['F2', 'E'], ['E3', 50], ['F3', 'D'], ['E4', 60], ['F4', 'C'], ['E5', 70], ['F5', 'B'], ['E6', 85], ['F6', 'A'],
          ]),
          size: [8, 7],
          widths: [64, 52, 56, 20, 92, 56],
          answer: 'C2',
          fill: 'C6',
          requires: ['VLOOKUP'],
          solution: '=VLOOKUP(B2,$E$2:$F$6,2,TRUE)',
          hint: 'Argumen keempat TRUE untuk mencari rentang.',
          explain: 'Bayu dengan nilai tepat 60 mendapat C karena batas bawahnya 60. Lala (84) mendapat B karena belum mencapai 85.',
        },
      ],
      quiz: [
        { q: 'VLOOKUP(A2,$F$2:$I$20,3,FALSE) mengambil data dari kolom…', options: ['C', 'H', 'I', 'F'], answer: 1, explain: 'Kolom ke-3 dari tabel yang dimulai di F adalah H (F=1, G=2, H=3).' },
        { q: 'Kapan argumen keempat VLOOKUP sebaiknya TRUE?', options: ['Saat mencari kode produk', 'Saat mencari rentang, dengan kolom pertama terurut naik', 'Saat tabelnya besar', 'Tidak pernah'], answer: 1, explain: 'Mode perkiraan dirancang untuk rentang seperti grade atau tarif bertingkat.' },
        { q: 'VLOOKUP menghasilkan #N/A padahal kodenya terlihat ada di tabel. Penyebab yang paling mungkin?', options: ['Rumus belum disimpan', 'Ada spasi tersembunyi, atau angka di satu sisi tersimpan sebagai teks', 'Tabel terlalu besar', 'Harus memakai HLOOKUP'], answer: 1, explain: 'Bagi Excel, "KP-01" dan "KP-01 " adalah dua nilai berbeda. TRIM dan VALUE membantu menyamakannya.' },
      ],
    },

    {
      id: 'excel-table',
      level: 'menengah',
      title: 'Excel Table dan structured reference',
      summary: 'Mengubah range biasa menjadi tabel yang otomatis meluas, bergaris, dan mudah dirujuk.',
      minutes: 12,
      goals: [
        'Membuat Excel Table dengan Ctrl + T',
        'Membaca dan menulis structured reference',
        'Memanfaatkan Total Row dan Slicer',
      ],
      body: `
<p>Klik satu sel di dalam data, tekan <kbd>Ctrl</kbd> + <kbd>T</kbd>, lalu OK. Range biasa berubah menjadi <strong>Excel Table</strong>. Tampilannya jadi bergaris, tapi perubahan yang penting ada di cara kerjanya.</p>
<figure class="fig" data-fig="table-grow"></figure>

<h2>Yang berubah setelah jadi tabel</h2>
<ul>
<li><strong>Tabel memanjang sendiri.</strong> Ketik data di baris tepat di bawah tabel, dan baris itu otomatis jadi bagian tabel. Rumus, grafik, dan PivotTable yang memakai tabel ini ikut menghitung baris baru.</li>
<li><strong>Rumus terisi ke seluruh kolom.</strong> Tulis rumus di satu sel kolom baru, Excel mengisinya sampai baris terakhir.</li>
<li><strong>Judul kolom tetap terlihat.</strong> Saat menggulir ke bawah, nama kolom menggantikan huruf A, B, C di bagian atas.</li>
<li><strong>Tombol filter</strong> langsung tersedia di setiap judul.</li>
</ul>
<p>Beri nama tabel di <em>Table Design → Table Name</em>, misalnya <code>tblPenjualan</code>. Nama itu yang dipakai rumus.</p>

<h2>Rumus memakai nama kolom</h2>
<p>Di dalam tabel, rumus tidak lagi menyebut <code>E2:E11</code>, tapi nama kolomnya:</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Alamat biasa</th><th>Di dalam tabel</th></tr></thead>
<tbody>
<tr><td><code>=B2*C2</code></td><td><code>=[@Harga]*[@Qty]</code></td></tr>
<tr><td><code>=SUM(E2:E11)</code></td><td><code>=SUM(tblPenjualan[Penjualan])</code></td></tr>
<tr><td><code>=SUMIFS(E2:E11, B2:B11, "Bandung")</code></td><td><code>=SUMIFS(tblPenjualan[Penjualan], tblPenjualan[Kota], "Bandung")</code></td></tr>
</tbody></table></div>
<p><code>[@Harga]</code> artinya kolom Harga di baris yang sama. Rumus seperti ini bisa dibaca tanpa harus melihat ke kolom mana E atau B. Kamu juga tidak perlu mengetiknya: klik sel atau judul kolom saat menulis rumus, dan Excel menuliskannya.</p>

<h2>Total Row dan Slicer</h2>
<p>Centang <em>Total Row</em> di tab Table Design untuk menambah baris total. Setiap selnya punya dropdown: Sum, Average, Count, dan lainnya. Totalnya ikut berubah saat tabel difilter.</p>
<p><em>Insert Slicer</em> menambahkan tombol filter besar yang mudah diklik, cocok untuk dashboard sederhana.</p>

<aside class="note"><p class="note-label">Catatan</p><p>Lembar latihan di situs ini memakai alamat sel biasa, karena nama kolom tabel hanya ada di Excel. Praktikkan pelajaran ini langsung di Excel.</p></aside>
`,
      exercises: [],
      quiz: [
        { q: 'Pintasan untuk membuat Excel Table adalah…', options: ['Ctrl + T', 'Ctrl + Shift + T', 'Alt + T', 'Ctrl + L saja'], answer: 0, explain: 'Ctrl + T (Ctrl + L juga berfungsi di Windows).' },
        { q: 'Di dalam tabel, [@Qty] berarti…', options: ['Seluruh kolom Qty', 'Nilai Qty di baris yang sama dengan rumus', 'Total kolom Qty', 'Judul kolom Qty'], answer: 1, explain: 'Simbol @ berarti "baris ini".' },
        { q: 'Keuntungan utama memakai tabel sebagai sumber PivotTable adalah…', options: ['PivotTable jadi berwarna', 'Baris baru otomatis ikut terbaca saat PivotTable di-refresh', 'PivotTable tidak perlu di-refresh', 'File lebih kecil'], answer: 1, explain: 'Range tabel meluas otomatis, jadi sumber data PivotTable tidak perlu diubah manual.' },
      ],
    },

    {
      id: 'cf-validasi',
      level: 'menengah',
      title: 'Conditional Formatting dan Data Validation',
      summary: 'Menyorot data penting secara otomatis dan mencegah input yang salah sejak awal.',
      minutes: 16,
      goals: [
        'Memakai aturan bawaan: nilai tertinggi, data bar, skala warna',
        'Menulis aturan berbasis rumus untuk menyorot satu baris penuh',
        'Membuat dropdown dan batasan input dengan Data Validation',
      ],
      body: `
<p>Dua fitur ini menjaga data tetap enak dibaca dan bersih. <strong>Conditional Formatting</strong> mewarnai sel secara otomatis sesuai isinya. <strong>Data Validation</strong> mencegah orang mengetik isi yang salah.</p>

<h2>Mewarnai sel otomatis</h2>
<p>Pilih range, lalu <em>Home → Conditional Formatting</em>. Pilihan yang paling sering dipakai:</p>
<ul>
<li><strong>Highlight Cells Rules</strong>: warnai yang lebih dari, kurang dari, mengandung teks tertentu, atau duplikat.</li>
<li><strong>Top/Bottom Rules</strong>: 10 teratas, di atas rata-rata.</li>
<li><strong>Data Bars</strong>: batang di dalam sel, panjangnya sesuai besar angka.</li>
<li><strong>Color Scales</strong>: gradasi warna dari kecil ke besar.</li>
</ul>
<p>Coba ganti jenis aturannya di bawah ini:</p>
<div data-widget="cf"></div>

<h2>Mewarnai seluruh baris dengan rumus</h2>
<p>Kadang yang ingin diwarnai satu baris penuh, bukan satu sel. Misalnya semua transaksi Jakarta di atas 1 juta. Caranya:</p>
<ol>
<li>Pilih seluruh data, misalnya <code>A2:E11</code>.</li>
<li><em>Conditional Formatting → New Rule → Use a formula to determine which cells to format</em>.</li>
<li>Tulis rumus untuk baris pertama data saja: <code>=AND($B2="Jakarta", $E2&gt;1000000)</code></li>
<li>Pilih warna, lalu OK.</li>
</ol>
<p>Excel menerapkan rumus itu ke semua sel, dengan alamat bergeser seperti saat rumus disalin. Tanda <code>$</code> di depan huruf kolom menjaga agar setiap sel di baris itu memeriksa kolom B dan E, bukan kolom di sebelahnya masing-masing.</p>

<h2>Mencegah salah input</h2>
<p><em>Data → Data Validation</em> membatasi isi sel:</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Jenis</th><th>Contoh pemakaian</th></tr></thead>
<tbody>
<tr><td>List</td><td>Dropdown <code>Jakarta,Bandung,Surabaya</code>. Tidak ada lagi "Jkt" atau "jakarta " dengan spasi.</td></tr>
<tr><td>Whole number</td><td>Qty hanya boleh 1 sampai 1000.</td></tr>
<tr><td>Date</td><td>Tanggal hanya boleh di tahun 2024.</td></tr>
<tr><td>Custom</td><td><code>=COUNTIF($A:$A, A2)=1</code> menolak ID yang sudah pernah dipakai.</td></tr>
</tbody></table></div>
<p>Isi juga tab <em>Error Alert</em> dengan pesan yang jelas, misalnya "Qty harus antara 1 dan 1000". Pesan bawaan Excel tidak memberi tahu apa yang salah.</p>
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
      id: 'grafik',
      level: 'menengah',
      title: 'Memilih grafik yang tepat',
      summary: 'Grafik dipilih berdasarkan pertanyaan yang ingin dijawab, bukan berdasarkan tampilannya.',
      minutes: 12,
      goals: [
        'Mencocokkan jenis grafik dengan pertanyaan analisis',
        'Menghindari kesalahan umum yang membuat grafik menyesatkan',
        'Memakai Sparklines untuk tren ringkas di dalam sel',
      ],
      body: `
<p>Grafik yang baik menjawab satu pertanyaan dengan cepat. Jadi sebelum memilih jenis grafik, tulis dulu pertanyaannya dalam satu kalimat.</p>

<h2>Pilih dari pertanyaannya</h2>
<figure class="fig" data-fig="chart-types"></figure>
<div class="table-wrap"><table class="data">
<thead><tr><th>Pertanyaan</th><th>Grafik</th></tr></thead>
<tbody>
<tr><td>Mana yang paling besar?</td><td>Bar atau column. Urutkan dari besar ke kecil.</td></tr>
<tr><td>Naik atau turun dari waktu ke waktu?</td><td>Line. Waktu di sumbu bawah, dari kiri ke kanan.</td></tr>
<tr><td>Apakah dua hal saling berkaitan?</td><td>Scatter. Contoh: biaya iklan dan penjualan.</td></tr>
<tr><td>Bagaimana sebarannya?</td><td>Histogram. Contoh: berapa siswa di rentang nilai 60–70, 70–80, dan seterusnya.</td></tr>
<tr><td>Berapa porsi masing-masing dari total?</td><td>Pie, hanya kalau bagiannya sedikit (2–5). Selebihnya pakai bar.</td></tr>
<tr><td>Dua angka dengan satuan berbeda?</td><td>Combo: column untuk rupiah, line untuk persen.</td></tr>
</tbody></table></div>
<p>Scatter yang menunjukkan dua hal naik bersamaan belum membuktikan yang satu menyebabkan yang lain. Bisa jadi keduanya dipengaruhi hal ketiga, misalnya musim.</p>

<h2>Membuat grafik</h2>
<p>Pilih data termasuk judul kolomnya, lalu <em>Insert → Recommended Charts</em>. Pintasan <kbd>Alt</kbd> + <kbd>F1</kbd> langsung membuat grafik bawaan di lembar yang sama.</p>

<h2>Grafik yang jujur</h2>
<p>Dua grafik di bawah memakai data yang sama. Yang kiri sumbunya dimulai dari 90, sehingga selisih kecil terlihat seperti lonjakan besar.</p>
<figure class="fig" data-fig="chart-axis"></figure>
<ul>
<li>Sumbu grafik bar dan column dimulai dari nol.</li>
<li>Hindari efek 3D, karena sudut pandangnya mengubah ukuran yang terlihat.</li>
<li>Judul sebaiknya berisi temuannya. "Bandung penyumbang terbesar penjualan kopi Januari" lebih berguna daripada "Penjualan per kota".</li>
<li>Pakai satu warna tegas untuk yang ingin disorot, dan abu-abu untuk sisanya.</li>
<li>Buang yang tidak membantu: garis grid tebal, legenda untuk satu seri, label yang bertumpuk.</li>
</ul>

<h2>Sparklines: grafik mini di dalam sel</h2>
<p><em>Insert → Sparklines</em> membuat grafik garis kecil di dalam satu sel. Cocok untuk menampilkan tren 12 bulan di samping setiap baris tabel, tanpa membuat 12 grafik terpisah.</p>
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
      summary: 'Kombinasi lookup yang fleksibel: bisa ke kiri, tahan sisipan kolom, dan bisa dua arah.',
      minutes: 22,
      goals: [
        'Memakai INDEX untuk mengambil nilai berdasarkan posisi',
        'Memakai MATCH untuk menemukan posisi sebuah nilai',
        'Menggabungkan keduanya untuk lookup ke kiri dan lookup dua arah',
      ],
      body: `
<p>VLOOKUP punya dua kelemahan: tidak bisa mengambil kolom di sebelah kiri, dan memakai nomor kolom yang bisa salah kalau tabel diubah. INDEX dan MATCH mengatasi keduanya. Awalnya terlihat rumit karena ada dua fungsi, tapi masing-masing tugasnya sederhana.</p>

<h2>MATCH: di urutan ke berapa?</h2>
<p><code>MATCH</code> mencari sebuah nilai dalam satu kolom, lalu memberi tahu posisinya.</p>
<pre class="syntax"><code>=MATCH("Sari", A2:A6, 0)     → 3</code></pre>
<p>Artinya Sari ada di urutan ke-3 dalam <code>A2:A6</code>. Angka 0 di akhir berarti cari yang sama persis. Hampir selalu pakai 0.</p>

<h2>INDEX: apa isi urutan ke sekian?</h2>
<p><code>INDEX</code> melakukan kebalikannya. Diberi kolom dan nomor urut, ia mengambil isinya.</p>
<pre class="syntax"><code>=INDEX(C2:C6, 3)     → isi C4</code></pre>

<h2>Digabung</h2>
<p>MATCH mencari posisi di satu kolom, INDEX mengambil isi di posisi yang sama dari kolom lain.</p>
<figure class="fig" data-fig="index-match"></figure>
<pre class="syntax"><code>=INDEX(A2:A6, MATCH("K-118", C2:C6, 0))</code></pre>
<ol class="trace" aria-label="Cara INDEX-MATCH bekerja">
<li><code>MATCH("K-118", C2:C6, 0)</code><span>ID K-118 ada di urutan ke-4</span></li>
<li><code>INDEX(A2:A6, 4)</code><span>Ambil nama di urutan ke-4</span></li>
<li><code>"Bayu"</code><span>Hasil</span></li>
</ol>
<p>Di contoh ini kolom ID (C) ada di kanan kolom nama (A), dan pencariannya tetap berhasil. Rumus ini juga tidak memakai nomor kolom, jadi tetap benar kalau ada kolom baru disisipkan di tengah tabel.</p>

<aside class="note note--warn"><p class="note-label">Harus sejajar</p><p>Kolom yang dicari dan kolom yang diambil harus mulai dan berakhir di baris yang sama, misalnya sama-sama baris 2 sampai 6. Kalau tidak, MATCH menemukan posisi yang benar tapi INDEX mengambil baris yang salah.</p></aside>

<h2>Mencari di baris dan kolom sekaligus</h2>
<p>Untuk tabel berbentuk kotak, misalnya kota di baris dan kuartal di kolom, pakai dua MATCH: satu untuk menemukan barisnya, satu untuk kolomnya.</p>
<pre class="syntax"><code>=INDEX(B2:E5, MATCH("Bandung", A2:A5, 0), MATCH("Q3", B1:E1, 0))</code></pre>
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
      id: 'xlookup',
      level: 'mahir',
      title: 'XLOOKUP',
      summary: 'Pengganti modern VLOOKUP, HLOOKUP, dan INDEX-MATCH dalam satu fungsi.',
      minutes: 18,
      goals: [
        'Menulis XLOOKUP dengan tiga argumen wajib',
        'Menangani data yang tidak ditemukan tanpa IFERROR',
        'Mencari dari bawah dan mengambil beberapa kolom sekaligus',
      ],
      body: `
<p><code>XLOOKUP</code> menggabungkan kemampuan VLOOKUP dan INDEX-MATCH dalam satu fungsi yang lebih mudah ditulis. Fungsi ini ada di Microsoft 365 dan Excel 2021 ke atas. Kalau file akan dibuka di Excel 2019 atau lebih lama, pakai INDEX-MATCH.</p>

<h2>Bentuk dasarnya</h2>
<pre class="syntax"><code>=XLOOKUP(yang_dicari, kolom_dicari, kolom_diambil)
=XLOOKUP("K-118", C2:C6, A2:A6)     → "Bayu"</code></pre>
<p>Tiga bagian, dibaca berurutan: cari K-118, di kolom C, lalu ambil isi kolom A di baris yang sama. Tidak perlu nomor kolom dan tidak perlu menulis FALSE, karena XLOOKUP sudah mencari yang sama persis.</p>
<figure class="fig" data-fig="xlookup"></figure>

<h2>Kalau tidak ketemu</h2>
<p>Bagian keempat diisi teks yang ditampilkan saat nilai tidak ditemukan, sebagai pengganti <code>#N/A</code>:</p>
<pre class="syntax"><code>=XLOOKUP(F1, C2:C6, A2:A6, "Tidak terdaftar")</code></pre>

<h2>Bagian opsional lainnya</h2>
<dl class="args">
<dt>Bagian ke-5</dt><dd>Cara mencocokkan. <code>0</code> sama persis (bawaan). <code>-1</code> sama persis atau yang lebih kecil terdekat, cocok untuk tabel rentang seperti grade. <code>2</code> memakai wildcard <code>*</code> dan <code>?</code>.</dd>
<dt>Bagian ke-6</dt><dd>Arah pencarian. <code>1</code> dari atas (bawaan), <code>-1</code> dari bawah.</dd>
</dl>

<h2>Mencari yang terakhir</h2>
<p>Daftar transaksi diurutkan dari yang terlama. Untuk menemukan transaksi <em>terakhir</em> seorang pelanggan, cari dari bawah:</p>
<pre class="syntax"><code>=XLOOKUP(F1, B2:B9, C2:C9, "Belum ada", 0, -1)</code></pre>

<h2>Mengambil beberapa kolom sekaligus</h2>
<p>Kalau kolom yang diambil lebih dari satu, hasilnya mengisi beberapa sel ke kanan. <code>=XLOOKUP(F1, C2:C6, A2:B6)</code> mengembalikan nama dan divisi sekaligus dalam dua sel.</p>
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
          Object.assign({ title: 'XLOOKUP dasar', prompt: 'Di <code>F2</code>, cari nama karyawan dengan ID di <code>F1</code>.', data: emp('T-301'), answer: 'F2', requires: ['XLOOKUP'], solution: '=XLOOKUP(F1,C2:C6,A2:A6)', hint: 'XLOOKUP(yang_dicari, kolom_ID, kolom_nama)', explain: 'Tiga argumen saja sudah cukup untuk pencarian tepat.' }, common),
          Object.assign({ title: 'Jika tidak ditemukan', prompt: 'ID di <code>F1</code> tidak ada di tabel. Ubah rumusnya agar <code>F2</code> menampilkan teks <code>Tidak ditemukan</code> alih-alih error.', data: emp('K-999'), answer: 'F2', requires: ['XLOOKUP'], solution: '=XLOOKUP(F1,C2:C6,A2:A6,"Tidak ditemukan")', hint: 'Isi argumen keempat dengan "Tidak ditemukan".', explain: 'Tanpa argumen keempat, hasilnya #N/A.' }, common),
          Object.assign({ title: 'Transaksi terakhir', prompt: 'Di <code>F2</code>, ambil nominal transaksi <strong>terakhir</strong> pelanggan di <code>F1</code>. Data terurut berdasarkan tanggal.', data: trx(), answer: 'F2', answerFormat: RP, requires: ['XLOOKUP'], solution: '=XLOOKUP(F1,B2:B9,C2:C9,,0,-1)', size: [11, 7], widths: [86, 120, 92, 20, 84, 96], hint: 'search_mode −1 mencari dari bawah. Argumen keempat boleh dikosongkan dengan dua koma berurutan.', explain: 'Pencarian dari atas akan mengembalikan transaksi pertama (450,000), bukan yang terakhir.' }, common),
        ];
      })(),
      quiz: [
        { q: 'Mode pencocokan bawaan XLOOKUP adalah…', options: ['Perkiraan', 'Tepat', 'Wildcard', 'Tergantung data'], answer: 1, explain: 'Berbeda dengan VLOOKUP, bawaan XLOOKUP adalah pencarian tepat.' },
        { q: 'Argumen yang membuat XLOOKUP mencari dari bawah adalah…', options: ['match_mode = -1', 'search_mode = -1', 'if_not_found = -1', 'return_array terbalik'], answer: 1, explain: 'search_mode −1 mencari dari elemen terakhir ke pertama.' },
        { q: 'Kapan sebaiknya tetap memakai INDEX-MATCH?', options: ['Saat file harus bisa dibuka di Excel 2019 atau lebih lama', 'Saat datanya teks', 'Saat ingin mencari ke kiri', 'Tidak pernah'], answer: 0, explain: 'XLOOKUP hanya ada di Excel 2021 dan Microsoft 365.' },
      ],
    },

    {
      id: 'dynamic-array',
      level: 'mahir',
      title: 'Dynamic array: FILTER, SORT, UNIQUE',
      summary: 'Satu rumus yang menghasilkan banyak nilai dan otomatis meluas ke sel di sekitarnya.',
      minutes: 24,
      goals: [
        'Memahami konsep spill dan error #SPILL!',
        'Memfilter data dengan satu atau banyak kondisi',
        'Mengurutkan dan mengambil nilai unik dengan SORT dan UNIQUE',
      ],
      body: `
<p>Biasanya satu rumus menghasilkan satu nilai di satu sel. Di Microsoft 365 dan Excel 2021, ada fungsi yang menghasilkan <em>banyak</em> nilai. Kamu menulis rumus di satu sel, dan hasilnya meluber ke sel-sel di bawah atau sampingnya. Luberan ini disebut <strong>spill</strong>.</p>
<figure class="fig" data-fig="spill"></figure>

<aside class="note note--warn"><p class="note-label">#SPILL!</p><p>Kalau sel-sel yang akan diisi sudah berisi sesuatu, rumus menampilkan <code>#SPILL!</code> dan tidak menimpa apa pun. Kosongkan sel penghalangnya.</p></aside>

<h2>UNIQUE: daftar tanpa duplikat</h2>
<pre class="syntax"><code>=UNIQUE(B2:B11)</code></pre>
<p>Kolom kota berisi Jakarta, Bandung, Surabaya berulang-ulang. Rumus ini menampilkan masing-masing sekali saja. Kalau ada kota baru di data, daftarnya ikut bertambah.</p>

<h2>FILTER: baris yang memenuhi syarat</h2>
<pre class="syntax"><code>=FILTER(A2:E11, E2:E11&gt;=1000000)
=FILTER(A2:E11, B2:B11=H1, "Tidak ada data")</code></pre>
<p>Bagian kedua adalah syaratnya. Excel memeriksa syarat itu di setiap baris, lalu menampilkan baris yang lolos. Bagian ketiga muncul kalau tidak ada satu pun yang lolos.</p>
<p>Untuk dua syarat, kalikan (keduanya harus benar) atau jumlahkan (salah satu cukup):</p>
<pre class="syntax"><code>=FILTER(A2:E11, (B2:B11="Jakarta")*(C2:C11="Kopi"))     <span class="opt">// Jakarta DAN Kopi</span>
=FILTER(A2:E11, (B2:B11="Jakarta")+(B2:B11="Bandung"))  <span class="opt">// Jakarta ATAU Bandung</span></code></pre>
<p>Ini bekerja karena Excel menghitung TRUE sebagai 1 dan FALSE sebagai 0. Hasil perkalian 1 × 1 = 1 hanya kalau kedua syarat benar.</p>

<h2>SORT dan SORTBY: mengurutkan</h2>
<pre class="syntax"><code>=SORT(A2:E11, 5, -1)          <span class="opt">// urut berdasarkan kolom ke-5, dari terbesar</span>
=SORTBY(A2:A11, E2:E11, -1)   <span class="opt">// urutkan nama berdasarkan kolom penjualan</span>
=SORT(UNIQUE(C2:C11))         <span class="opt">// daftar produk unik, urut abjad</span></code></pre>
<p>Angka <code>1</code> berarti naik (A–Z, kecil ke besar), <code>-1</code> turun. Fungsi-fungsi ini bisa disusun seperti contoh terakhir.</p>

<h2>SEQUENCE: deret angka</h2>
<p><code>=SEQUENCE(10)</code> menghasilkan 1 sampai 10 ke bawah. Gabungkan dengan tanggal untuk membuat kalender: <code>=DATE(2024,1,1)+SEQUENCE(31)-1</code> menghasilkan 1 sampai 31 Januari.</p>

<h2>Merujuk seluruh hasil spill</h2>
<p>Di Excel, tambahkan <code>#</code> setelah alamat sel rumusnya, misalnya <code>=COUNTA(H2#)</code>. Rujukan ini ikut menyesuaikan saat jumlah hasilnya berubah. Lembar latihan di situs ini belum mendukung tanda <code>#</code>, jadi coba bagian ini langsung di Excel.</p>
`,
      exercises: (function () {
        const common = { size: [14, 12], widths: SALES_WIDTHS.concat([92, 86, 76, 52, 96, 40]) };
        return [
          Object.assign({ title: 'Daftar kota unik', prompt: 'Di <code>G2</code>, tampilkan daftar kota tanpa duplikat. Hasilnya akan spill ke bawah.', data: putAll(salesTable(), [['G1', H('Kota unik')]]), answer: 'G2', requires: ['UNIQUE'], solution: '=UNIQUE(B2:B11)', hint: 'UNIQUE(kolom_kota)', explain: 'Tambahkan satu transaksi dari kota baru di Lab, dan daftar ini langsung bertambah.' }, common),
          Object.assign({ title: 'Transaksi besar', prompt: 'Di <code>G2</code>, tampilkan seluruh baris data (kolom A sampai E) yang penjualannya minimal 1.000.000.', data: salesTable(), answer: 'G2', requires: ['FILTER'], solution: '=FILTER(A2:E11,E2:E11>=1000000)', hint: 'FILTER(A2:E11, kondisi_pada_kolom_E)', explain: 'Format tanggal dan angka di hasil spill mengikuti kolom sumbernya.' }, common),
          Object.assign({ title: 'Dua kondisi sekaligus', prompt: 'Di <code>G2</code>, tampilkan baris transaksi <strong>Kopi</strong> di <strong>Jakarta</strong>.', data: salesTable(), answer: 'G2', requires: ['FILTER'], solution: '=FILTER(A2:E11,(B2:B11="Jakarta")*(C2:C11="Kopi"))', hint: 'Kalikan dua kondisi dalam tanda kurung untuk logika AND.', explain: 'Perkalian TRUE×TRUE = 1. Kombinasi lainnya menghasilkan 0, sehingga baris itu tidak ikut.' }, common),
          Object.assign({ title: 'Urutkan dari terbesar', prompt: 'Di <code>G2</code>, tampilkan seluruh data (A2:E11) diurutkan berdasarkan penjualan dari terbesar.', data: salesTable(), answer: 'G2', requires: ['SORT'], solution: '=SORT(A2:E11,5,-1)', hint: 'Penjualan adalah kolom ke-5 dari range. −1 untuk urutan menurun.', explain: 'Data asli tidak berubah. Hanya hasil spill yang terurut.' }, common),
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
      summary: 'Mengalikan lalu menjumlahkan: untuk total nilai, rata-rata tertimbang, dan perhitungan bersyarat yang fleksibel.',
      minutes: 18,
      goals: [
        'Menghitung total dan rata-rata tertimbang dengan SUMPRODUCT',
        'Membuat kondisi dengan perkalian array TRUE/FALSE',
        'Memahami kapan SUMPRODUCT lebih tepat daripada SUMIFS',
      ],
      body: `
<p>Kamu punya kolom harga dan kolom jumlah barang, dan ingin total nilai penjualannya. Biasanya dibuat kolom bantu harga × jumlah, lalu dijumlahkan. <code>SUMPRODUCT</code> melakukannya dalam satu rumus.</p>

<h2>Kalikan per baris, lalu jumlahkan</h2>
<pre class="syntax"><code>=SUMPRODUCT(B2:B4, C2:C4)</code></pre>
<figure class="fig" data-fig="sumproduct"></figure>
<ol class="trace" aria-label="Cara SUMPRODUCT menghitung">
<li><code>B2*C2 + B3*C3 + B4*C4</code><span>Dikalikan per baris</span></li>
<li><code>20000*3 + 15000*2 + 5000*10</code><span>Dengan angkanya</span></li>
<li><code>60000 + 30000 + 50000</code><span>Hasil perkalian</span></li>
<li><code>140000</code><span>Dijumlahkan</span></li>
</ol>

<h2>Rata-rata berbobot</h2>
<p>Nilai akhir dengan bobot tugas 20%, UTS 30%, dan UAS 50% tidak bisa dihitung dengan AVERAGE biasa, karena AVERAGE menganggap semua sama berat.</p>
<pre class="syntax"><code>=SUMPRODUCT(B2:D2, B1:D1) / SUM(B1:D1)</code></pre>
<p>Baris 1 berisi bobot, baris 2 berisi nilai. Membagi dengan jumlah bobot membuat rumusnya tetap benar walaupun total bobot tidak tepat 100%.</p>

<h2>Menjumlah dengan syarat yang rumit</h2>
<p>Perbandingan seperti <code>B2:B11="Jakarta"</code> menghasilkan deretan TRUE dan FALSE, satu untuk setiap baris. Saat dikalikan, TRUE menjadi 1 dan FALSE menjadi 0. Baris yang tidak memenuhi syarat jadi dikali nol dan tidak terhitung.</p>
<pre class="syntax"><code>=SUMPRODUCT((B2:B11="Jakarta") * E2:E11)
=SUMPRODUCT((MONTH(A2:A11)=1) * E2:E11)       <span class="opt">// hanya bulan Januari</span>
=SUMPRODUCT((LEFT(C2:C11,3)="JKT") * E2:E11)   <span class="opt">// kode diawali JKT</span></code></pre>

<h2>SUMIFS atau SUMPRODUCT?</h2>
<p>Untuk syarat yang langsung membandingkan isi kolom, seperti kota sama dengan Jakarta, SUMIFS lebih mudah dibaca. SUMPRODUCT dipakai ketika syaratnya perlu dihitung dulu per baris, seperti <code>MONTH(...)</code> atau <code>LEFT(...)</code> di atas. SUMIFS tidak bisa menerima syarat seperti itu.</p>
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
          title: 'Nilai akhir tertimbang',
          prompt: 'Di <code>B6</code>, hitung nilai akhir: setiap nilai dikalikan bobotnya, dijumlahkan, lalu dibagi total bobot.',
          data: putAll(table(['Komponen', 'Nilai', 'Bobot'], [['Tugas', 85, 0.2], ['UTS', 78, 0.3], ['UAS', 90, 0.5]], [null, null, PCT]), [['A6', H('Nilai akhir')]]),
          size: [8, 4],
          widths: [96, 64, 64],
          answer: 'B6',
          answerFormat: '0.0',
          requires: ['SUMPRODUCT'],
          solution: '=SUMPRODUCT(B2:B4,C2:C4)/SUM(C2:C4)',
          hint: 'SUMPRODUCT(nilai, bobot) / SUM(bobot)',
          explain: 'UAS paling berpengaruh karena bobotnya terbesar.',
        },
        {
          title: 'Unit terjual di Jakarta',
          prompt: 'Di <code>H2</code>, hitung total <strong>unit</strong> yang terjual di Jakarta memakai SUMPRODUCT dan kondisi array.',
          data: putAll(salesTable(), [['G2', H('Unit Jakarta')]]),
          size: [13, 9],
          widths: SALES_WIDTHS.concat([104, 72]),
          answer: 'H2',
          requires: ['SUMPRODUCT'],
          solution: '=SUMPRODUCT((B2:B11="Jakarta")*D2:D11)',
          hint: 'Kalikan (B2:B11="Jakarta") dengan kolom unit.',
          explain: 'Hasilnya sama dengan SUMIF(B2:B11,"Jakarta",D2:D11). Bedanya, pola SUMPRODUCT bisa menampung kondisi yang lebih rumit.',
        },
      ],
      quiz: [
        { q: '=SUMPRODUCT({1,2,3},{4,5,6}) menghasilkan…', options: ['21', '32', '90', '15'], answer: 1, explain: '1×4 + 2×5 + 3×6 = 4 + 10 + 18 = 32.' },
        { q: 'Fungsi tanda -- di depan sebuah kondisi adalah…', options: ['Mengurangi 2', 'Mengubah TRUE/FALSE menjadi 1/0', 'Membuat komentar', 'Membalik urutan'], answer: 1, explain: 'Dua kali negasi mengubah tipe data tanpa mengubah nilainya.' },
        { q: 'Kasus mana yang butuh SUMPRODUCT karena tidak bisa dengan SUMIFS?', options: ['Total penjualan di Bandung', 'Total penjualan bulan Januari ketika kolomnya berisi tanggal lengkap dan tidak ada kolom bulan', 'Jumlah transaksi Kopi', 'Total di atas 1 juta'], answer: 1, explain: 'SUMIFS bisa memakai rentang tanggal, tapi tidak bisa menerapkan MONTH() pada setiap baris. SUMPRODUCT bisa.' },
      ],
    },

    {
      id: 'error-handling',
      level: 'mahir',
      title: 'Membaca dan menangani error',
      summary: 'Arti setiap kode error, cara menelusuri sumbernya, dan kapan memakai IFERROR atau IFNA.',
      minutes: 16,
      goals: [
        'Mengenali arti #N/A, #DIV/0!, #VALUE!, #REF!, #NAME?, dan #SPILL!',
        'Menangani error dengan IFERROR dan IFNA secara tepat',
        'Menelusuri rumus dengan Evaluate Formula dan Trace Precedents',
      ],
      body: `
<p>Kode error terlihat menakutkan, tapi masing-masing memberi petunjuk tentang apa yang salah. Baca kodenya dulu sebelum mencoba menyembunyikannya.</p>

<h2>Arti setiap kode</h2>
<div class="table-wrap"><table class="data">
<thead><tr><th>Kode</th><th>Artinya</th><th>Biasanya karena</th></tr></thead>
<tbody>
<tr><td><code>#N/A</code></td><td>Tidak ketemu</td><td>VLOOKUP/XLOOKUP tidak menemukan nilai yang dicari</td></tr>
<tr><td><code>#DIV/0!</code></td><td>Dibagi nol</td><td>Pembaginya 0 atau selnya kosong</td></tr>
<tr><td><code>#VALUE!</code></td><td>Jenis data salah</td><td>Teks ikut dihitung, misalnya <code>="abc"+1</code></td></tr>
<tr><td><code>#REF!</code></td><td>Alamat rusak</td><td>Baris atau kolom yang dirujuk sudah dihapus</td></tr>
<tr><td><code>#NAME?</code></td><td>Nama tidak dikenal</td><td>Salah ketik nama fungsi, atau teks lupa diberi kutip</td></tr>
<tr><td><code>#NUM!</code></td><td>Angka tidak mungkin</td><td>Misalnya akar dari bilangan negatif</td></tr>
<tr><td><code>#SPILL!</code></td><td>Hasil terhalang</td><td>Ada isi di area yang akan diisi rumus spill</td></tr>
<tr><td><code>#####</code></td><td>Bukan error</td><td>Kolom terlalu sempit. Lebarkan kolomnya.</td></tr>
</tbody></table></div>

<h2>IFERROR dan IFNA</h2>
<pre class="syntax"><code>=IFERROR(B2/C2, "-")
=IFNA(VLOOKUP(A2, $F$2:$H$6, 3, FALSE), "Tidak terdaftar")</code></pre>
<p>Keduanya berarti: jalankan rumus ini, dan kalau hasilnya error, tampilkan pengganti.</p>
<p>Bedanya penting. <code>IFERROR</code> menyembunyikan <em>semua</em> jenis error, termasuk yang menandakan rumusmu rusak, seperti <code>#REF!</code> dan <code>#NAME?</code>. Laporan jadi terlihat beres padahal ada yang salah.</p>
<p><code>IFNA</code> hanya menangkap <code>#N/A</code> (tidak ketemu). Error lain tetap terlihat. Untuk pencarian, pakai IFNA.</p>

<aside class="note"><p class="note-label">Pilih pengganti dengan sadar</p><p>Mengganti error dengan 0 membuat rata-rata ikut turun. Teks seperti <code>"-"</code> atau sel kosong <code>""</code> dilewati oleh AVERAGE, jadi lebih aman.</p></aside>

<h2>Melacak sumber masalah</h2>
<ul>
<li><strong>Evaluate Formula</strong> (<em>Formulas → Evaluate Formula</em>) menjalankan rumus selangkah demi selangkah, sehingga terlihat di bagian mana error muncul.</li>
<li><strong>Trace Precedents</strong> menggambar panah ke sel-sel yang dipakai rumus.</li>
<li>Blok sebagian rumus di Formula Bar lalu tekan <kbd>F9</kbd> untuk melihat hasil bagian itu saja. Tekan <kbd>Esc</kbd> sesudahnya supaya rumus tidak berubah.</li>
<li><kbd>Ctrl</kbd> + <kbd>&#96;</kbd> menampilkan rumus di semua sel, bukan hasilnya.</li>
</ul>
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
      id: 'let-lambda',
      level: 'mahir',
      title: 'LET dan LAMBDA',
      summary: 'Memberi nama pada bagian rumus agar mudah dibaca, dan membuat fungsi sendiri.',
      minutes: 15,
      goals: [
        'Memakai LET untuk menamai nilai antara dalam rumus',
        'Menghindari perhitungan berulang di rumus panjang',
        'Mengenal LAMBDA untuk fungsi buatan sendiri',
      ],
      body: `
<p>Rumus panjang sulit dibaca karena isinya alamat sel dan potongan perhitungan yang diulang-ulang. <code>LET</code> memungkinkan kamu memberi nama pada potongan itu di dalam rumus. Fungsi ini ada di Microsoft 365 dan Excel 2021.</p>

<h2>Memberi nama di dalam rumus</h2>
<p>Penjual mendapat komisi 5% kalau mencapai target, dan 2% kalau tidak. Tanpa LET:</p>
<pre class="syntax"><code>=IF(B2&gt;=C2, B2*5%, B2*2%)</code></pre>
<p>Dengan LET, B2 diberi nama <code>penjualan</code> dan C2 diberi nama <code>target</code>:</p>
<pre class="syntax"><code>=LET(penjualan, B2,
     target,    C2,
     IF(penjualan&gt;=target, penjualan*5%, penjualan*2%))</code></pre>
<p>Polanya: pasangan nama dan nilai sebanyak yang kamu perlukan, lalu di bagian terakhir perhitungan yang memakai nama-nama itu.</p>

<h2>Kapan LET berguna</h2>
<p>Untuk rumus sependek contoh di atas, LET tidak terlalu perlu. Manfaatnya terasa ketika potongan yang sama dipakai berkali-kali. Tanpa LET, <code>FILTER(...)</code> berikut harus ditulis dua kali dan dihitung dua kali:</p>
<pre class="syntax"><code>=LET(data, FILTER(A2:E11, B2:B11="Jakarta"),
     IF(ROWS(data)&gt;3, SORT(data, 5, -1), data))</code></pre>
<p>Aturan nama: diawali huruf, tanpa spasi, dan tidak boleh mirip alamat sel. <code>harga</code> dan <code>rata_rata</code> boleh. <code>A1</code> dan <code>Q4</code> tidak boleh.</p>
<p>Tekan <kbd>Alt</kbd> + <kbd>Enter</kbd> di Formula Bar untuk pindah baris di dalam rumus, seperti contoh di atas.</p>

<h2>LAMBDA: membuat fungsi sendiri</h2>
<p><code>LAMBDA</code> (Microsoft 365) mengubah rumus menjadi fungsi bernama yang bisa dipakai di seluruh workbook. Caranya lewat <em>Formulas → Name Manager → New</em>:</p>
<pre class="syntax"><code>Name       : KOMISI
Refers to  : =LAMBDA(penjualan, target,
                IF(penjualan&gt;=target, penjualan*5%, penjualan*2%))

Di sel     : =KOMISI(B2, C2)</code></pre>
<p>Kalau aturan komisi berubah, kamu cukup mengubah definisinya di Name Manager, dan semua sel yang memakai <code>KOMISI</code> ikut berubah. Lembar latihan di situs ini mendukung LET tapi belum LAMBDA, jadi coba LAMBDA langsung di Excel.</p>
`,
      exercises: [
        {
          title: 'Komisi dengan LET',
          prompt: 'Di <code>D2</code>, hitung komisi: 5% dari penjualan jika penjualan ≥ target, selain itu 2%. Gunakan LET untuk menamai penjualan dan target. Diuji sampai <code>D5</code>.',
          data: table(['Sales', 'Penjualan', 'Target', 'Komisi'], [['Rina', 52000000, 50000000], ['Dimas', 41000000, 45000000], ['Sari', 60000000, 60000000], ['Bayu', 38000000, 40000000]], [null, RP, RP]),
          size: [7, 5],
          widths: [72, 100, 100, 96],
          answer: 'D2',
          fill: 'D5',
          answerFormat: RP,
          requires: ['LET'],
          solution: '=LET(penjualan,B2,target,C2,IF(penjualan>=target,penjualan*5%,penjualan*2%))',
          hint: 'LET(penjualan, B2, target, C2, IF(…))',
          explain: 'Sari mencapai tepat 100% target, jadi mendapat 5%.',
        },
      ],
      quiz: [
        { q: 'Argumen terakhir LET adalah…', options: ['Nama pertama', 'Perhitungan yang hasilnya ditampilkan', 'Jumlah variabel', 'Range data'], answer: 1, explain: 'Argumen sebelumnya berupa pasangan nama dan nilai. Yang terakhir adalah perhitungannya.' },
        { q: 'Nama mana yang tidak valid di dalam LET?', options: ['total', 'harga_satuan', 'B2', 'rata2x'], answer: 2, explain: 'B2 adalah alamat sel, jadi tidak bisa dipakai sebagai nama.' },
        { q: 'Di mana fungsi LAMBDA disimpan agar bisa dipakai di seluruh workbook?', options: ['Format Cells', 'Name Manager', 'Data Validation', 'Power Query'], answer: 1, explain: 'Simpan sebagai nama di Formulas → Name Manager.' },
      ],
    },

    {
      id: 'pivottable',
      level: 'mahir',
      title: 'PivotTable',
      summary: 'Meringkas ribuan baris menjadi tabel ringkasan dengan menyeret field, tanpa menulis rumus.',
      minutes: 20,
      goals: [
        'Membuat PivotTable dan mengatur Rows, Columns, Values, dan Filters',
        'Mengubah cara ringkasan: Sum, Count, Average, dan persentase dari total',
        'Mengelompokkan tanggal dan menyegarkan data',
      ],
      body: `
<p>Pertanyaan seperti "berapa total penjualan tiap kota untuk setiap produk?" bisa dijawab dengan banyak SUMIFS. PivotTable menjawabnya dengan menyeret nama kolom, tanpa menulis rumus. Data aslinya tidak berubah sama sekali.</p>
<figure class="fig" data-fig="pivot-flow"></figure>

<h2>Membuat PivotTable</h2>
<ol>
<li>Klik satu sel di dalam data. Pastikan datanya rapi: satu baris judul, tanpa baris kosong.</li>
<li><em>Insert → PivotTable</em>, pilih <em>New Worksheet</em>, lalu OK.</li>
<li>Di panel <em>PivotTable Fields</em> di kanan, seret nama kolom ke salah satu dari empat kotak.</li>
</ol>
<div class="table-wrap"><table class="data">
<thead><tr><th>Kotak</th><th>Isinya jadi…</th><th>Contoh</th></tr></thead>
<tbody>
<tr><td>Rows</td><td>Label di kiri, satu baris per nilai</td><td>Kota</td></tr>
<tr><td>Columns</td><td>Label di atas, satu kolom per nilai</td><td>Produk</td></tr>
<tr><td>Values</td><td>Angka yang dihitung</td><td>Penjualan (dijumlah)</td></tr>
<tr><td>Filters</td><td>Penyaring untuk seluruh tabel</td><td>Bulan</td></tr>
</tbody></table></div>
<p>Coba sendiri. Pilih isi Rows, Columns, dan Values di bawah ini, lalu lihat ringkasannya berubah.</p>
<div data-widget="pivot"></div>

<h2>Mengganti jenis hitungan</h2>
<p>Klik kanan angka di PivotTable → <em>Summarize Values By</em> untuk mengganti Sum menjadi Count, Average, Max, atau Min. Pilih <em>Show Values As → % of Grand Total</em> untuk melihat porsinya dalam persen.</p>

<h2>Mengelompokkan tanggal</h2>
<p>Tanggal yang ditaruh di Rows bisa dikelompokkan per bulan, kuartal, atau tahun. Klik kanan salah satu tanggal → <em>Group</em>. Excel versi baru sering melakukannya otomatis.</p>

<h2>Jangan lupa Refresh</h2>
<p>PivotTable <strong>tidak</strong> ikut berubah saat data sumbernya diubah. Klik kanan → <em>Refresh</em>, atau <em>Data → Refresh All</em>.</p>
<p>Kalau sumbernya range biasa, baris baru yang ditambahkan di bawahnya juga tidak terbaca. Ubah dulu sumbernya menjadi Excel Table (<kbd>Ctrl</kbd> + <kbd>T</kbd>), sehingga baris baru ikut masuk saat Refresh.</p>

<aside class="note"><p class="note-label">PivotTable atau rumus?</p><p>PivotTable cocok untuk mencoba-coba sudut pandang dengan cepat. SUMIFS dan dynamic array cocok untuk laporan yang tata letaknya tetap dan harus selalu terbarui tanpa Refresh.</p></aside>
`,
      exercises: [],
      quiz: [
        { q: 'Untuk menampilkan total penjualan per kota, field Kota diletakkan di area…', options: ['Values', 'Rows', 'Filters', 'Tidak perlu'], answer: 1, explain: 'Kota menjadi label baris, dan Penjualan diletakkan di Values.' },
        { q: 'Data sumber bertambah 50 baris. Apa yang perlu dilakukan agar PivotTable ikut berubah?', options: ['Tidak perlu apa-apa', 'Refresh, dan pastikan range sumber mencakup baris baru', 'Membuat PivotTable baru', 'Menyimpan ulang file'], answer: 1, explain: 'PivotTable perlu di-refresh. Jika sumbernya Excel Table, range-nya meluas otomatis.' },
        { q: 'Pilihan untuk melihat porsi setiap kota terhadap total adalah…', options: ['Summarize Values By → Count', 'Show Values As → % of Grand Total', 'Group', 'Sort A–Z'], answer: 1, explain: '% of Grand Total membagi setiap nilai dengan total keseluruhan.' },
      ],
    },

    {
      id: 'power-query',
      level: 'mahir',
      title: 'Power Query dan alur kerja dashboard',
      summary: 'Membersihkan dan menggabungkan data secara otomatis, lalu menyusunnya menjadi dashboard yang bisa di-refresh.',
      minutes: 18,
      goals: [
        'Memahami peran Power Query dalam alur data',
        'Mengenal transformasi umum: tipe data, unpivot, merge, dan append',
        'Menyusun dashboard sederhana yang mudah diperbarui',
      ],
      body: `
<p>Setiap bulan kamu menerima file penjualan baru, lalu mengulang langkah yang sama: hapus kolom yang tidak perlu, rapikan nama, gabungkan dengan bulan lalu. Power Query merekam langkah-langkah itu sekali. Bulan berikutnya, cukup klik <em>Refresh</em>.</p>
<figure class="fig" data-fig="pq-pipeline"></figure>

<h2>Memulai</h2>
<p>Buka <em>Data → Get Data</em>, lalu pilih sumbernya: file Excel, CSV, satu folder berisi banyak file, atau tabel di workbook yang sama. Data terbuka di jendela <strong>Power Query Editor</strong>.</p>
<p>Setiap tindakanmu tercatat di panel <strong>Applied Steps</strong> di kanan, seperti daftar resep. Klik sebuah langkah untuk melihat kondisi data saat itu, atau hapus langkah yang keliru. File aslinya tidak pernah diubah.</p>

<h2>Langkah yang paling sering dipakai</h2>
<div class="table-wrap"><table class="data">
<thead><tr><th>Langkah</th><th>Kegunaan</th></tr></thead>
<tbody>
<tr><td>Change Type</td><td>Memastikan tanggal dibaca sebagai tanggal dan angka sebagai angka</td></tr>
<tr><td>Remove Columns / Rows</td><td>Membuang kolom tidak terpakai, baris kosong, dan judul ganda</td></tr>
<tr><td>Trim, Capitalize</td><td>Merapikan spasi dan huruf kapital satu kolom sekaligus</td></tr>
<tr><td>Split Column</td><td>Memecah "JKT-0142-KP" menjadi tiga kolom</td></tr>
<tr><td>Unpivot Columns</td><td>Mengubah kolom Jan, Feb, Mar menjadi dua kolom: Bulan dan Nilai</td></tr>
<tr><td>Merge Queries</td><td>Menggabungkan dua tabel lewat kolom kunci, seperti VLOOKUP untuk seluruh tabel</td></tr>
<tr><td>Append Queries</td><td>Menumpuk tabel berstruktur sama, misalnya data Januari di atas Februari</td></tr>
</tbody></table></div>
<p>Selesai mengolah, klik <em>Close &amp; Load</em>. Hasilnya muncul sebagai Excel Table di lembar baru.</p>

<h2>Menyusun dashboard yang bisa di-refresh</h2>
<ol>
<li><strong>File sumber</strong>: data mentah, tidak diedit tangan.</li>
<li><strong>Power Query</strong>: membersihkan dan menggabungkan, lalu memuat hasilnya sebagai tabel.</li>
<li><strong>Lembar hitung</strong>: PivotTable, atau rumus SUMIFS dan dynamic array.</li>
<li><strong>Lembar dashboard</strong>: beberapa angka utama, 2 sampai 4 grafik, dan Slicer untuk memfilter.</li>
</ol>
<p>Dengan alur ini, memperbarui dashboard cukup dengan mengganti file sumber lalu menekan <em>Data → Refresh All</em>. Tidak ada salin-tempel manual yang bisa terlewat.</p>

<aside class="note"><p class="note-label">Sebelum membuat dashboard</p><p>Tulis dulu 2 sampai 3 pertanyaan yang ingin dijawab pembacanya, misalnya "kota mana yang turun bulan ini?". Setiap grafik di dashboard harus menjawab salah satunya. Angka terpenting taruh di kiri atas.</p></aside>
`,
      exercises: [],
      quiz: [
        { q: 'Di mana langkah-langkah transformasi Power Query tercatat?', options: ['Formula Bar', 'Applied Steps', 'Name Manager', 'Status Bar'], answer: 1, explain: 'Setiap langkah ada di panel Applied Steps dan bisa diubah kapan saja.' },
        { q: 'Tabel punya kolom Jan, Feb, Mar, …, Des. Transformasi untuk mengubahnya menjadi kolom Bulan dan Nilai adalah…', options: ['Append', 'Merge', 'Unpivot Columns', 'Split Column'], answer: 2, explain: 'Unpivot mengubah kolom-kolom menjadi baris.' },
        { q: 'Apa yang dilakukan saat data bulan baru tersedia, jika dashboard dibangun dengan Power Query?', options: ['Membuat ulang semua grafik', 'Mengganti atau menambah file sumber, lalu Refresh All', 'Menyalin data secara manual', 'Membuat PivotTable baru'], answer: 1, explain: 'Langkah transformasi dijalankan ulang secara otomatis.' },
      ],
    },
  ];

  lessons.forEach((l, i) => { l.index = i; l.no = i + 1; });

  global.CURRICULUM = { levels, lessons, datasets: { SALES_ROWS } };
})(window);
