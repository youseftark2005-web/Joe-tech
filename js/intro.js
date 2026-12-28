// مقدمة الدخول: يوسف بيتمشى، يقف في النص، الموبايل يقع في إيده، وشاشته تكبر وتبقى هي صفحة الدخول
const intro = (() => {
  // [الجزء، س، ص، عرض، طول] على رسمة 980×1225
  const ART = { armR: 'img/joe-armR.webp', fingers: 'img/joe-fingers.webp', armL: 'img/joe-armL.webp', head: 'img/joe-head.webp', torso: 'img/joe-torso.webp', thighL: 'img/joe-thighL.webp', shinL: 'img/joe-shinL.webp', thighR: 'img/joe-thighR.webp', shinR: 'img/joe-shinR.webp' };
  const BOX = { armR: [541, 679, 190, 141], fingers: [616, 657, 141, 95], armL: [216, 535, 224, 286], head: [282, 153, 403, 526], torso: [401, 628, 179, 281], thighL: [403, 857, 89, 186], shinL: [376, 962, 111, 171], thighR: [488, 857, 89, 186], shinR: [493, 962, 111, 171] };
  const PHONE = { x: 706, y: 614, w: 116, h: 235, rot: 16 };
  const SHOULDER = [588, 706];
  const part = (name, pivot) => {
    const [x, y, w, h] = BOX[name];
    return `<img data-p="${name}" src="${ART[name]}" alt="" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;transform-origin:${pivot[0] - x}px ${pivot[1] - y}px">`;
  };
  const group = (name, pivot, body) => `<div data-p="${name}" style="transform-origin:${pivot[0]}px ${pivot[1]}px">${body}</div>`;
  let root, el, timeline, view, unlock, guard;

  function build() {
    root = document.createElement('div');
    root.id = 'intro';
    root.innerHTML = `<div class="in-floor"></div><div class="in-stage"><div data-p="shadow" class="in-shadow"></div>${group('man', [490, 1125], `
        ${group('legR', [532, 900], part('shinR', [537, 1002]) + part('thighR', [532, 900]))}
        ${group('legL', [448, 900], part('shinL', [443, 1002]) + part('thighL', [448, 900]))}
        ${group('body', [490, 900], `${part('torso', [490, 900])}
          ${part('head', [490, 668])}
          ${part('armL', [408, 706])}
          ${group('rightArm', SHOULDER, `${part('armR', SHOULDER)}<div data-p="slot"></div>${part('fingers', SHOULDER)}`)}`)}`)}</div>
      <div data-p="phone" class="in-phone"><div class="in-screen"><i></i>${appLogo('var(--on)', 'var(--page)', 'var(--sky)')}</div></div>
      <button type="button" class="in-skip">تخطي</button>`;
    document.body.append(root);
    el = Object.fromEntries([...root.querySelectorAll('[data-p]')].map(x => [x.dataset.p, x]));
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
  const rest = () => ({ x: 0, step: 0, stride: 0, squash: 0, tilt: 0, nod: 0, armL: 0, armR: 0, fall: 0, spin: 0, seen: 0, zoom: 0, leave: 0 });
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
    for (const name of ['man', 'body', 'rightArm']) el.top.querySelector(`[data-q=${name}]`).style.transform = el[name].style.transform;
  }

  // الصوابع لازم تبان فوق الموبايل، فبنرسم نسخة منها في طبقة أعلى
  function fingersOnTop() {
    const layer = document.createElement('div');
    layer.className = 'in-stage';
    const q = (name, pivot, body) => group(name, pivot, body).replace('data-p', 'data-q');
    layer.innerHTML = q('man', [490, 1125], q('body', [490, 900], q('rightArm', SHOULDER, part('fingers', SHOULDER))));
    el.phone.after(layer);
    el.top = layer;
  }

  function showPage() {
    const lift = [...document.querySelectorAll('.topbar, #installBox, #authTitle, #authBox .card')].filter(x => x.offsetParent);
    // نفس روح React Bits: كل حاجة بتظهر من ضباب خفيف ورا بعض
    gsap.fromTo(lift, { opacity: 0, y: 34, filter: 'blur(10px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .7, ease: 'power3.out', stagger: .09, clearProps: 'all' });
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
  }

  // لو أي حاجة وقفت، صفحة الدخول تظهر من غير المقدمة
  function play() {
    try { return run(); } catch (e) { console.warn('intro', e); finish(); return false; }
  }

  function run() {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm || !window.gsap || root) return false;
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
    // 1. بيتمشى لحد النص
    go({ x: 0, duration: 2.5, ease: 'power1.out' }, 0);
    go({ step: Math.PI * 6, duration: 2.5, ease: 'power1.out' }, 0);
    go({ stride: 0, duration: .35, ease: 'power2.out' }, 2.2);
    // 2. يقف ويبص لفوق ويفتح إيده
    go({ squash: .035, duration: .12, ease: 'power2.out' }, 2.5);
    go({ squash: 0, duration: .4, ease: 'back.out(3)' }, 2.62);
    go({ nod: 1, tilt: -2, armR: -5, duration: .35, ease: 'power2.out' }, 2.75);
    // 3. الموبايل يقع في إيده
    go({ seen: 1, duration: .05, ease: 'none' }, 3.05);
    go({ fall: 1, duration: .5, ease: 'power2.in' }, 3.05);
    timeline.fromTo(S, { spin: -200 }, { spin: 0, duration: .5, ease: 'none', onUpdate: redraw, immediateRender: false }, 3.05);
    go({ armR: 13, squash: .05, nod: -.6, tilt: 2, duration: .13, ease: 'power2.out' }, 3.55);
    go({ armR: 0, squash: 0, nod: 0, tilt: 0, duration: .7, ease: 'elastic.out(1,0.45)' }, 3.68);
    go({ armL: -12, duration: .22, ease: 'power2.out' }, 3.75);
    go({ armL: 0, duration: .5, ease: 'back.out(2.5)' }, 3.97);
    // 4. الشاشة تكبر وتبقى صفحة الدخول
    go({ zoom: 1, duration: 1.15, ease: 'power3.inOut' }, 4.6);
    go({ leave: 1, duration: .5, ease: 'power2.in' }, 4.7);
    Promise.all([...root.querySelectorAll('img')].map(i => i.decode().catch(() => {}))).then(() => { if (timeline) timeline.play(); });
    guard = setTimeout(finish, 12000);
    return true;
  }

  return { play, finish, seek: t => { timeline.pause(); timeline.time(t); }, get on() { return Boolean(root); } };
})();
