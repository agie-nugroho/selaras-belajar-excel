/*
 * Bingkai ala Excel untuk lembar kerja: judul file, ribbon Home/Formulas,
 * dan tab lembar. Hanya berisi tombol yang benar-benar bekerja.
 *
 * Dipanggil SheetView saat opts.chrome = { file, tab } diisi.
 */
(function (global) {
  'use strict';

  const XL = global.XL;
  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const svg = (d) => `<svg viewBox="0 0 20 20" aria-hidden="true">${d}</svg>`;

  const ICON = {
    undo: svg('<path d="M4 8h8a4 4 0 0 1 0 8H8M7 4.5 3.5 8 7 11.5"/>'),
    redo: svg('<path d="M16 8H8a4 4 0 0 0 0 8h4M13 4.5 16.5 8 13 11.5"/>'),
    paste: svg('<path d="M7 4H4.5v13h5M13 4h2.5v3M7 2.8h6v2.6H7zM10 8.5h6.5v8.7H10z"/>'),
    cut: svg('<path d="M6 3l6.5 10M14 3L7.5 13"/><circle cx="5.6" cy="15" r="2.2"/><circle cx="14.4" cy="15" r="2.2"/>'),
    copy: svg('<path d="M7 6.5h9v11H7zM13 6.5V3H4v11h3"/>'),
    sum: '<span class="xl-g" aria-hidden="true">Σ</span>',
    fill: svg('<path d="M3.5 3.5h13v4h-13zM10 9.5v7M6.8 13.5 10 16.7l3.200-3.200"/>'),
    pct: '<span class="xl-g" aria-hidden="true">%</span>',
    comma: '<span class="xl-g xl-g--sm" aria-hidden="true">000</span>',
    more: '<span class="xl-g xl-g--sm" aria-hidden="true">.00→</span>',
    less: '<span class="xl-g xl-g--sm" aria-hidden="true">←.0</span>',
    fn: '<span class="xl-g xl-g--fx" aria-hidden="true">fx</span>',
  };

  /** [perintah, tulisan (kosong = ikon saja), keterangan] */
  const TABS = {
    Home: [
      ['Undo', [['undo', '', 'Batalkan (Ctrl+Z)'], ['redo', '', 'Ulangi (Ctrl+Y)']]],
      ['Clipboard', [['paste', 'Paste', 'Tempel (Ctrl+V)'], ['cut', '', 'Potong (Ctrl+X)'], ['copy', '', 'Salin (Ctrl+C)']]],
      ['Number', [['pct', '', 'Format persen'], ['comma', '', 'Pemisah ribuan'], ['more', '', 'Tambah angka desimal'], ['less', '', 'Kurangi angka desimal']]],
      ['Editing', [['sum', 'AutoSum', 'Jumlahkan angka di atas atau di kiri sel'], ['fill', 'Fill Down', 'Salin sel teratas pilihan ke bawah (Ctrl+D)']]],
    ],
    Formulas: [
      ['AutoSum', [['sum', 'AutoSum', 'Jumlahkan angka di atas atau di kiri sel']]],
      ['Function Library', ['SUM', 'AVERAGE', 'COUNT', 'MAX', 'MIN', 'IF', 'SUMIF', 'COUNTIF', 'VLOOKUP', 'XLOOKUP'].map((n) => ['fn:' + n, n, `Mulai rumus ${n} di sel aktif`])],
    ],
  };

  const buttonHTML = ([cmd, text, tip]) => `<button type="button" class="xl-btn${text ? ' has-text' : ''}" data-cmd="${cmd}" title="${tip}"${text ? '' : ` aria-label="${tip}"`} tabindex="-1">${cmd.startsWith('fn:') ? ICON.fn : ICON[cmd]}${text ? `<span>${text}</span>` : ''}</button>`;

  function run(view, cmd) {
    const { r, c } = view.sel;
    const ed = view.editing;
    if (cmd.startsWith('fn:')) {
      const name = cmd.slice(3);
      if (ed && ed.input.value[0] === '=') {
        const i = ed.input;
        i.focus();
        i.setRangeText(name + '(', i.selectionStart, i.selectionEnd, 'end');
        i.dispatchEvent(new Event('input'));
        return;
      }
      if (ed) view.cancelEdit();
      if (view.canEdit(r, c)) view.startEdit('enter', `=${name}(`); else view.say('Sel ini terkunci. Pilih sel kosong dulu.');
      return;
    }
    if (ed) view.commitEdit(true);
    view.scroll.focus({ preventScroll: true });
    if (cmd === 'undo') view.undo();
    else if (cmd === 'redo') view.redo();
    else if (cmd === 'copy' || cmd === 'cut') view.copy(cmd === 'cut');
    else if (cmd === 'paste') { if (view.clip) view.pasteInternal(); else view.say('Salin sel dulu, baru tempel. Dari luar lembar ini, pakai Ctrl+V.'); }
    else if (cmd === 'fill') { if (!view.fillDown()) view.say('Pilih sel berisi rumus bersama sel kosong di bawahnya, lalu tekan Fill Down.'); }
    else if (cmd === 'sum') view.autoSum();
    else view.setFormat((f) => (cmd === 'pct' ? '0%' : cmd === 'comma' ? '#,##0' : XL.bumpDecimals(f, cmd === 'more' ? 1 : -1)));
  }

  /** Panah kiri/kanan berpindah tombol; hanya satu tombol yang masuk urutan Tab. */
  function rove(box, sel) {
    const items = () => [...box.querySelectorAll(sel)].filter((b) => b.offsetParent);
    box.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      const list = items();
      const next = list[(list.indexOf(document.activeElement) + d + list.length) % list.length];
      if (!next) return;
      e.preventDefault();
      list.forEach((b) => { b.tabIndex = -1; });
      next.tabIndex = 0;
      next.focus();
    });
  }

  XL.sheetChrome = function (view, o) {
    const top = document.createElement('div');
    top.className = 'xl-top';
    const names = Object.keys(TABS);
    top.innerHTML = `
      <div class="xl-title"><span class="xl-file">${esc(o.file)}</span></div>
      <div class="xl-tabs" role="tablist" aria-label="Menu Excel">${names.map((n, i) => `<button type="button" role="tab" id="${view.id}-t${i}" aria-controls="${view.id}-p${i}" aria-selected="${!i}" tabindex="${i ? -1 : 0}" data-tab="${i}">${n}</button>`).join('')}</div>
      ${names.map((n, i) => `<div class="xl-ribbon" role="tabpanel" id="${view.id}-p${i}" aria-labelledby="${view.id}-t${i}"${i ? ' hidden' : ''}>${TABS[n].map(([g, btns]) => `<div class="xl-group" role="group" aria-label="${g}"><div class="xl-btns">${btns.map(buttonHTML).join('')}</div><span class="xl-cap" aria-hidden="true">${g}</span></div>`).join('')}</div>`).join('')}`;
    const tabs = [...top.querySelectorAll('[data-tab]')];
    const panels = [...top.querySelectorAll('.xl-ribbon')];
    panels.forEach((p) => { p.querySelector('.xl-btn').tabIndex = 0; rove(p, '.xl-btn'); });
    rove(top.querySelector('.xl-tabs'), '[data-tab]');
    // Fokus tetap di sel yang sedang diketik saat tombol diklik.
    top.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
    top.addEventListener('click', (e) => {
      const tab = e.target.closest('[data-tab]');
      if (tab) {
        tabs.forEach((t, i) => { const on = t === tab; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; panels[i].hidden = !on; });
        return;
      }
      const b = e.target.closest('[data-cmd]');
      if (b) run(view, b.dataset.cmd);
    });

    const foot = document.createElement('div');
    foot.className = 'xl-sheets';
    foot.innerHTML = `<span class="xl-sheet-tab">${esc(o.tab)}</span>`;
    return { top, foot };
  };
})(window);
