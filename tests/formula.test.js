/* Uji mesin rumus. Jalankan: node tests/formula.test.js */
'use strict';
require('../js/formula.js');
const XL = globalThis.XL;

// Lembar kecil untuk pengujian: A1:E6
const d = XL.dateSerial;
const grid = [
  ['Kota', 'Produk', 'Unit', 'Penjualan', 'Tanggal'],
  ['Jakarta', 'Kopi', 12, 1020000, d('2024-01-03')],
  ['Bandung', 'Teh', 20, 900000, d('2024-01-05')],
  ['Jakarta', 'Teh', 25, 1125000, d('2024-01-17')],
  ['Surabaya', 'Kopi', 8, 680000, d('2024-01-08')],
  [null, '  budi   santoso ', 'JKT-0142-KP', 'a.b@contoh.id', null],
];
const ctx = {
  rows: 20,
  cols: 10,
  getCell(r, c) {
    if (r < 0 || c < 0 || r >= 20 || c >= 10) return new XL.XLError('#REF!');
    return grid[r] && grid[r][c] !== undefined ? grid[r][c] : null;
  },
};
const run = (f) => XL.evaluate(XL.parse(f.replace(/^=/, '')), ctx);
const show = (v) => (XL.isErr(v) ? v.code : JSON.stringify(v));

let pass = 0;
let fail = 0;
function eq(formula, expected) {
  let got;
  try { got = run(formula); } catch (e) { got = 'THROW ' + e.message; }
  const ok = JSON.stringify(XL.isErr(got) ? got.code : got) === JSON.stringify(expected);
  if (ok) pass++;
  else { fail++; console.log('GAGAL', formula, '=>', show(got), 'diharapkan', JSON.stringify(expected)); }
}
function fmt(v, code, expected) {
  const got = XL.formatValue(v, code);
  if (got === expected) pass++;
  else { fail++; console.log('GAGAL format', v, code, '=>', got, 'diharapkan', expected); }
}

// Aritmatika & presedensi
eq('=10+5*2', 20);
eq('=(10+5)*2', 30);
eq('=-2^2', 4);
eq('=2^3^2', 64);
eq('=50%', 0.5);
eq('=1/0', '#DIV/0!');
eq('="a"&1&TRUE', 'a1TRUE');
eq('=C2*D2', 12240000);
eq('=A2+1', '#VALUE!');
eq('=A6', 0);
eq('=--(C2>10)', 1);

// Agregat
eq('=SUM(C2:C5)', 65);
eq('=AVERAGE(C2:C5)', 16.25);
eq('=COUNT(A1:E1)', 0);
eq('=COUNT(C1:C5)', 4);
eq('=COUNTA(A1:A6)', 5);
eq('=MAX(D2:D5)', 1125000);
eq('=MIN(D2:D5)', 680000);
eq('=SUM(A1)', 0);
eq('=ROUND(2.5,0)', 3);
eq('=ROUND(-2.5,0)', -3);
eq('=ROUND(1.005,2)', 1.01);
eq('=ROUND(1234.5,-2)', 1200);
eq('=ROUNDUP(1.21,1)', 1.3);
eq('=ROUNDDOWN(-1.29,1)', -1.2);
eq('=MOD(-3,2)', 1);
eq('=SUMPRODUCT(C2:C5,D2:D5)', 12*1020000 + 20*900000 + 25*1125000 + 8*680000);
eq('=SUMPRODUCT((A2:A5="Jakarta")*C2:C5)', 37);

// Logika
eq('=IF(C2>10,"Ya","Tidak")', 'Ya');
eq('=IF(C5>10,"Ya")', false);
eq('=IF(C5>10,"Ya",)', 0);
eq('=IFS(C2>20,"A",C2>10,"B",TRUE,"C")', 'B');
eq('=AND(C2>10,D2>1000000)', true);
eq('=OR(C5>10,D5>1000000)', false);
eq('=IFERROR(1/0,"x")', 'x');
eq('=IFNA(VLOOKUP("Medan",A2:D5,2,FALSE),"tidak ada")', 'tidak ada');

