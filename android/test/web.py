# نفس الفحص على نسخة الويب بالمكتبات من مصدرها الحقيقي
import functools, http.server, json, threading
from playwright.sync_api import sync_playwright
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8765), functools.partial(http.server.SimpleHTTPRequestHandler, directory='.')); threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    pg = p.chromium.launch(args=['--no-sandbox']).new_page(viewport={'width': 390, 'height': 844}); said = []
    pg.on('pageerror', lambda e: said.append('ERR ' + str(e))); pg.on('console', lambda m: m.type == 'error' and said.append('CON ' + m.text[:300]))
    pg.goto('http://127.0.0.1:8765/'); pg.wait_for_timeout(2000); pg.screenshot(path='shots/web-1.png'); pg.wait_for_timeout(4000); pg.screenshot(path='shots/web-2.png')
    r = pg.evaluate(open('android/test/checks.js', encoding='utf8').read()); print('CHECKS', json.dumps(r, ensure_ascii=False)); print('SAID', said)
    pg.goto('http://127.0.0.1:8765/privacy.html'); pg.screenshot(path='shots/web-privacy.png', full_page=True)
    assert not [s for s in said if 'Content Security' in s or 'ERR' in s] and 'Missing' in r['ocr'] and 'Invalid login' in r['login']
