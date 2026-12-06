/*
 * Dialog konfirmasi dan pemberitahuan pengganti confirm()/alert() bawaan peramban.
 * Memakai <dialog> + showModal(), jadi fokus terkunci di dalam dialog,
 * Esc membatalkan, dan elemen di belakangnya tidak bisa diklik.
 *
 *   const ok = await Dialog.confirm({ title, message, confirmText, tone: 'danger' });
 *   await Dialog.alert({ title, message });
 */
(function (global) {
  'use strict';

  const ICONS = {
    alert: '<path d="M12 9v4M12 16.5v.01"/><path d="M10.3 3.9 2.6 17.2A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>',
    error: '<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/>',
  };

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let open = null;

  function show(opts) {
    const o = Object.assign({ tone: 'info', confirmText: 'Oke', cancelText: 'Batal', cancel: true }, opts);
    if (open) open.close('cancel');

    const dlg = document.createElement('dialog');
    dlg.className = `dlg dlg--${o.tone}`;
    dlg.setAttribute('aria-labelledby', 'dlg-title');
    dlg.setAttribute('aria-describedby', 'dlg-msg');
    const TONE_ICON = { danger: 'alert', warn: 'alert', info: 'info', error: 'error' };
    const icon = ICONS[o.icon || TONE_ICON[o.tone]] || ICONS.info;
    dlg.innerHTML = `
      <form method="dialog" class="dlg-card">
        <span class="dlg-icon" aria-hidden="true"><svg viewBox="0 0 24 24">${icon}</svg></span>
        <h2 class="dlg-title" id="dlg-title">${esc(o.title)}</h2>
        <p class="dlg-msg" id="dlg-msg">${esc(o.message || '')}</p>
        ${o.detail ? `<p class="dlg-detail">${esc(o.detail)}</p>` : ''}
        <div class="dlg-actions">
          ${o.cancel ? `<button class="btn btn-ghost" value="cancel" data-dlg="cancel">${esc(o.cancelText)}</button>` : ''}
          <button class="btn ${o.tone === 'danger' ? 'btn-danger' : 'btn-primary'}" value="ok" data-dlg="ok">${esc(o.confirmText)}</button>
        </div>
      </form>`;
    document.body.appendChild(dlg);
    open = dlg;

    return new Promise((resolve) => {
      // Klik di luar kartu (di area gelap) = batal.
      dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close('cancel'); });
      dlg.addEventListener('close', () => {
        const ok = dlg.returnValue === 'ok';
        if (open === dlg) open = null;
        dlg.classList.add('is-leaving');
        const done = () => dlg.remove();
        if (document.documentElement.dataset.motion === 'reduce') done();
        else setTimeout(done, 160);
        resolve(ok);
      }, { once: true });

      dlg.showModal();
      // Tindakan berbahaya: fokus awal di "Batal" supaya Enter tidak langsung menghapus.
      const first = dlg.querySelector(o.tone === 'danger' && o.cancel ? '[data-dlg="cancel"]' : '[data-dlg="ok"]');
      first.focus();
    });
  }

  global.Dialog = {
    confirm(opts) { return show(Object.assign({ confirmText: 'Lanjutkan' }, opts)); },
    alert(opts) { return show(Object.assign({ tone: 'error', confirmText: 'Mengerti' }, opts, { cancel: false })).then(() => undefined); },
  };
})(window);