// Kondisional
eq('=COUNTIF(A2:A5,"Jakarta")', 2);
eq('=COUNTIF(A2:A5,"jak*")', 2);
eq('=COUNTIF(D2:D5,">"&1000000)', 2);
eq('=COUNTIF(D2:D5,">=900000")', 3);
eq('=COUNTIF(A2:A5,"<>Jakarta")', 2);
eq('=SUMIF(A2:A5,"Jakarta",D2:D5)', 2145000);
eq('=SUMIFS(D2:D5,A2:A5,"Jakarta",B2:B5,"Teh")', 1125000);
eq('=COUNTIFS(A2:A5,"Jakarta",C2:C5,">20")', 1);
eq('=AVERAGEIF(B2:B5,"Kopi",C2:C5)', 10);
eq('=AVERAGEIFS(C2:C5,B2:B5,"Susu")', '#DIV/0!');
eq('=MAXIFS(D2:D5,B2:B5,"Kopi")', 1020000);

// Teks
eq('=PROPER(TRIM(B6))', 'Budi Santoso');
eq('=LEFT(C6,3)', 'JKT');
eq('=MID(C6,5,4)', '0142');
eq('=RIGHT(C6,2)', 'KP');
eq('=LEN("Excel")', 5);
eq('=LEFT(D6,FIND("@",D6)-1)', 'a.b');
eq('=SEARCH("KOPI","segelas kopi")', 9);
eq('=SUBSTITUTE("a-b-c","-","/")', 'a/b/c');
eq('=SUBSTITUTE("a-b-c","-","/",2)', 'a-b/c');
eq('=TEXTJOIN(", ",TRUE,A2:A6)', 'Jakarta, Bandung, Jakarta, Surabaya');
eq('=CONCAT(A2," - ",B2)', 'Jakarta - Kopi');
eq('=TEXT(1250000,"#,##0")', '1,250,000');
eq('=TEXT(0.256,"0.0%")', '25.6%');
eq('=TEXT(E2,"dd/mm/yyyy")', '03/01/2024');
eq('=TEXT(E2,"dddd, d mmmm yyyy")', 'Rabu, 3 Januari 2024');
eq('=TEXTBEFORE(D6,"@")', 'a.b');
eq('=VALUE("1,250")', 1250);
eq('=UPPER(A2:A3)', [['JAKARTA'], ['BANDUNG']]);

// Tanggal
eq('=DATE(2024,1,3)=E2', true);
eq('=YEAR(E2)', 2024);
eq('=MONTH(E4)', 1);
eq('=DAY(E4)', 17);
eq('=WEEKDAY(E2)', 4);
eq('=WEEKDAY(E2,2)', 3);
eq('=EOMONTH(E2,0)', d('2024-01-31'));
eq('=EOMONTH(E2,1)', d('2024-02-29'));
eq('=EDATE(DATE(2024,1,31),1)', d('2024-02-29'));
eq('=DATEDIF(DATE(1990,5,14),DATE(2024,12,31),"Y")', 34);
eq('=DATEDIF(DATE(2024,1,31),DATE(2024,3,1),"M")', 1);
eq('=NETWORKDAYS(DATE(2024,1,1),DATE(2024,1,31))', 23);
eq('=WORKDAY(DATE(2024,1,5),1)', d('2024-01-08'));
eq('=E4-E2', 14);

