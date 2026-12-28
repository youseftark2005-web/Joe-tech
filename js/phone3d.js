// الموبايل المجسم: Three.js بيرسمه و GSAP بيحرّكه (يمين وشمال وفوق وتحت)
// لو المتصفح مايدعمش 3D، أو الملف مفتوح من غير سيرفر، بيفضل العرض البسيط زي ما هو
const phone3d = (() => {
  let renderer, scene, camera, envMap, phone, dragger, token = 0;
  const velocity = { x: 0, y: 0 };

  // أماكن العدسات على صورة الضهر: [من الشمال, من فوق, نص القطر]
  const synth = (list, w = 163, h = 350) => list.map(([x, y, r]) => [x / w, y / h, r / w]);
  const two = [[.16, .08, .06], [.16, .17, .06]];
  const pro = [[.17,.083,.083],[.17,.188,.083],[.355,.136,.083]];
  const lenses = {
    '6': [[.195, .07, .055]], '6s': [[.195, .07, .055]], '6-plus': [[.18, .065, .05]], '6s-plus': [[.18, .065, .05]],
    '7': [[.145, .077, .067]], '8': [[.16, .07, .055]], 'x': two, 'xr': [[.17, .075, .065]], 'xs-max': two,
    '11': synth([[28, 26, 13], [28, 54, 13]]), '11-pro': pro,
    '12': synth([[28, 26, 13], [28, 54, 13]]), '12-pro': pro,
    '13': synth([[28, 28, 14], [55, 55, 14]]), '13-pro': pro,
    '14': synth([[28, 28, 14], [55, 55, 14]]), '14-pro': pro,
    '15': synth([[28, 28, 14], [55, 55, 14]]), '15-pro': pro,
    '16e': synth([[30, 30, 15]]), '16': synth([[29, 29, 14], [29, 65, 14]]), '17': synth([[29, 29, 14], [29, 65, 14]]),
    'air': [[.323,.083,.11]],
    '16-pro-max': [[.308,.073,.108],[.538,.142,.108],[.296,.202,.108]],
    '17-pro-max': [[.302,.071,.115],[.558,.138,.115],[.308,.2,.115]],
    '18-pro-max': [[.308,.071,.115],[.552,.138,.115],[.308,.2,.115]],
    'duo': synth([[30, 31, 14], [68, 31, 14]], 250, 330)
  };

  function setup() {
    if (renderer) return;
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    const canvas = renderer.domElement;
    canvas.className = 'phone3d';
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'اسحب في أي اتجاه علشان تلف الموبايل');
    canvas.addEventListener('dblclick', faceFront);
    canvas.addEventListener('keydown', e => {
      const step = { ArrowLeft: [-30, 0], ArrowRight: [30, 0], ArrowUp: [0, -30], ArrowDown: [0, 30] }[e.key];
      if (!step) return;
      e.preventDefault();
      turn(...step);
      draw();
    });
    camera = new THREE.PerspectiveCamera(28, 1, .1, 30);
    camera.position.z = 5;
    scene = new THREE.Scene();

    // استوديو بسيط علشان المعدن والزجاج يعكسوا نور
    const studio = new THREE.Scene();
    studio.background = new THREE.Color(0x8a8f99);
    [[0, 6, 2, 9, 3, 4], [-6, 1, 2, 2, 9, 3], [6, -1, 3, 1.5, 8, 2.2], [0, -6, 1, 8, 2, 1.2], [2, 2, -6, 4, 6, 2]]
      .forEach(([x, y, z, w, h, power]) => {
        const light = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide }));
        light.position.set(x, y, z);
        light.lookAt(0, 0, 0);
        studio.add(light);
      });
    envMap = new THREE.PMREMGenerator(renderer).fromScene(studio, .03).texture;
    scene.environment = envMap;
    const sun = new THREE.DirectionalLight(0xffffff, .5);
    sun.position.set(2, 3, 4);
    scene.add(sun);
  }

  const draw = () => renderer.render(scene, camera);

  function turn(dx, dy) {
    if (!phone) return;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(dy * Math.PI / 180, dx * Math.PI / 180, 0));
    phone.quaternion.premultiply(q);
  }

  function faceFront() {
    const from = phone.quaternion.clone(), to = new THREE.Quaternion(), p = { t: 0 };
    gsap.killTweensOf(velocity);
    gsap.to(p, { t: 1, duration: .7, ease: 'power3.inOut', onUpdate: () => { phone.quaternion.slerpQuaternions(from, to, p.t); draw(); } });
  }

  function roundedRect(w, h, r) {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  // يفرد صورة الموبايل كلها على الشكل
  function mapPhoto(geometry, w, h, dx = 0, dy = 0) {
    const pos = geometry.attributes.position, uv = geometry.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + dx) / w + .5, (pos.getY(i) + dy) / h + .5);
    return geometry;
  }

  const glass = map => new THREE.MeshBasicMaterial({ map, envMap, combine: THREE.AddOperation, reflectivity: .07, transparent: true, alphaTest: .4 });

  function build([front, back], model, color) {
    const group = new THREE.Group();
    const H = 2, W = H * front.image.width / front.image.height;
    const T = /Air/.test(model) ? .075 : .115, bevel = T * .24;
    const R = W * (/Duo/.test(model) ? .13 : .165);
    const metal = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color[2]).convertSRGBToLinear(),
      metalness: /white|starlight|silver|starwhite/.test(color[0]) ? .65 : .85,
      roughness: color[0] === 'jetblack' ? .08 : .32
    });
    const dark = new THREE.MeshStandardMaterial({ color: 0x050506, metalness: .4, roughness: .45 });
    const add = (geometry, material, x = 0, y = 0, z = 0, parent = group) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    };

    const body = new THREE.ExtrudeGeometry(roundedRect(W, H, R), {
      depth: T - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 6, curveSegments: 28
    });
    body.translate(0, 0, -(T - 2 * bevel) / 2);
    add(body, metal);

    const face = () => mapPhoto(new THREE.ShapeGeometry(roundedRect(W - bevel, H - bevel, R - bevel / 2), 28), W, H);
    add(face(), glass(front), 0, 0, T / 2 + .002);
    const rear = new THREE.Group();
    rear.rotation.y = Math.PI;
    group.add(rear);
    add(face(), glass(back), 0, 0, T / 2 + .002, rear);

    // العدسات بارزة: حلقة معدن وفوقها نفس صورة العدسة
    const key = model.replace('iPhone ', '').toLowerCase().replace(/\s+/g, '-');
    const same = (sameAs[`iphone-${key}`] || `iphone-${key}`).slice(7);
    const own = key === 'se-1' ? '6s' : lenses[key] ? key : same;
    (lenses[own] || []).forEach(([u, v, r]) => {
      const x = (u - .5) * W, y = (.5 - v) * H, radius = r * W, tall = .028;
      const ring = new THREE.CylinderGeometry(radius * 1.04, radius * 1.1, tall, 40, 1, true);
      ring.rotateX(Math.PI / 2);
      add(ring, metal, x, y, T / 2 + tall / 2, rear);
      add(mapPhoto(new THREE.CircleGeometry(radius * 1.04, 40), W, H, x, y), glass(back), x, y, T / 2 + tall, rear);
    });

    // الزراير
    const button = (side, y, length) => {
      const g = new THREE.CapsuleGeometry(.014, length, 4, 10);
      g.scale(.8, 1, T * .5 / .028);
      add(g, metal, side * (W / 2 + .002), y * H, 0);
    };
    button(-1, .29, .06); button(-1, .17, .14); button(-1, .07, .14); button(1, .17, .22);

    // فتحة الشحن والسماعة من تحت
    const port = new THREE.CapsuleGeometry(T * .13, W * .1, 4, 12);
    port.rotateZ(Math.PI / 2);
    port.scale(1, .12, 1);
    add(port, dark, 0, -H / 2 - .001, 0);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        add(new THREE.CylinderGeometry(T * .09, T * .09, .004, 12), dark, side * (W * .15 + i * W * .032), -H / 2, 0);
      }
    }
    group.scale.setScalar(/Max|Plus/.test(model) ? 1.03 : /mini|SE/.test(model) ? .9 : 1);
    return group;
  }

  function dispose() {
    if (dragger) dragger.kill();
    gsap.killTweensOf(velocity);
    if (!phone) return;
    scene.remove(phone);
    const textures = new Set();
    phone.traverse(o => {
      if (!o.isMesh) return;
      if (o.material.map) textures.add(o.material.map);
      o.geometry.dispose();
      o.material.dispose();
    });
    textures.forEach(t => t.dispose());
    phone = null;
  }

  async function show(mock, parts, model, color) {
    const mine = ++token;
    if (!window.THREE || !window.gsap || !window.Draggable) return false;
    try {
      setup();
      const loader = new THREE.TextureLoader();
      const maps = await Promise.all(parts.slice(0, 2).map(src => loader.loadAsync(src)));
      if (mine !== token || !mock.isConnected) return false;
      maps.forEach(t => { t.encoding = THREE.sRGBEncoding; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); });
      dispose();
      phone = build(maps, model, color);
      scene.add(phone);
    } catch (e) {
      console.warn('3D غير متاح', e);
      return false;
    }

    const canvas = renderer.domElement;
    mock.innerHTML = '';
    mock.classList.add('three');
    mock.appendChild(canvas);
    const width = mock.clientWidth || 320, height = 290;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    let lastX = 0, lastY = 0;
    const spin = () => { turn(velocity.x, velocity.y); draw(); };
    dragger = Draggable.create(document.createElement('div'), {
      trigger: canvas,
      type: 'x,y',
      allowNativeTouchScrolling: false,
      onPress() { gsap.killTweensOf(velocity); gsap.killTweensOf(phone.rotation); lastX = this.x; lastY = this.y; velocity.x = velocity.y = 0; },
      onDrag() {
        velocity.x = (this.x - lastX) * .7;
        velocity.y = (this.y - lastY) * .7;
        lastX = this.x; lastY = this.y;
        spin();
      },
      onRelease() { gsap.to(velocity, { x: 0, y: 0, duration: 1.1, ease: 'power2.out', onUpdate: spin }); }
    })[0];

    // دخلة: لفة كاملة وبعدين يقف مايل شوية علشان يبان إنه مجسم
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      phone.rotation.set(.08, -.45, 0);
      draw();
    } else {
      gsap.fromTo(phone.rotation, { x: .3, y: -Math.PI * 2 }, { x: .08, y: -.45, duration: 1.6, ease: 'power3.out', onUpdate: draw });
    }
    return true;
  }

  return { show, stop: () => { token++; }, get object() { return phone; } };
})();
