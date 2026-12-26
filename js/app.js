/*
 * Aplikasi Selaras: router hash, penyimpanan progres, dan semua halaman.
 */
(function (global) {
  'use strict';

  const XL = global.XL;
  const { levels, lessons } = global.CURRICULUM;
  const CFG = global.SELARAS_CONFIG || {};
  const REF = global.REFERENCE;
  // Data contoh rumus, dataset, soal harian, dan tantangan dimuat terpisah (lihat lazyData).
  const LAZY_DATA = {
    demos: { ready: () => !!global.DEMOS, load: () => import('./data/demos.js') },
    datasets: { ready: () => !!(global.DATASETS && global.DatasetViz), load: () => Promise.all([import('./data/datasets.js'), import('./dsviz.js')]) },
    drills: { ready: () => !!global.DRILLS, load: () => import('./data/drills.js') },
    challenges: { ready: () => !!global.CHALLENGES, load: () => import('./data/challenges.js') },
    bedah: { ready: () => !!global.SelarasBedah, load: () => import('./bedah.js') },
    figures: { ready: () => !!XL.mountFigures, load: () => import('./figures.js') },
    sqlviz: { ready: () => !!global.SqlViz, load: () => import('./sqlviz.js') },
    scmviz: { ready: () => !!global.ScmViz, load: () => import('./scmviz.js') },
    // cek-stok.js memakai ScmMath dari scmviz.js.
    stok: { ready: () => !!global.SelarasStok, load: () => import('./scmviz.js').then(() => import('./cek-stok.js')) },
    kilat: { ready: () => !!global.SelarasKilat, load: () => import('./kilat.js') },
    lab: { ready: () => !!global.SelarasLab, load: () => import('./lab.js') },
    bedahQuery: { ready: () => !!global.SelarasBedahQuery, load: () => import('./bedah-query.js') },
  };
  /** Memuat data yang belum ada. null bila semuanya sudah siap. */
  function lazyData(keys) {
    const missing = keys.filter((k) => !LAZY_DATA[k].ready());
    return missing.length ? Promise.all(missing.map((k) => LAZY_DATA[k].load())) : null;
  }
  const main = document.getElementById('main');
  const SITE = 'Selaras';

  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const CHECK = '<svg class="check" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5"/></svg>';
  const ARROW = '<svg class="arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
  const LOCK = '<svg class="lock" viewBox="0 0 20 20" aria-hidden="true"><rect x="4" y="9" width="12" height="8.5" rx="2"/><path d="M6.8 9V6.6a3.2 3.2 0 0 1 6.4 0V9"/></svg>';
  const ARROW_L = '<svg class="arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8H3M7 4L3 8l4 4"/></svg>';
  /* Animasi diatur dari aplikasi (tombol di footer), bukan dari pengaturan sistem operasi. */
  const reduceMotion = () => document.documentElement.dataset.motion === 'reduce';

  /* ------------------------------------------------------------------ */
  /* Penyimpanan progres                                                 */
  /* ------------------------------------------------------------------ */

  const KEY = 'xlbelajar:v1';

  const Auth = global.Auth;

  const Gamify = global.Gamify;
  const emptyProgress = () => ({ done: {}, ex: {}, quiz: {}, steps: {}, days: {}, last: null });
  const plainObj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  /** Data dari penyimpanan atau server dianggap tidak tepercaya: bentuknya dirapikan dulu. */
  function cleanProgress(p) {
    if (!p || typeof p !== 'object') return emptyProgress();
    return {
      done: plainObj(p.done), ex: plainObj(p.ex), quiz: plainObj(p.quiz), steps: plainObj(p.steps),
      days: Gamify.cleanDays(p.days),
      last: typeof p.last === 'string' && lessons.some((l) => l.id === p.last) ? p.last : null,
      importedGuest: !!p.importedGuest,
    };
  }
  /** Gabungkan dua progres: yang sudah selesai di salah satu tetap dihitung selesai. */
  function mergeProgress(a, b) {
    const out = cleanProgress(a);
    const src = cleanProgress(b);
    for (const k of Object.keys(src.done)) out.done[k] = Math.max(out.done[k] || 0, src.done[k]);
    for (const k of Object.keys(src.ex)) if (!out.ex[k]) out.ex[k] = src.ex[k];
    for (const k of Object.keys(src.quiz)) if (out.quiz[k] === undefined) out.quiz[k] = src.quiz[k];
    for (const id of Object.keys(src.steps)) out.steps[id] = Object.assign({}, src.steps[id], out.steps[id]);
    out.days = Gamify.cleanDays(Object.assign({}, src.days, out.days));
    out.last = out.last || src.last;
    out.importedGuest = out.importedGuest || src.importedGuest;
    return out;
  }

  const store = {
    data: emptyProgress(),
    uid: null,
    key() { return this.uid ? `${KEY}:u:${this.uid}` : KEY; },
    load() {
      try {
        const raw = localStorage.getItem(this.key());
        this.data = cleanProgress(raw ? JSON.parse(raw) : null);
      } catch (e) { this.data = emptyProgress(); }
    },
    save() {
      try { localStorage.setItem(this.key(), JSON.stringify(this.data)); } catch (e) { /* abaikan */ }
      if (this.uid && Auth) Auth.queueProgress(this.data);
      scheduleAchievements();
    },
    /** Pindah ke progres milik akun (atau tamu bila uid null). */
    async switchUser(uid) {
      if (uid === this.uid) return false;
      this.uid = uid;
      this.load();
      if (!uid) return true;
      try {
        const remote = await Auth.loadProgress();
        let merged = mergeProgress(this.data, remote);
        if (!merged.importedGuest) {
          // Pertama kali masuk di peramban ini: bawa progres tamu ke akun.
          let guest = null;
          try { guest = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { guest = null; }
          merged = mergeProgress(merged, guest);
          merged.importedGuest = true;
        }
        if (this.uid !== uid) return false;
        this.data = merged;
        this.save();
      } catch (e) {
        console.warn('Selaras: progres akun belum bisa dimuat.', e.message);
      }
      return true;
    },
    isDone(id) { return !!this.data.done[id]; },
    setDone(id, v) { if (v) this.data.done[id] = Date.now(); else delete this.data.done[id]; this.save(); },
    exKey: (id, i) => `${id}:${i}`,
    solved(id, i) { return this.data.ex[this.exKey(id, i)] || null; },
    setSolved(id, i, formula) { this.data.ex[this.exKey(id, i)] = formula; this.save(); },
    quizAns(id, i) { const v = this.data.quiz[this.exKey(id, i)]; return v === undefined ? null : v; },
    setQuiz(id, i, v) { this.data.quiz[this.exKey(id, i)] = v; this.save(); },
    stepFlag(id, step) { return !!(this.data.steps[id] && this.data.steps[id][step]); },
    setStepFlag(id, step) {
      if (this.stepFlag(id, step)) return false;
      if (!this.data.steps[id]) this.data.steps[id] = {};
      this.data.steps[id][step] = Date.now();
      this.save();
      return true;
    },
    setLast(id) { this.data.last = id; this.save(); },
    /** Tandai hari ini sebagai hari belajar. true bila baru dicatat. */
    checkIn() {
      const k = Gamify.dayKey();
      if (this.data.days[k]) return false;
      this.data.days[k] = 1;
      this.data.days = Gamify.cleanDays(this.data.days);
      this.save();
      return true;
    },
    doneCount() { return lessons.filter((l) => this.isDone(l.id)).length; },
  };

  /** Catatan pribadi per pelajaran. Disimpan terpisah dari progres, hanya di peramban ini. */
  const notes = {
    key() { return store.uid ? `xlbelajar:notes:u:${store.uid}` : 'xlbelajar:notes'; },
    all() {
      try {
        const v = JSON.parse(localStorage.getItem(this.key()) || '{}');
        return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
      } catch (e) { return {}; }
    },
    get(id) { const v = this.all()[id]; return typeof v === 'string' ? v : ''; },
    set(id, text) {
      const all = this.all();
      if (text.trim()) all[id] = text.slice(0, 4000); else delete all[id];
      try { localStorage.setItem(this.key(), JSON.stringify(all)); return true; } catch (e) { return false; }
    },
    has(id) { return !!this.get(id).trim(); },
  };

  /* ---------- XP ---------- */

  const Points = global.Points;

  /** Semua item yang sudah selesai menurut progres, dalam format kunci XP. */
  function doneKeys() {
    const keys = Object.keys(store.data.ex).filter((k) => store.data.ex[k]).map((k) => 'ex:' + k);
    for (const l of lessons) {
      (l.quiz || []).forEach((q, i) => { if (store.quizAns(l.id, i) === q.answer) keys.push(`q:${l.id}:${i}`); });
      // Materi yang sudah dibaca sampai habis dan pelajaran yang tuntas sebelum XP-nya ada.
      if (store.stepFlag(l.id, 'materi')) {
        const n = splitBody(l.body).length;
        for (let i = 0; i < n; i++) keys.push(`sub:${l.id}:${i}`);
      }
      if (stepsOf(l).every((s) => stepDone(l, s))) keys.push(`done:${l.id}`);
    }
    return [...keys, ...tracks.doneKeys()];
  }

  function syncPoints() {
    const u = Auth.user();
    return Points.switchUser(u ? u.id : null, !Auth.isLocalMode(), doneKeys()).then(() => tracks.settle());
  }

  const myLevel = () => Gamify.levelFor(Points.total());

  function updateNavXP(bump) {
    const el = document.getElementById('nav-xp');
    if (!el) return;
    const n = el.querySelector('.nav-xp-n');
    const to = Points.balance();
    const from = Number(n.textContent) || 0;
    const lv = myLevel();
    el.classList.toggle('is-baru', !Auth.user() && lv.xp <= 30); // 30 = bonus sambutan
    const lvEl = document.getElementById('nav-lv');
    if (lvEl) {
      if (lvEl.textContent !== `Lv ${lv.n}` && lvEl.textContent !== '' && bump) {
        lvEl.classList.remove('is-up'); void lvEl.offsetWidth; lvEl.classList.add('is-up');
      }
      lvEl.textContent = `Lv ${lv.n}`;
    }
    const ringEl = document.getElementById('nav-ring');
    if (ringEl) ringEl.style.setProperty('--p', lv.pct);
    el.setAttribute('aria-label', `Dashboard. Level ${lv.n}, ${lv.name}, ${lv.isMax ? 'level maksimal' : `${lv.pct}% menuju level ${lv.n + 1}`}. Saldo ${to} XP`);
    countTo(n, from, to);
    if (bump) { el.classList.remove('is-bump'); void el.offsetWidth; el.classList.add('is-bump'); }
  }

  /** Angka berjalan dari `from` ke `to` (langsung jika pengguna memilih gerak minimal). */
  function countTo(node, from, to, ms = 600) {
    if (node._raf) cancelAnimationFrame(node._raf);
    if (from === to || reduceMotion() || !Number.isFinite(from)) { node.textContent = to; return; }
    const t0 = performance.now();
    node.textContent = from;
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / ms);
      const e = 1 - Math.pow(1 - p, 3);
      node.firstChild.data = Math.round(from + (to - from) * e);
      if (p < 1) node._raf = requestAnimationFrame(tick);
    };
    node._raf = requestAnimationFrame(tick);
  }

  const bunyi = (nama) => { if (global.SelarasSuara) global.SelarasSuara.main(nama); };

  /** Percikan kecil saat latihan atau kuis dijawab benar. */
  function burst(host, nama = 'benar') {
    if (global.SelarasEfek) global.SelarasEfek.pesta(host);
    bunyi(nama);
  }

  function xpToast(amount, label) {
    document.querySelectorAll('.xp-toast').forEach((t) => t.remove());
    const t = document.createElement('div');
    t.className = 'xp-toast';
    t.setAttribute('role', 'status');
    t.innerHTML = `<span class="xp-gem" aria-hidden="true"></span>+${amount} XP <small>${esc(label)}</small>`;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2700);
  }

  /** Notifikasi kecil di pojok (pencapaian, check-in, naik level). Ditumpuk dari bawah. */
  function notify(html, kind) {
    let stack = document.querySelector('.toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'toast-stack';
      stack.setAttribute('role', 'status');
      stack.setAttribute('aria-live', 'polite');
      document.body.appendChild(stack);
    }
    const t = document.createElement('div');
    t.className = `toast toast--${kind || 'info'}`;
    t.innerHTML = html;
    stack.appendChild(t);
    while (stack.children.length > 3) stack.firstElementChild.remove();
    setTimeout(() => { t.classList.add('is-out'); setTimeout(() => t.remove(), 400); }, 4200);
  }

  const kabarLevel = (lv) => notify(`${badgeIcon('star')}<div><strong>Naik ke level ${lv.n}</strong><span>${esc(lv.name)}${lv.isMax ? ' · level maksimal!' : ''}</span></div>`, 'level');

  /**
   * Perayaan layar penuh, hanya saat pangkat berganti (tiap 10 level) atau level maksimal.
   * Kenaikan level biasa cukup notifikasi kecil supaya belajar tidak sering terpotong.
   */
  function rayakanPangkat(lv) {
    if (document.querySelector('dialog[open]')) { kabarLevel(lv); return; }
    const nama = Gamify.TIERS[lv.tier - 1].name;
    const dlg = document.createElement('dialog');
    dlg.className = 'np';
    dlg.setAttribute('aria-labelledby', 'np-h');
    dlg.innerHTML = `<form method="dialog" class="np-i">
        <div class="np-v" aria-hidden="true">${global.Mascot ? global.Mascot.svg('cheer') : ''}<span class="np-hex">${lv.n}</span></div>
        <h2 id="np-h"><span>${lv.isMax ? 'Level maksimal' : 'Pangkat baru'}</span> ${esc(nama)}</h2>
        <p>Kamu sampai di level ${lv.n} dari ${Gamify.MAX_LEVEL} dengan ${lv.xp.toLocaleString('id-ID')} XP.</p>
        <ol class="np-t" aria-hidden="true">${Gamify.TIERS.map((T, i) => `<li class="${T.tier <= lv.tier ? 'is-on' : ''}" style="--i:${i}"></li>`).join('')}</ol>
        <p class="np-n">${lv.isMax ? 'Semua pangkat sudah kamu lewati.' : `Pangkat ke-${lv.tier} dari ${Gamify.TIERS.length}. Berikutnya ${esc(Gamify.TIERS[lv.tier].name)} di level ${Gamify.TIERS[lv.tier].from}.`}</p>
        <button class="btn btn-lime btn-lg">Lanjut belajar</button>
      </form>`;
    document.body.appendChild(dlg);
    dlg.addEventListener('close', () => dlg.remove(), { once: true });
    dlg.showModal();
    setTimeout(() => { if (dlg.open) burst(dlg.querySelector('.np-hex'), 'selesai'); }, 420);
  }

  const XP_LABEL = { ex: 'latihan selesai', q: 'soal kuis benar', sub: 'sub-materi selesai dibaca', done: 'pelajaran tuntas' };
  let lastLevel = null;
  Points.on((st, ev) => {
    updateNavXP(ev.type === 'award' || ev.type === 'spend');
    if (ev.type === 'award' && ev.amount) xpToast(ev.amount, XP_LABEL[ev.key.split(':')[0]] || 'XP baru');
    const lv = myLevel();
    if (ev.type === 'award' && lastLevel !== null && lv.n > lastLevel) {
      const pangkatBaru = lv.tier > Gamify.LEVELS[lastLevel - 1].tier;
      if (pangkatBaru || lv.isMax) setTimeout(() => rayakanPangkat(lv), 1100);
      else kabarLevel(lv);
    }
    lastLevel = lv.n;
    scheduleAchievements();
  });

  /* ---------- Pencapaian & check-in ---------- */

  const BADGE_PATHS = {
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5v1.5A3 3 0 0 0 8 10.4M16 6h3v1.5a3 3 0 0 1-3 2.9M12 13v3.5M8.5 20h7M10 16.5h4"/>',
    flame: '<path d="M12 21c-3.6 0-6-2.4-6-5.6 0-3.5 3-5.4 3.6-9.4 2.7 1.6 4.2 4 4.4 6.4.9-.7 1.5-1.8 1.6-3.1 1.7 1.6 2.4 3.6 2.4 5.8C18 18.6 15.6 21 12 21z"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6.3 6.3l2.5 2.5M15.2 15.2l2.5 2.5M6.3 17.7l2.5-2.5M15.2 8.8l2.5-2.5"/>',
    star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
    shield: '<path d="M12 3l7 3v5.5c0 4.4-3 8-7 9.5-4-1.5-7-5.1-7-9.5V6l7-3z"/><path d="M8.8 12.2l2.2 2.2 4.3-4.6"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15zM4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5A2.5 2.5 0 0 1 4 20.5z"/>',
  };
  const badgeIcon = (k) => `<svg class="badge-ico" viewBox="0 0 24 24" aria-hidden="true">${BADGE_PATHS[k] || BADGE_PATHS.star}</svg>`;

  function achievementList() {
    return Gamify.evaluate({
      lessons,
      isDone: (id) => store.isDone(id),
      solved: (id, i) => store.solved(id, i),
      quizAns: (id, i) => store.quizAns(id, i),
      keyOpened: (k) => Points.unlocked(k, 'solution'),
      days: store.data.days,
      xpTotal: Points.total(),
      tracks: Object.fromEntries(tracks.ids.map((id) => [id, tracks.stats(id)])),
    });
  }

  const seenKey = () => `xlbelajar:ach-seen:${store.uid || 'tamu'}`;
  let achTimer = null;
  let achReady = false; // pengecekan pertama setelah boot/ganti akun tidak memunculkan notifikasi
  function scheduleAchievements() {
    if (!achReady) return;
    clearTimeout(achTimer);
    achTimer = setTimeout(checkAchievements, 500);
  }
  function checkAchievements() {
    let seen;
    try { seen = JSON.parse(localStorage.getItem(seenKey()) || 'null'); } catch (e) { seen = null; }
    const first = !Array.isArray(seen);
    const set = new Set(first ? [] : seen);
    const fresh = achievementList().filter((a) => a.done && !set.has(a.id));
    if (!fresh.length && !first) return;
    fresh.forEach((a) => set.add(a.id));
    try { localStorage.setItem(seenKey(), JSON.stringify([...set])); } catch (e) { /* abaikan */ }
    if (first || !achReady) return;
    fresh.slice(0, 3).forEach((a, i) => setTimeout(() => {
      notify(`<span class="toast-badge${global.Mascot ? ' has-medal' : ''}">${medalHTML(a)}</span><div><strong>Pencapaian terbuka</strong><span>${esc(a.title)}</span></div>`, 'ach');
    }, i * 450));
  }

  /** Dipanggil saat pengguna benar-benar belajar (membuka pelajaran, latihan, atau tantangan). */
  function markStudyDay() {
    if (!store.checkIn()) return;
    const st = Gamify.streakInfo(store.data.days);
    // Hari pertama tidak diberi tahu: pesannya menutupi judul saat pengguna baru sedang mengenali halaman.
    if (Object.keys(store.data.days).length > 1) notify(`<span class="toast-badge">${badgeIcon('flame')}</span><div><strong>Check-in hari ini tercatat</strong><span>${st.current > 1 ? `Beruntun ${st.current} hari. Pertahankan!` : 'Hari pertama beruntun. Sampai besok!'}</span></div>`, 'streak');
  }

  const DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const DAY_FULL = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  /** Tujuh hari terakhir dengan tanda centang. */
  function weekStripHTML() {
    const today = Gamify.dayKey();
    const days = store.data.days;
    const cells = [];
    for (let i = 6; i >= 0; i--) {
      const k = Gamify.addDays(today, -i);
      const d = new Date(k + 'T00:00:00');
      const on = !!days[k];
      cells.push(`<li class="wk-day${on ? ' is-on' : ''}${k === today ? ' is-today' : ''}"><span class="wk-name">${k === today ? 'Hari ini' : DAY_NAMES[d.getDay()]}</span><span class="wk-dot" aria-hidden="true">${on ? CHECK : ''}</span><span class="visually-hidden">${on ? 'belajar' : 'tidak belajar'}</span></li>`);
    }
    return `<ol class="wk-strip" aria-label="Tujuh hari terakhir">${cells.join('')}</ol>`;
  }

  /** Kalender bulan berjalan dengan hari belajar dicentang. */
  function monthCalendarHTML() {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const today = Gamify.dayKey();
    const first = new Date(y, m, 1).getDay();
    const count = new Date(y, m + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < first; i++) cells.push('<li class="cal-pad" aria-hidden="true"></li>');
    for (let d = 1; d <= count; d++) {
      const k = Gamify.dayKey(new Date(y, m, d));
      const on = !!store.data.days[k];
      const future = k > today;
      cells.push(`<li class="cal-day${on ? ' is-on' : ''}${k === today ? ' is-today' : ''}${future ? ' is-future' : ''}" title="${d} ${MONTHS[m]}${on ? ': belajar' : ''}"><span>${d}</span>${on ? CHECK : ''}</li>`);
    }
    return `<div class="cal"><p class="cal-title">${MONTHS[m]} ${y}</p>
      <ol class="cal-head" aria-hidden="true">${DAY_NAMES.map((n) => `<li>${n}</li>`).join('')}</ol>
      <ol class="cal-grid" aria-label="Hari belajar bulan ${MONTHS[m]}">${cells.join('')}</ol></div>`;
  }

  function streakCardHTML(full) {
    const st = Gamify.streakInfo(store.data.days);
    return `<section class="gm-card gm-streak" aria-labelledby="gm-streak-h">
      <div class="gm-head"><h2 id="gm-streak-h">Belajar harian</h2><span class="gm-flame${st.current ? ' is-on' : ''}">${badgeIcon('flame')}<b>${st.current}</b> hari</span></div>
      <p class="gm-sub">${st.today ? 'Hari ini sudah tercatat. Kembali besok supaya beruntunnya berlanjut.' : st.current ? `Buka satu pelajaran hari ini supaya beruntun ${st.current} hari tidak putus.` : 'Buka pelajaran, latihan, atau tantangan untuk mencatat hari belajar pertamamu.'}</p>
      ${weekStripHTML()}
      ${full ? monthCalendarHTML() : ''}
      <dl class="gm-stats"><div><dt>Beruntun</dt><dd>${st.current}</dd></div><div><dt>Terpanjang</dt><dd>${st.best}</dd></div><div><dt>Total hari</dt><dd>${st.total}</dd></div></dl>
    </section>`;
  }

  /** footer: HTML tambahan di bawah teks XP (mis. tautan di halaman Akun). */
  function levelCardHTML(footer = '') {
    const lv = myLevel();
    return `<section class="gm-card gm-level" aria-labelledby="gm-level-h">
      <div class="gm-lv-badge" aria-hidden="true"><span>${lv.n}</span></div>
      <div class="gm-lv-body">
        <p class="gm-kicker">Level ${lv.n} dari ${Gamify.MAX_LEVEL}</p>
        <h2 id="gm-level-h">${esc(lv.name)}</h2>
        <div class="gm-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${lv.pct}" aria-label="Kemajuan ke level berikutnya"><i style="width:${lv.pct}%"></i></div>
        <p class="gm-sub">${lv.isMax ? `Level maksimal tercapai dengan ${lv.xp.toLocaleString('id-ID')} XP.` : `${lv.xp.toLocaleString('id-ID')} XP total · ${lv.toNext.toLocaleString('id-ID')} XP lagi ke <strong>${esc(lv.next.name)}</strong>`}</p>
        ${footer}
      </div>
    </section>`;
  }

  const BADGE_GROUPS = [
    ['excel', 'Selaras Excel', 'Dibawakan Sela'],
    ['sql', 'Selaras SQL', 'Dibawakan Seqi'],
    ['scm', 'Selaras Supply Chain', 'Dibawakan Kardi'],
    ['', 'Kebiasaan dan level', 'Dari semua produk, satu XP'],
  ];
  /** Badge dibagi per produk, yang sudah terbuka di depan. render(a) menghasilkan satu <li>. */
  function badgeGroups(list, gridCls, render) {
    return BADGE_GROUPS.map(([prod, name, sub]) => {
      const xs = list.filter((a) => (a.prod || '') === prod);
      if (!xs.length) return '';
      return `<div class="bd-group" data-prod="${prod || 'all'}">
        <p class="bd-gh"><strong>${name}</strong><span>${sub}</span><span class="bd-gn">${xs.filter((a) => a.done).length}/${xs.length}</span></p>
        <ul class="${gridCls}">${[...xs.filter((a) => a.done), ...xs.filter((a) => !a.done)].map(render).join('')}</ul>
      </div>`;
    }).join('');
  }
  const badgeCollection = (list) => badgeGroups(list, 'bd-grid', (a) => `<li class="bd${a.done ? ' is-done' : ''}">
      <span class="bd-medal">${medalHTML(a)}${a.done ? '' : `<span class="bd-lock" aria-hidden="true">${LOCK}</span>`}</span>
      <p class="bd-t">${esc(a.title)}<span class="visually-hidden">${a.done ? ' (terbuka)' : ' (belum terbuka)'}</span></p>
      <p class="bd-d">${esc(a.desc)}</p>
      ${a.done ? '<p class="bd-ok">Terbuka</p>' : `<div class="ach-prog" aria-label="Kemajuan ${a.cur} dari ${a.goal}"><i style="width:${pctOf([a.cur, a.goal])}%"></i></div><p class="ach-num">${a.cur}/${a.goal}</p>`}
    </li>`);

  function achievementsHTML() {
    const list = achievementList();
    const got = list.filter((a) => a.done).length;
    return `<div class="ach-head"><p class="ach-count"><strong>${got}</strong> dari ${list.length} pencapaian terbuka</p></div>
      ${badgeGroups(list, 'ach-grid', (a) => `<li class="ach${a.done ? ' is-done' : ''}">
        <span class="ach-badge ach-badge--${a.icon}${global.Mascot ? ' has-medal' : ''}">${medalHTML(a)}</span>
        <div class="ach-body"><p class="ach-title">${esc(a.title)}${a.done ? '<span class="visually-hidden"> (terbuka)</span>' : ''}</p><p class="ach-desc">${esc(a.desc)}</p>
        ${a.done ? '' : `<div class="ach-prog" aria-label="Kemajuan ${a.cur} dari ${a.goal}"><i style="width:${Math.round((a.cur / a.goal) * 100)}%"></i></div><p class="ach-num">${a.cur}/${a.goal}</p>`}</div>
      </li>`)}`;
  }

  function updateNavProgress() {
    const el = document.getElementById('nav-progress');
    if (!el) return;
    const n = store.doneCount();
    el.innerHTML = `<span class="np-ring" style="--p:${Math.round((n / lessons.length) * 100)}" aria-hidden="true"></span><span><strong>${n}</strong>/${lessons.length}<span class="np-label"> selesai</span></span>`;
    el.title = `${n} dari ${lessons.length} pelajaran selesai`;
  }

  /* ------------------------------------------------------------------ */
  /* Tahapan pelajaran                                                   */
  /* ------------------------------------------------------------------ */

  const STEP_INFO = {
    materi: { name: 'Materi', title: 'Materi' },
    latihan: { name: 'Latihan', title: 'Latihan' },
    kuis: { name: 'Kuis', title: 'Kuis' },
  };

  function stepsOf(lesson) {
    const s = ['materi'];
    if (lesson.exercises.length) s.push('latihan');
    if (lesson.quiz.length) s.push('kuis');
    return s;
  }

  function stepDone(lesson, step) {
    if (step === 'latihan') return lesson.exercises.every((_, i) => !!store.solved(lesson.id, i));
    if (step === 'kuis') return lesson.quiz.every((q, i) => store.quizAns(lesson.id, i) === q.answer);
    return store.stepFlag(lesson.id, step);
  }

  /* ------------------------------------------------------------------ */
  /* Utilitas tampilan                                                   */
  /* ------------------------------------------------------------------ */

  const byLevel = (lv) => lessons.filter((l) => l.level === lv);
  const levelOf = (id) => levels.find((l) => l.id === id);
  /** Pelajaran terbuka jika levelnya terbuka, atau ditandai free sebagai contoh gratis. */
  const lessonOpen = (l) => !Auth || !!l.free || Auth.canAccessLevel(l.level);
  const pad = (n) => String(n).padStart(2, '0');

  /** Pelajaran yang menjadi syarat sertifikat; harus sama dengan cert_lessons di SQL. */
  const certLessons = (lv) => byLevel(lv).filter((l) => !l.intro);

  function levelProgress(lv, list = byLevel(lv)) {
    const done = list.filter((l) => store.isDone(l.id)).length;
    return { done, total: list.length, pct: list.length ? Math.round((done / list.length) * 100) : 0 };
  }

  function nextLesson() {
    if (store.data.last) {
      const last = lessons.find((l) => l.id === store.data.last);
      // Pengguna baru yang sekadar mengintip pelajaran lanjutan tetap diarahkan ke pelajaran pertama.
      const intip = last && !store.doneCount() && last.level !== levels[0].id && !stepsOf(last).some((s) => stepDone(last, s));
      if (last && !intip && !store.isDone(last.id)) return { lesson: last, resume: true };
    }
    // Yang sudah menamatkan pelajaran lain tidak perlu disuruh kembali ke pengantar.
    const first = lessons.find((l) => !store.isDone(l.id) && !(l.intro && store.doneCount()));
    return first ? { lesson: first, resume: false } : null;
  }

  /** Titik kecil per tahapan: materi, latihan, kuis. */
  function stepDots(lesson) {
    const done = store.isDone(lesson.id);
    return `<span class="step-dots" aria-hidden="true">${stepsOf(lesson).map((s) => `<i class="${done || stepDone(lesson, s) ? 'on' : ''}" title="${STEP_INFO[s].name}"></i>`).join('')}</span>`;
  }

  /** Membuat SheetModel dari data latihan. minRows/minCols menambah sel kosong di tepi seperti lembar Excel. */
  function buildModel(data, size, minRows = 0, minCols = 0) {
    const width = data.reduce((m, r) => Math.max(m, r.length), 0);
    const rows = size ? size[0] : Math.max(data.length + 2, 6);
    const cols = size ? size[1] : Math.max(width + 1, 4);
    return new XL.SheetModel(Math.max(rows, minRows), Math.max(cols, minCols)).load(data);
  }

  /* Fungsi yang dijalankan saat pindah halaman (hentikan timer, dsb.). */
  let teardown = [];
  const onLeave = (fn) => teardown.push(fn);
  function runTeardown() {
    teardown.forEach((fn) => { try { fn(); } catch (e) { /* abaikan */ } });
    teardown = [];
  }

  /** Muncul halus saat elemen masuk layar. */
  function observeReveal(root) {
    const els = [...root.querySelectorAll('[data-reveal]')];
    if (!('IntersectionObserver' in global) || reduceMotion()) { els.forEach((el) => el.classList.add('is-in')); return; }
    // threshold 0: elemen yang sangat tinggi (mis. daftar referensi di HP) tidak pernah
    // terlihat 8% sekaligus, sehingga dulu tetap transparan sampai digulir jauh.
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
    els.forEach((el) => io.observe(el));
    onLeave(() => io.disconnect());
  }

  /* ------------------------------------------------------------------ */
  /* Demo rumus berputar di beranda                                      */
  /* ------------------------------------------------------------------ */

  const H = (v) => ({ v, s: 'h' });
  const RP = (v) => ({ v, f: '#,##0' });
  const DEMO_ROWS = [
    ['Kopi Arabika', 'Bandung', 12, RP(85000)],
    ['Teh Melati', 'Solo', 20, RP(45000)],
    ['Cokelat', 'Bandung', 15, RP(60000)],
    ['Gula Aren', 'Solo', 9, RP(30000)],
  ];
  const HERO_DEMOS = [
    { tab: 'Kali', label: 'Total per baris', head: 'Total', cell: 'E2', formula: '=C2*D2', fmt: '#,##0' },
    { tab: 'SUMIF', label: 'Unit terjual di Bandung', head: 'Bandung', cell: 'E2', formula: '=SUMIF(B2:B5,"Bandung",C2:C5)' },
    { tab: 'XLOOKUP', label: 'Cari harga Teh Melati', head: 'Harga teh', cell: 'E2', formula: '=XLOOKUP("Teh Melati",A2:A5,D2:D5)', fmt: '#,##0' },
    { tab: 'IF', label: 'Beri label otomatis', head: 'Status', cell: 'E2', formula: '=IF(C2>=15,"Laris","Biasa")' },
  ].map((d) => ({ ...d, data: [[H('Produk'), H('Kota'), H('Unit'), H('Harga'), H(d.head)], ...DEMO_ROWS] }));

  function demoGridHTML(sl) {
    const g = XL.computeFormulaDemo(sl);
    const colHead = Array.from({ length: g.cols }, (_, c) => `<th scope="col">${XL.indexToCol(c)}</th>`).join('');
    const body = g.cells.map((row, r) => `<tr><th scope="row">${r + 1}</th>${row.map((cell) => {
      const cls = [cell.num ? 'n' : '', cell.head ? 'h' : '', cell.out ? 'out' : '', cell.ref >= 0 ? `in-ref ref-${cell.ref % 5}` : ''].filter(Boolean).join(' ');
      return `<td class="${cls}">${cell.out ? `<span class="out-v">${esc(cell.text)}</span>` : esc(cell.text)}</td>`;
    }).join('')}</tr>`).join('');
    return `<table class="demo-grid"><thead><tr><th></th>${colHead}</tr></thead><tbody>${body}</tbody></table>`;
  }

  function startHeroDemo(root) {
    const label = root.querySelector('[data-demo-label]');
    const nameBox = root.querySelector('.demo-name');
    const typed = root.querySelector('.typed');
    const gridWrap = root.querySelector('.demo-grid-wrap');
    const tabs = [...root.querySelectorAll('[data-demo]')];
    let idx = 0;
    let timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const clear = () => { timers.forEach(clearTimeout); timers = []; };

    function play(i, auto) {
      clear();
      idx = i;
      const d = HERO_DEMOS[i];
      tabs.forEach((t, j) => t.setAttribute('aria-pressed', j === i ? 'true' : 'false'));
      label.textContent = d.label;
      nameBox.textContent = d.cell;
      gridWrap.innerHTML = demoGridHTML(d);
      root.classList.remove('refs-on', 'result-on');
      const outs = [...root.querySelectorAll('td.out')];
      if (reduceMotion()) {
        typed.innerHTML = XL.formulaHTML(d.formula);
        root.classList.add('refs-on', 'result-on');
        return;
      }
      typed.textContent = '';
      const step = Math.max(30, Math.min(70, 1500 / d.formula.length));
      for (let k = 1; k <= d.formula.length; k++) later(() => { typed.textContent = d.formula.slice(0, k); }, 400 + k * step);
      const done = 400 + d.formula.length * step;
      later(() => { typed.innerHTML = XL.formulaHTML(d.formula); root.classList.add('refs-on'); }, done + 120);
      later(() => { root.classList.add('result-on'); outs.forEach((o, k) => o.style.setProperty('--d', `${k * 90}ms`)); }, done + 800);
      if (auto) later(() => play((idx + 1) % HERO_DEMOS.length, true), done + 4200);
    }
    root.addEventListener('click', (e) => {
      const t = e.target.closest('[data-demo]');
      if (t) play(Number(t.dataset.demo), false);
    });
    play(0, true);
    onLeave(clear);
  }

  /* ------------------------------------------------------------------ */
  /* Halaman: Beranda                                                    */
  /* ------------------------------------------------------------------ */

  /* ---------- Beranda utama: semua produk Selaras ---------- */
  function viewPortal() {
    const { scm, produk } = global.SELARAS_CONFIG;
    const n = scm ? 'tiga' : 'dua';
    const L = myLevel();
    const st = Gamify.streakInfo(store.data.days);
    const ex = { done: store.doneCount(), total: lessons.length };
    const nx = nextLesson();
    ex.href = nx ? `#/pelajaran/${nx.lesson.id}` : '#/tantangan';
    ex.started = ex.done > 0;
    const T = global.SELARAS_TRACKS;
    const ringkas = {
      pemula: 'Apa itu Excel, mengisi data, rumus dasar, format angka, sampai filter dan tabel.',
      menengah: 'IF, SUMIF, XLOOKUP, tanggal, PivotTable, dan grafik untuk rekap kantor.',
      mahir: 'INDEX-MATCH, FILTER, Pareto, tren, dan Power Query untuk laporan otomatis.',
      'sql-101': 'Memilih kolom, mengurutkan, dan menyaring baris.',
      'sql-ringkas': 'Total dan rata-rata per kelompok dengan GROUP BY.',
      'sql-join': 'Menyambung data pelanggan, pesanan, dan produk.',
      'sql-case': 'Memberi label otomatis, seperti IF di Excel.',
      'sql-subquery': 'Memecah pertanyaan rumit jadi langkah kecil.',
      'sql-tanggal': 'Menyaring periode dan meringkas per bulan.',
      'sql-teks': 'Menyeragamkan tulisan dan mengisi yang kosong.',
      'sql-window': 'Peringkat, total berjalan, dan banding antarbaris.',
      'sql-bisnis': 'Laporan omzet dan mengenali pelanggan setia.',
      'scm-dasar': 'Alur barang dari pemasok sampai pembeli.',
      'scm-persediaan': 'Berapa yang dipesan, kapan, dan stok cadangannya.',
      'scm-gudang': 'Menerima, menata, mengambil, dan mencocokkan barang.',
      'scm-pembelian': 'Menghitung biaya sebenarnya dan menilai pemasok.',
      'scm-kinerja': 'Meramal penjualan dan membaca angka kinerja.',
      'scm-perencanaan': 'Kebutuhan bahan dan tahap yang menghambat.',
      'scm-distribusi': 'Memilih kendaraan, mengisi truk, dan menekan ongkos.',
    };
    const materi = (id) => T[id].courses.map((c) => [`#/${id}/belajar/${c.id}`, c.title, `${c.chapters.flatMap((h) => h.lessons).length} pelajaran`, ringkas[c.id]]);
    // Soal, dataset, dan kamus dimuat belakangan, jadi jumlahnya ditulis di sini dan dijaga tests/drills.test.js.
    const prods = [
      { id: 'excel', home: '#/excel', name: 'Selaras Excel', desc: 'Dari sel pertama sampai laporan otomatis.', s: ex,
        materi: levels.map((lv) => [`#/belajar/${lv.id}`, lv.name, `${byLevel(lv.id).length} pelajaran`, ringkas[lv.id]]),
        alat: [['#/lab', 'Lab Data', '10 dataset', 'Data berubah jadi grafik, lengkap dengan rumusnya.'], ['#/latihan', 'Latihan per fungsi', '91 soal', 'Soal pendek untuk melatih satu rumus.'], ['#/latihan-harian', 'Latihan harian', '1 soal', 'Satu soal baru setiap hari.'], ['#/kilat/excel', 'Kilat', '60 detik', 'Tebak hasil rumus sebanyak mungkin dalam satu menit.'], ['#/tantangan', 'Tantangan', '100 soal', 'Kasus kantor yang menggabungkan beberapa rumus.'], ['#/dataset', 'Dataset CSV', '10 bidang', 'Data untuk diunduh dan diolah sendiri.'], ['#/bedah-rumus', 'Bedah Rumus', 'Tanpa akun', 'Tempel rumus apa saja, dijelaskan per langkah.'], ['#/referensi', 'Kamus fungsi', '116 fungsi', 'Arti, cara tulis, dan contoh tiap fungsi.'], ['#/sertifikat', 'Ujian dan sertifikat', '3 level', 'Ujian akhir untuk tiap level yang tamat.']] },
      { id: 'sql', home: '#/sql', name: 'Selaras SQL', desc: 'Mengambil dan meringkas data dari database.', s: tracks.summary('sql'),
        materi: materi('sql'),
        alat: [['#/lab', 'Lab Data', '10 dataset', 'Data berubah jadi grafik, lengkap dengan query-nya.'], ['#/sql/latihan', 'Ruang query', `${T.sql.examples.length} contoh`, 'Menulis query bebas di database contoh.'], ['#/sql/tantangan', 'Tantangan', `${T.sql.challenges.length} soal`, 'Pertanyaan bisnis yang dijawab dengan query.'], ['#/kilat/sql', 'Kilat', '60 detik', 'Tebak hasil query sebanyak mungkin dalam satu menit.'], ['#/sql/belajar', 'Proyek', `${T.sql.projects.length} kasus`, 'Kasus utuh dari data mentah sampai laporan.']] },
      { id: 'scm', home: '#/scm', name: 'Selaras Supply Chain', desc: 'Mengatur stok, gudang, dan pengiriman.', s: tracks.summary('scm'),
        materi: materi('scm'),
        alat: [['#/lab/stok-gudang', 'Lab Data', '10 dataset', 'Lihat isi gudang dan pesanan sebagai grafik.'], ['#/scm/latihan', 'Kalkulator', '6 alat', 'Hitung stok, ramalan, dan muatan dengan angkamu.'], ['#/scm/tantangan', 'Tantangan', `${T.scm.challenges.length} soal`, 'Soal hitungan dan keputusan dari kasus toko.'], ['#/kilat/scm', 'Kilat', '60 detik', 'Hitungan stok, truk, dan produksi dalam satu menit.'], ['#/scm/belajar', 'Proyek', `${T.scm.projects.length} kasus`, 'Kasus utuh, dari angka sampai keputusan.']] },
    ].filter((p) => scm || p.id !== 'scm');
    const totalLessons = prods.reduce((a, p) => a + p.s.total, 0);
    const doneAll = prods.reduce((a, p) => a + p.s.done, 0);
    // Produk yang terakhir dibuka (menu header mengingatnya); kalau belum ada, mulai dari Excel.
    const last = prods.find((p) => p.s.started) || prods[0];
    const who = { excel: 'sela', sql: 'seqi', scm: 'kardi' };
    const pic = (id) => (global.Mascot ? global.Mascot.svg(id === 'scm' ? 'point' : 'wave', { who: who[id] }) : '');
    // Gambar poster tiap jalur, disusun dari sel lembar kerja: '#' menyala, '+' setengah menyala.
    const seni = (id) => ({
      excel: ['.............', '...........#.', '.........#.#.', '.......#.#.#.', '.....#.#.#.#.', '...#.#.#.#.#.', '.#.#.#.#.#.#.'],
      sql: ['.#####.......', '.+++++.......', '.+++++.#####.', '.#####.+++++.', '.......+++++.', '.......#####.', '.............'],
      scm: ['.#...........', '.##...#......', '.###..##...#.', '.####.###..##', '.####.####.##', '+++++++++++++', '.............'],
    }[id]).map((baris, y) => [...baris].map((c, x) => (c === '.' ? '<i></i>' : `<i class="${c === '#' ? 'on' : 'on2'}" style="--d:${x * 45 + (6 - y) * 40}ms"></i>`)).join('')).join('');
    const baru = !doneAll && L.xp <= 30; // 30 = bonus sambutan
    const mulai = [
      ['excel', `#/pelajaran/${lessons[0].id}`, 'Belum pernah pakai Excel', 'Mulai dari apa itu Excel, apa itu data, dan rumus pertamamu.', 'Level Pemula gratis'],
      ['excel', '#/pelajaran/rumus-dasar', 'Bisa mengetik di Excel, belum bisa rumus', 'Langsung ke cara menulis rumus dan fungsi yang sering dipakai.', 'Level Pemula gratis'],
      ['sql', prods.find((p) => p.id === 'sql').s.href, 'Mau mengambil data dari database', 'SQL adalah bahasa untuk meminta data. Dimulai dari perintah paling pendek.', 'Materi pertama gratis'],
      ...(scm ? [['scm', prods.find((p) => p.id === 'scm').s.href, 'Mengurus stok, gudang, atau pembelian', 'Supply Chain membahas cara barang dibeli, disimpan, dan dikirim.', 'Materi pertama gratis']] : []),
    ];
    main.innerHTML = `
      <section class="hx" aria-labelledby="hx-h">
        <div class="container hx-in">
          <div class="hx-t">
            <h1 class="hx-title po-title" id="hx-h" tabindex="-1">Belajar ${produk} <em>dari nol.</em></h1>
            <p class="hx-lede">Penjelasannya memakai bahasa sehari-hari. Baca sebentar, langsung coba di browser, dan jawabanmu diperiksa saat itu juga.</p>
            <p class="po-cta"><a class="btn btn-primary btn-lg" href="${last.s.href}">${last.s.started ? `Lanjutkan ${esc(last.name.replace('Selaras ', ''))}` : 'Mulai dari nol, gratis'} ${ARROW}</a><button type="button" class="btn btn-ghost btn-lg" data-go="#isi-h">Lihat semua isinya</button></p>
            <p class="po-count">${totalLessons} pelajaran singkat, bisa dibuka di laptop maupun HP.</p>
            <button type="button" class="hx-motion" data-motion-on>Animasi sedang mati. <b>Nyalakan</b></button>
          </div>
          <div class="hx-stage" aria-hidden="true"></div>
          ${global.SelarasHero.html({ pic, scm })}
        </div>
        <div class="hx-l" aria-hidden="true"></div>
      </section>

      <div class="container po">
        ${baru ? `<section class="mu" aria-labelledby="mu-h">
          <h2 class="h2" id="mu-h">Baru pertama ke sini? <em>Pilih yang cocok.</em></h2>
          <ul>${mulai.map(([who, href, t, d, k]) => `<li><a href="${href}"><span class="mu-m" aria-hidden="true">${pic(who)}</span><span class="mu-t"><strong>${t}</strong><span>${d}</span><small>${k}</small></span>${ARROW}</a></li>`).join('')}</ul>
        </section>` : `<section class="po-me" aria-label="Progres akun">
          <div class="po-lv"><span class="po-badge">${L.n}</span><p><small>Level ${L.n}</small><strong>${esc(L.name)}</strong></p></div>
          <p><small>Total XP</small><strong>${L.xp.toLocaleString('id-ID')}</strong></p>
          <p><small>Beruntun</small><strong>${st.current} hari</strong></p>
          <p><small>Pelajaran selesai</small><strong>${doneAll}/${totalLessons}</strong></p>
          <div class="po-me-bar"><span class="cm-meter" aria-hidden="true"><span style="width:${L.pct}%"></span></span><span class="po-me-n">${L.isMax ? 'Level tertinggi tercapai.' : `${L.toNext.toLocaleString('id-ID')} XP lagi ke level ${L.next.n}`}</span></div>
          <a class="btn btn-ghost btn-sm po-daily" href="#/latihan-harian">Latihan harian</a>
        </section>`}

        <section class="isi" aria-labelledby="isi-h">
          <div class="section-head po-sh"><h2 class="h2" id="isi-h" tabindex="-1">Semua yang ada <em>di Selaras.</em></h2></div>
          <div class="isi-t" role="tablist" aria-label="Pilih jalur">${prods.map((p) => `<button type="button" role="tab" id="isi-t-${p.id}" data-p="${p.id}" aria-controls="isi-${p.id}"><span class="isi-m">${pic(p.id)}</span><span><strong>${esc(p.name.replace('Selaras ', ''))}</strong><small>${esc(p.desc)}</small></span></button>`).join('')}</div>
          ${prods.map((p) => {
            const baris = (xs) => `<ul>${xs.map(([href, t, k, d]) => `<li><a href="${href}"><strong>${esc(t)}</strong> <small>${k}</small><span>${esc(d)}</span></a></li>`).join('')}</ul>`;
            return `<div class="isi-j" role="tabpanel" id="isi-${p.id}" data-p="${p.id}" aria-labelledby="isi-t-${p.id}">
              <div class="isi-hero"><h3>${esc(p.name)}</h3><p>${esc(p.desc)}</p><div class="isi-art" aria-hidden="true">${seni(p.id)}<span class="isi-hm">${pic(p.id)}</span></div>
                <p class="isi-n"><span><b>${p.s.total}</b> pelajaran</span><span><b>${p.materi.length}</b> ${p.id === 'excel' ? 'level' : 'materi'}</span></p>
                <p class="isi-go"><a class="btn btn-sm isi-cta" href="${p.s.href}">${p.s.started ? `Lanjutkan (${p.s.done}/${p.s.total})` : 'Mulai pelajaran pertama'} ${ARROW}</a><a href="${p.home}">Buka ${esc(p.name.replace('Selaras ', ''))}</a></p></div>
              <div class="isi-mat"><h3>Materi</h3>${baris(p.materi)}
              <h3>Latihan dan alat</h3><ul class="isi-alat">${p.alat.map(([href, t, k, d]) => `<li><a href="${href}"><b>${k}</b><strong>${esc(t)}</strong><span>${esc(d)}</span></a></li>`).join('')}</ul></div>
            </div>`;
          }).join('')}
        </section>

        <section class="pt-box" aria-labelledby="pt-h">
          <div class="section-head po-sh"><h2 class="h2" id="pt-h" tabindex="-1">Seperti ini <em>latihannya.</em></h2><p>Alat di bawah ini sama dengan yang dipakai di dalam pelajaran. Silakan diutak-atik.</p></div>
          <div class="pt-tabs" role="tablist" aria-label="Pilih contoh">${prods.map((p, i) => `<button type="button" role="tab" id="pt-t-${p.id}" data-p="${p.id}" aria-controls="pt-p" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${{ excel: 'Lembar kerja', sql: 'Query SQL', scm: 'Simulasi stok' }[p.id]}</button>`).join('')}</div>
          <div class="pt-panel" id="pt-p" role="tabpanel" aria-labelledby="pt-t-excel"></div>
        </section>

        <section class="lk" aria-labelledby="lk-h">
          <div class="lk-t"><h2 class="h2" id="lk-h">Satu titik, satu transaksi.</h2>
            <p>Ini data contoh dari kedai kopi. Pilih pertanyaannya, lalu titik-titiknya menyusun jawaban.</p>
            <div class="lk-q" role="group" aria-label="Pertanyaan">${TANYA_LAB.map(([t], i) => `<button type="button" aria-pressed="${!i}">${t}</button>`).join('')}</div>
            <a class="btn sfp-go" href="#/lab">Coba dengan datamu ${ARROW}</a></div>
          <div class="lk-a"><h3 aria-live="polite"></h3><div class="ld-v"></div></div>
        </section>

        <section class="ph3" aria-labelledby="ph3-h">
          <div class="section-head po-sh"><h2 class="h2" id="ph3-h">Satu pelajaran, <em>tiga langkah.</em></h2><p>Pelajarannya pendek, jadi bisa disela kerjaan atau kuliah.</p></div>
          <div class="tl" data-k="0">
            <ol class="tl-l">
              <li><h3>Baca penjelasannya</h3><p>Satu konsep per pelajaran, dengan contoh toko dan kantor yang angkanya bisa kamu ikuti.</p></li>
              <li><h3>Kerjakan sendiri</h3><p>Ketik rumus, tulis query, atau hitung stok di halaman yang sama. Ada petunjuk kalau macet.</p></li>
              <li><h3>Langsung tahu hasilnya</h3><p>Jawaban diperiksa saat itu juga, lengkap dengan pembahasan. XP dari semua jalur jadi satu.</p></li>
            </ol>
            <div class="tl-v" aria-hidden="true"><div class="tl-win">
              <p class="tl-read"><b>SUMIF</b> menjumlahkan angka yang barisnya cocok dengan syarat.</p>
              <p class="tl-fx"><i>fx</i><code><s style="--i:0">=SUMIF(</s><s class="r1" style="--i:1">A2:A5</s><s style="--i:2">;</s><s class="r2" style="--i:3">"Kopi"</s><s style="--i:4">;</s><s class="r3" style="--i:5">B2:B5</s><s style="--i:6">)</s></code></p>
              <div class="tl-g"><span></span><span>A</span><span>B</span>
                <span>1</span><b>Menu</b><b>Omzet</b>
                ${[['Kopi', '20.000'], ['Teh', '8.000'], ['Kopi', '15.000'], ['Roti', '12.000']].map(([m, o], i) => `<span>${i + 2}</span><i class="${m === 'Kopi' ? 'is-m' : ''}">${m}</i><i class="n ${m === 'Kopi' ? 'is-m' : ''}">${o}</i>`).join('')}
                <span>6</span><b>Total kopi</b><b class="n tl-out"><u>35.000</u></b>
                <em class="tl-r1"></em><em class="tl-r3"></em>
              </div>
              <p class="tl-ok"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Benar<span>+20 XP</span></p>
            </div></div>
          </div>
        </section>

        <section class="sky" aria-labelledby="sky-h">
          <div class="sky-t"><h2 class="h2" id="sky-h">${nyala(petaData())[0] ? `${doneAll} dari ${totalLessons} bintangmu menyala.` : 'Satu pelajaran, satu bintang.'}</h2>
            <p>Tiap pelajaran yang selesai menyalakan satu bintang di peta ini. Dekati satu jalur, lalu pilih bintangnya.</p>
            <a class="btn sfp-go" href="#/peta">Buka peta penuh ${ARROW}</a></div>
          ${langit(petaData())}
        </section>

        <section class="sfp" aria-labelledby="sfp-h">
          <div class="sfp-t">
            <h2 class="h2" id="sfp-h">Sertifikat untuk <em>tiap materi yang tamat.</em></h2>
            <p>Selesaikan satu level atau materi, lalu kerjakan ujian akhirnya. Nilai minimal ${Math.round(EXAM_PASS * 100)}%, dan sertifikat atas nama akunmu langsung terbit. Tambahkan ke LinkedIn dengan satu klik atau lampirkan di CV; perekrut bisa mengecek keasliannya lewat kode.</p>
            <ul class="sfp-f"><li><b>${CERTS.filter((c) => certProds().includes(c.prod)).length}</b> sertifikat bisa dikumpulkan</li><li><b>Kode</b> verifikasi di tiap sertifikat</li><li><b>1 klik</b> tambah ke LinkedIn</li></ul>
            <a class="btn sfp-go" href="#/sertifikat">Lihat cara mendapatkannya ${ARROW}</a>
            <p class="sfp-fine">Sertifikat penyelesaian kursus dari Selaras, bukan sertifikasi kompetensi resmi.</p>
          </div>
          ${kipasSertifikat()}
        </section>

        <section class="bs" aria-labelledby="bs-h">
          <div class="section-head po-sh"><h2 class="h2" id="bs-h">Satu akun <em>untuk semuanya.</em></h2><p>Pindah jalur kapan saja lewat menu di kiri atas. Catatannya tetap satu.</p></div>
          <ul class="bs-l">
            <li class="bs-dash"><div class="bs-v" aria-hidden="true">${prods.map((p) => `<p data-p="${p.id}"><span>${esc(p.name.replace('Selaras ', ''))}</span><i style="--n:${p.s.total}"><u style="width:${(p.s.done / Math.max(1, p.s.total) * 100).toFixed(2)}%"></u></i><small>${p.s.done}/${p.s.total}</small></p>`).join('')}</div><a href="#/dashboard">Dashboard</a><p>Progres tiap jalur, hari belajar beruntun, dan pelajaran yang terakhir dibuka.</p></li>
            <li class="bs-xp"><div class="bs-v" aria-hidden="true"><b>${L.n}</b><i style="--n:20"><u style="width:${Math.max(5, Math.round(L.pct / 5) * 5)}%"></u></i></div><a href="#/komunitas">Level dan XP</a><p>XP dari ${produk} dijumlahkan jadi satu level, lengkap dengan pencapaian yang bisa dikumpulkan.</p></li>
            <li class="bs-kom"><div class="bs-v" aria-hidden="true"><span style="--h:3">2</span><span style="--h:4">1</span><span style="--h:2">3</span></div><a href="#/komunitas">Komunitas</a><p>Papan peringkat semua pengguna dan tempat menulis masukan kalau ada materi yang membingungkan atau fitur yang kurang.</p></li>
            <li class="bs-pk"><div class="bs-v" aria-hidden="true">${prods.map((p) => `<span data-p="${p.id}">${esc(p.name.replace('Selaras ', ''))}: ${p.id === 'excel' ? 'Level Pemula' : 'materi pertama'} gratis</span>`).join('')}</div><a href="#/harga">Paket</a><p>Sebagian materi terbuka gratis. Halaman ini menjelaskan apa saja yang terbuka di tiap paket.</p></li>
        </section>

        <section class="tm" aria-labelledby="tm-h" hidden>
          <div class="section-head po-sh"><h2 class="h2" id="tm-h">Kata mereka <em>yang sudah lulus.</em></h2><p>Ditulis pengguna yang lulus ujian sertifikat Selaras.</p></div>
          <div class="tm-l"></div>
        </section>

        <section class="faq po-faq" aria-labelledby="pf-h">
          <h2 id="pf-h" class="h2">Pertanyaan <em>yang sering muncul.</em></h2>
          <div>
            <details><summary>Saya benar-benar baru. Mulai dari mana?</summary><p>Mulai dari Selaras Excel, pelajaran pertama. Materinya dimulai dari apa itu Excel dan apa itu data. Kalau pekerjaanmu banyak mengambil data dari database, lanjut ke SQL. Kalau mengurus stok, gudang, atau pembelian, ambil Supply Chain.</p></details>
            <details><summary>Harus punya Microsoft Excel atau memasang database?</summary><p>Tidak. Lembar kerja dan database latihannya berjalan di browser. Rumus yang kamu pelajari sama dengan yang dipakai di Excel.</p></details>
            <details><summary>Bisa belajar lewat HP?</summary><p>Bisa. Semua halaman menyesuaikan layar HP. Untuk soal dengan tabel lebar, layar laptop lebih nyaman.</p></details>
            <details><summary>Harus membuat akun dulu?</summary><p>Tidak wajib. Tanpa akun, progres tersimpan di browser yang kamu pakai. Dengan akun, progres ikut saat kamu ganti perangkat.</p></details>
          </div>
        </section>

        <section class="ajak" aria-labelledby="ajak-h">
          <div class="ajak-t">
            <h2 id="ajak-h">${last.s.started ? 'Lanjut satu pelajaran lagi, yuk.' : 'Mulai dari satu pelajaran, yuk.'}</h2>
            <p>${last.s.started ? `${doneAll} dari ${totalLessons} pelajaran sudah selesai. Pelajaran berikutnya sudah menunggu.` : 'Pelajaran pertama tiap jalur gratis dan bisa dibuka tanpa akun.'}</p>
            <a class="btn btn-lg" href="${last.s.href}">${last.s.started ? `Lanjutkan ${esc(last.name.replace('Selaras ', ''))}` : 'Buka pelajaran pertama'} ${ARROW}</a>
          </div>
          <div class="ajak-m" aria-hidden="true" data-reveal>${global.Mascot ? prods.map((p) => `<span>${global.Mascot.svg('cheer', { who: who[p.id] })}</span>`).join('') : ''}</div>
        </section>
      </div>`;

    Auth.publicTestimonials().then((rows) => {
      const sec = main.querySelector('.tm');
      if (!sec || !sec.isConnected || !rows.length) return;
      sec.querySelector('.tm-l').innerHTML = rows.map((r) => `<figure class="tm-c"><blockquote>${esc(r.message)}</blockquote><figcaption><strong>${esc(r.name)}</strong>${r.role ? `<span>${esc(r.role)}</span>` : ''}</figcaption></figure>`).join('');
      sec.hidden = false;
    });

    const pasangTab = (sel, buka) => {
      const tabs = [...main.querySelectorAll(`${sel} [role="tab"]`)];
      const show = (b) => { tabs.forEach((t) => { t.setAttribute('aria-selected', String(t === b)); t.tabIndex = t === b ? 0 : -1; }); buka(b); };
      tabs.forEach((b, i) => {
        b.addEventListener('click', () => show(b));
        b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const t = tabs[(i + d + tabs.length) % tabs.length]; show(t); t.focus(); } });
      });
      show(tabs[0]);
    };
    pasangTab('.isi-t', (b) => main.querySelectorAll('.isi-j').forEach((x) => { x.hidden = x.dataset.p !== b.dataset.p; }));
    const panel = document.getElementById('pt-p');
    pasangTab('.pt-tabs', (b) => {
      panel.setAttribute('aria-labelledby', b.id);
      if (b.dataset.p !== 'excel') { tracks.demo(b.dataset.p, b.dataset.p === 'sql' ? 'group-by' : 'rop', panel); return; }
      panel.innerHTML = `<div class="pt-x"><div><h3>Ganti angka di kolom Qty</h3><p>Total tiap baris dan total akhir ikut berubah, persis seperti di Excel. Klik sel Total untuk melihat rumusnya.</p><p><a href="#/latihan-harian">Kerjakan satu soal hari ini</a></p></div><div class="pq-sheet"><div id="home-sheet"></div></div></div>`;
      mountHomeSheet();
    });
    onLeave(global.SelarasHero.mount(main.querySelector('.hx')));
    mountLabKecil(main.querySelector('.lk'));
    onLeave(mountTigaLangkah(main.querySelector('.tl')));
    mountSertifikat(main.querySelector('.sfp'));
    const secLangit = main.querySelector('.sky'); saatDekat(secLangit, () => mountLangit(secLangit, petaData()));
    main.querySelector('[data-go]').addEventListener('click', (e) => {
      const el = main.querySelector(e.currentTarget.dataset.go);
      el.scrollIntoView({ block: 'start', behavior: reduceMotion() ? 'auto' : 'smooth' });
      el.focus({ preventScroll: true });
    });
    return `Belajar ${produk}`;
  }

  /** Pertanyaan Lab Data di beranda. Nomor kolomnya mengikuti dataset penjualan-kopi (dijaga tests/alat.test.js). */
  const TANYA_LAB = [
    ['Cabang mana yang paling ramai?', { aksi: 'hitung', g: 3, w: 5 }],
    ['Produk apa yang paling laku?', { aksi: 'jumlah', g: 6, m: 8, w: 5 }],
    ['Jam berapa pembeli berdatangan?', { aksi: 'sebar', s: 2, w: 5 }],
    ['Kategori mana yang harganya paling tinggi?', { aksi: 'rata', g: 5, r: 9, w: 5 }],
  ];
  /** Mesin dan datanya baru diunduh saat bagian ini hampir terlihat; titiknya terbang saat sudah terlihat. */
  function mountLabKecil(sec) {
    const io = new IntersectionObserver((es) => {
      const e = es[es.length - 1]; if (!e.isIntersecting) return;
      const siap = lazyData(['lab', 'datasets']);
      if (e.intersectionRatio < 0.3 && !(e.intersectionRect.height > 260)) { if (siap) siap.catch(() => {}); return; }
      io.disconnect();
      Promise.resolve(siap).then(() => {
        if (sec.isConnected) global.SelarasLab.kecil(sec, global.DATASETS.byId('penjualan-kopi'), TANYA_LAB.map((x) => x[1]), { esc, diam: reduceMotion, onLeave, bunyi });
      }).catch(() => sec.classList.add('is-polos'));
    }, { rootMargin: '0px 0px 300px', threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5] });
    io.observe(sec); onLeave(() => io.disconnect());
  }

  /** Data peta bintang: tiap jalur satu galaksi, tiap level atau materi satu rasi. */
  function petaData() {
    const warna = { excel: '#4BE39B', sql: '#6FA8FF', scm: '#FFC94A' };
    return [
      { id: 'excel', name: 'Excel', color: warna.excel, groups: levels.map((lv) => ({ title: `Level ${lv.name}`, href: `#/belajar/${lv.id}`, lessons: byLevel(lv.id).map((l) => ({ title: l.title, href: `#/pelajaran/${l.id}`, done: store.isDone(l.id), lock: !lessonOpen(l) })) })) },
      ...tracks.ids.map((id) => ({ id, name: { sql: 'SQL', scm: 'Supply Chain' }[id], color: warna[id], groups: tracks.peta(id) })),
    ];
  }

  /** Bagian langit yang dipakai di beranda dan halaman peta. */
  const langit = (data) => `<div class="sky-w"><div class="sky-v"></div>
      <div class="sky-b" role="group" aria-label="Dekati satu jalur"><button type="button" data-sky="" aria-pressed="true">Semua</button>${data.map((j) => `<button type="button" data-sky="${j.id}" aria-pressed="false" style="--c:${j.color}">${esc(j.name)}</button>`).join('')}</div></div>`;
  function mountLangit(sec, data) {
    const peta = global.SelarasPeta.create(sec.querySelector('.sky-v'), data, { still: reduceMotion, atas: sec.classList.contains('sky--p') ? 96 : 190, bawah: 118 });
    if (!peta) { sec.classList.add('is-polos'); return; }
    onLeave(peta.destroy);
    const tombol = [...sec.querySelectorAll('[data-sky]')];
    tombol.forEach((b) => b.addEventListener('click', () => { tombol.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); peta.fokus(b.dataset.sky || null); }));
  }
  /** Potret kecil peta bintang: tiap jalur satu galaksi, tiap titik satu pelajaran. */
  function galaksi(data) {
    const besar = Math.max(...data.map((j) => j.groups.flatMap((k) => k.lessons).length));
    return `<svg class="gl" viewBox="0 0 660 200" aria-hidden="true">${data.map((j, n) => {
      const xs = j.groups.flatMap((k) => k.lessons);
      return `<g transform="translate(${110 + n * 220} 100)"><g class="gl-g" fill="${j.color}">${xs.map((l, i) => {
        const r = 12 + 82 * Math.sqrt((i + 0.5) / besar); const a = i * 2.39996;
        return `<circle cx="${(Math.cos(a) * r).toFixed(1)}" cy="${(Math.sin(a) * r).toFixed(1)}" r="${l.done ? 5.5 : 3.4}" opacity="${l.done ? 1 : 0.6}"/>`;
      }).join('')}</g></g>`;
    }).join('')}</svg>`;
  }
  const nyala = (data) => { const xs = data.flatMap((j) => j.groups.flatMap((k) => k.lessons)); return [xs.filter((l) => l.done).length, xs.length]; };

  /** Di layar sentuh membuka menu bagikan bawaan HP; selain itu langsung mengunduh. */
  async function simpanGambar(blob, nama) {
    const file = new File([blob], nama, { type: 'image/png' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; }
    unduh(blob, nama);
  }
  async function simpanPeta(data) {
    await Promise.all([400, 600, 700].map((b) => document.fonts.load(`${b} 40px Figtree`)));
    const canvas = global.SelarasPeta.poster(data);
    const blob = canvas && await new Promise((res) => canvas.toBlob(res, 'image/png'));
    if (!blob) throw new Error('Gambar peta gagal dibuat.');
    await simpanGambar(blob, 'peta-bintang-selaras.png');
  }

  function viewPeta() {
    const data = petaData(); const [n, total] = nyala(data);
    main.innerHTML = `
      <section class="sky sky--p" aria-labelledby="sky-h">
        <div class="container sky-t"><h1 class="sky-title" id="sky-h" tabindex="-1">Peta bintang</h1>
          <p>${n ? `${n} dari ${total} bintangmu sudah menyala.` : `${total} pelajaran, ${total} bintang. Selesaikan satu, satu bintang menyala.`} Pilih bintang untuk membuka pelajarannya.</p>${n ? '<button type="button" class="sky-s">Simpan gambar untuk Story</button>' : ''}</div>
        ${langit(data)}
      </section>
      <div class="container sky-l">
        <h2 class="h2">Daftar semua pelajaran</h2>
        <div class="sky-lg">${data.map((j) => `<section aria-labelledby="skl-${j.id}" style="--c:${j.color}"><h3 id="skl-${j.id}">${esc(j.name)}</h3>
          ${j.groups.map((k) => `<details><summary>${esc(k.title)} <span>${k.lessons.filter((l) => l.done).length}/${k.lessons.length}</span></summary><ul>${k.lessons.map((l) => `<li><a href="${l.href}"${l.done ? ' class="is-done"' : ''}>${esc(l.title)}${l.done ? '<span class="visually-hidden"> (selesai)</span>' : l.lock ? '<small>terkunci</small>' : ''}</a></li>`).join('')}</ul></details>`).join('')}</section>`).join('')}</div>
      </div>`;
    mountLangit(main.querySelector('.sky'), data);
    const simpan = main.querySelector('.sky-s');
    if (simpan) simpan.addEventListener('click', async () => {
      simpan.disabled = true;
      try { await simpanPeta(data); simpan.textContent = 'Gambar siap'; }
      catch (err) { if (err.name !== 'AbortError') simpan.textContent = 'Gagal, coba lagi'; }
      simpan.disabled = false;
    });
    return 'Peta bintang';
  }

  /** Tiga langkah di beranda: gambar di samping berganti mengikuti langkah yang sedang dibaca. */
  function mountTigaLangkah(tl) {
    const li = [...tl.querySelectorAll('.tl-l > li')];
    const pilih = (k) => { tl.dataset.k = k; li.forEach((x, i) => x.classList.toggle('is-on', i === k)); };
    pilih(0);
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) pilih(li.indexOf(e.target)); }), { rootMargin: '-52% 0px -44% 0px' });
    li.forEach((x) => io.observe(x));
    return () => io.disconnect();
  }

  /** Kipas contoh sertifikat, satu lembar per jalur. */
  const kipasSertifikat = () => `<div class="sfp-v" aria-hidden="true" data-reveal>${certProds().map((id, i) => { const k = CERT_PROD[id]; const c = prodCerts(id)[1] || prodCerts(id)[0]; return `<div class="sfp-c" style="--cb:${k.col[0]};--ca:${k.col[1]};--i:${i}"><small>${esc(k.name)}</small><strong>${esc(c.title)}</strong><span>Sertifikat penyelesaian</span><i></i></div>`; }).join('')}</div>`;

  /** Contoh sertifikat miring mengikuti tetikus, dan kilau hologramnya ikut bergeser. */
  function mountSertifikat(sec, v = sec.querySelector('.sfp-v')) {
    sec.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || reduceMotion()) return;
      const r = v.getBoundingClientRect();
      const x = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (r.width * 0.9)));
      const y = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / (r.height * 0.9)));
      v.style.setProperty('--tx', x.toFixed(3)); v.style.setProperty('--ty', y.toFixed(3));
    }, { passive: true });
  }

  /** Jalankan fn sekali saat el hampir terlihat, supaya layar pertama tidak menunggu bagian di bawahnya. */
  function saatDekat(el, fn) {
    const io = new IntersectionObserver((es) => { if (!es.some((e) => e.isIntersecting)) return; io.disconnect(); if (el.isConnected) fn(); }, { rootMargin: '700px 0px' });
    io.observe(el); onLeave(() => io.disconnect());
  }

  /** Lembar kerja contoh di beranda utama dan beranda Excel. */
  function mountHomeSheet() {
    const host = document.getElementById('home-sheet');
    saatDekat(host, () => isiHomeSheet(host));
  }
  function isiHomeSheet(host) {
    // Lebar kolom mengikuti kotaknya: di layar lebar lembarnya penuh, di HP SheetView merapatkannya sendiri.
    const kolom = [104, 78, 46, 92];
    const skala = (host.clientWidth - 44) / kolom.reduce((a, b) => a + b, 0);
    const model = new XL.SheetModel(7, 4).load([
      [{ v: 'Produk', s: 'h' }, { v: 'Harga', s: 'h' }, { v: 'Qty', s: 'h' }, { v: 'Total', s: 'h' }],
      ['Kopi', { v: 85000, f: '#,##0' }, 12, { v: '=B2*C2', f: '#,##0' }],
      ['Teh', { v: 45000, f: '#,##0' }, 20, { v: '=B3*C3', f: '#,##0' }],
      ['Cokelat', { v: 60000, f: '#,##0' }, 15, { v: '=B4*C4', f: '#,##0' }],
      ['Gula', { v: 30000, f: '#,##0' }, 9, { v: '=B5*C5', f: '#,##0' }],
      [null, null, { v: 'Total', s: 'h' }, { v: '=SUM(D2:D5)', f: '#,##0' }],
    ]);
    new XL.SheetView(host, model, {
      colWidths: kolom.map((w) => Math.floor(w * Math.max(1, skala))),
      label: 'Contoh spreadsheet',
      initial: { r: 1, c: 2 },
    });
  }

  function viewHome() {
    const next = nextLesson();
    const started = store.doneCount() > 0 || store.data.last;
    const primary = next
      ? `<a class="btn btn-lime btn-lg" href="#/pelajaran/${next.lesson.id}">${started ? 'Lanjutkan belajar' : 'Mulai belajar gratis'} ${ARROW}</a>`
      : `<a class="btn btn-lime btn-lg" href="#/tantangan">Coba Tantangan ${ARROW}</a>`;
    const resume = next && started
      ? `<p class="bh-resume"><span>${next.resume ? 'Terakhir dibuka' : 'Berikutnya'}</span> <a href="#/pelajaran/${next.lesson.id}">${pad(next.lesson.no)} · ${esc(next.lesson.title)}</a></p>`
      : (!next ? '<p class="bh-resume">Semua pelajaran sudah selesai. Tantangan dan Latihan tetap bisa dipakai untuk berlatih.</p>' : '');
    const daily = !started ? '' : '<p class="bh-resume"><span>Latihan harian</span> <a href="#/latihan-harian">Satu soal acak untuk hari ini</a></p>';

    const total = lessons.length;
    // Gambar petak memakai isi sebenarnya: satu sel per pelajaran (yang selesai menyala) dan satu sel per tantangan.
    const nextId = next ? next.lesson.id : '';
    const petakArt = {
      belajar: () => `<div class="pv-sel">${lessons.map((l, k) => `<i class="${store.isDone(l.id) ? 'is-on' : ''}${l.id === nextId ? ' is-now' : ''}" data-lv="${levels.findIndex((v) => v.id === l.level) + 1}" style="--i:${k}">${k + 1}</i>`).join('')}</div>`,
      latihan: () => `<div class="pv-fn">${['SUM', 'IF', 'VLOOKUP', 'COUNTIF', 'ROUND', 'LEFT', 'SUMIFS', 'TODAY', 'AVERAGE'].map((f, k) => `<code style="--i:${k}">${f}()</code>`).join('')}</div>`,
      tantangan: () => '<div class="pv-100"></div>',
      referensi: () => '<code class="pv-ref">XLOOKUP(<b>nilai</b>; <b>kolom cari</b>; <b>kolom hasil</b>)</code>',
      dataset: () => '<div class="pv-ds"></div>',
      komunitas: () => `<div class="pv-pod">${[2, 1, 3].map((n) => `<i data-n="${n}">${n}</i>`).join('')}</div>`,
    };
    const lvHtml = levels.map((lv, k) => {
      const p = levelProgress(lv.id);
      const list = byLevel(lv.id);
      const firstOpen = list.find((l) => !store.isDone(l.id)) || list[0];
      return `<article class="lv-card lv-card--${k + 1}" data-reveal style="--rd:${k * 90}ms" aria-labelledby="lv-${lv.id}">
        <div class="lv-card-top">
          <span class="lv-num">Level ${lv.num}</span>
          <span class="lv-count">${list.length} pelajaran</span>
        </div>
        <h3 class="lv-name" id="lv-${lv.id}">${esc(lv.name)}</h3>
        <p class="lv-desc">${esc(lv.desc)}</p>
        <ul class="lv-topics">${list.slice(0, 5).map((l) => `<li>${esc(l.title)}</li>`).join('')}${list.length > 5 ? `<li class="more">+${list.length - 5} lainnya</li>` : ''}</ul>
        <div class="lv-foot">
          <div class="meter" role="progressbar" aria-label="Progres level ${esc(lv.name)}" aria-valuemin="0" aria-valuemax="${p.total}" aria-valuenow="${p.done}"><span style="width:${p.pct}%"></span></div>
          <p class="lv-progress">${p.done} dari ${p.total} selesai</p>
          <a class="lv-link" href="#/pelajaran/${firstOpen.id}">${p.done ? 'Lanjutkan level ini' : 'Mulai level ini'} ${ARROW}</a>
        </div>
      </article>`;
    }).join('');

    main.innerHTML = `
      <section class="brand-hero" aria-labelledby="bh-title">
        <div class="bh-grid" aria-hidden="true"></div>
        <div class="container bh-inner">
          <div class="bh-copy">
            <h1 class="bh-title" id="bh-title" tabindex="-1">Belajar Excel,<br><em>sel demi sel.</em></h1>
            <p class="bh-lede">Belum pernah pakai Excel pun bisa. Pelajaran pertama menjelaskan apa itu Excel dan data, lalu naik pelan-pelan sampai XLOOKUP dan PivotTable.</p>
            <div class="bh-actions">
              ${primary}
              <a class="btn btn-outline-light btn-lg" href="#/belajar">Lihat materi belajar</a>
            </div>
            ${resume}${daily}
          </div>
          <figure class="bh-demo" aria-label="Demo rumus yang dihitung langsung">
            ${global.Mascot ? global.Mascot.svg('wave', { className: 'bh-mascot' }) : ''}
            <div class="bh-demo-card">
              <div class="bh-demo-head"><span class="bh-demo-tag">Demo langsung</span><span class="bh-demo-label" data-demo-label></span></div>
              <div class="demo-bar"><span class="demo-name"></span><span class="demo-fx">fx</span><span class="demo-formula"><span class="typed"></span><span class="caret" aria-hidden="true"></span></span></div>
              <div class="demo-grid-wrap"></div>
              <div class="bh-demo-tabs" role="group" aria-label="Pilih contoh rumus">${HERO_DEMOS.map((d, i) => `<button type="button" data-demo="${i}" aria-pressed="false">${esc(d.tab)}</button>`).join('')}</div>
            </div>
            <figcaption>Rumus diketik lalu dihitung oleh mesin rumus Selaras, sama seperti di latihan.</figcaption>
          </figure>
        </div>
      </section>

      <section class="brand-map" aria-labelledby="map-title">
        <div class="container">
          <div class="section-head" data-reveal>
            <div><h2 class="h2" id="map-title">Isi Selaras Excel</h2></div>
            <p>Mulai dari Belajar kalau masih dari nol. Sudah paham dasarnya? Asah di Latihan dan Tantangan, lalu pakai Referensi saat lupa.</p>
          </div>
          <ol class="petak">
            ${[
              ['belajar', 'Belajar', 'Jalur utama. Tiga level berurutan dari Pemula ke Mahir; tiap pelajaran berisi materi singkat, latihan di lembar kerja, dan kuis.', `${total} pelajaran · ${levels.length} level`, 'Mulai belajar'],
              ['latihan', 'Latihan', 'Soal pendek per fungsi untuk melatih satu rumus sampai hafal. Cocok untuk pemanasan 5 menit sebelum kerja.', '', 'Buka Latihan'],
              ['tantangan', 'Tantangan', 'Kasus kerja nyata yang menggabungkan beberapa fungsi: rekap penjualan, gaji, stok. Urut dari Mudah ke Sulit.', '', 'Lihat Tantangan'],
              ['referensi', 'Referensi', 'Kamus cepat saat lupa: sintaks fungsi beserta contohnya, pintasan keyboard, dan arti istilah yang sering bikin bingung.', `${REF.functions.length} fungsi · ${REF.shortcuts.reduce((a, g) => a + g.items.length, 0)} pintasan · ${REF.glossary.reduce((a, g) => a + g.items.length, 0)} istilah`, 'Buka Referensi'],
              ['dataset', 'Dataset', 'Data contoh dari berbagai bidang, bisa diunduh sebagai CSV untuk dibuka di Excel milikmu, lengkap dengan tugas analisisnya.', '', 'Lihat Dataset'],
              ['komunitas', 'XP dan Peringkat', 'Setiap sub-materi, latihan, kuis, dan tantangan yang selesai memberi XP. Kumpulkan dan lihat posisimu di papan peringkat.', `+${Points.RULES.exercise} XP per latihan · +${Points.RULES.quiz} XP per soal kuis`, 'Lihat Peringkat'],
            ].map(([k, t, d, meta, cta], i) => `<li class="petak-i petak--${k}" data-reveal style="--rd:${i * 60}ms">
              <div class="petak-v" aria-hidden="true">${petakArt[k]()}</div>
              <h3>${t}</h3>
              <p>${d}</p>
              <p class="map-meta" data-map-meta="${k}">${meta}</p>
              <a class="map-link" href="#/${k}">${cta} ${ARROW}</a>
            </li>`).join('')}
          </ol>
          <p class="map-note" data-reveal>Level Pemula, pelajaran XLOOKUP dari level Menengah, tantangan bertanda Gratis, dan soal pertama tiap fungsi di Latihan bisa dipakai tanpa bayar. Sisanya terbuka dengan paket <a href="#/excel/harga">30 Hari atau Lifetime</a>. Progres tersimpan di perangkat ini; masuk ke akun supaya ikut tersimpan di server.</p>
        </div>
      </section>

      <section class="brand-map brand-job" aria-labelledby="job-title">
        <div class="container">
          <div class="section-head" data-reveal>
            <div><h2 class="h2" id="job-title">Jalur siap tes kerja</h2></div>
            <p>Tes Excel saat melamar admin, staf keuangan, atau analis biasanya berkisar di pencarian data, rekap bersyarat, dan IF. Ini urutan latihannya, pakai materi yang sudah ada di Selaras.</p>
          </div>
          <ol class="jalur" data-reveal>
            ${[
              ['pelajaran/xlookup', 'Kuasai XLOOKUP', 'Mencari data karyawan, harga, atau stok dari tabel lain. Pelajaran ini contoh gratis dari level Menengah.', 'Gratis', 'Buka pelajaran'],
              ['latihan/vlookup', 'Latih tiga rumus inti', 'VLOOKUP, SUMIFS, dan IF dalam soal pendek bergaya tes. Soal pertama tiap fungsi gratis.', '<a href="#/latihan/sumifs">SUMIFS</a> · <a href="#/latihan/if">IF</a>', 'Mulai dari VLOOKUP'],
              ['tantangan', 'Kerjakan kasus kantor', 'Rekap penjualan, gaji, anggaran, dan stok yang menggabungkan beberapa rumus, seperti soal studi kasus saat rekrutmen.', 'Mudah ke Sulit', 'Lihat Tantangan'],
              ['sertifikat', 'Ambil sertifikat', 'Lulus ujian akhir level, lalu pasang sertifikatnya di CV dan LinkedIn. Tiap sertifikat punya kode yang bisa dicek perekrut.', 'Bukan sertifikasi resmi', 'Cara mendapatkannya'],
            ].map(([k, t, d, meta, cta], i) => `<li style="--i:${i}">
              <b class="jalur-n" aria-hidden="true">${i + 1}</b>
              <h3>${t}</h3>
              <p>${d}</p>
              <p class="map-meta">${meta}</p>
              <a class="map-link" href="#/${k}">${cta} ${ARROW}</a>
            </li>`).join('')}
          </ol>
        </div>
      </section>

      <section class="brand-skills" aria-labelledby="skills-title">
        <div class="container">
          <div class="section-head" data-reveal>
            <div><h2 class="h2" id="skills-title">Yang akan kamu kuasai</h2></div>
            <p>Tiga pekerjaan yang paling sering diminta di kantor, dan semuanya dilatih langsung di halaman ini.</p>
          </div>
          <div class="skill-cards">
            <article class="skill-card" data-reveal style="--rd:0ms">
              <figure class="skill-art" data-fig="home-lookup"></figure>
              <h3>Mencocokkan data</h3>
              <p>Ambil harga, nama, atau divisi dari tabel lain dengan XLOOKUP dan INDEX/MATCH.</p>
              <span class="skill-lv">Level Menengah</span>
            </article>
            <article class="skill-card" data-reveal style="--rd:90ms">
              <figure class="skill-art" data-fig="home-pivot"></figure>
              <h3>Meringkas ribuan baris</h3>
              <p>PivotTable mengubah daftar transaksi menjadi tabel kota per produk dalam beberapa klik.</p>
              <span class="skill-lv">Level Mahir</span>
            </article>
            <article class="skill-card" data-reveal style="--rd:180ms">
              <figure class="skill-art" data-fig="home-chart"></figure>
              <h3>Menyampaikan lewat grafik</h3>
              <p>Pilih grafik yang menjawab pertanyaan, dan hindari sumbu yang menyesatkan.</p>
              <span class="skill-lv">Level Mahir</span>
            </article>
          </div>
        </div>
      </section>

      <section class="brand-levels" aria-labelledby="levels-title">
        <div class="container">
          <div class="section-head" data-reveal>
            <div><h2 class="h2" id="levels-title">Materi per level</h2></div>
            <p>Setiap pelajaran memakai keterampilan dari pelajaran sebelumnya. Sudah terbiasa dengan dasarnya? Langsung lompat ke level yang kamu butuhkan.</p>
          </div>
          <div class="lv-cards">${lvHtml}</div>
        </div>
      </section>

      <section class="brand-tools" aria-labelledby="tools-title">
        <div class="container">
          <div class="section-head" data-reveal>
            <div><h2 class="h2" id="tools-title">Uji dengan kasus kerja</h2></div>
          </div>
          <div class="tools">
            <article class="tool tool--lab" data-reveal>
              <div class="tool-copy">
                <h3>Tantangan</h3>
                <p>Kasus kerja yang menggabungkan beberapa fungsi: komisi sales, umur piutang, stok gudang. Jawaban diperiksa langsung di lembar kerja.</p>
                <a class="tool-link" href="#/tantangan">Lihat tantangan ${ARROW}</a>
              </div>
              <figure class="tool-sheet">
                <div id="home-sheet"></div>
                <figcaption>Coba ubah angka Qty. Total di D6 ikut berubah.</figcaption>
              </figure>
            </article>
            <article class="tool tool--ref" data-reveal style="--rd:90ms">
              <div class="tool-copy">
                <h3>Referensi</h3>
                <p>${REF.functions.length} fungsi dengan sintaks dan contoh, ${REF.shortcuts.reduce((a, g) => a + g.items.length, 0)} pintasan keyboard, dan kamus istilah untuk kata yang belum familier.</p>
                <a class="tool-link" href="#/referensi">Buka Referensi ${ARROW}</a>
              </div>
              <ul class="tool-fns" aria-hidden="true">${['SUMIFS', 'XLOOKUP', 'FILTER', 'IFERROR', 'TEXTJOIN', 'LET'].map((f) => `<li><code>${f}</code></li>`).join('')}</ul>
            </article>
          </div>
        </div>
      </section>

      ${global.SelarasPeta.langitJalur(petaData()[0], {
        judul: store.doneCount() ? `${store.doneCount()} dari ${lessons.length} bintang Excel menyala` : 'Nyalakan bintang Excel pertamamu',
        isi: 'Level Pemula bisa langsung dicoba gratis, bahkan tanpa akun. Level Menengah dan Mahir terbuka dengan paket <a href="#/excel/harga">30 Hari atau Lifetime</a>.',
        tombol: next ? `<a class="btn btn-lime" href="#/pelajaran/${next.lesson.id}">${started ? 'Lanjutkan belajar' : 'Mulai pelajaran 01'} ${ARROW}</a>` : `<a class="btn btn-lime" href="#/tantangan">Coba Tantangan ${ARROW}</a>`,
      })}`;

    startHeroDemo(main.querySelector('.bh-demo'));
    // Jumlah soal Latihan, Tantangan, dan Dataset diambil dari datanya, yang dimuat terpisah.
    const fillMap = () => {
      if (!main.querySelector('.brand-map')) return;
      const set = (k, txt) => { const el = main.querySelector(`[data-map-meta="${k}"]`); if (el) el.textContent = txt; };
      const D = global.DRILLS, C = global.CHALLENGES, S = global.DATASETS;
      if (D) set('latihan', `${D.fns.length} fungsi · ${D.fns.reduce((a, f) => a + f.soal.length, 0)} soal`);
      const cells = main.querySelector('.pv-100'); const ds = main.querySelector('.pv-ds');
      if (C && cells) cells.innerHTML = C.list.map((c, k) => `<i data-lv="${c.lv}" style="--i:${k}"></i>`).join('');
      if (S && ds) ds.innerHTML = global.DatasetViz.html(S.byId('penjualan-kopi'));
      if (C) set('tantangan', `${C.list.length} kasus · ${C.list.filter((c) => c.free).length} gratis`);
      if (S) set('dataset', `${S.list.length} dataset`);
    };
    const pend = lazyData(['drills', 'challenges', 'datasets']);
    if (pend) pend.then(fillMap).catch(() => {}); else fillMap();
    (lazyData(['figures']) || Promise.resolve()).then(() => XL.mountFigures(main)).catch(() => {});

    mountHomeSheet();
    observeReveal(main);
    return 'Belajar Excel, sel demi sel';
  }

  /* ------------------------------------------------------------------ */
  /* Halaman: Belajar (daftar level dan pelajaran)                       */
  /* ------------------------------------------------------------------ */

  /** Kondisi pencarian halaman Belajar, bertahan selama sesi. */
  const currState = { q: '', filter: 'all', level: '' };
  const FREE_LEVELS = CFG.freeLevels || ['pemula'];
  const norm = (t) => String(t).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  const searchCache = new Map();
  const fnCache = new Map();
  /** Nama fungsi Excel yang dipakai sebuah pelajaran: dari kunci jawaban latihan dulu, lalu dari isi materi. */
  function lessonFns(l) {
    if (fnCache.has(l.id)) return fnCache.get(l.id);
    const fns = new Set();
    const src = [...l.exercises.map((e) => e.solution || ''), l.body].join(' ');
    for (const m of src.matchAll(/\b([A-Z][A-Z0-9]*(?:\.[A-Z0-9]+)*)\(/g)) if (XL.FUNCTIONS[m[1]]) fns.add(m[1]);
    const list = [...fns];
    fnCache.set(l.id, list);
    return list;
  }
  /** Teks yang bisa dicari untuk satu pelajaran: judul, ringkasan, sub-judul, dan nama fungsi yang dibahas. */
  function searchText(l) {
    if (searchCache.has(l.id)) return searchCache.get(l.id);
    const heads = [...l.body.matchAll(/<h2>(.*?)<\/h2>/g)].map((m) => m[1].replace(/<[^>]+>/g, ''));
    const t = norm([l.title, l.summary, ...heads, ...lessonFns(l), ...(l.goals || [])].join(' '));
    searchCache.set(l.id, t);
    return t;
  }

  /** Judul sub-materi per pelajaran (dari <h2> di isi materi), disimpan agar tidak diurai ulang. */
  const subTitleCache = new Map();
  function subTitles(l) {
    if (!subTitleCache.has(l.id)) subTitleCache.set(l.id, splitBody(l.body).map((s) => s.title));
    return subTitleCache.get(l.id);
  }
  /** Sub-materi yang dipilih dari halaman Belajar; dibaca sekali saat langkah Materi dibuka. */
  let pendingSub = null;
  const fmtMinutes = (m) => (m < 60 ? `${m} mnt` : `±${Math.floor(m / 60)} jam${m % 60 >= 15 ? ` ${Math.round((m % 60) / 15) * 15} mnt` : ''}`);
  /** XP maksimal satu pelajaran: sub-materi, latihan, kuis, dan bonus tuntas. */
  function lessonXp(l) {
    const R = Points.RULES;
    return subTitles(l).length * R.sub + l.exercises.length * R.exercise + l.quiz.length * R.quiz + R.lesson;
  }

  /** #/belajar tanpa level: ringkasan jalur. Isi level baru tampil setelah kartunya diklik. */
  function viewLearnHub() {
    const nx = nextLesson();
    const M = global.Mascot;
    const start = nx ? nx.lesson : lessons[0];
    const startLv = levelOf(start.level);
    const startOpen = !Auth || Auth.canAccessLevel(start.level);
    const card = (L, k) => {
      const list = byLevel(L.id);
      const p = levelProgress(L.id);
      const LOpen = !Auth || Auth.canAccessLevel(L.id);
      const free = FREE_LEVELS.includes(L.id);
      const subs = list.reduce((a, l) => a + subTitles(l).length, 0);
      const mins = list.reduce((a, l) => a + l.minutes, 0);
      const here = nx && nx.lesson.level === L.id;
      return `<li><a class="lh-card" href="#/belajar/${L.id}">
          <span class="lh-art">${M ? M.levelArt(L.id) : ''}
            ${here ? '<span class="lh-here">Kamu di sini</span>' : ''}
          </span>
          <span class="lh-body">
            <span class="lh-badges"><span class="lh-badge">Langkah ${k + 1}</span><span class="lh-badge ${free ? 'is-free' : 'is-pro'}">${free ? 'Gratis' : LOpen ? 'Pro · terbuka' : `${LOCK} Pro`}</span></span>
            <span class="lh-k">Level ${L.num}</span>
            <span class="lh-t">${esc(L.name)}</span>
            <span class="lh-d">${esc(L.desc)}</span>
            ${k ? `<span class="lh-after">Disarankan setelah Langkah ${k}</span>` : '<span class="lh-after is-start">Mulai dari sini kalau masih baru</span>'}
          </span>
          <span class="lh-foot">
            <span>${list.length} pelajaran · ${subs} sub-materi · ${fmtMinutes(mins)}</span>
            <span class="lh-prog"><span class="cm-meter" aria-hidden="true"><span style="width:${p.pct}%"></span></span>${p.done}/${p.total}</span>
          </span>
        </a></li>`;
    };
    main.innerHTML = `
      <div class="container learn-hub">
        <div class="hb">
          <div class="hb-l">
            <header class="hb-head">
              <span class="hb-m">${M ? M.svg(nx ? 'wave' : 'cheer', { label: 'Sela, maskot Selaras Excel' }) : ''}</span>
              <div>
                <h1 class="lh-title" tabindex="-1">Belajar Excel</h1>
                <p class="lh-lede">Tiga langkah dari dasar sampai analisis. Pilih level untuk melihat isi dan daftar pelajarannya.</p>
              </div>
            </header>
            <a class="lh-start tr-start" href="#/pelajaran/${start.id}">
              <span class="lh-start-t">
                <span class="lh-k">${nx ? (nx.resume ? 'Lanjutkan belajar' : 'Mulai dari sini') : 'Semua pelajaran selesai'}</span>
                <strong>${pad(start.no)} · ${esc(start.title)}</strong>
                <span class="lh-start-d">Level ${startLv.num} · ${esc(startLv.name)} · ${start.minutes} mnt${startOpen ? '' : ' · perlu paket Pro'}</span>
              </span>
              <span class="btn btn-primary">${nx ? (nx.resume ? 'Lanjutkan' : 'Mulai') : 'Ulangi'} ${ARROW}</span>
            </a>
          </div>
          ${tracks.progressCard('Progres kamu', levels.map((L, i) => { const p = levelProgress(L.id); return { label: esc(L.name), cls: `lv-${['mudah', 'sedang', 'sulit'][i] || 'sulit'}`, done: p.done, total: p.total }; }), 'pelajaran selesai')}
        </div>
        <section aria-labelledby="lh-path">
          <h2 class="lh-h2" id="lh-path">Jalur belajar <span>(${levels.length})</span></h2>
          <p class="lh-sub">Urutan yang disarankan. Tiap level berisi pelajaran pendek: materi, latihan di lembar, lalu kuis.</p>
          <ol class="lh-grid">${levels.map(card).join('')}</ol>
        </section>
        <a class="lh-cert" href="#/sertifikat">
          <span class="lh-cert-m">${M ? M.badge('trophy') : ''}</span>
          <span class="lh-cert-t"><strong>Sertifikat tiap level</strong><span>Tamatkan satu level, lulus ujian 15 soal, dan sertifikatnya terbit atas namamu. Pasang di CV atau LinkedIn; perekrut bisa mengecek kodenya.</span></span>
          ${ARROW}
        </a>
      </div>`;
    return 'Belajar';
  }

  function viewCurriculum(levelReq) {
    const nx = nextLesson();
    if (levelReq) {
      if (!levelOf(levelReq)) return viewNotFound();
      currState.level = levelReq;
    } else if (!currState.level) currState.level = nx ? nx.lesson.level : levels[0].id;
    const lv = levelOf(currState.level);
    const li = levels.indexOf(lv);
    const list = byLevel(lv.id);
    const open = !Auth || Auth.canAccessLevel(lv.id);
    const free = FREE_LEVELS.includes(lv.id);
    const prog = levelProgress(lv.id);
    const tot = list.reduce((a, l) => ({
      subs: a.subs + subTitles(l).length,
      ex: a.ex + l.exercises.length,
      quiz: a.quiz + l.quiz.length,
      min: a.min + l.minutes,
      xp: a.xp + lessonXp(l),
    }), { subs: 0, ex: 0, quiz: 0, min: 0, xp: 0 });

    // Pelajaran yang dibuka otomatis: yang sedang dikerjakan di level ini, atau yang pertama belum selesai.
    const focus = (nx && nx.lesson.level === lv.id ? nx.lesson : list.find((l) => !store.isDone(l.id))) || list[0];

    const item = (l) => {
      const lOpen = lessonOpen(l);
      const done = store.isDone(l.id);
      const steps = stepsOf(l);
      const subs = subTitles(l);
      const base = `#/pelajaran/${l.id}`;
      const mark = (ok) => `<span class="cs-mark${ok ? ' is-on' : ''}">${ok ? CHECK : ''}</span>`;
      const status = !lOpen ? `<span class="cl-status is-locked" title="Terkunci">${LOCK}<span class="visually-hidden">terkunci</span></span>`
        : done ? `<span class="cl-status is-done" title="Selesai">${CHECK}<span class="visually-hidden">selesai</span></span>`
        : `<span class="cl-status">${stepDots(l)}</span>`;
      const meta = [`${subs.length} sub-materi`, l.exercises.length ? `${l.exercises.length} latihan` : '', l.quiz.length ? `${l.quiz.length} kuis` : '', `${l.minutes} mnt`].filter(Boolean).join(' · ');
      const rows = [];
      subs.forEach((t, k) => rows.push(`<li><a class="cs-row" href="${base}/materi" data-goto-sub="${l.id}:${k}">${mark(done || stepDone(l, 'materi') || Points.has(`sub:${l.id}:${k}`))}<span class="cs-kind">Materi ${k + 1}</span><span class="cs-t">${esc(t)}</span></a></li>`));
      if (steps.includes('latihan')) rows.push(`<li><a class="cs-row" href="${base}/latihan">${mark(done || stepDone(l, 'latihan'))}<span class="cs-kind">Latihan</span><span class="cs-t">${l.exercises.length} soal di lembar kerja</span></a></li>`);
      if (steps.includes('kuis')) rows.push(`<li><a class="cs-row" href="${base}/kuis">${mark(done || stepDone(l, 'kuis'))}<span class="cs-kind">Kuis</span><span class="cs-t">${l.quiz.length} pertanyaan pilihan ganda</span></a></li>`);
      return `<li class="cl-item${done ? ' is-done' : ''}${lOpen ? '' : ' is-locked'}" data-level="${l.level}" data-search="${esc(searchText(l))}" data-done="${done ? 1 : 0}" data-note="${notes.has(l.id) ? 1 : 0}">
        <details class="cl"${l === focus && lOpen ? ' open' : ''}>
          <summary>
            <span class="cl-no">${pad(l.no)}</span>
            <span class="cl-body"><span class="cl-title">${esc(l.title)}${l.free && Auth && !Auth.canAccessLevel(l.level) ? ' <span class="tag tag-free">Contoh gratis</span>' : ''}</span><span class="cl-meta">${meta}</span></span>
            ${status}
            <svg class="cl-chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>
          </summary>
          <div class="cl-panel">
            <p class="cl-sum">${esc(l.summary)}</p>
            ${lOpen ? `<ol class="cs-list">${rows.join('')}</ol>
            <a class="btn btn-primary btn-sm" href="${base}">${done ? 'Ulangi pelajaran' : stepsOf(l).some((s) => stepDone(l, s)) ? 'Lanjutkan pelajaran' : 'Mulai pelajaran'} ${ARROW}</a>`
            : `<p class="cl-lock">${LOCK}<span>${esc(levelOf(l.level).why || '')} Terbuka dengan paket 30 Hari atau Lifetime. <a href="#/excel/harga">Lihat harga</a></span></p>`}
          </div>
        </details>
      </li>`;
    };

    const groups = levels.map((L) => `<section class="cl-group" data-group="${L.id}" aria-label="Level ${L.num} · ${esc(L.name)}"${L.id === lv.id ? '' : ' hidden'}>
        <h3 class="cl-group-h">Level ${L.num} · ${esc(L.name)}</h3>
        <ol class="cl-list">${byLevel(L.id).map(item).join('')}</ol>
      </section>`).join('');

    const nxOpen = nx && nx.lesson.level === lv.id && open;
    const cta = !open
      ? `<a class="btn btn-primary" href="#/excel/harga">Buka level ini ${ARROW}</a>`
      : nxOpen ? `<a class="btn btn-primary" href="#/pelajaran/${nx.lesson.id}">${nx.resume ? 'Lanjutkan' : 'Mulai'} pelajaran ${pad(nx.lesson.no)} ${ARROW}</a>`
        : `<a class="btn btn-primary" href="#/pelajaran/${focus.id}">${prog.done === prog.total ? 'Ulangi dari awal' : 'Mulai level ini'} ${ARROW}</a>`;
    const nextLv = levels[li + 1];

    main.innerHTML = `
      <div class="container course">
        <nav class="crumbs" aria-label="Lokasi"><a href="#/belajar">Belajar</a><span aria-hidden="true">/</span><span>Level ${lv.num} · ${esc(lv.name)}</span></nav>
        <nav class="course-steps" aria-label="Pilih level">${levels.map((L, k) => {
          const p = levelProgress(L.id);
          const LOpen = !Auth || Auth.canAccessLevel(L.id);
          return `<a href="#/belajar/${L.id}" class="course-step"${L.id === lv.id ? ' aria-current="page"' : ''}>
            <span class="course-step-k">Langkah ${k + 1}${LOpen ? '' : ` ${LOCK}`}</span>
            <span class="course-step-n">${esc(L.name)}</span>
            <span class="cm-meter" aria-hidden="true"><span style="width:${p.pct}%"></span></span>
            <span class="course-step-p">${p.done}/${p.total} selesai</span>
          </a>`;
        }).join('')}</nav>
        <div class="course-grid">
          <div class="course-main">
            <header class="course-head" data-lv="${lv.id}">
              <h1 class="course-title" tabindex="-1">Level ${lv.num} · ${esc(lv.name)}</h1>
              <ul class="course-chips">
                <li class="chip is-accent">Langkah ${li + 1} dari ${levels.length}</li>
                <li class="chip">${free ? 'Gratis' : open ? 'Pro · terbuka' : 'Pro'}</li>
                <li class="chip is-plain"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M8 4.8V8l2 1.4"/></svg>${fmtMinutes(tot.min)}</li>
                <li class="chip is-plain"><span class="xp-gem" aria-hidden="true"></span>${tot.xp} XP</li>
                <li class="chip is-plain">${prog.done}/${prog.total} selesai</li>
              </ul>
              <p class="course-desc">${esc(lv.desc)}</p>
              <div class="course-cta-m">${cta}</div>
              ${global.Mascot ? `<div class="course-art">${global.Mascot.levelArt(lv.id)}</div>` : ''}
            </header>
            <section class="course-card" aria-labelledby="cc-learn">
              <h2 id="cc-learn">Yang akan kamu pelajari</h2>
              <ul class="course-learn">${list.map((l) => `<li>${CHECK}<span>${esc(l.goals[0])}</span></li>`).join('')}</ul>
            </section>
            <section class="course-card course-lessons" aria-labelledby="cc-list">
              <div class="cl-head">
                <div>
                  <h2 id="cc-list">Daftar pelajaran</h2>
                  <p class="cl-hint">Klik pelajaran untuk melihat isinya. Tiap pelajaran berjalan urut: Materi, Latihan, lalu Kuis.</p>
                </div>
              </div>
              <div class="curr-tools">
                <label class="visually-hidden" for="curr-q">Cari pelajaran</label>
                <input class="search" id="curr-q" type="search" autocomplete="off" spellcheck="false" placeholder="Cari topik atau fungsi di semua level">
                <div class="ref-cats" role="group" aria-label="Tampilkan">
                  ${[['all', 'Semua'], ['todo', 'Belum selesai'], ['done', 'Selesai'], ['note', 'Ada catatan']].map(([k, n]) => `<button type="button" class="ref-cat" data-filter="${k}" aria-pressed="${currState.filter === k}">${n}</button>`).join('')}
                </div>
                <span class="ref-count" aria-live="polite"></span>
              </div>
              ${groups}
              <p class="curr-empty" hidden>Tidak ada pelajaran yang cocok. Coba kata lain, misalnya nama fungsi seperti <code>SUMIF</code>.</p>
            </section>
          </div>
          <aside class="course-side">
            <section class="course-card course-sum" aria-labelledby="cc-sum">
              <h2 id="cc-sum">Ringkasan level</h2>
              ${meterHTML(prog.done, prog.total, `Progres level ${lv.name}`)}
              <p class="course-sum-p"><strong>${prog.done}</strong> dari ${prog.total} pelajaran selesai</p>
              <dl class="course-stats">
                <div><dt>Pelajaran</dt><dd>${list.length}</dd></div>
                <div><dt>Sub-materi</dt><dd>${tot.subs}</dd></div>
                <div><dt>Latihan di lembar</dt><dd>${tot.ex}</dd></div>
                <div><dt>Soal kuis</dt><dd>${tot.quiz}</dd></div>
                <div><dt>Estimasi waktu</dt><dd>${fmtMinutes(tot.min)}</dd></div>
                <div><dt>Total XP</dt><dd>${tot.xp} XP</dd></div>
              </dl>
              ${cta}
              ${open ? '' : `<p class="course-lock">${LOCK}<span>${esc(lv.why || '')} Level ini terbuka dengan paket 30 Hari atau Lifetime.</span></p>`}
            </section>
            ${certSideCard(lv)}
            ${nextLv ? `<a class="course-card course-next" href="#/belajar/${nextLv.id}"><span class="pt-card-t">Berikutnya di jalur</span><strong>Langkah ${li + 2}: Level ${nextLv.num} · ${esc(nextLv.name)}</strong><span class="course-next-d">${esc(nextLv.desc)}</span></a>`
              : `<a class="course-card course-next" href="#/tantangan"><span class="pt-card-t">Setelah level terakhir</span><strong>Uji kemampuan di Tantangan</strong><span class="course-next-d">Kasus kerja yang menggabungkan beberapa fungsi sekaligus.</span></a>`}
          </aside>
        </div>
      </div>`;

    const q = main.querySelector('#curr-q');
    const count = main.querySelector('.curr-tools .ref-count');
    const empty = main.querySelector('.curr-empty');
    const items = [...main.querySelectorAll('.cl-item')];
    const groupsEl = [...main.querySelectorAll('.cl-group')];
    q.value = currState.q;
    function applyFilter() {
      const words = norm(currState.q).split(/\s+/).filter(Boolean);
      // Saat mencari, cari di semua level; selain itu tampilkan level ini saja.
      const allLevels = words.length > 0;
      let shown = 0;
      for (const el of items) {
        const f = currState.filter;
        const okState = f === 'all' || (f === 'done' && el.dataset.done === '1') || (f === 'todo' && el.dataset.done === '0') || (f === 'note' && el.dataset.note === '1');
        const ok = (allLevels || el.dataset.level === lv.id) && okState && words.every((w) => el.dataset.search.includes(w));
        el.hidden = !ok;
        if (ok) shown++;
      }
      for (const g of groupsEl) g.hidden = !g.querySelector('.cl-item:not([hidden])');
      main.querySelector('.course-lessons').classList.toggle('is-searching', allLevels);
      empty.hidden = shown > 0;
      count.textContent = `${shown} pelajaran`;
      main.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === currState.filter)));
    }
    q.addEventListener('input', () => { currState.q = q.value; applyFilter(); });
    main.querySelector('.curr-tools .ref-cats').addEventListener('click', (e) => {
      const b = e.target.closest('[data-filter]');
      if (!b) return;
      currState.filter = b.dataset.filter;
      applyFilter();
    });
    main.querySelector('.course-lessons').addEventListener('click', (e) => {
      const a = e.target.closest('[data-goto-sub]');
      if (!a) return;
      const [id, k] = a.dataset.gotoSub.split(':');
      pendingSub = { id, i: Number(k) };
    });
    applyFilter();
    return `Belajar · Level ${lv.name}`;
  }

  /* ------------------------------------------------------------------ */
  /* Halaman: Pelajaran                                                  */
  /* ------------------------------------------------------------------ */

  /** Memecah isi materi menjadi sub-materi berdasarkan <h2>. */
  function splitBody(html) {
    const tpl = document.createElement('template');
    tpl.innerHTML = html;
    const subs = [];
    let cur = { title: 'Pengantar', nodes: [] };
    [...tpl.content.childNodes].forEach((node) => {
      if (node.nodeType === 1 && node.tagName === 'H2') {
        if (cur.nodes.some((n) => n.nodeType === 1 || (n.textContent || '').trim())) subs.push(cur);
        cur = { title: node.textContent.trim(), nodes: [] };
      } else cur.nodes.push(node);
    });
    if (cur.nodes.some((n) => n.nodeType === 1 || (n.textContent || '').trim()) || !subs.length) subs.push(cur);
    return subs;
  }

  let lessonPage = null; // { id, show(step) } untuk pelajaran yang sedang terbuka

  /** Lembar soal yang sel jawabannya sudah diisi kunci dan dihitung. */
  function solvedModel(ex) {
    const m = buildModel(ex.data, ex.size, SHEET_ROWS, SHEET_COLS);
    const target = rangeCells(ex.answer, ex.fill);
    for (const { r, c } of target.cells) m.setCell(r, c, XL.shiftFormula(ex.solution, r - target.a.r, c - target.a.c), ex.answerFormat || undefined);
    return m.recalc();
  }

  /**
   * Potongan lembar yang menunjukkan hasil akhir: sel jawaban, label barisnya,
   * dan judul kolomnya. Hanya nilai yang ditampilkan, rumusnya tetap rahasia.
   */
  function expectedHTML(ex, showNeed = true) {
    const m = solvedModel(ex);
    const { a, b } = rangeCells(ex.answer, ex.fill);
    let { r: r1, c: c1 } = b;
    // Hasil yang meluber (spill) ikut ditampilkan semua.
    for (const [k, v] of m.values) {
      if (v.spillFrom !== `${a.r}:${a.c}`) continue;
      const [r, c] = k.split(':').map(Number);
      r1 = Math.max(r1, r); c1 = Math.max(c1, c);
    }
    const raw = (r, c) => { const cell = r >= 0 && c >= 0 ? m.getCell(r, c) : null; return cell && cell.raw !== '' && cell.raw !== null ? cell : null; };
    // Label baris: kolom paling kiri yang masih menyambung dengan sel jawaban.
    let lab = a.c;
    if (b.r > a.r) while (lab > 0 && !raw(a.r, lab - 1)) lab--; // lewati kolom jawaban soal lain yang masih kosong
    while (raw(a.r, lab - 1)) lab--;
    const isLabel = (r, c) => { const cell = raw(r, c); return !!cell && (cell.s === 'h' || (typeof cell.raw === 'string' && cell.raw[0] !== '=')); };
    const cols = lab < a.c && raw(a.r, lab) ? [lab] : [];
    for (let c = a.c; c <= c1; c++) cols.push(c);
    const rows = isLabel(a.r - 1, a.c) ? [a.r - 1] : [];
    for (let r = a.r; r <= r1; r++) rows.push(r);
    const inAns = (r, c) => r >= a.r && c >= a.c;
    const td = (r, c) => {
      const v = m.valueAt(r, c);
      const cls = [inAns(r, c) ? 'is-out' : '', typeof v === 'number' ? 'is-num' : '', typeof v === 'boolean' ? 'is-bool' : '', !inAns(r, c) && r < a.r ? 'is-head' : ''].filter(Boolean).join(' ');
      return `<td${cls ? ` class="${cls}"` : ''}>${esc(m.displayText(r, c))}</td>`;
    };
    const need = showNeed && ex.requires ? ex.requires : [];
    return `
      <section class="expect" aria-label="Hasil yang diharapkan">
        <p class="expect-t">Hasil yang diharapkan</p>
        <div class="expect-scroll" tabindex="0" role="region" aria-label="Tabel hasil yang diharapkan"><table class="expect-grid">
          <thead><tr><td></td>${cols.map((c) => `<th scope="col">${XL.indexToCol(c)}</th>`).join('')}</tr></thead>
          <tbody>${rows.map((r) => `<tr><th scope="row">${r + 1}</th>${cols.map((c) => td(r, c)).join('')}</tr>`).join('')}</tbody>
        </table></div>
        <p class="expect-d">${r1 > a.r || c1 > a.c ? 'Sel hijau akan' : `Sel <code>${ex.answer}</code> akan`} berisi ini kalau rumusmu benar.${need.length ? ` Pakai fungsi ${need.map((f) => `<code>${f}</code>`).join(' dan ')}.` : ''}${!ex.fill && (r1 > a.r || c1 > a.c) ? ` Cukup isi <code>${ex.answer}</code>, sisanya terisi sendiri.` : ''}</p>
      </section>`;
  }

  /** Markup satu soal latihan. Dipakai di halaman pelajaran dan Latihan Harian. */
  function exerciseHTML(ex, i, total, nextHtml, opts = {}) {
    const id = opts.idPrefix || 'ex';
    const tabbed = total > 1 && !opts.single;
    return `
          <article class="exercise" id="${id}-${i}" data-ex="${i}" ${tabbed ? `role="tabpanel" aria-labelledby="${id}t-${i}"` : `aria-labelledby="${id}-${i}-t"`}${opts.visible ? '' : ' hidden'}>
            <div class="ex-head">${opts.single ? '' : `<span class="ex-no">Soal ${i + 1}/${total}</span>`}<h3 class="ex-title" id="${id}-${i}-t">${esc(ex.title)}</h3><span class="ex-badge">${CHECK} Benar</span></div>
            <p class="ex-prompt">${ex.prompt}</p>
            <div class="ex-work">
              ${expectedHTML(ex)}
              <div class="ex-sheet"></div>
            </div>
            <div class="ex-bar">
              <p class="ex-where">Jawaban di <span class="mono">${ex.fill ? `${ex.answer}:${ex.fill}` : ex.answer}</span></p>
              <div class="ex-actions">
                ${ex.fill ? `<button class="btn btn-ghost" type="button" data-act="filldown">Salin rumus sampai ${ex.fill}</button>` : ''}
                <button class="btn btn-primary" type="button" data-act="check" aria-describedby="${id}-${i}-fb">Periksa</button>
              </div>
            </div>
            <div class="ex-tools">
              <button class="btn btn-ghost btn-sm" type="button" data-act="hint">Petunjuk</button>
              <button class="btn btn-ghost btn-sm" type="button" data-act="solution">Lihat jawaban</button>
              <button class="btn btn-quiet btn-sm" type="button" data-act="undo">Batalkan</button>
              <button class="btn btn-quiet btn-sm" type="button" data-act="reset">Mulai ulang</button>
            </div>
            <div class="feedback" id="${id}-${i}-fb" role="status" aria-live="polite"></div>
            <div class="ex-next">${nextHtml || ''}</div>
          </article>`;
  }

  function viewLesson(id, stepReq) {
    const lesson = lessons.find((l) => l.id === id);
    if (!lesson) return viewNotFound();
    const lv = levelOf(lesson.level);
    if (!lessonOpen(lesson)) return acct.lockedLesson(lesson, lv);
    store.setLast(lesson.id);
    const prev = lessons[lesson.index - 1];
    const next = lessons[lesson.index + 1];
    const steps = stepsOf(lesson);
    const subs = splitBody(lesson.body);
    const base = `#/pelajaran/${lesson.id}`;
    const nextStepOf = (s) => steps[steps.indexOf(s) + 1];
    const goNext = (s) => (nextStepOf(s)
      ? `<a class="btn btn-primary" href="${base}/${nextStepOf(s)}">Lanjut ke ${STEP_INFO[nextStepOf(s)].name} ${ARROW}</a>`
      : '');

    const switcher = levels.map((L) => `
      <div class="ls-level">
        <p class="ls-level-title">Level ${L.num} · ${esc(L.name)}</p>
        <ul>${byLevel(L.id).map((l) => `<li><a href="#/pelajaran/${l.id}"${l.id === lesson.id ? ' aria-current="page"' : ''}>
          <span class="ls-no">${pad(l.no)}</span><span class="ls-title">${esc(l.title)}</span><span class="ls-state">${store.isDone(l.id) ? CHECK + '<span class="visually-hidden">selesai</span>' : ''}</span></a></li>`).join('')}</ul>
      </div>`).join('');

    const panelHead = (s, desc, extra = '') => `
      <header class="panel-head">
        <div>
          <p class="panel-kicker">Langkah ${steps.indexOf(s) + 1} dari ${steps.length}</p>
          <h2 id="ph-${s}">${STEP_INFO[s].title}</h2>
          <p class="panel-desc">${desc}</p>
        </div>
        ${extra}
      </header>`;

    const materiPanel = `
      <section class="panel" data-panel="materi" aria-labelledby="ph-materi" hidden>
        ${panelHead('materi', `${subs.length} bagian pendek. Baca satu bagian, lalu tekan Berikutnya.`,
          '<button class="btn btn-ghost btn-sm" type="button" data-print><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v7.5M4.8 7L8 10.2 11.2 7M3 12.5h10"/></svg>Simpan PDF</button>')}
        <div class="reader">
          <nav class="reader-toc" aria-label="Sub-materi">
            <div class="toc-head"><p class="reader-toc-title">Sub-materi</p><span class="toc-progress" data-toc-progress></span></div>
            <div class="toc-bar" aria-hidden="true">${subs.map(() => '<i></i>').join('')}</div>
            <button type="button" class="toc-toggle" aria-expanded="false" aria-controls="toc-list">
              <span class="toc-toggle-n"></span><span class="toc-toggle-t"></span>
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>
            </button>
            <ol id="toc-list">${subs.map((s, i) => `<li><button type="button" data-sub="${i}"><span class="toc-n">${pad(i + 1)}</span><span class="toc-t">${esc(s.title)}</span><span class="toc-check">${CHECK}</span></button></li>`).join('')}</ol>
          </nav>
          <div class="reader-main">
            <div class="reader-subs"></div>
            <div class="reader-nav">
              <button class="btn btn-ghost" type="button" data-sub-prev aria-label="Sub-materi sebelumnya">${ARROW_L}<span class="rn-label">Sebelumnya</span></button>
              <span class="reader-count" aria-live="polite"></span>
              <button class="btn btn-primary" type="button" data-sub-next><span class="rn-next"><small>Berikutnya</small><span data-next-title></span></span> ${ARROW}</button>
              <a class="btn btn-primary" data-sub-done href="${nextStepOf('materi') ? `${base}/${nextStepOf('materi')}` : base}" hidden>${nextStepOf('materi') ? `Lanjut ke ${STEP_INFO[nextStepOf('materi')].name}` : 'Selesai'} ${ARROW}</a>
            </div>
          </div>
        </div>
      </section>`;

    const latihanPanel = steps.includes('latihan') ? `
      <section class="panel" data-panel="latihan" aria-labelledby="ph-latihan" hidden>
        ${panelHead('latihan', `${lesson.exercises.length} soal. Kerjakan langsung di lembar seperti di Excel, lalu tekan Periksa.`, '<span class="panel-count" data-ex-count></span>')}
        <ol class="how" aria-label="Cara mengerjakan">
          <li><span>1</span><p>Lihat <b>Hasil yang diharapkan</b>, lalu klik sel kuning dan ketik rumusnya. Bisa juga lewat bilah <b>fx</b>.</p></li>
          <li><span>2</span><p>Sel data dikunci. Sel kosong lain boleh kamu pakai untuk mencoba-coba.</p></li>
          <li><span>3</span><p>Tekan Periksa. Kalau rumus perlu disalin ke bawah, cukup isi sel pertama.</p></li>
        </ol>
        ${lesson.exercises.length > 1 ? `<div class="ex-tabs" role="tablist" aria-label="Pilih soal">${lesson.exercises.map((ex, i) => `<button type="button" role="tab" id="ext-${i}" aria-controls="ex-${i}" data-ex-tab="${i}"><span class="ex-tab-n">${i + 1}</span><span class="ex-tab-t">${esc(ex.title)}</span>${CHECK}</button>`).join('')}</div>` : ''}
        ${lesson.exercises.map((ex, i) => exerciseHTML(ex, i, lesson.exercises.length, i < lesson.exercises.length - 1
          ? `<button class="btn btn-ghost btn-sm" type="button" data-ex-go="${i + 1}">Soal berikutnya ${ARROW}</button>`
          : goNext('latihan'))).join('')}
      </section>` : '';

    const kuisPanel = steps.includes('kuis') ? `
      <section class="panel" data-panel="kuis" aria-labelledby="ph-kuis" hidden>
        ${panelHead('kuis', `${lesson.quiz.length} pertanyaan pilihan ganda. Pilih jawaban, penjelasannya muncul langsung. Boleh dicoba lagi kalau belum tepat.`, '<span class="panel-count" data-quiz-count></span>')}
        <div class="quiz">
        ${lesson.quiz.map((q, i) => `
          <fieldset class="quiz-q" data-q="${i}">
            <legend><span class="quiz-n">${i + 1}</span><span>${esc(q.q)}</span></legend>
            <div class="quiz-opts">${q.options.map((o, j) => `
              <label class="quiz-opt"><input type="radio" name="q-${i}" value="${j}"><span class="quiz-key" aria-hidden="true">${'ABCDE'[j]}</span><span>${esc(o)}</span></label>`).join('')}</div>
            <div class="feedback" role="status" aria-live="polite"></div>
          </fieldset>`).join('')}
        </div>
      </section>` : '';

    main.innerHTML = `
      <div class="lesson-page">
        <header class="lesson-hero">
          <div class="container lh-inner">
            <div class="lh-copy">
              <nav class="crumbs" aria-label="Lokasi"><a href="#/belajar">Belajar</a><span aria-hidden="true">/</span><a href="#/belajar/${lv.id}">Level ${lv.num} · ${esc(lv.name)}</a></nav>
              <p class="lh-no">Pelajaran ${pad(lesson.no)}<span> / ${lessons.length}</span></p>
              <h1 tabindex="-1">${esc(lesson.title)}</h1>
              <p class="lh-summary">${esc(lesson.summary)}</p>
              <ul class="lh-facts">
                <li>${lesson.minutes} menit</li>
                <li>${subs.length} sub-materi</li>
                ${lesson.exercises.length ? `<li>${lesson.exercises.length} latihan</li>` : ''}
                ${lesson.quiz.length ? `<li>${lesson.quiz.length} kuis</li>` : ''}
              </ul>
            </div>
            <details class="lh-goals">
              <summary><span>Setelah pelajaran ini kamu bisa</span><small>${lesson.goals.length} tujuan</small><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg></summary>
              <ul>${lesson.goals.map((g) => `<li>${CHECK}<span>${esc(g)}</span></li>`).join('')}</ul>
            </details>
          </div>
        </header>
        <nav class="stepper" aria-label="Tahapan pelajaran">
          <div class="container stepper-inner">
            <ol class="stepper-list" style="--n:${steps.length}">${steps.map((s, i) => `<li>
              <a class="step" href="${base}/${s}" data-step="${s}">
                <span class="step-dot"><span class="step-n">${i + 1}</span>${CHECK}</span>
                <span class="step-label"><strong>${STEP_INFO[s].name}</strong><small data-step-meta="${s}"></small></span>
              </a></li>`).join('')}</ol>
            <details class="lesson-switch">
              <summary><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 4h11M2.5 8h11M2.5 12h7"/></svg><span>Semua pelajaran</span></summary>
              <div class="ls-panel">${switcher}</div>
            </details>
          </div>
        </nav>
        <div class="container lesson-body">
          ${materiPanel}
          ${latihanPanel}
          ${kuisPanel}
          <div class="complete" data-complete></div>
          <section class="notes" aria-labelledby="notes-t">
            <div class="notes-head">
              <h2 id="notes-t">Catatan pribadi</h2>
              <span class="notes-status" aria-live="polite"></span>
            </div>
            <label class="notes-desc" for="notes-input">Tulis rumus atau hal yang ingin kamu ingat dari pelajaran ini. Tersimpan otomatis di peramban ini.</label>
            <textarea id="notes-input" class="notes-input" rows="4" maxlength="4000" placeholder="Contoh: SUMIF(range, kriteria, sum_range). Ingat kunci range dengan $ sebelum disalin."></textarea>
          </section>
          <nav class="pager" aria-label="Pelajaran lain">
            ${prev ? `<a href="#/pelajaran/${prev.id}"><span>${ARROW_L} Sebelumnya</span><strong>${esc(prev.title)}</strong></a>` : '<span></span>'}
            ${next ? `<a class="next" href="#/pelajaran/${next.id}"><span>Berikutnya ${ARROW}</span><strong>${esc(next.title)}</strong></a>` : ''}
          </nav>
        </div>
      </div>`;

    const panels = Object.fromEntries([...main.querySelectorAll('[data-panel]')].map((p) => [p.dataset.panel, p]));
    const stepLinks = [...main.querySelectorAll('.step')];
    const completeEl = main.querySelector('[data-complete]');
    const switchEl = main.querySelector('.lesson-switch');
    let current = null;
    let autoBlocked = false;
    let baruMenyala = false; // Pelajaran baru saja tuntas: bintangnya dianimasikan sekali saat panelnya terlihat.
    const inited = {};

    /* ----- Catatan pribadi ----- */
    const notesInput = main.querySelector('#notes-input');
    const notesStatus = main.querySelector('.notes-status');
    notesInput.value = notes.get(lesson.id);
    let notesTimer = null;
    const saveNotes = () => {
      clearTimeout(notesTimer);
      notesTimer = null;
      notesStatus.textContent = notes.set(lesson.id, notesInput.value) ? 'Tersimpan' : 'Gagal menyimpan: penyimpanan peramban penuh atau dimatikan';
    };
    notesInput.addEventListener('input', () => {
      notesStatus.textContent = 'Menyimpan…';
      clearTimeout(notesTimer);
      notesTimer = setTimeout(saveNotes, 500);
    });
    notesInput.addEventListener('blur', () => { if (notesTimer) saveNotes(); });
    onLeave(() => { if (notesTimer) saveNotes(); });

    // Tutup daftar pelajaran saat klik di luar.
    const onDocClick = (e) => { if (switchEl.open && !switchEl.contains(e.target)) switchEl.open = false; };
    document.addEventListener('click', onDocClick);
    onLeave(() => document.removeEventListener('click', onDocClick));

    /* ----- Status tahapan ----- */

    function stepMeta(s) {
      if (s === 'materi') return stepDone(lesson, s) ? 'Selesai' : `${subs.length} bagian`;
      if (s === 'latihan') {
        const n = lesson.exercises.filter((_, i) => store.solved(lesson.id, i)).length;
        return `${n}/${lesson.exercises.length} benar`;
      }
      const n = lesson.quiz.filter((q, i) => store.quizAns(lesson.id, i) === q.answer).length;
      return `${n}/${lesson.quiz.length} benar`;
    }

    function refresh() {
      stepLinks.forEach((a) => {
        const s = a.dataset.step;
        a.classList.toggle('is-done', stepDone(lesson, s));
        a.querySelector('[data-step-meta]').textContent = stepMeta(s);
      });
      const exC = main.querySelector('[data-ex-count]');
      if (exC) exC.textContent = stepMeta('latihan');
      const qC = main.querySelector('[data-quiz-count]');
      if (qC) qC.textContent = stepMeta('kuis');
      main.querySelectorAll('[data-ex-tab]').forEach((b) => b.classList.toggle('is-solved', !!store.solved(lesson.id, Number(b.dataset.exTab))));

      const allDone = steps.every((s) => stepDone(lesson, s));
      // XP pelajaran tuntas hanya dari menyelesaikan semua langkah, bukan dari tanda manual.
      if (allDone) Points.award(`done:${lesson.id}`);
      if (allDone && !store.isDone(lesson.id) && !autoBlocked) {
        store.setDone(lesson.id, true);
        baruMenyala = true;
        updateNavProgress();
        refreshSwitcher();
      }
      renderComplete(allDone);
    }

    function refreshSwitcher() {
      main.querySelectorAll('.ls-panel a').forEach((a) => {
        const lid = a.getAttribute('href').split('/').pop();
        a.querySelector('.ls-state').innerHTML = store.isDone(lid) ? CHECK + '<span class="visually-hidden">selesai</span>' : '';
      });
    }

    function renderComplete(allDone) {
      const done = store.isDone(lesson.id);
      const segar = baruMenyala;
      completeEl.hidden = current !== steps[steps.length - 1];
      if (!completeEl.hidden) baruMenyala = false;
      completeEl.classList.toggle('is-done', done);
      const nextLink = next ? `<a class="btn btn-primary" href="#/pelajaran/${next.id}">Lanjut ke pelajaran ${pad(next.no)} ${ARROW}</a>` : `<a class="btn btn-primary" href="#/tantangan">Coba Tantangan ${ARROW}</a>`;
      if (done) {
        const rasi = byLevel(lesson.level).map((l) => ({ done: store.isDone(l.id) }));
        completeEl.innerHTML = `${global.SelarasPeta.rasi(rasi, byLevel(lesson.level).findIndex((l) => l.id === lesson.id), '#4BE39B', segar, levels.findIndex((v) => v.id === lesson.level))}
          <div class="complete-copy"><h2>Pelajaran ${pad(lesson.no)} selesai, satu bintang menyala</h2><p>${rasi.filter((l) => l.done).length} dari ${rasi.length} bintang Level ${esc(levels.find((v) => v.id === lesson.level).name)} sudah menyala.${allDone ? '' : ' Pelajaran ini kamu tandai selesai sendiri.'} ${next ? `Berikutnya: <strong>${esc(next.title)}</strong>.` : 'Ini pelajaran terakhir. Lanjutkan bereksperimen di Lab.'}</p></div>
          <div class="complete-actions"><button class="btn btn-quiet btn-sm" type="button" data-undone>Batalkan tanda selesai</button>${nextLink}</div>`;
      } else {
        const left = steps.filter((s) => !stepDone(lesson, s)).map((s) => STEP_INFO[s].name);
        completeEl.innerHTML = `<div class="complete-copy"><h2>Hampir selesai</h2><p>Pelajaran ditandai selesai otomatis setelah semua langkah tuntas${left.length ? `. Belum tuntas: ${left.join(', ')}` : ''}. Kamu juga bisa menandainya sendiri.</p></div>
          <div class="complete-actions"><button class="btn btn-ghost" type="button" data-done>Tandai selesai</button></div>`;
      }
    }

    completeEl.addEventListener('click', (e) => {
      if (e.target.closest('[data-done]')) { store.setDone(lesson.id, true); autoBlocked = false; baruMenyala = true; }
      else if (e.target.closest('[data-undone]')) { store.setDone(lesson.id, false); autoBlocked = true; }
      else return;
      updateNavProgress();
      refreshSwitcher();
      refresh();
      const btn = completeEl.querySelector('button');
      if (btn) btn.focus();
    });

    /* ----- Langkah 1: Materi ----- */

    /** Membuka dialog cetak untuk seluruh materi; di sana bisa pilih "Simpan sebagai PDF". */
    function printMateri() {
      const oldTitle = document.title;
      const root = document.documentElement;
      const oldTheme = root.dataset.theme;
      root.dataset.theme = 'light'; // Kertasnya putih, jadi tinta mode gelap tidak akan terbaca.
      document.body.classList.add('is-printing-materi');
      document.title = `Selaras - ${pad(lesson.no)} - ${lesson.title}`;
      global.addEventListener('afterprint', () => {
        document.body.classList.remove('is-printing-materi');
        document.title = oldTitle;
        if (oldTheme) root.dataset.theme = oldTheme; else delete root.dataset.theme;
      }, { once: true });
      global.print();
    }

    let subIndex = 0;
    const subKey = (k) => `sub:${lesson.id}:${k}`;
    // Sub-materi yang XP-nya sudah didapat dianggap sudah dibaca (bertahan antarkunjungan).
    const seen = new Set(subs.map((_, k) => k).filter((k) => Points.has(subKey(k))));
    function initMateri() {
      const host = panels.materi.querySelector('.reader-subs');
      subs.forEach((s, i) => {
        const sec = document.createElement('section');
        sec.className = 'sub';
        sec.dataset.subPanel = i;
        sec.hidden = true;
        sec.setAttribute('aria-labelledby', `sub-${i}-t`);
        const M = global.Mascot;
        const pose = i === 0 ? 'wave' : i === subs.length - 1 ? 'cheer' : 'point';
        sec.innerHTML = `<header class="sub-head">${M ? M.svg(pose, { className: 'sub-mascot' }) : ''}<div><p class="sub-kicker">Sub-materi ${i + 1} dari ${subs.length}</p><h3 class="sub-title" id="sub-${i}-t" tabindex="-1">${esc(s.title)}</h3></div></header><div class="prose"></div>`;
        const prose = sec.querySelector('.prose');
        s.nodes.forEach((n) => prose.appendChild(n));
        // Catatan dan peringatan diberi wajah maskot supaya mudah dikenali saat membaca cepat.
        if (M) prose.querySelectorAll('.note').forEach((n) => { n.classList.add('has-mascot'); n.insertAdjacentHTML('afterbegin', M.svg(n.classList.contains('note--warn') ? 'think' : 'point', { className: 'note-mascot' })); });
        const words = (prose.textContent.match(/\S+/g) || []).length;
        sec.querySelector('.sub-kicker').insertAdjacentHTML('beforeend', `<span class="sub-time"> · ±${Math.max(1, Math.round(words / 180))} menit baca</span>`);
        host.appendChild(sec);
      });
      XL.mountWidgets(host);
      XL.mountFigures(host);
      XL.mountDemos(host, (global.DEMOS && global.DEMOS[lesson.id]) || []);
      panels.materi.querySelector('[data-print]').addEventListener('click', printMateri);
      const toc = panels.materi.querySelector('.reader-toc');
      const tocToggle = toc.querySelector('.toc-toggle');
      const setTocOpen = (open) => { toc.classList.toggle('is-open', open); tocToggle.setAttribute('aria-expanded', String(open)); };
      tocToggle.addEventListener('click', () => setTocOpen(!toc.classList.contains('is-open')));
      toc.addEventListener('keydown', (e) => { if (e.key === 'Escape' && toc.classList.contains('is-open')) { setTocOpen(false); tocToggle.focus(); } });
      panels.materi.addEventListener('click', (e) => {
        const b = e.target.closest('[data-sub]');
        if (b) { setTocOpen(false); showSub(Number(b.dataset.sub), true); return; }
        if (e.target.closest('[data-sub-prev]')) showSub(subIndex - 1, true);
        if (e.target.closest('[data-sub-next]')) showSub(subIndex + 1, true);
      });
      // Dari halaman Belajar bisa langsung menuju sub-materi tertentu.
      const start = pendingSub && pendingSub.id === lesson.id ? Math.min(pendingSub.i, subs.length - 1) : 0;
      pendingSub = null;
      subIndex = start;
      showSub(start, false);
    }

    function showSub(i, focus) {
      if (i < 0 || i >= subs.length) return;
      // Sub-materi dianggap selesai saat kamu lanjut ke sub-materi sesudahnya;
      // sub-materi terakhir selesai begitu dibuka (sama dengan tanda langkah Materi).
      if (i > subIndex) Points.award(subKey(subIndex));
      if (i === subs.length - 1) Points.award(subKey(i));
      subIndex = i;
      seen.add(i);
      panels.materi.querySelectorAll('[data-sub-panel]').forEach((el) => { el.hidden = Number(el.dataset.subPanel) !== i; });
      panels.materi.querySelectorAll('[data-sub]').forEach((b) => {
        const k = Number(b.dataset.sub);
        if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
        b.classList.toggle('is-seen', seen.has(k) || store.stepFlag(lesson.id, 'materi'));
      });
      const last = i === subs.length - 1;
      panels.materi.querySelector('[data-sub-prev]').disabled = i === 0;
      panels.materi.querySelector('[data-sub-next]').hidden = last;
      if (!last) panels.materi.querySelector('[data-next-title]').textContent = subs[i + 1].title;
      panels.materi.querySelector('[data-sub-done]').hidden = !last;
      panels.materi.querySelector('.reader-count').textContent = `${i + 1} / ${subs.length}`;
      const allSeen = store.stepFlag(lesson.id, 'materi');
      const read = allSeen ? subs.length : seen.size;
      panels.materi.querySelectorAll('.toc-bar i').forEach((seg, k) => {
        seg.classList.toggle('is-seen', allSeen || seen.has(k));
        seg.classList.toggle('is-current', k === i);
      });
      panels.materi.querySelector('[data-toc-progress]').textContent = `${read} dari ${subs.length} dibaca`;
      panels.materi.querySelector('.toc-toggle-n').textContent = `${pad(i + 1)} / ${pad(subs.length)}`;
      panels.materi.querySelector('.toc-toggle-t').textContent = subs[i].title;
      const active = panels.materi.querySelector(`[data-sub-panel="${i}"]`);
      if (!reduceMotion()) { active.classList.remove('is-entering'); void active.offsetWidth; active.classList.add('is-entering'); }
      if (last && store.setStepFlag(lesson.id, 'materi')) refresh();
      if (focus) {
        scrollToSteps();
        active.querySelector('.sub-title').focus({ preventScroll: true });
      }
    }

    /* ----- Langkah 2: Latihan ----- */

    let exIndex = 0;
    function initLatihan() {
      lesson.exercises.forEach((ex, i) => setupExercise(lesson, ex, i, panels.latihan.querySelector(`[data-ex="${i}"]`), refresh));
      panels.latihan.addEventListener('click', (e) => {
        const t = e.target.closest('[data-ex-tab]');
        if (t) { showEx(Number(t.dataset.exTab)); return; }
        const g = e.target.closest('[data-ex-go]');
        if (g) { showEx(Number(g.dataset.exGo)); scrollToSteps(); const sc = panels.latihan.querySelector(`[data-ex="${exIndex}"] .sheet-scroll`); if (sc) sc.focus({ preventScroll: true }); }
      });
      const tabs = [...panels.latihan.querySelectorAll('[data-ex-tab]')];
      tabs.forEach((t, k) => t.addEventListener('keydown', (e) => {
        let to = null;
        if (e.key === 'ArrowRight') to = (k + 1) % tabs.length;
        if (e.key === 'ArrowLeft') to = (k - 1 + tabs.length) % tabs.length;
        if (to === null) return;
        e.preventDefault();
        showEx(to);
        tabs[to].focus();
      }));
      const firstOpen = lesson.exercises.findIndex((_, i) => !store.solved(lesson.id, i));
      showEx(firstOpen < 0 ? 0 : firstOpen);
    }

    function showEx(i) {
      exIndex = i;
      panels.latihan.querySelectorAll('[data-ex]').forEach((el) => { el.hidden = Number(el.dataset.ex) !== i; });
      panels.latihan.querySelectorAll('[data-ex-tab]').forEach((b) => {
        const on = Number(b.dataset.exTab) === i;
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        b.tabIndex = on ? 0 : -1;
      });
    }

    /* ----- Langkah 3: Kuis ----- */

    function initKuis() {
      panels.kuis.querySelectorAll('[data-q]').forEach((el, i) => setupQuiz(lesson, i, el, refresh));
    }

    const INIT = { materi: initMateri, latihan: initLatihan, kuis: initKuis };

    function scrollToSteps() {
      // Stepper menempel (sticky), jadi posisinya sendiri tidak bisa dipakai.
      // Yang dihitung: posisi panel aktif tepat di bawah header + stepper.
      const bar = main.querySelector('.stepper');
      const header = document.querySelector('.site-header');
      const panel = panels[current];
      if (!panel) return;
      const offset = (header ? header.offsetHeight : 0) + (bar ? bar.offsetHeight : 0) + 24;
      const top = Math.max(0, panel.getBoundingClientRect().top + global.scrollY - offset);
      if (global.scrollY > top) global.scrollTo({ top, behavior: 'auto' });
    }

    function show(s, fromNav) {
      if (!steps.includes(s)) s = steps[0];
      current = s;
      Object.entries(panels).forEach(([k, p]) => { p.hidden = k !== s; });
      stepLinks.forEach((a) => {
        if (a.dataset.step === s) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
      });
      if (!inited[s]) { inited[s] = true; INIT[s](); }
      refresh();
      if (fromNav) {
        scrollToSteps();
        const h = panels[s].querySelector('.panel-head h2');
        h.setAttribute('tabindex', '-1');
        h.focus({ preventScroll: true });
      }
    }

    const firstOpenStep = store.isDone(lesson.id) ? steps[0] : (steps.find((s) => !stepDone(lesson, s)) || steps[0]);
    show(steps.includes(stepReq) ? stepReq : firstOpenStep, false);
    lessonPage = { id: lesson.id, show: (s) => show(s, true), title: lesson.title };
    onLeave(() => { lessonPage = null; });
    return lesson.title;
  }

  /* ---------- Latihan ---------- */

  function rangeCells(answer, fill) {
    const a = XL.parseAddress(answer);
    const b = fill ? XL.parseAddress(fill) : a;
    const out = [];
    for (let r = a.r; r <= b.r; r++) for (let c = a.c; c <= b.c; c++) out.push({ r, c });
    return { a, b, cells: out };
  }

  function sameValue(x, y) {
    if (XL.isErr(x) || XL.isErr(y)) return XL.isErr(x) && XL.isErr(y) && x.code === y.code;
    if (typeof x === 'number' && typeof y === 'number') return Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(x), Math.abs(y));
    const nx = x === null || x === undefined ? '' : x;
    const ny = y === null || y === undefined ? '' : y;
    return nx === ny;
  }

  function showValue(v, f) {
    if (v === null || v === undefined || v === '') return '(kosong)';
    const t = XL.SheetModel.format(v, f);
    return typeof v === 'string' && !XL.isErr(v) ? `"${t}"` : t;
  }

  /** Ukuran lembar minimal, supaya terasa seperti lembar Excel dan ada tempat mencoba-coba. */
  const SHEET_ROWS = 15;
  const SHEET_COLS = 12;

  function setupExercise(lesson, ex, index, el, onProgress) {
    const xpKey = `ex:${lesson.id}:${index}`;
    const target = rangeCells(ex.answer, ex.fill);
    const fmt = ex.answerFormat;
    const baseModel = () => buildModel(ex.data, ex.size, SHEET_ROWS, SHEET_COLS);
    // Sel jawaban sudah diberi format angka, sama seperti lembar kerja yang disiapkan guru.
    const preparedModel = () => {
      const m = baseModel();
      if (fmt) for (const { r, c } of target.cells) { const cell = m.getCell(r, c); m.setCell(r, c, cell ? cell.raw : '', fmt); }
      return m;
    };
    const base = preparedModel();
    const model = preparedModel();
    const inTarget = (r, c) => r >= target.a.r && r <= target.b.r && c >= target.a.c && c <= target.b.c;
    // Sel berisi data soal dikunci agar tidak terhapus; sisanya bebas dipakai.
    const isLocked = (r, c) => {
      if (inTarget(r, c)) return false;
      const cell = base.getCell(r, c);
      return !!(cell && cell.raw !== '');
    };

    const fb = el.querySelector('.feedback');
    let solved = !!store.solved(lesson.id, index);

    const view = new XL.SheetView(el.querySelector('.ex-sheet'), model, {
      editable: true,
      isLocked,
      colWidths: Array.from({ length: Math.max(...ex.data.map((r) => r.length)) }, (_, c) => (ex.widths || [])[c] || 96),
      defaultColWidth: 72,
      layoutKey: `ex:${lesson.id}:${index}`,
      chrome: { file: `${plain(ex.title)}.xlsx`, tab: 'Sheet1' },
      label: `Spreadsheet latihan ${lesson.no}.${index + 1}`,
      highlight: { r1: target.a.r, c1: target.a.c, r2: target.b.r, c2: target.b.c },
      initial: { r: target.a.r, c: target.a.c },
      onChange() {
        // Begitu lembar diubah setelah benar, tanda "benar" dilepas sampai diperiksa lagi.
        if (el.classList.contains('is-solved')) { el.classList.remove('is-solved'); setFeedback(null, ''); }
      },
    });
    // Begitu lembar tampil, geser ke sel jawaban; di HP kolomnya sering di luar layar.
    new ResizeObserver((_, ro) => {
      if (!view.scroll.clientWidth) return;
      ro.disconnect();
      view.scrollToActive();
    }).observe(view.scroll);

    const setFeedback = (kind, html) => {
      fb.className = 'feedback' + (kind ? ' feedback--' + kind : '');
      fb.innerHTML = html;
      if (kind === 'bad') bunyi('salah');
    };
    const markSolved = (v, celebrate) => {
      solved = v;
      el.classList.toggle('is-solved', v);
      if (v && celebrate) burst(el.querySelector('.ex-badge'));
    };
    const rawAt = (r, c) => {
      const cell = model.getCell(r, c);
      return cell && typeof cell.raw === 'string' ? cell.raw.trim() : (cell ? String(cell.raw) : '');
    };
    const copied = new Map();
    const copyToRange = (first) => {
      const f = XL.normalizeFormula(first);
      const changes = [];
      for (const { r, c } of target.cells) {
        if (r === target.a.r && c === target.a.c) continue;
        const raw = f[0] === '=' ? XL.shiftFormula(f, r - target.a.r, c - target.a.c) : f;
        changes.push({ r, c, raw, f: fmt || null });
        copied.set(r + ':' + c, raw);
      }
      if (changes.length) view.apply(changes);
    };
    const restoreBase = () => {
      copied.clear();
      const changes = [];
      for (let r = 0; r < model.rows; r++) {
        for (let c = 0; c < model.cols; c++) {
          const b = base.getCell(r, c);
          const cur = model.getCell(r, c);
          const braw = b ? b.raw : '';
          const craw = cur ? cur.raw : '';
          if (braw !== craw || (b ? b.f : null) != (cur ? cur.f : null)) changes.push({ r, c, raw: braw, f: b ? b.f : null, s: b ? b.s : null });
        }
      }
      if (changes.length) view.setCells(changes);
      view.undoStack = [];
      view.redoStack = [];
    };

    function validate(formula, addr, r, c) {
      let ast;
      try { ast = XL.parse(formula.slice(1)); } catch (err) {
        return `Rumus di <code>${addr}</code> belum bisa dibaca: ${esc(err.message)}`;
      }
      const used = XL.functionsUsed(ast);
      const missing = (ex.requires || []).filter((fn) => !used.has(fn));
      if (missing.length) return `Soal ini meminta kamu memakai ${missing.map((m) => `<code>${m}</code>`).join(' dan ')}.`;
      if (!XL.hasReference(ast)) return 'Rumusmu tidak merujuk sel mana pun. Ambil nilainya dari sel, jangan ketik angkanya langsung, supaya hasilnya ikut berubah saat data berubah.';
      if (formulaRefsCell(ast, r, c)) return `Rumus di <code>${addr}</code> merujuk dirinya sendiri. Itu membuat referensi melingkar.`;
      return null;
    }

    function check() {
      const { a } = target;
      const first = rawAt(a.r, a.c);
      if (!first) {
        setFeedback('info', `Sel <code>${ex.answer}</code> masih kosong. Klik sel itu, ketik rumusnya, lalu tekan Enter.`);
        view.select(a.r, a.c, false);
        view.scroll.focus({ preventScroll: true });
        return;
      }
      if (first[0] !== '=') {
        setFeedback('bad', `Isi <code>${ex.answer}</code> masih teks atau angka biasa. Rumus harus diawali tanda sama dengan, misalnya <code>=${esc(first)}</code>.`);
        return;
      }

      // Sel lain di rentang yang kosong (atau masih berisi salinan otomatis
      // dari percobaan sebelumnya) diisi ulang dari sel pertama.
      const auto = [];
      for (const { r, c } of target.cells) {
        if (r === a.r && c === a.c) continue;
        const cur = rawAt(r, c);
        if (!cur || copied.get(r + ':' + c) === cur) {
          const raw = XL.shiftFormula(XL.normalizeFormula(first), r - a.r, c - a.c);
          if (raw !== cur) auto.push({ r, c, raw, f: fmt || null });
        }
      }
      if (auto.length) { view.apply(auto); auto.forEach((ch) => copied.set(ch.r + ':' + ch.c, ch.raw)); }
      const autoFilled = auto.length;

      for (const { r, c } of target.cells) {
        const raw = rawAt(r, c);
        const addr = XL.toAddress(r, c);
        if (raw[0] !== '=') {
          setFeedback('bad', `<code>${addr}</code> berisi nilai ketikan, bukan rumus. Hapus isinya atau salin rumus dari <code>${ex.answer}</code>.`);
          return;
        }
        const problem = validate(XL.normalizeFormula(raw), addr, r, c);
        if (problem) { setFeedback('bad', problem); return; }
      }

      const expected = solvedModel(ex);
      model.recalc();
      let mismatch = null;
      for (const { r, c } of target.cells) {
        const ev = expected.valueAt(r, c);
        const av = model.valueAt(r, c);
        if (!sameValue(ev, av)) { mismatch = { r, c, ev, av }; break; }
      }

      const formula = XL.normalizeFormula(first);
      const note = autoFilled ? ` Rumus di <code>${ex.answer}</code> sudah disalin otomatis sampai <code>${ex.fill}</code>.` : '';
      if (!mismatch) {
        store.setSolved(lesson.id, index, formula);
        markSolved(true, true);
        Points.award(xpKey);
        setFeedback('ok', `<strong>Benar.</strong>${note} ${ex.explain || ''}`);
        onProgress();
        return;
      }
      const addr = XL.toAddress(mismatch.r, mismatch.c);
      const fAt = model.formatOf(mismatch.r, mismatch.c) || expected.formatOf(mismatch.r, mismatch.c);
      let msg = `Belum tepat. Di <code>${addr}</code> hasilnya ${esc(showValue(mismatch.av, fAt))}, seharusnya ${esc(showValue(mismatch.ev, fAt))}.`;
      if (XL.isErr(mismatch.av) && mismatch.av.message) msg += ` <br>${esc(mismatch.av.code)}: ${esc(mismatch.av.message)}`;
      const isFirst = mismatch.r === a.r && mismatch.c === a.c;
      if (!isFirst) {
        msg += ` <code>${ex.answer}</code> sudah benar, tapi di <code>${addr}</code> rumusnya menjadi <code>${esc(rawAt(mismatch.r, mismatch.c))}</code>. Cek apakah ada referensi yang perlu dikunci dengan <code>$</code>.`;
      }
      msg += note;
      markSolved(false);
      setFeedback('bad', msg);
      view.select(mismatch.r, mismatch.c, false);
    }

    // Satu pendengar untuk semua tombol, supaya tombol boleh diletakkan di mana saja dalam soal.
    el.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn || fb.contains(btn)) return;
      const act = btn.dataset.act;
      if (act === 'check') check();
      if (act === 'filldown') {
        const first = rawAt(target.a.r, target.a.c);
        if (!first) { setFeedback('info', `Isi dulu rumus di <code>${ex.answer}</code>, lalu tekan tombol ini lagi.`); return; }
        copyToRange(first);
        setFeedback('info', `Rumus di <code>${ex.answer}</code> disalin sampai <code>${ex.fill}</code>. Klik salah satu sel untuk melihat rumusnya bergeser.`);
      }
      if (act === 'hint' || act === 'solution') askUnlock(act);
      if (act === 'undo') view.undo();
      if (act === 'reset') {
        restoreBase();
        view.resetLayout();
        markSolved(false);
        setFeedback(null, '');
        view.select(target.a.r, target.a.c, false);
        view.scroll.focus({ preventScroll: true });
      }
    });

    /* Petunjuk (bertahap) dan kunci jawaban: gratis, tampil di pop-up supaya
       tata letak lembar kerja tidak ikut memanjang. */
    const hints = (Array.isArray(ex.hints) && ex.hints.length ? ex.hints : [ex.hint]).filter(Boolean);
    const solBtn = el.querySelector('[data-act="solution"]');
    let hintShown = 0;
    let solShown = false;
    let mode = 'hint';
    const cellsLabel = ex.fill ? `${ex.answer}:${ex.fill}` : ex.answer;
    const solutionCells = () => target.cells.map(({ r, c }) => ({ r, c, raw: XL.shiftFormula(ex.solution, r - target.a.r, c - target.a.c), f: fmt || undefined }));
    const dlg = document.createElement('dialog');
    dlg.className = 'dlg help-dlg';
    dlg.setAttribute('aria-labelledby', `${xpKey}-hd`);
    el.appendChild(dlg);

    function renderHelp() {
      let pose = 'point'; let eyebrow = 'Petunjuk'; let body = ''; let foot = '';
      if (mode === 'hint') {
        eyebrow = hints.length > 1 ? `Petunjuk ${hintShown} dari ${hints.length}` : 'Petunjuk';
        body = hints.length === 1 ? `<p class="help-p">${esc(hints[0])}</p>`
          : `<ol class="help-hints">${hints.slice(0, hintShown).map((h, k) => `<li${k === hintShown - 1 ? ' class="is-new"' : ''}>${esc(h)}</li>`).join('')}</ol>`;
        foot = `${solShown ? '' : '<button class="btn btn-ghost btn-sm" type="button" data-help="to-key">Lihat kunci jawaban</button>'}
          ${hintShown < hints.length ? '<button class="btn btn-ghost btn-sm" type="button" data-help="more">Petunjuk berikutnya</button>' : ''}
          <button class="btn btn-primary btn-sm" type="button" data-help="close">Coba sekarang</button>`;
      } else if (mode === 'confirm') {
        pose = 'think'; eyebrow = 'Kunci jawaban';
        body = `<p class="help-p">Yakin mau lihat kuncinya sekarang? Kalau setelah itu jawabanmu benar, soal ini memberi <strong>${Points.afterSolution()} XP</strong>, bukan ${Points.amountFor(xpKey)} XP.</p>
          ${hintShown < hints.length ? '<p class="help-p help-soft">Masih ada petunjuk yang belum kamu buka. Coba itu dulu.</p>' : ''}`;
        foot = `${hintShown < hints.length ? '<button class="btn btn-ghost btn-sm" type="button" data-help="more">Buka petunjuk</button>' : '<button class="btn btn-ghost btn-sm" type="button" data-help="close">Coba dulu</button>'}
          <button class="btn btn-primary btn-sm" type="button" data-help="sol-yes">Tampilkan kunci</button>`;
      } else {
        pose = 'cheer'; eyebrow = `Kunci jawaban · sel ${cellsLabel}`;
        body = `<code class="help-code">${esc(ex.solution)}</code>
          ${ex.explain ? `<p class="help-p">${ex.explain}</p>` : ''}
          <p class="help-note">Rumus lain yang hasilnya sama juga diterima.${ex.fill ? ` Cukup isi ${ex.answer}, lalu salin sampai ${ex.fill}.` : ''}</p>`;
        foot = `<button class="btn btn-ghost btn-sm" type="button" data-help="close">Tutup</button>
          <button class="btn btn-primary btn-sm" type="button" data-help="paste">Tempel ke lembar</button>`;
      }
      dlg.innerHTML = `<div class="dlg-card help-card${mode === 'key' ? ' is-key' : ''}">
          <header class="help-head">
            ${global.Mascot ? global.Mascot.svg(pose, { className: 'help-mascot' }) : ''}
            <div class="help-head-t"><p class="help-k">${eyebrow}</p><h2 class="help-title" id="${xpKey}-hd">${esc(ex.title)}</h2></div>
            <button class="help-x" type="button" data-help="close" aria-label="Tutup">${'×'}</button>
          </header>
          <div class="help-body">${body}</div>
          <div class="dlg-actions help-actions">${foot}</div>
        </div>`;
    }
    function openDlg() {
      renderHelp();
      if (!dlg.open) dlg.showModal();
      const primary = dlg.querySelector('.help-actions .btn-primary');
      if (primary) primary.focus();
    }
    function closeDlg() { if (dlg.open) dlg.close(); }
    async function openSolution() {
      solShown = true;
      mode = 'key';
      openDlg();
      try { await Points.spend(xpKey, 'solution'); } catch (e) { /* tetap tampil di perangkat ini */ }
    }
    function askUnlock(kind) {
      if (kind === 'hint') {
        if (hintShown < hints.length) hintShown++;
        mode = 'hint';
        openDlg();
        return;
      }
      // Soal yang sudah benar atau kuncinya pernah dibuka: langsung tampilkan.
      if (solShown || solved || Points.has(xpKey) || Points.unlocked(xpKey, 'solution')) { openSolution(); return; }
      mode = 'confirm';
      openDlg();
    }
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) { closeDlg(); return; } // klik di luar kartu
      const b = e.target.closest('[data-help]');
      if (!b) return;
      const act = b.dataset.help;
      if (act === 'close') closeDlg();
      if (act === 'more') { if (hintShown < hints.length) hintShown++; mode = 'hint'; openDlg(); }
      if (act === 'to-key') askUnlock('solution');
      if (act === 'sol-yes') openSolution();
      if (act === 'paste') {
        closeDlg();
        view.setCells(solutionCells());
        view.select(target.a.r, target.a.c, false);
        setFeedback('info', 'Kunci sudah ditempel. Tekan tombol periksa untuk menyelesaikan soal ini.');
      }
    });
    dlg.addEventListener('close', () => { if (solBtn && mode === 'key') solBtn.textContent = 'Lihat kunci lagi'; });

    const saved = store.solved(lesson.id, index);
    if (saved) {
      const changes = target.cells.map(({ r, c }) => ({ r, c, raw: XL.shiftFormula(saved, r - target.a.r, c - target.a.c), f: fmt || undefined }));
      view.setCells(changes);
      markSolved(true);
      setFeedback('ok', `<strong>Sudah benar sebelumnya.</strong> ${ex.explain || ''}`);
    }
    return { solved: () => solved };
  }

  function formulaRefsCell(ast, r, c) {
    let hit = false;
    (function walk(n) {
      if (!n || hit || typeof n !== 'object') return;
      if (n.t === 'ref' && n.r === r && n.c === c) { hit = true; return; }
      if (n.t === 'range' && r >= n.r1 && r <= n.r2 && c >= n.c1 && c <= n.c2) { hit = true; return; }
      for (const k in n) {
        const v = n[k];
        if (Array.isArray(v)) v.forEach(walk);
        else if (v && typeof v === 'object') walk(v);
      }
    })(ast);
    return hit;
  }

  /* ---------- Kuis ---------- */

  function setupQuiz(lesson, i, el, onProgress) {
    const q = lesson.quiz[i];
    const fb = el.querySelector('.feedback');
    const opts = [...el.querySelectorAll('.quiz-opt')];

    function show(choice, announce) {
      opts.forEach((o, j) => {
        o.classList.toggle('is-correct', choice !== null && j === q.answer && choice === q.answer);
        o.classList.toggle('is-wrong', choice !== null && j === choice && choice !== q.answer);
        o.querySelector('input').checked = j === choice;
      });
      if (choice === null) { fb.className = 'feedback'; fb.innerHTML = ''; return; }
      const ok = choice === q.answer;
      fb.className = 'feedback ' + (ok ? 'feedback--ok' : 'feedback--bad');
      fb.innerHTML = ok ? `<strong>Benar.</strong> ${esc(q.explain)}` : 'Belum tepat. Baca lagi pertanyaannya dan coba pilihan lain.';
      if (!announce) fb.setAttribute('aria-live', 'polite');
    }
    el.addEventListener('change', (e) => {
      const input = e.target.closest('input[type="radio"]');
      if (!input) return;
      const choice = Number(input.value);
      store.setQuiz(lesson.id, i, choice);
      show(choice, true);
      if (choice !== q.answer) bunyi('salah');
      if (choice === q.answer) { burst(input.closest('.quiz-opt').querySelector('.quiz-key')); Points.award(`q:${lesson.id}:${i}`); }
      onProgress();
    });
    show(store.quizAns(lesson.id, i), false);
  }

  /* ------------------------------------------------------------------ */
  /* Halaman: Latihan harian                                             */
  /* ------------------------------------------------------------------ */

  const DAILY_KEY = 'xlbelajar:daily';
  /** Semua soal latihan dari level yang terbuka untuk pengguna saat ini. */
  function dailyPool() {
    const out = [];
    for (const l of lessons) {
      if (!lessonOpen(l)) continue;
      l.exercises.forEach((ex, i) => out.push({ lesson: l, ex, i, key: `${l.id}:${i}` }));
    }
    return out;
  }
  function dailyHash(t) {
    let h = 2166136261;
    for (let k = 0; k < t.length; k++) { h ^= t.charCodeAt(k); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  /** Soal hari ini: tetap sama sepanjang hari, diutamakan yang belum pernah dijawab benar. */
  function dailyPick(pool, forceNew) {
    const today = Gamify.dayKey();
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(DAILY_KEY) || 'null'); } catch (e) { saved = null; }
    const found = saved && saved.day === today && pool.find((p) => p.key === saved.key);
    if (found && !forceNew) return found;
    const open = pool.filter((p) => !store.solved(p.lesson.id, p.i));
    const from = (open.length ? open : pool).filter((p) => !found || p.key !== found.key);
    const list = from.length ? from : pool;
    const pick = forceNew
      ? list[Math.floor(Math.random() * list.length)]
      : list[dailyHash(today + (store.uid || '')) % list.length];
    try { localStorage.setItem(DAILY_KEY, JSON.stringify({ day: today, key: pick.key })); } catch (e) { /* abaikan */ }
    return pick;
  }

  function viewDaily(forceNew) {
    const pool = dailyPool();
    if (!pool.length) return viewNotFound();
    const pick = dailyPick(pool, forceNew);
    const { lesson, ex, i } = pick;
    const lv = levelOf(lesson.level);
    const solvedCount = () => pool.filter((p) => store.solved(p.lesson.id, p.i)).length;
    const lockedLevels = levels.filter((L) => Auth && !Auth.canAccessLevel(L.id));
    main.innerHTML = `
      <div class="container daily">
        ${pageHero({ kind: 'harian', title: 'Satu soal, setiap hari.', lede: 'Soal diambil dari pelajaran yang terbuka untukmu dan diutamakan yang belum pernah kamu jawab benar. Soalnya tetap sama sampai besok, kecuali kamu memilih soal lain.' })}
        <div class="daily-meta">
          <p class="daily-from"><span>Dari pelajaran</span> <a href="#/pelajaran/${lesson.id}/materi">${pad(lesson.no)} · ${esc(lesson.title)}</a> <span class="daily-lv">Level ${lv.num} · ${esc(lv.name)}</span></p>
          <p class="daily-stat" aria-live="polite"></p>
          <button class="btn btn-ghost btn-sm" type="button" data-daily-new>Soal lain</button>
        </div>
        <h2 class="visually-hidden">Soal hari ini</h2>
        ${exerciseHTML(ex, i, 1, `<a class="btn btn-ghost btn-sm" href="#/pelajaran/${lesson.id}/latihan">Latihan lain di pelajaran ini ${ARROW}</a>`, { idPrefix: 'dx', single: true, visible: true })}
        ${lockedLevels.length ? `<p class="daily-note">${LOCK}<span>Soal dari level ${lockedLevels.map((L) => esc(L.name)).join(' dan ')} ikut muncul setelah level itu terbuka. <a href="#/excel/harga">Lihat paket</a></span></p>` : ''}
      </div>`;
    const stat = main.querySelector('.daily-stat');
    const renderStat = () => { stat.textContent = `${solvedCount()} dari ${pool.length} soal yang terbuka sudah kamu jawab benar`; };
    renderStat();
    setupExercise(lesson, ex, i, main.querySelector('.exercise'), () => { renderStat(); updateNavProgress(); });
    main.querySelector('[data-daily-new]').addEventListener('click', () => {
      runTeardown();
      viewDaily(true);
      main.querySelector('h1').focus({ preventScroll: true });
    });
    return 'Latihan harian';
  }

  /* ------------------------------------------------------------------ */
  /* Ruang kerja soal: panel soal di kiri, lembar kerja di kanan.         */
  /* Dipakai Latihan per fungsi dan Tantangan.                            */
  /* ------------------------------------------------------------------ */

  const lvTag = (lv) => `<span class="tag tag-lv is-${lv.toLowerCase()}">${lv}</span>`;
  const plain = (html) => String(html).replace(/<[^>]+>/g, '');
  const fmtDay = (d) => new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  /**
   * Status langganan pengguna dalam satu kartu ringkas.
   * @param {string} lockedNote kalimat untuk pengguna paket Gratis, mis. "90 tantangan lain butuh paket Pro."
   */
  function planStatusHTML(lockedNote) {
    const user = Auth && Auth.user();
    let name; let note; let link;
    if (!user) {
      name = 'Belum masuk';
      note = 'Progres tersimpan di perangkat ini saja. Masuk agar progres dan XP tersimpan di akunmu.';
      link = `<a class="pt-card-link" href="#/masuk">Masuk atau daftar ${ARROW}</a>`;
    } else if (Auth.plan() === 'free') {
      name = 'Paket Gratis';
      note = lockedNote;
      link = `<a class="pt-card-link" href="#/excel/harga">Lihat paket ${ARROW}</a>`;
    } else {
      const info = Auth.planInfo();
      name = `Paket ${info.name}`;
      note = Auth.isLifetime() ? 'Semua materi terbuka tanpa batas waktu.' : `Semua materi terbuka sampai ${fmtDay(Auth.planUntil())}.`;
      link = Auth.isLifetime() ? '' : `<a class="pt-card-link" href="#/akun">Kelola langganan ${ARROW}</a>`;
    }
    const pro = user && Auth.plan() !== 'free';
    return `<div class="plan-status${pro ? ' is-pro' : ''}">
      <p class="pt-card-t">Status langganan</p>
      <p class="plan-status-name"><span class="plan-dot" aria-hidden="true"></span>${esc(name)}</p>
      <p class="plan-status-note">${note}</p>
      ${link}
    </div>`;
  }

  const meterHTML = (done, total, label) => `<span class="meter" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><span style="width:${total ? Math.round((done / total) * 100) : 0}%"></span></span>`;

  /**
   * o: { kicker, crumbs, ex, tags, extra, pager, nextHtml }
   * Kelas .ex-sheet, .feedback, .ex-badge, .ex-tools, dan data-act dipakai setupExercise().
   */
  function workspaceHTML(o) {
    const { ex } = o;
    const cells = ex.fill ? `${ex.answer}:${ex.fill}` : ex.answer;
    return `
      <div class="ws-wrap">
        <nav class="crumbs ws-crumbs" aria-label="Lokasi">${o.crumbs}</nav>
        <article class="exercise ws" data-ex="0" aria-labelledby="ws-title">
          <section class="ws-panel">
            <p class="ws-tags">${o.tags}<span class="ex-badge">${CHECK} Benar</span></p>
            <h1 class="ws-title" id="ws-title" tabindex="-1">${esc(ex.title)}</h1>
            <div class="ws-story ex-prompt">${ex.prompt}</div>
            <dl class="ws-facts">
              <div><dt>Sel yang diisi</dt><dd><span class="ws-chip mono">${cells}</span></dd></div>
              ${(ex.requires || []).length ? `<div><dt>Fungsi wajib</dt><dd>${ex.requires.map((f) => `<span class="ws-chip mono">${f}</span>`).join('')}</dd></div>` : ''}
            </dl>
            ${expectedHTML(ex, false)}
            ${o.extra || ''}
            <div class="ws-help">
              <p class="ws-help-t">Bantuan${ex.hints ? ` · ${ex.hints.length} petunjuk` : ''}</p>
              <div class="ex-tools">
                <button class="btn btn-ghost btn-sm" type="button" data-act="hint">Petunjuk</button>
                <button class="btn btn-ghost btn-sm" type="button" data-act="solution">Lihat jawaban</button>
              </div>
            </div>
          </section>
          <section class="ws-work" aria-label="Lembar kerja">
            <div class="ws-top">
              <span class="ws-kicker">${o.kicker}</span>
              <div class="ws-nav">${o.pager || ''}</div>
            </div>
            <div class="ex-sheet"></div>
            <div class="ws-bottom">
              <div class="ws-mini">
                <button class="btn btn-quiet btn-sm" type="button" data-act="undo">Batalkan</button>
                <button class="btn btn-quiet btn-sm" type="button" data-act="reset">Mulai ulang</button>
              </div>
              <div class="ex-actions">
                ${ex.fill ? `<button class="btn btn-ghost" type="button" data-act="filldown">Salin sampai ${ex.fill}</button>` : ''}
                <button class="btn btn-primary" type="button" data-act="check" aria-describedby="ws-fb">Kirim jawaban</button>
              </div>
            </div>
            <div class="feedback" id="ws-fb" role="status" aria-live="polite"></div>
            <div class="ex-next">${o.nextHtml || ''}</div>
          </section>
        </article>
      </div>`;
  }

  function workspaceLocked(o, why) {
    return `
      <div class="ws-wrap">
        <nav class="crumbs ws-crumbs" aria-label="Lokasi">${o.crumbs}</nav>
        <div class="ws ws--locked">
          <section class="ws-panel">
            <p class="ws-tags">${o.tags}</p>
            <h1 class="ws-title" tabindex="-1">${esc(o.ex.title)}</h1>
            <p class="ws-story">${esc(plain(o.ex.prompt)).slice(0, 140)}…</p>
          </section>
          <section class="ws-work ws-lockbox">
            <div class="ws-top"><span class="ws-kicker">${o.kicker}</span><div class="ws-nav">${o.pager || ''}</div></div>
            <div class="ws-lock locked-main">
              <span class="locked-art" aria-hidden="true">${global.Mascot.scene('kunci')}</span>
              <h2>Khusus paket Pro</h2>
              <p>${why}</p>
              <p class="btns"><a class="btn btn-primary" href="#/excel/harga">Lihat paket</a>${o.freeLink || ''}</p>
            </div>
          </section>
        </div>
      </div>`;
  }

  /* ------------------------------------------------------------------ */
  /* Halaman: Latihan per fungsi                                          */
  /* ------------------------------------------------------------------ */

  const drillState = { q: '', access: 'all' };
  const drillFn = (slug) => (global.DRILLS ? global.DRILLS.fns.find((f) => f.slug === slug) : null);
  const isFreeFn = (fn) => FREE_LEVELS.includes(fn.level);
  /** Soal pertama tiap fungsi selalu terbuka; sisanya mengikuti akses level fungsinya. */
  const drillOpen = (fn, i) => i === 0 || !Auth || Auth.canAccessLevel(fn.level);
  const drillSolved = (fn) => fn.soal.filter((_, i) => store.solved(fn.id, i)).length;
  const roleName = (r) => (global.DRILLS && global.DRILLS.roles[r]) || r;

  /** Warna kategori bergilir (t1..t6) supaya daftar panjang punya penanda visual. */
  const toneOf = (i) => `t${(i % 6) + 1}`;

  /** Kepala halaman berwarna dengan maskot kecil di kanan (Latihan, Tantangan, Referensi, Dataset). */
  function pageHero({ kind, title, lede, facts = [], link = '' }) {
    return `<header class="ph ph--${kind}">
        <div class="ph-text">
          <h1 class="ph-title" tabindex="-1">${title}</h1>
          <p class="ph-lede">${lede}</p>
          ${facts.length ? `<ul class="ph-facts">${facts.map(([n, t]) => `<li><strong>${n}</strong><span>${t}</span></li>`).join('')}</ul>` : ''}
          ${link}
        </div>
        ${global.Mascot ? `<div class="ph-art">${global.Mascot.scene(kind)}</div>` : ''}
      </header>`;
  }

  function viewDrills() {
    const { categories, fns } = global.DRILLS;
    const nFree = fns.filter(isFreeFn).length;
    const solvedSoal = fns.reduce((n, f) => n + drillSolved(f), 0);
    const totalSoal = fns.reduce((n, f) => n + f.soal.length, 0);

    const sections = categories.map((cat, ci) => `
      <section class="pt-sec" data-tone="${toneOf(ci)}" id="dc-${cat.id}" aria-labelledby="dch-${cat.id}">
        <h2 class="pt-sec-h" id="dch-${cat.id}" tabindex="-1">${esc(cat.name)}</h2>
        <table class="pt-table">
          <thead><tr><th scope="col">Fungsi</th><th scope="col" class="pt-c-n">Soal</th><th scope="col" class="pt-c-prog">Progres</th></tr></thead>
          <tbody>${cat.fns.map((fn) => {
            const done = drillSolved(fn);
            const n = fn.soal.length;
            const free = isFreeFn(fn);
            return `<tr class="pt-row${done === n ? ' is-done' : ''}" data-search="${esc(norm([fn.name, fn.use, cat.name, ...fn.soal.map((s) => s.title)].join(' ')))}" data-free="${free ? 1 : 0}">
              <td><a class="pt-link" href="#/latihan/${fn.slug}"><code class="pt-fn">${fn.name}</code>${free ? '' : '<span class="tag tag-pro">Pro</span>'}<span class="pt-use">${esc(fn.use)}</span></a></td>
              <td class="pt-c-n">${n}</td>
              <td class="pt-c-prog"><span class="pt-prog">${meterHTML(done, n, `Progres ${fn.name}`)}<span class="pt-count">${done}/${n}</span></span></td>
            </tr>`;
          }).join('')}</tbody>
        </table>
      </section>`).join('');

    main.innerHTML = `
      <div class="container pt">
        ${pageHero({ kind: 'latihan', title: 'Latihan', lede: 'Soal pendek berlatar pekerjaan kantor, dikerjakan langsung di lembar kerja. Soal pertama tiap fungsi selalu gratis.',
          facts: [[fns.length, 'fungsi'], [totalSoal, 'soal'], [categories.length, 'kategori']],
          link: `<a class="ph-link" href="#/tantangan">Mau menggabungkan beberapa fungsi? <strong>Coba Tantangan ${ARROW}</strong></a>` })}
        <div class="pt-tools">
          <label class="visually-hidden" for="drill-q">Cari fungsi</label>
          <input class="search" id="drill-q" type="search" autocomplete="off" spellcheck="false" placeholder="Cari fungsi atau soal">
          <div class="ref-cats" role="group" aria-label="Akses">
            ${[['all', 'Semua', fns.length], ['free', 'Bisa coba gratis', nFree], ['pro', 'Khusus Pro', fns.length - nFree]].map(([k, name, n]) => `<button type="button" class="ref-cat" data-access="${k}" aria-pressed="${drillState.access === k}">${name} <span class="ref-cat-n">${n}</span></button>`).join('')}
          </div>
        </div>
        <div class="pt-layout">
          <div class="pt-main">${sections}<p class="curr-empty" hidden>Tidak ada fungsi yang cocok. Coba kata lain, misalnya <code>VLOOKUP</code> atau <code>teks</code>.</p></div>
          <aside class="pt-side">
            <div class="pt-card">
              <p class="pt-card-t">Progres kamu</p>
              <p class="pt-card-big"><strong>${solvedSoal}</strong> / ${totalSoal} soal</p>
              ${meterHTML(solvedSoal, totalSoal, 'Progres semua latihan')}
              <a class="pt-card-link" href="#/latihan-harian">Latihan harian ${ARROW}</a>
            </div>
            <div class="pt-card">${planStatusHTML('Semua soal fungsi level Pemula dan soal pertama fungsi lainnya terbuka. Sisanya butuh paket 30 Hari atau Lifetime.')}</div>
            <nav class="pt-card pt-cats" aria-label="Kategori latihan">
              <p class="pt-card-t">Kategori</p>
              <ul>${categories.map((cat, ci) => `<li data-tone="${toneOf(ci)}"><button type="button" data-jump="${cat.id}"><span class="pt-cat-dot" aria-hidden="true"></span><span>${esc(cat.name)}</span><span class="pt-cat-n">${cat.fns.length}</span></button></li>`).join('')}</ul>
            </nav>
          </aside>
        </div>
      </div>`;

    const q = main.querySelector('#drill-q');
    const empty = main.querySelector('.pt .curr-empty');
    const rows = [...main.querySelectorAll('.pt-row')];
    const secs = [...main.querySelectorAll('.pt-sec')];
    const sideBtns = [...main.querySelectorAll('.pt-cats [data-jump]')];
    q.value = drillState.q;
    function apply() {
      const words = norm(drillState.q).split(/\s+/).filter(Boolean);
      const acc = drillState.access;
      let shown = 0;
      for (const tr of rows) {
        const okAcc = acc === 'all' || (acc === 'free') === (tr.dataset.free === '1');
        const ok = okAcc && words.every((w) => tr.dataset.search.includes(w));
        tr.hidden = !ok;
        if (ok) shown++;
      }
      secs.forEach((sec, k) => {
        const n = sec.querySelectorAll('.pt-row:not([hidden])').length;
        sec.hidden = !n;
        sideBtns[k].disabled = !n;
        sideBtns[k].querySelector('.pt-cat-n').textContent = n;
      });
      empty.hidden = shown > 0;
      main.querySelectorAll('[data-access]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.access === acc)));
    }
    q.addEventListener('input', () => { drillState.q = q.value; apply(); });
    main.querySelector('.pt-tools .ref-cats').addEventListener('click', (e) => {
      const b = e.target.closest('[data-access]');
      if (!b) return;
      drillState.access = b.dataset.access;
      apply();
    });
    main.querySelector('.pt-cats').addEventListener('click', (e) => {
      const b = e.target.closest('[data-jump]');
      if (!b) return;
      const sec = main.querySelector(`#dc-${b.dataset.jump}`);
      sec.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
      sec.querySelector('h2').focus({ preventScroll: true });
    });
    apply();
    return 'Latihan';
  }

  /** #/latihan/<fungsi>[/<nomor>]. Tanpa nomor: soal pertama yang belum benar. */
  function viewDrillSoal(slug, num) {
    const fn = drillFn(slug);
    if (!fn) return viewNotFound();
    const n = fn.soal.length;
    let i = num === undefined ? fn.soal.findIndex((_, k) => !store.solved(fn.id, k) && drillOpen(fn, k)) : Number(num) - 1;
    if (num === undefined && i < 0) i = 0;
    if (!Number.isInteger(i) || !fn.soal[i]) return viewNotFound();
    const ex = fn.soal[i];
    const base = `#/latihan/${fn.slug}`;
    const ref = REF.functions.find((f) => f.name === fn.name);
    const related = lessons.find((l) => lessonFns(l).includes(fn.name));
    const pills = () => fn.soal.map((_, k) => {
      const cls = store.solved(fn.id, k) ? ' is-done' : !drillOpen(fn, k) ? ' is-locked' : '';
      return `<a class="ws-pill${cls}" href="${base}/${k + 1}"${k === i ? ' aria-current="page"' : ''} aria-label="Soal ${k + 1}${cls === ' is-done' ? ', sudah benar' : cls ? ', khusus Pro' : ''}">${k + 1}</a>`;
    }).join('');
    const pager = `${i > 0 ? `<a class="ws-arrow" href="${base}/${i}" aria-label="Soal sebelumnya">${ARROW_L}</a>` : '<span class="ws-arrow" aria-hidden="true"></span>'}<span class="ws-pills">${pills()}</span>${i + 1 < n ? `<a class="ws-arrow" href="${base}/${i + 2}" aria-label="Soal berikutnya">${ARROW}</a>` : '<span class="ws-arrow" aria-hidden="true"></span>'}`;
    const o = {
      ex,
      kicker: `Latihan · <code>${fn.name}</code> · ${i + 1}/${n}`,
      crumbs: `<a href="#/latihan">Latihan</a><span aria-hidden="true">/</span><span>${esc(fn.cat.name)}</span><span aria-hidden="true">/</span><span>${fn.name}</span>`,
      tags: `${lvTag(ex.lv)}<span class="tag">${esc(roleName(ex.role))}</span><span class="tag tag-xp">+${Points.RULES.exercise} XP</span>`,
      pager,
      extra: ref ? `<div class="ws-ref"><p class="ws-ref-t">${fn.name} <span>${esc(fn.use)}</span></p><code>${esc(ref.syntax)}</code>${related ? `<a href="#/pelajaran/${related.id}/materi">Materi: ${esc(related.title)}</a>` : ''}</div>` : '',
      nextHtml: i + 1 < n ? `<a class="btn btn-primary btn-sm" href="${base}/${i + 2}">Soal berikutnya ${ARROW}</a>` : `<a class="btn btn-primary btn-sm" href="#/latihan">Pilih fungsi lain ${ARROW}</a>`,
      freeLink: `<a class="btn btn-ghost" href="${base}/1">Coba soal 1 gratis</a>`,
    };
    const title = `Soal ${i + 1} · ${fn.name}`;
    if (!drillOpen(fn, i)) {
      if (global.Track) global.Track('paywall_viewed', { product: 'excel', kind: 'drill', item: fn.id });
      main.innerHTML = workspaceLocked(o, `Soal ${i + 1} ${fn.name} bagian dari level ${esc(levelOf(fn.level).name)}. Soal pertama tetap bisa kamu coba gratis.`);
      return title;
    }
    main.innerHTML = workspaceHTML(o);
    setupExercise({ id: fn.id, no: fn.name }, ex, i, main.querySelector('.exercise'), () => {
      main.querySelector('.ws-pills').innerHTML = pills();
    });
    return title;
  }

  /* ------------------------------------------------------------------ */
  /* Halaman: Tantangan                                                  */
  /* ------------------------------------------------------------------ */

  const chState = { q: '', lv: '', domain: '', status: '', page: 0 };
  const CH_PAGE = 25;
  const chOpen = (ch) => ch.free || !Auth || Auth.canAccessLevel('menengah');
  /** XP tantangan bertingkat (Mudah 20, Sedang 30, Sulit 50); didaftarkan sekali ke Points. */
  let chXpReady = false;
  function chRegisterXp() {
    if (chXpReady || !global.CHALLENGES) return;
    Points.setAmounts(Object.fromEntries(global.CHALLENGES.list.map((ch) => [`ex:${ch.id}:0`, ch.xp])));
    chXpReady = true;
  }
  const chDone = (ch) => !!store.solved(ch.id, 0);
  const domainName = (id) => (global.CHALLENGES.domains.find((x) => x.id === id) || { name: id }).name;
  const LVS = ['Mudah', 'Sedang', 'Sulit'];

  function viewChallenges() {
    chRegisterXp();
    const { list, domains } = global.CHALLENGES;
    const xpEarned = list.filter(chDone).reduce((n, c) => n + c.xp, 0);
    const xpTotal = list.reduce((n, c) => n + c.xp, 0);
    const nFree = list.filter((c) => c.free).length;
    const byLv = LVS.map((lv) => {
      const all = list.filter((c) => c.lv === lv);
      const d = all.filter(chDone).length;
      const pct = all.length ? Math.round((d / all.length) * 100) : 0;
      return `<li class="chp-lv lv-${lv.toLowerCase()}"><span class="chp-lv-name">${lv}</span><span class="chp-bar" role="img" aria-label="${lv}: ${d} dari ${all.length} selesai"><i style="width:${pct}%"></i></span><span class="chp-lv-n"><strong>${d}</strong>/${all.length}</span></li>`;
    }).join('');
    const select = (id, label, opts, cur) => `<label class="pt-select"><span>${label}</span><select class="select" id="${id}">${opts.map(([v, t]) => `<option value="${v}"${v === cur ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;

    main.innerHTML = `
      <div class="container pt">
        ${pageHero({ kind: 'tantangan', title: 'Tantangan', lede: 'Kasus yang butuh beberapa fungsi sekaligus, dari rekap penjualan sampai umur piutang. Yang gratis tampil paling atas, lalu urut dari Mudah ke Sulit.',
          facts: [[list.length, 'kasus'], [nFree, 'gratis'], [xpTotal, 'XP tersedia']],
          link: `<a class="ph-link" href="#/latihan">Belum lancar satu fungsi? <strong>Latihan per <span class="nb">fungsi ${ARROW}</span></strong></a>` })}
        <section class="ch-progress" aria-label="Progres dan status langganan">
          <div class="ch-progress-main">
            ${tracks.ring(LVS.map((lv) => { const xs = list.filter((c) => c.lv === lv); return { cls: `lv-${lv.toLowerCase()}`, done: xs.filter(chDone).length, total: xs.length }; }), 'tantangan selesai')}
            <div>
              <p class="pt-card-t">Progres kamu</p>
              <p class="chp-xp"><strong>${xpEarned}</strong> dari ${xpTotal} XP didapat</p>
              <ul class="chp-lvs">${byLv}</ul>
            </div>
          </div>
          ${planStatusHTML(`${nFree} tantangan bertanda Gratis terbuka. ${list.length - nFree} lainnya butuh paket 30 Hari atau Lifetime.`)}
        </section>
        <div class="pt-tools ch-tools">
          <label class="visually-hidden" for="ch-q">Cari tantangan</label>
          <input class="search" id="ch-q" type="search" autocomplete="off" spellcheck="false" placeholder="Cari tantangan atau fungsi">
          ${select('ch-lv', 'Tingkat', [['', 'Semua tingkat'], ...LVS.map((l) => [l, l])], chState.lv)}
          ${select('ch-domain', 'Bidang', [['', 'Semua bidang'], ...domains.map((x) => [x.id, x.name])], chState.domain)}
          ${select('ch-status', 'Status', [['', 'Semua status'], ['todo', 'Belum selesai'], ['done', 'Selesai']], chState.status)}
          <span class="ref-count" aria-live="polite"></span>
        </div>
        <table class="pt-table ch-table">
          <thead><tr><th scope="col">Nama tantangan</th><th scope="col" class="ch-c-dom">Bidang</th><th scope="col" class="ch-c-lv">Tingkat</th><th scope="col" class="ch-c-st">Status</th></tr></thead>
          <tbody>${list.map((ch) => {
            const ok = chDone(ch);
            return `<tr class="pt-row${ok ? ' is-done' : ''}" data-search="${esc(norm([ch.title, domainName(ch.domain), ...(ch.requires || [])].join(' ')))}" data-lv="${ch.lv}" data-domain="${ch.domain}" data-done="${ok ? 1 : 0}">
              <td><a class="pt-link" href="#/tantangan/${ch.slug}"><span class="ch-name">${esc(ch.title)}</span>${ch.free ? '<span class="tag tag-free">Gratis</span>' : '<span class="tag tag-pro">Pro</span>'}<span class="pt-use">${(ch.requires || []).map((f) => `<code>${f}</code>`).join(' ')}</span></a></td>
              <td class="ch-c-dom" data-tone="${toneOf(global.CHALLENGES.domains.findIndex((x) => x.id === ch.domain))}"><span class="ch-dom">${esc(domainName(ch.domain))}</span></td>
              <td class="ch-c-lv">${lvTag(ch.lv)}<span class="ch-xp">+${ch.xp} XP</span></td>
              <td class="ch-c-st">${ok ? `<span class="ch-st is-done">${CHECK}Selesai</span>` : chOpen(ch) ? '<span class="ch-st">Belum</span>' : `<span class="ch-st is-locked">${LOCK}Terkunci</span>`}</td>
            </tr>`;
          }).join('')}</tbody>
        </table>
        <nav class="ch-pager" aria-label="Halaman daftar tantangan"></nav>
        <p class="curr-empty" hidden>Tidak ada tantangan yang cocok dengan filter ini.</p>
      </div>`;

    const rows = [...main.querySelectorAll('.ch-table .pt-row')];
    const table = main.querySelector('.ch-table');
    const pager = main.querySelector('.ch-pager');
    const count = main.querySelector('.ch-tools .ref-count');
    const empty = main.querySelector('.pt .curr-empty');
    const q = main.querySelector('#ch-q');
    q.value = chState.q;
    function apply() {
      const words = norm(chState.q).split(/\s+/).filter(Boolean);
      const match = rows.filter((tr) => (!chState.lv || tr.dataset.lv === chState.lv)
        && (!chState.domain || tr.dataset.domain === chState.domain)
        && (!chState.status || (chState.status === 'done') === (tr.dataset.done === '1'))
        && words.every((w) => tr.dataset.search.includes(w)));
      const pages = Math.max(1, Math.ceil(match.length / CH_PAGE));
      chState.page = Math.min(chState.page, pages - 1);
      const from = chState.page * CH_PAGE;
      const visible = new Set(match.slice(from, from + CH_PAGE));
      for (const tr of rows) tr.hidden = !visible.has(tr);
      empty.hidden = match.length > 0;
      table.hidden = match.length === 0;
      count.textContent = match.length > CH_PAGE
        ? `${from + 1}–${Math.min(from + CH_PAGE, match.length)} dari ${match.length} tantangan`
        : `${match.length} tantangan`;
      pager.hidden = pages < 2;
      pager.innerHTML = pages < 2 ? '' : `
        <button type="button" class="ch-pg" data-pg="${chState.page - 1}"${chState.page === 0 ? ' disabled' : ''} aria-label="Halaman sebelumnya">${ARROW_L}</button>
        ${Array.from({ length: pages }, (_, p) => `<button type="button" class="ch-pg${p === chState.page ? ' is-on' : ''}" data-pg="${p}"${p === chState.page ? ' aria-current="page"' : ''}>${p + 1}</button>`).join('')}
        <button type="button" class="ch-pg" data-pg="${chState.page + 1}"${chState.page === pages - 1 ? ' disabled' : ''} aria-label="Halaman berikutnya">${ARROW}</button>`;
    }
    pager.addEventListener('click', (e) => {
      const b = e.target.closest('[data-pg]');
      if (!b || b.disabled) return;
      chState.page = Number(b.dataset.pg);
      apply();
      main.querySelector('.ch-tools').scrollIntoView({ block: 'start', behavior: reduceMotion() ? 'auto' : 'smooth' });
    });
    q.addEventListener('input', () => { chState.q = q.value; chState.page = 0; apply(); });
    for (const [id, key] of [['ch-lv', 'lv'], ['ch-domain', 'domain'], ['ch-status', 'status']]) {
      main.querySelector('#' + id).addEventListener('change', (e) => { chState[key] = e.target.value; chState.page = 0; apply(); });
    }
    apply();
    return 'Tantangan';
  }

  function viewChallenge(slug) {
    chRegisterXp();
    const { list } = global.CHALLENGES;
    const i = list.findIndex((c) => c.slug === slug);
    if (i < 0) return viewNotFound();
    const ch = list[i];
    const prev = list[i - 1];
    const next = list[i + 1];
    const o = {
      ex: ch,
      kicker: `Tantangan · ${i + 1}/${list.length}`,
      crumbs: `<a href="#/tantangan">Tantangan</a><span aria-hidden="true">/</span><span>${esc(domainName(ch.domain))}</span>`,
      tags: `${lvTag(ch.lv)}<span class="tag">${esc(domainName(ch.domain))}</span><span class="tag tag-xp">+${ch.xp} XP</span>`,
      pager: `${prev ? `<a class="ws-arrow" href="#/tantangan/${prev.slug}" aria-label="Tantangan sebelumnya">${ARROW_L}</a>` : ''}${next ? `<a class="ws-arrow" href="#/tantangan/${next.slug}" aria-label="Tantangan berikutnya">${ARROW}</a>` : ''}`,
      nextHtml: next ? `<a class="btn btn-primary btn-sm" href="#/tantangan/${next.slug}">Tantangan berikutnya ${ARROW}</a>` : `<a class="btn btn-primary btn-sm" href="#/tantangan">Kembali ke daftar ${ARROW}</a>`,
      freeLink: `<a class="btn btn-ghost" href="#/tantangan">Lihat yang gratis</a>`,
    };
    if (!chOpen(ch)) {
      if (global.Track) global.Track('paywall_viewed', { product: 'excel', kind: 'challenge', item: ch.slug });
      main.innerHTML = workspaceLocked(o, 'Tantangan ini terbuka dengan paket 30 Hari atau Lifetime. Tantangan bertanda Gratis bisa langsung kamu coba.');
      return ch.title;
    }
    main.innerHTML = workspaceHTML(o);
    setupExercise({ id: ch.id, no: 'Tantangan' }, ch, 0, main.querySelector('.exercise'), () => {});
    return ch.title;
  }

  /* ------------------------------------------------------------------ */
  /* Halaman: Dataset latihan                                            */
  /* ------------------------------------------------------------------ */

  const DS_LEVELS = ['Pemula', 'Menengah', 'Mahir'];
  const dsState = { level: 'Semua' };
  const colLetter = (i) => String.fromCharCode(65 + i);
  const DS_TYPE = { teks: 'Teks', angka: 'Angka', rupiah: 'Rupiah', tanggal: 'Tanggal', persen: 'Persen' };

  /** Fungsi Excel yang dipakai di contoh rumus soal, untuk ringkasan di kartu. */
  function dsFunctions(d) {
    const seen = new Set();
    d.tasks.forEach((t) => (t.formula.match(/[A-Z][A-Z.]+(?=\()/g) || []).forEach((n) => seen.add(n)));
    return [...seen];
  }

  /** Isi lembar dataset: baris judul + seluruh baris data, dengan format angka dan tanggal. */
  function dsSheet(d) {
    const fmt = { rupiah: '#,##0', persen: '0%' };
    const data = [d.columns.map((c) => ({ v: c.name, s: 'h' }))];
    d.rows.forEach((row) => data.push(row.map((v, j) => {
      if (v === '' || v === null || v === undefined) return null;
      const type = d.columns[j].type;
      if (type === 'tanggal') return { v: XL.interpretInput(v).raw, f: XL.DATE_FMT };
      if (fmt[type]) return { v, f: fmt[type] };
      return v;
    })));
    const model = new XL.SheetModel(data.length, d.columns.length).load(data);
    model.recalc();
    return model;
  }

  function viewLab(id) {
    const sql = (l) => { for (const c of global.SELARAS_TRACKS.sql.courses) for (const ch of c.chapters) { const x = ch.lessons.find((z) => z.id === l); if (x) return [`#/sql/belajar/${c.id}/${l}`, `Pelajari ${x.title}`]; } return null; };
    return global.SelarasLab.view(main, {
      esc, daftar: global.DATASETS.list, id, lessonOf: REF.lessonOf, sqlLesson: sql, onLeave, diam: reduceMotion, simpan: simpanGambar, bunyi,
      bedah: (rumus) => { bedahSrc = rumus; location.hash = '#/bedah-rumus'; },
    });
  }

  function viewDatasets() {
    const list = global.DATASETS.list;
    const total = list.reduce((s, d) => s + d.tasks.length, 0);
    const fields = [...new Set(list.map((d) => d.field))];
    main.innerHTML = `
      <div class="container">
        ${pageHero({ kind: 'dataset', title: 'Data untuk latihan mandiri', lede: `Data dari bidang yang berbeda, masing-masing ${Math.min(...list.map((d) => d.rows.length))}–${Math.max(...list.map((d) => d.rows.length))} baris seperti data kerja sungguhan. Unduh CSV-nya untuk dikerjakan di Excel.`,
          facts: [[list.length, 'dataset'], [total, 'soal'], [new Set(list.map((d) => d.field)).size, 'bidang']],
          link: `<a class="ph-link" href="#/lab">Mau lihat dulu isinya? <strong>Buka di Lab <span class="nb">Data ${ARROW}</span></strong></a>` })}
        <div class="ds-filter" role="group" aria-label="Saring menurut tingkat"></div>
        <ul class="ds-grid" role="list"></ul>
        <p class="ds-note">Semua data di halaman ini fiktif, dibuat untuk latihan. Nama orang, toko, dan angka tidak mewakili data sungguhan.</p>
      </div>`;

    const bar = main.querySelector('.ds-filter');
    const grid = main.querySelector('.ds-grid');

    function render() {
      const counts = { Semua: list.length };
      DS_LEVELS.forEach((l) => { counts[l] = list.filter((d) => d.level === l).length; });
      bar.innerHTML = ['Semua', ...DS_LEVELS].map((l) => `<button type="button" class="ref-cat" data-level="${l}" aria-pressed="${dsState.level === l}"${counts[l] ? '' : ' disabled'}>${l}<span>${counts[l]}</span></button>`).join('');
      const shown = list.filter((d) => dsState.level === 'Semua' || d.level === dsState.level);
      grid.innerHTML = shown.map((d) => {
        const fns = dsFunctions(d);
        return `
          <li class="ds-card" data-tone="${toneOf(fields.indexOf(d.field))}">
            ${global.DatasetViz.html(d)}
            <div class="ds-card-top"><span class="ds-field">${esc(d.field)}</span><span class="ds-level ds-level--${d.level.toLowerCase()}">${esc(d.level)}</span></div>
            <h2><a href="#/dataset/${d.id}">${esc(d.title)}</a></h2>
            <p class="ds-sum">${esc(d.summary)}</p>
            <ul class="ds-fns" aria-label="Fungsi yang dilatih">${fns.slice(0, 4).map((n) => `<li>${n}</li>`).join('')}${fns.length > 4 ? `<li class="more">+${fns.length - 4}</li>` : ''}</ul>
            <p class="ds-meta">${esc(d.field)} · ${d.rows.length} baris · ${d.columns.length} kolom · ${d.tasks.length} soal</p>
          </li>`;
      }).join('');
    }
    render();
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-level]');
      if (!b || b.disabled) return;
      dsState.level = b.dataset.level;
      render();
      const again = bar.querySelector(`[data-level="${dsState.level}"]`);
      if (again) again.focus();
    });
    return 'Dataset latihan';
  }

  function viewDataset(id) {
    const d = global.DATASETS.byId(id);
    if (!d) return viewNotFound();
    const model = dsSheet(d);
    const PREVIEW = 10;
    const STEP = 100;
    const cellText = (r, c) => esc(model.displayText(r, c));
    const isNum = (j) => d.columns[j].type !== 'teks';
    const rowHtml = (from, to) => d.rows.slice(from, to).map((row, k) => {
      const i = from + k;
      return `<tr><th scope="row" class="num">${i + 2}</th>${row.map((_, j) => `<td${isNum(j) ? ' class="num"' : ''}>${cellText(i + 1, j)}</td>`).join('')}</tr>`;
    }).join('');
    const blanks = d.columns.map((c, j) => d.rows.filter((r) => r[j] === '' || r[j] === null).length);
    const blankNote = blanks.some(Boolean) ? `Sel kosong: ${d.columns.filter((c, j) => blanks[j]).map((c) => `${esc(c.name)} (${blanks[d.columns.indexOf(c)]})`).join(', ')}. Kosongnya disengaja dan punya arti, lihat kamus data.` : 'Tidak ada sel kosong.';
    const levelCount = (l) => d.tasks.filter((t) => t.level === l).length;

    main.innerHTML = `
      <div class="container ds-page">
        <nav class="crumbs" aria-label="Lokasi"><a href="#/dataset">Dataset</a><span aria-hidden="true">/</span><span>${esc(d.title)}</span></nav>
        <header class="ds-head">
          <div>
            <h1 class="display" tabindex="-1">${esc(d.title)}</h1>
            <p class="lede">${esc(d.context)}</p>
          </div>
          <div class="ds-actions">
            ${global.DatasetViz.html(d)}
            <button type="button" class="btn btn-primary" id="ds-csv">Unduh CSV</button>
            <a class="btn btn-ghost" href="#/lab/${d.id}">Buka di Lab Data</a>
            <p class="ds-meta">${esc(d.field)} · ${d.rows.length} baris · ${d.columns.length} kolom (A–${colLetter(d.columns.length - 1)}) · ${d.tasks.length} soal</p>
          </div>
        </header>
        <p class="feedback" id="ds-msg" role="status" aria-live="polite"></p>

        <div class="ds-cols">
          <section class="ds-block" aria-labelledby="ds-uses">
            <h2 id="ds-uses">Dipakai untuk</h2>
            <ul class="ds-uses">${d.uses.map((u) => `<li>${esc(u)}</li>`).join('')}</ul>
          </section>
          <section class="ds-block" aria-labelledby="ds-how">
            <h2 id="ds-how">Cara mengerjakan</h2>
            <ol class="ds-steps">
              <li>Baca kamus data supaya tahu isi tiap kolom.</li>
              <li>Unduh CSV, lalu buka di Excel atau Google Sheets.</li>
              <li>Kerjakan soal dari atas. Buka petunjuk hanya kalau buntu.</li>
            </ol>
          </section>
        </div>

        <section class="ds-block" aria-labelledby="ds-dict">
          <h2 id="ds-dict">Kamus data</h2>
          <div class="table-wrap">
            <table class="data ds-dict">
              <thead><tr><th scope="col">Kolom</th><th scope="col">Nama</th><th scope="col">Tipe</th><th scope="col">Keterangan</th></tr></thead>
              <tbody>${d.columns.map((c, j) => `<tr><td><code>${colLetter(j)}</code></td><th scope="row">${esc(c.name)}</th><td>${DS_TYPE[c.type] || esc(c.type)}</td><td>${esc(c.desc)}</td></tr>`).join('')}</tbody>
            </table>
          </div>
        </section>

        <section class="ds-block" aria-labelledby="ds-prev">
          <div class="ds-block-head">
            <h2 id="ds-prev">Pratinjau data</h2>
            <p class="ds-count" id="ds-count" aria-live="polite"></p>
          </div>
          <div class="table-wrap ds-preview" tabindex="0" role="region" aria-labelledby="ds-prev">
            <table class="data">
              <thead><tr><th scope="col" class="num">Baris</th>${d.columns.map((c, j) => `<th scope="col"${isNum(j) ? ' class="num"' : ''}><span class="ds-col">${colLetter(j)}</span>${esc(c.name)}</th>`).join('')}</tr></thead>
              <tbody id="ds-body">${rowHtml(0, PREVIEW)}</tbody>
            </table>
          </div>
          <div class="ds-more-bar">
            <button type="button" class="btn btn-ghost btn-sm" id="ds-more">Tampilkan ${STEP} baris lagi</button>
            <button type="button" class="btn btn-quiet btn-sm" id="ds-less" hidden>Ringkas lagi</button>
          </div>
          <p class="ds-note">${blankNote} Untuk melihat semua baris sekaligus, unduh CSV-nya.</p>
        </section>

        <section class="ds-block" aria-labelledby="ds-tasks">
          <div class="ds-block-head">
            <h2 id="ds-tasks">Soal latihan</h2>
            <p class="ds-legend">${DS_LEVELS.filter(levelCount).map((l) => `<span class="ds-level ds-level--${l.toLowerCase()}">${l} ${levelCount(l)}</span>`).join('')}</p>
          </div>
          <ol class="ds-tasks">${d.tasks.map((t) => `
            <li class="ds-task">
              <div class="ds-task-q"><span class="ds-level ds-level--${t.level.toLowerCase()}">${t.level}</span><p>${esc(t.q)}</p></div>
              <details>
                <summary>Lihat petunjuk</summary>
                <p>${esc(t.hint)}</p>
                ${t.formula ? `<p class="ds-ex">Contoh rumus: <code>${esc(t.formula)}</code></p>` : ''}
              </details>
            </li>`).join('')}
          </ol>
          <p class="ds-note">Contoh rumus hanyalah salah satu cara. Untuk soal "tiap cabang" atau "tiap kanal", ganti kriteria di rumus contoh dengan nilai lain. Fungsi yang dipakai dijelaskan di <a href="#/referensi">Referensi</a>. Semua data di sini fiktif.</p>
        </section>
      </div>`;

    const msg = document.getElementById('ds-msg');
    const say = (text, kind = 'info') => { msg.className = `feedback feedback--${kind}`; msg.textContent = text; };

    // Pratinjau bertahap: ratusan baris sekaligus membuat halaman berat di ponsel.
    const body = document.getElementById('ds-body');
    const moreBtn = document.getElementById('ds-more');
    const lessBtn = document.getElementById('ds-less');
    const countEl = document.getElementById('ds-count');
    let shown = Math.min(PREVIEW, d.rows.length);
    const sync = () => {
      countEl.textContent = `Menampilkan ${shown} dari ${d.rows.length} baris`;
      moreBtn.hidden = shown >= d.rows.length;
      moreBtn.textContent = `Tampilkan ${Math.min(STEP, d.rows.length - shown)} baris lagi`;
      lessBtn.hidden = shown <= PREVIEW;
    };
    sync();
    moreBtn.addEventListener('click', () => {
      const next = Math.min(d.rows.length, shown + STEP);
      body.insertAdjacentHTML('beforeend', rowHtml(shown, next));
      shown = next;
      sync();
      if (moreBtn.hidden) lessBtn.focus();
    });
    lessBtn.addEventListener('click', () => {
      while (body.rows.length > PREVIEW) body.deleteRow(-1);
      shown = Math.min(PREVIEW, d.rows.length);
      sync();
      moreBtn.focus();
      document.getElementById('ds-prev').scrollIntoView({ block: 'start' });
    });

    document.getElementById('ds-csv').addEventListener('click', () => {
      const cell = (v) => {
        const s = String(v);
        return /[",\n\r;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      };
      const lines = [d.columns.map((c) => cell(c.name)).join(',')];
      d.rows.forEach((row) => lines.push(row.map((v, j) => {
        if (v === '' || v === null || v === undefined) return '';
        // Persen ditulis "92%" supaya Excel langsung membacanya sebagai persen.
        return cell(d.columns[j].type === 'persen' ? `${Math.round(v * 100)}%` : v);
      }).join(',')));
      const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `selaras-${d.id}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      say('CSV diunduh. Kalau di Excel semua isi masuk ke satu kolom, buka lewat Data → From Text/CSV dan pilih pemisah koma.');
    });
    return d.title;
  }

  /* ------------------------------------------------------------------ */
  /* Halaman: Referensi                                                  */
  /* ------------------------------------------------------------------ */

  // Tabel periodik butuh layar lebar; di layar kecil halaman dibuka di satu kategori supaya daftarnya tidak kepanjangan.
  const refLebar = global.matchMedia('(min-width: 1120px)');
  const refState = { tab: 'fungsi', q: '', cat: { fungsi: refLebar.matches ? 'Semua' : 'Matematika', pintasan: 'Semua', istilah: 'Semua' } };
  const REF_TABS = { fungsi: 'Cari fungsi, mis. lookup atau tanggal', pintasan: 'Cari pintasan, mis. filter', istilah: 'Cari istilah, mis. range atau #N/A' };

  /** Tautan langsung ke satu entri: #/referensi?fungsi=SUMIF, ?istilah=Range, atau ?pintasan=… */
  const refHref = (tab, name) => `#/referensi?${tab}=${encodeURIComponent(name)}`;
  function openRefEntry() {
    const [tab, name] = [...new URLSearchParams(location.hash.split('?')[1] || '')][0] || [];
    if (!Object.hasOwn(REF_TABS, tab)) return null;
    const cat = tab === 'fungsi' ? (REF.functions.find((f) => f.name === name) || {}).cat
      : ((tab === 'istilah' ? REF.glossary : REF.shortcuts).find((g) => g.items.some((x) => (x.term || x.action) === name)) || {}).group;
    if (!cat) return null;
    refState.tab = tab;
    refState.q = '';
    // Dari papan "Semua", kategori dibiarkan supaya tombol kembali mengembalikan papannya.
    if (!(tab === 'fungsi' && refState.cat.fungsi === 'Semua' && refLebar.matches)) refState.cat[tab] = cat;
    return name;
  }

  /** Rumus yang dikirim dari kotak pencarian. Sengaja lewat memori, bukan alamat halaman. */
  let bedahSrc = '';
  function viewBedah() {
    if (bedahSrc) { global.SelarasBedah.state.src = bedahSrc; bedahSrc = ''; }
    return global.SelarasBedah.view(main, {
      esc, pageHero, refHref,
      lessonTitle: (id) => lessons.find((l) => l.id === id).title,
    });
  }

  /** Semua fungsi sebagai sel: satu kolom per kategori, yang terbanyak di kiri, jadi sekaligus terbaca sebagai grafik batang. */
  function periodikHTML(counts) {
    const kolom = [...REF.categories].sort((a, b) => counts[b] - counts[a]);
    return `<section class="tp" aria-label="Tabel periodik fungsi" style="--n:${kolom.length}">
        <div class="tp-info" aria-hidden="true"></div>
        ${kolom.map((cat, k) => `<div class="tp-k" data-kat="${REF.categories.indexOf(cat)}" style="--k:${k}">
          <ul>${REF.functions.filter((f) => f.cat === cat).map((f) => `<li><a href="${refHref('fungsi', f.name)}" data-f="${esc(f.name)}" aria-label="${esc(f.name)}: ${esc(f.desc)}">${esc(f.name)}</a></li>`).join('')}</ul>
          <p><strong>${counts[cat]}</strong>${esc(cat)}</p></div>`).join('')}
      </section>`;
  }

  /** Panel keterangan mengikuti sel yang ditunjuk; bila tidak ada, penunjuknya berjalan sendiri. */
  function mountPeriodik(el) {
    const info = el.querySelector('.tp-info');
    const sel = [...el.querySelectorAll('[data-f]')];
    let kini = null; let dipegang = false; let tampak = true;
    const tunjuk = (a) => {
      if (a === kini) return;
      if (kini) kini.classList.remove('is-kini');
      kini = a; a.classList.add('is-kini');
      const f = REF.functions.find((x) => x.name === a.dataset.f);
      info.dataset.kat = REF.categories.indexOf(f.cat);
      info.innerHTML = `<p class="tp-kat">${esc(f.cat)}</p><p class="tp-nama">${esc(f.name)}</p><p class="tp-desc">${esc(f.desc)}</p><p class="tp-ex"><code>${esc(f.example)}</code><span>${esc(f.result)}</span></p>`;
    };
    const pegang = (e) => { const a = e.target.closest('[data-f]'); if (a) { dipegang = true; tunjuk(a); } };
    el.addEventListener('pointerover', pegang);
    el.addEventListener('focusin', pegang);
    el.addEventListener('pointerleave', () => { dipegang = false; });
    el.addEventListener('focusout', () => { dipegang = false; });
    tunjuk(sel.find((a) => a.dataset.f === 'XLOOKUP') || sel[0]);
    if (reduceMotion()) return;
    const mata = new IntersectionObserver(([x]) => { tampak = x.isIntersecting; });
    mata.observe(el);
    const jam = setInterval(() => {
      if (!el.isConnected) { clearInterval(jam); mata.disconnect(); return; }
      if (!dipegang && tampak && !document.hidden) tunjuk(sel[Math.floor(Math.random() * sel.length)]);
    }, 2800);
  }

  /** Papan ketik di tab Pintasan. Format: nama:lebar, "_n" untuk celah; satuannya lebar satu tombol huruf. */
  const PAPAN_KETIK = [
    'Esc _1 F1 F2 F3 F4 _.5 F5 F6 F7 F8 _.5 F9 F10 F11 F12',
    '` 1 2 3 4 5 6 7 8 9 0 - = Backspace:2 _.5 Ins Home PgUp',
    'Tab:1.5 Q W E R T Y U I O P [ ] \\:1.5 _.5 Del End PgDn',
    "Caps:1.75 A S D F G H J K L ; ' Enter:2.25",
    'Shift:2.25 Z X C V B N M , . / Shift:2.75 _1.5 ↑',
    'Ctrl:1.25 Win:1.25 Alt:1.25 Space:6.25 Alt:1.25 Fn:1.25 Menu:1.25 Ctrl:1.25 _.5 ← ↓ →',
  ];
  const PANAH = ['←', '↑', '↓', '→'];
  const KODE_TOMBOL = { Control: 'Ctrl', Shift: 'Shift', Alt: 'Alt', Semicolon: ';', Equal: '=', Backquote: '`', PageDown: 'PgDn', PageUp: 'PgUp', ArrowLeft: '←', ArrowUp: '↑', ArrowDown: '↓', ArrowRight: '→' };
  const namaTombol = (code) => { const c = code.replace(/(Left|Right)$/, (m) => (code.startsWith('Arrow') ? m : '')); return KODE_TOMBOL[c] || c.replace(/^(Key|Digit)/, ''); };
  const tombolnya = (combo) => combo.flatMap((k) => (k === 'panah' || k.includes('/') ? PANAH : [k]));

  /** Hiasan yang bisa dimainkan: isinya sama dengan daftar di bawahnya, jadi disembunyikan dari pembaca layar. */
  function mountPapanKetik(el, items) {
    const semua = items.flatMap((k) => k.keys.map((combo) => ({ combo, aksi: k.action, set: tombolnya(combo) })));
    const terpakai = new Set(semua.flatMap((s) => s.set));
    el.innerHTML = `<div class="pk-info"><p class="pk-combo"></p><p class="pk-aksi"></p></div>
      <p class="pk-ajak">Tunjuk tombol yang terang, atau tekan pintasannya di keyboardmu.</p>
      <div class="pk-papan">${PAPAN_KETIK.map((baris) => `<div>${baris.split(' ').map((t) => {
        if (t[0] === '_') return `<i style="--w:${t.slice(1)}"></i>`;
        const [nama, w = 1] = t.split(':');
        return `<span data-k="${esc(nama)}" style="--w:${w}"${terpakai.has(nama) ? ' class="pk-isi"' : ''}>${esc(nama)}</span>`;
      }).join('')}</div>`).join('')}</div>`;
    const tombol = [...el.querySelectorAll('[data-k]')];
    let ke = 0; let dipegang = false; let tampak = true; const ditekan = new Set();
    const nyala = (s) => {
      // Ctrl, Shift, dan Alt ada dua; cukup yang kiri yang menyala.
      const sudah = new Set();
      tombol.forEach((b) => { const on = s.set.includes(b.dataset.k) && !sudah.has(b.dataset.k); if (on) sudah.add(b.dataset.k); b.classList.toggle('pk-on', on); });
      el.querySelector('.pk-combo').innerHTML = s.combo.map((k) => `<kbd>${esc(k)}</kbd>`).join('<span>+</span>');
      el.querySelector('.pk-aksi').textContent = s.aksi;
    };
    el.addEventListener('pointerover', (e) => {
      const b = e.target.closest('.pk-isi');
      if (!b) return;
      dipegang = true;
      const cocok = semua.filter((s) => s.set.includes(b.dataset.k));
      nyala(cocok[ke++ % cocok.length]);
    });
    el.addEventListener('pointerleave', () => { dipegang = false; });
    const lepas = () => { ditekan.clear(); };
    const tekan = (e) => {
      if (!el.isConnected) { global.removeEventListener('keydown', tekan); global.removeEventListener('keyup', tekan); global.removeEventListener('blur', lepas); return; }
      if (!e.code || e.target.closest?.('input, textarea')) return;
      if (e.type === 'keyup') { ditekan.delete(namaTombol(e.code)); return; }
      ditekan.add(namaTombol(e.code));
      const pas = semua.find((s) => s.combo.length === ditekan.size && [...ditekan].every((k) => s.set.includes(k)));
      if (pas) nyala(pas);
    };
    global.addEventListener('keydown', tekan); global.addEventListener('keyup', tekan); global.addEventListener('blur', lepas);
    nyala(semua.find((s) => s.combo.join() === 'Ctrl,T') || semua[0]);
    if (reduceMotion()) return;
    const mata = new IntersectionObserver(([x]) => { tampak = x.isIntersecting; });
    mata.observe(el);
    const jam = setInterval(() => {
      if (!el.isConnected) { clearInterval(jam); mata.disconnect(); return; }
      if (!dipegang && !ditekan.size && tampak && !document.hidden) nyala(semua[Math.floor(Math.random() * semua.length)]);
    }, 2200);
  }

  function viewReference() {
    const entry = openRefEntry();
    main.innerHTML = `
      <div class="container">
        ${pageHero({ kind: 'referensi', title: 'Kamus fungsi, pintasan, dan istilah', lede: 'Sintaks dan contoh tiap fungsi, pintasan keyboard, dan istilah yang sering muncul di materi dan di kantor. Untuk mencoba fungsi, buka <a href="#/latihan">Latihan</a>.',
          facts: [[REF.functions.length, 'fungsi'], [REF.shortcuts.reduce((n, g) => n + g.items.length, 0), 'pintasan'], [REF.glossary.reduce((n, g) => n + g.items.length, 0), 'istilah']] })}
        <div class="ref-tools">
          <div class="ref-bar">
            <div class="tabs" role="tablist" aria-label="Jenis referensi">
              <button type="button" role="tab" id="tab-fungsi" aria-controls="ref-panel" data-tab="fungsi">Fungsi</button>
              <button type="button" role="tab" id="tab-pintasan" aria-controls="ref-panel" data-tab="pintasan">Pintasan keyboard</button>
              <button type="button" role="tab" id="tab-istilah" aria-controls="ref-panel" data-tab="istilah">Istilah</button>
            </div>
            <label class="visually-hidden" for="ref-search">Cari</label>
            <input class="search" id="ref-search" type="search" autocomplete="off" spellcheck="false">
            <span class="ref-count" aria-live="polite"></span>
          </div>
          <div class="ref-cats" role="group" aria-label="Kategori"></div>
        </div>
        <div id="ref-panel" role="tabpanel"></div>
      </div>`;

    const panel = document.getElementById('ref-panel');
    const search = document.getElementById('ref-search');
    const count = main.querySelector('.ref-count');
    const catBar = main.querySelector('.ref-cats');
    const tabs = [...main.querySelectorAll('[role="tab"]')];
    search.value = refState.q;

    const norm = (s) => s.toLowerCase();

    /** Tombol kategori dengan jumlah item yang cocok dengan pencarian. */
    function renderCats(names, counts, total) {
      let cur = refState.cat[refState.tab];
      // Pencarian yang tidak menemukan apa pun di kategori aktif pindah ke "Semua".
      if (refState.q.trim() && cur !== 'Semua' && !counts[cur] && total) cur = refState.cat[refState.tab] = 'Semua';
      catBar.innerHTML = ['Semua', ...names].map((n) => {
        const c = n === 'Semua' ? total : (counts[n] || 0);
        return `<button type="button" class="ref-cat" data-cat="${esc(n)}" aria-pressed="${n === cur}"${c ? '' : ' disabled'}>${esc(n)}<span>${c}</span></button>`;
      }).join('');
      return cur;
    }

    function render() {
      const q = norm(refState.q.trim());
      tabs.forEach((t) => {
        const on = t.dataset.tab === refState.tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
      });
      panel.setAttribute('aria-labelledby', 'tab-' + refState.tab);
      search.placeholder = REF_TABS[refState.tab];

      if (refState.tab === 'fungsi') {
        const list = REF.functions.filter((f) => !q || norm(`${f.name} ${f.cat} ${f.desc} ${f.syntax}`).includes(q));
        const counts = {};
        list.forEach((f) => { counts[f.cat] = (counts[f.cat] || 0) + 1; });
        const cur = renderCats(REF.categories, counts, list.length);
        const shown = cur === 'Semua' ? list : list.filter((f) => f.cat === cur);
        count.textContent = `${shown.length} fungsi`;
        if (!shown.length) { panel.innerHTML = `<p class="ref-empty">Tidak ada fungsi yang cocok dengan “${esc(refState.q)}”.</p>`; return; }
        const periodik = cur === 'Semua' && !q && refLebar.matches;
        panel.innerHTML = (periodik ? periodikHTML(counts) : '') + REF.categories.map((cat) => {
          const items = shown.filter((f) => f.cat === cat);
          if (!items.length) return '';
          return `<section class="ref-group" data-tone="${toneOf(REF.categories.indexOf(cat))}" data-kat="${REF.categories.indexOf(cat)}" aria-label="${esc(cat)}"><h2>${esc(cat)} <span>${items.length}</span></h2>${items.map((f) => `
            <div class="ref-item" data-entry="${esc(f.name)}">
              <div class="ref-name"><b>${f.name}</b><p class="syn">${esc(f.syntax)}</p></div>
              <p class="ref-desc">${esc(f.desc)}</p>
              <div class="ref-ex"><code>${esc(f.example)}</code><p>${esc(f.result)}</p><a href="#/bedah-rumus?fungsi=${encodeURIComponent(f.name)}" aria-label="Bedah contoh ${esc(f.name)}">Bedah contoh ini</a></div>
            </div>`).join('')}</section>`;
        }).join('');
        if (periodik) mountPeriodik(panel.querySelector('.tp'));
      } else if (refState.tab === 'istilah') {
        const groups = REF.glossary.map((g) => ({ group: g.group, items: g.items.filter((t) => !q || norm(`${t.term} ${t.alias || ''} ${t.desc} ${t.ex || ''}`).includes(q)) }));
        const counts = {};
        let total = 0;
        groups.forEach((g) => { counts[g.group] = g.items.length; total += g.items.length; });
        const cur = renderCats(REF.glossary.map((g) => g.group), counts, total);
        const shown = groups.filter((g) => g.items.length && (cur === 'Semua' || g.group === cur));
        const n = shown.reduce((a, g) => a + g.items.length, 0);
        count.textContent = `${n} istilah`;
        panel.innerHTML = n ? shown.map((g) => `<section class="ref-group" data-tone="${toneOf(REF.glossary.indexOf(REF.glossary.find((x) => x.group === g.group)))}" aria-label="${esc(g.group)}"><h2>${esc(g.group)} <span>${g.items.length}</span></h2><dl class="gl-list">${g.items.map((t) => `
            <div class="gl-row" data-entry="${esc(t.term)}"><dt>${esc(t.term)}${t.alias ? `<span class="gl-alias">${esc(t.alias)}</span>` : ''}</dt>
            <dd><p>${esc(t.desc)}</p>${t.ex ? `<p class="gl-ex"><span>Contoh</span><code>${esc(t.ex)}</code></p>` : ''}</dd></div>`).join('')}</dl></section>`).join('')
          : `<p class="ref-empty">Tidak ada istilah yang cocok dengan “${esc(refState.q)}”.</p>`;
      } else {
        const groups = REF.shortcuts.map((g) => ({ group: g.group, items: g.items.filter((k) => !q || norm(`${k.action} ${g.group} ${k.keys.flat().join(' ')}`).includes(q)) }));
        const counts = {};
        let total = 0;
        groups.forEach((g) => { counts[g.group] = g.items.length; total += g.items.length; });
        const cur = renderCats(REF.shortcuts.map((g) => g.group), counts, total);
        const shown = groups.filter((g) => g.items.length && (cur === 'Semua' || g.group === cur));
        const n = shown.reduce((a, g) => a + g.items.length, 0);
        count.textContent = `${n} pintasan`;
        const html = shown.map((g) => `<section class="ref-group" data-tone="${toneOf(REF.shortcuts.findIndex((x) => x.group === g.group))}" aria-label="${esc(g.group)}"><h2>${esc(g.group)} <span>${g.items.length}</span></h2><div class="kbd-list">${g.items.map((k) => `
            <div class="kbd-row" data-entry="${esc(k.action)}"><div class="kbd-keys">${k.keys.map((combo) => combo.map((key) => `<kbd>${esc(key)}</kbd>`).join('+')).join('<span>atau</span>')}</div>
            <div>${esc(k.action)}${k.note ? `<br><span class="muted">${esc(k.note)}</span>` : ''}</div></div>`).join('')}</div></section>`).join('');
        const papan = n && !q && refLebar.matches;
        panel.innerHTML = n ? (papan ? '<div class="pk" aria-hidden="true"></div>' : '') + html + '<p class="muted" style="margin-top:var(--s5);font-size:var(--fs-sm)">Pintasan di atas untuk Excel di Windows. Di Mac, umumnya Ctrl diganti Cmd.</p>' : `<p class="ref-empty">Tidak ada pintasan yang cocok dengan “${esc(refState.q)}”.</p>`;
        if (papan) mountPapanKetik(panel.querySelector('.pk'), shown.flatMap((g) => g.items));
      }
    }

    search.addEventListener('input', () => { refState.q = search.value; render(); });
    catBar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-cat]');
      if (!b || b.disabled) return;
      refState.cat[refState.tab] = b.dataset.cat;
      render();
      const again = catBar.querySelector(`[data-cat="${CSS.escape(b.dataset.cat)}"]`);
      if (again) again.focus();
      const tools = main.querySelector('.ref-tools');
      if (tools.getBoundingClientRect().top <= parseFloat(getComputedStyle(tools).top) + 1) global.scrollTo({ top: main.querySelector('.ph').offsetHeight, behavior: 'auto' });
    });
    const tablist = main.querySelector('[role="tablist"]');
    tablist.addEventListener('click', (e) => {
      const t = e.target.closest('[data-tab]');
      if (!t) return;
      refState.tab = t.dataset.tab;
      render();
    });
    tablist.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const i = tabs.findIndex((t) => t.dataset.tab === refState.tab);
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      refState.tab = next.dataset.tab;
      render();
      next.focus();
      e.preventDefault();
    });
    render();
    const hit = entry && panel.querySelector(`[data-entry="${CSS.escape(entry)}"]`);
    if (hit) {
      hit.classList.add('is-hit');
      hit.tabIndex = -1;
      // Setelah route() selesai menggulir ke atas dan memindahkan fokus ke judul.
      setTimeout(() => { hit.scrollIntoView({ block: 'center' }); hit.focus({ preventScroll: true }); });
    }
    return entry || 'Referensi';
  }

  /* ------------------------------------------------------------------ */
  /* Halaman: 404                                                        */
  /* ------------------------------------------------------------------ */

  /* ------------------------------------------------------------------ */
  /* Halaman: Dashboard & Profil                                         */
  /* ------------------------------------------------------------------ */

  /** Medali pencapaian bergambar Sela (jatuh ke ikon biasa bila maskot belum dimuat). */
  const medalHTML = (a, cls = '') => (global.Mascot ? global.Mascot.badge(a.id, { className: cls, fallback: a.icon }) : badgeIcon(a.icon));

  /** Angka ringkas progres untuk dashboard dan profil. */
  function progressSnapshot() {
    const D = global.DRILLS;
    const CH = global.CHALLENGES;
    const ach = achievementList();
    return {
      lessons: [store.doneCount(), lessons.length],
      semua: tracks.ids.reduce(([a, b], id) => { const s = tracks.summary(id); return [a + s.done, b + s.total]; }, [store.doneCount(), lessons.length]),
      drills: D ? [D.fns.reduce((n, f) => n + drillSolved(f), 0), D.fns.reduce((n, f) => n + f.soal.length, 0)] : [0, 0],
      challenges: CH ? [CH.list.filter(chDone).length, CH.list.length] : [0, 0],
      badges: [ach.filter((a) => a.done).length, ach.length],
      ach,
    };
  }

  const pctOf = ([a, b]) => (b ? Math.round((a / b) * 100) : 0);
  const DTABS = [
    ['ringkasan', 'Ringkasan', '#/dashboard'],
    ['belajarku', 'Belajarku', '#/dashboard/belajarku'],
    ['statistik', 'Statistik', '#/dashboard/statistik'],
    ['pencapaian', 'Pencapaian', '#/dashboard/pencapaian'],
    ['langganan', 'Langganan', '#/dashboard/langganan'],
  ];
  const MON_S = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const barRow = (label, [a, b], tone) => `<li class="dj-row" data-tone="${tone}"><span class="dj-lbl">${label}</span><span class="dj-bar" aria-hidden="true"><i style="width:${pctOf([a, b])}%"></i></span><span class="dj-n"><strong>${a}</strong>/${b}</span></li>`;

  /** Tantangan per tingkat (Mudah/Sedang/Sulit) sebagai tiga kotak kecil. */
  function tierTiles() {
    const CH = global.CHALLENGES;
    if (!CH) return '';
    return `<ul class="dt-tiers">${LVS.map((lv, i) => {
      const all = CH.list.filter((c) => c.lv === lv);
      const d = all.filter(chDone).length;
      return `<li class="dt-tier is-${lv.toLowerCase()}"><span>${lv}</span><p><strong>${d}</strong>/${all.length}</p><span class="dt-tbar" aria-hidden="true"><i style="width:${pctOf([d, all.length])}%"></i></span></li>`;
    }).join('')}</ul>`;
  }

  /** Senin s.d. Minggu pekan ini dengan lingkaran hari belajar. */
  function weekDotsHTML() {
    const today = Gamify.dayKey();
    const t = new Date(today + 'T00:00:00');
    const monday = Gamify.addDays(today, -((t.getDay() + 6) % 7));
    return `<ol class="dw" aria-label="Hari belajar pekan ini">${Array.from({ length: 7 }, (_, i) => {
      const k = Gamify.addDays(monday, i);
      const on = !!store.data.days[k];
      const d = new Date(k + 'T00:00:00');
      return `<li class="${on ? 'is-on' : ''}${k === today ? ' is-today' : ''}${k > today ? ' is-future' : ''}"><span class="dw-dot">${on ? CHECK : ''}</span><span class="dw-n">${DAY_NAMES[d.getDay()]}</span><span class="visually-hidden">${on ? 'belajar' : 'belum'}</span></li>`;
    }).join('')}</ol>`;
  }

  function dashRingkasan(user, snap) {
    const lv = myLevel();
    const st = Gamify.streakInfo(store.data.days);
    const nx = nextLesson();
    const start = nx ? nx.lesson : lessons[0];
    const startLv = levelOf(start.level);
    const open = !Auth || Auth.canAccessLevel(start.level);
    const steps = stepsOf(start);
    const stepsDone = steps.filter((s) => stepDone(start, s)).length;
    const lvList = byLevel(start.level);
    const idx = lvList.indexOf(start) + 1;
    const M = global.Mascot;
    const name = user ? (user.name || user.email.split('@')[0]) : '';
    const wins = snap.ach.filter((a) => !a.done).sort((x, y) => y.cur / y.goal - x.cur / x.goal).slice(0, 3);
    const D = global.DRILLS;
    const peta = petaData(); const nyalaPeta = nyala(peta);
    return `
      <div class="dr-top">
        <div>
          <h1 class="dash-h1" tabindex="-1">Halo${name ? `, ${esc(name)}` : ''}!</h1>
          <p class="dash-lede">${st.today ? `Hari ini sudah tercatat. Beruntun ${st.current} hari, lanjutkan besok.` : st.current ? `Beruntun ${st.current} hari. Satu pelajaran pendek hari ini supaya tidak putus.` : 'Selamat datang. Satu pelajaran pendek hari ini sudah cukup untuk mulai beruntun.'}</p>
          ${user ? '' : '<p class="dh-guest">Progres tersimpan di peramban ini saja. <a href="#/masuk">Masuk</a> supaya ikut tersimpan di akunmu.</p>'}
        </div>
        <div class="dr-pulse">
          ${weekDotsHTML()}
          <div class="dr-lv">
            <p><strong>Lv ${lv.n}</strong> <span>${lv.isMax ? 'level maksimal' : `${lv.toNext.toLocaleString('id-ID')} XP lagi ke Lv ${lv.n + 1}`}</span></p>
            <div class="gm-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${lv.pct}" aria-label="Kemajuan ke level berikutnya"><i style="width:${lv.pct}%"></i></div>
            <p class="dr-lv-sub"><strong>${st.current}</strong> hari beruntun · <strong>${lv.xp.toLocaleString('id-ID')}</strong> XP</p>
          </div>
        </div>
      </div>

      <div class="dr-grid">
        <section class="dash-card dr-next" aria-labelledby="dr-next-h">
          ${M ? M.svg(nx && nx.resume ? 'point' : 'wave', { className: 'dr-next-m' }) : ''}
          <p class="dash-k">${nx ? (nx.resume ? 'Lanjut dari sini' : 'Mulai dari sini') : 'Semua pelajaran selesai'}</p>
          <p class="dr-next-lv">Level ${startLv.num} · ${esc(startLv.name)}</p>
          <h2 id="dr-next-h" class="dr-next-t">Pelajaran ${pad(start.no)}: ${esc(start.title)}</h2>
          <p class="dr-next-d">${esc(start.summary || '')}</p>
          <ul class="dr-sel" style="--n:${lvList.length};--h:${Math.ceil(lvList.length / 2)}" aria-label="Pelajaran di level ini">${lvList.map((l) => { const s = store.isDone(l.id) ? 'selesai' : l.id === start.id ? 'berikutnya' : lessonOpen(l) ? '' : 'terkunci'; return `<li><a href="#/pelajaran/${l.id}" data-s="${s}" title="${esc(l.title)}" aria-label="Pelajaran ${pad(l.no)}: ${esc(l.title)}${s ? `, ${s}` : ''}">${pad(l.no)}</a></li>`; }).join('')}</ul>
          <div class="dr-next-prog"><span>Pelajaran <strong>${idx}</strong> dari ${lvList.length} di level ini</span><span>${stepsDone}/${steps.length} tahap</span></div>
          <div class="gm-bar" aria-hidden="true"><i style="width:${pctOf([stepsDone, steps.length])}%"></i></div>
          <div class="dr-next-act">
            ${open ? `<a class="btn btn-primary" href="#/pelajaran/${start.id}">${nx && nx.resume ? 'Lanjutkan' : 'Mulai'} ${ARROW}</a>` : `<a class="btn btn-primary" href="#/excel/harga">${LOCK} Buka dengan Pro</a>`}
            <a class="btn btn-ghost" href="#/belajar/${start.level}">Lihat silabus</a>
          </div>
        </section>
        <div class="dr-side">
          <section class="dash-card dr-today" aria-labelledby="dr-today-h">
            <h2 id="dr-today-h" class="dash-card-t">Hari ini</h2>
            <p class="dr-today-s"><span class="gm-flame${st.current ? ' is-on' : ''}">${badgeIcon('flame')}</span>${st.today ? 'Hari belajar sudah tercatat' : 'Belum ada aktivitas hari ini'}</p>
            <p class="dr-today-d">${st.today ? 'Mau tambah? Coba satu soal latihan harian.' : 'Satu soal ringan sudah cukup untuk mencatat hari ini.'}</p>
            <a class="dash-link" href="#/latihan-harian">Latihan harian ${ARROW}</a>
          </section>
          <section class="dash-card" aria-labelledby="dr-wins-h">
            <h2 id="dr-wins-h" class="dash-card-t">Badge berikutnya</h2>
            <ul class="dr-wins">${wins.map((a) => `<li>${medalHTML(a, 'dr-win-m')}<div><p><strong>${esc(a.title)}</strong><span>${a.cur}/${a.goal}</span></p><span class="dj-bar" aria-hidden="true"><i style="width:${pctOf([a.cur, a.goal])}%"></i></span><small>${esc(a.desc)}</small></div></li>`).join('') || '<li>Semua badge sudah terbuka.</li>'}</ul>
          </section>
        </div>
      </div>

      <a class="dr-peta" href="#/peta">
        <span class="dr-peta-t"><strong>Peta bintang</strong><span>${nyalaPeta[0] ? `${nyalaPeta[0]} dari ${nyalaPeta[1]} bintangmu sudah menyala.` : `${nyalaPeta[1]} pelajaran menunggu dinyalakan.`} Tiap bintang satu pelajaran.</span><span class="dr-peta-go">Buka peta ${ARROW}</span></span>
        ${galaksi(peta)}
      </a>

      <div class="dash-sec-head"><h2>Perjalananmu</h2><a href="#/dashboard/belajarku">Buka Belajarku ${ARROW}</a></div>
      <div class="dj-grid">
        <section class="dash-card dj-card" data-tone="t1"><div class="dj-head"><span class="dj-ico">${badgeIcon('book')}</span><h3>Kurikulum</h3><a href="#/belajar">Jelajahi ${ARROW}</a></div>
          <ul class="dj-list">${levels.map((L, i) => { const p = levelProgress(L.id); return barRow(`Excel · ${esc(L.name)}`, [p.done, p.total], 't1'); }).join('')}${peta.slice(1).map((j) => barRow(j.name, nyala([j]), j.id === 'sql' ? 't3' : 't2')).join('')}</ul></section>
        <section class="dash-card dj-card" data-tone="t3"><div class="dj-head"><span class="dj-ico">${badgeIcon('spark')}</span><h3>Latihan per fungsi</h3><a href="#/latihan">Jelajahi ${ARROW}</a></div>
          <ul class="dj-list">${D ? D.categories.slice(0, 4).map((c) => barRow(esc(c.name), [c.fns.reduce((n, f) => n + drillSolved(f), 0), c.fns.reduce((n, f) => n + f.soal.length, 0)], 't3')).join('') : ''}</ul>
          <p class="dj-foot"><strong>${snap.drills[0]}</strong> dari ${snap.drills[1]} soal benar di ${D ? D.categories.length : 0} kategori</p></section>
        <section class="dash-card dj-card" data-tone="t2"><div class="dj-head"><span class="dj-ico">${badgeIcon('trophy')}</span><h3>Tantangan</h3><a href="#/tantangan">Jelajahi ${ARROW}</a></div>
          <p class="dj-sum"><strong>${snap.challenges[0]}</strong> dari ${snap.challenges[1]} kasus selesai</p>
          <p class="dj-sub">Per tingkat</p>${tierTiles()}</section>
        <section class="dash-card dj-card" data-tone="t5"><div class="dj-head"><span class="dj-ico">${badgeIcon('star')}</span><h3>Badge &amp; level</h3><a href="#/dashboard/pencapaian">Lihat ${ARROW}</a></div>
          <ul class="dj-list">${barRow('Badge terbuka', snap.badges, 't5')}${barRow(`Level ${lv.n} ke ${Gamify.MAX_LEVEL}`, [lv.n, Gamify.MAX_LEVEL], 't5')}${barRow('Hari belajar (target 30)', [Math.min(st.total, 30), 30], 't5')}</ul></section>
      </div>`;
  }

  function dashBelajarku(snap) {
    const started = lessons.filter((l) => !store.isDone(l.id) && (stepsOf(l).some((s) => stepDone(l, s)) || store.data.last === l.id));
    const done = lessons.filter((l) => store.isDone(l.id));
    const D = global.DRILLS;
    const M = global.Mascot;
    const card = (l) => {
      const steps = stepsOf(l);
      const n = steps.filter((s) => stepDone(l, s)).length;
      const L = levelOf(l.level);
      const open = lessonOpen(l);
      return `<li class="dash-card bk-card"><p class="dash-k">Level ${L.num} · ${esc(L.name)}</p><h3>${pad(l.no)} · ${esc(l.title)}</h3>
        <p class="bk-meta"><span>${n}/${steps.length} tahap</span>${stepDots(l)}</p>
        <div class="gm-bar" aria-hidden="true"><i style="width:${pctOf([n, steps.length])}%"></i></div>
        ${open ? `<a class="btn btn-primary btn-sm" href="#/pelajaran/${l.id}">Lanjutkan ${ARROW}</a>` : `<a class="btn btn-primary btn-sm" href="#/excel/harga">${LOCK} Buka dengan Pro</a>`}</li>`;
    };
    return `
      ${pageHero({ kind: 'latihan', title: 'Belajarku', lede: 'Semua yang sedang dan sudah kamu kerjakan, di satu tempat.', facts: [[snap.semua[0], `dari ${snap.semua[1]} pelajaran`], [snap.drills[0], 'soal latihan benar'], [snap.challenges[0] + tracks.ids.reduce((n, id) => n + tracks.stats(id).challenges[0], 0), 'tantangan selesai']] })}
      <div class="dash-sec-head"><h2>Sedang dikerjakan <span>(${started.length})</span></h2></div>
      ${started.length ? `<ul class="bk-grid">${started.map(card).join('')}</ul>` : `<div class="dash-card dash-empty">${M ? M.svg('point', { className: 'dash-empty-m' }) : ''}<div><p><strong>Belum ada pelajaran yang setengah jalan.</strong></p><p>Pilih level di halaman Belajar untuk mulai.</p><a class="btn btn-primary btn-sm" href="#/belajar">Ke Belajar ${ARROW}</a></div></div>`}

      <div class="dash-sec-head"><h2>Latihan &amp; tantangan</h2></div>
      <div class="dj-grid">
        <section class="dash-card dj-card" data-tone="t3"><div class="dj-head"><span class="dj-ico">${badgeIcon('spark')}</span><div><h3>Latihan per fungsi</h3><p class="dj-sum"><strong>${snap.drills[0]}</strong> dari ${snap.drills[1]} soal benar</p></div><a href="#/latihan">Soal berikutnya ${ARROW}</a></div>
          <ul class="dj-list">${D ? D.categories.map((c) => barRow(esc(c.name), [c.fns.reduce((n, f) => n + drillSolved(f), 0), c.fns.reduce((n, f) => n + f.soal.length, 0)], 't3')).join('') : ''}</ul></section>
        <section class="dash-card dj-card" data-tone="t2"><div class="dj-head"><span class="dj-ico">${badgeIcon('trophy')}</span><div><h3>Tantangan kasus kerja</h3><p class="dj-sum"><strong>${snap.challenges[0]}</strong> dari ${snap.challenges[1]} selesai</p></div><a href="#/tantangan">Kasus berikutnya ${ARROW}</a></div>
          ${tierTiles()}</section>
      </div>

      <div class="dash-sec-head"><h2>Sudah tamat <span>(${done.length})</span></h2>${done.length ? `<a href="#/dashboard/pencapaian">Lihat badge ${ARROW}</a>` : ''}</div>
      ${done.length ? `<ul class="bk-done">${done.map((l) => { const L = levelOf(l.level); return `<li><span class="bk-ok">${CHECK}</span><div><p class="bk-t">${pad(l.no)} · ${esc(l.title)}</p><p class="bk-s">Level ${L.num} · ${esc(L.name)}</p></div><a class="btn btn-ghost btn-sm" href="#/pelajaran/${l.id}">Buka lagi</a></li>`; }).join('')}</ul>` : '<p class="dash-muted">Belum ada pelajaran yang selesai. Pelajaran dianggap tamat setelah semua tahapnya selesai.</p>'}`;
  }

  function dashStatistik(snap) {
    const lv = myLevel();
    const st = Gamify.streakInfo(store.data.days);
    const days = store.data.days;
    const today = Gamify.dayKey();
    const t = new Date(today + 'T00:00:00');
    const monday = Gamify.addDays(today, -((t.getDay() + 6) % 7));
    const weekCount = (mon) => Array.from({ length: 7 }, (_, i) => (days[Gamify.addDays(mon, i)] ? 1 : 0)).reduce((a, b) => a + b, 0);
    const weeks = Array.from({ length: 12 }, (_, i) => Gamify.addDays(monday, -(11 - i) * 7));
    const counts = weeks.map(weekCount);
    const avg = (counts.reduce((a, b) => a + b, 0) / 12).toFixed(1).replace('.', ',');
    const thisWeek = counts[11];
    // Peta aktivitas 52 pekan terakhir: kolom = pekan, baris = Senin..Minggu.
    const HW = 52;
    const startMon = Gamify.addDays(monday, -(HW - 1) * 7);
    let lastMonth = -1;
    const heatCols = Array.from({ length: HW }, (_, w) => {
      const mon = Gamify.addDays(startMon, w * 7);
      const m = new Date(mon + 'T00:00:00').getMonth();
      // Bulan pertama yang cuma tersisa satu dua minggu tidak diberi nama; labelnya akan menimpa bulan berikutnya.
      const label = m !== lastMonth && (w || new Date(Gamify.addDays(startMon, 14) + 'T00:00:00').getMonth() === m) ? MON_S[m] : '';
      lastMonth = m;
      const cells = Array.from({ length: 7 }, (_, d) => {
        const k = Gamify.addDays(mon, d);
        return `<i class="${days[k] ? 'is-on' : ''}${k > today ? ' is-future' : k === today ? ' is-kini' : ''}" title="${k}${days[k] ? ': belajar' : ''}"></i>`;
      }).join('');
      return `<div class="hm-col" style="--k:${w}"><span class="hm-m">${label}</span>${cells}</div>`;
    }).join('');
    const active26 = Object.keys(days).filter((k) => k >= startMon && k <= today).length;
    const D = global.DRILLS;
    return `
      <section class="ph ph--stat" aria-labelledby="sx-h-h">
        <div class="ph-text">
          <h1 class="ph-title" tabindex="-1">Statistik</h1>
          <p class="ph-lede">${active26 ? 'Setiap hari belajar menyalakan satu sel di lembar ini.' : 'Satu hari belajar menyalakan satu sel. Sel hari ini masih menunggu kamu.'}</p>
        </div>
        <ul class="ph-facts">
          <li><strong>${st.current}</strong><span>hari beruntun, terpanjang ${st.best}</span></li>
          <li><strong>${thisWeek}</strong><span>dari 7 hari pekan ini</span></li>
          <li><strong>${lv.n}</strong><span>level sekarang, ${lv.isMax ? 'sudah maksimal' : `naik ${lv.toNext.toLocaleString('id-ID')} XP lagi`}</span></li>
        </ul>
        <div class="sx-lembar">
          <h2 id="sx-h-h">${active26} hari aktif dalam 52 pekan</h2>
          <div class="hm"><div class="hm-days" aria-hidden="true"><span></span><span>Sen</span><span></span><span>Rab</span><span></span><span>Jum</span><span></span></div><div class="hm-grid" role="img" aria-label="${active26} hari belajar dalam 52 pekan terakhir">${heatCols}</div></div>
          <p class="hm-legend"><span>Kosong</span><i></i><i class="is-on"></i><span>Belajar</span><i class="is-kini"></i><span>Hari ini</span></p>
        </div>
      </section>
      <section class="dash-card sx-chart" aria-labelledby="sx-w-h">
        <div class="dash-card-head"><h2 id="sx-w-h">Seberapa rutin kamu belajar tiap pekan?</h2><span class="dash-muted">12 pekan terakhir · rata-rata ${avg} hari/pekan</span></div>
        <ol class="wbar" aria-label="Hari belajar per pekan">${weeks.map((w, i) => { const d = new Date(w + 'T00:00:00'); return `<li class="${i === 11 ? 'is-now' : ''}"><span class="wbar-v">${counts[i]}</span><span class="wbar-b" style="--h:${(counts[i] / 7) * 100}%"></span><span class="wbar-l">${i === 11 ? 'Ini' : `${d.getDate()} ${MON_S[d.getMonth()]}`}</span></li>`; }).join('')}</ol>
      </section>
      <p class="dash-muted sx-note">Satu hari tercatat saat kamu membuka pelajaran, latihan, atau tantangan.</p>
      <div class="sx-bottom">
        <section class="dash-card" aria-labelledby="sx-d-h"><h2 id="sx-d-h" class="dash-card-t">Yang sudah kamu bereskan</h2>
          <ul class="dj-list">${barRow('Pelajaran', snap.semua, 't1')}${barRow('Soal latihan Excel', snap.drills, 't3')}${barRow('Tantangan Excel', snap.challenges, 't2')}${barRow('Badge', snap.badges, 't5')}</ul>
          ${D ? `<p class="dj-sub">Per level Excel</p><ul class="dj-list">${levels.map((L) => { const p = levelProgress(L.id); return barRow(esc(L.name), [p.done, p.total], 't1'); }).join('')}</ul>` : ''}
        </section>
        <section class="dash-card sx-rank" aria-labelledby="sx-r-h">
          ${global.Mascot ? global.Mascot.svg('cheer', { className: 'sx-rank-m' }) : ''}
          <h2 id="sx-r-h" class="dash-card-t">Peringkat</h2>
          <p class="dash-muted">Bukan lomba, hanya untuk yang penasaran. Peringkat dihitung dari total XP pengguna yang masuk.</p>
          <a class="btn btn-ghost btn-sm" href="#/komunitas">Buka papan peringkat ${ARROW}</a>
        </section>
      </div>`;
  }

  function dashPencapaian(snap) {
    const M = global.Mascot;
    // Etalase tiga badge: yang sudah terbuka didahulukan, sisanya yang paling dekat terbuka.
    const rak = [...snap.ach.filter((a) => a.done).reverse(), ...snap.ach.filter((a) => !a.done).sort((x, y) => y.cur / y.goal - x.cur / x.goal)].slice(0, 3);
    const how = [
      ['book', 'Selesaikan pelajaran', 'Tamatkan pelajaran dan satu level penuh.', '#/belajar', 'Ke Belajar'],
      ['spark', 'Jawab latihan', 'Latihan benar, apalagi tanpa membuka kunci.', '#/latihan', 'Ke Latihan'],
      ['flame', 'Belajar rutin', 'Beruntun 3, 7, dan 30 hari.', '#/latihan-harian', 'Latihan harian'],
      ['star', 'Naik level', 'Kumpulkan XP sampai level 5 dan level maksimal.', '#/komunitas', 'Tangga level'],
    ];
    return `
      <header class="ph ph--capai">
        <div class="ph-text">
          <h1 class="ph-title" tabindex="-1">Pencapaian</h1>
          <p class="ph-lede">Tiap jalur punya badge dan maskotnya sendiri. XP tetap satu, dikumpulkan dari semua jalur.</p>
          <ul class="ph-facts"><li><strong>${snap.badges[0]}</strong><span>dari ${snap.badges[1]} badge</span></li><li><strong>${myLevel().n}</strong><span>level sekarang</span></li></ul>
        </div>
        ${M ? `<ul class="pc-rak">${rak.map((a) => `<li class="${a.done ? 'is-raih' : ''}">${M.badge(a.id, { fallback: a.icon })}<span>${esc(a.title)}</span></li>`).join('')}</ul>` : ''}
      </header>
      <section class="dash-card pc-how" aria-labelledby="pc-how-h">
        <div class="pc-how-head">${M ? M.svg('think', { className: 'pc-how-m' }) : ''}<div><h2 id="pc-how-h" class="dash-card-t">Cara membuka badge</h2><p class="dash-muted">Badge terbuka otomatis begitu syaratnya terpenuhi. Tidak perlu daftar atau bayar.</p></div></div>
        <ul class="pc-how-grid">${how.map(([ic, t, d, href, cta], i) => `<li data-tone="t${[1, 3, 4, 5][i]}"><p class="pc-how-t"><span class="dj-ico">${badgeIcon(ic)}</span>${t}</p><p>${d}</p><a href="${href}">${cta} ${ARROW}</a></li>`).join('')}</ul>
      </section>
      <div class="dash-sec-head"><h2>Sertifikat</h2><a href="#/sertifikat">Semua sertifikat ${ARROW}</a></div>
      ${certStripHTML()}
      <div class="dash-sec-head"><h2>Koleksi badge</h2><span class="dash-muted"><strong>${snap.badges[0]}</strong> dari ${snap.badges[1]} terbuka</span></div>
      ${badgeCollection(snap.ach)}`;
  }

  function dashLangganan(user) {
    const plans = CFG.plans || [];
    const pid = user ? Auth.plan() : 'free';
    const cur = plans.find((p) => p.id === pid) || plans[0] || { name: 'Gratis', features: [] };
    const free = plans.find((p) => p.id === 'free') || { features: [] };
    const pro = plans.find((p) => p.id === 'bulanan') || { features: [] };
    const until = user && Auth.planUntil ? Auth.planUntil() : null;
    const isFree = pid === 'free';
    return `
      <header class="ph ph--paket">
        <div class="ph-text">
          <h1 class="ph-title" tabindex="-1">${isFree ? 'Paket Gratis' : `Paket ${esc(cur.name)}`}</h1>
          <p class="ph-lede">${!user ? 'Masuk untuk melihat paket di akunmu.' : isFree ? 'Progres, XP, dan badge dari materi gratis tetap kamu dapat.' : until ? `Aktif sampai ${new Date(until).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'Aktif tanpa batas waktu.'}</p>
          <a class="btn ph-btn" href="#/harga">${isFree ? 'Lihat paket Pro' : 'Lihat semua paket'}</a>
        </div>
        ${global.Mascot ? `<div class="ph-tiga" aria-hidden="true">${['seqi', 'sela', 'kardi'].map((who) => global.Mascot.svg(isFree ? 'wave' : 'cheer', { who })).join('')}</div>` : ''}
      </header>
      <section class="dash-card ls-card">
        <div class="ls-cols">
          <div class="ls-box"><p class="ls-k">Yang sudah kamu punya</p><ul>${(isFree ? free.features : [...free.features, ...pro.features]).map((f) => `<li>${CHECK}${esc(f)}</li>`).join('')}</ul></div>
          ${isFree ? `<div class="ls-box is-pro"><p class="ls-k">Terbuka dengan Pro</p><ul>${pro.features.map((f) => `<li>${CHECK}${esc(f)}</li>`).join('')}</ul></div>` : ''}
        </div>
      </section>
      <div class="dash-sec-head"><h2>Riwayat pembayaran</h2></div>
      <div class="dash-card dash-empty"><div><p>${user ? 'Riwayat tagihan dan status pembayaran QRIS ada di halaman Akun.' : 'Masuk untuk melihat riwayat pembayaranmu.'}</p>${user ? `<a class="btn btn-ghost btn-sm" href="#/akun">Buka riwayat di Akun ${ARROW}</a>` : '<a class="btn btn-primary btn-sm" href="#/masuk">Masuk</a>'}</div></div>`;
  }

  function viewDashboard(tab = 'ringkasan') {
    ensureCerts();
    const t = DTABS.find((x) => x[0] === tab) ? tab : 'ringkasan';
    const user = Auth.user();
    const snap = progressSnapshot();
    const body = t === 'belajarku' ? dashBelajarku(snap) : t === 'statistik' ? dashStatistik(snap) : t === 'pencapaian' ? dashPencapaian(snap) : t === 'langganan' ? dashLangganan(user) : dashRingkasan(user, snap);
    main.innerHTML = `
      <div class="container dash">
        <nav class="dtabs" aria-label="Bagian dashboard"><span class="dtabs-k">Dashboard</span><div class="dtabs-list">${DTABS.map(([id, label, href]) => `<a href="${href}"${id === t ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</div></nav>
        <div class="dash-body">${body}</div>
      </div>`;
    // Peta aktivitas dibuka dari pekan terbaru; di HP lembarnya lebih lebar dari layar.
    main.querySelectorAll('.hm').forEach((h) => { h.scrollLeft = h.scrollWidth; });
    // Bagian yang sedang dibuka selalu terlihat di deretan tab, juga saat deretannya lebih lebar dari layar.
    const tabs = main.querySelector('.dtabs-list'); const kini = tabs.querySelector('[aria-current]');
    if (kini) tabs.scrollLeft = kini.offsetLeft - tabs.offsetLeft - (tabs.clientWidth - kini.offsetWidth) / 2;
    return t === 'ringkasan' ? 'Dashboard' : `${DTABS.find((x) => x[0] === t)[1]} · Dashboard`;
  }

  function viewProfile() {
    ensureCerts();
    const user = Auth.user();
    const snap = progressSnapshot();
    const lv = myLevel();
    const st = Gamify.streakInfo(store.data.days);
    const plan = user ? Auth.plan() : 'free';
    const display = user ? (user.name || user.email.split('@')[0]) : 'Tamu';
    const ini = (display.trim()[0] || '?').toUpperCase();
    const since = user && user.created ? new Date(user.created) : null;
    const ladder = Gamify.TIERS.map((T) => `<li class="${T.tier < lv.tier ? 'is-past' : T.tier === lv.tier ? 'is-me' : ''}"><span class="pl-dot">${T.tier}</span><span class="pl-name">${esc(T.name)}</span><span class="pl-xp">Lv ${T.from}–${T.to} · ${T.min.toLocaleString('id-ID')} XP</span></li>`).join('');

    main.innerHTML = `
      <div class="container prof">
        <section class="pf-hero" aria-labelledby="pf-name">
          <div class="pf-cover" aria-hidden="true">${global.Mascot ? global.Mascot.svg('cheer', { className: 'pf-cover-m' }) : ''}</div>
          <div class="pf-id">
            <span class="pf-avatar" aria-hidden="true">${user && user.avatar ? `<img src="${esc(user.avatar)}" alt="">` : esc(ini)}<span class="pf-lv">${lv.n}</span></span>
            <div class="pf-who">
              <h1 id="pf-name" class="pf-name" tabindex="-1">${esc(display)}</h1>
              <p class="pf-meta">
                <span class="pf-chip is-lv">Level ${lv.n} · ${esc(lv.name)}</span>
                ${user ? `<span class="pf-chip ${plan !== 'free' ? 'is-pro' : ''}">${plan !== 'free' ? 'Pro' : 'Gratis'}</span>` : ''}
                ${since ? `<span class="pf-since">Bergabung ${MONTHS[since.getMonth()]} ${since.getFullYear()}</span>` : ''}
              </p>
            </div>
            <div class="pf-actions">
              ${user ? '<a class="btn btn-ghost btn-sm" href="#/akun">Pengaturan akun</a><a class="btn btn-primary btn-sm" href="#/dashboard">Dashboard</a>'
                : '<a class="btn btn-ghost btn-sm" href="#/masuk">Masuk</a><a class="btn btn-primary btn-sm" href="#/daftar">Daftar gratis</a>'}
            </div>
          </div>
          <dl class="pf-stats">
            <div data-tone="t1"><dt>Total XP</dt><dd>${lv.xp.toLocaleString('id-ID')}</dd></div>
            <div data-tone="t2"><dt>Badge</dt><dd>${snap.badges[0]}<small>/${snap.badges[1]}</small></dd></div>
            <div data-tone="t4"><dt>Beruntun terpanjang</dt><dd>${st.best}<small> hari</small></dd></div>
            <div data-tone="t3"><dt>Hari belajar</dt><dd>${st.total}</dd></div>
            <div data-tone="t5"><dt>Pelajaran</dt><dd>${snap.semua[0]}<small>/${snap.semua[1]}</small></dd></div>
          </dl>
        </section>
        ${user ? '' : '<p class="pf-guest">Kamu belum masuk. Progres dan badge di bawah tersimpan di peramban ini saja.</p>'}

        ${user ? `<section class="pf-sec" aria-labelledby="pf-certs">
          <div class="pf-sec-head"><h2 id="pf-certs">Sertifikat</h2><p><a href="#/sertifikat">Cara mendapatkan</a></p></div>
          ${certStripHTML()}
        </section>` : ''}

        <section class="pf-sec" aria-labelledby="pf-badges">
          <div class="pf-sec-head"><h2 id="pf-badges">Koleksi badge</h2><p><strong>${snap.badges[0]}</strong> dari ${snap.badges[1]} terbuka</p></div>
          ${badgeCollection(snap.ach)}
        </section>

        <section class="pf-sec" aria-labelledby="pf-ladder">
          <div class="pf-sec-head"><h2 id="pf-ladder">Perjalanan level</h2><p>${lv.isMax ? 'Level maksimal tercapai' : `${lv.toNext.toLocaleString('id-ID')} XP lagi ke Level ${lv.next.n}`}</p></div>
          <ol class="pf-ladder">${ladder}</ol>
        </section>
      </div>`;
    return 'Profil';
  }

  /* ------------------------------------------------------------------ */
  /* Sertifikat & ujian akhir                                            */
  /* ------------------------------------------------------------------ */

  const EXAM_PASS = 0.8; // batas lulus
  const examN = (c) => (c.course ? 10 : 15); // soal per ujian: materi SQL/SCM lebih pendek dari satu level Excel
  const examMin = (c) => Math.ceil(examN(c) * EXAM_PASS);
  const CERT_PROD = {
    excel: { name: 'Selaras Excel', unit: 'level', host: 'sela', tag: 'Belajar Excel, sel demi sel.',
      col: ['#0B3D2A', '#C8F169', '#CFE8D9', '#0F5A3C'], // panel, aksen, teks redup, teks judul
      topic: 'Mulai dari mengisi data dan rumus dasar sampai lookup, PivotTable, analisis, dan laporan dengan Excel.' },
    sql: { name: 'Selaras SQL', unit: 'materi', host: 'seqi', tag: 'Bertanya langsung ke data.',
      col: ['#0F3A7D', '#9CC6FF', '#D3E3FB', '#1D5FC4'],
      topic: 'Mulai dari SELECT dan WHERE sampai JOIN, CTE, window function, dan laporan bisnis.' },
    scm: { name: 'Selaras Supply Chain', unit: 'materi', host: 'kardi', tag: 'Stok pas, kiriman tepat waktu.',
      col: ['#26282F', '#FFC527', '#DEDBD0', '#765600'],
      topic: 'Persediaan, gudang, pembelian, peramalan, perencanaan produksi, dan distribusi.' },
  };
  /** Satu sertifikat per materi (level Excel, materi SQL/SCM), ditambah satu "Tamat" per produk (`all`). */
  const CERTS = [
    { id: 'pemula', prod: 'excel', title: 'Excel Pemula', level: 'pemula', medal: 'book' },
    { id: 'menengah', prod: 'excel', title: 'Excel Menengah', level: 'menengah', medal: 'shield' },
    { id: 'mahir', prod: 'excel', title: 'Excel Mahir', level: 'mahir', medal: 'star' },
    { id: 'selaras', prod: 'excel', title: 'Tamat Excel', all: true, medal: 'trophy' },
    ...[['sql', 'Tamat SQL', 'sql-tamat'], ['scm', 'Tamat Supply Chain', 'scm-tamat']].flatMap(([prod, title, medal]) => [
      ...global.SELARAS_TRACKS[prod].courses.map((k) => ({ id: k.id, prod, title: k.title, course: k.id, free: k.free, topic: k.desc, medal: `cert-${k.id}` })),
      { id: prod, prod, title, all: true, medal },
    ]),
  ];
  /** Produk yang sedang dibuka di situs ini. */
  const certProds = () => ['excel', ...tracks.ids.filter((id) => id !== 'excel')];
  const prodCerts = (prod) => CERTS.filter((c) => c.prod === prod);
  /** Data satu kelas (level Excel atau materi SQL / Supply Chain) untuk kartu dan ujian. */
  function certClass(c) {
    if (c.course) {
      const st = tracks.stats(c.prod);
      const [done, total] = st.courses[c.course];
      const mine = (l) => l.course === c.course;
      return {
        name: c.title, kicker: CERT_PROD[c.prod].name, scope: `materi ${c.title}`, learn: `#/${c.prod}/belajar/${c.course}`, plan: `#/${c.prod}/harga`, host: CERT_PROD[c.prod].host,
        p: { done, total, pct: pctOf([done, total]) },
        open: c.free || Auth.plan() !== 'free', left: st.left.filter(mine), pool: st.exam.filter(({ l }) => mine(l)).map(({ l, q }) => ({ lesson: l, q })),
      };
    }
    const L = levelOf(c.level);
    const ref = (l) => ({ title: `${pad(l.no)} · ${l.title}`, href: `#/pelajaran/${l.id}` });
    return {
      name: L.name, kicker: `Level ${L.num} · ${L.name}`, scope: `kuis level ${L.name}`, learn: `#/belajar/${c.level}`, plan: '#/excel/harga', host: 'sela',
      p: levelProgress(c.level, certLessons(c.level)), open: Auth.canAccessLevel(c.level),
      left: certLessons(c.level).filter((l) => !store.isDone(l.id)).map(ref),
      pool: certLessons(c.level).flatMap((l) => { const r = { ...ref(l), href: `#/pelajaran/${l.id}/materi` }; return l.quiz.map((q) => ({ lesson: r, q })); }),
    };
  }
  /** Teks soal; `kode` di antara backtick ditampilkan sebagai kode. */
  const examText = (t) => esc(t).replace(/`([^`]+)`/g, '<code>$1</code>');
  const certInfo = (id) => CERTS.find((c) => c.id === id);
  const certUrl = (code) => `${String(CFG.siteUrl || location.origin + location.pathname).replace(/\/?$/, '/')}#/sertifikat/${code}`;
  const fmtDate = (iso) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const scorePct = (c) => (c.total ? `${Math.round((c.score / c.total) * 100)}%` : null);
  const certToast = (title, sub) => notify(`${badgeIcon('trophy')}<div><strong>${title}</strong>${sub ? `<span>${sub}</span>` : ''}</div>`, 'level');
  const certFail = (msg) => notify(`${badgeIcon('star')}<div><strong>Belum berhasil</strong><span>${esc(msg)}</span></div>`, 'info');

  /** Sertifikat milik akun yang sedang masuk (diambil sekali, lalu disimpan di memori). */
  const certCache = { uid: null, list: [], loaded: false, promise: null, error: null };
  function myCerts() {
    const u = Auth.user();
    return u && certCache.uid === u.id ? certCache.list : [];
  }
  function loadMyCerts(force) {
    const u = Auth.user();
    if (!u) return Promise.resolve([]);
    if (certCache.uid !== u.id) Object.assign(certCache, { uid: u.id, list: [], loaded: false, promise: null, error: null });
    if (certCache.promise && !force) return certCache.promise;
    const uid = u.id;
    certCache.promise = Auth.certificates().then((list) => {
      if (certCache.uid === uid) Object.assign(certCache, { list, loaded: true, error: null });
      return list;
    }, (e) => {
      if (certCache.uid === uid) Object.assign(certCache, { loaded: true, error: e.code === 'setup' ? e.message : 'Daftar sertifikatmu belum bisa dimuat. Muat ulang halaman sebentar lagi.' });
      return [];
    });
    return certCache.promise;
  }
  /** Muat sertifikat di belakang layar; gambar ulang halaman bila ternyata ada isinya. */
  function ensureCerts() {
    const u = Auth.user();
    if (!u || (certCache.uid === u.id && certCache.promise)) return;
    const seq = routeSeq;
    loadMyCerts().then((list) => { if ((list.length || certCache.error) && seq === routeSeq) route(); });
  }
  function rememberCert(c) {
    const u = Auth.user();
    if (!u) return;
    if (certCache.uid !== u.id) Object.assign(certCache, { uid: u.id, list: [], loaded: true, promise: Promise.resolve([]), error: null });
    if (!certCache.list.some((x) => x.code === c.code)) certCache.list = [...certCache.list, c];
  }
  const ownedCert = (kind) => myCerts().find((c) => c.kind === kind) || null;

  /** Riwayat nilai ujian, hanya di peramban ini. */
  const examLog = {
    key() { return store.uid ? `xlbelajar:ujian:u:${store.uid}` : 'xlbelajar:ujian'; },
    all() {
      try {
        const v = JSON.parse(localStorage.getItem(this.key()) || '{}');
        return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
      } catch (e) { return {}; }
    },
    get(kind) { const v = this.all()[kind]; return v && typeof v.best === 'number' ? v : null; },
    add(kind, score, total) {
      const all = this.all();
      const old = all[kind] || {};
      all[kind] = { best: Math.max(old.best || 0, score), total, last: score, tries: (old.tries || 0) + 1, at: Date.now() };
      try { localStorage.setItem(this.key(), JSON.stringify(all)); } catch (e) { /* penyimpanan penuh: abaikan */ }
    },
  };

  /** Posisi pengguna untuk satu sertifikat: sudah punya, siap ujian, masih belajar, dst. */
  function certStatus(c) {
    const owned = ownedCert(c.id);
    if (owned) return { state: 'owned', cert: owned };
    if (c.all) {
      const parts = prodCerts(c.prod).filter((x) => !x.all);
      const have = parts.filter((x) => ownedCert(x.id)).length;
      return { state: have === parts.length ? 'ready' : 'locked', have, need: parts.length };
    }
    const { p, open } = certClass(c);
    if (!open) return { state: 'plan', p };
    if (p.done < p.total) return { state: 'learning', p };
    return { state: 'exam', p };
  }

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  /** `n` soal acak dari satu kelas: tiap pelajaran kebagian satu dulu, sisanya diambil acak. */
  function drawExam(pool, n) {
    const groups = new Map();
    pool.forEach((it, i) => { const k = it.lesson.href; if (!groups.has(k)) groups.set(k, []); groups.get(k).push({ ...it, at: i }); });
    const perLesson = [...groups.values()].map(shuffle);
    const first = perLesson.map((a) => a.shift()).filter(Boolean);
    const picked = [...shuffle(first), ...shuffle(perLesson.flat())].slice(0, n);
    return shuffle(picked).map((it) => {
      // Opsi seperti "Keduanya" bergantung pada urutan, jadi urutan opsi tidak diacak.
      return { ...it, order: it.q.options.map((_, k) => k) };
    });
  }

  /* ---------- Gambar sertifikat (SVG) ---------- */

  /** Memecah teks jadi beberapa baris; lebar huruf diperkirakan dari jumlah karakter. */
  function wrapText(text, max) {
    const lines = [];
    let cur = '';
    for (const w of String(text).split(/\s+/)) {
      if (cur && (cur + ' ' + w).length > max) { lines.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w;
    }
    if (cur) lines.push(cur);
    return lines;
  }
  /** Menaruh SVG maskot di dalam SVG lain pada posisi tertentu. */
  const svgAt = (markup, x, y, w, h) => markup.replace(/ class="[^"]*"/, '').replace(/^<svg\b/, `<svg x="${x}" y="${y}" width="${w}" height="${h}"`);

  function certSVG(c) {
    const info = certInfo(c.kind);
    const L = info.level ? levelOf(info.level) : null;
    const P = CERT_PROD[info.prod];
    const [dark, accent, mute, ink] = P.col;
    const st = info.prod === 'excel' ? null : tracks.stats(info.prod);
    const n = info.course ? st.courses[info.course][1] : st ? st.total : L ? certLessons(L.id).length : lessons.filter((l) => !l.intro).length;
    const SANS = `font-family="'Figtree', 'Segoe UI', Arial, sans-serif"`;
    const SERIF = `font-family="'Instrument Serif', Georgia, 'Times New Roman', serif"`;
    const MONO = `font-family="'Geist Mono', Consolas, monospace"`;
    const name = String(c.full_name || '');
    const nameSize = name.length > 34 ? 50 : name.length > 26 ? 60 : 72;
    const lead = info.course
      ? `telah menyelesaikan ${n} pelajaran materi ${info.title} di ${P.name} dan lulus ujian akhir dengan nilai ${scorePct(c)}.`
      : st
      ? `telah menyelesaikan seluruh kurikulum ${P.name}: ${n} pelajaran dalam ${Object.keys(st.courses).length} materi${c.total ? `, dengan nilai ujian akhir ${scorePct(c)}` : ''}.`
      : L
      ? `telah menyelesaikan ${n} pelajaran level ${L.name} di Selaras dan lulus ujian akhir dengan nilai ${scorePct(c)}.`
      : `telah menyelesaikan seluruh kurikulum Selaras Excel: ${n} pelajaran dari level Pemula, Menengah, dan Mahir.`;
    const topic = info.topic || (L ? L.desc : P.topic);
    // Judul materi bisa sampai 30 huruf: kecilkan di kanan, pecah jadi beberapa baris di panel kiri.
    const titleSize = Math.min(104, Math.floor(1020 / (info.title.length * 0.43)));
    const sideTitle = wrapText(info.title.toUpperCase(), 18);
    const tspans = (lines, x, y, gap) => lines.map((t, k) => `<tspan x="${x}" y="${y + k * gap}">${esc(t)}</tspan>`).join('');
    const leadLines = wrapText(lead, 62);
    const topicY = 652 + leadLines.length * 42 + 10;
    const url = certUrl(c.code).replace(/^https?:\/\//, '');
    const M = global.Mascot;
    let grid = '';
    for (let x = 86; x < 406; x += 40) grid += `<path d="M${x} 46V1085"/>`;
    for (let y = 86; y < 1085; y += 40) grid += `<path d="M46 ${y}H406"/>`;

    return `<svg class="cert-svg" viewBox="0 0 1600 1131" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sertifikat ${esc(info.title)} atas nama ${esc(name)}">
      <rect width="1600" height="1131" fill="#FBF9F2"/>
      <rect x="28" y="28" width="1544" height="1075" rx="20" fill="none" stroke="${dark}" stroke-width="6"/>
      <rect x="46" y="46" width="360" height="1039" fill="${dark}"/>
      <g stroke="${accent}" stroke-opacity="0.1" stroke-width="1.5">${grid}</g>
      <rect x="1196" y="46" width="358" height="8" fill="${accent}"/>
      <g transform="translate(96 104)">
        <rect width="64" height="64" rx="16" fill="${accent}"/><rect x="34" y="14" width="16" height="16" rx="3" fill="${dark}"/>
        <path d="M14 32h36M32 14v36" stroke="${dark}" stroke-width="3.2" stroke-linecap="round"/>
        <text x="84" y="46" ${SANS} font-size="38" font-weight="800" fill="#FFFFFF">Selaras</text>
      </g>
      <text x="96" y="226" ${SANS} font-size="20" font-weight="500" fill="${mute}">${P.tag}</text>
      ${M ? svgAt(M.badge(info.medal), 66, 390, 320, 320) : ''}
      <text text-anchor="middle" ${SANS} font-size="${info.title.length > 15 ? 19 : 22}" font-weight="800" fill="${accent}" letter-spacing="${info.title.length > 15 ? 2 : 3}">${tspans(sideTitle, 226, 782, 28)}</text>
      <text x="226" y="${790 + sideTitle.length * 28}" text-anchor="middle" ${SANS} font-size="18" fill="${mute}">${L ? `Level ${L.num} dari ${levels.length}` : st ? `${n} pelajaran` : 'Semua level'}</text>
      <text x="96" y="1024" ${SANS} font-size="16" fill="${mute}" fill-opacity="0.85">Kode sertifikat</text>
      <text x="96" y="1054" ${MONO} font-size="22" font-weight="500" fill="#FFFFFF">${esc(c.code)}</text>

      <text x="480" y="186" ${SANS} font-size="22" font-weight="800" fill="${ink}" letter-spacing="6">SERTIFIKAT PENYELESAIAN</text>
      <text x="476" y="298" ${SERIF} font-size="${titleSize}" font-style="italic" fill="${dark}">${esc(info.title)}</text>
      <text x="480" y="404" ${SANS} font-size="24" fill="#5B6B62">Diberikan kepada</text>
      <text x="480" y="${430 + nameSize}" ${SANS} font-size="${nameSize}" font-weight="800" fill="#16241C" letter-spacing="-1">${esc(name)}</text>
      <path d="M480 562H1500" stroke="#D9D4C3" stroke-width="2"/>
      <text ${SANS} font-size="28" font-weight="500" fill="#16241C">${tspans(leadLines, 480, 640, 42)}</text>
      <text ${SANS} font-size="21" fill="#5B6B62">${tspans(wrapText(topic, 88).slice(0, 3), 480, topicY, 32)}</text>

      <path d="M480 930H1500" stroke="#E7E2D3" stroke-width="2"/>
      <text x="480" y="972" ${SANS} font-size="17" fill="#5B6B62">Tanggal terbit</text>
      <text x="480" y="1006" ${SANS} font-size="26" font-weight="700" fill="#16241C">${esc(fmtDate(c.issued_at))}</text>
      <text x="840" y="972" ${SANS} font-size="17" fill="#5B6B62">Diterbitkan oleh</text>
      <text x="840" y="1006" ${SANS} font-size="26" font-weight="700" fill="#16241C">Selaras</text>
      <text x="1120" y="972" ${SANS} font-size="17" fill="#5B6B62">Cek keaslian di</text>
      <text x="1120" y="1002" ${MONO} font-size="16" fill="${ink}">${esc(url.replace(/#.*/, ''))}</text>
      <text x="1120" y="1026" ${MONO} font-size="16" fill="${ink}">${esc(url.replace(/^[^#]*/, ''))}</text>
      <text x="480" y="1062" ${SANS} font-size="15" fill="#8A968F">Sertifikat penyelesaian kursus. Bukan sertifikasi kompetensi resmi.</text>
    </svg>`;
  }

  /** @font-face situs disematkan sebagai data URL, supaya PNG memakai huruf yang sama. */
  async function embeddedFontCSS() {
    const want = /Figtree|Instrument Serif|Geist Mono/;
    const rules = [];
    const walk = (list) => {
      for (const r of list) {
        if (r.type === CSSRule.FONT_FACE_RULE) { if (want.test(r.style.getPropertyValue('font-family'))) rules.push(r); }
        else if (r.cssRules) walk(r.cssRules);
      }
    };
    for (const sheet of document.styleSheets) {
      try { walk(sheet.cssRules); } catch (e) { /* stylesheet lintas domain */ }
    }
    const toData = (blob) => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(blob); });
    const css = await Promise.all(rules.map(async (r) => {
      const m = r.style.getPropertyValue('src').match(/url\(\s*["']?([^"')]+)["']?\s*\)/);
      if (!m) return '';
      try {
        const href = new URL(m[1], (r.parentStyleSheet && r.parentStyleSheet.href) || location.href).href;
        const data = href.startsWith('data:') ? href : await toData(await (await fetch(href)).blob());
        return `@font-face{font-family:${r.style.getPropertyValue('font-family')};font-style:${r.style.getPropertyValue('font-style') || 'normal'};font-weight:${r.style.getPropertyValue('font-weight') || '400'};src:url(${data})}`;
      } catch (e) { return ''; }
    }));
    return css.join('');
  }

  function unduh(blob, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  async function downloadCertPNG(svg, filename) {
    const clone = svg.cloneNode(true);
    clone.setAttribute('width', '1600');
    clone.setAttribute('height', '1131');
    const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    style.textContent = await embeddedFontCSS();
    clone.insertBefore(style, clone.firstChild);
    const src = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }));
    try {
      const img = new Image();
      await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('Gambar sertifikat gagal dibuat.')); img.src = src; });
      const canvas = document.createElement('canvas');
      canvas.width = 3200;
      canvas.height = 2262;
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
      if (!blob) throw new Error('Gambar sertifikat gagal dibuat.');
      unduh(blob, filename);
      return blob.size;
    } finally {
      URL.revokeObjectURL(src);
    }
  }

  /* ---------- Kartu status (dipakai di beberapa halaman) ---------- */

  function certCardHTML(c) {
    const s = certStatus(c);
    const K = c.all ? null : certClass(c);
    const unit = CERT_PROD[c.prod].unit;
    const M = global.Mascot;
    let body;
    let cta = '';
    if (s.state === 'owned') {
      body = `<p class="sf-state is-ok">${CHECK}<span>Terbit ${esc(fmtDate(s.cert.issued_at))}${s.cert.total ? ` · nilai ${scorePct(s.cert)}` : ''}</span></p>`;
      cta = `<a class="btn btn-primary btn-sm" href="#/sertifikat/${s.cert.code}">Lihat sertifikat ${ARROW}</a>`;
    } else if (s.state === 'ready') {
      body = `<p class="sf-state is-ok">${CHECK}<span>Semua sertifikat ${unit} sudah kamu punya</span></p>`;
      cta = `<button class="btn btn-primary btn-sm" type="button" data-cert-issue="${c.id}">Terbitkan sertifikat</button>`;
    } else if (s.state === 'locked') {
      body = `<p class="sf-state">${s.have} dari ${s.need} sertifikat ${unit}</p><span class="dj-bar"><i style="width:${Math.round((s.have / s.need) * 100)}%"></i></span>`;
    } else if (s.state === 'plan') {
      body = `<p class="sf-state">${LOCK}<span>${c.course ? 'Materi' : 'Level'} ini terbuka dengan paket Pro</span></p>`;
      cta = `<a class="btn btn-ghost btn-sm" href="${K.plan}">Lihat paket</a>`;
    } else if (s.state === 'learning') {
      body = `<p class="sf-state">${s.p.done} dari ${s.p.total} pelajaran selesai</p><span class="dj-bar"><i style="width:${s.p.pct}%"></i></span>`;
      cta = `<a class="btn btn-ghost btn-sm" href="${K.learn}">Lanjut belajar</a>`;
    } else {
      const log = examLog.get(c.id);
      body = `<p class="sf-state is-ok">${CHECK}<span>Semua pelajaran selesai${log ? ` · nilai terbaikmu ${Math.round((log.best / log.total) * 100)}` : ''}</span></p>`;
      cta = `<a class="btn btn-primary btn-sm" href="#/ujian/${c.id}">${log ? 'Ulangi ujian akhir' : 'Mulai ujian akhir'} ${ARROW}</a>`;
    }
    const desc = K ? `${K.p.total} pelajaran · ujian akhir ${examN(c)} soal` : `Diberikan setelah semua sertifikat ${unit} terkumpul, tanpa ujian lagi`;
    return `<li class="sf-card${s.state === 'owned' ? ' is-owned' : ''}" data-cert="${c.id}" data-prod="${c.prod}">
      <span class="sf-medal${s.state === 'owned' || s.state === 'ready' ? '' : ' is-dim'}">${M ? M.badge(c.medal) : ''}</span>
      <div class="sf-body">
        <p class="sf-k">${c.level ? esc(K.kicker) : c.all ? `Semua ${unit}` : `Materi ${prodCerts(c.prod).indexOf(c) + 1}`}</p>
        <h3 class="sf-t">${esc(c.title)}</h3>
        <p class="sf-d">${desc}</p>
        ${body}
        ${cta ? `<div class="sf-act">${cta}</div>` : ''}
      </div>
    </li>`;
  }

  /** Tombol "Terbitkan" untuk sertifikat Tamat tiap produk (tanpa ujian). */
  function bindCertIssue(root) {
    root.querySelectorAll('[data-cert-issue]').forEach((btn) => btn.addEventListener('click', async () => {
      btn.disabled = true;
      btn.textContent = 'Menerbitkan…';
      try {
        const c = await Auth.issueCertificate(btn.dataset.certIssue, null, null);
        rememberCert(c);
        certToast('Sertifikat terbit', `Selamat, ${esc(c.full_name)}!`);
        location.hash = `#/sertifikat/${c.code}`;
      } catch (e) {
        btn.disabled = false;
        btn.textContent = 'Coba lagi';
        certFail(e.message);
      }
    }));
  }

  /** Kartu kecil di samping halaman level: ajakan ke ujian akhir. */
  function certSideCard(lv) {
    const c = certInfo(lv.id);
    if (!c || !Auth.user()) return '';
    const s = certStatus(c);
    const t = s.state === 'owned' ? 'Sertifikat level ini sudah kamu punya.'
      : s.state === 'exam' ? 'Semua pelajaran selesai. Ambil ujian akhir untuk mendapatkan sertifikat.'
        : `Tamatkan ${certLessons(lv.id).length} pelajaran, lalu lulus ujian akhir ${examN(c)} soal (minimal ${Math.round(EXAM_PASS * 100)}%).`;
    const href = s.state === 'owned' ? `#/sertifikat/${s.cert.code}` : s.state === 'exam' ? `#/ujian/${c.id}` : '#/sertifikat';
    const cta = s.state === 'owned' ? 'Lihat sertifikat' : s.state === 'exam' ? 'Mulai ujian akhir' : 'Tentang sertifikat';
    return `<a class="course-card course-cert" href="${href}">
      <span class="cc-medal">${global.Mascot ? global.Mascot.badge(c.medal) : ''}</span>
      <span class="cc-body"><span class="pt-card-t">Sertifikat ${esc(c.title)}</span><span class="course-next-d">${t}</span><strong>${cta} ${ARROW}</strong></span>
    </a>`;
  }

  /** Daftar ringkas untuk dashboard dan profil: yang sudah didapat, lalu satu target berikutnya per produk. */
  function certStripHTML() {
    const mine = myCerts();
    const has = (c) => mine.some((x) => x.kind === c.id);
    const list = [...CERTS.filter(has), ...certProds().map((p) => prodCerts(p).find((c) => !has(c))).filter(Boolean)];
    return `<ul class="sf-strip">${list.map((c) => {
      const own = mine.find((x) => x.kind === c.id);
      const M = global.Mascot;
      return `<li><a class="sf-chip${own ? ' is-owned' : ''}" href="${own ? `#/sertifikat/${own.code}` : '#/sertifikat'}">
        <span class="sf-medal${own ? '' : ' is-dim'}">${M ? M.badge(c.medal) : ''}</span>
        <span><strong>${esc(c.title)}</strong><small>${own ? `Terbit ${esc(fmtDate(own.issued_at))}` : `Target berikutnya · ${CERT_PROD[c.prod].name.replace('Selaras ', '')}`}</small></span></a></li>`;
    }).join('')}</ul>`;
  }

  /* ---------- Halaman: daftar sertifikat ---------- */

  function viewCertHub() {
    const user = Auth.user();
    ensureCerts();
    const M = global.Mascot;
    const prods = certProds();
    const cur = global.SelarasTracks.productOf('sertifikat'); // body.dataset.prod baru diisi setelah halaman digambar
    main.innerHTML = `
      <div class="container cert-hub">
        <header class="sfp sf-top">
          <div class="sfp-t">
            <h1 class="ph-title" tabindex="-1">Sertifikat penyelesaian</h1>
            <p>Setiap materi punya sertifikat sendiri. Tamatkan pelajarannya, lulus ujiannya, dan sertifikatnya terbit atas namamu dengan kode yang bisa dicek siapa saja.</p>
          </div>
          ${kipasSertifikat()}
        </header>
        ${user ? '' : '<p class="dh-guest">Sertifikat dicetak atas nama akunmu. <a href="#/masuk">Masuk</a> atau <a href="#/daftar">daftar gratis</a> dulu supaya bisa ikut ujian akhir.</p>'}
        ${user && certCache.error ? `<p class="dh-guest">${esc(certCache.error)}</p>` : ''}
        <div class="tr-filter sf-filter" role="group" aria-label="Pilih produk">${prods.map((p) => `<button type="button" class="ref-cat" data-p="${p}" aria-pressed="${p === cur}">${esc(CERT_PROD[p].name.replace('Selaras ', ''))} <span>${prodCerts(p).filter((c) => ownedCert(c.id)).length}/${prodCerts(p).length}</span></button>`).join('')}</div>
        ${prods.map((p) => `<section aria-labelledby="sf-${p}" data-p="${p}"${p === cur ? '' : ' hidden'}><h2 class="sf-gh" id="sf-${p}">${esc(CERT_PROD[p].name)}</h2>
          <ul class="sf-grid">${prodCerts(p).map(certCardHTML).join('')}</ul></section>`).join('')}

        <div class="sf-lower">
          <section class="dash-card sf-how" aria-labelledby="sf-how-h">
            <h2 id="sf-how-h" class="dash-card-t">Cara mendapatkannya</h2>
            <ol class="sf-steps">
              <li><strong>Tamatkan satu materi.</strong> <span>Excel dihitung per level. SQL dan Supply Chain dihitung per materi.</span></li>
              <li><strong>Lulus ujian akhir.</strong> <span>Pilihan ganda: 15 soal untuk level Excel, 10 soal untuk materi SQL dan Supply Chain. Lulus bila benar minimal ${Math.round(EXAM_PASS * 100)}%. Tanpa batas waktu dan boleh diulang.</span></li>
              <li><strong>Sertifikat terbit atas namamu.</strong> <span>Bisa diunduh sebagai gambar atau PDF, ditambahkan ke LinkedIn, dan dicek keasliannya lewat kode.</span></li>
              <li><strong>Kumpulkan semuanya.</strong> <span>Kalau semua sertifikat satu produk lengkap, sertifikat Tamat bisa langsung diterbitkan tanpa ujian lagi.</span></li>
            </ol>
            <p class="sf-fine">Ini sertifikat penyelesaian kursus dari Selaras, bukan sertifikasi kompetensi resmi (BNSP), dan tidak berafiliasi dengan Microsoft.</p>
          </section>
          <section class="dash-card sf-verify" aria-labelledby="sf-ver-h">
            <h2 id="sf-ver-h" class="dash-card-t">Cek keaslian sertifikat</h2>
            <p class="sf-d">Masukkan kode yang tertulis di sertifikat.</p>
            <form class="sf-form" novalidate>
              <label class="visually-hidden" for="sf-code">Kode sertifikat</label>
              <input id="sf-code" name="code" autocomplete="off" spellcheck="false" placeholder="SLR-XXXXX-XXXXX" maxlength="24" aria-describedby="sf-code-err">
              <button class="btn btn-primary" type="submit">Cek</button>
            </form>
            <p class="sf-form-err" id="sf-code-err" role="alert" hidden></p>
          </section>
        </div>
      </div>`;
    bindCertIssue(main);
    mountSertifikat(main.querySelector('.sf-top'));
    main.querySelectorAll('.sf-filter button').forEach((b) => b.addEventListener('click', () => {
      main.querySelectorAll('.sf-filter button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      main.querySelectorAll('section[data-p]').forEach((s) => { s.hidden = s.dataset.p !== b.dataset.p; });
    }));
    const form = main.querySelector('.sf-form');
    const err = main.querySelector('.sf-form-err');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = form.code.value.trim().toUpperCase().replace(/\s+/g, '');
      if (!Auth.certCode.test(code)) {
        err.hidden = false;
        err.textContent = 'Format kode belum benar. Contoh: SLR-1A2B3-C4D5E.';
        form.code.focus();
        return;
      }
      location.hash = `#/sertifikat/${code}`;
    });
    return 'Sertifikat';
  }

  /* ---------- Halaman: ujian akhir ---------- */

  function viewExam(kind) {
    const c = certInfo(kind);
    if (!c || c.all || !certProds().includes(c.prod)) return viewNotFound();
    const K = certClass(c);
    const user = Auth.user();
    ensureCerts();
    const s = certStatus(c);
    const M = global.Mascot;
    const title = `Ujian akhir ${K.name}`;
    const back = `<nav class="crumbs" aria-label="Lokasi"><a href="#/sertifikat">Sertifikat</a><span aria-hidden="true">/</span><span>${esc(title)}</span></nav>`;
    const gate = (pose, h, text, actions) => {
      main.innerHTML = `<div class="container exam">${back}
        <section class="dash-card xm-gate">${M ? M.svg(pose, { className: 'xm-gate-m', who: K.host }) : ''}
          <div><h1 class="dash-h1" tabindex="-1">${h}</h1><p class="dash-lede">${text}</p>${actions}</div></section></div>`;
      return title;
    };
    if (!user) return gate('wave', esc(title), 'Sertifikat dicetak atas nama akunmu, jadi masuk dulu sebelum ujian.', '<div class="xm-act"><a class="btn btn-primary" href="#/masuk">Masuk</a><a class="btn btn-ghost" href="#/daftar">Daftar gratis</a></div>');
    if (s.state === 'owned') return gate('cheer', 'Sertifikat ini sudah kamu punya', `Kamu sudah lulus ujian akhir ${esc(K.name)} dengan nilai ${scorePct(s.cert)}.`, `<div class="xm-act"><a class="btn btn-primary" href="#/sertifikat/${s.cert.code}">Lihat sertifikat ${ARROW}</a></div>`);
    if (s.state === 'plan') return gate('think', esc(title), `${c.course ? 'Materi' : 'Level'} ini beserta ujian akhirnya terbuka dengan paket Pro.`, `<div class="xm-act"><a class="btn btn-primary" href="${K.plan}">Lihat paket</a></div>`);
    if (s.state === 'learning') {
      const { left } = K;
      return gate('point', 'Tamatkan pelajarannya dulu', `Ujian akhir terbuka setelah semua pelajaran ${c.course ? 'materi' : 'level'} ${esc(K.name)} selesai. Tinggal ${left.length} lagi:`,
        `<ul class="xm-left">${left.slice(0, 6).map((l) => `<li><a href="${l.href}">${esc(l.title)}</a></li>`).join('')}${left.length > 6 ? `<li class="sf-d">dan ${left.length - 6} pelajaran lainnya</li>` : ''}</ul>`);
    }

    const log = examLog.get(kind);
    main.innerHTML = `<div class="container exam">${back}
      <section class="xm-intro" data-p="${c.prod}">
        <span class="xm-intro-m">${M ? M.badge(c.medal) : ''}</span>
        <div>
          <p class="dash-k">Ujian akhir · ${esc(K.kicker)}</p>
          <h1 class="dash-h1" tabindex="-1">${esc(c.title)}</h1>
          <ul class="xm-rules">
            <li>${CHECK}<span><strong>${examN(c)} soal</strong> pilihan ganda, diambil acak dari ${esc(K.scope)}</span></li>
            <li>${CHECK}<span>Lulus bila benar minimal <strong>${examMin(c)} soal</strong> (${Math.round(EXAM_PASS * 100)}%)</span></li>
            <li>${CHECK}<span>Tanpa batas waktu. Boleh diulang, soalnya diacak lagi</span></li>
            <li>${CHECK}<span>Sertifikat terbit atas nama <strong>${esc(user.name || 'akunmu')}</strong>. Nama tidak bisa diubah setelah terbit, jadi <a href="#/akun">periksa namamu</a> dulu</span></li>
          </ul>
          ${log ? `<p class="sf-d">Percobaan sebelumnya: ${log.tries} kali, nilai terbaik ${log.best}/${log.total}.</p>` : ''}
          <div class="xm-act"><button class="btn btn-primary" type="button" data-start>Mulai ujian ${ARROW}</button></div>
        </div>
      </section></div>`;
    main.querySelector('[data-start]').addEventListener('click', () => startExam(c, K));
    return title;
  }

  function startExam(c, K) {
    const items = drawExam(K.pool, examN(c));
    const host = main.querySelector('.exam');
    host.classList.add('is-ujian');
    host.innerHTML = `
      <div class="xm-head"><p class="dash-k">Ujian akhir · ${esc(K.kicker)}</p><h1 class="dash-h1" tabindex="-1">${esc(c.title)}</h1>
        <p class="dash-lede">Jawab semua soal, lalu kumpulkan. Jawaban baru dinilai setelah dikumpulkan.</p></div>
      <form class="xm-form" novalidate>
        <ol class="xm-list">${items.map((it, n) => `<li class="xmq">
          <fieldset>
            <legend><span class="xmq-n">Soal ${n + 1} dari ${items.length}</span><span class="xmq-q">${examText(it.q.q)}</span></legend>
            <div class="xmq-opts">${it.order.map((k, j) => `<label class="quiz-opt"><input type="radio" name="q${n}" value="${k}"><span class="quiz-key">${'ABCDEF'[j]}</span><span>${examText(it.q.options[k])}</span></label>`).join('')}</div>
          </fieldset>
        </li>`).join('')}</ol>
        <div class="xm-bar">
          <span class="xm-count" aria-live="polite">0 dari ${items.length} dijawab</span>
          <span class="dj-bar xm-meter" aria-hidden="true"><i style="width:0%"></i></span>
          <ol class="xm-nav" aria-label="Lompat ke soal">${items.map((_, n) => `<li><button type="button" data-ke="${n}" aria-label="Soal ${n + 1}, belum dijawab">${n + 1}</button></li>`).join('')}</ol>
          <button class="xm-kosong" type="button" hidden>Ke soal yang belum dijawab</button>
          <button class="btn btn-primary" type="submit" disabled>Kumpulkan jawaban</button>
        </div>
      </form>`;
    const form = host.querySelector('.xm-form');
    const count = host.querySelector('.xm-count');
    const meter = host.querySelector('.xm-meter i');
    const submit = form.querySelector('[type="submit"]');
    const answered = () => items.filter((_, n) => form.querySelector(`input[name="q${n}"]:checked`)).length;
    const soal = [...form.querySelectorAll('.xmq')];
    const sel = [...form.querySelectorAll('[data-ke]')];
    const kosong = form.querySelector('.xm-kosong');
    const ke = (n) => {
      soal[n].scrollIntoView({ block: 'center', behavior: reduceMotion() ? 'auto' : 'smooth' });
      (soal[n].querySelector('input:checked') || soal[n].querySelector('input')).focus({ preventScroll: true });
    };
    sel.forEach((b, n) => b.addEventListener('click', () => ke(n)));
    kosong.addEventListener('click', () => ke(soal.findIndex((x) => !x.querySelector('input:checked'))));
    form.addEventListener('change', (e) => {
      const n = soal.indexOf(e.target.closest('.xmq'));
      sel[n].classList.add('is-on'); sel[n].setAttribute('aria-label', `Soal ${n + 1}, sudah dijawab`);
      const a = answered();
      kosong.hidden = a === items.length;
      count.textContent = `${a} dari ${items.length} dijawab`;
      meter.style.width = `${Math.round((a / items.length) * 100)}%`;
      submit.disabled = a < items.length;
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (answered() < items.length) return;
      const wrong = [];
      items.forEach((it, n) => {
        if (Number(form.querySelector(`input[name="q${n}"]:checked`).value) !== it.q.answer) wrong.push({ n, it });
      });
      finishExam(c, K, items.length - wrong.length, items.length, wrong);
    });
    host.querySelector('h1').focus({ preventScroll: true });
    global.scrollTo(0, 0);
  }

  function finishExam(c, K, score, total, wrong) {
    examLog.add(c.id, score, total);
    const need = Math.ceil(total * EXAM_PASS);
    const pass = score >= need;
    const M = global.Mascot;
    const host = main.querySelector('.exam');
    const review = [...new Map([...wrong].sort((a, b) => a.it.at - b.it.at).map((w) => [w.it.lesson.href, w.it.lesson])).values()];
    host.innerHTML = `
      <section class="${pass ? '' : 'dash-card '}xm-result ${pass ? 'is-pass' : 'is-fail'}" data-p="${c.prod}">
        ${M ? M.svg(pass ? 'cheer' : 'think', { className: 'xm-result-m', who: K.host }) : ''}
        <div class="xm-result-b">
          ${pass ? '' : '<p class="dash-k">Belum lulus</p>'}
          <h1 class="dash-h1" tabindex="-1">${pass ? `Selamat, kamu lulus ujian ${esc(K.name)}!` : 'Sedikit lagi'}</h1>
          <p class="xm-score"><strong>${score}</strong><span>/${total} benar · nilai ${Math.round((score / total) * 100)}</span></p>
          <ol class="xm-sel" style="--h:${total > 10 ? Math.ceil(total / 2) : total}" aria-hidden="true">${Array.from({ length: total }, (_, n) => `<li class="${wrong.some((w) => w.n === n) ? 'is-x' : 'is-v'}" style="--k:${n}">${n + 1}</li>`).join('')}</ol>
          <p class="dash-lede">${pass ? '' : `Butuh minimal ${need} jawaban benar. Pelajari lagi pelajaran di bawah, lalu coba dengan soal baru.`}</p>
          ${pass ? '<div class="xm-issue" aria-live="polite"></div>' : ''}
          ${review.length ? `<div class="xm-review"><p class="xm-review-t">${pass ? 'Yang masih keliru' : 'Pelajari lagi'}</p>
            <ul>${review.map((l) => `<li><a href="${l.href}">${esc(l.title)}</a><span>${wrong.filter((w) => w.it.lesson.href === l.href).map((w) => `soal ${w.n + 1}`).join(', ')}</span></li>`).join('')}</ul></div>` : ''}
          ${pass ? '' : `<div class="xm-act"><button class="btn btn-primary" type="button" data-retry>Ulangi dengan soal baru</button><a class="btn btn-ghost" href="${K.learn}">Ke daftar pelajaran</a></div>`}
        </div>
      </section>`;
    host.querySelector('h1').focus({ preventScroll: true });
    global.scrollTo(0, 0);
    if (global.SelarasEfek) global.SelarasEfek.segar();
    const retry = host.querySelector('[data-retry]');
    if (retry) retry.addEventListener('click', () => startExam(c, K));
    if (pass) {
      burst(host.querySelector('.xm-score'), 'selesai');
      issueAfterExam(c, score, total, host.querySelector('.xm-issue'));
    }
  }

  async function issueAfterExam(c, score, total, box) {
    box.setAttribute('role', 'status');
    box.innerHTML = '<p class="sf-d">Menerbitkan sertifikat…</p>';
    try {
      const cert = await Auth.issueCertificate(c.id, score, total);
      rememberCert(cert);
      const panel = box.closest('.xm-result');
      panel.classList.add('is-terbit');
      panel.insertAdjacentHTML('beforeend', `<div class="xm-cert" aria-hidden="true"><div class="xm-cert-l">${certSVG(cert)}</div></div>`);
      mountSertifikat(panel, panel.querySelector('.xm-cert'));
      box.innerHTML = `<p class="xm-kode">Sertifikat terbit dengan kode <strong>${esc(cert.code)}</strong></p><div class="xm-act"><a class="btn btn-primary" href="#/sertifikat/${cert.code}">Lihat sertifikatku ${ARROW}</a><a class="btn btn-ghost" href="#/sertifikat">Semua sertifikat</a></div>`;
    } catch (e) {
      box.innerHTML = `<p class="xm-err">${esc(e.message)}</p><div class="xm-act">${e.code === 'name' ? '<a class="btn btn-ghost" href="#/akun">Isi nama di Pengaturan akun</a>' : ''}<button class="btn btn-primary" type="button">Coba terbitkan lagi</button></div>`;
      box.querySelector('button').addEventListener('click', () => issueAfterExam(c, score, total, box));
    }
  }

  /* ---------- Halaman: satu sertifikat (sekaligus verifikasi) ---------- */

  function viewCertificate(code) {
    const want = String(code || '').toUpperCase();
    const seq = routeSeq;
    main.innerHTML = `<div class="container cert-view"><p class="sf-d cv-loading" aria-live="polite">Memeriksa sertifikat ${esc(want)}…</p></div>`;
    main.setAttribute('aria-busy', 'true');
    const user = Auth.user();
    Promise.all([
      user ? loadMyCerts() : Promise.resolve([]),
      Auth.verifyCertificate(want).catch((e) => ({ error: e.message })),
    ]).then(([, found]) => {
      if (seq !== routeSeq) return;
      main.removeAttribute('aria-busy');
      const own = myCerts().find((c) => c.code === want);
      const known = (c) => (c && certInfo(c.kind) ? c : null);
      const cert = known(own) || (found && !found.error ? known(found) : null);
      if (!cert) {
        const failed = found && found.error;
        main.innerHTML = `<div class="container cert-view"><section class="dash-card xm-gate">${global.Mascot ? global.Mascot.svg('think', { className: 'xm-gate-m' }) : ''}
          <div><h1 class="dash-h1" tabindex="-1">${failed ? 'Sertifikat belum bisa diperiksa' : 'Sertifikat tidak ditemukan'}</h1>
          <p class="dash-lede">${failed ? esc(found.error) : `Tidak ada sertifikat Selaras dengan kode <code>${esc(want)}</code>. Periksa lagi penulisan kodenya.`}</p>
          <div class="xm-act"><a class="btn btn-ghost" href="#/sertifikat">Cek kode lain</a></div></div></section></div>`;
        main.querySelector('h1').focus({ preventScroll: true });
        document.title = `Sertifikat tidak ditemukan · ${SITE}`;
        return;
      }
      renderCertificate(cert, !!own);
    });
    return 'Sertifikat';
  }

  function renderCertificate(cert, mine) {
    const info = certInfo(cert.kind);
    const url = certUrl(cert.code);
    const d = new Date(cert.issued_at);
    const li = `https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${encodeURIComponent(`${info.title} (Sertifikat Penyelesaian)`)}&organizationName=Selaras&issueYear=${d.getFullYear()}&issueMonth=${d.getMonth() + 1}&certUrl=${encodeURIComponent(url)}&certId=${encodeURIComponent(cert.code)}`;
    main.innerHTML = `
      <div class="container cert-view">
        <nav class="crumbs no-print" aria-label="Lokasi"><a href="#/sertifikat">Sertifikat</a><span aria-hidden="true">/</span><span>${esc(cert.code)}</span></nav>
        <div class="cv-layout">
          <div class="cv-sheet">${certSVG(cert)}</div>
          <aside class="cv-side no-print">
            <p class="cv-ok">${CHECK}<span>Sertifikat asli, tercatat di Selaras</span></p>
            <h1 class="cv-t" tabindex="-1">${esc(info.title)}</h1>
            <dl class="cv-dl">
              <div><dt>Pemilik</dt><dd>${esc(cert.full_name)}</dd></div>
              ${cert.total ? `<div><dt>Nilai ujian akhir</dt><dd>${scorePct(cert)} <small>(${cert.score}/${cert.total} benar)</small></dd></div>` : ''}
              <div><dt>Tanggal terbit</dt><dd>${esc(fmtDate(cert.issued_at))}</dd></div>
              <div><dt>Kode</dt><dd class="cv-code">${esc(cert.code)}</dd></div>
            </dl>
            ${Auth.isLocalMode() ? '<p class="cv-note">Mode pratinjau lokal: sertifikat ini hanya tersimpan di peramban ini dan belum bisa dicek orang lain.</p>' : ''}
            <div class="cv-act">
              ${mine ? `<button class="btn btn-primary" type="button" data-png>Unduh gambar (PNG)</button>
              <button class="btn btn-ghost" type="button" data-print>Cetak / simpan PDF</button>
              <a class="btn btn-ghost" href="${esc(li)}" target="_blank" rel="noopener noreferrer">Tambahkan ke LinkedIn</a>` : ''}
              <button class="btn btn-ghost" type="button" data-copy>Salin tautan verifikasi</button>
            </div>
            <p class="sf-fine">Sertifikat penyelesaian kursus dari Selaras. Bukan sertifikasi kompetensi resmi (BNSP), dan tidak berafiliasi dengan ${info.prod !== 'excel' ? 'lembaga sertifikasi mana pun' : 'Microsoft'}.</p>
            ${mine ? '' : '<p class="sf-fine"><a href="#/sertifikat">Mau punya juga? Lihat cara mendapatkannya</a></p>'}
          </aside>
        </div>
      </div>`;
    document.title = `${info.title} · ${cert.full_name} · ${SITE}`;
    main.querySelector('h1').focus({ preventScroll: true });
    mountSertifikat(main.querySelector('.cv-layout'), main.querySelector('.cv-sheet'));
    const svg = main.querySelector('.cert-svg');
    const png = main.querySelector('[data-png]');
    if (png) png.addEventListener('click', async () => {
      png.disabled = true;
      const label = png.textContent;
      png.textContent = 'Menyiapkan gambar…';
      try { await downloadCertPNG(svg, `sertifikat-selaras-${cert.kind}-${cert.code}.png`); }
      catch (e) { certFail(e.message || 'Gambar gagal dibuat.'); }
      png.disabled = false;
      png.textContent = label;
    });
    const pr = main.querySelector('[data-print]');
    if (pr) pr.addEventListener('click', () => global.print());
    main.querySelector('[data-copy]').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(url);
        notify(`${badgeIcon('star')}<div><strong>Tautan verifikasi disalin</strong></div>`, 'info');
      } catch (e) { global.prompt('Salin tautan ini:', url); }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Halaman: Komunitas                                                  */
  /* ------------------------------------------------------------------ */

  const FACE_COLORS = [['#0F5B3C', '#C6E86B'], ['#173A7A', '#9CC3FF'], ['#7A3E12', '#FFD08A'], ['#4A2A6B', '#E0C2FF'], ['#7A1F3D', '#FFB8C9'], ['#0E5560', '#9BE8E4'], ['#3B3F1A', '#E9E27A'], ['#2B2F3A', '#FFB59A']];
  /** Wajah di papan peringkat: foto bila ditampilkan pemiliknya, kalau tidak mosaik sel 5x5 yang khas per orang. */
  function rankFace(r) {
    if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(r.avatar || '')) return `<img src="${r.avatar}" alt="" decoding="async">`;
    let h = 2166136261;
    for (const ch of String(r.seed || r.name)) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    const [bg, fg] = FACE_COLORS[h % FACE_COLORS.length];
    let cells = '';
    for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) {
      if (!((h >>> (y * 3 + x + 8)) & 1) && !(x === 2 && y === 2)) continue;
      cells += `<rect x="${x}" y="${y}" width="1.02" height="1.02"/>`;
      if (x < 2) cells += `<rect x="${4 - x}" y="${y}" width="1.02" height="1.02"/>`;
    }
    return `<svg viewBox="-1.5 -1.5 8 8" style="background:${bg};fill:${fg}">${cells}</svg>`;
  }

  function viewCommunity() {
    const R = Points.RULES;
    const user = Auth.user();
    const guest = !user || Auth.isLocalMode();
    const lvRows = Gamify.TIERS.map((T) => `<li class="${myLevel().tier === T.tier ? 'is-me' : ''}"><span class="lv-chip lv-${T.tier}">${T.from}</span><span>${esc(T.name)}<br><small class="muted">Lv ${T.from}–${T.to} · ${T.min.toLocaleString('id-ID')} XP</small></span></li>`).join('');
    main.innerHTML = `
      <div class="container">
        ${pageHero({ kind: 'komunitas', title: 'Komunitas', lede: 'Lihat posisimu di antara pengguna lain, dan beri tahu kami apa yang perlu diperbaiki.', facts: [[myLevel().n, 'levelmu sekarang'], [Points.balance().toLocaleString('id-ID'), 'XP terkumpul']] })}
        <div class="lb-wrap">
          <section aria-labelledby="lb-h">
            <h2 class="sec-h" id="lb-h">Papan peringkat</h2>
            <div id="lb-body" aria-live="polite"><p class="lb-empty">Memuat peringkat…</p></div>
          </section>
          <aside class="lb-side">
            <section class="lb-card" aria-labelledby="fb-h">
              <h2 id="fb-h">Masukan untuk Selaras</h2>
              ${guest ? `<p class="muted fb-note">Ada materi yang membingungkan atau fitur yang kurang? Masuk dulu supaya masukanmu sampai ke kami.</p>${Auth.isLocalMode() ? '' : '<p class="fb-in"><a class="btn btn-primary btn-sm" href="#/masuk">Masuk</a> <a class="btn btn-ghost btn-sm" href="#/daftar">Daftar gratis</a></p>'}` : `
              <form id="fb-form" class="fb" novalidate>
                <div class="fld"><label for="fb-topic">Tentang apa?</label>
                  <select id="fb-topic"><option value="saran">Saran fitur</option><option value="materi">Materi belajar</option><option value="bug">Ada yang rusak</option><option value="lainnya">Lainnya</option></select></div>
                <div class="fld"><label for="fb-msg">Ceritakan</label>
                  <textarea id="fb-msg" rows="5" maxlength="1000" aria-describedby="fb-err fb-hint"></textarea>
                  <p class="fld-msg" id="fb-err" role="alert"></p></div>
                <p class="form-alert" role="status" hidden></p>
                <button class="btn btn-primary" type="submit">Kirim masukan</button>
                <p class="muted fb-note" id="fb-hint">Hanya dibaca tim Selaras, tidak tampil ke pengguna lain.</p>
              </form>`}
            </section>
            ${guest ? '' : `<section class="lb-card" id="tm-card" aria-labelledby="tm-card-h" hidden>
              <h2 id="tm-card-h">Testimoni kamu</h2>
              <div id="tm-card-body"></div>
            </section>`}
            <section class="lb-card">
              <h2>XP kamu</h2>
              <p class="lb-balance"><span id="lb-bal">${Points.balance()}</span><small>XP</small></p>
              <p class="muted fb-note" id="lb-note"></p>
              <details class="lb-how"><summary>Cara mendapat XP</summary>
              <ul class="lb-rules">
                <li><span>Latihan dijawab benar</span><b>+${R.exercise} XP</b></li>
                <li><span>Tantangan Mudah / Sedang / Sulit</span><b>+20 / 30 / 50 XP</b></li>
                <li><span>Soal kuis dijawab benar</span><b>+${R.quiz} XP</b></li>
                <li><span>Bonus akun baru</span><b>+${R.welcome} XP</b></li>
                <li><span>Buka petunjuk atau kunci jawaban</span><b>Gratis</b></li>
                <li><span>Benar setelah membuka kunci</span><b>+${R.afterSolution} XP</b></li>
              </ul></details>
            </section>
          </aside>
        </div>
        <div class="gm-top cm-lv">
          <div class="gm-col">
            ${levelCardHTML()}
            <section class="gm-card" aria-labelledby="lv-ladder-h">
              <h2 id="lv-ladder-h" class="gm-card-h">Tangga level</h2>
              <ol class="lv-ladder">${lvRows}</ol>
            </section>
          </div>
          ${streakCardHTML(true)}
        </div>
        <section class="lb-ach" aria-labelledby="ach-h">
          <h2 class="sec-h" id="ach-h">Pencapaian</h2>
          ${achievementsHTML()}
        </section>
      </div>`;

    const form = document.getElementById('fb-form');
    if (form) form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const msg = form.querySelector('#fb-msg');
      const err = form.querySelector('#fb-err');
      const box = form.querySelector('.form-alert');
      const btn = form.querySelector('button');
      const text = msg.value.trim();
      err.textContent = text.length < 10 ? 'Tulis minimal 10 karakter supaya kami paham maksudnya.' : '';
      msg.setAttribute('aria-invalid', String(!!err.textContent));
      box.hidden = true;
      if (err.textContent) { msg.focus(); return; }
      btn.disabled = true;
      try {
        await Auth.rpc('send_feedback', { p_topic: form.querySelector('#fb-topic').value, p_message: text });
        msg.value = '';
        box.className = 'form-alert is-success';
        box.textContent = 'Terkirim. Terima kasih, masukanmu kami baca.';
      } catch (x) {
        box.className = 'form-alert';
        box.textContent = x.code === 'disabled' ? 'Kotak masukan belum aktif. Coba lagi nanti.' : x.message;
      }
      box.hidden = false;
      btn.disabled = false;
    });

    const tmCard = document.getElementById('tm-card');
    if (tmCard) Promise.all([Auth.certificates(), Auth.rpc('my_testimonial')]).then(([certs, mine]) => {
      if (!tmCard.isConnected) return;
      const box = document.getElementById('tm-card-body');
      tmCard.hidden = false;
      if (!certs.length) {
        box.innerHTML = '<p class="muted fb-note">Setelah lulus ujian sertifikat pertama, kamu bisa menulis pengalaman belajar di sini. Testimoni yang disetujui tampil di beranda.</p><p class="fb-in"><a class="btn btn-ghost btn-sm" href="#/sertifikat">Lihat ujian sertifikat</a></p>';
        return;
      }
      const t = (mine && mine[0]) || {};
      box.innerHTML = `<form id="tm-form" class="fb" novalidate>
          <div class="fld"><label for="tm-msg">Ceritakan pengalamanmu</label>
            <textarea id="tm-msg" rows="4" maxlength="300" aria-describedby="tm-err tm-hint">${esc(t.message || '')}</textarea>
            <p class="fld-msg" id="tm-err" role="alert"></p></div>
          <div class="fld"><label for="tm-role">Pekerjaan atau jurusan (boleh kosong)</label>
            <input id="tm-role" type="text" maxlength="60" value="${esc(t.role || '')}" placeholder="Misalnya: Staf admin gudang"></div>
          <p class="form-alert" role="status" hidden></p>
          <button class="btn btn-primary" type="submit">${t.message ? 'Perbarui testimoni' : 'Kirim testimoni'}</button>
          <p class="muted fb-note" id="tm-hint">${t.message ? (t.approved ? 'Sedang tampil di beranda. Mengubahnya akan ditinjau ulang.' : 'Menunggu ditinjau tim Selaras.') : 'Tampil di beranda dengan nama singkat (misalnya "Rina S.") setelah ditinjau.'}</p>
        </form>`;
      const form = document.getElementById('tm-form');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const msg = form.querySelector('#tm-msg');
        const err = form.querySelector('#tm-err');
        const alert = form.querySelector('.form-alert');
        const btn = form.querySelector('button');
        const text = msg.value.trim();
        err.textContent = text.length < 20 ? 'Tulis minimal 20 karakter.' : '';
        msg.setAttribute('aria-invalid', String(!!err.textContent));
        alert.hidden = true;
        if (err.textContent) { msg.focus(); return; }
        btn.disabled = true;
        try {
          await Auth.rpc('send_testimonial', { p_message: text, p_role: form.querySelector('#tm-role').value.trim() });
          alert.className = 'form-alert is-success';
          alert.textContent = 'Terkirim. Terima kasih! Testimoni tampil setelah ditinjau.';
          form.querySelector('#tm-hint').textContent = 'Menunggu ditinjau tim Selaras.';
          btn.textContent = 'Perbarui testimoni';
        } catch (x) {
          alert.className = 'form-alert';
          alert.textContent = x.message;
        }
        alert.hidden = false;
        btn.disabled = false;
      });
    }).catch(() => {}); // patch-testimoni.sql belum dijalankan: kartu tetap tersembunyi.

    const body = document.getElementById('lb-body');
    const note = document.getElementById('lb-note');
    const bal = document.getElementById('lb-bal');
    onLeave(Points.on(() => { bal.textContent = Points.balance(); }));

    if (guest) {
      note.textContent = user ? 'Mode pratinjau lokal: XP hanya tersimpan di peramban ini.' : 'Saldo tamu tersimpan di peramban ini. Masuk agar XP ikut ke akun dan tampil di peringkat.';
      const kosong = [1, 2, 3].map((n) => `<li class="pd pd-p${n} is-empty"><div class="pd-who"><span class="pd-av">?</span></div><div class="pd-base"><span class="pd-rank">${n}</span></div></li>`).join('');
      body.innerHTML = `<div class="lb-tamu"><ol class="podium" aria-hidden="true">${kosong}</ol><p>Papan peringkat hanya untuk pengguna yang sudah masuk.</p>${Auth.isLocalMode() ? '' : '<a class="btn btn-primary" href="#/masuk">Masuk</a> <a class="btn btn-ghost" href="#/daftar">Daftar gratis</a>'}</div>`;
      return 'Komunitas';
    }
    note.textContent = 'Nama di peringkat ditampilkan singkat, misalnya "Rina S.". Foto hanya tampil kalau kamu mengizinkannya.';

    let alive = true;
    onLeave(() => { alive = false; });
    Points.leaderboard(20).then((rows) => {
      if (!alive) return;
      if (!rows || !rows.length) { body.innerHTML = '<p class="lb-empty">Belum ada yang mengumpulkan XP. Jadilah yang pertama.</p>'; return; }
      const xpOf = (r) => Number(r.earned != null ? r.earned : r.points) || 0;
      const nf = (n) => n.toLocaleString('id-ID');
      const top = [0, 1, 2].map((i) => {
        const r = rows[i];
        const n = i + 1;
        if (!r) return `<li class="pd pd-p${n} is-empty"><div class="pd-who"><span class="pd-av" aria-hidden="true">?</span><p class="pd-name">Masih kosong</p><p class="pd-lv">Bisa jadi kamu</p></div><div class="pd-base" aria-hidden="true"><span class="pd-rank">${n}</span></div></li>`;
        return `<li class="pd pd-p${n} pd-r${n}${r.is_me ? ' is-me' : ''}">
          <div class="pd-who">
            ${n === 1 ? '<svg class="pd-crown" viewBox="0 0 48 34" aria-hidden="true"><path d="M5 29 2 8l12 9L24 3l10 14 12-9-3 21z"/><path class="pd-crown-b" d="M5 29h38v3H5z"/><circle cx="24" cy="21" r="2.6"/></svg>' : ''}
            <span class="pd-av" aria-hidden="true">${rankFace(r)}</span>
            <p class="pd-name">${esc(r.name)}</p>
            <p class="pd-lv">${r.is_me ? '<b>Kamu</b> · ' : ''}Level ${Gamify.levelFor(xpOf(r)).n}</p>
          </div>
          <div class="pd-base"><span class="pd-rank"><span class="visually-hidden">Peringkat </span>${n}</span><span class="pd-xp"><strong>${nf(xpOf(r))}</strong> XP</span></div>
        </li>`;
      }).join('');

      // Target pribadi: berapa XP lagi untuk naik satu peringkat.
      const at = rows.findIndex((r) => r.is_me);
      const me = rows[at];
      const above = rows[at - 1];
      let chase = '';
      if (me) {
        const need = above ? xpOf(above) - xpOf(me) + 1 : 0;
        const next = !above ? 'Kamu di puncak. Pertahankan!'
          : above.rank === me.rank - 1 ? `Kumpulkan <b>${nf(need)} XP</b> lagi untuk menyalip ${esc(above.name.replace(/\.$/, ''))}.`
            : `Kumpulkan <b>${nf(need)} XP</b> lagi untuk masuk ${above.rank} besar.`;
        chase = `<div class="lb-me">
          <p class="lb-me-n"><span class="visually-hidden">Peringkatmu </span>#${me.rank}</p>
          <div><p class="lb-me-t">Posisimu sekarang</p><p>${next}</p>
          ${above ? `<span class="lb-bar" aria-hidden="true"><i style="width:${Math.max(4, Math.min(100, (xpOf(me) / (xpOf(above) + 1)) * 100)).toFixed(1)}%"></i></span>` : ''}</div>
          <a class="btn btn-primary btn-sm" href="#/latihan-harian">Cari XP</a>
        </div>`;
      }

      const lead = xpOf(rows[0]) || 1;
      const rest = rows.slice(3).map((r, i) => {
        const L = Gamify.levelFor(xpOf(r));
        const skip = r.rank > rows[i + 2].rank + 1 ? '<li class="lb-skip" aria-hidden="true"><i></i><i></i><i></i></li>' : '';
        return `${skip}<li class="lb-row${r.is_me ? ' is-me' : ''}">
          <span class="lb-no"><span class="visually-hidden">Peringkat </span>${r.rank}</span>
          <span class="lb-face" aria-hidden="true">${rankFace(r)}</span>
          <span class="lb-who"><b>${esc(r.name)}${r.is_me ? ' <small class="lb-you">Kamu</small>' : ''}</b><small>Level ${L.n} · ${esc(L.name)}</small></span>
          <span class="lb-xp"><b>${nf(xpOf(r))}</b> XP</span>
          <span class="lb-bar" aria-hidden="true"><i style="width:${Math.max(2, (xpOf(r) / lead) * 100).toFixed(1)}%"></i></span>
        </li>`;
      }).join('');
      body.innerHTML = `<ol class="podium" aria-label="Tiga peringkat teratas">${top}</ol>${chase}${rest ? `<ol class="lb-list" aria-label="Peringkat berikutnya">${rest}</ol>` : ''}
        <p class="lb-foot">XP sama? Yang lebih dulu mencapainya ada di atas. <a href="#/akun">Pasang foto profil</a></p>`;
    }).catch((e) => {
      if (!alive) return;
      body.innerHTML = `<p class="lb-empty">Peringkat belum bisa dimuat. ${esc(e.message || '')}</p>`;
    });
    return 'Komunitas';
  }

  /* ------------------------------------------------------------------ */
  /* Halaman: Kebijakan privasi & ketentuan                              */
  /* ------------------------------------------------------------------ */

  function viewLegal(kind) {
    const updated = '25 Desember 2026';
    const privacy = `
      <h2>Data yang kami simpan</h2>
      <ul>
        <li><strong>Akun:</strong> nama dan alamat email yang kamu isi saat mendaftar. Kata sandi dikelola layanan autentikasi Supabase dalam bentuk hash, tidak pernah kami simpan atau lihat dalam bentuk asli.</li>
        <li><strong>Progres belajar:</strong> pelajaran yang selesai, jawaban latihan yang benar, jawaban kuis, dan tanggal hari belajar (untuk check-in harian).</li>
        <li><strong>Foto profil (opsional):</strong> dipotong dan dikecilkan di perangkatmu sebelum disimpan. Foto yang kamu pasang tampil ke pengguna lain di papan peringkat selama pilihan "Tampilkan di papan peringkat" di halaman Akun menyala. Foto yang dipasang sebelum pembaruan ini tetap tersembunyi sampai kamu menyalakannya. Foto bisa dihapus kapan saja.</li>
        <li><strong>Masukan:</strong> pesan yang kamu kirim dari halaman Komunitas, dibaca tim Selaras bersama namamu.</li>
        <li><strong>XP:</strong> catatan XP yang didapat, petunjuk dan kunci jawaban yang dibuka.</li>
        <li><strong>Paket:</strong> paket aktif dan riwayat pesanan (nomor pesanan, paket, nominal tagihan, dan status). Pembayaran QRIS terjadi di aplikasi bank atau e-wallet kamu; kami tidak pernah menerima data kartu, rekening, atau PIN.</li>
      </ul>
      <h2>Yang disimpan di perangkatmu</h2>
      <p>Tanpa akun, progres, XP, ukuran kolom, tema, dan pengaturan animasi disimpan di <em>localStorage</em> peramban ini saja. Kami tidak memakai cookie iklan.</p>
      <h2>Analitik</h2>
      <p>Untuk memahami bagian mana yang dipakai dan mana yang membingungkan, Selaras memakai PostHog: halaman yang dibuka, tombol yang diklik, jenis perangkat, dan perkiraan negara. Setelah masuk, data itu dikaitkan dengan ID acak akunmu, bukan email atau nama. Isi kolom isian dan rekaman layar tidak dikirim. Bila peramban kamu mengaktifkan <em>Do Not Track</em>, analitik tidak berjalan.</p>
      <h2>Bagaimana data dilindungi</h2>
      <ul>
        <li>Koneksi ke server memakai HTTPS.</li>
        <li>Database memakai Row Level Security: setiap akun hanya bisa membaca dan mengubah datanya sendiri.</li>
        <li>Paket dan XP hanya bisa diubah lewat fungsi server yang memeriksa aturannya, bukan langsung dari peramban.</li>
        <li>Papan peringkat menampilkan nama depan, inisial nama belakang, total XP, dan foto profil bila kamu mengizinkannya.</li>
      </ul>
      <h2>Hak kamu</h2>
      <p>Dari halaman <a href="#/akun">Akun</a> kamu bisa mengubah nama dan foto, mengunduh seluruh datamu dalam format JSON, dan menghapus akun beserta semua datanya secara permanen.</p>
      <h2>Layanan pihak ketiga</h2>
      <p>Selaras memakai Supabase untuk akun dan database, serta PostHog untuk analitik penggunaan. Bila kamu memilih <strong>Masuk dengan Google</strong>, Google membagikan nama, alamat email, dan tautan foto profil akun Google-mu ke layanan autentikasi Supabase; kata sandi Google tidak pernah kami terima. Pembayaran memakai QRIS yang diproses oleh bank atau e-wallet yang kamu pakai untuk memindai; admin Selaras hanya melihat email akun, nomor pesanan, dan nominal untuk mencocokkan pembayaran. Huruf dan pustaka situs di-host sendiri, jadi tidak ada permintaan ke Google Fonts atau CDN lain.</p>`;
    const terms = `
      <h2>Penggunaan</h2>
      <p>Materi Selaras untuk belajar pribadi. Jangan menyalin materi untuk dijual kembali, mencoba membobol akun lain, atau mengganggu layanan (misalnya mengirim permintaan otomatis dalam jumlah besar).</p>
      <h2>Akun</h2>
      <p>Kamu bertanggung jawab menjaga kata sandi. Akun yang dipakai untuk menyalahgunakan layanan dapat dinonaktifkan.</p>
      <h2>Paket berbayar</h2>
      ${CFG.payments === 'qris'
        ? '<p>Pembayaran memakai QRIS dengan nominal unik per tagihan. Paket aktif setelah admin mencocokkan pembayaranmu, biasanya dalam 1×24 jam. Tagihan yang belum dibayar kedaluwarsa setelah 24 jam. Paket 30 Hari berlaku 30 hari sejak dikonfirmasi; membelinya lagi saat masih aktif menambah 30 hari setelah tanggal berakhir yang berjalan. Lifetime dibayar sekali dan berlaku tanpa batas waktu selama layanan Selaras beroperasi. Tidak ada tagihan otomatis. Pembayaran yang tidak bisa dicocokkan atau salah nominal dapat dikembalikan setelah kamu menghubungi kami.</p>'
        : '<p>Pembayaran saat ini masih mode uji: tidak ada uang yang ditarik. Ketentuan pembayaran sungguhan akan diumumkan sebelum diberlakukan.</p>'}
      <h2>XP dan peringkat</h2>
      <p>XP dan level adalah fitur motivasi, tidak bernilai uang, dan bisa disesuaikan bila ditemukan kecurangan.</p>
      <h2>Merek dagang</h2>
      <p>Microsoft Excel adalah merek dagang Microsoft. Selaras tidak berafiliasi dengan Microsoft.</p>`;
    const isPriv = kind === 'privasi';
    main.innerHTML = `
      <div class="container legal">
        <header class="page-head">
          <h1 class="display" tabindex="-1">${isPriv ? 'Kebijakan privasi' : 'Ketentuan layanan'}</h1>
          <p class="lede">Diperbarui ${updated}. Ditulis singkat dan sesuai dengan apa yang benar-benar disimpan aplikasi ini.</p>
        </header>
        <article class="prose legal-body">${isPriv ? privacy : terms}</article>
      </div>`;
    return isPriv ? 'Kebijakan privasi' : 'Ketentuan layanan';
  }

  function viewNotFound() {
    const { sel, kata, who, href } = {
      excel: { sel: '#REF!', kata: 'Di Excel, #REF! muncul saat rumus menunjuk sel yang sudah tidak ada. Alamat ini juga begitu.', href: '#/belajar' },
      sql: { sel: '0 baris', kata: 'Alamat ini seperti query yang WHERE-nya tidak cocok dengan baris mana pun.', who: 'seqi', href: '#/sql/belajar' },
      scm: { sel: 'Stok 0', kata: 'Raknya ada, barangnya tidak. Alamatnya mungkin salah ketik atau sudah dipindahkan.', who: 'kardi', href: '#/scm/belajar' },
    }[global.SelarasTracks.productOf(location.hash.split('/')[1] || '')];
    main.innerHTML = `
      <div class="container notfound">
        <div class="nf-in">
          <div class="nf-copy">
            <h1 class="display" tabindex="-1">Halaman ini tidak ditemukan</h1>
            <p>${kata}</p>
            <div class="btns"><a class="btn btn-primary" href="${href}">Lihat semua pelajaran</a><a class="btn btn-ghost" href="#/">Ke beranda</a></div>
          </div>
          <div class="nf-art" aria-hidden="true"><span class="nf-sel">${sel}</span>${global.Mascot.svg('think', { className: 'notfound-m', who })}</div>
        </div>
      </div>`;
    return 'Halaman tidak ditemukan';
  }

  /* ------------------------------------------------------------------ */
  /* Router                                                              */
  /* ------------------------------------------------------------------ */

  const navToggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('site-nav');

  function closeNav() {
    nav.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.querySelector('.visually-hidden').textContent = 'Buka menu';
  }

  navToggle.addEventListener('click', () => {
    const open = !nav.classList.contains('is-open');
    nav.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.querySelector('.visually-hidden').textContent = open ? 'Tutup menu' : 'Buka menu';
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { closeNav(); navToggle.focus(); }
  });

  let firstRender = true;

  let routeSeq = 0;
  /** Menutup layar muat awal begitu halaman pertama punya isi (data terpisah bisa datang belakangan). */
  function hideBootSplash() {
    const splash = document.getElementById('boot-splash');
    if (!splash) return;
    const done = () => {
      splash.classList.add('is-done');
      setTimeout(() => splash.remove(), 400);
    };
    if (main.children.length) { done(); return; }
    new MutationObserver((_, obs) => {
      if (!main.children.length) return;
      obs.disconnect();
      done();
    }).observe(main, { childList: true });
  }

  function route() {
    // Buang query di dalam hash (mis. "?order_id=" yang ditambahkan gateway pembayaran).
    const hash = location.hash.replace(/^#/, '').replace(/\?.*$/, '') || '/';
    if (hash === 'main') return; // tautan "Langsung ke konten"
    const parts = hash.split('/').filter(Boolean);
    const seq = ++routeSeq;
    main.removeAttribute('aria-busy'); // sisa halaman sebelumnya yang belum selesai memuat

    // Halaman pelajaran dan dataset butuh data yang dimuat terpisah: tunggu dulu.
    const need = parts[0] === 'pelajaran' ? ['demos', 'figures'] : parts[0] === 'dataset' ? ['datasets'] : parts[0] === 'latihan' ? ['drills'] : parts[0] === 'bedah-rumus' ? ['bedah', 'drills'] : parts[0] === 'kilat' ? ['kilat'] : parts[0] === 'lab' ? ['lab', 'datasets'] : parts[0] === 'sql' && parts[1] === 'bedah' ? ['bedahQuery'] : parts[0] === 'scm' && parts[1] === 'cek-stok' ? ['stok'] : parts[0] === 'scm' ? ['scmviz'] : parts[0] === 'tantangan' ? ['challenges'] : (parts[0] === 'dashboard' || parts[0] === 'profil') ? ['drills', 'challenges'] : [];
    const wait = lazyData(need);
    if (wait) {
      main.setAttribute('aria-busy', 'true');
      wait.then(() => {
        if (seq !== routeSeq) return; // sudah pindah halaman
        main.removeAttribute('aria-busy');
        route();
      }, () => {
        if (seq !== routeSeq) return;
        main.removeAttribute('aria-busy');
        runTeardown();
        main.innerHTML = `
          <div class="container notfound">
            <p class="eyebrow">#N/A</p>
            <h1 class="display" tabindex="-1">Materi belum bisa dimuat</h1>
            <p>Periksa koneksi internet, lalu coba lagi.</p>
            <p><button class="btn btn-primary" type="button" data-retry>Coba lagi</button></p>
          </div>`;
        main.querySelector('[data-retry]').addEventListener('click', () => location.reload());
        document.title = `Gagal memuat · ${SITE}`;
      });
      return;
    }

    // Berpindah tahapan di pelajaran yang sama: jangan muat ulang halaman.
    if (parts[0] === 'pelajaran' && parts.length === 3 && lessonPage && lessonPage.id === decodeURIComponent(parts[1])) {
      lessonPage.show(parts[2]);
      document.title = `${STEP_INFO[parts[2]] ? STEP_INFO[parts[2]].name + ' · ' : ''}${lessonPage.title} · ${SITE}`;
      return;
    }

    runTeardown();
    let title;
    let navKey = '';
    let trackFocus = false;
    if (!parts.length) { title = viewPortal(); navKey = 'portal'; }
    else if (parts[0] === 'excel' && parts.length === 1) { title = viewHome(); navKey = 'home'; }
    else if (parts[0] === 'peta' && parts.length === 1) { title = viewPeta(); navKey = 'peta'; }
    else if ((parts[0] === 'belajar' || parts[0] === 'kurikulum') && parts.length <= 2) { title = parts[1] ? viewCurriculum(decodeURIComponent(parts[1])) : viewLearnHub(); navKey = 'belajar'; }
    else if (parts[0] === 'pelajaran' && (parts.length === 2 || parts.length === 3)) {
      title = viewLesson(decodeURIComponent(parts[1]), parts[2]);
      navKey = main.querySelector('.notfound') ? '' : 'belajar'; // pelajaran terkunci tetap bagian dari menu Belajar
      if (lessonPage) markStudyDay();
      if (lessonPage && STEP_INFO[parts[2]]) title = `${STEP_INFO[parts[2]].name} · ${title}`;
    }
    else if (parts.length === 2 && parts[1] === 'harga' && (['excel', 'sql'].includes(parts[0]) || (parts[0] === 'scm' && global.SELARAS_CONFIG.scm))) { title = acct.pricing(); navKey = 'harga'; }
    else if (parts[0] === 'sql' || (parts[0] === 'scm' && global.SELARAS_CONFIG.scm)) {
      const r = tracks.route(parts.map(decodeURIComponent));
      title = (r && r.title) || viewNotFound();
      navKey = r && r.title ? r.nav : '';
      trackFocus = !!(r && r.focus);
    }
    else if (parts[0] === 'latihan-harian' && parts.length === 1) { title = viewDaily(); navKey = 'latihan'; markStudyDay(); }
    else if (parts[0] === 'latihan' && parts.length === 1) { title = viewDrills(); navKey = 'latihan'; }
    else if (parts[0] === 'latihan' && parts.length === 2) { title = viewDrillSoal(decodeURIComponent(parts[1])); navKey = 'latihan'; markStudyDay(); }
    else if (parts[0] === 'latihan' && parts.length === 3) { title = viewDrillSoal(decodeURIComponent(parts[1]), parts[2]); navKey = 'latihan'; markStudyDay(); }
    else if (parts[0] === 'tantangan' && parts.length === 1) { title = viewChallenges(); navKey = 'tantangan'; }
    else if (parts[0] === 'tantangan' && parts.length === 2) { title = viewChallenge(decodeURIComponent(parts[1])); navKey = 'tantangan'; markStudyDay(); }
    else if (parts[0] === 'kilat' && parts.length <= 2) { title = global.SelarasKilat.view(main, { esc, ARROW, scm: !!CFG.scm, onLeave, diam: reduceMotion, awal: parts[1] }); navKey = 'kilat'; }
    else if (parts[0] === 'lab' && (parts.length === 1 || (parts.length === 2 && global.DATASETS.byId(parts[1])))) { title = viewLab(parts[1]); navKey = 'lab'; }
    else if (parts[0] === 'referensi' && parts.length === 1) { title = viewReference(); navKey = 'referensi'; }
    else if (parts[0] === 'bedah-rumus' && parts.length === 1) { title = viewBedah(); navKey = 'referensi'; }
    else if (parts[0] === 'dataset' && parts.length === 1) { title = viewDatasets(); navKey = 'dataset'; }
    else if (parts[0] === 'dataset' && parts.length === 2) { title = viewDataset(decodeURIComponent(parts[1])); navKey = 'dataset'; }
    else if (parts[0] === 'dashboard' && parts.length <= 2) { title = viewDashboard(parts[1]); navKey = 'dashboard'; }
    else if (parts[0] === 'profil' && parts.length === 1) { title = viewProfile(); navKey = 'profil'; }
    else if (parts[0] === 'sertifikat' && parts.length === 1) { title = viewCertHub(); navKey = 'sertifikat'; }
    else if (parts[0] === 'sertifikat' && parts.length === 2) { title = viewCertificate(decodeURIComponent(parts[1])); navKey = 'sertifikat'; }
    else if (parts[0] === 'ujian' && parts.length === 2) { title = viewExam(decodeURIComponent(parts[1])); navKey = 'sertifikat'; }
    else if (['komunitas', 'peringkat'].includes(parts[0]) && parts.length === 1) { title = viewCommunity(); navKey = 'komunitas'; }
    else if (parts[0] === 'harga' && parts.length === 1) { title = acct.portalPricing(); navKey = 'harga'; }
    else if (parts[0] === 'masuk' && parts.length === 1) { title = acct.signIn(); navKey = 'masuk'; }
    else if (parts[0] === 'daftar' && parts.length === 1) { title = acct.signUp(); navKey = 'masuk'; }
    else if (parts[0] === 'lupa-sandi' && parts.length === 1) title = acct.forgot();
    else if (parts[0] === 'sandi-baru' && parts.length === 1) title = acct.newPassword();
    else if (parts[0] === 'akun' && parts.length === 1) { title = acct.account(); navKey = 'akun'; }
    else if (parts[0] === 'admin' && parts.length === 1) { title = acct.admin(); navKey = 'akun'; }
    else if ((parts[0] === 'privasi' || parts[0] === 'ketentuan') && parts.length === 1) title = viewLegal(parts[0]);
    else if (parts[0] === 'langganan' && parts.length === 2) title = acct.checkout(parts[1]) || viewNotFound();
    else if (parts[0] === 'pembayaran' && parts.length === 2) title = acct.payment(decodeURIComponent(parts[1]));
    else title = viewNotFound();

    document.title = navKey === 'home' || navKey === 'portal' ? `${SITE} — ${title}` : `${title} · ${SITE}`;
    document.body.dataset.page = navKey || 'other';
    acct.renderNav();
    // Menu bawah disembunyikan di halaman mengerjakan (pelajaran, soal, ujian, bayar) dan formulir akun.
    document.body.classList.toggle('is-focus', trackFocus || ['latihan-harian', 'kilat', 'masuk', 'daftar', 'lupa-sandi', 'sandi-baru'].includes(parts[0]) || (parts.length > 1 && ['pelajaran', 'latihan', 'tantangan', 'ujian', 'langganan', 'pembayaran'].includes(parts[0])));
    global.SelarasTracks.applyProduct(parts[0] || '', parts[1]);
    document.querySelectorAll('[data-nav]').forEach((a) => {
      if (a.dataset.nav === navKey) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    closeNav();
    updateNavProgress();
    global.scrollTo(0, 0);
    autoReveal(main);
    playPageEnter(!firstRender);
    if (!firstRender) {
      const h1 = main.querySelector('h1');
      if (h1) h1.focus({ preventScroll: true });
    }
    firstRender = false;
  }

  /** Blok-blok umum di semua halaman ikut muncul halus saat digulir masuk layar. */
  const AUTO_REVEAL = '.ref-group, .plan, .quiz-q, .lb-card, .lb-side > *, .acct-card, .compare, .faq, .lesson-hero, .reader-main > section, .lv-card, .tool, .auth-card, .jalur, .sqh-more a';
  function autoReveal(root) {
    if (reduceMotion()) return;
    root.querySelectorAll(AUTO_REVEAL).forEach((el) => {
      if (el.hasAttribute('data-reveal') || (el.parentElement && el.parentElement.closest('[data-reveal]'))) return;
      const i = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
      el.setAttribute('data-reveal', '');
      if (!el.style.getPropertyValue('--rd')) el.style.setProperty('--rd', `${(i % 6) * 70}ms`);
    });
    observeReveal(root);
  }

  /** Tombol di footer untuk menyalakan/mematikan animasi. */
  const motionBtn = document.getElementById('motion-toggle');
  function syncMotionBtn() {
    if (!motionBtn) return;
    const on = !reduceMotion();
    motionBtn.setAttribute('aria-pressed', String(on));
    motionBtn.querySelector('.motion-label').textContent = on ? 'Animasi: aktif' : 'Animasi: mati';
  }
  function setMotion(next) {
    document.documentElement.dataset.motion = next;
    try { localStorage.setItem('xlbelajar:motion', next); } catch (e) { /* abaikan */ }
    syncMotionBtn();
  }
  if (motionBtn) {
    syncMotionBtn();
    motionBtn.addEventListener('click', () => setMotion(reduceMotion() ? 'full' : 'reduce'));
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-motion-on]')) setMotion('full'); });

  /** Tombol di footer untuk efek suara. */
  const suaraBtn = document.getElementById('suara-toggle');
  function setSuara(on) {
    if (on !== null) global.SelarasSuara.atur(on);
    const aktif = global.SelarasSuara.nyala();
    suaraBtn.setAttribute('aria-pressed', String(aktif)); suaraBtn.querySelector('.motion-label').textContent = aktif ? 'Suara: aktif' : 'Suara: mati';
  }
  setSuara(null);
  suaraBtn.addEventListener('click', () => setSuara(!global.SelarasSuara.nyala()));

  /** Transisi masuk halaman dan garis progres tipis di atas saat berpindah rute. */
  const routeBar = document.createElement('div');
  routeBar.className = 'route-bar';
  routeBar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(routeBar);
  function playPageEnter(withBar) {
    if (reduceMotion()) return;
    // Hitung ulang tata letak hanya perlu kalau animasi sebelumnya masih terpasang.
    if (main.classList.contains('page-enter')) { main.classList.remove('page-enter'); void main.offsetWidth; }
    main.classList.add('page-enter');
    clearTimeout(main._enterT);
    main._enterT = setTimeout(() => main.classList.remove('page-enter'), 900);
    if (withBar) { routeBar.classList.remove('is-run'); void routeBar.offsetWidth; routeBar.classList.add('is-run'); }
  }

  /** Header memberi bayangan setelah halaman digulir. */
  let scrollTick = false;
  global.addEventListener('scroll', () => {
    if (scrollTick) return;
    scrollTick = true;
    requestAnimationFrame(() => { document.body.classList.toggle('is-scrolled', global.scrollY > 8); scrollTick = false; });
  }, { passive: true });

  document.querySelector('.skip-link').addEventListener('click', (e) => {
    e.preventDefault();
    main.focus();
  });

  /* Logo Selaras selalu kembali ke beranda, termasuk saat sudah di beranda
     (gulir ke atas) atau saat menu seluler sedang terbuka. */
  document.querySelectorAll('.brand').forEach((a) => a.addEventListener('click', (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    closeNav();
    const atHome = !location.hash || location.hash === '#/' || location.hash === '#';
    if (atHome) {
      global.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' });
      if (location.hash !== '#/') history.replaceState(null, '', '#/');
      if (document.body.dataset.page !== 'portal') route();
    } else {
      location.hash = '#/';
    }
  }));

  /* Cari cepat. Jumlah dataset dan soal ditulis di beranda; di sini cukup nama halamannya. */
  const search = global.SelarasSearch.create({
    esc,
    onPaste: (teks) => { if (teks[0] === '=') bedahSrc = teks; else tracks.explainQuery(teks); },
    items: () => {
      const nx = nextLesson();
      const hal = (t, d, h, x, top) => ({ k: 'Halaman', t, d, h, x, top });
      const gelap = document.documentElement.dataset.theme === 'dark';
      const acak = lessons.filter((l) => lessonOpen(l) && l.exercises && l.exercises.length);
      return [
        ...(nx ? [{ k: 'Halaman', t: store.doneCount() || store.data.last ? 'Lanjutkan belajar Excel' : 'Mulai belajar Excel', d: nx.lesson.title, h: `#/pelajaran/${nx.lesson.id}`, top: true }] : []),
        hal('Latihan per fungsi', 'Soal pendek untuk melatih satu rumus', '#/latihan', 'soal excel drill', true),
        hal('Bedah Rumus', 'Tempel rumus, dijelaskan per langkah', '#/bedah-rumus', 'jelaskan arti rumus formula error salah perbaiki betulkan cek', true),
        hal('Bedah Query', 'Tempel query SQL, lihat urutan kerjanya', '#/sql/bedah', 'jelaskan arti query sql select join error salah perbaiki betulkan cek urutan', true),
        ...(global.SELARAS_CONFIG.scm ? [hal('Cek Stok', 'Banyak barang sekaligus, mana yang harus dipesan', '#/scm/cek-stok', 'persediaan gudang reorder point titik pesan ulang restock belanja toko umkm habis', true)] : []),
        hal('Kamus fungsi dan istilah', 'Sintaks, contoh, dan arti istilah', '#/referensi', 'referensi rumus pintasan keyboard', true),
        hal('Ruang query SQL', 'Menulis query bebas di database contoh', '#/sql/latihan', 'latihan sql playground', true),
        ...(CFG.scm ? [hal('Kalkulator stok dan pengiriman', 'EOQ, titik pesan ulang, dan ramalan', '#/scm/latihan', 'supply chain rop scm gudang hitung', true)] : []),
        hal('Peta bintang', 'Semua pelajaran dalam satu langit, yang selesai menyala', '#/peta', 'peta progres rasi galaksi roadmap semua pelajaran'),
        hal('Latihan harian', 'Satu soal baru setiap hari', '#/latihan-harian', 'streak beruntun'),
        hal('Lab Data', 'Ubah tabel jadi grafik, lengkap dengan rumusnya', '#/lab', 'grafik chart diagram visualisasi csv tempel data dashboard analisis titik pivot', true),
        hal('Kilat 60 detik', 'Jawab sebanyak mungkin dalam satu menit', '#/kilat', 'game permainan main kuis cepat skor rekor kombo', true),
        hal('Tantangan', 'Kasus kantor yang menggabungkan beberapa rumus', '#/tantangan', 'soal kasus excel'),
        hal('Tantangan SQL', 'Pertanyaan bisnis yang dijawab dengan query', '#/sql/tantangan', 'soal'),
        ...(CFG.scm ? [hal('Tantangan Supply Chain', 'Soal hitungan dan keputusan', '#/scm/tantangan', 'soal scm')] : []),
        hal('Dataset CSV', 'Data latihan untuk diunduh', '#/dataset', 'unduh download file data'),
        hal('Selaras Excel', 'Beranda dan peta belajar Excel', '#/excel', 'beranda materi'),
        hal('Selaras SQL', 'Beranda dan peta belajar SQL', '#/sql', 'beranda materi database'),
        ...(CFG.scm ? [hal('Selaras Supply Chain', 'Beranda dan peta belajar Supply Chain', '#/scm', 'beranda materi scm')] : []),
        hal('Sertifikat', 'Ujian akhir dan sertifikat', '#/sertifikat', 'ujian lulus'),
        hal('Dashboard', 'Progres, XP, dan pencapaian', '#/dashboard', 'level badge progres'),
        hal('Komunitas dan peringkat', 'Papan peringkat XP', '#/komunitas', 'leaderboard'),
        hal('Harga', 'Pilihan paket dan promo', '#/harga', 'bayar langganan lifetime paket'),
        hal('Akun', 'Profil, sandi, dan paket', '#/akun', 'masuk daftar login'),
        { k: 'Aksi', t: gelap ? 'Tema terang' : 'Tema gelap', x: 'ganti tema dark light mode malam siang tampilan warna', act: () => setTheme(gelap ? 'light' : 'dark', true) },
        { k: 'Aksi', t: reduceMotion() ? 'Nyalakan animasi' : 'Matikan animasi', x: 'gerak efek motion', act: () => setMotion(reduceMotion() ? 'full' : 'reduce') },
        { k: 'Aksi', t: global.SelarasSuara.nyala() ? 'Matikan suara' : 'Nyalakan suara', x: 'bunyi efek audio sound musik', act: () => setSuara(!global.SelarasSuara.nyala()) },
        ...(acak.length ? [{ k: 'Aksi', t: 'Soal acak', x: 'random kejutan latihan excel', h: `#/pelajaran/${acak[Math.floor(Math.random() * acak.length)].id}/latihan` }] : []),
        ...lessons.map((l) => ({ k: 'Pelajaran', t: l.title, d: l.summary, x: `excel ${l.goals.join(' ')}`, h: `#/pelajaran/${l.id}`, m: `Excel, ${levels.find((v) => v.id === l.level).name}`, lock: !lessonOpen(l) })),
        ...tracks.searchItems(),
        ...REF.functions.map((f) => ({ k: 'Fungsi', t: f.name, d: f.desc, x: f.cat, h: refHref('fungsi', f.name), m: f.cat })),
        ...REF.glossary.flatMap((g) => g.items.map((t) => ({ k: 'Istilah', t: t.term, d: t.desc, x: t.alias, h: refHref('istilah', t.term), m: g.group }))),
        ...REF.shortcuts.flatMap((g) => g.items.map((s) => ({ k: 'Pintasan', t: s.action, d: s.keys.map((c) => c.join('+')).join(' atau '), x: s.note, h: refHref('pintasan', s.action), m: g.group }))),
      ];
    },
  });
  document.getElementById('search-toggle').addEventListener('click', search.open);

  /* Tema terang/gelap. Pilihan disimpan; tanpa pilihan, ikut pengaturan perangkat. */
  const themeBtn = document.getElementById('theme-toggle');
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  const metaScheme = document.querySelector('meta[name="color-scheme"]');
  function syncTheme() {
    const dark = document.documentElement.dataset.theme === 'dark';
    if (themeBtn) {
      themeBtn.setAttribute('aria-pressed', String(dark));
      themeBtn.title = dark ? 'Ganti ke tema terang' : 'Ganti ke tema gelap';
    }
    if (metaTheme) metaTheme.content = dark ? '#0E1512' : '#0B3D2A';
    // Scrollbar jendela di Chromium mengikuti meta ini, bukan hanya CSS color-scheme.
    if (metaScheme) metaScheme.content = dark ? 'dark' : 'light';
  }
  function setTheme(t, save) {
    const root = document.documentElement;
    const swap = () => { root.dataset.theme = t; syncTheme(); };
    if (save) { try { localStorage.setItem('xlbelajar:theme', t); } catch (e) { /* abaikan */ } }
    // Satu pudar untuk seluruh layar. Transisi per elemen dimatikan supaya ribuan elemen tidak dihitung ulang tiap frame.
    root.classList.add('theme-swap');
    const done = () => root.classList.remove('theme-swap');
    if (!document.startViewTransition || document.hidden || reduceMotion()) {
      swap();
      requestAnimationFrame(() => requestAnimationFrame(done));
      return;
    }
    document.startViewTransition(swap).finished.then(done, done);
  }
  if (themeBtn) {
    syncTheme();
    themeBtn.addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', true));
  }
  if (global.matchMedia) {
    const mq = global.matchMedia('(prefers-color-scheme: dark)');
    const onScheme = (ev) => {
      let saved = null;
      try { saved = localStorage.getItem('xlbelajar:theme'); } catch (e) { /* abaikan */ }
      if (!saved) setTheme(ev.matches ? 'dark' : 'light', false);
    };
    if (mq.addEventListener) mq.addEventListener('change', onScheme);
  }

  const tracks = global.SelarasTracks.create({ main, esc, Auth, Points, pageHero });
  const acct = global.SelarasAccount.create({
    main, esc, store, lessons, levels,
    gm: {
      levelCard: levelCardHTML,
      streakCard: streakCardHTML,
      achievementCount: () => achievementList().length,
      tracks: () => tracks.ids.map((id) => ({ name: { sql: 'SQL', scm: 'Supply Chain' }[id], ...tracks.summary(id) })),
    },
  });

  /** Render ulang halaman saat status akun berubah, tanpa melompat ke atas. */
  function rerender() {
    const y = global.scrollY;
    lessonPage = null;
    firstRender = true;
    route();
    global.scrollTo(0, Math.min(y, document.documentElement.scrollHeight));
  }

  /** Pesan dari proses akun (mis. email terkonfirmasi, akun dihapus) sebagai notifikasi. */
  function showFlash() {
    const msg = Auth.takeFlash && Auth.takeFlash();
    if (msg) notify(`${badgeIcon('star')}<div><strong>${esc(msg)}</strong></div>`, 'info');
  }

  async function boot() {
    store.load();
    main.setAttribute('aria-busy', 'true');
    // Tamu tanpa sesi tersimpan: langsung tampil, tidak perlu menunggu layanan akun.
    // Bila ada sesi, tunggu sebentar (maks. 4 detik) agar halaman berbayar tidak sempat tampil terkunci.
    if (Auth.maybeSignedIn()) await Promise.race([Auth.ready, new Promise((r) => setTimeout(r, 4000))]);
    const u = Auth.user();
    await store.switchUser(u ? u.id : null);
    // XP dari server dimuat di latar belakang supaya halaman tidak menunggu jaringan.
    syncPoints().then(() => { checkAchievements(); achReady = true; });
    main.removeAttribute('aria-busy');
    global.addEventListener('hashchange', route);
    route();
    hideBootSplash();
    showFlash();
    // Muat data contoh rumus dan dataset di latar belakang saat peramban senggang, supaya
    // halaman pelajaran terbuka seketika dan tetap tersedia saat offline.
    const idle = global.requestIdleCallback || ((fn) => setTimeout(fn, 1500));
    const prefetch = () => idle(() => { const w = lazyData(['demos', 'datasets', 'figures', 'sqlviz', 'scmviz']); if (w) w.catch(() => {}); });
    if (document.readyState === 'complete') prefetch();
    else global.addEventListener('load', prefetch, { once: true });
    let lastSig = JSON.stringify([u && u.id, Auth.plan(), u && u.name, u && u.avatar]);
    Auth.on(async () => {
      const cur = Auth.user();
      const sig = JSON.stringify([cur && cur.id, Auth.plan(), cur && cur.name, cur && cur.avatar]);
      // Pengguna sama (mis. tamu yang menunggu layanan akun siap): cukup isi ulang tombol akun di navigasi.
      if (sig === lastSig) { acct.renderNav(); showFlash(); return; }
      const sameUser = JSON.parse(lastSig)[0] === (cur && cur.id);
      lastSig = sig;
      if (sameUser) { rerender(); showFlash(); return; } // hanya paket/nama berubah
      achReady = false;
      await store.switchUser(cur ? cur.id : null);
      rerender();
      showFlash();
      // XP dimuat setelah halaman tampil; angka XP di navigasi menyusul.
      syncPoints().then(() => { checkAchievements(); achReady = true; });
    });
  }

  boot();

  // Panel soal bisa dibuka-tutup di semua lembar kerja (Excel .ws, SQL/SCM .qw-grid). Pilihan diingat antarhalaman.
  (() => {
    const KEY = 'selaras-panel-soal';
    let off = false;
    try { off = localStorage.getItem(KEY) === '0'; } catch (e) { /* mode privat */ }
    const ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/></svg>';
    const paint = (box, btn) => {
      box.classList.toggle('side-off', off);
      btn.setAttribute('aria-expanded', String(!off));
      btn.querySelector('span').textContent = off ? `Tampilkan ${btn.dataset.name}` : `Sembunyikan ${btn.dataset.name}`;
    };
    const mount = () => {
      main.querySelectorAll('.ws:not(.ws--locked):not([data-side]), .qw-grid:not([data-side])').forEach((box) => {
        box.dataset.side = '1';
        const side = box.querySelector(':scope > .ws-panel, :scope > .qw-side');
        if (!side) return;
        side.id = side.id || 'panel-soal';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'side-tg';
        btn.dataset.name = box.previousElementSibling?.matches('.qw-intro') ? 'menu' : 'soal';
        btn.setAttribute('aria-controls', side.id);
        btn.innerHTML = `${ICO}<span></span>`;
        const bar = box.matches('.ws') ? box.querySelector('.ws-top') : box.previousElementSibling?.matches('.qw-top') ? box.previousElementSibling : null;
        if (bar) bar.insertBefore(btn, bar.matches('.qw-top') ? bar.children[1] : bar.firstChild);
        else box.querySelector(':scope > .qw-main')?.prepend(btn);
        btn.addEventListener('click', () => {
          off = !off;
          try { localStorage.setItem(KEY, off ? '0' : '1'); } catch (e) { /* abaikan */ }
          paint(box, btn);
          global.dispatchEvent(new Event('resize'));
        });
        paint(box, btn);
        grip(box, side);
      });
    };
    // Batas panel bisa diseret untuk melebar/menyempitkan soal (hanya saat panel di samping lembar kerja).
    const WKEY = 'selaras-panel-lebar';
    const clampW = (box, w) => Math.round(Math.max(240, Math.min(w, box.clientWidth * 0.6)));
    const grip = (box, side) => {
      const h = document.createElement('div');
      h.className = 'side-grip';
      h.tabIndex = 0;
      h.setAttribute('role', 'separator');
      h.setAttribute('aria-orientation', 'vertical');
      h.setAttribute('aria-controls', side.id);
      h.setAttribute('aria-label', 'Ubah lebar panel. Seret, atau pakai panah kiri dan kanan. Klik ganda untuk ukuran awal.');
      box.appendChild(h);
      const setW = (w, save) => {
        if (w == null) box.style.removeProperty('--side-w');
        else box.style.setProperty('--side-w', clampW(box, w) + 'px');
        if (save) try { if (w == null) localStorage.removeItem(WKEY); else localStorage.setItem(WKEY, String(clampW(box, w))); } catch (e) { /* abaikan */ }
        pos();
      };
      const pos = () => {
        const work = side.nextElementSibling;
        const beside = !box.classList.contains('side-off') && work && Math.abs(side.offsetTop - work.offsetTop) < 4;
        h.hidden = !beside;
        if (beside) h.style.left = Math.round((side.offsetLeft + side.offsetWidth + work.offsetLeft) / 2) + 'px';
      };
      let saved = null;
      try { saved = +localStorage.getItem(WKEY) || null; } catch (e) { /* abaikan */ }
      if (saved) setW(saved, false);
      new ResizeObserver(pos).observe(box);
      h.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        h.setPointerCapture(e.pointerId);
        box.classList.add('is-sizing');
        const left = box.getBoundingClientRect().left + side.offsetLeft;
        const move = (ev) => setW(ev.clientX - left, false);
        const up = () => {
          h.removeEventListener('pointermove', move);
          box.classList.remove('is-sizing');
          setW(side.offsetWidth, true);
          global.dispatchEvent(new Event('resize'));
        };
        h.addEventListener('pointermove', move);
        h.addEventListener('pointerup', up, { once: true });
        h.addEventListener('pointercancel', up, { once: true });
      });
      h.addEventListener('dblclick', () => { setW(null, true); global.dispatchEvent(new Event('resize')); });
      h.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        setW(side.offsetWidth + (e.key === 'ArrowRight' ? 24 : -24), true);
      });
      box.querySelector('.side-tg')?.addEventListener('click', () => requestAnimationFrame(pos));
    };
    new MutationObserver(mount).observe(main, { childList: true, subtree: true });
    mount();
  })();

  // Header: kalau menu tidak muat (font bawaan browser besar, XP atau nama panjang), rapatkan chip Dashboard
  // dan nama akun dulu supaya tombol menu tidak terpotong.
  (() => {
    const hdr = document.querySelector('.site-header');
    const links = document.querySelector('.nav-links');
    if (!hdr || !links || !('ResizeObserver' in global)) return;
    const fit = () => {
      const sesak = () => links.clientWidth && links.scrollWidth > links.clientWidth + 1;
      hdr.classList.remove('nav-padat', 'nav-sesak');
      if (sesak()) hdr.classList.add('nav-padat');
      if (sesak()) hdr.classList.add('nav-sesak');
    };
    const ro = new ResizeObserver(fit);
    ro.observe(hdr);
    ro.observe(links);
    // Isi header sering berubah bersamaan dengan pindah halaman: cukup diukur sekali per frame.
    let raf = 0; const nanti = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fit); };
    if (document.fonts) document.fonts.ready.then(nanti);
    new MutationObserver(nanti).observe(hdr.querySelector('.site-nav'), { subtree: true, childList: true, characterData: true });
  })();

  // Service worker untuk akses offline (hanya di HTTPS atau localhost).
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) {
    global.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})(window);
