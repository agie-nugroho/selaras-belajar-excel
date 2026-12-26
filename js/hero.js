/*
 * Tiga jendela di beranda yang bisa langsung diutak-atik: harga di Excel, kota di SQL, penjualan dan lama kirim di stok.
 * Angkanya diteruskan ke panggung 3D (js/field.js), yang menyusun bentuk sesuai jendela yang sedang dipakai.
 * Isi jendela SQL diambil dari tabel pelanggan toko kopi di data/track-sql.js.
 */
(function (global) {
  'use strict';

  const PELANGGAN = [['Rina', 'Jakarta', '2024-01-05'], ['Dimas', 'Bandung', '2024-01-12'], ['Sari', 'Surabaya', '2024-02-03'], ['Bayu', 'Jakarta', '2024-02-20'],
    ['Wulan', 'Yogyakarta', '2024-03-01'], ['Agus', 'Bandung', '2024-03-15'], ['Maya', 'Jakarta', '2024-04-02'], ['Fajar', 'Medan', '2024-04-18']];
  const AMAN = 10; const HARI = 24;
  const angka = (n) => n.toLocaleString('id-ID');

  /** Stok 24 hari: berkurang `d` per hari, dipesan saat menyentuh batas, kiriman tiba `L` hari kemudian. */
  function simulate(d, L) {
    const rop = d * L + AMAN;
    let stock = rop + d * 3; let tiba = 0;
    const days = [];
    for (let t = 1; t <= HARI; t++) {
      if (tiba === t) { stock += d * 8; tiba = 0; }
      const low = stock <= rop;
      if (low && !tiba) tiba = t + L;
      days.push({ stock, low });
      stock -= d;
    }
    return { rop, days };
  }

  const win = (cls, pic, file, hint, body) => `<div class="ps-w ps-${cls}" data-p="${cls}"><div class="ps-m" aria-hidden="true">${pic}</div>
    <div class="ps-win"><div class="ps-bar"><i></i><i></i><i></i><span>${file}</span><em>${hint}</em></div>${body}</div></div>`;

  /** `pic(id)` mengembalikan maskot tiap jalur. */
  function html({ pic, scm }) {
    const kota = [...new Set(PELANGGAN.map((p) => p[1]))].sort();
    return `<div class="ps" role="group" aria-label="Contoh yang bisa dicoba">
      ${win('excel', pic('excel'), 'penjualan.xlsx', 'ganti harganya', `<div class="ps-fx" aria-hidden="true"><b>fx</b><code class="ps-type">=SUM(B2:B3)</code></div>
        <div class="ps-sheet"><b>Produk</b><b>Harga</b>
          <label for="ps-a">Kopi susu</label><input id="ps-a" inputmode="numeric" autocomplete="off" maxlength="11" value="18.000">
          <label for="ps-b">Teh tarik</label><input id="ps-b" inputmode="numeric" autocomplete="off" maxlength="11" value="15.000">
          <span>Total</span><output class="ps-hit" for="ps-a ps-b">33.000</output></div>`)}
      ${win('sql', pic('sql'), 'query.sql', 'ganti kotanya', `<div class="ps-code"><p><span class="k">SELECT</span> nama, bergabung</p><p><span class="k">FROM</span> pelanggan</p>
        <p><span class="k">WHERE</span> kota = <select aria-label="Kota pelanggan">${kota.map((k) => `<option value="${k}"${k === 'Jakarta' ? ' selected' : ''}>'${k}'</option>`).join('')}</select>;</p></div>
        <div class="ps-rows" role="status"></div>`)}
      ${scm ? win('scm', pic('scm'), 'stok-gudang', 'geser angkanya', `<p class="ps-kpi">Pesan lagi saat stok tinggal <output></output></p>
        <div class="ps-stock" aria-hidden="true"></div>
        <div class="ps-geser"><label><span>Terjual <b data-v="d"></b> per hari</span><input type="range" name="d" min="2" max="10" value="6"></label>
          <label><span>Kiriman tiba <b data-v="L"></b> hari</span><input type="range" name="L" min="1" max="7" value="4"></label></div>`) : ''}
    </div>`;
  }

  /** Memutar ulang animasi satu elemen setelah isinya berubah. */
  const replay = (el, cls) => { if (el.classList.contains(cls)) { el.classList.remove(cls); void el.offsetWidth; } el.classList.add(cls); };

  const JEDA = 6500; // lama tiap bentuk tampil sebelum berganti sendiri

  /** `hero` = section beranda. Mengembalikan fungsi pembersih untuk dipanggil saat pindah halaman. */
  function mount(hero) {
    const root = hero.querySelector('.ps'); const jendela = [...root.querySelectorAll('.ps-w')];
    const diam = () => document.documentElement.dataset.motion === 'reduce';
    const data = {}; let aktif = ''; let otomatis = true; let layar = null;
    const pilih = (id) => {
      aktif = id; hero.dataset.p = id;
      jendela.forEach((w) => w.classList.toggle('is-on', w.dataset.p === id));
      if (layar) layar.set(id, data[id]);
    };
    /** Angka di satu jendela berubah. Bentuknya ikut tampil hanya bila yang mengubah adalah pengunjung. */
    const isi = (id, angkaBaru, dariOrang) => { data[id] = angkaBaru; if (dariOrang) { otomatis = false; pilih(id); } };

    const harga = [...root.querySelectorAll('.ps-sheet input')]; const total = root.querySelector('.ps-hit');
    const nilai = (el) => Number(el.value.replace(/\D/g, ''));
    const jumlah = (dariOrang) => isi('excel', { a: nilai(harga[0]), b: nilai(harga[1]) }, dariOrang);
    harga.forEach((el) => {
      el.addEventListener('focus', () => el.select());
      el.addEventListener('input', () => { const bersih = el.value.replace(/[^\d.]/g, ''); if (bersih !== el.value) el.value = bersih; total.textContent = angka(harga.reduce((n, x) => n + nilai(x), 0)); replay(total, 'is-new'); jumlah(true); });
      el.addEventListener('blur', () => { el.value = angka(nilai(el)); });
    });
    jumlah(false);

    const kota = root.querySelector('.ps-code select'); const rows = root.querySelector('.ps-rows');
    const saring = (dariOrang) => {
      rows.innerHTML = PELANGGAN.filter((p) => p[1] === kota.value).map(([nama, , tgl]) => `<p><span>${nama}</span><b>${tgl}</b></p>`).join('');
      replay(rows, 'is-new');
      isi('sql', { rows: PELANGGAN.length, hit: PELANGGAN.flatMap((p, i) => (p[1] === kota.value ? [i] : [])) }, dariOrang);
    };
    kota.addEventListener('change', () => saring(true));
    saring(false);

    const geser = [...root.querySelectorAll('.ps-geser input')];
    if (geser.length) {
      const stok = root.querySelector('.ps-stock');
      stok.innerHTML = '<i></i>'.repeat(HARI) + '<hr>';
      const hitung = (dariOrang) => {
        const [d, L] = geser.map((x) => Number(x.value));
        const { rop, days } = simulate(d, L);
        const max = Math.max(...days.map((x) => x.stock));
        days.forEach((x, i) => { stok.children[i].style.height = `${(x.stock / max) * 100}%`; stok.children[i].className = x.low ? 'is-low' : ''; });
        stok.lastElementChild.style.bottom = `${(rop / max) * 100}%`;
        root.querySelector('.ps-kpi output').textContent = rop;
        root.querySelector('[data-v="d"]').textContent = d;
        root.querySelector('[data-v="L"]').textContent = L;
        isi('scm', { rop, lead: L }, dariOrang);
      };
      geser.forEach((x) => x.addEventListener('input', () => hitung(true)));
      hitung(false);
    }

    // Menyentuh, menunjuk, atau menggeser ke satu jendela menampilkan bentuknya.
    jendela.forEach((w) => ['pointerenter', 'pointerdown', 'focusin'].forEach((ev) => w.addEventListener(ev, () => { otomatis = false; if (aktif !== w.dataset.p) pilih(w.dataset.p); })));
    let tunda = 0;
    root.addEventListener('scroll', () => {
      clearTimeout(tunda);
      tunda = setTimeout(() => {
        const mid = root.getBoundingClientRect().left + root.clientWidth / 2; const jarak = (w) => { const r = w.getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - mid); };
        const dekat = jendela.reduce((a, w) => (jarak(w) < jarak(a) ? w : a));
        if (dekat.dataset.p !== aktif) { otomatis = false; pilih(dekat.dataset.p); }
      }, 90);
    }, { passive: true });

    pilih(jendela[0].dataset.p);
    const panggung = hero.querySelector('.hx-stage');
    if (global.SelarasField && panggung) layar = global.SelarasField.create({ host: hero, stage: panggung, labels: hero.querySelector('.hx-l'), still: diam });
    if (layar) layar.set(aktif, data[aktif]);
    const putar = setInterval(() => {
      if (!otomatis || diam() || document.hidden || hero.getBoundingClientRect().bottom < 200) return;
      pilih(jendela[(jendela.findIndex((w) => w.dataset.p === aktif) + 1) % jendela.length].dataset.p);
    }, JEDA);

    return () => { clearInterval(putar); clearTimeout(tunda); if (layar) layar.destroy(); };
  }

  global.SelarasHero = { html, mount, simulate };
})(window);
