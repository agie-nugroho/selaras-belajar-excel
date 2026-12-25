/*
 * Kerangka halaman Bedah Rumus dan Bedah Query: kotak isian, contoh, versi rapi yang bisa disalin,
 * catatan dengan tombol Betulkan, dan sorotan bagian yang sedang dibahas.
 * Semua dihitung di peramban. Isian pengguna tidak pernah ditulis ke alamat halaman atau dikirim ke mana pun.
 */
(function (global) {
  'use strict';

  const NOTE = {
    salah: ['Perlu dibetulkan', '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>'],
    awas: ['Hati-hati', '<path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.2v.1"/>'],
    info: ['Catatan', '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.1"/>'],
  };

  /**
   * cfg: { esc, pageHero, kind, state: { src }, title, lede, label, lead, rows, cls, privacy, contoh: [[label, isi]],
   *   empty, broken, explain(src), art(r), body(r), after(r, out) }
   * `lead`: HTML di kiri kotak isian; `art`: versi rapi; `body`: penjelasan di bawah ringkasan dan catatan.
   */
  function page(main, cfg) {
    const { esc, state, contoh } = cfg;
    if (!state.src) state.src = contoh[0][1];
    main.innerHTML = `
      <div class="container">
        ${cfg.pageHero({ kind: cfg.kind || 'referensi', title: cfg.title, lede: cfg.lede })}
        <div class="br ${cfg.cls || ''}">
          <div class="br-in">
            <label class="br-lbl" for="br-q">${cfg.label}</label>
            <div class="br-bar">${cfg.lead || ''}<textarea id="br-q" rows="${cfg.rows || 2}" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" aria-describedby="br-priv"></textarea></div>
            <div class="br-row"><p id="br-priv">${cfg.privacy}</p><button type="button" class="br-link" data-clear>Kosongkan</button></div>
            <div class="br-ex" role="group" aria-label="Contoh"><p>Coba contoh</p><div>${contoh.map(([t], i) => `<button type="button" class="ref-cat" data-ex="${i}">${esc(t)}</button>`).join('')}</div></div>
            <div class="br-f" hidden></div>
          </div>
          <div class="br-out"></div>
          <p class="visually-hidden" role="status"></p>
        </div>
      </div>`;

    const box = main.querySelector('#br-q');
    const art = main.querySelector('.br-f');
    const out = main.querySelector('.br-out');
    const status = main.querySelector('[role="status"]');
    let sayT = 0; let r = null;

    const plain = (s) => s.replace(/`/g, '');
    const fit = () => { box.style.height = 'auto'; box.style.height = `${box.scrollHeight}px`; };
    const fixBtn = (i, text) => `<button type="button" class="btn btn-ghost btn-sm" data-fix="${i}" aria-label="Betulkan: ${esc(plain(text))}">Betulkan</button>`;
    const note = (n, i, title = NOTE[n.kind][0]) => `<svg viewBox="0 0 24 24" aria-hidden="true">${NOTE[n.kind][1]}</svg><div><p><b>${title}.</b> ${rich(esc, n.text)}</p>${n.fix ? fixBtn(i, n.text) : ''}</div>`;

    function render() {
      r = cfg.explain(state.src);
      main.querySelectorAll('[data-ex]').forEach((b) => b.setAttribute('aria-pressed', String(contoh[b.dataset.ex][1] === state.src)));
      main.querySelector('[data-clear]').hidden = !state.src;
      fit();
      clearTimeout(sayT);
      sayT = setTimeout(() => { status.textContent = r.src ? plain(r.ok ? r.summary : r.error.msg) : ''; }, 900);

      art.hidden = !r.src;
      if (!r.src) { out.innerHTML = `<p class="br-empty">${cfg.empty}</p>`; return; }
      if (!r.ok) {
        const at = Math.min(r.error.at, r.src.length);
        // Yang ditandai satu kata utuh, atau satu tanda baca.
        const len = (/^\w+/.exec(r.src.slice(at)) || [' '])[0].length;
        art.innerHTML = `<pre>${esc(r.src.slice(0, at))}<mark>${esc(r.src.slice(at, at + len) || ' ')}</mark>${esc(r.src.slice(at + len))}</pre>`;
        out.innerHTML = `<div class="br-note br-note--salah">${note({ kind: 'salah', text: r.error.msg, fix: r.error.fix }, 'e', cfg.broken)}</div>`;
        return;
      }
      art.innerHTML = cfg.art(r);
      out.innerHTML = `
        <section aria-labelledby="br-h1"><h2 id="br-h1">Intinya</h2><p class="br-sum">${rich(esc, r.summary)}</p></section>
        ${r.notes.length ? `<ul class="br-notes">${r.notes.map((n, i) => `<li class="br-note br-note--${n.kind}">${note(n, i)}</li>`).join('')}</ul>` : ''}
        ${cfg.body(r)}`;
      if (cfg.after) cfg.after(r, out);
    }

    function set(src) { state.src = src; box.value = src; render(); }

    /** Menyorot bagian yang sedang dibahas satu langkah. */
    const lit = (li) => {
      art.classList.toggle('is-lit', !!li);
      art.querySelectorAll('[data-a]').forEach((x) => x.classList.toggle('is-on', !!li && +x.dataset.a >= +li.dataset.from && +x.dataset.a < +li.dataset.to));
    };
    out.addEventListener('pointerover', (e) => { if (e.pointerType !== 'touch') lit(e.target.closest('.br-steps > li')); });
    out.addEventListener('pointerleave', () => lit(null));
    out.addEventListener('click', (e) => {
      const b = e.target.closest('[data-fix]');
      if (b) { set(b.dataset.fix === 'e' ? r.error.fix : r.notes[b.dataset.fix].fix); box.focus({ preventScroll: true }); }
    });
    art.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-copy]');
      if (!b) return;
      const teks = r[b.dataset.copy];
      try {
        await navigator.clipboard.writeText(teks);
        const semula = b.dataset.label || (b.dataset.label = b.textContent);
        b.textContent = 'Tersalin'; status.textContent = 'Tersalin';
        setTimeout(() => { b.textContent = semula; }, 1600);
      } catch (err) { global.prompt('Salin teks ini:', teks); }
    });

    box.addEventListener('input', () => { state.src = box.value; render(); });
    // Isian contoh tersorot saat kotak dipilih, jadi menempel langsung menggantinya.
    box.addEventListener('focus', () => { if (contoh.some((c) => c[1] === state.src)) box.select(); });
    main.querySelector('[data-clear]').addEventListener('click', () => { set(''); box.focus(); });
    main.querySelector('.br-ex').addEventListener('click', (e) => { const b = e.target.closest('[data-ex]'); if (b) set(contoh[b.dataset.ex][1]); });
    set(state.src);
    let wide = box.clientWidth;
    new ResizeObserver(() => { if (box.clientWidth !== wide) { wide = box.clientWidth; fit(); } }).observe(box);
    // Kolom kiri menempel saat digulir. Kalau lebih tinggi dari layar, yang menempel bagian bawahnya.
    const left = main.querySelector('.br-in');
    new ResizeObserver(() => left.style.setProperty('--br-h', `${left.offsetHeight}px`)).observe(left);
    return cfg.title;
  }

  /** `bagian kode` di dalam kalimat menjadi <code>. */
  const rich = (esc, s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');

  global.BedahUI = { page, rich };
})(window);
