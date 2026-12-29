// أنيميشن GSAP للموديل المختار (أيفون)
const slug = model => model.toLowerCase().replace(/\s+/g, '-');
let phoneColor = null;

// لون الموقع كله بيمشي مع لون الجهاز. من غير لون بيرجع للأزرق الأساسي
// الخلفية بنفس درجة الجهاز، والكتابة والزراير بتتحسب علشان تفضل مقروءة على أي لون
function theme(hex) {
  const root = document.documentElement.style;
  const set = values => Object.entries(values).forEach(([k, v]) => root.setProperty('--' + k, v));
  document.querySelector('meta[name=theme-color]').content = hex || '#0a50dc';
  if (!hex) return ['page', 'on', 'on2', 'art', 'ink', 'muted', 'line', 'bg', 'brand', 'deep', 'sky', 'soft'].forEach(k => root.removeProperty('--' + k));

  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
  const light = h => rgb(h).map(v => v / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
    .reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
  const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  const darken = (h, ratio) => { let c = h; for (let t = 0; contrast(c, '#ffffff') < ratio && t < 1; t += .04) c = mix(h, '#000000', t); return c; };

  const W = '#ffffff', K = '#000000', L = light(hex);
  const ink = mix(darken(hex, 7), K, .55);
  const on = contrast(hex, W) >= contrast(hex, ink) ? W : ink;
  const brand = darken(hex, 5.6);
  set({
    page: hex, on, on2: mix(on, hex, .04), ink, brand,
    art: on === W ? mix(hex, W, .65) : mix(hex, K, .45),
    deep: L < .02 ? mix(hex, W, .16) : on === W ? mix(hex, K, .3) : L > .75 ? mix(hex, K, .09) : mix(hex, W, .4),
    sky: L > .75 ? mix(hex, K, .16) : mix(hex, W, .6),
    muted: darken(mix(brand, '#777777', .4), 5),
    line: mix(brand, W, .84), bg: mix(brand, W, .93), soft: mix(brand, W, .87)
  });
}

function pickColor(key) {
  phoneColor = colorInfo[key] ? [key, ...colorInfo[key]] : null;
  document.querySelectorAll('.swatch').forEach(b => b.classList.toggle('active', b.dataset.color === key));
  $('colorName').textContent = phoneColor ? phoneColor[1] : '';
  showModel();
}

// يعرض ألوان الموديل المختار بس
function renderColors() {
  const keys = (modelColors[$('model').value] || '').split(' ').filter(Boolean);
  $('colors').innerHTML = keys.map(k =>
    `<button type="button" class="swatch" data-color="${k}" style="background:${colorInfo[k][1]}" title="${colorInfo[k][0]}" aria-label="${colorInfo[k][0]}"></button>`).join('');
  pickColor(keys[0]);
}

// موبايل بتصميم عام (ضهر ووش) باللون المختار
function realisticPhone(hex, model) {
  const size = /Max|Plus/.test(model) ? 'large' : /mini|SE/.test(model) ? 'small' : '';
  return `<div class="pair ${size}" style="--c:${hex}">
    <div class="phone back"><i class="lens"></i><i class="shine"></i></div>
    <div class="phone front"><div class="screen"><b>9:41</b><small></small></div><i class="shine"></i></div>
  </div>`;
}

// صور جاهزة من فولدر img (وش، ضهر، جنب)
const photoParts = name => ['front', 'back', 'side'].map(part => `img/${name}-${part}.webp`);
const ownPhotos = [
  'iphone-6--silver', 'iphone-6--spacegray',
  'iphone-6-plus--gold', 'iphone-6-plus--silver', 'iphone-6-plus--spacegray',
  'iphone-6s--rosegold', 'iphone-6s--silver', 'iphone-6s--spacegray',
  'iphone-6s-plus--gold', 'iphone-6s-plus--spacegray',
  'iphone-7--black', 'iphone-7--jetblack', 'iphone-7--silver', 'iphone-7--gold', 'iphone-7--rosegold', 'iphone-7--red'
];
// موديلين بنفس التصميم: لو لون ناقص بناخد صورة التاني
const borrowed = {
  'iphone-6--gold': 'iphone-6-plus--gold',
  'iphone-6s--gold': 'iphone-6s-plus--gold',
  'iphone-6s-plus--silver': 'iphone-6s--silver',
  'iphone-6s-plus--rosegold': 'iphone-6s--rosegold'
};
// صور باقي الموديلات (مقصوصة من صور المحل، والألوان الناقصة متولّدة منها)
const madePhotos = ["iphone-8--black", "iphone-8--gold", "iphone-8--midnight", "iphone-8--red", "iphone-8--silver", "iphone-8--spacegray", "iphone-8--starlight", "iphone-8--white", "iphone-x--silver", "iphone-x--spacegray", "iphone-xr--black", "iphone-xr--blue", "iphone-xr--coral", "iphone-xr--red", "iphone-xr--white", "iphone-xr--yellow", "iphone-xs-max--gold", "iphone-xs-max--silver", "iphone-xs-max--spacegray", "iphone-11--black", "iphone-11--green", "iphone-11--purple", "iphone-11--red", "iphone-11--white", "iphone-11--yellow", "iphone-11-pro--gold", "iphone-11-pro--midnightgreen", "iphone-11-pro--silver", "iphone-11-pro--spacegray", "iphone-12--black", "iphone-12--blue", "iphone-12--green", "iphone-12--purple", "iphone-12--red", "iphone-12--white", "iphone-12-pro--gold", "iphone-12-pro--graphite", "iphone-12-pro--pacificblue", "iphone-12-pro--silver", "iphone-13--blue", "iphone-13--green", "iphone-13--midnight", "iphone-13--pink", "iphone-13--red", "iphone-13--starlight", "iphone-13-pro--alpinegreen", "iphone-13-pro--gold", "iphone-13-pro--graphite", "iphone-13-pro--sierrablue", "iphone-13-pro--silver", "iphone-14--blue", "iphone-14--midnight", "iphone-14--purple", "iphone-14--red", "iphone-14--starlight", "iphone-14--yellow", "iphone-14-pro--deeppurple", "iphone-14-pro--gold", "iphone-14-pro--silver", "iphone-14-pro--spaceblack", "iphone-15--black", "iphone-15--blue", "iphone-15--green", "iphone-15--pink", "iphone-15--yellow", "iphone-15-pro--blacktitanium", "iphone-15-pro--bluetitanium", "iphone-15-pro--naturaltitanium", "iphone-15-pro--whitetitanium", "iphone-16e--black", "iphone-16e--white", "iphone-16--black", "iphone-16--pink", "iphone-16--teal", "iphone-16--ultramarine", "iphone-16--white", "iphone-16-pro-max--blacktitanium", "iphone-16-pro-max--deserttitanium", "iphone-16-pro-max--naturaltitanium", "iphone-16-pro-max--whitetitanium", "iphone-17--black", "iphone-17--lavender", "iphone-17--mistblue", "iphone-17--sage", "iphone-17--white", "iphone-air--cloudwhite", "iphone-air--lightgold", "iphone-air--skyblue", "iphone-air--spaceblack", "iphone-17-pro-max--cosmicorange", "iphone-17-pro-max--deepblue", "iphone-17-pro-max--silver", "iphone-18-pro-max--black", "iphone-18-pro-max--burgundy", "iphone-18-pro-max--glacier", "iphone-18-pro-max--silver", "iphone-duo--nightsky", "iphone-duo--starwhite"];
// موديلات بنفس الشكل بتستخدم نفس الصور
const sameAs = {"iphone-7-plus": "iphone-7", "iphone-8-plus": "iphone-8", "iphone-se-2": "iphone-8", "iphone-se-3": "iphone-8", "iphone-xs": "iphone-xs-max", "iphone-11-pro-max": "iphone-11-pro", "iphone-12-pro-max": "iphone-12-pro", "iphone-12-mini": "iphone-12", "iphone-13-pro-max": "iphone-13-pro", "iphone-13-mini": "iphone-13", "iphone-14-plus": "iphone-14", "iphone-14-pro-max": "iphone-14-pro", "iphone-15-plus": "iphone-15", "iphone-15-pro-max": "iphone-15-pro", "iphone-16-plus": "iphone-16", "iphone-16-pro": "iphone-16-pro-max", "iphone-17-pro": "iphone-17-pro-max", "iphone-18-pro": "iphone-18-pro-max", "iphone-se-1": "iphone-6s"};
const builtInPhotos = Object.fromEntries([
  ...madePhotos.map(name => [name, photoParts(name)]),
  ...ownPhotos.map(name => [name, photoParts(name)]),
  ...Object.entries(borrowed).map(([name, from]) => [name, photoParts(from)])
]);

// ---------- لف الموبايل بالإيد ----------
const view = { angle: 0 };

function applyAngle() {
  const turn = document.querySelector('#stage .turn');
  if (turn) turn.style.transform = `rotateY(${view.angle}deg)`;
}

function spinTo(angle) {
  if (!window.gsap) { view.angle = angle; return applyAngle(); }
  gsap.to(view, { angle, duration: 0.7, ease: 'power3.out', overwrite: true, onUpdate: applyAngle });
}

function initSpin() {
  if (window.Draggable) gsap.registerPlugin(Draggable);
  $('stage').addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') spinTo(view.angle - 45);
    if (e.key === 'ArrowRight') spinTo(view.angle + 45);
  });
}

