/*
 * Efek suara kecil, dibuat langsung oleh browser tanpa berkas audio.
 * Bawaannya mati. Pengguna menyalakannya lewat tombol di footer atau pencarian.
 */
(function (global) {
  const KUNCI = 'xlbelajar:suara';
  let nyala = false; let ctx = null;
  try { nyala = localStorage.getItem(KUNCI) === '1'; } catch (e) { /* penyimpanan ditutup: tetap mati */ }

  /** Satu nada: frekuensi awal, mulai (detik), lama, kencang, bentuk gelombang, frekuensi akhir. */
  function nada(f, mulai, lama, kencang, bentuk = 'sine', akhir = f) {
    const t = ctx.currentTime + mulai; const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = bentuk; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(akhir, t + lama);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(kencang, t + Math.min(0.012, lama / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + lama);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + lama + 0.02);
  }
  const TANGGA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
  const BUNYI = {
    klik: () => nada(1250, 0, 0.045, 0.05, 'sine', 880),
    benar: () => { nada(659.25, 0, 0.16, 0.09, 'triangle'); nada(987.77, 0.09, 0.3, 0.09, 'triangle'); },
    salah: () => nada(220, 0, 0.2, 0.1, 'triangle', 174.61),
    selesai: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => nada(f, i * 0.1, i === 3 ? 0.7 : 0.26, 0.09, 'triangle')),
    // Titik-titik yang mendarat: rintik nada dari rendah ke tinggi selama titik terbang.
    terbang: () => { for (let i = 0; i < 14; i++) nada(TANGGA[Math.min(7, Math.floor(i / 2) + (i % 3 === 0 ? 1 : 0))], 0.32 + i * 0.055, 0.12, 0.022); },
  };

  function main(nama) {
    const A = global.AudioContext || global.webkitAudioContext;
    // Sebelum halaman disentuh, browser menahan suara dan akan membunyikannya terlambat.
    if (!nyala || !A || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return;
    try { ctx = ctx || new A(); if (ctx.state === 'suspended') ctx.resume(); BUNYI[nama](); } catch (e) { /* perangkat tanpa keluaran suara */ }
  }
  function atur(on) {
    nyala = on; try { localStorage.setItem(KUNCI, on ? '1' : '0'); } catch (e) { /* abaikan */ }
    main('benar');
  }
  global.SelarasSuara = { main, atur, nyala: () => nyala };
})(window);