// Pencarian
eq('=VLOOKUP("Bandung",A2:D5,4,FALSE)', 900000);
eq('=VLOOKUP("Medan",A2:D5,4,FALSE)', '#N/A');
eq('=VLOOKUP("Bandung",A2:D5,9,FALSE)', '#REF!');
eq('=MATCH("Teh",B2:B5,0)', 2);
eq('=INDEX(A2:D5,3,4)', 1125000);
eq('=INDEX(A2:A5,MATCH(680000,D2:D5,0))', 'Surabaya');
eq('=XLOOKUP("Teh",B2:B5,A2:A5)', 'Bandung');
eq('=XLOOKUP("Teh",B2:B5,A2:A5,,0,-1)', 'Jakarta');
eq('=XLOOKUP("Susu",B2:B5,A2:A5,"Tidak ada")', 'Tidak ada');
eq('=XLOOKUP("Teh",B2:B5,C2:D5)', [[20, 900000]]);
eq('=XLOOKUP(950000,D2:D5,A2:A5,,-1)', 'Bandung');

// Array dinamis
eq('=UNIQUE(A2:A5)', [['Jakarta'], ['Bandung'], ['Surabaya']]);
eq('=SORT(C2:C5,1,-1)', [[25], [20], [12], [8]]);
eq('=FILTER(A2:A5,C2:C5>15)', [['Bandung'], ['Jakarta']]);
eq('=FILTER(A2:A5,(B2:B5="Kopi")*(C2:C5>10))', 'Jakarta');
eq('=FILTER(A2:A5,C2:C5>100)', '#CALC!');
eq('=FILTER(A2:A5,C2:C5>100,"kosong")', 'kosong');
eq('=SEQUENCE(2,3)', [[1, 2, 3], [4, 5, 6]]);
eq('=SORTBY(A2:A5,D2:D5,-1)', [['Jakarta'], ['Jakarta'], ['Bandung'], ['Surabaya']]);
eq('=INDEX(SORTBY(A2:A5,D2:D5,-1),SEQUENCE(2))', [['Jakarta'], ['Jakarta']]);

// Statistik lanjutan, keuangan, dan bentuk array
const close = (formula, expected, tol = 1e-6) => {
  const got = run(formula);
  if (typeof got === 'number' && Math.abs(got - expected) <= tol) pass++;
  else { fail++; console.log('GAGAL', formula, '=>', show(got), 'diharapkan ±', expected); }
};
close('=STDEV.S(C2:C5)', 7.675719, 1e-5);
close('=STDEV(C2:C5)', 7.675719, 1e-5);
close('=STDEV.P(C2:C5)', 6.647368, 1e-5);
close('=VAR.S(C2:C5)', 58.916667, 1e-5);
eq('=LARGE(C2:C5,1)', 25);
eq('=LARGE(C2:C5,2)', 20);
eq('=SMALL(C2:C5,1)', 8);
eq('=LARGE(C2:C5,5)', '#NUM!');
eq('=RANK.EQ(20,C2:C5)', 2);
eq('=RANK(8,C2:C5,1)', 1);
eq('=RANK(99,C2:C5)', '#N/A');
eq('=MEDIAN(C2:C5)', 16);
eq('=PERCENTILE.INC(C2:C5,0.5)', 16);
eq('=QUARTILE.INC(C2:C5,1)', 11);
eq('=QUARTILE(C2:C5,3)', 21.25);
eq('=MODE.SNGL(1,2,2,3)', 2);
close('=CORREL(C2:C5,D2:D5)', 0.744083, 1e-5);
close('=SLOPE(D2:D5,C2:C5)', 18521.9236, 1e-3);
close('=FORECAST.LINEAR(30,D2:D5,C2:C5)', 1185926.45, 0.01);
close('=INTERCEPT(D2:D5,C2:C5)', 630268.74, 0.01);
eq('=MROUND(1234,50)', 1250);
eq('=CEILING.MATH(1201,100)', 1300);
eq('=FLOOR.MATH(1299,100)', 1200);
close('=PMT(1%,12,-1000000)', 88848.79, 0.01);
close('=FV(0.5%,12,-100000)', 1233556.3, 0.1);
close('=PV(1%,12,-88848.79)', 1000000, 0.1);
close('=NPV(10%,100,100)', 173.5537, 0.001);
eq('=TAKE(A2:A5,2)', [['Jakarta'], ['Bandung']]);
eq('=TAKE(C2:C5,-1)', 8);
eq('=DROP(A2:B3,1)', [['Bandung', 'Teh']]);
eq('=CHOOSECOLS(A2:D3,1,-1)', [['Jakarta', 1020000], ['Bandung', 900000]]);
eq('=CHOOSEROWS(A2:A5,-1)', 'Surabaya');
eq('=VSTACK(A2,A3)', [['Jakarta'], ['Bandung']]);
eq('=HSTACK(A2,C2)', [['Jakarta', 12]]);
eq('=TAKE(SORTBY(A2:A5,C2:C5,-1),2)', [['Jakarta'], ['Bandung']]);

