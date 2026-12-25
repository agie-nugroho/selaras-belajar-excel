/* Halaman Bedah Rumus: tempel rumus Excel, dapat penjelasannya langkah demi langkah. */
import './formula-explain.js';
import './bedah-ui.js';

(function (global) {
  'use strict';

  const XL = global.XL;
  const REF = global.REFERENCE;
  const { page, rich } = global.BedahUI;

  const CONTOH = [
    ['Mencari harga', '=IFERROR(VLOOKUP(A2, F2:H6, 3), "Tidak ada")'],
    ['Nilai jadi huruf', '=IF(B2>=85, "A", IF(B2>=75, "B", "C"))'],
    ['Total dengan syarat', '=SUMIFS(E2:E100, B2:B100, "Jakarta", C2:C100, ">=1000000")'],
    ['INDEX dan MATCH', '=INDEX($C$2:$C$50, MATCH(H2, $A$2:$A$50, 0))'],
    ['Kata pertama', '=LEFT(A2, FIND(" ", A2)-1)'],
  ];
  const state = { src: '' };

  /** `opt`: { esc, pageHero, refHref, lessonTitle(id) } */
  function view(main, opt) {
    const { esc } = opt;
    const asked = new URLSearchParams(location.hash.split('?')[1] || '').get('fungsi');
    const entry = asked && REF.functions.find((f) => f.name === asked);
    if (entry) state.src = entry.example;

    const seg = (x) => {
      if (x.t === 'step') return `<span class="br-hasil">hasil langkah ${x.n}</span>`;
      if (x.t === 'ws') return esc(x.s);
      const cls = x.c === undefined ? `br-${x.t}` : `ref-c ref-${x.c}`;
      return `<span class="${cls}"${x.a === undefined ? '' : ` data-a="${x.a}"`}>${esc(x.s)}</span>`;
    };
    const code = (segs) => `<code>${segs.map(seg).join('')}</code>`;

    function fnRow(name) {
      const f = REF.functions.find((x) => x.name === name);
      if (!f) return '';
      const drill = global.DRILLS.fns.find((x) => x.name === name);
      const lesson = REF.lessonOf[name];
      return `<li><code>${name}</code><p>${esc(f.desc)}</p><p class="br-go">${lesson ? `<a href="#/pelajaran/${lesson}">Pelajaran: ${esc(opt.lessonTitle(lesson))}</a>` : ''}${drill ? `<a href="#/latihan/${drill.slug}">Latihan</a>` : ''}<a href="${esc(opt.refHref('fungsi', name))}">Kamus</a></p></li>`;
    }

    return page(main, {
      ...opt, state, contoh: CONTOH,
      title: 'Bedah Rumus',
      lede: 'Ada rumus orang lain yang bikin bingung? Tempel di sini. Tiap bagiannya dijelaskan berurutan, lengkap dengan hal yang perlu dibetulkan.',
      label: 'Rumus Excel',
      lead: '<span class="br-fx" aria-hidden="true">fx</span>',
      privacy: 'Rumusmu hanya dibaca di perangkat ini.',
      empty: 'Tempel atau ketik rumus, penjelasannya langsung muncul di sini.',
      broken: 'Rumusnya belum lengkap',
      explain: XL.explainFormula,
      art: (r) => `<pre><span class="br-op">=</span>${r.pretty.map(seg).join('')}</pre>
        <div class="br-copy">${r.comma === r.semicolon ? '<button type="button" class="btn btn-ghost btn-sm" data-copy="comma">Salin rumus</button>'
          : '<button type="button" class="btn btn-ghost btn-sm" data-copy="semicolon">Salin versi titik koma</button><button type="button" class="btn btn-ghost btn-sm" data-copy="comma">Salin versi koma</button><p>Excel dengan pengaturan wilayah Indonesia memakai titik koma. Pengaturan Inggris memakai koma.</p>'}</div>`,
      body(r) {
        const fns = r.fns.map(fnRow).join('');
        return `${r.steps.length ? `<section aria-labelledby="br-h2"><h2 id="br-h2">${r.steps.length > 1 ? 'Urutan Excel menghitungnya' : 'Isi rumusnya'}</h2><ol class="br-steps">${r.steps.map((s) => `
          <li data-from="${s.a}" data-to="${s.b}"><span class="br-n" aria-hidden="true">${s.n}</span><div>
            <p class="br-code">${code(s.segs)}</p><p>${rich(esc, s.text)}</p>
            ${s.args.length ? `<dl>${s.args.map((a) => `<div><dt>${esc(a.label)}</dt><dd>${code(a.segs)}${a.note ? ` <span>${rich(esc, a.note)}</span>` : ''}</dd></div>`).join('')}</dl>` : ''}
          </div></li>`).join('')}</ol></section>` : ''}
        ${fns ? `<section aria-labelledby="br-h3"><h2 id="br-h3">Fungsi yang dipakai</h2><ul class="br-fns">${fns}</ul></section>` : ''}`;
      },
    });
  }

  global.SelarasBedah = { view, state };
})(window);
