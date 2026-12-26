/*
 * Peta bintang: satu bintang untuk tiap pelajaran, satu rasi untuk tiap materi, satu galaksi untuk tiap jalur.
 * Yang sudah selesai menyala. Digambar di canvas 2D; daftar tautan yang bisa dibaca pembaca layar disiapkan halaman pemakainya.
 */
(function (global) {
  'use strict';

  const TAU = Math.PI * 2;
  const acak = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const halus = (t) => { const p = Math.min(1, Math.max(0, t)); return 1 - (1 - p) ** 3; };
  const jepit = (v, a, b) => Math.min(b, Math.max(a, v));

  /** Menata bintang satu galaksi: tiap materi satu untaian, lalu saling menolak sampai tidak bertumpuk. Hasil dalam lingkaran berjari-jari 1. */
  function tata(grup, seed) {
    const r = acak(seed); const titik = [];
    grup.forEach((g, gi) => {
      const arah = (gi / grup.length) * TAU - Math.PI / 2; const jauh = grup.length > 4 ? (gi % 2 ? 0.42 : 0.72) : 0.52;
      let x = Math.cos(arah) * jauh; let y = Math.sin(arah) * jauh; let a = arah + (r() - 0.5) * 2;
      g.lessons.forEach((l, i) => { titik.push({ x, y, g: gi, i, l }); a += (r() - 0.5) * 2.1; x += Math.cos(a) * 0.15; y += Math.sin(a) * 0.15; });
    });
    for (let n = 0; n < 220; n++) {
      const k = 1 - n / 260;
      for (let i = 0; i < titik.length; i++) for (let j = i + 1; j < titik.length; j++) {
        const p = titik[i]; const q = titik[j]; const dx = q.x - p.x; const dy = q.y - p.y; const d = Math.hypot(dx, dy) || 0.001;
        const min = p.g === q.g ? 0.15 : 0.235; const sambung = p.g === q.g && q.i === p.i + 1;
        let f = d < min ? (min - d) * 0.5 : 0;
        if (sambung && d > 0.19) f = (0.19 - d) * 0.34;
        if (!f) continue;
        const ux = (dx / d) * f * k; const uy = (dy / d) * f * k; p.x -= ux; p.y -= uy; q.x += ux; q.y += uy;
      }
      for (const p of titik) { const d = Math.hypot(p.x, p.y); if (d > 0.98) { p.x *= 0.98 / d; p.y *= 0.98 / d; } }
    }
    return titik;
  }

  function sinar(warna, ukuran) {
    const c = document.createElement('canvas'); c.width = c.height = ukuran; const g = c.getContext('2d'); const m = ukuran / 2;
    const gr = g.createRadialGradient(m, m, 0, m, m, m);
    gr.addColorStop(0, warna); gr.addColorStop(0.18, `${warna}99`); gr.addColorStop(0.5, `${warna}22`); gr.addColorStop(1, `${warna}00`);
    g.fillStyle = gr; g.fillRect(0, 0, ukuran, ukuran);
    return c;
  }

  /**
   * jalur: [{ id, name, color, groups: [{ title, lessons: [{ title, href, done, lock }] }] }]
   * atas/bawah: ruang (px) yang disisakan untuk judul dan tombol pada tampilan lebar.
   * Mengembalikan { fokus(id|null), destroy() }.
   */
  function create(host, jalur, { still = () => false, atas = 0, bawah = 0 } = {}) {
    const c = document.createElement('canvas'); c.className = 'sky-c'; c.setAttribute('aria-hidden', 'true');
    const g = c.getContext('2d'); if (!g) return null;
    const tip = document.createElement('a'); tip.className = 'sky-tip'; tip.hidden = true; tip.tabIndex = -1; tip.setAttribute('aria-hidden', 'true');
    const nama = document.createElement('div'); nama.className = 'sky-n'; nama.setAttribute('aria-hidden', 'true');
    host.append(c, nama, tip);

    const gal = jalur.map((j, k) => {
      const titik = tata(j.groups, 41 + k * 97); const semua = titik.map((p) => p.l);
      const el = document.createElement('p'); el.innerHTML = `<b></b><span></span>`; el.firstChild.textContent = j.name; el.lastChild.textContent = `${semua.filter((l) => l.done).length} dari ${semua.length} menyala`; nama.appendChild(el);
      const lanjut = semua.find((l) => !l.done && !l.lock) || null;
      // Debu galaksi: tiga lengan spiral dengan warna jalurnya.
      const a = acak(311 + k); const lengan = Array.from({ length: 340 }, (_, i) => { const u = Math.sqrt(a()); return [u * 1.25, (i % 3) * (TAU / 3) + u * 3.4 + (a() - 0.5) * (1.1 - u * 0.5), 0.5 + a() * 1.3, 0.25 + a() * 0.75]; });
      return { ...j, titik, el, lanjut, lengan, terang: 1, sinar: sinar(j.color, 128), kabut: sinar(j.color, 256), x: 0, y: 0 };
    });
    const r = acak(7); const debu = Array.from({ length: 420 }, () => [r(), r(), 0.35 + r() * 1.1, r() * TAU, 0.2 + r() * 0.8]);

    let W = 0; let H = 0; let D = 1; let R = 1; let tegak = false; let geser = 0; let raf = 0; let tampak = false; let mati = false; let t0 = 0;
    let px = 0; let py = 0; let tx = 0; let ty = 0; let pilih = null; let sasaran = null;
    const kam = { x: 0, y: 0, z: 1, g: 0 }; let ke = { x: 0, y: 0, z: 1, g: 0 };
    let meteor = null; let meteorNanti = 3500;

    const ukur = () => {
      W = host.clientWidth; H = host.clientHeight; if (!W || !H) return;
      D = Math.min(global.devicePixelRatio || 1, 2); c.width = Math.round(W * D); c.height = Math.round(H * D);
      const n = gal.length; tegak = W / H < 0.95;
      const isi = H - (tegak ? 70 : atas + bawah); geser = tegak ? -35 : (atas - bawah) / 2;
      R = tegak ? Math.min(W * 0.4, isi / n * 0.4) : Math.min(isi * 0.42, W / n * 0.42);
      gal.forEach((q, k) => { const o = k - (n - 1) / 2; if (tegak) { q.x = 0; q.y = o * (isi / n); } else { q.x = o * (W / n); q.y = (k % 2 ? 1 : -1) * isi * 0.035; } });
      arahkan(sasaran, true); minta();
    };
    const arahkan = (id, langsung) => {
      sasaran = id; const q = gal.find((x) => x.id === id);
      const ruang = H - (tegak ? 90 : 70 + bawah);
      ke = q ? { x: q.x, y: q.y, z: Math.min((W * 0.44) / R, (ruang * 0.45) / R), g: tegak ? -30 : (30 - bawah) / 2 } : { x: 0, y: 0, z: 1, g: geser };
      if (langsung || still()) Object.assign(kam, ke);
      nama.classList.toggle('is-dekat', !!q); minta();
    };
    const layar = (q, p, now) => {
      const goyang = still() ? 0 : Math.sin(now / 1900 + p.i * 1.7 + p.g) * 1.6;
      return [W / 2 + (q.x + p.x * R - kam.x) * kam.z - px * 10, H / 2 + kam.g + (q.y + p.y * R - kam.y) * kam.z - py * 10 + goyang];
    };

    function gambar(now) {
      raf = 0; if (mati || !W) return;
      if (!t0) t0 = now;
      const diam = still(); const t = diam ? 1e6 : now - t0; const e = diam ? 1 : 0.075;
      kam.x += (ke.x - kam.x) * e; kam.y += (ke.y - kam.y) * e; kam.z += (ke.z - kam.z) * e; kam.g += (ke.g - kam.g) * e; px += (tx - px) * 0.06; py += (ty - py) * 0.06;
      g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);

      g.fillStyle = '#fff';
      for (const [x, y, s, f, d] of debu) {
        const zz = 1 + (kam.z - 1) * 0.12 * d; const X = W / 2 + ((x - 0.5) * W * 1.1) * zz - kam.x * 0.14 * d - px * 16 * d; const Y = H / 2 + ((y - 0.5) * H * 1.1) * zz - kam.y * 0.14 * d - py * 16 * d;
        g.globalAlpha = (diam ? 0.4 : 0.28 + 0.24 * Math.sin(now / 900 + f)) * (0.35 + d * 0.65); g.fillRect(X, Y, s, s);
      }
      g.globalAlpha = 1;

      gal.forEach((q, k) => {
        const cx = W / 2 + (q.x - kam.x) * kam.z - px * 6; const cy = H / 2 + kam.g + (q.y - kam.y) * kam.z - py * 6; const s = R * kam.z * 2.9;
        q.terang += ((sasaran && sasaran !== q.id ? 0.12 : 1) - q.terang) * (diam ? 1 : 0.09); const L0 = q.terang;
        g.globalAlpha = 0.42 * L0; g.drawImage(q.kabut, cx - s / 2, cy - s / 2, s, s);
        g.fillStyle = q.color; const putar = diam ? k : now / 60000 + k; const besarDebu = Math.min(1.7, 0.8 + kam.z * 0.25);
        for (const [u, sudut, uk, al] of q.lengan) { g.globalAlpha = al * 0.62 * L0 * (1.15 - u * 0.6) * halus((t - k * 160) / 1100); const A = sudut + putar; g.fillRect(cx + Math.cos(A) * u * R * kam.z, cy + Math.sin(A) * u * R * kam.z * 0.86, uk * besarDebu, uk * besarDebu); }
        g.globalAlpha = L0;
        const pos = q.titik.map((p) => layar(q, p, now)); const mulai = 250 + k * 260;
        g.lineWidth = 1.1 * Math.min(1.5, Math.sqrt(kam.z));
        q.titik.forEach((p, i) => {
          const n = q.titik[i + 1]; if (!n || n.g !== p.g) return;
          const f = halus((t - mulai - p.i * 90 - p.g * 60) / 420); if (f <= 0) return;
          const nyala = p.l.done && n.l.done; g.strokeStyle = nyala ? q.color : 'rgba(226,240,233,.34)'; g.globalAlpha = (nyala ? 0.9 : 1) * L0;
          g.beginPath(); g.moveTo(pos[i][0], pos[i][1]); g.lineTo(pos[i][0] + (pos[i + 1][0] - pos[i][0]) * f, pos[i][1] + (pos[i + 1][1] - pos[i][1]) * f); g.stroke();
        });
        g.globalAlpha = L0;
        const besar = Math.min(1.75, 0.75 + kam.z * 0.3) * (W < 560 ? 0.9 : 1.1);
        q.titik.forEach((p, i) => {
          const f = halus((t - mulai - p.i * 90 - p.g * 60) / 380); if (f <= 0) return;
          const [x, y] = pos[i]; const aktif = pilih && pilih.p === p; const naik = aktif ? 1.5 : 1;
          if (p.l.done || aktif || !p.l.lock) { const s2 = (p.l.done ? 40 : aktif ? 30 : 17) * besar * naik * f; g.drawImage(q.sinar, x - s2 / 2, y - s2 / 2, s2, s2); }
          const jari = (p.l.done ? 3.4 : 2.7) * besar * naik * f;
          g.beginPath(); g.arc(x, y, jari, 0, TAU);
          if (p.l.done) { g.fillStyle = '#fff'; g.fill(); } else { g.fillStyle = aktif ? '#fff' : p.l.lock ? '#8A9B93' : '#E9F3EE'; g.fill(); }
          if (p.l === q.lanjut) {
            const d = diam ? 0.45 : (now / 1700 + k * 0.33) % 1; g.strokeStyle = q.color; g.lineWidth = 1.6; g.globalAlpha = (1 - d) * f * L0; g.beginPath(); g.arc(x, y, (6 + d * 13) * besar, 0, TAU); g.stroke(); g.globalAlpha = L0; g.lineWidth = 1.1;
          }
        });
        g.globalAlpha = 1;
        // Nama rasi muncul saat satu galaksi didekati.
        const dekat = halus((kam.z - 1.15) / 0.5);
        if (dekat > 0 && sasaran === q.id) {
          g.font = `500 ${W < 560 ? 11 : 13}px Figtree, system-ui, sans-serif`; g.textAlign = 'center'; g.fillStyle = 'rgba(238,245,241,.92)'; g.globalAlpha = dekat;
          const label = [];
          q.groups.forEach((grup, gi) => {
            const xs = pos.filter((_, i) => q.titik[i].g === gi); if (!xs.length) return;
            const mx = xs.reduce((a, b) => a + b[0], 0) / xs.length; const my = Math.max(...xs.map((b) => b[1])) + 24; const lw = g.measureText(grup.title).width / 2 + 10;
            label.push({ t: grup.title, x: jepit(mx, lw, W - lw), y: my, lw });
          });
          // Nama yang bertabrakan digeser ke bawah satu baris.
          label.sort((m, n) => m.y - n.y).forEach((l, i) => {
            for (let n = 0; n < i; n++) { const m = label[n]; if (Math.abs(m.x - l.x) < m.lw + l.lw - 8 && l.y - m.y < 17) l.y = m.y + 17; }
            g.fillText(l.t, l.x, l.y);
          });
          g.globalAlpha = 1;
        }
        const nx = cx; const ny = tegak ? cy + R * kam.z * 0.99 + 6 : cy + R * kam.z * 1.02 + 12;
        q.el.style.transform = `translate(${nx.toFixed(1)}px, ${ny.toFixed(1)}px) translateX(-50%)`;
      });

      if (!diam) {
        if (!meteor && t > meteorNanti) { meteor = { x: W * (0.15 + Math.random() * 0.7), y: H * Math.random() * 0.35, s: now, a: 0.35 + Math.random() * 0.4 }; }
        if (meteor) {
          const m = (now - meteor.s) / 900;
          if (m >= 1) { meteor = null; meteorNanti = t + 5000 + Math.random() * 7000; }
          else {
            const L = 150; const jx = meteor.x + Math.cos(meteor.a) * m * 460; const jy = meteor.y + Math.sin(meteor.a) * m * 460; const gr = g.createLinearGradient(jx, jy, jx - Math.cos(meteor.a) * L, jy - Math.sin(meteor.a) * L);
            gr.addColorStop(0, `rgba(255,255,255,${0.85 * Math.sin(m * Math.PI)})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = gr; g.lineWidth = 1.6; g.beginPath(); g.moveTo(jx, jy); g.lineTo(jx - Math.cos(meteor.a) * L, jy - Math.sin(meteor.a) * L); g.stroke();
          }
        }
      }
      if (pilih) taruhTip(now);
      if (tampak && !diam) raf = requestAnimationFrame(gambar);
    }
    const minta = () => { if (!raf && !mati) raf = requestAnimationFrame(gambar); };

    const taruhTip = (now) => {
      const [x, y] = layar(pilih.q, pilih.p, now); const w = tip.offsetWidth; const bawah = y < 110;
      tip.style.transform = `translate(${jepit(x - w / 2, 10, W - w - 10).toFixed(1)}px, ${(bawah ? y + 20 : y - tip.offsetHeight - 18).toFixed(1)}px)`;
    };
    const cari = (e, jangkau) => {
      const b = c.getBoundingClientRect(); const mx = e.clientX - b.left; const my = e.clientY - b.top; let hasil = null; let d0 = jangkau; const now = performance.now();
      for (const q of gal) { if (sasaran && q.id !== sasaran) continue; for (const p of q.titik) { const [x, y] = layar(q, p, now); const d = Math.hypot(x - mx, y - my); if (d < d0) { d0 = d; hasil = { q, p }; } } }
      return hasil;
    };
    const tunjuk = (h) => {
      if ((h && pilih && h.p === pilih.p) || (!h && !pilih)) return;
      pilih = h; tip.hidden = !h; c.style.cursor = h ? 'pointer' : '';
      if (h) {
        const l = h.p.l; tip.href = l.href; tip.innerHTML = '<b></b><span></span>'; tip.firstChild.textContent = l.title;
        tip.lastChild.textContent = `${h.q.name}, ${h.q.groups[h.p.g].title}${l.done ? ' · selesai' : l.lock ? ' · terkunci' : ''}`; tip.style.setProperty('--c', h.q.color);
      }
      minta();
    };
    const gerak = (e) => {
      if (e.pointerType !== 'mouse') return;
      const b = c.getBoundingClientRect(); tx = ((e.clientX - b.left) / b.width - 0.5) * 2; ty = ((e.clientY - b.top) / b.height - 0.5) * 2;
      if (still()) { tx = 0; ty = 0; }
      tunjuk(cari(e, 28));
    };
    const pergi = (e) => { if (e.pointerType === 'mouse' && !host.contains(e.relatedTarget)) { tx = 0; ty = 0; tunjuk(null); } };
    const klik = (e) => {
      const h = cari(e, e.pointerType === 'mouse' ? 28 : 34);
      // Layar sentuh: ketukan pertama menampilkan judul, tautannya ada di judul itu.
      if (h && e.pointerType === 'mouse') { location.hash = h.p.l.href; return; }
      tunjuk(h);
    };
    c.addEventListener('pointermove', gerak); host.addEventListener('pointerleave', pergi); c.addEventListener('click', klik);

    const ro = new ResizeObserver(ukur); ro.observe(host);
    const io = new IntersectionObserver((es) => { tampak = es[es.length - 1].isIntersecting && !document.hidden; if (tampak) minta(); }, { threshold: 0.05 }); io.observe(host);
    const lihat = () => { tampak = !document.hidden && host.getBoundingClientRect().bottom > 0 && host.getBoundingClientRect().top < innerHeight; if (tampak) minta(); };
    document.addEventListener('visibilitychange', lihat);
    ukur();

    return {
      fokus: (id) => { tunjuk(null); arahkan(id); },
      destroy() { mati = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', lihat); c.remove(); tip.remove(); nama.remove(); },
    };
  }

  /** Gambar tegak 1080x1920 untuk Story: tiga galaksi dengan bintang yang sudah menyala. Isi pentingnya di luar 250px teratas dan 340px terbawah yang tertutup tombol Instagram. */
  function poster(jalur) {
    const W = 1080; const H = 1920; const R = 214; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); if (!g) return null;
    const teks = (t, x, y, font, warna, rata = 'center') => { g.font = `${font} Figtree, system-ui, sans-serif`; g.fillStyle = warna; g.textAlign = rata; g.fillText(t, x, y); };
    g.fillStyle = '#060B0D'; g.fillRect(0, 0, W, H);
    const r = acak(7); g.fillStyle = '#fff';
    for (let i = 0; i < 620; i++) { const s = 1 + r() * 2.4; g.globalAlpha = 0.12 + r() * 0.4; g.fillRect(r() * W, r() * H, s, s); }
    g.globalAlpha = 1;
    const pelajaran = jalur.flatMap((j) => j.groups.flatMap((k) => k.lessons)); const selesai = pelajaran.filter((l) => l.done).length;
    teks('Peta bintangku', W / 2, 330, '700 92px', '#fff');
    teks(`${selesai} dari ${pelajaran.length} pelajaran selesai`, W / 2, 392, '400 40px', '#BDCBC4');
    const tempat = [[540, 668], [292, 1206], [788, 1206]];
    jalur.forEach((j, k) => {
      const [cx, cy] = tempat[k]; const titik = tata(j.groups, 41 + k * 97); const kabut = sinar(j.color, 512); const kilau = sinar(j.color, 128);
      g.globalAlpha = 0.5; g.drawImage(kabut, cx - R * 1.5, cy - R * 1.5, R * 3, R * 3);
      const a = acak(311 + k); g.fillStyle = j.color;
      for (let i = 0; i < 420; i++) { const u = Math.sqrt(a()); const s = (i % 3) * (TAU / 3) + u * 3.4 + k + (a() - 0.5) * (1.1 - u * 0.5); const b = 1.4 + a() * 2.2; g.globalAlpha = (0.2 + a() * 0.5) * (1.15 - u * 0.6); g.fillRect(cx + Math.cos(s) * u * 1.2 * R, cy + Math.sin(s) * u * 1.03 * R, b, b); }
      g.globalAlpha = 1; const pos = titik.map((p) => [cx + p.x * R, cy + p.y * R]);
      titik.forEach((p, i) => { const n = titik[i + 1]; if (!n || n.g !== p.g) return; const nyala = p.l.done && n.l.done; g.strokeStyle = nyala ? j.color : 'rgba(226,240,233,.34)'; g.lineWidth = nyala ? 3 : 1.8; g.beginPath(); g.moveTo(...pos[i]); g.lineTo(...pos[i + 1]); g.stroke(); });
      titik.forEach((p, i) => { const [x, y] = pos[i]; const s = p.l.done ? 74 : 26; g.drawImage(kilau, x - s / 2, y - s / 2, s, s); g.fillStyle = p.l.done ? '#fff' : '#9FB0A8'; g.beginPath(); g.arc(x, y, p.l.done ? 7 : 4.2, 0, TAU); g.fill(); });
      teks(j.name, cx, cy + R + 52, '600 42px', '#fff');
      teks(`${titik.filter((p) => p.l.done).length} dari ${titik.length}`, cx, cy + R + 96, '400 32px', '#A9B9B1');
    });
    teks('selaras.my.id', W / 2, 1586, '600 40px', '#C9F27B');
    return c;
  }

  /**
   * Rasi satu level atau materi sebagai SVG, dengan bintang ke-`baru` ditandai seperti sel terpilih.
   * `segar`: bintang itu baru saja menyala, jadi garis dan cahayanya dianimasikan lewat CSS.
   * `benih`: urutan level atau materinya, supaya dua rasi dengan jumlah bintang sama tidak kembar.
   */
  function rasi(lessons, baru, warna, segar, benih = 0) {
    const W = 320; const H = 190; const tepi = 30; const titik = tata([{ lessons }], 41 + lessons.length + benih * 17);
    const xs = titik.map((p) => p.x); const ys = titik.map((p) => p.y); const x0 = Math.min(...xs); const y0 = Math.min(...ys);
    const lebar = Math.max(0.01, Math.max(...xs) - x0); const tinggi = Math.max(0.01, Math.max(...ys) - y0); const k = Math.min((W - tepi * 2) / lebar, (H - tepi * 2) / tinggi, 330);
    const dx = (W - lebar * k) / 2; const dy = (H - tinggi * k) / 2;
    const pos = titik.map((p) => [+(dx + (p.x - x0) * k).toFixed(1), +(dy + (p.y - y0) * k).toFixed(1)]);
    const r = acak(19 + benih); const debu = Array.from({ length: 44 }, () => `<circle cx="${(r() * W).toFixed(1)}" cy="${(r() * H).toFixed(1)}" r="${(0.4 + r() * 0.7).toFixed(2)}" opacity="${(0.15 + r() * 0.35).toFixed(2)}"/>`).join('');
    const garis = pos.slice(1).map((b, i) => { const a = pos[i]; const on = lessons[i].done && lessons[i + 1].done; return `<path class="rs-g${on ? ' is-on' : ''}${on && (i === baru || i + 1 === baru) ? ' is-new' : ''}" pathLength="1" d="M${(i === baru ? [b, a] : [a, b]).map((p) => p.join(' ')).join('L')}"/>`; }).join('');
    const bintang = pos.map(([x, y], i) => `<g transform="translate(${x} ${y})"><g class="rs-b${lessons[i].done ? ' is-on' : ''}${i === baru ? ' is-new' : ''}"><circle class="rs-h" r="24" fill="url(#rs-sinar)"/>${i === baru ? '<circle class="rs-r" r="13"/><path class="rs-k" d="M0-24 2.4-2.4 24 0 2.4 2.4 0 24-2.4 2.4-24 0-2.4-2.4Z"/>' : ''}<circle class="rs-i" r="${lessons[i].done ? 3.6 : 2.5}"/>${i === baru ? '<path class="rs-s" d="M-13-13h26v26h-26z"/><path class="rs-t" d="M10 10h6v6h-6z"/>' : ''}</g></g>`).join('');
    return `<svg class="rs${segar ? ' is-segar' : ''}" viewBox="0 0 ${W} ${H}" style="--c:${warna}" aria-hidden="true"><defs><radialGradient id="rs-sinar"><stop offset="0" stop-color="${warna}" stop-opacity=".95"/><stop offset=".22" stop-color="${warna}" stop-opacity=".5"/><stop offset=".55" stop-color="${warna}" stop-opacity=".14"/><stop offset="1" stop-color="${warna}" stop-opacity="0"/></radialGradient></defs><g fill="#fff">${debu}</g>${garis}${bintang}</svg>`;
  }

  /** Penutup beranda jalur: semua rasi jalur itu di satu langit, tiap rasi menuju materinya. */
  function langitJalur(j, { judul, isi, tombol }) {
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const mulai = j.groups.findIndex((g) => g.lessons.some((l) => !l.done)); // rasi berisi pelajaran berikutnya
    return `<section class="lj" style="--c:${j.color}" aria-labelledby="lj-h"><div class="container">
      <div class="lj-t"><h2 id="lj-h">${judul}</h2><div><p>${isi}</p><p class="btns">${tombol}<a class="btn lj-b" href="#/peta">Buka peta bintang</a></p></div></div>
      <ul class="lj-r" data-reveal>${j.groups.map((g, i) => `<li style="--i:${i}"><a href="${g.href}">${rasi(g.lessons, i === mulai ? g.lessons.findIndex((l) => !l.done) : -1, j.color, false, i)}<b>${esc(g.title)}</b><span>${g.lessons.some((l) => l.done) ? `${g.lessons.filter((l) => l.done).length} dari ${g.lessons.length} menyala` : `${g.lessons.length} pelajaran`}</span></a></li>`).join('')}</ul>
    </div></section>`;
  }

  global.SelarasPeta = { create, poster, rasi, langitJalur };
})(window);
