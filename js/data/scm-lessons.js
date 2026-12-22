/*
 * Materi lanjutan Selaras Supply Chain: gudang, pembelian, perencanaan,
 * distribusi, tambahan untuk materi lama, proyek, dan tantangan.
 * Dirangkai oleh track-scm.js.
 *
 * Soal hitungan ditulis dengan h(): kuncinya ekspresi yang dihitung, dan tes
 * memastikan angka di pembahasan sama dengan kuncinya.
 */
(function (global) {
  'use strict';

  const ibarat = (t) => `<aside class="lx-box lx-box--ibarat"><strong>Ibaratnya</strong><p>${t}</p></aside>`;
  const rumus = (t) => `<pre><code>${t}</code></pre>`;
  const list = (xs) => `<ul>${xs.map((x) => `<li>${x}</li>`).join('')}</ul>`;
  const p = (q, options, answer, explain) => ({ q, options, answer, explain });
  const h = (q, ans, unit, hint, explain) => ({ q, ans, unit, hint, explain });

  /* ---------- Tambahan untuk kursus yang sudah ada ---------- */
  const strategi = {
    title: 'Proses dan strategi',
    lessons: [
      {
        id: 'proses', title: 'Lima proses utama',
        body: `${ibarat('Memasak untuk hajatan: buat rencana porsi, belanja, masak, antar ke meja, lalu kumpulkan piring kotor. Perusahaan mengerjakan lima langkah yang sama setiap hari.')}
<p>Pekerjaan di rantai pasok bisa dikelompokkan menjadi lima proses. Pengelompokan ini dikenal lewat model <strong>SCOR</strong> (Supply Chain Operations Reference).</p>
${list(['<strong>Plan</strong> (rencana): meramal permintaan dan menyeimbangkannya dengan kapasitas.', '<strong>Source</strong> (pengadaan): memilih pemasok, memesan, dan menerima bahan.', '<strong>Make</strong> (produksi): mengubah bahan menjadi produk jadi.', '<strong>Deliver</strong> (pengiriman): menyimpan, menyiapkan, dan mengantar pesanan.', '<strong>Return</strong> (retur): menangani barang rusak, salah kirim, dan kemasan yang kembali.'])}
<p>Kelima proses itu saling bergantung. Rencana yang meleset membuat pembelian salah jumlah, dan pembelian yang telat membuat produksi berhenti. Saat ada masalah, telusuri dulu masalahnya bermula di proses mana.</p>`,
        tasks: [
          p('Memilih pemasok kain dan membuat pesanan pembelian termasuk proses…', ['Plan', 'Source', 'Make', 'Deliver'], 1, 'Source mencakup pemilihan pemasok, pemesanan, dan penerimaan bahan.'),
          p('Pelanggan mengembalikan sepatu karena ukurannya salah. Proses mana yang menanganinya?', ['Make', 'Plan', 'Return', 'Source'], 2, 'Barang yang kembali dari pelanggan ditangani di proses Return.'),
          p('Pabrik berhenti dua hari karena bahan baku habis. Ternyata ramalan penjualannya terlalu rendah. Akar masalahnya ada di…', ['Plan', 'Make', 'Deliver', 'Return'], 0, 'Yang berhenti memang produksi, tetapi penyebabnya ramalan yang terlalu rendah, jadi akarnya di Plan.'),
        ],
      },
      {
        id: 'strategi', title: 'Hemat atau cepat',
        body: `${ibarat('Warteg menyiapkan lauk sejak pagi supaya murah dan cepat habis. Restoran steak menunggu pesanan dulu supaya sesuai selera. Keduanya benar, karena pelanggannya berbeda.')}
<p>Tidak ada satu rantai pasok yang cocok untuk semua barang. Pertanyaan pertamanya: apakah permintaannya mudah ditebak?</p>
${list(['<strong>Efisien</strong>: mengejar biaya serendah mungkin. Produksi besar, truk penuh, stok sedikit. Cocok untuk barang kebutuhan sehari-hari seperti beras, sabun, dan air mineral.', '<strong>Responsif</strong>: mengejar kecepatan menanggapi perubahan. Kapasitas cadangan, kiriman kecil tetapi sering. Cocok untuk barang yang cepat berganti seperti baju musiman dan gawai baru.'])}
<p>Masalah muncul saat pasangannya tertukar. Baju tren yang diproduksi massal setahun sebelumnya berakhir di rak diskon. Sebaliknya, mengirim beras dengan pesawat membuat harganya tidak masuk akal.</p>`,
        tasks: [
          p('Garam dapur terjual hampir sama banyak setiap bulan dengan untung tipis. Strategi yang cocok adalah…', ['Responsif, kirim harian dengan pesawat', 'Efisien, tekan biaya per unit', 'Produksi hanya setelah ada pesanan', 'Simpan stok sebanyak mungkin'], 1, 'Permintaannya mudah ditebak dan untungnya tipis, jadi yang paling menentukan adalah biaya rendah.'),
          p('Merek baju meluncurkan 40 model baru tiap bulan dan sulit menebak mana yang laku. Langkah yang paling masuk akal…', ['Produksi semua model dalam jumlah besar', 'Produksi sedikit dulu, lalu tambah cepat untuk model yang laku', 'Produksi setahun sekali', 'Hanya menjual satu model'], 1, 'Produksi kecil di awal membatasi kerugian model yang tidak laku. Kapasitas yang cepat dipakai menambah model yang terbukti laku.'),
        ],
      },
    ],
  };

  const berkala = {
    id: 'tinjauan-berkala', title: 'Pesan setiap hari Senin', viz: { type: 'stok', r: 120, ask: 'Bandingkan dengan sistem titik pesan ulang' },
    body: `${ibarat('Ada orang yang mengisi bensin saat jarumnya hampir merah. Ada juga yang selalu mengisi setiap Minggu pagi, berapa pun sisanya. Cara kedua itulah tinjauan berkala.')}
<p>Pada sistem reorder point, stok dipantau terus dan pesanan dibuat kapan saja. Pada <strong>tinjauan berkala</strong>, stok dicek di waktu tetap, misalnya setiap Senin, lalu dipesan sampai mencapai <strong>stok target</strong>.</p>
${rumus('Stok target  = d × (P + L) + SS\nJumlah pesan = stok target − stok sekarang − pesanan di jalan')}
<p>P = jarak antarpengecekan (hari), L = lead time (hari), d = pemakaian per hari.</p>
<p><strong>Contoh.</strong> Pemakaian 20 unit per hari, dicek tiap 7 hari, lead time 3 hari, stok pengaman 30. Stok target = 20 × (7 + 3) + 30 = <strong>230 unit</strong>. Bila stok tinggal 80 dan tidak ada pesanan di jalan, pesan 230 − 80 = 150 unit.</p>
<p>Kelebihannya, banyak barang dari satu pemasok bisa digabung dalam satu pesanan. Kekurangannya, stok pengamannya harus lebih tebal karena yang dilindungi adalah P + L hari, bukan hanya L hari.</p>`,
    tasks: [
      h('Pemakaian 15 unit per hari, stok dicek tiap 10 hari, lead time 4 hari, stok pengaman 25 unit. Berapa stok targetnya?', 15 * (10 + 4) + 25, 'unit', 'Kalikan pemakaian dengan P + L, lalu tambahkan stok pengaman.', '15 × (10 + 4) + 25 = 210 + 25 = 235 unit.'),
      h('Lanjut dari soal 1. Saat dicek, stok di rak 70 unit dan ada 40 unit yang sedang dikirim. Berapa yang dipesan?', 235 - 70 - 40, 'unit', 'Pesanan di jalan ikut dikurangkan supaya tidak dobel.', '235 − 70 − 40 = 125 unit.'),
      p('Mengapa tinjauan berkala butuh stok pengaman lebih tebal daripada sistem reorder point?', ['Karena harganya lebih mahal', 'Karena stok harus bertahan selama jarak pengecekan ditambah lead time', 'Karena barangnya lebih cepat rusak', 'Karena pemasoknya lebih banyak'], 1, 'Setelah pesan hari ini, kesempatan berikutnya baru datang P hari lagi dan barangnya tiba L hari sesudahnya. Selama itu tidak ada yang bisa diperbaiki.'),
    ],
  };

  const smoothing = {
    id: 'smoothing', title: 'Exponential smoothing', viz: 'halus',
    body: `${ibarat('Menilai warung langganan: pengalaman kemarin paling diingat, pengalaman bulan lalu masih berpengaruh sedikit, dan yang setahun lalu hampir terlupakan.')}
<p>Moving average menganggap semua bulan sama pentingnya. <strong>Exponential smoothing</strong> memberi bobot lebih besar pada data terbaru.</p>
${rumus('Ramalan baru = α × aktual + (1 − α) × ramalan lama')}
<p>α (alpha) bernilai antara 0 dan 1. Alpha 0,8 berarti ramalan cepat ikut data terbaru. Alpha 0,2 berarti ramalan bergerak pelan dan tidak mudah terkejut oleh satu bulan yang aneh.</p>
<p><strong>Contoh.</strong> Ramalan Maret 100, penjualan Maret 120, alpha 0,3. Ramalan April = 0,3 × 120 + 0,7 × 100 = 36 + 70 = <strong>106</strong>.</p>
<p>Keuntungannya praktis: cukup menyimpan satu angka ramalan terakhir, tidak perlu seluruh riwayat. Alpha dipilih dengan mencoba beberapa nilai pada data lama dan mengambil yang kesalahannya paling kecil.</p>`,
    tasks: [
      h('Ramalan bulan ini 500, penjualan nyata 560, alpha 0,2. Berapa ramalan bulan depan?', 0.2 * 560 + 0.8 * 500, 'unit', 'Alpha dikalikan dengan aktual, sisanya dengan ramalan lama.', '0,2 × 560 + 0,8 × 500 = 112 + 400 = 512 unit.'),
      p('Penjualan sebuah barang naik turun acak tanpa tren. Alpha yang lebih aman adalah…', ['0,9 supaya selalu mengikuti bulan terakhir', '0,2 supaya tidak ikut melompat', 'Harus tepat 1', 'Harus tepat 0'], 1, 'Alpha kecil meredam lonjakan acak. Alpha besar justru mengejar kejadian yang tidak berulang.'),
      p('Bila alpha = 1, ramalan bulan depan sama dengan…', ['Rata-rata semua bulan', 'Ramalan bulan ini', 'Penjualan nyata bulan ini', 'Nol'], 2, '1 × aktual + 0 × ramalan lama = aktual. Ramalannya hanya menyalin bulan terakhir.'),
    ],
  };

  const kas = {
    id: 'siklus-kas', title: 'Siklus kas', viz: 'kas',
    body: `${ibarat('Kamu membeli pulsa dengan uang sendiri, menjualnya ke teman, dan baru dibayar minggu depan. Selama seminggu itu uangmu belum kembali. Itulah siklus kas.')}
<p><strong>Cash-to-cash cycle</strong> (siklus kas) adalah jumlah hari antara uang keluar untuk membayar pemasok dan uang masuk dari pelanggan.</p>
${rumus('Siklus kas = hari persediaan + hari piutang − hari utang')}
${list(['<strong>Hari persediaan</strong>: lama barang menginap sebelum terjual.', '<strong>Hari piutang</strong>: lama menunggu pelanggan membayar.', '<strong>Hari utang</strong>: tempo pembayaran yang diberikan pemasok.'])}
<p><strong>Contoh.</strong> Barang menginap 60 hari, pelanggan membayar setelah 30 hari, pemasok memberi tempo 45 hari. Siklus kas = 60 + 30 − 45 = <strong>45 hari</strong>. Selama 45 hari itu perusahaan memakai uangnya sendiri.</p>
<p>Angka ini menghubungkan kerja gudang dengan keuangan. Mengurangi stok yang mengendap 10 hari memendekkan siklus kas 10 hari juga.</p>`,
    tasks: [
      h('Hari persediaan 40, hari piutang 25, hari utang 30. Berapa siklus kasnya?', 40 + 25 - 30, 'hari', 'Utang ke pemasok mengurangi siklus.', '40 + 25 − 30 = 35 hari.'),
      p('Minimarket menjual tunai. Barangnya habis dalam 15 hari, dan pemasok dibayar setelah 30 hari. Siklus kasnya…', ['45 hari', '15 hari', '0 hari', '−15 hari'], 3, '15 + 0 − 30 = −15 hari. Uang pelanggan sudah diterima 15 hari sebelum pemasok harus dibayar.'),
      p('Langkah mana yang memendekkan siklus kas?', ['Menambah stok cadangan', 'Memberi pelanggan tempo lebih panjang', 'Membayar pemasok lebih cepat dari jatuh tempo', 'Mempercepat penjualan barang yang mengendap'], 3, 'Hari persediaan turun, jadi siklusnya memendek. Tiga pilihan lain justru memanjangkannya.'),
    ],
  };

  /* ---------- Kursus baru ---------- */
  const gudang = {
    id: 'scm-gudang', cover: 'terima → ambil', title: 'Operasi Gudang',
    desc: 'Dari barang turun truk sampai siap dikirim: penerimaan, penempatan, urutan keluar, pengambilan, dan pencocokan stok.',
    level: 'menengah', free: false,
    chapters: [
      {
        title: 'Barang masuk dan disimpan',
        lessons: [
          {
            id: 'penerimaan', title: 'Menerima dan menempatkan barang',
            body: `${ibarat('Saat belanjaan diantar ke rumah, kamu mencocokkan isi kantong dengan struk sebelum kurirnya pergi, lalu memasukkan es krim ke kulkas lebih dulu. Gudang melakukan hal yang sama.')}
<p>Kesalahan saat menerima barang akan terbawa ke semua langkah sesudahnya. Urutan yang umum:</p>
${list(['<strong>Cocokkan</strong> surat jalan dengan pesanan pembelian: barangnya benar, jumlahnya sesuai.', '<strong>Periksa</strong> mutu dan kemasan. Barang yang meragukan dipisah, jangan langsung masuk rak.', '<strong>Catat</strong> ke sistem saat itu juga, lengkap dengan tanggal kedaluwarsa atau nomor batch.', '<strong>Putaway</strong>: tempatkan di lokasi yang sudah ditentukan, lalu catat lokasinya.'])}
<p>Waktu dari truk tiba sampai barang siap diambil disebut <strong>dock-to-stock</strong>. Selama belum dicatat, barang itu dianggap tidak ada. Pelanggan bisa ditolak padahal barangnya menumpuk di dekat pintu.</p>`,
            tasks: [
              p('Surat jalan menulis 100 dus, yang turun 96 dus. Apa yang dicatat sebagai stok masuk?', ['100 dus, sesuai surat jalan', '96 dus, dan selisih 4 dus dilaporkan', '0 dus sampai sisanya datang', '98 dus, diambil tengahnya'], 1, 'Stok mengikuti barang yang benar-benar diterima. Selisihnya dilaporkan ke pemasok supaya tagihannya ikut dikoreksi.'),
              h('Truk tiba pukul 08.00 dan semua barang tersimpan di rak pukul 13.30. Berapa jam dock-to-stock-nya?', 5.5, 'jam', '30 menit sama dengan 0,5 jam.', 'Dari 08.00 sampai 13.30 adalah 5 jam 30 menit, atau 5,5 jam.'),
              p('Kemasan satu dus susu penyok dan basah saat diterima. Langkah terbaik…', ['Langsung ditaruh di rak supaya cepat', 'Dipisahkan dan diberi tanda sampai diputuskan', 'Dibuang tanpa dicatat', 'Dikirim ke pelanggan lebih dulu'], 1, 'Memisahkannya mencegah barang rusak ikut terkirim, dan pencatatan diperlukan untuk klaim ke pemasok.'),
            ],
          },
          {
            id: 'fifo-fefo', title: 'Urutan keluar: FIFO dan FEFO',
            body: `${ibarat('Di kulkas, susu yang paling dekat basi diminum lebih dulu, walaupun dibelinya belakangan. Itu FEFO.')}
<p>Barang yang sama bisa datang beberapa kali. Yang mana keluar duluan?</p>
${list(['<strong>FIFO</strong> (First In, First Out): yang masuk lebih dulu keluar lebih dulu. Cocok untuk barang yang lama-lama usang, misalnya pakaian atau elektronik.', '<strong>FEFO</strong> (First Expired, First Out): yang paling cepat kedaluwarsa keluar lebih dulu. Wajib untuk makanan, obat, dan kosmetik.'])}
<p>Keduanya sering memberi hasil sama, tetapi tidak selalu. Pemasok kadang mengirim barang dengan tanggal kedaluwarsa lebih pendek daripada kiriman sebelumnya.</p>
<p>Supaya aturan ini jalan di lapangan, raknya harus mendukung: isi dari belakang, ambil dari depan, dan tulis tanggal yang mudah dibaca.</p>`,
            tasks: [
              p('Batch A masuk 1 Mei, kedaluwarsa 30 Juli. Batch B masuk 10 Mei, kedaluwarsa 30 Juni. Dengan FEFO, yang keluar lebih dulu…', ['Batch A', 'Batch B', 'Setengah-setengah', 'Yang paling dekat pintu'], 1, 'Batch B lebih cepat kedaluwarsa, jadi keluar lebih dulu walaupun masuknya belakangan.'),
              h('Stok: 30 botol kedaluwarsa 5 Juni dan 80 botol kedaluwarsa 20 Juni. Ada pesanan 50 botol. Dengan FEFO, berapa botol diambil dari batch 20 Juni?', 50 - 30, 'botol', 'Habiskan dulu batch yang paling cepat kedaluwarsa.', '30 botol dari batch 5 Juni, sisanya 50 − 30 = 20 botol dari batch 20 Juni.'),
              p('Barang mana yang paling membutuhkan FEFO?', ['Paku', 'Vaksin', 'Ember plastik', 'Batu bata'], 1, 'Vaksin punya tanggal kedaluwarsa dan berbahaya bila dipakai setelahnya.'),
            ],
          },
        ],
      },
      {
        title: 'Mengambil dan mengawasi',
        lessons: [
          {
            id: 'slotting', title: 'Menata lokasi rak', viz: 'gudang',
            body: `${ibarat('Di dapur, garam dan minyak ada di dekat kompor, sedangkan cetakan kue setahun sekali ada di lemari atas. Tanpa sadar kamu sudah melakukan slotting.')}
<p>Di banyak gudang, petugas menghabiskan lebih banyak waktu untuk berjalan daripada untuk mengambil barang. <strong>Slotting</strong> adalah menata lokasi supaya jalannya sependek mungkin.</p>
<p>Aturan dasarnya: barang yang <strong>paling sering diambil</strong> ditaruh paling dekat dengan area kirim. Perhatikan bahwa ukurannya adalah seringnya diambil, bukan mahalnya. Cincin emas bernilai tinggi tetapi jarang keluar, jadi tidak perlu di dekat pintu.</p>
${rumus('Jarak sehari = jumlah pengambilan × jarak pulang pergi')}
<p>Dua aturan tambahan: barang berat di rak bawah supaya aman, dan barang yang sering dibeli bersamaan ditaruh berdekatan. Tinjau ulang setiap musim, karena barang laku selalu berganti.</p>`,
            tasks: [
              h('Gula diambil 40 kali sehari dari rak yang berjarak 25 meter dari pintu. Berapa meter petugas berjalan pulang pergi untuk gula dalam sehari?', 40 * 25 * 2, 'meter', 'Pulang pergi berarti jaraknya dikali dua.', '40 × 25 × 2 = 2.000 meter.'),
              h('Gula dipindah ke rak yang berjarak 5 meter. Berapa meter jalan yang dihemat per hari?', 40 * (25 - 5) * 2, 'meter', 'Hitung selisih jaraknya dulu.', '40 × (25 − 5) × 2 = 1.600 meter lebih pendek setiap hari.'),
              p('Barang mana yang paling pantas ditaruh di dekat pintu?', ['Paling mahal', 'Paling besar', 'Paling sering diambil', 'Paling baru datang'], 2, 'Setiap pengambilan berarti satu perjalanan, jadi barang yang paling sering diambil memberi penghematan terbesar.'),
            ],
          },
          {
            id: 'picking', title: 'Cara mengambil pesanan',
            body: `${ibarat('Titip belanja lima tetangga: kamu bisa ke pasar lima kali, atau sekali jalan membawa lima daftar. Yang kedua lebih hemat, asalkan belanjaannya tidak tertukar.')}
<p><strong>Picking</strong> adalah mengambil barang dari rak sesuai pesanan. Cara yang sering dipakai:</p>
${list(['<strong>Satu per satu</strong>: satu orang menyelesaikan satu pesanan. Sederhana dan jarang salah, tetapi banyak jalan.', '<strong>Batch</strong>: beberapa pesanan diambil sekaligus, lalu dipilah. Jalannya pendek, butuh pemilahan yang teliti.', '<strong>Zona</strong>: tiap orang menjaga satu area, pesanannya berpindah dari zona ke zona. Cocok untuk gudang besar.'])}
<p>Ukuran kerjanya ada dua dan harus dilihat bersama: <strong>kecepatan</strong> (baris pesanan per jam) dan <strong>ketepatan</strong> (pesanan tanpa salah ambil). Mengejar kecepatan sambil membiarkan salah kirim hanya memindahkan biaya ke bagian retur.</p>
<p><strong>Contoh.</strong> 4 petugas menyelesaikan 960 baris dalam 8 jam. Kecepatannya 960 ÷ (4 × 8) = <strong>30 baris per orang per jam</strong>.</p>`,
            tasks: [
              h('Lima petugas menyelesaikan 1.400 baris pesanan dalam 7 jam. Berapa baris per orang per jam?', 1400 / (5 * 7), 'baris', 'Bagi dengan jumlah orang dikali jam.', '1.400 ÷ (5 × 7) = 1.400 ÷ 35 = 40 baris per orang per jam.'),
              h('Dari 800 pesanan, 12 di antaranya salah ambil. Berapa persen ketepatannya?', ((800 - 12) / 800) * 100, '%', 'Hitung pesanan yang benar dulu.', '(800 − 12) ÷ 800 = 788 ÷ 800 = 98,5%.'),
              p('Toko online kecil punya 200 pesanan per hari, rata-rata berisi satu barang. Cara yang paling menghemat langkah…', ['Satu orang satu pesanan', 'Batch: ambil banyak pesanan sekaligus lalu dipilah', 'Menunggu pesanan menumpuk seminggu', 'Menyuruh pelanggan mengambil sendiri'], 1, 'Pesanannya kecil dan banyak, jadi satu putaran bisa menyelesaikan belasan pesanan.'),
            ],
          },
          {
            id: 'stok-opname', title: 'Mencocokkan stok',
            body: `${ibarat('Catatan bilang saldo dompetmu Rp100.000, tetapi isinya Rp85.000. Kalau dicek setiap hari, kamu masih ingat Rp15.000 itu untuk parkir dan es teh. Kalau setahun sekali, sudah tidak ada yang tahu.')}
<p>Angka di sistem dan barang di rak hampir selalu berbeda: salah hitung, salah taruh, rusak tanpa dicatat, atau hilang. Dua cara mencocokkannya:</p>
${list(['<strong>Stok opname</strong>: menghitung semua barang sekaligus, biasanya setahun sekali, dan gudang berhenti dulu.', '<strong>Cycle count</strong>: menghitung sebagian kecil setiap hari secara bergiliran. Gudang tetap jalan dan selisih cepat ketahuan.'])}
${rumus('Akurasi stok = lokasi yang cocok / lokasi yang dihitung')}
<p>Cycle count biasanya memakai kelas ABC: barang A dihitung tiap bulan, B tiap tiga bulan, C setahun sekali. Saat menemukan selisih, perbaiki angkanya dan cari penyebabnya. Kalau hanya angkanya yang diperbaiki, selisih yang sama akan muncul lagi.</p>`,
            tasks: [
              h('Dari 250 lokasi yang dihitung, 240 cocok dengan sistem. Berapa persen akurasinya?', (240 / 250) * 100, '%', 'Yang cocok dibagi yang dihitung.', '240 ÷ 250 = 96%.'),
              h('Gudang punya 60 barang A yang dihitung 12 kali setahun, 150 barang B 4 kali, dan 600 barang C 1 kali. Ada 300 hari kerja. Berapa barang yang dihitung per hari?', (60 * 12 + 150 * 4 + 600) / 300, 'barang', 'Jumlahkan semua penghitungan setahun, lalu bagi hari kerja.', '(60 × 12) + (150 × 4) + (600 × 1) = 720 + 600 + 600 = 1.920 penghitungan. 1.920 ÷ 300 = 6,4 barang per hari.'),
              p('Keunggulan utama cycle count dibanding stok opname tahunan…', ['Tidak perlu menghitung sama sekali', 'Selisih cepat ketahuan sehingga penyebabnya masih bisa dilacak', 'Stok tidak pernah berkurang', 'Tidak butuh sistem pencatatan'], 1, 'Selisih yang ditemukan beberapa hari setelah terjadi jauh lebih mudah ditelusuri.'),
            ],
          },
        ],
      },
    ],
  };

  const pembelian = {
    id: 'scm-pembelian', cover: 'PR → PO → bayar', title: 'Pembelian dan Pemasok',
    desc: 'Alur dari permintaan sampai pembayaran, menghitung biaya sebenarnya, menilai pemasok, dan mengatur risiko pasokan.',
    level: 'menengah', free: false,
    chapters: [
      {
        title: 'Membeli dengan benar',
        lessons: [
          {
            id: 'alur-beli', title: 'Dari permintaan sampai dibayar',
            body: `${ibarat('Anak kos minta dibelikan meja. Orang tua setuju, pesan ke toko, mejanya datang, baru uangnya ditransfer setelah dicek sesuai pesanan. Perusahaan menuliskan setiap langkah itu.')}
<p>Pembelian di perusahaan punya jejak dokumen supaya jelas siapa meminta, siapa menyetujui, dan apa yang benar-benar diterima.</p>
${list(['<strong>PR</strong> (purchase requisition): permintaan dari bagian yang membutuhkan.', '<strong>PO</strong> (purchase order): pesanan resmi ke pemasok, berisi barang, jumlah, harga, dan tanggal kirim.', '<strong>GR</strong> (goods receipt): bukti barang diterima gudang.', '<strong>Invoice</strong>: tagihan dari pemasok.'])}
<p>Sebelum membayar, bagian keuangan melakukan <strong>three-way match</strong>: PO, GR, dan invoice harus cocok. Bila pesan 100, terima 95, dan ditagih 100, pembayaran ditahan sampai tagihannya dikoreksi.</p>`,
            tasks: [
              p('Dokumen yang dikirim ke pemasok sebagai pesanan resmi adalah…', ['PR', 'PO', 'GR', 'Invoice'], 1, 'PR beredar di dalam perusahaan. PO yang dikirim ke pemasok.'),
              h('PO 200 dus dengan harga Rp45.000 per dus. GR mencatat 190 dus. Invoice menagih 200 dus. Berapa rupiah yang seharusnya dibayar?', 190 * 45000, 'rupiah', 'Bayar sesuai barang yang diterima.', '190 × Rp45.000 = Rp8.550.000. Tagihan 200 dus perlu dikoreksi dulu.'),
              p('Tiga dokumen yang dicocokkan dalam three-way match…', ['PR, PO, kontrak', 'PO, GR, invoice', 'GR, surat jalan, KTP', 'Invoice, kuitansi, faktur pajak'], 1, 'Pesanan, bukti terima, dan tagihan harus menyebut barang, jumlah, dan harga yang sama.'),
            ],
          },
          {
            id: 'biaya-total', title: 'Harga murah, biaya mahal',
            body: `${ibarat('Printer termurah di toko ternyata tintanya mahal dan cepat habis. Setahun kemudian, pengeluaranmu lebih besar daripada membeli printer yang harganya dua kali lipat.')}
<p>Harga di penawaran hanya sebagian dari yang kamu bayar. <strong>Total cost of ownership</strong> (TCO, biaya total kepemilikan) menghitung semuanya: ongkos kirim, bea masuk, barang cacat, stok tambahan karena lead time panjang, dan biaya perbaikan.</p>
${rumus('Biaya per unit layak pakai = total biaya / unit yang layak pakai')}
<p><strong>Contoh.</strong> Membeli 1.000 unit seharga Rp9.500, ongkos kirim Rp500.000, dan 4% cacat. Total biaya = 9.500.000 + 500.000 = Rp10.000.000. Unit layak pakai = 960. Biaya per unit layak = <strong>Rp10.417</strong>, lebih mahal daripada pemasok yang menjual Rp10.200 tanpa cacat dan bebas ongkir.</p>`,
            tasks: [
              h('Beli 500 unit dengan harga Rp8.000, ongkos kirim Rp300.000. Berapa total biayanya?', 500 * 8000 + 300000, 'rupiah', 'Harga barang ditambah ongkos kirim.', '500 × Rp8.000 + Rp300.000 = Rp4.300.000.'),
              h('Dari 500 unit itu, 14% cacat dan tidak bisa dipakai. Berapa biaya per unit yang layak pakai?', 4300000 / (500 * 0.86), 'rupiah', 'Hitung dulu berapa unit yang layak.', 'Layak pakai 500 × 86% = 430 unit. Rp4.300.000 ÷ 430 = Rp10.000 per unit, padahal harganya tertulis Rp8.000.'),
              p('Pemasok luar negeri lebih murah 5%, tetapi lead time-nya 60 hari. Biaya apa yang ikut naik?', ['Biaya stok pengaman', 'Gaji karyawan toko', 'Harga jual ke pelanggan', 'Tidak ada'], 0, 'Lead time panjang membuat stok pengaman lebih tebal, dan stok itu butuh modal serta tempat.'),
            ],
          },
          {
            id: 'diskon', title: 'Diskon jumlah dan pembelian minimum',
            body: `${ibarat('Beli 2 gratis 1 itu hemat untuk sabun. Untuk 3 loyang kue yang basi dalam dua hari, belum tentu.')}
<p>Pemasok sering menetapkan <strong>MOQ</strong> (minimum order quantity) atau memberi harga lebih murah bila beli banyak. Jangan langsung tergoda. Bandingkan <strong>total biaya setahun</strong>, bukan harga per unitnya saja.</p>
${rumus('Total setahun = harga × D + (D / Q) × S + (Q / 2) × H')}
<p><strong>Contoh.</strong> Kebutuhan 2.000 unit setahun, biaya pesan Rp100.000, biaya simpan 20% dari harga.</p>
${list(['Beli 200 unit, harga Rp10.000: 20.000.000 + 1.000.000 + 200.000 = <strong>Rp21.200.000</strong>.', 'Beli 1.000 unit, harga Rp9.600: 19.200.000 + 200.000 + 960.000 = <strong>Rp20.360.000</strong>.'])}
<p>Di sini diskonnya layak diambil karena hemat Rp840.000. Sebelum memutuskan, cek dua hal lagi: apakah gudangnya muat, dan apakah barangnya masih laku setelah berbulan-bulan.</p>`,
            tasks: [
              h('Kebutuhan 1.200 unit setahun. Sekali pesan 300 unit, biaya pesan Rp80.000. Berapa biaya pesan setahun?', (1200 / 300) * 80000, 'rupiah', 'Cari dulu berapa kali pesan dalam setahun.', '1.200 ÷ 300 = 4 kali. 4 × Rp80.000 = Rp320.000.'),
              h('Sekali pesan 300 unit dengan biaya simpan Rp1.500 per unit per tahun. Berapa biaya simpan setahun?', (300 / 2) * 1500, 'rupiah', 'Rata-rata stok adalah setengah jumlah pesan.', 'Rata-rata stok 300 ÷ 2 = 150 unit. 150 × Rp1.500 = Rp225.000.'),
              p('Diskon 3% berlaku bila membeli stok untuk 8 bulan. Barangnya yoghurt dengan umur simpan 1 bulan. Keputusan yang tepat…', ['Ambil, karena lebih murah', 'Tolak, karena sebagian besar akan kedaluwarsa', 'Ambil dua kali lipat', 'Ambil lalu simpan di luar kulkas'], 1, 'Penghematan 3% tidak sebanding dengan tujuh bulan stok yang terbuang.'),
            ],
          },
        ],
      },
      {
        title: 'Mengelola pemasok',
        lessons: [
          {
            id: 'menilai', title: 'Menilai pemasok dengan bobot', viz: 'pemasok',
            body: `${ibarat('Memilih kos: harga penting, tapi jarak dan air yang lancar juga penting. Kamu menimbang semuanya, dan yang paling penting bagimu mendapat porsi terbesar.')}
<p><strong>Weighted scoring</strong> (penilaian berbobot) membuat perbandingan pemasok bisa dijelaskan ke orang lain. Langkahnya:</p>
${list(['Tentukan kriteria, misalnya harga, mutu, dan ketepatan waktu.', 'Beri bobot sesuai kepentingan, totalnya 100%.', 'Nilai tiap pemasok dengan skala yang sama, misalnya 0 sampai 100.', 'Kalikan nilai dengan bobot, lalu jumlahkan.'])}
<p><strong>Contoh.</strong> Bobot harga 50%, mutu 30%, waktu 20%. Pemasok dengan nilai 80, 90, 70 mendapat 80 × 0,5 + 90 × 0,3 + 70 × 0,2 = 40 + 27 + 14 = <strong>81</strong>.</p>
<p>Sepakati bobot sebelum melihat nilainya. Bila bobot diubah setelah hasilnya keluar, siapa pun bisa dibuat menang.</p>`,
            tasks: [
              h('Bobot harga 40%, mutu 40%, waktu 20%. Nilai pemasok X berturut-turut 70, 85, 90. Berapa skornya?', 70 * 0.4 + 85 * 0.4 + 90 * 0.2, 'poin', 'Kalikan tiap nilai dengan bobotnya.', '70 × 0,4 + 85 × 0,4 + 90 × 0,2 = 28 + 34 + 18 = 80 poin.'),
              p('Kapan bobot kriteria sebaiknya ditetapkan?', ['Setelah tahu siapa pemenangnya', 'Sebelum penilaian dimulai', 'Saat kontrak berakhir', 'Tidak perlu ditetapkan'], 1, 'Menetapkan bobot di awal mencegah hasil dibengkokkan ke pemasok tertentu.'),
              p('Rumah sakit membeli infus. Kriteria yang pantas mendapat bobot terbesar…', ['Warna kemasan', 'Mutu dan kepastian pasokan', 'Jarak kantor pemasok', 'Lama perusahaan berdiri'], 1, 'Kegagalan mutu atau pasokan bisa membahayakan pasien, jadi bobotnya harus paling besar.'),
            ],
          },
          {
            id: 'risiko', title: 'Satu pemasok atau dua?',
            body: `${ibarat('Punya satu kunci rumah itu praktis, sampai kuncinya hilang. Menitipkan kunci cadangan sedikit repot, tetapi menyelamatkanmu di hari yang buruk.')}
<p><strong>Single sourcing</strong> berarti satu barang hanya dibeli dari satu pemasok. Harganya bisa lebih baik dan mutunya seragam, tetapi kalau pemasok itu berhenti, produksimu ikut berhenti. <strong>Dual sourcing</strong> membagi pembelian ke dua pemasok.</p>
<p>Keputusannya bisa dihitung kasar dengan nilai risiko:</p>
${rumus('Perkiraan rugi per tahun = peluang kejadian × besar kerugian')}
<p><strong>Contoh.</strong> Peluang pemasok berhenti mengirim 5% per tahun dan kerugiannya Rp200 juta. Perkiraan rugi = 5% × 200 juta = <strong>Rp10 juta per tahun</strong>. Pemasok cadangan yang menambah biaya Rp4 juta setahun masuk akal.</p>
<p>Tidak semua barang butuh cadangan. Dahulukan barang yang bisa menghentikan seluruh kegiatan dan sulit dicari gantinya.</p>`,
            tasks: [
              h('Peluang gangguan 3% per tahun dengan kerugian Rp500.000.000. Berapa perkiraan rugi per tahun?', 0.03 * 500000000, 'rupiah', 'Kalikan peluang dengan kerugiannya.', '3% × Rp500.000.000 = Rp15.000.000 per tahun.'),
              p('Barang mana yang paling membutuhkan pemasok cadangan?', ['Pulpen kantor', 'Komponen khusus yang hanya dibuat satu pabrik dan dipakai di semua produk', 'Air galon', 'Kertas fotokopi'], 1, 'Tanpa komponen itu semua produksi berhenti, dan gantinya tidak bisa dibeli di toko sebelah.'),
              p('Dua pemasok cadangan berada di kota yang sama dan rawan banjir. Masalahnya…', ['Harganya pasti sama', 'Satu banjir bisa menghentikan keduanya sekaligus', 'Tidak ada masalah', 'Lead time menjadi nol'], 1, 'Cadangan hanya berguna bila penyebab gangguannya berbeda. Lokasi yang sama berarti risikonya sama.'),
            ],
          },
        ],
      },
    ],
  };

  const perencanaan = {
    id: 'scm-perencanaan', cover: 'S&OP · MRP · takt', title: 'Perencanaan Produksi',
    desc: 'Menyatukan rencana jualan dan produksi, menghitung kebutuhan bahan, serta menemukan tahap yang menahan seluruh jalur.',
    level: 'lanjutan', free: false,
    chapters: [
      {
        title: 'Menyusun rencana',
        lessons: [
          {
            id: 'sop', title: 'S&OP: satu rencana untuk semua',
            body: `${ibarat('Panitia acara menjual 500 tiket sementara bagian konsumsi memesan 300 kotak nasi. Masing-masing bekerja dengan baik, hanya saja tidak pernah duduk bersama.')}
<p><strong>Sales and Operations Planning</strong> (S&amp;OP) adalah rapat rutin, biasanya bulanan, yang mempertemukan penjualan, produksi, gudang, pembelian, dan keuangan untuk menyepakati satu rencana.</p>
<p>Kalau permintaan naik turun, ada dua cara dasar menanggapinya:</p>
${list(['<strong>Level</strong>: produksi tetap setiap bulan, kelebihannya disimpan untuk bulan ramai. Tenaga kerja stabil, biaya simpan naik.', '<strong>Chase</strong>: produksi mengikuti permintaan. Stok sedikit, tetapi sering lembur atau mengubah jumlah pekerja.'])}
<p><strong>Contoh level.</strong> Permintaan tiga bulan 300, 500, 400 unit. Totalnya 1.200, jadi produksi 400 per bulan. Akhir bulan pertama tersisa 100 unit, dan unit itulah yang menutup kekurangan di bulan kedua.</p>`,
            tasks: [
              h('Permintaan empat bulan: 600, 900, 1.100, 1.000 unit. Stok awal nol. Dengan strategi level, berapa produksi per bulan?', (600 + 900 + 1100 + 1000) / 4, 'unit', 'Jumlahkan semua permintaan, lalu bagi banyaknya bulan.', '(600 + 900 + 1.100 + 1.000) ÷ 4 = 3.600 ÷ 4 = 900 unit per bulan.'),
              h('Dari rencana itu, berapa stok di akhir bulan pertama?', 900 - 600, 'unit', 'Produksi dikurangi permintaan bulan itu.', '900 − 600 = 300 unit.'),
              p('Pabrik es krim sulit menyimpan stok karena ruang beku mahal. Strategi yang lebih cocok…', ['Level, simpan sebanyak mungkin', 'Chase, produksi mengikuti musim', 'Tidak perlu rencana', 'Produksi sekali setahun'], 1, 'Biaya simpannya tinggi, jadi lebih murah menyesuaikan produksi dengan permintaan.'),
            ],
          },
          {
            id: 'mrp', title: 'BOM dan MRP', viz: 'mrp',
            body: `${ibarat('Mau membuat 10 loyang kue, resepnya butuh 4 telur per loyang. Di kulkas ada 12 telur. Berarti beli 28, bukan 40.')}
<p><strong>Bill of Materials</strong> (BOM) adalah resep sebuah produk: daftar komponen dan jumlahnya per unit. <strong>Material Requirements Planning</strong> (MRP) memakai BOM untuk menghitung apa yang harus dibeli, berapa, dan kapan.</p>
${rumus('Kebutuhan kotor  = jumlah dirakit × jumlah per unit\nKebutuhan bersih = kebutuhan kotor − stok yang ada')}
<p><strong>Contoh.</strong> Pesanan 50 kursi, ada 10 kursi jadi. Yang dirakit 40. Tiap kursi butuh 4 kaki, jadi kebutuhan kotornya 160 kaki. Stok kaki 60, maka beli <strong>100 kaki</strong>.</p>
<p>Setelah jumlahnya ketemu, mundur dari tanggal kirim. Bila perakitan mulai tanggal 20 dan lead time kaki 5 hari, pesan paling lambat tanggal 15.</p>`,
            tasks: [
              h('Pesanan 80 lampu, stok lampu jadi 20. Tiap lampu butuh 3 sekrup dan stok sekrup 50. Berapa sekrup yang dibeli?', (80 - 20) * 3 - 50, 'sekrup', 'Kurangi lampu jadi dulu, baru kalikan.', 'Dirakit 80 − 20 = 60 lampu. 60 × 3 = 180 sekrup. 180 − 50 = 130 sekrup.'),
              p('Kesalahan apa yang terjadi bila stok produk jadi lupa dikurangkan?', ['Komponen yang dibeli kurang', 'Komponen yang dibeli berlebih', 'Tidak berpengaruh', 'BOM berubah'], 1, 'Jumlah yang dirakit jadi terlalu besar, dan kelebihan itu ikut dikalikan ke semua komponen.'),
              h('Perakitan dimulai tanggal 24. Lead time komponen 9 hari. Tanggal berapa paling lambat memesan?', 24 - 9, '', 'Hitung mundur dari tanggal perakitan.', '24 − 9 = tanggal 15.'),
            ],
          },
        ],
      },
      {
        title: 'Kapasitas',
        lessons: [
          {
            id: 'leher-botol', title: 'Leher botol', viz: 'leher',
            body: `${ibarat('Tiga orang mencuci piring: satu menyabun, satu membilas, satu mengelap. Kalau yang mengelap paling lambat, piring basah menumpuk di depannya, secepat apa pun yang menyabun.')}
<p><strong>Bottleneck</strong> (leher botol) adalah tahap dengan kapasitas terkecil. Hasil seluruh jalur tidak bisa melebihi tahap itu.</p>
${rumus('Hasil jalur = kapasitas tahap yang paling lambat\nUtilisasi   = hasil nyata / kapasitas')}
<p><strong>Contoh.</strong> Potong 90, jahit 45, setrika 80, kemas 100 potong per jam. Hasilnya 45 per jam. Menambah mesin potong tidak menambah satu kaus pun. Menambah penjahit langsung terasa.</p>
<p>Setelah leher botol dilebarkan, tahap lain akan menggantikannya. Karena itu perbaikan dilakukan berulang: cari, lebarkan, lalu cari lagi.</p>`,
            tasks: [
              h('Kapasitas per jam: adonan 120, oven 70, kemas 95 roti. Berapa roti yang dihasilkan jalur ini per jam?', Math.min(120, 70, 95), 'roti', 'Cari tahap paling lambat.', 'Oven paling lambat, jadi hasilnya 70 roti per jam.'),
              h('Dengan hasil itu, berapa persen utilisasi bagian adonan? Bulatkan satu angka di belakang koma.', (70 / 120) * 100, '%', 'Hasil nyata dibagi kapasitas bagian itu.', '70 ÷ 120 = 58,3%. Sisanya menunggu oven.'),
              p('Oven ditambah sehingga kapasitasnya 140 per jam. Leher botolnya sekarang…', ['Tetap oven', 'Adonan', 'Kemas', 'Tidak ada'], 2, 'Adonan 120, oven 140, kemas 95. Yang terkecil sekarang bagian kemas, jadi hasilnya naik dari 70 menjadi 95.'),
            ],
          },
          {
            id: 'takt', title: 'Takt time: irama permintaan',
            body: `${ibarat('Pengantin menyalami 300 tamu dalam 2 jam. Berarti tiap tamu mendapat 24 detik. Lebih lama dari itu, antreannya mengular.')}
<p><strong>Takt time</strong> adalah jarak waktu antarproduk supaya permintaan terpenuhi tepat waktu.</p>
${rumus('Takt time      = waktu kerja tersedia / permintaan\nJumlah pekerja = total waktu kerja per unit / takt time')}
<p><strong>Contoh.</strong> Waktu kerja 450 menit sehari, permintaan 90 unit. Takt time = 450 ÷ 90 = <strong>5 menit per unit</strong>. Bila satu unit butuh total 20 menit kerja, jalurnya perlu 20 ÷ 5 = 4 orang.</p>
<p>Kurangi dulu waktu istirahat dan rapat pagi sebelum menghitung. Kalau tiap tahap lebih cepat dari takt time, permintaan terkejar. Kalau ada satu saja yang lebih lambat, di situlah leher botolnya.</p>`,
            tasks: [
              h('Shift 8 jam dengan istirahat 60 menit. Permintaan 140 unit per hari. Berapa menit takt time-nya?', (8 * 60 - 60) / 140, 'menit', 'Ubah jam ke menit, lalu kurangi istirahat.', '(480 − 60) ÷ 140 = 420 ÷ 140 = 3 menit per unit.'),
              h('Satu unit membutuhkan total 13,5 menit kerja. Dengan takt time 3 menit, minimal berapa pekerja?', Math.ceil(13.5 / 3), 'orang', 'Orang tidak bisa setengah, jadi bulatkan ke atas.', '13,5 ÷ 3 = 4,5, dibulatkan ke atas menjadi 5 orang.'),
              p('Permintaan naik dua kali lipat, jam kerja tetap. Takt time menjadi…', ['Dua kali lebih lama', 'Setengahnya', 'Tetap', 'Nol'], 1, 'Waktu yang sama dibagi unit dua kali lebih banyak, jadi iramanya harus dua kali lebih cepat.'),
            ],
          },
        ],
      },
    ],
  };

  const distribusi = {
    id: 'scm-distribusi', cover: 'truk · hub · kurir', title: 'Transportasi dan Distribusi',
    desc: 'Memilih moda, mengisi truk sampai penuh, menekan ongkos per unit, dan mengantar sampai depan pintu.',
    level: 'lanjutan', free: false,
    chapters: [
      {
        title: 'Memilih dan mengisi angkutan',
        lessons: [
          {
            id: 'moda', title: 'Memilih moda',
            body: `${ibarat('Ke warung jalan kaki, ke kantor naik motor, pulang kampung naik kereta. Tidak ada kendaraan terbaik, yang ada kendaraan yang cocok dengan jarak dan bawaannya.')}
<p>Setiap moda menukar kecepatan dengan biaya:</p>
${list(['<strong>Truk</strong>: bisa dari pintu ke pintu dan jadwalnya bebas. Andalan jarak dekat dan menengah.', '<strong>Kereta</strong>: hemat untuk muatan berat jarak jauh, tetapi perlu truk di kedua ujungnya.', '<strong>Kapal</strong>: paling hemat per kilogram, paling lama. Tulang punggung kiriman antarpulau.', '<strong>Pesawat</strong>: paling cepat dan paling mahal. Untuk barang ringan, mahal, atau mendesak.'])}
<p>Perhitungkan juga modal yang tertahan selama perjalanan. Barang senilai Rp1 miliar yang berlayar 30 hari, dengan biaya modal 12% setahun, menanggung 1 miliar × 12% × 30 ÷ 365 ≈ <strong>Rp9,9 juta</strong>. Untuk barang yang sangat mahal, kapal bisa kalah dari pesawat.</p>`,
            tasks: [
              p('Semen 500 ton dikirim dari Surabaya ke Makassar dan tidak mendesak. Moda yang cocok…', ['Pesawat', 'Kapal', 'Kurir motor', 'Mobil pikap'], 1, 'Berat, murah per kilogram, antarpulau, dan tidak mendesak. Kapal yang paling hemat.'),
              h('Barang senilai Rp730.000.000 berada di jalan selama 10 hari. Biaya modal 15% setahun (365 hari). Berapa biaya modal selama perjalanan?', (730000000 * 0.15 * 10) / 365, 'rupiah', 'Nilai × persen setahun × hari ÷ 365.', 'Rp730.000.000 × 15% × 10 ÷ 365 = Rp3.000.000.'),
              p('Mengapa kiriman kereta tetap membutuhkan truk?', ['Karena kereta lambat', 'Karena kereta tidak sampai ke pintu gudang pengirim dan penerima', 'Karena aturan pajak', 'Karena kereta tidak bisa membawa barang'], 1, 'Dari gudang ke stasiun dan dari stasiun ke tujuan tetap harus diangkut truk.'),
            ],
          },
          {
            id: 'muatan', title: 'Penuh berat atau penuh ruang', viz: 'truk',
            body: `${ibarat('Tas ransel berisi bantal sudah penuh padahal ringan. Tas yang sama berisi buku sudah berat padahal masih longgar.')}
<p>Truk punya dua batas sekaligus: berat dan ruang. Yang tercapai lebih dulu menentukan muatannya.</p>
${rumus('Muat = yang lebih kecil dari:\n  daya angkut ÷ berat per dus\n  ruang truk ÷ ukuran per dus')}
<p><strong>Contoh.</strong> Truk 2.000 kg dan 10 m³. Dus 8 kg berukuran 0,08 m³. Batas berat 250 dus, batas ruang 125 dus. Jadi muat <strong>125 dus</strong> dan beratnya baru terpakai setengah.</p>
<p>Ekspedisi juga memakai logika ini lewat <strong>berat volume</strong>. Banyak kurir menghitung panjang × lebar × tinggi (cm) ÷ 6.000, lalu menagih yang lebih besar antara berat asli dan berat volume. Angka pembaginya berbeda-beda, jadi cek ketentuan kurirmu.</p>`,
            tasks: [
              h('Truk berdaya angkut 5.000 kg dan ruang 25 m³. Dus beratnya 20 kg dan ukurannya 0,125 m³. Berapa dus yang muat?', Math.min(5000 / 20, 25 / 0.125), 'dus', 'Hitung kedua batas, ambil yang kecil.', 'Batas berat 5.000 ÷ 20 = 250. Batas ruang 25 ÷ 0,125 = 200. Muat 200 dus.'),
              h('Paket berukuran 40 × 30 × 25 cm dengan berat asli 3 kg. Kurir memakai pembagi 6.000. Berapa kg yang ditagih?', Math.max(3, (40 * 30 * 25) / 6000), 'kg', 'Bandingkan berat asli dengan berat volume.', '40 × 30 × 25 ÷ 6.000 = 5 kg. Lebih besar dari 3 kg, jadi yang ditagih 5 kg.'),
              p('Truk penuh ruang padahal beratnya baru terpakai 40%. Langkah yang paling membantu…', ['Menambah berat kemasan', 'Memperkecil kemasan atau mencampur dengan barang berat', 'Mengurangi muatan', 'Memakai truk yang lebih kuat'], 1, 'Yang habis adalah ruang, jadi ruanglah yang harus dihemat atau diisi barang yang padat.'),
            ],
          },
        ],
      },
      {
        title: 'Jaringan dan pengantaran',
        lessons: [
          {
            id: 'transit', title: 'Kirim langsung atau lewat transit', viz: 'hub',
            body: `${ibarat('Enam teman bertukar kado dengan enam teman di kota lain. Daripada mengirim 36 paket, satu orang mengumpulkan semuanya dan mengirim satu kardus besar.')}
<p>Mengirim langsung dari setiap pemasok ke setiap toko itu cepat, tetapi truknya sering setengah kosong. Dengan <strong>gudang transit</strong> (hub), muatan digabung dulu sehingga rutenya lebih sedikit dan truknya lebih penuh.</p>
${rumus('Rute langsung = jumlah pemasok × jumlah toko\nRute transit  = jumlah pemasok + jumlah toko')}
<p>Bila barang hanya lewat dan dalam beberapa jam sudah berangkat lagi tanpa disimpan di rak, caranya disebut <strong>cross-docking</strong>. Ini hemat biaya simpan, tetapi jadwal truk masuk dan keluar harus rapi.</p>
${rumus('Ongkos per unit = ongkos sekali jalan / unit yang diangkut')}
<p>Truk seharga Rp2.000.000 sekali jalan yang mengangkut 400 dus berarti Rp5.000 per dus. Bila isinya hanya 100 dus, ongkosnya menjadi Rp20.000 per dus.</p>`,
            tasks: [
              h('Ada 5 pabrik dan 12 toko. Berapa rute yang berkurang bila semua kiriman lewat satu gudang transit?', 5 * 12 - (5 + 12), 'rute', 'Kurangkan rute transit dari rute langsung.', 'Langsung 5 × 12 = 60 rute, lewat transit 5 + 12 = 17 rute. Berkurang 43 rute.'),
              h('Truk Rp1.800.000 sekali jalan berkapasitas 300 dus, tetapi hanya terisi 60%. Berapa ongkos per dus?', 1800000 / (300 * 0.6), 'rupiah', 'Hitung dulu jumlah dus yang terangkut.', '300 × 60% = 180 dus. Rp1.800.000 ÷ 180 = Rp10.000 per dus.'),
              p('Ciri cross-docking adalah…', ['Barang disimpan berbulan-bulan', 'Barang turun, dipilah, dan segera berangkat lagi', 'Barang dikirim lewat laut', 'Barang dijual di gudang'], 1, 'Barang hanya transit, tidak masuk penyimpanan.'),
            ],
          },
          {
            id: 'last-mile', title: 'Kilometer terakhir dan retur',
            body: `${ibarat('Belanjaan sekeranjang diantar ke satu alamat itu gampang. Belanjaan yang sama dipecah ke 20 rumah di 20 gang, dan separuh penghuninya sedang tidak di rumah, itulah kilometer terakhir.')}
<p><strong>Last mile</strong> adalah bagian pengantaran dari titik terakhir ke tangan pelanggan. Jaraknya pendek, tetapi sering menjadi bagian termahal per paket karena muatannya terpecah ke banyak alamat.</p>
<p>Yang paling memengaruhi biayanya:</p>
${list(['<strong>Kepadatan</strong>: makin banyak paket per kilometer, makin murah per paket.', '<strong>Berhasil di antaran pertama</strong>: penerima tidak ada berarti kurir harus datang lagi.', '<strong>Retur</strong>: barang kembali menanggung ongkos dua arah dan harus diperiksa ulang.'])}
<p><strong>Contoh.</strong> 100 paket, 90% berhasil di antaran pertama, sisanya sekali antar ulang. Total antaran 100 + 10 = 110. Dengan Rp8.000 per antaran, biayanya Rp880.000 atau <strong>Rp8.800 per paket</strong>.</p>
<p>Titik ambil, pilihan jam antar, dan pesan sebelum kurir tiba adalah cara menaikkan keberhasilan antaran pertama.</p>`,
            tasks: [
              h('Ada 250 paket, 80% berhasil di antaran pertama, sisanya berhasil di antaran kedua. Berapa total antarannya?', 250 + 250 * 0.2, 'antaran', 'Paket yang gagal diantar sekali lagi.', '250 + (250 × 20%) = 250 + 50 = 300 antaran.'),
              h('Dengan ongkos Rp7.500 per antaran, berapa biaya rata-rata per paket?', (300 * 7500) / 250, 'rupiah', 'Total biaya dibagi jumlah paket, bukan jumlah antaran.', '300 × Rp7.500 = Rp2.250.000. Dibagi 250 paket = Rp9.000 per paket.'),
              p('Langkah mana yang langsung mengurangi antaran ulang?', ['Memakai truk lebih besar', 'Mengirim pesan dan pilihan jam sebelum kurir datang', 'Menambah stok di gudang', 'Memperbesar kemasan'], 1, 'Antaran ulang terjadi karena penerima tidak siap. Pemberitahuan dan pilihan jam mengatasi penyebabnya.'),
            ],
          },
        ],
      },
    ],
  };

  /* ---------- Proyek ---------- */
  const projects = [
    {
      id: 'produksi-kaus', title: 'Rencana Produksi Kaus Lebaran',
      desc: 'Menghitung target bulanan, kebutuhan kain, leher botol, dan jumlah pekerja sebelum musim ramai.',
      level: 'lanjutan', free: false, after: 'scm-perencanaan',
      intro: `<p>Konveksi Rapi Jaya menerima rencana penjualan tiga bulan: 4.000, 6.000, dan 8.000 kaus. Datanya:</p>
${list(['Stok awal kaus jadi 600 potong, dan akhir periode boleh nol.', 'Satu kaus butuh 0,25 kg kain. Stok kain 350 kg.', 'Kapasitas per jam: potong 60, jahit 40, sablon 50, kemas 70 potong.', 'Satu bulan berisi 25 hari kerja, 7 jam efektif per hari.'])}`,
      tasks: [
        h('<strong>Blok 1.</strong> Dengan produksi rata setiap bulan, berapa kaus yang dibuat per bulan?', (4000 + 6000 + 8000 - 600) / 3, 'potong', 'Kurangkan stok awal dari total permintaan.', '(4.000 + 6.000 + 8.000 − 600) ÷ 3 = 17.400 ÷ 3 = 5.800 potong per bulan.'),
        h('<strong>Blok 2.</strong> Berapa kg kain yang perlu dibeli untuk seluruh produksi tiga bulan?', 17400 * 0.25 - 350, 'kg', 'Pakai jumlah yang diproduksi, lalu kurangi stok kain.', '17.400 × 0,25 = 4.350 kg. 4.350 − 350 = 4.000 kg.'),
        h('<strong>Blok 3.</strong> Berapa kaus yang sanggup dihasilkan jalur ini dalam sebulan?', 40 * 7 * 25, 'potong', 'Cari leher botolnya dulu.', 'Leher botolnya jahit, 40 per jam. 40 × 7 × 25 = 7.000 potong per bulan.'),
        p('<strong>Blok 4.</strong> Dari Blok 1 dan Blok 3, kesimpulan mana yang benar?', ['Rencana 5.800 tidak sanggup dikerjakan', 'Rencana 5.800 sanggup, tetapi produksi yang mengikuti permintaan bulan ketiga (8.000) tidak sanggup', 'Kapasitas sablon harus ditambah dulu', 'Tidak perlu menyimpan stok sama sekali'], 1, 'Kapasitas 7.000 cukup untuk 5.800 per bulan. Bila menunggu bulan ketiga dan membuat 8.000 sekaligus, jahitnya tidak terkejar.'),
      ],
    },
    {
      id: 'kirim-antarkota', title: 'Memilih Cara Kirim Antarkota',
      desc: 'Membandingkan truk sendiri dan ekspedisi untuk kiriman rutin, dari muatan sampai ongkos per dus.',
      level: 'lanjutan', free: false, after: 'scm-distribusi',
      intro: `<p>Pabrik keripik mengirim 900 dus per minggu ke kota lain. Ada dua pilihan:</p>
${list(['<strong>Sewa truk</strong>: Rp2.400.000 sekali jalan. Daya angkut 4.000 kg, ruang 24 m³.', '<strong>Ekspedisi</strong>: Rp1.500 per kg, memakai berat terbesar antara berat asli dan berat volume (pembagi 6.000).', 'Satu dus: 5 kg, ukuran 50 × 40 × 30 cm (0,06 m³).'])}`,
      tasks: [
        h('<strong>Blok 1.</strong> Berapa dus yang muat dalam satu truk?', Math.min(4000 / 5, 24 / 0.06), 'dus', 'Hitung batas berat dan batas ruang.', 'Batas berat 4.000 ÷ 5 = 800. Batas ruang 24 ÷ 0,06 = 400. Muat 400 dus.'),
        h('<strong>Blok 2.</strong> Berapa biaya sewa truk per minggu untuk 900 dus?', Math.ceil(900 / 400) * 2400000, 'rupiah', 'Jumlah truk dibulatkan ke atas.', '900 ÷ 400 = 2,25, jadi perlu 3 truk. 3 × Rp2.400.000 = Rp7.200.000.'),
        h('<strong>Blok 3.</strong> Berapa biaya ekspedisi per minggu untuk 900 dus?', 900 * Math.max(5, (50 * 40 * 30) / 6000) * 1500, 'rupiah', 'Cari berat volume per dus dulu.', 'Berat volume 50 × 40 × 30 ÷ 6.000 = 10 kg, lebih besar dari 5 kg. 900 × 10 × Rp1.500 = Rp13.500.000.'),
        p('<strong>Blok 4.</strong> Truk ketiga hanya terisi 100 dus. Usul mana yang paling menghemat?', ['Mengirim semuanya lewat ekspedisi', 'Mengirim 800 dus dengan dua truk penuh, lalu 100 dus sisanya lewat ekspedisi atau digabung ke minggu depan', 'Menambah truk keempat', 'Memperbesar kemasan keripik'], 1, 'Dua truk Rp4.800.000 ditambah ekspedisi 100 × 10 × Rp1.500 = Rp1.500.000 menjadi Rp6.300.000, lebih murah Rp900.000 dari tiga truk.'),
      ],
    },
  ];

  /* ---------- Tantangan ---------- */
  const XP = { mudah: 20, sedang: 30, sulit: 50 };
  const c = (id, title, level, topic, story, prompt, ans, unit, hint, explain) => ({ id, title, level, topic, xp: XP[level], story, prompt, ans, unit, hint, explain });
  const challenges = [
    c('kopi-kedai', 'Kedai hampir kehabisan kopi', 'mudah', 'Persediaan', 'Sebuah kedai memakai 6 kg kopi per hari. Pemasok butuh 3 hari untuk mengirim, dan pemilik ingin selalu punya cadangan 4 kg.', 'Di angka berapa stok kopi harus dipesan lagi?', 6 * 3 + 4, 'kg', 'Pemakaian selama menunggu ditambah cadangan.', '6 × 3 + 4 = 18 + 4 = 22 kg. Begitu stok menyentuh 22 kg, pesan.'),
    c('susu-fefo', 'Susu mana yang keluar dulu?', 'mudah', 'Gudang', 'Kulkas gudang berisi tiga batch susu: 40 botol kedaluwarsa 10 Januari, 25 botol kedaluwarsa 5 Januari, dan 60 botol kedaluwarsa 20 Januari. Ada pesanan 50 botol.', 'Dengan FEFO, berapa botol diambil dari batch 10 Januari?', 50 - 25, 'botol', 'Habiskan batch 5 Januari dulu.', 'Batch 5 Januari habis 25 botol. Sisanya 50 − 25 = 25 botol dari batch 10 Januari.'),
    c('rak-cocok', 'Seberapa akurat catatan stok?', 'mudah', 'Gudang', 'Petugas menghitung 80 lokasi rak. Enam di antaranya berbeda dengan angka di sistem.', 'Berapa persen akurasi stoknya?', ((80 - 6) / 80) * 100, '%', 'Yang cocok dibagi yang dihitung.', '(80 − 6) ÷ 80 = 74 ÷ 80 = 92,5%.'),
    c('menginap', 'Berapa hari barang menginap?', 'mudah', 'KPI', 'Toko alat rumah tangga punya HPP setahun Rp730 juta dengan rata-rata persediaan Rp60 juta.', 'Berapa hari persediaannya?', (365 * 60) / 730, 'hari', '365 × rata-rata persediaan ÷ HPP.', '365 × 60 ÷ 730 = 30 hari.'),
    c('simpan-kipas', 'Ongkos menyimpan satu kipas', 'mudah', 'Persediaan', 'Kipas angin dibeli seharga Rp160.000. Biaya simpannya 15% dari harga per tahun.', 'Berapa biaya menyimpan satu kipas selama enam bulan?', 160000 * 0.15 * 0.5, 'rupiah', 'Enam bulan berarti setengah tahun.', 'Rp160.000 × 15% = Rp24.000 setahun. Setengahnya Rp12.000.'),
    c('palet', 'Tumpukan di atas palet', 'mudah', 'Distribusi', 'Satu palet kuat menahan 600 kg. Dus beratnya 15 kg. Tumpukan paling tinggi 4 lapis, tiap lapis berisi 9 dus.', 'Berapa dus paling banyak di satu palet?', Math.min(600 / 15, 4 * 9), 'dus', 'Bandingkan batas berat dengan batas tumpukan.', 'Batas berat 600 ÷ 15 = 40 dus, batas tumpukan 4 × 9 = 36 dus. Yang berlaku 36 dus.'),
    c('ongkos-dus', 'Ongkos truk per dus', 'mudah', 'Distribusi', 'Sewa truk Rp1.500.000 sekali jalan dan hari ini mengangkut 240 dus.', 'Berapa ongkos kirim per dus?', 1500000 / 240, 'rupiah', 'Ongkos dibagi jumlah dus.', 'Rp1.500.000 ÷ 240 = Rp6.250 per dus.'),
    c('potong-rute', 'Memangkas rute', 'mudah', 'Distribusi', 'Enam pabrik mengirim langsung ke sembilan toko. Perusahaan berencana membuka satu gudang transit.', 'Berapa rute yang hilang setelah semua kiriman lewat transit?', 6 * 9 - (6 + 9), 'rute', 'Langsung dikali, transit dijumlah.', 'Langsung 6 × 9 = 54, transit 6 + 9 = 15. Berkurang 39 rute.'),
    c('ramal-empat', 'Ramalan dari empat bulan', 'mudah', 'Peramalan', 'Penjualan payung empat bulan terakhir: 84, 92, 88, dan 96.', 'Berapa ramalan bulan depan dengan moving average 4 bulan?', (84 + 92 + 88 + 96) / 4, 'payung', 'Jumlahkan lalu bagi empat.', '(84 + 92 + 88 + 96) ÷ 4 = 360 ÷ 4 = 90 payung.'),
    c('irama-sepatu', 'Irama pabrik sepatu', 'mudah', 'Produksi', 'Pabrik bekerja 8 jam sehari dengan istirahat total 30 menit. Permintaannya 90 pasang per hari.', 'Berapa menit takt time-nya?', (480 - 30) / 90, 'menit', 'Hitung menit kerja bersih.', '(480 − 30) ÷ 90 = 450 ÷ 90 = 5 menit per pasang.'),

    c('jarak-pesan', 'Pesan kertas tiap berapa hari?', 'sedang', 'Persediaan', 'Percetakan memakai 3.200 rim per tahun dan buka 320 hari. Biaya pesan Rp50.000, biaya simpan Rp2.000 per rim per tahun.', 'Dengan jumlah pesan EOQ, berapa hari kerja jarak antarpesanan?', 320 / (3200 / Math.sqrt((2 * 3200 * 50000) / 2000)), 'hari', 'Cari EOQ, lalu berapa kali pesan setahun.', 'EOQ = √(2 × 3.200 × 50.000 ÷ 2.000) = √160.000 = 400 rim. 3.200 ÷ 400 = 8 kali setahun. 320 ÷ 8 = 40 hari.'),
    c('rop-sarung', 'Titik pesan ulang sarung', 'sedang', 'Persediaan', 'Sarung terjual rata-rata 30 potong per hari dengan simpangan baku 12. Lead time 4 hari, target layanan 95% (Z = 1,65).', 'Berapa titik pesan ulangnya? Bulatkan stok pengaman ke atas.', 30 * 4 + Math.ceil(1.65 * 12 * 2), 'potong', 'Stok pengaman = Z × σ × √L.', 'Stok pengaman 1,65 × 12 × √4 = 39,6, dibulatkan 40. Titik pesan ulang 30 × 4 + 40 = 160 potong.'),
    c('diskon-gelas', 'Diskon gelas plastik, ambil atau tidak?', 'sedang', 'Pembelian', 'Kebutuhan 6.000 pak setahun, biaya pesan Rp100.000, biaya simpan 20% dari harga. Sekarang beli 500 pak seharga Rp10.000. Pemasok menawarkan Rp9.700 bila membeli 2.000 pak.', 'Berapa rupiah penghematan setahun bila tawaran itu diambil?', (60000000 + 12 * 100000 + 250 * 2000) - (58200000 + 3 * 100000 + 1000 * 1940), 'rupiah', 'Hitung total setahun kedua pilihan: harga, pesan, simpan.', 'Sekarang 60.000.000 + 1.200.000 + 500.000 = Rp61.700.000. Tawaran 58.200.000 + 300.000 + 1.940.000 = Rp60.440.000. Hemat Rp1.260.000.'),
    c('impor-lokal', 'Impor kelihatannya murah', 'sedang', 'Pembelian', 'Pemasok lokal menjual Rp12.000 per unit sampai gudang. Pemasok impor Rp10.000, ditambah ongkos kirim Rp1.200 dan bea masuk 10% dari harga barang. Kebutuhanmu 5.000 unit.', 'Berapa rupiah lebih mahal bila memilih impor?', (10000 + 1200 + 1000 - 12000) * 5000, 'rupiah', 'Hitung harga impor sampai gudang per unit.', 'Impor sampai gudang 10.000 + 1.200 + 1.000 = Rp12.200 per unit. Selisih Rp200 × 5.000 = Rp1.000.000 lebih mahal.'),
    c('mad-roti', 'Seberapa meleset ramalan roti?', 'sedang', 'Peramalan', 'Penjualan nyata empat hari: 50, 64, 58, 72. Ramalannya: 54, 60, 61, 67.', 'Berapa MAD-nya?', (4 + 4 + 3 + 5) / 4, 'roti', 'Ambil selisih tanpa tanda minus.', 'Selisih mutlak 4, 4, 3, 5. Jumlahnya 16, dibagi 4 = 4 roti.'),
    c('otif-tumpang', 'OTIF dengan masalah tumpang tindih', 'sedang', 'KPI', 'Dari 250 pesanan, 30 telat dan 25 tidak lengkap. Sepuluh di antaranya telat sekaligus tidak lengkap.', 'Berapa persen OTIF-nya?', ((250 - (30 + 25 - 10)) / 250) * 100, '%', 'Sepuluh pesanan terhitung dua kali.', 'Pesanan gagal 30 + 25 − 10 = 45. (250 − 45) ÷ 250 = 205 ÷ 250 = 82%.'),
    c('roda-sepeda', 'Belanja roda sepeda', 'sedang', 'Produksi', 'Pesanan 150 sepeda, 20 sepeda sudah jadi di gudang. Tiap sepeda butuh 2 roda dan stok roda 70. Pabrik roda hanya menjual per kotak isi 12.', 'Berapa kotak roda yang dibeli?', Math.ceil(((150 - 20) * 2 - 70) / 12), 'kotak', 'Cari kebutuhan bersih, lalu bulatkan ke atas.', '(150 − 20) × 2 − 70 = 190 roda. 190 ÷ 12 = 15,8, jadi 16 kotak.'),
    c('jalur-jahit', 'Berapa jam pesanan selesai?', 'sedang', 'Produksi', 'Jalur kaus: potong 60 per jam, jahit 3 mesin masing-masing 14 per jam, kemas 50 per jam. Ada pesanan 1.260 kaus.', 'Berapa jam pesanan itu selesai, dengan anggapan jalur sudah berjalan penuh?', 1260 / Math.min(60, 3 * 14, 50), 'jam', 'Hitung kapasitas jahit, lalu cari leher botol.', 'Jahit 3 × 14 = 42 per jam, yang paling lambat. 1.260 ÷ 42 = 30 jam.'),
    c('kas-furnitur', 'Uang yang terikat di furnitur', 'sedang', 'KPI', 'HPP setahun Rp365 juta dan rata-rata persediaan Rp40 juta. Pelanggan membayar setelah 35 hari, pemasok memberi tempo 30 hari.', 'Berapa hari siklus kasnya?', (365 * 40) / 365 + 35 - 30, 'hari', 'Cari hari persediaan dulu.', 'Hari persediaan 365 × 40 ÷ 365 = 40. Siklus kas 40 + 35 − 30 = 45 hari.'),
    c('halus-dua', 'Dua langkah smoothing', 'sedang', 'Peramalan', 'Ramalan Mei 200. Penjualan nyata Mei 240 dan Juni 230. Alpha 0,3.', 'Berapa ramalan Juli? Tulis satu angka di belakang koma.', 0.3 * 230 + 0.7 * (0.3 * 240 + 0.7 * 200), 'unit', 'Hitung ramalan Juni dulu.', 'Juni: 0,3 × 240 + 0,7 × 200 = 212. Juli: 0,3 × 230 + 0,7 × 212 = 69 + 148,4 = 217,4.'),

    c('moq-mahal', 'Harga sebuah pembelian minimum', 'sulit', 'Persediaan', 'Kebutuhan 12.000 unit setahun, biaya pesan Rp150.000, biaya simpan Rp3.600 per unit per tahun. Pemasok hanya mau melayani minimal 2.000 unit sekali pesan.', 'Berapa rupiah biaya tambahan per tahun dibanding memesan sebanyak EOQ?', (6 * 150000 + 1000 * 3600) - (12 * 150000 + 500 * 3600), 'rupiah', 'Bandingkan biaya pesan + simpan di dua jumlah pesan.', 'EOQ = √1.000.000 = 1.000 unit, biayanya 1.800.000 + 1.800.000 = Rp3.600.000. Pada 2.000 unit: 900.000 + 3.600.000 = Rp4.500.000. Selisihnya Rp900.000.'),
    c('harga-layanan', 'Harga dari 95% ke 99%', 'sulit', 'Persediaan', 'Permintaan harian punya simpangan baku 20 unit, lead time 16 hari, biaya simpan Rp6.000 per unit per tahun. Z 95% = 1,65 dan Z 99% = 2,33. Stok pengaman dibulatkan ke atas.', 'Berapa tambahan biaya simpan setahun untuk naik dari 95% ke 99%?', (Math.ceil(2.33 * 20 * 4 - 1e-9) - 132) * 6000, 'rupiah', 'Hitung dua stok pengaman, lalu selisihnya.', '95%: 1,65 × 20 × 4 = 132 unit. 99%: 2,33 × 20 × 4 = 186,4, dibulatkan 187. Selisih 55 × Rp6.000 = Rp330.000.'),
    c('senin-pagi', 'Pesanan setiap Senin', 'sulit', 'Persediaan', 'Stok dicek tiap 7 hari, lead time 3 hari. Penjualan rata-rata 40 unit per hari dengan simpangan baku 15, Z = 1,65. Pagi ini stok 160 unit dan ada 60 unit di jalan.', 'Berapa unit yang dipesan? Bulatkan stok pengaman ke atas.', 40 * 10 + Math.ceil(1.65 * 15 * Math.sqrt(10)) - 160 - 60, 'unit', 'Lindungi 7 + 3 hari, dan jangan lupa pesanan di jalan.', 'Stok pengaman 1,65 × 15 × √10 = 78,3, dibulatkan 79. Target 40 × 10 + 79 = 479. Pesan 479 − 160 − 60 = 259 unit.'),
    c('truk-campur', 'Truk dengan dua jenis barang', 'sulit', 'Distribusi', 'Truk kuat 4.000 kg dengan ruang 20 m³. Sudah dimuati 120 dus keramik, masing-masing 25 kg dan 0,05 m³. Sisanya diisi bantal, masing-masing 5 kg dan 0,1 m³.', 'Berapa bantal paling banyak yang bisa ditambahkan?', Math.min((4000 - 3000) / 5, (20 - 6) / 0.1), 'bantal', 'Hitung sisa berat dan sisa ruang setelah keramik.', 'Keramik memakai 3.000 kg dan 6 m³. Sisa berat 1.000 ÷ 5 = 200, sisa ruang 14 ÷ 0,1 = 140. Muat 140 bantal.'),
    c('ongkos-rute', 'Ongkos per dus sampai tujuan', 'sulit', 'Distribusi', 'Setiap truk berbiaya tetap Rp500.000 ditambah Rp6.000 per km. Kapasitasnya 120 dus. Kamu mengirim 300 dus ke kota berjarak 100 km, dan truk pulang kosong.', 'Berapa ongkos per dus?', (Math.ceil(300 / 120) * (500000 + 200 * 6000)) / 300, 'rupiah', 'Bulatkan jumlah truk, dan hitung jarak pulang pergi.', '300 ÷ 120 = 2,5, jadi 3 truk. Tiap truk 500.000 + 200 × 6.000 = Rp1.700.000. Total Rp5.100.000 ÷ 300 = Rp17.000 per dus.'),
    c('dua-pemasok', 'Apakah pemasok kedua sepadan?', 'sulit', 'Pembelian', 'Peluang satu pemasok berhenti 4% per tahun, dan bila pasokan terputus kerugiannya Rp300 juta. Dengan dua pemasok yang gangguannya tidak saling terkait, pasokan terputus hanya bila keduanya berhenti, tetapi biaya pembelian naik Rp8 juta setahun.', 'Berapa rupiah keuntungan bersih per tahun dari memakai dua pemasok?', Math.round(0.04 * 300e6 - (0.04 * 0.04 * 300e6 + 8e6)), 'rupiah', 'Peluang keduanya berhenti adalah 4% × 4%.', 'Satu pemasok: 4% × 300 juta = Rp12.000.000. Dua pemasok: 0,16% × 300 juta + 8 juta = Rp8.480.000. Selisihnya Rp3.520.000.'),
    c('skor-tipis', 'Selisih tipis dua pemasok', 'sulit', 'Pembelian', 'Bobot harga 50%, mutu 30%, waktu 20%. Nilai pemasok A: 90, 70, 80. Nilai pemasok B: 75, 90, 90. Lalu pimpinan mengubah bobot menjadi harga 60%, mutu 20%, waktu 20%.', 'Dengan bobot baru, berapa poin selisih A dan B?', (90 * 0.6 + 70 * 0.2 + 80 * 0.2) - (75 * 0.6 + 90 * 0.2 + 90 * 0.2), 'poin', 'Pakai bobot yang baru untuk keduanya.', 'A: 54 + 14 + 16 = 84. B: 45 + 18 + 18 = 81. Selisih 3 poin untuk A, padahal dengan bobot lama B unggul 82,5 lawan 82.'),
    c('produksi-rata', 'Biaya memproduksi rata', 'sulit', 'Produksi', 'Permintaan tiga bulan: 800, 1.200, 1.600 unit. Produksi dibuat sama setiap bulan, stok awal nol. Biaya simpan Rp2.500 per unit untuk stok di akhir setiap bulan.', 'Berapa total biaya simpannya?', (400 + 400 + 0) * 2500, 'rupiah', 'Catat stok akhir tiap bulan.', 'Produksi 3.600 ÷ 3 = 1.200 per bulan. Stok akhir 400, 400, 0. Jumlahnya 800 × Rp2.500 = Rp2.000.000.'),
    c('tukar-rak', 'Menukar isi tiga rak', 'sulit', 'Gudang', 'Jarak rak ke pintu 10, 30, dan 50 meter. Sekarang isinya berturut-turut lilin (5 kali sehari), tisu (25 kali), dan beras (60 kali).', 'Berapa meter jalan pulang pergi yang dihemat per hari dengan susunan terbaik?', 2 * ((5 * 10 + 25 * 30 + 60 * 50) - (60 * 10 + 25 * 30 + 5 * 50)), 'meter', 'Barang paling sering diambil ke rak terdekat.', 'Sekarang 2 × (50 + 750 + 3.000) = 7.600 m. Terbaik, beras di depan dan lilin di belakang: 2 × (600 + 750 + 250) = 3.200 m. Hemat 4.400 meter.'),
    c('antar-ulang', 'Biaya antaran yang gagal', 'sulit', 'Distribusi', 'Ada 400 paket. Keberhasilan antaran pertama 88% dan semua yang gagal berhasil di antaran kedua. Ongkos Rp9.000 per antaran. Perusahaan berencana menaikkan keberhasilan menjadi 95%.', 'Berapa rupiah yang dihemat untuk 400 paket itu?', Math.round(400 * (0.12 - 0.05) * 9000), 'rupiah', 'Bandingkan jumlah antaran ulangnya.', 'Antaran ulang turun dari 400 × 12% = 48 menjadi 400 × 5% = 20. Berkurang 28 antaran × Rp9.000 = Rp252.000.'),
  ];

  global.SELARAS_SCM = { strategi, berkala, smoothing, kas, courses: [gudang, pembelian, perencanaan, distribusi], projects, challenges };
})(typeof window !== 'undefined' ? window : globalThis);