let dragger;

// العميل بيلف الموبايل بإيده (GSAP Draggable)، ولما يسيبه بيكمل شوية ويهدى
function makeSpinnable(spin) {
  if (dragger) dragger.kill();
  if (!spin || !window.Draggable) return;
  let start = 0, lastX = 0, lastT = 0, speed = 0;
  dragger = Draggable.create(document.createElement('div'), {
    trigger: spin,
    type: 'x',
    onPress() {
      gsap.killTweensOf(view);
      start = view.angle; lastX = this.x; lastT = performance.now(); speed = 0;
    },
    onDrag() {
      const now = performance.now();
      speed = (this.x - lastX) / Math.max(8, now - lastT);
      lastX = this.x; lastT = now;
      view.angle = start + (this.x - this.startX) * 0.8;
      applyAngle();
    },
    onRelease() {
      const flick = performance.now() - lastT < 80 ? Math.max(-540, Math.min(540, speed * 220)) : 0;
      if (flick) gsap.to(view, { angle: view.angle + flick, duration: 1.2, ease: 'power3.out', onUpdate: applyAngle });
    }
  })[0];
}

function spinner(front, back, side) {
  return `<div class="spin" tabindex="0" aria-label="اسحب علشان تلف الموبايل">
    <div class="turn">
      <div class="face front-face">${front}</div>
      <div class="face back-face">${back}</div>
      <div class="edge left">${side}</div>
      <div class="edge right">${side}</div>
    </div>
  </div>`;
}

