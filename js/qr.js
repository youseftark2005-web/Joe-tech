// QR وباركود بيترسموا هنا على الجهاز، من غير موقع تاني يشوف بيانات العميل

// QR (بايتات، تصحيح أخطاء M، لحد 106 حرف). بيرجّع مربعات true/false
function qrGrid(text) {
  const bytes = [...new TextEncoder().encode(text)];
  const total = [26, 44, 70, 100, 134, 172], ecc = [10, 16, 26, 18, 24, 16], parts = [1, 1, 1, 2, 2, 4];
  const v = total.findIndex((t, i) => bytes.length + 2 <= t - ecc[i] * parts[i]);
  if (v < 0) throw new Error('QR: الكلام طويل');
  const size = 21 + v * 4, room = total[v] - ecc[v] * parts[v];

  const bits = [], push = (value, n) => { for (let i = n - 1; i >= 0; i--) bits.push(value >> i & 1); };
  push(4, 4); push(bytes.length, 8); bytes.forEach(b => push(b, 8));
  push(0, Math.min(4, room * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let pad = 0xEC; data.length < room; pad ^= 0xEC ^ 0x11) data.push(pad);

  // Reed-Solomon
  const mul = (a, b) => { let r = 0; for (let i = 7; i >= 0; i--) { r = r << 1 ^ (r >> 7) * 0x11D; r ^= (b >> i & 1) * a; } return r; };
  const gen = Array(ecc[v]).fill(0); gen[ecc[v] - 1] = 1;
  for (let i = 0, root = 1; i < ecc[v]; i++, root = mul(root, 2)) gen.forEach((_, j) => { gen[j] = mul(gen[j], root) ^ (gen[j + 1] || 0); });
  const rest = block => block.reduce((r, b) => { const f = b ^ r[0]; return [...r.slice(1), 0].map((n, i) => n ^ mul(gen[i], f)); }, Array(ecc[v]).fill(0));
  const each = room / parts[v]; // في المقاسات دي كل الأجزاء قد بعض
  const blocks = Array.from({ length: parts[v] }, (_, i) => data.slice(i * each, (i + 1) * each));
  const checks = blocks.map(rest), words = [];
  for (let i = 0; i < each; i++) blocks.forEach(b => words.push(b[i]));
  for (let i = 0; i < ecc[v]; i++) checks.forEach(b => words.push(b[i]));

  const grid = Array.from({ length: size }, () => Array(size).fill(false)), fixed = grid.map(r => r.map(() => false));
  const set = (x, y, on) => { if (x >= 0 && y >= 0 && x < size && y < size) { grid[y][x] = on; fixed[y][x] = true; } };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const square = (cx, cy, r, blank) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, !blank.includes(d)); } };
  [[3, 3], [size - 4, 3], [3, size - 4]].forEach(([x, y]) => square(x, y, 4, [2, 4]));
  if (v) square(size - 7, size - 7, 2, [1]);
  const format = mask => {
    let r = mask; // M = 00
    for (let i = 0; i < 10; i++) r = r << 1 ^ (r >> 9) * 0x537;
    const f = (mask << 10 | r) ^ 0x5412, bit = i => Boolean(f >> i & 1);
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
  };
  format(0);
  for (let right = size - 1, i = 0; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) for (let j = 0; j < 2; j++) {
      const x = right - j, y = (right + 1 & 2) === 0 ? size - 1 - step : step;
      if (!fixed[y][x] && i < words.length * 8) { grid[y][x] = Boolean(words[i >> 3] >> 7 - (i & 7) & 1); i++; }
    }
  }
  const masks = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2,
    (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
  const flip = m => grid.forEach((row, y) => row.forEach((_, x) => { if (!fixed[y][x] && !masks[m](x, y)) row[x] = !row[x]; }));
  // القناع اللي بيطلع أسهل في القراية
  const score = () => {
    let bad = 0, dark = 0;
    for (const lines of [grid, grid.map((_, i) => grid.map(r => r[i]))]) for (const l of lines) {
      const s = l.map(b => b ? 1 : 0).join('');
      (s.match(/0{5,}|1{5,}/g) || []).forEach(run => { bad += run.length - 2; });
      for (let i = 0; i + 11 <= size; i++) if (['10111010000', '00001011101'].includes(s.slice(i, i + 11))) bad += 40;
    }
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      dark += grid[y][x];
      if (x && y && grid[y][x] === grid[y][x - 1] && grid[y][x] === grid[y - 1][x] && grid[y][x] === grid[y - 1][x - 1]) bad += 3;
    }
    return bad + Math.floor(Math.abs(dark / size / size - .5) * 20) * 10;
  };
  let best = 0, least = Infinity;
  masks.forEach((_, m) => { flip(m); format(m); const s = score(); if (s < least) { least = s; best = m; } flip(m); });
  flip(best); format(best);
  return grid;
}

function drawQr(c, text, x, y, width) {
  const grid = qrGrid(text), cell = Math.floor(width / grid.length), off = Math.floor((width - cell * grid.length) / 2);
  c.fillStyle = '#000';
  grid.forEach((row, j) => row.forEach((on, i) => { if (on) c.fillRect(x + off + i * cell, y + off + j * cell, cell, cell); }));
}

// باركود Code 128 (حروف وأرقام إنجليزي)
const code128 = '212222222122222221121223121322131222122213122312132212221213221312231212112232122132122231113222123122123221223211221132221231213212223112312131311222321122321221312212322112322211212123212321232121111323131123131321112313132113132311211313231113231311112133112331132131113123113321133121313121211331231131213113213311213131311123311321331121312113312311332111314111221411431111111224111422121124121421141122141221112214112412122114122411142112142211241211221114413111241112134111111242121142121241114212124112124211411212421112421211212141214121412121111143111341131141114113114311411113411311113141114131311141411131211412211214211232'.match(/.{6}/g);
function drawBarcode(c, text, x, y, width, height) {
  const codes = [104, ...[...text].map(l => l.charCodeAt(0) - 32)];
  codes.push(codes.reduce((sum, n, i) => sum + n * Math.max(1, i), 0) % 103);
  const bars = codes.map(n => code128[n]).join('') + '2331112', units = [...bars].reduce((s, n) => s + +n, 0), unit = Math.floor(width / units);
  let at = x + Math.floor((width - unit * units) / 2);
  c.fillStyle = '#000';
  [...bars].forEach((n, i) => { if (i % 2 === 0) c.fillRect(at, y, n * unit, height); at += n * unit; });
}
