# بيجهّز ملفات التطبيق جوه الأندرويد: نسخة المتجر، والمكتبات كلها محلية ومتأكدين من بصمتها
import base64, gzip, hashlib, io, json, os, re, shutil, tarfile, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = f'{ROOT}/android/app/src/main/assets'
shutil.rmtree(OUT, ignore_errors=True); os.makedirs(f'{OUT}/lib')
for d in ('css', 'js', 'img'): shutil.copytree(f'{ROOT}/{d}', f'{OUT}/{d}')
get = lambda url: urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'joe-tech-build'}), timeout=120).read()
def checked(url, sri):
    data = get(url); kind, want = sri.split('-', 1)
    assert base64.b64encode(getattr(hashlib, kind)(data).digest()).decode() == want, f'بصمة غلط: {url}'
    print('ok', url, len(data)); return data
def package(name, version, wanted):
    info = json.loads(get(f'https://registry.npmjs.org/{name}/{version}')); data = checked(info['dist']['tarball'], info['dist']['integrity'])
    with tarfile.open(fileobj=io.BytesIO(data)) as t: return info, {m.name.split('/', 1)[1]: t.extractfile(m).read() for m in t if m.isfile() and wanted(m.name)}

html = open(f'{ROOT}/index.html', encoding='utf8').read()
for url, sri in re.findall(r'<script src="(https://[^"]+)" integrity="([^"]+)"', re.sub(r'<script>.*?</script>', '', html, flags=re.S)):
    name = url.rsplit('/', 1)[1]; open(f'{OUT}/lib/{name}', 'wb').write(checked(url, sri)); html = html.replace(url, f'lib/{name}', 1)
html = re.sub(r'(<script src="lib/[^>]*?) crossorigin="anonymous"', r'\1', html) # السكريبتات الداخلية مابتتغيرش علشان بصمتها
html = re.sub(r'\n  <link rel="(manifest|apple-touch-icon|icon)"[^>]*>', '', html)
open(f'{OUT}/index.html', 'w', encoding='utf8').write(html)

def patch(path, *pairs):
    s = open(f'{OUT}/{path}', encoding='utf8').read()
    for a, b in pairs: assert s.count(a) == 1, (path, a); s = s.replace(a, b)
    open(f'{OUT}/{path}', 'w', encoding='utf8').write(s)
def local(path, const):
    s = open(f'{OUT}/{path}', encoding='utf8').read(); url = re.search(rf"{const}_LIB = '([^']+)'", s)[1]; sri = re.search(rf"{const}_HASH = '([^']+)'", s)[1]
    name = url.rsplit('/', 1)[1]; open(f'{OUT}/lib/{name}', 'wb').write(checked(url, sri)); patch(path, (url, f'lib/{name}'))
local('js/repairs.js', 'SCAN'); local('js/panic.js', 'OCR')

info, files = package('tesseract.js', '5.1.1', lambda n: n.endswith('dist/worker.min.js'))
open(f'{OUT}/lib/worker.min.js', 'wb').write(files['dist/worker.min.js'])
core = info['dependencies']['tesseract.js-core'].lstrip('^~'); print('core', core)
_, files = package('tesseract.js-core', core, lambda n: re.search(r'/tesseract-core(-simd)?-lstm\.wasm\.js$', n))
assert len(files) == 2, list(files)
for n, d in files.items(): open(f'{OUT}/lib/{n}', 'wb').write(d)
_, files = package('@tesseract.js-data/eng', '1.0.0', lambda n: n.endswith('4.0.0_best_int/eng.traineddata.gz'))
open(f'{OUT}/lib/eng.traineddata', 'wb').write(gzip.decompress(next(iter(files.values()))))
patch('js/config.js', ('const STORE_APP = false;', 'const STORE_APP = true;'),
      ('const OCR_OPTIONS = {};', "const LIB = new URL('lib', location.href).href;\nconst OCR_OPTIONS = { workerPath: `${LIB}/worker.min.js`, corePath: LIB, langPath: LIB, gzip: false };"))
print('assets', sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(OUT) for f in fs) // 1024, 'KB')
