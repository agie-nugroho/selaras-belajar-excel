/*
 * "Sela", maskot Selaras: sebuah sel lembar kerja yang hidup. Bingkai lime di
 * sekelilingnya adalah kursor seleksi, dan kotak kecil di sudut kanan bawah
 * adalah fill handle. Semua digambar sebagai SVG supaya tajam di ukuran apa pun.
 *
 * Teman Sela: "Seqi" (tabung database, Selaras SQL) dan "Kardi" (kardus,
 * Selaras Supply Chain). Ketiganya berbagi pose dan wajah yang sama.
 *
 * Mascot.svg(pose, opts)  -> SVG karakter (pose: wave, point, think, cheer; opts.who: sela, seqi, kardi)
 * Mascot.figure(pose,who) -> isi SVG 128 x 128 tanpa pembungkus, dipakai js/covers.js
 * Mascot.levelArt(id)     -> ilustrasi kartu level (pemula, menengah, mahir)
 * Mascot.scene(kind)      -> maskot + properti untuk kepala halaman
 * Mascot.badge(icon)      -> medali pencapaian bergambar Sela
 */
(function (global) {
  'use strict';

  const C = {
    body: '#1E7A52', bodyDark: '#14573A', face: '#F4FBF0', ink: '#10261B',
    lime: '#C8F169', cheek: '#F6B9A6', paper: '#FFFDF7', line: '#D9E4DA',
  };

  const ARMS = {
    wave: `<path d="M24 64 Q12 62 10 74" stroke="${C.bodyDark}" stroke-width="7" stroke-linecap="round" fill="none"/>
           <path d="M96 58 Q110 48 108 30" stroke="${C.bodyDark}" stroke-width="7" stroke-linecap="round" fill="none"/>
           <circle cx="108" cy="28" r="6" fill="${C.body}"/>`,
    point: `<path d="M24 64 Q12 62 10 74" stroke="${C.bodyDark}" stroke-width="7" stroke-linecap="round" fill="none"/>
            <path d="M96 62 Q108 62 116 56" stroke="${C.bodyDark}" stroke-width="7" stroke-linecap="round" fill="none"/>
            <circle cx="117" cy="55" r="6" fill="${C.body}"/>`,
    think: `<path d="M24 64 Q12 62 10 74" stroke="${C.bodyDark}" stroke-width="7" stroke-linecap="round" fill="none"/>
            <path d="M96 66 Q104 80 86 80" stroke="${C.bodyDark}" stroke-width="7" stroke-linecap="round" fill="none"/>
            <circle cx="84" cy="80" r="6" fill="${C.body}"/>`,
    cheer: `<path d="M24 58 Q10 48 12 30" stroke="${C.bodyDark}" stroke-width="7" stroke-linecap="round" fill="none"/>
            <circle cx="12" cy="28" r="6" fill="${C.body}"/>
            <path d="M96 58 Q110 48 108 30" stroke="${C.bodyDark}" stroke-width="7" stroke-linecap="round" fill="none"/>
            <circle cx="108" cy="28" r="6" fill="${C.body}"/>`,
  };

  const FACES = {
    wave: `<path d="M53 63 Q60 70 67 63" stroke="${C.ink}" stroke-width="3" stroke-linecap="round" fill="none"/>`,
    point: `<path d="M53 63 Q60 70 67 63" stroke="${C.ink}" stroke-width="3" stroke-linecap="round" fill="none"/>`,
    think: `<path d="M54 65 H66" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>`,
    cheer: `<path d="M52 61 Q60 72 68 61 Z" fill="${C.ink}"/>`,
  };

  const eyes = `<g class="mt"><circle cx="48" cy="54" r="5.5" fill="${C.ink}"/><circle cx="72" cy="54" r="5.5" fill="${C.ink}"/>
      <circle cx="50" cy="52" r="1.8" fill="#fff"/><circle cx="74" cy="52" r="1.8" fill="#fff"/></g>
      <circle cx="39" cy="64" r="4" fill="${C.cheek}" opacity="0.75"/><circle cx="81" cy="64" r="4" fill="${C.cheek}" opacity="0.75"/>`;

  // Teman Sela. Lengan dan kaki memakai rangka yang sama, hanya warnanya diganti.
  const FRIENDS = {
    seqi: {
      body: '#3F86E8', dark: '#1F4F9E',
      draw: (face) => `
        <path d="M22 26 V88 A38 13 0 0 0 98 88 V26 Z" fill="#3F86E8"/>
        <path d="M84 37 V99 Q98 95 98 88 V26 Q98 33 84 37 Z" fill="#1F4F9E" opacity="0.35"/>
        <ellipse cx="60" cy="26" rx="38" ry="13" fill="#A9DBFF"/>
        <ellipse cx="60" cy="26" rx="24" ry="7" fill="#3F86E8" opacity="0.35"/>
        <path d="M22 84 A38 13 0 0 0 98 84" fill="none" stroke="#A9DBFF" stroke-width="3"/>
        <rect x="30" y="44" width="60" height="40" rx="14" fill="#F3F9FF"/>
        <g transform="translate(0 6)">${face}</g>`,
    },
    kardi: {
      body: '#E2A04A', dark: '#9A6220',
      draw: (face) => `
        <path d="M22 34 L10 22 L46 18 L58 32 Z" fill="#C98634"/>
        <path d="M98 34 L110 22 L74 18 L62 32 Z" fill="#C98634"/>
        <rect x="20" y="30" width="80" height="74" rx="9" fill="#E2A04A"/>
        <path d="M86 30 H91 A9 9 0 0 1 100 39 V95 A9 9 0 0 1 91 104 H86 Z" fill="#9A6220" opacity="0.28"/>
        <rect x="52" y="30" width="16" height="13" fill="#FFE3A8"/>
        <rect x="30" y="42" width="60" height="40" rx="14" fill="#FFFAF0"/>
        <g transform="translate(0 4)">${face}</g>
        <path d="M34 98 V89 M30.5 92.5 L34 89 L37.5 92.5 M46 98 V89 M42.5 92.5 L46 89 L49.5 92.5" stroke="#7A4C14" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
    },
  };

  // Di panel berwarna, CSS mengisi --limb dan --hand supaya lengan dan kaki tidak tenggelam di latarnya.
  const limbs = (t, dark, body) => t.split(C.bodyDark).join(`var(--limb, ${dark})`).split(C.body).join(`var(--hand, ${body})`);

  /** Karakter dalam koordinat 0..128 (tanpa elemen <svg> pembungkus). */
  function figure(pose, who) {
    const p = ARMS[pose] ? pose : 'wave';
    const f = FRIENDS[who];
    if (f) {
      return limbs(`<ellipse cx="60" cy="122" rx="30" ry="4" fill="${C.ink}" opacity="0.12"/>
        <rect x="40" y="98" width="12" height="20" rx="6" fill="${C.bodyDark}"/><rect x="68" y="98" width="12" height="20" rx="6" fill="${C.bodyDark}"/>
        <g class="ma">${ARMS[p]}</g>`, f.dark, f.body) + f.draw(eyes + FACES[p]);
    }
    return `
      <ellipse cx="60" cy="122" rx="30" ry="4" fill="${C.ink}" opacity="0.12"/>
      ${limbs(`<rect x="40" y="100" width="12" height="18" rx="6" fill="${C.bodyDark}"/>
      <rect x="68" y="100" width="12" height="18" rx="6" fill="${C.bodyDark}"/>
      <g class="ma">${ARMS[p]}</g>`, C.bodyDark, C.body)}
      <rect x="16" y="12" width="88" height="92" rx="24" fill="none" stroke="${C.lime}" stroke-width="4"/>
      <rect x="22" y="18" width="76" height="80" rx="19" fill="${C.body}"/>
      <path d="M22.7 32 A19 19 0 0 1 41 18 H79 A19 19 0 0 1 97.3 32 Z" fill="${C.bodyDark}" opacity="0.55"/>
      <text x="60" y="29" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9" font-weight="500" fill="${C.lime}">fx</text>
      <rect x="30" y="36" width="60" height="44" rx="13" fill="${C.face}"/>
      ${eyes}
      ${FACES[p]}
      <rect x="97" y="97" width="12" height="12" rx="2" fill="${C.lime}" stroke="${C.ink}" stroke-width="2"/>`;
  }

  // Tangan yang menutup mata saat kata sandi diketik. Posisinya mengikuti wajah tiap karakter.
  const TUTUP = [['kardi', 'wave', 4, '#E2A04A', '#9A6220'], ['sela', 'cheer', 0, C.body, C.bodyDark], ['seqi', 'point', 6, '#3F86E8', '#1F4F9E']];

  /** Kardi, Sela, dan Seqi di atas formulir akun. Kapan mata ditutup diatur CSS (.auth-trio). */
  function trio() {
    return `<div class="auth-trio" aria-hidden="true">${TUTUP.map(([who, pose, dy, warna, gelap]) => svg(pose, { who }).replace('</svg>', `<g class="mh"><g transform="translate(0 ${dy})">
      ${[['M21 72 Q20 52 46 55', 48], ['M99 72 Q100 52 74 55', 72]].map(([d, x]) => `<path d="${d}" stroke="${gelap}" stroke-width="7" stroke-linecap="round" fill="none"/><rect x="${x - 12}" y="43" width="24" height="21" rx="10" fill="${warna}"/><path d="M${x - 4} 44 v8 M${x + 4} 44 v8" stroke="${gelap}" stroke-width="2" stroke-linecap="round"/>`).join('')}</g></g></svg>`)).join('')}</div>`;
  }

  function svg(pose = 'wave', opts = {}) {
    const cls = opts.className ? ` class="${opts.className}"` : '';
    const label = opts.label ? `role="img" aria-label="${opts.label}"` : 'aria-hidden="true"';
    return `<svg${cls} viewBox="0 0 128 128" ${label} focusable="false">${figure(pose, opts.who)}</svg>`;
  }

  /* ---------- Ilustrasi kartu level (320 x 180) ---------- */
  const bg = (tint) => `
    <rect width="320" height="180" fill="${tint}"/>
    <g stroke="${C.ink}" stroke-opacity="0.06" stroke-width="1">
      ${Array.from({ length: 11 }, (_, i) => `<path d="M${i * 32} 0V180"/>`).join('')}
      ${Array.from({ length: 7 }, (_, i) => `<path d="M0 ${i * 30}H320"/>`).join('')}
    </g>`;

  const cell = (x, y, w, h, fill, text, o = {}) => `
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${C.line}"/>
    ${text ? `<text x="${o.right ? x + w - 6 : x + 6}" y="${y + h / 2 + 4}" text-anchor="${o.right ? 'end' : 'start'}" font-family="${o.mono ? 'Geist Mono, monospace' : 'Figtree, sans-serif'}" font-size="${o.size || 10}" font-weight="${o.bold ? 700 : 500}" fill="${o.color || C.ink}">${text}</text>` : ''}`;

  const ART = {
    pemula: () => `${bg('#EEF7E6')}
      <g transform="translate(26 30)">
        <rect x="-6" y="-6" width="160" height="128" rx="10" fill="${C.paper}" stroke="${C.line}"/>
        ${cell(0, 0, 148, 20, '#fff', '=SUM(B1:B3)', { mono: true, size: 10, color: C.body, bold: true })}
        ${[['Kopi', '12'], ['Teh', '20'], ['Susu', '9']].map(([a, b], i) => cell(0, 26 + i * 20, 74, 20, '#fff', a) + cell(74, 26 + i * 20, 74, 20, '#fff', b, { right: true })).join('')}
        ${cell(0, 92, 74, 20, '#fff', 'Total', { bold: true })}
        ${cell(74, 92, 74, 20, '#FFF6C8', '41', { right: true, bold: true })}
        <rect x="73" y="91" width="76" height="22" fill="none" stroke="${C.body}" stroke-width="2.5"/>
      </g>
      <g transform="translate(192 40) scale(0.98)">${figure('point')}</g>`,
    menengah: () => `${bg('#FDF3DF')}
      <g transform="translate(30 26)">
        <rect x="58" y="34" width="8" height="100" rx="3" fill="#8A6A3A"/>
        <path d="M18 40 H96 L110 52 L96 64 H18 Z" fill="${C.body}"/>
        <text x="58" y="56" text-anchor="middle" font-family="Geist Mono, monospace" font-size="12" font-weight="700" fill="${C.lime}">=IF(…)</text>
        <path d="M110 76 H30 L16 88 L30 100 H110 Z" fill="#fff" stroke="${C.line}"/>
        <text x="66" y="92" text-anchor="middle" font-family="Figtree, sans-serif" font-size="11" font-weight="700" fill="${C.ink}">"Lulus" / "Ulang"</text>
        <rect x="40" y="106" width="44" height="22" rx="11" fill="${C.lime}"/>
        <text x="62" y="121" text-anchor="middle" font-family="Figtree, sans-serif" font-size="10" font-weight="700" fill="${C.ink}">LOGIKA</text>
      </g>
      <g transform="translate(192 40) scale(0.98)">${figure('think')}</g>`,
    mahir: () => `${bg('#E4F1EC')}
      <g transform="translate(26 26)">
        <rect x="-4" y="-4" width="160" height="132" rx="10" fill="${C.paper}" stroke="${C.line}"/>
        <path d="M14 112 H146" stroke="${C.ink}" stroke-opacity="0.3"/>
        ${[34, 52, 46, 70, 88].map((h, i) => `<rect x="${20 + i * 26}" y="${112 - h}" width="16" height="${h}" rx="3" fill="${i === 4 ? C.body : '#9CCFB2'}"/>`).join('')}
        <path d="M28 70 L54 54 L80 60 L106 38 L132 20" fill="none" stroke="#E0A43A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="132" cy="20" r="5" fill="#E0A43A"/>
        <text x="14" y="14" font-family="Geist Mono, monospace" font-size="10" font-weight="700" fill="${C.body}">FILTER · SORT</text>
      </g>
      <g transform="translate(192 40) scale(0.98)">${figure('cheer')}</g>`,
  };

  function levelArt(id) {
    const draw = ART[id] || ART.pemula;
    return `<svg class="lv-art" viewBox="0 0 320 180" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">${draw()}</svg>`;
  }

  /* ---------- Adegan kecil untuk kepala halaman (220 x 150) ---------- */
  const PROPS = {
    latihan: `<g transform="translate(8 36)">
        <rect width="92" height="74" rx="10" fill="${C.paper}" stroke="${C.line}"/>
        <rect x="10" y="10" width="72" height="14" rx="4" fill="#fff" stroke="${C.line}"/>
        <text x="16" y="21" font-family="Geist Mono, monospace" font-size="9" font-weight="700" fill="${C.body}">=COUNTIF(</text>
        <rect x="10" y="32" width="34" height="12" rx="3" fill="#EEF7E6"/><rect x="48" y="32" width="34" height="12" rx="3" fill="#EEF7E6"/>
        <rect x="10" y="48" width="34" height="12" rx="3" fill="#EEF7E6"/><rect x="48" y="48" width="34" height="12" rx="3" fill="${C.lime}"/>
        <path d="M55 54 l4 4 l8 -8" stroke="${C.ink}" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      </g>`,
    tantangan: `<g transform="translate(18 34)">
        <path d="M18 8 H62 V30 A22 22 0 0 1 18 30 Z" fill="#F2C14E" stroke="#B8862A" stroke-width="2"/>
        <path d="M18 14 H8 A10 10 0 0 0 20 34 M62 14 H72 A10 10 0 0 1 60 34" stroke="#B8862A" stroke-width="3" fill="none"/>
        <rect x="34" y="52" width="12" height="14" fill="#B8862A"/>
        <rect x="22" y="66" width="36" height="10" rx="3" fill="${C.bodyDark}"/>
        <text x="40" y="34" text-anchor="middle" font-family="Figtree, sans-serif" font-size="15" font-weight="700" fill="#7A5514">XP</text>
        <path d="M78 6 l3 6 6 1 -4.5 4 1 6 -5.5 -3 -5.5 3 1 -6 -4.5 -4 6 -1 z" fill="${C.lime}" stroke="${C.ink}" stroke-width="1.2"/>
      </g>`,
    referensi: `<g transform="translate(6 40)">
        <path d="M4 10 Q26 2 50 10 V74 Q26 66 4 74 Z" fill="#fff" stroke="${C.line}" stroke-width="1.5"/>
        <path d="M50 10 Q74 2 96 10 V74 Q74 66 50 74 Z" fill="#fff" stroke="${C.line}" stroke-width="1.5"/>
        <path d="M50 10 V74" stroke="${C.body}" stroke-width="2"/>
        <text x="12" y="30" font-family="Geist Mono, monospace" font-size="9" font-weight="700" fill="${C.body}">SUM</text>
        <path d="M12 38 H42 M12 46 H36 M12 54 H40" stroke="${C.line}" stroke-width="3" stroke-linecap="round"/>
        <text x="58" y="30" font-family="Geist Mono, monospace" font-size="9" font-weight="700" fill="#2F6F9A">Ctrl+T</text>
        <path d="M58 38 H88 M58 46 H80 M58 54 H86" stroke="${C.line}" stroke-width="3" stroke-linecap="round"/>
      </g>`,
    dataset: `<g transform="translate(16 30)">
        <ellipse cx="40" cy="12" rx="36" ry="10" fill="#D9ECF7" stroke="#2F6F9A" stroke-width="2"/>
        <path d="M4 12 V68 A36 10 0 0 0 76 68 V12" fill="#EAF4FA" stroke="#2F6F9A" stroke-width="2"/>
        <path d="M4 31 A36 10 0 0 0 76 31 M4 50 A36 10 0 0 0 76 50" fill="none" stroke="#2F6F9A" stroke-width="2"/>
        <text x="40" y="44" text-anchor="middle" font-family="Geist Mono, monospace" font-size="10" font-weight="700" fill="#2F6F9A">.csv</text>
      </g>`,
  };
  PROPS.query = `<g transform="translate(4 34)">
        <rect width="98" height="82" rx="10" fill="#fff" stroke="#BBD3EE" stroke-width="1.5"/>
        <g font-family="Geist Mono, monospace" font-size="9" font-weight="700">
          <circle cx="15" cy="18" r="8" fill="#1D5FC4"/><text x="15" y="21.2" text-anchor="middle" fill="#fff">1</text><text x="30" y="21.2" fill="#1D5FC4">FROM</text>
          <circle cx="15" cy="41" r="8" fill="#1D5FC4"/><text x="15" y="44.2" text-anchor="middle" fill="#fff">2</text><text x="30" y="44.2" fill="#1D5FC4">WHERE</text>
          <circle cx="15" cy="64" r="8" fill="#1D5FC4"/><text x="15" y="67.2" text-anchor="middle" fill="#fff">3</text><text x="30" y="67.2" fill="#1D5FC4">SELECT</text>
        </g>
        <path d="M15 27 V32 M15 50 V55" stroke="#1D5FC4" stroke-width="2" stroke-linecap="round"/>
      </g>`;
  PROPS.stok = `<g transform="translate(4 30)">
        <path d="M4 0 V88 M98 0 V88" stroke="#4A4E5A" stroke-width="4" stroke-linecap="round"/>
        <path d="M4 40 H98 M4 84 H98" stroke="#4A4E5A" stroke-width="4"/>
        <g fill="#FFD666" stroke="#A87800" stroke-width="1.5"><rect x="12" y="14" width="24" height="24" rx="3"/><rect x="39" y="14" width="24" height="24" rx="3"/><rect x="66" y="14" width="24" height="24" rx="3"/><rect x="12" y="58" width="24" height="24" rx="3"/></g>
        <g fill="none" stroke="#A87800" stroke-width="1.5" stroke-dasharray="3 3"><rect x="39" y="58" width="24" height="24" rx="3"/><rect x="66" y="58" width="24" height="24" rx="3"/></g>
        <path d="M21 14 v7 h6 v-7 M48 14 v7 h6 v-7 M75 14 v7 h6 v-7 M21 58 v7 h6 v-7" fill="none" stroke="#A87800" stroke-width="1.5"/>
      </g>`;
  PROPS.harian = `<g transform="translate(6 38)">
        <rect width="96" height="78" rx="10" fill="#fff" stroke="${C.line}" stroke-width="1.5"/>
        <path d="M0 22 V10 A10 10 0 0 1 10 0 H86 A10 10 0 0 1 96 10 V22 Z" fill="${C.ink}"/>
        <path d="M24 -6 V8 M72 -6 V8" stroke="${C.lime}" stroke-width="4" stroke-linecap="round"/>
        ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => `<rect x="${9 + (i % 4) * 20.5}" y="${29 + Math.floor(i / 4) * 15}" width="17" height="11" rx="2.5" fill="${i < 6 ? '#BFE3B0' : i === 6 ? C.lime : '#EEF2EF'}"${i === 6 ? ` stroke="${C.ink}" stroke-width="1.6"` : ''}/>`).join('')}
      </g>`;
  PROPS.komunitas = `<g transform="translate(2 40)">
        <rect x="0" y="46" width="32" height="34" rx="4" fill="#fff" stroke="${C.line}" stroke-width="1.5"/>
        <rect x="35" y="26" width="32" height="54" rx="4" fill="${C.lime}" stroke="${C.ink}" stroke-width="1.5"/>
        <rect x="70" y="56" width="32" height="24" rx="4" fill="#fff" stroke="${C.line}" stroke-width="1.5"/>
        <g font-family="Figtree, sans-serif" font-size="15" font-weight="700" fill="${C.ink}" text-anchor="middle"><text x="16" y="69">2</text><text x="51" y="53">1</text><text x="86" y="74">3</text></g>
        <path d="M39 18 L37 2 L45 9 L51 -2 L57 9 L65 2 L63 18 Z" fill="#F2C14E" stroke="#8A5F12" stroke-width="1.5" stroke-linejoin="round"/>
      </g>`;
  PROPS.tsql = PROPS.tscm = PROPS.tantangan;
  PROPS.kunci = `<g transform="translate(14 26)">
        <path d="M20 44 V26 A21 21 0 0 1 62 26 V44" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round"/>
        <rect x="2" y="42" width="78" height="60" rx="13" fill="#F2C14E"/>
        <path d="M2 84 H80 V89 A13 13 0 0 1 67 102 H15 A13 13 0 0 1 2 89 Z" fill="#D9A32F"/>
        <circle cx="41" cy="66" r="8" fill="#4A3405"/><path d="M41 66 V83" stroke="#4A3405" stroke-width="7" stroke-linecap="round"/>
      </g>`;
  const SCENE_POSE = { kunci: 'wave', tsql: 'cheer', tscm: 'cheer', komunitas: 'cheer', harian: 'cheer', latihan: 'point', tantangan: 'cheer', referensi: 'think', dataset: 'wave', query: 'point', stok: 'point' };
  const SCENE_WHO = { query: 'seqi', stok: 'kardi', tsql: 'seqi', tscm: 'kardi' };

  /** Maskot kecil + properti halaman, untuk sisi kanan kepala halaman. */
  function scene(kind, who) {
    const prop = PROPS[kind] || '';
    return `<svg class="ph-scene" viewBox="0 0 220 150" aria-hidden="true" focusable="false">${prop}<g transform="translate(108 14) scale(0.95)">${figure(SCENE_POSE[kind] || 'wave', who || SCENE_WHO[kind])}</g></svg>`;
  }

  /* ---------- Badge pencapaian: medali dengan Sela (120 x 120) ---------- */

  // Simbol kecil (koordinat 28 x 28, putih) untuk lencana sudut.
  const GLYPH = {
    spark: '<path d="M15 3 L7 16 H13 L11 25 L21 11 H15 Z" fill="#fff"/>',
    check: '<path d="M14 3 L23 7 V13 C23 19 19 23 14 25 C9 23 5 19 5 13 V7 Z" fill="#fff"/><path d="M10 14 l3 3 l6 -6" stroke="CLR" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    trophy: '<path d="M8 4 H20 V11 A6 6 0 0 1 8 11 Z" fill="#fff"/><path d="M8 6 H4 A4 4 0 0 0 9 13 M20 6 H24 A4 4 0 0 1 19 13" stroke="#fff" stroke-width="2" fill="none"/><rect x="12" y="16" width="4" height="5" fill="#fff"/><rect x="8" y="21" width="12" height="3" rx="1" fill="#fff"/>',
    star: '<path d="M14 3 l3.3 6.8 7.4 1 -5.4 5.2 1.3 7.4 -6.6 -3.5 -6.6 3.5 1.3 -7.4 -5.4 -5.2 7.4 -1 z" fill="#fff"/>',
    flame: '<path d="M14 3 C16 8 22 10 21 17 A7 7 0 0 1 7 17 C7 13 10 11 10 7 C12 9 13 11 13 13 C15 11 15 7 14 3 Z" fill="#fff"/>',
    book: '<path d="M4 6 Q9 4 14 7 V24 Q9 21 4 23 Z M24 6 Q19 4 14 7 V24 Q19 21 24 23 Z" fill="#fff"/>',
    fx: '<text x="14" y="19" text-anchor="middle" font-family="Geist Mono, monospace" font-size="12" font-weight="700" fill="#fff">fx</text>',
    grid: '<rect x="5" y="5" width="18" height="18" rx="3" fill="#fff"/><path d="M5 11 H23 M5 17 H23 M11 5 V23 M17 5 V23" stroke="CLR" stroke-width="1.6"/><path d="M13 14 l2 2 l4 -4" stroke="CLR" stroke-width="2" fill="none" stroke-linecap="round"/>',
    key: '<circle cx="10" cy="11" r="5.5" fill="none" stroke="#fff" stroke-width="3"/><path d="M14 15 L22 23 M18 19 L20.5 16.5 M20 21 L22.5 18.5" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
    hundred: '<text x="14" y="18.5" text-anchor="middle" font-family="Geist Mono, monospace" font-size="10" font-weight="700" fill="#fff">100</text>',
    calendar: '<rect x="4" y="6" width="20" height="18" rx="3" fill="#fff"/><rect x="4" y="6" width="20" height="5" rx="2" fill="#fff"/><path d="M9 3 V8 M19 3 V8" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M8 15 H11 M13 15 H16 M18 15 H20 M8 19 H11 M13 19 H16" stroke="CLR" stroke-width="2"/>',
    cap: '<path d="M14 5 L26 11 L14 17 L2 11 Z" fill="#fff"/><path d="M7 14 V19 C10 22 18 22 21 19 V14 L14 18 Z" fill="#fff"/><path d="M24 12 V19" stroke="#fff" stroke-width="1.8"/>',
    db: '<path d="M5 7 V21 C5 23.2 9 25 14 25 C19 25 23 23.2 23 21 V7 Z" fill="#fff"/><ellipse cx="14" cy="7" rx="9" ry="3.6" fill="#fff" stroke="CLR" stroke-width="1.6"/><path d="M5 13 C5 15.2 9 17 14 17 C19 17 23 15.2 23 13 M5 18.4 C5 20.6 9 22.4 14 22.4 C19 22.4 23 20.6 23 18.4" stroke="CLR" stroke-width="1.6" fill="none"/>',
    join: '<circle cx="10" cy="14" r="6.6" fill="none" stroke="#fff" stroke-width="2.8"/><circle cx="18" cy="14" r="6.6" fill="none" stroke="#fff" stroke-width="2.8"/><path d="M14 9 C16.4 11.6 16.4 16.4 14 19 C11.6 16.4 11.6 11.6 14 9 Z" fill="#fff"/>',
    code: '<path d="M10 8 L4 14 L10 20 M18 8 L24 14 L18 20" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    chart: '<path d="M6 23 V15 M14 23 V6 M22 23 V11" stroke="#fff" stroke-width="4.4" stroke-linecap="round"/>',
    box: '<path d="M14 3 L24 8 V20 L14 25 L4 20 V8 Z" fill="#fff"/><path d="M4 8 L14 13 L24 8 M14 13 V25" stroke="CLR" stroke-width="1.8" fill="none" stroke-linejoin="round"/>',
    truck: '<path d="M2 8 H16 V20 H2 Z M17 12 H22 L26 16 V20 H17 Z" fill="#fff"/><circle cx="8" cy="21" r="3" fill="#fff" stroke="CLR" stroke-width="1.8"/><circle cx="21" cy="21" r="3" fill="#fff" stroke="CLR" stroke-width="1.8"/>',
    chain: '<rect x="3" y="10" width="13" height="8" rx="4" fill="none" stroke="#fff" stroke-width="2.8"/><rect x="12" y="10" width="13" height="8" rx="4" fill="none" stroke="#fff" stroke-width="2.8"/>',
    calc: '<rect x="5" y="3" width="18" height="22" rx="3" fill="#fff"/><path d="M9 8 H19" stroke="CLR" stroke-width="3"/><path d="M9.5 14 H10.5 M13.5 14 H14.5 M17.5 14 H18.5 M9.5 19 H10.5 M13.5 19 H14.5 M17.5 19 H18.5" stroke="CLR" stroke-width="2.4" stroke-linecap="round"/>',
    home: '<path d="M3 12 L14 4 L25 12 V24 H3 Z" fill="#fff"/><path d="M9 24 V15 H19 V24 M9 19.5 H19" stroke="CLR" stroke-width="1.8" fill="none"/>',
  };

  // Desain tiap badge: bentuk, warna, pose Sela, simbol, pita, dan hiasan.
  // shape: circle | hex | shield | burst | octa | diamond | squircle | star | flames
  const DESIGN = {
    'first-lesson': { shape: 'circle', ring: ['#5BC08A', '#1E7A52'], fill: '#E3F4DA', pose: 'wave', glyph: 'spark', ribbon: 'Mulai', rib: '#14573A' },
    'lulus-pemula': { shape: 'shield', ring: ['#4FB57E', '#1E7A52'], fill: '#E6F5DC', pose: 'cheer', glyph: 'cap', ribbon: 'Pemula', rib: '#14573A', stars: 1 },
    'lulus-menengah': { shape: 'shield', ring: ['#5A9DCB', '#245C84'], fill: '#DDEEF8', pose: 'cheer', glyph: 'cap', ribbon: 'Menengah', rib: '#1B4767', stars: 2 },
    'lulus-mahir': { shape: 'shield', ring: ['#2C5A44', '#0B3D2A'], fill: '#E9F7D2', pose: 'cheer', glyph: 'cap', ribbon: 'Mahir', rib: '#0B3D2A', stars: 3, starFill: '#C8F169' },
    tamat: { shape: 'burst', ring: ['#F2CD5C', '#B8862A'], fill: '#FBEFC9', pose: 'cheer', glyph: 'trophy', ribbon: 'Tamat', rib: '#8A5F12', laurel: true },
    'rumus-10': { shape: 'hex', ring: ['#3FB6A8', '#16786E'], fill: '#DDF4F0', pose: 'point', glyph: 'fx', ribbon: '10 rumus', rib: '#0F5A52' },
    'rumus-all': { shape: 'hex', ring: ['#7C6FD6', '#4B3FA0'], fill: '#E8E5FA', pose: 'cheer', glyph: 'grid', ribbon: 'Semua', rib: '#362C7C' },
    'mandiri-10': { shape: 'diamond', ring: ['#E07A8E', '#A8384F'], fill: '#FBE3E8', pose: 'think', glyph: 'key', ribbon: 'Mandiri', rib: '#7E2639' },
    'kuis-5': { shape: 'octa', ring: ['#E58A3A', '#B0561A'], fill: '#FDE9D6', pose: 'point', glyph: 'hundred', ribbon: '5 kuis', rib: '#853F10' },
    'streak-3': { shape: 'flames', ring: ['#D79A6A', '#9A5A2E'], fill: '#FBE5D6', pose: 'wave', glyph: 'flame', ribbon: '3 hari', rib: '#6E3D1C', flame: '#E8673C' },
    'streak-7': { shape: 'flames', ring: ['#C9D2DA', '#7D8A96'], fill: '#EEF2F5', pose: 'point', glyph: 'flame', ribbon: '7 hari', rib: '#56626D', flame: '#F0873A' },
    'streak-30': { shape: 'flames', ring: ['#F5CF4E', '#C08A12'], fill: '#FFF2C8', pose: 'cheer', glyph: 'flame', ribbon: '30 hari', rib: '#8A600A', flame: '#F2542D' },
    'hari-20': { shape: 'squircle', ring: ['#5DB4E8', '#2A7FB8'], fill: '#E0F1FB', pose: 'wave', glyph: 'calendar', ribbon: '20 hari', rib: '#1D5E8A' },
    'level-5': { shape: 'star', ring: ['#F3A64A', '#C96F12'], fill: '#FFEBD1', pose: 'cheer', glyph: 'star', ribbon: 'Level 5', rib: '#8F4D0A' },
    'level-max': { shape: 'burst', ring: ['#2E6B4E', '#0B3D2A'], fill: '#EEF9D9', pose: 'cheer', glyph: 'star', ribbon: 'Level max', rib: '#0B3D2A', crown: true, accent: '#C8F169' },
    // Selaras SQL: keluarga biru, dibawakan Seqi.
    'sql-mulai': { who: 'seqi', shape: 'squircle', ring: ['#6FA8F2', '#2B6BD0'], fill: '#E1EDFD', pose: 'wave', glyph: 'db', ribbon: 'Query 1', rib: '#164A99' },
    'sql-dasar': { who: 'seqi', shape: 'hex', ring: ['#4FA3DD', '#1D5FC4'], fill: '#DDEFFB', pose: 'point', glyph: 'cap', ribbon: 'Dasar SQL', rib: '#144384' },
    'sql-join': { who: 'seqi', shape: 'octa', ring: ['#7F8CF0', '#3F4BC4'], fill: '#E6E9FD', pose: 'think', glyph: 'join', ribbon: 'Join', rib: '#2B358F' },
    'sql-tantang': { who: 'seqi', shape: 'diamond', ring: ['#3FB9D8', '#12738F'], fill: '#DBF3F9', pose: 'point', glyph: 'code', ribbon: '10 soal', rib: '#0D5469' },
    'sql-proyek': { who: 'seqi', shape: 'shield', ring: ['#3B6FC0', '#173A75'], fill: '#DFE9F8', pose: 'cheer', glyph: 'chart', ribbon: 'Analis', rib: '#102A57' },
    'sql-tamat': { who: 'seqi', shape: 'burst', ring: ['#5B9BFF', '#123E8A'], fill: '#E3EEFF', pose: 'cheer', glyph: 'trophy', ribbon: 'Tamat SQL', rib: '#0E2F69', crown: true, accent: '#9CC6FF' },
    // Selaras Supply Chain: keluarga kuning dan arang, dibawakan Kardi.
    'scm-mulai': { who: 'kardi', shape: 'squircle', ring: ['#FFD666', '#D99A00'], fill: '#FFF4D1', pose: 'wave', glyph: 'box', ribbon: 'Kirim 1', rib: '#6B4C00' },
    'scm-dasar': { who: 'kardi', shape: 'hex', ring: ['#4A4E5A', '#26282F'], fill: '#FFF1C2', pose: 'point', glyph: 'chain', ribbon: 'Dasar SCM', rib: '#26282F' },
    'scm-stok': { who: 'kardi', shape: 'octa', ring: ['#F7B733', '#B87400'], fill: '#FFEFC7', pose: 'think', glyph: 'home', ribbon: 'Stok', rib: '#7A4D00' },
    'scm-tantang': { who: 'kardi', shape: 'diamond', ring: ['#FF9F4A', '#C25A0C'], fill: '#FFE9D4', pose: 'point', glyph: 'calc', ribbon: '10 soal', rib: '#7F3906' },
    'scm-proyek': { who: 'kardi', shape: 'shield', ring: ['#FFC527', '#26282F'], fill: '#FFF6DC', pose: 'cheer', glyph: 'truck', ribbon: 'Gudang', rib: '#26282F' },
    'scm-tamat': { who: 'kardi', shape: 'burst', ring: ['#FFD84D', '#C48A00'], fill: '#FFF3C9', pose: 'cheer', glyph: 'trophy', ribbon: 'Tamat SCM', rib: '#26282F', crown: true, accent: '#FFC527' },
  };

  // Desain lama per ikon, tetap dipakai untuk medali sertifikat.
  const BADGE = {
    spark: { shape: 'circle', ring: ['#3E9C6C', '#1E7A52'], fill: '#E3F4DA', pose: 'point', glyph: 'spark' },
    shield: { shape: 'circle', ring: ['#4F8DBA', '#2F6F9A'], fill: '#DDEEF8', pose: 'think', glyph: 'check' },
    trophy: { shape: 'circle', ring: ['#D7A443', '#B8862A'], fill: '#FBEFC9', pose: 'cheer', glyph: 'trophy' },
    star: { shape: 'circle', ring: ['#E0953A', '#C77A1E'], fill: '#FCE8CF', pose: 'cheer', glyph: 'star' },
    flame: { shape: 'circle', ring: ['#D9705A', '#C4553A'], fill: '#FBE1D8', pose: 'wave', glyph: 'flame' },
    book: { shape: 'circle', ring: ['#8670C2', '#6B54A8'], fill: '#E9E2F6', pose: 'think', glyph: 'book' },
    db: { who: 'seqi', shape: 'circle', ring: ['#5B9BFF', '#1D5FC4'], fill: '#E1EDFD', pose: 'cheer', glyph: 'db' },
    box: { who: 'kardi', shape: 'circle', ring: ['#FFD24D', '#B98300'], fill: '#FFF4D1', pose: 'cheer', glyph: 'box' },
    // Sertifikat per materi SQL (biru) dan Supply Chain (kuning, arang).
    'cert-sql-101': { who: 'seqi', shape: 'circle', ring: ['#5B9BFF', '#1D5FC4'], fill: '#E1EDFD', pose: 'wave', glyph: 'db' },
    'cert-sql-ringkas': { who: 'seqi', shape: 'hex', ring: ['#4FB3E8', '#1A6FA8'], fill: '#DDF1FB', pose: 'point', glyph: 'calc' },
    'cert-sql-join': { who: 'seqi', shape: 'octa', ring: ['#7F8CF0', '#3F4BC4'], fill: '#E6E9FD', pose: 'think', glyph: 'join' },
    'cert-sql-case': { who: 'seqi', shape: 'squircle', ring: ['#48BFD6', '#12738F'], fill: '#DBF3F9', pose: 'think', glyph: 'key' },
    'cert-sql-subquery': { who: 'seqi', shape: 'shield', ring: ['#4C7FD0', '#173A75'], fill: '#DFE9F8', pose: 'point', glyph: 'code' },
    'cert-sql-tanggal': { who: 'seqi', shape: 'circle', ring: ['#6CC0F0', '#2A7FB8'], fill: '#E0F1FB', pose: 'wave', glyph: 'calendar' },
    'cert-sql-teks': { who: 'seqi', shape: 'hex', ring: ['#9A8CF0', '#5746B8'], fill: '#ECE8FD', pose: 'point', glyph: 'book' },
    'cert-sql-window': { who: 'seqi', shape: 'octa', ring: ['#3D8BE0', '#124C96'], fill: '#DCEBFB', pose: 'think', glyph: 'grid' },
    'cert-sql-bisnis': { who: 'seqi', shape: 'burst', ring: ['#5B9BFF', '#123E8A'], fill: '#E3EEFF', pose: 'cheer', glyph: 'chart' },
    'cert-scm-dasar': { who: 'kardi', shape: 'circle', ring: ['#FFD24D', '#B98300'], fill: '#FFF4D1', pose: 'wave', glyph: 'chain' },
    'cert-scm-persediaan': { who: 'kardi', shape: 'hex', ring: ['#F7B733', '#B87400'], fill: '#FFEFC7', pose: 'point', glyph: 'box' },
    'cert-scm-gudang': { who: 'kardi', shape: 'squircle', ring: ['#5A5E6B', '#26282F'], fill: '#FFF1C2', pose: 'think', glyph: 'home' },
    'cert-scm-pembelian': { who: 'kardi', shape: 'shield', ring: ['#FF9F4A', '#C25A0C'], fill: '#FFE9D4', pose: 'point', glyph: 'check' },
    'cert-scm-kinerja': { who: 'kardi', shape: 'octa', ring: ['#FFC527', '#8A6100'], fill: '#FFF6DC', pose: 'think', glyph: 'chart' },
    'cert-scm-perencanaan': { who: 'kardi', shape: 'hex', ring: ['#6B7080', '#33363F'], fill: '#FFF4D1', pose: 'wave', glyph: 'calendar' },
    'cert-scm-distribusi': { who: 'kardi', shape: 'burst', ring: ['#FFD84D', '#C48A00'], fill: '#FFF3C9', pose: 'cheer', glyph: 'truck' },
  };

  const f1 = (n) => n.toFixed(1);
  const poly = (pts) => `M${pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join(' L')} Z`;
  const ring = (n, r, rot = -Math.PI / 2) => Array.from({ length: n }, (_, i) => {
    const a = rot + (i / n) * Math.PI * 2;
    return [60 + Math.cos(a) * r, 60 + Math.sin(a) * r];
  });

  /** Garis bentuk medali dengan "jari-jari" r di sekitar titik (60, 60). */
  function outline(shape, r) {
    const k = r / 56;
    switch (shape) {
      case 'hex': return poly(ring(6, r * 1.04, -Math.PI / 2));
      case 'octa': return poly(ring(8, r * 1.03, -Math.PI / 2 + Math.PI / 8));
      case 'diamond': return poly(ring(4, r * 1.12, -Math.PI / 2));
      case 'burst': return poly(Array.from({ length: 32 }, (_, i) => ring(32, i % 2 ? r * 0.9 : r * 1.02)[i]));
      case 'squircle': { const s = r * 0.9; return `M${f1(60 - s)} ${f1(60 - s + 22 * k)} Q${f1(60 - s)} ${f1(60 - s)} ${f1(60 - s + 22 * k)} ${f1(60 - s)} H${f1(60 + s - 22 * k)} Q${f1(60 + s)} ${f1(60 - s)} ${f1(60 + s)} ${f1(60 - s + 22 * k)} V${f1(60 + s - 22 * k)} Q${f1(60 + s)} ${f1(60 + s)} ${f1(60 + s - 22 * k)} ${f1(60 + s)} H${f1(60 - s + 22 * k)} Q${f1(60 - s)} ${f1(60 + s)} ${f1(60 - s)} ${f1(60 + s - 22 * k)} Z`; }
      case 'shield': {
        const t = 60 - r; const w = r * 0.88;
        return `M60 ${f1(t)} L${f1(60 + w)} ${f1(t + 13 * k)} V${f1(60 + 2 * k)} C${f1(60 + w)} ${f1(60 + 32 * k)} ${f1(60 + 26 * k)} ${f1(60 + 50 * k)} 60 ${f1(60 + r + 2 * k)} C${f1(60 - 26 * k)} ${f1(60 + 50 * k)} ${f1(60 - w)} ${f1(60 + 32 * k)} ${f1(60 - w)} ${f1(60 + 2 * k)} V${f1(t + 13 * k)} Z`;
      }
      default: return `M${60 - r} 60 A${r} ${r} 0 1 0 ${60 + r} 60 A${r} ${r} 0 1 0 ${60 - r} 60 Z`;
    }
  }

  const starPath = (cx, cy, R) => poly(Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? R * 0.45 : R;
    return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
  }));

  /** Pita nama di bawah medali; lebarnya mengikuti panjang teks. */
  function ribbonSVG(text, color) {
    const w = Math.min(108, 22 + text.length * 6.6); const x = 60 - w / 2;
    return `<g class="sb-ribbon">
      <path d="M${f1(x - 7)} 95 L${f1(x + 4)} 95 L${f1(x + 4)} 111 L${f1(x - 7)} 111 L${f1(x - 2)} 103 Z" fill="${color}" opacity="0.75"/>
      <path d="M${f1(x + w + 7)} 95 L${f1(x + w - 4)} 95 L${f1(x + w - 4)} 111 L${f1(x + w + 7)} 111 L${f1(x + w + 2)} 103 Z" fill="${color}" opacity="0.75"/>
      <rect x="${f1(x)}" y="91" width="${f1(w)}" height="17" rx="3" fill="${color}"/>
      <text x="60" y="103.2" text-anchor="middle" font-family="Figtree, system-ui, sans-serif" font-size="9.5" font-weight="700" letter-spacing="0.6" fill="#fff">${text.toUpperCase()}</text>
    </g>`;
  }

  let gradSeq = 0;

  /** Medali pencapaian. `key` = id pencapaian (desain khusus) atau nama ikon. */
  function badge(key, opts = {}) {
    const d = DESIGN[key] || BADGE[key] || BADGE[opts.fallback] || BADGE.star;
    const cls = `sela-badge${opts.className ? ' ' + opts.className : ''}`;
    const label = opts.label ? `role="img" aria-label="${opts.label}"` : 'aria-hidden="true"';
    const gid = `sbg${++gradSeq}`;
    const [c1, c2] = d.ring;
    const out = d.shape === 'star' || d.shape === 'flames' ? 'circle' : d.shape;
    let back = '';
    if (d.shape === 'star') {
      back = `<path d="${starPath(60, 62, 62)}" fill="url(#${gid})" stroke="${c2}" stroke-width="2" stroke-linejoin="round"/>`;
    } else if (d.shape === 'flames') {
      back = Array.from({ length: 10 }, (_, i) => `<path d="M60 -2 C67 8 70 14 60 22 C50 14 53 8 60 -2 Z" fill="${d.flame}" transform="rotate(${i * 36} 60 60)"/>`).join('');
    }
    const ticks = out === 'circle' ? `<g stroke="#fff" stroke-opacity="0.35" stroke-width="2" stroke-linecap="round">${ring(24, 50).map(([x1, y1], i) => { const [x2, y2] = ring(24, 54)[i]; return `<path d="M${f1(x1)} ${f1(y1)} L${f1(x2)} ${f1(y2)}"/>`; }).join('')}</g>` : '';
    const laurel = d.laurel ? `<g fill="${c2}" opacity="0.9">${[0, 1, 2, 3, 4].map((i) => `<ellipse cx="${18 + i * 2}" cy="${74 - i * 11}" rx="3.2" ry="6.5" transform="rotate(${-30 + i * 14} ${18 + i * 2} ${74 - i * 11})"/><ellipse cx="${102 - i * 2}" cy="${74 - i * 11}" rx="3.2" ry="6.5" transform="rotate(${30 - i * 14} ${102 - i * 2} ${74 - i * 11})"/>`).join('')}</g>` : '';
    const stars = d.stars ? Array.from({ length: d.stars }, (_, i) => `<path d="${starPath(60 + (i - (d.stars - 1) / 2) * 15, 15, 7.2)}" fill="${d.starFill || '#F6C945'}" stroke="#10261B" stroke-width="1.4" stroke-linejoin="round"/>`).join('') : '';
    const crown = d.crown ? `<path d="M44 26 L46 12 L53 19 L60 8 L67 19 L74 12 L76 26 Z" fill="${d.accent}" stroke="#10261B" stroke-width="2" stroke-linejoin="round"/><circle cx="60" cy="8" r="2.6" fill="${d.accent}" stroke="#10261B" stroke-width="1.5"/>` : '';
    const glyph = (GLYPH[d.glyph] || GLYPH.star).replace(/CLR/g, c2);
    const corner = d.stars ? '' : `<g transform="translate(80 4)"><circle cx="14" cy="14" r="15" fill="${c2}" stroke="#fff" stroke-width="3"/>${glyph}</g>`;
    const shine = `<path d="${outline(out, 46)}" fill="none" stroke="#fff" stroke-opacity="0.6" stroke-width="1.5"/>`;
    return `<svg class="${cls}" viewBox="0 0 120 120" ${label} focusable="false">
      <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
      ${d.ribbon ? '' : `<path d="M38 96 L30 118 L42 112 L48 120 L54 100 Z" fill="${c2}" opacity="0.85"/><path d="M82 96 L90 118 L78 112 L72 120 L66 100 Z" fill="${c2}" opacity="0.85"/>`}
      ${back}${laurel}
      <path d="${outline(out, d.shape === 'flames' ? 48 : 56)}" fill="url(#${gid})" stroke-linejoin="round"/>
      ${ticks}
      <path d="${outline(out, d.shape === 'flames' ? 40 : 46)}" fill="${d.fill}"/>
      ${shine}
      <g transform="translate(29 ${d.ribbon ? 22 : 25}) scale(0.5)">${figure(d.pose, d.who)}</g>
      ${crown}${stars}${corner}
      ${d.ribbon ? ribbonSVG(d.ribbon, d.rib) : ''}
    </svg>`;
  }

  global.Mascot = { svg, trio, figure, levelArt, scene, badge };
})(window);
