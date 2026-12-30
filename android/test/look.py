import http.server, threading, base64, io
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8770), Q); threading.Thread(target=srv.serve_forever, daemon=True).start()
L = [('أيفون','iPhone 17 Pro'),('أيفون','iPhone 15'),('أيفون','iPhone 13 Pro'),('أيفون','iPhone 8'),('آيباد',0),('ماك بوك / ماك',0),('ماك بوك / ماك',-60),('ساعة أبل',0),('إيربودز',2)]
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
    pg.goto('http://127.0.0.1:8770/'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>{try{intro.finish()}catch(e){};$('authBox').classList.add('hidden');$('app').classList.remove('hidden');window.S=document.createElement('canvas');S.width=3*300;S.height=%d*260;const x=S.getContext('2d');x.fillStyle='#0a50dc';x.fillRect(0,0,S.width,S.height)}" % len(L)); pg.wait_for_timeout(500)
    for n, (fam, model) in enumerate(L):
        pg.evaluate("([f,m])=>{turning=false;$('family').value=f;setFamily();const l=[...$('model').options].map(o=>o.value);$('model').value=typeof m==='string'?m:l.at(m);$('model').dispatchEvent(new Event('change'))}", [fam, model]); pg.wait_for_timeout(900)
        pg.locator('.turn-btn').click(); pg.wait_for_timeout(2600)
        for i, yaw in enumerate((0, 1.2, 2.75)):
            pg.evaluate("([n,i,yaw])=>{const o=phone3d.object,r=o.rotation.clone();if(i)o.rotation.set(.12,yaw,0);phone3d.redraw();const s=document.querySelector('canvas.phone3d');S.getContext('2d').drawImage(s,i*300,n*260,300,300*s.height/s.width>260?260:300*s.height/s.width);o.rotation.copy(r)}", [n, i, yaw])
    d = pg.evaluate("S.toDataURL('image/jpeg',.72)").split(',')[1]
    for i in range(0, len(d), 3000): print('IMG' + d[i:i + 3000])
    b.close()
