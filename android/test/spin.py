# لف الأجهزة 3D بالمكتبات الحقيقية: المجسم بيترسم، وبيلف لوحده في الأول، وبيلف بالإيد
import http.server, threading
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8770), Q); threading.Thread(target=srv.serve_forever, daemon=True).start()
bad, fails = [], []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 390, 'height': 844}, has_touch=True)
    pg.on('pageerror', lambda e: bad.append(str(e))); pg.on('console', lambda m: m.type in ('error', 'warning') and print('CON', m.text[:200]))
    pg.goto('http://127.0.0.1:8770/'); pg.wait_for_timeout(2500)
    print('libs', pg.evaluate("[!!window.THREE&&THREE.REVISION, !!window.gsap&&gsap.version, !!window.Draggable]"))
    pg.evaluate("()=>{try{intro.finish()}catch(e){};$('authBox').classList.add('hidden');$('app').classList.remove('hidden')}"); pg.wait_for_timeout(800)
    for fam, model in [('أيفون','iPhone 17 Pro'),('أيفون','iPhone 15'),('أيفون','iPhone 6'),('أيفون','iPhone Air'),('آيباد',None),('ماك بوك / ماك',None),('ساعة أبل',None),('إيربودز',None)]:
        pg.evaluate("([f,m])=>{$('family').value=f;setFamily();if(m){$('model').value=m;$('model').dispatchEvent(new Event('change'))}scrollTo(0,0)}", [fam, model]); pg.wait_for_timeout(250)
        btn = pg.locator('.turn-btn'); photo = pg.locator('.real-shot').count(); label = btn.inner_text() if btn.count() else '-'
        if btn.count(): btn.click()
        pg.wait_for_timeout(500)
        q = "phone3d.object&&document.querySelector('canvas.phone3d')?.isConnected?phone3d.object.quaternion.toArray().map(v=>+v.toFixed(3)):null"
        a = pg.evaluate(q); pg.wait_for_timeout(2600); c = pg.evaluate(q); box = pg.locator('canvas.phone3d').bounding_box() if pg.locator('canvas.phone3d').count() else None; d = None
        if box:
            x, y = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
            pg.mouse.move(x, y); pg.mouse.down(); [pg.mouse.move(x + i * 12, y) for i in range(1, 8)]; d = pg.evaluate(q); pg.mouse.up(); pg.wait_for_timeout(1300)
        ink = pg.evaluate("(()=>{if(!phone3d.object)return 0;phone3d.redraw();const s=document.querySelector('canvas.phone3d'),c=document.createElement('canvas');c.width=c.height=60;const x=c.getContext('2d');x.drawImage(s,0,0,60,60);return [...x.getImageData(0,0,60,60).data].filter((v,i)=>i%4===3&&v>200).length})()")
        ok = bool(not photo and not btn.count() and a and c and d and a != c and c != d and ink > 200); ok or fails.append(model or fam)
        print('OK ' if ok else 'BAD', fam, model, '| photo', photo, label, '| intro', a, '->', c, '| drag', d, '| ink', ink)
    # السكرول بالصباع فوق الجهاز لازم يحرّك الصفحة، والسحب بالعرض يلف الجهاز
    cdp = pg.context.new_cdp_session(pg)
    def swipe(x, y, dx, dy):
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
        for i in range(1, 13):
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x + dx * i / 12, 'y': y + dy * i / 12}]}); pg.wait_for_timeout(16)
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); pg.wait_for_timeout(1500)
    q = "[phone3d.object.quaternion.toArray().map(v=>+v.toFixed(2)),Math.round(scrollY)]"
    pg.evaluate("()=>{$('family').value='أيفون';setFamily()}"); pg.wait_for_timeout(3200)
    for name, dx, dy, off in (('up', 0, -170, 0), ('slanted', 45, -170, 0), ('side', 0, -170, -150), ('across', 110, 6, 0)):
        pg.evaluate("document.querySelector('.phone3d').scrollIntoView({block:'center'})"); pg.wait_for_timeout(500)
        g = pg.locator('.grab3d').bounding_box(); s = pg.evaluate(q); swipe(g['x'] + g['width'] / 2 + off, g['y'] + 170, dx, dy); e = pg.evaluate(q)
        good = (e[1] == s[1] and e[0] != s[0]) if name == 'across' else (e[1] - s[1] > 80 and (name == 'slanted' or e[0] == s[0])); good or fails.append(name)
        print('OK ' if good else 'BAD', 'touch', name, 'grab', round(g['width']), s, '->', e)
    b.close()
print('errors', bad, 'fails', fails); assert not bad and not fails
