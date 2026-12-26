/*
 * Lapisan gerak seluruh situs. Semua di sini hiasan: tanpa modul ini setiap halaman tetap berfungsi.
 * Tidak ada yang bergerak bila html[data-motion="reduce"].
 */
(function (global) {
  'use strict';

  const root = document.documentElement;
  const diam = () => root.dataset.motion === 'reduce';
  const tetikus = global.matchMedia('(hover: hover) and (pointer: fine)');

  /* ---------- Bingkai sel aktif: meluncur ke kartu yang ditunjuk, seperti sel aktif di Excel ---------- */
  const KARTU = '.mu li a, .isi-t button, .isi-alat a, .bs-l li, .qw-card, .ds-card, .lv-card, .tool, .sch-card, .chl-row, .lb-card, .gm-card, .ref-card, .tm-c, .dash-card, .cert-card, .lh-card, .petak-i, .sqh-more a, [data-cell]';
  function bingkaiSel() {
    const el = document.createElement('div');
    el.className = 'fx-sel'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<i></i>';
    document.body.appendChild(el);
    let kartu = null; let mx = 0; let my = 0; let jalan = 0; let pos = null;
    const layak = (k) => { const r = k.getBoundingClientRect(); return r.width < innerWidth * 0.86 && r.height < innerHeight * 0.8; };
    const langkah = () => {
      if (!kartu || !kartu.isConnected || diam()) { lepas(); jalan = 0; return; }
      const r = kartu.getBoundingClientRect(); const t = [r.left - 5, r.top - 5, r.width + 10, r.height + 10];
      if (!pos) pos = t.slice();
      let sisa = 0;
      pos = pos.map((v, i) => { const d = t[i] - v; sisa += Math.abs(d); return v + d * 0.26; });
      if (sisa < 0.4) pos = t.slice();
      el.style.transform = `translate3d(${pos[0]}px, ${pos[1]}px, 0)`; el.style.width = `${pos[2]}px`; el.style.height = `${pos[3]}px`;
      el.style.setProperty('--mx', `${mx - pos[0]}px`); el.style.setProperty('--my', `${my - pos[1]}px`);
      jalan = requestAnimationFrame(langkah);
    };
    const lepas = () => { kartu = null; el.classList.remove('is-on', 'is-press'); };
    const pasang = (k) => {
      if (k === kartu) return;
      if (!k || !layak(k)) { lepas(); return; }
      if (!el.classList.contains('is-on')) pos = null;
      kartu = k; el.classList.add('is-on');
      const g = getComputedStyle(k); el.style.borderRadius = `${Math.min(28, parseFloat(g.borderTopLeftRadius) || 0) + 5}px`;
      if (!jalan) jalan = requestAnimationFrame(langkah);
    };
    document.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || !tetikus.matches || diam()) return;
      mx = e.clientX; my = e.clientY;
      pasang(e.target.closest ? e.target.closest(KARTU) : null);
    }, { passive: true });
    document.addEventListener('pointerdown', () => el.classList.toggle('is-press', !!kartu), { passive: true });
    document.addEventListener('pointerup', () => el.classList.remove('is-press'), { passive: true });
    root.addEventListener('mouseleave', lepas);
    global.addEventListener('hashchange', lepas);
  }

  /* ---------- Pil di menu atas: menempel di halaman aktif dan mengikuti yang ditunjuk ---------- */
  function pilMenu() {
    const box = document.querySelector('.nav-links');
    if (!box) return;
    const taruh = (nama, a) => {
      if (a) { box.style.setProperty(`--${nama}x`, `${a.offsetLeft}px`); box.style.setProperty(`--${nama}w`, `${a.offsetWidth}px`); }
      box.classList.toggle(`is-${nama}`, !!a);
    };
    const segar = () => taruh('na', box.querySelector('[aria-current="page"]'));
    new MutationObserver(segar).observe(box, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-current'] });
    new ResizeObserver(segar).observe(box);
    box.addEventListener('pointerover', (e) => taruh('nh', e.target.closest('a')));
    box.addEventListener('pointerleave', () => taruh('nh', null));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(segar);
    segar();
  }

  /* ---------- Pindah jalur: layar disapu sel berwarna jalur tujuan ---------- */
  const WARNA = {
    excel: ['#0D7A4A', '#12905A', '#0A6B40'], sql: ['#1F5FE0', '#2F73F0', '#174AB0'], scm: ['#FFC527', '#F7B500', '#FFD35C'],
    all: ['#0D7A4A', '#1F5FE0', '#FFC527'],
  };
  let menyapu = false;
  function sapu(ke, x, y, pindah) {
    menyapu = true;
    const c = document.createElement('canvas'); const g = c.getContext('2d');
    const W = innerWidth; const H = innerHeight; const skala = Math.min(global.devicePixelRatio || 1, 1.5); const u = W < 700 ? 46 : 76;
    c.className = 'fx-sapu'; c.setAttribute('aria-hidden', 'true'); c.width = W * skala; c.height = H * skala; g.scale(skala, skala);
    document.body.appendChild(c);
    const jauh = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)); const warna = WARNA[ke] || WARNA.all; const sel = [];
    for (let i = 0, by = 0; by < H; by += u) for (let bx = 0; bx < W; bx += u, i++) sel.push([bx + u / 2, by + u / 2, Math.hypot(bx + u / 2 - x, by + u / 2 - y) / jauh, warna[(i * 7 + Math.floor(by / u) * 3) % 3]]);
    const halus = (t) => { const p = Math.min(1, Math.max(0, t)); return 1 - (1 - p) ** 3; };
    let mulai = performance.now(); let buka = false; let sudah = false; let habis = false;
    const pergi = () => { if (!sudah) { sudah = true; pindah(); } };
    const selesai = () => { if (habis) return; habis = true; pergi(); c.remove(); menyapu = false; };
    const gambar = (now) => {
      if (habis) return;
      const t = now - mulai; let penuh = true; let ada = false;
      g.clearRect(0, 0, W, H);
      for (const [cx, cy, d, w] of sel) {
        const p = halus((t - d * 230) / 190); const s = buka ? 1 - p : p;
        if (p < 1) penuh = false;
        if (s <= 0) continue;
        ada = true; const r = (u * s) / 2 + 0.6; g.fillStyle = w; g.fillRect(cx - r, cy - r, r * 2, r * 2);
      }
      if (buka && !ada) { selesai(); return; }
      if (!buka && penuh) {
        pergi(); buka = true;
        // Halaman tujuan dirender lebih dulu di balik sel yang sudah menutup layar.
        requestAnimationFrame(() => requestAnimationFrame((n) => { mulai = n; requestAnimationFrame(gambar); }));
        return;
      }
      requestAnimationFrame(gambar);
    };
    requestAnimationFrame(gambar);
    setTimeout(selesai, 1900); // jaga-jaga bila tab disembunyikan di tengah sapuan
  }
  function pindahJalur() {
    const tampilan = (seg) => (['', 'peta', 'lab', 'kilat', 'komunitas', 'peringkat', 'harga'].includes(seg) ? 'all' : global.SelarasTracks.productOf(seg));
    global.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || diam() || !e.target.closest) return;
      const a = e.target.closest('a[href^="#/"]');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const href = a.getAttribute('href'); const ke = tampilan(href.slice(2).split(/[/?]/)[0]);
      if (ke === document.body.dataset.prod || href === location.hash) return;
      e.preventDefault();
      if (menyapu) return;
      const r = a.getBoundingClientRect(); const papanKetik = !e.clientX && !e.clientY;
      sapu(ke, papanKetik ? r.left + r.width / 2 : e.clientX, papanKetik ? r.top + r.height / 2 : e.clientY, () => { location.hash = href; });
    });
  }

  /* ---------- Ganti tema: warna baru melebar dari tombolnya ---------- */
  function asalTema() {
    const b = document.getElementById('theme-toggle');
    if (!b) return;
    b.addEventListener('click', () => {
      const r = b.getBoundingClientRect();
      root.style.setProperty('--vx', `${r.left + r.width / 2}px`); root.style.setProperty('--vy', `${r.top + r.height / 2}px`);
    }, true);
  }

  /* ---------- Kata besar di kaki halaman, tersusun dari sel yang menyala saat dilewati ---------- */
  const HURUF = {
    S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'], E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'], A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  };
  function kataFooter() {
    const kaki = document.querySelector('.site-footer');
    if (!kaki) return;
    const baris = Array.from({ length: 7 }, (_, y) => [...'SELARAS'].map((h) => HURUF[h][y]).join('0'));
    const lebar = baris[0].length + 2; const kosong = '0'.repeat(lebar);
    const semua = [kosong, ...baris.map((b) => `0${b}0`), kosong].join('');
    const el = document.createElement('div');
    el.className = 'fw'; el.setAttribute('aria-hidden', 'true'); el.style.setProperty('--fw', lebar);
    el.innerHTML = [...semua].map((c, i) => (c === '1' ? `<i class="is-h" style="--k:${i % lebar}"></i>` : '<i></i>')).join('');
    kaki.appendChild(el);
    new IntersectionObserver((es, io) => { if (es.some((x) => x.isIntersecting)) { el.classList.add('is-in'); io.disconnect(); } }, { threshold: 0.25 }).observe(el);
  }

  /* ---------- Medan sel: kisi di kepala halaman menyala saat dilewati, dan sesekali sebuah rentang terpilih sendiri ---------- */
  const KEPALA = '.brand-hero, .sqh-hero, .ph, .auth-aside, .isi-hero, .mu li:first-child a, .bs-xp, .lesson-hero, .course-head, .tr-page .tr-head, .dr-next, .hb-l, .ds-head, .po-me, .xm-intro, .xm-result.is-pass, .locked-main, .qw-intro, .nf-in, .ajak, .kl';
  let segarMedan = () => {};
  function medanSel() {
    const main = document.getElementById('main');
    const lihat = new IntersectionObserver((es) => es.forEach((e) => { const m = e.target._medan; if (m) { m.tampak = e.isIntersecting; if (m.tampak) m.mulai(); } }));
    const pasang = (host) => {
      if (host._medan) return;
      const c = document.createElement('canvas'); const g = c.getContext('2d');
      c.className = 'fx-medan'; c.setAttribute('aria-hidden', 'true');
      host.prepend(c); host.classList.add('has-medan');
      const sel = new Map(); let W = 0; let H = 0; let uw = 28; let uh = 28; let warna = '#fff'; let jalan = 0; let tunggu = 0; let akhir = 0; let r = 0;
      const ukur = () => {
        W = host.clientWidth; H = host.clientHeight; const d = Math.min(global.devicePixelRatio || 1, 2);
        c.width = Math.round(W * d); c.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0);
        const st = getComputedStyle(c); warna = st.color; uw = parseFloat(st.getPropertyValue('--uw')) || 28; uh = parseFloat(st.getPropertyValue('--uh')) || uw;
      };
      const nyala = (x, y, kuat, tunda = 0) => {
        if (x < 0 || y < 0 || x * uw > W || y * uh > H) return;
        const k = y * 1000 + x; const ada = sel.get(k);
        if (!ada || ada.a * ada.k < kuat) sel.set(k, { x, y, k: kuat, a: 1, t: tunda });
      };
      const gambar = (now) => {
        const dt = Math.min(50, now - akhir); akhir = now;
        g.clearRect(0, 0, W, H); g.fillStyle = warna;
        sel.forEach((s, k) => {
          if (s.t > 0) { s.t -= dt; return; }
          s.a -= dt / 1150;
          if (s.a <= 0) { sel.delete(k); return; }
          g.globalAlpha = s.a * s.a * s.k; g.fillRect(s.x * uw, s.y * uh, uw - 1, uh - 1);
        });
        g.globalAlpha = 1;
        jalan = sel.size && host.isConnected ? requestAnimationFrame(gambar) : 0;
      };
      const hidup = () => { if (!jalan) { akhir = performance.now(); jalan = requestAnimationFrame(gambar); } };
      const rentang = () => {
        clearTimeout(tunggu);
        if (!host.isConnected || !m.tampak || diam()) return;
        if (!document.hidden) {
          const lw = 2 + Math.floor(Math.random() * 4); const tg = 2 + Math.floor(Math.random() * 5);
          const x0 = Math.floor(Math.random() * Math.max(1, W / uw - lw)); const y0 = Math.floor(Math.random() * Math.max(1, H / uh - tg));
          for (let y = 0; y < tg; y++) for (let x = 0; x < lw; x++) nyala(x0 + x, y0 + y, 0.16, (x + y) * 70);
          hidup();
        }
        tunggu = setTimeout(rentang, 1500 + Math.random() * 1400);
      };
      const m = { tampak: false, mulai: rentang };
      host._medan = m; new ResizeObserver(ukur).observe(host); // panggilan pertamanya sekaligus mengukur
      lihat.observe(host);
      host.addEventListener('pointermove', (e) => {
        if (diam() || e.pointerType !== 'mouse') return;
        const b = host.getBoundingClientRect(); const x = Math.floor((e.clientX - b.left) / uw); const y = Math.floor((e.clientY - b.top) / uh);
        nyala(x, y, 0.42); nyala(x + 1, y, 0.12); nyala(x - 1, y, 0.12); nyala(x, y + 1, 0.12); nyala(x, y - 1, 0.12); hidup();
      }, { passive: true });
      host.addEventListener('pointerdown', (e) => {
        if (diam()) return;
        const b = host.getBoundingClientRect(); const x = Math.floor((e.clientX - b.left) / uw); const y = Math.floor((e.clientY - b.top) / uh);
        r = Math.min(9, Math.ceil(W / uw / 2));
        for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const j = Math.hypot(dx * (uw / uh), dy); if (j <= r) nyala(x + dx, y + dy, 0.34 * (1 - j / (r + 1)), j * 46); }
        hidup();
      }, { passive: true });
    };
    const segar = () => { if (!diam()) main.querySelectorAll(KEPALA).forEach(pasang); };
    new MutationObserver(segar).observe(main, { childList: true });
    new MutationObserver(() => { segar(); main.querySelectorAll('.has-medan').forEach((h) => h._medan && h._medan.mulai()); }).observe(root, { attributes: true, attributeFilter: ['data-motion'] });
    segar();
    segarMedan = segar;
  }

  /* ---------- Angka utama menghitung naik saat pertama terlihat ---------- */
  const ANGKA = '.ph-facts strong, .isi-n b, .po-me strong, [data-hitung]';
  function hitungNaik() {
    const main = document.getElementById('main');
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const n = e.target; const teks = n.textContent; const tuju = Number(teks.replace(/\./g, ''));
      if (diam() || !/^\d{1,3}(\.\d{3})*$|^\d+$/.test(teks) || tuju < 3) return;
      const t0 = performance.now();
      const maju = (now) => {
        const p = Math.min(1, (now - t0) / 900);
        // Isi simpul teksnya yang diubah: mengganti simpul lewat textContent membuat browser menghitung ulang gaya :has() sehalaman.
        n.firstChild.data = p < 1 ? Math.round(tuju * (1 - (1 - p) ** 4)).toLocaleString('id-ID') : teks;
        if (p < 1) requestAnimationFrame(maju);
      };
      requestAnimationFrame(maju);
    }), { threshold: 0.6 });
    const segar = () => main.querySelectorAll(ANGKA).forEach((n) => io.observe(n));
    new MutationObserver(segar).observe(main, { childList: true });
    segar();
  }

  /* ---------- Mata maskot: melirik kursor, berkedip, dan melompat saat dicolek ---------- */
  function hidupkanMaskot() {
    let mx = 0; let my = 0; let jalan = 0;
    const tampak = () => [...document.querySelectorAll('.mt')].map((m) => [m, m.getBoundingClientRect()]).filter(([, r]) => r.width && r.bottom > 0 && r.top < innerHeight);
    const lirik = () => {
      jalan = 0;
      if (diam()) return;
      tampak().forEach(([m, r]) => {
        const dx = mx - (r.left + r.width / 2); const dy = my - (r.top + r.height / 2); const j = Math.hypot(dx, dy) || 1; const k = Math.min(1, j / 140);
        m.style.transform = `translate(${(dx / j * k * 4).toFixed(2)}px, ${(dy / j * k * 2.6).toFixed(2)}px)`;
      });
    };
    const ke = (e) => { mx = e.clientX; my = e.clientY; if (!jalan) jalan = requestAnimationFrame(lirik); };
    document.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') ke(e); }, { passive: true });
    document.addEventListener('pointerdown', ke, { passive: true });
    // Di formulir akun, mata mengikuti huruf yang sedang diketik.
    const kursorTeks = (e) => {
      const f = e.target.closest && e.target.closest('.auth-card input:not([type="checkbox"])');
      if (!f) return;
      const r = f.getBoundingClientRect(); ke({ clientX: r.left + Math.min(r.width - 20, 20 + f.value.length * 9), clientY: r.top + r.height / 2 });
    };
    document.addEventListener('input', kursorTeks); document.addEventListener('focusin', kursorTeks);
    root.addEventListener('mouseleave', () => document.querySelectorAll('.mt').forEach((m) => { m.style.transform = ''; }));
    setInterval(() => {
      if (document.hidden || diam()) return;
      tampak().forEach(([m]) => { if (Math.random() < 0.4) m.animate({ scale: ['1 1', '1 .08', '1 1'] }, { duration: 170, delay: Math.random() * 900 }); });
    }, 2600);
    document.addEventListener('click', (e) => {
      const s = e.target.closest && e.target.closest('svg');
      if (!s || diam() || !s.querySelector('.mt') || s.closest('a, button')) return;
      s.animate({ translate: ['0 0', '0 5%', '0 -16%', '0 0', '0 -5%', '0 0'], scale: ['1 1', '1.05 .92', '.97 1.04', '1.04 .95', '1 1', '1 1'] }, { duration: 720, easing: 'cubic-bezier(.3, 0, .3, 1)' });
    });
  }

  /* ---------- Pesta sel: potongan sel berhamburan dari jawaban yang benar ---------- */
  function pesta(host, banyak = 34) {
    if (!host || diam()) return;
    const r = host.getBoundingClientRect(); const cx = r.left + r.width / 2; const cy = r.top + r.height / 2;
    const c = document.createElement('canvas'); const g = c.getContext('2d'); const d = Math.min(global.devicePixelRatio || 1, 2);
    c.className = 'fx-pesta'; c.setAttribute('aria-hidden', 'true'); c.width = innerWidth * d; c.height = innerHeight * d; g.scale(d, d);
    (host.closest('dialog') || document.body).appendChild(c); // di dalam dialog, kanvas di body akan tertutup
    const gaya = getComputedStyle(document.body); const warna = [gaya.getPropertyValue('--fill').trim() || '#0D7A4A', '#C9F27B', '#FFC527', '#5B9DFF', '#FF8A65'];
    const butir = Array.from({ length: banyak }, (_, i) => {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.5; const v = 5 + Math.random() * 9;
      return { x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: 7 + Math.random() * 9, h: 6 + Math.random() * 5, p: Math.random() * 6, vp: (Math.random() - 0.5) * 0.3, c: warna[i % warna.length] };
    });
    let t0 = 0; let lalu = 0;
    const gambar = (now) => {
      if (!t0) { t0 = now; lalu = now; }
      const k = Math.min(2.5, (now - lalu) / 16.7); lalu = now; const u = (now - t0) / 1500;
      if (u >= 1) { c.remove(); return; }
      g.clearRect(0, 0, innerWidth, innerHeight); g.globalAlpha = u > 0.65 ? (1 - u) / 0.35 : 1;
      butir.forEach((b) => {
        b.vy += 0.34 * k; b.vx *= 0.985 ** k; b.x += b.vx * k; b.y += b.vy * k; b.p += b.vp * k;
        g.save(); g.translate(b.x, b.y); g.rotate(b.p); g.scale(1, Math.cos(b.p * 2.3)); g.fillStyle = b.c; g.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); g.restore();
      });
      requestAnimationFrame(gambar);
    };
    requestAnimationFrame(gambar);
    setTimeout(() => c.remove(), 2600); // jaga-jaga bila tab disembunyikan di tengah pesta
  }
  global.SelarasEfek = { pesta, segar: () => segarMedan() };

  bingkaiSel(); pilMenu(); pindahJalur(); asalTema(); kataFooter(); medanSel(); hitungNaik(); hidupkanMaskot();
})(window);
