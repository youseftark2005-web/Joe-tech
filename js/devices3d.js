// مجسمات الآيباد والماك والساعة والإيربودز: رسم عام بالكود (CSS 3D) بلون الموديل المختار
const device3d = (() => {
  // جسم مجسم: طبقات فوق بعض. puff = الحواف بتتقفل زي الصابونة
  function solid(w, h, t, { x = 0, y = 0, z = 0, rot = '', r = 10, puff = 0, step = 1.2, c = 'var(--c)', seam = 0, front = '', back = '' } = {}) {
    const n = Math.max(2, Math.ceil(t / step) + 1);
    let html = '';
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1) * 2 - 1;
      const inset = puff * (1 - Math.sqrt(1 - u * u * .98));
      const line = seam && `--seam:linear-gradient(transparent ${(seam - inset).toFixed(1)}px, rgba(15,23,42,.3) 0 ${(seam - inset + 1.6).toFixed(1)}px, transparent 0);`;
      html += `<i style="${line || ''}--m:${c};inset:${inset.toFixed(1)}px;border-radius:${Math.max(2, r - inset * .6).toFixed(1)}px;transform:translateZ(${(u * t / 2).toFixed(2)}px)"></i>`;
    }
    const face = (body, side) => body && `<div class="skin" style="border-radius:${r}px;transform:${side}translateZ(${t / 2 + .4}px)">${body}</div>`;
    return `<div class="solid" style="width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px;transform:translate3d(${x}px,${y}px,${z}px) ${rot}">${html}${face(front, '')}${face(back, 'rotateY(180deg) ')}</div>`;
  }
  const at = (style, body = '') => `<b style="${style}">${body}</b>`;
  const screen = (inset, r, extra = '') => at(`inset:${inset};border-radius:${r}px;background:var(--wall)`, extra);
  const lens = (x, y, d) => at(`left:${x}px;top:${y}px;width:${d}px;height:${d}px;border-radius:50%;background:radial-gradient(circle at 38% 35%, #5b6b86, #111827 38%, #000 72%);box-shadow:0 0 0 1.5px rgba(0,0,0,.25)`);
  const clock = size => `<em style="font-size:${size}px">9:41</em>`;

  function ipad(model, color) {
    const home = padHome(model), pro = /Pro/.test(model) && !home; // الأجيال اللي فيها زرار هوم
    const [w, h] = /mini/.test(model) ? [122, 184] : /12\.9|\b13\b/.test(model) ? [178, 238] : /\b11\b/.test(model) ? [150, 214] : [156, 214];
    const white = home && !/spacegray|black/.test(color);
    const front = at(`inset:1.5px;border-radius:${home ? 10 : 13}px;background:${white ? '#f7f7f5' : '#08090c'}`)
      + (home
        ? screen('19px 8px', 2, clock(26)) + at(`left:50%;bottom:4px;width:11px;height:11px;margin-left:-5.5px;border-radius:50%;border:1.5px solid ${white ? '#c5c5c2' : '#3a3d44'}`)
        : screen('8px', 8, clock(28)));
    const back = pro
      ? at('left:9px;top:9px;width:35px;height:35px;border-radius:10px;background:color-mix(in srgb, var(--c), black 14%)') + lens(13, 13, 13) + lens(27, 27, 13)
      : lens(11, 11, 13);
    return solid(w, h, pro ? 6 : 7.5, { r: home ? 12 : 15, front, back });
  }

  function keys(dark) {
    const key = dark ? '#17181b' : '#1e1f23';
    const row = (n, h) => `<u style="height:${h}">${`<s style="background:${key}"></s>`.repeat(n)}</u>`;
    return row(14, '10%') + row(14, '17%') + row(14, '17%') + row(13, '17%') + row(12, '17%')
      + `<u style="height:17%">${[1, 1, 1, 1.2, 5.6, 1.2, 1, 1, 1, 1].map(f => `<s style="background:${key};flex:${f}"></s>`).join('')}</u>`;
  }

  function macbook(model, color) {
    const size = +model.match(/\d+/)[0];
    const w = { 11: 184, 12: 178, 13: 204, 14: 208, 15: 224, 16: 234, 17: 246 }[size];
    const pro = /Pro/.test(model), air = /Air/.test(model);
    const notch = macNotch(model, size);
    const h = w * .66, d = w * .69, t = pro ? 7 : 5.5;
    const y = 62; // مستوى الترابيزة
    const lid = solid(w, h, 3, {
      y: y - t / 2 - h / 2 * Math.cos(.3), z: -d / 2 - h / 2 * Math.sin(.3), rot: 'rotateX(17deg)', r: 9,
      front: at('inset:1px;border-radius:8px;background:#08090c') + screen('5px 5px 9px', 4, clock(26))
        + (notch ? at('left:50%;top:4px;width:26px;height:7px;margin-left:-13px;border-radius:0 0 4px 4px;background:#08090c') : '')
    });
    const base = solid(w, d, t, {
      y, rot: 'rotateX(90deg)', r: 10,
      front: at(`left:8%;right:8%;top:9%;height:46%;display:flex;flex-direction:column;gap:2px;padding:2px;border-radius:4px;background:${notch && pro ? '#0d0e10' : 'color-mix(in srgb, var(--c), black 12%)'}`, keys(notch))
        + at('left:31%;right:31%;bottom:5%;height:33%;border-radius:5px;background:color-mix(in srgb, var(--c), white 14%);box-shadow:0 0 0 1px color-mix(in srgb, var(--c), black 20%)')
    });
    return lid + base;
  }

  const mac = {
    'iMac': () => {
      const w = 236, h = 168;
      return solid(w, h, 5, {
        y: -26, r: 8,
        front: at('inset:0 0 27px;border-radius:7px 7px 0 0;background:#f2f3f4') + screen('7px 7px 34px', 2, clock(32))
          + at('left:0;right:0;bottom:0;height:27px;border-radius:0 0 7px 7px;background:color-mix(in srgb, var(--c), white 45%)')
      })
        + solid(62, 86, 4, { y: 64, z: -16, rot: 'rotateX(-14deg)', r: 3 })
        + solid(70, 62, 3, { y: 105, z: -8, rot: 'rotateX(90deg)', r: 5 });
    },
    'Mac mini': () => desktop(176, 40, '<b style="left:18px;top:17px;width:9px;height:4px;border-radius:3px;background:#22252b"></b><b style="left:33px;top:17px;width:9px;height:4px;border-radius:3px;background:#22252b"></b><b style="right:20px;top:17px;width:4px;height:4px;border-radius:50%;background:#fff"></b>'),
    'Mac Studio': () => desktop(172, 84, '<b style="left:18px;top:60px;width:9px;height:4px;border-radius:3px;background:#22252b"></b><b style="left:33px;top:60px;width:9px;height:4px;border-radius:3px;background:#22252b"></b><b style="left:52px;top:60px;width:30px;height:4px;border-radius:2px;background:#22252b"></b><b style="right:20px;top:60px;width:4px;height:4px;border-radius:50%;background:#fff"></b>'),
    'Mac Pro': () => {
      const w = 96, h = 196, d = 176, y = 4;
      const mesh = at('inset:9px;border-radius:5px;background:radial-gradient(circle at 50% 50%, #14161a 0 4.6px, transparent 5.2px) 0 0/14px 14px, radial-gradient(circle at 50% 50%, #14161a 0 4.6px, transparent 5.2px) 7px 7px/14px 14px, color-mix(in srgb, var(--c), black 16%)');
      const wall = (ww, hh, rot, body = '') => `<div class="solid" style="width:${ww}px;height:${hh}px;margin:${-hh / 2}px 0 0 ${-ww / 2}px;transform:translateY(${y}px) ${rot}"><i style="--m:var(--c);inset:0;border-radius:3px"></i><div class="skin">${body}</div></div>`;
      const bar = (x, z) => solid(9, 226, 9, { x, y: y - 6, z, r: 4.5, step: 2 });
      return wall(w, h, `translateZ(${d / 2}px)`, mesh) + wall(w, h, `rotateY(180deg) translateZ(${d / 2}px)`, mesh)
        + wall(d, h, `rotateY(90deg) translateZ(${w / 2}px)`) + wall(d, h, `rotateY(-90deg) translateZ(${w / 2}px)`)
        + wall(w, d, `rotateX(90deg) translateZ(${h / 2}px)`) + wall(w, d, `rotateX(-90deg) translateZ(${h / 2}px)`)
        + bar(-34, d / 2 - 8) + bar(34, d / 2 - 8) + bar(-34, 8 - d / 2) + bar(34, 8 - d / 2);
    }
  };
  function desktop(w, h, ports) {
    return solid(w, w, h, { y: 24, rot: 'rotateX(90deg)', r: 34, step: 1.4 })
      + `<div class="solid" style="width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px;transform:translate3d(0,24px,${w / 2 + .8}px)"><div class="skin">${ports}</div></div>`;
  }

  function watch(model, color) {
    const ultra = /Ultra/.test(model), n = +(model.match(/Series (\d+)/) || [0, 5])[1];
    const [w, h] = ultra ? [112, 128] : n < 4 ? [92, 108] : n < 7 ? [98, 116] : [104, 122];
    const edge = ultra ? 10 : n < 4 ? 13 : n < 7 ? 8 : 5;
    const dark = /black|gray|midnight/.test(color);
    const strap = ultra ? (dark ? '#24262b' : '#e07a35') : dark ? '#2a2d34' : color === 'red' ? '#b3202f' : '#e9e9e6';
    const r = ultra ? 30 : 32;
    const ring = (s, col, pct) => `<circle cx="50" cy="50" r="${s}" stroke="${col}" stroke-opacity=".25"/><circle cx="50" cy="50" r="${s}" stroke="${col}" pathLength="100" stroke-dasharray="${pct} 100" transform="rotate(-90 50 50)"/>`;
    const dial = `<svg viewBox="0 0 100 100" style="position:absolute;left:18%;right:18%;top:38%;width:64%" fill="none" stroke-width="9" stroke-linecap="round">${ring(42, '#38bdf8', 78)}${ring(30, '#a3e635', 60)}${ring(18, '#fb923c', 45)}</svg><em style="font-size:19px;top:11%">9:41</em>`;
    const band = (dir, len, y, z, tilt) => solid(w * .74, len, 5, { y: dir * y, z, rot: `rotateX(${dir * tilt}deg)`, r: 8, c: strap });
    return band(-1, 42, h / 2 + 20, -5, 0) + band(1, 42, h / 2 + 20, -5, 0)
      + band(-1, 54, h / 2 + 55, -27, -55) + band(1, 54, h / 2 + 55, -27, -55)
      + solid(w, h, ultra ? 24 : 21, {
        r, puff: ultra ? 3 : 8,
        front: at(`inset:${ultra ? 3 : 7}px;border-radius:${r - 5}px;background:#050608;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)`) + at(`inset:${edge + 5}px;border-radius:${n < 4 && !ultra ? 5 : r - edge}px;overflow:hidden`, dial),
        back: at(`left:50%;top:50%;width:${w * .62}px;height:${w * .62}px;margin:${-w * .31}px 0 0 ${-w * .31}px;border-radius:50%;background:radial-gradient(circle, #334155 0 16%, #0b0d12 17% 48%, #3f4754 49% 52%, #14171d 53%)`)
      })
      + (ultra ? solid(15, 52, 7, { x: w / 2 + 1, y: -8, r: 5 }) : '')
      + solid(20, 20, 7, { x: w / 2 + (ultra ? 12 : 4.5), y: ultra ? -14 : -22, rot: 'rotateY(90deg)', r: 10, step: 1, c: 'color-mix(in srgb, var(--c), black 14%)' })
      + (ultra ? solid(6, 30, 8, { x: -w / 2 - 1, r: 3, c: '#f07422' }) : solid(5, 34, 6, { x: w / 2, y: 20, r: 3 }));
  }

  const macShape = model => Object.keys(mac).find(k => model.startsWith(k));

  function airpods(model) {
    if (/Max/.test(model)) {
      const cup = s => solid(86, 108, 26, { x: s * 72, y: 42, rot: 'rotateY(90deg)', r: 36, puff: 9 })
        + solid(80, 102, 16, { x: s * 53, y: 42, rot: 'rotateY(90deg)', r: 34, puff: 7, c: 'color-mix(in srgb, var(--c), black 34%)' })
        + solid(6, 44, 6, { x: s * 72, y: -28, r: 3, c: '#c9ccd1' });
      const arc = (col, wd) => `<path d="M9 86C9 34 34 9 81 9s72 25 72 77" fill="none" stroke="${col}" stroke-width="${wd}" stroke-linecap="round"/>`;
      let band = '';
      for (let i = -9; i <= 9; i++) band += `<svg width="162" height="92" viewBox="0 0 162 92" style="position:absolute;inset:0;transform:translateZ(${i * 1.6}px)">${arc(Math.abs(i) > 7 ? 'color-mix(in srgb, var(--c), black 12%)' : 'color-mix(in srgb, var(--c), black 26%)', 8)}</svg>`;
      return `<div class="solid" style="width:162px;height:92px;margin:-46px 0 0 -81px;transform:translateY(-68px)">${band}</div>` + cup(-1) + cup(1);
    }
    const pro = /Pro/.test(model), tall = /[12]$/.test(model) && !pro;
    const [w, h, r] = tall ? [92, 110, 34] : pro ? [146, 108, 44] : [130, 110, 44];
    const seam = tall ? 32 : 36;
    const box = solid(w, h, 46, {
      y: 52, r, puff: 15, step: 1, seam,
      front: at(`left:50%;top:${seam + 13}px;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:#34c759`),
      back: at(`left:32%;right:32%;top:${seam - 6}px;height:12px;border-radius:3px;background:#cfd3d9`)
    });
    const stem = tall ? 56 : 36;
    const bud = s => {
      const x = s * 42;
      return solid(11, stem, 11, { x: x + s * 9, y: -62 + stem / 2, r: 5.5, puff: 3.5, step: .8 })
        + solid(9.5, 3, 9.5, { x: x + s * 9, y: -62 + stem - 2, r: 2, step: 1, c: '#c4c8ce' })
        + solid(35, 33, 28, { x, y: -76, r: 17, puff: 12, step: 1, front: at('left:11px;top:8px;width:13px;height:5px;border-radius:3px;background:#2b2f36') })
        + (pro ? solid(21, 21, 13, { x: x - s * 20, y: -77, z: 3, rot: 'rotateY(90deg)', r: 10, puff: 4, step: 1, c: '#aeb4bd' }) : '');
    };
    return box + bud(-1) + bud(1);
  }

  // زاوية الوقفة: [ميل لتحت, لفة]
  const pose = { 'آيباد': [-6, -28], 'ماك بوك / ماك': [-20, -28], 'ساعة أبل': [-8, -32], 'إيربودز': [-12, -24] };

  function html(family, model, color) {
    const key = color ? color[0] : 'silver', hex = color ? color[2] : '#d9dbde';
    const body = family === 'آيباد' ? ipad(model, key)
      : family === 'ساعة أبل' ? watch(model, key)
      : family === 'إيربودز' ? airpods(model)
      : macShape(model) ? mac[macShape(model)]() : macbook(model, key);
    return `<div class="spin device3d" tabindex="0" aria-label="اسحب علشان تلف الجهاز" style="--c:${hex}">
      <div class="tilt" style="transform:rotateX(${pose[family][0]}deg)"><div class="turn">${body}</div></div></div>`;
  }
  return { html, rest: family => (pose[family] || [0, 0])[1] };
})();
