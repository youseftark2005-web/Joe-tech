// مجسمات الأجهزة بخامات وإضاءة حقيقية (Three.js). كل المقاسات بالمللي
// phone3d.js هو اللي بيعرضها ويحرّكها، وdevices3d.js هو البديل لو المتصفح مايدعمش 3D
const real3d = (() => {
  // ---------- أشكال ----------
  // نقط مستطيل بحواف مدوّرة. e أكبر من 2 = حواف أنعم زي الأجهزة الحقيقية
  // flat = 1 أو -1: الجنب ده أركانه قايمة (ناحية المفصلة في الأيفون Duo)
  function outline(w, h, r, e = 2, n = 14, flat = 0) {
    r = Math.max(.01, Math.min(r, w / 2, h / 2));
    const pts = [];
    for (let k = 0; k < 4; k++) {
      const sx = k === 0 || k === 3 ? 1 : -1, sy = k < 2 ? 1 : -1, q = sx === flat ? .01 : r;
      for (let j = 0; j <= n; j++) {
        const a = (k + j / n) * Math.PI / 2, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
        pts.push([sx * (w / 2 - q + q * c ** (2 / e)), sy * (h / 2 - q + q * s ** (2 / e))]);
      }
    }
    return pts;
  }

  // جسم ناعم من حلقات فوق بعض: {w, h, r, z} أو {w, h, r, m} لو الحلقة ماشية على منحنى
  function loft(rings, { e = 2, n = 14, flat = 0 } = {}) {
    const pos = [], index = [], size = 4 * (n + 1), v = new THREE.Vector3();
    const push = (x, y, ring) => { v.set(x, y, ring.z || 0); if (ring.m) v.applyMatrix4(ring.m); pos.push(v.x, v.y, v.z); };
    rings.forEach(ring => outline(ring.w, ring.h, ring.r, e, n, flat).forEach(([x, y]) => push(x, y, ring)));
    for (let i = 0; i < rings.length - 1; i++) {
      for (let j = 0; j < size; j++) {
        const a = i * size + j, b = i * size + (j + 1) % size;
        index.push(a, b, b + size, a, b + size, a + size);
      }
    }
    const last = rings.length - 1, first = pos.length / 3;
    push(0, 0, rings[0]); push(0, 0, rings[last]);
    for (let j = 0; j < size; j++) {
      index.push(first, (j + 1) % size, j, first + 1, last * size + j, last * size + (j + 1) % size);
    }
    // الوش لازم يبقى لبره دايمًا، حتى لو الحلقات ماشية بالعكس
    let volume = 0;
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3];
      volume += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]);
    }
    if (volume < 0) index.reverse();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  }

  // لوح سمكه t وحافته ملفوفة بنصف قطر b
  function slab(w, h, t, r, b, opt) {
    const rings = [], steps = 7;
    b = Math.min(b, t / 2);
    for (const side of [-1, 1]) {
      for (let i = 0; i <= steps; i++) {
        const a = (side < 0 ? 1 - i / steps : i / steps) * Math.PI / 2, inset = b * (1 - Math.cos(a));
        rings.push({ w: w - 2 * inset, h: h - 2 * inset, r: r - inset, z: side * (t / 2 - b + b * Math.sin(a)) });
      }
    }
    return loft(rings, opt);
  }

  // جسم منفوخ زي الصابونة
  function pillow(w, h, t, r, puff, power = 2.2) {
    const rings = [], steps = 26;
    for (let i = 0; i <= steps; i++) {
      const u = -Math.cos(i / steps * Math.PI), inset = puff * (1 - (1 - Math.abs(u) ** power) ** (1 / power));
      rings.push({ w: w - 2 * inset, h: h - 2 * inset, r: Math.max(r - inset * .75, 1), z: u * t / 2 });
    }
    return loft(rings, { n: 18 });
  }

  // وش مسطح عليه صورة. crop = الجزء المستخدم من الصورة [شمال، فوق، يمين، تحت]
  function face(w, h, r, e = 2, crop = [0, 0, 1, 1], frame = [w, h, 0, 0], flat = 0) {
    const shape = new THREE.Shape(outline(w, h, r, e, 18, flat).map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ShapeGeometry(shape), p = g.attributes.position, uv = g.attributes.uv, [fw, fh, fx, fy] = frame;
    for (let i = 0; i < p.count; i++) {
      const u = (p.getX(i) + fx) / fw + .5, t = .5 - (p.getY(i) + fy) / fh;
      uv.setXY(i, crop[0] + u * (crop[2] - crop[0]), 1 - (crop[1] + t * (crop[3] - crop[1])));
    }
    return g;
  }

  // أنبوبة ماشية على نقط، وقطرها بيتغير
  function sweep(path, radius, steps = 60, flat = 1) {
    const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p)));
    const frames = curve.computeFrenetFrames(steps, false), rings = [];
    for (let i = 0; i <= steps; i++) {
      const r = Math.max(.02, radius(i / steps));
      rings.push({ w: 2 * r, h: 2 * r * flat, r, m: new THREE.Matrix4().makeBasis(frames.normals[i], frames.binormals[i], frames.tangents[i]).setPosition(curve.getPointAt(i / steps)) });
    }
    return loft(rings, { n: 8 });
  }

  // ---------- خامات ----------
  const tint = (hex, to = hex, t = 0) => new THREE.Color(hex).lerp(new THREE.Color(to), t).convertSRGBToLinear();
  const metal = (hex, rough = .34, metalness = .82) => new THREE.MeshStandardMaterial({ color: tint(hex), metalness, roughness: rough, side: THREE.DoubleSide });
  const plastic = (hex, rough = .5) => new THREE.MeshStandardMaterial({ color: tint(hex), metalness: 0, roughness: rough, envMapIntensity: .78, side: THREE.DoubleSide });
  const gloss = (hex, rough = .3) => new THREE.MeshPhysicalMaterial({ color: tint(hex), metalness: 0, roughness: rough, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: .62 });
  // الطبقات اللي لازقة في بعض: رقم أكبر = أقرب للعين، علشان مايظهرش خطوط ولا مثلثات
  const layer = n => ({ polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -8 * n });
  const lit = map => new THREE.MeshBasicMaterial({ map, toneMapped: false, ...layer(1) });
  // طبقة زجاج فوق الشاشة: بتضيف انعكاس الإضاءة بس
  const shine = () => new THREE.MeshPhysicalMaterial({ color: 0, metalness: 0, roughness: .03, envMapIntensity: .42, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, ...layer(2) });

  function painted(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = Math.round(w); c.height = Math.round(h);
    draw(c.getContext('2d'), c.width, c.height);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 8;
    return t;
  }

  function add(parent, geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

  // ---------- الشاشات ----------
  const FONT = '-apple-system, "SF Pro Display", "Helvetica Neue", "Segoe UI", Roboto, Arial, sans-serif';
  function round(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  // خلفية حرير متموّج بلون قريب من لون الجهاز
  function silk(c, x, y, w, h, hex) {
    const hsl = {};
    new THREE.Color(hex).getHSL(hsl);
    const plain = hsl.s < .16, hue = plain ? 218 : hsl.h * 360, sat = plain ? 46 : Math.min(78, 40 + hsl.s * 45);
    const bg = c.createLinearGradient(x, y, x + w, y + h);
    bg.addColorStop(0, `hsl(${hue + 14},${sat}%,13%)`);
    bg.addColorStop(1, `hsl(${hue - 12},${sat}%,30%)`);
    c.fillStyle = bg;
    c.fillRect(x, y, w, h);
    const lines = 240, unit = Math.max(w, h);
    c.lineWidth = unit / lines * 2.6;
    for (let i = 0; i < lines; i++) {
      const t = i / lines, fold = Math.sin(t * 13 + Math.sin(t * 5) * 2) * .5 + .5, top = y + h * (.26 + t * .95);
      c.strokeStyle = `hsla(${hue + (t - .5) * 46},${sat + 8}%,${14 + fold ** 2 * 54}%,.8)`;
      c.beginPath();
      c.moveTo(x - w * .1, top + h * .12 * Math.sin(t * 3));
      c.bezierCurveTo(x + w * .3, top - h * (.34 - t * .2), x + w * .62, top + h * (.24 - t * .12), x + w * 1.1, top - h * .2);
      c.stroke();
    }
    const shade = c.createLinearGradient(0, y, 0, y + h * .5);
    shade.addColorStop(0, 'rgba(0,0,0,.34)');
    shade.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = shade;
    c.fillRect(x, y, w, h);
  }

  function clock(c, x, y, size) {
    c.fillStyle = 'rgba(255,255,255,.96)';
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.direction = 'ltr';
    c.font = `600 ${size * .23}px ${FONT}`;
    c.fillText(new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }), x, y);
    c.font = `600 ${size}px ${FONT}`;
    c.fillText('9:41', x, y + size * .98);
  }

  function battery(c, x, y, s) {
    c.strokeStyle = c.fillStyle = '#fff';
    c.lineWidth = s * .09;
    round(c, x, y, s * 2.1, s, s * .3); c.stroke();
    round(c, x + s * .18, y + s * .18, s * 1.55, s * .64, s * .16); c.fill();
    for (let i = 0; i < 4; i++) { round(c, x - s * 2.3 + i * s * .42, y + s * (.75 - i * .22), s * .28, s * (.25 + i * .22), s * .08); c.fill(); }
  }

  // شاشة موبايل أو آيباد كاملة بالحواف السودا (أو البيضا)
  function touchScreen(w, h, r, { px, bezel, home = 0, white = false, cut = '', hex, tablet = false }) {
    return painted(w * px, h * px, (c, W, H) => {
      c.scale(W / w, H / h);
      c.fillStyle = white ? '#f3f3f1' : '#050506';
      c.fillRect(0, 0, w, h);
      const top = home || bezel, sw = w - 2 * bezel, sh = h - 2 * top;
      c.save();
      round(c, bezel, top, sw, sh, home ? .4 : r - bezel);
      c.clip();
      silk(c, bezel, top, sw, sh, hex);
      const size = tablet ? w * .13 : w * .235;
      clock(c, w / 2, top + sh * (tablet ? .12 : home ? .13 : .135), size);
      const s = tablet ? 3 : 2.9, line = tablet ? top + 3 : home ? top + 2 : bezel + 4.6;
      battery(c, w - bezel - s * (home || tablet ? 3.1 : 4), line, s);
      c.fillStyle = 'rgba(255,255,255,.92)';
      if (!home) { round(c, w / 2 - w * .17, h - bezel - 3, w * .34, 1.3, 1); c.fill(); }
      if (!home && !tablet) {
        for (const side of [-1, 1]) {
          c.fillStyle = 'rgba(10,12,18,.42)';
          c.beginPath(); c.arc(w / 2 + side * w * .33, h - bezel - 13, 5.4, 0, 7); c.fill();
          c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = .55;
          const x = w / 2 + side * w * .33, y = h - bezel - 13;
          if (side < 0) { round(c, x - 1.15, y - 2.8, 2.3, 1.5, .3); c.fill(); round(c, x - .8, y - .9, 1.6, 3.8, .5); c.fill(); }
          else { round(c, x - 2.7, y - 1.7, 5.4, 3.9, .9); c.stroke(); c.beginPath(); c.arc(x, y + .3, 1.15, 0, 7); c.stroke(); }
        }
      }
      c.restore();
      // النوتش أو الجزيرة أو زرار الهوم
      c.fillStyle = '#000';
      if (cut === 'notch' || cut === 'small') {
        const nw = cut === 'small' ? 26.5 : 34.8, nh = 5.6;
        round(c, w / 2 - nw / 2, bezel - 3, nw, nh + 3, 3); c.fill();
        c.fillStyle = '#1c1f26'; round(c, w / 2 - 4, bezel - 1.6, 8, .8, .4); c.fill();
        lensDot(c, w / 2 + nw * (cut === 'small' ? -.32 : .27), bezel + 2.1, 1.35);
      }
      if (cut === 'island') { round(c, w / 2 - 10.2, bezel + 1.8, 20.4, 6, 3); c.fill(); lensDot(c, w / 2 + 6.9, bezel + 4.8, 1.5); }
      if (home) {
        const line = white ? '#c4c4c1' : '#2c2e33', y = h - home / 2;
        c.strokeStyle = line; c.lineWidth = .7;
        c.fillStyle = white ? '#eeeeec' : '#0a0a0c';
        c.beginPath(); c.arc(w / 2, y, tablet ? 5 : 5.3, 0, 7); c.fill(); c.stroke();
        if (!tablet) { c.fillStyle = white ? '#55585f' : '#1f2126'; round(c, w / 2 - 5, home * .5, 10, 1.3, .7); c.fill(); }
        lensDot(c, tablet ? w / 2 : w / 2 - 9.5, home * (tablet ? .5 : .5) + (tablet ? 0 : .65), 1.1);
      }
      if (tablet && !home) lensDot(c, w - bezel / 2, h / 2, 1.1);
    });
  }
  function lensDot(c, x, y, r) {
    const g = c.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r);
    g.addColorStop(0, '#3e5a8c'); g.addColorStop(.45, '#0f1830'); g.addColorStop(1, '#030305');
    c.fillStyle = g;
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }

  // سطح مكتب للماك
  function desktopScreen(w, h, r, { px, bezel, notch, hex, chin = 0 }) {
    return painted(w * px, h * px, (c, W, H) => {
      c.scale(W / w, H / h);
      c.fillStyle = '#050506';
      c.fillRect(0, 0, w, h);
      const sw = w - 2 * bezel, sh = h - 2 * bezel - chin;
      c.save();
      round(c, bezel, bezel, sw, sh, r);
      c.clip();
      silk(c, bezel, bezel, sw, sh, hex);
      const bar = notch ? 8 : 6;
      c.fillStyle = 'rgba(8,10,18,.38)'; c.fillRect(bezel, bezel, sw, bar);
      c.fillStyle = '#fff'; c.direction = 'ltr'; c.textBaseline = 'middle'; c.font = `600 ${bar * .5}px ${FONT}`;
      c.textAlign = 'left'; c.fillText('Finder   File   Edit   View   Go', bezel + 7, bezel + bar / 2);
      c.textAlign = 'right'; c.fillText('9:41', w - bezel - 6, bezel + bar / 2);
      // نافذة وشريط التطبيقات
      const dw = sw * .5, dh = 15, dx = w / 2 - dw / 2, dy = bezel + sh - dh - 4;
      c.fillStyle = 'rgba(255,255,255,.24)'; round(c, dx, dy, dw, dh, 4.5); c.fill();
      ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#a855f7', '#e5e7eb', '#14b8a6', '#6366f1', '#f97316'].forEach((col, i) => {
        const s = 10.5, x = dx + (dw - 9 * s - 8 * (dw - 9 * s - 8) / 8) / 2 + i * (s + (dw - 9 * s - 8) / 8), y = dy + 2.2;
        const g = c.createLinearGradient(0, y, 0, y + s);
        g.addColorStop(0, '#fff'); g.addColorStop(.02, col); g.addColorStop(1, '#' + new THREE.Color(col).multiplyScalar(.62).getHexString());
        c.fillStyle = g; round(c, x, y, s, s, 2.6); c.fill();
      });
      c.restore();
      if (notch) { c.fillStyle = '#050506'; round(c, w / 2 - 16, bezel - 4, 32, 11, 2.4); c.fill(); lensDot(c, w / 2, bezel + 2.4, 1.2); }
      else lensDot(c, w / 2, bezel / 2, 1);
    });
  }

  // ---------- قطع مشتركة ----------
  let lensMap;
  // عدسة كاميرا بارزة: حلقة معدن، وجواها زجاج غامق
  function lens(parent, x, y, z, r, ring, tall = 1.6) {
    lensMap = lensMap || painted(256, 256, c => {
      const g = c.createRadialGradient(128, 128, 4, 128, 128, 128);
      [[0, '#020409'], [.17, '#0b1a35'], [.24, '#30538c'], [.29, '#0c1222'], [.46, '#050609'], [.5, '#262b35'], [.53, '#08090c'], [.75, '#0b0c10'], [.8, '#23262d'], [.84, '#050506'], [1, '#050506']].forEach(s => g.addColorStop(...s));
      c.fillStyle = g; c.fillRect(0, 0, 256, 256);
      const f = c.createRadialGradient(98, 92, 2, 98, 92, 50);
      f.addColorStop(0, 'rgba(190,215,255,.75)'); f.addColorStop(.3, 'rgba(110,130,220,.25)'); f.addColorStop(1, 'rgba(80,60,160,0)');
      c.fillStyle = f; c.fillRect(0, 0, 256, 256);
    });
    const p = [[r * .86, 0], [r, 0], [r, tall * .82], [r * .975, tall * .96], [r * .93, tall], [r * .87, tall], [r * .86, tall * .8]].map(a => new THREE.Vector2(...a));
    const g = new THREE.LatheGeometry(p, 48);
    g.rotateX(Math.PI / 2);
    add(parent, g, ring, x, y, z);
    add(parent, new THREE.CircleGeometry(r * .88, 48), lit(lensMap), x, y, z + tall * .82);
    add(parent, new THREE.CircleGeometry(r * .88, 48), shine(), x, y, z + tall * .84);
  }
  function flash(parent, x, y, z, r) {
    add(parent, new THREE.CircleGeometry(r, 32), gloss('#f6eed6', .35), x, y, z);
    add(parent, new THREE.RingGeometry(r, r * 1.14, 32), plastic('#9b978c', .4), x, y, z + .01);
  }
  // خرم أو منفذ على سطح
  const hole = (parent, w, h, x, y, z) => add(parent, face(w, h, h / 2), plastic('#07080a', .7), x, y, z);

  // ---------- أيفون ----------
  // [عرض، طول، سمك، نص قطر الركن، شكل الحافة، الشاشة]
  function phoneSize(model) {
    const m = model.replace('iPhone ', '');
    const rows = [
      [/^SE 1/, 58.6, 123.8, 7.6, 9, .5, 'home'], [/^(6|6s|7|8) Plus/, 77.9, 158.2, 7.4, 11, 9, 'home'], [/^(6|6s|7|8|SE [23])$/, 67.1, 138.3, 7.2, 10.5, 9, 'home'],
      [/^(X|XS|11 Pro)$/, 71, 143.8, 7.9, 12.5, 9, 'notch'], [/^(XS Max|11 Pro Max)/, 77.6, 157.8, 7.9, 12.5, 9, 'notch'], [/^(XR|11)$/, 75.7, 150.9, 8.3, 13, 9, 'notch'],
      [/^12 mini/, 64.2, 131.5, 7.4, 11.5, .55, 'notch'], [/^13 mini/, 64.2, 131.5, 7.65, 11.5, .55, 'small'], [/^12 Pro Max/, 78.1, 160.8, 7.4, 12.5, .55, 'notch'], [/^12/, 71.5, 146.7, 7.4, 12, .55, 'notch'],
      [/^13 Pro Max/, 78.1, 160.8, 7.65, 12.5, .55, 'small'], [/^14 Plus/, 78.1, 160.8, 7.8, 12.5, .55, 'small'], [/^(13|14$|16e)/, 71.5, 146.7, 7.7, 12, .55, 'small'],
      [/^14 Pro Max/, 77.6, 160.7, 7.85, 13, .55, 'island'], [/^14 Pro/, 71.5, 147.5, 7.85, 12.5, .55, 'island'],
      [/^15 Pro Max/, 76.7, 159.9, 8.25, 13.5, 1.5, 'island'], [/^15 Pro/, 70.6, 146.6, 8.25, 13, 1.5, 'island'], [/^1[56] Plus/, 77.8, 160.9, 7.8, 13.5, 1.5, 'island'], [/^1[56]$/, 71.6, 147.6, 7.8, 13, 1.5, 'island'],
      [/^16 Pro Max/, 77.6, 163, 8.25, 14, 1.4, 'island'], [/^16 Pro/, 71.5, 149.6, 8.25, 13.5, 1.4, 'island'], [/^17$/, 71.5, 149.6, 7.95, 13.5, 1.5, 'island'],
      [/^Air/, 74.7, 156.2, 5.64, 13.5, 1.6, 'island'], [/^1[78] Pro Max/, 78, 163.4, 8.75, 14, 2.4, 'island'], [/^1[78] Pro/, 71.9, 150, 8.75, 13.5, 2.4, 'island']
    ];
    return (rows.find(r => r[0].test(m)) || [0, 71.5, 147, 7.8, 12.5, 1, 'island']).slice(1);
  }

  // مكان الكاميرا على صورة الضهر: plate = البروز [شمال، فوق، يمين، تحت]، dots = العدسات [س، ص، نص القطر من العرض]
  const twoTall = [[.172, .077, .083], [.172, .158, .083]], twoTilt = [[.172, .081, .086], [.338, .159, .086]], three = [[.17, .083, .096], [.17, .188, .096], [.355, .136, .096]];
  const camera = {
    '6': [0, [[.195, .07, .055]]], '6s': [0, [[.195, .07, .055]]], '6-plus': [0, [[.18, .065, .05]]], '6s-plus': [0, [[.18, .065, .05]]], '7': [0, [[.145, .077, .067]]], '8': [0, [[.16, .07, .06]]],
    'xr': [0, [[.17, .075, .07]]], 'x': [[.085, .017, .24, .213], [[.16, .08, .06], [.16, .17, .06]]], 'xs-max': [[.085, .017, .24, .213], [[.16, .08, .06], [.16, .17, .06]]],
    '11': [[.05, .024, .425, .203], twoTall], '12': [[.05, .024, .425, .203], twoTall], '13': [[.05, .024, .425, .203], twoTilt], '14': [[.05, .024, .425, .203], twoTilt], '15': [[.05, .024, .425, .203], twoTilt],
    '11-pro': [[.05, .02, .455, .245], three], '12-pro': [[.05, .02, .47, .25], three], '13-pro': [[.04, .012, .55, .267], three], '14-pro': [[.035, .012, .565, .277], three], '15-pro': [[.03, .015, .58, .283], three],
    '16e': [0, [[.184, .086, .088]]], '16': [[.078, .03, .285, .238], [[.178, .083, .083], [.178, .186, .083]]], '17': [[.078, .03, .285, .238], [[.178, .083, .083], [.178, .186, .083]]],
    'air': [[.075, .015, .985, .178], [[.323, .083, .11]]], '16-pro-max': [[.15, .015, .655, .278], [[.308, .073, .11], [.538, .142, .11], [.296, .202, .11]]],
    '17-pro-max': [[.075, .012, .985, .272], [[.302, .071, .112], [.558, .138, .112], [.308, .2, .112]]], '18-pro-max': [[.075, .012, .985, .272], [[.308, .071, .112], [.552, .138, .112], [.308, .2, .112]]]
  };
  const tilted = { '16-pro-max': .075, '17-pro-max': .066, '18-pro-max': .066, 'air': .055 }; // الصور دي باين فيها جنب الجهاز، فبنقصّه

  function phone(model, [key, , hex], maps, photoKey) {
    if (/Duo/.test(model)) return foldable(key, hex);
    const g = new THREE.Group();
    let [w, h, t, r, edge, front] = phoneSize(model);
    const e = front === 'home' ? 2 : 2.35, polished = /Pro|^iPhone (X|XS|XS Max)$|Air/.test(model) && !/1[567] Pro|18 Pro/.test(model) || key === 'jetblack';
    const pale = /white|starlight|silver|starwhite/i.test(key);
    const frame = metal(hex, key === 'jetblack' ? .08 : polished ? .12 : .33, pale ? .7 : .84);
    add(g, slab(w, h, t, r, edge, { e, n: 20 }), frame);

    // الوش
    const lip = edge > 5 ? 1.5 : Math.max(.45, edge * .75), fw = w - 2 * lip, fh = h - 2 * lip, fr = r - lip, z = t / 2 + .03;
    const m = model.replace('iPhone ', '');
    const white = front === 'home' && !/^SE [23]/.test(m) && (/silver|gold|white|starlight/.test(key) || key === 'red' && /^7/.test(m));
    const pro = /Pro|Air|^17$/.test(m);
    const bezel = front === 'home' ? (/Plus/.test(m) ? 3.6 : 3.2) : /1[678] Pro/.test(m) ? 1.15 : pro ? 1.75 : /^(XR|11)$/.test(m) ? 3.3 : 2.3;
    const screen = touchScreen(fw, fh, fr, { px: 8, bezel, home: front === 'home' ? (/Plus/.test(m) ? 17.4 : /SE 1/.test(m) ? 16.6 : 16.2) : 0, white, cut: front, hex });
    add(g, slab(fw + .3, fh + .3, .5, fr + .15, .24, { e, n: 20 }), gloss(white ? '#f3f3f1' : '#050506', .2), 0, 0, t / 2 - .22);
    add(g, face(fw, fh, fr, e), lit(screen), 0, 0, z + .02);
    add(g, face(fw, fh, fr, e), shine(), 0, 0, z + .06);

    // الضهر: صورة الجهاز الحقيقية وعليها إضاءة
    const rear = group(g);
    rear.rotation.y = Math.PI;
    const left = tilted[photoKey] || .012, crop = [left, .008, .988, .992];
    const skin = () => new THREE.MeshPhysicalMaterial({
      map: maps[1], emissiveMap: maps[1], emissive: 0xffffff, emissiveIntensity: .42, color: new THREE.Color(.42, .42, .42),
      roughness: .45, clearcoat: pro && !/^X/.test(m) ? .25 : .9, clearcoatRoughness: pro ? .35 : .06, ...layer(1)
    });
    const flatBack = /^(6|7)/.test(m) || /^SE 1/.test(m);
    if (!flatBack) add(rear, slab(fw + .3, fh + .3, .5, fr + .15, .24, { e, n: 20 }), gloss(hex, .3), 0, 0, t / 2 - .22);
    add(rear, face(fw, fh, fr, e, crop), skin(), 0, 0, z + .02);

    const [plate, dots] = camera[photoKey] || [0, []], span = crop[2] - left;
    const at = (u, v) => [((u - left) / span - .5) * fw, (.5 - (v - .008) / .984) * fh];
    let base = z;
    if (plate) {
      const [x0, y0] = at(plate[0], plate[1]), [x1, y1] = at(plate[2], plate[3]), pw = x1 - x0, ph = y0 - y1, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      const high = photoKey === 'air' ? 2.6 : /^1[78]/.test(photoKey) && /max/.test(photoKey) ? 2.2 : 1.3, pr = Math.min(pw, ph) * (/^(16|17|x|xs-max|air)$/.test(photoKey) ? .5 : /max/.test(photoKey) ? .27 : .26);
      add(rear, slab(pw, ph, high * 2, pr, Math.min(high * .8, 1.3)), /air|1[78]-pro/.test(photoKey) ? metal(hex, .36, .7) : gloss(hex, .32), cx, cy, z);
      base = z + high + .02;
      const cut = Math.min(high * .8, 1.3) * .8;
      add(rear, face(pw - 2 * cut, ph - 2 * cut, pr - cut, 2, crop, [fw, fh, cx, cy]), skin(), cx, cy, base);
    }
    const ring = metal(/^(6|7|8|11$|12$|13$|14$|15$|16$|17$|xr)/.test(photoKey) ? hex : pale ? '#d5d7da' : hex, .16, .9);
    dots.forEach(([u, v, s]) => { const [x, y] = at(u, v); lens(rear, x, y, base, s * fw, ring, plate ? 1.7 : 1.1); });

    // الزراير
    const button = (side, y, length, wide = 2.6, out = .55) => {
      const b = add(g, slab(wide, length, 1.6, wide / 2, .35), frame, side * (w / 2 + out - .8), y, 0);
      b.rotation.y = side * Math.PI / 2;
    };
    const up = h / 2;
    if (/^1[567] Pro|^18|^16|^17|Air/.test(m)) button(-1, up - 32, 7.5); else button(-1, up - 32, 6, 2.2);
    if (front === 'home') { button(-1, up - 45, 9); button(-1, up - 57, 9); button(1, up - 34, 10); }
    else { button(-1, up - 47, 11); button(-1, up - 62, 11); button(1, up - 52, 18); }
    if (/^(16|17|18|Air)/.test(m) && !/16e/.test(m)) button(1, -h * .17, 15, 3, .06);
    // خطوط الهوائي
    if (edge < 5) {
      const mark = plastic('#' + new THREE.Color(hex).lerp(new THREE.Color(pale ? '#8d9096' : '#c9ccd2'), .35).getHexString(), .5);
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) add(g, new THREE.BoxGeometry(.3, 1.1, t - 2 * edge), mark, sx * (w / 2 - .11), sy * (h / 2 - r - 4), 0);
    }
    // تحت: منفذ الشحن والسماعة والمسامير
    const under = group(g, 0, -h / 2 - .02, 0);
    under.rotation.x = Math.PI / 2;
    const thin = Math.min(1, t / 8);
    hole(under, 8.8, 2.8 * thin, 0, 0, 0);
    for (const s of [-1, 1]) { hole(under, 1.3 * thin, 1.3 * thin, s * 7.6, 0, 0); for (let i = 0; i < 6; i++) hole(under, 1.6 * thin, 1.6 * thin, s * (11.5 + i * 2.5), 0, 0); }
    return g;
  }

  // ---------- أيفون Duo ----------
  // مفتوح زي الكتاب: 164.6 × 117.8 × 5.2. جوه شاشة 7.6 بوصة، وبره نص عليه الكاميرات ونص عليه شاشة 5.4 بوصة
  function duoScreen(w, h, hex, outer) {
    const px = outer ? 9 : 7;
    return painted(w * px, h * px, (c, W, H) => {
      c.scale(W / w, H / h);
      silk(c, 0, 0, w, h, hex);
      clock(c, w / 2, h * .17, outer ? 17 : 21);
      c.fillStyle = 'rgba(255,255,255,.92)';
      round(c, w / 2 - w * .15, h - 3.2, w * .3, 1.3, 1); c.fill();
      if (!outer) return battery(c, w - 13, 5, 2.9);
      battery(c, w - 24, 5.6, 2.7);
      c.fillStyle = '#000'; c.beginPath(); c.arc(w - 8.6, 8.6, 2.9, 0, 7); c.fill(); // كاميرا الوش
      lensDot(c, w - 8.6, 8.6, 1.5);
    });
  }

  function foldable(key, hex) {
    const g = new THREE.Group(), W = 164.6, H = 117.8, t = 5.2, r = 13.5, hw = W / 2, bend = .1, e = 2.3, pale = key === 'starwhite';
    const frame = metal(pale ? '#d9dadb' : hex, .13, pale ? .78 : .88), z = t / 2;
    const inside = duoScreen(W - 6.4, H - 6.4, hex), outside = duoScreen(hw - 5.4, H - 5, hex, true);
    const matte = () => { const m = shine(); m.roughness = .7; m.envMapIntensity = .1; return m; }; // الشاشة اللي جوه مطفية
    // side = 1 نص الكاميرات (يمين من جوه)، و-1 نص الشاشة الخارجية
    const half = side => {
      const p = group(g), flat = -side, mid = side * hw / 2, edge = { e, n: 20, flat };
      p.rotation.y = -side * bend;
      add(p, slab(hw, H, t, r, .6, edge), frame, mid);
      // الشاشة من جوه: نص الصورة على كل نص، وماسكين في بعض عند التنية
      add(p, face(hw - 1, H - 2, r - 1, e, undefined, undefined, flat), gloss('#050506', .2), mid - side * .5, 0, z + .03);
      const sw = (W - 6.4) / 2, at = side * sw / 2, map = side > 0 ? [.5, 0, 1, 1] : [0, 0, .5, 1];
      add(p, face(sw, H - 6.4, r - 3.2, e, map, undefined, flat), lit(inside), at, 0, z + .06);
      add(p, face(sw, H - 6.4, r - 3.2, e, undefined, undefined, flat), matte(), at, 0, z + .1);
      const rear = group(p, mid);
      rear.rotation.y = Math.PI;
      return [p, rear];
    };

    // نص الكاميرات: ضهر زجاج، وبروز بالعرض فوق عليه عدستين وفلاش ومايك
    const [right, back] = half(1);
    const gw = hw - 3.2, gx = -1.1;
    add(back, face(gw, H - 2, r - 1, e, undefined, undefined, 1), gloss(hex, .16), gx, 0, z + .03);
    const ph = 24, py = H / 2 - 3 - ph / 2, pw = gw - 4, high = 2.2, top = z + high;
    add(back, slab(pw, ph, high * 2, 11.6, 1.5, { e: 2.1, n: 18 }), gloss(hex, .16), gx, py, z);
    const ring = metal(pale ? '#d5d7da' : hex, .14, .9), x0 = gx - pw / 2 + ph / 2;
    lens(back, x0, py, top, 8.6, ring, 1.6);
    lens(back, x0 + 20.6, py, top, 8.6, ring, 1.6);
    flash(back, x0 + 36, py, top + .04, 3.1);
    for (let i = 0; i < 7; i++) {
      const a = i * Math.PI / 3, d = i < 6 ? .95 : 0;
      hole(back, .55, .55, x0 + 43.5 + d * Math.cos(a), py + d * Math.sin(a), top + .05);
    }

    // نص الشاشة الخارجية: أركانها مدوّرة من بره بس، والكاميرا في الركن فوق
    const [left, cover] = half(-1);
    add(cover, face(gw, H - 2, r - 1, e, undefined, undefined, -1), gloss('#050506', .2), -gx, 0, z + .03);
    add(cover, face(hw - 5.4, H - 5, r - 2.5, e, undefined, undefined, -1), lit(outside), -gx - .1, 0, z + .06);
    add(cover, face(hw - 5.4, H - 5, r - 2.5, e, undefined, undefined, -1), shine(), -gx - .1, 0, z + .1);

    // غطا المفصلة: تيتانيوم مطفي
    add(g, slab(5.2, H - .6, 2.4, .5, .5), metal(pale ? '#c9cacc' : hex, .5, .7), 0, 0, -z + .75);

    // الزراير على نص الكاميرات: الصوت فوق، والباور (بصمة) والكاميرا على الجنب
    const key1 = (x, y, len, turn, out) => {
      const b = add(right, slab(2.2, len, 1.5, 1.1, .3), frame, x + (turn ? 0 : out - .75), y + (turn ? out - .75 : 0), 0);
      b.rotation.set(turn ? -Math.PI / 2 : 0, turn ? 0 : Math.PI / 2, turn ? Math.PI / 2 : 0);
    };
    key1(hw - 25, H / 2, 10, true, .5); key1(hw - 38, H / 2, 10, true, .5);
    key1(hw, H / 2 - 38, 15, false, .5); key1(hw, -H / 2 + 34, 13, false, .08);
    const under = group(right, hw / 2, -H / 2 - .02, 0);
    under.rotation.x = Math.PI / 2;
    hole(under, 8.6, 2.5, 0, 0, 0);
    for (let i = 0; i < 5; i++) hole(under, 1.2, 1.2, 9 + i * 2.2, 0, 0);
    return g;
  }

  // ---------- آيباد ----------
  function ipad(model, [key, , hex]) {
    const g = new THREE.Group(), home = padHome(model), pro = /Pro/.test(model) && !home;
    const [w, h, t] = /mini/.test(model) ? home ? [134.8, 203.2, 6.3] : [134.8, 195.4, 6.3] : /\b13\b/.test(model) ? [215.5, 281.6, 5.6] : /12\.9/.test(model) ? [214.9, 280.6, 6.4]
      : pro ? [178.5, 247.6, 5.9] : /Air/.test(model) ? home ? [169.5, 240, 6.4] : [178.5, 247.6, 6.3] : home ? [174.1, 250.6, 7.5] : [179.5, 248.6, 7];
    const r = home ? 11 : 14, edge = home ? 3 : .9, body = metal(hex, .38, .8), white = home && !/spacegray|black/.test(key), lip = home ? .9 : .8;
    add(g, slab(w, h, t, r, edge, { e: 2.2, n: 18 }), body);
    const fw = w - 2 * lip, fh = h - 2 * lip, fr = r - lip;
    const map = touchScreen(fw, fh, fr, { px: 5, bezel: home ? (/mini|Air/.test(model) ? 6 : 8) : pro ? 7.4 : 9, home: home ? 20 : 0, white, hex, tablet: true });
    add(g, slab(fw + .3, fh + .3, .6, fr + .15, .28, { e: 2.2, n: 18 }), gloss(white ? '#f3f3f1' : '#050506', .2), 0, 0, t / 2 - .26);
    add(g, face(fw, fh, fr, 2.2), lit(map), 0, 0, t / 2 + .06);
    add(g, face(fw, fh, fr, 2.2), shine(), 0, 0, t / 2 + .12);

    const rear = group(g);
    rear.rotation.y = Math.PI;
    const z = t / 2, ring = metal(hex, .18, .9);
    if (pro) {
      const s = 32, cx = -w / 2 + 11 + s / 2, cy = h / 2 - 11 - s / 2;
      add(rear, slab(s, s, 3.4, 9, 1.2), gloss('#' + new THREE.Color(hex).multiplyScalar(.82).getHexString(), .3), cx, cy, z);
      lens(rear, cx - 6.4, cy + 6.4, z + 1.7, 6.6, ring); lens(rear, cx + 6.8, cy - 6.8, z + 1.7, 6, ring); flash(rear, cx + 7, cy + 7, z + 1.75, 3);
    } else lens(rear, -w / 2 + 16, h / 2 - 16, z, 6.4, ring, 1.3);
    if (!home) for (let i = 0; i < 3; i++) add(rear, new THREE.CircleGeometry(1.7, 24), metal('#c9a86a', .3), (i - 1) * 6, -h / 2 + 17, z + .05);

    const button = (x, y, len, turn) => { const b = add(g, slab(2.4, len, 1.4, 1.2, .3), body, x, y, 0); b.rotation.set(turn ? -Math.PI / 2 : 0, turn ? 0 : Math.PI / 2, 0); if (turn) b.rotation.z = Math.PI / 2; };
    button(w / 2, h / 2 - 34, 13); button(w / 2, h / 2 - 50, 13); button(w / 2 - 24, h / 2, 14, true);
    const under = group(g, 0, -h / 2 - .03, 0);
    under.rotation.x = Math.PI / 2;
    hole(under, 9, 2.8, 0, 0, 0);
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) hole(under, 1.7, 1.7, s * (w / 2 - 22 - i * 3.4), 0, 0);
    return g;
  }

  // ---------- ماك ----------
  const ROWS = [['esc', ...Array.from({ length: 12 }, (_, i) => 'F' + (i + 1)), ''], [...'`1234567890-=', '⌫:1.5'], ['tab:1.5', ...'QWERTYUIOP[]\\'], ['caps:1.8', ..."ASDFGHJKL;'", 'return:1.8'], ['shift:2.35', ...'ZXCVBNM,./', 'shift:2.35'], ['fn', '⌃', '⌥', '⌘:1.25', ':5.1', '⌘:1.25', '⌥', '◂', '▾', '▸']];

  function macbook(model, [key, , hex]) {
    const g = new THREE.Group(), size = +model.match(/\d+/)[0], pro = /Pro/.test(model), air = /Air/.test(model);
    const [w, d, t] = { 11: [300, 192, 9], 12: [280.5, 196.5, 8], 13: pro ? [304, 212, 11] : [304, 213, 8], 14: [312.6, 221.2, 11.5], 15: pro ? [349, 241, 11.5] : [340, 237.6, 8], 16: [355.7, 248.1, 12.5], 17: [392.8, 267, 13] }[size];
    const notch = macNotch(model, size);
    const body = metal(hex, .4, .78), black = /1[46]/.test(size) || pro;
    const flat = group(g);
    flat.rotation.x = -Math.PI / 2; // س يمين، ص لورا، ع لفوق
    add(flat, slab(w, d, t, 11, notch ? 2.4 : 1.4, { e: 2.2 }), body);
    const top = t / 2;

    // الكيبورد: زراير مجسمة وعليها الحروف
    const kw = w * (size > 14 && !(air && size === 15) ? .77 : size === 12 ? .97 : size === 11 ? .9 : .885), kh = Math.min(104, d * .46), ky = d * .185, rowH = kh / 6;
    add(flat, face(kw + 3, kh + 3, 3.5), plastic(black && notch ? '#0b0c0e' : '#' + new THREE.Color(hex).multiplyScalar(.5).getHexString(), .7), 0, ky, top + .04);
    const labels = document.createElement('canvas'), px = 6;
    labels.width = kw * px; labels.height = kh * px;
    const c = labels.getContext('2d');
    c.scale(px, px); c.fillStyle = 'rgba(255,255,255,.88)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'ltr';
    const cap = plastic('#15161a', .55);
    ROWS.forEach((row, i) => {
      const keys = row.map(k => { const [, name, wide] = k.match(/^(.*?)(?::([\d.]+))?$/s); return [name, +wide || 1]; });
      const unit = kw / keys.reduce((s, k) => s + k[1], 0), y = kh / 2 - rowH * (i + .5);
      let x = -kw / 2;
      keys.forEach(([name, wide]) => {
        const len = unit * wide;
        add(flat, slab(len - 2.6, rowH - 2.6, 1.6, 2, .5, { n: 4 }), cap, x + len / 2, ky + y, top + .5);
        c.font = `500 ${name.length > 1 ? 2.9 : 5}px ${FONT}`;
        c.fillText(name, x + len / 2 + kw / 2, kh / 2 - y);
        x += len;
      });
    });
    const print = new THREE.CanvasTexture(labels);
    print.encoding = THREE.sRGBEncoding; print.anisotropy = 8;
    add(flat, new THREE.PlaneGeometry(kw, kh), new THREE.MeshBasicMaterial({ map: print, transparent: true, depthWrite: false }), 0, ky, top + 1.36);
    // السماعات جنب الكيبورد
    if (kw < w * .8) for (const s of [-1, 1]) {
      const dots = painted(120, 640, (q, W, H) => { q.clearRect(0, 0, W, H); q.fillStyle = 'rgba(5,6,8,.85)'; for (let a = 6; a < W; a += 12) for (let b = 6; b < H; b += 12) { q.beginPath(); q.arc(a, b, 2.9, 0, 7); q.fill(); } });
      add(flat, new THREE.PlaneGeometry(w * .055, kh * .98), new THREE.MeshBasicMaterial({ map: dots, transparent: true }), s * (kw / 2 + (w - kw) / 4 + .5), ky, top + .05);
    }
    // التراك باد
    const pw = w * (pro ? .44 : .4), ph = d * .345, py = -d * .27;
    add(flat, face(pw + 1.1, ph + 1.1, 5.6), plastic('#' + new THREE.Color(hex).multiplyScalar(.45).getHexString(), .6), 0, py, top + .03);
    add(flat, face(pw, ph, 5), metal(hex, .3, .55), 0, py, top + .07);
    // مكان فتح الشاشة والمنافذ
    hole(flat, 42, 2.4, 0, -d / 2 + 1.5, top + .04);
    for (const s of [-1, 1]) {
      const side = group(g, s * (w / 2 + .03), 0, 0);
      side.rotation.y = s * Math.PI / 2;
      hole(side, 9, 2.9, s * (d * .3), 0, 0);
      if (s < 0 || pro) hole(side, 9, 2.9, s * (d * .3 - 16), 0, 0);
    }

    // الشاشة
    const lid = group(g, 0, t / 2 + 1, -d / 2 + 3), lh = d * .985, lt = notch ? 4 : 4.6;
    lid.rotation.x = -.36;
    add(lid, slab(w, lh, lt, 11, 1.3, { e: 2.2 }), body, 0, lh / 2, 0);
    const sw = w - 2.4, sh = lh - 2.4, map = desktopScreen(sw, sh, notch ? 5 : .5, { px: 4.2, bezel: notch ? 4.6 : 8, notch, hex, chin: notch ? 5 : 9 });
    add(lid, face(sw, sh, 9.8, 2.2), lit(map), 0, lh / 2, lt / 2 + .06);
    add(lid, face(sw, sh, 9.8, 2.2), shine(), 0, lh / 2, lt / 2 + .14);
    const hinge = new THREE.CylinderGeometry(3, 3, w * .8, 20);
    hinge.rotateZ(Math.PI / 2);
    add(g, hinge, plastic('#141518', .5), 0, t / 2 + .3, -d / 2 + 3);
    return g;
  }

  function imac([, , hex]) {
    const g = new THREE.Group(), w = 547, h = 420, chin = 62;
    const strong = metal(hex, .4, .7), pale = plastic('#' + new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), .52).getHexString(), .42);
    add(g, slab(w, h, 11.5, 13, 1.4), strong);
    add(g, face(w - 3, chin - 1.5, 6), pale, 0, -h / 2 + chin / 2 + .8, 5.85);
    const sh = h - chin - 2, map = desktopScreen(w - 3, sh, 2, { px: 2.6, bezel: 13, notch: false, hex });
    // إطار فاتح حوالين الشاشة
    const c = map.image.getContext('2d');
    c.strokeStyle = '#e4e6e9'; c.lineWidth = 13; c.strokeRect(6.5, 6.5, (w - 3) - 13, sh - 13);
    add(g, face(w - 3, sh, 11), lit(map), 0, chin / 2 + .4, 5.9);
    add(g, face(w - 3, sh, 11), shine(), 0, chin / 2 + .4, 6);
    // الرجل: لوح ملفوف على شكل L
    const bend = [[-60, -8], [-120, -14], [-190, -21], [-258, -28], [-268, -26], [-272, -16], [-273, 10], [-273, 62]], rings = [];
    const curve = new THREE.CatmullRomCurve3(bend.map(([y, z]) => new THREE.Vector3(0, y, z)));
    for (let i = 0; i <= 50; i++) {
      const p = curve.getPointAt(i / 50), k = curve.getTangentAt(i / 50), x = new THREE.Vector3(1, 0, 0);
      rings.push({ w: 132, h: 5, r: 1.6, m: new THREE.Matrix4().makeBasis(x, new THREE.Vector3().crossVectors(k, x), k).setPosition(p) });
    }
    add(g, loft(rings, { n: 4 }), strong);
    return g;
  }

  function desktop(model, [key, , hex]) {
    const g = new THREE.Group(), studio = /Studio/.test(model), small = !studio && /2024|2026/.test(model);
    const [w, h, r] = studio ? [197, 95, 31] : small ? [127, 50, 27] : [197, 36, 31], body = metal(hex, .4, .78);
    const flat = group(g);
    flat.rotation.x = -Math.PI / 2;
    add(flat, slab(w, w, h, r, 2.2, { e: 2.3, n: 20 }), body);
    add(flat, slab(w - 16, w - 16, 6, r - 6, 1), plastic('#17181b', .6), 0, 0, -h / 2 - 2);
    const front = group(g, 0, studio ? -h * .22 : 0, w / 2 + .05);
    if (studio || small) { hole(front, 9, 3, -w * .33 + (small ? 6 : 0), 0, 0); hole(front, 9, 3, -w * .33 + (small ? 22 : 18), 0, 0); }
    if (studio) hole(front, 25, 2.6, -w * .33 + 42, 0, 0);
    if (small) hole(front, 3.6, 3.6, w * .33 - 6, 0, 0);
    add(front, new THREE.CircleGeometry(1.2, 20), new THREE.MeshBasicMaterial({ color: 0xffffff }), w * (small ? .33 : .32) + (small ? 3 : 0), 0, .03);
    return g;
  }

  function tower([, , hex]) {
    const g = new THREE.Group(), w = 218, h = 430, d = 420, body = metal(hex, .38, .78), steel = metal('#e3e5e8', .1, .95);
    const flat = group(g);
    flat.rotation.x = -Math.PI / 2;
    add(flat, slab(w, d, h, 10, 2), body);
    // الشبكة: خروم غامقة متداخلة، وكل خرم له حافة بتلمع
    const grid = painted(760, 1640, (c, W, H) => {
      c.fillStyle = '#' + new THREE.Color(hex).multiplyScalar(.93).getHexString(); c.fillRect(0, 0, W, H);
      const s = 95, dot = (x, y) => {
        const a = c.createRadialGradient(x, y - 9, 12, x, y, 45);
        a.addColorStop(0, '#08090b'); a.addColorStop(.62, '#17191d'); a.addColorStop(.8, '#6d7178'); a.addColorStop(1, '#f7f8f9');
        c.fillStyle = a; c.beginPath(); c.arc(x, y, 45, 0, 7); c.fill();
        c.fillStyle = '#050607'; c.beginPath(); c.arc(x + 3, y + 5, 25, 0, 7); c.fill();
      };
      for (let j = 0; j * s * .866 < H + s; j++) for (let i = -1; i * s < W + s; i++) dot(i * s + (j % 2 ? s / 2 : 0), j * s * .866);
    });
    for (const s of [1, -1]) {
      const side = group(g, 0, 0, s * (d / 2 + .1));
      if (s < 0) side.rotation.y = Math.PI;
      add(side, face(w - 26, h - 26, 8), new THREE.MeshStandardMaterial({ map: grid, metalness: .25, roughness: .45 }));
    }
    // العمدان الاستيل والمقابض
    for (const x of [-1, 1]) {
      const X = x * (w / 2 - 20), Z = d / 2 - 34, top = h / 2 + 40;
      add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[X, h / 2 - 10, Z], [X, top - 22, Z], [X, top - 5, Z - 8], [X, top, Z - 26], [X, top, 0], [X, top, 26 - Z], [X, top - 5, 8 - Z], [X, top - 22, -Z], [X, h / 2 - 10, -Z]].map(p => new THREE.Vector3(...p)), false, 'catmullrom', .3), 120, 8.5, 18), steel);
      for (const z of [-1, 1]) add(g, new THREE.CylinderGeometry(9, 9, 34, 24), steel, X, -h / 2 - 16, z * Z);
    }
    return g;
  }

  // ---------- الساعة ----------
  function watch(model, [key, , hex]) {
    const g = new THREE.Group(), ultra = /Ultra/.test(model), n = model === 'SE' ? 5 : +(model.match(/Series (\d+)/) || [0, 5])[1];
    const [w, h, t] = ultra ? [43, 49, 12.5] : n < 4 ? [36.4, 42.6, 10.6] : n < 7 ? [38, 44, 10.4] : n < 10 ? [38, 45, 10.4] : [39, 46, 9.6];
    const dark = /black|gray|midnight|slate/.test(key), r = ultra ? 13.5 : n < 4 ? 10.5 : 12.6, body = metal(hex, /jetblack/.test(key) ? .1 : ultra ? .4 : .28, .84);
    if (ultra) add(g, slab(w, h, t, r, 2, { e: 2.3, n: 18 }), body);
    else add(g, pillow(w, h, t, r, 4.6, 2.5), body);

    // الزجاج مقبّب والشاشة تحته
    const gw = w - (ultra ? 4.2 : 4), gh = h - (ultra ? 4.2 : 4), gr = r - (ultra ? 1.8 : 1.6), z = t / 2;
    add(g, slab(gw, gh, ultra ? 2.2 : 2.4, gr, ultra ? .5 : 1.1, { e: 2.2, n: 18 }), gloss('#040405', .15), 0, 0, z - (ultra ? .35 : .75));
    const edge = ultra ? 2 : n < 4 ? 3.6 : n < 7 ? 2.3 : n < 10 ? 1.3 : .9, top = z + (ultra ? .77 : .47), dw = gw - 2.2, dh = gh - 2.2;
    const map = painted(dw * 18, dh * 18, (c, W, H) => {
      c.scale(W / dw, H / dh);
      c.fillStyle = '#040405'; c.fillRect(0, 0, dw, dh);
      const e = edge - .6, cx = dw / 2, k = dw - 2 * e;
      c.fillStyle = '#fff'; c.direction = 'ltr'; c.textAlign = 'right'; c.textBaseline = 'alphabetic';
      c.font = `600 ${k * .27}px ${FONT}`; c.fillText('9:41', dw - e - 2.4, e + k * .3);
      c.font = `600 ${k * .085}px ${FONT}`; c.textAlign = 'left';
      c.fillStyle = '#ff5b4d'; c.fillText(new Date().toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase(), e + 2.6, e + k * .17);
      c.fillStyle = '#fff'; c.fillText(String(new Date().getDate()), e + 2.6, e + k * .285);
      const cy = dh * .645, R = k * .3, lw = k * .076;
      c.lineCap = 'round'; c.lineWidth = lw;
      [['#38bdf8', '#2563eb', .78], ['#d9f99d', '#65a30d', .6], ['#fdba74', '#ea580c', .46]].forEach(([a, b, part], i) => {
        const q = R - i * lw * 1.22;
        c.strokeStyle = b; c.globalAlpha = .28; c.beginPath(); c.arc(cx, cy, q, 0, 7); c.stroke(); c.globalAlpha = 1;
        const s = c.createLinearGradient(cx - q, cy - q, cx + q, cy + q);
        s.addColorStop(0, b); s.addColorStop(1, a);
        c.strokeStyle = s; c.beginPath(); c.arc(cx, cy, q, -Math.PI / 2, -Math.PI / 2 + part * Math.PI * 2); c.stroke();
      });
    });
    add(g, face(dw, dh, gr - 1.1, 2.2), lit(map), 0, 0, top);
    add(g, face(dw, dh, gr - 1.1, 2.2), shine(), 0, 0, top + .04);

    // الضهر: حساس النبض
    const back = group(g, 0, 0, -t / 2);
    back.rotation.y = Math.PI;
    const dome = new THREE.SphereGeometry(28, 48, 12, 0, Math.PI * 2, 0, .5);
    dome.rotateX(Math.PI / 2); dome.translate(0, 0, -28 * Math.cos(.5) - .8);
    add(back, dome, gloss('#0c0d10', .2));
    for (let i = 0; i < 4; i++) add(back, new THREE.CircleGeometry(1.9, 24), gloss('#1d3b2c', .2), Math.cos(i * Math.PI / 2 + .78) * 4.6, Math.sin(i * Math.PI / 2 + .78) * 4.6, 2.3);

    // التاج المحزز والزرار
    const side = w / 2, cy = ultra ? 7 : 9.6, cr = ultra ? 4.4 : 3.5, teeth = 64;
    if (ultra) add(g, slab(5, 30, 8.4, 2.5, 1.6), body, side + .4, 1, 0);
    const knurl = new THREE.CylinderGeometry(cr, cr, 2.5, teeth * 2, 1, true), kp = knurl.attributes.position;
    for (let i = 0; i < kp.count; i++) if (i % (teeth * 2 + 1) % 2) { kp.setX(i, kp.getX(i) * .95); kp.setZ(i, kp.getZ(i) * .95); }
    knurl.computeVertexNormals(); knurl.rotateZ(-Math.PI / 2);
    const cx = side + (ultra ? 3.2 : .7);
    add(g, knurl, metal(hex, .25, .9), cx, cy, 0);
    const tip = new THREE.LatheGeometry([[0, .45], [cr * .7, .4], [cr * .88, .2], [cr * .99, 0]].map(p => new THREE.Vector2(...p)), 48);
    tip.rotateZ(-Math.PI / 2);
    add(g, tip, body, cx + 1.25, cy, 0);
    if (ultra) add(g, new THREE.TorusGeometry(cr * .72, .3, 10, 40).rotateY(Math.PI / 2), plastic('#f26a1b'), cx + 1.6, cy, 0);
    const press = add(g, slab(2.7, 11.5, 1.2, 1.35, .35), body, side + (ultra ? 2.9 : -.1), ultra ? -6.5 : -6.5, 0);
    press.rotation.y = Math.PI / 2;
    if (ultra) { const a = add(g, slab(3.4, 12, 1.6, 1.7, .4), plastic('#f26a1b', .45), -side - .3, 2, 0); a.rotation.y = -Math.PI / 2; }

    // السوار: لفة كاملة حوالين الإيد
    const strap = plastic(ultra ? dark ? '#26282d' : '#e4742c' : dark ? '#25272d' : key === 'red' ? '#b3202f' : key === 'blue' ? '#33557f' : key === 'pink' || key === 'rosegold' ? '#ecc9c4' : '#ecebe6', .62);
    const ry = h / 2 + 7.5, rz = 25, cz = -19.5, from = Math.asin((h / 2 - 2.2) / ry), rings = [], steps = 90;
    for (let i = 0; i <= steps; i++) {
      const s = i / steps, a = from + (Math.PI * 2 - 2 * from) * s, ny = Math.sin(a) / ry, nz = Math.cos(a) / rz, l = Math.hypot(ny, nz);
      const x = new THREE.Vector3(1, 0, 0), out = new THREE.Vector3(0, ny / l, nz / l), end = Math.min(s, 1 - s);
      rings.push({ w: (ultra ? 26 : 24) - Math.min(1, end * 5) * 3.5, h: 2.5, r: 1.1, m: new THREE.Matrix4().makeBasis(x, out, new THREE.Vector3().crossVectors(x, out)).setPosition(0, ry * Math.sin(a), cz + rz * Math.cos(a)) });
    }
    add(g, loft(rings, { n: 6 }), strap);
    return g;
  }

  // ---------- إيربودز ----------
  function buds(model) {
    const g = new THREE.Group(), pro = /Pro/.test(model), tall = / [12]$/.test(model) && !pro, white = gloss('#f1f1ef', .28), dark = plastic('#17191d', .6);
    const [w, h, d] = tall ? [44.3, 53.5, 21.3] : pro ? [60.6, 45.2, 21.7] : / 3/.test(model) ? [54.4, 46.4, 21.4] : [50.1, 46.2, 21.2];
    // العلبة: غطا وجسم بينهم فاصل رفيع
    const R = tall ? 19 : 20.5, split = h / 2 - (tall ? 15.5 : 15), ringAt = y => {
      const over = Math.max(0, Math.abs(y) - (h / 2 - R)) / R, k = Math.sqrt(Math.max(0, 1 - over * over));
      const deep = Math.max(0, Math.abs(y) - (h / 2 - d / 2)) / (d / 2), q = (1 - Math.min(1, deep) ** 2.4) ** (1 / 2.4);
      const rw = w - 2 * R * (1 - k), rd = d * Math.max(.02, q);
      return { w: Math.max(rw, .4), h: rd, r: rd / 2, z: y };
    };
    const piece = (a, b) => { const rings = []; for (let i = 0; i <= 44; i++) { const s = i / 44, y = a + (b - a) * (a < -h / 2 + 1 ? 1 - Math.cos(s * Math.PI / 2) : Math.sin(s * Math.PI / 2)); rings.push(ringAt(y)); } return loft(rings, { n: 16, e: 2.1 }).rotateX(-Math.PI / 2); };
    const box = group(g, 0, -h / 2 - 3, 0);
    add(box, piece(-h / 2, split - .16), white);
    add(box, piece(split + .16, h / 2), white);
    const gap = ringAt(split);
    add(box, loft([{ ...gap, w: gap.w - .7, h: gap.h - .7, z: split - .4 }, { ...gap, w: gap.w - .7, h: gap.h - .7, z: split + .4 }], { n: 16, e: 2.1 }).rotateX(-Math.PI / 2), plastic('#8f9297', .7));
    add(box, new THREE.CircleGeometry(.85, 24), new THREE.MeshBasicMaterial({ color: 0x3ddc6a }), 0, split - 5.5, d / 2 + .04);
    add(box, slab(15, 4.4, 1, 1, .3), metal('#d4d6d9', .25), 0, split, -d / 2 + .3);
    const under = group(box, 0, -h / 2 - .02, 0);
    under.rotation.x = Math.PI / 2;
    hole(under, 8.6, 2.6, 0, 0, 0);

    // السماعة: راس وساق قطعة واحدة ناعمة
    const stem = tall ? 25 : pro ? 14.5 : 15.5, thin = tall ? 2.75 : 2.9;
    for (const s of [-1, 1]) {
      const b = group(g, s * (tall ? 14 : 16.5), stem + 3, 1);
      b.rotation.set(.06, s * -.42, s * -.07);
      const path = [[s * 5.2, -stem, 0], [s * 5.2, -stem * .5, 0], [s * 5.1, -3, 0], [s * 4.5, 1.5, .3], [s * 2.6, 5.6, .8]];
      const grow = [[0, thin * .86], [.03, thin], [.5, thin * 1.03], [.7, thin * 1.12], [.86, thin * 1.55], [1, 5.6]];
      const radius = u => { const i = Math.max(1, grow.findIndex(p => p[0] >= u)), [a, x] = grow[i - 1], [c, y] = grow[i], k = (u - a) / (c - a); return x + (y - x) * k * k * (3 - 2 * k); };
      add(b, sweep(path, radius, 90), white);
      const head = add(b, new THREE.SphereGeometry(1, 64, 48), white, s * -.6, 6.4, 1);
      head.scale.set(8.9, 7.3, 7.5);
      head.rotation.z = s * .12;
      if (!pro) { const nose = add(b, new THREE.SphereGeometry(1, 48, 32), white, s * -5.6, 5.9, 2.2); nose.scale.set(5.2, 4.9, 4.9); }
      // شبكة الصوت والحساس
      const grill = add(b, slab(6.4, 2.3, 1, 1.15, .4), dark, s * .6, 9.2, 7.75);
      grill.rotation.set(-.38, s * .08, s * -.25);
      add(b, new THREE.CylinderGeometry(thin * .93, thin * .86, 1.5, 32), metal('#c8cbd0', .2), s * 5.2, -stem + .1, 0);
      add(b, new THREE.CylinderGeometry(thin * .6, thin * .6, .2, 24), dark, s * 5.2, -stem - .72, 0);
      if (!tall) add(b, slab(1.5, 6.5, .6, .75, .25), plastic('#dcdcda', .5), s * 5.2, -stem * .52, thin * 1.0);
      if (pro) {
        const tipShape = new THREE.LatheGeometry([[2.1, 0], [2.6, .3], [6.1, .2], [6.5, 1], [5.9, 3.1], [4.6, 5], [3.1, 5.9], [2.2, 5.8], [2, 4.8], [2, 1]].map(p => new THREE.Vector2(...p)), 48);
        const tip = add(b, tipShape, plastic('#e4e5e6', .55), s * -7.4, 5.9, 1.6);
        tip.rotation.z = s * (Math.PI / 2 + .12);
        const mesh = add(b, new THREE.CircleGeometry(2.1, 24), dark, s * -11.9, 5.4, 1.6);
        mesh.rotation.y = s * -Math.PI / 2;
      } else {
        const out = add(b, slab(5.4, 3.6, .8, 1.8, .3), dark, s * -9.9, 5.7, 4.1);
        out.rotation.y = s * -1.05;
      }
    }
    return g;
  }

  function headphones([, , hex]) {
    const g = new THREE.Group(), shell = metal(hex, .33, .72), steel = metal('#dfe1e4', .1, .95);
    const deep = '#' + new THREE.Color(hex).multiplyScalar(.62).getHexString();
    const weave = painted(128, 128, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { c.fillStyle = (i + j) % 2 ? '#d6d6d6' : '#a9a9a9'; c.beginPath(); c.arc(i * 8 + 4, j * 8 + 4, 3.1, 0, 7); c.fill(); } });
    weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
    const cloth = plastic(deep, .95);
    for (const s of [-1, 1]) {
      const cup = group(g, s * 74, -38, 0);
      cup.rotation.y = s * Math.PI / 2; cup.rotation.order = 'ZYX'; cup.rotation.z = s * .05;
      add(cup, pillow(76, 98, 31, 35, 9, 2.6), shell);
      add(cup, pillow(74, 96, 24, 34, 8, 2.6), cloth, 0, 0, -21);
      add(cup, face(38, 58, 19), plastic('#101114', 1), 0, 0, -33.1);
      // عمود التعليق
      add(g, new THREE.CylinderGeometry(3, 3, 46, 28), steel, s * 72, 28, 0);
      add(g, new THREE.CylinderGeometry(4.6, 4.6, 8, 28), shell, s * 72, 12, 0);
      if (s > 0) {
        const crown = new THREE.CylinderGeometry(5, 5, 6, 64);
        add(g, crown, shell, s * 74, 13, -17);
        add(g, slab(6, 16, 4, 3, 1).rotateX(Math.PI / 2), shell, s * 74, 11, 20);
      }
    }
    // القوس: إطار استيل ملبّس، وفوقه الشبكة
    const arch = [];
    for (let i = 0; i <= 24; i++) { const a = Math.PI * i / 24; arch.push([Math.cos(a) * 72, 46 + Math.sin(a) ** .82 * 58, 0]); }
    for (const z of [-1, 1]) {
      const path = arch.map(([x, y], i) => new THREE.Vector3(x, y, z * 15 * Math.sin(Math.PI * i / 24) ** .5));
      add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), 120, 3.6, 16), plastic('#' + new THREE.Color(hex).multiplyScalar(.86).getHexString(), .5));
    }
    const pos = [], uv = [], index = [];
    for (let i = 0; i <= 40; i++) {
      const s = .16 + .68 * i / 40, a = Math.PI * s, half = 14.5 * Math.sin(a) ** .5;
      for (let j = 0; j <= 10; j++) {
        const v = j / 10 * 2 - 1, sag = 4 * (1 - v * v);
        pos.push(Math.cos(a) * (72 - sag), 46 + Math.sin(a) ** .82 * 58 - sag * Math.sin(a), v * half);
        uv.push(i / 40 * 11, j / 10 * 2.2);
        if (i < 40 && j < 10) { const k = i * 11 + j; index.push(k, k + 1, k + 12, k, k + 12, k + 11); }
      }
    }
    const net = new THREE.BufferGeometry();
    net.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); net.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); net.setIndex(index); net.computeVertexNormals();
    const fabric = plastic(deep, .95); fabric.map = weave;
    add(g, net, fabric);
    return g;
  }

  // زاوية الوقفة: [ميل، لفة]
  const poses = { 'أيفون': [.07, -.5], 'آيباد': [.07, -.5], 'ساعة أبل': [.14, -.62], 'إيربودز': [.2, -.38], 'ماك بوك / ماك': [.34, -.52] };
  const pose = (family, model) => /iMac/.test(model) ? [.1, -.5] : /Mac (mini|Studio)/.test(model) ? [.42, -.5] : /Mac Pro/.test(model) ? [.26, -.62] : /Max/.test(model) && family === 'إيربودز' ? [.12, -.5] : poses[family];

  function build(family, model, color, maps, photoKey) {
    if (family === 'أيفون') return phone(model, color, maps, photoKey);
    if (family === 'آيباد') return ipad(model, color);
    if (family === 'ساعة أبل') return watch(model, color);
    if (family === 'إيربودز') return /Max/.test(model) ? headphones(color) : buds(model);
    if (/^iMac/.test(model)) return imac(color);
    if (/Mac (mini|Studio)/.test(model)) return desktop(model, color);
    return /^Mac Pro/.test(model) ? tower(color) : macbook(model, color);
  }
  return { build, pose, keep: () => lensMap };
})();
