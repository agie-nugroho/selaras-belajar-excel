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
      id: 'persen-pembulatan',
      level: 'pemula',
      title: 'Persentase dan pembulatan',
      summary: 'Porsi dari total, persen kenaikan, diskon dan PPN, lalu membulatkan angka dengan fungsi yang tepat.',
      minutes: 18,
      goals: [
        'Menghitung porsi dari total dan persen perubahan tanpa tertukar',
        'Menghitung harga setelah diskon bertingkat dan PPN',
        'Memilih ROUND, ROUNDUP, ROUNDDOWN, INT, atau MOD sesuai kebutuhan',
      ],
      body: `
<p>Hampir setiap laporan kerja memuat persen: porsi penjualan, kenaikan dibanding bulan lalu, diskon, pajak. Rumusnya pendek, tetapi salah membagi dengan angka yang keliru bisa membuat kesimpulan laporan terbalik.</p>

<h2>Persen adalah angka biasa</h2>
<p>Bagi Excel, 25% sama dengan 0,25. Format persen hanya mengubah tampilan. Jadi <code>=B2*25%</code> sama persis dengan <code>=B2*0.25</code>.</p>
<aside class="note note--warn"><p class="note-label">Jebakan format</p><p>Kalau kamu mengetik 25 lalu memberi format persen, tampilannya menjadi 2500%. Ketik langsung <code>25%</code>, atau <code>0.25</code> lalu beri format persen.</p></aside>

<h2>Tiga rumus persen yang paling sering dipakai</h2>
<div class="table-wrap"><table class="data">
<thead><tr><th>Kebutuhan</th><th>Pola rumus</th><th>Contoh</th></tr></thead>
<tbody>
<tr><td>Porsi dari total</td><td>bagian ÷ total</td><td><code>=B2/SUM($B$2:$B$6)</code></td></tr>
<tr><td>Persen perubahan</td><td>(baru − lama) ÷ lama</td><td><code>=(C2-B2)/B2</code></td></tr>
<tr><td>Nilai setelah naik/turun</td><td>nilai × (1 ± persen)</td><td><code>=B2*(1-15%)</code></td></tr>
</tbody></table></div>
<p>Pada porsi dari total, kunci range total dengan <code>$</code>. Tanpa itu, range ikut bergeser saat rumus disalin ke bawah dan porsinya tidak lagi berjumlah 100%.</p>

<h2>Persen perubahan: bagi dengan angka lama</h2>
<p>Penjualan Februari 8 juta, Maret 10 juta. Kenaikannya 2 juta, lalu dibagi angka <em>lama</em>:</p>
<ol class="trace" aria-label="Cara menghitung persen kenaikan">
<li><code>=(10000000-8000000)/8000000</code><span>Selisih dibagi angka lama</span></li>
<li><code>=2000000/8000000</code><span>Selisih 2 juta</span></li>
<li><code>25%</code><span>Hasil setelah diberi format persen</span></li>
</ol>
<p>Kesalahan yang sering terjadi adalah membagi dengan angka baru (2 ÷ 10 = 20%). Hasil negatif berarti turun. Kalau angka lama nol, Excel menampilkan <code>#DIV/0!</code>, karena kenaikan dari nol memang tidak punya persen. Cara menanganinya dibahas di pelajaran Menangani error.</p>
<aside class="note"><p class="note-label">Persen vs poin persen</p><p>Margin naik dari 20% ke 25% adalah kenaikan <strong>5 poin persen</strong>, tetapi kenaikan <strong>25%</strong> dibanding margin lama. Tulis jelas mana yang kamu maksud di laporan.</p></aside>

<h2>Diskon bertingkat dan PPN</h2>
<p>Harga Rp200.000 diskon 15% menjadi <code>=200000*(1-15%)</code> = Rp170.000. PPN 11% dihitung dari harga setelah diskon: <code>=170000*(1+11%)</code> = Rp188.700.</p>
<p>Diskon 10% lalu tambahan 5% <strong>tidak sama</strong> dengan diskon 15%. Rumusnya <code>=B2*(1-10%)*(1-5%)</code>, dan pembeli membayar 85,5% dari harga, bukan 85%.</p>
<p>Kebalikannya juga sering ditanyakan: harga sudah termasuk PPN Rp111.000, berapa harga sebelum pajak? Bagi, jangan kurangi: <code>=111000/(1+11%)</code> = Rp100.000.</p>

<h2>Membulatkan</h2>
<div class="table-wrap"><table class="data">
<thead><tr><th>Rumus</th><th class="num">Hasil untuk 12.345,678</th><th>Dipakai untuk</th></tr></thead>
<tbody>
<tr><td><code>ROUND(A1,2)</code></td><td class="num">12.345,68</td><td>Pembulatan biasa ke 2 desimal</td></tr>
<tr><td><code>ROUND(A1,-3)</code></td><td class="num">12.000</td><td>Ke ribuan terdekat, misalnya harga jual</td></tr>
<tr><td><code>ROUNDUP(A1,0)</code></td><td class="num">12.346</td><td>Selalu ke atas: jumlah kardus, jumlah armada</td></tr>
<tr><td><code>ROUNDDOWN(A1,0)</code></td><td class="num">12.345</td><td>Selalu ke bawah: paket utuh yang bisa dibuat</td></tr>
<tr><td><code>INT(A1)</code></td><td class="num">12.345</td><td>Bagian bulat dari angka positif</td></tr>
</tbody></table></div>
<p>Argumen kedua menentukan posisi pembulatan: 2 berarti dua angka di belakang koma, 0 berarti bilangan bulat, −2 berarti ratusan, −3 berarti ribuan.</p>
<p><code>MOD</code> memberi sisa bagi. 17 kardus ditata di rak isi 5: <code>=INT(17/5)</code> = 3 rak penuh, dan <code>=MOD(17,5)</code> = 2 kardus tersisa.</p>
<aside class="note"><p class="note-label">Format tidak sama dengan ROUND</p><p>Format tanpa desimal hanya menyembunyikan desimal. Nilai aslinya tetap ikut dihitung, sehingga total di laporan bisa berbeda Rp1 dari jumlah angka yang tampil. Kalau angka itu akan ditagihkan atau dicetak, bulatkan dengan <code>ROUND</code>.</p></aside>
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
      id: 'data-besar',
      level: 'pemula',
      title: 'Bekerja dengan data besar dan banyak sheet',
      summary: 'Freeze Panes, navigasi cepat, Find & Replace, nama range, rumus antar-sheet, dan menyiapkan cetak.',
      minutes: 15,
      goals: [
        'Menjaga judul kolom tetap terlihat saat menggulir ribuan baris',
        'Memilih dan berpindah di data besar tanpa menyeret mouse',
        'Merujuk sel di sheet lain dan memberi nama pada range',
      ],
      body: `
<p>Data kerja jarang hanya 10 baris. Laporan penjualan bulanan bisa berisi ribuan transaksi, dan satu file sering punya banyak sheet. Pelajaran ini berisi kebiasaan kecil yang membuat data sebesar itu tetap nyaman dikerjakan.</p>

<h2>Freeze Panes: judul tetap di atas</h2>
<p>Saat menggulir ke baris 800, kamu tidak lagi melihat judul kolom. Klik sel <code>B2</code>, lalu pilih <em>View → Freeze Panes → Freeze Panes</em>. Baris 1 dan kolom A akan selalu terlihat.</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Klik sel ini dulu</th><th>Yang dikunci</th></tr></thead>
<tbody>
<tr><td><code>A2</code></td><td>Baris 1 saja (atau pakai <em>Freeze Top Row</em>)</td></tr>
<tr><td><code>B1</code></td><td>Kolom A saja (atau <em>Freeze First Column</em>)</td></tr>
<tr><td><code>B2</code></td><td>Baris 1 dan kolom A sekaligus</td></tr>
<tr><td><code>C3</code></td><td>Baris 1–2 dan kolom A–B</td></tr>
</tbody></table></div>
<p>Aturannya: yang dikunci adalah semua baris di atas dan semua kolom di kiri sel yang kamu klik.</p>

<h2>Navigasi dan memilih data dengan cepat</h2>
<div class="table-wrap"><table class="data">
<thead><tr><th>Tombol</th><th>Kegunaan</th></tr></thead>
<tbody>
<tr><td><kbd>Ctrl</kbd> + <kbd>↓</kbd></td><td>Lompat ke baris terakhir data (berhenti di sel kosong)</td></tr>
<tr><td><kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>↓</kbd></td><td>Memilih dari sel aktif sampai ujung data</td></tr>
<tr><td><kbd>Ctrl</kbd> + <kbd>A</kbd></td><td>Memilih seluruh blok data di sekitar sel aktif</td></tr>
<tr><td><kbd>Ctrl</kbd> + <kbd>G</kbd> atau <kbd>F5</kbd></td><td>Go To: ketik alamat, lalu Enter</td></tr>
<tr><td><kbd>Ctrl</kbd> + <kbd>F</kbd> / <kbd>Ctrl</kbd> + <kbd>H</kbd></td><td>Cari / cari dan ganti</td></tr>
</tbody></table></div>
<aside class="note note--warn"><p class="note-label">Sel kosong di tengah data</p><p><kbd>Ctrl</kbd> + panah berhenti di sel kosong. Kalau lompatanmu berhenti di baris 214 padahal data sampai 900, berarti ada baris kosong yang perlu diperiksa. Ini juga cara cepat menemukan data yang bolong.</p></aside>

<h2>Find &amp; Replace untuk merapikan massal</h2>
<p>Tekan <kbd>Ctrl</kbd> + <kbd>H</kbd>, isi <em>Find what</em> dengan "Jkt" dan <em>Replace with</em> dengan "Jakarta", lalu <em>Replace All</em>. Klik <em>Options</em> untuk mencentang <em>Match entire cell contents</em>, supaya "Jkt" di dalam kata lain tidak ikut terganti.</p>

<h2>Rumus antar-sheet</h2>
<p>Untuk mengambil sel dari sheet lain, tulis nama sheet, tanda seru, lalu alamatnya:</p>
<pre class="syntax"><code>=Januari!B2
='Penjualan Jan'!B2
=SUM(Januari!E2:E500)</code></pre>
<p>Nama sheet yang mengandung spasi harus diapit tanda petik satu. Cara paling aman: ketik <code>=</code>, klik tab sheet tujuan, klik selnya, lalu tekan Enter. Excel menulis alamatnya untukmu.</p>
<p>Kalau sheet Januari, Februari, dan Maret punya tata letak yang sama persis, <code>=SUM(Januari:Maret!B2)</code> menjumlahkan B2 dari ketiganya sekaligus.</p>

<h2>Memberi nama pada range</h2>
<p>Pilih range harga, klik Name Box di kiri atas, ketik <code>TarifPPN</code> atau <code>DaftarHarga</code>, lalu Enter. Setelah itu rumus bisa ditulis <code>=B2*TarifPPN</code>, yang jauh lebih mudah dibaca daripada <code>=B2*Pengaturan!$C$4</code>. Nama juga otomatis absolut, jadi tidak perlu tanda <code>$</code>. Semua nama bisa diubah di <em>Formulas → Name Manager</em>.</p>

<h2>Menyiapkan cetak</h2>
<ul>
<li><em>Page Layout → Print Titles → Rows to repeat at top</em>: baris judul tercetak di setiap halaman.</li>
<li><em>Scale to Fit → Width: 1 page</em>: semua kolom muat di satu lebar kertas.</li>
<li><em>View → Page Break Preview</em>: geser garis biru untuk mengatur batas halaman.</li>
</ul>
`,
      exercises: [],
      quiz: [
        { q: 'Kamu ingin baris 1 dan kolom A tetap terlihat saat menggulir. Sel mana yang diklik sebelum Freeze Panes?', options: ['A1', 'A2', 'B2', 'B1'], answer: 2, explain: 'Freeze Panes mengunci semua baris di atas dan semua kolom di kiri sel aktif.' },
        { q: 'Penulisan yang benar untuk sel B2 di sheet bernama Penjualan Jan adalah…', options: ['=Penjualan Jan!B2', "='Penjualan Jan'!B2", '=[Penjualan Jan]B2', '="Penjualan Jan"!B2'], answer: 1, explain: 'Nama sheet berspasi diapit tanda petik satu, lalu tanda seru.' },
        { q: 'Ctrl + ↓ berhenti di baris 214, padahal data sampai baris 900. Kemungkinan penyebabnya?', options: ['File rusak', 'Ada sel kosong di kolom itu', 'Freeze Panes aktif', 'Filter belum dipasang'], answer: 1, explain: 'Ctrl + panah berhenti di batas antara sel berisi dan sel kosong.' },
      ],
    },
    {
      id: 'cek-hasil',
      level: 'pemula',
      title: 'Memeriksa hasil hitungan sendiri',
      summary: 'Total kontrol, perbandingan dengan tanda =, status bar, dan cara menelusuri rumus supaya angka di laporan bisa dipertanggungjawabkan.',
      minutes: 15,
      goals: [
        'Membuat total kontrol untuk memastikan jumlah baris dan kolom cocok',
        'Membandingkan dua angka dengan rumus yang menghasilkan TRUE atau FALSE',
        'Menemukan range yang tidak mencakup semua data',
      ],
      body: `
