/*
 * Akun, sesi, paket, dan sinkronisasi progres.
 *
 * Dua adapter dengan antarmuka yang sama:
 *  - SupabaseAdapter: dipakai bila supabaseUrl dan supabaseAnonKey diisi.
 *    Kata sandi di-hash oleh Supabase Auth (bcrypt), sesi memakai JWT yang
 *    diperbarui otomatis, dan Row Level Security memastikan tiap pengguna
 *    hanya bisa membaca/menulis barisnya sendiri.
 *  - LocalAdapter: "mode pratinjau lokal" saat Supabase belum dikonfigurasi.
 *    Kata sandi tetap di-hash (PBKDF2-SHA256, 210.000 iterasi, salt acak),
 *    tetapi semua data ada di localStorage peramban ini. Tidak untuk
 *    pengguna sungguhan.
 */
(function (global) {
  'use strict';

  const CFG = global.SELARAS_CONFIG || { plans: [], freeLevels: ['pemula'], payments: 'test' };
  // Mode uji hanya bila tidak memakai QRIS; dipakai account.js untuk label "(uji)".
  CFG.testPayments = CFG.payments !== 'qris';
  const enc = new TextEncoder();

  /* ---------- Utilitas ---------- */

  const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const fromHex = (hex) => new Uint8Array((hex.match(/../g) || []).map((h) => parseInt(h, 16)));
  const randomHex = (bytes) => toHex(crypto.getRandomValues(new Uint8Array(bytes)));
  const normEmail = (e) => String(e || '').trim().toLowerCase();

  function validEmail(e) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
  }

  /** Daftar syarat kata sandi yang belum terpenuhi (kosong = lolos). */
  function passwordIssues(pw) {
    const issues = [];
    if (pw.length < 8) issues.push('minimal 8 karakter');
    if (!/[a-zA-Z]/.test(pw)) issues.push('mengandung huruf');
    if (!/[0-9]/.test(pw)) issues.push('mengandung angka');
    return issues;
  }

  /** Skor 0–4 untuk meteran kekuatan kata sandi. */
  function passwordScore(pw) {
    if (!pw) return 0;
    let s = 0;
    if (pw.length >= 8) s++;
    if (pw.length >= 12) s++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
    if (/[0-9]/.test(pw) && /[^a-zA-Z0-9]/.test(pw)) s++;
    if (passwordIssues(pw).length) s = Math.min(s, 1);
    return s;
  }

  /** Perbandingan waktu-konstan agar lama proses tidak membocorkan isi hash. */
  function safeEqual(a, b) {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
  }

  class AuthError extends Error {
    constructor(message, code) { super(message); this.code = code || 'error'; }
  }

  function readJSON(key, fallback) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* penyimpanan penuh atau diblokir */ }
  }

  const allPlans = () => CFG.plans.concat(CFG.legacyPlans || []);
  const planById = (id) => allPlans().find((p) => p.id === id) || CFG.plans[0];

  /* ---------- Adapter lokal (pratinjau) ---------- */

  const LocalAdapter = {
    name: 'local',
    USERS: 'selaras:akun-lokal',
    SESSION: 'selaras:sesi-lokal',
    LOCK: 'selaras:kunci-lokal',
    ITER: 210000,
    SESSION_DAYS: 7,

    users() { return readJSON(this.USERS, {}); },
    saveUsers(u) { writeJSON(this.USERS, u); },

    async derive(password, saltHex, iterations) {
      const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(saltHex), iterations }, key, 256);
      return toHex(bits);
    },

    publicUser(rec) {
      return rec ? { id: rec.id, email: rec.email, name: rec.name, avatar: rec.avatar || '', created: rec.created } : null;
    },
    profileOf(rec) {
      return rec ? { plan: rec.plan || 'free', plan_until: rec.plan_until || null } : null;
    },

    findById(id) {
      const users = this.users();
      return Object.values(users).find((u) => u.id === id) || null;
    },

    async init() {
      if (!global.crypto || !crypto.subtle) throw new AuthError('Peramban ini tidak mendukung Web Crypto.', 'unsupported');
      const s = readJSON(this.SESSION, null);
      if (!s || !s.uid || !s.exp || s.exp < Date.now()) { localStorage.removeItem(this.SESSION); return null; }
      const rec = this.findById(s.uid);
      if (!rec || rec.sessionToken !== s.token) { localStorage.removeItem(this.SESSION); return null; }
      return { user: this.publicUser(rec), profile: this.profileOf(rec) };
    },

    startSession(rec) {
      const token = randomHex(16);
      const users = this.users();
      users[rec.email].sessionToken = token;
      this.saveUsers(users);
      writeJSON(this.SESSION, { uid: rec.id, token, exp: Date.now() + this.SESSION_DAYS * 864e5 });
    },

    checkLock() {
      const lock = readJSON(this.LOCK, { fails: 0, until: 0 });
      if (lock.until > Date.now()) {
        const sec = Math.ceil((lock.until - Date.now()) / 1000);
        throw new AuthError(`Terlalu banyak percobaan. Coba lagi dalam ${sec} detik.`, 'rate_limit');
      }
      return lock;
    },
    registerFail(lock) {
      lock.fails = (lock.fails || 0) + 1;
      if (lock.fails >= 5) { lock.until = Date.now() + 30000; lock.fails = 0; }
      writeJSON(this.LOCK, lock);
    },

    async signUp({ name, email, password }) {
      const users = this.users();
      if (users[email]) throw new AuthError('Email ini sudah terdaftar. Silakan masuk.', 'exists');
      const salt = randomHex(16);
      const hash = await this.derive(password, salt, this.ITER);
      const rec = { id: 'lokal-' + randomHex(8), email, name, salt, hash, iter: this.ITER, plan: 'free', plan_until: null, created: Date.now() };
      users[email] = rec;
      this.saveUsers(users);
      this.startSession(rec);
      return { user: this.publicUser(rec), profile: this.profileOf(rec), needsConfirm: false };
    },

    async signIn({ email, password }) {
      const lock = this.checkLock();
      const rec = this.users()[email];
      // Tetap hitung hash meski email tidak ada, supaya waktunya tidak membedakan.
      const hash = await this.derive(password, rec ? rec.salt : '00'.repeat(16), rec ? rec.iter : this.ITER);
      if (!rec || !safeEqual(hash, rec.hash)) {
        this.registerFail(lock);
        throw new AuthError('Email atau kata sandi salah.', 'invalid');
      }
      localStorage.removeItem(this.LOCK);
      this.startSession(rec);
      return { user: this.publicUser(rec), profile: this.profileOf(rec) };
    },

    async signOut() {
      const s = readJSON(this.SESSION, null);
      if (s) {
        const users = this.users();
        const rec = Object.values(users).find((u) => u.id === s.uid);
        if (rec) { delete users[rec.email].sessionToken; this.saveUsers(users); }
      }
      localStorage.removeItem(this.SESSION);
    },

    async resetPassword() {
      throw new AuthError('Mode pratinjau lokal tidak bisa mengirim email. Fitur ini aktif setelah Supabase dikonfigurasi.', 'local');
    },

    async setNewPassword() {
      throw new AuthError('Tautan atur ulang kata sandi hanya tersedia dengan Supabase.', 'local');
    },

    async changePassword(user, current, next) {
      const users = this.users();
      const rec = users[user.email];
      const hash = await this.derive(current, rec.salt, rec.iter);
      if (!safeEqual(hash, rec.hash)) throw new AuthError('Kata sandi saat ini salah.', 'invalid');
      rec.salt = randomHex(16);
      rec.iter = this.ITER;
      rec.hash = await this.derive(next, rec.salt, rec.iter);
      this.saveUsers(users);
      this.startSession(rec);
    },

    async updateName(user, name) {
      const users = this.users();
      users[user.email].name = name;
      this.saveUsers(users);
      return this.publicUser(users[user.email]);
    },

    async updateAvatar(user, avatar) {
      const users = this.users();
      users[user.email].avatar = avatar;
      this.saveUsers(users);
      return this.publicUser(users[user.email]);
    },

    async setPlan(user, planId) {
      const plan = planById(planId);
      const users = this.users();
      const rec = users[user.email];
      rec.plan = plan.id;
      rec.plan_until = plan.days ? new Date(Date.now() + plan.days * 864e5).toISOString() : null;
      this.saveUsers(users);
      return this.profileOf(rec);
    },

    async loadProgress(user) { return readJSON('selaras:progres:' + user.id, null); },
    async saveProgress(user, data) { writeJSON('selaras:progres:' + user.id, data); },

    async exportData(user) {
      const rec = this.users()[user.email] || {};
      return {
        exported_at: new Date().toISOString(),
        profile: { full_name: rec.name, email: rec.email, plan: rec.plan || 'free', plan_until: rec.plan_until || null, created: rec.created },
        progress: readJSON('selaras:progres:' + user.id, null),
        xp: readJSON('xlbelajar:xp:u:' + user.id, null),
      };
    },

    async deleteAccount(user, password) {
      const users = this.users();
      const rec = users[user.email];
      if (!rec) throw new AuthError('Akun tidak ditemukan.', 'invalid');
      const hash = await this.derive(password, rec.salt, rec.iter);
      if (!safeEqual(hash, rec.hash)) throw new AuthError('Kata sandi salah.', 'invalid');
      delete users[user.email];
      this.saveUsers(users);
      localStorage.removeItem('selaras:progres:' + user.id);
      localStorage.removeItem(this.SESSION);
    },
  };

  /* ---------- Adapter Supabase ---------- */

  // Pustaka Supabase ikut dibundel Vite (bukan dari CDN), dimuat terpisah saat
  // dibutuhkan supaya tidak memperlambat tampilan pertama.
  async function loadSupabase() {
    try {
      return await import('@supabase/supabase-js');
    } catch (e) {
      throw new AuthError('Gagal memuat layanan login. Periksa koneksi internet.', 'network');
    }
  }

  /** Terjemahkan syarat kata sandi dari server (bisa lebih ketat dari aturan di aplikasi). */
  function weakPasswordError(err, msg) {
    const reasons = (err && err.weak_password && err.weak_password.reasons) || (err && err.reasons) || [];
    if (reasons.includes('pwned') || /pwned|leaked|known to be weak/i.test(msg)) {
      return new AuthError('Kata sandi ini pernah bocor di internet. Pakai kata sandi lain.', 'weak');
    }
    const need = [];
    if (/abcdefghijklmnopqrstuvwxyz/.test(msg)) need.push('huruf kecil');
    if (/ABCDEFGHIJKLMNOPQRSTUVWXYZ/.test(msg)) need.push('huruf besar');
    if (/0123456789/.test(msg)) need.push('angka');
    if (/[!@#$%^&*]{3,}|symbol/i.test(msg)) need.push('simbol (misalnya ! @ #)');
    const len = msg.match(/at least (\d+) characters/i);
    if (need.length) return new AuthError('Kata sandi harus berisi ' + need.join(', ') + '.', 'weak');
    if (len) return new AuthError(`Kata sandi minimal ${len[1]} karakter.`, 'weak');
    return new AuthError('Kata sandi terlalu lemah. Pakai minimal 8 karakter dengan huruf dan angka.', 'weak');
  }

  function mapSupabaseError(err) {
    const msg = String((err && err.message) || '');
    const code = String((err && err.code) || '');
    if (code === 'user_already_exists' || code === 'email_exists') return new AuthError('Email ini sudah terdaftar. Silakan masuk, atau pakai Lupa kata sandi.', 'exists');
    if (code === 'invalid_credentials') return new AuthError('Email atau kata sandi salah.', 'invalid');
    if (code === 'signup_disabled') return new AuthError('Pendaftaran akun baru sedang ditutup. Coba lagi nanti.', 'disabled');
    if (code === 'email_address_invalid') return new AuthError('Alamat email ini tidak bisa dipakai. Gunakan email lain.', 'email');
    if (code === 'user_not_found' || code === 'session_not_found') return new AuthError('Sesi kamu sudah berakhir. Silakan masuk lagi.', 'auth');
    if (code === 'otp_expired') return new AuthError('Tautan sudah kedaluwarsa. Minta tautan baru.', 'expired');
    if (code === 'email_not_confirmed') return new AuthError('Email belum dikonfirmasi. Buka tautan yang kami kirim ke email kamu, atau minta kirim ulang.', 'unconfirmed');
    if (code === 'over_email_send_rate_limit') return new AuthError('Batas pengiriman email dari server sedang tercapai. Coba lagi sekitar 1 jam lagi.', 'email_limit');
    if (code === 'email_address_not_authorized') return new AuthError('Server belum bisa mengirim email ke alamat ini. Coba lagi nanti atau hubungi kami.', 'email_blocked');
    if (/invalid login credentials/i.test(msg)) return new AuthError('Email atau kata sandi salah.', 'invalid');
    if (/email not confirmed/i.test(msg)) return new AuthError('Email belum dikonfirmasi. Buka tautan yang kami kirim ke email kamu, atau minta kirim ulang.', 'unconfirmed');
    if (/already registered|already been registered/i.test(msg)) return new AuthError('Email ini sudah terdaftar. Silakan masuk.', 'exists');
    const wait = msg.match(/after (\d+) seconds?/i);
    if (wait) return new AuthError(`Tunggu ${wait[1]} detik sebelum meminta email lagi.`, 'rate_limit');
    if (/email rate limit/i.test(msg) || (err && err.code === 'over_email_send_rate_limit')) return new AuthError('Batas pengiriman email dari server sedang tercapai. Coba lagi sekitar 1 jam lagi.', 'email_limit');
    if (/rate limit|too many/i.test(msg)) return new AuthError('Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.', 'rate_limit');
    if (/not authorized/i.test(msg) && /email/i.test(msg)) return new AuthError('Server belum bisa mengirim email ke alamat ini. Coba lagi nanti atau hubungi kami.', 'email_blocked');
    if (/error sending|sending.*email/i.test(msg)) return new AuthError('Server gagal mengirim email. Coba lagi nanti.', 'email_failed');
    if (code === 'weak_password' || (/password/i.test(msg) && /(weak|short|least|characters)/i.test(msg))) return weakPasswordError(err, msg);
    if (/same.*password|different from the old/i.test(msg)) return new AuthError('Kata sandi baru harus berbeda dari yang lama.', 'same');
    if (/failed to fetch|network/i.test(msg)) return new AuthError('Tidak bisa terhubung ke server. Periksa koneksi internet.', 'network');
    if (/feedback limit/i.test(msg)) return new AuthError('Kamu sudah mengirim 5 masukan hari ini. Coba lagi besok, ya.', 'rate_limit');
    if (/feedback length/i.test(msg)) return new AuthError('Tulis masukan antara 10 dan 1.000 karakter.', 'length');
    if (/testimonial length/i.test(msg)) return new AuthError('Tulis testimoni antara 20 dan 300 karakter, pekerjaan maksimal 60 karakter.', 'length');
    if (/testimonial needs certificate/i.test(msg)) return new AuthError('Testimoni dibuka setelah kamu lulus ujian sertifikat pertama.', 'no_cert');
    if (/not admin/i.test(msg)) return new AuthError('Akun ini bukan admin.', 'not_admin');
    if (/berstatus/i.test(msg)) return new AuthError(msg.replace(/^order /i, 'Pesanan '), 'order_state');
    if (/unknown order/i.test(msg)) return new AuthError('Pesanan tidak ditemukan.', 'order_state');
    if (/insufficient points/i.test(msg)) return new AuthError('XP kamu belum cukup.', 'points');
    if (/test payments are disabled/i.test(msg)) return new AuthError('Pembayaran mode uji sedang dimatikan.', 'disabled');
    return new AuthError('Terjadi kendala. Coba lagi sebentar lagi.', 'unknown');
  }

  const ORDER_COLS = 'id, plan, price, unique_code, amount, status, note, created_at, claimed_at, paid_at';

  function mapOrderError(err) {
    const msg = String((err && err.message) || '');
    if (/already lifetime/i.test(msg)) return new AuthError('Akunmu sudah punya paket Lifetime, jadi tidak perlu membayar lagi.', 'lifetime');
    if (/too many orders/i.test(msg)) return new AuthError('Terlalu banyak tagihan dibuat. Tunggu 1 jam lalu coba lagi.', 'rate_limit');
    if (/not authenticated|jwt/i.test(msg)) return new AuthError('Sesi kamu berakhir. Masuk lagi lalu ulangi pembayaran.', 'auth');
    if (/unknown order/i.test(msg)) return new AuthError('Tagihan tidak ditemukan.', 'order');
    // Fungsi belum dibuat di database (schema.sql belum dijalankan ulang).
    if ((err && err.code === 'PGRST202') || /could not find the function/i.test(msg)) return new AuthError('Pembayaran belum aktif. Coba lagi nanti.', 'disabled');
    return mapSupabaseError(err);
  }

  const SupabaseAdapter = {
    name: 'supabase',
    client: null,

    /** Tujuan tautan email: siteUrl dari config (https), atau alamat yang sedang dibuka. */
    base() {
      const site = String(CFG.siteUrl || '');
      return /^https:\/\/[^\s]+$/.test(site) ? site : location.origin + location.pathname;
    },

    async init() {
      const { createClient } = await loadSupabase();
      this.client = createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
        auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      });
      this.client.auth.onAuthStateChange((event, session) => {
        // Jangan memanggil Supabase langsung di dalam callback ini (bisa macet); tunda sebentar.
        setTimeout(() => {
          if (event === 'PASSWORD_RECOVERY') markRecovery(true);
          if (event === 'SIGNED_OUT') { markRecovery(false); applySession(null, null); }
          else if ((event === 'SIGNED_IN' || event === 'USER_UPDATED') && session
            && (!state.user || state.user.id !== session.user.id) && this.resolving !== session.user.id) {
            // Masuk dari tab lain atau lewat tautan. Masuk dari form di tab ini sudah
            // ditangani signIn/signUp, jadi tidak perlu memuat profil dua kali.
            this.sessionResult(session).then((r) => applySession(r.user, r.profile)).catch((e) => {
              if (e.code === 'gone') { flash(e.message); applySession(null, null); }
            });
          }
        }, 0);
      });
      const params = new URLSearchParams(location.search);
      // Tujuan setelah kembali dari halaman masuk Google (diisi sebelum dialihkan).
      let oauthReturn = null;
      try { oauthReturn = sessionStorage.getItem(OAUTH_KEY); sessionStorage.removeItem(OAUTH_KEY); } catch (e) { /* diblokir */ }
      const tokenHash = params.get('token_hash');
      const otpType = params.get('type');
      const fromEmail = params.has('code') || params.has('error_description') || !!tokenHash;
      let linkError = params.has('error_description');
      let verifierMissing = false;
      // Tautan berbentuk ?token_hash=...&type=... (template email yang disarankan di README)
      // bisa dibuka di peramban mana pun, tidak bergantung pada penyimpanan PKCE.
      if (tokenHash && otpType) {
        const r = await this.client.auth.verifyOtp({ token_hash: tokenHash, type: otpType });
        if (r.error) linkError = true;
        else if (otpType === 'recovery') markRecovery(true);
      }
      // Tautan konfirmasi pendaftaran (bukan atur ulang sandi, bukan Google).
      const confirmLink = fromEmail && oauthReturn === null && otpType !== 'recovery' && !params.has('error_description');
      // initialize() mengembalikan error penukaran ?code= (getSession tidak).
      const boot = await this.client.auth.initialize();
      if (boot && boot.error) linkError = true;
      const { data, error } = await this.client.auth.getSession();
      // Tanpa kode verifikasi PKCE di peramban ini, Supabase mengabaikan ?code= tanpa error:
      // tautan dibuka di peramban/perangkat lain dari tempat ia diminta.
      if (params.has('code') && !linkError && !(data && data.session)) verifierMissing = true;
      if (fromEmail) {
        // Bersihkan ?code= / ?token_hash= / ?error= dari alamat setelah diproses.
        history.replaceState(null, '', location.pathname + location.hash);
        if (error || !data.session) {
          let note;
          if (oauthReturn !== null) note = 'Masuk dengan Google dibatalkan atau gagal. Coba lagi, atau masuk dengan email dan kata sandi.';
          else if (linkError) note = 'Tautan email sudah kedaluwarsa atau sudah pernah dipakai. Untuk kata sandi, minta tautan baru lewat Lupa kata sandi. Untuk konfirmasi, coba masuk; bila emailmu belum terkonfirmasi, minta kirim ulang.';
          else if (verifierMissing) note = 'Tautan dibuka di peramban yang berbeda dari tempat kamu memintanya. Kalau itu tautan konfirmasi, emailmu sudah terverifikasi: silakan masuk. Kalau itu tautan atur ulang kata sandi, minta tautan baru lalu buka di peramban yang sama.';
          else note = 'Tautan email tidak bisa dipakai untuk masuk otomatis. Coba masuk dengan email dan kata sandimu.';
          try { sessionStorage.setItem('selaras:pesan', note); } catch (e) { /* sessionStorage diblokir */ }
          // Selama aplikasi masih memuat (main aria-busy), ganti alamat tanpa event
          // supaya halaman Masuk dirender sekali dan pesannya tidak terpakai duluan.
          if (document.querySelector('main[aria-busy="true"]')) history.replaceState(null, '', location.pathname + '#/masuk');
          else location.hash = '#/masuk';
        }
      }
      if (data.session && oauthReturn !== null && fromEmail) {
        const to = oauthReturn.startsWith('#/') ? oauthReturn : '#/belajar';
        if (document.querySelector('main[aria-busy="true"]')) history.replaceState(null, '', location.pathname + to);
        else location.hash = to;
      }
      // Muat ulang halaman Buat kata sandi baru: sesi pemulihan masih ada di tab ini.
      if (data.session && readRecovery()) state.recovery = true;
      if (error || !data.session) return null;
      let result;
      try {
        result = await this.sessionResult(data.session);
      } catch (e) {
        if (e.code !== 'gone') throw e;
        try { sessionStorage.setItem('selaras:pesan', e.message); } catch (x) { /* diblokir */ }
        if (document.querySelector('main[aria-busy="true"]')) history.replaceState(null, '', location.pathname + '#/masuk');
        else location.hash = '#/masuk';
        return null;
      }
      // Email baru saja dikonfirmasi lewat tautan: langsung masuk dan sambut.
      if (confirmLink && !state.recovery) {
        flash('Email terkonfirmasi. Selamat datang di Selaras, ' + (result.user.name || 'teman belajar') + '!');
        const to = '#/belajar';
        if (document.querySelector('main[aria-busy="true"]')) history.replaceState(null, '', location.pathname + to);
        else location.hash = to;
      }
      return result;
    },

    async sessionResult(session) {
      const u = session.user;
      const meta = u.user_metadata || {};
      const providers = (u.app_metadata && Array.isArray(u.app_metadata.providers)) ? u.app_metadata.providers : ['email'];
      const user = {
        id: u.id, email: u.email, name: meta.full_name || meta.name || '', created: u.created_at,
        // Akun yang hanya masuk lewat Google tidak punya kata sandi.
        hasPassword: providers.includes('email'),
        providers,
        lastSignIn: u.last_sign_in_at || null,
      };
      this.resolving = u.id;
      // Progres diambil bersamaan dengan profil, jadi aplikasi tidak menunggu dua kali.
      this.prefetch = { uid: u.id, promise: this.fetchProgress(u.id) };
      this.prefetch.promise.catch(() => {});
      let profile;
      try {
        profile = await this.fetchProfile(u.id);
      } catch (e) {
        // Jaringan putus: tetap masuk dengan paket terakhir yang diketahui.
        if (e.code !== 'network') { this.resolving = null; throw e; }
        profile = cachedProfile(u.id) || {};
      } finally {
        if (this.resolving === u.id) this.resolving = null;
      }
      if (profile === null) {
        // Baris profil tidak ada: akun sudah dihapus admin. Sesi lama di peramban
        // ini masih berlaku sampai token kedaluwarsa, jadi akhiri di sini.
        this.prefetch = null;
        // Bersihkan sisa akunnya di server supaya email ini bisa dipakai daftar
        // lagi. Server sendiri yang memastikan profilnya memang tidak ada.
        const purged = await this.purgeOrphan();
        await this.client.auth.signOut({ scope: 'local' }).catch(() => {});
        throw new AuthError(purged ? GONE_PURGED_MSG : GONE_MSG, 'gone');
      }
      if (profile.full_name) user.name = profile.full_name;
      user.avatar = profile.avatar || '';
      user.avatarPublic = profile.avatar_public; // undefined bila server belum mendukung
      const plan = { plan: profile.plan || 'free', plan_until: profile.plan_until || null };
      rememberProfile(u.id, { full_name: profile.full_name || '', avatar: user.avatar, avatar_public: user.avatarPublic, plan: plan.plan, plan_until: plan.plan_until });
      return { user, profile: plan };
    },

    /**
     * Menghapus sisa akun (auth.users) milik pengguna yang profilnya sudah tidak
     * ada, supaya emailnya bisa dipakai daftar lagi. true bila berhasil dihapus.
     */
    async purgeOrphan() {
      try {
        const { data, error } = await this.client.rpc('delete_orphan_self');
        return !error && data === true;
      } catch (e) { return false; /* fungsi belum dipasang atau jaringan putus */ }
    },

    /** Baris profil, atau null bila sudah dihapus. */
    async fetchProfile(uid) {
      const read = (cols) => this.client.from('profiles').select(cols).eq('id', uid).maybeSingle();
      let { data, error } = await read('full_name, plan, plan_until, avatar, avatar_public');
      // Kolom avatar_public belum ada (patch-peringkat.sql belum dijalankan).
      if (error && error.code === '42703') ({ data, error } = await read('full_name, plan, plan_until, avatar'));
      // Kolom avatar belum ada (patch-komunitas.sql belum dijalankan): tetap bisa masuk.
      if (error && error.code === '42703') ({ data, error } = await read('full_name, plan, plan_until'));
      if (error) throw mapSupabaseError(error);
      return data || null;
    },

    async signUp({ name, email, password }) {
      const { data, error } = await this.client.auth.signUp({
        email, password, options: { data: { full_name: name }, emailRedirectTo: this.base() },
      });
      if (error) throw mapSupabaseError(error);
      // Email yang sudah terdaftar dan terkonfirmasi: Supabase membalas user tanpa
      // identitas dan TIDAK mengirim email apa pun. Beri tahu daripada menunggu email.
      if (!data.session && data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        throw new AuthError('Email ini sudah terdaftar. Silakan masuk, atau pakai Lupa kata sandi.', 'exists');
      }
      if (!data.session) return { needsConfirm: true };
      const r = await this.sessionResult(data.session);
      return Object.assign(r, { needsConfirm: false });
    },

    async signIn({ email, password }) {
      const { data, error } = await this.client.auth.signInWithPassword({ email, password });
      if (error) throw mapSupabaseError(error);
      return this.sessionResult(data.session);
    },

    async signOut() {
      // Keluar di perangkat ini saja. Sesi di perangkat lain tidak ikut berakhir,
      // dan tidak perlu menunggu server bila koneksi sedang lambat.
      const { error } = await this.client.auth.signOut({ scope: 'local' });
      if (error && !/session/i.test(error.message || '')) throw mapSupabaseError(error);
    },

    /** Apakah penyedia login (mis. google) aktif di proyek Supabase. */
    async providerEnabled(name) {
      if (!this.settings) {
        this.settings = fetch(CFG.supabaseUrl + '/auth/v1/settings', { headers: { apikey: CFG.supabaseAnonKey } })
          .then((r) => (r.ok ? r.json() : {}))
          .catch(() => ({}));
      }
      const s = await this.settings;
      return !!(s && s.external && s.external[name]);
    },

    async signInWithGoogle(returnTo) {
      try { sessionStorage.setItem(OAUTH_KEY, returnTo || '#/belajar'); } catch (e) { /* diblokir */ }
      const { error } = await this.client.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: this.base(), queryParams: { prompt: 'select_account' } },
      });
      if (error) {
        try { sessionStorage.removeItem(OAUTH_KEY); } catch (e) { /* diblokir */ }
        throw mapSupabaseError(error);
      }
      // Peramban sekarang dialihkan ke Google.
    },

    async resendConfirmation(email) {
      const { error } = await this.client.auth.resend({ type: 'signup', email, options: { emailRedirectTo: this.base() } });
      if (error) throw mapSupabaseError(error);
    },

    async resetPassword(email) {
      const { error } = await this.client.auth.resetPasswordForEmail(email, { redirectTo: this.base() });
      if (error) throw mapSupabaseError(error);
    },

    async setNewPassword(password) {
      const { error } = await this.client.auth.updateUser({ password });
      if (error) throw mapSupabaseError(error);
    },

    async changePassword(user, current, next) {
      const check = await this.client.auth.signInWithPassword({ email: user.email, password: current });
      if (check.error) {
        const e = mapSupabaseError(check.error);
        throw e.code === 'invalid' ? new AuthError('Kata sandi saat ini salah.', 'invalid') : e;
      }
      const { error } = await this.client.auth.updateUser({ password: next });
      if (error) throw mapSupabaseError(error);
    },

    async updateName(user, name) {
      const { error } = await this.client.from('profiles').update({ full_name: name }).eq('id', user.id);
      if (error) throw mapSupabaseError(error);
      return Object.assign({}, user, { name });
    },

    async updateAvatar(user, avatar) {
      const save = (row) => this.client.from('profiles').update(row).eq('id', user.id);
      const MISSING = ['42501', '42703', 'PGRST204'];
      // Foto pertama tampil di papan peringkat (diberi tahu di dekat tombol); ganti foto mempertahankan pilihan pemiliknya.
      let avatarPublic = user.avatarPublic === undefined ? undefined : !!avatar && (!user.avatar || user.avatarPublic);
      let { error } = await save(avatarPublic === undefined ? { avatar: avatar || null } : { avatar: avatar || null, avatar_public: avatarPublic });
      if (error && avatarPublic !== undefined && MISSING.includes(error.code)) {
        avatarPublic = undefined;
        ({ error } = await save({ avatar: avatar || null }));
      }
      if (error && MISSING.includes(error.code)) throw new AuthError('Foto profil belum aktif di server. Coba lagi nanti.', 'setup');
      if (error) throw mapSupabaseError(error);
      rememberProfile(user.id, Object.assign(cachedProfile(user.id) || {}, { avatar, avatar_public: avatarPublic }));
      return Object.assign({}, user, { avatar, avatarPublic });
    },

    async setAvatarPublic(user, on) {
      const { error } = await this.client.from('profiles').update({ avatar_public: on }).eq('id', user.id);
      if (error) throw mapSupabaseError(error);
      rememberProfile(user.id, Object.assign(cachedProfile(user.id) || {}, { avatar_public: on }));
      return Object.assign({}, user, { avatarPublic: on });
    },

    async setPlan(user, planId) {
      const { error } = await this.client.rpc('activate_test_plan', { p_plan: planId });
      if (error) throw mapSupabaseError(error);
      const p = (await this.fetchProfile(user.id)) || {};
      return { plan: p.plan || 'free', plan_until: p.plan_until || null };
    },

    async createOrder(planId) {
      const { data, error } = await this.client.rpc('create_order', { p_plan: planId });
      if (error) throw mapOrderError(error);
      return data;
    },

    async claimOrder(orderId) {
      const { data, error } = await this.client.rpc('claim_order', { p_order_id: orderId });
      if (error) throw mapOrderError(error);
      return data;
    },

    async unclaimOrder(orderId) {
      const { data, error } = await this.client.rpc('unclaim_order', { p_order_id: orderId });
      if (error) throw mapOrderError(error);
      return data;
    },

    async orders(limit) {
      const { data, error } = await this.client.from('orders')
        .select(ORDER_COLS)
        .order('created_at', { ascending: false }).limit(limit);
      if (error) throw mapSupabaseError(error);
      return data || [];
    },

    async order(orderId) {
      const { data, error } = await this.client.from('orders')
        .select(ORDER_COLS)
        .eq('id', orderId).maybeSingle();
      if (error) throw mapSupabaseError(error);
      return data;
    },

    async loadProgress(user) {
      const pre = this.prefetch;
      if (pre && pre.uid === user.id) { this.prefetch = null; return pre.promise; }
      return this.fetchProgress(user.id);
    },

    async fetchProgress(uid) {
      const { data, error } = await this.client.from('progress').select('data').eq('user_id', uid).maybeSingle();
      if (error) throw mapSupabaseError(error);
      return data ? data.data : null;
    },

    async saveProgress(user, payload) {
      const { error } = await this.client.from('progress').upsert({ user_id: user.id, data: payload });
      if (error) throw mapSupabaseError(error);
    },

    async exportData(user) {
      const { data, error } = await this.client.rpc('export_my_data');
      if (error) throw mapSupabaseError(error);
      return Object.assign({ email: user.email }, data);
    },

    async deleteAccount(user, password) {
      if (user.hasPassword) {
        // Minta kata sandi lagi supaya sesi yang tertinggal di perangkat lain tidak bisa menghapus akun.
        const check = await this.client.auth.signInWithPassword({ email: user.email, password });
        if (check.error) throw new AuthError('Kata sandi salah.', 'invalid');
      } else {
        // Akun Google tanpa kata sandi: wajib baru saja masuk ulang lewat Google.
        const { data } = await this.client.auth.getUser();
        const last = data && data.user && Date.parse(data.user.last_sign_in_at || '');
        if (!last || Date.now() - last > 10 * 60 * 1000) {
          throw new AuthError('Demi keamanan, keluar lalu masuk lagi dengan Google, kemudian hapus akun dalam 10 menit.', 'reauth');
        }
      }
      const { error } = await this.client.rpc('delete_my_account');
      if (error) throw mapSupabaseError(error);
      await this.client.auth.signOut({ scope: 'local' }).catch(() => {});
    },
  };

  /* ---------- Sertifikat (bantuan) ---------- */

  const CERT_TAMAT = ['selaras', 'sql', 'scm']; // terbit tanpa ujian, jadi tanpa nilai
  // Pola yang sama dengan batasan tabel certificates; daftar pastinya diperiksa server.
  const CERT_KIND = /^(pemula|menengah|mahir|selaras|(sql|scm)(-[a-z0-9]+)?)$/;
  const CERT_CODE = /^SLR-[0-9A-F]{5}-[0-9A-F]{5}$/;
  // Mode pratinjau lokal: sertifikat hanya tersimpan di peramban ini.
  const LOCAL_CERTS = 'selaras:sertifikat-lokal';
  const publicCert = (c) => ({ code: c.code, kind: c.kind, full_name: c.full_name, score: c.score, total: c.total, issued_at: c.issued_at });
  const CERT_MSG = {
    name: 'Isi nama lengkapmu di Pengaturan akun dulu. Nama itu yang tercetak di sertifikat.',
    requirements: 'Server belum mencatat semua pelajaran di kelas ini selesai. Tunggu beberapa detik lalu coba lagi.',
    score: 'Nilai ujian belum mencapai 80%.',
    plan: 'Sertifikat ini butuh paket Pro yang masih aktif.',
    setup: 'Sertifikat sedang disiapkan dan belum bisa diterbitkan. Progres belajarmu tetap tersimpan, jadi sertifikat bisa diambil begitu fiturnya aktif.',
  };
  function certError(err) {
    const msg = String((err && err.message) || '');
    if (/certificate name required/.test(msg)) return new AuthError(CERT_MSG.name, 'name');
    if (/certificate requirements/.test(msg)) return new AuthError(CERT_MSG.requirements, 'requirements');
    if (/certificate score/.test(msg)) return new AuthError(CERT_MSG.score, 'score');
    if (/certificate plan/.test(msg)) return new AuthError(CERT_MSG.plan, 'plan');
    const code = err && err.code;
    if (/certificate kind/.test(msg) || ['PGRST202', 'PGRST205', '42P01', '42883'].includes(code) || /could not find the (function|table)|schema cache|relation .*certificates.* does not exist/i.test(msg)) return new AuthError(CERT_MSG.setup, 'setup');
    return mapSupabaseError(err);
  }

  /* ---------- Status & API publik ---------- */

  const configured = !!(CFG.supabaseUrl && CFG.supabaseAnonKey);
  const adapter = configured ? SupabaseAdapter : LocalAdapter;
  const state = { ready: false, mode: adapter.name, user: null, profile: null, recovery: false, error: null };

  // Penanda "sedang atur ulang kata sandi" disimpan per tab, supaya halaman
  // Buat kata sandi baru tetap bisa dibuka setelah dimuat ulang.
  const RECOVERY_KEY = 'selaras:pemulihan';
  const OAUTH_KEY = 'selaras:oauth';
  function readRecovery() {
    try { return sessionStorage.getItem(RECOVERY_KEY) === '1'; } catch (e) { return false; }
  }
  function markRecovery(on) {
    state.recovery = !!on;
    try { if (on) sessionStorage.setItem(RECOVERY_KEY, '1'); else sessionStorage.removeItem(RECOVERY_KEY); } catch (e) { /* diblokir */ }
    if (on) location.hash = '#/sandi-baru';
  }
  const listeners = new Set();

  const GONE_MSG = 'Akun ini sudah dihapus atau dinonaktifkan. Silakan daftar lagi, atau hubungi kami bila ini keliru.';
  const GONE_PURGED_MSG = 'Akun ini sudah dihapus. Email ini sekarang bisa dipakai untuk daftar lagi.';
  const FLASH_KEY = 'selaras:kabar';
  /** Pesan singkat untuk ditampilkan aplikasi sebagai notifikasi setelah halaman dirender. */
  function flash(msg) {
    try { sessionStorage.setItem(FLASH_KEY, msg); } catch (e) { /* diblokir */ }
  }
  const PROFILE_KEY = 'selaras:profil:';
  function rememberProfile(uid, p) {
    try { localStorage.setItem(PROFILE_KEY + uid, JSON.stringify(p)); } catch (e) { /* abaikan */ }
  }
  function cachedProfile(uid) {
    try { return JSON.parse(localStorage.getItem(PROFILE_KEY + uid) || 'null'); } catch (e) { return null; }
  }
  /** Ada sesi Supabase tersimpan di peramban ini (tanpa memuat pustakanya). */
  function hasStoredSession() {
    try {
      return Object.keys(localStorage).some((k) => /^sb-.+-auth-token$/.test(k));
    } catch (e) { return false; }
  }

  function emit() {
    listeners.forEach((fn) => { try { fn(state); } catch (e) { console.error(e); } });
  }

  function applySession(user, profile) {
    const changed = (state.user && state.user.id) !== (user && user.id)
      || JSON.stringify(state.profile) !== JSON.stringify(profile)
      || (state.user && user && (state.user.name !== user.name || state.user.avatar !== user.avatar));
    state.user = user;
    state.profile = profile;
    if (changed && state.ready) emit();
  }

  async function endDeletedSession() {
    pending = null;
    clearTimeout(saveTimer);
    let purged = false;
    if (adapter.client) {
      purged = await adapter.purgeOrphan();
      await adapter.client.auth.signOut({ scope: 'local' }).catch(() => {});
    }
    const msg = purged ? GONE_PURGED_MSG : GONE_MSG;
    flash(msg);
    applySession(null, null);
    return msg;
  }

  // Saat tab kembali dibuka, pastikan akunnya masih ada (paling sering 5 menit sekali).
  let lastCheck = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !state.user || adapter.name !== 'supabase') return;
    if (Date.now() - lastCheck < 5 * 60 * 1000) return;
    lastCheck = Date.now();
    global.Auth.refreshProfile().catch(() => {});
  });

  const ready = (async () => {
    try {
      const r = await adapter.init();
      if (r) { state.user = r.user; state.profile = r.profile; }
    } catch (e) {
      state.error = e.message;
      console.warn('Selaras: layanan akun tidak siap.', e.message);
    }
    state.ready = true;
    emit();
    return state;
  })();

  function requireUser() {
    if (!state.user) throw new AuthError('Kamu perlu masuk dulu.', 'auth');
    return state.user;
  }

  /** Paket aktif dengan memperhitungkan masa berlaku. */
  function activePlan() {
    const p = state.profile;
    if (!state.user || !p || !p.plan || p.plan === 'free') return 'free';
    if (p.plan_until && new Date(p.plan_until).getTime() < Date.now()) return 'free';
    return p.plan;
  }

  let saveTimer = null;
  let pending = null;
  function flushProgress() {
    if (!pending || !state.user) return Promise.resolve();
    const { user, data } = pending;
    pending = null;
    clearTimeout(saveTimer);
    return adapter.saveProgress(user, data).catch((e) => console.warn('Selaras: gagal menyimpan progres ke akun.', e.message));
  }
  global.addEventListener('pagehide', flushProgress);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushProgress(); });

  global.Auth = {
    AuthError,
    ready,
    state,
    config: CFG,
    isLocalMode: () => adapter.name === 'local',
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    user: () => state.user,
    plan: activePlan,
    planInfo: (id) => planById(id || activePlan()),
    planUntil: () => (activePlan() === 'free' ? null : state.profile.plan_until),
    /** Paket tanpa tanggal kedaluwarsa (Lifetime). */
    isLifetime: () => !!planById(activePlan()).lifetime,
    canAccessLevel(levelId) {
      if (CFG.freeLevels.includes(levelId)) return true;
      return activePlan() !== 'free';
    },
    validEmail,
    passwordIssues,
    passwordScore,

    async signUp({ name, email, password }) {
      email = normEmail(email);
      name = String(name || '').trim().slice(0, 80);
      if (!name) throw new AuthError('Isi nama kamu.', 'name');
      if (!validEmail(email)) throw new AuthError('Format email belum benar.', 'email');
      const issues = passwordIssues(password);
      if (issues.length) throw new AuthError('Kata sandi harus ' + issues.join(', ') + '.', 'weak');
      const r = await adapter.signUp({ name, email, password });
      if (r.user) applySession(r.user, r.profile);
      return r;
    },

    async signIn({ email, password }) {
      email = normEmail(email);
      if (!validEmail(email)) throw new AuthError('Format email belum benar.', 'email');
      if (!password) throw new AuthError('Isi kata sandi.', 'password');
      const r = await adapter.signIn({ email, password });
      applySession(r.user, r.profile);
      return r;
    },

    async signOut() {
      await flushProgress();
      await adapter.signOut();
      markRecovery(false);
      applySession(null, null);
    },

    async resetPassword(email) {
      email = normEmail(email);
      if (!validEmail(email)) throw new AuthError('Format email belum benar.', 'email');
      await adapter.resetPassword(email);
    },

    /** Login Google tersedia bila mode Supabase dan provider Google aktif di dasbor. */
    async googleAvailable() {
      if (!adapter.providerEnabled) return false;
      try { return await adapter.providerEnabled('google'); } catch (e) { return false; }
    },

    async signInWithGoogle(returnTo) {
      if (!adapter.signInWithGoogle) throw new AuthError('Tidak tersedia di mode pratinjau lokal.', 'local');
      await adapter.signInWithGoogle(returnTo);
    },

    /** Kirim ulang email konfirmasi pendaftaran (hanya mode Supabase). */
    async resendConfirmation(email) {
      email = normEmail(email);
      if (!validEmail(email)) throw new AuthError('Format email belum benar.', 'email');
      if (!adapter.resendConfirmation) throw new AuthError('Tidak tersedia di mode pratinjau lokal.', 'local');
      await adapter.resendConfirmation(email);
    },

    async setNewPassword(password) {
      const issues = passwordIssues(password);
      if (issues.length) throw new AuthError('Kata sandi harus ' + issues.join(', ') + '.', 'weak');
      await adapter.setNewPassword(password);
      markRecovery(false);
    },

    async changePassword(current, next) {
      const user = requireUser();
      const issues = passwordIssues(next);
      if (issues.length) throw new AuthError('Kata sandi baru harus ' + issues.join(', ') + '.', 'weak');
      if (current === next) throw new AuthError('Kata sandi baru harus berbeda dari yang lama.', 'same');
      await adapter.changePassword(user, current, next);
    },

    async updateName(name) {
      const user = requireUser();
      name = String(name || '').trim().slice(0, 80);
      if (!name) throw new AuthError('Nama tidak boleh kosong.', 'name');
      const next = await adapter.updateName(user, name);
      state.user = next;
      emit();
    },

    /** avatar: data URL gambar kecil, atau '' untuk menghapus foto. */
    async updateAvatar(avatar) {
      const user = requireUser();
      if (avatar && (avatar.length > 80000 || !/^data:image\/(jpeg|png|webp);base64,/.test(avatar))) throw new AuthError('Foto ini tidak bisa dipakai. Pilih JPG, PNG, atau WebP.', 'avatar');
      state.user = await adapter.updateAvatar(user, avatar);
      emit();
    },

    /** Menampilkan atau menyembunyikan foto di papan peringkat. */
    async setAvatarPublic(on) {
      state.user = await adapter.setAvatarPublic(requireUser(), !!on);
      emit();
    },

    /** Mode uji: mengaktifkan paket tanpa pembayaran sungguhan. */
    async activateTestPlan(planId) {
      const user = requireUser();
      if (!CFG.testPayments) throw new AuthError('Pembayaran mode uji sedang dimatikan.', 'disabled');
      const profile = await adapter.setPlan(user, planId);
      state.profile = profile;
      emit();
      return profile;
    },

    /**
     * Membuat tagihan QRIS (atau mengambil tagihan terbuka yang sama). Harga dan
     * kode unik ditentukan server; pengguna membayar tepat sebesar order.amount.
     */
    async createOrder(planId) {
      requireUser();
      if (adapter.name !== 'supabase') throw new AuthError('Pembayaran butuh akun server, bukan mode pratinjau lokal.', 'local');
      if (planId === 'free' || !CFG.plans.some((p) => p.id === planId)) throw new AuthError('Paket tidak dikenal.', 'plan');
      const order = await adapter.createOrder(planId);
      if (!order || !order.id) throw new AuthError('Gagal membuat tagihan. Coba lagi.', 'order');
      return order;
    },

    /** Pengguna menyatakan sudah membayar; admin lalu mencocokkan mutasi QRIS. */
    async claimOrder(orderId) {
      requireUser();
      if (adapter.name !== 'supabase' || !/^[A-Za-z0-9-]{8,50}$/.test(orderId)) throw new AuthError('Tagihan tidak ditemukan.', 'order');
      return adapter.claimOrder(orderId);
    },

    /** Membatalkan "Saya sudah bayar" yang terlanjur ditekan: tagihan kembali menampilkan QR. */
    async unclaimOrder(orderId) {
      requireUser();
      if (adapter.name !== 'supabase' || !/^[A-Za-z0-9-]{8,50}$/.test(orderId)) throw new AuthError('Tagihan tidak ditemukan.', 'order');
      return adapter.unclaimOrder(orderId);
    },

    /** Satu order milik pengguna (RLS memastikan order orang lain tidak terbaca). */
    async order(orderId) {
      requireUser();
      if (adapter.name !== 'supabase') return null;
      if (!/^[A-Za-z0-9-]{8,50}$/.test(orderId)) return null;
      return adapter.order(orderId);
    },

    async orders(limit) {
      requireUser();
      if (adapter.name !== 'supabase') return [];
      return adapter.orders(Math.min(Math.max(limit || 5, 1), 20));
    },

    /** Mengambil ulang paket dari server (mis. setelah pembayaran lunas). */
    async refreshProfile() {
      const user = requireUser();
      if (adapter.name !== 'supabase') return state.profile;
      const p = await adapter.fetchProfile(user.id);
      if (!p) throw new AuthError(await endDeletedSession(), 'gone');
      applySession(state.user, { plan: p.plan || 'free', plan_until: p.plan_until || null });
      return state.profile;
    },

    /** Pesan singkat dari proses masuk (mis. "Email terkonfirmasi"), sekali baca. */
    takeFlash() {
      try {
        const m = sessionStorage.getItem(FLASH_KEY);
        sessionStorage.removeItem(FLASH_KEY);
        return m;
      } catch (e) { return null; }
    },

    /**
     * Mungkinkah ada pengguna yang sedang masuk? false berarti pasti tamu, jadi
     * aplikasi bisa langsung tampil tanpa menunggu layanan akun.
     */
    maybeSignedIn() {
      if (adapter.name !== 'supabase') return true;
      if (/[?&](code|token_hash|error_description)=/.test(location.search)) return true;
      return hasStoredSession();
    },

    /** Semua data milik pengguna dalam satu objek JSON (untuk diunduh). */
    async exportData() {
      const user = requireUser();
      await flushProgress();
      return adapter.exportData(user);
    },

    /** Menghapus akun beserta seluruh datanya. Tidak bisa dibatalkan. */
    async deleteAccount(password) {
      const user = requireUser();
      if (user.hasPassword !== false && !password) throw new AuthError('Isi kata sandi untuk konfirmasi.', 'password');
      if (user.hasPassword === false && normEmail(password) !== normEmail(user.email)) throw new AuthError('Ketik alamat email akunmu untuk konfirmasi.', 'confirm');
      pending = null;
      clearTimeout(saveTimer);
      await adapter.deleteAccount(user, password);
      try {
        Object.keys(localStorage)
          .filter((k) => k.includes(user.id))
          .forEach((k) => localStorage.removeItem(k));
      } catch (e) { /* abaikan */ }
      applySession(null, null);
      emit();
    },

    loadProgress() { return state.user ? adapter.loadProgress(state.user) : Promise.resolve(null); },
    queueProgress(data) {
      if (!state.user) return;
      pending = { user: state.user, data: JSON.parse(JSON.stringify(data)) };
      clearTimeout(saveTimer);
      saveTimer = setTimeout(flushProgress, 900);
    },
    flushProgress,

    /* ---------- Sertifikat ---------- */

    /** Sertifikat milik pengguna yang sedang masuk, urut dari yang terlama. */
    async certificates() {
      const user = requireUser();
      if (adapter.name !== 'supabase') return readJSON(LOCAL_CERTS, []).filter((c) => c.uid === user.id).map(publicCert);
      const { data, error } = await adapter.client.from('certificates').select('code, kind, full_name, score, total, issued_at').order('issued_at');
      if (error) throw certError(error);
      return data || [];
    },

    /**
     * Menerbitkan sertifikat. Server memeriksa ulang syaratnya (pelajaran selesai,
     * nilai ujian, paket), jadi progres terbaru dikirim dulu.
     */
    async issueCertificate(kind, score, total) {
      const user = requireUser();
      if (!CERT_KIND.test(kind)) throw new AuthError('Jenis sertifikat tidak dikenal.', 'cert');
      if (adapter.name !== 'supabase') {
        const all = readJSON(LOCAL_CERTS, []);
        const old = all.find((c) => c.uid === user.id && c.kind === kind);
        if (old) return publicCert(old);
        const name = String(user.name || '').trim();
        if (!name) throw new AuthError(CERT_MSG.name, 'name');
        const hex = toHex(crypto.getRandomValues(new Uint8Array(5)).buffer).toUpperCase();
        const rec = { uid: user.id, code: `SLR-${hex.slice(0, 5)}-${hex.slice(5, 10)}`, kind, full_name: name.slice(0, 80), score: CERT_TAMAT.includes(kind) ? null : score, total: CERT_TAMAT.includes(kind) ? null : total, issued_at: new Date().toISOString() };
        all.push(rec);
        writeJSON(LOCAL_CERTS, all);
        return publicCert(rec);
      }
      await flushProgress();
      const { data, error } = await adapter.client.rpc('issue_certificate', { p_kind: kind, p_score: score, p_total: total });
      if (error) throw certError(error);
      return data;
    },

    /** Isi sertifikat dari kodenya, untuk siapa pun (tanpa masuk). null bila tidak ada. */
    async verifyCertificate(code) {
      await ready;
      const c = String(code || '').trim().toUpperCase();
      if (!CERT_CODE.test(c)) return null;
      if (adapter.name !== 'supabase') {
        const rec = readJSON(LOCAL_CERTS, []).find((x) => x.code === c);
        return rec ? publicCert(rec) : null;
      }
      const { data, error } = await adapter.client.rpc('verify_certificate', { p_code: c });
      if (error) throw certError(error);
      return data || null;
    },
    certCode: CERT_CODE,

    /** Testimoni yang sudah disetujui admin, untuk beranda. [] bila belum ada atau patch belum dijalankan. */
    async publicTestimonials() {
      await ready;
      if (adapter.name !== 'supabase') return [];
      const { data, error } = await adapter.client.rpc('public_testimonials');
      return error ? [] : data || [];
    },

    /** Sisa kuota promo untuk pengunjung ini. 0 bila tidak ada promo atau patch belum dijalankan. */
    async promoLeft() {
      await ready;
      if (adapter.name !== 'supabase' || !this.config.promo) return 0;
      const { data, error } = await adapter.client.rpc('promo_left');
      return error ? 0 : Number(data) || 0;
    },

    /** Memanggil fungsi database (RPC). Hanya untuk mode Supabase dan pengguna yang masuk. */
    async rpc(fn, args) {
      if (adapter.name !== 'supabase') throw new AuthError('Fitur ini butuh server.', 'local');
      requireUser();
      const { data, error } = await adapter.client.rpc(fn, args || {});
      if (error) throw mapSupabaseError(error);
      return data;
    },
  };
})(window);
