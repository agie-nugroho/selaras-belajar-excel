/*
 * Dijalankan paling awal (di <head>) supaya tema dan pengaturan animasi sudah
 * terpasang sebelum halaman digambar, tanpa kedipan. Berkas terpisah (bukan
 * skrip inline) agar Content-Security-Policy bisa melarang skrip inline.
 */
(function () {
  'use strict';
  var root = document.documentElement;
  var read = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };

  root.dataset.motion = read('xlbelajar:motion') === 'reduce' ? 'reduce' : 'full';

  var theme = read('xlbelajar:theme');
  if (theme !== 'dark' && theme !== 'light') {
    theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  root.dataset.theme = theme;
})();