<p>Rumus yang salah tetap menghasilkan angka, dan angka itu terlihat sama meyakinkannya dengan angka yang benar. Excel tidak memberi peringatan kalau range SUM kurang satu baris atau ada total yang diketik tangan. Karena itu analis yang teliti selalu menyisihkan beberapa menit untuk memeriksa hasilnya sendiri sebelum laporan dikirim.</p>

<h2>Total kontrol: hitung dua kali dengan jalan berbeda</h2>
<p>Pada tabel yang punya total per baris dan total per kolom, kedua jalan harus berakhir di angka yang sama. Jumlahkan kolom Total, lalu jumlahkan baris Total. Kalau keduanya berbeda, ada yang salah di salah satu sel.</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Cabang</th><th>Jan</th><th>Feb</th><th>Total</th></tr></thead>
<tbody>
<tr><td>Bandung</td><td>120</td><td>135</td><td>255</td></tr>
<tr><td>Bekasi</td><td>98</td><td>104</td><td>202</td></tr>
<tr><td><strong>Total</strong></td><td>218</td><td>239</td><td>?</td></tr>
</tbody></table></div>
<p>Jumlah kolom Total adalah 255 + 202 = 457. Jumlah baris Total adalah 218 + 239 = 457. Cocok. Cara ini disebut <em>cross-footing</em> dan dipakai di akuntansi sejak sebelum ada komputer.</p>

<h2>Membandingkan dua angka dengan tanda =</h2>
<p>Rumus yang diawali sama dengan lalu berisi perbandingan menghasilkan <code>TRUE</code> atau <code>FALSE</code>:</p>
<pre class="syntax"><code>=SUM(E2:E5)=SUM(B6:D6)</code></pre>
<p>Hasil <code>TRUE</code> berarti kedua total cocok. Untuk mengetahui seberapa jauh selisihnya, kurangkan saja: <code>=E2-SUM(B2:D2)</code>. Selisih 0 berarti cocok, angka lain menunjukkan besar kesalahannya.</p>
<aside class="note note--warn"><p class="note-label">Desimal bisa menipu</p><p>Komputer menyimpan desimal dalam bentuk biner, jadi <code>=0.1+0.2=0.3</code> bisa menghasilkan FALSE. Untuk angka berdesimal, bulatkan dulu kedua sisi: <code>=ROUND(A1,2)=ROUND(B1,2)</code>.</p></aside>

<h2>Hitung cepat lewat status bar</h2>
<p>Pilih sebuah range, lalu lihat bilah di bagian bawah jendela Excel. Di sana muncul Average, Count, dan Sum dari sel yang dipilih, tanpa perlu menulis rumus. Klik kanan bilah itu untuk menambah Min dan Max.</p>
<ul>
<li>Bandingkan Sum di status bar dengan hasil rumus SUM di laporan.</li>
<li>Kalau Count di status bar lebih kecil dari jumlah baris yang kamu pilih, ada sel kosong atau angka yang tersimpan sebagai teks.</li>
</ul>

