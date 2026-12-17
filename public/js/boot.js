/*
 * Dijalankan paling awal (di <head>) supaya tema dan pengaturan animasi sudah
 * terpasang sebelum halaman digambar, tanpa kedipan. Berkas terpisah (bukan
 * skrip inline) agar Content-Security-Policy bisa melarang skrip inline.
 */
(function () {
  'use strict';
  var root = document.documentElement;
  var read = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };

  // Pilihan di footer menang; kalau belum pernah memilih, ikuti setelan perangkat.
  var motion = read('xlbelajar:motion');
  if (motion !== 'reduce' && motion !== 'full') {
    motion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'reduce' : 'full';
  }
  root.dataset.motion = motion;

  var theme = read('xlbelajar:theme');
  if (theme !== 'dark' && theme !== 'light') {
    theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  root.dataset.theme = theme;
})();
