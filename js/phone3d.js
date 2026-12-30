// الموبايل المجسم: Three.js بيرسمه و GSAP بيحرّكه (يمين وشمال وفوق وتحت)
// لو المتصفح مايدعمش 3D، أو الملف مفتوح من غير سيرفر، بيفضل العرض البسيط زي ما هو
const phone3d = (() => {
  let renderer, scene, camera, envMap, phone, dragger, token = 0, rest = [0, 0];
  const velocity = { x: 0, y: 0 };

  function setup() {
    if (renderer) return;
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    const canvas = renderer.domElement;
    canvas.className = 'phone3d';
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'اسحب يمين وشمال علشان تلف الجهاز');
    canvas.addEventListener('keydown', e => {
      const step = { ArrowLeft: [-30, 0], ArrowRight: [30, 0], ArrowUp: [0, -30], ArrowDown: [0, 30] }[e.key];
      if (!step) return;
      e.preventDefault();
      turn(...step);
      draw();
    });
    // المدى ضيّق على قد الجهاز (1.75)، علشان الشاشة والزجاج اللي فوقها مايتداخلوش وهو بيلف
    camera = new THREE.PerspectiveCamera(28, 1, 3, 8);
    camera.position.z = 5;
    scene = new THREE.Scene();

    // استوديو تصوير: خلفية رمادي وألواح نور ناعمة، علشان المعدن والزجاج يعكسوا نور زي الصور الحقيقية
    const studio = new THREE.Scene();
    const sky = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec3 p; void main(){ float t = smoothstep(-.9, .9, p.y); gl_FragColor = vec4(mix(vec3(.16,.165,.18), vec3(.78,.8,.84), t), 1.); }'
    }));
    studio.add(sky);
    [[0, 7, 2, 8, 4, 4.2], [-7, 1.5, 3, 2.4, 9, 4.6], [7, 0, 2, 1.1, 9, 3.6], [5, 3, 7, 3.4, 3.4, 2.2], [-3, 2, -7, 5, 5, 3], [4, -1, -7, 1.4, 8, 3]]
      .forEach(([x, y, z, w, h, power]) => {
        const light = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide }));
        light.position.set(x, y, z);
        light.lookAt(0, 0, 0);
        studio.add(light);
      });
    envMap = new THREE.PMREMGenerator(renderer).fromScene(studio, .02).texture;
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

  // ظل ناعم تحت الجهاز
  let shade;
  function shadow(width) {
    if (!shade) {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const ctx = c.getContext('2d'), g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      [[0, .55], [.35, .3], [.7, .07], [1, 0]].forEach(([at, a]) => g.addColorStop(at, `rgba(0,0,0,${a})`));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, depthTest: false }));
      shade.renderOrder = -1;
      scene.add(shade);
    }
    shade.scale.set(width * 1.25, .2, 1);
    shade.position.set(0, -1.13, 0);
  }

  // يوسّط المجسم ويكبّره لحد ما يملا المكان وهو واقف وقفته
  function fit(model, [x, y], wide) {
    const holder = new THREE.Group(), inner = new THREE.Group();
    inner.add(model);
    holder.add(inner);
    const box = new THREE.Box3().setFromObject(model), mid = box.getCenter(new THREE.Vector3());
    model.position.sub(mid);
    holder.rotation.set(x, y, 0);
    holder.updateMatrixWorld(true);
    const size = new THREE.Box3().setFromObject(holder, true).getSize(new THREE.Vector3());
    const scale = Math.min(2.08 / size.y, wide * .86 / size.x, 1.75 / size.z);
    inner.scale.setScalar(scale);
    holder.userData.width = size.x * scale;
    holder.rotation.set(0, 0, 0);
    return holder;
  }

  function dispose() {
    if (dragger) dragger.kill();
    gsap.killTweensOf(velocity);
    if (!phone) return;
    scene.remove(phone);
    const textures = new Set();
    phone.traverse(o => {
      if (!o.isMesh) return;
      if (o.material.map && o.material.map !== real3d.keep()) textures.add(o.material.map);
      o.geometry.dispose();
      o.material.dispose();
    });
    textures.forEach(t => t.dispose());
    phone = null;
  }

  async function show(mock, family, model, color, parts = [], photoKey = '') {
    const mine = ++token;
    if (!window.THREE || !window.gsap || !window.Draggable) return false;
    try {
      setup();
      const loader = new THREE.TextureLoader();
      const maps = await Promise.all(parts.slice(0, 2).map(src => loader.loadAsync(src)));
      if (mine !== token || !mock.isConnected) return false;
      maps.forEach(t => { t.encoding = THREE.sRGBEncoding; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); });
      dispose();
      const ratio = (mock.clientWidth || 320) / 290;
      rest = real3d.pose(family, model);
      phone = fit(real3d.build(family, model, color, maps, photoKey), rest, 2.49 * ratio);
      scene.add(phone);
      shadow(phone.userData.width);
    } catch (e) {
      console.warn('3D غير متاح', e);
      return false;
    }

    const canvas = renderer.domElement;
    mock.innerHTML = '';
    mock.classList.add('three');
    // مسكة اللف على قد الجهاز بس، والجوانب والسحب لفوق وتحت للسكرول
    const grab = document.createElement('div');
    grab.className = 'grab3d';
    grab.addEventListener('dblclick', faceFront);
    mock.append(canvas, grab);
    const width = mock.clientWidth || 320, height = 290;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    grab.style.width = Math.round(Math.min(width * .62, Math.max(120, phone.userData.width / (2.49 * width / height) * width))) + 'px';

    const touch = navigator.maxTouchPoints > 0;
    let lastX = 0, lastY = 0;
    const spin = () => { turn(velocity.x, velocity.y); draw(); };
    dragger = Draggable.create(document.createElement('div'), {
      trigger: grab,
      type: touch ? 'x' : 'x,y',
      allowNativeTouchScrolling: touch,
      onPress() { gsap.killTweensOf(velocity); gsap.killTweensOf(phone.rotation); lastX = this.x; lastY = this.y; velocity.x = velocity.y = 0; },
      onDrag() {
        velocity.x = (this.x - lastX) * .7;
        velocity.y = touch ? 0 : (this.y - lastY) * .7;
        lastX = this.x; lastY = this.y;
        spin();
      },
      onRelease() { gsap.to(velocity, { x: 0, y: 0, duration: 1.1, ease: 'power2.out', onUpdate: spin }); }
    })[0];

    // دخلة: لفة كاملة وبعدين يقف مايل شوية علشان يبان إنه مجسم
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      phone.rotation.set(rest[0], rest[1], 0);
      draw();
    } else {
      gsap.fromTo(phone.rotation, { x: rest[0] + .25, y: rest[1] - Math.PI * 2 }, { x: rest[0], y: rest[1], duration: 1.6, ease: 'power3.out', onUpdate: draw });
    }
    return true;
  }

  return { show, stop: () => { token++; }, redraw: () => draw(), get object() { return phone; } };
})();