<h2>Menelusuri rumus</h2>
<p>Kesalahan paling sering bukan salah fungsi, melainkan salah range. Data bertambah sampai baris 50, tetapi rumusnya masih <code>=SUM(B2:B40)</code>. Tiga cara menemukannya:</p>
<ol>
<li>Klik sel rumus lalu tekan <kbd>F2</kbd>. Setiap range yang dirujuk diberi bingkai berwarna di lembar.</li>
<li>Tekan <kbd>Ctrl</kbd> + <kbd>&#96;</kbd> untuk menampilkan rumus di semua sel. Rumus yang tidak sama dengan tetangganya, atau angka yang diketik di tengah kolom rumus, akan terlihat mencolok.</li>
<li>Pakai <em>Formulas → Trace Precedents</em> untuk menggambar panah ke sel-sel yang dipakai sebuah rumus.</li>
</ol>
<aside class="note"><p class="note-label">Kebiasaan sebelum mengirim laporan</p><p>Periksa satu baris secara manual dengan kalkulator, cocokkan total dengan sumber data, dan pastikan tidak ada angka yang diketik di kolom yang seharusnya berisi rumus.</p></aside>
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
        { q: 'Selisih total kontrol adalah 27. Dugaan pertama yang masuk akal?', options: ['Ada dua digit yang tertukar saat mengetik', 'Rumus SUM rusak', 'Excel salah hitung', 'Ada baris tersembunyi'], answer: 0, explain: 'Selisih yang habis dibagi 9 sering berasal dari digit tertukar, misalnya 52 diketik 25.' },
      ],
    },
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
      id: 'logika-lanjut',
      level: 'menengah',
      title: 'Logika lanjutan: SWITCH, NOT, dan aturan bertingkat',
      summary: 'Menerjemahkan aturan bisnis yang rumit ke rumus yang tetap mudah dibaca dan diperiksa.',
      minutes: 18,
      goals: [
        'Memetakan kode ke nama dengan SWITCH',
        'Menggabungkan AND, OR, dan NOT dalam satu syarat',
        'Menghindari kesalahan umum pada syarat rentang dan sel kosong',
      ],
      body: `
<p>Aturan di tempat kerja jarang berupa satu syarat. "Bonus diberikan jika target tercapai dan masa kerja minimal 2 tahun, atau statusnya karyawan tetap" adalah contoh yang umum. Pelajaran ini membahas cara menulis aturan seperti itu tanpa tersesat di tanda kurung.</p>

<h2>SWITCH: mencocokkan nilai persis</h2>
<p>Kalau syaratnya berupa "sama dengan" untuk beberapa nilai, <code>SWITCH</code> lebih ringkas daripada IF bertingkat:</p>
<pre class="syntax"><code>=SWITCH(B2, "J","Jakarta", "B","Bandung", "S","Surabaya", "Lainnya")</code></pre>
<p>Bentuknya: nilai yang diperiksa, lalu pasangan <em>cocok, hasil</em>, dan satu nilai cadangan di akhir. Tanpa cadangan, kode yang tidak terdaftar menghasilkan <code>#N/A</code>.</p>
<p>SWITCH hanya untuk kecocokan persis. Untuk rentang (≥ 85, ≥ 75, …) tetap pakai IFS. Kalau daftarnya panjang atau sering berubah, simpan di tabel terpisah dan ambil dengan XLOOKUP.</p>

<h2>Menggabungkan AND, OR, dan NOT</h2>
<p>Pecah aturannya menjadi kalimat pendek sebelum menulis rumus:</p>
<ol>
<li>Target tercapai: <code>B2&gt;=C2</code></li>
<li>Senior <em>atau</em> karyawan tetap: <code>OR(D2&gt;=2, E2="Tetap")</code></li>
<li>Keduanya harus benar: <code>AND(langkah 1, langkah 2)</code></li>
</ol>
<pre class="syntax"><code>=IF(AND(B2&gt;=C2, OR(D2&gt;=2, E2="Tetap")), "Bonus", "-")</code></pre>
<p><code>NOT</code> membalik hasil. <code>NOT(E2="Kontrak")</code> sama dengan <code>E2&lt;&gt;"Kontrak"</code>. Pakai yang lebih mudah dibaca oleh rekan kerjamu.</p>

<h2>Tiga kesalahan yang paling sering</h2>
<div class="table-wrap"><table class="data">
<thead><tr><th>Ditulis</th><th>Masalahnya</th><th>Yang benar</th></tr></thead>
<tbody>
<tr><td><code>=IF(60&lt;=B2&lt;=80, …)</code></td><td>Excel tidak membaca perbandingan berantai</td><td><code>AND(B2&gt;=60, B2&lt;=80)</code></td></tr>
<tr><td><code>=IF(B2="Jakarta" OR "Bandung", …)</code></td><td>OR adalah fungsi, bukan kata sambung</td><td><code>OR(B2="Jakarta", B2="Bandung")</code></td></tr>
<tr><td><code>=IF(B2&lt;50, "Kurang", …)</code></td><td>Sel kosong dianggap 0, jadi ikut "Kurang"</td><td><code>IF(B2="", "", IF(B2&lt;50, …))</code></td></tr>
</tbody></table></div>

<h2>TRUE dan FALSE bisa dihitung</h2>
<p>Dalam perhitungan, TRUE bernilai 1 dan FALSE bernilai 0. Karena itu <code>=(B2&gt;=75)*(C2&gt;=80%)</code> menghasilkan 1 hanya jika kedua syarat benar. Pola perkalian ini sama dengan AND, dan menjadi dasar FILTER serta SUMPRODUCT di level Mahir.</p>
<aside class="note"><p class="note-label">Tulis aturan sebagai tabel</p><p>Untuk aturan yang lebih dari tiga cabang, buat tabel keputusan di samping data: kolom syarat dan kolom hasil. Rumus menjadi pendek, dan orang non-teknis bisa memeriksa aturannya tanpa membaca rumus.</p></aside>
`,
      exercises: (function () {
        return [
          { title: 'Kode ke nama kota', prompt: 'Di <code>C2</code>, ubah kode cabang menjadi nama kota: J = Jakarta, B = Bandung, S = Surabaya, selain itu "Lainnya". Diuji sampai <code>C7</code>.', data: table(['No Order', 'Kode', 'Kota'], [['A-01', 'J'], ['A-02', 'S'], ['A-03', 'B'], ['A-04', 'M'], ['A-05', 'J'], ['A-06', 'B']]), size: [9, 5], widths: [72, 56, 96], answer: 'C2', fill: 'C7', requires: ['SWITCH'], solution: '=SWITCH(B2,"J","Jakarta","B","Bandung","S","Surabaya","Lainnya")', hint: 'SWITCH(B2, "J","Jakarta", …, "Lainnya")', explain: 'Kode M tidak terdaftar, jadi mendapat nilai cadangan "Lainnya".' },
          { title: 'Aturan bonus', prompt: 'Bonus diberikan jika penjualan ≥ target <strong>dan</strong> (masa kerja ≥ 2 tahun <strong>atau</strong> status "Tetap"). Di <code>F2</code>, tampilkan "Bonus" atau "-". Diuji sampai <code>F7</code>.', data: table(['Nama', 'Penjualan', 'Target', 'Masa Kerja', 'Status', 'Bonus'], [['Rina', 120, 100, 1, 'Tetap'], ['Dimas', 95, 100, 4, 'Tetap'], ['Sari', 140, 120, 3, 'Kontrak'], ['Bayu', 110, 100, 1, 'Kontrak'], ['Lala', 100, 100, 2, 'Kontrak'], ['Tono', 80, 90, 5, 'Tetap']]), size: [9, 8], widths: [64, 72, 60, 80, 72, 64], answer: 'F2', fill: 'F7', requires: ['AND', 'OR'], solution: '=IF(AND(B2>=C2,OR(D2>=2,E2="Tetap")),"Bonus","-")', hint: 'Tulis OR(…) dulu untuk bagian dalam kurung, lalu masukkan ke AND bersama syarat target.', explain: 'Bayu mencapai target tetapi masa kerjanya 1 tahun dan statusnya Kontrak, jadi tidak dapat bonus. Lala tepat di target dan tepat 2 tahun, jadi dapat.' },
          { title: 'Abaikan sel kosong', prompt: 'Di <code>C2</code>, tulis "Remedial" jika nilai di bawah 60, "Lulus" jika 60 ke atas, dan biarkan kosong ("") jika nilainya belum diisi. Diuji sampai <code>C7</code>.', data: table(['Nama', 'Nilai', 'Status'], [['Rina', 82], ['Dimas', 55], ['Sari', null], ['Bayu', 60], ['Lala', null], ['Tono', 41]]), size: [9, 5], widths: [64, 56, 88], answer: 'C2', fill: 'C7', solution: '=IF(B2="","",IF(B2<60,"Remedial","Lulus"))', hint: 'Periksa B2="" lebih dulu, baru periksa nilainya.', explain: 'Tanpa pemeriksaan sel kosong, Sari dan Lala akan tercatat Remedial karena sel kosong dianggap 0.' },
        ];
      })(),
      quiz: [
        { q: 'Hasil =SWITCH("X","A",1,"B",2) adalah…', options: ['0', '#N/A', 'FALSE', '2'], answer: 1, explain: 'Tidak ada yang cocok dan tidak ada nilai cadangan, jadi hasilnya #N/A.' },
        { q: 'Cara benar menguji apakah A1 di antara 10 dan 20 (inklusif)?', options: ['=10<=A1<=20', '=AND(A1>=10,A1<=20)', '=OR(A1>=10,A1<=20)', '=A1>=10 AND A1<=20'], answer: 1, explain: 'Keduanya harus benar, jadi pakai AND dengan dua perbandingan terpisah.' },
        { q: 'Jika A1 = 80 dan B1 = 70%, hasil =(A1>=75)*(B1>=80%) adalah…', options: ['1', '0', 'TRUE', '#VALUE!'], answer: 1, explain: 'TRUE × FALSE = 1 × 0 = 0.' },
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
      id: 'ringkasan-statistik',
      level: 'menengah',
      title: 'Ringkasan statistik untuk laporan',
      summary: 'Rata-rata atau median, nilai ekstrem per kelompok, distribusi frekuensi, dan total yang ikut filter.',
      minutes: 20,
      goals: [
        'Memilih antara rata-rata dan median saat ada nilai ekstrem',
        'Mencari nilai tertinggi dan terendah per kelompok dengan MAXIFS dan MINIFS',
        'Membuat tabel distribusi frekuensi dengan COUNTIFS',
      ],
      body: `
<p>Laporan yang baik tidak hanya menyebut total. Pembaca juga ingin tahu nilai yang umum, yang paling tinggi, yang paling rendah, dan bagaimana sebarannya. Semua itu bisa dihitung dengan fungsi yang sudah kamu kenal, ditambah beberapa yang baru.</p>

<h2>Rata-rata bisa menyesatkan</h2>
<p>Lima karyawan bergaji 5, 5, 6, 6, dan 7 juta, lalu satu direktur bergaji 60 juta. Rata-ratanya 14,8 juta, padahal tidak ada satu pun karyawan yang gajinya mendekati angka itu.</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Ukuran</th><th>Rumus</th><th class="num">Hasil</th><th>Artinya</th></tr></thead>
<tbody>
<tr><td>Rata-rata</td><td><code>AVERAGE</code></td><td class="num">14,8 juta</td><td>Total dibagi jumlah data. Tertarik oleh nilai ekstrem.</td></tr>
<tr><td>Median</td><td><code>MEDIAN</code></td><td class="num">6 juta</td><td>Nilai tengah setelah diurutkan. Tahan terhadap nilai ekstrem.</td></tr>
</tbody></table></div>
<p>Untuk gaji, harga rumah, nilai transaksi, dan waktu tunggu, median biasanya lebih jujur menggambarkan "yang umum". Laporkan keduanya kalau selisihnya besar, karena selisih itu sendiri adalah temuan: ada nilai ekstrem yang perlu diperiksa.</p>

<h2>Tertinggi dan terendah per kelompok</h2>
<pre class="syntax"><code>=MAXIFS(D2:D500, B2:B500, "Bandung")
=MINIFS(D2:D500, B2:B500, "Bandung", C2:C500, "Kopi")
=AVERAGEIFS(D2:D500, B2:B500, "Bandung")</code></pre>
<p>Polanya sama dengan SUMIFS: range yang dihitung lebih dulu, lalu pasangan range syarat dan syaratnya. Kalau tidak ada data yang cocok, MAXIFS dan MINIFS menghasilkan 0, bukan error. Periksa dengan COUNTIFS bila hasil 0 terasa aneh.</p>

<h2>Distribusi frekuensi</h2>
<p>Pertanyaan seperti "berapa transaksi di bawah 50 ribu, 50–100 ribu, dan di atas 100 ribu?" dijawab dengan tabel kelompok (sering disebut <em>bin</em>). Tulis batas bawah dan batas atas tiap kelompok, lalu hitung dengan COUNTIFS:</p>
<pre class="syntax"><code>=COUNTIFS($B$2:$B$500, "&gt;="&amp;E2, $B$2:$B$500, "&lt;"&amp;F2)</code></pre>
<p>Pakai <code>&gt;=</code> untuk batas bawah dan <code>&lt;</code> untuk batas atas, supaya nilai yang tepat di batas hanya masuk ke satu kelompok. Jumlah semua kelompok harus sama dengan jumlah data. Kalau tidak, ada nilai yang tidak tertangkap batasmu.</p>

<h2>Total yang ikut filter: SUBTOTAL</h2>
<p><code>SUM</code> tetap menjumlah baris yang disembunyikan filter. <code>SUBTOTAL</code> hanya menghitung baris yang terlihat:</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Rumus</th><th>Hasil</th></tr></thead>
<tbody>
<tr><td><code>=SUBTOTAL(9, D2:D500)</code></td><td>Jumlah baris yang terlihat</td></tr>
<tr><td><code>=SUBTOTAL(1, D2:D500)</code></td><td>Rata-rata baris yang terlihat</td></tr>
<tr><td><code>=SUBTOTAL(3, D2:D500)</code></td><td>Jumlah sel terisi yang terlihat</td></tr>
</tbody></table></div>

<aside class="note"><p class="note-label">Di Excel tersedia juga</p><p><code>STDEV.S</code> (simpangan baku), <code>PERCENTILE.INC</code>, <code>QUARTILE.INC</code>, dan <code>MODE.SNGL</code>. Fungsi ini belum bisa dicoba di lembar situs ini, tetapi cara pakainya sama: <code>=PERCENTILE.INC(B2:B500, 0.9)</code> memberi nilai yang lebih tinggi dari 90% data.</p></aside>
`,
      exercises: (function () {
        const trx = () => table(['ID', 'Cabang', 'Nilai'], [
          ['T01', 'Bandung', 45000], ['T02', 'Jakarta', 128000], ['T03', 'Bandung', 76000], ['T04', 'Surabaya', 52000], ['T05', 'Jakarta', 39000], ['T06', 'Bandung', 210000],
          ['T07', 'Surabaya', 98000], ['T08', 'Jakarta', 64000], ['T09', 'Bandung', 30000], ['T10', 'Jakarta', 150000], ['T11', 'Surabaya', 47000], ['T12', 'Bandung', 88000],
        ], [null, null, RP]);
        return [
          { title: 'Median nilai transaksi', prompt: 'Di <code>F2</code>, hitung median nilai transaksi. Bandingkan dengan rata-ratanya di <code>F3</code> yang sudah tersedia.', data: putAll(trx(), [['E2', H('Median')], ['E3', H('Rata-rata')], ['F3', { v: '=AVERAGE(C2:C13)', f: RP }]]), size: [15, 7], widths: [48, 80, 88, 24, 80, 96], answer: 'F2', answerFormat: RP, requires: ['MEDIAN'], solution: '=MEDIAN(C2:C13)', hint: 'MEDIAN(range_nilai)', explain: 'Rata-rata lebih tinggi dari median karena satu transaksi 210 ribu menarik rata-rata ke atas.' },
          { title: 'Transaksi terbesar per cabang', prompt: 'Di <code>F2</code>, tampilkan nilai transaksi tertinggi untuk cabang yang tertulis di <code>E2</code>. Diuji sampai <code>F4</code>.', data: putAll(trx(), [['E1', H('Cabang')], ['F1', H('Tertinggi')], ['E2', 'Bandung'], ['E3', 'Jakarta'], ['E4', 'Surabaya']]), size: [15, 7], widths: [48, 80, 88, 24, 80, 96], answer: 'F2', fill: 'F4', answerFormat: RP, requires: ['MAXIFS'], solution: '=MAXIFS($C$2:$C$13,$B$2:$B$13,E2)', hint: 'MAXIFS(range_nilai, range_cabang, E2). Kunci kedua range dengan $.', explain: 'Merujuk E2 sebagai syarat membuat rumus yang sama bisa dipakai untuk semua cabang.' },
          { title: 'Distribusi frekuensi', prompt: 'Di <code>G2</code>, hitung jumlah transaksi yang nilainya ≥ batas bawah (kolom E) dan &lt; batas atas (kolom F). Diuji sampai <code>G5</code>.', data: putAll(trx(), [['E1', H('Dari')], ['F1', H('Sampai')], ['G1', H('Jumlah')], ['E2', { v: 0, f: RP }], ['F2', { v: 50000, f: RP }], ['E3', { v: 50000, f: RP }], ['F3', { v: 100000, f: RP }], ['E4', { v: 100000, f: RP }], ['F4', { v: 200000, f: RP }], ['E5', { v: 200000, f: RP }], ['F5', { v: 1000000, f: RP }]]), size: [15, 8], widths: [48, 80, 88, 24, 80, 80, 64], answer: 'G2', fill: 'G5', requires: ['COUNTIFS'], solution: '=COUNTIFS($C$2:$C$13,">="&E2,$C$2:$C$13,"<"&F2)', hint: 'Dua syarat pada range yang sama: ">="&E2 dan "<"&F2.', explain: 'Totalnya 12, sama dengan jumlah transaksi. Seandainya ada transaksi tepat 50.000, ia hanya masuk kelompok kedua karena batas atas memakai tanda <.' },
        ];
      })(),
      quiz: [
        { q: 'Data waktu tunggu (menit): 5, 6, 6, 7, 95. Ukuran yang paling mewakili waktu tunggu umum adalah…', options: ['Rata-rata (23,8)', 'Median (6)', 'Maksimum (95)', 'Total (119)'], answer: 1, explain: 'Satu nilai ekstrem (95) menarik rata-rata jauh ke atas. Median tetap 6.' },
        { q: 'MAXIFS tidak menemukan data yang cocok. Hasilnya…', options: ['#N/A', '0', 'Kosong', '#VALUE!'], answer: 1, explain: 'MAXIFS dan MINIFS mengembalikan 0 jika tidak ada data yang memenuhi syarat.' },
        { q: 'Data difilter hanya menampilkan Bandung. Rumus yang menjumlah baris terlihat saja adalah…', options: ['=SUM(D2:D500)', '=SUBTOTAL(9,D2:D500)', '=SUMIF(D2:D500,">0")', '=COUNT(D2:D500)'], answer: 1, explain: 'SUBTOTAL dengan kode 9 hanya menjumlah baris yang terlihat.' },
      ],
    },
    {
      id: 'statistik-sebaran',
      level: 'menengah',
      title: 'Sebaran data: simpangan baku, kuartil, dan pencilan',
      summary: 'Mengukur seberapa beragam data dengan STDEV.S dan kuartil, lalu menandai pencilan dengan aturan IQR tanpa asal menghapus.',
      minutes: 22,
      goals: [
        'Menjelaskan arti simpangan baku dan memilih STDEV.S atau STDEV.P',
        'Menghitung kuartil, persentil, dan rentang antarkuartil (IQR)',
        'Menandai pencilan dengan aturan 1,5 × IQR',
      ],
      body: `
<p>Dua toko punya rata-rata waktu antar 30 menit. Di toko pertama hampir semua pesanan tiba di menit 28 sampai 32. Di toko kedua ada yang 10 menit dan ada yang 60 menit. Rata-ratanya sama, pengalaman pelanggannya sangat berbeda. Ukuran sebaran menjawab pertanyaan yang tidak bisa dijawab rata-rata: seberapa konsisten datanya.</p>

<h2>Simpangan baku</h2>
<p>Simpangan baku (<em>standard deviation</em>) kira-kira adalah jarak rata-rata setiap data ke nilai rata-ratanya. Satuannya sama dengan datanya, jadi simpangan baku 4 menit pada data waktu antar mudah dibayangkan.</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Fungsi</th><th>Dipakai saat</th></tr></thead>
<tbody>
<tr><td><code>STDEV.S</code></td><td>Datanya sampel, misalnya 200 pesanan dari ribuan pesanan bulan ini. Ini pilihan yang paling sering tepat.</td></tr>
<tr><td><code>STDEV.P</code></td><td>Datanya mencakup seluruh populasi, misalnya nilai semua karyawan di satu divisi.</td></tr>
</tbody></table></div>
<p><code>STDEV</code> tanpa akhiran adalah nama lama dari <code>STDEV.S</code>. Untuk membandingkan sebaran dua kelompok yang skalanya berbeda, bagi simpangan baku dengan rata-ratanya. Hasilnya disebut koefisien variasi: <code>=STDEV.S(B2:B200)/AVERAGE(B2:B200)</code>.</p>

<h2>Kuartil dan persentil</h2>
<p>Kuartil membagi data yang sudah diurutkan menjadi empat bagian sama banyak:</p>
<pre class="syntax"><code>=QUARTILE.INC(range, 1)   Q1: 25% data berada di bawahnya
=QUARTILE.INC(range, 2)   Q2: sama dengan MEDIAN
=QUARTILE.INC(range, 3)   Q3: 75% data berada di bawahnya</code></pre>
<p>Persentil lebih bebas: <code>=PERCENTILE.INC(B2:B200, 0.9)</code> memberi batas 10% pesanan paling lama. Angka seperti ini sering dipakai sebagai target layanan, misalnya "90% pesanan tiba di bawah 40 menit".</p>
<p>Selisih Q3 dan Q1 disebut rentang antarkuartil (IQR). IQR menunjukkan lebar 50% data di bagian tengah dan tidak terpengaruh nilai ekstrem.</p>

<h2>Menandai pencilan dengan aturan IQR</h2>
<p>Pencilan (<em>outlier</em>) adalah nilai yang jauh dari kebanyakan data. Aturan yang umum dipakai:</p>
<ol class="trace" aria-label="Batas pencilan">
<li><code>Batas bawah</code><span>Q1 − 1,5 × IQR</span></li>
<li><code>Batas atas</code><span>Q3 + 1,5 × IQR</span></li>
<li><code>Di luar batas</code><span>ditandai sebagai pencilan</span></li>
</ol>
<pre class="syntax"><code>=IF(B2&gt;$F$3+1.5*($F$3-$F$2), "Pencilan", "Normal")</code></pre>
<p>Dengan Q1 di <code>F2</code> dan Q3 di <code>F3</code>, rumusnya pendek dan mudah diperiksa.</p>
<aside class="note note--warn"><p class="note-label">Tandai, jangan langsung hapus</p><p>Pesanan 95 menit bisa jadi salah input jam, bisa juga pesanan yang memang terlambat karena hujan. Yang pertama boleh diperbaiki. Yang kedua justru informasi penting bagi manajer. Periksa dulu penyebabnya, lalu tulis keputusanmu di catatan analisis.</p></aside>

<h2>Nilai yang paling sering muncul</h2>
<p><code>=MODE.SNGL(C2:C200)</code> memberi angka yang paling sering muncul, misalnya jumlah item per pesanan yang paling umum. Untuk data kategori seperti nama produk, pakai <code>COUNTIF</code> per kategori lalu cari yang terbesar.</p>
`,
      exercises: (function () {
        const durasi = [32, 28, 35, 41, 30, 29, 33, 95, 31, 36, 27, 34];
        const base = () => table(['Pesanan', 'Durasi (mnt)', 'Status'], durasi.map((v, i) => [`ORD-${String(i + 1).padStart(2, '0')}`, v]));
        const common = { size: [15, 7], widths: [72, 92, 80, 24, 110, 72] };
        return [
          Object.assign({ title: 'Simpangan baku', prompt: 'Data berisi 12 pesanan yang diambil acak dari pesanan bulan ini. Di <code>F2</code>, hitung simpangan baku durasi antar.', data: putAll(base(), [['E2', 'Simpangan baku']]), answer: 'F2', answerFormat: '0.0', solution: '=STDEV.S(B2:B13)', requires: ['STDEV.S'], hint: 'Datanya sampel, jadi pakai STDEV.S.', explain: 'Sekitar 18,5 menit, besar sekali untuk rata-rata 37,6 menit. Penyebabnya satu pesanan 95 menit. Tanpa pesanan itu simpangan bakunya hanya sekitar 4,1 menit.' }, common),
          Object.assign({ title: 'Rentang antarkuartil', prompt: 'Di <code>F4</code>, hitung IQR, yaitu kuartil ketiga dikurangi kuartil pertama.', data: putAll(base(), [['E4', 'IQR']]), answer: 'F4', answerFormat: '0.00', solution: '=QUARTILE.INC(B2:B13,3)-QUARTILE.INC(B2:B13,1)', requires: ['QUARTILE.INC'], hint: 'QUARTILE.INC(B2:B13,3) dikurangi QUARTILE.INC(B2:B13,1).', explain: 'Q1 = 29,75 dan Q3 = 35,25, jadi IQR = 5,5 menit. Separuh pesanan di bagian tengah hanya berbeda 5,5 menit satu sama lain.' }, common),
          Object.assign({ title: 'Tandai pencilan', prompt: 'Q1 ada di <code>F2</code> dan Q3 di <code>F3</code>. Di <code>C2</code>, tulis "Pencilan" jika durasi lebih besar dari Q3 + 1,5 × IQR, selain itu "Normal". Diuji sampai <code>C13</code>.', data: putAll(base(), [['E2', 'Q1'], ['F2', 29.75], ['E3', 'Q3'], ['F3', 35.25]]), answer: 'C2', fill: 'C13', solution: '=IF(B2>$F$3+1.5*($F$3-$F$2),"Pencilan","Normal")', requires: ['IF'], hint: 'Batas atasnya $F$3+1.5*($F$3-$F$2). Kunci dengan $ supaya tidak bergeser saat disalin.', explain: 'Batas atas 43,5 menit. Hanya ORD-08 (95 menit) yang melewatinya. ORD-04 (41 menit) memang lebih lama, tetapi masih wajar.' }, common),
        ];
      })(),
      quiz: [
        { q: 'Kamu punya data 300 pesanan dari total 12.000 pesanan tahun ini. Fungsi simpangan baku yang tepat?', options: ['STDEV.P', 'STDEV.S', 'AVERAGE', 'MODE.SNGL'], answer: 1, explain: 'Datanya sampel dari populasi yang lebih besar, jadi STDEV.S.' },
        { q: 'Q1 = 20 dan Q3 = 30. Berapa batas atas pencilan menurut aturan 1,5 × IQR?', options: ['45', '35', '30', '50'], answer: 0, explain: 'IQR = 10. Batas atas = 30 + 1,5 × 10 = 45.' },
        { q: 'Satu nilai ditandai pencilan. Tindakan pertama yang paling tepat?', options: ['Langsung menghapusnya', 'Mengganti dengan rata-rata', 'Memeriksa penyebabnya: salah input atau kejadian nyata', 'Mengabaikan seluruh kolom'], answer: 2, explain: 'Pencilan bisa berupa kesalahan data atau informasi penting. Keputusannya bergantung pada penyebabnya.' },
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
      id: 'membersihkan-data',
      level: 'menengah',
      title: 'Membersihkan data mentah',
      summary: 'Angka yang tersimpan sebagai teks, tanggal yang tidak terbaca, data ganda, dan sel kosong: cara menemukan dan memperbaikinya.',
      minutes: 22,
      goals: [
        'Mengenali angka dan tanggal yang tersimpan sebagai teks',
        'Mengubah teks seperti "Rp 125.000" dan "05/03/2026" menjadi nilai yang bisa dihitung',
        'Menandai data ganda tanpa langsung menghapusnya',
      ],
      body: `
<p>Data dari sistem lain, formulir online, atau rekap manual hampir tidak pernah langsung siap dianalisis. Sebagian besar waktu analis habis di tahap ini. Kabar baiknya, masalahnya cenderung berulang, jadi cara memperbaikinya juga bisa diulang.</p>

<h2>Periksa dulu sebelum mengubah</h2>
<p>Sebelum memperbaiki apa pun, jawab beberapa pertanyaan ini. Semuanya bisa dijawab dengan rumus pendek:</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Pertanyaan</th><th>Cara memeriksa</th></tr></thead>
<tbody>
<tr><td>Berapa sel kosong di kolom ini?</td><td><code>=COUNTBLANK(D2:D500)</code></td></tr>
<tr><td>Apakah semua isi kolom angka benar-benar angka?</td><td>Bandingkan <code>=COUNT(D2:D500)</code> dengan <code>=COUNTA(D2:D500)</code></td></tr>
<tr><td>Ada berapa nilai berbeda di kolom kategori?</td><td><code>=UNIQUE(C2:C500)</code>, lalu periksa ejaan yang mirip</td></tr>
<tr><td>Apakah ada ID yang muncul dua kali?</td><td><code>=COUNTIF($A$2:$A$500,A2)</code> di kolom bantu</td></tr>
</tbody></table></div>
<p>Kalau <code>COUNT</code> lebih kecil dari <code>COUNTA</code>, ada sel yang terlihat seperti angka tetapi tersimpan sebagai teks. Tandanya: rata kiri, segitiga hijau kecil di pojok sel, dan tidak ikut dijumlah oleh SUM.</p>

<h2>Angka yang tersimpan sebagai teks</h2>
<p>Hasil ekspor sering menulis harga seperti <code>Rp 125.000</code>. Bagi Excel ini teks biasa. Buang bagian yang bukan angka dengan <code>SUBSTITUTE</code>, lalu ubah dengan <code>VALUE</code>:</p>
<ol class="trace" aria-label="Mengubah Rp 125.000 menjadi angka">
<li><code>SUBSTITUTE(B2,"Rp ","")</code><span>"125.000"</span></li>
<li><code>SUBSTITUTE(…,".","")</code><span>"125000", masih teks</span></li>
<li><code>VALUE(…)</code><span>125000, sekarang angka</span></li>
</ol>
<aside class="note note--warn"><p class="note-label">Titik dan koma</p><p>Di format Indonesia titik adalah pemisah ribuan dan koma adalah desimal. Di format Inggris sebaliknya. Data dari sistem luar negeri bisa membuat 1.250 terbaca sebagai satu koma dua lima. Selalu periksa beberapa baris hasil konversi dengan angka aslinya.</p></aside>

<h2>Tanggal yang tidak terbaca</h2>
<p>Tanggal <code>05/03/2026</code> bisa terbaca 5 Maret atau 3 Mei, tergantung pengaturan komputer. Kalau tersimpan sebagai teks, susun ulang dengan <code>DATE</code> supaya tidak ada tebakan:</p>
<pre class="syntax"><code>=DATE(RIGHT(B2,4), MID(B2,4,2), LEFT(B2,2))</code></pre>
<p><code>RIGHT</code> mengambil tahun, <code>MID</code> mengambil bulan dari karakter ke-4, <code>LEFT</code> mengambil tanggal. Hasilnya tanggal sungguhan yang bisa diurutkan, difilter, dan dihitung selisihnya.</p>

<h2>Data ganda</h2>
<p>Jangan langsung menghapus baris yang terlihat sama. Dua transaksi dengan nilai sama di hari yang sama bisa saja memang dua pembelian. Tandai dulu, lalu periksa:</p>
<pre class="syntax"><code>=IF(COUNTIF($A$2:$A$500, A2)&gt;1, "Ganda", "Unik")</code></pre>
<p>Kalau yang ingin dipertahankan hanya kemunculan pertama, persempit range-nya sampai baris itu sendiri: <code>=COUNTIF($A$2:A2, A2)</code>. Hasil 1 berarti kemunculan pertama, 2 ke atas berarti pengulangan. Setelah yakin, Excel punya <em>Data → Remove Duplicates</em>.</p>

<h2>Sel kosong</h2>
<p>Sel kosong punya arti yang berbeda-beda. "Diskon" kosong mungkin berarti 0, sedangkan "Kota" kosong berarti tidak diketahui. Jangan isi semuanya dengan 0. Pilih per kolom, lalu catat keputusanmu:</p>
<ul>
<li>Isi dengan nilai yang masuk akal: <code>=IF(D2="", 0, D2)</code> untuk diskon.</li>
<li>Beri label: <code>=IF(C2="", "Tidak diketahui", C2)</code> untuk kategori.</li>
<li>Biarkan kosong dan sebutkan di laporan berapa baris yang tidak lengkap.</li>
</ul>
<aside class="note"><p class="note-label">Jangan timpa data asli</p><p>Kerjakan pembersihan di kolom baru atau sheet baru. Data mentah tetap utuh, sehingga setiap langkah bisa diperiksa ulang. Ini juga yang dilakukan Power Query secara otomatis.</p></aside>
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
      id: 'jadwal-tenggat',
      level: 'menengah',
      title: 'Tenggat, SLA, dan umur piutang',
      summary: 'Menghitung tenggat berdasarkan hari kerja dan libur, keterlambatan, serta mengelompokkan tagihan berdasarkan umurnya.',
      minutes: 18,
      goals: [
        'Menentukan tanggal tenggat dengan WORKDAY dan daftar libur',
        'Menghitung keterlambatan yang tidak pernah negatif',
        'Membuat laporan umur piutang (aging) dengan IFS',
      ],
      body: `
<p>Tim layanan pelanggan punya target "tiket selesai dalam 3 hari kerja". Tim keuangan perlu tahu tagihan mana yang sudah telat lebih dari 30 hari. Keduanya adalah hitungan tanggal yang muncul setiap minggu di kantor.</p>

<h2>Tenggat berdasarkan hari kerja</h2>
<p><code>WORKDAY</code> maju sejumlah hari kerja dari tanggal awal, melewati Sabtu, Minggu, dan tanggal libur yang kamu daftarkan:</p>
<pre class="syntax"><code>=WORKDAY(tanggal_mulai, jumlah_hari_kerja, [daftar_libur])</code></pre>
<p>Tiket masuk Jumat dengan SLA 3 hari kerja: <code>=WORKDAY(B2, 3)</code> memberi Rabu, bukan Senin. Kalau Senin itu libur, masukkan tanggalnya ke daftar libur dan hasilnya bergeser ke Kamis.</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Kebutuhan</th><th>Rumus</th></tr></thead>
<tbody>
<tr><td>Tanggal setelah N hari kerja</td><td><code>=WORKDAY(B2, 3, $H$2:$H$10)</code></td></tr>
<tr><td>Jumlah hari kerja di antara dua tanggal</td><td><code>=NETWORKDAYS(B2, C2, $H$2:$H$10)</code></td></tr>
<tr><td>Tanggal setelah N hari kalender</td><td><code>=B2 + 30</code></td></tr>
<tr><td>Jatuh tempo akhir bulan berikutnya</td><td><code>=EOMONTH(B2, 1)</code></td></tr>
</tbody></table></div>
<aside class="note"><p class="note-label">Simpan daftar libur di satu tempat</p><p>Tulis tanggal libur kantor dan cuti bersama di satu sheet, lalu beri nama range, misalnya <code>Libur</code>. Semua rumus memakai <code>=WORKDAY(B2, 3, Libur)</code>, dan setiap tahun kamu cukup memperbarui satu daftar.</p></aside>

<h2>Keterlambatan yang tidak negatif</h2>
<p>Keterlambatan = tanggal laporan − jatuh tempo. Tagihan yang belum jatuh tempo menghasilkan angka negatif, padahal maksudnya "belum telat". Bungkus dengan <code>MAX</code>:</p>
<pre class="syntax"><code>=MAX(0, $H$1 - C2)</code></pre>
<p>Tanggal laporan ditulis di satu sel (<code>$H$1</code>), bukan <code>TODAY()</code>. Dengan begitu laporan per 31 Maret tetap menunjukkan angka yang sama saat dibuka lagi bulan depan.</p>

<h2>Laporan umur piutang</h2>
<p>Tim keuangan biasanya mengelompokkan tagihan berdasarkan lama keterlambatan. Pola IFS dari pelajaran logika cocok di sini. Urutkan syarat dari yang paling kecil:</p>
<pre class="syntax"><code>=IFS(E2=0, "Lancar", E2&lt;=30, "1-30 hari", E2&lt;=60, "31-60 hari", TRUE, "&gt;60 hari")</code></pre>
<p>Setelah tiap tagihan punya kategori, ringkasannya cukup dengan <code>SUMIF</code>: total nilai tagihan per kategori. Angka di kelompok "&gt;60 hari" biasanya yang paling dulu ditanyakan atasan.</p>
<ol class="trace" aria-label="Contoh perhitungan umur piutang">
<li><code>Jatuh tempo 10/02/2026</code><span>Tanggal laporan 31/03/2026</span></li>
<li><code>=MAX(0, 31/03 − 10/02)</code><span>49 hari</span></li>
<li><code>IFS(…)</code><span>"31-60 hari"</span></li>
</ol>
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
      id: 'rekap-bulanan',
      level: 'menengah',
      title: 'Rekap bulanan dari data transaksi harian',
      summary: 'Mengubah ratusan baris transaksi harian menjadi total per bulan dengan SUMIFS dan rentang tanggal, lengkap dengan rata-rata per hari.',
      minutes: 18,
      goals: [
        'Menjumlah per bulan dengan SUMIFS dan dua syarat tanggal',
        'Membuat kolom bantu bulan dengan EOMONTH',
        'Menghitung rata-rata harian yang adil antarbulan',
      ],
      body: `
<p>Sistem kasir menyimpan setiap transaksi dengan tanggalnya. Atasan bertanya: "Berapa penjualan Januari, Februari, dan Maret?" Data mentahnya tidak punya kolom bulan, jadi kita perlu cara menjumlah berdasarkan rentang tanggal. Pola ini muncul di hampir semua laporan berkala.</p>

<h2>SUMIFS dengan rentang tanggal</h2>
<p>Tulis tanggal 1 setiap bulan di tabel ringkasan, misalnya <code>01/01/2026</code> di <code>F2</code>. Total bulan itu adalah transaksi yang tanggalnya mulai tanggal 1 dan sebelum tanggal 1 bulan berikutnya:</p>
<pre class="syntax"><code>=SUMIFS($C$2:$C$500, $A$2:$A$500, "&gt;="&amp;F2, $A$2:$A$500, "&lt;"&amp;EDATE(F2,1))</code></pre>
<ol class="trace" aria-label="Cara kerja syarat tanggal">
<li><code>"&gt;="&amp;F2</code><span>mulai 1 Januari</span></li>
<li><code>"&lt;"&amp;EDATE(F2,1)</code><span>sebelum 1 Februari</span></li>
<li><code>SUMIFS</code><span>jumlahkan baris yang memenuhi keduanya</span></li>
</ol>
<aside class="note"><p class="note-label">Kenapa "&lt;" bulan berikutnya, bukan "&lt;=" akhir bulan?</p><p>Kalau kolom tanggal ikut menyimpan jam, transaksi 31 Januari pukul 14.00 bernilai lebih besar dari 31 Januari pukul 00.00 dan tidak ikut terhitung oleh <code>"&lt;="&amp;EOMONTH(F2,0)</code>. Batas "sebelum tanggal 1 bulan berikutnya" aman untuk keduanya.</p></aside>

<h2>Kolom bantu bulan</h2>
<p>Cara lain adalah menambah kolom yang berisi tanggal 1 dari bulan transaksi:</p>
<pre class="syntax"><code>=EOMONTH(A2,-1)+1</code></pre>
<p><code>EOMONTH(A2,-1)</code> memberi akhir bulan sebelumnya, ditambah 1 menjadi tanggal 1 bulan ini. Setelah kolom ini ada, total per bulan cukup memakai <code>SUMIF</code>, dan PivotTable juga bisa mengelompokkannya. Kolom bantu berguna kalau laporannya banyak, karena syarat tanggal tidak perlu ditulis berulang kali.</p>
<p>Alternatifnya <code>=TEXT(A2,"yyyy-mm")</code>, yang menghasilkan teks seperti 2026-03. Teks ini mudah dibaca dan tetap terurut benar, tetapi tidak bisa dipakai untuk hitungan tanggal.</p>

<h2>Rata-rata per hari yang adil</h2>
<p>Februari punya 28 hari, Maret 31 hari. Membandingkan total bulanan secara langsung membuat Februari terlihat lebih buruk. Bagi total dengan jumlah hari di bulan itu:</p>
<pre class="syntax"><code>=G2/DAY(EOMONTH(F2,0))</code></pre>
<p><code>DAY</code> dari tanggal terakhir bulan adalah jumlah hari bulan itu. Untuk toko yang tutup di akhir pekan, ganti penyebutnya dengan <code>NETWORKDAYS(F2, EOMONTH(F2,0))</code>.</p>

<h2>Total sejak awal tahun</h2>
<p>Laporan bulanan sering mencantumkan total sejak awal tahun (<em>year to date</em>). Syarat awalnya tanggal 1 Januari, syarat akhirnya sebelum bulan berikutnya:</p>
<pre class="syntax"><code>=SUMIFS($C$2:$C$500, $A$2:$A$500, "&gt;="&amp;DATE(YEAR(F2),1,1), $A$2:$A$500, "&lt;"&amp;EDATE(F2,1))</code></pre>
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
      id: 'membentuk-array',
      level: 'mahir',
      title: 'Membentuk hasil: TAKE, DROP, CHOOSECOLS, VSTACK',
      summary: 'Memotong, memilih kolom, dan menumpuk hasil dynamic array supaya laporan langsung berbentuk seperti yang diminta.',
      minutes: 18,
      goals: [
        'Mengambil N baris teratas atau membuang baris judul dengan TAKE dan DROP',
        'Memilih dan mengatur ulang kolom dengan CHOOSECOLS',
        'Menumpuk dan menjejerkan range dengan VSTACK dan HSTACK',
      ],
      body: `
<p>FILTER dan SORT menghasilkan semua kolom dari data sumber. Laporan biasanya hanya butuh beberapa kolom, dengan urutan tertentu, dan mungkin hanya lima baris teratas. Fungsi-fungsi di pelajaran ini membentuk ulang hasil array tanpa kolom bantu. Semuanya tersedia di Microsoft 365 dan Excel versi web.</p>

<h2>TAKE dan DROP</h2>
<pre class="syntax"><code>=TAKE(array, baris, [kolom])
=DROP(array, baris, [kolom])</code></pre>
<p><code>TAKE</code> mengambil sejumlah baris dari atas, atau dari bawah bila angkanya negatif. <code>DROP</code> melakukan kebalikannya: membuang baris lalu mengembalikan sisanya.</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Kebutuhan</th><th>Rumus</th></tr></thead>
<tbody>
<tr><td>3 transaksi terbesar</td><td><code>=TAKE(SORT(A2:E11,5,-1),3)</code></td></tr>
<tr><td>5 baris terakhir (data terbaru)</td><td><code>=TAKE(A2:E500,-5)</code></td></tr>
<tr><td>Data tanpa baris judul</td><td><code>=DROP(A1:E500,1)</code></td></tr>
<tr><td>Dua kolom pertama saja</td><td><code>=TAKE(A2:E11,,2)</code></td></tr>
</tbody></table></div>
<p>Pola <code>INDEX(SORTBY(...),SEQUENCE(3))</code> yang akan kamu temui di pelajaran peringkat bisa ditulis lebih pendek dengan <code>TAKE</code>, dan TAKE langsung mengambil semua kolom.</p>

<h2>CHOOSECOLS</h2>
<p><code>=CHOOSECOLS(array, 3, 5)</code> mengambil kolom ke-3 dan ke-5 saja, dalam urutan yang kamu tulis. Angka negatif dihitung dari kanan, jadi <code>-1</code> selalu kolom terakhir. Gabungkan dengan FILTER untuk laporan yang ringkas:</p>
<pre class="syntax"><code>=CHOOSECOLS(FILTER(A2:E11, B2:B11="Jakarta"), 3, 5)</code></pre>
<p>Hasilnya hanya Produk dan Penjualan untuk Jakarta. Pasangannya, <code>CHOOSEROWS</code>, memilih baris berdasarkan nomor.</p>

<h2>VSTACK dan HSTACK</h2>
<p><code>VSTACK</code> menumpuk beberapa range ke bawah, misalnya data Januari dan Februari yang ada di dua tempat. <code>HSTACK</code> menjejerkan range ke samping. Keduanya juga berguna untuk membuat tabel ringkasan dalam satu rumus:</p>
<pre class="syntax"><code>=HSTACK(UNIQUE(B2:B11), SUMIF(B2:B11, UNIQUE(B2:B11), E2:E11))</code></pre>
<p>Kolom kiri berisi daftar kota, kolom kanan berisi total penjualan tiap kota. Saat data bertambah, tabel ini ikut bertambah sendiri.</p>
<aside class="note note--warn"><p class="note-label">Range yang tidak sama lebar</p><p>Bila range yang ditumpuk VSTACK berbeda jumlah kolomnya, sel yang kurang diisi <code>#N/A</code>. Samakan dulu kolomnya dengan CHOOSECOLS, atau bungkus dengan <code>IFNA(..., "")</code>.</p></aside>

<h2>Kalau Excel-mu belum punya fungsi ini</h2>
<p>Excel 2019 dan 2021 belum mengenal TAKE, DROP, CHOOSECOLS, dan VSTACK. Kirim laporan ke rekan yang memakai versi lama, dan mereka akan melihat <code>#NAME?</code>. Pilihannya: pakai <code>INDEX</code> dan <code>SEQUENCE</code> (Excel 2021), salin hasil sebagai nilai sebelum dikirim, atau pastikan semua orang memakai Microsoft 365.</p>
`,
      exercises: (function () {
        const common = { size: [14, 13], widths: SALES_WIDTHS.concat([80, 76, 52, 96]) };
        return [
          Object.assign({ title: 'Tiga transaksi terbesar', prompt: 'Di <code>G2</code>, tampilkan 3 baris transaksi dengan Penjualan terbesar, lengkap semua kolomnya.', data: salesTable(), answer: 'G2', solution: '=TAKE(SORT(A2:E11,5,-1),3)', requires: ['TAKE', 'SORT'], hint: 'Urutkan dulu dengan SORT(A2:E11,5,-1), lalu ambil 3 baris dengan TAKE.', explain: 'SORT mengurutkan dari yang terbesar, TAKE memotong tiga baris teratas. Hasilnya: Bandung 1.530.000, Surabaya 1.350.000, Jakarta 1.190.000.' }, common),
          Object.assign({ title: 'Kolom pilihan untuk Jakarta', prompt: 'Di <code>G2</code>, tampilkan hanya kolom Produk dan Penjualan untuk transaksi di Jakarta.', data: salesTable(), answer: 'G2', solution: '=CHOOSECOLS(FILTER(A2:E11,B2:B11="Jakarta"),3,5)', requires: ['CHOOSECOLS', 'FILTER'], hint: 'FILTER(A2:E11,B2:B11="Jakarta") lalu pilih kolom 3 dan 5.', explain: 'FILTER memilih baris, CHOOSECOLS memilih kolom. Empat transaksi Jakarta tampil dalam dua kolom.' }, common),
          Object.assign({ title: 'Ringkasan per kota dalam satu rumus', prompt: 'Di <code>G2</code>, buat tabel dua kolom: daftar kota unik di kiri dan total Penjualan tiap kota di kanan.', data: salesTable(), answer: 'G2', solution: '=HSTACK(UNIQUE(B2:B11),SUMIF(B2:B11,UNIQUE(B2:B11),E2:E11))', requires: ['HSTACK', 'UNIQUE', 'SUMIF'], hint: 'HSTACK(UNIQUE(B2:B11), SUMIF(B2:B11, UNIQUE(B2:B11), E2:E11)).', explain: 'SUMIF menerima daftar kota sebagai kriteria dan mengembalikan satu total untuk tiap kota, lalu HSTACK menjejerkannya dengan nama kotanya.' }, common),
        ];
      })(),
      quiz: [
        { q: '=TAKE(A2:E500,-5) menghasilkan…', options: ['5 baris pertama', '5 baris terakhir', 'Semua baris kecuali 5', 'Error karena angka negatif'], answer: 1, explain: 'Angka negatif di TAKE dihitung dari bawah.' },
        { q: 'Kamu ingin data tanpa baris judul dari A1:E500. Rumus yang tepat?', options: ['=TAKE(A1:E500,1)', '=DROP(A1:E500,1)', '=CHOOSECOLS(A1:E500,1)', '=VSTACK(A1:E500)'], answer: 1, explain: 'DROP membuang baris pertama dan mengembalikan sisanya.' },
        { q: 'Rekan yang memakai Excel 2019 membuka filemu dan melihat #NAME? di sel berisi TAKE. Penyebabnya?', options: ['Rumusnya salah ketik', 'Versi Excel-nya belum mengenal fungsi TAKE', 'Datanya terlalu besar', 'Filenya rusak'], answer: 1, explain: 'TAKE hanya ada di Microsoft 365 dan Excel web. Versi lama tidak mengenalnya.' },
      ],
    },
    {
      id: 'peringkat-topn',
      level: 'mahir',
      title: 'Peringkat dan daftar Top N',
      summary: 'Memberi peringkat, peringkat di dalam kelompok, dan menampilkan N teratas yang ikut berubah saat data berubah.',
      minutes: 18,
      goals: [
        'Membuat peringkat dengan COUNTIF dan memahami nilai seri',
        'Membuat peringkat per kelompok dengan COUNTIFS',
        'Menampilkan daftar Top N dengan SORTBY dan TAKE',
      ],
      body: `
<p>"Siapa lima sales terbaik bulan ini?" dan "produk mana yang paling laku di tiap cabang?" adalah pertanyaan yang hampir selalu muncul di rapat. Mengurutkan manual memang bisa, tetapi hasilnya harus diulang setiap data berubah. Rumus membuatnya otomatis.</p>

<h2>Peringkat dengan COUNTIF</h2>
<p>Excel punya <code>RANK.EQ</code>, tetapi cara yang paling mudah dipahami adalah menghitung: peringkatku = jumlah orang yang nilainya lebih tinggi dariku, ditambah 1.</p>
<pre class="syntax"><code>=COUNTIF($B$2:$B$20, "&gt;"&amp;B2) + 1</code></pre>
<p>Kalau dua orang sama-sama 90 dan hanya satu orang di atas mereka, keduanya mendapat peringkat 2 dan peringkat berikutnya 4. Ini sama dengan perilaku <code>RANK.EQ</code> di Excel. Untuk peringkat dari nilai terkecil (misalnya waktu tercepat), ganti <code>"&gt;"</code> menjadi <code>"&lt;"</code>.</p>
<aside class="note"><p class="note-label">Di Excel</p><p><code>=RANK.EQ(B2, $B$2:$B$20)</code> memberi hasil yang sama. Fungsi ini belum tersedia di lembar situs ini, jadi latihan memakai COUNTIF.</p></aside>

<h2>Peringkat di dalam kelompok</h2>
<p>Untuk peringkat per cabang, tambahkan syarat: hanya bandingkan dengan baris dari cabang yang sama.</p>
<pre class="syntax"><code>=COUNTIFS($A$2:$A$20, A2, $C$2:$C$20, "&gt;"&amp;C2) + 1</code></pre>
<p>Setiap cabang sekarang punya juara 1 sendiri. Pola ini juga dipakai untuk "transaksi ke berapa pelanggan ini" atau "produk terlaris nomor berapa di kategorinya".</p>

<h2>Daftar Top N yang selalu mutakhir</h2>
<p>Urutkan seluruh daftar dari besar ke kecil dengan <code>SORTBY</code>, lalu ambil N baris pertama:</p>
<pre class="syntax"><code>=INDEX(SORTBY(A2:A20, B2:B20, -1), SEQUENCE(5))
=TAKE(SORTBY(A2:B20, B2:B20, -1), 5)</code></pre>
<p>Baris pertama berjalan di semua versi Excel yang mendukung dynamic array. <code>TAKE</code> lebih ringkas tetapi hanya ada di Microsoft 365 versi terbaru dan belum tersedia di lembar situs ini.</p>
<ol class="trace" aria-label="Cara INDEX SORTBY SEQUENCE bekerja">
<li><code>SORTBY(A2:A20, B2:B20, -1)</code><span>Semua nama, diurutkan dari nilai tertinggi</span></li>
<li><code>SEQUENCE(5)</code><span>{1;2;3;4;5}</span></li>
<li><code>INDEX(…, {1;2;3;4;5})</code><span>Lima nama teratas, tumpah ke bawah</span></li>
</ol>
<aside class="note note--warn"><p class="note-label">Nilai seri di batas</p><p>Top 5 bisa menyembunyikan orang ke-6 yang nilainya sama dengan orang ke-5. Kalau ini penting, misalnya untuk pemberian hadiah, pakai FILTER dengan peringkat: <code>=FILTER(A2:A20, D2:D20&lt;=5)</code>.</p></aside>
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
      summary: 'Menemukan sedikit produk atau pelanggan yang menyumbang sebagian besar nilai, dengan RANK.EQ, porsi kumulatif, dan LARGE.',
      minutes: 20,
      goals: [
        'Memberi peringkat dengan RANK.EQ',
        'Menghitung porsi kumulatif dan mengelompokkan item ke kelas A, B, C',
        'Mengukur kontribusi N item teratas dengan LARGE',
      ],
      body: `
<p>Di banyak bisnis, sebagian kecil produk menghasilkan sebagian besar penjualan. Pola ini sering disebut prinsip 80/20 atau Pareto. Angka 80/20 bukan hukum, melainkan pengamatan yang perlu dicek di datamu sendiri. Kadang hasilnya 70/30, kadang 90/10. Analisis Pareto membantu menentukan produk mana yang stoknya harus selalu aman dan pelanggan mana yang perlu perhatian khusus.</p>

<h2>Peringkat dengan RANK.EQ</h2>
<pre class="syntax"><code>=RANK.EQ(angka, range, [urutan])</code></pre>
<p>Urutan 0 atau dikosongkan memberi peringkat 1 untuk nilai terbesar. Hasilnya sama dengan pola <code>COUNTIF(range,"&gt;"&amp;angka)+1</code> dari pelajaran peringkat. <code>RANK.EQ</code> lebih mudah dibaca, sedangkan pola COUNTIFS lebih fleksibel untuk peringkat per kelompok. <code>RANK</code> adalah nama lamanya.</p>

<h2>Porsi kumulatif</h2>
<p>Urutkan item dari nilai terbesar, lalu hitung berapa persen total yang sudah terkumpul sampai baris itu:</p>
<pre class="syntax"><code>=SUM($B$2:B2)/SUM($B$2:$B$11)</code></pre>
<p>Bagian atas range terkunci (<code>$B$2</code>), bagian bawah ikut turun (<code>B2</code>, lalu <code>B3</code>, dan seterusnya). Ini total berjalan dari pelajaran analisis tren, dibagi total keseluruhan.</p>

<h2>Kelas A, B, C</h2>
<p>Dari porsi kumulatif, item dikelompokkan. Batas yang umum dipakai:</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Kelas</th><th>Porsi kumulatif</th><th>Perlakuan</th></tr></thead>
<tbody>
<tr><td>A</td><td>sampai 80%</td><td>Stok tidak boleh kosong, dipantau mingguan</td></tr>
<tr><td>B</td><td>di atas 80% sampai 95%</td><td>Dipantau bulanan</td></tr>
<tr><td>C</td><td>di atas 95%</td><td>Kandidat dikurangi atau dipesan sesuai permintaan</td></tr>
</tbody></table></div>
<pre class="syntax"><code>=IFS(C2&lt;=80%, "A", C2&lt;=95%, "B", TRUE, "C")</code></pre>
<p>Batas 80% dan 95% bisa disesuaikan dengan kebijakan perusahaan. Tulis batasnya di sel terpisah supaya mudah diubah.</p>

<h2>Kontribusi N item teratas</h2>
<p>Tanpa mengurutkan data, <code>LARGE</code> mengambil nilai terbesar ke-k. Dengan <code>SEQUENCE</code>, LARGE mengambil beberapa sekaligus:</p>
<pre class="syntax"><code>=SUM(LARGE(B2:B11, SEQUENCE(3))) / SUM(B2:B11)</code></pre>
<p>Kalimat untuk laporan: "3 dari 10 produk menyumbang 62% penjualan." Kalimat seperti ini lebih mudah ditindaklanjuti daripada tabel panjang. <code>SMALL</code> adalah pasangannya untuk nilai terkecil.</p>
<aside class="note"><p class="note-label">Ukur dengan nilai yang tepat</p><p>Pareto berdasarkan jumlah unit dan berdasarkan rupiah bisa memberi daftar berbeda. Produk murah yang laku keras unggul di unit, produk mahal unggul di rupiah. Pilih ukuran sesuai keputusan yang mau diambil, misalnya laba untuk keputusan harga dan unit untuk keputusan gudang.</p></aside>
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
          Object.assign({ title: 'Porsi kumulatif', prompt: 'Data sudah diurutkan dari penjualan terbesar. Di <code>C2</code>, hitung porsi kumulatif penjualan sampai baris itu terhadap total. Diuji sampai <code>C11</code>.', data: urut(), answer: 'C2', fill: 'C11', answerFormat: PCT, solution: '=SUM($B$2:B2)/SUM($B$2:$B$11)', requires: ['SUM'], hint: 'Total berjalan SUM($B$2:B2) dibagi total keseluruhan SUM($B$2:$B$11).', explain: 'Tiga produk teratas sudah mencapai 62%, empat produk teratas 72%, dan produk kelima membuat porsinya melewati 80%.' }, common),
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
      id: 'analisis-tren',
      level: 'mahir',
      title: 'Analisis tren dan pertumbuhan',
      summary: 'Total berjalan, pertumbuhan bulan ke bulan, rata-rata bergerak, dan cara membaca tren tanpa tertipu musim.',
      minutes: 20,
      goals: [
        'Membuat total berjalan dan rata-rata bergerak',
        'Menghitung pertumbuhan bulan ke bulan dan tahun ke tahun',
        'Membedakan tren sungguhan dari pola musiman',
      ],
      body: `
<p>Angka satu bulan jarang berarti apa-apa tanpa pembanding. Penjualan Maret 120 juta: bagus atau buruk? Jawabannya tergantung bulan-bulan sebelumnya, target, dan Maret tahun lalu. Pelajaran ini membahas cara menghitung pembanding-pembanding itu.</p>

<h2>Total berjalan</h2>
<p>Total berjalan (kumulatif) menjawab "sampai bulan ini, sudah berapa?". Kuncinya adalah range yang awalnya dikunci dan ujungnya ikut bergeser:</p>
<pre class="syntax"><code>=SUM($B$2:B2)</code></pre>
<p>Disalin ke bawah, baris 5 menjadi <code>=SUM($B$2:B5)</code>. Bandingkan hasilnya dengan target tahunan untuk melihat apakah pencapaian sudah sesuai jalur.</p>

<h2>Pertumbuhan dari periode sebelumnya</h2>
<div class="table-wrap"><table class="data">
<thead><tr><th>Ukuran</th><th>Rumus (data bulanan di kolom B)</th><th>Menjawab</th></tr></thead>
<tbody>
<tr><td>Bulan ke bulan (MoM)</td><td><code>=(B3-B2)/B2</code>, mulai baris 3</td><td>Naik atau turun dibanding bulan lalu?</td></tr>
<tr><td>Tahun ke tahun (YoY)</td><td><code>=(B14-B2)/B2</code>, 12 baris di atasnya</td><td>Dibanding bulan yang sama tahun lalu?</td></tr>
<tr><td>Rata-rata bergerak 3 bulan</td><td><code>=AVERAGE(B2:B4)</code>, mulai baris 4</td><td>Ke mana arah umumnya?</td></tr>
</tbody></table></div>
<p>Bulan pertama tidak punya pertumbuhan MoM karena tidak ada bulan sebelumnya. Biarkan kosong, jangan diisi 0%, karena 0% berarti "tidak berubah".</p>

<h2>Rata-rata bergerak meredam naik-turun</h2>
<p>Penjualan bulanan sering naik-turun karena hal kecil: jumlah hari kerja, promo, cuaca. Rata-rata bergerak 3 bulan menghaluskan gejolak itu, sehingga arah utamanya lebih mudah dilihat. Di grafik, tampilkan data asli sebagai garis tipis dan rata-rata bergerak sebagai garis tebal.</p>

<h2>Hati-hati dengan musim</h2>
<p>Penjualan baju lebaran melonjak menjelang Idulfitri, penjualan alat tulis naik di awal tahun ajaran. Kenaikan 40% dibanding bulan lalu bisa jadi hanya pola musim yang terulang setiap tahun. Karena itu, untuk bisnis yang musiman, perbandingan tahun ke tahun lebih jujur daripada bulan ke bulan.</p>
<aside class="note note--warn"><p class="note-label">Persen besar dari angka kecil</p><p>Produk baru yang naik dari 2 unit ke 6 unit tumbuh 200%, tetapi tambahannya hanya 4 unit. Tampilkan angka absolutnya di samping persen supaya pembaca tidak salah menilai.</p></aside>

<h2>Rangkuman tren dalam satu angka</h2>
<p>Untuk menyebut "rata-rata pertumbuhan per bulan" selama beberapa bulan, jangan rata-ratakan persen MoM. Pakai pertumbuhan majemuk (CAGR bulanan):</p>
<pre class="syntax"><code>=(B13/B2)^(1/11) - 1</code></pre>
<p>11 adalah jumlah selang dari bulan pertama ke bulan ke-12. Angka ini menjawab: kalau tumbuh dengan laju tetap, berapa persen per bulan supaya sampai di angka akhir.</p>
`,
      exercises: (function () {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
        const vals = [182, 175, 214, 198, 236, 251, 229, 244, 268, 259, 287, 342].map((v) => v * 1000000);
        const data = () => table(['Bulan', 'Penjualan', 'Kumulatif', 'MoM', 'Rata-rata 3 bln'], months.map((m, i) => [m, vals[i]]), [null, RP]);
        const common = { size: [15, 7], widths: [56, 104, 112, 64, 112] };
        return [
          Object.assign({ title: 'Total berjalan', prompt: 'Di <code>C2</code>, hitung total penjualan kumulatif sampai bulan itu. Diuji sampai <code>C13</code>.', data: data(), answer: 'C2', fill: 'C13', answerFormat: RP, requires: ['SUM'], solution: '=SUM($B$2:B2)', hint: 'SUM dengan awal range dikunci ($B$2) dan ujung range tidak dikunci (B2).', explain: 'C13 sama dengan total setahun.' }, common),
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
      id: 'korelasi-regresi',
      level: 'mahir',
      title: 'Korelasi dan garis tren',
      summary: 'Mengukur kekuatan hubungan dua angka dengan CORREL, membaca kemiringan dengan SLOPE, dan membuat perkiraan sederhana dengan FORECAST.LINEAR.',
      minutes: 22,
      goals: [
        'Menghitung dan menafsirkan koefisien korelasi',
        'Menjelaskan arti SLOPE dan INTERCEPT dalam bahasa bisnis',
        'Membuat perkiraan dengan FORECAST.LINEAR dan mengenali batasnya',
      ],
      body: `
<p>Tim pemasaran bertanya: "Kalau biaya iklan dinaikkan, apakah penjualan ikut naik, dan kira-kira berapa?" Pertanyaan ini punya dua bagian. Pertama, seberapa kuat hubungan keduanya. Kedua, seberapa besar perubahan penjualan untuk setiap tambahan biaya iklan. Excel punya fungsi untuk keduanya.</p>

<h2>Lihat dulu grafiknya</h2>
<p>Sebelum menghitung, buat scatter chart dengan biaya iklan di sumbu X dan penjualan di sumbu Y. Titik-titik yang membentuk pola miring ke kanan atas menunjukkan hubungan positif. Titik yang menyebar tanpa pola berarti hubungannya lemah. Grafik juga memperlihatkan pencilan dan pola melengkung yang tidak tertangkap oleh satu angka.</p>

<h2>Koefisien korelasi</h2>
<pre class="syntax"><code>=CORREL(A2:A11, B2:B11)</code></pre>
<p>Hasilnya antara −1 dan 1. Mendekati 1 berarti keduanya naik bersama, mendekati −1 berarti yang satu naik saat yang lain turun, dan sekitar 0 berarti tidak ada hubungan garis lurus.</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Nilai |r|</th><th>Panduan kasar</th></tr></thead>
<tbody>
<tr><td>di bawah 0,3</td><td>Lemah</td></tr>
<tr><td>0,3 sampai 0,7</td><td>Sedang</td></tr>
<tr><td>di atas 0,7</td><td>Kuat</td></tr>
</tbody></table></div>
<aside class="note note--warn"><p class="note-label">Korelasi bukan sebab-akibat</p><p>Iklan dan penjualan sama-sama naik di bulan Ramadan. Korelasinya tinggi, tetapi sebagian kenaikan penjualan datang dari musim, bukan dari iklan. Untuk menyimpulkan sebab-akibat diperlukan percobaan, misalnya menaikkan iklan hanya di sebagian kota lalu membandingkan hasilnya.</p></aside>

<h2>Garis tren: SLOPE dan INTERCEPT</h2>
<p>Garis lurus yang paling dekat dengan titik-titik data ditulis sebagai <em>penjualan = intercept + slope × iklan</em>.</p>
<pre class="syntax"><code>=SLOPE(B2:B11, A2:A11)       kemiringan
=INTERCEPT(B2:B11, A2:A11)   titik potong</code></pre>
<p>Urutan argumennya selalu Y dulu, lalu X. Slope 6,2 berarti setiap tambahan 1 juta biaya iklan berkaitan dengan tambahan sekitar 6,2 juta penjualan dalam data ini. Kata "berkaitan" sengaja dipakai, bukan "menyebabkan".</p>
<p>Kuadrat dari korelasi, <code>=CORREL(A2:A11,B2:B11)^2</code>, disebut R². Nilai 0,95 berarti 95% variasi penjualan bisa dijelaskan oleh garis tren. Angka ini juga tampil saat kamu menambahkan trendline di grafik Excel dan mencentang <em>Display R-squared</em>.</p>

<h2>Membuat perkiraan</h2>
<pre class="syntax"><code>=FORECAST.LINEAR(x_baru, y_dikenal, x_dikenal)</code></pre>
<p><code>=FORECAST.LINEAR(15, B2:B11, A2:A11)</code> memperkirakan penjualan bila biaya iklan 15 juta. Hasilnya sama dengan intercept + slope × 15.</p>
<p>Perkiraan ini masuk akal selama x baru masih dekat dengan rentang data. Data iklan hanya sampai 13 juta, jadi perkiraan untuk 15 juta masih wajar. Perkiraan untuk 100 juta tidak bisa dipercaya, karena di titik tertentu tambahan iklan biasanya tidak lagi menambah penjualan sebanyak sebelumnya.</p>
`,
      exercises: (function () {
        const iklan = [5, 8, 6, 10, 12, 7, 9, 11, 4, 13];
        const jual = [52, 70, 58, 85, 96, 63, 78, 90, 47, 101];
        const base = () => table(['Iklan (jt)', 'Penjualan (jt)'], iklan.map((v, i) => [v, jual[i]]));
        const common = { size: [13, 6], widths: [80, 104, 24, 150, 80] };
        return [
          Object.assign({ title: 'Kekuatan hubungan', prompt: 'Data berisi biaya iklan dan penjualan selama 10 minggu. Di <code>E2</code>, hitung koefisien korelasi keduanya.', data: putAll(base(), [['D2', 'Korelasi']]), answer: 'E2', answerFormat: '0.000', solution: '=CORREL(A2:A11,B2:B11)', requires: ['CORREL'], hint: 'CORREL(A2:A11, B2:B11).', explain: 'Sekitar 0,999, sangat kuat. Data nyata jarang serapi ini. Tetap ingat bahwa korelasi belum membuktikan iklan sebagai penyebabnya.' }, common),
          Object.assign({ title: 'Kemiringan garis tren', prompt: 'Di <code>E3</code>, hitung tambahan penjualan untuk setiap tambahan 1 juta biaya iklan menurut garis tren.', data: putAll(base(), [['D3', 'Slope']]), answer: 'E3', answerFormat: '0.00', solution: '=SLOPE(B2:B11,A2:A11)', requires: ['SLOPE'], hint: 'SLOPE(y, x): penjualan dulu, lalu iklan.', explain: 'Sekitar 6,23. Dalam data ini, setiap tambahan 1 juta iklan berkaitan dengan tambahan sekitar 6 juta penjualan.' }, common),
          Object.assign({ title: 'Perkiraan penjualan', prompt: 'Di <code>E4</code>, perkirakan penjualan bila biaya iklan 15 juta dengan FORECAST.LINEAR.', data: putAll(base(), [['D4', 'Perkiraan (iklan 15)']]), answer: 'E4', answerFormat: '0.0', solution: '=FORECAST.LINEAR(15,B2:B11,A2:A11)', requires: ['FORECAST.LINEAR'], hint: 'FORECAST.LINEAR(15, B2:B11, A2:A11).', explain: 'Sekitar 114,5 juta. 15 juta sedikit di luar data (maksimal 13 juta), jadi perkiraannya masih wajar tetapi perlu dipantau.' }, common),
        ];
      })(),
      quiz: [
        { q: 'CORREL menghasilkan −0,85. Artinya…', options: ['Hubungan lemah', 'Hubungan kuat: yang satu naik, yang lain cenderung turun', 'Datanya salah', 'Tidak ada hubungan'], answer: 1, explain: 'Nilai mutlak 0,85 kuat, dan tanda negatif berarti arahnya berlawanan.' },
        { q: 'Urutan argumen SLOPE yang benar?', options: ['SLOPE(x, y)', 'SLOPE(y, x)', 'Bebas', 'SLOPE(x)'], answer: 1, explain: 'SLOPE, INTERCEPT, dan FORECAST.LINEAR selalu menerima Y yang dikenal sebelum X yang dikenal.' },
        { q: 'Data iklan berkisar 4–13 juta. Perkiraan mana yang paling tidak bisa dipercaya?', options: ['Iklan 6 juta', 'Iklan 12 juta', 'Iklan 14 juta', 'Iklan 80 juta'], answer: 3, explain: '80 juta jauh di luar rentang data. Hubungan garis lurus belum tentu berlaku di sana.' },
      ],
    },
    {
      id: 'fungsi-keuangan',
      level: 'mahir',
      title: 'Fungsi keuangan: cicilan, tabungan, NPV, dan IRR',
      summary: 'Menghitung cicilan pinjaman dengan PMT, nilai tabungan dengan FV, serta menilai kelayakan proyek dengan NPV dan IRR.',
      minutes: 24,
      goals: [
        'Menyamakan satuan bunga dan periode sebelum memakai fungsi keuangan',
        'Menghitung cicilan dan nilai tabungan dengan PMT dan FV',
        'Menilai proyek investasi dengan NPV dan IRR',
      ],
      body: `
<p>Uang 10 juta hari ini lebih berharga daripada 10 juta tahun depan, karena hari ini uang itu bisa ditabung atau diinvestasikan. Gagasan ini disebut nilai waktu uang dan menjadi dasar semua fungsi keuangan di Excel. Analis data sering memakainya untuk simulasi cicilan, perencanaan anggaran, dan menilai apakah sebuah proyek layak dijalankan.</p>

<h2>Dua aturan sebelum mulai</h2>
<ol>
<li><strong>Samakan satuan.</strong> Bunga 9% per tahun dengan cicilan bulanan berarti bunga per periode <code>9%/12</code> dan jumlah periode dalam bulan, misalnya 36.</li>
<li><strong>Perhatikan tanda.</strong> Uang yang keluar dari kantongmu bertanda negatif, uang yang masuk bertanda positif. Pinjaman yang kamu terima ditulis negatif di rumus PMT supaya cicilannya tampil positif.</li>
</ol>

<h2>Cicilan dengan PMT</h2>
<pre class="syntax"><code>=PMT(bunga_per_periode, jumlah_periode, nilai_pinjaman)</code></pre>
<p>Pinjaman 120 juta, bunga 9% per tahun, tenor 36 bulan: <code>=PMT(9%/12, 36, -120000000)</code> memberi cicilan sekitar 3,82 juta per bulan. Kalikan dengan 36 untuk total pembayaran, lalu kurangi pokok untuk mengetahui total bunga.</p>
<aside class="note note--warn"><p class="note-label">Bunga flat dan bunga efektif</p><p>PMT memakai bunga efektif: bunga dihitung dari sisa pokok yang terus berkurang. Banyak kredit kendaraan di Indonesia memakai bunga flat, yang dihitung dari pokok awal sepanjang tenor. Cicilan flat = (pokok + pokok × bunga per tahun × jumlah tahun) ÷ jumlah bulan. Bunga flat 9% jauh lebih mahal daripada bunga efektif 9%. Selalu tanyakan jenis bunganya.</p></aside>

<h2>Tabungan dengan FV</h2>
<pre class="syntax"><code>=FV(bunga_per_periode, jumlah_periode, setoran_per_periode)</code></pre>
<p>Menabung 1 juta setiap bulan selama 2 tahun dengan imbal hasil 6% per tahun: <code>=FV(6%/12, 24, -1000000)</code>, sekitar 25,4 juta. Setorannya negatif karena uang keluar dari kantongmu ke tabungan. <code>PV</code> menjawab kebalikannya: berapa nilai hari ini dari serangkaian pembayaran di masa depan.</p>

<h2>Menilai proyek dengan NPV</h2>
<p>Proyek mesin baru butuh 500 juta di tahun 0 dan menghasilkan arus kas setiap tahun selama 5 tahun. NPV mengubah semua arus kas masa depan ke nilai hari ini dengan tingkat diskonto, misalnya biaya modal perusahaan 10%:</p>
<pre class="syntax"><code>=NPV(10%, B3:B7) + B2</code></pre>
<p><code>NPV</code> di Excel menganggap arus kas pertama terjadi di akhir periode 1. Karena itu investasi awal di tahun 0 (<code>B2</code>, bernilai negatif) ditambahkan di luar fungsi, tidak dimasukkan ke dalam range. NPV positif berarti proyek menghasilkan lebih dari biaya modalnya.</p>

<h2>IRR: imbal hasil proyek</h2>
<pre class="syntax"><code>=IRR(B2:B7)</code></pre>
<p>IRR adalah tingkat diskonto yang membuat NPV tepat nol. Berbeda dengan NPV, range IRR mencakup investasi awal. Proyek dengan IRR 15% dan biaya modal 10% menghasilkan lebih dari yang dibutuhkan. IRR mudah dikomunikasikan karena berbentuk persen, tetapi untuk membandingkan proyek yang ukurannya sangat berbeda, NPV lebih bisa diandalkan.</p>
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
          Object.assign({ title: 'Saldo tabungan', prompt: 'Di <code>B6</code>, hitung saldo tabungan setelah 24 bulan dengan FV. Imbal hasil di <code>B3</code> per tahun, setorannya setiap bulan.', data: tabungan(), answer: 'B6', answerFormat: RP, solution: '=FV(B3/12,B4,-B2)', requires: ['FV'], hint: 'FV(B3/12, B4, -B2).', explain: 'Sekitar 25.431.955. Total setoran 24 juta, sisanya sekitar 1,4 juta adalah hasil pengembangan.' }, common),
          Object.assign({ title: 'NPV proyek', prompt: 'Investasi awal tahun 0 ada di <code>B2</code>, arus kas tahun 1 sampai 5 di <code>B3:B7</code>, biaya modal di <code>E2</code>. Di <code>E4</code>, hitung NPV proyek.', data: putAll(proyek(), [['D4', 'NPV']]), answer: 'E4', answerFormat: RP, solution: '=NPV(E2,B3:B7)+B2', requires: ['NPV'], hint: 'NPV hanya untuk tahun 1 sampai 5, lalu tambahkan B2 di luar fungsi.', explain: 'Sekitar 60,6 juta, positif. Dengan biaya modal 10%, proyek ini layak dipertimbangkan.' }, common),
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
    {
      id: 'studi-kasus',
      level: 'mahir',
      title: 'Studi kasus: dari pertanyaan bisnis ke rekomendasi',
      summary: 'Menggabungkan semua yang sudah dipelajari untuk menjawab satu pertanyaan bisnis secara utuh dan jujur.',
      minutes: 25,
      goals: [
        'Mengubah pertanyaan atasan menjadi pertanyaan yang bisa dijawab dengan data',
        'Menyusun tabel ringkasan yang menjawab pertanyaan itu',
        'Menulis temuan dan rekomendasi tanpa melebih-lebihkan',
      ],
      body: `
<p>Kamu sudah mengenal puluhan fungsi. Di pekerjaan, yang dinilai bukan banyaknya rumus, melainkan apakah pertanyaan atasan terjawab dengan benar. Pelajaran ini menjalankan satu analisis dari awal sampai akhir.</p>

<h2>Situasinya</h2>
<p>Kamu analis di toko online. Manajer operasional berkata: <em>"Banyak keluhan soal pengiriman. Kurir mana yang harus kita kurangi?"</em></p>

<h2>Langkah 1: perjelas pertanyaannya</h2>
<p>"Banyak keluhan" dan "kurir mana" belum bisa langsung dihitung. Ubah menjadi pertanyaan yang terukur:</p>
<ol>
<li>Berapa rata-rata lama pengiriman tiap kurir?</li>
<li>Berapa persen pesanan tiap kurir yang terlambat (lebih dari 3 hari)?</li>
<li>Berapa rata-rata rating pelanggan untuk tiap kurir?</li>
<li>Apakah jumlah pesanan tiap kurir cukup banyak untuk dibandingkan?</li>
</ol>

<h2>Langkah 2: periksa datanya</h2>
<p>Sebelum menghitung, pakai cara dari pelajaran Membersihkan data: periksa sel kosong di kolom lama kirim, pesanan ganda, dan nama kurir yang ejaannya berbeda ("JNE" vs "jne "). Pesanan yang dibatalkan juga tidak punya lama kirim, jadi keluarkan dari hitungan dan sebutkan jumlahnya.</p>

<h2>Langkah 3: buat tabel ringkasan</h2>
<p>Tulis daftar kurir di satu kolom (bisa dengan <code>=UNIQUE(…)</code>), lalu isi metrik di sebelahnya:</p>
<div class="table-wrap"><table class="data">
<thead><tr><th>Metrik</th><th>Rumus</th></tr></thead>
<tbody>
<tr><td>Jumlah pesanan</td><td><code>=COUNTIF(Kurir, F2)</code></td></tr>
<tr><td>Rata-rata lama kirim</td><td><code>=AVERAGEIF(Kurir, F2, LamaKirim)</code></td></tr>
<tr><td>% terlambat</td><td><code>=COUNTIFS(Kurir, F2, LamaKirim, "&gt;3") / COUNTIF(Kurir, F2)</code></td></tr>
<tr><td>Rata-rata rating</td><td><code>=AVERAGEIF(Kurir, F2, Rating)</code></td></tr>
</tbody></table></div>
<p>Satu tabel kecil ini menjawab keempat pertanyaan sekaligus, dan bisa langsung menjadi grafik batang.</p>

<h2>Langkah 4: tulis temuan dengan jujur</h2>
<p>Setiap temuan menjawab: apa yang terjadi, seberapa besar, dan apa batasannya. Contoh:</p>
<aside class="note"><p class="note-label">Contoh temuan</p><p>"Kurir C terlambat pada 4 dari 5 pesanannya, tertinggi di antara tiga kurir, dan rating rata-ratanya paling rendah. Namun Kurir C hanya mengantar 5 dari 15 pesanan bulan ini, sehingga angka ini perlu dipantau satu bulan lagi sebelum dijadikan dasar keputusan."</p></aside>

<h2>Korelasi bukan sebab-akibat</h2>
<p>Pesanan Kurir C mungkin terlambat karena kebanyakan tujuannya ke luar Jawa, bukan karena kurirnya lambat. Sebelum menyimpulkan, bandingkan kurir pada tujuan yang sama. Dalam laporan, bedakan antara yang <strong>terlihat di data</strong> dan yang <strong>masih dugaan</strong>.</p>

<h2>Langkah 5: rekomendasi yang bisa dijalankan</h2>
<ul>
<li>Terukur: "Alihkan pesanan tujuan Jawa dari Kurir C ke Kurir A selama satu bulan."</li>
<li>Bisa diperiksa: "Bandingkan persen terlambat dan rating sebelum dan sesudah."</li>
<li>Menyebut batasan: data hanya satu bulan, dan lama kirim belum dipisah per tujuan.</li>
</ul>
<p>Untuk berlatih dengan data yang lebih besar, buka dataset <a href="#/dataset/pesanan-online">Pesanan Toko Online</a>. Isinya 500 pesanan dengan kolom kurir, tanggal kirim, tanggal terima, status, dan rating. Lama kirim dihitung dari selisih kedua tanggal, lalu analisis ini bisa diulang pada data seukuran data kerja.</p>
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

  global.CURRICULUM = { levels, lessons, datasets: { SALES_ROWS } };
})(window);
