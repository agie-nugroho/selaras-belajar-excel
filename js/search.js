/*
 * Cari cepat: satu kotak untuk mencari pelajaran, fungsi, istilah, pintasan, dan halaman.
 * Dibuka lewat tombol di header, Ctrl/Cmd+K, atau "/".
 *
 *   SelarasSearch.create({ esc, items: () => [{ k, t, d, x, h, m, lock, top }], onPaste(teks) })
 *     k kelompok, t judul, d keterangan, x kata kunci tambahan, h tautan, m label kanan,
 *     lock isi paket berbayar, top tampil saat kotak masih kosong.
 */
(function (global) {
  'use strict';

  const GROUPS = ['Pelajaran', 'Fungsi', 'Istilah', 'Pintasan', 'Halaman'];
  const PER_GROUP = 5;
  const STOP = new Set(['cara', 'untuk', 'di', 'yang', 'dan', 'ke', 'apa', 'itu', 'dari', 'dengan', 'rumus', 'fungsi', 'excel', 'bagaimana', 'gimana', 'pakai']);
  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  /** "menjumlahkan" jadi "jumlah", supaya kata kerja menemukan kata dasarnya. */
  const stem = (w) => {
    const s = w.replace(/^(meng|meny|men|mem|me|di|ber)/, '').replace(/(kan|nya|an|i)$/, '');
    return s.length >= 4 ? s : w;
  };

  function wordScore(w, title, extra) {
    if (title === w) return 14;
    if (title.startsWith(w)) return 10;
    if (` ${title}`.includes(` ${w}`)) return 7;
    if (title.includes(w)) return 4;
    if (` ${extra}`.includes(` ${w}`)) return 2;
    return extra.includes(w) ? 1 : 0;
  }

  /** Hasil terkelompok: [{ k, items }], kelompok dengan hasil paling cocok lebih dulu. */
  function find(items, query) {
    const all = norm(query).split(/[^a-z0-9.#/!]+/).filter(Boolean);
    const words = all.filter((w) => !STOP.has(w));
    const use = words.length ? words : all;
    if (!use.length) return [];
    const hits = [];
    items.forEach((it, i) => {
      const title = norm(it.t);
      const extra = norm(`${it.d || ''} ${it.x || ''}`);
      let score = 0;
      for (const w of use) {
        const s = wordScore(w, title, extra) || wordScore(stem(w), title, extra) / 2;
        if (!s) return;
        score += s;
      }
      hits.push({ it, score, i });
    });
    hits.sort((a, b) => b.score - a.score || a.i - b.i);
    return GROUPS.map((k) => ({ k, items: hits.filter((h) => h.it.k === k).slice(0, PER_GROUP) }))
      .filter((g) => g.items.length)
      .sort((a, b) => b.items[0].score - a.items[0].score || GROUPS.indexOf(a.k) - GROUPS.indexOf(b.k))
      .map((g) => ({ k: g.k, items: g.items.map((h) => h.it) }));
  }

  /** Kata judul yang paling mirip dengan kata yang tidak ditemukan, atau null. */
  function guess(items, query, distance) {
    const w = norm(query).split(/\s+/).filter((x) => x.length >= 4).pop();
    if (!w) return null;
    let best = null;
    let bestD = w.length > 6 ? 3 : 2;
    for (const it of items) {
      for (const t of norm(it.t).split(/[^a-z0-9.]+/)) {
        if (t.length < 3) continue;
        const d = distance(w, t);
        if (d < bestD) { best = it.k === 'Fungsi' ? t.toUpperCase() : t; bestD = d; }
      }
    }
    return best;
  }

  /** Awalan yang menandakan isinya query SQL, bukan kata kunci. */
  const QUERY = /^(select|with|insert|update|delete)\s/i;

  function create({ esc, items, onPaste }) {
    const dlg = document.createElement('dialog');
    dlg.className = 'cari';
    dlg.setAttribute('aria-label', 'Cari di Selaras');
    dlg.innerHTML = `
      <div class="cari-card">
        <div class="cari-bar">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>
          <input type="text" id="cari-q" role="combobox" aria-expanded="true" aria-controls="cari-list" aria-autocomplete="list" aria-label="Cari pelajaran, fungsi, atau istilah" placeholder="Cari pelajaran, fungsi, atau istilah" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go">
          <button type="button" class="cari-x">Tutup</button>
        </div>
        <div class="cari-list" id="cari-list" role="listbox" aria-label="Hasil"></div>
        <p class="visually-hidden" role="status"></p>
        <p class="cari-help" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd> pilih</span><span><kbd>Enter</kbd> buka</span><span><kbd>Esc</kbd> tutup</span></p>
      </div>`;
    document.body.appendChild(dlg);
    const input = dlg.querySelector('input');
    const list = dlg.querySelector('.cari-list');
    const status = dlg.querySelector('[role="status"]');
    let pool = [];
    let active = 0;

    const mark = (text, q) => {
      const words = norm(q).split(/\s+/).filter((w) => w.length > 1);
      const low = norm(text);
      // Tanda baca khusus bisa mengubah panjang teks setelah dinormalkan; kalau begitu, tampilkan apa adanya.
      const at = low.length === text.length ? words.map((w) => [low.indexOf(w), w.length]).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0])[0] : null;
      return at ? `${esc(text.slice(0, at[0]))}<mark>${esc(text.slice(at[0], at[0] + at[1]))}</mark>${esc(text.slice(at[0] + at[1]))}` : esc(text);
    };

    const options = () => [...list.querySelectorAll('[role="option"]')];
    function setActive(i, scroll) {
      const opts = options();
      if (!opts.length) { input.removeAttribute('aria-activedescendant'); return; }
      active = (i + opts.length) % opts.length;
      opts.forEach((o, n) => o.setAttribute('aria-selected', String(n === active)));
      input.setAttribute('aria-activedescendant', opts[active].id);
      if (scroll) opts[active].scrollIntoView({ block: 'nearest' });
    }

    function render() {
      const q = input.value.trim();
      let shown = q;
      let note = '';
      let groups;
      if (!q) groups = [{ k: 'Sering dibuka', items: pool.filter((it) => it.top) }];
      else if (q[0] === '=') groups = [{ k: 'Rumus', items: [{ t: 'Bedah rumus ini', d: q, h: '#/bedah-rumus', paste: true }] }];
      else if (QUERY.test(q)) groups = [{ k: 'SQL', items: [{ t: 'Bedah query ini', d: q, h: '#/sql/bedah', paste: true }] }];
      else {
        groups = find(pool, q);
        if (!groups.length) {
          const g = guess(pool, q, global.XL.editDistance);
          if (g) { shown = g; groups = find(pool, g); note = `<p class="cari-note">Tidak ada “${esc(q)}”. Ini hasil untuk <b>${esc(g)}</b>.</p>`; }
        }
      }
      let n = 0;
      list.innerHTML = groups.length ? note + groups.map((g, gi) => `<div role="group" aria-labelledby="cari-g${gi}"><p class="cari-g" id="cari-g${gi}">${esc(g.k)}</p>${g.items.map((it) => `
        <a role="option" id="cari-o${n++}" tabindex="-1" aria-selected="false" href="${esc(it.h)}"${it.paste ? ' data-paste' : ''}>
          <span class="cari-t${g.k === 'Fungsi' ? ' is-fn' : ''}">${mark(it.t, shown)}</span>
          ${it.d ? `<span class="cari-d">${esc(it.d)}</span>` : ''}
          ${it.m || it.lock ? `<span class="cari-m">${esc(it.m || '')}${it.lock ? '<b>Berbayar</b>' : ''}</span>` : ''}
        </a>`).join('')}</div>`).join('')
        : `<p class="cari-empty">Belum ada yang cocok dengan “${esc(q)}”. Coba kata yang lebih pendek, misalnya <b>lookup</b>, <b>tanggal</b>, atau <b>stok</b>.</p>`;
      status.textContent = q ? (n ? `${n} hasil` : 'Tidak ada hasil') : '';
      list.scrollTop = 0;
      setActive(0);
    }

    function choose(a) {
      if ('paste' in a.dataset) onPaste(input.value.trim());
      dlg.close();
      const href = a.getAttribute('href');
      // Hasil yang sama dengan halaman sekarang tidak memicu hashchange, jadi dipicu sendiri.
      if (location.hash === href) global.dispatchEvent(new Event('hashchange'));
      else location.hash = href;
    }

    input.addEventListener('input', render);
    dlg.addEventListener('keydown', (e) => {
      if (e.isComposing) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setActive(active + (e.key === 'ArrowDown' ? 1 : -1), true); }
      else if (e.key === 'Enter' && e.target === input) { e.preventDefault(); const o = options()[active]; if (o) choose(o); }
    });
    list.addEventListener('pointermove', (e) => { const o = e.target.closest('[role="option"]'); if (o && o.getAttribute('aria-selected') !== 'true') setActive(options().indexOf(o)); });
    list.addEventListener('click', (e) => {
      const o = e.target.closest('[role="option"]');
      if (!o || e.ctrlKey || e.metaKey || e.shiftKey) return; // buka di tab baru
      e.preventDefault();
      choose(o);
    });
    dlg.querySelector('.cari-x').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

    function open() {
      if (dlg.open) return;
      pool = items();
      input.value = '';
      dlg.showModal();
      render();
      input.focus();
    }

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (dlg.open) dlg.close(); else open();
        return;
      }
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      const el = e.target;
      // Di kolom isian dan lembar kerja, "/" adalah ketikan biasa.
      if (el.closest && el.closest('input, textarea, select, [contenteditable], .sheet, dialog')) return;
      e.preventDefault();
      open();
    });
    return { open };
  }

  global.SelarasSearch = { create, find, guess };
})(typeof window !== 'undefined' ? window : globalThis);
