# صفحة الأرباح مع مكتبة GSAP الحقيقية: مفيش أخطاء، والأرقام بتقف على الرقم الصح
import re, time
from playwright.sync_api import sync_playwright
html = open('index.html', encoding='utf8').read()
part = html[html.index('<section id="tabMoney"'):]; part = part[:part.index('</section>') + 10].replace('class="hidden"', '')
card = html[html.index('<button type="button" id="profitCard"'):]; card = card[:card.index('</button>') + 9]
gsap = re.search(r'<script src="https://cdnjs[^>]*gsap\.min\.js"[^>]*></script>', html)[0]
page = f'''<!doctype html><html lang="ar" dir="rtl"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="css/style.css"><body><main><div class="stats"><div></div>{card}</div>{part}</main>{gsap}
<script>const $=i=>document.getElementById(i),esc=x=>String(x??''),icon=()=>'',msg=()=>{{}},priceText=n=>Number(n).toLocaleString('en-US');
const rows=[[9500,12500,0],[900,1600,1],[1200,1000,2],[1800,2900,5]].map(([c,p,d],i)=>({{id:i,model:'iPhone '+(11+i),part_cost:c,price:p,profit:p-c,created_at:new Date(Date.now()-d*864e5).toISOString(),repair_types:['شاشة']}}));
const busy=(b,f)=>f();const fetchAll=async()=>({{data:rows}});</script><script src="js/money.js"></script></body></html>'''
bad = []
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 900})
    pg.on('pageerror', lambda e: bad.append(str(e)))
    pg.route('http://joe.test/**', lambda r: r.fulfill(body=page, content_type='text/html') if r.request.url.endswith('/test') else r.fulfill(path=r.request.url.split('joe.test/')[1].split('?')[0]))
    pg.goto('http://joe.test/test'); print('gsap', pg.evaluate('gsap.version'))
    read = lambda: pg.evaluate("[...document.querySelectorAll('[data-count]')].map(e=>e.textContent)")
    pg.evaluate("moneySpan='week';void openMoney()"); pg.wait_for_timeout(250); print('moving', read())
    pg.wait_for_timeout(2500); print('settled', read())
    assert read() == ['4,600', '13,400', '18,000', '1,150', '18,000'], read()
    for k in ('day', 'all', 'month', 'week'): pg.click(f'[data-span={k}]'); pg.wait_for_timeout(120)
    pg.wait_for_timeout(2500); assert read()[0] == '4,600', read()
    look = "[...document.querySelectorAll('.mbox,.mrow,.mbars i')].filter(e=>{const s=getComputedStyle(e);return s.opacity<1||(s.transform!=='none'&&s.transform!=='matrix(1, 0, 0, 1, 0, 0)')}).length"
    print('stuck', pg.evaluate(look)); assert not pg.evaluate(look)
    pg.hover('.mbox.sell'); pg.wait_for_timeout(500); print('tilt', pg.evaluate("getComputedStyle(document.querySelector('.mbox.sell')).transform.slice(0,9)"), 'lit', pg.evaluate("document.querySelectorAll('.mbox.lit').length"))
    pg.hover('#moneyList'); pg.wait_for_timeout(700); print('back', pg.evaluate(look)); assert not pg.evaluate(look)
    # كارت الأرباح في «الأجهزة»
    pg.evaluate("glowCard(true);showProfit(rows)"); pg.wait_for_timeout(250); mid = pg.inner_text('#statProfit'); turn = pg.evaluate("getComputedStyle($('profitCard')).getPropertyValue('--turn')")
    pg.wait_for_timeout(2300); end = pg.inner_text('#statProfit'); turn2 = pg.evaluate("getComputedStyle($('profitCard')).getPropertyValue('--turn')")
    left = pg.evaluate("(()=>{const s=getComputedStyle($('profitCard'));return [s.opacity,s.transform,getComputedStyle(document.querySelector('.pc-line')).strokeDasharray]})()")
    print('card', mid, '->', end, '| turn', turn, turn2, '|', left); assert end == '4,600' and mid != end and turn != turn2 and left[0] == '1'
    b.close()
print('errors', bad); assert not bad
