// الخلفية: أيفون مفكوك، قطعه بتتحرك بـ GSAP
// home = مكان القطعة جوه الموبايل وهو متقفل. spots = أماكنها على الشاشة (نسبة من العرض والطول) لكل صفحة
const bench = (() => {
  const box = (w, h, body) => ({ w, h, body });
  const screw = box(26, 26, '<circle cx="13" cy="13" r="12"/><path d="M13 6l2 4 4.5.5-3 3.2.8 4.3-4.3-2-4.3 2 .8-4.3-3-3.2L11 10z"/>');
  const art = {
    glass: box(120, 246, '<rect x="1" y="1" width="118" height="244" rx="22"/><rect x="7" y="7" width="106" height="232" rx="17"/><rect x="43" y="14" width="34" height="10" rx="5"/>'),
    frame: box(120, 246, '<rect x="1" y="1" width="118" height="244" rx="22"/><rect x="9" y="9" width="102" height="228" rx="15" fill="none"/><path d="M-2 62v18M-2 90v18M122 76v30"/>'),
    battery: box(58, 128, '<path d="M8 1h42a7 7 0 017 7v112a7 7 0 01-7 7H8a7 7 0 01-7-7V8a7 7 0 017-7z"/><path d="M1 18h56M22 1v-8h14v8M29 52v16M21 60h16M21 92h16"/>'),
    board: box(44, 132, '<path d="M1 6a5 5 0 015-5h32a5 5 0 015 5v44H30v32h13v44a5 5 0 01-5 5H6a5 5 0 01-5-5z"/><rect x="9" y="10" width="26" height="26" rx="3"/><rect x="8" y="50" width="14" height="24" rx="2"/><rect x="9" y="92" width="26" height="20" rx="3"/><path d="M14 16h16M14 22h16M14 28h10M9 120h.1M16 120h.1M23 120h.1M30 120h.1"/>'),
    camera: box(66, 66, '<rect x="1" y="1" width="64" height="64" rx="18"/><circle cx="21" cy="20" r="12"/><circle cx="21" cy="20" r="5"/><circle cx="21" cy="47" r="12"/><circle cx="21" cy="47" r="5"/><circle cx="48" cy="33" r="12"/><circle cx="48" cy="33" r="5"/><circle cx="48" cy="12" r="3.5"/>'),
    coil: box(84, 104, '<circle cx="42" cy="42" r="41"/><circle cx="42" cy="42" r="35" fill="none"/><circle cx="42" cy="42" r="29" fill="none"/><circle cx="42" cy="42" r="23" fill="none"/><path d="M37 83v20h10V83"/>'),
    port: box(86, 34, '<path d="M1 12h26V7a6 6 0 016-6h20a6 6 0 016 6v5h26v12H59v3a6 6 0 01-6 6H33a6 6 0 01-6-6v-3H1z"/><rect x="33" y="11" width="20" height="10" rx="5"/><path d="M8 18h.1M15 18h.1M71 18h.1M78 18h.1"/>'),
    taptic: box(62, 24, '<rect x="1" y="1" width="60" height="22" rx="4"/><path d="M12 1v22M50 1v22M22 12h18"/>'),
    speaker: box(46, 30, '<rect x="1" y="1" width="44" height="28" rx="7"/><path d="M11 9v12M17 9v12M23 9v12M29 9v12M35 9v12"/>'),
    sim: box(26, 44, '<rect x="1" y="1" width="24" height="42" rx="4"/><path d="M6 8h9l5 5v17H6zM13 37h.1"/>'),
    screw1: screw, screw2: screw, screw3: screw
  };
  // [يمين/شمال, فوق/تحت] من نص الموبايل
  const home = { glass: [0, 0], frame: [0, 0], battery: [-20, 22], board: [30, -30], camera: [-22, -84], coil: [0, 6], port: [0, 106],
    taptic: [-18, 96], speaker: [30, 92], sim: [44, 52], screw1: [-22, 114], screw2: [22, 114], screw3: [44, -106] };
  const spots = {
    tabNew: { glass: [.03, .52, -16], frame: [.99, .60, 14], battery: [.93, .40, 18], board: [.08, .33, -12], camera: [.17, .09, -14], coil: [.90, .82, 10], port: [.52, .05, 4],
      taptic: [.06, .74, 40], speaker: [.97, .28, -18], sim: [.38, .12, 24], screw1: [.22, .52, 0], screw2: [.80, .53, 40], screw3: [.30, .22, 80] },
    tabList: { glass: [.96, .30, 20], frame: [.02, .76, -12], battery: [.02, .60, -14], board: [.95, .74, 14], camera: [.17, .09, 12], coil: [.05, .42, -20], port: [.88, .52, 74],
      taptic: [.70, .19, -10], speaker: [.38, .07, 12], sim: [.12, .21, -30], screw1: [.60, .16, 90], screw2: [.10, .92, 0], screw3: [.94, .90, 30] },
    tabPanic: { glass: [.98, .70, 12], frame: [.02, .44, -14], battery: [.05, .20, 24], board: [.96, .36, 16], camera: [.20, .08, -20], coil: [.95, .90, 0], port: [.06, .82, -60],
      taptic: [.40, .17, 20], speaker: [.40, .06, 14], sim: [.24, .19, 40], screw1: [.32, .13, 30], screw2: [.94, .52, 0], screw3: [.08, .64, 90] },
    tabCheck: { glass: [.97, .28, -14], frame: [.03, .72, 10], battery: [.04, .30, -18], board: [.96, .66, -10], camera: [.18, .09, -8], coil: [.96, .92, 0], port: [.05, .50, 80],
      taptic: [.36, .14, 12], speaker: [.41, .06, 18], sim: [.93, .48, 28], screw1: [.30, .05, 60], screw2: [.55, .15, 0], screw3: [.06, .90, 45] },
    tabStore: { glass: [.03, .66, 12], frame: [.98, .50, -14], battery: [.95, .80, 16], board: [.04, .36, -10], camera: [.36, .06, 8], coil: [.02, .92, 0], port: [.96, .30, 66],
      taptic: [.30, .13, -8], speaker: [.02, .12, 14], sim: [.05, .20, 24], screw1: [.48, .19, 60], screw2: [.08, .52, 0], screw3: [.94, .94, 45] },
    tabJoe: { glass: [.05, .24, 14], frame: [.98, .74, -18], battery: [.95, .30, -14], board: [.26, .10, 76], camera: [.97, .52, 20], coil: [.04, .70, 12], port: [.08, .48, -70],
      taptic: [.44, .16, 16], speaker: [.40, .05, -8], sim: [.12, .88, 34], screw1: [.30, .04, 40], screw2: [.90, .16, 120], screw3: [.05, .58, 0] },
    tabSubs: { glass: [0.95, .24, -14], frame: [0.02, .74, 18], battery: [0.05, .30, 14], board: [0.74, .10, -76], camera: [0.03, .52, -20], coil: [0.96, .70, -12], port: [0.92, .48, 70],
      taptic: [0.56, .16, -16], speaker: [0.6, .05, 8], sim: [0.88, .88, -34], screw1: [0.7, .04, -40], screw2: [0.1, .16, -120], screw3: [0.95, .58, 0] },
    tabMoney: { glass: [0.95, .24, -14], frame: [0.02, .74, 18], battery: [0.05, .30, 14], board: [0.74, .10, -76], camera: [0.03, .52, -20], coil: [0.96, .70, -12], port: [0.92, .48, 70],
      taptic: [0.56, .16, -16], speaker: [0.6, .05, 8], sim: [0.88, .88, -34], screw1: [0.7, .04, -40], screw2: [0.1, .16, -120], screw3: [0.95, .58, 0] },
    tabProf: { glass: [.98, .56, -10], frame: [.03, .34, 18], battery: [.05, .66, -24], board: [.97, .38, -20], camera: [.22, .10, 26], coil: [.03, .52, -14], port: [.94, .84, 12],
      taptic: [.36, .17, -34], speaker: [.08, .88, 20], sim: [.40, .07, -16], screw1: [.10, .20, 60], screw2: [.45, .22, 0], screw3: [.88, .70, 90] }
  };
  const names = Object.keys(art), root = $('bench'), parts = {};
  let page = 'tabNew', still = true;

  names.forEach(name => {
    const { w, h, body } = art[name], el = document.createElement('div');
    el.className = 'part';
    el.style.cssText = `width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px`;
    el.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
    root.appendChild(el);
    parts[name] = el;
  });

  const spot = name => {
    const [u, v, rotation] = spots[page][name];
    return { x: (u - .5) * innerWidth, y: (v - .5) * innerHeight, rotation };
  };

  function place() {
    names.forEach(name => {
      const s = spot(name);
      if (window.gsap) gsap.set(parts[name], s);
      else parts[name].style.transform = `translate(${s.x}px, ${s.y}px) rotate(${s.rotation}deg)`;
    });
  }

  // القطع بتطير لأماكنها الجديدة
  function spread(duration) {
    names.forEach((name, i) => gsap.to(parts[name], { ...spot(name), duration, delay: i * .025, ease: 'power3.inOut', overwrite: true }));
  }

  function go(id) {
    if (!spots[id] || id === page) return;
    page = id;
    if (still) place(); else spread(1.1);
  }

  function start() {
    still = !window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches;
    place();
    if (still) return;
    // البداية: الموبايل متقفل، وبعدين بيتفك
    names.forEach(name => gsap.set(parts[name], { x: home[name][0], y: home[name][1], rotation: 0 }));
    gsap.delayedCall(.35, () => spread(1.7));
    // عوم هادي طول الوقت
    names.forEach((name, i) => gsap.to(parts[name].firstChild, {
      y: i % 2 ? 16 : -16, x: i % 3 ? 7 : -7, rotation: i % 2 ? 7 : -7, transformOrigin: '50% 50%',
      duration: 4 + (i % 5) * .8, ease: 'sine.inOut', repeat: -1, yoyo: true
    }));
    // الخلفية بتتحرك أبطأ من الصفحة وإنت بتنزل
    addEventListener('scroll', () => gsap.to(root, { y: Math.max(-60, scrollY * -.06), duration: .6, ease: 'power2.out', overwrite: true }), { passive: true });
  }

  let width = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === width) return; // شريط المتصفح في الموبايل بيغيّر الطول بس
    width = innerWidth;
    if (window.gsap) gsap.killTweensOf(Object.values(parts));
    place();
  });
  start();
  return { go };
})();
