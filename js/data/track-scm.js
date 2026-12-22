/*
 * Jalur Selaras Supply Chain Management: tiga kursus pertama dan perangkai jalurnya.
 * Kursus lain, proyek tambahan, dan tantangan ada di scm-lessons.js.
 * Setiap soal hitungan punya penjelasan langkah; tes otomatis memeriksa
 * jawaban hitungan di tests/tracks.test.js.
 */
(function (global) {
  'use strict';

  const X = global.SELARAS_SCM;
  const p = (q, options, answer, explain) => ({ q, options, answer, explain });
  const h = (q, ans, unit, hint, explain) => ({ q, ans, unit, hint, explain });

  const courses = [
    {
      id: 'scm-dasar',
      cover: 'hulu → hilir',
      title: 'Dasar Supply Chain',
      desc: 'Apa itu rantai pasok, siapa saja pelakunya, dan masalah klasik yang membuat stok kadang menumpuk, kadang kosong.',
      level: 'pemula',
      free: true,
      chapters: [
        {
          title: 'Mengenal rantai pasok',
          lessons: [
            {
              id: 'apa-itu',
              title: 'Apa itu supply chain',
              viz: 'alur',
              body: `<aside class="lx-box lx-box--ibarat"><strong>Ibaratnya</strong><p>Bayangkan segelas es kopi. Biji kopinya dari petani, gelasnya dari pabrik plastik, lalu semuanya bertemu di kedai sebelum sampai ke tanganmu. Seluruh perjalanan itu adalah rantai pasok.</p></aside>
<p><strong>Supply chain</strong> (rantai pasok) adalah semua pihak yang membawa produk dari bahan mentah sampai ke tangan pembeli: pemasok, pabrik, gudang, distributor, toko, dan konsumen.</p>
<p>Di dalamnya ada tiga aliran yang berjalan bersamaan:</p>
<ul><li><strong>Barang</strong>: bahan baku dan produk jadi, umumnya bergerak dari pemasok ke konsumen.</li><li><strong>Informasi</strong>: pesanan, ramalan permintaan, status pengiriman, bergerak dua arah.</li><li><strong>Uang</strong>: pembayaran, umumnya bergerak dari konsumen ke arah pemasok.</li></ul>
<p><strong>Supply Chain Management</strong> (SCM) berarti mengatur ketiga aliran itu supaya barang ada saat dibutuhkan dan biayanya tetap wajar.</p>`,
              tasks: [
                { q: 'Aliran apa yang umumnya bergerak dari konsumen ke arah pemasok?', options: ['Barang jadi', 'Uang pembayaran', 'Bahan baku', 'Kemasan produk'], answer: 1, explain: 'Barang mengalir ke hilir menuju konsumen, sedangkan uang mengalir sebaliknya sebagai pembayaran.' },
                { q: 'Ramalan permintaan yang dikirim toko ke pabrik termasuk aliran…', options: ['Barang', 'Uang', 'Informasi', 'Bukan bagian rantai pasok'], answer: 2, explain: 'Ramalan, pesanan, dan status pengiriman adalah informasi. Aliran ini berjalan dua arah.' },
              ],
            },
            {
              id: 'hulu-hilir',
              title: 'Hulu, hilir, dan pelakunya',
              viz: { type: 'alur', f: 'info', n: 4, ask: 'Siapa memberi kabar ke siapa?' },
              body: `<aside class="lx-box lx-box--ibarat"><strong>Ibaratnya</strong><p>Seperti sungai: mata air ada di hulu, muara ada di hilir. Barang juga begitu, mengalir dari sumber bahan sampai ke pembeli.</p></aside>
<p>Rantai pasok sering digambarkan seperti sungai. <strong>Hulu</strong> (upstream) adalah sisi yang dekat dengan sumber bahan: petani, penambang, pemasok bahan baku. <strong>Hilir</strong> (downstream) adalah sisi yang dekat dengan konsumen: distributor, ritel, toko online.</p>
<p>Hulu dan hilir dilihat dari posisi perusahaan yang sedang dibahas. Bagi pabrik kopi bubuk, petani kopi ada di hulu dan minimarket ada di hilir.</p>
<p>Pelaku pendukung juga penting walau tidak memiliki barangnya: perusahaan logistik (3PL), gudang sewaan, bank, dan penyedia sistem informasi.</p>`,
              tasks: [
                { q: 'Bagi sebuah pabrik roti, pemasok tepung berada di posisi…', options: ['Hilir', 'Hulu', 'Konsumen akhir', 'Distributor'], answer: 1, explain: 'Tepung adalah bahan baku, jadi pemasoknya berada di sisi sumber (hulu) dari pabrik roti.' },
                { q: 'Perusahaan ekspedisi yang mengantar barang dari gudang ke toko disebut…', options: ['Pemasok bahan baku', 'Penyedia logistik pihak ketiga (3PL)', 'Konsumen akhir', 'Produsen'], answer: 1, explain: '3PL (third-party logistics) menjalankan pengiriman atau pergudangan untuk perusahaan lain tanpa memiliki barangnya.' },
              ],
            },
          ],
        },
        {
          title: 'Masalah klasik',
          lessons: [
            {
              id: 'lead-time',
              title: 'Lead time',
              viz: { type: 'stok', n: false, r: 100, ask: 'Apa yang terjadi bila lead time memanjang?' },
              body: `<aside class="lx-box lx-box--ibarat"><strong>Ibaratnya</strong><p>Kamu pesan paket hari ini dan tiba tiga hari lagi. Tiga hari menunggu itulah lead time.</p></aside>
<p><strong>Lead time</strong> adalah lama menunggu, dari pesanan dibuat sampai barang diterima dan siap dipakai. Pesan hari Senin, barang tiba hari Kamis: lead time-nya 3 hari.</p>
<p>Lead time menentukan berapa stok yang harus tersedia selama menunggu kiriman. Makin panjang dan makin tidak pasti lead time, makin besar stok cadangan yang dibutuhkan. Karena itu perusahaan mencatat bukan hanya rata-rata lead time, tetapi juga seberapa besar variasinya.</p>`,
              tasks: [
                { q: 'Toko memesan barang tanggal 3 dan barang diterima tanggal 10 di bulan yang sama. Berapa lead time-nya?', options: ['3 hari', '7 hari', '10 hari', '13 hari'], answer: 1, explain: '10 − 3 = 7 hari.' },
                { q: 'Pemasok A selalu mengirim tepat 5 hari. Pemasok B kadang 2 hari, kadang 8 hari (rata-rata juga 5). Mana yang membutuhkan stok cadangan lebih besar?', options: ['Pemasok A', 'Pemasok B', 'Sama besar karena rata-ratanya sama', 'Tidak perlu stok cadangan sama sekali'], answer: 1, explain: 'Rata-ratanya sama, tetapi lead time B lebih bervariasi. Ketidakpastian itulah yang harus ditutup dengan stok cadangan.' },
                h('Pesanan dibuat hari ke-2. Pemasok butuh 1 hari menyiapkan, 4 hari perjalanan, dan gudang butuh 1 hari memeriksa sebelum barang siap dipakai. Berapa hari lead time-nya?', 1 + 4 + 1, 'hari', 'Hitung sampai barang siap dipakai, bukan sampai truk tiba.', '1 + 4 + 1 = 6 hari.'),
              ],
            },
            {
              id: 'bullwhip',
              title: 'Bullwhip effect',
              viz: 'bullwhip',
              body: `<aside class="lx-box lx-box--ibarat"><strong>Ibaratnya</strong><p>Cambuk yang digoyang pelan di gagangnya bergerak liar di ujungnya. Perubahan kecil di toko juga bisa terasa sangat besar di pabrik.</p></aside>
<p><strong>Bullwhip effect</strong> adalah gejala ketika naik-turun pesanan makin besar saat bergerak ke hulu. Penjualan di toko hanya naik sedikit, tetapi pesanan toko ke distributor naik lebih tinggi, dan pesanan distributor ke pabrik naik lebih tinggi lagi.</p>
<p>Penyebab umumnya:</p>
<ul><li>Tiap pihak membuat ramalan sendiri dari pesanan pihak di bawahnya, bukan dari penjualan nyata.</li><li>Pemesanan dalam jumlah besar sekaligus (batching) supaya ongkos kirim hemat.</li><li>Promo dan diskon yang membuat pembeli menimbun.</li><li>Saat barang langka, pembeli memesan lebih banyak dari kebutuhan karena takut dijatah.</li></ul>
<p>Cara meredamnya: berbagi data penjualan nyata ke seluruh rantai, memesan lebih sering dalam jumlah kecil, dan harga yang stabil.</p>`,
              tasks: [
                { q: 'Penjualan toko naik 5%, tetapi pesanan pabrik ke pemasok bahan baku naik 40%. Gejala ini disebut…', options: ['Economies of scale', 'Bullwhip effect', 'Just-in-time', 'Safety stock'], answer: 1, explain: 'Fluktuasi pesanan yang membesar ke arah hulu adalah ciri bullwhip effect.' },
                { q: 'Langkah mana yang paling membantu meredam bullwhip effect?', options: ['Setiap pihak meramal sendiri dari pesanan yang diterima', 'Promo diskon besar setiap akhir bulan', 'Membagikan data penjualan nyata ke pemasok dan distributor', 'Memesan sekali setahun dalam jumlah besar'], answer: 2, explain: 'Data penjualan nyata membuat semua pihak meramal dari permintaan yang sama, sehingga distorsinya berkurang.' },
                h('Penjualan toko naik dari 100 menjadi 110 unit, sedangkan pesanan ke pabrik naik dari 100 menjadi 180. Berapa kali lipat kenaikan di pabrik dibanding di toko?', (180 - 100) / (110 - 100), 'kali', 'Bandingkan besar kenaikannya, bukan jumlah akhirnya.', 'Kenaikan pabrik 80, kenaikan toko 10. 80 ÷ 10 = 8 kali lipat.'),
              ],
            },
            {
              id: 'push-pull',
              title: 'Push dan pull',
              body: `<aside class="lx-box lx-box--ibarat"><strong>Ibaratnya</strong><p>Warung nasi padang memasak dulu, baru pembeli datang. Tukang nasi goreng baru memasak setelah kamu pesan. Yang pertama push, yang kedua pull.</p></aside>
<p>Ada dua cara dasar menggerakkan produksi:</p>
<ul><li><strong>Push</strong> (make-to-stock): produksi berdasarkan ramalan, barang disimpan dulu lalu dijual. Cocok untuk barang yang permintaannya stabil, misalnya air mineral atau sabun.</li><li><strong>Pull</strong> (make-to-order): produksi dimulai setelah ada pesanan. Cocok untuk barang yang dipesan khusus atau mahal disimpan, misalnya kue ulang tahun atau furnitur custom.</li></ul>
<p>Banyak perusahaan memakai gabungan: komponen disiapkan dengan push, perakitan akhir dengan pull.</p>`,
              tasks: [
                { q: 'Toko kue yang baru membuat kue setelah pelanggan memesan dan membayar uang muka menerapkan sistem…', options: ['Push', 'Pull', 'Bullwhip', 'Cross-docking'], answer: 1, explain: 'Produksi dimulai karena ada pesanan, jadi itu pull (make-to-order).' },
                p('Kedai kopi merebus sirup dan menggiling biji sejak pagi, lalu meracik minuman setelah ada pesanan. Sistemnya…', ['Murni push', 'Murni pull', 'Gabungan: persiapan push, peracikan pull', 'Bullwhip'], 2, 'Bahan disiapkan berdasarkan perkiraan (push), minuman jadinya dibuat sesuai pesanan (pull).'),
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'scm-persediaan',
      cover: 'EOQ · ROP · SS',
      title: 'Manajemen Persediaan',
      desc: 'Menghitung berapa banyak harus memesan (EOQ), kapan memesan (reorder point), stok pengaman, dan barang mana yang perlu diawasi ketat.',
      level: 'menengah',
      free: false,
      freeLessons: ['biaya'], // contoh gratis dari materi berbayar
      chapters: [
        {
          title: 'Berapa banyak memesan',
          lessons: [
            {
              id: 'biaya',
              title: 'Biaya persediaan',
              viz: { type: 'eoq', q: 200, ask: 'Lihat dua biaya yang tarik-menarik' },
              body: `<aside class="lx-box lx-box--ibarat"><strong>Ibaratnya</strong><p>Belanja sabun sebulan sekali hemat ongkos jalan, tetapi lemari jadi penuh. Belanja tiap hari membuat lemari lega, tetapi kamu capek bolak-balik. Gudang menghadapi pilihan yang sama.</p></aside>
<p>Menyimpan stok tidak gratis. Ada tiga kelompok biaya yang saling tarik-menarik:</p>
<ul><li><strong>Biaya pesan</strong> (ordering cost, S): biaya tiap kali memesan, misalnya ongkos kirim, administrasi, pemeriksaan barang. Makin sering pesan, makin besar totalnya.</li><li><strong>Biaya simpan</strong> (holding cost, H): biaya menyimpan satu unit selama setahun, misalnya sewa gudang, asuransi, barang rusak, dan modal yang tertahan. Sering dinyatakan sebagai persentase harga barang per tahun.</li><li><strong>Biaya kehabisan stok</strong>: penjualan hilang dan pelanggan kecewa.</li></ul>
<p>Pesan dalam jumlah besar menekan biaya pesan, tetapi menaikkan biaya simpan. Tugas manajer persediaan adalah mencari titik seimbangnya.</p>`,
              tasks: [
                { q: 'Harga barang Rp50.000 per unit, biaya simpan 20% dari harga per tahun. Berapa biaya simpan per unit per tahun (H)?', options: ['Rp1.000', 'Rp5.000', 'Rp10.000', 'Rp20.000'], answer: 2, explain: '20% × Rp50.000 = Rp10.000 per unit per tahun.' },
                { q: 'Jika perusahaan memesan lebih sering dalam jumlah lebih kecil, yang terjadi adalah…', options: ['Biaya pesan turun, biaya simpan naik', 'Biaya pesan naik, biaya simpan turun', 'Keduanya naik', 'Keduanya turun'], answer: 1, explain: 'Lebih sering memesan berarti biaya pesan per tahun naik, tetapi stok rata-rata di gudang lebih sedikit sehingga biaya simpan turun.' },
                h('Sekali pesan 400 unit, biaya simpan Rp2.500 per unit per tahun. Berapa biaya simpan setahun?', (400 / 2) * 2500, 'rupiah', 'Rata-rata stok adalah setengah jumlah pesan.', 'Rata-rata stok 400 ÷ 2 = 200 unit. 200 × Rp2.500 = Rp500.000.'),
              ],
            },
            {
              id: 'eoq',
              title: 'EOQ: jumlah pesan ekonomis',
              viz: 'eoq',
              body: `<aside class="lx-box lx-box--ibarat"><strong>Ibaratnya</strong><p>Kalau tadi pilihannya antara lemari penuh dan capek bolak-balik, EOQ adalah jumlah belanja yang paling hemat di antara keduanya.</p></aside>
<p><strong>Economic Order Quantity</strong> (EOQ) adalah jumlah pesan yang membuat total biaya pesan dan biaya simpan per tahun paling kecil.</p>
<pre><code>EOQ = √( 2 × D × S / H )</code></pre>
<p>D = permintaan per tahun (unit), S = biaya per sekali pesan, H = biaya simpan per unit per tahun.</p>
<p><strong>Contoh.</strong> D = 10.000 unit, S = Rp200.000, H = Rp4.000. EOQ = √(2 × 10.000 × 200.000 / 4.000) = √1.000.000 = <strong>1.000 unit</strong>. Artinya pesan 10.000 / 1.000 = 10 kali setahun.</p>
<p>Pada EOQ, biaya pesan setahun (10 × Rp200.000 = Rp2.000.000) sama dengan biaya simpan setahun (stok rata-rata 1.000 / 2 = 500 unit × Rp4.000 = Rp2.000.000). Kesamaan ini adalah ciri titik EOQ.</p>
<p>Rumus ini menganggap permintaan stabil dan harga tetap. Kenyataannya jarang serapi itu, jadi pakai hasilnya sebagai patokan, lalu sesuaikan dengan isi per dus atau pembelian minimum pemasok.</p>`,
              tasks: [
                { q: 'D = 3.600 unit per tahun, S = Rp50.000 per pesan, H = Rp1.000 per unit per tahun. Berapa EOQ?', options: ['360 unit', '424 unit', '600 unit', '849 unit'], answer: 2, explain: '2 × 3.600 × 50.000 / 1.000 = 360.000. √360.000 = 600 unit.' },
                { q: 'Dengan EOQ 600 unit dan permintaan 3.600 unit per tahun, berapa kali perusahaan memesan dalam setahun?', options: ['4 kali', '6 kali', '8 kali', '12 kali'], answer: 1, explain: '3.600 / 600 = 6 kali pesan per tahun.' },
                h('D = 5.000 unit, S = Rp80.000, H = Rp2.000. Berapa EOQ?', Math.sqrt((2 * 5000 * 80000) / 2000), 'unit', 'Hitung 2 × D × S ÷ H dulu, baru akarnya.', '2 × 5.000 × 80.000 ÷ 2.000 = 400.000. √400.000 = 632,46, jadi sekitar 632 unit.'),
              ],
            },
          ],
        },
        {
          title: 'Kapan memesan',
          lessons: [
            {
              id: 'rop',
              title: 'Reorder point',
              viz: 'stok',
              body: `<aside class="lx-box lx-box--ibarat"><strong>Ibaratnya</strong><p>Kamu membeli galon baru saat air tinggal sedikit, bukan saat sudah habis. Batas "tinggal sedikit" itu adalah reorder point.</p></aside>
<p><strong>Reorder point</strong> (ROP) adalah tingkat stok yang menjadi tanda untuk memesan lagi. Saat stok turun sampai angka itu, pesanan dibuat, dan stok yang tersisa harus cukup sampai kiriman datang.</p>
<pre><code>ROP = d × L + SS</code></pre>
<p>d = pemakaian rata-rata per hari, L = lead time (hari), SS = safety stock (stok pengaman).</p>
<p><strong>Contoh.</strong> Pemakaian 40 unit per hari, lead time 5 hari, tanpa stok pengaman: ROP = 40 × 5 = <strong>200 unit</strong>.</p>`,
              tasks: [
                { q: 'Pemakaian 25 unit per hari, lead time 4 hari, safety stock 30 unit. Berapa reorder point?', options: ['100 unit', '109 unit', '130 unit', '155 unit'], answer: 2, explain: '25 × 4 + 30 = 100 + 30 = 130 unit.' },
                { q: 'Lead time pemasok memanjang dari 4 menjadi 6 hari, pemakaian harian tetap. Reorder point sebaiknya…', options: ['Turun', 'Naik', 'Tetap', 'Dihapus'], answer: 1, explain: 'Masa tunggu lebih lama berarti lebih banyak barang terpakai sebelum kiriman tiba, jadi d × L membesar.' },
                h('Toko menjual 18 galon per hari. Lead time 3 hari dan stok pengaman 10 galon. Berapa titik pesan ulangnya?', 18 * 3 + 10, 'galon', 'd × L + SS.', '18 × 3 + 10 = 54 + 10 = 64 galon.'),
              ],
            },
            {
              id: 'safety-stock',
              title: 'Safety stock',
              viz: 'aman',
              body: `<aside class="lx-box lx-box--ibarat"><strong>Ibaratnya</strong><p>Seperti payung di tas. Sering tidak terpakai, tetapi menolong saat hujan turun tiba-tiba.</p></aside>
<p>Permintaan harian tidak selalu sama. <strong>Safety stock</strong> adalah stok tambahan untuk menahan lonjakan permintaan selama lead time. Bila lead time dianggap tetap, rumus yang umum dipakai:</p>
<pre><code>SS = Z × σd × √L</code></pre>
<p>σd (dibaca sigma d) = simpangan baku permintaan harian, yaitu seberapa jauh permintaan naik turun dari rata-ratanya, L = lead time (hari), Z = angka dari tabel sesuai target tingkat layanan, yaitu peluang stok tidak habis selama menunggu. Untuk tingkat layanan 95%, Z ≈ 1,65; untuk 99%, Z ≈ 2,33.</p>
<p><strong>Contoh.</strong> σd = 10 unit, L = 9 hari, Z = 1,65. SS = 1,65 × 10 × √9 = 1,65 × 10 × 3 = 49,5, dibulatkan ke atas menjadi <strong>50 unit</strong>. Stok dibulatkan ke atas supaya perlindungannya tidak kurang.</p>`,
              tasks: [
                { q: 'σd = 8 unit per hari, lead time 4 hari, Z = 1,65. Berapa safety stock (dibulatkan ke atas)?', options: ['13 unit', '27 unit', '33 unit', '53 unit'], answer: 1, explain: '√4 = 2. 1,65 × 8 × 2 = 26,4, dibulatkan ke atas menjadi 27 unit.' },
                { q: 'Perusahaan menaikkan target tingkat layanan dari 95% ke 99%. Safety stock akan…', options: ['Turun', 'Naik', 'Tetap', 'Menjadi nol'], answer: 1, explain: 'Z naik dari sekitar 1,65 ke 2,33, sehingga safety stock ikut naik.' },
                h('σd = 15 unit, lead time 16 hari, Z = 1,65. Berapa safety stock?', 1.65 * 15 * 4, 'unit', 'Akar dari 16 adalah 4.', '1,65 × 15 × √16 = 1,65 × 15 × 4 = 99 unit.'),
              ],
            },
          ],
        },
        {
          title: 'Prioritas pengawasan',
          lessons: [
            {
              id: 'abc',
              title: 'Analisis ABC',
              viz: 'abc',
              body: `<aside class="lx-box lx-box--ibarat"><strong>Ibaratnya</strong><p>Kamu menyimpan perhiasan di laci terkunci, tetapi membiarkan sendok di rak terbuka. Barang gudang juga dijaga sesuai nilainya.</p></aside>
<p>Tidak semua barang perlu diawasi seketat yang lain. <strong>Analisis ABC</strong> mengurutkan barang berdasarkan nilai pemakaian setahun (jumlah × harga), lalu membaginya menjadi tiga kelas. Batas yang sering dipakai:</p>
<ul><li><strong>A</strong>: sampai ±80% nilai kumulatif. Biasanya sedikit jenis barang. Diawasi ketat, dihitung sering.</li><li><strong>B</strong>: berikutnya sampai ±95%.</li><li><strong>C</strong>: sisanya. Banyak jenis, nilainya kecil. Cukup diawasi longgar.</li></ul>
<p><strong>Contoh.</strong> Nilai pemakaian lima barang (juta Rp): P1 50, P2 28, P3 10, P4 7, P5 5. Totalnya 100. Kumulatifnya 50%, 78%, 88%, 95%, 100%. Jadi P1 dan P2 kelas A, P3 dan P4 kelas B, P5 kelas C.</p>`,
              tasks: [
                { q: 'Pada contoh di atas, berapa persen jenis barang yang masuk kelas A, dan berapa persen nilai yang diwakilinya?', options: ['20% jenis, 50% nilai', '40% jenis, 78% nilai', '60% jenis, 88% nilai', '80% jenis, 95% nilai'], answer: 1, explain: 'Kelas A berisi 2 dari 5 jenis (40%), dengan nilai kumulatif 50 + 28 = 78%.' },
                { q: 'Barang kelas C sebaiknya…', options: ['Dihitung setiap hari', 'Diawasi lebih longgar dengan aturan sederhana', 'Tidak pernah dipesan lagi', 'Disimpan paling depan di gudang'], answer: 1, explain: 'Nilainya kecil, jadi pengawasan ketat tidak sebanding dengan biayanya.' },
                h('Barang X terpakai 240 unit setahun dengan harga Rp75.000. Total nilai semua barang Rp120.000.000. Berapa persen porsi barang X?', (240 * 75000) / 120000000 * 100, '%', 'Nilai pemakaian = jumlah × harga.', '240 × Rp75.000 = Rp18.000.000. Dibagi Rp120.000.000 = 15%.'),
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'scm-kinerja',
      cover: 'OTIF · MAD · turnover',
      title: 'Peramalan dan KPI Rantai Pasok',
      desc: 'Meramal permintaan dengan moving average, mengukur kesalahannya, dan membaca KPI seperti OTIF, fill rate, dan perputaran persediaan.',
      level: 'lanjutan',
      free: false,
      chapters: [
        {
          title: 'Meramal permintaan',
          lessons: [
            {
              id: 'moving-average',
              title: 'Moving average',
              viz: 'ramalan',
              body: `<aside class="lx-box lx-box--ibarat"><strong>Ibaratnya</strong><p>Mau menebak uang jajan bulan depan? Cara paling mudah: lihat rata-rata tiga bulan terakhir.</p></aside>
<p><strong>Moving average</strong> (rata-rata bergerak) meramal periode berikutnya dari rata-rata n periode terakhir. Setiap periode baru masuk, data terlama dibuang.</p>
<p><strong>Contoh 3 bulan.</strong> Penjualan Januari 120, Februari 135, Maret 150. Ramalan April = (120 + 135 + 150) / 3 = <strong>135</strong>.</p>
<p>Kelemahannya: bila tren terus naik, ramalan selalu tertinggal di bawah nilai sebenarnya. Contoh di atas naik 15 per bulan, tetapi ramalan April hanya 135. n yang kecil lebih cepat mengikuti perubahan; n yang besar lebih halus tetapi lebih lambat.</p>`,
              tasks: [
                { q: 'Penjualan April 160, Mei 170, Juni 180. Berapa ramalan Juli dengan moving average 3 bulan?', options: ['165', '170', '180', '190'], answer: 1, explain: '(160 + 170 + 180) / 3 = 510 / 3 = 170.' },
                { q: 'Penjualan naik terus setiap bulan. Ramalan moving average cenderung…', options: ['Tepat sama dengan aktual', 'Lebih tinggi dari aktual', 'Lebih rendah dari aktual', 'Acak'], answer: 2, explain: 'Rata-rata memasukkan data lama yang lebih kecil, jadi ramalannya tertinggal di bawah nilai aktual yang terus naik.' },
                h('Penjualan lima minggu: 40, 46, 43, 52, 49. Berapa ramalan minggu keenam dengan moving average 3 minggu?', (43 + 52 + 49) / 3, 'unit', 'Pakai tiga minggu terakhir saja.', '(43 + 52 + 49) ÷ 3 = 144 ÷ 3 = 48 unit.'),
              ],
            },
            {
              id: 'mad',
              title: 'Mengukur kesalahan ramalan',
              viz: { type: 'ramalan', p: 'musim', ask: 'Kapan ramalannya paling meleset?' },
              body: `<aside class="lx-box lx-box--ibarat"><strong>Ibaratnya</strong><p>Kamu menebak perjalanan 30 menit, ternyata 40 menit. Melesetnya 10 menit. MAD adalah rata-rata meleset dari banyak tebakan.</p></aside>
<p>Ramalan tidak pernah tepat, jadi kesalahannya perlu diukur. Dua ukuran yang umum:</p>
<ul><li><strong>MAD</strong> (Mean Absolute Deviation): rata-rata dari |aktual − ramalan|. Satuannya sama dengan data, misalnya unit.</li><li><strong>MAPE</strong> (Mean Absolute Percentage Error): rata-rata dari |aktual − ramalan| / aktual, dinyatakan dalam persen. Berguna untuk membandingkan produk dengan skala berbeda, tetapi tidak bisa dipakai bila ada nilai aktual nol.</li></ul>
<p>Tanda | | berarti nilai mutlak: minusnya dibuang. Tanpa itu, meleset +10 dan −10 akan saling menghapus seolah ramalannya tepat.</p>`,
              tasks: [
                { q: 'Aktual tiga bulan: 100, 120, 110. Ramalan: 90, 125, 110. Berapa MAD-nya?', options: ['3,3', '5', '10', '15'], answer: 1, explain: 'Selisih mutlak: |100−90| = 10, |120−125| = 5, |110−110| = 0. Rata-rata (10 + 5 + 0) / 3 = 5.' },
                { q: 'Aktual 200, ramalan 180. Berapa persentase kesalahan absolutnya?', options: ['9%', '10%', '11%', '20%'], answer: 1, explain: '|200 − 180| / 200 = 20 / 200 = 10%.' },
                h('Aktual 80, 100, 125. Ramalan 88, 95, 120. Berapa MAD-nya?', (8 + 5 + 5) / 3, 'unit', 'Semua selisih dihitung positif.', 'Selisih mutlak 8, 5, 5. (8 + 5 + 5) ÷ 3 = 6 unit.'),
              ],
            },
          ],
        },
        {
          title: 'KPI rantai pasok',
          lessons: [
            {
              id: 'otif',
              title: 'OTIF dan fill rate',
              viz: 'otif',
              body: `<aside class="lx-box lx-box--ibarat"><strong>Ibaratnya</strong><p>Pesanan makan siangmu datang tepat waktu, tetapi minumnya tertinggal. Kamu tetap kecewa. OTIF hanya menghitung pesanan yang tepat waktu dan lengkap.</p></aside>
<p><strong>OTIF</strong> (On Time In Full) adalah persentase pesanan yang tiba tepat waktu <em>dan</em> lengkap sekaligus. Pesanan yang tepat waktu tetapi kurang satu barang dihitung gagal.</p>
<pre><code>OTIF = pesanan tepat waktu dan lengkap / total pesanan</code></pre>
<p><strong>Fill rate</strong> mengukur kelengkapan dari sisi unit: berapa persen unit yang dipesan berhasil dikirim.</p>
<pre><code>Fill rate = unit terkirim / unit dipesan</code></pre>
<p>Keduanya saling melengkapi: fill rate bisa tinggi (hampir semua unit terkirim), tetapi OTIF tetap rendah karena kekurangan kecil tersebar di banyak pesanan.</p>`,
              tasks: [
                { q: 'Dari 200 pesanan, 170 tiba tepat waktu, 160 lengkap, dan 150 tepat waktu sekaligus lengkap. Berapa OTIF-nya?', options: ['75%', '80%', '85%', '92,5%'], answer: 0, explain: 'Yang dihitung hanya pesanan yang memenuhi keduanya: 150 / 200 = 75%.' },
                { q: 'Pelanggan memesan 2.000 unit, gudang mengirim 1.900 unit. Berapa fill rate-nya?', options: ['90%', '95%', '97,5%', '105%'], answer: 1, explain: '1.900 / 2.000 = 95%.' },
                h('Dari 160 pesanan, 24 gagal karena telat, kurang, atau keduanya. Berapa persen OTIF-nya?', ((160 - 24) / 160) * 100, '%', 'Hitung pesanan yang benar-benar beres.', '(160 − 24) ÷ 160 = 136 ÷ 160 = 85%.'),
              ],
            },
            {
              id: 'perputaran',
              title: 'Perputaran persediaan',
              viz: 'putar',
              body: `<aside class="lx-box lx-box--ibarat"><strong>Ibaratnya</strong><p>Rak roti habis dan diisi lagi setiap hari, sedangkan rak panci mungkin baru kosong setelah berbulan-bulan. Roti berputar lebih cepat.</p></aside>
<p><strong>Inventory turnover</strong> (perputaran persediaan) menunjukkan berapa kali stok habis terjual dan diganti dalam setahun.</p>
<pre><code>Perputaran = HPP setahun / rata-rata persediaan
Rata-rata persediaan = (persediaan awal + persediaan akhir) / 2
Hari persediaan = 365 / perputaran</code></pre>
<p>HPP adalah harga pokok penjualan, yaitu nilai barang yang terjual dihitung dengan harga beli. Perputaran yang lebih tinggi berarti stok bergerak cepat dan modal tidak lama tertahan, asalkan tidak sampai sering kehabisan barang.</p>
<p><strong>Contoh.</strong> HPP Rp1,2 miliar, rata-rata persediaan Rp200 juta. Perputaran = 6 kali; hari persediaan = 365 / 6 ≈ 61 hari.</p>`,
              tasks: [
                { q: 'HPP setahun Rp900 juta. Persediaan awal tahun Rp140 juta, akhir tahun Rp160 juta. Berapa perputaran persediaannya?', options: ['5,6 kali', '6 kali', '6,4 kali', '7,5 kali'], answer: 1, explain: 'Rata-rata persediaan = (140 + 160) / 2 = 150 juta. 900 / 150 = 6 kali.' },
                { q: 'Perputaran persediaan 10 kali setahun. Berapa kira-kira hari persediaannya?', options: ['10 hari', '36,5 hari', '52 hari', '100 hari'], answer: 1, explain: '365 / 10 = 36,5 hari.' },
                h('HPP setahun Rp480 juta, rata-rata persediaan Rp60 juta. Berapa kali perputarannya?', 480 / 60, 'kali', 'HPP dibagi rata-rata persediaan.', '480 ÷ 60 = 8 kali setahun.'),
              ],
            },
          ],
        },
      ],
    },
  ];

  const projects = [
    {
      id: 'stok-toko-bangunan',
      title: 'Kebijakan Stok Semen Toko Bangunan',
      desc: 'Menentukan jumlah pesan, stok pengaman, dan titik pesan ulang untuk barang paling laku di sebuah toko bangunan.',
      level: 'menengah',
      free: false,
      after: 'scm-persediaan',
      intro: `<p>Toko Bangunan Makmur menjual semen. Data setahun terakhir:</p>
<ul><li>Permintaan 7.200 sak per tahun, toko buka 360 hari per tahun.</li><li>Biaya sekali pesan Rp125.000.</li><li>Biaya simpan Rp5.000 per sak per tahun.</li><li>Lead time pemasok 4 hari. Simpangan baku permintaan harian 5 sak.</li><li>Target tingkat layanan 95% (Z = 1,65).</li></ul>`,
      tasks: [
        { q: '<strong>Blok 1.</strong> Berapa EOQ semen?', options: ['300 sak', '424 sak', '600 sak', '849 sak'], answer: 2, explain: '2 × 7.200 × 125.000 / 5.000 = 360.000. √360.000 = 600 sak.' },
        { q: '<strong>Blok 2.</strong> Dengan EOQ itu, berapa kali toko memesan dalam setahun?', options: ['6 kali', '10 kali', '12 kali', '24 kali'], answer: 2, explain: '7.200 / 600 = 12 kali.' },
        { q: '<strong>Blok 3.</strong> Berapa safety stock (dibulatkan ke atas)?', options: ['9 sak', '17 sak', '20 sak', '33 sak'], answer: 1, explain: '√4 = 2. 1,65 × 5 × 2 = 16,5, dibulatkan ke atas menjadi 17 sak.' },
        { q: '<strong>Blok 4.</strong> Berapa reorder point?', options: ['80 sak', '97 sak', '100 sak', '117 sak'], answer: 1, explain: 'Pemakaian harian 7.200 / 360 = 20 sak. ROP = 20 × 4 + 17 = 97 sak.' },
      ],
    },
    {
      id: 'rapor-pemasok',
      title: 'Rapor Kinerja Dua Pemasok',
      desc: 'Membandingkan dua pemasok dengan OTIF, fill rate, dan lead time sebelum kontrak diperpanjang.',
      level: 'lanjutan',
      free: false,
      after: 'scm-kinerja',
      intro: `<p>Bagian pembelian harus memilih satu pemasok kemasan untuk tahun depan. Catatan enam bulan terakhir:</p>
<ul><li><strong>Pemasok A</strong>: 120 pesanan, 102 di antaranya tepat waktu dan lengkap. Total 10.000 unit dipesan, 9.500 unit terkirim. Lima pengiriman terakhir: 5, 6, 4, 5, 5 hari.</li><li><strong>Pemasok B</strong>: 80 pesanan, 72 di antaranya tepat waktu dan lengkap. Total 6.000 unit dipesan, 5.880 unit terkirim. Lima pengiriman terakhir: 3, 9, 4, 8, 6 hari.</li></ul>`,
      tasks: [
        { q: '<strong>Blok 1.</strong> Berapa OTIF pemasok A dan B?', options: ['A 85%, B 90%', 'A 90%, B 85%', 'A 95%, B 98%', 'A 85%, B 98%'], answer: 0, explain: 'A: 102 / 120 = 85%. B: 72 / 80 = 90%.' },
        { q: '<strong>Blok 2.</strong> Berapa fill rate pemasok A dan B?', options: ['A 90%, B 95%', 'A 95%, B 98%', 'A 98%, B 95%', 'A 85%, B 90%'], answer: 1, explain: 'A: 9.500 / 10.000 = 95%. B: 5.880 / 6.000 = 98%.' },
        { q: '<strong>Blok 3.</strong> Berapa rata-rata lead time lima pengiriman terakhir?', options: ['A 5 hari, B 5 hari', 'A 5 hari, B 6 hari', 'A 6 hari, B 5 hari', 'A 4 hari, B 6 hari'], answer: 1, explain: 'A: (5+6+4+5+5) / 5 = 25 / 5 = 5 hari. B: (3+9+4+8+6) / 5 = 30 / 5 = 6 hari.' },
        { q: '<strong>Blok 4.</strong> B unggul di OTIF dan fill rate. Risiko apa yang paling perlu dicatat sebelum memilih B?', options: ['Harga kemasan B pasti lebih mahal', 'Lead time B lebih panjang dan jauh lebih bervariasi (3–9 hari), jadi butuh safety stock lebih besar', 'Jumlah pesanan B terlalu banyak', 'Tidak ada risiko sama sekali'], answer: 1, explain: 'Data harga tidak tersedia, jadi tidak bisa disimpulkan. Yang terlihat dari data: lead time B berkisar 3–9 hari, sehingga stok pengaman harus lebih besar bila memilih B.' },
      ],
    },
  ];

  // Sisipkan bab dan pelajaran tambahan, lalu susun urutan belajarnya.
  const [dasar, persediaan, kinerja] = courses;
  dasar.chapters.push(X.strategi);
  persediaan.chapters[1].lessons.push(X.berkala);
  kinerja.chapters[0].lessons.splice(1, 0, X.smoothing);
  kinerja.chapters[1].lessons.push(X.kas);
  const [gudang, pembelian, perencanaan, distribusi] = X.courses;

  (global.SELARAS_TRACKS = global.SELARAS_TRACKS || {}).scm = {
    id: 'scm',
    name: 'Supply Chain',
    title: 'Belajar Supply Chain Management',
    why: 'Bekal staf gudang, PPIC, dan purchasing: kapan dan berapa banyak memesan, stok pengaman, sampai KPI pemasok yang ditanya saat wawancara kerja.',
    lede: 'Dari stok toko sampai jadwal produksi dan ongkos kirim. Tiap pelajaran pendek, banyak yang punya simulator, dan semuanya ditutup soal dengan pembahasan.',
    kind: 'quiz',
    courses: [dasar, persediaan, gudang, pembelian, kinerja, perencanaan, distribusi],
    projects: [...projects, ...X.projects],
    challenges: X.challenges,
  };
})(typeof window !== 'undefined' ? window : globalThis);
