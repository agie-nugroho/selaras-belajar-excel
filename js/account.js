/*
 * Halaman akun Selaras: masuk, daftar, lupa/atur ulang kata sandi,
 * harga, checkout (QRIS statis atau mode uji), halaman bayar, dan halaman akun. Dipanggil dari router app.js.
 */
(function (global) {
  'use strict';

  const RETURN_KEY = 'selaras:kembali';
  const NOTICE_KEY = 'selaras:pesan';
  const EMAIL_KEY = 'selaras:email';
  const COOL_KEY = 'selaras:jeda';
  const RESEND_WAIT = 60; // Supabase menolak email ulang ke alamat yang sama dalam 60 detik.

  const ICON = {
    google: '<svg class="g-logo" viewBox="0 0 18 18" aria-hidden="true"><path class="g-r" d="M9 3.48c1.69 0 2.83.73 3.48 1.34l2.54-2.48C13.46.89 11.43 0 9 0 5.48 0 2.44 2.02.96 4.96l2.91 2.26C4.6 5.05 6.62 3.48 9 3.48z"/><path class="g-b" d="M17.64 9.2c0-.74-.06-1.28-.19-1.84H9v3.34h4.96c-.1.83-.64 2.08-1.84 2.92l2.84 2.2c1.7-1.57 2.68-3.88 2.68-6.62z"/><path class="g-y" d="M3.88 10.78A5.54 5.54 0 0 1 3.58 9c0-.62.11-1.22.29-1.78L.96 4.96A9 9 0 0 0 0 9c0 1.45.35 2.82.96 4.04l2.92-2.26z"/><path class="g-g" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.84-2.2c-.76.53-1.78.9-3.12.9-2.38 0-4.4-1.57-5.12-3.74L.97 13.04C2.45 15.98 5.48 18 9 18z"/></svg>',
    eye: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M1.8 10s3-5.6 8.2-5.6S18.2 10 18.2 10s-3 5.6-8.2 5.6S1.8 10 1.8 10z"/><circle cx="10" cy="10" r="2.6"/></svg>',
    eyeOff: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3l14 14M8.2 4.6A8.6 8.6 0 0 1 10 4.4c5.2 0 8.2 5.6 8.2 5.6a14 14 0 0 1-2.4 3.1M5.4 6.2A13.6 13.6 0 0 0 1.8 10s3 5.6 8.2 5.6c1.3 0 2.5-.3 3.5-.8M8.2 8.2a2.6 2.6 0 0 0 3.6 3.6"/></svg>',
    lock: '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="4" y="9" width="12" height="8.5" rx="2"/><path d="M6.8 9V6.6a3.2 3.2 0 0 1 6.4 0V9"/></svg>',
    check: '<svg class="check" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5"/></svg>',
    arrow: '<svg class="arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>',
    shield: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.2l6 2.3v4.7c0 4-2.6 6.9-6 8.6-3.4-1.7-6-4.6-6-8.6V4.5z"/><path d="M7.4 10l1.9 1.8 3.4-3.6"/></svg>',
    qris: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v1M14 20h1M17 17h4v4h-4"/></svg>',
    bank: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9.5L12 4l9 5.5M5 10v8M9.6 10v8M14.4 10v8M19 10v8M3 20.5h18"/></svg>',
    wallet: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3"/><rect x="4" y="8" width="16" height="11" rx="2.5"/><path d="M16 13.5h.01"/></svg>',
  };

  const rupiah = (n) => 'Rp' + new Intl.NumberFormat('id-ID').format(n);
  const fmtDate = (d) => new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const fmtDateTime = (d) => new Date(d).toLocaleString('id-ID', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const initial = (name, email) => ((name || email || '?').trim()[0] || '?').toUpperCase();
  const escAttr = (s) => String(s).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
  /** Isi lingkaran avatar: foto bila ada, kalau tidak huruf pertama nama. */
  const avatarHTML = (user) => (user.avatar ? `<img src="${escAttr(user.avatar)}" alt="">` : escAttr(initial(user.name, user.email)));

  /** Memotong foto jadi persegi 192px di peramban, sebelum disimpan. */
  async function squarePhoto(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const cv = document.createElement('canvas');
      cv.width = cv.height = 192;
      const g = cv.getContext('2d');
      g.fillStyle = '#fff'; // PNG transparan
      g.fillRect(0, 0, 192, 192);
      g.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 192, 192);
      return cv.toDataURL('image/jpeg', 0.86);
    } catch (e) {
      throw new Error('Foto ini tidak bisa dibaca. Pilih JPG, PNG, atau WebP.');
    } finally { URL.revokeObjectURL(url); }
  }

  function create(ctx) {
    const { main, esc, store, lessons, levels, gm } = ctx;
    const Auth = global.Auth;
    const CFG = Auth.config;
    const paidPlans = CFG.plans.filter((p) => p.price > 0);

    // Promo: sisa kuota dari server, disimpan per akun. Halaman harga digambar ulang saat angkanya datang.
    let promo = { key: undefined, left: 0, at: 0 };
    const priceOf = (p) => (promo.left > 0 && CFG.promo && CFG.promo.prices[p.id]) || p.price;
    const hargaMulai = () => rupiah(Math.min(...paidPlans.map(priceOf)));
    const priceHTML = (p) => priceOf(p) < p.price
      ? `<s class="price-old">${rupiah(p.price)}</s> <strong>${rupiah(priceOf(p))}</strong>`
      : `<strong>${p.price ? rupiah(p.price) : 'Rp0'}</strong>`;
    const promoNote = () => promo.left > 0
      ? `<p class="promo-note">Harga promo untuk ${CFG.promo.quota} pembeli pertama. Sisa <strong>${promo.left}</strong> kuota, setelah itu harga kembali normal. Berlaku sekali per akun.</p>`
      : '';
    function loadPromo() {
      const u = Auth.user();
      const key = u ? u.id : null;
      if (!CFG.promo || (promo.key === key && Date.now() - promo.at < 60000)) return;
      promo = { key, left: promo.left, at: Date.now() };
      Auth.promoLeft().then((n) => {
        if (n === promo.left) return;
        promo.left = n;
        document.querySelectorAll('[data-mulai]').forEach((el) => { el.textContent = hargaMulai(); });
        if (/^#\/((excel|sql|scm)\/)?(harga|langganan)/.test(location.hash)) global.dispatchEvent(new HashChangeEvent('hashchange'));
      }).catch(() => {});
    }
    const track = (name, props) => global.Track && global.Track(name, props);
    const firstOfLevel = (lv) => lessons.find((l) => l.level === lv);

    // Pesan galat di bawah kolom hilang begitu kolomnya diperbaiki.
    main.addEventListener('input', (e) => {
      const input = e.target;
      if (!input.matches || !input.matches('.fld input[aria-invalid]')) return;
      input.removeAttribute('aria-invalid');
      const msg = document.getElementById(input.id + '-msg');
      if (msg) msg.textContent = '';
    });

    /* ---------- Utilitas formulir ---------- */

    function takeReturn(fallback) {
      const to = sessionStorage.getItem(RETURN_KEY);
      sessionStorage.removeItem(RETURN_KEY);
      return to && to.startsWith('#/') ? to : fallback;
    }
    function rememberReturn(hash, notice) {
      sessionStorage.setItem(RETURN_KEY, hash);
      if (notice) sessionStorage.setItem(NOTICE_KEY, notice);
    }
    function takeNotice() {
      const n = sessionStorage.getItem(NOTICE_KEY);
      sessionStorage.removeItem(NOTICE_KEY);
      return n;
    }

    /* ---------- Masuk dengan Google ---------- */

    // Tombol disembunyikan sampai provider Google terbukti aktif di Supabase.
    function googleBlock(isSignUp) {
      return `
        <div class="oauth" data-oauth hidden>
          <button class="btn btn-ghost btn-lg btn-google" type="button" data-google>${ICON.google}<span>${isSignUp ? 'Daftar dengan Google' : 'Masuk dengan Google'}</span></button>
          ${isSignUp ? '<p class="oauth-terms">Dengan melanjutkan, kamu menyetujui <a href="#/ketentuan">Ketentuan</a> dan <a href="#/privasi">Kebijakan privasi</a>.</p>' : ''}
          <p class="oauth-or"><span>atau dengan email</span></p>
        </div>`;
    }

    function bindGoogle(form) {
      const box = main.querySelector('[data-oauth]');
      if (!box) return;
      Auth.googleAvailable().then((ok) => { if (ok && box.isConnected) box.hidden = false; });
      const btn = box.querySelector('[data-google]');
      btn.addEventListener('click', async () => {
        alertBox(form, '');
        const to = takeReturn('#/belajar');
        try {
          await busy(btn, () => Auth.signInWithGoogle(to));
        } catch (err) {
          rememberReturn(to);
          alertBox(form, err.message, 'error');
        }
      });
    }

    function localModeNote() {
      if (!Auth.isLocalMode()) return '';
      return `<p class="mode-note"><strong>Mode pratinjau lokal.</strong> Akun hanya tersimpan di peramban ini, belum di server. Hubungkan Supabase (lihat <code>js/config.js</code>) untuk login sungguhan.</p>`;
    }

    function pwField(id, label, autocomplete, extra) {
      return `
        <div class="fld">
          <div class="fld-row"><label for="${id}">${label}</label>${extra || ''}</div>
          <div class="pw">
            <input id="${id}" name="${id}" type="password" autocomplete="${autocomplete}" required spellcheck="false" aria-describedby="${id}-msg">
            <button type="button" class="pw-toggle" aria-label="Tampilkan kata sandi" aria-pressed="false">${ICON.eye}</button>
          </div>
          <p class="fld-msg" id="${id}-msg"></p>
        </div>`;
    }

    function textField(id, label, type, autocomplete, value) {
      return `
        <div class="fld">
          <label for="${id}">${label}</label>
          <input id="${id}" name="${id}" type="${type}" autocomplete="${autocomplete}" ${type === 'email' ? 'inputmode="email" spellcheck="false"' : ''} required value="${esc(value || '')}" aria-describedby="${id}-msg">
          <p class="fld-msg" id="${id}-msg"></p>
        </div>`;
    }

    function strengthMeter(id) {
      return `
        <div class="pw-meter" id="${id}-meter" data-score="0" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        <ul class="pw-rules" id="${id}-rules">
          <li data-rule="len">Minimal 8 karakter</li>
          <li data-rule="alpha">Ada huruf</li>
          <li data-rule="num">Ada angka</li>
        </ul>`;
    }

    function bindStrength(root, id) {
      const input = root.querySelector('#' + id);
      const meter = root.querySelector(`#${id}-meter`);
      const rules = root.querySelector(`#${id}-rules`);
      const update = () => {
        const v = input.value;
        meter.dataset.score = String(Auth.passwordScore(v));
        rules.querySelector('[data-rule="len"]').classList.toggle('ok', v.length >= 8);
        rules.querySelector('[data-rule="alpha"]').classList.toggle('ok', /[a-zA-Z]/.test(v));
        rules.querySelector('[data-rule="num"]').classList.toggle('ok', /[0-9]/.test(v));
      };
      input.addEventListener('input', update);
      update();
    }

    function bindToggles(root) {
      root.querySelectorAll('.pw-toggle').forEach((btn) => {
        btn.addEventListener('click', () => {
          const input = btn.parentElement.querySelector('input');
          const show = input.type === 'password';
          input.type = show ? 'text' : 'password';
          btn.setAttribute('aria-pressed', show ? 'true' : 'false');
          btn.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
          btn.innerHTML = show ? ICON.eyeOff : ICON.eye;
          input.focus();
        });
      });
    }

    function alertBox(form, msg, kind) {
      const box = form.querySelector('.form-alert');
      if (!msg) { box.hidden = true; box.textContent = ''; return; }
      box.className = 'form-alert' + (kind ? ' is-' + kind : '');
      box.textContent = msg;
      box.hidden = false;
    }

    /* Jeda kirim ulang email, disimpan per tab supaya tetap berlaku setelah pindah halaman. */
    function coolLeft(id) {
      try {
        const m = JSON.parse(sessionStorage.getItem(COOL_KEY) || '{}');
        return Math.max(0, Math.ceil(((m[id] || 0) - Date.now()) / 1000));
      } catch (e) { return 0; }
    }
    function coolStart(id, sec) {
      try {
        const m = JSON.parse(sessionStorage.getItem(COOL_KEY) || '{}');
        m[id] = Date.now() + sec * 1000;
        sessionStorage.setItem(COOL_KEY, JSON.stringify(m));
      } catch (e) { /* diblokir */ }
    }
    /** Kunci tombol selama jeda dengan hitung mundur di labelnya. */
    function cooldown(btn, id, label) {
      clearInterval(btn._cool);
      const tick = () => {
        if (!btn.isConnected) { clearInterval(btn._cool); return; }
        const left = coolLeft(id);
        btn.disabled = left > 0;
        btn.textContent = left > 0 ? `${label} (${left} dtk)` : label;
        if (!left) clearInterval(btn._cool);
      };
      tick();
      btn._cool = setInterval(tick, 1000);
    }
    /**
     * Kirim email (konfirmasi / atur ulang) lewat tombol, dengan jeda 60 detik.
     * Bila server meminta menunggu lebih lama, hitung mundurnya mengikuti server.
     */
    async function sendWithCooldown(btn, id, label, fn) {
      if (coolLeft(id)) return false;
      try {
        await busy(btn, fn);
        coolStart(id, RESEND_WAIT);
        return true;
      } catch (e) {
        const wait = String(e.message).match(/Tunggu (\d+) detik/);
        if (wait) coolStart(id, Number(wait[1]));
        throw e;
      } finally {
        cooldown(btn, id, label);
      }
    }
    const rememberEmail = (email) => { try { sessionStorage.setItem(EMAIL_KEY, String(email || '').trim().toLowerCase()); } catch (e) { /* diblokir */ } };
    const lastEmail = () => { try { return sessionStorage.getItem(EMAIL_KEY) || ''; } catch (e) { return ''; } };

    /** Tombol kirim ulang email konfirmasi di dalam kotak pesan form masuk. */
    function offerResend(form, email) {
      const box = form.querySelector('.form-alert');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-ghost btn-sm form-alert-act';
      const label = 'Kirim ulang email konfirmasi';
      box.appendChild(btn);
      cooldown(btn, 'signup:' + email, label);
      btn.addEventListener('click', async () => {
        try {
          await sendWithCooldown(btn, 'signup:' + email, label, () => Auth.resendConfirmation(email));
          box.firstChild.textContent = `Email konfirmasi dikirim ulang ke ${email}. Biasanya tiba dalam 1–2 menit; cek juga folder Spam dan Promosi.`;
          box.className = 'form-alert is-success';
        } catch (e) {
          box.firstChild.textContent = e.message;
        }
      });
    }

    /** Kotak pesan dengan tautan tindakan lanjutan di bawahnya. */
    function alertWithLinks(form, msg, kind, links) {
      alertBox(form, msg, kind);
      const box = form.querySelector('.form-alert');
      const p = document.createElement('p');
      p.className = 'form-alert-links';
      p.innerHTML = links.map(([href, text]) => `<a href="${href}">${text}</a>`).join('<span aria-hidden="true"> · </span>');
      box.appendChild(p);
    }

    /** Halaman "cek email": langkah berikutnya jelas, kirim ulang dengan hitung mundur. */
    function checkEmailPage({ title, addr, steps, coolId, resend, back, backText, note }) {
      authShell({
        title,
        sub: `Kami mengirim email ke <strong>${esc(addr)}</strong>.`,
        body: `<div class="form-alert" role="status" data-resend-alert hidden></div>
          <ol class="auth-steps">${steps.map((t) => `<li><span>${t}</span></li>`).join('')}</ol>
          <p class="auth-hint">${note}</p>
          <div class="auth-actions">
            <a class="btn btn-primary btn-lg auth-submit" href="#/masuk" data-to-signin>Ke halaman masuk</a>
            <button class="btn btn-ghost btn-lg" type="button" data-resend>Kirim ulang email</button>
          </div>`,
        foot: `<a href="${location.hash || '#/'}" data-back>${backText}</a>`,
      });
      // Alamat hash tidak berubah, jadi tampilkan ulang formulirnya secara langsung.
      main.querySelector('[data-back]').addEventListener('click', (e) => { e.preventDefault(); back(); });
      const btn = main.querySelector('[data-resend]');
      const box = main.querySelector('[data-resend-alert]');
      const show = (msg, kind) => { box.textContent = msg; box.className = 'form-alert is-' + kind; box.hidden = false; };
      main.querySelector('[data-to-signin]').addEventListener('click', () => rememberEmail(addr));
      // Email baru saja dikirim, jadi tombolnya langsung menunggu jeda.
      cooldown(btn, coolId, 'Kirim ulang email');
      btn.addEventListener('click', async () => {
        try {
          await sendWithCooldown(btn, coolId, 'Kirim ulang email', resend);
          show('Email dikirim ulang. Biasanya tiba dalam 1–2 menit; cek juga folder Spam dan Promosi.', 'success');
        } catch (e) { show(e.message, 'error'); }
      });
    }

    /** Pesan validasi email: kosong dibedakan dari format salah. '' bila valid. */
    function emailProblem(value, example = true) {
      const v = String(value || '').trim().toLowerCase();
      if (!v) return 'Isi email terlebih dahulu.';
      if (!Auth.validEmail(v)) return 'Format email belum benar' + (example ? ', contoh: nama@gmail.com' : '') + '.';
      return '';
    }

    function fieldError(form, id, msg) {
      const input = form.querySelector('#' + id);
      const out = form.querySelector(`#${id}-msg`);
      if (!input || !out) return;
      out.textContent = msg || '';
      input.toggleAttribute('aria-invalid', !!msg);
      if (msg) input.setAttribute('aria-invalid', 'true');
    }

    function clearErrors(form) {
      form.querySelectorAll('.fld-msg').forEach((m) => { m.textContent = ''; });
      form.querySelectorAll('[aria-invalid]').forEach((i) => i.removeAttribute('aria-invalid'));
      alertBox(form, '');
    }

    async function busy(btn, fn) {
      const label = btn.innerHTML;
      btn.disabled = true;
      btn.classList.add('is-busy');
      btn.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Memproses…</span>';
      try { return await fn(); } finally {
        if (btn.isConnected) { btn.disabled = false; btn.classList.remove('is-busy'); btn.innerHTML = label; }
      }
    }

    function authShell({ title, sub, body, foot }) {
      main.innerHTML = `
        <section class="auth">
          <div class="container auth-inner">
            <div class="auth-card">
              ${global.Mascot.trio()}
              <h1 class="auth-title" tabindex="-1">${title}</h1>
              ${sub ? `<p class="auth-sub">${sub}</p>` : ''}
              ${localModeNote()}
              ${body}
              ${foot ? `<p class="auth-switch">${foot}</p>` : ''}
            </div>
            ${authAside()}
          </div>
        </section>`;
    }

    function authAside() {
      return `
        <aside class="auth-aside" aria-label="Tentang akun Selaras">
          <figure class="auth-art" aria-hidden="true">
            <svg viewBox="0 0 320 210">
              <rect class="aa-sheet" x="10" y="20" width="230" height="150" rx="10"/>
              <rect class="aa-bar" x="10" y="20" width="230" height="26" rx="10"/>
              <text class="aa-fx" x="24" y="38">fx</text><text class="aa-formula" x="44" y="38">=SUMIF(B2:B6,"Lunas",C2:C6)</text>
              ${[0, 1, 2, 3, 4].map((r) => `<line class="aa-line" x1="10" x2="240" y1="${70 + r * 20}" y2="${70 + r * 20}"/>`).join('')}
              <line class="aa-line" x1="90" x2="90" y1="46" y2="170"/><line class="aa-line" x1="165" x2="165" y1="46" y2="170"/>
              <rect class="aa-hl" x="165" y="50" width="75" height="100" rx="2"/>
              ${['Lunas', 'Belum', 'Lunas', 'Lunas', 'Belum'].map((t, r) => `<text class="aa-t" x="100" y="${64 + r * 20}">${t}</text><text class="aa-n" x="232" y="${64 + r * 20}" text-anchor="end">${[120, 85, 240, 60, 95][r]}</text>`).join('')}
              <rect class="aa-card" x="186" y="122" width="124" height="70" rx="12"/>
              <text class="aa-card-k" x="202" y="146">Progres kamu</text>
              <text class="aa-card-v" x="202" y="174">12/35</text>
              <circle class="aa-ring-bg" cx="282" cy="160" r="15"/><circle class="aa-ring" cx="282" cy="160" r="15" pathLength="100" stroke-dasharray="52 100"/>
            </svg>
          </figure>
          <ul class="auth-points">
            <li>${ICON.check}<span>Progres latihan dan kuis tersimpan di akunmu, bukan hanya di satu peramban.</span></li>
            <li>${ICON.check}<span>Level Pemula dan pelajaran XLOOKUP gratis. Level Menengah dan Mahir lainnya terbuka dengan paket 30 Hari atau Lifetime.</span></li>
            <li>${ICON.shield}<span>Kata sandi disimpan sebagai hash, tidak pernah sebagai teks biasa.</span></li>
          </ul>
        </aside>`;
    }

    /* ---------- Masuk ---------- */

    function signIn() {
      if (Auth.user()) { location.replace(takeReturn('#/akun')); return 'Masuk'; }
      const notice = takeNotice();
      authShell({
        title: 'Lanjutkan belajar',
        sub: 'Masuk untuk membuka progres dan paket kamu.',
        body: `
          ${googleBlock(false)}
          <form class="auth-form" novalidate>
            <div class="form-alert${notice ? ' is-info' : ''}" role="alert" ${notice ? '' : 'hidden'}>${notice ? esc(notice) : ''}</div>
            ${textField('f-email', 'Email', 'email', 'email', lastEmail())}
            ${pwField('f-pw', 'Kata sandi', 'current-password', '<a class="fld-link" href="#/lupa-sandi">Lupa kata sandi?</a>')}
            <button class="btn btn-primary btn-lg auth-submit" type="submit">Masuk</button>
          </form>`,
        foot: 'Belum punya akun? <a href="#/daftar">Daftar gratis</a>',
      });
      const form = main.querySelector('form');
      bindToggles(form);
      bindGoogle(form);
      // Email sudah terisi (mis. setelah daftar): langsung ke kolom kata sandi.
      if (form.querySelector('#f-email').value) setTimeout(() => form.querySelector('#f-pw').focus(), 0);
      form.querySelector('.fld-link').addEventListener('click', () => rememberEmail(form.querySelector('#f-email').value));
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearErrors(form);
        const email = form.querySelector('#f-email').value;
        const password = form.querySelector('#f-pw').value;
        rememberEmail(email);
        const emailMsg = emailProblem(email); if (emailMsg) { fieldError(form, 'f-email', emailMsg); form.querySelector('#f-email').focus(); return; }
        if (!password) { fieldError(form, 'f-pw', 'Isi kata sandi.'); form.querySelector('#f-pw').focus(); return; }
        try {
          await busy(form.querySelector('.auth-submit'), () => Auth.signIn({ email, password }));
          location.hash = takeReturn('#/belajar');
        } catch (err) {
          if (err.code === 'invalid') {
            alertWithLinks(form, 'Email atau kata sandi salah. Periksa ejaan email dan huruf besar/kecil kata sandi.', 'error',
              [['#/lupa-sandi', 'Lupa kata sandi?'], ['#/daftar', 'Belum punya akun? Daftar']]);
          } else alertBox(form, err.message, 'error');
          if (err.code === 'unconfirmed') offerResend(form, email.trim().toLowerCase());
          else form.querySelector('#f-pw').select();
        }
      });
      return 'Masuk';
    }

    /* ---------- Daftar ---------- */

    function signUp() {
      if (Auth.user()) { location.replace(takeReturn('#/akun')); return 'Daftar'; }
      const notice = takeNotice();
      authShell({
        title: 'Buat akun Selaras',
        sub: 'Gratis untuk level Pemula. Tidak perlu kartu kredit.',
        body: `
          ${googleBlock(true)}
          <form class="auth-form" novalidate>
            <div class="form-alert${notice ? ' is-info' : ''}" role="alert" ${notice ? '' : 'hidden'}>${notice ? esc(notice) : ''}</div>
            ${textField('f-name', 'Nama', 'text', 'name')}
            ${textField('f-email', 'Email', 'email', 'email', lastEmail())}
            ${pwField('f-pw', 'Kata sandi', 'new-password')}
            ${strengthMeter('f-pw')}
            <button class="btn btn-primary btn-lg auth-submit" type="submit">Buat akun</button>
          </form>`,
        foot: 'Sudah punya akun? <a href="#/masuk">Masuk</a>',
      });
      const form = main.querySelector('form');
      bindToggles(form);
      bindGoogle(form);
      bindStrength(form, 'f-pw');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearErrors(form);
        const name = form.querySelector('#f-name').value.trim();
        const email = form.querySelector('#f-email').value;
        const password = form.querySelector('#f-pw').value;
        let first = null;
        if (!name) { fieldError(form, 'f-name', 'Isi nama kamu.'); first = first || 'f-name'; }
        const emailMsg = emailProblem(email); if (emailMsg) { fieldError(form, 'f-email', emailMsg); first = first || 'f-email'; }
        const issues = Auth.passwordIssues(password);
        if (issues.length) { fieldError(form, 'f-pw', 'Kata sandi harus ' + issues.join(', ') + '.'); first = first || 'f-pw'; }
        if (first) { form.querySelector('#' + first).focus(); return; }
        try {
          const addr = email.trim().toLowerCase();
          rememberEmail(addr);
          const r = await busy(form.querySelector('.auth-submit'), () => Auth.signUp({ name, email, password }));
          track('signed_up');
          if (r.needsConfirm) {
            coolStart('signup:' + addr, RESEND_WAIT);
            checkEmailPage({
              title: 'Konfirmasi email kamu',
              addr,
              steps: [
                'Buka email dari <strong>Selaras</strong> (cek juga folder Spam dan Promosi).',
                'Tekan tautan <strong>Konfirmasi email</strong> di dalamnya.',
                'Kamu langsung masuk otomatis dan bisa mulai belajar.',
              ],
              coolId: 'signup:' + addr,
              resend: () => Auth.resendConfirmation(addr),
              note: 'Tautan berlaku 24 jam. Sudah konfirmasi di perangkat lain? Tekan <strong>Ke halaman masuk</strong>, emailmu sudah terisi.',
              back: signUp,
              backText: 'Salah ketik email? Daftar ulang',
            });
            return;
          }
          location.hash = takeReturn('#/belajar');
        } catch (err) {
          if (err.code === 'exists') {
            alertWithLinks(form, 'Email ini sudah punya akun.', 'info', [['#/masuk', 'Masuk dengan email ini'], ['#/lupa-sandi', 'Lupa kata sandi?']]);
          } else alertBox(form, err.message, 'error');
        }
      });
      return 'Daftar';
    }

    /* ---------- Lupa & atur ulang kata sandi ---------- */

    function forgot() {
      authShell({
        title: 'Atur ulang kata sandi',
        sub: 'Masukkan email akunmu. Kami kirim tautan untuk membuat kata sandi baru.',
        body: `
          <form class="auth-form" novalidate>
            <div class="form-alert" role="alert" hidden></div>
            ${textField('f-email', 'Email', 'email', 'email', lastEmail())}
            <button class="btn btn-primary btn-lg auth-submit" type="submit">Kirim tautan</button>
          </form>`,
        foot: 'Ingat kata sandinya? <a href="#/masuk">Kembali masuk</a>',
      });
      const form = main.querySelector('form');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearErrors(form);
        const email = form.querySelector('#f-email').value;
        const emailMsg = emailProblem(email, false); if (emailMsg) { fieldError(form, 'f-email', emailMsg); form.querySelector('#f-email').focus(); return; }
        const addr = email.trim().toLowerCase();
        const coolId = 'reset:' + addr;
        rememberEmail(addr);
        const left = coolLeft(coolId);
        if (left) { alertBox(form, `Tautan untuk email ini baru saja dikirim. Tunggu ${left} detik sebelum meminta lagi.`, 'info'); return; }
        try {
          await busy(form.querySelector('.auth-submit'), () => Auth.resetPassword(addr));
          coolStart(coolId, RESEND_WAIT);
          // Pesan sama untuk email terdaftar maupun tidak, supaya tidak membocorkan siapa yang punya akun.
          checkEmailPage({
            title: 'Cek email kamu',
            addr,
            steps: [
              'Buka email <strong>Atur ulang kata sandi</strong> dari Selaras (cek juga Spam dan Promosi).',
              'Tekan tautan di dalamnya, sebaiknya di peramban ini.',
              'Buat kata sandi baru. Setelah disimpan kamu langsung masuk.',
            ],
            coolId,
            resend: () => Auth.resetPassword(addr),
            note: 'Email hanya dikirim bila alamat itu terdaftar. Tautan berlaku 1 jam dan hanya bisa dipakai sekali.',
            back: forgot,
            backText: 'Pakai email lain',
          });
        } catch (err) {
          const wait = String(err.message).match(/Tunggu (\d+) detik/);
          if (wait) coolStart(coolId, Number(wait[1]));
          alertBox(form, err.message, 'error');
        }
      });
      return 'Lupa kata sandi';
    }

    function newPassword() {
      if (!Auth.state.recovery) {
        authShell({
          title: 'Tautan tidak berlaku',
          sub: 'Halaman ini hanya bisa dibuka dari tautan di email atur ulang. Tautannya mungkin sudah kedaluwarsa atau sudah dipakai.',
          body: '<a class="btn btn-primary btn-lg auth-submit" href="#/lupa-sandi">Minta tautan baru</a>',
        });
        return 'Atur ulang kata sandi';
      }
      authShell({
        title: 'Buat kata sandi baru',
        sub: 'Setelah disimpan, kamu langsung masuk dengan kata sandi ini.',
        body: `
          <form class="auth-form" novalidate>
            <div class="form-alert" role="alert" hidden></div>
            ${pwField('f-pw', 'Kata sandi baru', 'new-password')}
            ${strengthMeter('f-pw')}
            <button class="btn btn-primary btn-lg auth-submit" type="submit">Simpan kata sandi</button>
          </form>`,
      });
      const form = main.querySelector('form');
      bindToggles(form);
      bindStrength(form, 'f-pw');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearErrors(form);
        const pw = form.querySelector('#f-pw').value;
        const issues = Auth.passwordIssues(pw);
        if (issues.length) { fieldError(form, 'f-pw', 'Kata sandi harus ' + issues.join(', ') + '.'); return; }
        try {
          await busy(form.querySelector('.auth-submit'), () => Auth.setNewPassword(pw));
          sessionStorage.setItem(NOTICE_KEY, 'Kata sandi baru tersimpan. Kamu sudah masuk.');
          location.hash = '#/akun';
        } catch (err) { alertBox(form, err.message, 'error'); }
      });
      return 'Kata sandi baru';
    }

    /* ---------- Harga ---------- */

    function planCTA(plan) {
      const current = Auth.plan();
      const user = Auth.user();
      if (plan.price === 0) {
        if (!user) return '<a class="btn btn-ghost btn-lg plan-cta" href="#/daftar">Daftar gratis</a>';
        if (current === 'free') return '<span class="plan-current">Paket kamu saat ini</span>';
        return '<span class="plan-current is-muted">Sudah termasuk di paketmu</span>';
      }
      if (user && Auth.isLifetime()) {
        return current === plan.id
          ? '<span class="plan-current">Paket kamu, aktif selamanya</span>'
          : '<span class="plan-current is-muted">Sudah termasuk di paketmu</span>';
      }
      if (current === plan.id) return `<span class="plan-current">Aktif hingga ${fmtDate(Auth.planUntil())}</span><a class="btn btn-ghost btn-sm plan-renew" href="#/langganan/${plan.id}">Tambah 30 hari</a>`;
      const cls = plan.highlight ? 'btn-lime' : 'btn-primary';
      return `<a class="btn ${cls} btn-lg plan-cta" href="#/langganan/${plan.id}">Pilih ${esc(plan.name)}</a>`;
    }

    function savingsNote(plan) {
      const short = CFG.plans.find((p) => p.id === 'bulanan');
      if (!plan.lifetime || !short) return '';
      const times = (priceOf(plan) / priceOf(short)).toLocaleString('id-ID', { maximumFractionDigits: 1 });
      return `<p class="plan-save">Seharga ${times}× paket ${esc(short.name)}, tanpa batas waktu.</p>`;
    }

    /** Tanya jawab paket, dipakai halaman harga utama dan halaman harga tiap produk. */
    const priceFaq = () => `
              <details><summary>Perlu akun untuk belajar yang gratis?</summary><p>Tidak wajib. Tanpa akun, progres tersimpan di peramban yang kamu pakai. Dengan akun, progres ikut tersimpan di akunmu sehingga aman bila kamu ganti perangkat.</p></details>
              <details><summary>Apa bedanya 30 Hari dan Lifetime?</summary><p>Isinya sama: semua materi ${global.SELARAS_CONFIG.produk}. Paket 30 Hari berlaku 30 hari sejak pembayaran dikonfirmasi. Lifetime dibayar sekali dan tidak punya tanggal berakhir.</p></details>
              <details><summary>Apakah ada tagihan otomatis?</summary><p>Tidak. Kedua paket dibayar sekali. Paket 30 Hari tidak diperpanjang otomatis; bila ingin lanjut, kamu bisa menambah 30 hari lagi atau pindah ke Lifetime.</p></details>
              <details><summary>Apa yang terjadi saat paket 30 Hari habis?</summary><p>Akunmu kembali ke paket Gratis. Progres tidak hilang. Pelajaran Menengah dan Mahir terkunci lagi sampai kamu membeli paket lagi.</p></details>
              <details><summary>Bisa bayar pakai apa?</summary><p>${CFG.testPayments
                ? 'Saat ini pembayaran masih mode uji, jadi belum ada tagihan sungguhan.'
                : 'QRIS, jadi bisa dari aplikasi bank atau e-wallet apa pun yang mendukung QRIS (GoPay, OVO, DANA, ShopeePay, m-banking). Selaras tidak pernah meminta data kartu atau rekeningmu.'}</p></details>
              ${CFG.testPayments ? '' : `<details><summary>Kenapa nominalnya ada tambahan beberapa rupiah?</summary><p>Itu kode unik (1–999 rupiah) supaya pembayaranmu bisa dikenali di antara pembayaran lain. Bayar persis sebesar nominal yang tertera.</p></details>
              <details><summary>Kapan paket aktif?</summary><p>Setelah pembayaran dicek dan dikonfirmasi secara manual. Kamu bisa melihat statusnya di halaman Akun.${contactText(' Bila lama belum aktif, ', ' dengan menyertakan nomor pesanan.')}</p></details>`}`;

    /** Halaman harga Selaras utama (#/harga): satu pilihan paket, isi yang terbuka langsung terlihat. */
    function portalPricing() {
      loadPromo();
      const T = global.SELARAS_TRACKS;
      const jalur = [
        { id: 'excel', name: 'Excel', who: 'sela', on: lessons.filter((l) => CFG.freeLevels.includes(l.level) || l.free).length, all: lessons.length, ch: [10, 100], tail: ['', 'ujian tiap level'] },
        ...[['sql', 'SQL', 'seqi'], ['scm', 'Supply Chain', 'kardi']].filter(([id]) => id !== 'scm' || global.SELARAS_CONFIG.scm).map(([id, name, who]) => {
          const t = T[id];
          const n = (cs) => cs.reduce((a, c) => a + c.chapters.reduce((b, h) => b + h.lessons.length, 0), 0);
          const pf = t.projects.filter((x) => x.free).length;
          return { id, name, who, on: n(t.courses.filter((c) => c.free)) + t.courses.reduce((a, c) => a + (c.free ? 0 : (c.freeLessons || []).length), 0), all: n(t.courses), ch: [t.challenges.filter((c) => c.level === 'mudah').length, t.challenges.length], tail: [pf ? `${pf} proyek` : '', `${t.projects.length} proyek`] };
        }),
      ];
      const first = CFG.plans.find((x) => x.id === Auth.plan() && x.price) || CFG.plans.find((x) => x.highlight) || CFG.plans[0];
      const semua = jalur.length === 3 ? 'ketiga jalur' : 'kedua jalur';
      main.innerHTML = `
        <div class="container hg">
          <header class="hg-head">
            <h1 class="display" tabindex="-1">Satu paket untuk <em>${semua}.</em></h1>
            <p class="lede">Yang kamu beli bukan sekadar materi, tapi bekal tes kerja dan pekerjaan harian: rumus dan query yang paling sering diuji, sertifikat untuk CV, dan kasus kantor untuk latihan. Pilih paketnya, lalu lihat pelajaran mana saja yang terbuka. Satu kotak berwarna berarti satu pelajaran yang bisa kamu buka.</p>
          </header>
          ${CFG.testPayments ? `<p class="test-banner">${ICON.lock}<span><strong>Pembayaran masih mode uji.</strong> Checkout bisa dicoba, tetapi tidak ada uang yang ditarik.</span></p>` : ''}
          <div class="hg-main">
            <section class="hg-isi" aria-label="Pelajaran yang terbuka">
              <fieldset class="hg-pick"><legend class="visually-hidden">Pilih paket</legend>
                ${CFG.plans.map((x) => `<label><input type="radio" name="hg-plan" value="${esc(x.id)}"${x === first ? ' checked' : ''}><span>${esc(x.name)}</span></label>`).join('')}
              </fieldset>
              <ul>${jalur.map((j) => `
                <li data-p="${j.id}">
                  <span class="hg-m">${global.Mascot ? global.Mascot.svg('wave', { who: j.who }) : ''}</span>
                  <div><h2>${j.name}</h2><p class="hg-n"></p>
                    <div class="hg-sel" aria-hidden="true">${Array.from({ length: j.all }, (_, i) => `<i${i < j.on ? ' class="is-free"' : ` style="--d:${(i - j.on) * 9}ms"`}></i>`).join('')}</div>
                    <p class="hg-x"></p></div>
                </li>`).join('')}</ul>
            </section>
            <section class="hg-nota" aria-live="polite" aria-label="Rincian paket"></section>
          </div>
          <section class="hg-bayar" aria-labelledby="hg-b">
            <h2 id="hg-b">Cara bayarnya</h2>
            <ol><li><strong>Pilih paket</strong><span>Masuk ke akunmu, lalu nominal dan kode QRIS muncul.</span></li><li><strong>Scan QRIS</strong><span>Dari aplikasi bank atau e-wallet apa pun yang mendukung QRIS.</span></li><li><strong>Tunggu dicek</strong><span>Pembayaran dicek manual. Statusnya terlihat di halaman Akun.</span></li></ol>
          </section>
          <section class="faq po-faq" aria-labelledby="faq-h"><h2 id="faq-h">Soal paket dan pembayaran</h2><div>${priceFaq()}</div></section>
        </div>`;
      const root = main.querySelector('.hg-main');
      const show = (id) => {
        const x = CFG.plans.find((q) => q.id === id);
        const paid = x.price > 0;
        root.classList.toggle('is-full', paid);
        root.querySelectorAll('.hg-isi li').forEach((li, i) => {
          const j = jalur[i];
          li.querySelector('.hg-n').textContent = paid ? `Semua ${j.all} pelajaran` : `${j.on} dari ${j.all} pelajaran`;
          li.querySelector('.hg-x').textContent = [paid ? `${j.ch[1]} tantangan` : `${j.ch[0]} dari ${j.ch[1]} tantangan`, j.tail[paid ? 1 : 0]].filter(Boolean).join(', ');
        });
        const rows = [
          ...jalur.map((j) => [j.name, paid ? 'Semua materi' : 'Materi dasar']),
          ['Masa aktif', !paid ? 'Selamanya' : x.lifetime ? 'Tanpa batas waktu' : `${x.days} hari`],
          ['Tagihan otomatis', 'Tidak ada'],
          ...(x.lifetime ? [['Pelajaran baru nanti', 'Termasuk']] : []),
        ];
        root.querySelector('.hg-nota').innerHTML = `
          <h2>Paket ${esc(x.name)}</h2><p>${esc(x.blurb)}</p>
          <dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
          <p class="hg-total"><span>Total</span><span>${priceHTML(x)}</span></p>
          ${paid ? promoNote() : ''}
          ${planCTA({ ...x, highlight: false })}`;
      };
      root.addEventListener('change', (e) => { if (e.target.name === 'hg-plan') show(e.target.value); });
      show(first.id);
      return 'Harga';
    }

    function pricing() {
      loadPromo();
      const testNote = CFG.testPayments
        ? `<p class="test-banner">${ICON.lock}<span><strong>Pembayaran masih mode uji.</strong> Checkout bisa dicoba dari awal sampai akhir, tetapi tidak ada uang yang ditarik.</span></p>`
        : '';
      const rows = [
        ['Level Pemula', '12 pelajaran: apa itu Excel dan data, antarmuka, input data, rumus, referensi sel, fungsi dasar, persen & pembulatan, format, urut & filter, data besar, Excel Table, memeriksa hasil', true, true],
        ['Level Menengah', '13 pelajaran: IF, SUMIF/COUNTIF, teks, membersihkan data, tanggal, tenggat & piutang, VLOOKUP, XLOOKUP, IFERROR, format bersyarat & validasi, rekap bulanan, PivotTable, grafik', false, true],
        ['Level Mahir', '10 pelajaran: INDEX-MATCH, dynamic array, SUMPRODUCT, statistik ringkas, peringkat & Top N, Pareto, analisis tren, fungsi keuangan, Power Query, studi kasus', false, true],
        ['Latihan & Tantangan', 'Soal pertama tiap fungsi dan 10 tantangan gratis; semuanya terbuka di paket berbayar', true, true],
        ['Referensi fungsi', 'Kamus fungsi dan pintasan keyboard', true, true],
      ];
      main.innerHTML = `
        <section class="pricing">
          <div class="container">
            <header class="pricing-head">
              <h1 class="display" tabindex="-1">Mulai gratis. <em>Buka semua level</em> saat kamu siap.</h1>
              <p class="lede">Satu paket membuka Selaras ${global.SELARAS_CONFIG.produk} sekaligus, dengan satu akun dan satu XP. Level Pemula di ${global.SELARAS_CONFIG.scm ? 'ketiganya' : 'keduanya'} selalu gratis.</p>
            </header>
            ${testNote}
            <div class="plans">
              ${CFG.plans.map((p) => `
                <article class="plan${p.highlight ? ' is-featured' : ''}${Auth.plan() === p.id && Auth.user() ? ' is-current' : ''}">
                  ${p.highlight ? '<p class="plan-flag">Disarankan</p>' : ''}
                  <h2 class="plan-name">${esc(p.name)}</h2>
                  <p class="plan-price">${priceHTML(p)}<span>${esc(p.period)}</span></p>
                  ${p.price ? promoNote() : ''}
                  ${savingsNote(p)}
                  <p class="plan-blurb">${esc(p.blurb)}</p>
                  ${planCTA(p)}
                  <ul class="plan-feats">${p.features.map((f) => `<li>${ICON.check}<span>${esc(f)}</span></li>`).join('')}</ul>
                </article>`).join('')}
            </div>

            <section class="compare" aria-labelledby="cmp-h">
              <h2 id="cmp-h" class="compare-title">Apa saja yang terbuka</h2>
              <div class="compare-table" role="table" aria-label="Perbandingan paket">
                <div class="ct-row ct-head" role="row"><span role="columnheader">Materi</span><span role="columnheader">Gratis</span><span role="columnheader">30 Hari / Lifetime</span></div>
                ${rows.map(([name, desc, free, paid]) => `
                  <div class="ct-row" role="row">
                    <span role="cell"><strong>${name}</strong><small>${desc}</small></span>
                    <span role="cell" class="${free ? 'yes' : 'no'}">${free ? ICON.check + '<span class="visually-hidden">Termasuk</span>' : '<span aria-hidden="true">—</span><span class="visually-hidden">Tidak termasuk</span>'}</span>
                    <span role="cell" class="${paid ? 'yes' : 'no'}">${ICON.check}<span class="visually-hidden">Termasuk</span></span>
                  </div>`).join('')}
              </div>
            </section>

            <section class="faq" aria-labelledby="faq-h">
              <h2 id="faq-h" class="compare-title">Pertanyaan yang sering muncul</h2>
              ${priceFaq()}
            </section>
          </div>
        </section>`;
      return 'Harga';
    }

    /* ---------- Checkout ---------- */

    const QR = CFG.qris || {};
    /** Hanya tautan https, mailto, atau wa.me yang dipakai sebagai kontak. */
    const contactUrl = () => (/^(https:\/\/|mailto:)/.test(QR.contact || '') ? QR.contact : '');
    const contactText = (before, after) => (contactUrl() ? `${before}<a href="${esc(contactUrl())}" rel="noopener" target="_blank">hubungi kami</a>${after}` : '');

    /**
     * Membuat QRIS bernominal dari teks QRIS statis (CFG.qris.payload) dan
     * memasangnya di <img>. Bila teksnya rusak, kembali ke gambar statis.
     */
    async function fillDynamicQr(root, qrImg, order, staticImg, missing) {
      const box = root.querySelector('.qr-missing');
      const save = root.querySelector('.qr-save a');
      const fallback = (why) => {
        console.warn('[Selaras] QRIS bernominal gagal dibuat:', why);
        if (!qrImg.isConnected) return;
        if (!staticImg) return missing();
        // Gambar statis: pembayar mengetik nominal sendiri.
        const step = root.querySelector('.qr-step-amount');
        if (step) step.innerHTML = `Masukkan nominal <strong>${rupiah(order.amount)}</strong> persis, lalu bayar.`;
        qrImg.alt = 'Kode QRIS' + (QR.merchant ? ' ' + QR.merchant : '');
        qrImg.src = staticImg;
        qrImg.hidden = false;
        box.hidden = true;
        if (save) save.href = staticImg;
      };
      try {
        const [{ default: qrcode }] = await Promise.all([import('qrcode-generator'), import('./qris.js')]);
        const info = global.QRIS.inspect(QR.payload);
        if (!info.ok) return fallback(info.error);
        if (info.dynamic) return fallback('teks QRIS sudah dinamis; pakai QRIS statis.');
        const qr = qrcode(0, 'M');
        qr.addData(global.QRIS.withAmount(QR.payload, order.amount));
        qr.make();
        const n = qr.getModuleCount();
        const cell = 8;
        const quiet = 4;
        const size = (n + quiet * 2) * cell;
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, size, size);
        ctx.fillStyle = '#000';
        for (let r = 0; r < n; r++) {
          for (let c = 0; c < n; c++) if (qr.isDark(r, c)) ctx.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell);
        }
        const url = canvas.toDataURL('image/png');
        if (!qrImg.isConnected) return;
        qrImg.src = url;
        qrImg.hidden = false;
        box.hidden = true;
        if (save) save.href = url;
        if (!QR.merchant && info.merchant) {
          const cap = root.querySelector('.qr-figure figcaption');
          cap.querySelector('strong').textContent = info.merchant;
          cap.hidden = false;
        }
      } catch (e) {
        fallback(e && e.message);
      }
    }

    function checkout(planId) {
      loadPromo();
      const plan = paidPlans.find((p) => p.id === planId);
      if (!plan) return null;
      if (!Auth.user()) {
        rememberReturn('#/langganan/' + plan.id, `Masuk atau daftar dulu untuk membeli paket ${plan.name}.`);
        location.replace('#/masuk');
        return 'Pembayaran';
      }
      // Pemilik Lifetime sudah punya semua; tidak ada yang perlu dibeli.
      if (Auth.isLifetime()) { checkoutDone(Auth.planInfo(), false); return 'Pembayaran'; }
      track('checkout_viewed', { plan: plan.id, amount: plan.price });
      // Mode uji tidak punya perpanjangan; pembayaran QRIS menambah masa aktif yang masih berjalan.
      if (CFG.testPayments && Auth.plan() === plan.id) { checkoutDone(plan, false); return 'Pembayaran'; }
      const user = Auth.user();
      const until = Auth.planUntil();
      const renewing = Auth.plan() !== 'free' && until && new Date(until).getTime() > Date.now();
      const start = renewing && !CFG.testPayments ? new Date(until) : new Date();
      const end = plan.lifetime ? null : new Date(start.getTime() + plan.days * 864e5);
      const title = plan.lifetime ? 'Beli paket Lifetime'
        : renewing && Auth.plan() === plan.id ? 'Tambah 30 hari akses' : `Beli akses ${plan.name}`;
      const methods = [
        { id: 'qris', name: 'QRIS', desc: 'Scan dari aplikasi bank atau e-wallet apa pun', icon: ICON.qris },
        { id: 'va', name: 'Transfer bank', desc: 'Virtual account BCA, BNI, BRI, Mandiri, Permata', icon: ICON.bank },
        { id: 'ewallet', name: 'E-wallet', desc: 'GoPay, ShopeePay, dan lainnya', icon: ICON.wallet },
      ];
      const payStep = CFG.testPayments
        ? `<fieldset class="co-methods">
             <legend class="visually-hidden">Pilih metode pembayaran</legend>
             ${methods.map((m, i) => `
               <label class="co-method">
                 <input type="radio" name="method" value="${m.id}" ${i === 0 ? 'checked' : ''}>
                 <span class="co-ico">${m.icon}</span>
                 <span class="co-mt"><strong>${m.name}</strong><small>${m.desc}</small></span>
               </label>`).join('')}
           </fieldset>
           <p class="test-banner is-compact">${ICON.lock}<span><strong>Mode uji.</strong> Tombol di bawah langsung mengaktifkan paket tanpa menarik uang. Tidak ada data kartu atau rekening yang diminta.</span></p>`
        : `<ul class="co-methods co-methods--list">
             <li class="co-method"><span class="co-ico">${ICON.qris}</span><span class="co-mt"><strong>QRIS</strong><small>Scan dari m-banking atau e-wallet apa pun: GoPay, OVO, DANA, ShopeePay</small></span></li>
           </ul>
           <p class="co-secure">${ICON.shield}<span>Setelah tagihan dibuat, kamu akan melihat kode QR dan nominal yang harus dibayar. Paket aktif setelah pembayaran dikonfirmasi.</span></p>`;
      main.innerHTML = `
        <section class="checkout">
          <div class="container">
            <nav class="crumbs" aria-label="Jejak halaman"><a href="#/harga">Harga</a><span aria-hidden="true">/</span><span aria-current="page">Pembayaran</span></nav>
            <h1 class="checkout-title" tabindex="-1">${esc(title)}</h1>
            <div class="checkout-grid">
              <form class="checkout-main" novalidate>
                <div class="form-alert" role="alert" hidden></div>
                <section class="co-step">
                  <h2 class="co-h"><span class="co-n">1</span>Akun</h2>
                  <p class="co-account"><span class="avatar">${avatarHTML(user)}</span><span><strong>${esc(user.name || 'Tanpa nama')}</strong><small>${esc(user.email)}</small></span></p>
                </section>
                <section class="co-step">
                  <h2 class="co-h"><span class="co-n">2</span>Metode pembayaran</h2>
                  ${payStep}
                </section>
                <button class="btn btn-primary btn-lg co-pay" type="submit">${CFG.testPayments ? `Bayar ${rupiah(priceOf(plan))} (uji)` : 'Buat tagihan QRIS'}</button>
              </form>
              <aside class="co-summary" aria-label="Ringkasan pesanan">
                <p class="co-sum-k">Ringkasan</p>
                <p class="co-sum-plan">Selaras ${esc(plan.name)}</p>
                <dl class="co-dl">
                  <div><dt>Mulai</dt><dd>${plan.lifetime ? 'Setelah pembayaran dikonfirmasi' : fmtDate(start)}</dd></div>
                  <div><dt>Berlaku sampai</dt><dd>${end ? fmtDate(end) : 'Selamanya'}</dd></div>
                  <div><dt>Tagihan otomatis</dt><dd>Tidak ada</dd></div>
                  <div><dt>Akses</dt><dd>${aksesText()}</dd></div>
                </dl>
                <p class="co-total"><span>Total</span><span>${priceHTML(plan)}</span></p>
                ${promoNote()}
                ${CFG.testPayments ? '' : '<p class="co-sum-note">Ditambah kode unik 1–999 rupiah agar pembayaranmu mudah dikenali.</p>'}
                ${savingsNote(plan)}
              </aside>
            </div>
          </div>
        </section>`;
      const form = main.querySelector('form');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        alertBox(form, '');
        try {
          if (CFG.testPayments) {
            await busy(form.querySelector('.co-pay'), async () => {
              await new Promise((r) => setTimeout(r, 700));
              await Auth.activateTestPlan(plan.id);
            });
            checkoutDone(plan, true);
            return;
          }
          let order;
          await busy(form.querySelector('.co-pay'), async () => {
            await Auth.flushProgress();
            order = await Auth.createOrder(plan.id);
          });
          track('order_created', { plan: plan.id, amount: order.amount });
          location.hash = '#/pembayaran/' + encodeURIComponent(order.id);
        } catch (err) {
          alertBox(form, err.message, 'error');
        }
      });
      return 'Pembayaran';
    }

    /* ---------- Halaman bayar QRIS dan status tagihan ---------- */

    /** Isi paket berbayar: semua pelajaran di jalur yang aktif, bukan cuma Excel. */
    function aksesText() {
      const T = global.SELARAS_TRACKS;
      const lain = ['sql', ...(global.SELARAS_CONFIG.scm ? ['scm'] : [])];
      const n = lain.reduce((a, id) => a + T[id].courses.reduce((b, c) => b + c.chapters.reduce((d, h) => d + h.lessons.length, 0), 0), lessons.length);
      return `${n} pelajaran di ${lain.length === 2 ? 'ketiga' : 'kedua'} jalur`;
    }

    const ORDER_TEXT = {
      awaiting: ['Menunggu konfirmasi', 'Terima kasih. Pembayaranmu sedang dicocokkan dengan mutasi QRIS. Paket aktif begitu dikonfirmasi, dan halaman ini akan memperbarui sendiri.'],
      rejected: ['Pembayaran tidak ditemukan', 'Kami belum menemukan pembayaran dengan nominal ini, jadi tagihan ditutup.'],
      expired: ['Tagihan kedaluwarsa', 'Batas waktu pembayaran (60 menit) sudah lewat. Buat tagihan baru untuk melanjutkan.'],
      refunded: ['Pembayaran dikembalikan', 'Dana sudah dikembalikan dan akses dari pesanan ini dibatalkan.'],
    };
    // Harus sama dengan interval di create_order/claim_order/unclaim_order (supabase/schema.sql).
    const PAY_WINDOW_MS = 60 * 60e3;
    const deadlineOf = (order) => new Date(order.created_at).getTime() + PAY_WINDOW_MS;

    function payment(orderId) {
      if (!Auth.user()) {
        rememberReturn('#/pembayaran/' + orderId, 'Masuk dulu untuk melihat tagihanmu.');
        location.replace('#/masuk');
        return 'Pembayaran';
      }
      const route = location.hash;
      main.innerHTML = `
        <section class="checkout">
          <div class="container" data-pay>
            <div class="co-done" aria-live="polite">
              <span class="co-done-ico is-wait" aria-hidden="true"></span>
              <h1 class="checkout-title" tabindex="-1">Memuat tagihan…</h1>
            </div>
          </div>
        </section>`;
      const root = main.querySelector('[data-pay]');
      let tries = 0;
      let shown = '';

      async function check() {
        if (location.hash !== route) return; // pengguna sudah pindah halaman
        let order = null;
        let failed = false;
        try { order = await Auth.order(orderId); } catch (e) { failed = true; }
        if (location.hash !== route) return;
        if (order && order.status === 'paid') {
          track('plan_activated', { plan: order.plan, amount: order.amount });
          await Auth.refreshProfile().catch(() => {});
          checkoutDone(paidPlans.find((p) => p.id === order.plan) || paidPlans[0], true);
          return;
        }
        // Lewat batas waktu: tampilkan kedaluwarsa tanpa menunggu server menandainya.
        if (order && order.status === 'pending' && Date.now() > deadlineOf(order)) order = Object.assign({}, order, { status: 'expired' });
        if (order) render(order);
        else if (!failed || tries > 2) renderStatus(null);
        // Konfirmasi manual bisa makan waktu: periksa tiap 15 detik selama ±30 menit.
        const open = !order || order.status === 'pending' || order.status === 'awaiting';
        if (open && tries++ < 120) setTimeout(check, failed ? 5000 : 15000);
      }

      function render(order) {
        // Gambar ulang hanya bila status berubah, supaya QR dan fokus tidak berkedip.
        if (shown === order.status) return;
        const first = !shown;
        shown = order.status;
        if (order.status === 'pending') renderPending(order);
        else renderStatus(order);
        if (first) root.querySelector('h1').focus();
      }

      function renderPending(order) {
        const plan = paidPlans.find((p) => p.id === order.plan) || paidPlans[0];
        const deadline = new Date(deadlineOf(order));
        const img = /^[\w./-]+$/.test(QR.image || '') ? QR.image : '';
        // Ada teks QRIS di config: QR dibuat di sini dengan nominal tagihan sudah terisi.
        const dyn = !!String(QR.payload || '').trim();
        const showImg = img || dyn;
        root.innerHTML = `
          <nav class="crumbs" aria-label="Jejak halaman"><a href="#/harga">Harga</a><span aria-hidden="true">/</span><span aria-current="page">Bayar</span></nav>
          <h1 class="checkout-title" tabindex="-1">Bayar dengan QRIS</h1>
          <div class="checkout-grid">
            <div class="checkout-main qr-pay">
              <div class="form-alert" role="alert" hidden></div>
              <div class="qr-amount">
                <p class="co-sum-k">Bayar tepat</p>
                <p class="qr-total"><strong>${rupiah(order.amount)}</strong><button class="btn btn-ghost btn-sm" type="button" data-copy="${order.amount}">Salin nominal</button></p>
                <p class="qr-hint">Termasuk kode unik <strong>${rupiah(order.unique_code)}</strong>. Nominal yang berbeda membuat pembayaranmu tidak bisa dikenali.</p>
              </div>
              <figure class="qr-figure">
                ${dyn ? `<img class="qr-img" alt="Kode QRIS${QR.merchant ? ' ' + esc(QR.merchant) : ''} dengan nominal ${rupiah(order.amount)}" width="260" height="260" hidden>`
                  : img ? `<img class="qr-img" src="${esc(img)}" alt="Kode QRIS${QR.merchant ? ' ' + esc(QR.merchant) : ''}" width="260" height="260">` : ''}
                <div class="qr-missing" ${img && !dyn ? 'hidden' : ''} aria-live="polite">${ICON.qris}<span>${dyn ? 'Menyiapkan kode QR…' : 'Kode QR belum dipasang.'}</span></div>
                <figcaption ${QR.merchant ? '' : 'hidden'}>Atas nama <strong>${esc(QR.merchant || '')}</strong></figcaption>
              </figure>
              ${showImg ? `<p class="qr-save"><a class="btn btn-ghost btn-sm" ${dyn ? '' : `href="${esc(img)}"`} download="QRIS-Selaras-${order.amount}.png">Simpan gambar QR</a><small>Bayar dari ponsel yang sama? Simpan gambar ini lalu unggah di menu scan QRIS aplikasimu.</small></p>` : ''}
              <ol class="qr-steps">
                <li>Buka m-banking atau e-wallet, pilih <strong>Scan QRIS</strong>, lalu scan kode di atas.</li>
                ${dyn ? `<li class="qr-step-amount">Nominal <strong>${rupiah(order.amount)}</strong> sudah terisi otomatis. Jangan diubah, lalu bayar.</li>`
                  : `<li>Masukkan nominal <strong>${rupiah(order.amount)}</strong> persis, lalu bayar.</li>`}
                <li>Setelah berhasil, tekan <strong>Saya sudah bayar</strong>.</li>
              </ol>
              <button class="btn btn-primary btn-lg co-pay" type="button" data-claim>Saya sudah bayar</button>
              <p class="qr-timer" role="timer" aria-live="off"><span>Sisa waktu bayar</span><strong data-left>--:--</strong></p>
              <p class="qr-deadline">Bayar sebelum <strong>${fmtDateTime(deadline)}</strong>. Setelah itu tagihan kedaluwarsa.</p>
            </div>
            <aside class="co-summary" aria-label="Ringkasan tagihan">
              <p class="co-sum-k">Tagihan</p>
              <p class="co-sum-plan">Selaras ${esc(plan.name)}</p>
              <dl class="co-dl">
                <div><dt>Nomor</dt><dd class="qr-id">${esc(order.id)}</dd></div>
                <div><dt>Harga paket</dt><dd>${rupiah(order.price)}</dd></div>
                <div><dt>Kode unik</dt><dd>${rupiah(order.unique_code)}</dd></div>
              </dl>
              <p class="co-total"><span>Total</span><strong>${rupiah(order.amount)}</strong></p>
            </aside>
          </div>`;
        const qrImg = root.querySelector('.qr-img');
        if (qrImg) {
          const missing = () => {
            qrImg.remove();
            const box = root.querySelector('.qr-missing');
            box.querySelector('span').textContent = 'Kode QR belum dipasang.';
            box.hidden = false;
            const save = root.querySelector('.qr-save');
            if (save) save.remove();
          };
          qrImg.addEventListener('error', missing);
          if (dyn) fillDynamicQr(root, qrImg, order, img, missing);
          else if (qrImg.complete && !qrImg.naturalWidth) missing();
        }
        const copyBtn = root.querySelector('[data-copy]');
        copyBtn.addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(copyBtn.dataset.copy);
            copyBtn.textContent = 'Tersalin';
            setTimeout(() => { if (copyBtn.isConnected) copyBtn.textContent = 'Salin nominal'; }, 2000);
          } catch (e) { /* clipboard tidak tersedia: nominal tetap terlihat */ }
        });
        startTimer(order);
        const claimBtn = root.querySelector('[data-claim]');
        const wrap = root.querySelector('.qr-pay');
        claimBtn.addEventListener('click', async () => {
          alertBox(wrap, '');
          try {
            let status;
            await busy(claimBtn, async () => { status = await Auth.claimOrder(order.id); });
            track('payment_claimed', { plan: order.plan, amount: order.amount });
            render(Object.assign({}, order, { status }));
          } catch (err) {
            alertBox(wrap, err.message, 'error');
          }
        });
      }

      // Hitung mundur batas bayar. Berhenti sendiri saat halaman ditinggalkan.
      let timer = 0;
      function startTimer(order) {
        clearInterval(timer);
        const end = deadlineOf(order);
        const tick = () => {
          const out = root.querySelector('[data-left]');
          if (!out || location.hash !== route) { clearInterval(timer); return; }
          const left = Math.max(0, end - Date.now());
          const m = Math.floor(left / 60e3), s = Math.floor(left / 1e3) % 60;
          out.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
          out.closest('.qr-timer').classList.toggle('is-low', left < 5 * 60e3);
          if (!left) { clearInterval(timer); render(Object.assign({}, order, { status: 'expired' })); }
        };
        tick();
        timer = setInterval(tick, 1000);
      }

      function renderStatus(order) {
        clearInterval(timer);
        const status = order ? order.status : 'unknown';
        const [title, msg] = ORDER_TEXT[status] || ['Tagihan tidak ditemukan', 'Tagihan ini tidak ada atau bukan milik akunmu.'];
        const wait = status === 'awaiting';
        const acts = [];
        if (wait && Date.now() < deadlineOf(order)) acts.push('<button class="btn btn-ghost btn-lg" type="button" data-unclaim>Belum bayar? Tampilkan kode QR lagi</button>');
        if (status === 'rejected' || status === 'expired') acts.push(`<a class="btn btn-primary btn-lg" href="#/langganan/${esc(order.plan)}">Buat tagihan baru</a>`);
        acts.push('<a class="btn btn-ghost btn-lg" href="#/akun">Lihat akun</a>');
        const extra = [];
        if (order) extra.push(`Nomor ${esc(order.id)} · ${rupiah(order.amount)}.`);
        if (order && order.note && status !== 'awaiting') extra.push(`Catatan: ${esc(order.note)}`);
        const help = contactText((wait || status === 'rejected') ? 'Ada kendala? ' : status === 'expired' ? 'Sudah terlanjur bayar? ' : '', ' dengan menyertakan nomor tagihan.');
        root.innerHTML = `
          <div class="co-done">
            <span class="co-done-m" aria-hidden="true">${global.Mascot ? global.Mascot.svg(wait ? 'wave' : 'think', { who: 'kardi' }) : ''}<span class="co-done-ico ${wait ? 'is-wait' : 'is-bad'}">${wait ? '' : '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/></svg>'}</span></span>
            <h1 class="checkout-title" tabindex="-1">${esc(title)}</h1>
            <p class="co-done-msg">${esc(msg)}</p>
            ${wait && QR.confirmEta ? `<p class="co-done-msg"><strong>${esc(QR.confirmEta)}</strong></p>` : ''}
            ${extra.length ? `<p class="co-done-meta">${extra.join(' ')}</p>` : ''}
            ${(wait || status === 'rejected' || status === 'expired') && help ? `<p class="co-done-meta">${help}</p>` : ''}
            <div class="co-done-actions">${acts.join('')}</div>
            <div class="form-alert" role="alert" hidden></div>
          </div>`;
        const undo = root.querySelector('[data-unclaim]');
        if (undo) undo.addEventListener('click', async () => {
          const box = root.querySelector('.co-done');
          alertBox(box, '');
          try {
            let next;
            await busy(undo, async () => { next = await Auth.unclaimOrder(order.id); });
            render(Object.assign({}, order, { status: next }));
          } catch (err) {
            alertBox(box, err.message, 'error');
          }
        });
      }

      check();
      return 'Pembayaran';
    }

    function checkoutDone(plan, justPaid) {
      const lv = firstOfLevel('menengah');
      main.innerHTML = `
        <section class="checkout">
          <div class="container">
            <div class="ajak lunas">
              <div class="ajak-t">
              <h1 tabindex="-1">Paket ${esc(plan.name)} aktif${justPaid ? '!' : '.'}</h1>
              <p>${justPaid ? (CFG.testPayments ? 'Pembayaran uji berhasil. ' : 'Pembayaranmu sudah dikonfirmasi. ') : ''}${Auth.isLifetime() ? 'Semua level terbuka <strong>tanpa batas waktu</strong>.' : `Semua level terbuka sampai <strong>${fmtDate(Auth.planUntil())}</strong>.`} Selamat belajar.</p>
              <div class="co-done-actions">
                ${lv ? `<a class="btn btn-primary btn-lg" href="#/pelajaran/${esc(lv.id)}">Mulai level Menengah</a>` : ''}
                <a class="btn btn-ghost btn-lg" href="#/akun">Lihat akun</a>
              </div>
              </div>
              <div class="ajak-m is-in" aria-hidden="true">${global.Mascot ? ['sela', 'seqi', 'kardi'].map((who) => `<span>${global.Mascot.svg('cheer', { who })}</span>`).join('') : ''}</div>
            </div>
          </div>
        </section>`;
      if (!justPaid) return;
      main.querySelector('h1').focus();
      if (global.SelarasEfek) global.SelarasEfek.pesta(main.querySelector('.ajak-m'), 90);
    }

    /* ---------- Akun ---------- */

    function account() {
      const user = Auth.user();
      if (!user) {
        rememberReturn('#/akun');
        location.replace('#/masuk');
        return 'Akun';
      }
      const notice = takeNotice();
      const planId = Auth.plan();
      const plan = Auth.planInfo(planId);
      const until = Auth.planUntil();
      const jalur = gm ? gm.tracks() : [];
      const done = jalur.reduce((a, t) => a + t.done, store.doneCount());
      const total = jalur.reduce((a, t) => a + t.total, lessons.length);
      const pct = Math.round((done / total) * 100);
      const baris = (nama, d, n) => `<li><span class="lv-n">${nama}</span><span class="lv-bar"><i style="width:${Math.round((d / n) * 100)}%"></i></span><span class="lv-c">${d}/${n}</span></li>`;
      const levelRows = levels.map((lv) => {
        const list = lessons.filter((l) => l.level === lv.id);
        const d = list.filter((l) => store.isDone(l.id)).length;
        const open = Auth.canAccessLevel(lv.id);
        return baris(`Excel ${esc(lv.name)}${open ? '' : ` <span class="lock-chip">${ICON.lock}Terkunci</span>`}`, d, list.length);
      }).join('') + jalur.map((t) => baris(t.name, t.done, t.total)).join('');

      main.innerHTML = `
        <section class="account">
          <div class="container">
            <header class="acct-head">
              <span class="avatar avatar-lg" aria-hidden="true">${avatarHTML(user)}</span>
              <div class="acct-id">
                <h1 class="acct-name" tabindex="-1">${esc(user.name || 'Tanpa nama')}</h1>
                <p class="acct-email">${esc(user.email)}</p>
              </div>
              <span class="plan-chip${planId !== 'free' ? ' is-pro' : ''}">${esc(plan.name)}</span>
            </header>
            ${notice ? `<p class="form-alert is-success" role="status">${esc(notice)}</p>` : ''}
            ${Auth.isLocalMode() ? localModeNote() : ''}
            <div class="acct-layout">
              <div class="acct-main">
                ${gm ? gm.levelCard(`<a class="gm-lv-link" href="#/komunitas">Peringkat, tangga level, dan ${gm.achievementCount()} pencapaian ${ICON.arrow}</a>`) : ''}
                <section class="acct-card acct-prog" aria-labelledby="ac-prog">
                  <div class="acct-card-head">
                    <h2 id="ac-prog" class="acct-h">Progres</h2>
                    <a class="acct-head-link" href="#/belajar">Buka halaman Belajar ${ICON.arrow}</a>
                  </div>
                  <p class="acct-big">${done}<span>/${total} pelajaran</span></p>
                  <div class="acct-meter" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progres keseluruhan"><i style="width:${pct}%"></i></div>
                  <ul class="acct-levels">${levelRows}</ul>
                </section>
                <section class="acct-card acct-settings" aria-labelledby="ac-set">
                  <h2 id="ac-set" class="acct-h">Pengaturan akun</h2>
                  <div class="set-row">
                    <div class="set-meta"><h3>Foto profil</h3><p>JPG, PNG, atau WebP. Dipotong persegi sebelum disimpan. ${user.avatarPublic === undefined ? 'Untuk saat ini hanya kamu yang melihatnya.' : user.avatar ? 'Centang di bawah mengatur apakah fotomu tampil di papan peringkat Komunitas.' : 'Foto akan tampil di papan peringkat Komunitas dan bisa kamu sembunyikan kapan saja.'}</p></div>
                    <div class="set-body av-edit">
                      <span class="avatar avatar-lg" aria-hidden="true">${avatarHTML(user)}</span>
                      <div>
                        <label class="btn btn-ghost btn-sm" for="a-photo">${user.avatar ? 'Ganti foto' : 'Pilih foto'}</label>
                        <input class="av-input" id="a-photo" type="file" accept="image/jpeg,image/png,image/webp">
                        ${user.avatar ? '<button class="btn btn-ghost btn-sm" type="button" data-act="photo-del">Hapus</button>' : ''}
                        ${user.avatar && user.avatarPublic !== undefined ? `<label class="av-pub"><input type="checkbox" data-photo-pub${user.avatarPublic ? ' checked' : ''}> Tampilkan di papan peringkat</label>` : ''}
                        <p class="form-alert" role="status" data-photo-alert hidden></p>
                      </div>
                    </div>
                  </div>
                  <div class="set-row">
                    <div class="set-meta"><h3>Profil</h3><p>Di papan peringkat hanya nama depan dan inisial nama belakang yang tampil.</p></div>
                    <form class="acct-form" data-form="name" novalidate>
                      <div class="form-alert" role="alert" hidden></div>
                      ${textField('a-name', 'Nama', 'text', 'name', user.name)}
                      <div class="fld"><label for="a-email">Email</label><input id="a-email" type="email" value="${esc(user.email)}" readonly aria-readonly="true"></div>
                      <button class="btn btn-ghost btn-sm" type="submit">Simpan nama</button>
                    </form>
                  </div>
                  ${user.hasPassword === false ? `
                  <div class="set-row">
                    <div class="set-meta"><h3>Kata sandi</h3><p>Akun ini masuk lewat Google, jadi tidak memakai kata sandi Selaras.</p></div>
                    <div class="set-body"><p class="acct-muted">Keamanan login diatur oleh akun Google kamu. Untuk masuk di perangkat lain, pilih <strong>Masuk dengan Google</strong>.</p></div>
                  </div>` : `
                  <div class="set-row">
                    <div class="set-meta"><h3>Kata sandi</h3><p>Dipakai untuk masuk di semua perangkat. Jangan pakai ulang kata sandi dari layanan lain.</p></div>
                    <form class="acct-form" data-form="pw" novalidate>
                      <div class="form-alert" role="alert" hidden></div>
                      <input type="email" autocomplete="username" value="${esc(user.email)}" hidden>
                      ${pwField('a-cur', 'Kata sandi saat ini', 'current-password')}
                      ${pwField('a-new', 'Kata sandi baru', 'new-password')}
                      ${strengthMeter('a-new')}
                      <button class="btn btn-ghost btn-sm" type="submit">Ganti kata sandi</button>
                    </form>
                  </div>`}
                  <div class="set-row">
                    <div class="set-meta"><h3>Data & privasi</h3><p>Unduh profil, progres, XP, hari belajar, dan riwayat paket dalam format JSON. Baca juga <a href="#/privasi">kebijakan privasi</a>.</p></div>
                    <div class="set-body">
                      <div class="form-alert" role="status" data-export-alert hidden></div>
                      <button class="btn btn-ghost btn-sm" type="button" data-act="export">Unduh data saya</button>
                    </div>
                  </div>
                  <div class="set-row">
                    <div class="set-meta"><h3>Sesi</h3><p>Keluar dari akun di perangkat ini. Progres tetap tersimpan di akun.</p></div>
                    <div class="set-body">
                      <button class="btn btn-ghost btn-sm" type="button" data-act="signout">Keluar</button>
                    </div>
                  </div>
                  <div class="set-row set-row--danger">
                    <div class="set-meta"><h3>Hapus akun</h3><p>Menghapus akun beserta seluruh progres, XP, dan riwayat paket.</p></div>
                    <details class="acct-danger">
                      <summary>Hapus akun saya</summary>
                      <form class="acct-form" data-form="delete" novalidate>
                        <p class="acct-muted">Akun, progres, XP, pencapaian, dan riwayat paket akan <strong>dihapus permanen</strong> dan tidak bisa dipulihkan. Unduh datamu dulu bila masih diperlukan.</p>
                        <div class="form-alert" role="alert" hidden></div>
                        ${user.hasPassword === false
                          ? textField('a-del', 'Ketik email akunmu untuk konfirmasi', 'email', 'off')
                          : `<input type="email" autocomplete="username" value="${esc(user.email)}" hidden>
                        ${pwField('a-del', 'Kata sandi untuk konfirmasi', 'current-password')}`}
                        <label class="chk"><input type="checkbox" id="a-del-ok"> Saya paham akun ini akan dihapus permanen.</label>
                        <button class="btn btn-danger btn-sm" type="submit">Hapus akun permanen</button>
                      </form>
                    </details>
                  </div>
                </section>
              </div>
              <aside class="acct-side" aria-label="Paket dan kebiasaan belajar">
                <section class="acct-card acct-plan" aria-labelledby="ac-plan">
                  ${global.Mascot ? `<span class="acct-plan-m" aria-hidden="true">${global.Mascot.svg(planId === 'free' ? 'wave' : 'cheer')}</span>` : ''}
                  <h2 id="ac-plan" class="acct-h">Paket</h2>
                  ${planId === 'free'
                    ? `<p class="acct-big">Gratis</p><p class="acct-muted">Level Pemula terbuka. Menengah dan Mahir butuh paket 30 Hari atau Lifetime.</p><a class="btn btn-primary btn-sm" href="#/harga">Lihat paket</a>`
                    : Auth.isLifetime()
                      ? `<p class="acct-big">${esc(plan.name)}</p><p class="acct-muted">Aktif <strong>selamanya</strong>. Semua level terbuka, termasuk pelajaran baru nanti.</p>
                         ${CFG.testPayments ? '<div class="acct-actions"><button class="btn btn-quiet btn-sm" type="button" data-act="downgrade">Kembali ke Gratis (uji)</button></div>' : ''}`
                      : `<p class="acct-big">${esc(plan.name)}</p><p class="acct-muted">Aktif sampai <strong>${fmtDate(until)}</strong>. Semua level terbuka.</p>
                       <div class="acct-actions"><a class="btn btn-primary btn-sm" href="#/langganan/selamanya">Pindah ke Lifetime</a>
                       ${CFG.testPayments ? '<button class="btn btn-quiet btn-sm" type="button" data-act="downgrade">Kembali ke Gratis (uji)</button>' : '<a class="btn btn-ghost btn-sm" href="#/langganan/bulanan">Tambah 30 hari</a>'}</div>`}
                  ${CFG.testPayments || Auth.isLocalMode() ? '' : '<div class="acct-orders" data-orders hidden></div>'}
                </section>
                ${gm ? gm.streakCard(false) : ''}
              </aside>
            </div>
          </div>
        </section>`;

      const root = main.querySelector('.account');
      bindToggles(root);
      loadOrders(root.querySelector('[data-orders]'));
      if (!Auth.isLocalMode()) Auth.rpc('is_admin').then((yes) => {
        const head = root.querySelector('.acct-head');
        if (yes && head && head.isConnected) head.insertAdjacentHTML('beforeend', '<a class="btn btn-primary btn-sm" href="#/admin">Dashboard admin</a>');
      }).catch(() => {});
      if (root.querySelector('#a-new')) bindStrength(root, 'a-new');

      const photoIn = root.querySelector('#a-photo');
      const savePhoto = async (make, notice) => {
        const box = root.querySelector('[data-photo-alert]');
        box.className = 'form-alert is-info'; box.hidden = false; box.textContent = 'Menyimpan foto…';
        try {
          const data = await make();
          sessionStorage.setItem(NOTICE_KEY, notice);
          await Auth.updateAvatar(data);
        } catch (err) {
          sessionStorage.removeItem(NOTICE_KEY);
          box.className = 'form-alert'; box.textContent = err.message;
          photoIn.value = '';
        }
      };
      photoIn.addEventListener('change', () => {
        const f = photoIn.files[0];
        if (f) savePhoto(() => squarePhoto(f), 'Foto profil tersimpan.');
      });
      const photoDel = root.querySelector('[data-act="photo-del"]');
      if (photoDel) photoDel.addEventListener('click', () => savePhoto(async () => '', 'Foto profil dihapus.'));
      const photoPub = root.querySelector('[data-photo-pub]');
      if (photoPub) photoPub.addEventListener('change', async () => {
        const box = root.querySelector('[data-photo-alert]');
        const on = photoPub.checked;
        photoPub.disabled = true;
        try {
          await Auth.setAvatarPublic(on);
          box.className = 'form-alert is-success';
          box.textContent = on ? 'Fotomu sekarang tampil di papan peringkat.' : 'Fotomu disembunyikan dari papan peringkat.';
        } catch (err) {
          photoPub.checked = !on;
          box.className = 'form-alert'; box.textContent = err.message;
        }
        box.hidden = false;
        photoPub.disabled = false;
      });

      const nameForm = root.querySelector('[data-form="name"]');
      nameForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearErrors(nameForm);
        const name = nameForm.querySelector('#a-name').value.trim();
        if (!name) { fieldError(nameForm, 'a-name', 'Nama tidak boleh kosong.'); return; }
        // Pesan disimpan dulu karena halaman dirender ulang begitu nama berubah.
        sessionStorage.setItem(NOTICE_KEY, 'Nama tersimpan.');
        try {
          await busy(nameForm.querySelector('button[type=submit]'), () => Auth.updateName(name));
        } catch (err) { sessionStorage.removeItem(NOTICE_KEY); alertBox(nameForm, err.message, 'error'); }
      });

      const pwForm = root.querySelector('[data-form="pw"]');
      if (pwForm) pwForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearErrors(pwForm);
        const cur = pwForm.querySelector('#a-cur').value;
        const next = pwForm.querySelector('#a-new').value;
        if (!cur) { fieldError(pwForm, 'a-cur', 'Isi kata sandi saat ini.'); return; }
        const issues = Auth.passwordIssues(next);
        if (issues.length) { fieldError(pwForm, 'a-new', 'Kata sandi baru harus ' + issues.join(', ') + '.'); return; }
        try {
          await busy(pwForm.querySelector('button[type=submit]'), () => Auth.changePassword(cur, next));
          pwForm.reset();
          // Kosongkan meter kekuatan tanpa memasang listener baru.
          pwForm.querySelector('#a-new').dispatchEvent(new Event('input'));
          alertBox(pwForm, 'Kata sandi berhasil diganti.', 'success');
        } catch (err) { alertBox(pwForm, err.message, 'error'); }
      });

      const delForm = root.querySelector('[data-form="delete"]');
      delForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearErrors(delForm);
        const pw = delForm.querySelector('#a-del').value;
        if (!pw) { fieldError(delForm, 'a-del', user.hasPassword === false ? 'Ketik email akunmu untuk konfirmasi.' : 'Isi kata sandi untuk konfirmasi.'); return; }
        if (!delForm.querySelector('#a-del-ok').checked) { alertBox(delForm, 'Centang dulu pernyataan bahwa kamu paham akun akan dihapus permanen.', 'error'); return; }
        if (!(await global.Dialog.confirm({ tone: 'danger', icon: 'trash', title: 'Hapus akun secara permanen?', message: 'Akun ini beserta semua datanya, termasuk progres dan XP, akan dihapus. Tindakan ini tidak bisa dibatalkan.', confirmText: 'Ya, hapus akun', cancelText: 'Batal' }))) return;
        try {
          await busy(delForm.querySelector('button[type=submit]'), () => Auth.deleteAccount(pw));
          sessionStorage.setItem(NOTICE_KEY, 'Akun dan semua datanya sudah dihapus.');
          location.hash = '#/';
        } catch (err) { alertBox(delForm, err.message, 'error'); }
      });

      root.addEventListener('click', async (e) => {
        const btn = e.target.closest('[data-act]');
        if (!btn) return;
        if (btn.dataset.act === 'export') {
          const box = root.querySelector('[data-export-alert]');
          try {
            const data = await busy(btn, () => Auth.exportData());
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `selaras-data-${new Date().toISOString().slice(0, 10)}.json`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            box.hidden = false; box.className = 'form-alert is-success'; box.textContent = 'Data berhasil diunduh.';
          } catch (err) {
            box.hidden = false; box.className = 'form-alert is-error'; box.textContent = err.message || 'Data belum bisa diunduh.';
          }
          return;
        }
        try {
          if (btn.dataset.act === 'signout') {
            await busy(btn, () => Auth.signOut());
            location.hash = '#/';
          } else if (btn.dataset.act === 'downgrade') {
            if (!(await global.Dialog.confirm({ tone: 'warn', icon: 'info', title: 'Kembali ke paket Gratis?', message: 'Level Menengah dan Mahir akan terkunci lagi. Progres yang sudah ada tetap tersimpan.', confirmText: 'Ya, kembalikan' }))) return;
            await busy(btn, () => Auth.activateTestPlan('free'));
          }
        } catch (err) {
          global.Dialog.alert({ title: 'Terjadi kendala', message: err.message || 'Coba lagi sebentar lagi.' });
        }
      });
      return 'Akun';
    }

    const ORDER_CHIP = { pending: 'Belum dibayar', awaiting: 'Dicek', paid: 'Lunas', rejected: 'Ditolak', expired: 'Kedaluwarsa', refunded: 'Dikembalikan' };

    /** Riwayat 5 tagihan terakhir di kartu Paket (hanya mode QRIS). */
    async function loadOrders(box) {
      if (!box) return;
      let list;
      try { list = await Auth.orders(5); } catch (e) { return; }
      if (!list.length || !box.isConnected) return;
      box.innerHTML = `<p class="acct-k">Riwayat pembayaran</p><ul class="order-list">${list.map((o) => `
        <li><a href="#/pembayaran/${esc(o.id)}"><span class="order-main"><strong>${esc((paidPlans.find((p) => p.id === o.plan) || {}).name || o.plan)}</strong><small>${fmtDate(o.created_at)} · ${rupiah(o.amount)}</small></span>
        <span class="order-chip is-${esc(o.status)}">${ORDER_CHIP[o.status] || esc(o.status)}</span></a></li>`).join('')}</ul>`;
      box.hidden = false;
    }

    /* ---------- Admin: konfirmasi pesanan ---------- */

    const ago = (d) => {
      const m = Math.round((Date.now() - new Date(d)) / 60000);
      return m < 1 ? 'baru saja' : m < 60 ? `${m} menit lalu` : m < 1440 ? `${Math.round(m / 60)} jam lalu` : fmtDateTime(d);
    };

    function admin() {
      if (!Auth.user()) {
        rememberReturn('#/admin');
        location.replace('#/masuk');
        return 'Admin';
      }
      main.innerHTML = `
        <section class="account admin">
          <div class="container">
            <header class="admin-head">
              <div>
                <p class="acct-h">Admin</p>
                <h1 class="acct-name" tabindex="-1">Konfirmasi pesanan</h1>
                <p class="acct-muted">Cocokkan nominal dengan mutasi QRIS, lalu terima. Paket langsung aktif: 30 Hari menambah 30 hari, Lifetime tanpa batas.</p>
              </div>
              <button class="btn btn-ghost btn-sm" type="button" data-act="reload">Muat ulang</button>
            </header>
            <div class="admin-tabs" role="tablist" aria-label="Jenis pesanan">
              <button type="button" role="tab" data-scope="open" aria-selected="true">Perlu dicek</button>
              <button type="button" role="tab" data-scope="done" aria-selected="false">Riwayat</button>
              <button type="button" role="tab" data-scope="masukan" aria-selected="false">Masukan</button>
              <button type="button" role="tab" data-scope="testimoni" aria-selected="false">Testimoni</button>
            </div>
            <div class="admin-body" data-admin-body aria-live="polite"><p class="acct-muted">Memuat…</p></div>
          </div>
        </section>`;
      const root = main.querySelector('.admin');
      const body = root.querySelector('[data-admin-body]');
      let scope = 'open';

      function row(o) {
        const planName = (paidPlans.find((p) => p.id === o.plan) || {}).name || o.plan;
        const open = o.status === 'awaiting' || o.status === 'pending';
        const when = o.status === 'awaiting' ? `Klik "sudah bayar" ${ago(o.claimed_at)}`
          : o.status === 'paid' ? `Lunas ${fmtDateTime(o.paid_at)}` : `Dibuat ${ago(o.created_at)}`;
        return `<li class="admin-order" data-id="${esc(o.id)}">
          <div class="ao-main">
            <p class="ao-amount">${rupiah(o.amount)} <span class="order-chip is-${esc(o.status)}">${ORDER_CHIP[o.status] || esc(o.status)}</span></p>
            <p class="ao-who"><strong>${esc(o.full_name || 'Tanpa nama')}</strong> · ${esc(o.email)}</p>
            <p class="ao-meta">${esc(planName)} · kode unik ${o.unique_code} · ${esc(when)}</p>
            <p class="ao-meta ao-id">${esc(o.id)}${o.note ? ` · ${esc(o.note)}` : ''}</p>
          </div>
          ${open ? `<div class="ao-act">
            <button class="btn btn-primary btn-sm" type="button" data-act="confirm">Terima</button>
            <button class="btn btn-ghost btn-sm" type="button" data-act="reject">Tolak</button>
          </div>` : ''}
        </li>`;
      }

      async function load() {
        body.innerHTML = '<p class="acct-muted">Memuat…</p>';
        try {
          const now = scope;
          if (now === 'testimoni') {
            const rows = await Auth.rpc('admin_list_testimonials').catch((e) => { throw e.code === 'disabled' ? new Error('Testimoni belum aktif. Jalankan patch-testimoni.sql di Supabase.') : e; });
            if (!body.isConnected || now !== scope) return;
            body.innerHTML = rows.length
              ? `<ul class="admin-list">${rows.map((t) => `<li class="admin-order"><div class="ao-main"><p class="ao-who"><strong>${esc(t.full_name || 'Tanpa nama')}</strong>${t.role ? ` · ${esc(t.role)}` : ''} · ${esc(ago(t.updated_at))} <span class="order-chip is-${t.approved ? 'paid' : 'awaiting'}">${t.approved ? 'Tampil' : 'Menunggu'}</span></p><p class="ao-msg">${esc(t.message)}</p></div><div class="ao-act"><button class="btn btn-${t.approved ? 'ghost' : 'primary'} btn-sm" type="button" data-tm="${t.id}" data-on="${t.approved ? '0' : '1'}">${t.approved ? 'Sembunyikan' : 'Tampilkan'}</button></div></li>`).join('')}</ul>`
              : '<p class="acct-muted">Belum ada testimoni.</p>';
            return;
          }
          const list = await (now === 'masukan' ? Auth.rpc('admin_list_feedback').catch((e) => { throw e.code === 'disabled' ? new Error('Masukan belum aktif. Jalankan patch-komunitas.sql di Supabase.') : e; }) : Auth.rpc('admin_list_orders', { p_scope: now }));
          if (!body.isConnected || now !== scope) return;
          if (now === 'masukan') {
            body.innerHTML = list.length
              ? `<ul class="admin-list">${list.map((f) => `<li class="admin-order"><div class="ao-main"><p class="ao-who"><strong>${esc(f.full_name || 'Tanpa nama')}</strong> · ${esc(f.topic)} · ${esc(ago(f.created_at))}</p><p class="ao-msg">${esc(f.message)}</p></div></li>`).join('')}</ul>`
              : '<p class="acct-muted">Belum ada masukan.</p>';
            return;
          }
          body.innerHTML = list.length
            ? `<ul class="admin-list">${list.map(row).join('')}</ul>`
            : `<p class="acct-muted">${scope === 'open' ? 'Belum ada pesanan yang perlu dicek.' : 'Belum ada riwayat.'}</p>`;
        } catch (err) {
          body.innerHTML = `<p class="form-alert is-error" role="alert">${esc(err.message)}</p>`;
        }
      }

      root.addEventListener('click', async (e) => {
        const tab = e.target.closest('[data-scope]');
        if (tab) {
          scope = tab.dataset.scope;
          root.querySelectorAll('[data-scope]').forEach((b) => b.setAttribute('aria-selected', String(b === tab)));
          load();
          return;
        }
        const tm = e.target.closest('[data-tm]');
        if (tm) {
          try { await busy(tm, () => Auth.rpc('admin_set_testimonial', { p_id: Number(tm.dataset.tm), p_approved: tm.dataset.on === '1' })); load(); }
          catch (err) { global.Dialog.alert({ title: 'Gagal', message: err.message || 'Coba lagi.' }); }
          return;
        }
        const btn = e.target.closest('[data-act]');
        if (!btn) return;
        if (btn.dataset.act === 'reload') { load(); return; }
        const li = btn.closest('[data-id]');
        const id = li.dataset.id;
        const amount = li.querySelector('.ao-amount').firstChild.textContent.trim();
        try {
          if (btn.dataset.act === 'confirm') {
            if (!(await global.Dialog.confirm({ icon: 'info', title: `Terima ${amount}?`, message: 'Pastikan nominal ini benar-benar masuk di mutasi QRIS. Paket pembeli langsung aktif.', confirmText: 'Ya, terima' }))) return;
            await busy(btn, () => Auth.rpc('admin_confirm_order', { p_order_id: id }));
          } else if (btn.dataset.act === 'reject') {
            if (!(await global.Dialog.confirm({ tone: 'danger', icon: 'info', title: `Tolak ${amount}?`, message: 'Pembeli akan melihat pesanannya ditolak. Pakai ini bila nominal tidak masuk.', confirmText: 'Ya, tolak' }))) return;
            await busy(btn, () => Auth.rpc('admin_reject_order', { p_order_id: id, p_note: 'Pembayaran tidak ditemukan' }));
          }
          load();
        } catch (err) {
          global.Dialog.alert({ title: 'Gagal', message: err.message || 'Coba lagi.' });
        }
      });

      load();
      return 'Admin';
    }

    /* ---------- Pelajaran terkunci ---------- */

    function lockedLesson(lesson, level) {
      track('paywall_viewed', { product: 'excel', kind: 'lesson', item: lesson.id, level: lesson.level });
      const loggedIn = !!Auth.user();
      if (!loggedIn) rememberReturn('#/pelajaran/' + lesson.id);
      main.innerHTML = `
        <section class="locked">
          <div class="container locked-inner">
            <nav class="crumbs" aria-label="Jejak halaman"><a href="#/belajar">Belajar</a><span aria-hidden="true">/</span><span>${esc(level.name)}</span></nav>
            <div class="locked-card">
              <div class="locked-main">
                <span class="locked-art" aria-hidden="true">${global.Mascot ? global.Mascot.scene('kunci') : ICON.lock}</span>
                <h1 class="locked-title" tabindex="-1">${esc(lesson.title)}</h1>
                <p class="locked-sub">${esc(lesson.summary || '')}</p>
                <div class="locked-actions">
                  <a class="btn btn-primary btn-lg" href="#/harga">Buka semua level, mulai <span data-mulai>${hargaMulai()}</span></a>
                  ${loggedIn ? '' : '<a class="btn btn-ghost btn-lg" href="#/masuk">Sudah punya paket? Masuk</a>'}
                </div>
              </div>
              <div class="locked-side">
              ${lesson.goals && lesson.goals.length ? `<div class="locked-goals"><h2 class="locked-k">Yang akan kamu pelajari</h2><ul>${lesson.goals.map((g) => `<li>${ICON.check}<span>${g}</span></li>`).join('')}</ul></div>` : ''}
              ${level.why ? `<p class="locked-why">${esc(level.why)}</p>` : ''}
              <p class="locked-note">Pelajaran ini ada di Level ${esc(level.name)} yang berbayar. Level Pemula tetap gratis. <a href="#/pelajaran/${esc(firstOfLevel('pemula').id)}">Mulai dari pelajaran pertama</a>, atau coba <a href="#/pelajaran/xlookup">XLOOKUP</a> sebagai contoh level Menengah.</p>
              </div>
            </div>
          </div>
        </section>`;
      loadPromo();
      return lesson.title;
    }

    /* ---------- Header ---------- */

    function renderNav() {
      const slot = document.getElementById('nav-account');
      if (!slot) return;
      const user = Auth.user();
      if (!Auth.state.ready) { slot.innerHTML = ''; return; }
      if (!user) {
        slot.innerHTML = '<a href="#/masuk" data-nav="masuk" class="nav-signin">Masuk</a><a href="#/daftar" class="nav-cta">Daftar</a>';
        return;
      }
      const planId = Auth.plan();
      const ico = (d) => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${d}"/></svg>`;
      slot.innerHTML = `<div class="nav-menu">
        <button type="button" class="nav-user" aria-expanded="false" aria-controls="nav-dd" aria-label="Menu akun ${esc(user.name || user.email)}"><span class="avatar avatar-sm" aria-hidden="true">${avatarHTML(user)}</span><span class="nav-user-name">${esc((user.name || user.email).split(' ')[0])}</span>${planId !== 'free' ? '<span class="plan-chip is-pro is-tiny">Pro</span>' : ''}<svg class="nav-caret" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3"/></svg></button>
        <div class="nav-dd" id="nav-dd" hidden>
          <div class="nav-dd-head"><span class="avatar" aria-hidden="true">${avatarHTML(user)}</span><div><strong>${esc(user.name || 'Pengguna Selaras')}</strong><span>${esc(user.email)}</span></div></div>
          <a href="#/dashboard" data-nav="dashboard">${ico('M3 3h6v8H3zM11 3h6v5h-6zM11 10h6v7h-6zM3 13h6v4H3z')}Dashboard</a>
          <a href="#/profil" data-nav="profil">${ico('M10 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3.5 17c.8-3 3.4-4.5 6.5-4.5s5.7 1.5 6.5 4.5')}Profil saya</a>
          <a href="#/sertifikat" data-nav="sertifikat">${ico('M5 3h10v9H5zM7.5 12l-1 5 3.5-2 3.5 2-1-5M8 6.5h4M8 9h4')}Sertifikat</a>
          <a href="#/akun" data-nav="akun">${ico('M10 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M4.7 15.3l1.4-1.4M13.9 6.1l1.4-1.4')}Pengaturan akun</a>
          <button type="button" class="nav-dd-out" data-act="nav-signout">${ico('M8 3H4v14h4M13 6l4 4-4 4M17 10H8')}Keluar</button>
        </div>
      </div>`;
    }

    /* Menu avatar: buka/tutup, klik di luar, Escape, dan keluar akun. */
    function closeNavMenu(focusBtn) {
      const btn = document.querySelector('#nav-account .nav-user');
      const dd = document.getElementById('nav-dd');
      if (!btn || !dd || dd.hidden) return;
      dd.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      if (focusBtn) btn.focus();
    }
    document.addEventListener('click', async (e) => {
      const btn = e.target.closest('#nav-account .nav-user');
      if (btn) {
        const dd = document.getElementById('nav-dd');
        const open = dd.hidden;
        dd.hidden = !open;
        btn.setAttribute('aria-expanded', String(open));
        if (open) { const first = dd.querySelector('a'); if (first) first.focus(); }
        return;
      }
      const out = e.target.closest('[data-act="nav-signout"]');
      if (out) {
        out.disabled = true;
        try { await Auth.signOut(); location.hash = '#/'; } catch (err) { out.disabled = false; }
        return;
      }
      if (e.target.closest('#nav-dd a')) { closeNavMenu(false); return; }
    });
    // pointerdown: di iOS, ketukan pada area kosong tidak selalu menghasilkan click di document.
    document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#nav-account')) closeNavMenu(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.querySelector('#nav-dd:not([hidden])')) closeNavMenu(true); });
    global.addEventListener('hashchange', () => closeNavMenu(false));

    return { signIn, signUp, forgot, newPassword, pricing, portalPricing, checkout, payment, account, admin, lockedLesson, renderNav };
  }

  global.SelarasAccount = { create };
})(window);
