/*
 * Sampul materi SQL dan Supply Chain: satu adegan kecil per materi yang
 * menggambarkan idenya (memilih baris, menyambung tabel, podium peringkat).
 * Covers.svg(id) -> SVG 320 x 180; id yang tidak dikenal memakai adegan dasar.
 */
(function (global) {
  'use strict';

  const INK = '#14233A';
  const SANS = 'Figtree, sans-serif';
  const txt = (x, y, t, o = {}) => `<text x="${x}" y="${y}" text-anchor="${o.a || 'start'}" font-family="${SANS}" font-size="${o.s || 11}" font-weight="${o.w || 600}" fill="${o.c || INK}">${t}</text>`;
  const card = (x, y, w, h, o = {}) => `<rect x="${x + 3}" y="${y + 4}" width="${w}" height="${h}" rx="${o.r || 9}" fill="${INK}" opacity=".1"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r || 9}" fill="${o.f || '#fff'}"/>`;
  const bar = (x, y, w, c = '#D5DEEA', h = 6) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${c}"/>`;
  const line = (d, c = INK, w = 3, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
  const who = (name, pose, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${global.Mascot.figure(pose, name)}</g>`;
  const seqi = (pose, x = 196, y = 38, k = 1) => who('seqi', pose, x, y, k);
  const kardi = (pose, x = 196, y = 38, k = 1) => who('kardi', pose, x, y, k);

  /** Latar: satu warna, satu lingkaran besar, dan lantai. */
  const stage = (bg, blob, floor) => `<rect width="320" height="180" fill="${bg}"/><circle cx="252" cy="78" r="88" fill="${blob}"/><rect y="158" width="320" height="22" fill="${floor}"/>`;

  /** Tabel kecil: kolom kepala + baris; `on` = baris yang menyala. */
  const table = (x, y, w, rows, on, c, head = c) => {
    const h = 20 + rows * 17;
    return `${card(x, y, w, h)}<path d="M${x} ${y + 16} V${y + 9} A9 9 0 0 1 ${x + 9} ${y} H${x + w - 9} A9 9 0 0 1 ${x + w} ${y + 9} V${y + 16} Z" fill="${head}"/>
      ${Array.from({ length: rows }, (_, i) => `${on.includes(i) ? `<rect x="${x + 5}" y="${y + 20 + i * 17}" width="${w - 10}" height="14" rx="4" fill="${c}" opacity=".28"/>` : ''}${bar(x + 11, y + 24 + i * 17, w * 0.32, on.includes(i) ? c : '#D5DEEA')}${bar(x + w * 0.58, y + 24 + i * 17, w * 0.28, on.includes(i) ? c : '#D5DEEA')}`).join('')}`;
  };

  const SCENE = {
    // Kaca pembesar di atas dua baris yang dipilih.
    'sql-101': () => `${stage('#DCEBFB', '#C3DDF8', '#B2CFEF')}${table(34, 28, 132, 6, [1, 3], '#2F74D0')}
      <circle cx="146" cy="104" r="27" fill="#fff" opacity=".55"/><circle cx="146" cy="104" r="27" fill="none" stroke="${INK}" stroke-width="6"/>${line('M166 124 L184 142', INK, 9)}${seqi('point', 190)}`,
    // Tumpukan nota masuk ke satu angka total.
    'sql-ringkas': () => `${stage('#E5F3E4', '#CDE8CC', '#B5D8B5')}
      ${[0, 1, 2].map((i) => `<g transform="rotate(${-9 + i * 8} ${56 + i * 12} 70)">${card(30 + i * 14, 30 + i * 4, 52, 66, { r: 5 })}${bar(38 + i * 14, 42 + i * 4, 34)}${bar(38 + i * 14, 54 + i * 4, 26)}${bar(38 + i * 14, 66 + i * 4, 30)}${bar(38 + i * 14, 80 + i * 4, 36, '#3C9A5F')}</g>`).join('')}
      ${line('M88 112 V126 M80 119 L88 127 L96 119', '#2B7A48', 5)}${card(42, 130, 96, 30, { f: '#2B7A48' })}${txt(90, 150, 'Total 3 nota', { a: 'middle', c: '#fff', s: 12 })}${seqi('cheer')}`,
    // Dua tabel disambung seperti kepingan puzzle.
    'sql-join': () => `${stage('#FCE8DD', '#F9D5C2', '#EDBFA6')}
      <g transform="translate(0 4)"><path d="M28 48 H88 V70 A11 11 0 1 1 88 94 V118 H28 A8 8 0 0 1 20 110 V56 A8 8 0 0 1 28 48 Z" fill="#E56B3E"/>
      <path d="M112 48 H172 A8 8 0 0 1 180 56 V110 A8 8 0 0 1 172 118 H112 V96 A13 13 0 1 0 112 68 Z" fill="#2F74D0"/></g>
      ${[0, 1, 2].map((i) => bar(32, 66 + i * 17, 40, '#fff')).join('')}${[0, 1, 2].map((i) => bar(134, 66 + i * 17, 34, '#fff')).join('')}
      ${txt(54, 142, 'pesanan', { a: 'middle' })}${txt(146, 142, 'pelanggan', { a: 'middle' })}${seqi('wave', 198, 40, 0.96)}`,
    // Penunjuk jalan: satu baris data masuk ke salah satu arah.
    'sql-case': () => `${stage('#FFF1CC', '#FFE3A0', '#F0CF80')}<rect x="90" y="30" width="10" height="130" rx="4" fill="#7A5A2A"/>
      <path d="M36 36 H142 L158 50 L142 64 H36 A6 6 0 0 1 30 58 V42 A6 6 0 0 1 36 36 Z" fill="#2F74D0"/>${txt(90, 54, 'Harga di atas 50.000', { a: 'middle', c: '#fff', s: 10.5 })}
      <path d="M154 74 H52 L36 88 L52 102 H154 A6 6 0 0 0 160 96 V80 A6 6 0 0 0 154 74 Z" fill="#E56B3E"/>${txt(100, 92, 'Selain itu', { a: 'middle', c: '#fff', s: 11.5 })}
      ${line('M66 130 q10 -10 20 0 M104 138 q10 -10 20 0', '#B58A3C', 3)}${seqi('think')}`,
    // Kotak di dalam kotak.
    'sql-subquery': () => `${stage('#EBE4FA', '#DACDF5', '#C6B5EA')}
      <rect x="26" y="28" width="148" height="122" rx="14" fill="#6F55C4"/><rect x="42" y="50" width="116" height="90" rx="11" fill="#9C86E0"/><rect x="58" y="72" width="84" height="58" rx="9" fill="#fff"/>
      ${txt(40, 43, 'Langkah 2', { c: '#fff', s: 10.5 })}${txt(55, 65, 'Langkah 1', { c: '#fff', s: 10.5 })}${bar(70, 86, 58, '#6F55C4')}${bar(70, 99, 42)}${bar(70, 112, 50)}${seqi('point')}`,
    // Podium peringkat dengan satu jendela yang bergeser.
    'sql-window': () => `${stage('#DDF1F1', '#BFE5E5', '#A3D3D3')}
      <rect x="30" y="104" width="44" height="54" rx="5" fill="#7FC4C4"/><rect x="78" y="72" width="44" height="86" rx="5" fill="#1F8A8A"/><rect x="126" y="122" width="44" height="36" rx="5" fill="#7FC4C4"/>
      ${txt(52, 136, '2', { a: 'middle', s: 20, w: 700 })}${txt(100, 108, '1', { a: 'middle', s: 24, w: 700, c: '#fff' })}${txt(148, 146, '3', { a: 'middle', s: 18, w: 700 })}
      <path d="M100 26 l6 12 13 2 -9.500 9 2.300 13 -11.800 -6.200 -11.800 6.200 2.300 -13 -9.500 -9 13 -2 z" fill="#F4B93A"/>${seqi('cheer')}`,
    // Kalender dinding dan jam.
    'sql-tanggal': () => `${stage('#FBE3E6', '#F6CBD1', '#E8B2BA')}${card(30, 32, 112, 106)}<path d="M30 58 V41 A9 9 0 0 1 39 32 H133 A9 9 0 0 1 142 41 V58 Z" fill="#D2495C"/>${txt(86, 50, 'Maret', { a: 'middle', c: '#fff', s: 13, w: 700 })}
      ${line('M56 24 V38 M116 24 V38', INK, 5)}
      ${Array.from({ length: 15 }, (_, i) => `<rect x="${40 + (i % 5) * 19}" y="${68 + Math.floor(i / 5) * 22}" width="14" height="14" rx="4" fill="${i === 7 ? '#D2495C' : i > 7 && i < 11 ? '#F4B5BE' : '#E8EDF4'}"/>`).join('')}
      <circle cx="158" cy="124" r="26" fill="#fff" stroke="${INK}" stroke-width="5"/>${line('M158 110 V124 L168 130', INK, 4)}${seqi('wave', 202, 38, 0.96)}`,
    // Sel kosong yang ditambal.
    'sql-teks': () => `${stage('#E1ECE9', '#C9DFD9', '#AFCBC4')}${card(28, 34, 142, 104)}
      ${[['ani', 'Ani'], ['BUDI', 'Budi'], ['', '?']].map(([a, b], i) => `<rect x="38" y="${46 + i * 29}" width="48" height="22" rx="6" fill="#EEF3F2"/>${txt(62, 61 + i * 29, a, { a: 'middle', c: '#6A7C84' })}${line(`M93 ${57 + i * 29} H105 M101 ${53 + i * 29} L105 ${57 + i * 29} L101 ${61 + i * 29}`, '#2C7C6C', 2.6)}<rect x="112" y="${46 + i * 29}" width="48" height="22" rx="6" fill="${i === 2 ? '#F4B93A' : '#2C7C6C'}"/>${txt(136, 61 + i * 29, i === 2 ? 'Kosong' : b, { a: 'middle', c: i === 2 ? INK : '#fff' })}`).join('')}
      <rect x="38" y="104" width="48" height="22" rx="6" fill="none" stroke="#8FA3AA" stroke-width="2" stroke-dasharray="4 4"/>${seqi('think')}`,
    // Papan laporan untuk rapat.
    'sql-bisnis': () => `${stage('#DDE3F2', '#C5CFE8', '#AEBBDB')}${card(26, 26, 146, 110, { f: INK })}${bar(40, 40, 54, '#8CD0FF')}
      ${[26, 40, 34, 54, 66].map((h, i) => `<rect x="${42 + i * 24}" y="${124 - h}" width="15" height="${h}" rx="3" fill="${i === 4 ? '#F4B93A' : '#5C86C9'}"/>`).join('')}${line('M49 92 L73 78 L97 84 L121 62 L145 48', '#fff', 3)}
      ${line('M62 138 L54 160 M136 138 L144 160', INK, 6)}${seqi('point', 192)}`,

    // Perjalanan barang: kebun, pabrik, toko.
    'scm-dasar': () => `${stage('#FFF0CF', '#FFE0A3', '#E9C988')}${line('M36 142 C70 120 96 160 128 138 S176 128 190 138', '#B08A48', 5, 'stroke-dasharray="2 10"')}
      <circle cx="42" cy="84" r="20" fill="#5FA463"/><circle cx="56" cy="72" r="15" fill="#79BC7B"/><rect x="42" y="96" width="7" height="28" rx="3" fill="#7A5A2A"/>
      <path d="M82 124 V78 L98 90 V78 L114 90 V78 L128 90 V124 Z" fill="#C9603A"/><rect x="88" y="100" width="10" height="10" rx="2" fill="#FFE3A8"/><rect x="106" y="100" width="10" height="10" rx="2" fill="#FFE3A8"/>
      <rect x="146" y="88" width="42" height="36" rx="3" fill="#fff"/><path d="M142 88 L148 72 H186 L192 88 Z" fill="#2F74D0"/><rect x="160" y="100" width="14" height="24" rx="2" fill="${INK}"/>${kardi('wave', 206, 44, 0.92)}`,
    // Rak gudang dengan garis batas pesan ulang.
    'scm-persediaan': () => `${stage('#E3EEE2', '#CBE0CA', '#B2CDB1')}${line('M34 28 V158 M170 28 V158 M34 70 H170 M34 114 H170 M34 156 H170', '#58718A', 6)}
      ${[[44, 44], [72, 44], [44, 88], [72, 88], [100, 88], [44, 130], [72, 130], [100, 130], [128, 130]].map(([x, y], i) => `<rect x="${x}" y="${y}" width="24" height="23" rx="3" fill="${i % 3 ? '#E2A04A' : '#C98634'}"/><rect x="${x + 9}" y="${y}" width="6" height="9" fill="#FFE3A8"/>`).join('')}
      ${line('M22 82 H182', '#D2495C', 3, 'stroke-dasharray="7 6"')}${kardi('think')}`,
    // Meteran dan papan ceklis pengiriman.
    'scm-kinerja': () => `${stage('#DFE9F7', '#C6D8F0', '#AFC5E3')}${card(30, 30, 88, 116)}<rect x="56" y="24" width="36" height="14" rx="5" fill="${INK}"/>
      ${[0, 1, 2, 3].map((i) => `${line(`M42 ${58 + i * 22} l5 5 l9 -10`, i === 3 ? '#D2495C' : '#3C9A5F', 4)}${bar(66, 55 + i * 22, i === 3 ? 28 : 40)}`).join('')}
      <path d="M118 142 A34 34 0 0 1 186 142 Z" fill="#fff"/>${line('M126 138 A27 27 0 0 1 140 116', '#D2495C', 7)}${line('M147 113 A27 27 0 0 1 165 116', '#F4B93A', 7)}${line('M171 121 A27 27 0 0 1 178 138', '#3C9A5F', 7)}${line('M152 141 L168 126', INK, 4)}${kardi('cheer', 204, 40, 0.94)}`,
    // Pintu gudang terbuka dengan palet di depannya.
    'scm-gudang': () => `${stage('#FBE6D6', '#F6D0B3', '#E2B592')}<path d="M26 158 V72 L102 34 L178 72 V158 Z" fill="#C9603A"/><path d="M26 72 L102 34 L178 72" fill="none" stroke="#8E3E22" stroke-width="8" stroke-linejoin="round"/>
      <rect x="50" y="88" width="104" height="70" fill="${INK}"/>${[0, 1, 2].map((i) => `<rect x="50" y="${88 + i * 8}" width="104" height="5" fill="#8C9DB4"/>`).join('')}
      ${[[58, 130], [84, 130], [110, 130], [71, 108], [97, 108]].map(([x, y], i) => `<rect x="${x}" y="${y}" width="24" height="20" rx="2" fill="${i % 2 ? '#E2A04A' : '#F0B860'}"/><rect x="${x + 9}" y="${y}" width="6" height="8" fill="#FFE9BF"/>`).join('')}<rect x="54" y="151" width="86" height="6" rx="2" fill="#B08A48"/>${kardi('point', 194)}`,
    // Dua penawaran dibandingkan, satu dipilih.
    'scm-pembelian': () => `${stage('#E6EDDC', '#D2E0BF', '#B8CB9F')}<g transform="rotate(-6 64 88)">${card(28, 40, 70, 96, { r: 6 })}${txt(38, 60, 'Pemasok A', { s: 10 })}${[0, 1, 2].map((i) => bar(38, 72 + i * 13, 48 - i * 8)).join('')}${bar(38, 116, 40, '#D2495C', 8)}</g>
      <g transform="rotate(4 136 92)">${card(98, 34, 78, 106, { r: 6 })}${txt(109, 55, 'Pemasok B', { s: 10.5 })}${[0, 1, 2].map((i) => bar(109, 68 + i * 13, 54 - i * 7)).join('')}${bar(109, 114, 36, '#3C9A5F', 8)}</g>
      <circle cx="166" cy="126" r="19" fill="#3C9A5F"/>${line('M157 126 L164 133 L176 119', '#fff', 5)}${kardi('think', 200, 40, 0.95)}`,
    // Papan jadwal produksi dengan batang waktu.
    'scm-perencanaan': () => `${stage('#E8E3F6', '#D5CBEF', '#BDB0DF')}${card(26, 30, 150, 112)}<path d="M26 52 V39 A9 9 0 0 1 35 30 H167 A9 9 0 0 1 176 39 V52 Z" fill="#6F55C4"/>
      ${['Sen', 'Sel', 'Rab', 'Kam', 'Jum'].map((d, i) => txt(46 + i * 27, 45, d, { a: 'middle', c: '#fff', s: 10 })).join('')}${[0, 1, 2, 3].map((i) => line(`M${59 + i * 27} 56 V138`, '#E6E1F2', 1.5)).join('')}
      ${[[34, 62, 50, '#F4B93A'], [61, 81, 76, '#6F55C4'], [88, 100, 50, '#E56B3E'], [115, 119, 54, '#3C9A5F']].map(([x, y, w, c]) => `<rect x="${x}" y="${y}" width="${w}" height="13" rx="6.5" fill="${c}"/>`).join('')}${kardi('point', 194)}`,
    // Truk jalan menuju titik tujuan.
    'scm-distribusi': () => `${stage('#DCEFF3', '#BFE1E8', '#8FA3AA')}${line('M8 169 H312', '#fff', 3, 'stroke-dasharray="14 12"')}
      ${line('M40 62 C70 30 104 78 150 44', '#2C7C8C', 4, 'stroke-dasharray="2 9"')}<circle cx="40" cy="62" r="7" fill="#2C7C8C"/><path d="M150 46 c-16 -18 -11 -32 0 -32 s16 14 0 32 z" fill="#D2495C"/><circle cx="150" cy="26" r="5" fill="#fff"/>
      <rect x="24" y="84" width="100" height="62" rx="6" fill="#F0A43A"/>${bar(38, 108, 54, '#FFE9BF', 10)}<path d="M128 100 H158 L178 122 V146 H128 Z" fill="#2F74D0"/><path d="M140 108 H154 L166 122 H140 Z" fill="#DCEFF3"/>
      ${[52, 150].map((x) => `<circle cx="${x}" cy="150" r="14" fill="${INK}"/><circle cx="${x}" cy="150" r="5" fill="#C9D4E2"/>`).join('')}${kardi('wave', 204, 42, 0.92)}`,
  };

  global.Covers = {
    ids: Object.keys(SCENE),
    svg: (id) => `<svg class="cover" viewBox="0 0 320 180" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">${(SCENE[id] || SCENE['sql-101'])()}</svg>`,
  };
})(window);