// LET & error
eq('=LET(x,C2,y,C3,x+y)', 32);
eq('=LET(p,D2,t,1000000,IF(p>=t,p*5%,p*2%))', 51000);
eq('=SUMX(A1)', '#NAME?');
eq('=Jakarta', '#NAME?');

// Sintaks
for (const bad of ['=SUM(A1', '=1+', '="abc', '=(1+2))', '=1 2']) {
  try { XL.parse(bad.slice(1)); fail++; console.log('GAGAL: sintaks seharusnya ditolak', bad); }
  catch (e) { pass++; }
}

// Format tampilan
fmt(1250000, '#,##0', '1,250,000');
fmt(0.125, '0%', '13%');
fmt(1234.5, '#,##0.00', '1,234.50');
fmt(-5, '"Rp" #,##0', '-Rp 5');
fmt(d('2024-03-12'), 'dd/mm/yyyy', '12/03/2024');
fmt(d('2024-03-12'), 'mmm yyyy', 'Mar 2024');
fmt(0.1 + 0.2, null, '0.3');

// Geser rumus (salin)
const shiftCases = [
  ['=B4*$B$1', 1, 0, '=B5*$B$1'],
  ['=$A2*B$1', 1, 1, '=$A3*C$1'],
  ['=SUM(A1:A3)&"A1"', 2, 0, '=SUM(A3:A5)&"A1"'],
  ['=LOG10(A1)', 1, 0, '=LOG10(A2)'],
];
for (const [src, dr, dc, want] of shiftCases) {
  const got = XL.shiftFormula(src, dr, dc);
  if (got === want) pass++;
  else { fail++; console.log('GAGAL shift', src, '=>', got, 'diharapkan', want); }
}
const norm = XL.normalizeFormula('=sum(a1:b2)&"sum(x)"');
if (norm === '=SUM(A1:B2)&"sum(x)"') pass++; else { fail++; console.log('GAGAL normalize', norm); }

// F4: [rumus, awal blok, akhir blok, hasil, posisi kursor sesudahnya]
const f4Cases = [
  ['=A1', 3, 3, '=$A$1', 5],
  ['=$A$1', 5, 5, '=A$1', 4],
  ['=A$1', 4, 4, '=$A1', 4],
  ['=$A1', 4, 4, '=A1', 3],
  ['=SUM(A1:B5)', 10, 10, '=SUM($A$1:$B$5)', 14],
  ['=SUM(A1:B5)', 6, 6, '=SUM($A$1:$B$5)', 14],
  ['=a1*B2', 3, 3, '=$A$1*B2', 5],
  ['=A1*B2', 6, 6, '=A1*$B$2', 8],
  ['=A1*B2', 0, 6, '=$A$1*$B$2', 10],
  ['=LOG10(5)', 6, 6, null],
  ['="A1"&B1', 3, 3, null],
  ['=SUM(', 5, 5, null],
];
for (const [src, s0, s1, want, caret] of f4Cases) {
  const got = XL.toggleAbsolute(src, s0, s1);
  const ok = want === null ? got === null : got && got.value === want && (caret === undefined || got.end === caret);
  if (ok) pass++;
  else { fail++; console.log('GAGAL F4', src, s0, s1, '=>', got, 'diharapkan', want, caret); }
}

console.log(`\n${pass} lulus, ${fail} gagal`);
process.exit(fail ? 1 : 0);
