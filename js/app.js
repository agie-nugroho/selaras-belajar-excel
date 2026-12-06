/*
 * Aplikasi Selaras: router hash, penyimpanan progres, dan semua halaman.
 */
(function (global) {
  'use strict';

  const XL = global.XL;
  const { levels, lessons } = global.CURRICULUM;
  const CFG = global.SELARAS_CONFIG || {};
  const REF = global.REFERENCE;
  // Data slide dan dataset dimuat terpisah (lihat lazyData); jumlah slide per
  // pelajaran sudah tersedia sejak awal untuk Beranda dan Kurikulum.
  const SLIDE_COUNT = global.SLIDE_COUNT || {};
  const LAZY_DATA = {
    slides: { ready: () => !!global.SLIDES, load: () => import('./data/slides.js') },
    datasets: { ready: () => !!global.DATASETS, load: () => import('./data/datasets.js') },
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
  const LAB_KEY = 'xlbelajar:lab';
  const LAB_DS_KEY = 'xlbelajar:lab-ds';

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
    }
    return keys;
  }

  function syncPoints() {
    const u = Auth.user();
    return Points.switchUser(u ? u.id : null, !Auth.isLocalMode(), doneKeys());
  }

  const myLevel = () => Gamify.levelFor(Points.total());

  function updateNavXP(bump) {
    const el = document.getElementById('nav-xp');
    if (!el) return;
    const n = el.querySelector('.nav-xp-n');
    const to = Points.balance();
    const from = Number(n.textContent) || 0;
    const lv = myLevel();
    const lvEl = document.getElementById('nav-lv');
    if (lvEl) {
      if (lvEl.textContent !== `Lv ${lv.n}` && lvEl.textContent !== '' && bump) {
        lvEl.classList.remove('is-up'); void lvEl.offsetWidth; lvEl.classList.add('is-up');
      }
      lvEl.textContent = `Lv ${lv.n}`;
    }
    el.setAttribute('aria-label', `Level ${lv.n}, ${lv.name}. Saldo ${to} XP. Lihat peringkat dan pencapaian`);
    countTo(n, from, to);
    if (bump) { el.classList.remove('is-bump'); void el.offsetWidth; el.classList.add('is-bump'); }
  }

  /** Angka berjalan dari `from` ke `to` (langsung jika pengguna memilih gerak minimal). */
  function countTo(node, from, to, ms = 600) {
    if (node._raf) cancelAnimationFrame(node._raf);
    if (from === to || reduceMotion() || !Number.isFinite(from)) { node.textContent = to; return; }
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / ms);
      const e = 1 - Math.pow(1 - p, 3);
      node.textContent = Math.round(from + (to - from) * e);
      if (p < 1) node._raf = requestAnimationFrame(tick);
    };
    node._raf = requestAnimationFrame(tick);
  }

  /** Percikan kecil saat latihan atau kuis dijawab benar. */
  function burst(host) {
    if (!host || reduceMotion()) return;
    const b = document.createElement('span');
    b.className = 'burst';
    b.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 12; i++) {
      const s = document.createElement('i');
      const a = (i / 12) * Math.PI * 2;
      const r = 38 + (i % 3) * 14;
      s.style.setProperty('--x', `${Math.cos(a) * r}px`);
      s.style.setProperty('--y', `${Math.sin(a) * r}px`);
      s.style.setProperty('--d', `${(i % 4) * 30}ms`);
      b.appendChild(s);
    }
    host.appendChild(b);
    setTimeout(() => b.remove(), 1100);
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

  let lastLevel = null;
  Points.on((st, ev) => {
    updateNavXP(ev.type === 'award' || ev.type === 'spend');
    if (ev.type === 'award' && ev.amount) xpToast(ev.amount, ev.key.startsWith('q:') ? 'soal kuis benar' : 'latihan selesai');
    const lv = myLevel();
    if (ev.type === 'award' && lastLevel !== null && lv.n > lastLevel) {
      notify(`${badgeIcon('star')}<div><strong>Naik ke level ${lv.n}</strong><span>${esc(lv.name)}${lv.isMax ? ' · level maksimal!' : ''}</span></div>`, 'level');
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
      notify(`<span class="toast-badge">${badgeIcon(a.icon)}</span><div><strong>Pencapaian terbuka</strong><span>${esc(a.title)}</span></div>`, 'ach');
    }, i * 450));
  }

  /** Dipanggil saat pengguna benar-benar belajar (membuka pelajaran atau Lab). */
  function markStudyDay() {
    if (!store.checkIn()) return;
    const st = Gamify.streakInfo(store.data.days);
    notify(`<span class="toast-badge">${badgeIcon('flame')}</span><div><strong>Check-in hari ini tercatat</strong><span>${st.current > 1 ? `Beruntun ${st.current} hari. Pertahankan!` : 'Hari pertama beruntun. Sampai besok!'}</span></div>`, 'streak');
  }

  const DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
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
      <p class="gm-sub">${st.today ? 'Hari ini sudah tercatat. Kembali besok supaya beruntunnya berlanjut.' : st.current ? `Buka satu pelajaran hari ini supaya beruntun ${st.current} hari tidak putus.` : 'Buka pelajaran atau Lab untuk mencatat hari belajar pertamamu.'}</p>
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

  function achievementsHTML(limit) {
    const list = achievementList();
    const got = list.filter((a) => a.done).length;
    const show = limit ? [...list.filter((a) => a.done), ...list.filter((a) => !a.done)].slice(0, limit) : list;
    return `<div class="ach-head"><p class="ach-count"><strong>${got}</strong> dari ${list.length} pencapaian terbuka</p></div>
      <ul class="ach-grid">${show.map((a) => `<li class="ach${a.done ? ' is-done' : ''}">
        <span class="ach-badge ach-badge--${a.icon}">${badgeIcon(a.icon)}</span>
        <div class="ach-body"><p class="ach-title">${esc(a.title)}${a.done ? '<span class="visually-hidden"> (terbuka)</span>' : ''}</p><p class="ach-desc">${esc(a.desc)}</p>
        ${a.done ? '' : `<div class="ach-prog" aria-label="Kemajuan ${a.cur} dari ${a.goal}"><i style="width:${Math.round((a.cur / a.goal) * 100)}%"></i></div><p class="ach-num">${a.cur}/${a.goal}</p>`}</div>
      </li>`).join('')}</ul>`;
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
    modul: { name: 'Modul', title: 'Modul animasi' },
    materi: { name: 'Materi', title: 'Materi' },
    latihan: { name: 'Latihan', title: 'Latihan' },
    kuis: { name: 'Kuis', title: 'Kuis' },
  };

  function stepsOf(lesson) {
    const s = [];
    if (SLIDE_COUNT[lesson.id]) s.push('modul');
    s.push('materi');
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
  const pad = (n) => String(n).padStart(2, '0');

  function levelProgress(lv) {
    const list = byLevel(lv);
    const done = list.filter((l) => store.isDone(l.id)).length;
    return { done, total: list.length, pct: list.length ? Math.round((done / list.length) * 100) : 0 };
  }

  function nextLesson() {
    if (store.data.last) {
      const last = lessons.find((l) => l.id === store.data.last);
      if (last && !store.isDone(last.id)) return { lesson: last, resume: true };
    }
    const first = lessons.find((l) => !store.isDone(l.id));
    return first ? { lesson: first, resume: false } : null;
  }

  /** Titik kecil per tahapan: modul, materi, latihan, kuis. */
  function stepDots(lesson) {
    const done = store.isDone(lesson.id);
    return `<span class="step-dots" aria-hidden="true">${stepsOf(lesson).map((s) => `<i class="${done || stepDone(lesson, s) ? 'on' : ''}" title="${STEP_INFO[s].name}"></i>`).join('')}</span>`;
  }

  /** Membuat SheetModel dari data latihan. */
  function buildModel(data, size) {
    const width = data.reduce((m, r) => Math.max(m, r.length), 0);
    const rows = size ? size[0] : Math.max(data.length + 2, 6);
    const cols = size ? size[1] : Math.max(width + 1, 4);
    return new XL.SheetModel(rows, cols).load(data);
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
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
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

  function viewHome() {
    const next = nextLesson();
    const started = store.doneCount() > 0 || store.data.last;
    const primary = next
      ? `<a class="btn btn-lime btn-lg" href="#/pelajaran/${next.lesson.id}">${started ? 'Lanjutkan belajar' : 'Mulai belajar gratis'} ${ARROW}</a>`
      : `<a class="btn btn-lime btn-lg" href="#/lab">Buka Lab ${ARROW}</a>`;
    const resume = next && started
      ? `<p class="bh-resume"><span>${next.resume ? 'Terakhir dibuka' : 'Berikutnya'}</span> <a href="#/pelajaran/${next.lesson.id}">${pad(next.lesson.no)} · ${esc(next.lesson.title)}</a></p>`
      : (!next ? '<p class="bh-resume">Semua pelajaran sudah selesai. Lab dan Referensi tetap bisa dipakai untuk berlatih.</p>' : '');
    const daily = '<p class="bh-resume"><span>Latihan harian</span> <a href="#/latihan-harian">Satu soal acak untuk hari ini</a></p>';

    const total = lessons.length;
    const exCount = lessons.reduce((a, l) => a + l.exercises.length, 0);
    const slideCount = lessons.reduce((a, l) => a + (SLIDE_COUNT[l.id] || 0), 0);
    const quizCount = lessons.reduce((a, l) => a + l.quiz.length, 0);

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
            <p class="bh-eyebrow"><span class="bh-dot" aria-hidden="true"></span>Platform belajar Excel berbahasa Indonesia</p>
            <h1 class="bh-title" id="bh-title" tabindex="-1">Belajar Excel,<br><em>sel demi sel.</em></h1>
            <p class="bh-lede">Selaras membawamu dari sel pertama sampai XLOOKUP, dynamic array, dan PivotTable. Setiap pelajaran berjalan dalam empat langkah: modul animasi, materi, latihan rumus yang diperiksa langsung, lalu kuis.</p>
            <div class="bh-actions">
              ${primary}
              <a class="btn btn-outline-light btn-lg" href="#/kurikulum">Lihat kurikulum</a>
            </div>
            ${resume}${daily}
          </div>
          <figure class="bh-demo" aria-label="Demo rumus yang dihitung langsung">
            <div class="bh-demo-card">
              <div class="bh-demo-head"><span class="bh-demo-tag">Demo langsung</span><span class="bh-demo-label" data-demo-label></span></div>
              <div class="demo-bar"><span class="demo-name"></span><span class="demo-fx">fx</span><span class="demo-formula"><span class="typed"></span><span class="caret" aria-hidden="true"></span></span></div>
              <div class="demo-grid-wrap"></div>
              <div class="bh-demo-tabs" role="group" aria-label="Pilih contoh rumus">${HERO_DEMOS.map((d, i) => `<button type="button" data-demo="${i}" aria-pressed="false">${esc(d.tab)}</button>`).join('')}</div>
            </div>
            <figcaption>Rumus diketik lalu dihitung oleh mesin rumus Selaras, sama seperti di latihan.</figcaption>
          </figure>
        </div>
        <div class="container">
          <dl class="bh-stats">
            <div><dt>Pelajaran</dt><dd>${total}</dd></div>
            <div><dt>Slide modul</dt><dd>${slideCount}</dd></div>
            <div><dt>Latihan rumus</dt><dd>${exCount}</dd></div>
            <div><dt>Soal kuis</dt><dd>${quizCount}</dd></div>
            <div><dt>Fungsi di referensi</dt><dd>${REF.functions.length}</dd></div>
          </dl>
        </div>
      </section>

      <section class="brand-why" aria-labelledby="why-title">
        <div class="container why-inner">
          <div class="why-mark" data-reveal>
            <p class="eyebrow">Kenapa Selaras</p>
            <h2 class="why-title" id="why-title"><span class="why-sel">Sel</span> + selaras.</h2>
            <p class="why-text">Di spreadsheet, satu rumus yang benar membuat seluruh lembar ikut selaras: ubah satu angka, semua hasil menyesuaikan. Begitu juga cara belajarnya di sini. Setiap langkah kecil tersambung ke langkah berikutnya.</p>
          </div>
          <ul class="why-list">
            <li data-reveal style="--rd:0ms"><span class="why-no">01</span><h3>Kerjakan, bukan hanya menonton</h3><p>Setiap konsep langsung dicoba di spreadsheet yang berjalan di halaman. Tidak perlu memasang Excel untuk mulai.</p></li>
            <li data-reveal style="--rd:90ms"><span class="why-no">02</span><h3>Umpan balik saat itu juga</h3><p>Rumusmu diuji di semua baris. Kalau referensi lupa dikunci dengan <code>$</code>, kamu diberi tahu di sel mana hasilnya meleset.</p></li>
            <li data-reveal style="--rd:180ms"><span class="why-no">03</span><h3>Bahasa Indonesia yang lugas</h3><p>Contoh data yang dekat dengan pekerjaan sehari-hari: penjualan, nilai siswa, data karyawan.</p></li>
          </ul>
        </div>
      </section>

      <section class="brand-skills" aria-labelledby="skills-title">
        <div class="container">
          <div class="section-head" data-reveal>
            <div><p class="eyebrow">Yang akan kamu kuasai</p><h2 class="h2" id="skills-title">Dari data mentah ke jawaban</h2></div>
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

      <section class="brand-flow" aria-labelledby="flow-title">
        <div class="container">
          <div class="section-head" data-reveal>
            <div><p class="eyebrow">Alur belajar</p><h2 class="h2" id="flow-title">Empat langkah di setiap pelajaran</h2></div>
            <p>Urutannya sama di semua pelajaran, jadi kamu selalu tahu sedang di mana dan apa berikutnya. Progres tiap langkah tersimpan otomatis.</p>
          </div>
          <ol class="flow">
            <li class="flow-step" data-reveal style="--rd:0ms">
              <div class="flow-art flow-art--modul" aria-hidden="true"><span></span><span></span><span></span></div>
              <span class="flow-no">1</span><h3>Modul</h3><p>Slide animasi yang memperlihatkan rumus diketik dan dihitung. Bisa disimpan sebagai PDF.</p>
            </li>
            <li class="flow-step" data-reveal style="--rd:90ms">
              <div class="flow-art flow-art--materi" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
              <span class="flow-no">2</span><h3>Materi</h3><p>Penjelasan lengkap yang dipecah per sub-materi, dibaca satu per satu.</p>
            </li>
            <li class="flow-step" data-reveal style="--rd:180ms">
              <div class="flow-art flow-art--latihan" aria-hidden="true"><code>=SUM(</code></div>
              <span class="flow-no">3</span><h3>Latihan</h3><p>Tulis rumus di spreadsheet latihan dan periksa jawabanmu langsung.</p>
            </li>
            <li class="flow-step" data-reveal style="--rd:270ms">
              <div class="flow-art flow-art--kuis" aria-hidden="true"><span></span><span class="on"></span><span></span></div>
              <span class="flow-no">4</span><h3>Kuis</h3><p>Pertanyaan singkat untuk memastikan konsepnya melekat sebelum lanjut.</p>
            </li>
          </ol>
        </div>
      </section>

      <section class="brand-levels" aria-labelledby="levels-title">
        <div class="container">
          <div class="section-head" data-reveal>
            <div><p class="eyebrow">Kurikulum</p><h2 class="h2" id="levels-title">Tiga level, satu urutan</h2></div>
            <p>Setiap pelajaran memakai keterampilan dari pelajaran sebelumnya. Sudah terbiasa dengan dasarnya? Langsung lompat ke level yang kamu butuhkan.</p>
          </div>
          <div class="lv-cards">${lvHtml}</div>
        </div>
      </section>

      <section class="brand-tools" aria-labelledby="tools-title">
        <div class="container">
          <div class="section-head" data-reveal>
            <div><p class="eyebrow">Alat bantu</p><h2 class="h2" id="tools-title">Tempat bereksperimen dan mencari</h2></div>
          </div>
          <div class="tools">
            <article class="tool tool--lab" data-reveal>
              <div class="tool-copy">
                <h3>Lab</h3>
                <p>Lembar kerja bebas untuk mencoba rumus apa pun. Salin-tempel menggeser referensi seperti di Excel, dan isinya tersimpan otomatis.</p>
                <a class="tool-link" href="#/lab">Buka Lab ${ARROW}</a>
              </div>
              <figure class="tool-sheet">
                <div id="home-sheet"></div>
                <figcaption>Coba ubah angka Qty. Total di D6 ikut berubah.</figcaption>
              </figure>
            </article>
            <article class="tool tool--ref" data-reveal style="--rd:90ms">
              <div class="tool-copy">
                <h3>Referensi</h3>
                <p>${REF.functions.length} fungsi dengan sintaks dan contoh, plus ${REF.shortcuts.length} pintasan keyboard yang paling sering dipakai.</p>
                <a class="tool-link" href="#/referensi">Buka Referensi ${ARROW}</a>
              </div>
              <ul class="tool-fns" aria-hidden="true">${['SUMIFS', 'XLOOKUP', 'FILTER', 'IFERROR', 'TEXTJOIN', 'LET'].map((f) => `<li><code>${f}</code></li>`).join('')}</ul>
            </article>
          </div>
        </div>
      </section>

      <section class="brand-cta" aria-labelledby="cta-title">
        <div class="container cta-inner" data-reveal>
          <h2 id="cta-title">Satu sel dulu.<br><em>Sisanya menyusul.</em></h2>
          <div class="cta-side">
            <p>Level Pemula bisa langsung dicoba gratis, bahkan tanpa akun. Level Menengah dan Mahir terbuka dengan paket <a href="#/harga">30 Hari atau Akses Penuh</a>.</p>
            ${next ? `<a class="btn btn-lime btn-lg" href="#/pelajaran/${next.lesson.id}">${started ? 'Lanjutkan belajar' : 'Mulai pelajaran 01'} ${ARROW}</a>` : `<a class="btn btn-lime btn-lg" href="#/lab">Buka Lab ${ARROW}</a>`}
          </div>
        </div>
      </section>`;

    startHeroDemo(main.querySelector('.bh-demo'));
    XL.mountFigures(main);

    const model = new XL.SheetModel(7, 4).load([
      [{ v: 'Produk', s: 'h' }, { v: 'Harga', s: 'h' }, { v: 'Qty', s: 'h' }, { v: 'Total', s: 'h' }],
      ['Kopi Arabika', { v: 85000, f: '#,##0' }, 12, { v: '=B2*C2', f: '#,##0' }],
      ['Teh Melati', { v: 45000, f: '#,##0' }, 20, { v: '=B3*C3', f: '#,##0' }],
      ['Cokelat', { v: 60000, f: '#,##0' }, 15, { v: '=B4*C4', f: '#,##0' }],
      ['Gula Aren', { v: 30000, f: '#,##0' }, 9, { v: '=B5*C5', f: '#,##0' }],
      [null, null, { v: 'Total', s: 'h' }, { v: '=SUM(D2:D5)', f: '#,##0' }],
    ]);
    new XL.SheetView(document.getElementById('home-sheet'), model, {
      colWidths: [104, 78, 46, 92],
      label: 'Contoh spreadsheet',
      initial: { r: 1, c: 2 },
    });
    observeReveal(main);
    return 'Belajar Excel, sel demi sel';
  }

  /* ------------------------------------------------------------------ */
  /* Halaman: Kurikulum                                                  */
  /* ------------------------------------------------------------------ */

  /** Kondisi pencarian Kurikulum, bertahan selama sesi. */
  const currState = { q: '', filter: 'all' };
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

  /* Sampul kartu pelajaran: potongan lembar kerja dari latihan pertama (sel jawaban disorot, rumusnya
     tampil di bilah rumus). Pelajaran tanpa latihan rumus memakai motif yang mewakili fiturnya. */
  const COVER_MOTIF = {
    'urut-filter': ['filter', 'A1', 'Data › Urutkan & Filter'],
    'data-besar': ['freeze', 'B2', 'Tampilan › Bekukan Panel'],
    'excel-table': ['table', 'A1', 'Sisipkan › Tabel'],
    grafik: ['chart', 'B2', 'Sisipkan › Grafik'],
    pivottable: ['pivot', 'A3', 'Sisipkan › PivotTable'],
    'power-query': ['query', 'A1', 'Data › Dapatkan Data'],
  };
  const colName = (i) => String.fromCharCode(65 + i);
  function coverCell(c) {
    const o = c && typeof c === 'object' ? c : { v: c };
    let v = o.v;
    if (v == null || v === '') return { t: '', h: o.s === 'h' };
    if (typeof v === 'number') {
      if (o.f && /d/.test(o.f) && /y/.test(o.f)) {
        const d = new Date(Date.UTC(1899, 11, 30) + v * 864e5);
        v = `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}`;
      } else if (o.f && o.f.includes('%')) v = `${Math.round(v * 100)}%`;
      else v = Math.abs(v) >= 1000 ? Math.round(v).toLocaleString('id-ID') : String(+v.toFixed(2)).replace('.', ',');
    }
    return { t: String(v), h: o.s === 'h', n: typeof o.v === 'number' };
  }
  function coverTable(rows, ncol, cellAt) {
    const head = `<tr><th></th>${Array.from({ length: ncol }, (_, c) => `<th>${colName(c)}</th>`).join('')}</tr>`;
    const body = rows.map((r, ri) => `<tr><th>${ri + 1}</th>${Array.from({ length: ncol }, (_, c) => cellAt(r, ri, c)).join('')}</tr>`).join('');
    return `<table class="lc-t"><thead>${head}</thead><tbody>${body}</tbody></table>`;
  }
  const SKEL = [72, 48, 60, 36, 84, 52, 66, 40, 58, 76, 44, 62, 70, 38, 54, 80];
  function coverMotif(kind) {
    if (kind === 'chart') return `<div class="lcm-chart">${[38, 62, 48, 80, 56, 92].map((h) => `<i style="--h:${h}%"></i>`).join('')}</div>`;
    if (kind === 'query') return '<div class="lcm-query"><span>Sumber</span><i></i><span>Rapikan</span><i></i><span>Muat</span></div>';
    const rows = [0, 1, 2, 3];
    return coverTable(rows, 4, (r, ri, c) => {
      if (ri === 0) return `<td class="is-h"><i style="--w:${SKEL[c + 4]}%"></i>${kind === 'filter' ? '<b class="lcm-dd"></b>' : ''}</td>`;
      const w = kind === 'filter' && c === 1 ? 92 - ri * 18 : SKEL[(ri * 4 + c) % SKEL.length];
      return `<td${kind === 'pivot' && ri === 3 ? ' class="is-total"' : ''}><i style="--w:${w}%"></i></td>`;
    });
  }
  function lessonCover(l) {
    const ex = l.exercises.find((e) => e.solution && Array.isArray(e.data) && e.data.length);
    if (!ex) {
      const [kind, ref, fx] = COVER_MOTIF[l.id] || ['table', 'A1', l.title];
      return `<div class="lc-sheet lc-sheet--${kind}"><div class="lc-fx"><span class="lc-ref">${ref}</span><span class="lc-fx-i">fx</span><code>${esc(fx)}</code></div>${coverMotif(kind)}</div>`;
    }
    const m = /^([A-Z])(\d+)$/.exec(ex.answer || '');
    const ac = m ? m[1].charCodeAt(0) - 65 : -1;
    const ar = m ? +m[2] - 1 : -1;
    const rows = ex.data.slice(0, 4);
    const ncol = Math.min(4, Math.max(...rows.map((r) => r.length)));
    const table = coverTable(rows, ncol, (r, ri, c) => {
      const cell = coverCell(r[c]);
      const cls = [cell.h ? 'is-h' : '', cell.n ? 'is-n' : '', ri === ar && c === ac ? 'is-sel' : ''].filter(Boolean).join(' ');
      return `<td${cls ? ` class="${cls}"` : ''}>${esc(cell.t)}</td>`;
    });
    return `<div class="lc-sheet"><div class="lc-fx"><span class="lc-ref">${esc(ex.answer || 'A1')}</span><span class="lc-fx-i">fx</span><code>${esc(ex.solution)}</code></div>${table}</div>`;
  }

  function viewCurriculum() {
    const body = levels.map((lv, k) => {
      const p = levelProgress(lv.id);
      const open = !Auth || Auth.canAccessLevel(lv.id);
      const free = FREE_LEVELS.includes(lv.id);
      const items = byLevel(lv.id).map((l) => {
        const done = store.isDone(l.id);
        const current = store.data.last === l.id && !done;
        const steps = stepsOf(l);
        const started = !done && (current || steps.some((s) => stepDone(l, s)));
        const meta = [`${l.minutes} mnt`];
        if (l.exercises.length) meta.push(`${l.exercises.length} latihan`);
        if (l.quiz.length) meta.push(`${l.quiz.length} kuis`);
        const fns = lessonFns(l).slice(0, 2);
        const status = !open ? `<span class="lc-status is-locked">${LOCK}Terkunci</span>`
          : done ? `<span class="lc-status is-done">${CHECK}Selesai</span>`
          : started ? `<span class="lc-status is-going">${stepDots(l)}Lanjut</span>`
          : `<span class="lc-status">Mulai${ARROW}</span>`;
        const srState = !open ? ' (terkunci)' : done ? ' (selesai)' : started ? ' (sedang dipelajari)' : '';
        return `<li class="lc-item${done ? ' is-done' : ''}${current ? ' is-current' : ''}${open ? '' : ' is-locked-lesson'}" data-search="${esc(searchText(l))}" data-done="${done ? 1 : 0}" data-note="${notes.has(l.id) ? 1 : 0}">
          <a class="lc" href="#/pelajaran/${l.id}">
            <div class="lc-cover" aria-hidden="true">
              <span class="lc-no">${pad(l.no)}</span>
              <span class="lc-badge ${free ? 'is-free' : 'is-pro'}">${open ? '' : LOCK}${free ? 'Gratis' : 'Pro'}</span>
              ${lessonCover(l)}
            </div>
            <div class="lc-body">
              <h3 class="lc-title">${esc(l.title)}<span class="visually-hidden">${srState}</span></h3>
              <p class="lc-sum">${esc(l.summary)}</p>
              ${fns.length ? `<p class="lc-tags">${fns.map((f) => `<span class="lc-tag">${f}</span>`).join('')}</p>` : ''}
              <div class="lc-foot"><span class="lc-meta">${meta.join(' · ')}</span>${status}</div>
            </div>
          </a>
        </li>`;
      }).join('');
      return `<section class="curr-level" id="lv-${lv.id}" aria-labelledby="cl-${lv.id}" data-reveal>
        <div class="cl-head">
          <div class="cl-intro">
            <p class="cl-top"><span class="lv-num">Level ${lv.num}</span><span class="cl-count">${p.total} pelajaran</span></p>
            <h2 id="cl-${lv.id}">${esc(lv.name)}</h2>
            <p class="cl-desc">${esc(lv.desc)}</p>
          </div>
          <div class="cl-progress">
            <p class="progress-text"><span><strong>${p.done}</strong> dari ${p.total} selesai</span><span>${p.pct}%</span></p>
            <div class="meter" role="progressbar" aria-label="Progres level ${esc(lv.name)}" aria-valuemin="0" aria-valuemax="${p.total}" aria-valuenow="${p.done}"><span style="width:${p.pct}%"></span></div>
          </div>
          ${open ? '' : `<p class="lv-lock-note">${LOCK}<span>Terbuka dengan paket 30 Hari atau Akses Penuh. <a href="#/harga">Lihat harga</a></span></p>`}
        </div>
        <ol class="lc-grid">${items}</ol>
      </section>`;
    }).join('');

    // Peta level: ringkasan progres tiap level sekaligus pintasan ke bagiannya.
    const map = levels.map((lv) => {
      const p = levelProgress(lv.id);
      const open = !Auth || Auth.canAccessLevel(lv.id);
      return `<li><button type="button" class="cm-item" data-jump="${lv.id}">
        <span class="cm-head"><span class="cm-lv">Level ${lv.num}</span>${open ? '' : `<span class="cm-lock" title="Butuh paket berbayar">${LOCK}<span class="visually-hidden">terkunci</span></span>`}</span>
        <span class="cm-name">${esc(lv.name)}</span>
        <span class="cm-meter" aria-hidden="true"><span style="width:${p.pct}%"></span></span>
        <span class="cm-stat">${p.done}/${p.total} selesai</span>
      </button></li>`;
    }).join('');

    // Ajakan utama: lanjutkan pelajaran terakhir, atau mulai pelajaran pertama yang belum selesai.
    const nx = nextLesson();
    const nxOpen = nx && (!Auth || Auth.canAccessLevel(nx.lesson.level));
    const resume = nx && nxOpen
      ? `<a class="btn btn-primary" href="#/pelajaran/${nx.lesson.id}">${nx.resume ? 'Lanjutkan' : 'Mulai'}: ${pad(nx.lesson.no)} ${esc(nx.lesson.title)} ${ARROW}</a>`
      : '';

    main.innerHTML = `
      <header class="page-hero curr-hero">
        <div class="container">
          <p class="eyebrow">Kurikulum</p>
          <h1 class="display" tabindex="-1">${lessons.length} pelajaran, dari sel pertama <em>sampai dashboard.</em></h1>
          <p class="lede">Tiap pelajaran punya empat langkah berurutan: <strong>Modul</strong>, <strong>Materi</strong>, <strong>Latihan</strong>, lalu <strong>Kuis</strong>. Kotak kecil di tiap kartu menandai langkah yang sudah kamu selesaikan.</p>
          <div class="curr-actions">
            ${resume}
            <a class="btn btn-ghost" href="#/latihan-harian">Latihan harian</a>
          </div>
          <nav class="curr-map" aria-label="Lompat ke level"><ol>${map}</ol></nav>
        </div>
      </header>
      <div class="container curr">
        <div class="curr-tools">
          <label class="visually-hidden" for="curr-q">Cari pelajaran</label>
          <input class="search" id="curr-q" type="search" autocomplete="off" spellcheck="false" placeholder="Cari topik atau fungsi, mis. VLOOKUP">
          <div class="ref-cats" role="group" aria-label="Tampilkan">
            ${[['all', 'Semua'], ['todo', 'Belum selesai'], ['done', 'Selesai'], ['note', 'Ada catatan']].map(([k, n]) => `<button type="button" class="ref-cat" data-filter="${k}" aria-pressed="${currState.filter === k}">${n}</button>`).join('')}
          </div>
          <span class="ref-count" aria-live="polite"></span>
        </div>
        ${body}<p class="curr-empty" hidden>Tidak ada pelajaran yang cocok. Coba kata lain, misalnya nama fungsi seperti <code>SUMIF</code>.</p>
      </div>`;
    observeReveal(main);

    const q = main.querySelector('#curr-q');
    const count = main.querySelector('.curr-tools .ref-count');
    const empty = main.querySelector('.curr-empty');
    const items = [...main.querySelectorAll('.lc-item')];
    const sections = [...main.querySelectorAll('.curr-level')];
    q.value = currState.q;
    function applyFilter() {
      const words = norm(currState.q).split(/\s+/).filter(Boolean);
      let shown = 0;
      for (const li of items) {
        const f = currState.filter;
        const okState = f === 'all' || (f === 'done' && li.dataset.done === '1') || (f === 'todo' && li.dataset.done === '0') || (f === 'note' && li.dataset.note === '1');
        const ok = okState && words.every((w) => li.dataset.search.includes(w));
        li.hidden = !ok;
        if (ok) shown++;
      }
      for (const sec of sections) sec.hidden = !sec.querySelector('.lc-item:not([hidden])');
      empty.hidden = shown > 0;
      const filtered = currState.filter !== 'all' || words.length;
      count.textContent = filtered ? `${shown} dari ${items.length} pelajaran` : `${items.length} pelajaran`;
      main.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === currState.filter)));
    }
    q.addEventListener('input', () => { currState.q = q.value; applyFilter(); });
    main.querySelector('.curr-tools .ref-cats').addEventListener('click', (e) => {
      const b = e.target.closest('[data-filter]');
      if (!b) return;
      currState.filter = b.dataset.filter;
      applyFilter();
    });
    main.querySelector('.curr-map').addEventListener('click', (e) => {
      const b = e.target.closest('[data-jump]');
      if (!b) return;
      // Kalau filter sedang menyembunyikan level itu, kembalikan ke "Semua" dulu.
      const sec = main.querySelector(`#lv-${b.dataset.jump}`);
      if (sec.hidden) { currState.q = ''; q.value = ''; currState.filter = 'all'; applyFilter(); }
      sec.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
      const h = sec.querySelector('h2');
      h.setAttribute('tabindex', '-1');
      h.focus({ preventScroll: true });
    });
    applyFilter();
    return 'Kurikulum';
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

  /** Markup satu soal latihan. Dipakai di halaman pelajaran dan Latihan Harian. */
  function exerciseHTML(ex, i, total, nextHtml, opts = {}) {
    const id = opts.idPrefix || 'ex';
    const tabbed = total > 1 && !opts.single;
    return `
          <article class="exercise" id="${id}-${i}" data-ex="${i}" ${tabbed ? `role="tabpanel" aria-labelledby="${id}t-${i}"` : `aria-labelledby="${id}-${i}-t"`}${opts.visible ? '' : ' hidden'}>
            <div class="ex-head"><span class="ex-no">${opts.label || `Soal ${i + 1}/${total}`}</span><h3 class="ex-title" id="${id}-${i}-t">${esc(ex.title)}</h3><span class="ex-badge">${CHECK} Benar</span></div>
            <p class="ex-prompt">${ex.prompt}</p>
            <div class="ex-sheet"></div>
            <div class="ex-bar">
              <p class="ex-where">Jawaban di <span class="mono">${ex.fill ? `${ex.answer}:${ex.fill}` : ex.answer}</span></p>
              <div class="ex-actions">
                ${ex.fill ? `<button class="btn btn-ghost" type="button" data-act="filldown">Salin rumus sampai ${ex.fill}</button>` : ''}
                <button class="btn btn-primary" type="button" data-act="check" aria-describedby="${id}-${i}-fb">Periksa</button>
              </div>
            </div>
            <div class="ex-tools">
              <button class="btn btn-quiet btn-sm" type="button" data-act="hint">Petunjuk</button>
              <button class="btn btn-quiet btn-sm" type="button" data-act="solution">Lihat jawaban</button>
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
    if (Auth && !Auth.canAccessLevel(lesson.level)) return acct.lockedLesson(lesson, lv);
    store.setLast(lesson.id);
    const prev = lessons[lesson.index - 1];
    const next = lessons[lesson.index + 1];
    const steps = stepsOf(lesson);
    const slides = (global.SLIDES && global.SLIDES[lesson.id]) || [];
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

    const modulPanel = steps.includes('modul') ? `
      <section class="panel" data-panel="modul" aria-labelledby="ph-modul" hidden>
        ${panelHead('modul', `Gambaran besar dalam ${slides.length} slide. Pindah slide dengan tombol panah, keyboard, atau geser di layar sentuh.`,
          '<button class="btn btn-ghost btn-sm" type="button" data-print><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v7.5M4.8 7L8 10.2 11.2 7M3 12.5h10"/></svg>Simpan PDF</button>')}
        <div class="deck-host"></div>
        <div class="panel-nav"><p class="panel-note">Sudah sampai slide terakhir? Lanjutkan ke materi lengkap.</p>${goNext('modul')}</div>
      </section>` : '';

    const materiPanel = `
      <section class="panel" data-panel="materi" aria-labelledby="ph-materi" hidden>
        ${panelHead('materi', `${subs.length} sub-materi. Baca berurutan; contoh interaktif di dalamnya bisa langsung dicoba.`)}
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
              <button class="btn btn-primary" type="button" data-sub-next>Berikutnya ${ARROW}</button>
              <a class="btn btn-primary" data-sub-done href="${nextStepOf('materi') ? `${base}/${nextStepOf('materi')}` : base}" hidden>${nextStepOf('materi') ? `Lanjut ke ${STEP_INFO[nextStepOf('materi')].name}` : 'Selesai'} ${ARROW}</a>
            </div>
          </div>
        </div>
      </section>`;

    const latihanPanel = steps.includes('latihan') ? `
      <section class="panel" data-panel="latihan" aria-labelledby="ph-latihan" hidden>
        ${panelHead('latihan', `${lesson.exercises.length} soal. Kerjakan langsung di lembar seperti di Excel, lalu tekan Periksa.`, '<span class="panel-count" data-ex-count></span>')}
        <ol class="how" aria-label="Cara mengerjakan">
          <li><span>1</span>Klik sel yang disorot kuning, lalu ketik rumusnya. Bisa juga lewat bilah <b>fx</b>.</li>
          <li><span>2</span>Sel data dikunci. Sel kosong lain boleh kamu pakai untuk mencoba-coba.</li>
          <li><span>3</span>Tekan Periksa. Kalau rumus perlu disalin ke bawah, cukup isi sel pertama.</li>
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
              <nav class="crumbs" aria-label="Lokasi"><a href="#/kurikulum">Kurikulum</a><span aria-hidden="true">/</span><span>Level ${lv.num} · ${esc(lv.name)}</span></nav>
              <p class="lh-no">Pelajaran ${pad(lesson.no)}<span> / ${lessons.length}</span></p>
              <h1 tabindex="-1">${esc(lesson.title)}</h1>
              <p class="lh-summary">${esc(lesson.summary)}</p>
              <ul class="lh-facts">
                <li>${lesson.minutes} menit</li>
                ${slides.length ? `<li>${slides.length} slide</li>` : ''}
                <li>${subs.length} sub-materi</li>
                ${lesson.exercises.length ? `<li>${lesson.exercises.length} latihan</li>` : ''}
                ${lesson.quiz.length ? `<li>${lesson.quiz.length} kuis</li>` : ''}
              </ul>
            </div>
            <section class="lh-goals" aria-labelledby="goals-t">
              <h2 id="goals-t">Setelah pelajaran ini kamu bisa</h2>
              <ul>${lesson.goals.map((g) => `<li>${CHECK}<span>${esc(g)}</span></li>`).join('')}</ul>
            </section>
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
          ${modulPanel}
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
      if (s === 'modul') return stepDone(lesson, s) ? 'Selesai' : `${slides.length} slide`;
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
      if (allDone && !store.isDone(lesson.id) && !autoBlocked) {
        store.setDone(lesson.id, true);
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
      completeEl.hidden = current !== steps[steps.length - 1];
      completeEl.classList.toggle('is-done', done);
      const nextLink = next ? `<a class="btn btn-primary" href="#/pelajaran/${next.id}">Lanjut ke pelajaran ${pad(next.no)} ${ARROW}</a>` : `<a class="btn btn-primary" href="#/lab">Coba di Lab ${ARROW}</a>`;
      if (done) {
        completeEl.innerHTML = `<div class="complete-mark" aria-hidden="true">${CHECK}</div>
          <div class="complete-copy"><h2>Pelajaran ${pad(lesson.no)} selesai</h2><p>${allDone ? 'Semua langkah sudah kamu tuntaskan.' : 'Kamu menandainya selesai secara manual.'} ${next ? `Berikutnya: <strong>${esc(next.title)}</strong>.` : 'Ini pelajaran terakhir. Lanjutkan bereksperimen di Lab.'}</p></div>
          <div class="complete-actions"><button class="btn btn-quiet btn-sm" type="button" data-undone>Batalkan tanda selesai</button>${nextLink}</div>`;
      } else {
        const left = steps.filter((s) => !stepDone(lesson, s)).map((s) => STEP_INFO[s].name);
        completeEl.innerHTML = `<div class="complete-copy"><h2>Hampir selesai</h2><p>Pelajaran ditandai selesai otomatis setelah semua langkah tuntas${left.length ? `. Belum tuntas: ${left.join(', ')}` : ''}. Kamu juga bisa menandainya sendiri.</p></div>
          <div class="complete-actions"><button class="btn btn-ghost" type="button" data-done>Tandai selesai</button></div>`;
      }
    }

    completeEl.addEventListener('click', (e) => {
      if (e.target.closest('[data-done]')) { store.setDone(lesson.id, true); autoBlocked = false; }
      else if (e.target.closest('[data-undone]')) { store.setDone(lesson.id, false); autoBlocked = true; }
      else return;
      updateNavProgress();
      refreshSwitcher();
      refresh();
      const btn = completeEl.querySelector('button');
      if (btn) btn.focus();
    });

    /* ----- Langkah 1: Modul ----- */

    let deck = null;
    function initModul() {
      const meta = { no: pad(lesson.no), level: lv.name, title: lesson.title };
      deck = new XL.SlideDeck(panels.modul.querySelector('.deck-host'), slides, meta, {
        finishLabel: 'Lanjut ke Materi',
        onLast() { if (store.setStepFlag(lesson.id, 'modul')) refresh(); },
        onFinish() { location.hash = `${base}/materi`; },
      });
      onLeave(() => deck.destroy());
      panels.modul.querySelector('[data-print]').addEventListener('click', () => XL.printDeck(slides, meta));
    }

    /* ----- Langkah 2: Materi ----- */

    let subIndex = 0;
    const seen = new Set();
    function initMateri() {
      const host = panels.materi.querySelector('.reader-subs');
      subs.forEach((s, i) => {
        const sec = document.createElement('section');
        sec.className = 'sub';
        sec.dataset.subPanel = i;
        sec.hidden = true;
        sec.setAttribute('aria-labelledby', `sub-${i}-t`);
        sec.innerHTML = `<p class="sub-kicker">Sub-materi ${i + 1} dari ${subs.length}</p><h3 class="sub-title" id="sub-${i}-t" tabindex="-1">${esc(s.title)}</h3><div class="prose"></div>`;
        const prose = sec.querySelector('.prose');
        s.nodes.forEach((n) => prose.appendChild(n));
        const words = (prose.textContent.match(/\S+/g) || []).length;
        sec.querySelector('.sub-kicker').insertAdjacentHTML('beforeend', `<span class="sub-time"> · ±${Math.max(1, Math.round(words / 180))} menit baca</span>`);
        host.appendChild(sec);
      });
      XL.mountWidgets(host);
      XL.mountFigures(host);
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
      showSub(0, false);
    }

    function showSub(i, focus) {
      if (i < 0 || i >= subs.length) return;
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

    /* ----- Langkah 3: Latihan ----- */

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

    /* ----- Langkah 4: Kuis ----- */

    function initKuis() {
      panels.kuis.querySelectorAll('[data-q]').forEach((el, i) => setupQuiz(lesson, i, el, refresh));
    }

    const INIT = { modul: initModul, materi: initMateri, latihan: initLatihan, kuis: initKuis };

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
      else if (s === 'modul' && deck) deck.go(deck.i, true);
      if (s !== 'modul' && deck) deck.clearTimers();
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

  function setupExercise(lesson, ex, index, el, onProgress) {
    const xpKey = `ex:${lesson.id}:${index}`;
    const target = rangeCells(ex.answer, ex.fill);
    const fmt = ex.answerFormat;
    const baseModel = () => buildModel(ex.data, ex.size);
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
    const fillCells = (m, formula) => {
      for (const { r, c } of target.cells) {
        const src = XL.shiftFormula(formula, r - target.a.r, c - target.a.c);
        m.setCell(r, c, src, fmt || undefined);
      }
      return m.recalc();
    };

    const fb = el.querySelector('.feedback');
    let solved = !!store.solved(lesson.id, index);

    const view = new XL.SheetView(el.querySelector('.ex-sheet'), model, {
      editable: true,
      isLocked,
      colWidths: ex.widths || [],
      layoutKey: `ex:${lesson.id}:${index}`,
      label: `Spreadsheet latihan ${lesson.no}.${index + 1}`,
      highlight: { r1: target.a.r, c1: target.a.c, r2: target.b.r, c2: target.b.c },
      initial: { r: target.a.r, c: target.a.c },
      onChange() {
        // Begitu lembar diubah setelah benar, tanda "benar" dilepas sampai diperiksa lagi.
        if (el.classList.contains('is-solved')) { el.classList.remove('is-solved'); setFeedback(null, ''); }
      },
    });

    const setFeedback = (kind, html) => {
      fb.className = 'feedback' + (kind ? ' feedback--' + kind : '');
      fb.innerHTML = html;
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
          if (braw !== craw) changes.push({ r, c, raw: braw, f: b ? b.f : null, s: b ? b.s : null });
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

      const expected = fillCells(baseModel(), ex.solution);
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
        Points.award(xpKey).then(refreshCosts);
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

    el.querySelector('.ex-bar').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      if (btn.dataset.act === 'check') check();
      if (btn.dataset.act === 'filldown') {
        const first = rawAt(target.a.r, target.a.c);
        if (!first) { setFeedback('info', `Isi dulu rumus di <code>${ex.answer}</code>, lalu tekan tombol ini lagi.`); return; }
        copyToRange(first);
        setFeedback('info', `Rumus di <code>${ex.answer}</code> disalin sampai <code>${ex.fill}</code>. Klik salah satu sel untuk melihat rumusnya bergeser.`);
      }
    });
    el.querySelector('.ex-tools').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const act = btn.dataset.act;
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

    /* Petunjuk dan kunci jawaban dibuka dengan XP. */
    const hintBtn = el.querySelector('[data-act="hint"]');
    const solBtn = el.querySelector('[data-act="solution"]');
    function refreshCosts() {
      for (const [btn, kind] of [[hintBtn, 'hint'], [solBtn, 'solution']]) {
        let tag = btn.querySelector('.xp-cost');
        if (!tag) { tag = document.createElement('span'); tag.className = 'xp-cost'; btn.appendChild(tag); }
        const open = Points.unlocked(xpKey, kind);
        const cost = Points.cost(xpKey, kind);
        tag.classList.toggle('is-free', open || cost === 0);
        tag.textContent = open ? 'terbuka' : cost === 0 ? 'gratis' : `${cost} XP`;
      }
    }
    const reveal = (kind) => {
      if (kind === 'hint') { setFeedback('info', `<strong>Petunjuk:</strong> ${esc(ex.hint)}`); return; }
      setFeedback('info', `<div class="solution">Salah satu jawaban yang benar untuk <code>${ex.answer}</code>:<br><code>${esc(ex.solution)}</code></div><p>Coba ketik sendiri di lembar, lalu tekan Periksa. Rumus lain yang hasilnya sama juga diterima.</p>`);
    };
    function askUnlock(kind) {
      const cost = Points.cost(xpKey, kind);
      if (Points.unlocked(xpKey, kind) || cost === 0) { reveal(kind); return; }
      const bal = Points.balance();
      const what = kind === 'hint' ? 'petunjuk' : 'kunci jawaban';
      if (bal < cost) {
        setFeedback('bad', `Saldo kamu ${bal} XP, sedangkan ${what} butuh ${cost} XP. Kumpulkan XP dari latihan lain (+${Points.RULES.exercise}) atau kuis (+${Points.RULES.quiz} per soal).`);
        return;
      }
      const extra = kind === 'solution' ? ` Setelah kunci dibuka, latihan ini hanya memberi ${Points.RULES.afterSolution} XP saat kamu menjawab benar.` : '';
      setFeedback('info', `<div class="xp-confirm"><p>Buka ${what} dengan <strong>${cost} XP</strong>? Saldo kamu ${bal} XP.${extra}</p><div class="btns"><button class="btn btn-primary btn-sm" type="button" data-act="unlock" data-kind="${kind}">Pakai ${cost} XP</button><button class="btn btn-ghost btn-sm" type="button" data-act="unlock-cancel">Batal</button></div></div>`);
      fb.querySelector('[data-act="unlock"]').focus();
    }
    fb.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      if (btn.dataset.act === 'unlock-cancel') { setFeedback(null, ''); return; }
      if (btn.dataset.act !== 'unlock') return;
      btn.disabled = true;
      const kind = btn.dataset.kind;
      try {
        const r = await Points.spend(xpKey, kind);
        if (!r.ok) { setFeedback('bad', `XP belum cukup. Kurang ${r.need} XP lagi.`); return; }
        reveal(kind);
      } catch (err) {
        setFeedback('bad', esc(err.message || 'Gagal membuka. Coba lagi.'));
      }
      refreshCosts();
    });
    onLeave(Points.on(refreshCosts));
    refreshCosts();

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
      if (choice === q.answer) { burst(input.closest('.quiz-opt').querySelector('.quiz-key')); Points.award(`q:${lesson.id}:${i}`); }
      onProgress();
    });
    show(store.quizAns(lesson.id, i), false);
  }

  /* ------------------------------------------------------------------ */
  /* Halaman: Lab                                                        */
  /* ------------------------------------------------------------------ */

  function sampleData() {
    const rows = global.CURRICULUM.datasets.SALES_ROWS;
    const H = (v) => ({ v, s: 'h' });
    return [
      [H('Tanggal'), H('Kota'), H('Produk'), H('Unit'), H('Penjualan')],
      ...rows.map((r) => [{ v: r[0], f: XL.DATE_FMT }, r[1], r[2], r[3], { v: r[4], f: '#,##0' }]),
      [],
      [null, null, H('Total'), '=SUM(D2:D11)', { v: '=SUM(E2:E11)', f: '#,##0' }],
    ];
  }

  /** Ukuran Lab mengikuti isi: selalu ada ruang kosong untuk kolom bantu di kanan dan bawah data. */
  const LAB_MAX_ROWS = 1200;
  const LAB_MAX_COLS = 40;
  function labSize(list) {
    let maxR = -1;
    let maxC = -1;
    (Array.isArray(list) ? list : []).forEach((item) => {
      const m = Array.isArray(item) && /^(\d+):(\d+)$/.exec(item[0]);
      if (!m) return;
      maxR = Math.max(maxR, Number(m[1]));
      maxC = Math.max(maxC, Number(m[2]));
    });
    return {
      rows: Math.min(LAB_MAX_ROWS, Math.max(40, maxR + 21)),
      cols: Math.min(LAB_MAX_COLS, Math.max(16, maxC + 11)),
    };
  }

  /* ------------------------------------------------------------------ */
  /* Halaman: Latihan harian                                             */
  /* ------------------------------------------------------------------ */

  const DAILY_KEY = 'xlbelajar:daily';
  /** Semua soal latihan dari level yang terbuka untuk pengguna saat ini. */
  function dailyPool() {
    const out = [];
    for (const l of lessons) {
      if (Auth && !Auth.canAccessLevel(l.level)) continue;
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
        <header class="page-head">
          <p class="eyebrow">Latihan harian</p>
          <h1 class="display" tabindex="-1">Satu soal, <em>setiap hari.</em></h1>
          <p class="lede">Soal diambil dari pelajaran yang terbuka untukmu dan diutamakan yang belum pernah kamu jawab benar. Soalnya tetap sama sampai besok, kecuali kamu memilih soal lain.</p>
        </header>
        <div class="daily-meta">
          <p class="daily-from"><span>Dari pelajaran</span> <a href="#/pelajaran/${lesson.id}/materi">${pad(lesson.no)} · ${esc(lesson.title)}</a> <span class="daily-lv">Level ${lv.num} · ${esc(lv.name)}</span></p>
          <p class="daily-stat" aria-live="polite"></p>
          <button class="btn btn-ghost btn-sm" type="button" data-daily-new>Soal lain</button>
        </div>
        <h2 class="visually-hidden">Soal hari ini</h2>
        ${exerciseHTML(ex, i, 1, `<a class="btn btn-ghost btn-sm" href="#/pelajaran/${lesson.id}/latihan">Latihan lain di pelajaran ini ${ARROW}</a>`, { idPrefix: 'dx', single: true, visible: true, label: `Soal ${i + 1} dari pelajaran ${pad(lesson.no)}` })}
        ${lockedLevels.length ? `<p class="daily-note">${LOCK}<span>Soal dari level ${lockedLevels.map((L) => esc(L.name)).join(' dan ')} ikut muncul setelah level itu terbuka. <a href="#/harga">Lihat paket</a></span></p>` : ''}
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

  function viewLab(notice) {
    main.innerHTML = `
      <div class="container">
        <header class="lab-head">
          <div>
            <p class="eyebrow">Lab</p>
            <h1 class="display" tabindex="-1">Lembar kerja bebas</h1>
            <p>Uji rumus apa pun yang dibahas di pelajaran. Isi lembar tersimpan otomatis di peramban ini.</p>
          </div>
          <div class="lab-actions">
            <label class="visually-hidden" for="lab-data">Data awal</label>
            <select class="select" id="lab-data">
              <option value="">Ganti isi lembar…</option>
              <option value="sales">Data penjualan contoh</option>
              <option value="empty">Lembar kosong</option>
            </select>
            <button class="btn btn-ghost btn-sm" type="button" id="lab-import">Impor CSV</button>
            <button class="btn btn-ghost btn-sm" type="button" id="lab-export">Ekspor CSV</button>
            <input type="file" id="lab-file" accept=".csv,text/csv" hidden>
          </div>
        </header>
        <p class="lab-ds" id="lab-ds" hidden></p>
        <div class="lab-sheet" id="lab-sheet"></div>
        <p class="feedback" id="lab-msg" role="status" aria-live="polite"></p>
        <div class="lab-help">
          <section aria-labelledby="lh1"><h2 id="lh1">Pintasan di Lab</h2><ul>
            <li><span>Edit sel</span><span><kbd>F2</kbd> atau klik dua kali</span></li>
            <li><span>Simpan, turun / kanan</span><span><kbd>Enter</kbd> · <kbd>Tab</kbd></span></li>
            <li><span>Simpan, tetap di sel</span><span><kbd>Ctrl</kbd>+<kbd>Enter</kbd></span></li>
            <li><span>Salin rumus ke bawah / samping</span><span>Seret kotak hijau di pojok sel</span></li>
            <li><span>Salin, tempel</span><span><kbd>Ctrl</kbd>+<kbd>C</kbd> · <kbd>Ctrl</kbd>+<kbd>V</kbd></span></li>
            <li><span>Batal, ulangi</span><span><kbd>Ctrl</kbd>+<kbd>Z</kbd> · <kbd>Ctrl</kbd>+<kbd>Y</kbd></span></li>
            <li><span>Lompat ke ujung data</span><span><kbd>Ctrl</kbd>+panah</span></li>
          </ul></section>
          <section aria-labelledby="lh2"><h2 id="lh2">Tips</h2>
            <p>Saat mengetik rumus, klik sel lain untuk menyisipkan alamatnya, atau tahan <kbd>Shift</kbd> sambil klik untuk membuat range. Rumus yang disalin dengan <kbd>Ctrl</kbd>+<kbd>C</kbd> lalu ditempel akan menggeser referensinya seperti di Excel. Data dari Excel juga bisa ditempel langsung. Pemisah argumen boleh koma atau titik koma, dan desimal ditulis dengan titik.</p>
          </section>
          <section aria-labelledby="lh3"><h2 id="lh3">Fungsi yang didukung</h2>
            <div class="fn-cloud">${Object.keys(XL.FUNCTIONS).sort().map((n) => `<code>${n}</code>`).join('')}</div>
          </section>
        </div>
      </div>`;

    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(LAB_KEY) || 'null'); } catch (e) { saved = null; }
    const { rows: ROWS, cols: COLS } = labSize(saved);
    const model = new XL.SheetModel(ROWS, COLS);
    if (Array.isArray(saved) && saved.length) model.restore(saved);
    else model.load(sampleData());

    /* Penanda dataset yang sedang dimuat, supaya soalnya mudah dibuka lagi. */
    const dsNote = document.getElementById('lab-ds');
    const showDsNote = () => {
      let id = '';
      try { id = localStorage.getItem(LAB_DS_KEY) || ''; } catch (e) { id = ''; }
      const ds = global.DATASETS ? global.DATASETS.byId(id) : null;
      dsNote.hidden = !ds;
      if (ds) dsNote.innerHTML = `Berisi dataset <strong>${esc(ds.title)}</strong>. <a href="#/dataset/${ds.id}">Lihat soal latihannya</a>`;
    };
    const clearDsNote = () => { try { localStorage.removeItem(LAB_DS_KEY); } catch (e) { /* abaikan */ } showDsNote(); };
    showDsNote();
    // Lab berisi dataset tersimpan: tampilkan namanya begitu data dataset termuat.
    if (!global.DATASETS && (() => { try { return localStorage.getItem(LAB_DS_KEY); } catch (e) { return null; } })()) {
      const wait = lazyData(['datasets']);
      if (wait) wait.then(() => { if (dsNote.isConnected) showDsNote(); }).catch(() => {});
    }

    const msg = document.getElementById('lab-msg');
    let msgTimer = null;
    const say = (text) => {
      msg.className = 'feedback feedback--info';
      msg.textContent = text;
      clearTimeout(msgTimer);
      msgTimer = setTimeout(() => { msg.className = 'feedback'; msg.textContent = ''; }, 4000);
    };
    let saveTimer = null;
    const view = new XL.SheetView(document.getElementById('lab-sheet'), model, {
      colWidths: [96, 96, 96, 72, 104],
      layoutKey: 'lab',
      label: 'Lembar kerja Lab',
      onChange(m) {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => {
          try { localStorage.setItem(LAB_KEY, JSON.stringify(m.snapshot())); } catch (e) { /* abaikan */ }
        }, 300);
      },
    });

    const sel = document.getElementById('lab-data');
    sel.addEventListener('change', async () => {
      const v = sel.value;
      sel.value = '';
      if (!v) return;
      const ok = await global.Dialog.confirm(v === 'empty'
        ? { tone: 'danger', icon: 'trash', title: 'Kosongkan seluruh lembar?', message: 'Semua isi lembar saat ini akan hilang.', confirmText: 'Kosongkan' }
        : { tone: 'warn', title: 'Pakai data penjualan contoh?', message: 'Isi lembar saat ini akan diganti dan tidak bisa dikembalikan.', confirmText: 'Ganti isi' });
      if (!ok) return;
      const changes = [];
      for (const k of model.cells.keys()) {
        const [r, c] = k.split(':').map(Number);
        changes.push({ r, c, raw: '', f: null, s: null });
      }
      if (v === 'sales') {
        sampleData().forEach((row, r) => row.forEach((cell, c) => {
          if (cell === null || cell === undefined) return;
          if (typeof cell === 'object') changes.push({ r, c, raw: cell.v, f: cell.f || null, s: cell.s || null });
          else changes.push({ r, c, raw: cell, f: null, s: null });
        }));
      }
      view.apply(changes);
      view.select(0, 0);
      clearDsNote();
      say(v === 'empty' ? 'Lembar dikosongkan. Tekan Ctrl+Z di lembar untuk membatalkan.' : 'Data contoh dimuat. Tekan Ctrl+Z di lembar untuk membatalkan.');
    });

    /* ---- CSV: ekspor nilai yang tampil, impor isi mentah ---- */
    const COL_NAMES = (c) => String.fromCharCode(65 + c);
    const csvCell = (t) => {
      let v = String(t);
      // Cegah formula injection saat berkas dibuka di Excel/Sheets: teks yang diawali
      // = + - @ atau tab diberi tanda petik agar dibaca sebagai teks.
      if (/^[=+\-@\t\r]/.test(v) && !/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?%?$/.test(v)) v = "'" + v;
      return /[",\n\r;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
    };
    document.getElementById('lab-export').addEventListener('click', () => {
      let maxR = -1;
      let maxC = -1;
      for (const k of model.cells.keys()) {
        const [r, c] = k.split(':').map(Number);
        maxR = Math.max(maxR, r);
        maxC = Math.max(maxC, c);
      }
      if (maxR < 0) { say('Lembar masih kosong, belum ada yang bisa diekspor.'); return; }
      const lines = [];
      for (let r = 0; r <= maxR; r++) {
        const row = [];
        for (let c = 0; c <= maxC; c++) {
          // Angka diekspor mentah (tanpa pemisah ribuan) agar terbaca di Excel berbahasa apa pun;
          // tanggal, persen, teks, dan error memakai teks yang tampil.
          const val = model.values.get(`${r}:${c}`);
          const fmt = model.formatOf(r, c);
          const plain = val && typeof val.v === 'number' && !(fmt && (XL.isDateCode(fmt) || fmt.includes('%')));
          row.push(csvCell(plain ? String(val.v) : model.displayText(r, c)));
        }
        lines.push(row.join(','));
      }
      const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `selaras-lab-${Gamify.dayKey()}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      say(`CSV berisi ${maxR + 1} baris × ${maxC + 1} kolom (A–${COL_NAMES(maxC)}) diunduh. Yang diekspor adalah nilai hasil rumus.`);
    });

    /** Parser CSV sederhana (RFC 4180): tanda kutip ganda, koma/titik koma, baris baru di dalam kutip. */
    function parseCSV(text) {
      const firstLine = text.split(/\r?\n/, 1)[0];
      const sep = (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ';' : ',';
      const rows = [];
      let row = [];
      let cell = '';
      let q = false;
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (q) {
          if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
          else if (ch === '"') q = false;
          else cell += ch;
        } else if (ch === '"' && cell === '') q = true;
        else if (ch === sep) { row.push(cell); cell = ''; }
        else if (ch === '\n' || ch === '\r') {
          if (ch === '\r' && text[i + 1] === '\n') i++;
          row.push(cell); rows.push(row); row = []; cell = '';
        } else cell += ch;
      }
      if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
      return rows;
    }

    const fileInput = document.getElementById('lab-file');
    document.getElementById('lab-import').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      const file = fileInput.files && fileInput.files[0];
      fileInput.value = '';
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) { say('Berkas terlalu besar. Batas impor 2 MB.'); return; }
      if (!/\.csv$/i.test(file.name) && file.type && !/csv|text\/plain/.test(file.type)) { say('Pilih berkas berformat .csv.'); return; }
      file.text().then(async (raw) => {
        const text = raw.replace(/^\uFEFF/, '');
        const rows = parseCSV(text);
        if (!rows.length) { say('Berkas CSV kosong.'); return; }
        if (!(await global.Dialog.confirm({ tone: 'warn', title: 'Impor berkas CSV?', message: 'Isi lembar saat ini akan diganti dengan isi berkas ini.', detail: file.name, confirmText: 'Impor' }))) return;
        const cells = [];
        let cut = false;
        rows.forEach((row, r) => row.forEach((val, c) => {
          if (r >= LAB_MAX_ROWS - 20 || c >= LAB_MAX_COLS - 10) { cut = true; return; }
          const v = String(val).slice(0, 2000).replace(/^'(?=[=+\-@])/, '');
          if (v === '') return;
          const parsed = XL.interpretInput(v);
          cells.push({ r, c, raw: parsed.raw, f: parsed.f || null, s: r === 0 ? 'h' : null });
        }));
        const cutNote = cut ? `, tetapi hanya ${LAB_MAX_ROWS - 20} baris × ${LAB_MAX_COLS - 10} kolom pertama yang dimuat` : '';
        const need = labSize(cells.map((x) => [`${x.r}:${x.c}`]));
        if (need.rows > ROWS || need.cols > COLS) {
          // Data lebih besar dari lembar sekarang: simpan lalu bangun ulang lembar dengan ukuran baru.
          try {
            localStorage.setItem(LAB_KEY, JSON.stringify(cells.map((x) => [`${x.r}:${x.c}`, x.raw, x.f, x.s])));
            localStorage.removeItem(LAB_DS_KEY);
          } catch (e) { say('Data terlalu besar untuk disimpan di peramban ini.'); return; }
          viewLab(`CSV dimuat: ${rows.length} baris${cutNote}.`);
          return;
        }
        const changes = [];
        for (const k of model.cells.keys()) {
          const [r, c] = k.split(':').map(Number);
          changes.push({ r, c, raw: '', f: null, s: null });
        }
        view.apply(changes.concat(cells));
        view.select(0, 0);
        clearDsNote();
        say(`CSV dimuat${cutNote}. Tekan Ctrl+Z untuk membatalkan.`);
      }).catch(() => say('Berkas tidak bisa dibaca.'));
    });
    if (notice) say(notice);
    return 'Lab';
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

  /** Isi lembar dataset: baris judul + seluruh baris data, dengan format yang sama seperti di Lab. */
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

  function viewDatasets() {
    const list = global.DATASETS.list;
    const total = list.reduce((s, d) => s + d.tasks.length, 0);
    main.innerHTML = `
      <div class="container">
        <header class="page-head">
          <p class="eyebrow">Dataset</p>
          <h1 class="display" tabindex="-1">Data untuk latihan mandiri</h1>
          <p class="lede">${list.length} dataset dari bidang yang berbeda, masing-masing ${Math.min(...list.map((d) => d.rows.length))}–${Math.max(...list.map((d) => d.rows.length))} baris seperti data kerja sungguhan, dengan total ${total} soal dari Pemula sampai Mahir. Buka di Lab untuk langsung mengerjakan di sini, atau unduh CSV-nya untuk dikerjakan di Excel.</p>
        </header>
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
          <li class="ds-card">
            <div class="ds-card-top"><span class="ds-field">${esc(d.field)}</span><span class="ds-level ds-level--${d.level.toLowerCase()}">${esc(d.level)}</span></div>
            <h2><a href="#/dataset/${d.id}">${esc(d.title)}</a></h2>
            <p class="ds-sum">${esc(d.summary)}</p>
            <ul class="ds-fns" aria-label="Fungsi yang dilatih">${fns.slice(0, 4).map((n) => `<li>${n}</li>`).join('')}${fns.length > 4 ? `<li class="more">+${fns.length - 4}</li>` : ''}</ul>
            <p class="ds-meta">${d.rows.length} baris · ${d.columns.length} kolom · ${d.tasks.length} soal</p>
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
            <p class="eyebrow">${esc(d.field)}</p>
            <h1 class="display" tabindex="-1">${esc(d.title)}</h1>
            <p class="lede">${esc(d.context)}</p>
          </div>
          <div class="ds-actions">
            <button type="button" class="btn btn-primary" id="ds-lab">Buka di Lab</button>
            <button type="button" class="btn btn-ghost" id="ds-csv">Unduh CSV</button>
            <p class="ds-meta">${d.rows.length} baris · ${d.columns.length} kolom (A–${colLetter(d.columns.length - 1)}) · ${d.tasks.length} soal</p>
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
              <li>Tekan <strong>Buka di Lab</strong>, atau unduh CSV lalu buka di Excel.</li>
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
          <p class="ds-note">${blankNote} Untuk melihat semua baris sekaligus, buka di Lab atau unduh CSV.</p>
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

    document.getElementById('ds-lab').addEventListener('click', async () => {
      let saved = null;
      try { saved = JSON.parse(localStorage.getItem(LAB_KEY) || 'null'); } catch (e) { saved = null; }
      const hasWork = Array.isArray(saved) && saved.length;
      if (hasWork && !(await global.Dialog.confirm({ tone: 'warn', title: 'Ganti isi Lab?', message: 'Pekerjaanmu di Lab saat ini akan diganti dengan dataset berikut.', detail: d.title, confirmText: 'Buka di Lab' }))) return;
      try {
        localStorage.setItem(LAB_KEY, JSON.stringify(model.snapshot()));
        localStorage.setItem(LAB_DS_KEY, d.id);
      } catch (e) {
        say('Lab tidak bisa diisi karena penyimpanan peramban penuh atau diblokir. Coba unduh CSV-nya.', 'bad');
        return;
      }
      location.hash = '#/lab';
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

  const refState = { tab: 'fungsi', q: '', cat: { fungsi: 'Matematika', pintasan: 'Semua' } };

  function viewReference() {
    main.innerHTML = `
      <div class="container">
        <header class="page-head">
          <p class="eyebrow">Referensi</p>
          <h1 class="display" tabindex="-1">Kamus fungsi dan pintasan</h1>
          <p class="lede">${REF.functions.length} fungsi yang paling sering dipakai, dengan sintaks dan contoh. Pilih kategori atau cari langsung. Semua contoh fungsi bisa dicoba di Lab, dan untuk latihan dengan data sungguhan, buka <a href="#/dataset">Dataset</a>.</p>
        </header>
        <div class="ref-tools">
          <div class="ref-bar">
            <div class="tabs" role="tablist" aria-label="Jenis referensi">
              <button type="button" role="tab" id="tab-fungsi" aria-controls="ref-panel" data-tab="fungsi">Fungsi</button>
              <button type="button" role="tab" id="tab-pintasan" aria-controls="ref-panel" data-tab="pintasan">Pintasan keyboard</button>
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
      search.placeholder = refState.tab === 'fungsi' ? 'Cari fungsi, mis. lookup atau tanggal' : 'Cari pintasan, mis. filter';

      if (refState.tab === 'fungsi') {
        const list = REF.functions.filter((f) => !q || norm(`${f.name} ${f.cat} ${f.desc} ${f.syntax}`).includes(q));
        const counts = {};
        list.forEach((f) => { counts[f.cat] = (counts[f.cat] || 0) + 1; });
        const cur = renderCats(REF.categories, counts, list.length);
        const shown = cur === 'Semua' ? list : list.filter((f) => f.cat === cur);
        count.textContent = `${shown.length} fungsi`;
        if (!shown.length) { panel.innerHTML = `<p class="ref-empty">Tidak ada fungsi yang cocok dengan “${esc(refState.q)}”.</p>`; return; }
        panel.innerHTML = REF.categories.map((cat) => {
          const items = shown.filter((f) => f.cat === cat);
          if (!items.length) return '';
          return `<section class="ref-group" aria-label="${esc(cat)}"><h2>${esc(cat)} <span>${items.length}</span></h2>${items.map((f) => `
            <div class="ref-item">
              <div class="ref-name">${f.name}<p class="syn">${esc(f.syntax)}</p></div>
              <p class="ref-desc">${esc(f.desc)}</p>
              <div class="ref-ex"><code>${esc(f.example)}</code><p>${esc(f.result)}</p></div>
            </div>`).join('')}</section>`;
        }).join('');
      } else {
        const groups = REF.shortcuts.map((g) => ({ group: g.group, items: g.items.filter((k) => !q || norm(`${k.action} ${g.group} ${k.keys.flat().join(' ')}`).includes(q)) }));
        const counts = {};
        let total = 0;
        groups.forEach((g) => { counts[g.group] = g.items.length; total += g.items.length; });
        const cur = renderCats(REF.shortcuts.map((g) => g.group), counts, total);
        const shown = groups.filter((g) => g.items.length && (cur === 'Semua' || g.group === cur));
        const n = shown.reduce((a, g) => a + g.items.length, 0);
        count.textContent = `${n} pintasan`;
        const html = shown.map((g) => `<section class="ref-group" aria-label="${esc(g.group)}"><h2>${esc(g.group)} <span>${g.items.length}</span></h2><div class="kbd-list">${g.items.map((k) => `
            <div class="kbd-row"><div class="kbd-keys">${k.keys.map((combo) => combo.map((key) => `<kbd>${esc(key)}</kbd>`).join('+')).join('<span>atau</span>')}</div>
            <div>${esc(k.action)}${k.note ? `<br><span class="muted">${esc(k.note)}</span>` : ''}</div></div>`).join('')}</div></section>`).join('');
        panel.innerHTML = n ? html + '<p class="muted" style="margin-top:var(--s5);font-size:var(--fs-sm)">Pintasan di atas untuk Excel di Windows. Di Mac, umumnya Ctrl diganti Cmd.</p>' : `<p class="ref-empty">Tidak ada pintasan yang cocok dengan “${esc(refState.q)}”.</p>`;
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
      if (tools.getBoundingClientRect().top <= parseFloat(getComputedStyle(tools).top) + 1) global.scrollTo({ top: main.querySelector('.page-head').offsetHeight, behavior: 'auto' });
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
    return 'Referensi';
  }

  /* ------------------------------------------------------------------ */
  /* Halaman: 404                                                        */
  /* ------------------------------------------------------------------ */

  /* ------------------------------------------------------------------ */
  /* Halaman: Peringkat                                                  */
  /* ------------------------------------------------------------------ */

  function viewLeaderboard() {
    const R = Points.RULES;
    const user = Auth.user();
    const lvRows = Gamify.LEVELS.map((L) => `<li class="${myLevel().n === L.n ? 'is-me' : ''}"><span class="lv-chip lv-${L.n}">${L.n}</span><span>${esc(L.name)}</span><b>${L.min.toLocaleString('id-ID')} XP</b></li>`).join('');
    main.innerHTML = `
      <div class="container">
        <header class="page-head">
          <p class="eyebrow">Peringkat & pencapaian</p>
          <h1 class="display" tabindex="-1">Naik level, sel demi sel</h1>
          <p class="lede">Setiap latihan dan kuis memberi XP. Total XP menentukan level (1 sampai ${Gamify.MAX_LEVEL}), sedangkan saldo XP bisa dipakai membuka petunjuk. Membuka petunjuk tidak menurunkan level.</p>
        </header>
        <div class="gm-top">
          <div class="gm-col">
            ${levelCardHTML()}
            <section class="gm-card" aria-labelledby="lv-ladder-h">
              <h2 id="lv-ladder-h" class="gm-card-h">Tangga level</h2>
              <ol class="lv-ladder">${lvRows}</ol>
            </section>
          </div>
          ${streakCardHTML(true)}
        </div>
        <div class="lb-wrap">
          <section aria-labelledby="lb-h">
            <h2 class="sec-h" id="lb-h">Papan peringkat</h2>
            <div id="lb-body" aria-live="polite"><p class="lb-empty">Memuat peringkat…</p></div>
            <h2 class="sec-h" id="ach-h" style="margin-top:var(--s7)">Pencapaian</h2>
            <div aria-labelledby="ach-h">${achievementsHTML()}</div>
          </section>
          <aside class="lb-side">
            <div class="lb-card">
              <h2>Saldo XP</h2>
              <p class="lb-balance"><span id="lb-bal">${Points.balance()}</span><small>XP</small></p>
              <p class="muted" id="lb-note" style="margin:var(--s2) 0 0;font-size:var(--fs-sm)"></p>
            </div>
            <div class="lb-card">
              <h2>Cara mendapat dan memakai XP</h2>
              <ul class="lb-rules">
                <li><span>Latihan dijawab benar</span><b>+${R.exercise} XP</b></li>
                <li><span>Soal kuis dijawab benar</span><b>+${R.quiz} XP</b></li>
                <li><span>Bonus akun baru</span><b>+${R.welcome} XP</b></li>
                <li><span>Buka petunjuk</span><b class="minus">−${R.hint} XP</b></li>
                <li><span>Buka kunci jawaban</span><b class="minus">−${R.solution} XP</b></li>
                <li><span>Benar setelah membuka kunci</span><b>+${R.afterSolution} XP</b></li>
              </ul>
              <p class="muted" style="margin:var(--s3) 0 0;font-size:var(--fs-xs)">Tiap latihan dan soal hanya memberi XP sekali. Latihan yang sudah selesai bisa dilihat petunjuk dan kuncinya tanpa biaya.</p>
            </div>
          </aside>
        </div>
      </div>`;

    const body = document.getElementById('lb-body');
    const note = document.getElementById('lb-note');
    const bal = document.getElementById('lb-bal');
    onLeave(Points.on(() => { bal.textContent = Points.balance(); }));

    if (!user || Auth.isLocalMode()) {
      note.textContent = user ? 'Mode pratinjau lokal: XP hanya tersimpan di peramban ini.' : 'Saldo tamu tersimpan di peramban ini. Masuk agar XP ikut ke akun dan tampil di peringkat.';
      body.innerHTML = `<div class="lb-empty"><p style="margin:0 0 var(--s4)">Papan peringkat hanya untuk pengguna yang sudah masuk.</p>${Auth.isLocalMode() ? '' : '<a class="btn btn-primary" href="#/masuk">Masuk</a> <a class="btn btn-ghost" href="#/daftar">Daftar gratis</a>'}</div>`;
      return 'Peringkat';
    }
    note.textContent = 'Nama di peringkat ditampilkan singkat, misalnya "Rina S.".';

    let alive = true;
    onLeave(() => { alive = false; });
    Points.leaderboard(20).then((rows) => {
      if (!alive) return;
      if (!rows || !rows.length) { body.innerHTML = '<p class="lb-empty">Belum ada yang mengumpulkan XP. Jadilah yang pertama.</p>'; return; }
      body.innerHTML = `<table class="lb-table">
        <thead><tr><th scope="col" style="width:64px">#</th><th scope="col">Nama</th><th scope="col">Level</th><th scope="col" class="num">Total XP</th></tr></thead>
        <tbody>${rows.map((r) => {
          const xp = Number(r.earned != null ? r.earned : r.points) || 0;
          const L = Gamify.levelFor(xp);
          return `<tr class="${r.is_me ? 'is-me' : ''}"><td><span class="lb-rank ${r.rank <= 3 ? 'r' + r.rank : ''}">${Number(r.rank)}</span></td><td>${esc(r.name)}${r.is_me ? ' <span class="muted">(kamu)</span>' : ''}</td><td><span class="lv-chip lv-${L.n}" title="${esc(L.name)}">${L.n}</span><span class="lb-lvname">${esc(L.name)}</span></td><td class="num">${xp.toLocaleString('id-ID')}</td></tr>`;
        }).join('')}</tbody>
      </table>`;
    }).catch((e) => {
      if (!alive) return;
      body.innerHTML = `<p class="lb-empty">Peringkat belum bisa dimuat. ${esc(e.message || '')}</p>`;
    });
    return 'Peringkat';
  }

  /* ------------------------------------------------------------------ */
  /* Halaman: Kebijakan privasi & ketentuan                              */
  /* ------------------------------------------------------------------ */

  function viewLegal(kind) {
    const updated = '4 Desember 2026';
    const privacy = `
      <h2>Data yang kami simpan</h2>
      <ul>
        <li><strong>Akun:</strong> nama dan alamat email yang kamu isi saat mendaftar. Kata sandi dikelola layanan autentikasi Supabase dalam bentuk hash, tidak pernah kami simpan atau lihat dalam bentuk asli.</li>
        <li><strong>Progres belajar:</strong> pelajaran yang selesai, jawaban latihan yang benar, jawaban kuis, dan tanggal hari belajar (untuk check-in harian).</li>
        <li><strong>XP:</strong> catatan XP yang didapat, petunjuk dan kunci jawaban yang dibuka.</li>
        <li><strong>Paket:</strong> paket aktif dan riwayat pesanan (nomor pesanan, paket, nominal tagihan, dan status). Pembayaran QRIS terjadi di aplikasi bank atau e-wallet kamu; kami tidak pernah menerima data kartu, rekening, atau PIN.</li>
      </ul>
      <h2>Yang disimpan di perangkatmu</h2>
      <p>Tanpa akun, progres, XP, isi Lab, ukuran kolom, tema, dan pengaturan animasi disimpan di <em>localStorage</em> peramban ini saja. Kami tidak memakai cookie iklan, pelacak pihak ketiga, atau analitik.</p>
      <h2>Bagaimana data dilindungi</h2>
      <ul>
        <li>Koneksi ke server memakai HTTPS.</li>
        <li>Database memakai Row Level Security: setiap akun hanya bisa membaca dan mengubah datanya sendiri.</li>
        <li>Paket dan XP hanya bisa diubah lewat fungsi server yang memeriksa aturannya, bukan langsung dari peramban.</li>
        <li>Papan peringkat hanya menampilkan nama depan dan inisial nama belakang.</li>
      </ul>
      <h2>Hak kamu</h2>
      <p>Dari halaman <a href="#/akun">Akun</a> kamu bisa mengubah nama, mengunduh seluruh datamu dalam format JSON, dan menghapus akun beserta semua datanya secara permanen.</p>
      <h2>Layanan pihak ketiga</h2>
      <p>Selaras memakai Supabase untuk akun dan database. Bila kamu memilih <strong>Masuk dengan Google</strong>, Google membagikan nama, alamat email, dan tautan foto profil akun Google-mu ke layanan autentikasi Supabase; kata sandi Google tidak pernah kami terima. Pembayaran memakai QRIS yang diproses oleh bank atau e-wallet yang kamu pakai untuk memindai; admin Selaras hanya melihat email akun, nomor pesanan, dan nominal untuk mencocokkan pembayaran. Huruf dan pustaka situs di-host sendiri, jadi tidak ada permintaan ke Google Fonts atau CDN lain.</p>`;
    const terms = `
      <h2>Penggunaan</h2>
      <p>Materi Selaras untuk belajar pribadi. Jangan menyalin materi untuk dijual kembali, mencoba membobol akun lain, atau mengganggu layanan (misalnya mengirim permintaan otomatis dalam jumlah besar).</p>
      <h2>Akun</h2>
      <p>Kamu bertanggung jawab menjaga kata sandi. Akun yang dipakai untuk menyalahgunakan layanan dapat dinonaktifkan.</p>
      <h2>Paket berbayar</h2>
      ${CFG.payments === 'qris'
        ? '<p>Pembayaran memakai QRIS dengan nominal unik per tagihan. Paket aktif setelah admin mencocokkan pembayaranmu, biasanya dalam 1×24 jam. Tagihan yang belum dibayar kedaluwarsa setelah 24 jam. Paket 30 Hari berlaku 30 hari sejak dikonfirmasi; membelinya lagi saat masih aktif menambah 30 hari setelah tanggal berakhir yang berjalan. Akses Penuh dibayar sekali dan berlaku tanpa batas waktu selama layanan Selaras beroperasi. Tidak ada tagihan otomatis. Pembayaran yang tidak bisa dicocokkan atau salah nominal dapat dikembalikan setelah kamu menghubungi kami.</p>'
        : '<p>Pembayaran saat ini masih mode uji: tidak ada uang yang ditarik. Ketentuan pembayaran sungguhan akan diumumkan sebelum diberlakukan.</p>'}
      <h2>XP dan peringkat</h2>
      <p>XP dan level adalah fitur motivasi, tidak bernilai uang, dan bisa disesuaikan bila ditemukan kecurangan.</p>
      <h2>Merek dagang</h2>
      <p>Microsoft Excel adalah merek dagang Microsoft. Selaras tidak berafiliasi dengan Microsoft.</p>`;
    const isPriv = kind === 'privasi';
    main.innerHTML = `
      <div class="container legal">
        <header class="page-head">
          <p class="eyebrow">${isPriv ? 'Privasi' : 'Ketentuan'}</p>
          <h1 class="display" tabindex="-1">${isPriv ? 'Kebijakan privasi' : 'Ketentuan layanan'}</h1>
          <p class="lede">Diperbarui ${updated}. Ditulis singkat dan sesuai dengan apa yang benar-benar disimpan aplikasi ini.</p>
        </header>
        <article class="prose legal-body">${isPriv ? privacy : terms}</article>
      </div>`;
    return isPriv ? 'Kebijakan privasi' : 'Ketentuan layanan';
  }

  function viewNotFound() {
    main.innerHTML = `
      <div class="container notfound">
        <p class="eyebrow">#REF!</p>
        <h1 class="display" tabindex="-1">Halaman ini tidak ditemukan</h1>
        <p>Alamatnya mungkin salah ketik, atau pelajarannya sudah dipindahkan.</p>
        <p><a class="btn btn-primary" href="#/kurikulum">Ke kurikulum</a></p>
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
  function route() {
    // Buang query di dalam hash (mis. "?order_id=" yang ditambahkan gateway pembayaran).
    const hash = location.hash.replace(/^#/, '').replace(/\?.*$/, '') || '/';
    if (hash === 'main') return; // tautan "Langsung ke konten"
    const parts = hash.split('/').filter(Boolean);
    const seq = ++routeSeq;

    // Halaman pelajaran dan dataset butuh data yang dimuat terpisah: tunggu dulu.
    const need = parts[0] === 'pelajaran' ? ['slides'] : parts[0] === 'dataset' ? ['datasets'] : [];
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
    if (!parts.length) { title = viewHome(); navKey = 'home'; }
    else if (parts[0] === 'kurikulum' && parts.length === 1) { title = viewCurriculum(); navKey = 'kurikulum'; }
    else if (parts[0] === 'pelajaran' && (parts.length === 2 || parts.length === 3)) {
      title = viewLesson(decodeURIComponent(parts[1]), parts[2]);
      navKey = lessonPage ? 'kurikulum' : '';
      if (lessonPage) markStudyDay();
      if (lessonPage && STEP_INFO[parts[2]]) title = `${STEP_INFO[parts[2]].name} · ${title}`;
    }
    else if (parts[0] === 'lab' && parts.length === 1) { title = viewLab(); navKey = 'lab'; markStudyDay(); }
    else if (parts[0] === 'latihan-harian' && parts.length === 1) { title = viewDaily(); navKey = 'kurikulum'; markStudyDay(); }
    else if (parts[0] === 'referensi' && parts.length === 1) { title = viewReference(); navKey = 'referensi'; }
    else if (parts[0] === 'dataset' && parts.length === 1) { title = viewDatasets(); navKey = 'dataset'; }
    else if (parts[0] === 'dataset' && parts.length === 2) { title = viewDataset(decodeURIComponent(parts[1])); navKey = 'dataset'; }
    else if (parts[0] === 'peringkat' && parts.length === 1) { title = viewLeaderboard(); navKey = 'peringkat'; }
    else if (parts[0] === 'harga' && parts.length === 1) { title = acct.pricing(); navKey = 'harga'; }
    else if (parts[0] === 'masuk' && parts.length === 1) { title = acct.signIn(); navKey = 'masuk'; }
    else if (parts[0] === 'daftar' && parts.length === 1) { title = acct.signUp(); navKey = 'masuk'; }
    else if (parts[0] === 'lupa-sandi' && parts.length === 1) title = acct.forgot();
    else if (parts[0] === 'sandi-baru' && parts.length === 1) title = acct.newPassword();
    else if (parts[0] === 'akun' && parts.length === 1) { title = acct.account(); navKey = 'akun'; }
    else if ((parts[0] === 'privasi' || parts[0] === 'ketentuan') && parts.length === 1) title = viewLegal(parts[0]);
    else if (parts[0] === 'langganan' && parts.length === 2) title = acct.checkout(parts[1]) || viewNotFound();
    else if (parts[0] === 'pembayaran' && parts.length === 2) title = acct.payment(decodeURIComponent(parts[1]));
    else title = viewNotFound();

    document.title = navKey === 'home' ? `${SITE} — ${title}` : `${title} · ${SITE}`;
    document.body.dataset.page = navKey || 'other';
    acct.renderNav();
    nav.querySelectorAll('[data-nav]').forEach((a) => {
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
  const AUTO_REVEAL = '.ref-group, .plan, .quiz-q, .lb-card, .lb-side > *, .acct-card, .compare, .faq, .lab-help > *, .lesson-hero, .reader-main > section, .lv-card, .curr-level, .tool, .auth-card, .co-step';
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
  if (motionBtn) {
    syncMotionBtn();
    motionBtn.addEventListener('click', () => {
      const next = reduceMotion() ? 'full' : 'reduce';
      document.documentElement.dataset.motion = next;
      try { localStorage.setItem('xlbelajar:motion', next); } catch (e) { /* abaikan */ }
      syncMotionBtn();
    });
  }

  /** Transisi masuk halaman dan garis progres tipis di atas saat berpindah rute. */
  const routeBar = document.createElement('div');
  routeBar.className = 'route-bar';
  routeBar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(routeBar);
  function playPageEnter(withBar) {
    if (reduceMotion()) return;
    main.classList.remove('page-enter');
    void main.offsetWidth;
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
      if (document.body.dataset.page !== 'home') route();
    } else {
      location.hash = '#/';
    }
  }));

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
    root.classList.add('theme-anim');
    root.dataset.theme = t;
    if (save) { try { localStorage.setItem('xlbelajar:theme', t); } catch (e) { /* abaikan */ } }
    syncTheme();
    clearTimeout(setTheme._t);
    setTheme._t = setTimeout(() => root.classList.remove('theme-anim'), 450);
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

  const acct = global.SelarasAccount.create({
    main, esc, store, lessons, levels,
    gm: {
      levelCard: levelCardHTML,
      streakCard: streakCardHTML,
      achievementCount: () => Gamify.ACHIEVEMENTS.length,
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
    showFlash();
    // Muat data slide dan dataset di latar belakang saat peramban senggang, supaya
    // halaman pelajaran terbuka seketika dan tetap tersedia saat offline.
    const idle = global.requestIdleCallback || ((fn) => setTimeout(fn, 1500));
    const prefetch = () => idle(() => { const w = lazyData(['slides', 'datasets']); if (w) w.catch(() => {}); });
    if (document.readyState === 'complete') prefetch();
    else global.addEventListener('load', prefetch, { once: true });
    let lastSig = JSON.stringify([u && u.id, Auth.plan(), u && u.name]);
    Auth.on(async () => {
      const cur = Auth.user();
      const sig = JSON.stringify([cur && cur.id, Auth.plan(), cur && cur.name]);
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

  // Service worker untuk akses offline (hanya di HTTPS atau localhost).
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) {
    global.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})(window);
