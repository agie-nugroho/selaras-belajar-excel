/*
 * Cek Stok: isi stok dan penjualan banyak barang sekaligus, langsung kelihatan mana yang harus dipesan hari ini.
 * Datanya hanya disimpan di peramban ini (localStorage `selaras:stok`).
 */
(function (global) {
  'use strict';

  const KEY = 'selaras:stok';
  const MAX = 200; // shortcut: 200 barang tanpa penggulungan virtual, tambah kalau ada yang butuh lebih.
  const PER = [[1, 'hari'], [7, 'minggu'], [30, 'bulan']];
  const COLS = [['nama', 'Barang'], ['stok', 'Stok'], ['jual', 'Terjual'], ['kirim', 'Lama kirim']];
  const CONTOH = {
    per: 7, aman: 2, untuk: 14, contoh: true,
    rows: [['Kopi susu literan', '18', '42', '3'], ['Teh melati', '60', '35', '4'], ['Gula aren', '9', '21', '5'], ['Susu UHT 1 L', '120', '84', '2'], ['Cup plastik 16 oz', '900', '560', '7'], ['Sirup vanila', '14', '0', '7']],
  };

  /**
   * Keputusan untuk satu barang. `day`: terjual per hari; `lead`, `safe`, `cover` dalam hari.
   * kind: 'diam' (tidak terjual), 'kini' (pesan hari ini), 'nanti' (pesan `wait` hari lagi).
   */
  function decide({ stock, day, lead, safe, cover }) {
    if (!(day > 0)) return { kind: 'diam' };
    const rop = global.ScmMath.rop(day, lead, day * safe);
    const left = stock / day;
    if (stock <= rop) {
      const qty = Math.ceil(Number((day * (lead + safe + cover) - stock).toFixed(6)));
      return { kind: 'kini', rop, left, qty, gap: Math.max(0, lead - left) };
    }
    return { kind: 'nanti', rop, left, wait: Math.ceil(Number(((stock - rop) / day).toFixed(6))) };
  }

  /** Teks salinan dari Excel, Sheets, atau CSV menjadi baris-baris sel. Baris judul dibuang. */
  function parseCells(text) {
    const lines = text.replace(/\r/g, '').split('\n').filter((l) => l.trim());
    const sep = ['\t', ';', ','].find((s) => lines.length && lines.every((l) => l.split(s).length > (s === ',' ? 3 : 1)));
    const rows = lines.map((l) => (sep ? l.split(sep) : [l]).map((c) => c.trim().replace(/^"(.*)"$/, '$1')));
    const angka = (c) => /^-?[\d.,\s]+$/.test(c);
    if (rows.length > 1 && rows[0].length > 1 && !rows[0].some(angka) && rows[1].some(angka)) rows.shift();
    return rows;
  }

  /** `opt`: { esc, pageHero, lesson: { href, title } } */
  function view(main, opt) {
    const { esc } = opt;
    const { parse, num } = global.ScmViz;
    const load = () => {
      try {
        const d = JSON.parse(localStorage.getItem(KEY));
        if (d && Array.isArray(d.rows) && d.rows.every((r) => Array.isArray(r) && r.length === 4)) return d;
      } catch (e) { /* data rusak atau penyimpanan diblokir: mulai dari contoh */ }
      return structuredClone(CONTOH);
    };
    let S = load();
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* penyimpanan penuh atau diblokir */ } };
    const perName = () => PER.find(([v]) => v === S.per)[1];

    main.innerHTML = `
      <div class="container">
        ${opt.pageHero({ kind: 'stok', title: 'Cek Stok', lede: 'Isi stok dan penjualan tiap barang, atau tempel tabelnya dari Excel. Kelihatan mana yang harus dipesan hari ini dan berapa banyak.' })}
        <div class="stk">
          <section class="st-in" aria-labelledby="st-h1">
            <h2 id="st-h1">Barangmu</h2>
            <div class="st-set">
              <label class="fld"><span>Penjualan dicatat per</span><select name="per">${PER.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>
              <label class="fld"><span>Stok pengaman <small>hari</small></span><input name="aman" type="text" inputmode="decimal" autocomplete="off"></label>
              <label class="fld"><span>Sekali pesan untuk <small>hari</small></span><input name="untuk" type="text" inputmode="decimal" autocomplete="off"></label>
            </div>
            <p class="st-note" data-note></p>
            <div class="st-head" aria-hidden="true"><span>Barang</span><span>Stok</span><span data-per></span><span>Lama kirim, hari</span><span>Habis dalam</span><span>Saran</span></div>
            <ol class="st-rows"></ol>
            <div class="st-act">
              <button type="button" class="btn btn-ghost btn-sm" data-do="add">Tambah barang</button>
              <button type="button" class="btn btn-ghost btn-sm" data-do="paste">Tempel dari Excel</button>
              <button type="button" class="br-link" data-do="clear">Kosongkan</button>
              <button type="button" class="br-link" data-do="demo">Pakai contoh</button>
            </div>
            <p class="st-note">Urutan kolom di Excel: nama barang, stok, terjual, lama kirim. Barang yang sudah dipesan tapi belum datang, hitung sebagai stok. Semua isian hanya disimpan di perangkat ini.</p>
          </section>
          <section class="st-ans" aria-labelledby="st-h2"></section>
          <p class="visually-hidden" role="status"></p>
        </div>
      </div>`;

    const list = main.querySelector('.st-rows');
    const ans = main.querySelector('.st-ans');
    const status = main.querySelector('[role="status"]');
    const set = main.querySelector('.st-set');
    let sayT = 0; let results = [];

    const dayText = (n) => (n < 1 ? 'hari ini' : `${num(Math.floor(n))} hari`);
    const waitText = (n) => (n <= 1 ? 'besok' : `${num(n)} hari lagi`);

    function draw() {
      set.querySelector('[name="per"]').value = String(S.per);
      set.querySelector('[name="aman"]').value = S.aman;
      set.querySelector('[name="untuk"]').value = S.untuk;
      list.innerHTML = S.rows.map((r, i) => `<li data-i="${i}">
          ${COLS.map(([k, label], c) => `<label class="st-c st-${k}"><small${c === 2 ? ' data-per' : ''}>${c === 3 ? 'Lama kirim, hari' : label}</small><input data-c="${c}" type="text"${c ? ' inputmode="decimal"' : ' placeholder="Nama barang"'} autocomplete="off" value="${esc(r[c])}"></label>`).join('')}
          <div class="st-left"></div><div class="st-say"></div>
          <button type="button" class="st-x" data-do="del"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></button>
        </li>`).join('');
      calc();
    }

    function calc() {
      const safe = parse(S.aman); const cover = parse(S.untuk);
      const okSet = [['aman', safe >= 0], ['untuk', cover > 0]];
      okSet.forEach(([k, ok]) => set.querySelector(`[name="${k}"]`).setAttribute('aria-invalid', String(!ok)));
      main.querySelectorAll('[data-per]').forEach((x) => { x.textContent = `Terjual per ${perName()}`; });
      const note = main.querySelector('[data-note]');
      note.hidden = !S.contoh;
      note.textContent = S.contoh ? 'Ini data contoh. Ganti dengan barangmu, atau tempel tabel dari Excel.' : '';
      results = S.rows.map((r, i) => {
        const [stock, sold, lead] = [1, 2, 3].map((c) => parse(r[c]));
        const li = list.children[i];
        const name = r[0].trim() || `Barang ${i + 1}`;
        li.querySelectorAll('input').forEach((el, c) => {
          el.setAttribute('aria-label', `${c === 2 ? `Terjual per ${perName()}` : c === 3 ? 'Lama kirim dalam hari' : COLS[c][1]}${c ? `, ${name}` : ` ${i + 1}`}`);
          el.setAttribute('aria-invalid', String(!!c && r[c].trim() !== '' && !(parse(r[c]) >= 0)));
        });
        li.querySelector('.st-x').setAttribute('aria-label', `Hapus ${name}`);
        const ready = [stock, sold, lead].every((x) => x >= 0) && okSet.every(([, ok]) => ok);
        const x = ready ? { name, stock, lead, day: sold / S.per, ...decide({ stock, day: sold / S.per, lead, safe, cover }) } : { name, kind: 'kosong' };
        li.dataset.kind = x.kind;
        // Garis tengah batang = titik pesan ulang, jadi batasnya sejajar untuk semua barang.
        const pct = x.left === undefined ? 0 : Math.min(100, (x.left / Math.max(1, (lead + safe) * 2)) * 100);
        li.querySelector('.st-left').innerHTML = x.left === undefined ? '' : `<b>${stock === 0 ? 'Sudah habis' : dayText(x.left)}</b><i class="st-bar" aria-hidden="true"><i style="width:${pct.toFixed(1)}%"></i></i>`;
        li.querySelector('.st-say').innerHTML = x.kind === 'kini' ? `<b>Pesan ${num(x.qty)}</b><span>${x.gap ? `kosong sekitar ${num(Math.ceil(x.gap))} hari sebelum kiriman tiba` : 'hari ini'}</span>`
          : x.kind === 'nanti' ? `<span>Pesan ${waitText(x.wait)}</span>`
            : x.kind === 'diam' ? '<span>Tidak ada penjualan, belum perlu pesan</span>'
              : `<span>${okSet.every(([, ok]) => ok) ? 'Lengkapi angkanya' : 'Periksa stok pengaman dan lama persediaan di atas'}</span>`;
        return x;
      });
      answer(safe, cover);
    }

    function answer(safe, cover) {
      const now = results.filter((x) => x.kind === 'kini').sort((a, b) => b.gap - a.gap || a.left - b.left);
      const next = results.filter((x) => x.kind === 'nanti').sort((a, b) => a.wait - b.wait);
      const counted = now.length + next.length;
      const x = now[0];
      const head = !counted ? 'Isi dulu stok, penjualan, dan lama kirimnya.' : now.length ? `${num(now.length)} dari ${num(results.filter((r) => r.kind !== 'kosong').length)} barang harus dipesan hari ini.` : `Belum ada yang perlu dipesan. Paling dekat ${next[0].name}, ${waitText(next[0].wait)}.`;
      ans.innerHTML = `
        <h2 id="st-h2">Pesan hari ini</h2>
        <p class="st-sum">${esc(head)}</p>
        ${now.length ? `<ul class="st-list">${now.map((r) => `<li><span>${esc(r.name)}</span><b>${num(r.qty)}</b></li>`).join('')}</ul>` : ''}
        ${now.length && next.length ? `<p class="st-note">Berikutnya: ${next.slice(0, 3).map((r) => `${esc(r.name)} ${waitText(r.wait)}`).join(', ')}.</p>` : ''}
        ${counted ? `<div class="st-copy">${now.length ? '<button type="button" class="btn btn-primary btn-sm" data-copy="wa">Salin untuk WhatsApp</button>' : ''}<button type="button" class="btn btn-ghost btn-sm" data-copy="xl">Salin tabel ke Excel</button></div>` : ''}
        ${x ? `<details class="st-how"><summary>Cara hitungnya</summary>
          <p>Contoh ${esc(x.name)}. Terjual ${num(x.day, 1)} per hari, kiriman datang ${num(x.lead)} hari.</p>
          <p><b>Batas pesan</b> ${num(x.day, 1)} × (${num(x.lead)} + ${num(safe, 1)} hari pengaman) = ${num(x.rop)}. Stoknya ${num(x.stock)}, sudah di bawah batas.</p>
          <p><b>Jumlah pesan</b> ${num(x.day, 1)} × (${num(x.lead)} + ${num(safe, 1)} + ${num(cover, 1)}) − ${num(x.stock)} = ${num(x.qty)}, dibulatkan ke atas.</p>
          <p><a href="${opt.lesson.href}">Pelajaran: ${esc(opt.lesson.title)}</a></p></details>` : ''}`;
      clearTimeout(sayT);
      sayT = setTimeout(() => { status.textContent = head; }, 900);
    }

    /** Menempel sel mulai dari baris dan kolom tertentu. Data contoh langsung diganti seluruhnya. */
    function fill(cells, row, col) {
      if (S.contoh && !col) { S.rows = []; row = 0; }
      let over = 0;
      cells.forEach((cs, i) => {
        if (row + i >= MAX) { over++; return; }
        while (S.rows.length <= row + i) S.rows.push(['', '', '', '']);
        cs.slice(0, 4 - col).forEach((v, c) => { S.rows[row + i][col + c] = v; });
      });
      S.contoh = false; save(); draw();
      status.textContent = `${cells.length - over} baris ditempel${over ? `, ${over} baris lain tidak muat` : ''}.`;
    }

    const focusCell = (i, c) => { const el = list.children[i] && list.children[i].querySelector(`[data-c="${c}"]`); if (el) { el.focus(); el.select(); } };
    const add = () => { if (S.rows.length < MAX) { S.rows.push(['', '', '', '']); draw(); focusCell(S.rows.length - 1, 0); } };

    set.addEventListener('input', (e) => { const k = e.target.name; S[k] = k === 'per' ? Number(e.target.value) : e.target.value; save(); calc(); });
    list.addEventListener('input', (e) => {
      S.rows[e.target.closest('li').dataset.i][e.target.dataset.c] = e.target.value;
      S.contoh = false; save(); calc();
    });
    list.addEventListener('paste', (e) => {
      const text = e.clipboardData.getData('text');
      if (!/[\t\n]/.test(text.trim())) return;
      e.preventDefault();
      fill(parseCells(text), Number(e.target.closest('li').dataset.i), Number(e.target.dataset.c));
    });
    // Enter turun satu baris di kolom yang sama, seperti di Excel.
    list.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || !e.target.dataset.c) return;
      const i = Number(e.target.closest('li').dataset.i);
      if (i + 1 < S.rows.length) focusCell(i + 1, e.target.dataset.c); else add();
    });
    main.querySelector('.st-in').addEventListener('click', async (e) => {
      const b = e.target.closest('[data-do]');
      if (!b) return;
      const act = b.dataset.do;
      if (act === 'add') add();
      if (act === 'del') {
        const i = Number(b.closest('li').dataset.i);
        S.rows.splice(i, 1);
        if (!S.rows.length) S.rows.push(['', '', '', '']);
        S.contoh = false; save(); draw(); focusCell(Math.min(i, S.rows.length - 1), 0);
      }
      if (act === 'clear') { S = { ...S, contoh: false, rows: [['', '', '', '']] }; save(); draw(); focusCell(0, 0); }
      if (act === 'demo') { S = structuredClone(CONTOH); try { localStorage.removeItem(KEY); } catch (err) { /* penyimpanan diblokir */ } draw(); }
      if (act === 'paste') {
        const note = main.querySelector('[data-note]');
        const tell = (t) => { note.hidden = false; note.textContent = t; status.textContent = t; };
        let text;
        try { text = await navigator.clipboard.readText(); } catch (err) { tell('Browser tidak mengizinkan. Pilih kotak nama barang pertama, lalu tempel di situ.'); return; }
        const cells = parseCells(text);
        if (!cells.some((r) => r.length > 1)) { tell('Belum ada tabel yang disalin. Blok tabelnya di Excel, salin, lalu tekan tombol ini lagi.'); return; }
        const blank = S.rows.findIndex((r) => r.every((v) => !v.trim()));
        fill(cells, blank < 0 ? S.rows.length : blank, 0);
      }
    });
    ans.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-copy]');
      if (!b) return;
      const teks = b.dataset.copy === 'wa'
        ? `Pesanan hari ini:\n${results.filter((r) => r.kind === 'kini').map((r) => `- ${r.name}: ${num(r.qty)}`).join('\n')}`
        : [['Barang', 'Stok', `Terjual per ${perName()}`, 'Lama kirim (hari)', 'Habis dalam (hari)', 'Batas pesan', 'Jumlah pesan', 'Saran'],
          ...results.map((r, i) => [...S.rows[i], r.left === undefined ? '' : Math.floor(r.left), r.rop ?? '', r.qty ?? (r.kind === 'nanti' ? 0 : ''), r.kind === 'kini' ? 'Pesan hari ini' : r.kind === 'nanti' ? `Pesan ${waitText(r.wait)}` : ''])]
          // Tanda = + - @ di awal sel dibaca Excel sebagai rumus, jadi diberi petik.
          .map((r) => r.map((v) => String(v).replace(/^(?=[=+@-])/, "'")).join('\t')).join('\n');
      try {
        await navigator.clipboard.writeText(teks);
        const semula = b.dataset.label || (b.dataset.label = b.textContent);
        b.textContent = 'Tersalin'; status.textContent = 'Tersalin';
        setTimeout(() => { b.textContent = semula; }, 1600);
      } catch (err) { global.prompt('Salin teks ini:', teks); }
    });

    draw();
    return 'Cek Stok';
  }

  global.SelarasStok = { view, decide, parseCells };
})(window);
