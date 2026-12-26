/*
 * Panggung 3D beranda: satu kumpulan sel yang menyusun diri menjadi grafik (Excel), tabung
 * database (SQL), atau gudang dan truk (Supply Chain). Bentuknya mengikuti angka di jendela
 * contoh (js/hero.js), jadi mengganti harga atau kota langsung terlihat di sini.
 *
 * WebGL2 tanpa pustaka. Tanpa WebGL2, create() mengembalikan null dan beranda tetap lengkap.
 */
(function (global) {
  'use strict';

  const MAX = 980;
  const NX = 26; const NZ = 16; const TRAY = NX * NZ; // alas: lembar kerja 26 kolom
  const BEVEL = 0.07;
  const FOV = (25 * Math.PI) / 180;

  /* ---------- Matriks kecil (kolom dulu, seperti WebGL) ---------- */
  const mul = (a, b) => {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function lookAt(eye, at) {
    const z = norm(sub(eye, at)); const x = norm(cross([0, 1, 0], z)); const y = cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
  }
  /** Perspektif dengan geser lensa: benda bisa berada di kanan layar tanpa ikut melar. */
  function persp(aspect, near, far, sx, sy) {
    const f = 1 / Math.tan(FOV / 2);
    return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, -sx, -sy, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
  }
  const ortho = (s, near, far) => new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (far - near), 0, 0, 0, -(far + near) / (far - near), 1]);

  const lin = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

  /* ---------- Warna per tema dan jalur ---------- */
  const PAL = {
    dark: {
      sky: [0.34, 0.42, 0.44], gnd: [0.05, 0.06, 0.07], sun: 2.5, rim: 0.55, floor: 0.34, shadow: 0.62, gloss: 0.75,
      excel: { tray: '#1B2A24', tray2: '#26392F', a: '#2FB574', b: '#8FE3B4', hot: '#C8F169', line: '#5FD39A' },
      sql: { tray: '#182238', tray2: '#22304E', a: '#2C5FC9', b: '#4E86F0', hot: '#8CE0FF', line: '#6FA8FF' },
      scm: { tray: '#2A251A', tray2: '#3A3323', a: '#D99A3C', b: '#F2EEE4', hot: '#FFC527', line: '#FFCB45', dark: '#3A3D47' },
    },
    light: {
      sky: [0.98, 1.0, 1.02], gnd: [0.62, 0.65, 0.66], sun: 1.5, rim: 0.1, floor: 0.2, shadow: 0.2, gloss: 0.4,
      excel: { tray: '#F7FBF8', tray2: '#DDEBE2', a: '#159159', b: '#7FD3A5', hot: '#B5E445', line: '#1F8A5B' },
      sql: { tray: '#F6F9FF', tray2: '#DCE6F8', a: '#2F6FDB', b: '#6E9DEE', hot: '#23B3F0', line: '#2F6FDB' },
      scm: { tray: '#FDFBF5', tray2: '#F0E8D3', a: '#DB9A3A', b: '#FFFFFF', hot: '#FFB800', line: '#B98600', dark: '#3E424E' },
    },
  };

  /* ---------- Shader ---------- */
  const COMMON = `#version 300 es
precision highp float;`;
  const SHADOW = `
uniform highp sampler2DShadow uSM;
float shade(vec4 l){ vec3 p=l.xyz/l.w*.5+.5; if(p.z>1.||p.x<0.||p.x>1.||p.y<0.||p.y>1.) return 1.;
  float s=0.; float o=1./float(textureSize(uSM,0).x);
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) s+=texture(uSM,vec3(p.xy+vec2(x,y)*o*1.6,p.z-.0022));
  return s/9.; }`;
  const VS = `${COMMON}
layout(location=0) in vec3 aS; layout(location=1) in vec3 aO;
layout(location=2) in vec3 iP; layout(location=3) in vec3 iS; layout(location=4) in vec4 iC; layout(location=5) in vec4 iT; layout(location=6) in float iY;
uniform mat4 uVP,uLP; uniform float uDepth;
out vec3 vN,vW; out vec4 vC,vL;
vec3 rot(vec3 v,vec3 k,float a){ float c=cos(a),s=sin(a); return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c); }
void main(){
  vec3 b=min(vec3(${BEVEL}),iS*.45);
  vec3 p=aS*(iS*.5-b)+aO*b; vec3 n=normalize(aO+aS*.16);
  p=rot(rot(p,vec3(0,1,0),iY),iT.xyz,iT.w); n=rot(rot(n,vec3(0,1,0),iY),iT.xyz,iT.w);
  vec4 w=vec4(p+iP,1.); vW=w.xyz; vN=n; vC=iC; vL=uLP*w;
  gl_Position=uDepth>.5?vL:uVP*w;
}`;
  const FS = `${COMMON}${SHADOW}
in vec3 vN,vW; in vec4 vC,vL; out vec4 o;
uniform vec3 uEye,uSun,uSky,uGnd,uAcc; uniform vec4 uM; uniform float uDepth;
vec3 env(vec3 r){ float h=r.y*.5+.5; vec3 c=mix(uGnd,uSky,smoothstep(.2,.95,h));
  float strip=smoothstep(.62,.7,r.y)*smoothstep(.98,.86,r.y)*smoothstep(-.7,.1,r.x);
  return c+strip*vec3(2.2)+uAcc*.55*smoothstep(.25,-.5,r.y)*smoothstep(-.2,-.9,r.x); }
void main(){
  if(uDepth>.5){ o=vec4(1); return; }
  vec3 N=normalize(vN),V=normalize(uEye-vW),L=uSun;
  float s=shade(vL), d=max(dot(N,L),0.)*s, f=pow(1.-max(dot(N,V),0.),4.);
  float ao=mix(.62,1.,smoothstep(-.1,2.6,vW.y+N.y*1.2));
  vec3 c=vC.rgb*(mix(uGnd,uSky,N.y*.5+.5)*ao+vec3(1.,.97,.92)*uM.x*d);
  c+=env(reflect(-V,N))*(.04+f*.5)*uM.z*ao;
  c+=pow(max(dot(N,normalize(L+V)),0.),70.)*s*.55*uM.z;
  c+=uAcc*f*uM.y;
  c+=vC.rgb*vC.a*1.35;
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);
}`;
  const FVS = `${COMMON}
layout(location=0) in vec2 aP; uniform mat4 uVP,uLP; out vec3 vW; out vec4 vL;
void main(){ vW=vec3(aP.x,-.16,aP.y); vL=uLP*vec4(vW,1.); gl_Position=uVP*vec4(vW,1.); }`;
  const FFS = `${COMMON}${SHADOW}
in vec3 vW; in vec4 vL; out vec4 o; uniform vec3 uAcc; uniform vec4 uM; uniform float uT; uniform vec2 uPtr;
float h(float n){ return fract(sin(n*91.7)*4375.5); }
float ln(float x){ float g=abs(fract(x-.5)-.5)/fwidth(x); return 1.-min(g,1.); }
void main(){
  vec2 p=(vW.xz-vec2(0.,.5))/3.; float r=length(vW.xz*vec2(.8,1.));
  float fade=smoothstep(62.,9.,r);
  float g=max(ln(p.x),ln(p.y))*.5;
  float ix=floor(p.x+.5), iz=floor(p.y+.5);
  float a=fract(p.y*.05-uT*(.05+.05*h(ix))+h(ix+3.)), b=fract(p.x*.05+uT*(.05+.05*h(iz+9.))+h(iz));
  g+=ln(p.x)*smoothstep(.93,1.,a)*2.2+ln(p.y)*smoothstep(.93,1.,b)*2.2;
  g+=max(ln(p.x),ln(p.y))*exp(-dot(vW.xz-uPtr,vW.xz-uPtr)/46.)*1.6;
  float al=min(g*uM.x,1.)*fade; float sh=(1.-shade(vL))*uM.y*smoothstep(34.,12.,r);
  vec3 c=pow(uAcc,vec3(1./2.2));
  float A=al+sh*(1.-al); o=vec4(c*al,A);
}`;

  /** Kubus bersudut tumpul: 24 titik, 44 segitiga. Titik = tanda sudut + arah bevel. */
  function cubeGeo() {
    const v = []; const idx = []; const id = (x, y, z, ax) => (((x > 0) * 4 + (y > 0) * 2 + (z > 0)) * 3) + ax;
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) [0, 1, 2].forEach((ax) => { v.push(x, y, z, ax === 0 ? x : 0, ax === 1 ? y : 0, ax === 2 ? z : 0); });
    const pos = (i) => [0, 1, 2].map((k) => v[i * 6 + k] * 0.9 + v[i * 6 + 3 + k] * 0.1);
    const tri = (a, b, c) => { const n = cross(sub(pos(b), pos(a)), sub(pos(c), pos(a))); if (dot(n, pos(a)) < 0) idx.push(a, c, b); else idx.push(a, b, c); };
    const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
    for (const s of [-1, 1]) {
      quad(id(s, -1, -1, 0), id(s, 1, -1, 0), id(s, 1, 1, 0), id(s, -1, 1, 0));
      quad(id(-1, s, -1, 1), id(1, s, -1, 1), id(1, s, 1, 1), id(-1, s, 1, 1));
      quad(id(-1, -1, s, 2), id(1, -1, s, 2), id(1, 1, s, 2), id(-1, 1, s, 2));
      for (const t of [-1, 1]) {
        quad(id(s, t, -1, 0), id(s, t, 1, 0), id(s, t, 1, 1), id(s, t, -1, 1));
        quad(id(s, -1, t, 0), id(s, 1, t, 0), id(s, 1, t, 2), id(s, -1, t, 2));
        quad(id(-1, s, t, 1), id(1, s, t, 1), id(1, s, t, 2), id(-1, s, t, 2));
        for (const u of [-1, 1]) tri(id(s, t, u, 0), id(s, t, u, 1), id(s, t, u, 2));
      }
    }
    return { v: new Float32Array(v), i: new Uint16Array(idx) };
  }

  /* ---------- Bentuk: daftar sel [x, y, z, lebar, tinggi, dalam, warna, nyala, putar] ---------- */
  const tray = (P, lit) => {
    const out = [];
    for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) {
      const e = lit ? lit(x, z) : 0;
      out.push([x - NX / 2 + 0.5, 0, z - NZ / 2 + 0.5, 0.94, 0.26, 0.94, e ? P.hot : (x === 0 || z === 0 ? P.tray2 : P.tray), e, 0]);
    }
    return out;
  };
  const SHAPES = {
    /** Dua harga berdiri sendiri, lalu ditumpuk menjadi Total. */
    excel(P, { a, b }) {
      const total = a + b; const per = total <= 33000 ? 3000 : total / 11;
      const la = Math.max(a > 0 ? 1 : 0, Math.round(a / per)); const lb = Math.max(b > 0 ? 1 : 0, Math.round(b / per));
      const out = tray(P, (x, z) => (z === 13 && x > 1 && x < 24 && (x - 2) % 8 < 4 ? 0.35 : 0));
      const bar = (cx, from, n, col, cap) => {
        for (let y = 0; y < n; y++) for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) {
          const top = cap && y === n - 1;
          if (!top && i % 3 && k % 3) continue; // bagian dalam tidak terlihat
          out.push([cx + i - 1.5, 0.63 + (from + y), k - 2, 0.94, 0.94, 0.94, top ? P.hot : col, top ? 0.55 : 0, 0]);
        }
      };
      bar(-9, 0, la, P.a, true); bar(-1, 0, lb, P.b, true);
      bar(7, 0, la, P.a, false); bar(7, la, lb, P.b, true);
      return { cells: out, labels: [[-9, la + 1.6, -0.5, 'Kopi susu'], [-1, lb + 1.6, -0.5, 'Teh tarik'], [7, la + lb + 1.6, -0.5, 'Total']] };
    },
    /** Satu lapis tabung = satu baris data. Lapis yang cocok menyala dan keluar sebagai hasil. */
    sql(P, { rows, hit }) {
      const out = tray(P); const R = 5.2; const n = 34; let y = 0.65; let top = 0;
      for (let r = 0; r < rows; r++) {
        const on = hit.includes(r);
        for (let i = 0; i < n; i++) {
          const t = (i / n) * Math.PI * 2; const q = on ? R + 0.35 : R;
          out.push([-5.5 + Math.cos(t) * q, y, -0.5 + Math.sin(t) * q, 0.9, 0.86, 0.9, on ? P.hot : (r % 2 ? P.a : P.b), on ? 0.5 : 0, -t]);
        }
        top = y; y += r % 3 === 2 ? 1.45 : 0.95;
      }
      for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (x * x + z * z < 20.5) out.push([-5.5 + x, top, -0.5 + z, 0.94, 0.86, 0.94, P.b, 0, 0]);
      hit.forEach((_, k) => { for (let i = 0; i < 9; i++) out.push([3.5 + i, 0.72, -3.5 + k * 2.2, 0.94, 0.94, 1.2, i ? P.b : P.hot, i ? 0.12 : 0.6, 0]); });
      return { cells: out, labels: [[-5.5, top + 1.7, -0.5, `${rows} pelanggan`], [7.5, 2.1, -3.5, hit.length ? `${hit.length} cocok` : 'Tidak ada']] };
    },
    /** Kardus sebanyak titik pesan ulang, dan truk yang makin jauh bila kiriman makin lama. */
    scm(P, { rop, lead }) {
      const out = tray(P, (x, z) => (z === 12 && x > 8 && x % 3 < 2 ? 0.3 : 0));
      const per = 20; const s = 1.42;
      for (let i = 0; i < Math.min(rop, 80); i++) {
        const l = Math.floor(i / per); const k = i % per;
        out.push([-11 + (k % 5) * s, 0.8 + l * 1.3, -5.2 + Math.floor(k / 5) * s, 1.32, 1.22, 1.32, (k * 7 + l * 3) % 5 ? P.a : P.hot, 0, 0]);
      }
      const u = 0.62; const ox = 0.4 + (lead - 1) * 0.72; const oz = 2.1; const W = 6;
      const vox = (x, y2, z, col, e = 0) => out.push([ox + x * u, 0.75 + y2 * u, oz + z * u, u * 0.96, u * 0.96, u * 0.96, col, e, 0]);
      for (let x = 0; x < 11; x++) for (let h = 0; h < 7; h++) for (let z = 0; z < W; z++) { // bak
        if (x && x < 10 && h < 6 && z && z < W - 1) continue;
        if (h === 0 && z && z < W - 1) continue;
        vox(x + 5, h + 1, z, h === 3 && (z === 0 || z === W - 1) ? P.hot : P.b, h === 3 && z === W - 1 ? 0.25 : 0);
      }
      for (let x = 0; x < 4; x++) for (let h = 0; h < 5; h++) for (let z = 0; z < W; z++) { // kabin menghadap gudang
        if (x === 0 && h > 3) continue;
        if (x && x < 3 && h < 4 && z && z < W - 1) continue;
        const glass = h >= 2 && h < 4 && (x === 0 || ((z === 0 || z === W - 1) && x === 1));
        vox(x, h + 1, z, glass ? P.dark : P.hot, 0);
      }
      [1, 7, 13].forEach((x) => [0, W - 1].forEach((z) => { for (let i = 0; i < 3; i++) for (let h = 0; h < 3; h++) if (i === 1 || h === 1 || h) vox(x + i - 0.5, h - 0.8, z + (z ? 0.35 : -0.35), P.dark); }));
      const lt = Math.floor((Math.min(rop, 80) - 1) / per);
      return { cells: out, labels: [[-8.2, 2.6 + lt * 1.3, -3, `${rop} barang`], [ox + 6.6, 6.7, oz + 1.6, `Tiba ${lead} hari`]] };
    },
  };

  function program(gl, vs, fs) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([t, src]) => {
      const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
      gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  }

  /**
   * host: elemen yang diisi kanvas penuh. stage: kotak tempat benda berdiri.
   * labels: elemen kosong untuk tulisan yang menempel di benda. still(): true bila animasi dimatikan.
   */
  function create({ host, stage, labels, still }) {
    const canvas = document.createElement('canvas');
    canvas.className = 'hx-gl'; canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) return null;
    let cell; let floor;
    try { cell = program(gl, VS, FS); floor = program(gl, FVS, FFS); } catch (e) { return null; }
    host.prepend(canvas);

    /* Data tiap sel: posisi, kecepatan, ukuran, warna, putaran. */
    const N = MAX; const S = 15;
    const pos = new Float32Array(N * 3); const vel = new Float32Array(N * 3); const tgt = new Float32Array(N * 3); const next = new Float32Array(N * 3);
    const size = new Float32Array(N * 3); const tSize = new Float32Array(N * 3); const col = new Float32Array(N * 4); const tCol = new Float32Array(N * 4);
    const yaw = new Float32Array(N); const tYaw = new Float32Array(N); const spin = new Float32Array(N); const wait = new Float32Array(N); const seed = new Float32Array(N); const axis = new Float32Array(N * 3);
    const buf = new Float32Array(N * S);
    let rnd = 7; const rand = () => { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; };
    for (let i = 0; i < N; i++) {
      seed[i] = rand(); const a = norm([rand() - 0.5, rand() - 0.5, rand() - 0.5]); axis.set(a, i * 3);
      pos.set([(rand() - 0.5) * 46, 16 + rand() * 26, (rand() - 0.5) * 34], i * 3);
    }

    const geo = cubeGeo();
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, geo.v, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.i, gl.STATIC_DRAW);
    const inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
    [[2, 3, 0], [3, 3, 3], [4, 4, 6], [5, 4, 10], [6, 1, 14]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, S * 4, o * 4); gl.vertexAttribDivisor(l, 1); });
    const fvao = gl.createVertexArray(); gl.bindVertexArray(fvao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-70, -70, 70, -70, -70, 70, 70, 70]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    /* Peta bayangan */
    const SM = matchMedia('(max-width: 760px)').matches ? 1024 : 2048;
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((f) => gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((f) => gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE));
    const fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    const sun = norm([-0.55, 1, 0.62]);
    const uLP = mul(ortho(21, 1, 90), lookAt(sun.map((x) => x * 45), [0, 2, 0]));

    let theme = 'dark'; let kind = 'excel'; let arg = { a: 18000, b: 15000 }; let tags = []; let used = 0;
    const acc = [0, 0, 0]; let accT = [0, 0, 0];
    const cam = { yaw: -0.62, el: 0.42, dist: 60, sx: 0, sy: 0 }; const ptr = { x: 0, y: 0, tx: 0, ty: 0, on: 0 }; const hitP = [0, 0];
    let W = 0; let H = 0; let dpr = 1; let cap = SM === 1024 ? 1.5 : 1.75; let raf = 0; let last = 0; let time = 0; let seen = true; let slow = 0; let dead = false;

    function shape(first, swap) {
      const pal = PAL[theme][kind]; const made = SHAPES[kind](pal, arg);
      const memo = {}; const rgb = (h) => memo[h] || (memo[h] = lin(h));
      used = Math.min(made.cells.length, N);
      for (let i = 0; i < N; i++) {
        const c = made.cells[i];
        if (!c) { tSize.set([0, 0, 0], i * 3); next.set([pos[i * 3], 0.4, pos[i * 3 + 2]], i * 3); wait[i] = 0; continue; }
        next.set([c[0], c[1], c[2]], i * 3); tSize.set([c[3], c[4], c[5]], i * 3); tCol.set([...rgb(c[6]), c[7]], i * 4); tYaw[i] = c[8];
        if (first) wait[i] = i < TRAY ? (Math.hypot(c[0], c[2]) * 0.022 + seed[i] * 0.12) : 0.25 + c[1] * 0.035 + seed[i] * 0.3;
        else if (swap && i >= TRAY) { wait[i] = seed[i] * 0.34; vel[i * 3 + 1] += 9 + seed[i] * 17; vel[i * 3] += (seed[i] - 0.5) * 16; spin[i] = (seed[i] - 0.5) * 9; } else wait[i] = i < TRAY ? 0 : seed[i] * 0.12;
        if (!size[i * 3] && !first && i >= TRAY) pos.set([c[0] + (seed[i] - 0.5) * 9, c[1] + 7 + seed[i] * 8, c[2] + (seed[i] - 0.5) * 9], i * 3);
      }
      tags = made.labels;
      labels.innerHTML = tags.map((t) => `<span>${t[3]}</span>`).join('');
      accT = lin(pal.line);
      canvas.dataset.cells = used;
    }
    const settle = () => { for (let i = 0; i < N * 3; i++) { pos[i] = tgt[i] = next[i]; vel[i] = 0; size[i] = tSize[i]; } col.set(tCol); yaw.set(tYaw); spin.fill(0); wait.fill(0); acc.splice(0, 3, ...accT); };

    function resize() {
      const r = host.getBoundingClientRect(); const s = stage.getBoundingClientRect();
      W = Math.round(r.width); H = Math.round(r.height);
      if (!W || !H) return;
      dpr = Math.min(global.devicePixelRatio || 1, cap);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      cam.sx = ((s.left - r.left + s.width / 2) / W) * 2 - 1; cam.sy = 1 - ((s.top - r.top + s.height / 2) / H) * 2;
      const fit = Math.min(s.width / 27, s.height / 17.5); // piksel per satuan
      cam.dist = H / (2 * Math.tan(FOV / 2) * fit);
    }

    function step(dt) {
      const quick = Math.min(1, dt * 7);
      for (let k = 0; k < 3; k++) acc[k] += (accT[k] - acc[k]) * Math.min(1, dt * 4);
      ptr.x += (ptr.tx - ptr.x) * Math.min(1, dt * 5); ptr.y += (ptr.ty - ptr.y) * Math.min(1, dt * 5);
      const { eye, dir } = ray();
      const t = -(eye[1] - 0.3) / dir[1]; hitP[0] += (eye[0] + dir[0] * t - hitP[0]) * quick; hitP[1] += (eye[2] + dir[2] * t - hitP[1]) * quick;
      for (let i = 0; i < N; i++) {
        const j = i * 3;
        if (wait[i] > 0) { wait[i] -= dt; } else { tgt[j] = next[j]; tgt[j + 1] = next[j + 1]; tgt[j + 2] = next[j + 2]; }
        const isTray = i < TRAY; const k = isTray ? 90 : 62 + seed[i] * 46; const c = 2 * Math.sqrt(k) * (isTray ? 0.62 : 0.7);
        let tx = tgt[j]; let ty = tgt[j + 1]; let tz = tgt[j + 2];
        if (isTray) ty += Math.sin(tx * 0.42 + time * 1.15) * Math.cos(tz * 0.5 - time * 0.8) * 0.1;
        if (ptr.on) {
          const ax = tx - eye[0]; const ay = ty - eye[1]; const az = tz - eye[2]; const q = ax * dir[0] + ay * dir[1] + az * dir[2];
          let ex = ax - dir[0] * q; let ey = ay - dir[1] * q; let ez = az - dir[2] * q; const d = Math.sqrt(ex * ex + ey * ey + ez * ez) || 0.001;
          const R = isTray ? 5 : 3.4;
          if (d < R) { const m = (1 - d / R) ** 2 * (isTray ? 1.5 : 2.3); if (isTray) ty += m; else { ex /= d; ey /= d; ez /= d; tx += ex * m; ty += Math.max(0, ey * m); tz += ez * m; } }
        }
        vel[j] += ((tx - pos[j]) * k - vel[j] * c) * dt; vel[j + 1] += ((ty - pos[j + 1]) * k - vel[j + 1] * c) * dt; vel[j + 2] += ((tz - pos[j + 2]) * k - vel[j + 2] * c) * dt;
        pos[j] += vel[j] * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += vel[j + 2] * dt;
        for (let n = 0; n < 3; n++) size[j + n] += (tSize[j + n] - size[j + n]) * quick;
        for (let n = 0; n < 4; n++) col[i * 4 + n] += (tCol[i * 4 + n] - col[i * 4 + n]) * quick;
        yaw[i] += (tYaw[i] - yaw[i]) * quick; spin[i] += (0 - spin[i]) * Math.min(1, dt * 3.4);
      }
    }

    const view = () => {
      const y = cam.yaw + ptr.x * 0.2 + Math.sin(time * 0.22) * 0.1; const e = cam.el - ptr.y * 0.08;
      const at = [0, 4.6, 0]; const eye = [at[0] + Math.sin(-y) * Math.cos(e) * cam.dist, at[1] + Math.sin(e) * cam.dist, at[2] + Math.cos(y) * Math.cos(e) * cam.dist];
      return { eye, V: lookAt(eye, at) };
    };
    /** Sinar dari mata lewat kursor, untuk mendorong sel yang ditunjuk. */
    function ray() {
      const { eye, V } = view(); const f = Math.tan(FOV / 2); const nx = (ptr.tx - cam.sx) * f * (W / H); const ny = (ptr.ty - cam.sy) * f;
      return { eye, dir: norm([V[0] * nx + V[1] * ny - V[2], V[4] * nx + V[5] * ny - V[6], V[8] * nx + V[9] * ny - V[10]]) };
    }

    function draw() {
      const P = PAL[theme]; const { eye, V } = view(); const VP = mul(persp(W / H, 4, cam.dist + 90, cam.sx, cam.sy), V);
      for (let i = 0; i < N; i++) {
        const o = i * S; const j = i * 3; const q = i * 4;
        buf[o] = pos[j]; buf[o + 1] = pos[j + 1]; buf[o + 2] = pos[j + 2]; buf[o + 3] = size[j]; buf[o + 4] = size[j + 1]; buf[o + 5] = size[j + 2];
        buf[o + 6] = col[q]; buf[o + 7] = col[q + 1]; buf[o + 8] = col[q + 2]; buf[o + 9] = col[q + 3];
        buf[o + 10] = axis[j]; buf[o + 11] = axis[j + 1]; buf[o + 12] = axis[j + 2]; buf[o + 13] = spin[i]; buf[o + 14] = yaw[i];
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND);
      const use = (pr) => { gl.useProgram(pr.p); gl.uniformMatrix4fv(pr.u.uVP, false, VP); gl.uniformMatrix4fv(pr.u.uLP, false, uLP); gl.uniform1i(pr.u.uSM, 0); gl.uniform3fv(pr.u.uAcc, acc); };
      // 1. bayangan
      use(cell); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(cell.u.uDepth, 1); gl.bindVertexArray(vao); gl.drawElementsInstanced(gl.TRIANGLES, geo.i.length, gl.UNSIGNED_SHORT, 0, N);
      // 2. sel
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1f(cell.u.uDepth, 0);
      gl.uniform3fv(cell.u.uEye, eye); gl.uniform3fv(cell.u.uSun, sun); gl.uniform3fv(cell.u.uSky, P.sky); gl.uniform3fv(cell.u.uGnd, P.gnd); gl.uniform4f(cell.u.uM, P.sun, P.rim, P.gloss, 0);
      gl.drawElementsInstanced(gl.TRIANGLES, geo.i.length, gl.UNSIGNED_SHORT, 0, N);
      // 3. lantai: garis lembar kerja, denyut data, dan bayangan
      use(floor); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE);
      gl.uniform4f(floor.u.uM, P.floor, P.shadow, 0, 0); gl.uniform1f(floor.u.uT, time); gl.uniform2f(floor.u.uPtr, ptr.on ? hitP[0] : 999, hitP[1]);
      gl.bindVertexArray(fvao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); gl.bindVertexArray(null);
      // 4. tulisan yang menempel di benda
      tags.forEach((t, i) => {
        const el = labels.children[i]; if (!el) return;
        const w = VP[3] * t[0] + VP[7] * t[1] + VP[11] * t[2] + VP[15];
        const x = (VP[0] * t[0] + VP[4] * t[1] + VP[8] * t[2] + VP[12]) / w; const y = (VP[1] * t[0] + VP[5] * t[1] + VP[9] * t[2] + VP[13]) / w;
        el.style.transform = `translate(${((x + 1) / 2) * W}px, ${((1 - y) / 2) * H}px) translate(-50%, -100%)`;
      });
    }

    function frame(now) {
      raf = 0;
      if (dead) return;
      const real = last ? (now - last) / 1000 : 1 / 60; last = now;
      const dt = Math.min(real, 1 / 24);
      time += dt; step(dt / 2); step(dt / 2); draw();
      // Perangkat yang kewalahan: turunkan ketajaman bertahap, bukan membiarkannya patah-patah.
      if (real > 0.028 && real < 0.4) slow += 1; else slow = Math.max(0, slow - 0.5);
      if (slow > 40 && cap > 0.75) { cap = Math.max(0.75, cap * 0.75); slow = 0; resize(); }
      play();
    }
    function play() { if (!raf && !dead && seen && !document.hidden && !still()) raf = requestAnimationFrame(frame); }
    /** Animasi dimatikan: satu gambar diam yang tetap mengikuti angka. */
    function freeze() { if (dead || !W) return; settle(); draw(); }
    const refresh = () => { last = 0; if (still()) freeze(); else play(); };

    const io = new IntersectionObserver((en) => { seen = en[0].isIntersecting; if (seen) refresh(); });
    io.observe(host);
    const ro = new ResizeObserver(() => { resize(); if (still()) freeze(); else if (!raf && W) draw(); });
    ro.observe(host); ro.observe(stage);
    const mo = new MutationObserver(() => { theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'; shape(false, false); refresh(); });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-motion'] });
    const onMove = (e) => {
      if (e.pointerType === 'touch') return;
      const r = canvas.getBoundingClientRect(); ptr.tx = ((e.clientX - r.left) / r.width) * 2 - 1; ptr.ty = 1 - ((e.clientY - r.top) / r.height) * 2; ptr.on = 1;
    };
    const onOut = () => { ptr.on = 0; ptr.tx = cam.sx * 0.2; ptr.ty = 0; };
    /** Ketukan membuat sel di sekitarnya melompat. */
    const onTap = (e) => {
      if (still() || e.target.closest('a, button, input, select, label, .ps')) return;
      const r = canvas.getBoundingClientRect(); const save = [ptr.tx, ptr.ty]; ptr.tx = ((e.clientX - r.left) / r.width) * 2 - 1; ptr.ty = 1 - ((e.clientY - r.top) / r.height) * 2;
      const { eye, dir } = ray(); if (e.pointerType === 'touch') [ptr.tx, ptr.ty] = save;
      for (let i = 0; i < used; i++) {
        const a = [pos[i * 3] - eye[0], pos[i * 3 + 1] - eye[1], pos[i * 3 + 2] - eye[2]]; const q = dot(a, dir); const d2 = dot(a, a) - q * q;
        const m = Math.exp(-d2 / 26); vel[i * 3 + 1] += m * (i < TRAY ? 9 : 26); if (i >= TRAY && m > 0.1) spin[i] += (seed[i] - 0.5) * 5 * m;
      }
    };
    const onVis = () => refresh();
    host.addEventListener('pointermove', onMove, { passive: true }); host.addEventListener('pointerleave', onOut); host.addEventListener('pointerdown', onTap);
    document.addEventListener('visibilitychange', onVis);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; canvas.remove(); labels.innerHTML = ''; host.classList.remove('has-gl'); });

    theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    host.classList.add('has-gl');
    resize(); shape(true, false); accT.forEach((v, i) => { acc[i] = v; }); tgt.set(pos);
    refresh();

    return {
      /** Ganti bentuk atau angkanya. */
      set(k, a) { const swap = k !== kind; kind = k; arg = a; shape(false, swap); refresh(); },
      destroy() {
        dead = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); mo.disconnect();
        document.removeEventListener('visibilitychange', onVis);
        const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext();
        canvas.remove();
      },
    };
  }

  global.SelarasField = { create, SHAPES, PAL, MAX };
})(window);
