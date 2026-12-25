/*
 * XP Selaras: poin dari latihan dan kuis, dipakai untuk membuka petunjuk dan kunci jawaban.
 *
 * Aturan (sama dengan fungsi database di supabase/schema.sql):
 *   latihan benar      +20 XP (hanya +5 bila kunci jawabannya sudah dibuka)
 *   tantangan benar    +20 / +30 / +50 XP untuk Mudah / Sedang / Sulit (+5 bila kunci sudah dibuka)
 *   soal kuis benar    +10 XP
 *   sub-materi dibaca   +5 XP
 *   pelajaran tuntas   +25 XP (semua langkah selesai, bukan ditandai manual)
 *   bonus sambutan     +30 XP
 *   buka petunjuk       -5 XP
 *   buka kunci jawaban -15 XP
 * Setiap item hanya memberi XP sekali. Latihan yang sudah selesai boleh dilihat
 * petunjuk dan kuncinya tanpa biaya.
 *
 * Pengguna yang masuk (Supabase): saldo dihitung di server lewat RPC.
 * Tamu atau mode lokal: saldo disimpan di localStorage peramban ini.
 */
(function (global) {
  'use strict';

  // Nilai harus sama dengan scripts/gen-point-items.cjs (tabel point_items di server).
  // Petunjuk dan kunci jawaban gratis (hint/solution = 0); kunci yang dibuka
  // membuat soal itu hanya memberi afterSolution XP.
  const RULES = { exercise: 20, quiz: 10, sub: 5, lesson: 25, hint: 0, solution: 0, afterSolution: 5, welcome: 30 };
  const LOCAL_KEY = 'xlbelajar:xp';

  // XP khusus per item (mis. tantangan bertingkat). Item lain memakai RULES.
  const custom = {};

  let uid = null;
  let remote = false;
  let st = blank();
  const subs = new Set();

  function blank() {
    return { earned: { welcome: RULES.welcome }, unlocks: {}, balance: RULES.welcome };
  }

  function sum(o) {
    return Object.values(o).reduce((a, b) => a + (Number(b) || 0), 0);
  }

  function normalize(v) {
    const earned = Object.assign({}, (v && v.earned) || {});
    const unlocks = Object.assign({}, (v && v.unlocks) || {});
    return { earned, unlocks, balance: sum(earned) - sum(unlocks) };
  }

  const localKey = () => (uid ? `${LOCAL_KEY}:u:${uid}` : LOCAL_KEY);

  function loadLocal() {
    try {
      const v = JSON.parse(localStorage.getItem(localKey()) || 'null');
      st = v && v.earned ? normalize(v) : blank();
    } catch (e) {
      st = blank();
    }
  }

  function saveLocal() {
    if (remote) return;
    try { localStorage.setItem(localKey(), JSON.stringify({ earned: st.earned, unlocks: st.unlocks })); } catch (e) { /* abaikan */ }
  }

  function emit(ev) {
    subs.forEach((fn) => { try { fn(st, ev || {}); } catch (e) { console.error(e); } });
  }

  function amountFor(key) {
    if (key.startsWith('ex:')) return st.unlocks[key + '|solution'] !== undefined ? RULES.afterSolution : (custom[key] || RULES.exercise);
    if (key.startsWith('q:')) return RULES.quiz;
    if (key.startsWith('sub:')) return RULES.sub;
    if (key.startsWith('done:')) return RULES.lesson;
    return 0;
  }

  /** Nomor peringkat tidak pernah kembar. Fungsi server lama memberi nomor sama untuk XP
      yang sama; baris "kamu" di luar daftar tetap memakai nomor aslinya. */
  const uniqueRanks = (rows) => rows.map((r, i) => Object.assign({}, r, { rank: Math.max(i + 1, Number(r.rank) || 0) }));

  const Points = {
    RULES,
    /** Daftarkan XP khusus per kunci item, mis. { 'ex:ch-kelas-abc:0': 50 }. */
    setAmounts(map) { Object.assign(custom, map); },
    /** XP yang didapat bila item ini diselesaikan sekarang. */
    amountFor,
    isRemote: () => remote,
    balance: () => st.balance,
    /** Total XP yang pernah didapat (dasar perhitungan level). */
    total: () => sum(st.earned),
    has: (key) => st.earned[key] !== undefined,
    unlocked: (key, kind) => st.unlocks[key + '|' + kind] !== undefined,
    on(fn) { subs.add(fn); return () => subs.delete(fn); },

    /** Biaya membuka petunjuk/kunci (saat ini selalu gratis). */
    cost(key, kind) {
      if (this.has(key)) return 0;
      return kind === 'hint' ? RULES.hint : RULES.solution;
    },
    /** XP yang masih bisa didapat dari soal ini bila kunci jawaban dibuka. */
    afterSolution: () => RULES.afterSolution,

    /**
     * Pindah pemilik saldo (id null = tamu). doneKeys: item yang sudah selesai
     * menurut progres, supaya XP-nya tetap tercatat (misalnya progres sebelum fitur ini ada).
     */
    async switchUser(id, server, doneKeys) {
      uid = id || null;
      remote = !!(uid && server);
      const keys = (doneKeys || []).filter((k) => /^(ex|q|sub|done):/.test(k));
      if (!remote) {
        loadLocal();
        for (const k of keys) if (st.earned[k] === undefined) st.earned[k] = amountFor(k);
        st = normalize(st);
        saveLocal();
        emit({ type: 'sync' });
        return;
      }
      try {
        let next = normalize(await global.Auth.rpc('my_points'));
        if (uid !== id) return;
        const missing = keys.filter((k) => next.earned[k] === undefined).slice(0, 300);
        if (missing.length) next = normalize(await global.Auth.rpc('award_points', { p_keys: missing }));
        if (uid !== id) return;
        st = next;
      } catch (e) {
        console.warn('Selaras: XP akun belum bisa dimuat.', e.message);
      }
      emit({ type: 'sync' });
    },

    /** Memberi XP untuk satu item. Mengembalikan jumlah XP yang baru didapat (0 bila sudah pernah). */
    async award(key) {
      if (this.has(key)) return 0;
      if (!remote) {
        const amount = amountFor(key);
        st.earned[key] = amount;
        st = normalize(st);
        saveLocal();
        emit({ type: 'award', key, amount });
        return amount;
      }
      try {
        const next = normalize(await global.Auth.rpc('award_points', { p_keys: [key] }));
        const amount = next.earned[key] || 0;
        st = next;
        emit({ type: 'award', key, amount });
        return amount;
      } catch (e) {
        console.warn('Selaras: XP belum tercatat.', e.message);
        return 0;
      }
    },

    /**
     * Membuka petunjuk/kunci jawaban. Hasil: { ok: true, cost } atau { ok: false, need }.
     * Melempar galat bila server tidak bisa dihubungi.
     */
    async spend(key, kind) {
      if (this.unlocked(key, kind)) return { ok: true, cost: 0 };
      const cost = this.cost(key, kind);
      if (cost > st.balance) return { ok: false, need: cost - st.balance };
      if (!remote) {
        st.unlocks[key + '|' + kind] = cost;
        st = normalize(st);
        saveLocal();
        emit({ type: 'spend', key, kind, cost });
        return { ok: true, cost };
      }
      try {
        const next = normalize(await global.Auth.rpc('spend_points', { p_key: key, p_kind: kind }));
        const paid = next.unlocks[key + '|' + kind] || 0;
        st = next;
        emit({ type: 'spend', key, kind, cost: paid });
        return { ok: true, cost: paid };
      } catch (e) {
        if (e.code === 'points') return { ok: false, need: cost - st.balance };
        // Server belum bisa mencatat (mis. patch SQL belum dijalankan): tetap buka
        // di perangkat ini supaya bantuan tidak pernah terkunci.
        console.warn('Selaras: pembukaan bantuan belum tercatat di server.', e.message);
        st.unlocks[key + '|' + kind] = 0;
        st = normalize(st);
        emit({ type: 'spend', key, kind, cost: 0 });
        return { ok: true, cost: 0 };
      }
    },

    /** Peringkat dari server. null bila belum masuk atau mode lokal. */
    async leaderboard(limit) {
      if (!remote) return null;
      const args = { p_limit: limit || 20 };
      // patch-peringkat.sql belum dijalankan: pakai fungsi lama (tanpa foto).
      const rows = await global.Auth.rpc('leaderboard_v2', args).catch(() => global.Auth.rpc('leaderboard', args));
      return uniqueRanks(rows || []);
    },
    uniqueRanks,
  };

  global.Points = Points;
})(window);