// رسمة بتصميم عام للموديلات اللي ملهاش صور لسه
function drawnSpinner(hex, model) {
  return `<div class="drawn" style="--c:${hex}">${spinner(
    `<div class="phone front"><div class="screen"><b>9:41</b><small>${model}</small></div></div>`,
    '<div class="phone back"><i class="lens"></i></div>',
    '<div class="rim"></div>')}</div>`;
}

// مقاس الصندوق من أبعاد صورة الوش والجنب
function fitSpin(stage) {
  const spin = stage.querySelector('.spin');
  const front = spin && spin.querySelector('.front-face img');
  const side = spin && spin.querySelector('.edge img');
  if (!front || !side) return;
  const fit = () => {
    if (!front.naturalHeight || !side.naturalHeight) return;
    spin.style.setProperty('--w', `${Math.round(230 * front.naturalWidth / front.naturalHeight)}px`);
    spin.style.setProperty('--t', `${Math.round(230 * side.naturalWidth / side.naturalHeight)}px`);
  };
  front.onload = fit;
  side.onload = fit;
  fit();
}

let modelTimeline;
let turning = false; // العميل طلب يلف الجهاز بدل الصورة
let shotToken = 0;

// الصورة الواقعية الأول، والمجسم اللي بيلف لما يدوس على الزرار أو لو الصورة ماحمّلتش
function showModel() {
  const token = ++shotToken, stage = $('stage'), model = $('model').value;
  const name = phoneColor && realPhoto.design($('family').value, model, phoneColor[0]);
  if (!name) return showSpinner(false);
  if (turning) return showSpinner(true);
  phone3d.stop();
  if (dragger) dragger.kill();
  if (modelTimeline) modelTimeline.kill();
  const canvas = document.createElement('canvas');
  canvas.className = 'real-shot';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', `${model} ${phoneColor[1]}`);
  realPhoto.draw(canvas, name, phoneColor[2]).then(() => {
    if (token !== shotToken) return;
    const same = stage.querySelector('.real-shot')?.dataset.name === name;
    canvas.dataset.name = name;
    stage.classList.remove('photo');
    stage.innerHTML = `<div class="glow wide"></div><div class="mock"></div>${turnButton('لفّ الجهاز 3D')}`;
    stage.querySelector('.mock').append(canvas);
    if (same || !window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    modelTimeline = gsap.timeline().from(canvas, { y: 40, scale: .85, opacity: 0, duration: .6, ease: 'power3.out' });
  }).catch(() => { if (token === shotToken) showSpinner(false); });
}

const turnButton = text => `<button type="button" class="turn-btn">${text}</button>`;
$('stage').addEventListener('click', e => {
  if (!e.target.closest('.turn-btn')) return;
  turning = !turning;
  showModel();
});

function showSpinner(canGoBack) {
  const stage = $('stage');
  const isPhone = $('family').value === 'أيفون';
  const family = $('family').value;

  const model = $('model').value;
  const color = phoneColor;

  const own = `${slug(model)}--${color ? color[0] : ''}`, photoName = builtInPhotos[own] ? own : `${sameAs[slug(model)] || slug(model)}--${color ? color[0] : ''}`;
  const parts = isPhone && color && builtInPhotos[photoName];
  const img = src => `<img src="${src}" alt="${model}" draggable="false">`;
  const picture = !isPhone ? device3d.html(family, model, color)
    : parts ? spinner(...parts.map(img))
    : drawnSpinner(color ? color[2] : '#475569', model);

  stage.classList.toggle('photo', Boolean(parts));
  stage.innerHTML = `<div class="glow"></div>
    <div class="mock">${picture}</div>
    <small>اسحب ${isPhone ? 'الموبايل' : 'الجهاز'} بإيدك علشان تلفه</small>${canGoBack ? turnButton('ارجع للصورة') : ''}`;
  stage.querySelector('.mock').classList.toggle('small', isPhone && /mini|SE/.test(model));
  stage.querySelector('.mock').classList.toggle('large', isPhone && /Max|Plus/.test(model));
  makeSpinnable(stage.querySelector('.spin'));
  phone3d.stop();
  if (color && (parts || !isPhone)) {
    phone3d.show(stage.querySelector('.mock'), family, model, color, parts || [], photoName.split('--')[0].slice(7)).then(ok => {
      const hint = stage.querySelector('small');
      if (ok && hint) hint.textContent = 'اسحب في أي اتجاه علشان تلفه، ودوس مرتين يرجع للوش';
    });
  }
  fitSpin(stage);

  if (modelTimeline) modelTimeline.kill();
  if (window.gsap) gsap.killTweensOf(view);
  const rest = device3d.rest(family);
  view.angle = rest;
  applyAngle();
  if (!window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const q = gsap.utils.selector(stage);
  view.angle = rest - 360;
  applyAngle();
  modelTimeline = gsap.timeline()
    .from(q('.glow'), { scale: 0, opacity: 0, duration: 0.6, ease: 'power2.out' })
    .from(q('.mock'), { y: 90, scale: 0.5, opacity: 0, duration: 0.8, ease: 'back.out(1.4)' }, 0);
  gsap.to(view, { angle: rest, duration: 1.4, ease: 'power3.out', onUpdate: applyAngle });
}
