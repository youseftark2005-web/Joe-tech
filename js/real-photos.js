// صور واقعية للأجهزة (img/real). كل تصميم له صورة واحدة فيها نسختين فوق بعض:
// الأولى الجسم فيها أسود والتانية أبيض، واللون الحقيقي بيتحسب بينهم. كده صورة واحدة بتكفي كل ألوان الموديل
const realPhoto = (() => {
  const lightHome = key => !/black|spacegray|midnight/.test(key);

  // اسم التصميم لكل موديل. فاضي = مالوش صورة، فبيتعرض المجسم
  function design(family, model, key) {
    if (family === 'أيفون') {
      const m = model.replace('iPhone ', ''), n = parseInt(m, 10), pro = /Pro/.test(m), plus = /Plus/.test(m);
      const home = name => `phone-${name}${lightHome(key) && !(key === 'red' && n !== 7) && !/^SE [23]/.test(m) ? '-w' : ''}`;
      if (/Duo/.test(m)) return 'phone-duo';
      if (m === 'SE 1') return home('se1');
      if (/^SE/.test(m)) return home('homeglass');
      if (m === 'XR') return 'phone-xr';
      if (/^X/.test(m)) return 'phone-x';
      if (/Air/.test(m)) return 'phone-air';
      if (n === 6 || n === 7 && !plus) return home('home');
      if (n === 7) return home('homeplus');
      if (n === 8) return home(plus ? 'homeplusglass' : 'homeglass');
      if (n === 11) return pro ? 'phone-11pro' : 'phone-11';
      if (n === 12) return pro ? 'phone-12pro' : 'phone-12';
      if (n === 13 || n === 14 && !pro) return pro ? 'phone-13pro' : 'phone-13';
      if (pro) return n >= 17 ? 'phone-17pro' : 'phone-14pro';
      return n === 15 ? 'phone-15' : /e$/.test(m) ? 'phone-16e' : 'phone-16';
    }
    if (family === 'آيباد') return /Pro/.test(model) ? 'pad-pro' : /^(silver|spacegray|gold)$/.test(key) ? `pad-home${lightHome(key) ? '-w' : ''}` : 'pad-air'; // الألوان القديمة = زرار هوم
    if (family === 'ساعة أبل') {
      if (/Ultra/.test(model)) return 'watch-ultra';
      const n = +(model.match(/Series (\d+)/) || [0, 5])[1];
      return n < 4 ? 'watch-old' : n < 7 ? 'watch-mid' : 'watch-new';
    }
    if (family === 'إيربودز') return /Max/.test(model) ? 'pods-max' : /Pro/.test(model) ? 'pods-pro' : / [12]$/.test(model) ? 'pods-tall' : 'pods-short';
    if (/^iMac/.test(model)) return 'imac-new';
    if (/Mac mini/.test(model)) return key === 'spacegray' ? 'mini-old' : 'mini-new';
    if (/Mac Studio/.test(model)) return 'studio';
    if (/^Mac Pro/.test(model)) return 'macpro';
    return /Pro 1[46]|Air 15/.test(model) || /Air/.test(model) && /midnight|starlight|skyblue/.test(key) ? 'mac-notch' : 'mac-old';
  }

  const source = name => `img/real/${name}.webp`;
  const sheets = new Map();
  function sheet(name) {
    if (!sheets.has(name)) {
      sheets.set(name, new Promise((done, fail) => {
        const img = new Image();
        img.onload = () => {
          const c = document.createElement('canvas');
          c.width = img.naturalWidth; c.height = img.naturalHeight;
          const ctx = c.getContext('2d', { willReadFrequently: true });
          ctx.drawImage(img, 0, 0);
          try { done(ctx.getImageData(0, 0, c.width, c.height)); } catch (e) { fail(e); }
        };
        img.onerror = fail;
        img.src = source(name);
      }));
      sheets.get(name).catch(() => sheets.delete(name));
    }
    return sheets.get(name);
  }

  const linear = Float32Array.from({ length: 256 }, (_, i) => 1.6 * (i / 255) ** 2.2);
  const screen = Uint8ClampedArray.from({ length: 2049 }, (_, i) => {
    const v = i / 2048 * 1.6;
    return 255 * Math.min(1, v < .7 ? v : .7 + .3 * (1 - Math.exp((.7 - v) / .3))) ** (1 / 2.2);
  });

  async function draw(canvas, name, hex) {
    const { data, width, height } = await sheet(name), h = height / 2, half = width * h * 4;
    const tint = [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2 * .98 + .02); // الأسود بيفتح سنة علشان تفاصيله تبان
    canvas.width = width; canvas.height = h;
    const ctx = canvas.getContext('2d'), out = ctx.createImageData(width, h), o = out.data;
    for (let i = 0; i < half; i += 4) {
      o[i + 3] = data[i + 3];
      if (!data[i + 3]) continue;
      for (let k = 0; k < 3; k++) {
        const dark = linear[data[i + k]], v = dark + (linear[data[half + i + k]] - dark) * tint[k];
        o[i + k] = screen[Math.max(0, Math.min(2048, Math.round(v * 1280)))];
      }
    }
    ctx.putImageData(out, 0, 0);
  }
  return { design, draw };
})();

// صور أزرار اختيار نوع الجهاز
const familyPhotos = { 'أيفون': 'phone', 'آيباد': 'pad', 'ماك بوك / ماك': 'mac', 'ساعة أبل': 'watch', 'إيربودز': 'pods' };
const familyPhoto = family => `img/real/tile-${familyPhotos[family]}.webp`;
