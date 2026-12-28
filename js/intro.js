// مقدمة الدخول: يوسف بيتمشى، يقف في النص، الموبايل يقع في إيده، وشاشته تكبر وتبقى هي صفحة الدخول
const intro = (() => {
  // [الجزء، س، ص، عرض، طول] على رسمة 980×1225
  const ART = { armR: 'img/joe-armR.webp', palm: 'img/joe-palm.webp', fist: 'img/joe-fist.webp', armE: 'img/joe-armE.webp', fingers: 'img/joe-fingers.webp', armL: 'img/joe-armL.webp', head: 'img/joe-head.webp', torso: 'img/joe-torso.webp', thighL: 'img/joe-thighL.webp', shinL: 'img/joe-shinL.webp', thighR: 'img/joe-thighR.webp', shinR: 'img/joe-shinR.webp' };
  const BOX = { armR: [541, 679, 170, 141], palm: [631, 679, 100, 71], fist: [639, 652, 101, 104], armE: [240, 652, 199, 168], fingers: [616, 657, 141, 95], armL: [216, 535, 224, 286], head: [282, 153, 403, 526], torso: [401, 628, 179, 281], thighL: [403, 857, 89, 186], shinL: [376, 962, 111, 171], thighR: [488, 857, 89, 186], shinR: [493, 962, 111, 171] };
  const PHONE = { x: 706, y: 614, w: 116, h: 235, rot: 16 };
  const SHOULDER = [588, 706];
  const part = (name, pivot) => {
    const [x, y, w, h] = BOX[name];
    return `<img data-p="${name}" src="${ART[name]}" alt="" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;transform-origin:${pivot[0] - x}px ${pivot[1] - y}px">`;
  };
  const group = (name, pivot, body) => `<div data-p="${name}" style="transform-origin:${pivot[0]}px ${pivot[1]}px">${body}</div>`;
  // العدة: رسومات بسيطة بألوان التطبيق
  const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${body}</svg>`;
  const TOOLS = {
    driver: svg(40, 200, '<path d="M17 6h6l1 96h-8z" fill="#dfe8f5"/><rect x="11" y="100" width="18" height="16" rx="4" fill="#9fb4d6"/><rect x="6" y="112" width="28" height="82" rx="13" fill="#fff"/><path d="M14 126v54M20 126v54M26 126v54" stroke="#0a50dc" stroke-width="3" stroke-linecap="round"/>'),
    tweezers: svg(60, 200, '<path d="M30 6C16 60 14 120 26 194M30 6c14 54 16 114 4 188" fill="none" stroke="#dfe8f5" stroke-width="9" stroke-linecap="round"/><path d="M19 96h22" stroke="#9fb4d6" stroke-width="7" stroke-linecap="round"/>'),
    spudger: svg(34, 200, '<path d="M8 22Q17-6 26 22V182q-9 22-18 0z" fill="#ffd166"/><path d="M12 60h10M12 72h10M12 84h10" stroke="#b9851d" stroke-width="3" stroke-linecap="round"/>'),
    iron: svg(50, 220, '<path d="M23 4h4l3 60h-10z" fill="#dfe8f5"/><rect x="15" y="62" width="20" height="26" rx="4" fill="#9fb4d6"/><rect x="9" y="86" width="32" height="112" rx="14" fill="#ff8a4c"/><rect x="9" y="112" width="32" height="12" fill="#c9571f"/><path d="M25 198v20" stroke="#071d49" stroke-width="7" stroke-linecap="round"/>'),
    screw: svg(100, 100, '<circle cx="50" cy="50" r="46" fill="#c7d6ee"/><circle cx="50" cy="50" r="37" fill="#eef4fd"/><path d="M50 26c6 0 7 9 11 12s13 2 15 8-5 10-6 15 3 12-2 16-12-2-18-2-13 6-18 2-1-11-2-16-8-9-6-15 11-5 15-8 5-12 11-12z" fill="#35528c"/>'),
    chip: svg(120, 120, '<g stroke="#a9d5ff" stroke-width="7" stroke-linecap="round"><path d="M40 8v104M60 8v104M80 8v104M8 40h104M8 60h104M8 80h104"/></g><rect x="24" y="24" width="72" height="72" rx="12" fill="#12203f"/><circle cx="40" cy="40" r="5" fill="#a9d5ff"/><path d="M48 66h26M48 78h26" stroke="#7f97c6" stroke-width="5" stroke-linecap="round"/>'),
    battery: svg(90, 170, '<rect x="32" y="2" width="26" height="14" rx="4" fill="#9fb4d6"/><rect x="6" y="12" width="78" height="152" rx="16" fill="#fff"/><rect x="16" y="66" width="58" height="88" rx="9" fill="#34c77b"/><path d="M50 78L34 112h12l-4 28 16-36H46z" fill="#fff"/>'),
    cup: svg(110, 110, '<ellipse cx="55" cy="86" rx="50" ry="17" fill="#e5484d"/><path d="M12 82Q55 30 98 82z" fill="#ff6b6f"/><rect x="48" y="28" width="14" height="30" fill="#c92f35"/><circle cx="55" cy="20" r="14" fill="none" stroke="#dfe8f5" stroke-width="8"/>')
  };
  // [الشكل، س، ص (نسبة من الشاشة)، العرض، الميل، الحركة، البداية، قدام؟]
  // fall بتقع، pop بتظهر، fly بتطير من الجنب، land بتقع على الأرض وتنط
  const ITEMS = [
    ['iphone-17-pro-max--cosmicorange', .13, .175, 78, -16, 'fall', 0],
    ['iphone-air--skyblue', .86, .15, 74, 14, 'fly', .1],
    ['driver', .5, .075, 22, 62, 'fly', .2],
    ['chip', .33, .05, 50, 12, 'pop', .3],
    ['screw', .69, .055, 36, 0, 'pop', .45],
    ['iphone-17--lavender', .06, .4, 66, 12, 'fly', .35],
    ['tweezers', .95, .4, 34, -20, 'fall', .3],
    ['battery', .94, .725, 48, 16, 'pop', .55],
    ['spudger', .055, .66, 20, 24, 'fall', .5],
    ['iphone-15-pro--bluetitanium', .9, .87, 62, -12, 'fly', .6],
    ['iron', .1, .84, 30, -28, 'fly', .7],
    ['cup', .22, .945, 56, 0, 'land', .65],
    ['screw', .66, .97, 30, 20, 'land', .8],
    ['screw', .34, .975, 22, 80, 'land', .95]
  ];
  let bits = [];
  let root, el, timeline, view, unlock, guard;

  function build() {
    root = document.createElement('div');
    root.id = 'intro';
    root.innerHTML = `<div class="in-floor"></div><div class="in-glow"></div><div class="in-bits"></div><div class="in-stage"><div data-p="shadow" class="in-shadow"></div>${group('man', [490, 1125], `
        ${group('legR', [532, 900], part('shinR', [537, 1002]) + part('thighR', [532, 900]))}
        ${group('legL', [448, 900], part('shinL', [443, 1002]) + part('thighL', [448, 900]))}
        ${group('body', [490, 900], `${part('torso', [490, 900])}
          ${part('head', [490, 668])}
          ${part('armL', [408, 706])}
          ${group('rightArm', SHOULDER, `${part('armR', SHOULDER)}${part('palm', [672, 748])}${part('fingers', [672, 748])}${part('fist', [676, 742])}`)}`)}`)}</div>
      <div data-p="phone" class="in-phone"><div class="in-screen"><i></i>${appLogo('var(--on)', 'var(--page)', 'var(--sky)')}</div></div>
      <button type="button" class="in-skip">تخطي</button>`;
    document.body.append(root);
    el = Object.fromEntries([...root.querySelectorAll('[data-p]')].map(x => [x.dataset.p, x]));
    const box = root.querySelector('.in-bits');
    bits = ITEMS.map(([name, x, y, w, r, how, at], i) => {
      const node = document.createElement('div'), photo = builtInPhotos[name];
      node.style.width = `${w}px`;
      node.innerHTML = TOOLS[name] || (photo ? `<img src="${photo[1]}" alt="">` : '');
      box.append(node);
      return { node, x, y, w, r, how, at, i, t: 0, turn: 0, show: 0 };
    });
    el.glow = root.querySelector('.in-glow');
    el.stage = root.querySelector('.in-stage');
    el.screen = root.querySelector('.in-screen');
    el.island = el.screen.querySelector('i');
    el.logo = el.screen.querySelector('svg');
    el.skip = root.querySelector('.in-skip');
    el.skip.addEventListener('click', finish);
    addEventListener('resize', resize);
  }

  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = t => Math.min(1, Math.max(0, t));
  const put = (name, x = 0, y = 0, r = 0, sx = 1, sy = 1) => { el[name].style.transform = `translate(${x}px,${y}px) rotate(${r}deg) scale(${sx},${sy})`; };

  function resize() {
    const logo = view && $('hero').querySelector('svg').getBoundingClientRect();
    const W = root.clientWidth, H = root.clientHeight;
    const k = Math.min(W / 640, H * .84 / 1010);
    view = { logo, W, H, k, left: W / 2 - 500 * k, top: H * .93 - 1130 * k };
    el.stage.style.transform = `translate(${view.left}px,${view.top}px) scale(${k})`;
    root.style.setProperty('--floor', `${H * .93 - 14 * k}px`);
    if (state) draw();
  }

  // نقطة على الدراع بعد لفّة الكتف والجسم والضغطة
  function inHand(x, y) {
    const spin = (px, py, [ox, oy], deg) => {
      const t = deg * Math.PI / 180, dx = px - ox, dy = py - oy;
      return [ox + dx * Math.cos(t) - dy * Math.sin(t), oy + dx * Math.sin(t) + dy * Math.cos(t)];
    };
    const [ax, ay] = spin(x, y, SHOULDER, state.armR), [bx, by] = spin(ax, ay, [490, 900], state.tilt);
    return [490 + (bx - 490) * (1 + state.squash * .5), 1125 + (by - 1125) * (1 - state.squash)];
  }

  // كل الحركة أرقام هنا، وGSAP بيحرّكها، والدالة دي بترسمها
  let state;
  function drawBits() {
    const { W, H } = view, size = Math.min(1.5, Math.max(.82, Math.min(W / 390, H / 800)));
    for (const b of bits) {
      const side = b.x < .5 ? -1 : 1, away = 1 - b.t;
      // بتطفو بالراحة، ولما الموبايل يكبر بتطير لبره
      const float = b.how === 'land' ? 0 : Math.sin(state.clock * 2.2 + b.i * 1.7) * 7;
      let x = b.x * W, y = b.y * H + float, k = size;
      if (b.how === 'fly') { x += side * away * W * .7; y += away * -H * .12; }
      if (b.how === 'fall') y -= away * (b.y * H + 260);
      if (b.how === 'land') y -= away * H * .8;
      if (b.how === 'pop') k *= b.t;
      const out = state.zoom * state.zoom;
      x += (b.x - .5) * W * 1.7 * out; y += (b.y - .5) * H * 1.3 * out; k *= 1 + out;
      b.node.style.opacity = b.show * (1 - state.zoom);
      b.node.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${b.r + b.turn + float * .5}deg) scale(${k})`;
    }
  }
  const rest = () => ({ x: 0, step: 0, stride: 0, squash: 0, tilt: 0, nod: 0, armL: 0, armR: 0, fall: 0, spin: 0, seen: 0, open: 0, clock: 0, glow: 0, zoom: 0, leave: 0 });
  function draw() {
    const s = state, a = Math.sin(s.step), b = Math.cos(s.step), g = s.stride;
    const lift = Math.abs(b) * 16 * g;                       // الجسم بيعلى مع كل خطوة
    const start = view.W / view.k * .5 + 270;                // من بره الشاشة
    put('man', start * s.x, -lift + s.leave * 60, a * -2.2 * g, 1 + s.squash * .5, 1 - s.squash);
    put('legL', 0, 0, a * 24 * g);
    put('legR', 0, 0, -a * 24 * g);
    put('shinL', 0, 0, -Math.max(0, b) * 38 * g);
    put('shinR', 0, 0, -Math.max(0, -b) * 38 * g);
    put('body', 0, 0, a * 2.4 * g + s.tilt);
    put('head', 0, b * 3 * g + s.nod * -5, a * -3 * g - s.tilt * .6 + s.nod * -4);
    put('armL', 0, 0, -a * 13 * g + s.armL);
    put('rightArm', 0, 0, a * 13 * g + s.armR);
    el.shadow.style.transform = `translate(${start * s.x}px,0) scale(${1 - lift / 90 + s.squash},1)`;
    el.stage.style.opacity = 1 - s.leave;
    el.glow.style.transform = `translate(-50%,-50%) scale(${s.glow * (1 + s.leave * .4)})`;
    el.glow.style.opacity = 1 - s.leave;
    drawBits();
    // القبضة بتفتح: القبضة تصغر، والكف والصوابع يطلعوا مكانها
    const open = s.open, shut = open < .5, puff = shut ? 1 - open * .5 : .72 + Math.min(1.12, open) * .28;
    put('fist', 0, 0, 0, puff, puff);
    put('palm', 0, 0, 0, puff, puff);
    put('fingers', 0, 0, 0, puff, puff);
    el.fist.style.visibility = shut ? '' : 'hidden';
    el.palm.style.visibility = el.fingers.style.visibility = shut ? 'hidden' : '';

    // مكان الموبايل: وهو بيقع، وبعدين ماسك في الإيد، وبعدين بيكبر لحد ما يملا الشاشة
    const [hx, hy] = inHand(PHONE.x, PHONE.y);
    const cx = view.left + hx * view.k, cy = view.top + hy * view.k - (1 - s.fall) * (view.top + PHONE.y * view.k + 200);
    const z = s.zoom, w0 = PHONE.w * view.k, h0 = PHONE.h * view.k;
    const edge = mix(7 * view.k, 26, z), w = mix(w0, view.W + edge * 2, z), h = mix(h0, view.H + edge * 2, z);
    const x = mix(cx, view.W / 2, z), y = mix(cy, view.H / 2, z), rot = (PHONE.rot + s.armR + s.tilt + s.spin) * (1 - clamp(z * 1.7));
    Object.assign(el.phone.style, {
      width: `${w}px`, height: `${h}px`, padding: `${edge}px`, borderRadius: `${mix(22 * view.k, 60, z)}px`, opacity: s.seen,
      transform: `translate(${x - w / 2}px,${y - h / 2}px) rotate(${rot}deg)`
    });
    el.screen.style.borderRadius = `${mix(16 * view.k, 0, clamp(z * 1.2))}px`;
    el.island.style.opacity = 1 - clamp(z * 3);
    // اللوجو بيمشي من شاشة الموبايل لمكانه بالظبط في صفحة الدخول
    const sw = w - edge * 2, sh = h - edge * 2, to = view.logo || { left: 0, top: 0, width: 50, height: 88 };
    const lh = sh * mix(.62, to.height / view.H, z), lw = lh * 220 / 388;
    const lx = sw * mix(.5, (to.left + to.width / 2) / view.W, z) - lw / 2, ly = sh * mix(.19, to.top / view.H, z);
    el.logo.style.transform = `translate(${lx}px,${ly}px)`;
    el.logo.style.width = `${lw}px`;
    el.logo.style.height = `${lh}px`;
    // الصوابع قدام الموبايل لحد ما يبدأ يكبر
    el.skip.style.visibility = z > 0 ? 'hidden' : '';
    el.top.style.transform = el.stage.style.transform;
    el.top.style.visibility = z > 0 ? 'hidden' : '';
    if (shut) el.top.style.visibility = 'hidden';
    el.topFingers.style.transform = el.fingers.style.transform;
    for (const name of ['man', 'body', 'rightArm']) el.top.querySelector(`[data-q=${name}]`).style.transform = el[name].style.transform;
  }

  // الصوابع لازم تبان فوق الموبايل، فبنرسم نسخة منها في طبقة أعلى
  function fingersOnTop() {
    const layer = document.createElement('div');
    layer.className = 'in-stage';
    const q = (name, pivot, body) => group(name, pivot, body).replace('data-p', 'data-q');
    layer.innerHTML = q('man', [490, 1125], q('body', [490, 900], q('rightArm', SHOULDER, part('fingers', [672, 748]))));
    el.phone.after(layer);
    el.top = layer;
    el.topFingers = layer.querySelector('img');
  }

  function showPage() {
    const lift = [...document.querySelectorAll('.topbar, #installBox, #authTitle, #authBox .card')].filter(x => x.offsetParent);
    // نفس روح React Bits: كل حاجة بتظهر من ضباب خفيف ورا بعض
    gsap.fromTo(lift, { opacity: 0, y: 34, filter: 'blur(10px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .7, ease: 'power3.out', stagger: .09, clearProps: 'all' });
  }

  // ---------- في صفحة الدخول: يبص براسه من اليمين، يدخل، ويسند كوعه على الموبايل ----------
  const LEAN = { arm: 58, tilt: -5, k: .28, floor: 1128 };
  const buddy = (() => {
    let layer, q, p, tl, idle, place, logo;
    const still = () => ({ x: 0, step: 0, stride: 0, fall: 0, tilt: LEAN.tilt, arm: LEAN.arm, cross: 1, head: 0, breath: 0, phone: 1, push: 0 });
    const turn = (name, r, y = 0, extra = '') => { q[name].style.transform = `translate(0,${y}px) rotate(${r}deg) ${extra}`; };

    function measure() {
      const box = $('hero').getBoundingClientRect(), k = LEAN.k;
      place = { left: box.width / 2 - 412 * k, top: box.height - 10 - LEAN.floor * k, w: box.width, h: box.height, edge: (innerWidth - box.left - (box.width / 2 - 412 * k)) / k };
    }

    function draw() {
      const a = Math.sin(p.step), b = Math.cos(p.step), g = p.stride, k = LEAN.k;
      layer.style.transform = `translate(${place.left}px,${place.top}px) scale(${k})`;
      q.man.style.transform = `translate(${p.x}px,${-Math.abs(b) * 14 * g}px) rotate(${p.fall}deg)`;
      turn('legL', a * 22 * g);
      turn('legR', -a * 22 * g + p.cross * 25);
      turn('shinL', -Math.max(0, b) * 36 * g);
      turn('shinR', -Math.max(0, -b) * 36 * g - p.cross * 9);
      turn('body', a * 2 * g + p.tilt, -p.breath * 3);
      turn('head', p.head - p.tilt * .5, -p.breath * 2);
      turn('armE', -a * 11 * g + p.arm);
      turn('hip', 117 + a * 5 * g + p.breath * 1.5, 0, 'scaleY(-1)');
      // الموبايل بيصغر ويقف جنبه، وبيتهز لما يسند عليه
      const size = 176, want = 374 * k, z = p.phone, to = (246 - 412) * k;
      logo.style.transform = `translateX(${to * z}px) rotate(${p.push}deg) scale(${1 + (want / size - 1) * z})`;
    }

    function build() {
      clear();
      logo = $('hero').querySelector('svg');
      layer = document.createElement('div');
      layer.className = 'in-stage buddy';
      layer.innerHTML = group('man', [490, 1125], `
        ${group('legR', [532, 900], part('shinR', [537, 1002]) + part('thighR', [532, 900]))}
        ${group('legL', [448, 900], part('shinL', [443, 1002]) + part('thighL', [448, 900]))}
        ${group('body', [490, 900], `${part('torso', [490, 900])}${group('hip', SHOULDER, part('armR', SHOULDER) + part('fist', SHOULDER))}${part('head', [490, 668])}${part('armE', [392, 706])}`)}`);
      $('hero').append(layer);
      q = Object.fromEntries([...layer.querySelectorAll('[data-p]')].map(x => [x.dataset.p, x]));
      measure();
      addEventListener('resize', onResize);
    }
    const onResize = () => { measure(); draw(); };

    function clear() {
      if (tl && tl.kill) tl.kill();
      if (p && window.gsap) gsap.killTweensOf(p);
      removeEventListener('resize', onResize);
      if (layer) layer.remove();
      if (logo) logo.style.transform = '';
      layer = tl = p = logo = null;
    }

    function rest() {
      if (!layer || calmMotion()) return;
      idle = gsap.to(p, { breath: 1, duration: 1.8, ease: 'sine.inOut', repeat: -1, yoyo: true, onUpdate: draw });
    }

    function show() { build(); p = still(); draw(); }

    function enter() {
      build();
      p = { ...still(), x: place.edge + 260, fall: -24, tilt: 0, arm: -18, cross: 0, phone: 0 };
      draw();
      const go = (vars, at) => tl.to(p, { overwrite: false, ...vars, onUpdate: draw }, at), peek = place.edge - 270;
      tl = gsap.timeline({ paused: true, onComplete: rest });
      // يبص براسه بس
      go({ x: peek, duration: .5, ease: 'back.out(1.5)' }, .35);
      go({ head: 9, duration: .22, ease: 'power2.out' }, .95);
      go({ head: -6, duration: .3, ease: 'power2.out' }, 1.2);
      go({ x: place.edge + 260, duration: .28, ease: 'power2.in' }, 1.6);
      // يدخل ماشي
      go({ fall: 0, head: 0, duration: .05, ease: 'none' }, 1.9);
      go({ x: 0, duration: 1.15, ease: 'power1.out' }, 1.95);
      go({ step: Math.PI * 4, duration: 1.15, ease: 'power1.out' }, 1.95);
      go({ stride: 1, duration: .05, ease: 'none' }, 1.9);
      go({ stride: 0, duration: .25, ease: 'power2.out' }, 2.85);
      go({ phone: 1, duration: .6, ease: 'power3.inOut' }, 2.2);
      // يسند كوعه، والموبايل يتهز ويثبت، ورجل على رجل
      go({ arm: LEAN.arm, duration: .35, ease: 'power2.out' }, 3.05);
      go({ tilt: LEAN.tilt, duration: .4, ease: 'back.out(2)' }, 3.15);
      go({ cross: 1, duration: .4, ease: 'back.out(1.5)' }, 3.2);
      go({ push: -5, duration: .1, ease: 'power2.out' }, 3.28);
      go({ push: 0, duration: .7, ease: 'elastic.out(1,0.4)' }, 3.38);
      go({ head: 4, duration: .35, ease: 'power2.out' }, 3.4);
      tl.play();
    }
    return { show, enter, clear, seek: t => { tl.pause(); tl.time(t); } };
  })();
  const calmMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // الشخصية تظهر في صفحة الدخول، بحركة أو واقفة لو الحركة مقفولة
  function greet(move) {
    try { if (move && window.gsap && !calmMotion()) buddy.enter(); else buddy.show(); } catch (e) { console.warn('buddy', e); buddy.clear(); }
  }

  function finish() {
    if (!root) return;
    clearTimeout(guard);
    if (timeline && timeline.kill) timeline.kill();
    removeEventListener('resize', resize);
    root.remove();
    root = el = timeline = state = null;
    if (unlock) unlock();
    unlock = null;
    showPage();
    greet(true);
  }

  // لو أي حاجة وقفت، صفحة الدخول تظهر من غير المقدمة
  function play() {
    try { return run(); } catch (e) { console.warn('intro', e); finish(); return false; }
  }

  function run() {
    if (root) return false;
    if (calmMotion() || !window.gsap) { greet(false); return false; }
    buddy.clear();
    build();
    fingersOnTop();
    const main = document.querySelector('main'), bar = document.querySelector('.topbar');
    main.inert = bar.inert = true;
    document.documentElement.style.overflow = 'hidden';
    unlock = () => { main.inert = bar.inert = false; document.documentElement.style.overflow = ''; };
    scrollTo(0, 0);
    state = { ...rest(), x: 1, stride: 1 };
    view = null;
    const target = $('hero').querySelector('svg').getBoundingClientRect();
    resize();
    view.logo = target;
    draw();
    const redraw = () => draw();
    const S = state, go = (vars, at) => timeline.to(S, { overwrite: false, ...vars, onUpdate: redraw }, at);
    timeline = gsap.timeline({ paused: true, onComplete: finish });
    const all = 3.75;
    go({ clock: all, duration: all, ease: 'none' }, 0);
    go({ glow: 1, duration: .7, ease: 'back.out(1.6)' }, .15);
    // العدة والأيفونات: اللي بتقع، واللي بتظهر، واللي بتطير
    const MOVE = { fall: ['back.out(1.3)', .7, -120], land: ['bounce.out', .9, 220], fly: ['power3.out', .75, 160], pop: ['back.out(2.2)', .5, -60] };
    for (const b of bits) {
      const [ease, duration, turn] = MOVE[b.how];
      timeline.fromTo(b, { show: 0 }, { show: 1, duration: .12, ease: 'none', onUpdate: () => {} }, b.at);
      timeline.fromTo(b, { t: 0 }, { t: 1, duration, ease, onUpdate: () => {} }, b.at);
      timeline.fromTo(b, { turn: b.x < .5 ? -turn : turn }, { turn: 0, duration, ease: 'power3.out', onUpdate: () => {} }, b.at);
    }
    // 1. بيتمشى لحد النص
    go({ x: 0, duration: 1.45, ease: 'power1.out' }, 0);
    go({ step: Math.PI * 5, duration: 1.45, ease: 'power1.out' }, 0);
    go({ stride: 0, duration: .22, ease: 'power2.out' }, 1.23);
    // 2. يقف ويبص لفوق، وإيده لسه مقفولة
    go({ squash: .035, duration: .08, ease: 'power2.out' }, 1.45);
    go({ squash: 0, duration: .22, ease: 'back.out(3)' }, 1.53);
    go({ nod: 1, tilt: -2, armR: -5, duration: .22, ease: 'power2.out' }, 1.55);
    // 3. الموبايل يقع، والقبضة تفتح وتمسكه
    go({ seen: 1, duration: .04, ease: 'none' }, 1.65);
    go({ fall: 1, duration: .42, ease: 'power2.in' }, 1.65);
    timeline.fromTo(S, { spin: -200 }, { spin: 0, duration: .42, ease: 'none', onUpdate: redraw, immediateRender: false }, 1.65);
    go({ open: 1, duration: .2, ease: 'power2.out' }, 1.86);
    go({ armR: 13, squash: .05, nod: -.6, tilt: 2, duration: .1, ease: 'power2.out' }, 2.07);
    go({ armR: 0, squash: 0, nod: 0, tilt: 0, duration: .5, ease: 'elastic.out(1,0.5)' }, 2.17);
    go({ armL: -12, duration: .15, ease: 'power2.out' }, 2.2);
    go({ armL: 0, duration: .3, ease: 'back.out(2.5)' }, 2.35);
    // 4. الموبايل يكبر ويدخّلك على التطبيق
    go({ zoom: 1, duration: .95, ease: 'power3.inOut' }, 2.8);
    go({ leave: 1, duration: .4, ease: 'power2.in' }, 2.92);
    Promise.all([...root.querySelectorAll('img')].map(i => i.decode().catch(() => {}))).then(() => { if (timeline) timeline.play(); });
    guard = setTimeout(finish, 12000);
    return true;
  }

  // ---------- في خانة JOE TECH: طالع من ورا الكارت، ماسك المفك والموبايل ----------
  const host = (() => {
    let layer, q, p, tl;
    const K = .25;
    function draw() {
      if (!layer || !layer.isConnected) return;
      const box = layer.parentNode;
      layer.style.transform = `translate(${box.clientWidth / 2 - 505 * K}px,${box.clientHeight - 890 * K + p.down}px) scale(${K})`;
      q.body.style.transform = `translate(0,${p.breath * -4}px) rotate(${p.tilt}deg)`;
      q.head.style.transform = `translate(0,${p.breath * -3}px) rotate(${p.head}deg)`;
      q.armL.style.transform = `rotate(${p.wave}deg)`;
      q.rightArm.style.transform = `rotate(${p.show + p.breath * 2}deg)`;
    }
    function open(box) {
      if (tl && tl.kill) tl.kill();
      if (p && window.gsap) gsap.killTweensOf(p);
      box.innerHTML = '';
      layer = document.createElement('div');
      layer.className = 'in-stage buddy';
      const { x, y, w, h, rot } = PHONE;
      const phone = `<div class="in-phone" style="left:${x - w / 2}px;top:${y - h / 2}px;width:${w}px;height:${h}px;padding:7px;border-radius:22px;transform:rotate(${rot}deg)"><div class="in-screen" style="width:100%;height:100%;border-radius:16px"><i></i>${appLogo('#fff', '#0a50dc', '#a9d5ff')}</div></div>`;
      layer.innerHTML = group('body', [490, 900], `${part('torso', [490, 900])}${part('head', [490, 668])}${part('armL', [408, 706])}
        ${group('rightArm', SHOULDER, `${part('armR', SHOULDER)}${part('palm', [672, 748])}${phone}${part('fingers', [672, 748])}`)}`);
      box.append(layer);
      q = Object.fromEntries([...layer.querySelectorAll('[data-p]')].map(n => [n.dataset.p, n]));
      const move = window.gsap && !calmMotion();
      p = { down: move ? 230 : 0, tilt: 0, head: 0, wave: 0, show: 0, breath: 0 };
      draw();
      if (!move) return;
      const go = (vars, at) => tl.to(p, { overwrite: false, ...vars, onUpdate: draw }, at);
      tl = gsap.timeline({ paused: true, onComplete: () => gsap.to(p, { breath: 1, duration: 1.7, ease: 'sine.inOut', repeat: -1, yoyo: true, onUpdate: draw }) });
      go({ down: 0, duration: .65, ease: 'back.out(1.5)' }, .1);
      go({ tilt: -3, head: 4, duration: .3, ease: 'power2.out' }, .55);
      go({ show: -14, duration: .25, ease: 'power2.out' }, .7);       // يرفع الموبايل
      go({ show: 0, duration: .7, ease: 'elastic.out(1,0.45)' }, .95);
      go({ wave: 14, duration: .2, ease: 'power2.out' }, 1.0);        // ويهز المفك
      go({ wave: -8, duration: .2, ease: 'power2.out' }, 1.2);
      go({ wave: 0, duration: .4, ease: 'back.out(2.5)' }, 1.4);
      go({ tilt: 0, head: 0, duration: .4, ease: 'power2.out' }, 1.35);
      tl.play();
    }
    return { open: box => { try { open(box); } catch (e) { console.warn('host', e); box.innerHTML = ''; } }, seek: t => { tl.pause(); tl.time(t); } };
  })();

  // راس الشخصية بدل الأيقونة في الشريط
  const face = () => `<img class="joe-face" src="${ART.head}" alt="">`;

  return { face, host, play, finish, greet, buddy, seek: t => { timeline.pause(); timeline.time(t); }, get on() { return Boolean(root); } };
})();
