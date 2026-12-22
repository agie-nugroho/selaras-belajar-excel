/*
 * Level, check-in harian, dan pencapaian Selaras.
 *
 * Semua fungsi di sini murni (tanpa DOM) supaya mudah diuji. Datanya berasal dari
 * progres belajar dan XP, jadi ikut tersinkron ke akun bersama progres.
 *
 * Level dihitung dari total XP yang pernah didapat (bukan saldo), sehingga membuka
 * petunjuk tidak membuat level turun. Ada 100 level; ambang XP-nya ada di LEVELS di bawah.
 */
(function (global) {
  'use strict';

  // 100 level dalam 10 tingkat; tiap tingkat 10 level (mis. "Ahli Logika III").
  // Ambang XP: (n-1)² + 25(n-1), dibulatkan ke 5. Level 100 = 12.275 XP, kira-kira 90% XP semua materi
  // (Excel, tantangan, latihan per fungsi, SQL, Supply Chain ±13.500 XP).
  const TIER_NAMES = ['Sel Kosong', 'Pengetik Data', 'Perumus Muda', 'Penjinak Referensi', 'Analis Fungsi',
    'Ahli Logika', 'Pemburu Lookup', 'Arsitek Array', 'Master Spreadsheet', 'Selaras Pro'];
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  const xpMin = (n) => Math.round(((n - 1) ** 2 + 25 * (n - 1)) / 5) * 5;
  const LEVELS = Array.from({ length: 100 }, (_, i) => {
    const n = i + 1, tier = Math.floor(i / 10) + 1;
    return { n, tier, name: `${TIER_NAMES[tier - 1]} ${ROMAN[i % 10]}`, min: xpMin(n) };
  });
  /** Satu baris per tingkat, untuk tangga level di profil dan komunitas. */
  const TIERS = TIER_NAMES.map((name, i) => ({ tier: i + 1, name, from: i * 10 + 1, to: i * 10 + 10, min: xpMin(i * 10 + 1) }));
  const MAX_LEVEL = LEVELS[LEVELS.length - 1].n;

  /** Level untuk total XP tertentu, lengkap dengan kemajuan ke level berikutnya. */
  function levelFor(xp) {
    const total = Math.max(0, Number(xp) || 0);
    let cur = LEVELS[0];
    for (const lv of LEVELS) if (total >= lv.min) cur = lv;
    const next = LEVELS.find((lv) => lv.n === cur.n + 1) || null;
    const span = next ? next.min - cur.min : 1;
    const into = next ? total - cur.min : span;
    return {
      n: cur.n, tier: cur.tier, name: cur.name, min: cur.min, xp: total,
      next, isMax: !next,
      toNext: next ? next.min - total : 0,
      pct: next ? Math.max(0, Math.min(100, Math.round((into / span) * 100))) : 100,
    };
  }

  /* ---------- Hari belajar ---------- */

  const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
  const two = (n) => String(n).padStart(2, '0');
  /** Kunci tanggal menurut zona waktu perangkat, misalnya "2026-12-04". */
  function dayKey(d) {
    const x = d ? new Date(d) : new Date();
    return `${x.getFullYear()}-${two(x.getMonth() + 1)}-${two(x.getDate())}`;
  }
  function addDays(key, n) {
    const [y, m, d] = key.split('-').map(Number);
    return dayKey(new Date(y, m - 1, d + n));
  }

  /** Membersihkan daftar hari dari data tersimpan: hanya tanggal valid, maksimal 400 hari terakhir. */
  function cleanDays(days) {
    if (!days || typeof days !== 'object' || Array.isArray(days)) return {};
    const keys = Object.keys(days).filter((k) => DAY_RE.test(k) && days[k]).sort().slice(-400);
    const out = {};
    keys.forEach((k) => { out[k] = 1; });
    return out;
  }

  /** Statistik beruntun. Hari ini belum belajar tidak memutus streak sampai hari berganti. */
  function streakInfo(days, today) {
    const t = today || dayKey();
    const has = (k) => !!(days && days[k]);
    let start = has(t) ? t : addDays(t, -1);
    let current = 0;
    while (has(start)) { current++; start = addDays(start, -1); }
    let best = 0;
    let run = 0;
    let prev = null;
    Object.keys(days || {}).sort().forEach((k) => {
      run = prev && addDays(prev, 1) === k ? run + 1 : 1;
      best = Math.max(best, run);
      prev = k;
    });
    return { current, best: Math.max(best, current), total: Object.keys(days || {}).length, today: has(t) };
  }

  /* ---------- Pencapaian ---------- */

  // icon: trophy | flame | spark | star | shield | book
  const ACHIEVEMENTS = [
    { id: 'first-lesson', prod: 'excel', icon: 'spark', title: 'Langkah pertama', desc: 'Selesaikan pelajaran Excel pertamamu.', goal: 1, metric: 'lessons' },
    { id: 'lulus-pemula', prod: 'excel', icon: 'shield', title: 'Lulus Pemula', desc: 'Selesaikan semua pelajaran level Pemula.', metric: 'level:pemula' },
    { id: 'lulus-menengah', prod: 'excel', icon: 'shield', title: 'Lulus Menengah', desc: 'Selesaikan semua pelajaran level Menengah.', metric: 'level:menengah' },
    { id: 'lulus-mahir', prod: 'excel', icon: 'shield', title: 'Lulus Mahir', desc: 'Selesaikan semua pelajaran level Mahir.', metric: 'level:mahir' },
    { id: 'tamat', prod: 'excel', icon: 'trophy', title: 'Tamat Excel', desc: 'Selesaikan semua pelajaran Excel.', metric: 'lessons:all' },
    { id: 'rumus-10', prod: 'excel', icon: 'spark', title: 'Tangan rumus', desc: 'Jawab 10 latihan dengan benar.', goal: 10, metric: 'exercises' },
    { id: 'rumus-all', prod: 'excel', icon: 'star', title: 'Semua rumus jalan', desc: 'Jawab semua latihan dengan benar.', metric: 'exercises:all' },
    { id: 'mandiri-10', prod: 'excel', icon: 'book', title: 'Tanpa contekan', desc: '10 latihan benar tanpa membuka kunci jawaban.', goal: 10, metric: 'independent' },
    { id: 'kuis-5', prod: 'excel', icon: 'star', title: 'Kuis sempurna', desc: 'Nilai penuh di 5 kuis.', goal: 5, metric: 'perfectQuiz' },
    { id: 'streak-3', icon: 'flame', title: 'Mulai rutin', desc: 'Belajar 3 hari berturut-turut.', goal: 3, metric: 'streak' },
    { id: 'streak-7', icon: 'flame', title: 'Seminggu penuh', desc: 'Belajar 7 hari berturut-turut.', goal: 7, metric: 'streak' },
    { id: 'streak-30', icon: 'flame', title: 'Sebulan konsisten', desc: 'Belajar 30 hari berturut-turut.', goal: 30, metric: 'streak' },
    { id: 'hari-20', icon: 'book', title: '20 hari belajar', desc: 'Kumpulkan 20 hari belajar, tidak harus berturut-turut.', goal: 20, metric: 'days' },
    { id: 'level-5', icon: 'star', title: 'Level 5', desc: `Capai level 5: ${LEVELS[4].name}.`, goal: 5, metric: 'level' },
    { id: 'level-max', icon: 'trophy', title: 'Level maksimal', desc: `Capai level ${MAX_LEVEL}: ${LEVELS[LEVELS.length - 1].name}.`, goal: MAX_LEVEL, metric: 'level' },
    { id: 'sql-mulai', prod: 'sql', icon: 'spark', title: 'Query pertama', desc: 'Selesaikan pelajaran SQL pertamamu.', goal: 1, metric: 'track:lessons' },
    { id: 'sql-dasar', prod: 'sql', icon: 'shield', title: 'Dasar SQL beres', desc: 'Selesaikan semua pelajaran Dasar SQL.', metric: 'course:sql-101' },
    { id: 'sql-join', prod: 'sql', icon: 'shield', title: 'Jago JOIN', desc: 'Selesaikan materi Menggabungkan Tabel.', metric: 'course:sql-join' },
    { id: 'sql-tantang', prod: 'sql', icon: 'star', title: 'Pemburu query', desc: 'Pecahkan 10 tantangan SQL.', goal: 10, metric: 'track:challenges' },
    { id: 'sql-proyek', prod: 'sql', icon: 'book', title: 'Analis toko kopi', desc: 'Selesaikan semua proyek SQL.', metric: 'track:projects' },
    { id: 'sql-tamat', prod: 'sql', icon: 'trophy', title: 'Tamat SQL', desc: 'Selesaikan semua pelajaran SQL.', metric: 'track:lessons' },
    { id: 'scm-mulai', prod: 'scm', icon: 'spark', title: 'Kiriman pertama', desc: 'Selesaikan pelajaran Supply Chain pertamamu.', goal: 1, metric: 'track:lessons' },
    { id: 'scm-dasar', prod: 'scm', icon: 'shield', title: 'Dasar rantai pasok', desc: 'Selesaikan semua pelajaran dasar Supply Chain.', metric: 'course:scm-dasar' },
    { id: 'scm-stok', prod: 'scm', icon: 'shield', title: 'Penjaga stok', desc: 'Selesaikan materi persediaan.', metric: 'course:scm-persediaan' },
    { id: 'scm-tantang', prod: 'scm', icon: 'star', title: 'Jago hitung', desc: 'Pecahkan 10 tantangan Supply Chain.', goal: 10, metric: 'track:challenges' },
    { id: 'scm-proyek', prod: 'scm', icon: 'book', title: 'Kepala gudang', desc: 'Selesaikan semua proyek Supply Chain.', metric: 'track:projects' },
    { id: 'scm-tamat', prod: 'scm', icon: 'trophy', title: 'Tamat Supply Chain', desc: 'Selesaikan semua pelajaran Supply Chain.', metric: 'track:lessons' },
  ];

  /**
   * Menilai semua pencapaian.
   * ctx: { lessons, isDone(id), solved(id,i), quizAns(id,i), keyOpened(exKey), days, xpTotal, today,
   *   tracks: { sql, scm } dari SelarasTracks.stats(); badge produk yang tidak ada di sini tidak ditampilkan }
   */
  function evaluate(ctx) {
    const L = ctx.lessons || [];
    const lessonsDone = L.filter((l) => ctx.isDone(l.id)).length;
    let exTotal = 0;
    let exSolved = 0;
    let independent = 0;
    let perfectQuiz = 0;
    L.forEach((l) => {
      (l.exercises || []).forEach((_, i) => {
        exTotal++;
        if (ctx.solved(l.id, i)) {
          exSolved++;
          if (!ctx.keyOpened(`ex:${l.id}:${i}`)) independent++;
        }
      });
      if ((l.quiz || []).length && l.quiz.every((q, i) => ctx.quizAns(l.id, i) === q.answer)) perfectQuiz++;
    });
    const st = streakInfo(ctx.days, ctx.today);
    const lv = levelFor(ctx.xpTotal);

    const measure = (a) => {
      if (a.metric === 'lessons') return [lessonsDone, a.goal];
      if (a.metric === 'lessons:all') return [lessonsDone, L.length];
      if (a.metric.startsWith('level:')) {
        const list = L.filter((l) => l.level === a.metric.slice(6));
        return [list.filter((l) => ctx.isDone(l.id)).length, list.length];
      }
      if (a.metric === 'exercises') return [exSolved, a.goal];
      if (a.metric === 'exercises:all') return [exSolved, exTotal];
      if (a.metric === 'independent') return [independent, a.goal];
      if (a.metric === 'perfectQuiz') return [perfectQuiz, a.goal];
      if (a.metric === 'streak') return [st.best, a.goal];
      if (a.metric === 'days') return [st.total, a.goal];
      if (a.metric === 'level') return [lv.n, a.goal];
      const t = (ctx.tracks || {})[a.prod];
      if (a.metric === 'track:lessons') return [t.done, a.goal || t.total];
      if (a.metric === 'track:challenges') return [t.challenges[0], a.goal];
      if (a.metric === 'track:projects') return t.projects;
      if (a.metric.startsWith('course:')) return t.courses[a.metric.slice(7)];
      return [0, 1];
    };

    const shown = ACHIEVEMENTS.filter((a) => !a.prod || a.prod === 'excel' || (ctx.tracks || {})[a.prod]);
    return shown.map((a) => {
      const [cur, goal] = measure(a);
      const max = Math.max(1, goal);
      return Object.assign({}, a, { cur: Math.min(cur, max), goal: max, done: cur >= max });
    });
  }

  global.Gamify = { LEVELS, TIERS, MAX_LEVEL, levelFor, dayKey, addDays, cleanDays, streakInfo, ACHIEVEMENTS, evaluate };
})(typeof window !== 'undefined' ? window : globalThis);
