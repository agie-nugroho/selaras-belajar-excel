/*
 * Visual interaktif untuk materi SQL. Semua data diambil dari database contoh
 * lewat sql.js, jadi yang tampil selalu sama dengan hasil query sungguhan.
 *
 *   SqlViz.mount(host, cfg, { SQL, schema })
 *
 * Jenis (cfg.type): er, join, pick, filter, sort, group, window.
 */
(function (global) {
  'use strict';

  const reduce = () => document.documentElement.dataset.motion === 'reduce';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (v) => (v === null || v === undefined ? 'NULL'
    : typeof v === 'number' ? (Number.isInteger(v) && Math.abs(v) < 1000 ? String(v) : (Math.round(v * 100) / 100).toLocaleString('id-ID'))
      : String(v));
  const isNum = (v) => typeof v === 'number';
  let uid = 0;

  const KW = /\b(SELECT|DISTINCT|FROM|WHERE|AND|OR|NOT|IN|LIKE|IS|NULL|ORDER BY|GROUP BY|HAVING|LIMIT|ASC|DESC|AS|ON|INNER JOIN|LEFT JOIN|JOIN|CASE|WHEN|THEN|ELSE|END|WITH|OVER|PARTITION BY|COUNT|SUM|AVG|MIN|MAX|RANK|DENSE_RANK|ROW_NUMBER|BETWEEN|UNION ALL|UNION|COALESCE|LAG|LEAD|ROUND|SUBSTR|STRFTIME)\b/g;
  const hl = (sql) => esc(sql).replace(KW, '<span class="kw">$1</span>');
  const sqlBox = (sql) => `<pre class="vz-sql"><code>${hl(sql)}</code></pre>`;

  /* Satu database bersama untuk semua visual (hanya dibaca, tidak pernah diubah). */
  let shared = null;
  function dbFor(SQL, schema) {
    if (!shared || shared.schema !== schema) {
      const db = new SQL.Database();
      db.run(schema);
      shared = {
        schema,
        q(sql) { const r = db.exec(sql); return r.length ? r[r.length - 1] : { columns: [], values: [] }; },
      };
    }
    return shared;
  }

  /** Animasi FLIP: elemen ber-data-k yang sama meluncur dari posisi lama ke posisi baru. */
  function flip(root, mutate) {
    const before = new Map();
    root.querySelectorAll('[data-k]').forEach((el) => before.set(el.dataset.k, el.getBoundingClientRect()));
    mutate();
    if (reduce() || !Element.prototype.animate) return;
    root.querySelectorAll('[data-k]').forEach((el) => {
      const b = before.get(el.dataset.k);
      if (!b) { el.animate([{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'ease-out' }); return; }
      const a = el.getBoundingClientRect();
      const dx = b.left - a.left; const dy = b.top - a.top;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.7,.2,1)' });
    });
  }

  /** Tabel ringan dari div (lebih mudah dianimasikan daripada <table>). */
  function grid(cols, rows, extra = '') {
    return `<div class="vz-t" role="table" style="--n:${cols.length}" ${extra}>
      <div class="vz-r vz-h" role="row">${cols.map((c) => `<span role="columnheader">${esc(c)}</span>`).join('')}</div>
      <div class="vz-b" role="rowgroup">${rows.map(rowHTML).join('')}</div></div>`;
  }
  function rowHTML(r) {
    return `<div class="vz-r ${r.cls || ''}" role="row"${r.k !== undefined ? ` data-k="${esc(r.k)}"` : ''}${r.attr || ''}>${r.cells.map((v, i) => `<span role="cell" class="${isNum(v) ? 'n' : v === null ? 'nil' : ''}"${r.style && r.style[i] ? ` style="${r.style[i]}"` : ''}>${esc(fmt(v))}</span>`).join('')}</div>`;
  }
  const head = (cfg, k) => `<header class="vz-head">${cfg.ask || k ? `<p class="vz-ask">${esc(cfg.ask || k)}</p>` : ''}${cfg.title ? `<h3>${esc(cfg.title)}</h3>` : ''}${cfg.desc ? `<p class="vz-d">${cfg.desc}</p>` : ''}</header>`;
  const btn = (label, attrs = '', cls = 'btn-ghost') => `<button type="button" class="btn ${cls} btn-sm" ${attrs}>${label}</button>`;
  const chip = (label, attrs = '', on = false) => `<button type="button" class="vz-chip" aria-pressed="${on}" ${attrs}>${label}</button>`;

  /** Menjalankan fn tiap ms selama host masih ada di halaman. */
  function ticker(host, ms, fn) {
    const id = setInterval(() => { if (!host.isConnected || fn() === false) clearInterval(id); }, ms);
    return () => clearInterval(id);
  }
  function onResize(host, fn) {
    if (!global.ResizeObserver) { global.addEventListener('resize', fn); return; }
    const ro = new ResizeObserver(() => { if (!host.isConnected) { ro.disconnect(); return; } fn(); });
    ro.observe(host);
  }
  function relRect(el, base) {
    const a = el.getBoundingClientRect(); const b = base.getBoundingClientRect();
    return { left: a.left - b.left, right: a.right - b.left, top: a.top - b.top, bottom: a.bottom - b.top, cx: (a.left + a.right) / 2 - b.left, cy: (a.top + a.bottom) / 2 - b.top };
  }

  /* ================= ER: diagram relasi antartabel ================= */
  // Arti tiap tabel dan tiap penghubung dalam bahasa sehari-hari.
  const ABOUT = { pelanggan: 'Siapa yang belanja', pesanan: 'Kapan belanja, statusnya apa', detail_pesanan: 'Barang apa, berapa banyak', produk: 'Daftar barang dan harganya' };
  const LINK = {
    'pesanan.pelanggan_id': ['Pesanan ini milik siapa?', 'Satu pelanggan bisa punya banyak pesanan'],
    'detail_pesanan.pesanan_id': ['Barang ini ada di pesanan mana?', 'Satu pesanan bisa berisi banyak barang'],
    'detail_pesanan.produk_id': ['Barang apa yang dibeli?', 'Satu produk bisa dibeli di banyak pesanan'],
  };
  function er(host, cfg, db) {
    // Urutan bawaan: tabel induk dulu, lalu anak, supaya garis relasi tidak memotong kartu lain.
    const ORDER = ['pelanggan', 'pesanan', 'detail_pesanan', 'produk'];
    const rank = (t) => (ORDER.includes(t) ? ORDER.indexOf(t) : ORDER.length);
    const names = cfg.tables || db.q("SELECT name FROM sqlite_master WHERE type='table'").values.map((r) => r[0]).sort((a, b) => rank(a) - rank(b));
    const info = {};
    const rels = [];
    names.forEach((t) => {
      const cols = db.q(`PRAGMA table_info(${t})`).values.map((r) => ({ name: r[1], pk: !!r[5] }));
      const count = db.q(`SELECT COUNT(*) FROM ${t}`).values[0][0];
      info[t] = { cols, count, ex: db.q(`SELECT * FROM ${t} LIMIT 1`).values[0] };
      db.q(`PRAGMA foreign_key_list(${t})`).values.forEach((r) => rels.push({ from: t, fcol: r[3], to: r[2], tcol: r[4] }));
    });
    rels.forEach((r) => { const c = info[r.from].cols.find((x) => x.name === r.fcol); if (c) c.fk = true; });
    const id = ++uid;
    const relLabel = (r) => (LINK[`${r.from}.${r.fcol}`] || [`${r.from} ke ${r.to}`])[0];
    const START = 'Klik salah satu pertanyaan di atas untuk melihat kolom penghubungnya, atau klik nama tabel untuk melihat isinya.';
    const trace = cfg.trace;

    host.innerHTML = `${head(cfg)}
      <div class="er-wrap">
        <div class="er-grid">
          ${names.map((t) => `<section class="er-card" data-t="${t}">
            <button type="button" class="er-name" data-show="${t}" aria-label="Lihat isi tabel ${t}"><span>${t}</span><small>${info[t].count} baris</small></button>
            ${ABOUT[t] ? `<p class="er-about">${ABOUT[t]}</p>` : ''}
            <ul>${info[t].cols.map((c, i) => `<li data-col="${t}.${c.name}">${c.pk ? '<b class="er-pk">PK</b>' : c.fk ? '<b class="er-fk">FK</b>' : '<b></b>'}<span>${c.name}</span><i>${esc(String(info[t].ex[i]))}</i></li>`).join('')}</ul>
            <span class="er-hit" aria-hidden="true"></span>
          </section>`).join('')}
        </div>
        <svg class="er-svg" aria-hidden="true"><defs><marker id="er-dot-${id}" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="7" markerHeight="7"><circle cx="4" cy="4" r="3"/></marker></defs></svg>
      </div>
      <p class="er-key"><span><b class="er-pk">PK</b> nomor unik tiap baris</span><span><b class="er-fk">FK</b> nomor yang menunjuk ke tabel lain</span><span><i>abu-abu</i> contoh isi baris pertama</span></p>
      <div class="vz-ctrl" role="group" aria-label="Pilih hubungan antartabel">
        ${rels.map((r, i) => chip(relLabel(r), `data-rel="${i}"`)).join('')}
      </div>
      <p class="vz-note" data-note aria-live="polite">${START}</p>
      ${trace ? `<div class="er-trace">
        <div class="vz-ctrl" role="group" aria-label="${esc(trace.label)}"><span class="vz-lbl">${esc(trace.label)}</span>
          ${db.q(trace.pick).values.map((r) => chip(esc(r[1]), `data-pick="${r[0]}"`)).join('')}</div>
        <div class="er-chain" data-chain aria-live="polite"></div></div>` : ''}
      <div class="er-rows" data-rows></div>`;

    const wrap = host.querySelector('.er-wrap');
    const svg = host.querySelector('.er-svg');
    const note = host.querySelector('[data-note]');
    let active = -1;

    function draw() {
      const W = wrap.clientWidth; const H = wrap.clientHeight;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.querySelectorAll('g').forEach((g) => g.remove());
      const labels = []; // angka 1 dan N digambar terakhir supaya tidak tertutup garis relasi lain
      rels.forEach((r, i) => {
        const a = relRect(host.querySelector(`[data-col="${r.from}.${r.fcol}"]`), wrap);
        const b = relRect(host.querySelector(`[data-col="${r.to}.${r.tcol}"]`), wrap);
        let d; let ax; let bx; let ad; let bd;
        if (Math.abs(a.cx - b.cx) < 30) {
          ax = a.left; bx = b.left; const c = Math.min(ax, bx) - 22;
          d = `M${ax} ${a.cy} C${c} ${a.cy} ${c} ${b.cy} ${bx} ${b.cy}`; ad = -1; bd = -1;
        } else if (b.cx > a.cx) {
          ax = a.right; bx = b.left; const m = (ax + bx) / 2;
          d = `M${ax} ${a.cy} C${m} ${a.cy} ${m} ${b.cy} ${bx} ${b.cy}`; ad = 1; bd = -1;
        } else {
          ax = a.left; bx = b.right; const m = (ax + bx) / 2;
          d = `M${ax} ${a.cy} C${m} ${a.cy} ${m} ${b.cy} ${bx} ${b.cy}`; ad = -1; bd = 1;
        }
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.setAttribute('class', `er-rel${i === active ? ' is-on' : ''}`);
        g.innerHTML = `<path d="${d}" marker-start="url(#er-dot-${id})" marker-end="url(#er-dot-${id})"/>`;
        const t = g.cloneNode(false);
        t.innerHTML = `<text x="${ax + ad * 9}" y="${a.cy - 6}" text-anchor="middle">N</text><text x="${bx + bd * 9}" y="${b.cy - 6}" text-anchor="middle">1</text>`;
        svg.appendChild(g);
        labels.push(t);
      });
      svg.append(...labels);
    }

    function pickRel(i) {
      active = i === active ? -1 : i;
      host.querySelectorAll('[data-rel]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.rel) === active)));
      host.querySelectorAll('[data-col]').forEach((li) => li.classList.remove('is-on'));
      host.querySelectorAll('.er-rel').forEach((g, k) => g.classList.toggle('is-on', active >= 0 && k % rels.length === active));
      if (active < 0) { note.textContent = START; return; }
      const r = rels[active];
      host.querySelector(`[data-col="${r.from}.${r.fcol}"]`).classList.add('is-on');
      host.querySelector(`[data-col="${r.to}.${r.tcol}"]`).classList.add('is-on');
      const named = info[r.to].cols.some((c) => c.name === 'nama');
      const [from0, fk0, name0] = db.q(`SELECT f.${info[r.from].cols[0].name}, f.${r.fcol}, t.${named ? 'nama' : r.tcol} FROM ${r.from} f JOIN ${r.to} t ON t.${r.tcol} = f.${r.fcol} LIMIT 1`).values[0];
      const per = db.q(`SELECT MAX(c) FROM (SELECT COUNT(*) AS c FROM ${r.from} GROUP BY ${r.fcol})`).values[0][0];
      const own = info[r.from].cols[0].name === r.fcol ? '' : ` dengan ${esc(info[r.from].cols[0].name)} ${esc(String(from0))}`;
      note.innerHTML = `Kolom <b>${esc(r.fcol)}</b> di tabel <b>${esc(r.from)}</b> berisi nomor <b>${esc(r.tcol)}</b> dari tabel <b>${esc(r.to)}</b>.
        Contohnya, baris ${esc(r.from)}${own} punya ${esc(r.fcol)} = ${esc(String(fk0))}, artinya ${named ? `<b>${esc(name0)}</b>` : `pesanan nomor <b>${esc(String(name0))}</b>`}.
        ${(LINK[`${r.from}.${r.fcol}`] || ['', 'Satu baris bisa ditunjuk banyak baris'])[1]}; di data ini paling banyak ${per}. Itulah arti angka 1 dan N di garisnya.`;
    }

    function showRows(t) {
      const box = host.querySelector('[data-rows]');
      if (box.dataset.t === t) { box.dataset.t = ''; box.innerHTML = ''; return; }
      const res = db.q(`SELECT * FROM ${t}`);
      box.dataset.t = t;
      box.innerHTML = `<p class="vz-lbl">Isi tabel <code>${t}</code></p>${grid(res.columns, res.values.map((v) => ({ cells: v })))}`;
    }

    function pickTrace(idv) {
      host.querySelectorAll('[data-pick]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === idv)));
      const chain = host.querySelector('[data-chain]');
      const steps = trace.steps.map((s) => ({ s, res: db.q(s.sql.replace(/\?/g, Number(idv))) }));
      host.querySelectorAll('.er-card').forEach((c) => {
        const st = steps.find((x) => x.s.table === c.dataset.t);
        c.querySelector('.er-hit').textContent = st ? `${st.res.values.length} cocok` : '';
        c.classList.toggle('is-hit', !!(st && st.res.values.length));
      });
      chain.innerHTML = steps.map(({ s, res }, i) => `
        <div class="er-step" style="--d:${i * 0.25}s">
          <p class="vz-lbl">${i + 1}. ${esc(s.label)}</p>
          ${res.values.length ? grid(res.columns, res.values.map((v) => ({ cells: v }))) : `<p class="vz-empty">${esc(s.empty || 'Tidak ada baris yang cocok.')}</p>`}
        </div>${i < steps.length - 1 ? '<span class="er-arrow" aria-hidden="true">→</span>' : ''}`).join('');
    }

    host.addEventListener('click', (e) => {
      const rel = e.target.closest('[data-rel]');
      if (rel) return pickRel(Number(rel.dataset.rel));
      const li = e.target.closest('[data-col]');
      if (li) { const i = rels.findIndex((r) => `${r.from}.${r.fcol}` === li.dataset.col || `${r.to}.${r.tcol}` === li.dataset.col); if (i >= 0) pickRel(i); return; }
      const sh = e.target.closest('[data-show]');
      if (sh) return showRows(sh.dataset.show);
      const pk = e.target.closest('[data-pick]');
      if (pk) pickTrace(pk.dataset.pick);
    });
    requestAnimationFrame(draw);
    onResize(host, draw);
    if (cfg.focus !== undefined) pickRel(cfg.focus);
    // cfg.use: tabel yang dipakai sebuah query; tabel lain diredupkan, relasi di antaranya langsung disorot.
    if (cfg.use && cfg.use.length) {
      host.querySelectorAll('.er-card').forEach((c) => c.classList.toggle('is-dim', !cfg.use.includes(c.dataset.t)));
      const k = rels.findIndex((r) => cfg.use.includes(r.from) && cfg.use.includes(r.to));
      if (k >= 0) pickRel(k);
      else note.innerHTML = `Query ini memakai tabel <b>${cfg.use.map(esc).join('</b>, <b>')}</b>. Klik nama tabel untuk melihat isinya.`;
    }
  }

  /* ================= JOIN: langkah demi langkah ================= */
  function join(host, cfg, db) {
    const { left: Lc, right: Rc } = cfg;
    const L = db.q(`SELECT ${Lc.cols.join(', ')} FROM ${Lc.table} ORDER BY 1`).values;
    const R = db.q(`SELECT ${Rc.cols.join(', ')} FROM ${Rc.table} ORDER BY 1`).values;
    const li = Lc.cols.indexOf(cfg.on[0]); const ri = Rc.cols.indexOf(cfg.on[1]);
    const matches = L.map((lr) => R.map((rr, j) => (rr[ri] === lr[li] ? j : -1)).filter((j) => j >= 0));
    const id = ++uid;
    const n = L.length;
    let mode = cfg.mode || 'inner';
    let onlyNull = false;
    let step = 0;
    let stop = null;

    const resCols = cfg.result.map(([side, c]) => `${side === 'l' ? Lc.alias : Rc.alias}.${c}`);
    const pickCell = (side, c, lr, rr) => (side === 'l' ? lr[Lc.cols.indexOf(c)] : rr ? rr[Rc.cols.indexOf(c)] : null);
    const sqlText = () => `SELECT ${resCols.join(', ')}\nFROM ${Lc.table} ${Lc.alias}\n${mode === 'left' ? 'LEFT JOIN' : 'INNER JOIN'} ${Rc.table} ${Rc.alias}\n  ON ${Rc.alias}.${cfg.on[1]} = ${Lc.alias}.${cfg.on[0]}${onlyNull ? `\nWHERE ${Rc.alias}.${Rc.cols[0]} IS NULL` : ''}`;

    host.innerHTML = `${head(cfg)}
      <div class="vz-ctrl" role="group" aria-label="Jenis JOIN">
        ${(cfg.modes || ['inner', 'left']).map((m) => chip(m === 'left' ? 'LEFT JOIN' : 'INNER JOIN', `data-mode="${m}"`, m === mode)).join('')}
        ${cfg.nullFilter ? `<label class="vz-check" data-nullwrap><input type="checkbox" data-null> hanya yang tanpa pasangan</label>` : ''}
      </div>
      <div class="jv-top">
        ${sqlBox('')}
        <svg class="jv-venn" viewBox="0 0 150 90" role="img" aria-label="Diagram Venn">
          <defs><mask id="jv-l-${id}"><rect width="150" height="90" fill="#fff"/><circle cx="92" cy="45" r="34" fill="#000"/></mask>
          <clipPath id="jv-c-${id}"><circle cx="58" cy="45" r="34"/></clipPath></defs>
          <circle class="jv-fill" data-v="left" cx="58" cy="45" r="34"/>
          <circle class="jv-fill" data-v="leftonly" cx="58" cy="45" r="34" mask="url(#jv-l-${id})"/>
          <circle class="jv-fill" data-v="inner" cx="92" cy="45" r="34" clip-path="url(#jv-c-${id})"/>
          <circle class="jv-ring" cx="58" cy="45" r="34"/><circle class="jv-ring" cx="92" cy="45" r="34"/>
          <text x="40" y="88">${esc(Lc.alias)}</text><text x="104" y="88">${esc(Rc.alias)}</text>
        </svg>
      </div>
      <div class="jv-stage">
        <div><p class="vz-lbl">${esc(Lc.table)} <span>(${esc(Lc.alias)})</span></p>${grid(Lc.labels || Lc.cols, L.map((v, i) => ({ k: `l${i}`, cells: v })), 'data-left')}</div>
        <svg class="jv-lines" aria-hidden="true"></svg>
        <div><p class="vz-lbl">${esc(Rc.table)} <span>(${esc(Rc.alias)})</span></p>${grid(Rc.labels || Rc.cols, R.map((v, j) => ({ k: `r${j}`, cells: v })), 'data-right')}</div>
      </div>
      <div class="vz-ctrl vz-play">
        ${btn('Putar', 'data-act="play"', 'btn-primary')}${btn('Langkah', 'data-act="step"')}${btn('Semua', 'data-act="all"')}${btn('Ulang', 'data-act="reset"', 'btn-quiet')}
        <span class="vz-count" data-count></span>
      </div>
      <p class="vz-note" data-note aria-live="polite"></p>
      <div class="jv-res"><p class="vz-lbl">Hasil query</p><div data-res></div></div>`;

    const stage = host.querySelector('.jv-stage');
    const lines = host.querySelector('.jv-lines');
    const note = host.querySelector('[data-note]');
    const resBox = host.querySelector('[data-res]');
    const playBtn = host.querySelector('[data-act="play"]');

    function resultRows(upto) {
      const out = [];
      for (let i = 0; i < upto; i++) {
        const lr = L[i];
        if (matches[i].length && !onlyNull) matches[i].forEach((j) => out.push({ k: `x${i}-${j}`, i, cells: cfg.result.map(([s, c]) => pickCell(s, c, lr, R[j])) }));
        else if (!matches[i].length && mode === 'left') out.push({ k: `x${i}-n`, i, cls: 'is-nullrow', cells: cfg.result.map(([s, c]) => pickCell(s, c, lr, null)) });
      }
      return out;
    }

    function drawLines() {
      const W = stage.clientWidth; const H = stage.clientHeight;
      lines.setAttribute('viewBox', `0 0 ${W} ${H}`);
      let html = '';
      for (let i = 0; i < step; i++) {
        const a = relRect(stage.querySelector(`[data-k="l${i}"]`), stage);
        matches[i].forEach((j) => {
          const b = relRect(stage.querySelector(`[data-k="r${j}"]`), stage);
          const m = (a.right + b.left) / 2;
          html += `<path class="${i === step - 1 ? 'is-on' : ''}" d="M${a.right} ${a.cy} C${m} ${a.cy} ${m} ${b.cy} ${b.left} ${b.cy}"/>`;
        });
      }
      lines.innerHTML = html;
    }

    function update(animateNew) {
      host.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
      const nw = host.querySelector('[data-nullwrap]');
      if (nw) { nw.hidden = mode !== 'left'; if (mode !== 'left') { onlyNull = false; nw.querySelector('input').checked = false; } }
      host.querySelector('.vz-sql code').innerHTML = hl(sqlText());
      host.querySelectorAll('.jv-venn [data-v]').forEach((c) => c.classList.toggle('is-on', c.dataset.v === (onlyNull ? 'leftonly' : mode)));
      const used = new Set();
      L.forEach((_, i) => {
        const row = stage.querySelector(`[data-k="l${i}"]`);
        const miss = !matches[i].length;
        row.classList.toggle('is-done', i < step - 1 || (i < step && step === n && i !== step - 1));
        row.classList.toggle('is-active', i === step - 1);
        row.classList.toggle('is-miss', i < step && miss);
        if (i < step) matches[i].forEach((j) => used.add(j));
      });
      R.forEach((_, j) => {
        const row = stage.querySelector(`[data-k="r${j}"]`);
        row.classList.toggle('is-hit', step > 0 && matches[step - 1].includes(j));
        row.classList.toggle('is-used', used.has(j));
      });
      const rows = resultRows(step);
      resBox.innerHTML = rows.length ? grid(resCols, rows.map((r) => ({ k: r.k, cls: `${r.cls || ''}${animateNew && r.i === step - 1 ? ' is-new' : ''}`, cells: r.cells }))) : '<p class="vz-empty">Belum ada baris. Tekan Putar atau Langkah.</p>';
      host.querySelector('[data-count]').textContent = `Baris kiri ${step}/${n} · hasil ${rows.length} baris`;
      if (!step) note.innerHTML = `JOIN memeriksa <b>setiap baris ${esc(Lc.table)}</b> satu per satu, lalu mencari baris <b>${esc(Rc.table)}</b> yang <code>${esc(Rc.alias)}.${esc(cfg.on[1])}</code>-nya sama dengan <code>${esc(Lc.alias)}.${esc(cfg.on[0])}</code>.`;
      else {
        const i = step - 1; const lr = L[i]; const m = matches[i];
        const who = `<b>${esc(fmt(lr[1]))}</b> (${esc(cfg.on[0])} = ${esc(fmt(lr[li]))})`;
        note.innerHTML = m.length
          ? `${who} cocok dengan ${m.length} baris ${esc(Rc.table)}: ${m.map((j) => esc(fmt(R[j][0]))).join(', ')}. ${onlyNull ? 'Karena punya pasangan, baris ini <b>disaring keluar</b> oleh WHERE … IS NULL.' : `Jadi ada <b>${m.length} baris hasil</b> untuk ${esc(fmt(lr[1]))}.`}`
          : `${who} <b>tidak punya pasangan</b>. ${mode === 'left' ? 'LEFT JOIN tetap memasukkannya, kolom dari tabel kanan diisi <b>NULL</b>.' : 'INNER JOIN <b>membuang</b> baris ini.'}`;
        if (step === n) {
          const real = db.q(sqlText()).values.length;
          note.innerHTML += ` <span class="vz-ok">Selesai: ${rows.length} baris, sama dengan hasil SQLite (${real} baris).</span>`;
        }
      }
      requestAnimationFrame(drawLines);
    }

    function setPlaying(on) {
      if (stop) { stop(); stop = null; }
      playBtn.textContent = on ? 'Jeda' : 'Putar';
      if (on) {
        if (step >= n) step = 0;
        stop = ticker(host, reduce() ? 900 : 1150, () => { step++; update(true); if (step >= n) { setPlaying(false); return false; } return true; });
      }
    }

    host.addEventListener('click', (e) => {
      const m = e.target.closest('[data-mode]');
      if (m) { mode = m.dataset.mode; update(false); return; }
      const a = e.target.closest('[data-act]');
      if (!a) return;
      const act = a.dataset.act;
      if (act === 'play') setPlaying(!stop);
      else { setPlaying(false); if (act === 'step') step = step >= n ? 0 : step + 1; else if (act === 'all') step = n; else step = 0; update(act === 'step'); }
    });
    host.addEventListener('change', (e) => { if (e.target.matches('[data-null]')) { onlyNull = e.target.checked; update(false); } });
    onResize(host, drawLines);
    update(false);
  }

  /* ================= PICK: memilih kolom ================= */
  function pick(host, cfg, db) {
    const all = db.q(`PRAGMA table_info(${cfg.table})`).values.map((r) => r[1]);
    let sel = new Set(cfg.pick || []);
    host.innerHTML = `${head(cfg)}
      <div class="vz-ctrl" role="group" aria-label="Pilih kolom"><span class="vz-lbl">Kolom</span>
        ${chip('*', 'data-col="*"')}${all.map((c) => chip(c, `data-col="${c}"`)).join('')}</div>
      ${sqlBox('')}<div data-out></div><p class="vz-note" data-note aria-live="polite"></p>`;
    const out = host.querySelector('[data-out]');
    function update() {
      const cols = sel.size ? all.filter((c) => sel.has(c)) : all;
      host.querySelectorAll('[data-col]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.col === '*' ? !sel.size : sel.has(b.dataset.col))));
      const sql = `SELECT ${sel.size ? cols.join(', ') : '*'}\nFROM ${cfg.table}`;
      host.querySelector('.vz-sql code').innerHTML = hl(sql);
      const res = db.q(sql);
      out.innerHTML = grid(res.columns, res.values.map((v) => ({ cells: v })));
      host.querySelector('[data-note]').innerHTML = `${res.values.length} baris, <b>${cols.length} dari ${all.length} kolom</b>. Jumlah baris tidak berubah: SELECT hanya memilih kolom yang ditampilkan.`;
      if (!reduce()) out.querySelector('.vz-t').animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 260 });
    }
    host.addEventListener('click', (e) => {
      const b = e.target.closest('[data-col]');
      if (!b) return;
      const c = b.dataset.col;
      if (c === '*') sel = new Set(); else if (sel.has(c)) sel.delete(c); else sel.add(c);
      update();
    });
    update();
  }

  /* ================= FILTER: WHERE ================= */
  function filter(host, cfg, db) {
    const res = db.q(cfg.source);
    const ki = res.columns.indexOf(cfg.key);
    const show = res.columns.map((c, i) => i).filter((i) => !(cfg.hideKey && i === ki));
    const bi = cfg.bar ? res.columns.indexOf(cfg.bar) : -1;
    const max = bi >= 0 ? Math.max(...res.values.map((v) => v[bi])) : 0;
    const pre = cfg.pre ? db.q(cfg.pre.sql).values[0][0] : null;
    let sel = new Set(cfg.initial || []);
    let op = 'AND';

    host.innerHTML = `${head(cfg)}
      ${cfg.pre ? `<div class="vz-pre"><p class="vz-lbl">Langkah 1 · subquery dijalankan lebih dulu</p>${sqlBox(cfg.pre.sql)}<p class="vz-pre-v">hasilnya <b data-pre>${esc(fmt(pre))}</b></p></div>` : ''}
      <div class="vz-ctrl" role="group" aria-label="Pilih kondisi"><span class="vz-lbl">${cfg.pre ? 'Langkah 2 · ' : ''}Kondisi</span>
        ${cfg.conds.map((c, i) => chip(esc(c.label), `data-c="${i}"`)).join('')}
        ${cfg.combine ? `<span class="vz-seg" role="group" aria-label="Penghubung">${chip('AND', 'data-op="AND"', true)}${chip('OR', 'data-op="OR"')}</span>` : ''}
      </div>
      ${sqlBox('')}
      ${grid(show.map((i) => res.columns[i]), res.values.map((v) => ({
        k: v[ki], cells: show.map((i) => v[i]),
        style: show.map((i) => (i === bi ? `--w:${Math.round((v[i] / max) * 100)}%${pre !== null ? `;--m:${Math.round((pre / max) * 100)}%` : ''}` : '')),
      })), `data-tbl${bi >= 0 ? ` data-bar="${show.indexOf(bi)}"` : ''}`)}
      <p class="vz-note" data-note aria-live="polite"></p>`;
    const tbl = host.querySelector('[data-tbl]');
    if (bi >= 0) tbl.querySelectorAll('.vz-b .vz-r').forEach((r) => r.children[show.indexOf(bi)].classList.add('has-bar'));

    function update() {
      host.querySelectorAll('[data-c]').forEach((b) => b.setAttribute('aria-pressed', String(sel.has(Number(b.dataset.c)))));
      host.querySelectorAll('[data-op]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.op === op)));
      const conds = [...sel].sort().map((i) => cfg.conds[i].sql);
      const expr = conds.length > 1 ? conds.map((c) => `(${c})`).join(` ${op} `) : conds[0];
      host.querySelector('.vz-sql:not(.vz-pre .vz-sql) code').innerHTML = hl(`${cfg.show || cfg.source}${expr ? `\nWHERE ${conds.length > 1 ? conds.join(`\n  ${op} `) : expr}` : ''}`);
      const keep = new Set(expr ? db.q(`SELECT ${cfg.key} FROM (${cfg.source}) WHERE ${expr}`).values.map((v) => String(v[0])) : res.values.map((v) => String(v[ki])));
      tbl.querySelectorAll('.vz-b .vz-r').forEach((r) => r.classList.toggle('is-out', !keep.has(r.dataset.k)));
      host.querySelector('[data-note]').innerHTML = expr
        ? `<b>${keep.size} dari ${res.values.length} baris</b> memenuhi kondisi. Baris yang dicoret tidak ikut ke hasil.`
        : `Belum ada WHERE: <b>semua ${res.values.length} baris</b> ikut. Klik kondisi di atas.`;
    }
    host.addEventListener('click', (e) => {
      const c = e.target.closest('[data-c]');
      if (c) { const i = Number(c.dataset.c); if (!cfg.combine) sel = sel.has(i) ? new Set() : new Set([i]); else if (sel.has(i)) sel.delete(i); else sel.add(i); update(); return; }
      const o = e.target.closest('[data-op]');
      if (o) { op = o.dataset.op; update(); }
    });
    update();
  }

  /* ================= SORT: ORDER BY + LIMIT ================= */
  function sort(host, cfg, db) {
    const res = db.q(cfg.source);
    const ki = res.columns.indexOf(cfg.key);
    const show = res.columns.map((c, i) => i).filter((i) => !(cfg.hideKey && i === ki));
    const n = res.values.length;
    let col = null; let dir = 'DESC'; let lim = 0;
    host.innerHTML = `${head(cfg)}
      <div class="vz-ctrl" role="group" aria-label="Urutkan"><span class="vz-lbl">ORDER BY</span>
        ${cfg.sortable.map((c) => chip(c, `data-col="${c}"`)).join('')}
        <span class="vz-seg" role="group" aria-label="Arah">${chip('ASC', 'data-dir="ASC"')}${chip('DESC', 'data-dir="DESC"', true)}</span>
      </div>
      <div class="vz-ctrl"><label class="vz-range"><span class="vz-lbl">LIMIT</span><input type="range" min="0" max="${n}" value="0" data-lim aria-label="Batas jumlah baris"><b data-limv>tanpa batas</b></label></div>
      ${sqlBox('')}
      ${grid(show.map((i) => res.columns[i]), res.values.map((v) => ({ k: v[ki], cells: show.map((i) => v[i]) })), 'data-tbl')}
      <p class="vz-note" data-note aria-live="polite"></p>`;
    const body = host.querySelector('[data-tbl] .vz-b');
    function update(move) {
      host.querySelectorAll('[data-col]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.col === col)));
      host.querySelectorAll('[data-dir]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.dir === dir)));
      host.querySelector('[data-limv]').textContent = lim ? lim : 'tanpa batas';
      host.querySelector('.vz-sql code').innerHTML = hl(`${cfg.show || cfg.source}${col ? `\nORDER BY ${col} ${dir}` : ''}${lim ? `\nLIMIT ${lim}` : ''}`);
      const order = db.q(`SELECT ${cfg.key} FROM (${cfg.source})${col ? ` ORDER BY ${col} ${dir}` : ''}`).values.map((v) => String(v[0]));
      const apply = () => order.forEach((k, i) => { const r = body.querySelector(`[data-k="${CSS.escape(k)}"]`); body.appendChild(r); r.classList.toggle('is-out', !!lim && i >= lim); });
      if (move) flip(body, apply); else apply();
      host.querySelector('[data-note]').innerHTML = `${col ? `Baris diurutkan menurut <b>${esc(col)}</b> ${dir === 'ASC' ? 'dari kecil ke besar (A–Z)' : 'dari besar ke kecil (Z–A)'}.` : 'Tanpa ORDER BY, urutan baris tidak dijamin.'} ${lim ? `LIMIT ${lim} hanya mengambil <b>${lim} baris teratas</b>, sisanya dicoret.` : ''}`;
    }
    host.addEventListener('click', (e) => {
      const c = e.target.closest('[data-col]');
      if (c) { col = col === c.dataset.col ? null : c.dataset.col; update(true); return; }
      const d = e.target.closest('[data-dir]');
      if (d) { dir = d.dataset.dir; update(true); }
    });
    host.querySelector('[data-lim]').addEventListener('input', (e) => { lim = Number(e.target.value); update(false); });
    update(false);
  }

  /* ================= GROUP: GROUP BY, agregat, HAVING ================= */
  function group(host, cfg, db) {
    const raw = db.q(`SELECT (${cfg.key}) AS __g, s.* FROM (${cfg.source}) s`);
    const cols = raw.columns.slice(1);
    const gi = (v) => String(v[0]);
    const keys = [...new Set(raw.values.map(gi))];
    const color = (g) => `g${keys.indexOf(g) % 6}`;
    const stages = cfg.stages || ['Data mentah', 'Kelompokkan', 'Ringkas', ...(cfg.having ? ['Saring HAVING'] : [])];
    let stage = 0;
    let aggSel = 0;

    host.innerHTML = `${head(cfg)}
      <ol class="vz-steps" role="list">${stages.map((s, i) => `<li><button type="button" data-st="${i}" aria-pressed="${i === 0}"><span>${i + 1}</span>${esc(s)}</button></li>`).join('')}</ol>
      ${cfg.choose ? `<div class="vz-ctrl" role="group" aria-label="Fungsi agregat"><span class="vz-lbl">Fungsi</span>${cfg.aggs.map((a, i) => chip(esc(a.label), `data-agg="${i}"`, i === 0)).join('')}</div>` : ''}
      ${sqlBox('')}
      <div class="gv-out" data-out></div>
      <div class="vz-ctrl vz-play">${btn('Berikutnya', 'data-next', 'btn-primary')}${btn('Ulang', 'data-reset', 'btn-quiet')}</div>
      <p class="vz-note" data-note aria-live="polite"></p>`;
    const out = host.querySelector('[data-out]');

    function summary() {
      const aggs = cfg.choose ? [cfg.aggs[aggSel]] : cfg.aggs;
      const q = `SELECT __g, ${aggs.map((a) => a.sql).join(', ')}${cfg.having ? `, CASE WHEN ${cfg.having.sql} THEN 1 ELSE 0 END` : ''} FROM (SELECT (${cfg.key}) AS __g, s.* FROM (${cfg.source}) s) GROUP BY __g`;
      return { aggs, rows: db.q(q).values };
    }

    function render() {
      host.querySelectorAll('[data-st]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.st) === stage)));
      host.querySelectorAll('[data-agg]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.agg) === aggSel)));
      const sqls = cfg.sql;
      host.querySelector('.vz-sql code').innerHTML = hl(cfg.choose && stage >= 2 ? sqls[Math.min(stage, sqls.length - 1)].replace('{agg}', cfg.aggs[aggSel].label) : sqls[Math.min(stage, sqls.length - 1)].replace('{agg}', cfg.aggs[0].label));
      host.querySelector('[data-next]').disabled = stage >= stages.length - 1;
      const note = host.querySelector('[data-note]');
      if (stage === 0) {
        out.innerHTML = grid(cols, raw.values.map((v, i) => ({ k: `r${i}`, cells: v.slice(1) })));
        note.innerHTML = `${raw.values.length} baris data. Tekan <b>Berikutnya</b> untuk mengelompokkan menurut <code>${esc(cfg.keyLabel)}</code>.`;
      } else if (stage === 1) {
        out.innerHTML = keys.map((g) => `<section class="gv-bucket ${color(g)}"><p class="gv-tag" data-k="g${keys.indexOf(g)}"><span>${esc(cfg.keyLabel)} =</span> <b>${esc(g)}</b> <small>${raw.values.filter((v) => gi(v) === g).length} baris</small></p>
          ${grid(cols, raw.values.map((v, i) => ({ v, i })).filter(({ v }) => gi(v) === g).map(({ v, i }) => ({ k: `r${i}`, cells: v.slice(1) })))}</section>`).join('');
        note.innerHTML = `Baris dengan <code>${esc(cfg.keyLabel)}</code> yang sama dikumpulkan jadi <b>${keys.length} kelompok</b>. Warna yang sama = kelompok yang sama.`;
      } else {
        const { aggs, rows } = summary();
        const hv = stage >= 3 && cfg.having;
        out.innerHTML = grid([cfg.keyLabel, ...aggs.map((a) => a.label)], rows.map((r) => ({
          k: `g${keys.indexOf(String(r[0]))}`, cls: `${color(String(r[0]))}${hv && !r[r.length - 1] ? ' is-out' : ''}`, cells: r.slice(0, aggs.length + 1),
        })), 'data-sum');
        const kept = rows.filter((r) => r[r.length - 1]).length;
        note.innerHTML = hv
          ? `HAVING menyaring <b>kelompok</b>, bukan baris: ${kept} dari ${rows.length} kelompok lolos <code>${esc(cfg.having.label)}</code>.`
          : `Setiap kelompok diringkas jadi <b>satu baris</b>. ${aggs.map((a) => `<code>${esc(a.label)}</code>`).join(', ')} dihitung per kelompok.`;
      }
    }

    function go(next) {
      if (next === stage) return;
      const collapsing = stage === 1 && next === 2 && !reduce() && Element.prototype.animate;
      if (collapsing) {
        out.querySelectorAll('.gv-bucket').forEach((b) => {
          const tag = b.querySelector('.gv-tag').getBoundingClientRect();
          b.querySelectorAll('.vz-b .vz-r').forEach((r) => {
            const rr = r.getBoundingClientRect();
            r.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${tag.left - rr.left}px,${tag.top - rr.top}px) scale(.6)`, opacity: 0 }], { duration: 380, easing: 'ease-in', fill: 'forwards' });
          });
        });
        setTimeout(() => { stage = next; flip(out, render); }, 380);
        return;
      }
      stage = next;
      flip(out, render);
    }
    host.addEventListener('click', (e) => {
      const s = e.target.closest('[data-st]');
      if (s) return go(Number(s.dataset.st));
      const a = e.target.closest('[data-agg]');
      if (a) { aggSel = Number(a.dataset.agg); if (stage < 2) stage = 2; flip(out, render); return; }
      if (e.target.closest('[data-next]')) return go(Math.min(stage + 1, stages.length - 1));
      if (e.target.closest('[data-reset]')) go(0);
    });
    render();
  }

  /* ================= WINDOW: RANK, running total ================= */
  function windowViz(host, cfg, db) {
    let v = 0; let step = 0; let stop = null; let res; let n = 0;
    host.innerHTML = `${head(cfg)}
      <div class="vz-ctrl" role="group" aria-label="Varian"><span class="vz-lbl">Coba</span>${cfg.variants.map((x, i) => chip(esc(x.label), `data-v="${i}"`, i === 0)).join('')}</div>
      ${sqlBox('')}<div data-out></div>
      <div class="vz-ctrl vz-play">${btn('Putar', 'data-act="play"', 'btn-primary')}${btn('Langkah', 'data-act="step"')}${btn('Semua', 'data-act="all"')}${btn('Ulang', 'data-act="reset"', 'btn-quiet')}<span class="vz-count" data-count></span></div>
      <p class="vz-note" data-note aria-live="polite"></p>`;
    const out = host.querySelector('[data-out]');
    const playBtn = host.querySelector('[data-act="play"]');

    function load() {
      res = db.q(cfg.variants[v].sql);
      n = res.values.length;
      host.querySelectorAll('[data-v]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.v) === v)));
      host.querySelector('.vz-sql code').innerHTML = hl(cfg.variants[v].sql);
      const pi = cfg.part ? res.columns.indexOf(cfg.part) : -1;
      const parts = pi >= 0 ? [...new Set(res.values.map((r) => String(r[pi])))] : [];
      const last = res.columns.length - 1;
      const max = Math.max(...res.values.map((r) => Number(r[last]) || 0));
      out.innerHTML = grid(res.columns, res.values.map((r, i) => ({
        k: `w${i}`, cls: pi >= 0 ? `g${parts.indexOf(String(r[pi])) % 6}` : '', cells: r,
        style: r.map((x, c) => (c === last && cfg.bar ? `--w:${Math.round(((Number(x) || 0) / max) * 100)}%` : '')),
      })), 'data-tbl');
      if (cfg.bar) out.querySelectorAll('.vz-b .vz-r').forEach((r) => r.lastElementChild.classList.add('has-bar'));
      update();
    }
    function update() {
      out.querySelectorAll('.vz-b .vz-r').forEach((r, i) => {
        r.classList.toggle('is-active', i === step - 1);
        r.classList.toggle('wv-hide', i >= step);
      });
      host.querySelector('[data-count]').textContent = `Baris ${step}/${n}`;
      const x = cfg.variants[v];
      host.querySelector('[data-note]').innerHTML = step
        ? `${x.note || ''} Baris ke-${step}: kolom <b>${esc(res.columns[res.columns.length - 1])}</b> = <b>${esc(fmt(res.values[step - 1][res.columns.length - 1]))}</b>.`
        : `${x.note || ''} Tekan <b>Putar</b> untuk melihat nilai kolom terakhir dihitung baris demi baris.`;
    }
    function setPlaying(on) {
      if (stop) { stop(); stop = null; }
      playBtn.textContent = on ? 'Jeda' : 'Putar';
      if (on) { if (step >= n) step = 0; stop = ticker(host, 800, () => { step++; update(); if (step >= n) { setPlaying(false); return false; } return true; }); }
    }
    host.addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]');
      if (b) { setPlaying(false); v = Number(b.dataset.v); step = 0; load(); return; }
      const a = e.target.closest('[data-act]');
      if (!a) return;
      if (a.dataset.act === 'play') setPlaying(!stop);
      else { setPlaying(false); step = a.dataset.act === 'step' ? (step >= n ? 0 : step + 1) : a.dataset.act === 'all' ? n : 0; update(); }
    });
    load();
  }

  const KINDS = { er, join, pick, filter, sort, group, window: windowViz };

  function mount(host, cfg, ctx) {
    const fn = KINDS[cfg.type];
    if (!fn) return;
    host.classList.add('vz', `vz--${cfg.type}`);
    try { fn(host, cfg, dbFor(ctx.SQL, ctx.schema)); } catch (e) {
      console.error('SqlViz', cfg.type, e);
      host.innerHTML = '<p class="vz-empty">Visual ini belum bisa ditampilkan.</p>';
    }
  }

  global.SqlViz = { mount };
})(window);
