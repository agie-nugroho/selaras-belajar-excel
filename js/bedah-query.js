/* Halaman Bedah Query: tempel query SQL, lihat urutan database mengerjakannya beserta isi tabel di tiap langkah. */
import './sql-explain.js';
import './bedah-ui.js';

(function (global) {
  'use strict';

  const { page, rich } = global.BedahUI;
  const CLS = { kw: 'kw', fn: 'fn', str: 'st', num: 'nu', cm: 'cm' };
  // Baris contoh per langkah. Di HP lebih sedikit supaya langkahnya tidak berjauhan.
  const peekRows = () => (global.matchMedia('(max-width: 639.98px)').matches ? 3 : 5);
  const state = { src: '' };

  /** `opt`: { esc, pageHero, contoh, tables, tableNames, tableHTML(r, max), rows(daftarSql) → Promise, lessonLink(id), send(query) } */
  function view(main, opt) {
    const { esc } = opt;
    let turn = 0;
    const paint = (sql) => `<code>${global.SqlLint.paint(sql).trimEnd()}</code>`;
    const step = (s) => `
      <li data-from="${s.a}" data-to="${s.b}"><span class="br-n" aria-hidden="true">${s.n}</span><div>
        <p class="br-sn"><strong>${esc(s.name)}</strong><span data-delta="${s.n}"></span></p>
        <p class="br-code">${paint(s.code)}</p><p>${rich(esc, s.text)}</p>
        ${s.args.length ? `<dl>${s.args.map((a) => `<div><dt>${esc(a.label)}</dt><dd>${rich(esc, a.text)}</dd></div>`).join('')}</dl>` : ''}
        <div class="br-peek" data-peek="${s.n}"></div>
      </div></li>`;

    /** Kenapa isi tabel tidak bisa ditampilkan. '' kalau bisa. */
    function noPeek(r) {
      if (r.missing.length) return `Isi tabel per langkah hanya tersedia untuk tabel contoh ${esc(opt.tableNames)}. Untuk ${r.missing.map((t) => `<code>${esc(t)}</code>`).join(', ')}, yang tampil penjelasannya saja.`;
      if (r.foreign) return 'Query ini memakai cara tulis di luar SQLite, jadi yang tampil penjelasannya saja.';
      // Rekursi tanpa batas bisa membekukan halaman, jadi hanya dijalankan atas permintaan di Ruang query.
      if (/\brecursive\b/i.test(r.src)) return 'Query dengan <code>RECURSIVE</code> tidak dijalankan otomatis di sini. Buka di Ruang query untuk melihat hasilnya.';
      return '';
    }

    async function peek(r, out) {
      const mine = ++turn;
      if (noPeek(r)) return;
      const steps = r.blocks.flatMap((b) => b.steps.map((s, i) => ({ ...s, prev: i ? b.steps[i - 1].n : 0 }))).filter((s) => s.sql);
      const slot = (n) => out.querySelector(`[data-peek="${n}"]`);
      if (steps.length) slot(steps[0].n).innerHTML = '<p class="sql-msg">Memuat isi tabel…</p>';
      let res;
      try { res = await opt.rows(steps.map((s) => s.sql)); } catch (e) {
        if (mine === turn && steps.length) slot(steps[0].n).innerHTML = '<p class="sql-msg">Isi tabel gagal dimuat. Periksa koneksi, lalu muat ulang halaman.</p>';
        return;
      }
      if (mine !== turn) return;
      const count = {}; let failed = false;
      steps.forEach((s, i) => {
        const x = res[i];
        // Satu salah tulis membuat semua langkah sesudahnya gagal; cukup diceritakan sekali.
        if (x.error) { slot(s.n).innerHTML = failed ? '' : `<p class="sql-msg">Isi tabel berhenti di sini. ${esc(global.SqlLint.explain(x.error, opt.tables))}</p>`; failed = true; return; }
        count[s.n] = x.values.length;
        slot(s.n).innerHTML = opt.tableHTML(x, peekRows());
        if (s.prev in count && count[s.prev] !== count[s.n]) out.querySelector(`[data-delta="${s.n}"]`).textContent = `${count[s.prev]} baris jadi ${count[s.n]}`;
      });
    }

    return page(main, {
      ...opt, state,
      kind: 'query', cls: 'br-sql', rows: 8,
      title: 'Bedah Query',
      lede: 'Tempel query SQL apa saja. Kamu akan lihat urutan database mengerjakannya, dan isi tabel berubah di tiap langkah.',
      label: 'Query SQL',
      privacy: 'Query kamu hanya dibaca di perangkat ini.',
      empty: 'Tempel atau ketik query, penjelasannya langsung muncul di sini.',
      broken: 'Query-nya belum bisa dibaca',
      explain: (src) => global.SqlExplain.explain(src, opt.tables),
      art: (r) => `<pre>${r.pretty.map((x) => (x.t === 'ws' ? x.s : `<span${CLS[x.t] ? ` class="${CLS[x.t]}"` : ''} data-a="${x.a}">${esc(x.s)}</span>`)).join('')}</pre>
        <div class="br-copy"><button type="button" class="btn btn-ghost btn-sm" data-copy="text">Salin versi rapi</button><a class="btn btn-ghost btn-sm" href="#/sql/latihan" data-send>Buka di Ruang query</a></div>`,
      body(r) {
        const why = noPeek(r);
        const many = r.blocks.length > 1;
        const total = r.blocks.reduce((n, b) => n + b.steps.length, 0);
        return `<section aria-labelledby="br-h2"><h2 id="br-h2">${total > 1 ? 'Urutan database mengerjakannya' : 'Yang dikerjakan database'}</h2>
          ${total > 2 ? '<p class="br-lead">Urutannya beda dengan cara kita menulis: <code>FROM</code> dulu, <code>SELECT</code> belakangan.</p>' : ''}
          ${why ? `<p class="br-lead">${why}</p>` : ''}
          ${r.blocks.map((b) => `${many ? `<h3 class="br-bt">${rich(esc, b.title)}</h3>${b.note ? `<p class="br-lead">${rich(esc, b.note)}</p>` : ''}` : ''}<ol class="br-steps" start="${b.steps[0].n}">${b.steps.map(step).join('')}</ol>`).join('')}</section>
        ${r.words.length ? `<section aria-labelledby="br-h3"><h2 id="br-h3">Perintah yang dipakai</h2><ul class="br-fns">${r.words.map((w) => `<li><code>${esc(w.w)}</code><p>${rich(esc, w.d)}</p>${w.lesson ? `<p class="br-go">${opt.lessonLink(w.lesson)}</p>` : ''}</li>`).join('')}</ul></section>` : ''}`;
      },
      after(r, out) {
        main.querySelector('[data-send]').addEventListener('click', () => opt.send(r.text));
        peek(r, out);
      },
    });
  }

  global.SelarasBedahQuery = { view, state };
})(window);
