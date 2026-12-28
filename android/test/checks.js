(async () => {
  const out = { store: STORE_APP, libs: [typeof supabase, typeof THREE, typeof gsap, typeof Draggable].join() };
  const step = async (name, fn) => { try { out[name] = await fn(); } catch (e) { out[name] = 'FAIL ' + (e && e.message || e); } };
  await step('login', async () => (await sb.auth.signInWithPassword({ email: 'nobody@example.com', password: 'not-a-user' })).error.message);
  await step('anonPrices', async () => ((await sb.from('store_prices').select('*')).error || {}).message || 'OPEN!');
  await step('font', async () => { await document.fonts.ready; return document.fonts.check('16px Alexandria'); });
  await step('phone3d', async () => { const c = document.createElement('canvas'); return Boolean(c.getContext('webgl') || c.getContext('webgl2')); });
  const paint = text => { const c = document.createElement('canvas'); c.width = 1400; c.height = 220; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 1400, 220); x.fillStyle = '#000'; x.font = '44px sans-serif'; x.fillText(text, 30, 120); return c; };
  await step('ocr', async () => { await loadScript(OCR_LIB, () => window.Tesseract, OCR_HASH); const w = await Tesseract.createWorker('eng', 1, OCR_OPTIONS); const r = await w.recognize(paint('panicString Missing sensors mic1')); await w.terminate(); return r.data.text.trim(); });
  await step('scanLib', async () => { await loadScript(SCAN_LIB, () => window.Html5Qrcode, SCAN_HASH); return typeof Html5Qrcode; });
  await step('sheet', async () => { const c = await checkSheet({ shop_name: 'محل', model: 'iPhone 13', parts: {}, created_at: new Date().toISOString() }); return `${c.width}x${c.height}`; });
  out.login_visible = !$('authBox').classList.contains('hidden');
  out.printer = typeof window.AndroidPrint;
  return out;
})()
