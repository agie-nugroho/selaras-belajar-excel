/*
 * Produk Selaras di luar Excel (SQL, Supply Chain): pemilih produk di header,
 * menu per produk, beranda, latihan, kalkulator, tantangan, kursus, dan pelajaran.
 * Data dari js/data/track-*.js. Progres pelajaran disimpan lokal
 * ("selaras:jalur:v1"); XP memakai Points yang sama dengan Selaras Excel.
 */
(function (global) {
  'use strict';

  const KEY = 'selaras:jalur:v1';
  const PROD_KEY = 'selaras:produk';
  const LEVELS = { pemula: 'Pemula', menengah: 'Menengah', lanjutan: 'Lanjutan' };
  const CH_LEVELS = { mudah: 'Mudah', sedang: 'Sedang', sulit: 'Sulit' };
  const LOCK = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="7" width="9" height="6.5" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>';
  const ARROW = '<svg class="arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
  const chev = (d) => `<svg class="arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>`;
  const ARROW_L = '<svg class="arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8H3M7 4L3 8l4 4"/></svg>';
  const CHECK = '<svg class="check" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>';

  /* ---------- Pemilih produk & menu per produk ---------- */
  const PRODUCTS = {
    excel: { name: 'Excel', home: '#/excel' },
    sql: {
      name: 'SQL', home: '#/sql',
      nav: [['home', '#/sql', 'Beranda'], ['belajar', '#/sql/belajar', 'Belajar'], ['latihan', '#/sql/latihan', 'Latihan'], ['tantangan', '#/sql/tantangan', 'Tantangan'], ['harga', '#/sql/harga', 'Harga']],
      tab: [['home', '#/sql', 'Beranda'], ['belajar', '#/sql/belajar', 'Belajar'], ['latihan', '#/sql/latihan', 'Latihan'], ['tantangan', '#/sql/tantangan', 'Tantangan'], ['dashboard', '#/dashboard', 'Dashboard']],
    },
    scm: {
      name: 'Supply Chain', home: '#/scm',
      nav: [['home', '#/scm', 'Beranda'], ['belajar', '#/scm/belajar', 'Belajar'], ['latihan', '#/scm/latihan', 'Kalkulator'], ['tantangan', '#/scm/tantangan', 'Tantangan'], ['harga', '#/scm/harga', 'Harga']],
      tab: [['home', '#/scm', 'Beranda'], ['belajar', '#/scm/belajar', 'Belajar'], ['latihan', '#/scm/latihan', 'Kalkulator'], ['tantangan', '#/scm/tantangan', 'Tantangan'], ['dashboard', '#/dashboard', 'Dashboard']],
    },
  };
  PRODUCTS.all = {
    name: 'Kelas', home: '#/',
    nav: [['excel', '#/excel', 'Excel'], ['sql', '#/sql', 'SQL'], ['scm', '#/scm', 'Supply Chain'], ['komunitas', '#/komunitas', 'Komunitas'], ['harga', '#/harga', 'Harga']],
    tab: [['portal', '#/', 'Beranda'], ['excel', '#/excel', 'Excel'], ['sql', '#/sql', 'SQL'], ['scm', '#/scm', 'Supply Chain'], ['komunitas', '#/komunitas', 'Komunitas']],
  };
  if (!global.SELARAS_CONFIG.scm) {
    delete PRODUCTS.scm;
    for (const k of ['nav', 'tab']) PRODUCTS.all[k] = PRODUCTS.all[k].filter(([id]) => id !== 'scm');
    document.querySelector('#prod-menu [data-prod="scm"]').remove();
  }
  // Halaman milik semua produk: menu tetap mengikuti produk terakhir yang dibuka.
  const SHARED = ['', 'peta', 'lab', 'kilat', 'komunitas', 'dashboard', 'profil', 'peringkat', 'harga', 'masuk', 'daftar', 'lupa-sandi', 'sandi-baru', 'akun', 'admin', 'privasi', 'ketentuan', 'langganan', 'pembayaran', 'sertifikat', 'ujian'];
  const PRODUCT_IDS = ['sql', 'scm'].filter((id) => PRODUCTS[id]);
  let excelNav = null; let excelTab = null; let tabIcons = null; let menuWired = false;

  function productOf(first) {
    if (first === 'sql' || (first === 'scm' && PRODUCTS.scm)) return first;
    if (SHARED.includes(first)) { try { return PRODUCTS[localStorage.getItem(PROD_KEY)] ? localStorage.getItem(PROD_KEY) : 'excel'; } catch (e) { return 'excel'; } }
    return 'excel';
  }

  /** Dipanggil setiap ganti halaman, sebelum aria-current menu diperbarui. */
  function applyProduct(first, second) {
    // Ujian SQL dan Supply Chain memakai menu dan warna produknya sendiri.
    if (first === 'ujian') { const p = String(second).split('-')[0]; first = PRODUCT_IDS.includes(p) ? p : 'excel'; }
    const id = productOf(first);
    if (!SHARED.includes(first)) { try { localStorage.setItem(PROD_KEY, id); } catch (e) { /* abaikan */ } }
    wireMenu();
    // Beranda utama memakai warna dasar Selaras; menunya tetap milik produk terakhir.
    // Komunitas milik semua produk, jadi ikut memakai menu dan warna dasar Selaras.
    const look = ['', 'peta', 'lab', 'kilat', 'komunitas', 'peringkat', 'harga'].includes(first) ? 'all' : id;
    if (document.body.dataset.prod === look) return id;
    const links = document.querySelector('.nav-links');
    const tabbar = document.querySelector('.tabbar');
    if (excelNav === null) {
      excelNav = links.innerHTML; excelTab = tabbar.innerHTML;
      tabIcons = { komunitas: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6.4M18 14.4c2.1.8 3.5 2.8 3.5 5.6"/></svg>' };
      tabbar.querySelectorAll('a').forEach((a) => { tabIcons[a.dataset.nav] = a.querySelector('svg').outerHTML; });
    }
    const p = PRODUCTS[look];
    document.body.dataset.prod = look;
    links.innerHTML = p.nav ? p.nav.map(([k, href, label]) => `<a href="${href}" data-nav="${k}">${label}</a>`).join('') : excelNav;
    tabbar.innerHTML = p.tab ? p.tab.map(([k, href, label]) => `<a href="${href}" data-nav="${k}">${tabIcons[k] || (k === 'portal' ? tabIcons.home : tabIcons.belajar)}<span>${label}</span></a>`).join('') : excelTab;
    tabbar.style.gridTemplateColumns = p.tab ? `repeat(${p.tab.length}, minmax(0, 1fr))` : '';
    document.getElementById('prod-name').textContent = p.name;
    document.querySelectorAll('#prod-menu [data-prod]').forEach((a) => { if (a.dataset.prod === look) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    return id;
  }

  function wireMenu() {
    if (menuWired) return;
    menuWired = true;
    const box = document.getElementById('prod');
    const btn = document.getElementById('prod-btn');
    const menu = document.getElementById('prod-menu');
    const items = () => [...menu.querySelectorAll('a')];
    const setOpen = (on, focus) => {
      menu.hidden = !on;
      btn.setAttribute('aria-expanded', String(on));
      if (on && focus) (menu.querySelector('[aria-current]') || items()[0]).focus();
    };
    btn.addEventListener('click', () => setOpen(menu.hidden, true));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    // pointerdown: di iOS, ketukan pada area kosong tidak selalu menghasilkan click di document.
    document.addEventListener('pointerdown', (e) => { if (!menu.hidden && !box.contains(e.target)) setOpen(false); });
    box.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !menu.hidden) { setOpen(false); btn.focus(); return; }
      if (menu.hidden || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
      e.preventDefault();
      const list = items(); const i = list.indexOf(document.activeElement);
      list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length].focus();
    });
    // Safari tidak memfokuskan link yang disentuh: relatedTarget null, dan menutup menu di sini membatalkan kliknya.
    box.addEventListener('focusout', (e) => { if (e.relatedTarget && !box.contains(e.relatedTarget)) setOpen(false); });
  }

  const bunyi = (nama) => { if (global.SelarasSuara) global.SelarasSuara.main(nama); };
  function create({ main, esc, Auth, Points, pageHero }) {
    const T = global.SELARAS_TRACKS;
    const prog = (() => {
      let data = { done: {} };
      try { data = JSON.parse(localStorage.getItem(KEY)) || data; } catch (e) { /* abaikan */ }
      if (!data.done || typeof data.done !== 'object') data.done = {};
      // wait: selesai, tetapi XP-nya belum pasti tercatat di akun. Nilainya id pemilik ('' = tamu),
      // supaya progres satu orang tidak masuk ke akun orang lain di perangkat yang sama.
      if (!data.wait || typeof data.wait !== 'object') data.wait = Object.fromEntries(Object.keys(data.done).map((k) => [k, '']));
      const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* abaikan */ } };
      const uid = () => { const u = Auth && Auth.user(); return u ? u.id : ''; };
      return {
        is: (k) => !!data.done[k],
        set(k) { data.done[k] = Date.now(); data.wait[k] = uid(); save(); },
        waiting: (k) => data.wait[k] === '' || (!!uid() && data.wait[k] === uid()),
        settle(k) { if (uid() && k in data.wait) { delete data.wait[k]; save(); } },
      };
    })();

    // XP tantangan berbeda per tingkat; latihan (ex:) 20 dan kuis (q:) 10 mengikuti aturan bawaan Points.
    const chKey = (tr, c) => `ex:${tr.id}ch-${c.id}:0`;
    if (Points) Points.setAmounts(Object.fromEntries(Object.values(T).flatMap((tr) => tr.challenges.map((c) => [chKey(tr, c), c.xp]))));
    const award = (k) => { if (Points) Points.award(k); };

    const isPro = () => !!Auth && Auth.plan() !== 'free';
    const canOpen = (item) => item.free || isPro();
    // Pelajaran contoh gratis di materi berbayar (course.freeLessons).
    const lessonOpen = (c, l) => canOpen(c) || (c.freeLessons || []).includes(l.id);
    const keyOf = (tr, cid, uid) => `${tr.id}/${cid}/${uid}`;
    const lessonsOf = (c) => c.chapters.flatMap((ch) => ch.lessons);
    // Kunci XP satu pelajaran atau proyek; harus sama dengan scripts/gen-point-items.cjs.
    const xpKeys = (tr, cid, u) => u.tasks.map((_, i) => `${tr.kind === 'sql' ? 'ex' : 'q'}:${cid}-${u.id}:${i}`);
    // Selesai menurut catatan di perangkat ini, atau menurut XP akun (belajar di perangkat lain).
    const unitDone = (tr, cid, xpCid, u) => prog.is(keyOf(tr, cid, u.id)) || (!!Points && xpKeys(tr, xpCid, u).every((k) => Points.has(k)));
    const lessonDone = (tr, c, l) => unitDone(tr, c.id, c.id, l);
    const projectDone = (tr, p) => unitDone(tr, 'proyek', `${tr.id}p`, p);
    const courseDone = (tr, c) => lessonsOf(c).filter((l) => lessonDone(tr, c, l)).length;
    const badge = (item) => (item.free ? '<span class="lh-badge is-free">Gratis</span>' : `<span class="lh-badge is-pro">${isPro() ? 'Pro · terbuka' : `${LOCK} Pro`}</span>`);
    const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
    const lintTables = global.SqlLint.tables(T.sql.schema);

    /** Kartu progres: cincin yang terbagi per tingkat, lalu satu batang untuk tiap tingkat. groups: [{ label, cls, done, total }] */
    /** Cincin progres: satu busur per kelompok, panjangnya sebanding dengan jumlah isinya. */
    function ring(groups, unitName) {
      const done = groups.reduce((n, g) => n + g.done, 0);
      const total = groups.reduce((n, g) => n + g.total, 0);
      const gap = 2.5; let at = 0;
      const arc = (g) => {
        const full = (g.total / total) * 100; const len = Math.max(0, full - gap); const fill = len * (g.done / g.total);
        const c = (cls, n) => `<circle class="${cls}" cx="50" cy="50" r="42" pathLength="100" stroke-dasharray="${n.toFixed(2)} 100" stroke-dashoffset="${(-at - gap / 2).toFixed(2)}"/>`;
        const out = `<g class="${g.cls}">${c('pg-track', len)}${g.done ? c('pg-fill', Math.max(fill, 0.8)) : ''}</g>`;
        at += full;
        return out;
      };
      return `<div class="pg-ring"><svg viewBox="0 0 100 100" aria-hidden="true">${groups.map(arc).join('')}</svg><p><strong>${pct(done, total)}%</strong><span>${done} dari ${total}<span class="pg-u"><br>${unitName}</span></span></p></div>`;
    }
    function progressCard(title, groups, unitName) {
      return `<section class="pg" aria-label="${esc(title)}">
        <h2 class="pg-h">${esc(title)}</h2>
        ${ring(groups, unitName)}
        <ul class="pg-bars">${groups.map((g) => `<li class="${g.cls}"><span>${g.label}</span><span class="pg-n">${g.done}/${g.total}</span><span class="pg-bar" aria-hidden="true"><i style="width:${pct(g.done, g.total)}%"></i></span></li>`).join('')}</ul>
      </section>`;
    }

    const hubHref = (tr) => `#/${tr.id}/belajar`;
    const courseHref = (tr, c) => `#/${tr.id}/belajar/${c.id}`;
    const lessonHref = (tr, c, l) => `#/${tr.id}/belajar/${c.id}/${l.id}`;

    function nextLesson(tr) {
      const all = tr.courses.flatMap((c) => lessonsOf(c).map((l) => ({ c, l })));
      const next = all.find(({ c, l }) => !lessonDone(tr, c, l));
      return { all, next, start: next || all[0], doneL: all.filter(({ c, l }) => lessonDone(tr, c, l)).length };
    }

    /* ---------- Mesin SQL (dimuat saat dibutuhkan) ---------- */
    let enginePromise = null;
    function engine() {
      if (!enginePromise) {
        enginePromise = Promise.all([import('sql.js'), import('sql.js/dist/sql-wasm-browser.wasm?url')])
          .then(([m, w]) => (m.default || m)({ locateFile: () => w.default }));
        enginePromise.catch(() => { enginePromise = null; });
      }
      return enginePromise;
    }
    function runSql(SQL, schema, query) {
      const db = new SQL.Database();
      try {
        db.run(schema);
        const res = db.exec(query);
        return res.length ? res[res.length - 1] : { columns: [], values: [] };
      } finally { db.close(); }
    }
    const cell = (v) => (v === null ? 'NULL' : typeof v === 'number' ? String(Math.round(v * 1e6) / 1e6) : String(v));
    function sameResult(a, b, ordered) {
      if (a.columns.length !== b.columns.length || a.values.length !== b.values.length) return false;
      const rows = (r) => { const out = r.values.map((row) => JSON.stringify(row.map(cell))); return ordered ? out : out.sort(); };
      const x = rows(a); const y = rows(b);
      return x.every((s, i) => s === y[i]);
    }
    function tableHTML(r, max = 100, cls = []) {
      if (!r.columns.length) return '<p class="sql-msg">Query berjalan, tetapi tidak menghasilkan tabel.</p>';
      const rows = r.values.slice(0, max);
      return `<div class="sql-table"><table><thead><tr>${r.columns.map((c, k) => `<th${rows.some((row) => typeof row[k] === 'number') ? ' class="n"' : ''}>${esc(c)}</th>`).join('')}</tr></thead>
        <tbody>${rows.map((row, i) => `<tr${cls[i] ? ` class="${cls[i]}"` : ''}>${row.map((v) => `<td class="${typeof v === 'number' ? 'n' : ''}">${esc(cell(v))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <p class="sql-msg">${r.values.length} baris${r.values.length > max ? `, ${max} pertama ditampilkan` : ''}</p>`;
    }

    /** Memasang visual interaktif ke setiap [data-viz] di dalam root. */
    function mountViz(root, list, tr) {
      const hosts = root.querySelectorAll('[data-viz]');
      if (!hosts.length) return;
      const { schema } = tr;
      const pasang = tr.kind === 'sql'
        ? Promise.all([engine(), import('./sqlviz.js')]).then(([SQL]) => (el, v) => global.SqlViz.mount(el, v, { SQL, schema }))
        : import('./scmviz.js').then(() => (el, v) => global.ScmViz.mount(el, v));
      pasang.then((mount) => hosts.forEach((el) => { if (el.isConnected) mount(el, list[Number(el.dataset.viz)]); }),
        () => hosts.forEach((el) => { el.innerHTML = '<p class="sql-msg">Visual gagal dimuat. Periksa koneksi lalu muat ulang halaman.</p>'; }));
    }
    const vizHosts = (list, from = 0) => list.map((_, i) => `<div class="vz" data-viz="${i + from}"><p class="sql-msg">Memuat visual…</p></div>`).join('');

    const usedTables = (q) => [...new Set([...String(q).matchAll(/\b(?:from|join)\s+([a-z_][a-z0-9_]*)/gi)].map((m) => m[1].toLowerCase()))];
    /** Menandai baris yang berbeda: [kelas tiap baris a, kelas tiap baris b]. */
    function diffRows(a, b) {
      const key = (row) => JSON.stringify(row.map(cell));
      const mark = (xs, ys, miss) => {
        const pool = new Map();
        ys.values.forEach((r) => { const k = key(r); pool.set(k, (pool.get(k) || 0) + 1); });
        return xs.values.map((r) => { const k = key(r); const n = pool.get(k) || 0; if (n) { pool.set(k, n - 1); return ''; } return miss; });
      };
      return [mark(a, b, 'is-extra'), mark(b, a, 'is-miss')];
    }

    const TAB = (id, k, label, on) => `<button type="button" role="tab" class="sqe-tab" id="${id}-t-${k}" aria-controls="${id}-p-${k}" data-tab="${k}" aria-selected="${on}" tabindex="${on ? 0 : -1}">${label}</button>`;
    const PANE = (id, k, on, body) => `<div class="sqe-pane" role="tabpanel" id="${id}-p-${k}" aria-labelledby="${id}-t-${k}" data-pane="${k}"${on ? '' : ' hidden'}>${body}</div>`;
    /** Editor SQL + panel hasil bertab. check: ada kunci jawaban; viz: tab diagram tabel yang dipakai. */
    const editorHTML = (id, start, { check = false, viz = false } = {}) => `
      <div class="sqe">
        <div class="sqe-bar">
          <label class="sqe-file" for="${id}"><span aria-hidden="true"></span>query.sql</label>
          <span class="sqe-kbd">Ctrl+Spasi untuk saran, Ctrl+Enter untuk menjalankan</span>
          <button type="button" class="sqe-tool" data-act="reset">Reset</button>
        </div>
        <div class="sqe-ta"><pre class="sqe-hl" aria-hidden="true"></pre><textarea id="${id}" class="sql-ed" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" aria-autocomplete="list" aria-controls="${id}-sug" aria-describedby="${id}-lint">${esc(start)}</textarea><ul class="sqe-sug" id="${id}-sug" role="listbox" aria-label="Saran sintaks" hidden></ul></div>
        <div class="sqe-lint" id="${id}-lint" aria-live="polite"></div>
        <div class="sqe-act">
          ${check ? `<span class="sqe-help"><button type="button" class="btn btn-quiet btn-sm" data-act="hint">Petunjuk</button><button type="button" class="btn btn-quiet btn-sm" data-act="sol">Lihat jawaban</button></span>` : '<span class="sqe-help"><a class="btn btn-quiet btn-sm" href="#/sql/bedah" data-bedah>Jelaskan query ini</a></span>'}
          <span class="sqe-go">
            <button type="button" class="btn ${check ? 'btn-ghost' : 'btn-primary'} btn-sm" data-act="run">Jalankan</button>
            ${check ? '<button type="button" class="btn btn-primary btn-sm" data-act="check">Cek jawaban</button>' : ''}
          </span>
        </div>
      </div>
      <div class="feedback" role="status" aria-live="polite"></div>
      <div class="sqe-res">
        <div class="sqe-tabs" role="tablist" aria-label="Hasil query">${check ? TAB(id, 'want', 'Hasil diharapkan', true) : ''}${TAB(id, 'out', 'Hasil kamu', !check)}${viz ? TAB(id, 'viz', 'Visual tabel', false) : ''}</div>
        ${check ? PANE(id, 'want', true, '<p class="sql-msg">Memuat…</p>') : ''}
        ${PANE(id, 'out', !check, '<p class="sql-msg">Jalankan query untuk melihat hasilnya di sini.</p>')}
        ${viz ? PANE(id, 'viz', false, '') : ''}
      </div>`;

    /**
     * Menghidupkan satu editor SQL. task (opsional) berisi solution/ordered/hint untuk dicek.
     */
    function wireSql(sec, schema, task, onSolved = () => {}) {
      const ed = sec.querySelector('.sql-ed');
      const start = ed.value;
      const fb = sec.querySelector('.feedback');
      const pane = (k) => sec.querySelector(`[data-pane="${k}"]`);
      const out = pane('out');
      const say = (cls, html) => { fb.className = `feedback feedback--${cls}`; fb.innerHTML = html; if (cls === 'ok' || cls === 'bad') bunyi(cls === 'ok' ? 'benar' : 'salah'); };
      const busy = (on) => sec.querySelectorAll('[data-act="run"], [data-act="check"]').forEach((b) => { b.disabled = on; });
      let want = null;
      let lastQ = task ? task.solution : start;
      let vizQ = null;

      /* Pemeriksa: mewarnai kode dan menandai salah ketik selagi menulis. */
      const hlBox = sec.querySelector('.sqe-hl');
      const lintBox = sec.querySelector('.sqe-lint');
      let issues = []; let lintTimer = null;
      function lint(typing) {
        clearTimeout(lintTimer);
        const q = ed.value;
        const all = global.SqlLint.check(q, lintTables);
        // Kata yang masih diketik belum dinilai; baru dinilai setelah berhenti sebentar.
        issues = typing ? all.filter((x) => x.end > ed.selectionStart || q.slice(x.end, ed.selectionStart).trim()) : all;
        hlBox.innerHTML = global.SqlLint.paint(q, issues);
        if (typing && all.length !== issues.length) lintTimer = setTimeout(() => lint(false), 1100);
        const empty = !q.replace(/--[^\n]*/g, '').trim();
        const html = issues.length
          ? `<p class="sqe-lint-h">${issues.length === 1 ? 'Ada 1 bagian yang perlu dicek' : `Ada ${issues.length} bagian yang perlu dicek`}</p><ul>${issues.slice(0, 3).map((x, i) => `<li class="is-${x.level}"><button type="button" class="sqe-ln" data-go="${i}" aria-label="Ke baris ${x.line}">Baris ${x.line}</button><span>${esc(x.msg)}</span>${x.fix ? `<button type="button" class="sqe-fix" data-fix="${i}">${esc(x.fix.label)}</button>` : ''}</li>`).join('')}</ul>`
          : `<p class="sqe-lint-ok${empty || all.length ? ' is-idle' : ''}">${empty ? 'Mulai mengetik, misalnya sel, dan saran sintaks akan muncul.' : all.length ? 'Lanjutkan menulis…' : 'Penulisan sudah rapi. Silakan jalankan.'}</p>`;
        if (lintBox.dataset.h !== html) { lintBox.dataset.h = html; lintBox.innerHTML = html; }
      }
      const put = (q) => { ed.value = q; lint(false); };
      function applyFix({ start: a, end: b, text }) {
        ed.focus(); ed.setSelectionRange(a, b);
        // execCommand menjaga Ctrl+Z tetap bekerja; setRangeText cadangannya.
        if (!document.execCommand(text ? 'insertText' : 'delete', false, text || undefined)) ed.setRangeText(text, a, b, 'end');
        lint(false);
      }
      /* Saran sintaks di bawah kursor: panah memilih, Enter atau Tab memasukkan, Esc menutup. */
      const sugBox = sec.querySelector('.sqe-sug');
      let sug = null; let pick = -1;
      const closeSug = () => { sug = null; sugBox.hidden = true; ed.removeAttribute('aria-activedescendant'); };
      function mark(i) {
        pick = i;
        [...sugBox.children].forEach((li, k) => { li.setAttribute('aria-selected', String(k === i)); });
        const li = sugBox.children[Math.max(i, 0)];
        sugBox.scrollTop = Math.min(li.offsetTop - 4, Math.max(sugBox.scrollTop, li.offsetTop + li.offsetHeight + 4 - sugBox.clientHeight));
        if (i < 0) ed.removeAttribute('aria-activedescendant'); else ed.setAttribute('aria-activedescendant', `${ed.id}-sug-${i}`);
      }
      function caretRect(at) {
        const walk = document.createTreeWalker(hlBox, NodeFilter.SHOW_TEXT);
        const r = document.createRange(); let left = at; let node;
        while ((node = walk.nextNode())) {
          if (left <= node.length) { r.setStart(node, left); r.setEnd(node, left); return r.getBoundingClientRect(); }
          left -= node.length;
        }
        return hlBox.getBoundingClientRect();
      }
      function openSug(force) {
        sug = ed.selectionStart === ed.selectionEnd ? global.SqlLint.suggest(ed.value, ed.selectionStart, lintTables, force) : null;
        if (!sug) { closeSug(); return; }
        const typed = ed.selectionStart - sug.start;
        sugBox.innerHTML = sug.items.map((x, i) => `<li role="option" id="${ed.id}-sug-${i}" data-i="${i}" aria-selected="false"><code>${typed && x.label.toLowerCase().startsWith(ed.value.slice(sug.start, sug.end).toLowerCase()) ? `<b>${esc(x.label.slice(0, typed))}</b>${esc(x.label.slice(typed))}` : esc(x.label)}</code><span>${esc(x.note)}</span><small>${x.kind}</small></li>`).join('');
        sugBox.hidden = false;
        const box = sugBox.parentElement.getBoundingClientRect(); const at = caretRect(sug.start);
        sugBox.style.top = `${Math.round(at.bottom - box.top + 4)}px`;
        sugBox.style.left = `${Math.round(Math.max(8, Math.min(at.left - box.left - 12, box.width - sugBox.offsetWidth - 8)))}px`;
        mark(sug.quiet ? -1 : 0);
      }
      function take(i) {
        const x = sug.items[i]; const a = x.from; const b = sug.end;
        closeSug();
        applyFix({ start: a, end: b, text: x.text });
        if (x.back) ed.setSelectionRange(ed.selectionStart - x.back, ed.selectionStart - x.back);
        if (x.back) openSug(false); else closeSug();
      }
      ed.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.code === 'Space') { e.preventDefault(); openSug(true); return; }
        if (!sug || e.isComposing) return;
        const n = sug.items.length;
        if (e.ctrlKey || e.metaKey || e.altKey) { if (e.key === 'Enter') closeSug(); return; }
        if (e.key === 'ArrowDown') { e.preventDefault(); mark((pick + 1) % n); }
        else if (e.key === 'ArrowUp' && pick >= 0) { e.preventDefault(); mark((pick + n - 1) % n); }
        else if ((e.key === 'Enter' && pick >= 0 && !e.shiftKey) || (e.key === 'Tab' && !e.shiftKey)) { e.preventDefault(); take(Math.max(pick, 0)); }
        else if (e.key === 'Escape') { e.preventDefault(); closeSug(); }
        else if (/^(Arrow|Home|End|Page)/.test(e.key) || e.key === 'Enter') closeSug();
      });
      // Kurung tutup dari saran fungsi dilewati, bukan digandakan.
      ed.addEventListener('beforeinput', (e) => {
        const at = ed.selectionStart;
        if (e.data !== ')' || at !== ed.selectionEnd || ed.value[at] !== ')' || ed.value.split('(').length !== ed.value.split(')').length) return;
        e.preventDefault(); ed.setSelectionRange(at + 1, at + 1); closeSug();
      });
      sugBox.addEventListener('mousedown', (e) => e.preventDefault());
      sugBox.addEventListener('click', (e) => { const li = e.target.closest('li'); if (li && sug) take(Number(li.dataset.i)); });
      ed.addEventListener('mousedown', closeSug);
      ed.addEventListener('input', (e) => { lint(true); if (/^(insert(Text|CompositionText)|deleteContentBackward)$/.test(e.inputType || '')) openSug(false); else closeSug(); });
      // Ditunda: daftar saran yang tumbuh saat blur menggeser tombol Jalankan sebelum kliknya selesai.
      ed.addEventListener('blur', () => { closeSug(); setTimeout(() => lint(false), 250); });
      lintBox.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
      lintBox.addEventListener('click', (e) => {
        const f = e.target.closest('[data-fix]'); const g = e.target.closest('[data-go]');
        if (f) applyFix(issues[Number(f.dataset.fix)].fix);
        else if (g) { const x = issues[Number(g.dataset.go)]; ed.focus(); ed.setSelectionRange(x.start, x.end); }
      });
      lint(false);

      function drawViz() {
        const host = pane('viz');
        if (!host || host.hidden || vizQ === lastQ) return;
        vizQ = lastQ;
        const use = usedTables(lastQ);
        Promise.all([engine(), import('./sqlviz.js')]).then(([SQL]) => {
          const el = document.createElement('div');
          host.replaceChildren(el);
          global.SqlViz.mount(el, { type: 'er', use, title: use.length ? `Tabel yang dipakai: ${use.join(', ')}` : 'Struktur database', desc: 'Tabel yang tidak dipakai query diredupkan. Klik nama tabel untuk melihat isinya, atau klik relasi untuk melihat kolom penghubungnya.' }, { SQL, schema });
        });
      }
      function tab(k, focus) {
        sec.querySelectorAll('.sqe-tab').forEach((b) => { const on = b.dataset.tab === k; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
        sec.querySelectorAll('.sqe-pane').forEach((p) => { p.hidden = p.dataset.pane !== k; });
        if (k === 'viz') drawViz();
      }
      const legend = (cls, text) => `<p class="sqe-legend"><span class="${cls}" aria-hidden="true"></span>${text}</p>`;
      if (task) {
        engine().then((SQL) => { want = runSql(SQL, schema, task.solution); pane('want').innerHTML = tableHTML(want); },
          () => { pane('want').innerHTML = '<p class="sql-msg">Mesin SQL gagal dimuat. Periksa koneksi lalu muat ulang halaman.</p>'; });
      }

      async function exec(check) {
        const q = ed.value.trim();
        if (!q) { say('info', 'Tulis query dulu.'); return; }
        busy(true);
        say('info', 'Menjalankan…');
        let SQL;
        try { SQL = await engine(); } catch (e) { busy(false); say('bad', 'Mesin SQL gagal dimuat. Periksa koneksi lalu coba lagi.'); return; }
        busy(false);
        let res;
        try { res = runSql(SQL, schema, q); } catch (e) {
          out.innerHTML = '<p class="sql-msg">Belum ada hasil.</p>';
          tab('out');
          lint(false);
          say('bad', `<strong>Query belum bisa dijalankan.</strong> ${esc(global.SqlLint.explain(e.message || String(e), lintTables))}`);
          return;
        }
        lastQ = q;
        const comparable = check && want && res.columns.length === want.columns.length;
        const [mine, theirs] = comparable ? diffRows(res, want) : [[], []];
        out.innerHTML = tableHTML(res, 100, mine) + (mine.some(Boolean) ? legend('is-extra', 'Baris bertanda merah tidak ada di hasil yang diminta.') : '');
        if (want) pane('want').innerHTML = tableHTML(want, 100, theirs) + (theirs.some(Boolean) ? legend('is-miss', 'Baris bertanda kuning belum muncul di hasilmu.') : '');
        tab('out');
        if (!check) { fb.className = 'feedback'; fb.innerHTML = ''; return; }
        if (sameResult(res, want, task.ordered)) {
          say('ok', '<strong>Benar.</strong> Hasilnya sesuai yang diminta.');
          onSolved();
        } else {
          const why = res.columns.length !== want.columns.length
            ? `Jumlah kolom belum sesuai: hasilmu ${res.columns.length}, yang diminta ${want.columns.length}.`
            : res.values.length !== want.values.length
              ? `Jumlah baris belum sesuai: hasilmu ${res.values.length}, yang diminta ${want.values.length}.`
              : !mine.some(Boolean) ? 'Barisnya sudah sama, tetapi urutannya belum. Periksa ORDER BY.' : 'Isinya belum sama persis. Periksa nilai di tiap kolom.';
          say('bad', `<strong>Belum tepat.</strong> ${why} Bandingkan dengan tab <b>Hasil diharapkan</b>.`);
        }
      }

      ed.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); exec(false); } });
      sec.querySelector('.sqe-tabs').addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const tabs = [...sec.querySelectorAll('.sqe-tab')];
        const i = tabs.indexOf(document.activeElement);
        if (i < 0) return;
        e.preventDefault();
        tab(tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length].dataset.tab, true);
      });
      sec.addEventListener('click', (e) => {
        const t = e.target.closest('.sqe-tab');
        if (t) { tab(t.dataset.tab); return; }
        const b = e.target.closest('[data-act]');
        if (!b) return;
        const act = b.dataset.act;
        if (act === 'run') exec(false);
        else if (act === 'check') exec(true);
        else if (act === 'reset') { put(start); ed.focus(); fb.className = 'feedback'; fb.innerHTML = ''; }
        else if (act === 'hint') say('info', `<strong>Petunjuk:</strong> ${esc(task.hint)}`);
        else if (act === 'sol') { put(task.solution); say('info', 'Kunci jawaban dimasukkan ke editor. Tekan <strong>Cek jawaban</strong> untuk melihat hasilnya.'); }
      });
      return { exec, put };
    }

    /** Daftar tabel + kolomnya (PK/FK ditandai), untuk panel samping. */
    function fillSchema(el, tr) {
      engine().then((SQL) => {
        const db = new SQL.Database();
        try {
          db.run(tr.schema);
          const q = (s) => { const r = db.exec(s); return r.length ? r[0].values : []; };
          el.innerHTML = tr.tables.map(([name, note]) => {
            const fks = q(`PRAGMA foreign_key_list(${name})`).map((r) => r[3]);
            const n = q(`SELECT COUNT(*) FROM ${name}`)[0][0];
            return `<li class="qw-tbl"><p><button type="button" class="qw-tbl-n" data-table="${name}" title="Tampilkan isi tabel ${name}">${name}</button><small>${n} baris</small></p>
              <p class="qw-tbl-d">${esc(note)}</p>
              <p class="qw-cols">${q(`PRAGMA table_info(${name})`).map((r) => `<span class="${r[5] ? 'is-pk' : fks.includes(r[1]) ? 'is-fk' : ''}">${esc(r[1])}</span>`).join('')}</p></li>`;
          }).join('');
        } finally { db.close(); }
      }, () => { el.innerHTML = '<li class="sql-msg">Mesin SQL gagal dimuat.</li>'; });
    }
    const schemaBox = (open) => `<details class="qw-card qw-schema"${open ? ' open' : ''}><summary>Skema database <span>${T.sql.tables.length} tabel</span></summary>
      <p class="qw-legend"><span class="is-pk">PK</span> nomor unik tiap baris <span class="is-fk">FK</span> penunjuk ke tabel lain</p><ul class="qw-tbls"><li class="sql-msg">Memuat…</li></ul></details>`;

    const courseCard = (tr, c) => {
      const total = lessonsOf(c).length;
      const done = courseDone(tr, c);
      return `<li data-level="${c.level}"><a class="lh-card" href="${courseHref(tr, c)}">
        <span class="tr-art">${global.Covers.svg(c.id)}</span>
        <span class="lh-body">
          <span class="lh-badges">${badge(c)}<span class="lh-badge">${LEVELS[c.level]}</span></span>
          <span class="lh-t">${esc(c.title)}</span>
          <span class="lh-d">${esc(c.desc)}</span>
        </span>
        <span class="lh-foot"><span>${c.chapters.length} bab, ${total} pelajaran</span><span class="tr-state${done ? (done === total ? ' is-done' : ' is-on') : ''}">${done === total ? 'Selesai' : done ? `${done} dari ${total}` : 'Belum mulai'}</span></span>
      </a></li>`;
    };

    /* ---------- Beranda produk ---------- */
    // Galeri visual: [kelompok, [[label, pertanyaan, id pelajaran, urutan visual]]]
    const SQL_GALLERY = [
      ['Kenalan', [['Peta tabel', 'Data toko ini disimpan di mana saja?', 'omzet', 0], ['SELECT', 'Kolom mana yang mau ditampilkan?', 'kolom', 0], ['WHERE', 'Siapa saja pelanggan dari Jakarta?', 'where', 0], ['LIKE', 'Produk apa yang namanya mengandung kata tertentu?', 'like', 0], ['ORDER BY', 'Produk mana yang paling mahal?', 'urut', 0]]],
      ['Meringkas', [['GROUP BY', 'Ada berapa pelanggan di tiap kota?', 'group-by', 0], ['HAVING', 'Siapa yang belanja lebih dari sekali?', 'having', 0], ['CASE', 'Bagaimana memberi label otomatis?', 'case', 0]]],
      ['Menyambung', [['JOIN', 'Pesanan ini punya siapa?', 'inner-join', 1], ['LEFT JOIN', 'Siapa yang belum pernah belanja?', 'tanpa-pasangan', 0], ['Subquery', 'Produk mana yang harganya di atas rata-rata?', 'subquery', 0]]],
      ['Lanjutan', [['Per bulan', 'Bulan mana yang paling ramai?', 'tanggal-bulan', 0], ['RANK', 'Produk ini peringkat berapa?', 'rank', 0], ['Total berjalan', 'Sampai tanggal ini sudah berapa?', 'running-total', 0], ['LAG', 'Berapa jarak dari pesanan sebelumnya?', 'lag', 0]]],
    ];
    const SCM_GALLERY = [
      ['Stok', [['Titik pesan ulang', 'Kapan harus pesan lagi supaya tidak kehabisan?', 'rop', 0], ['Jumlah pesan', 'Sekali pesan sebaiknya berapa?', 'eoq', 0], ['Stok pengaman', 'Cadangannya perlu setebal apa?', 'safety-stock', 0], ['Kelas ABC', 'Barang mana yang harus diawasi ketat?', 'abc', 0]]],
      ['Rantai pasok', [['Tiga aliran', 'Apa saja yang mengalir dari kebun sampai pembeli?', 'apa-itu', 0], ['Efek cambuk', 'Kenapa pesanan makin ke hulu makin liar?', 'bullwhip', 0], ['Nilai pemasok', 'Pemasok mana yang sebaiknya dipilih?', 'menilai', 0]]],
      ['Gudang dan kirim', [['Tata gudang', 'Barang laku sebaiknya ditaruh di rak mana?', 'slotting', 0], ['Muatan truk', 'Truknya penuh karena berat atau karena ruang?', 'muatan', 0], ['Gudang transit', 'Lewat satu titik atau kirim langsung?', 'transit', 0]]],
      ['Rencana dan angka', [['Ramalan', 'Bulan depan kira-kira terjual berapa?', 'moving-average', 0], ['Leher botol', 'Stasiun mana yang menahan produksi?', 'leher-botol', 0], ['Kebutuhan bahan', 'Kapan bahan harus dipesan supaya jadwal jalan?', 'mrp', 0], ['Siklus kas', 'Uang tertahan berapa hari di stok?', 'siklus-kas', 0]]],
    ];
    const galleryHTML = (groups, label) => {
      const items = groups.flatMap(([, xs]) => xs);
      return `<div class="vg">
        <div class="vg-nav" role="tablist" aria-label="${label}">${groups.map(([name, xs]) => `<div class="vg-g" role="presentation"><p>${name}</p>${xs.map((x) => { const i = items.indexOf(x); return `<button type="button" role="tab" id="vg-t${i}" aria-controls="vg-p" data-i="${i}" aria-selected="${i === 0}" tabindex="${i ? -1 : 0}">${x[0]}</button>`; }).join('')}</div>`).join('')}</div>
        <div class="vg-stage" id="vg-p" role="tabpanel" aria-labelledby="vg-t0"></div>
      </div>`;
    };
    function wireGallery(tr, groups, lead) {
      const items = groups.flatMap(([, xs]) => xs);
      const { all } = nextLesson(tr);
      const stage = main.querySelector('.vg-stage');
      const nav = main.querySelector('.vg-nav');
      const show = (i, focus) => {
        const [, ask, id, k] = items[i];
        const { c, l } = all.find((x) => x.l.id === id);
        const v = [].concat(l.viz)[k];
        const cfg = { ...(typeof v === 'string' ? { type: v } : v), ask };
        nav.querySelectorAll('[role="tab"]').forEach((b) => { const on = Number(b.dataset.i) === i; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
        stage.setAttribute('aria-labelledby', `vg-t${i}`);
        stage.innerHTML = `${vizHosts([cfg])}<p class="vg-more">${lead} <a href="${lessonHref(tr, c, l)}">${esc(l.title)}</a> di materi ${esc(c.title)}.</p>`;
        mountViz(stage, [cfg], tr);
      };
      nav.addEventListener('click', (e) => { const b = e.target.closest('[role="tab"]'); if (b) show(Number(b.dataset.i)); });
      nav.addEventListener('keydown', (e) => {
        const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (!d) return;
        e.preventDefault();
        show((Number(document.activeElement.dataset.i) + d + items.length) % items.length, true);
      });
      show(0);
    }

    /** Isi beranda yang berbeda tiap produk; susunan halamannya sama. */
    const HOME = {
      sql: {
        title: 'Belajar SQL interaktif', h1: 'Belajar SQL sambil melihat <em>datanya bergerak.</em>',
        lede: 'Tulis query langsung di browser, pakai data sebuah toko kopi. Setiap perintah punya gambar yang bisa kamu putar, jadi kelihatan apa yang sebenarnya dikerjakan database.',
        try: 'Coba tulis query', who: 'seqi', label: 'Seqi, maskot Selaras SQL', say: 'Hai, aku Seqi. Tanya apa saja soal data, nanti aku ambilkan.',
        art: () => `<pre class="sqh-code" aria-hidden="true"><code>${global.SqlLint.paint("SELECT pl.nama, ps.tanggal\nFROM pelanggan pl\nJOIN pesanan ps\n  ON ps.pelanggan_id = pl.id\nWHERE ps.status = 'selesai';", [])}</code></pre>`,
        vis: ['Lihat cara kerja tiap perintah', 'Pilih perintahnya, lalu klik dan putar gambarnya. Semua memakai data toko kopi yang sama.', 'Pilih perintah SQL', 'Mau bisa menulis query-nya sendiri? Buka pelajaran'], gallery: SQL_GALLERY,
        job: ['Tes SQL untuk analis data dan staf laporan biasanya meminta menyaring, meringkas per kelompok, dan menyambung tabel. Ini urutan latihannya.', [
          ['sql/belajar/sql-join/inner-join', 'Kuasai JOIN', 'Menyambung pesanan dengan pelanggan, soal yang hampir selalu muncul di tes. Pelajaran ini contoh gratis dari materi berbayar.', 'Gratis', 'Buka pelajaran'],
          ['sql/latihan', 'Latih query di ruang kosong', 'Tulis SELECT, WHERE, dan GROUP BY sendiri pada database toko kopi tanpa takut merusak data.', 'Gratis', 'Buka ruang query'],
          ['sql/tantangan', 'Kerjakan kasus bisnis', 'Soal dari permintaan pemilik toko dan tim pemasaran, mirip studi kasus saat rekrutmen.', 'Mudah ke Sulit', 'Lihat Tantangan'],
          ['sertifikat', 'Ambil sertifikat', 'Lulus ujian 10 soal tiap materi, lalu pasang sertifikatnya di CV dan LinkedIn. Perekrut bisa mengecek kodenya.', 'Bukan sertifikasi resmi', 'Cara mendapatkannya'],
        ]],
        path: ['Sembilan materi, dari nol sampai laporan kantor', 'Kerjakan berurutan kalau masih baru. Kalau sudah pernah pakai SQL, langsung lompat ke yang kamu butuhkan.'],
        more: [['Ruang query', 'Tulis query apa saja tanpa takut merusak data.'], 'Soal kasus toko kopi, tiap soal memberi 20 sampai 50 XP.', ['bedah', 'Bedah Query', 'Tempel query apa saja, lihat urutan database mengerjakannya.']],
        moreArt: ['<code class="pv-ref">SELECT <b>nama</b> FROM <b>produk</b>;</code>', `<i class="pv-urut">${['FROM', 'WHERE', 'GROUP BY', 'SELECT', 'ORDER BY'].map((w, k) => `<code style="--i:${k}">${w}</code>`).join('')}</i>`],
      },
      scm: {
        title: 'Belajar Supply Chain interaktif', h1: 'Atur stok dan pengiriman <em>tanpa menebak.</em>',
        lede: 'Geser angkanya, lalu lihat stok menipis, truk terisi, dan biaya berubah. Dari kapan harus pesan lagi sampai membaca laporan gudang, dengan contoh yang dekat dengan toko dan kantor di Indonesia.',
        try: 'Buka kalkulator', who: 'kardi', label: 'Kardi, maskot Selaras Supply Chain', say: 'Halo, aku Kardi. Yuk cek gudangnya sebelum ada yang kehabisan barang.',
        art: () => `<div class="sch-card" aria-hidden="true"><p><strong>Stok beras, 30 hari</strong><span>Pesan lagi saat tinggal 40 karung</span></p>
          <svg viewBox="0 0 360 150"><path class="g" d="M0 20H360M0 60H360M0 140H360"/><path class="a" d="M0 24 L108 128 V32 L214 130 V28 L322 130 V32 L360 68 V140 H0Z"/><path class="l" d="M0 24 L108 128 V32 L214 130 V28 L322 130 V32 L360 68"/><path class="r" d="M0 100H360"/><circle cx="79" cy="100" r="5"/><circle cx="182" cy="100" r="5"/><circle cx="290" cy="100" r="5"/></svg></div>`,
        vis: ['Mainkan dulu, rumusnya belakangan', 'Pilih satu persoalan, lalu geser angkanya. Yang berubah langsung kelihatan di gambar.', 'Pilih persoalan rantai pasok', 'Mau tahu cara menghitungnya? Buka pelajaran'], gallery: SCM_GALLERY,
        job: ['Wawancara staf gudang, PPIC, dan purchasing sering menanyakan kapan memesan, berapa banyak, dan cara membaca KPI. Ini urutan latihannya.', [
          ['scm/belajar/scm-persediaan/biaya', 'Pahami biaya persediaan', 'Dasar sebelum menghitung EOQ dan titik pesan ulang. Pelajaran ini contoh gratis dari materi berbayar.', 'Gratis', 'Buka pelajaran'],
          ['scm/latihan', 'Hitung dengan angkamu', 'Kalkulator EOQ, reorder point, stok pengaman, dan muatan truk lengkap dengan langkahnya.', 'Gratis', 'Buka kalkulator'],
          ['scm/tantangan', 'Kerjakan kasus gudang', 'Soal hitungan dan keputusan dari toko, gudang, dan dapur produksi.', 'Mudah ke Sulit', 'Lihat Tantangan'],
          ['sertifikat', 'Ambil sertifikat', 'Lulus ujian 10 soal tiap materi, lalu pasang sertifikatnya di CV dan LinkedIn. Perekrut bisa mengecek kodenya.', 'Bukan sertifikasi resmi', 'Cara mendapatkannya'],
        ]],
        path: ['Tujuh materi, dari istilah dasar sampai distribusi', 'Kerjakan berurutan kalau masih baru. Kalau sudah kerja di gudang atau pembelian, langsung buka yang kamu butuhkan.'],
        more: [['Kalkulator', 'Enam hitungan yang sering dipakai, lengkap dengan langkahnya. Isi dengan angkamu sendiri.'], 'Kasus hitungan singkat dari toko, gudang, dan dapur produksi, 20 sampai 50 XP per soal.', ['cek-stok', 'Cek Stok', 'Tempel daftar barang dari Excel, langsung tahu mana yang harus dipesan hari ini.']],
        moreArt: ['<code class="pv-ref">EOQ = √(2 × <b>D</b> × <b>S</b> ÷ <b>H</b>)</code>', `<i class="pv-stok">${[78, 24, 56, 12, 64].map((w, k) => `<i${w < 30 ? ' class="is-low"' : ''} style="--i:${k};--w:${w}%"></i>`).join('')}</i>`],
      },
    };
    const BINTANG = { sql: '#6FA8FF', scm: '#FFC94A' };
    function home(tr) {
      const H = HOME[tr.id];
      const { all, next, start, doneL } = nextLesson(tr);
      main.innerHTML = `
        <div class="sqh">
          <section class="sqh-hero">
            <div class="container sqh-hero-in">
              <div class="sqh-copy">
                <h1 tabindex="-1">${H.h1}</h1>
                <p class="sqh-lede">${H.lede}</p>
                <p class="btns">
                  <a class="btn btn-primary btn-lg" href="${lessonHref(tr, start.c, start.l)}">${next ? (doneL ? 'Lanjutkan belajar' : 'Mulai belajar gratis') : 'Ulangi materi'} ${ARROW}</a>
                  <a class="btn btn-ghost btn-lg" href="#/${tr.id}/latihan">${H.try}</a>
                </p>
                <p class="sqh-count">${tr.courses.length} materi, ${all.length} pelajaran, dan ${tr.challenges.length} tantangan. ${doneL ? `Kamu sudah menyelesaikan ${doneL} pelajaran.` : 'Materi pertama gratis, plus satu pelajaran contoh dari materi berbayar.'}</p>
              </div>
              <div class="sqh-m">
                ${H.art()}
                <div class="sqh-seqi">${global.Mascot.svg('wave', { who: H.who, label: H.label })}<p>${H.say}</p></div>
              </div>
            </div>
          </section>
          <div class="container">
            <section class="sqh-sec" aria-labelledby="sqh-vis">
              <h2 class="lh-h2" id="sqh-vis">${H.vis[0]}</h2>
              <p class="lh-sub">${H.vis[1]}</p>
              ${galleryHTML(H.gallery, H.vis[2])}
            </section>
            <section class="sqh-sec" aria-labelledby="sqh-path">
              <h2 class="lh-h2" id="sqh-path">${H.path[0]}</h2>
              <p class="lh-sub">${H.path[1]}</p>
              <ol class="lh-grid">${tr.courses.map((c) => courseCard(tr, c)).join('')}</ol>
            </section>
            <section class="sqh-sec" aria-labelledby="sqh-job">
              <h2 class="lh-h2" id="sqh-job">Jalur siap tes kerja</h2>
              <p class="lh-sub">${H.job[0]}</p>
              <ol class="jalur">${H.job[1].map(([k, t, d, meta, cta], i) => `<li style="--i:${i}"><b class="jalur-n" aria-hidden="true">${i + 1}</b><h3>${t}</h3><p>${d}</p><p class="map-meta">${meta}</p><a class="map-link" href="#/${k}">${cta} ${ARROW}</a></li>`).join('')}</ol>
            </section>
            <section class="sqh-sec sqh-more">
              <a href="#/${tr.id}/latihan"><i class="petak-v" aria-hidden="true">${H.moreArt[0]}</i><strong>${H.more[0][0]}</strong><span>${H.more[0][1]}</span></a>
              <a href="#/${tr.id}/tantangan"><i class="petak-v" aria-hidden="true"><i class="pv-100">${tr.challenges.map((c, k) => `<i data-lv="${c.lv || c.level}" style="--i:${k}"></i>`).join('')}</i></i><strong>${tr.challenges.length} tantangan</strong><span>${H.more[1]}</span></a>
              <a href="#/${tr.id}/${H.more[2][0]}"><i class="petak-v" aria-hidden="true">${H.moreArt[1]}</i><strong>${H.more[2][1]}</strong><span>${H.more[2][2]}</span></a>
            </section>
          </div>
          ${global.SelarasPeta.langitJalur({ color: BINTANG[tr.id], groups: peta(tr.id) }, {
            judul: doneL ? `${doneL} dari ${all.length} bintang ${PRODUCTS[tr.id].name} menyala` : `Nyalakan bintang ${PRODUCTS[tr.id].name} pertamamu`,
            isi: 'Satu gugus satu materi, satu bintang satu pelajaran. Tiap pelajaran yang selesai menyalakan bintangnya.',
            tombol: `<a class="btn btn-lime" href="${lessonHref(tr, start.c, start.l)}">${next ? (doneL ? 'Lanjutkan belajar' : 'Mulai belajar gratis') : 'Ulangi materi'} ${ARROW}</a>`,
          })}
        </div>`;
      wireGallery(tr, H.gallery, H.vis[3]);
      return H.title;
    }

    /* ---------- Jawaban angka (SCM) ---------- */
    // Toleransi: kunci bulat harus tepat, kunci pecahan boleh dibulatkan satu angka di belakang koma.
    const near = (v, ans) => Math.abs(v - ans) <= (Math.abs(ans - Math.round(ans)) < 1e-9 ? 1e-6 : Math.max(0.051, Math.abs(ans) * 0.001));
    const readNum = (t) => global.ScmViz.parse(String(t).replace(/−/g, '-').replace(/^[^\d,.-]+|[^\d]+$/g, '').replace(/\s/g, ''));
    const numForm = (id) => `
      <div class="nq-row"><label class="visually-hidden" for="${id}">Jawaban kamu</label>
        <span class="nq-in"><input id="${id}" type="text" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="Jawaban"><span data-unit></span></span>
        <button type="submit" class="btn btn-primary">Cek jawaban</button>
        <button type="button" class="btn btn-ghost" data-hint aria-expanded="false" aria-controls="${id}-h">Petunjuk</button></div>
      <p class="nq-hint" id="${id}-h" hidden></p>
      <div class="feedback" role="status" aria-live="polite"></div>`;
    function wireNum(form, t, onOk) {
      const input = form.querySelector('input'); const fb = form.querySelector('.feedback');
      const hint = form.querySelector('.nq-hint'); const hb = form.querySelector('[data-hint]');
      let miss = 0;
      form.noValidate = true;
      form.querySelector('[data-unit]').textContent = t.unit;
      hint.textContent = t.hint;
      hb.addEventListener('click', () => { hint.hidden = !hint.hidden; hb.setAttribute('aria-expanded', String(!hint.hidden)); });
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const v = readNum(input.value);
        const ok = near(v, t.ans);
        if (Number.isFinite(v) && !ok) miss++;
        input.setAttribute('aria-invalid', String(!ok));
        fb.className = `feedback feedback--${ok ? 'ok' : 'bad'}`; bunyi(ok ? 'benar' : 'salah');
        if (ok) fb.innerHTML = `<strong>Benar.</strong> ${esc(t.explain)}`;
        else if (!Number.isFinite(v)) fb.textContent = 'Isi dengan angka, misalnya 1.250 atau 12,5.';
        else fb.innerHTML = `<strong>Belum tepat.</strong> ${miss < 2 ? 'Cek lagi hitungannya, atau buka petunjuk.' : '<button type="button" class="nq-show">Lihat pembahasan</button>'}`;
        if (ok) onOk(); else input.focus();
      });
      fb.addEventListener('click', (e) => { if (e.target.closest('.nq-show')) fb.innerHTML = `<strong>Pembahasan.</strong> ${esc(t.explain)} Tulis jawabannya di atas supaya tercatat.`; });
    }

    /* ---------- Cek Stok ---------- */
    function stockCheck() {
      const { c, l } = nextLesson(T.scm).all.find((x) => x.l.id === 'rop');
      return global.SelarasStok.view(main, { esc, pageHero, lesson: { href: lessonHref(T.scm, c, l), title: l.title } });
    }

    /* ---------- Kalkulator SCM ---------- */
    function calculators(id) {
      const tr = T.scm; const { CALC, parse, num, tiles } = global.ScmViz;
      const cur = id ? CALC.find((c) => c.id === id) : CALC[0];
      if (!cur) return null;
      const found = nextLesson(tr).all.find(({ l }) => l.id === cur.lesson);
      const field = (f) => `<label class="fld"><span>${f.label}${f.unit ? ` <small>${f.unit}</small>` : ''}</span>${f.opts
        ? `<select name="${f.k}">${f.opts.map(([v, l]) => `<option value="${v}"${v === f.val ? ' selected' : ''}>${l}</option>`).join('')}</select>`
        : `<input name="${f.k}" type="text" inputmode="decimal" autocomplete="off" value="${typeof f.val === 'number' ? num(f.val) : f.val}">`}</label>`;
      main.innerHTML = `
        <div class="qw">
          <header class="qw-intro">
            <h1 tabindex="-1">Kalkulator supply chain</h1>
            <p>Ganti angkanya dengan data tokomu. Hasil dan langkah hitungnya ikut berubah, dan tidak ada data yang dikirim ke mana pun.</p>
            <span class="qw-intro-m" aria-hidden="true">${global.Mascot.svg('point', { who: 'kardi' })}</span>
          </header>
          <div class="qw-grid">
            <aside class="qw-side"><nav class="qw-card" aria-label="Pilih kalkulator">
              <ul class="qw-ex cl-nav">${CALC.map((c, i) => `<li><a href="#/scm/latihan/${c.id}"${c === cur ? ' aria-current="page"' : ''}><span>${i + 1}</span><b>${c.name}<small>${c.ask}</small></b></a></li>`).join('')}</ul>
            </nav></aside>
            <section class="qw-main" aria-labelledby="cl-h">
              <div class="qw-card cl">
                <h2 id="cl-h">${cur.ask}</h2>
                <form class="cl-f" novalidate>
                  ${cur.text ? `<label class="fld cl-w"><span>${cur.text[1]}</span><textarea name="${cur.text[0]}" rows="${cur.text[2].split('\n').length > 1 ? 8 : 3}" autocomplete="off" spellcheck="false">${cur.text[2]}</textarea></label>` : ''}
                  ${(cur.fields || []).map(field).join('')}
                </form>
                <div class="cl-out cl-awal"></div>
              </div>
              ${cur.id === 'rop' ? '<p class="vg-more">Barangnya banyak? Isi sekaligus di <a href="#/scm/cek-stok">Cek Stok</a>.</p>' : ''}
              ${found ? `<p class="vg-more">Rumusnya dibahas di pelajaran <a href="${lessonHref(tr, found.c, found.l)}">${esc(found.l.title)}</a>, materi ${esc(found.c.title)}.</p>` : ''}
            </section>
          </div>
        </div>`;
      const form = main.querySelector('.cl-f'); const out = main.querySelector('.cl-out');
      const run = () => {
        const v = {}; let err = '';
        for (const f of cur.fields || []) {
          const el = form.elements[f.k];
          v[f.k] = f.opts ? el.value : parse(el.value);
          const bad = !f.opts && !(Number.isFinite(v[f.k]) && (f.zero ? v[f.k] >= 0 : v[f.k] > 0));
          if (!f.opts) el.setAttribute('aria-invalid', String(bad));
          if (bad && !err) err = `${f.label} harus berupa angka${f.zero ? ', minimal nol' : ' lebih dari nol'}.`;
        }
        if (cur.text) v[cur.text[0]] = form.elements[cur.text[0]].value;
        try {
          if (err) throw new Error(err);
          const r = cur.run(v, Math.max(260, out.clientWidth));
          out.innerHTML = `<p class="cl-main" role="status">${esc(r.main)}</p>${tiles(r.tiles)}${r.pic ? `<div class="cl-pic">${r.pic}</div>` : ''}${r.extra || ''}
            ${r.steps ? `<div class="cl-steps"><h3>Cara hitungnya</h3><ol>${r.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></div>` : ''}<p class="vz-note">${esc(r.tip)}</p>`;
        } catch (e) { out.innerHTML = `<p class="feedback feedback--bad" role="status">${esc(e.message)}</p>`; }
      };
      form.addEventListener('submit', (e) => e.preventDefault());
      form.addEventListener('input', () => { out.classList.remove('cl-awal'); run(); });
      run();
      return id ? cur.name : 'Kalkulator supply chain';
    }

    /* ---------- Bedah Query ---------- */
    // Query yang dibawa antar halaman. Sengaja lewat memori, bukan alamat halaman.
    let draft = ''; let toExplain = '';
    let peekDb = null;
    /** Isi tabel contoh setelah tiap langkah. Satu database yang hanya bisa dibaca, dipakai berulang. */
    async function stepRows(list) {
      const SQL = await engine();
      if (!peekDb) { peekDb = new SQL.Database(); peekDb.run(T.sql.schema); peekDb.run('PRAGMA query_only = ON'); }
      return list.map((sql) => {
        let st = null;
        try {
          st = peekDb.prepare(sql);
          const values = [];
          // shortcut: berhenti di 20.000 baris, naikkan kalau tabel contohnya membesar.
          while (values.length < 20000 && st.step()) values.push(st.get());
          return { columns: st.getColumnNames(), values };
        } catch (e) { return { error: e.message || String(e) }; } finally { if (st) st.free(); }
      });
    }
    function bedahQuery() {
      const tr = T.sql;
      const page = global.SelarasBedahQuery;
      if (toExplain) { page.state.src = toExplain; toExplain = ''; }
      const byName = Object.fromEntries(tr.examples);
      const { all } = nextLesson(tr);
      return page.view(main, {
        esc, pageHero, tables: lintTables, tableNames: 'Kopi Selaras', tableHTML, rows: stepRows,
        contoh: [['Omzet per produk', 'Omzet per produk'], ['Saring kelompok', 'Saring kelompok (HAVING)'], ['Belum pernah pesan', 'LEFT JOIN + IS NULL'], ['Subquery', 'Subquery pembanding'], ['CTE', 'CTE (WITH)'], ['Peringkat per kategori', 'Peringkat per kategori']]
          .map(([label, key]) => [label, byName[key]]),
        lessonLink: (id) => { const x = all.find(({ l }) => l.id === id); return `<a href="${lessonHref(tr, x.c, x.l)}">Pelajaran: ${esc(x.l.title)}</a>`; },
        send: (q) => { draft = q; },
      });
    }

    /* ---------- Latihan: ruang query bebas ---------- */
    function playground() {
      const tr = T.sql;
      const start = draft || tr.examples[0][1];
      draft = '';
      main.innerHTML = `
        <div class="qw">
          <header class="qw-intro">
            <h1 tabindex="-1">Ruang query</h1>
            <p>Tulis query apa saja pada database Kopi Selaras. Database dibuat ulang setiap kali query dijalankan, jadi <code>DELETE</code> atau <code>DROP</code> pun aman dicoba.</p>
            <span class="qw-intro-m" aria-hidden="true">${global.Mascot.svg('point', { who: 'seqi' })}</span>
          </header>
          <div class="qw-grid">
            <aside class="qw-side">
              <section class="qw-card">
                <h2 class="qw-h">Contoh query</h2>
                <ul class="qw-ex">${tr.examples.map(([label], i) => `<li><button type="button" data-ex="${i}" aria-pressed="${tr.examples[i][1] === start}"><span>${i + 1}</span>${esc(label)}</button></li>`).join('')}</ul>
              </section>
              ${schemaBox(!global.matchMedia('(max-width: 979.98px)').matches)}
            </aside>
            <section class="qw-main" aria-label="Editor query">${editorHTML('sqp-ed', start, { viz: true })}</section>
          </div>
        </div>`;
      const sec = main.querySelector('.qw-main');
      const { exec, put: write } = wireSql(sec, tr.schema, null);
      const put = (q) => { write(q); exec(false); };
      sec.querySelector('[data-bedah]').addEventListener('click', () => { toExplain = sec.querySelector('.sql-ed').value; });
      fillSchema(main.querySelector('.qw-tbls'), tr);
      main.querySelector('.qw-side').addEventListener('click', (e) => {
        const b = e.target.closest('[data-ex]');
        if (b) {
          main.querySelectorAll('[data-ex]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
          put(tr.examples[Number(b.dataset.ex)][1]);
          if (global.matchMedia('(max-width: 979.98px)').matches) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
        const t = e.target.closest('[data-table]');
        if (t) put(`SELECT *\nFROM ${t.dataset.table};`);
      });
      exec(false);
      return 'Ruang query SQL';
    }

    /* ---------- Tantangan ---------- */
    const chOpen = (c) => c.level === 'mudah' || isPro();
    const chDone = (tr, c) => !!(Points && Points.has(chKey(tr, c)));
    const CH_LEDE = { sql: 'Soal mandiri dari kasus toko kopi', scm: 'Kasus hitungan dari toko, gudang, dan dapur produksi' };
    const chViews = {}; // diingat selama halaman terbuka, jadi kembali dari satu soal tidak mulai dari awal
    function challenges(tr) {
      const chView = chViews[tr.id] = chViews[tr.id] || { lv: '', st: '', q: '', page: 1 };
      const list = tr.challenges;
      const lvls = Object.keys(CH_LEVELS);
      const todo = list.find((c) => !chDone(tr, c) && chOpen(c));
      const seg = (f, v, label) => `<button type="button" class="ref-cat" data-f="${f}" data-v="${v}" aria-pressed="${chView[f] === v}">${label}</button>`;
      main.innerHTML = `
        <div class="container chl">
          ${pageHero({ kind: `t${tr.id}`, title: `Tantangan ${PRODUCTS[tr.id].name}`, lede: `${CH_LEDE[tr.id]}, jawabannya dicek otomatis. Tingkat Mudah gratis, Sedang dan Sulit bagian dari paket Pro.`,
            facts: [[list.length, 'tantangan'], [list.filter((c) => c.level === 'mudah').length, 'gratis'], [list.reduce((n, c) => n + c.xp, 0), 'XP tersedia']] })}
          <div class="chl-grid">
            <div class="chl-main">
              <div class="chl-filter">
                <label class="chl-search"><span class="visually-hidden">Cari tantangan</span><input type="search" placeholder="Cari tantangan" autocomplete="off" value="${esc(chView.q)}"></label>
                <div class="tr-filter" role="group" aria-label="Saring tingkat">${seg('lv', '', 'Semua')}${lvls.map((lv) => seg('lv', lv, CH_LEVELS[lv])).join('')}</div>
                <div class="tr-filter" role="group" aria-label="Saring status">${seg('st', 'todo', 'Belum dikerjakan')}${seg('st', 'done', 'Selesai')}</div>
              </div>
              <ol class="chl-list"></ol>
              <p class="tr-empty" hidden>Tidak ada tantangan yang cocok dengan saringan ini.</p>
              <nav class="pgn" aria-label="Halaman tantangan"></nav>
            </div>
            <aside class="chl-side">
              ${progressCard('Progres kamu', lvls.map((lv) => { const xs = list.filter((c) => c.level === lv); return { label: CH_LEVELS[lv], cls: `lv-${lv}`, done: xs.filter((c) => chDone(tr, c)).length, total: xs.length }; }), 'tantangan selesai')}
              ${todo ? `<a class="chl-go" href="#/${tr.id}/tantangan/${todo.id}"><span>${list.some((c) => chDone(tr, c)) ? 'Lanjut mengerjakan' : 'Mulai dari sini'}</span><strong>${esc(todo.title)}</strong>${ARROW}</a>` : ''}
            </aside>
          </div>
        </div>`;
      const per = global.matchMedia('(max-width: 640px)').matches ? 8 : 12;
      const ol = main.querySelector('.chl-list');
      const pager = main.querySelector('.pgn');
      const draw = () => {
        const hit = list.map((c, i) => [c, i]).filter(([c]) => (!chView.lv || c.level === chView.lv) && (!chView.st || chDone(tr, c) === (chView.st === 'done')) && (!chView.q || `${c.title} ${c.story}`.toLowerCase().includes(chView.q)));
        const pages = Math.max(1, Math.ceil(hit.length / per));
        chView.page = Math.min(chView.page, pages);
        const from = (chView.page - 1) * per;
        ol.innerHTML = hit.slice(from, from + per).map(([c, i]) => `
          <li><a class="chl-row" href="#/${tr.id}/tantangan/${c.id}">
            <span class="chl-ck${chDone(tr, c) ? ' is-done' : ''}" aria-hidden="true">${chDone(tr, c) ? CHECK : i + 1}</span>
            <span class="chl-b">
              <strong>${esc(c.title)}</strong>
              <span class="chl-meta"><span class="lv-dot lv-${c.level}">${CH_LEVELS[c.level]}</span><span>${c.xp} XP</span>${c.topic ? `<span>${c.topic}</span>` : ''}${chDone(tr, c) ? '<span class="chl-ok">Selesai</span>' : chOpen(c) ? '' : `<span class="chl-lock">${LOCK} Pro</span>`}</span>
            </span></a></li>`).join('');
        main.querySelector('.tr-empty').hidden = hit.length > 0;
        pager.hidden = pages < 2;
        // Di ponsel hanya halaman pertama, terakhir, dan tetangga halaman aktif yang tampil.
        const jauh = (p) => p !== 1 && p !== pages && Math.abs(p - chView.page) > 1;
        const btn = (p, label, aria, cur) => `<button type="button" data-p="${p}" aria-label="${aria}"${typeof label === 'number' && jauh(p) ? ' class="jauh"' : ''}${cur ? ' aria-current="page"' : ''}${p < 1 || p > pages ? ' disabled' : ''}>${label}</button>`;
        const nums = Array.from({ length: pages }, (_, k) => k + 1).map((p) => `${!jauh(p) && p > 1 && jauh(p - 1) ? '<i aria-hidden="true">…</i>' : ''}${btn(p, p, `Halaman ${p}`, p === chView.page)}`).join('');
        pager.innerHTML = `<p aria-live="polite">${hit.length ? `${from + 1}–${Math.min(from + per, hit.length)} dari ${hit.length}` : ''}</p><div>${btn(chView.page - 1, ARROW_L, 'Halaman sebelumnya')}${nums}${btn(chView.page + 1, ARROW, 'Halaman berikutnya')}</div>`;
      };
      main.querySelector('.chl-filter').addEventListener('click', (e) => {
        const b = e.target.closest('[data-f]');
        if (!b) return;
        const f = b.dataset.f;
        chView[f] = f === 'st' && chView.st === b.dataset.v ? '' : b.dataset.v;
        chView.page = 1;
        main.querySelectorAll(`[data-f="${f}"]`).forEach((x) => x.setAttribute('aria-pressed', String(chView[f] === x.dataset.v)));
        draw();
      });
      main.querySelector('.chl-search input').addEventListener('input', (e) => { chView.q = e.target.value.trim().toLowerCase(); chView.page = 1; draw(); });
      pager.addEventListener('click', (e) => {
        const b = e.target.closest('[data-p]');
        if (!b) return;
        chView.page = Number(b.dataset.p); draw();
        const cur = pager.querySelector('[aria-current]');
        if (cur) cur.focus({ preventScroll: true });
        const top = main.querySelector('.chl-main').getBoundingClientRect().top;
        if (top < 0) global.scrollBy({ top: top - 80 });
      });
      draw();
      return `Tantangan ${PRODUCTS[tr.id].name}`;
    }

    function challenge(tr, id) {
      const list = tr.challenges;
      const i = list.findIndex((x) => x.id === id);
      const c = list[i];
      if (!c) return null;
      const prev = list[i - 1]; const next = list[i + 1];
      const pn = (x, dir, label) => (x ? `<a class="qw-pn-b" href="#/${tr.id}/tantangan/${x.id}" aria-label="${label}: ${esc(x.title)}" title="${esc(x.title)}">${dir}</a>` : `<span class="qw-pn-b is-off" aria-hidden="true">${dir}</span>`);
      const top = `
        <div class="qw-top">
          <a class="qw-back" href="#/${tr.id}/tantangan">${ARROW_L}<span>Semua tantangan</span></a>
          <p class="qw-tt"><small>Tantangan ${i + 1}/${list.length} · ${CH_LEVELS[c.level]}</small><strong>${esc(c.title)}</strong></p>
          <nav class="qw-pn" aria-label="Tantangan lain">${pn(prev, chev('M10 4L6 8l4 4'), 'Sebelumnya')}${pn(next, chev('M6 4l4 4-4 4'), 'Berikutnya')}</nav>
          <span class="qw-bar" aria-hidden="true"><span style="width:${pct(i + 1, list.length)}%"></span></span>
        </div>`;
      const brief = `
        <article class="qw-card qw-brief">
          <p class="chl-meta"><span class="lv-tag lv-${c.level}">${CH_LEVELS[c.level]}</span><span>+${c.xp} XP</span>${chDone(tr, c) ? '<span class="chl-ok">Selesai</span>' : ''}</p>
          <h1 tabindex="-1">${esc(c.title)}</h1>
          <p class="qw-story">${esc(c.story)}</p>
          <h2 class="qw-h">Tugas</h2>
          <div class="tk-prompt">${c.prompt}</div>
        </article>`;
      if (!chOpen(c)) {
        if (global.Track) global.Track('paywall_viewed', { product: tr.id, kind: 'challenge', item: c.id });
        main.innerHTML = `<div class="qw">${top}<div class="qw-grid"><aside class="qw-side">${brief}</aside>
          <section class="qw-main qw-locked locked-main"><span class="locked-art" aria-hidden="true">${global.Mascot.scene('kunci', tr.id === 'sql' ? 'seqi' : 'kardi')}</span><h2>Tantangan ini bagian dari paket Pro</h2><p>Tantangan tingkat Mudah bisa dikerjakan gratis.</p>
          <p class="btns"><a class="btn btn-primary" href="#/${tr.id}/harga">Lihat paket</a> <a class="btn btn-ghost" href="#/${tr.id}/tantangan">Kembali ke daftar</a></p></section></div></div>`;
        return c.title;
      }
      const onward = `<div class="qw-next" hidden>${next ? `<a class="btn btn-primary" href="#/${tr.id}/tantangan/${next.id}">Tantangan berikutnya ${ARROW}</a>` : `<a class="btn btn-primary" href="#/${tr.id}/tantangan">Kembali ke daftar</a>`}</div>`;
      if (tr.kind !== 'sql') {
        main.innerHTML = `<div class="qw">${top}<div class="qw-grid"><aside class="qw-side">${brief}</aside>
          <section class="qw-main" aria-labelledby="nq-h"><form class="qw-card nq"><h2 id="nq-h">Jawaban kamu</h2>
            <p class="nq-tip">Hitung dulu di kertas, spreadsheet, atau <a href="#/scm/latihan">kalkulator</a>. Angka pecahan boleh dibulatkan satu angka di belakang koma.</p>${numForm('nq-ch')}</form>
            ${onward}</section></div></div>`;
        wireNum(main.querySelector('.nq'), c, () => { award(chKey(tr, c)); main.querySelector('.qw-next').hidden = false; });
        return c.title;
      }
      main.innerHTML = `
        <div class="qw">
          ${top}
          <div class="qw-grid">
            <aside class="qw-side">${brief}${schemaBox(false)}</aside>
            <section class="qw-main" aria-label="Editor jawaban">
              ${editorHTML('ch-ed', c.start, { check: true, viz: true })}
              ${onward}
            </section>
          </div>
        </div>`;
      const sec = main.querySelector('.qw-main');
      const { put } = wireSql(sec, tr.schema, c, () => { award(chKey(tr, c)); sec.querySelector('.qw-next').hidden = false; });
      const det = main.querySelector('.qw-schema');
      det.addEventListener('toggle', () => { if (det.open && !det.dataset.ready) { det.dataset.ready = '1'; fillSchema(det.querySelector('.qw-tbls'), tr); } });
      det.addEventListener('click', (e) => {
        const t = e.target.closest('[data-table]');
        if (!t) return;
        put(`SELECT *\nFROM ${t.dataset.table};`);
        sec.querySelector('[data-act="run"]').click();
      });
      return c.title;
    }

    /* ---------- Daftar kursus ---------- */
    function hub(trackId) {
      const tr = T[trackId];
      const { all, next, start, doneL } = nextLesson(tr);
      const started = doneL > 0;

      const projectCard = (p) => {
        const done = projectDone(tr, p);
        const after = tr.courses.find((c) => c.id === p.after);
        return `<li data-level="${p.level}"><a class="lh-card" href="#/${tr.id}/proyek/${p.id}">
          <span class="lh-body">
            <span class="lh-badges">${badge(p)}<span class="lh-badge">${LEVELS[p.level]}</span>${done ? '<span class="lh-badge is-done">Selesai</span>' : ''}</span>
            <span class="lh-t">${esc(p.title)}</span>
            <span class="lh-d">${esc(p.desc)}</span>
            ${after ? `<span class="lh-after">Setelah ${esc(after.title)}</span>` : ''}
          </span>
          <span class="lh-foot"><span>${p.tasks.length} blok</span><span>${done ? 'Selesai' : 'Belum dikerjakan'}</span></span>
        </a></li>`;
      };
      const startOpen = canOpen(start.c);

      main.innerHTML = `
        <div class="container learn-hub">
          <div class="hb">
            <div class="hb-l">
              <header class="hb-head">
                <span class="hb-m">${global.Mascot.svg(doneL ? 'cheer' : 'wave', { who: tr.id === 'sql' ? 'seqi' : 'kardi', label: tr.id === 'sql' ? 'Seqi, maskot Selaras SQL' : 'Kardi, maskot Selaras Supply Chain' })}</span>
                <div><h1 class="lh-title" tabindex="-1">${esc(tr.title)}</h1><p class="lh-lede">${esc(tr.lede)}</p></div>
              </header>
              <a class="lh-start tr-start" href="${lessonHref(tr, start.c, start.l)}">
                <span class="lh-start-t">
                  <span class="lh-k">${next ? (started ? 'Lanjutkan belajar' : 'Mulai dari sini') : 'Semua pelajaran selesai'}</span>
                  <strong>${esc(start.l.title)}</strong>
                  <span class="lh-start-d">${esc(start.c.title)}, tingkat ${LEVELS[start.c.level].toLowerCase()}${startOpen ? '' : ' (perlu paket Pro)'}</span>
                </span>
                <span class="btn btn-primary">${next ? (started ? 'Lanjutkan' : 'Mulai') : 'Ulangi'} ${ARROW}</span>
              </a>
            </div>
            ${progressCard('Progres kamu', Object.entries(LEVELS).map(([lv, label]) => { const xs = all.filter(({ c }) => c.level === lv); return { label, cls: `lv-${{ pemula: 'mudah', menengah: 'sedang', lanjutan: 'sulit' }[lv]}`, done: xs.filter(({ c, l }) => lessonDone(tr, c, l)).length, total: xs.length }; }).filter((g) => g.total), 'pelajaran selesai')}
          </div>
          <div class="tr-filter" role="group" aria-label="Saring tingkat kesulitan">
            <button type="button" class="ref-cat" data-lv="" aria-pressed="true">Semua</button>
            ${Object.keys(LEVELS).map((lv) => `<button type="button" class="ref-cat" data-lv="${lv}" aria-pressed="false">${LEVELS[lv]}</button>`).join('')}
          </div>
          <section aria-labelledby="tr-kursus">
            <h2 class="lh-h2" id="tr-kursus">${tr.courses.length} materi</h2>
            <p class="lh-sub">Urut dari yang paling dasar. Ikuti urutannya kalau kamu baru mulai.</p>
            <ol class="lh-grid" data-grid>${tr.courses.map((c) => courseCard(tr, c)).join('')}</ol>
          </section>
          <section aria-labelledby="tr-proyek" class="tr-sec">
            <h2 class="lh-h2" id="tr-proyek">${tr.projects.length} proyek</h2>
            <p class="lh-sub">Kasus yang lebih panjang untuk menguji apa yang sudah kamu pelajari.</p>
            <ul class="lh-grid" data-grid>${tr.projects.map(projectCard).join('')}</ul>
          </section>
          <a class="lh-cert" href="#/sertifikat">
            <span class="lh-cert-m">${global.Mascot.badge(tr.id === 'sql' ? 'db' : 'box')}</span>
            <span class="lh-cert-t"><strong>Sertifikat tiap materi</strong><span>Tamatkan satu materi, lulus ujian 10 soal, dan sertifikatnya terbit atas namamu. Pasang di CV atau LinkedIn; perekrut bisa mengecek kodenya.</span></span>
            ${ARROW}
          </a>
          <p class="tr-empty" hidden>Belum ada kursus atau proyek di tingkat ini.</p>
        </div>`;

      const btns = main.querySelectorAll('.tr-filter .ref-cat');
      btns.forEach((b) => b.addEventListener('click', () => {
        const lv = b.dataset.lv;
        btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        let shown = 0;
        main.querySelectorAll('[data-grid] > li').forEach((li) => { const on = !lv || li.dataset.level === lv; li.hidden = !on; shown += on; });
        main.querySelectorAll('[data-grid]').forEach((g) => { g.closest('section').hidden = ![...g.children].some((li) => !li.hidden); });
        main.querySelector('.tr-empty').hidden = shown > 0;
      }));
      return tr.title;
    }

    /* ---------- Isi kursus ---------- */
    function course(trackId, courseId) {
      const tr = T[trackId];
      const c = tr.courses.find((x) => x.id === courseId);
      if (!c) return null;
      const open = canOpen(c);
      const total = lessonsOf(c).length;
      const done = courseDone(tr, c);
      const list = lessonsOf(c);
      const next = list.find((l) => !lessonDone(tr, c, l)) || list[0];
      const sample = open ? null : list.find((l) => (c.freeLessons || []).includes(l.id));
      const babs = c.chapters.map((ch, i) => ({ label: `Bab ${i + 1}`, cls: 'pg-bab', done: ch.lessons.filter((l) => lessonDone(tr, c, l)).length, total: ch.lessons.length }));
      let n = 0;
      main.innerHTML = `
        <div class="container tr-page tr-page--kursus">
          <nav class="crumbs" aria-label="Lokasi"><a href="${hubHref(tr)}">${esc(tr.title)}</a><span aria-hidden="true">/</span><span>${esc(c.title)}</span></nav>
          <header class="tr-head">
            <div class="tr-head-t">
              <p class="lh-badges">${badge(c)}<span class="lh-badge">${LEVELS[c.level]}</span></p>
              <h1 tabindex="-1">${esc(c.title)}</h1>
              <p class="lh-lede">${esc(c.desc)}</p>
              <p class="tr-meta">${c.chapters.length} bab · ${total} pelajaran · ${done}/${total} selesai</p>
              ${open ? '' : `<p class="tr-pro">Kursus ini bagian dari paket Pro. Daftar isinya bisa dilihat, materinya terbuka setelah berlangganan.${tr.why ? ` ${esc(tr.why)}` : ''}</p>`}
              <p class="tr-cta">${open
                ? `<a class="btn btn-primary" href="${lessonHref(tr, c, next)}">${done === total ? 'Ulangi dari awal' : done ? 'Lanjutkan' : 'Mulai pelajaran 1'} ${ARROW}</a>`
                : `<a class="btn btn-primary" href="#/${tr.id}/harga">Lihat paket ${ARROW}</a>${sample ? `<a class="btn btn-ghost" href="${lessonHref(tr, c, sample)}">Coba contoh gratis</a>` : ''}`}</p>
            </div>
            <span class="tr-head-art" aria-hidden="true">${global.Covers.svg(c.id)}</span>
          </header>
          <div class="tr-cols">
          <div class="tr-chs">
          ${c.chapters.map((ch, i) => `
            <section class="tr-ch" aria-labelledby="ch-${i}">
              <h2 id="ch-${i}"><span>Bab ${i + 1}</span>${esc(ch.title)}</h2>
              <ol class="tr-list">${ch.lessons.map((l) => {
                n++;
                const d = lessonDone(tr, c, l);
                return `<li><a href="${lessonHref(tr, c, l)}" class="${d ? 'is-done' : ''}"><span class="tr-n">${d ? CHECK : n}</span><span>${esc(l.title)}</span>${l.viz ? '<span class="tr-viz" title="Ada visual interaktif">Visual</span>' : ''}${open ? '' : (c.freeLessons || []).includes(l.id) ? '<span class="lh-badge is-free">Contoh gratis</span>' : `<span class="tr-lock">${LOCK}</span>`}</a></li>`;
              }).join('')}</ol>
            </section>`).join('')}
          </div>
          <aside class="tr-side" aria-label="Progres dan sertifikat">
          ${progressCard('Progres materi ini', babs, 'pelajaran selesai')}
          ${open ? `<a class="lh-cert" href="${done === total ? `#/ujian/${c.id}` : '#/sertifikat'}">
            <span class="lh-cert-m">${global.Mascot.badge(`cert-${c.id}`)}</span>
            <span class="lh-cert-t"><strong>Sertifikat ${esc(c.title)}</strong><span>${done === total ? 'Semua pelajaran selesai. Buka ujian akhir atau sertifikatmu di sini.' : `Selesaikan ${total - done} pelajaran lagi, lalu lulus ujian 10 soal.`}</span></span>
            ${ARROW}
          </a>` : ''}
          </aside>
          </div>
        </div>`;
      return c.title;
    }

    /* ---------- Pelajaran / proyek ---------- */
    function unit(trackId, courseId, unitId) {
      const tr = T[trackId];
      const isProject = courseId === 'proyek';
      const c = isProject ? null : tr.courses.find((x) => x.id === courseId);
      const u = isProject ? tr.projects.find((p) => p.id === unitId) : c && lessonsOf(c).find((l) => l.id === unitId);
      if (!u) return null;
      const owner = isProject ? u : c;
      const key = keyOf(tr, courseId, u.id);
      const keys = xpKeys(tr, isProject ? `${tr.id}p` : c.id, u);
      const crumbs = `<nav class="crumbs" aria-label="Lokasi"><a href="${hubHref(tr)}">${esc(tr.title)}</a><span aria-hidden="true">/</span>${isProject ? '<span>Proyek</span>' : `<a href="${courseHref(tr, c)}">${esc(c.title)}</a>`}</nav>`;

      if (isProject ? !canOpen(owner) : !lessonOpen(c, u)) {
        if (global.Track) global.Track('paywall_viewed', { product: tr.id, kind: isProject ? 'project' : 'lesson', item: isProject ? u.id : `${c.id}/${u.id}` });
        main.innerHTML = `
          <div class="container tr-page tr-page--kursus">
            ${crumbs}
            <div class="locked-card">
              <div class="locked-main">
                <span class="locked-art" aria-hidden="true">${global.Mascot.scene('kunci', tr.id === 'sql' ? 'seqi' : 'kardi')}</span>
                <h1 class="locked-title" tabindex="-1">${esc(u.title)}</h1>
                <p class="locked-sub">${esc(owner.desc || '')}</p>
                <div class="locked-actions"><a class="btn btn-primary btn-lg" href="#/${tr.id}/harga">Lihat paket</a> <a class="btn btn-ghost btn-lg" href="${hubHref(tr)}">Kembali ke daftar kursus</a></div>
              </div>
              <div class="locked-side">
              ${isProject ? '' : `<div class="locked-goals"><h2 class="locked-k">Isi kursus ${esc(c.title)}</h2><ul>${lessonsOf(c).map((l) => `<li>${CHECK}<span>${esc(l.title)}</span></li>`).join('')}</ul></div>`}
              ${tr.why ? `<p class="locked-why">${esc(tr.why)}</p>` : ''}
              <p class="locked-note">${isProject ? 'Proyek' : 'Materi'} ini bagian dari paket Pro. Kursus pertama di tiap jalur bisa dipelajari gratis.</p>
              </div>
            </div>
          </div>`;
        return u.title;
      }

      let prev = null; let next = null;
      if (!isProject) {
        const list = lessonsOf(c);
        const i = list.indexOf(u);
        prev = list[i - 1]; next = list[i + 1];
      }
      const toc = isProject ? '' : `<nav class="ul-toc" aria-label="Pelajaran di ${esc(c.title)}"><p><a href="${courseHref(tr, c)}">${esc(c.title)}</a><span>${courseDone(tr, c)} dari ${lessonsOf(c).length} selesai</span></p><ol>${lessonsOf(c).map((l, i) => { const d = lessonDone(tr, c, l); return `<li><a href="${lessonHref(tr, c, l)}" class="${d ? 'is-done' : ''}"${l === u ? ' aria-current="page"' : ''}><span class="tr-n">${d ? CHECK : i + 1}</span>${esc(l.title)}</a></li>`; }).join('')}</ol></nav>`;
      const navNext = next ? `<a class="btn btn-primary" href="${lessonHref(tr, c, next)}">Berikutnya: ${esc(next.title)} ${ARROW}</a>` : `<a class="btn btn-primary" href="${hubHref(tr)}">Kembali ke daftar kursus ${ARROW}</a>`;
      const viz = u.viz ? [].concat(u.viz) : [];
      const calc = tr.kind === 'sql' ? null : global.ScmViz.CALC.find((x) => x.lesson === u.id);

      const sqlTask = (t, i) => `
        <section class="tk" data-i="${i}" aria-labelledby="tk-${i}">
          <h2 class="tk-h" id="tk-${i}">${u.tasks.length > 1 ? `Latihan ${i + 1}` : 'Latihan'}</h2>
          <div class="tk-prompt">${t.prompt}</div>
          ${editorHTML(`ed-${i}`, t.start, { check: true, viz: true })}
        </section>`;
      const quizTask = (t, i) => (t.ans !== undefined ? `
        <form class="quiz-q nq" data-i="${i}"><p class="nq-q"><span class="quiz-n">${i + 1}</span><span>${t.q}</span></p>${numForm(`nq-${i}`)}</form>` : `
        <fieldset class="quiz-q" data-i="${i}">
          <legend><span class="quiz-n">${i + 1}</span><span>${t.q}</span></legend>
          <div class="quiz-opts">${t.options.map((o, j) => `
            <label class="quiz-opt"><input type="radio" name="q-${i}" value="${j}"><span class="quiz-key" aria-hidden="true">${'ABCDE'[j]}</span><span>${esc(o)}</span></label>`).join('')}</div>
          <div class="feedback" role="status" aria-live="polite"></div>
        </fieldset>`);

      const facts = [viz.length && 'Gambar interaktif', calc && 'Kalkulator', `${u.tasks.length} ${isProject ? 'bagian' : tr.kind === 'sql' ? 'latihan' : 'soal'}`].filter(Boolean);
      main.innerHTML = `
        <header class="lesson-hero ul-hero${toc ? '' : ' ul-hero--solo'}">
          <div class="container"><div class="ul-hero-in">
            <div class="lh-copy">
              ${crumbs}
              ${isProject ? '' : `<p class="lh-no">Pelajaran ${lessonsOf(c).indexOf(u) + 1}<span> / ${lessonsOf(c).length}</span></p>`}
              <h1 tabindex="-1">${esc(u.title)}</h1>
              ${isProject ? `<p class="lh-summary">${esc(u.desc)}</p>` : ''}
              <ul class="lh-facts">${facts.map((f) => `<li>${f}</li>`).join('')}</ul>
            </div>
            <span class="ul-hero-m" aria-hidden="true">${global.Mascot.svg((isProject ? projectDone(tr, u) : lessonDone(tr, c, u)) ? 'cheer' : 'wave', { who: tr.id === 'sql' ? 'seqi' : 'kardi' })}</span>
          </div></div>
        </header>
        <div class="container ul${toc ? '' : ' ul--solo'}">
          ${toc}
          <div class="ul-main">
          <article class="prose">${isProject ? u.intro : u.body}</article>
          ${viz.length ? `<section class="vz-sec" aria-labelledby="ul-viz"><h2 class="ul-h" id="ul-viz">Coba mainkan</h2>${vizHosts(viz)}</section>` : ''}
          ${calc ? `<p class="vg-more">Punya angka sendiri? Hitung di <a href="#/scm/latihan/${calc.id}">kalkulator ${esc(calc.name)}</a>.</p>` : ''}
          ${tr.kind === 'sql' ? `
            <details class="tr-tables" data-tables>
              <summary>Lihat isi tabel di database contoh</summary>
              <div class="tr-tables-body"><p class="sql-msg">Memuat…</p></div>
            </details>` : ''}
          <h2 class="ul-h">${tr.kind === 'sql' ? 'Sekarang giliranmu' : 'Cek pemahaman'}</h2>
          <div class="tr-tasks ${tr.kind === 'sql' ? '' : 'quiz'}">${u.tasks.map(tr.kind === 'sql' ? sqlTask : quizTask).join('')}</div>
          <div class="feedback tr-done" role="status" aria-live="polite"></div>
          <nav class="tr-nav" aria-label="Navigasi pelajaran">
            ${prev ? `<a class="btn btn-ghost" href="${lessonHref(tr, c, prev)}">Sebelumnya</a>` : '<span></span>'}
            ${navNext}
          </nav>
          </div>
        </div>`;

      const solved = new Set();
      const doneBox = main.querySelector('.tr-done');
      function markSolved(i) {
        award(keys[i]);
        solved.add(i);
        if (solved.size === u.tasks.length) {
          const first = !prog.is(key);
          prog.set(key);
          if (isProject) {
            doneBox.className = 'feedback feedback--ok tr-done';
            doneBox.textContent = `Proyek selesai${first ? '' : ' (sudah pernah diselesaikan)'}.`;
            return;
          }
          const rasi = lessonsOf(c).map((l) => ({ done: lessonDone(tr, c, l) }));
          doneBox.className = 'complete is-done tr-done';
          const ini = main.querySelector('.ul-toc [aria-current]');
          ini.classList.add('is-done');
          ini.querySelector('.tr-n').innerHTML = CHECK;
          main.querySelector('.ul-toc p span').textContent = `${courseDone(tr, c)} dari ${lessonsOf(c).length} selesai`;
          doneBox.innerHTML = `${global.SelarasPeta.rasi(rasi, lessonsOf(c).findIndex((l) => l.id === u.id), BINTANG[tr.id], true, tr.courses.indexOf(c))}
            <div class="complete-copy"><h2>${first ? 'Pelajaran selesai, satu bintang menyala' : 'Pelajaran selesai lagi'}</h2><p>${rasi.filter((l) => l.done).length} dari ${rasi.length} bintang ${esc(c.title)} sudah menyala.${next ? ` Berikutnya: <strong>${esc(next.title)}</strong>.` : ''}</p></div>`;
        }
      }

      mountViz(main, viz, tr);
      if (tr.kind === 'sql') {
        main.querySelectorAll('.prose pre code').forEach((el) => { el.innerHTML = global.SqlLint.paint(el.textContent.trimEnd(), []); });
        const exOut = main.querySelector('.lx-out');
        if (exOut) {
          exOut.innerHTML = '<p class="sql-msg">Memuat hasil…</p>';
          engine().then((SQL) => { exOut.innerHTML = `<p class="lx-cap">Hasilnya</p>${tableHTML(runSql(SQL, tr.schema, u.contoh), 8)}`; })
            .catch(() => { exOut.innerHTML = '<p class="sql-msg">Hasil contoh gagal dimuat. Periksa koneksi lalu muat ulang halaman.</p>'; });
        }
        const tablesEl = main.querySelector('[data-tables]');
        tablesEl.addEventListener('toggle', () => {
          if (!tablesEl.open || tablesEl.dataset.ready) return;
          engine().then((SQL) => {
            tablesEl.dataset.ready = '1';
            tablesEl.querySelector('.tr-tables-body').innerHTML = tr.tables.map(([name, note]) => `
              <h3><code>${name}</code></h3><p class="sql-msg">${esc(note)}</p>${tableHTML(runSql(SQL, tr.schema, `SELECT * FROM ${name}`))}`).join('');
          }, () => { tablesEl.querySelector('.tr-tables-body').innerHTML = '<p class="sql-msg">Mesin SQL gagal dimuat. Periksa koneksi lalu muat ulang halaman.</p>'; });
        });
        main.querySelectorAll('.tk').forEach((sec) => {
          const i = Number(sec.dataset.i);
          wireSql(sec, tr.schema, u.tasks[i], () => markSolved(i));
        });
      } else {
        main.querySelectorAll('.quiz-q').forEach((fs) => {
          const i = Number(fs.dataset.i);
          const t = u.tasks[i];
          if (t.ans !== undefined) { wireNum(fs, t, () => markSolved(i)); return; }
          const fb = fs.querySelector('.feedback');
          fs.addEventListener('change', (e) => {
            const j = Number(e.target.value);
            fs.querySelectorAll('.quiz-opt').forEach((lab, k) => { lab.classList.toggle('is-correct', k === j && j === t.answer); lab.classList.toggle('is-wrong', k === j && j !== t.answer); });
            const ok = j === t.answer;
            fb.className = `feedback feedback--${ok ? 'ok' : 'bad'}`; bunyi(ok ? 'benar' : 'salah');
            fb.innerHTML = `<strong>${ok ? 'Benar.' : 'Belum tepat.'}</strong> ${ok ? esc(t.explain) : 'Coba pilih jawaban lain.'}`;
            if (ok) markSolved(i);
          });
        });
      }
      return u.title;
    }

    /**
     * Rute #/sql/... dan #/scm/... (parts sudah di-decode, parts[0] = id produk).
     * Mengembalikan { title, nav, focus } atau null bila alamat tidak dikenal.
     */
    function route(parts) {
      const tr = T[parts[0]];
      const [, a, b, c, extra] = parts;
      if (extra !== undefined) return null;
      if (!a) return { title: home(tr), nav: 'home' };
      if (a === 'latihan' && !c && (tr.id === 'scm' || !b)) return { title: tr.id === 'scm' ? calculators(b) : playground(), nav: 'latihan', focus: !!b };
      if (a === 'bedah' && tr.id === 'sql' && !b) return { title: bedahQuery(), nav: 'latihan' };
      if (a === 'cek-stok' && tr.id === 'scm' && !b) return { title: stockCheck(), nav: 'latihan' };
      if (a === 'tantangan' && !c) return { title: b ? challenge(tr, b) : challenges(tr), nav: 'tantangan', focus: !!b };
      if (a === 'belajar') return { title: c ? unit(tr.id, b, c) : b ? course(tr.id, b) : hub(tr.id), nav: 'belajar', focus: !!c };
      if (a === 'proyek' && b && !c) return { title: unit(tr.id, 'proyek', b), nav: 'belajar', focus: true };
      return null;
    }

    /** Ringkasan progres satu produk untuk beranda utama. */
    function summary(id) {
      const tr = T[id];
      const { all, next, start, doneL } = nextLesson(tr);
      return { done: doneL, total: all.length, href: next ? lessonHref(tr, start.c, start.l) : hubHref(tr), started: doneL > 0, tantangan: tr.challenges.length };
    }

    /** Angka lengkap satu produk untuk badge dan sertifikat. `left`: pelajaran yang belum selesai; `exam`: kumpulan soal pilihan ganda. */
    function stats(id) {
      const tr = T[id];
      const { all, doneL } = nextLesson(tr);
      const at = (c, l) => ({ title: l.title, href: lessonHref(tr, c, l), course: c.id });
      const byId = Object.fromEntries(all.map(({ c, l }) => [l.id, at(c, l)]));
      return {
        done: doneL,
        total: all.length,
        left: all.filter(({ c, l }) => !lessonDone(tr, c, l)).map(({ c, l }) => at(c, l)),
        courses: Object.fromEntries(tr.courses.map((c) => [c.id, [courseDone(tr, c), lessonsOf(c).length]])),
        challenges: [tr.challenges.filter((c) => chDone(tr, c)).length, tr.challenges.length],
        projects: [tr.projects.filter((p) => projectDone(tr, p)).length, tr.projects.length],
        exam: tr.exam.map((q) => ({ l: byId[q.l], q })),
      };
    }

    const waitingUnits = () => PRODUCT_IDS.flatMap((id) => {
      const tr = T[id];
      return [
        ...tr.courses.flatMap((c) => lessonsOf(c).map((l) => ({ k: keyOf(tr, c.id, l.id), xp: xpKeys(tr, c.id, l) }))),
        ...tr.projects.map((p) => ({ k: keyOf(tr, 'proyek', p.id), xp: xpKeys(tr, `${tr.id}p`, p) })),
      ].filter((u) => prog.waiting(u.k));
    });
    /** Kunci XP dari pelajaran dan proyek yang belum tercatat di akun; dikirim saat login. */
    const doneKeys = () => waitingUnits().flatMap((u) => u.xp);
    /** Setelah sinkron: yang XP-nya sudah tercatat tidak perlu dikirim lagi. */
    const settle = () => waitingUnits().forEach((u) => { if (u.xp.every((k) => Points.has(k))) prog.settle(u.k); });

    /** Memasang visual pertama dari satu pelajaran, dipakai di beranda utama. */
    function demo(id, lessonId, root) {
      const tr = T[id];
      const { c, l } = nextLesson(tr).all.find((x) => x.l.id === lessonId);
      const v = [].concat(l.viz)[0];
      const cfg = typeof v === 'string' ? { type: v } : v;
      root.innerHTML = `${vizHosts([cfg])}<p class="vg-more">Dari pelajaran <a href="${lessonHref(tr, c, l)}">${esc(l.title)}</a>, materi ${esc(c.title)}.</p>`;
      mountViz(root, [cfg], tr);
    }
    /** Materi dan pelajaran satu jalur untuk peta bintang. */
    const peta = (id) => T[id].courses.map((c) => ({ title: c.title, href: courseHref(T[id], c), lessons: lessonsOf(c).map((l) => ({ title: l.title, href: lessonHref(T[id], c, l), done: lessonDone(T[id], c, l), lock: !lessonOpen(c, l) })) }));
    /** Pelajaran dan proyek SQL serta Supply Chain untuk Cari cepat. */
    const searchItems = () => PRODUCT_IDS.flatMap((id) => {
      const tr = T[id];
      return [
        ...tr.courses.flatMap((c) => c.chapters.flatMap((ch) => ch.lessons.map((l) => (
          { k: 'Pelajaran', t: l.title, d: ch.title, x: `${tr.title} ${c.title} ${l.contoh || ''}`, h: lessonHref(tr, c, l), m: `${tr.title}, ${c.title}`, lock: !lessonOpen(c, l) })))),
        ...tr.projects.map((p) => ({ k: 'Pelajaran', t: p.title, d: p.desc, x: `${tr.title} proyek`, h: `#/${id}/proyek/${p.id}`, m: `${tr.title}, proyek`, lock: !canOpen(p) })),
      ];
    });

    return { route, summary, stats, ring, progressCard, doneKeys, settle, demo, peta, searchItems, explainQuery: (q) => { toExplain = q; }, ids: PRODUCT_IDS };
  }

  global.SelarasTracks = { create, applyProduct, productOf };
})(window);
