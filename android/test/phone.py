# بيفتح التطبيق على أندرويد افتراضي ويتأكد إن كل جزء شغال فعلاً
import json, subprocess, time, urllib.request, websocket
adb = lambda *a: subprocess.run(['adb', *a], check=True, capture_output=True).stdout.decode(errors='replace')
shot = lambda n: open(f'shots/{n}.png', 'wb').write(subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout)
subprocess.run(['mkdir', '-p', 'shots'])
adb('logcat', '-c'); print(adb('shell', 'am', 'start', '-W', '-n', 'com.joetech.repair/.MainActivity'))
time.sleep(4); shot('1-open'); time.sleep(10); shot('2-login')
pid = adb('shell', 'pidof', 'com.joetech.repair').strip(); adb('forward', 'tcp:9222', f'localabstract:webview_devtools_remote_{pid}')
page = json.load(urllib.request.urlopen('http://127.0.0.1:9222/json'))[0]; print(page['url'], adb('shell', 'dumpsys', 'package', 'com.google.android.webview').split('versionName=')[1][:16])
ws = websocket.create_connection(page['webSocketDebuggerUrl'], suppress_origin=True, timeout=200); n = 0
def run(code):
    global n; n += 1
    ws.send(json.dumps({'id': n, 'method': 'Runtime.evaluate', 'params': {'expression': code, 'awaitPromise': True, 'returnByValue': True, 'userGesture': True}}))
    while True:
        m = json.loads(ws.recv())
        if m.get('id') == n: return m['result']['result'].get('value', m['result'])
r = run(open('android/test/checks.js', encoding='utf8').read()); print('CHECKS', json.dumps(r, ensure_ascii=False))
run("$('signUpBtn').click()"); time.sleep(1); shot('3-signup')
print('PRIVACY', run("document.querySelector('.privacy').click()")); time.sleep(5); print('TOP', [l for l in adb('shell', 'dumpsys', 'activity', 'activities').splitlines() if 'topResumedActivity' in l][:1]); shot('4-privacy')
adb('shell', 'am', 'start', '-n', 'com.joetech.repair/.MainActivity'); time.sleep(3)
run("$('logoFile').parentElement; 1"); print('LOG', [l for l in adb('logcat', '-d').splitlines() if 'FATAL' in l or 'AndroidRuntime' in l or ('chromium' in l and 'CONSOLE' in l)][:20])
assert 'Refused' not in adb('logcat', '-d'), 'CSP'
bad = [k for k, v in r.items() if isinstance(v, str) and v.startswith('FAIL')]; assert not bad and r['store'] and r['printer'] == 'object' and 'Missing' in r['ocr'] and 'Invalid login' in r['login'], bad
