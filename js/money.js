// ---------- الأرباح ----------
// كل الأرقام من أجهزة الفني نفسه (جدول repairs): تكلفة القطعة، وسعر البيع، والربح
const moneySpans = { day: 'النهاردة', week: 'آخر 7 أيام', month: 'الشهر ده', all: 'الكل' };
let moneySpan = 'month', moneyRows = [], moneyMore = 0, moneyLine = null;
const MONEY_PAGE = 20;
const num = v => Number(v) || 0;
const pounds = v => `${v < 0 ? '\u200e−' : ''}${priceText(Math.abs(Math.round(v * 100) / 100))}`;
const calm = () => !window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches;
const dayStart = (d, back = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - back);

function moneyFrom(span, now = new Date()) {
  if (span === 'day') return dayStart(now);
  if (span === 'week') return dayStart(now, 6);
  if (span === 'month') return new Date(now.getFullYear(), now.getMonth(), 1);
  return new Date(0);
}

function moneySum(rows) {
  const sum = { bought: 0, sold: 0, gain: 0, left: 0, leftCount: 0, noPrice: 0, count: rows.length };
  rows.forEach(x => {
    sum.bought += num(x.part_cost); sum.sold += num(x.price); sum.gain += num(x.profit);
    if (!x.delivered_at) { sum.left += num(x.price); sum.leftCount++; }
    if (!num(x.price)) sum.noPrice++;
  });
  return sum;
}

// أعمدة الرسمة: كل عمود [الاسم تحته، الاسم كامل، الربح]
function moneyBars(rows, span, now = new Date()) {
  const bars = [], gain = (from, to) => rows.reduce((t, x) => { const d = new Date(x.created_at); return d >= from && d < to ? t + num(x.profit) : t; }, 0);
  if (span === 'week') {
    for (let i = 6; i >= 0; i--) {
      const d = dayStart(now, i);
      bars.push([d.toLocaleDateString('ar-EG', { weekday: 'short' }), d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' }), gain(d, dayStart(now, i - 1))]);
    }
  } else if (span === 'month') {
    // أسابيع الشهر: 1-7، 8-14، ...
    const y = now.getFullYear(), m = now.getMonth(), last = new Date(y, m + 1, 0).getDate();
    for (let a = 1; a <= last; a += 7) {
      const b = Math.min(a + 6, last);
      bars.push([a === b ? `${a}` : `${a}-${b}`, a === b ? `يوم ${a} في الشهر` : `من يوم ${a} لـ ${b} في الشهر`, gain(new Date(y, m, a), new Date(y, m, b + 1))]);
    }
  } else if (span === 'all') {
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      bars.push([d.toLocaleDateString('ar-EG', { month: 'short' }), d.toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' }), gain(d, new Date(d.getFullYear(), d.getMonth() + 1, 1))]);
    }
  }
  return bars;
}

const moneyBox = (cls, name, value, note = '', unit = 'جنيه') =>
  `<div class="mbox ${cls}"><small>${name}</small><b><span data-count="${value}">${pounds(value)}</span>${unit ? `<i>${unit}</i>` : ''}</b>${note ? `<em>${note}</em>` : ''}</div>`;

function moneyRow(x) {
  const gain = num(x.profit), part = (x.repair_types || []).join('، ') || x.part_type;
  return `<li class="mrow"><div><b><bdi>${esc(x.model)}</bdi></b><small>${part ? `${esc(part)} · ` : ''}${new Date(x.created_at).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' })}${x.delivered_at ? '' : ' · لسه ماتسلمش'}</small></div>
    <dl><div><dt>اشتريت بـ</dt><dd>${pounds(num(x.part_cost))}</dd></div><div><dt>بعت بـ</dt><dd>${pounds(num(x.price))}</dd></div><div class="${gain < 0 ? 'loss' : 'gain'}"><dt>${gain < 0 ? 'خسارة' : 'الربح'}</dt><dd>${pounds(Math.abs(gain))}</dd></div></dl></li>`;
}

function renderMoney(moving = true) {
  const from = moneyFrom(moneySpan), rows = moneyRows.filter(x => new Date(x.created_at) >= from), s = moneySum(rows), bars = moneyBars(rows, moneySpan);
  $('moneySpans').innerHTML = Object.entries(moneySpans).map(([k, name]) => `<button type="button" data-span="${k}" aria-pressed="${k === moneySpan}">${name}</button>`).join('');
  const top = Math.max(1, ...bars.map(b => Math.abs(b[2]))), best = bars.reduce((a, b) => b[2] > a[2] ? b : a, bars[0] || ['', '', 0]);
  const share = s.sold > 0 ? Math.round(s.gain / s.sold * 100) : null;
  $('moneyBoard').innerHTML = `
    ${moneyBox(`big ${s.gain < 0 ? 'minus' : ''}`, s.gain < 0 ? 'صافي الخسارة' : 'صافي الربح', s.gain, s.count ? `من ${priceText(s.count)} ${s.count > 2 && s.count < 11 ? 'أجهزة' : 'جهاز'}${share !== null ? `، يعني ${share}% من البيع` : ''}` : 'مفيش أجهزة في المدة دي')}
    ${moneyBox('buy', 'اشتريت قطع بـ', s.bought)}
    ${moneyBox('sell', 'بعت بـ', s.sold)}
    ${moneyBox('', 'متوسط الربح للجهاز', s.count ? s.gain / s.count : 0)}
    ${moneyBox('wait', 'لسه ماتسلمش', s.left, s.leftCount ? `${priceText(s.leftCount)} ${s.leftCount > 2 && s.leftCount < 11 ? 'أجهزة' : 'جهاز'} بالسعر ده` : 'كله اتسلم')}
    ${bars.length ? `<div class="mbox chart"><small>الربح ${moneySpan === 'week' ? 'كل يوم' : moneySpan === 'month' ? 'كل أسبوع' : 'كل شهر، آخر 6 شهور'}</small>
      <p id="moneyPick" role="status">${best[2] > 0 ? `الأعلى: ${best[1]}، ${pounds(best[2])} جنيه` : 'مفيش ربح في المدة دي'}</p>
      <div class="mbars">${bars.map(([short, long, v]) => `<button type="button" data-bar="${esc(long)}" data-value="${v}" aria-label="${esc(long)}: ${pounds(v)} جنيه"><span><i class="${v < 0 ? 'loss' : v ? '' : 'none'}" style="height:${v ? Math.max(6, Math.abs(v) / top * 100) : 3}%"></i></span>${short}</button>`).join('')}</div></div>` : ''}`;
  $('moneyPrint').innerHTML = `${icon('printer')}اطبع أرباح: ${moneySpans[moneySpan]}`;
  $('moneyPrint').disabled = !rows.length;
  $('moneySaid').textContent = '';
  $('moneyNote').textContent = s.noPrice ? `${priceText(s.noPrice)} ${s.noPrice > 2 && s.noPrice < 11 ? 'أجهزة' : 'جهاز'} من غير سعر بيع، فالربح ممكن يكون ناقص. عدّل السعر من «الأجهزة».` : '';
  const shown = rows.slice(0, MONEY_PAGE + moneyMore);
  $('moneyList').innerHTML = shown.length ? `<ul class="card mrows">${shown.map(moneyRow).join('')}</ul>${rows.length > shown.length ? '<button type="button" class="btn soft" id="moneyNext">باقي الأجهزة</button>' : ''}` : `<div class="card empty">${icon('coins')}<p>مفيش أجهزة في المدة دي</p></div>`;
  if (moving) playMoney();
}

// المربعات بتدخل ورا بعض، والأرقام بتعدّ لحد رقمها، والأعمدة بتطلع من تحت (GSAP)
function playMoney() {
  if (moneyLine) moneyLine.progress(1).kill();
  if (calm()) return;
  moneyLine = gsap.timeline({ defaults: { ease: 'power3.out' } });
  const boxes = $('moneyBoard').querySelectorAll('.mbox'), bars = $('moneyBoard').querySelectorAll('.mbars i');
  moneyLine.from(boxes, { y: 34, scale: .9, opacity: 0, duration: .55, ease: 'back.out(1.5)', stagger: .07, clearProps: 'transform,opacity' }, 0);
  $('moneyBoard').querySelectorAll('[data-count]').forEach((el, i) => {
    const end = Number(el.dataset.count), at = { v: 0 };
    if (!end) return;
    moneyLine.to(at, { v: end, duration: .9, ease: 'power2.out', onUpdate: () => { el.textContent = pounds(Math.round(at.v)); }, onComplete: () => { el.textContent = pounds(end); } }, .12 + i * .07);
  });
  if (bars.length) moneyLine.from(bars, { scaleY: 0, transformOrigin: '50% 100%', duration: .6, stagger: .05, clearProps: 'transform' }, .45);
  const rows = [...$('moneyList').querySelectorAll('.mrow')].slice(0, 6);
  if (rows.length) moneyLine.from(rows, { x: 24, opacity: 0, duration: .4, stagger: .05, clearProps: 'transform,opacity' }, .5);
}

// بقعة نور بتمشي ورا الصباع أو الماوس، والمربع بيميل سنة ناحيتها
function glowMoney(e) {
  const box = e.target.closest('.mbox');
  $('moneyBoard').querySelectorAll('.mbox.lit').forEach(b => { if (b !== box) unlit(b); });
  if (!box) return;
  const r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  box.classList.add('lit');
  box.style.setProperty('--x', `${x * 100}%`);
  box.style.setProperty('--y', `${y * 100}%`);
  if (!calm() && !box.classList.contains('chart') && !(moneyLine && moneyLine.isActive())) gsap.to(box, { rotationY: (x - .5) * 10, rotationX: (.5 - y) * 10, transformPerspective: 700, duration: .3, overwrite: true });
}
function unlit(box) {
  box.classList.remove('lit');
  if (!calm() && !(moneyLine && moneyLine.isActive())) gsap.to(box, { rotationY: 0, rotationX: 0, duration: .4, overwrite: true, clearProps: 'transform' });
}

// ---------- طباعة المدة المختارة: المجموع فوق، وتحته كل جهاز، على قد ما يحتاج ورق ----------
async function moneySheets(span, now = new Date()) {
  const from = moneyFrom(span), rows = moneyRows.filter(x => new Date(x.created_at) >= from), s = moneySum(rows);
  const first = span === 'all' ? new Date(rows[rows.length - 1].created_at) : from;
  const day = d => d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });
  const when = span === 'day' ? checkDay(now) : `من ${day(first)} لـ ${day(now)}`;
  const papers = [], muted = '#4b5563';
  let p, y, i = 0;
  const cols = p => [[p.right, 'right', 500], [p.right - 720, 'center', 210], [p.right - 960, 'center', 210], [p.right - 1190, 'center', 210]];
  const heads = () => {
    const at = cols(p);
    ['الجهاز', 'اشتريت بـ', 'بعت بـ', 'الربح'].forEach((t, k) => p.put(t, at[k][0], y, 34, 800, at[k][1], at[k][2]));
    p.put('التاريخ', p.edge, y, 34, 800, 'left', 150);
    p.line(y + 24, 3); y += 78;
  };
  do {
    p = await newPaper();
    papers.push(p);
    if (papers.length === 1) {
      p.put(me.shop_name || 'تقرير الأرباح', p.W / 2, 170, 74, 800, 'center', p.W - 2 * p.edge);
      p.put(`أرباح ${span === 'all' ? 'كل المدة' : moneySpans[span]}`, p.W / 2, 246, 44, 800, 'center');
      p.put(when, p.W / 2, 306, 36, 400, 'center', p.W - 2 * p.edge, muted);
      p.line(346, 5);
      y = 426;
      [['عدد الأجهزة', priceText(s.count)], ['اشتريت قطع بـ', `${pounds(s.bought)} جنيه`], ['بعت بـ', `${pounds(s.sold)} جنيه`], ['لسه ماتسلمش', s.leftCount ? `${priceText(s.leftCount)}، بـ ${pounds(s.left)} جنيه` : 'كله اتسلم']].forEach(([name, value]) => {
        p.put(name, p.right, y, 40, 400, 'right', 500, muted); p.put(value, p.edge, y, 42, 800, 'left', 800); y += 70;
      });
      p.line(y - 34, 3);
      p.put(s.gain < 0 ? 'صافي الخسارة' : 'صافي الربح', p.right, y + 44, 54, 800);
      p.put(`${pounds(Math.abs(s.gain))} جنيه`, p.edge, y + 44, 62, 800, 'left', 900, s.gain < 0 ? '#b91c1c' : '#047857');
      p.line(y + 82, 5); y += 172;
    } else y = 150;
    heads();
    for (; i < rows.length && y < p.H - 250; i++) {
      const x = rows[i], at = cols(p), gain = num(x.profit), part = (x.repair_types || []).join('، ') || x.part_type || '';
      p.put(x.model || '-', at[0][0], y, 36, 800, 'right', at[0][2]);
      if (part) p.put(part, at[0][0], y + 38, 27, 400, 'right', at[0][2], muted);
      [num(x.part_cost), num(x.price), gain].forEach((v, k) => p.put(pounds(v), at[k + 1][0], y + 14, 36, k === 2 ? 800 : 600, 'center', at[k + 1][2], k === 2 ? (gain < 0 ? '#b91c1c' : '#047857') : p.ink));
      p.put(new Date(x.created_at).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' }), p.edge, y + 14, 30, 400, 'left', 170);
      p.line(y + 62, 1, '#d1d5db'); y += 110;
    }
  } while (i < rows.length);
  papers.forEach((paper, k) => {
    paper.foot(now);
    if (papers.length > 1) paper.put(`${k + 1} من ${papers.length}`, paper.W / 2, paper.H - 110, 34, 600, 'center');
  });
  return papers.map(paper => paper.canvas);
}
async function printMoney() {
  await printPaper(await moneySheets(moneySpan), `أرباح ${moneySpans[moneySpan]}`, `arbah-${moneySpan}`, 'moneySaid');
}

// ---------- كارت الأرباح في «الأجهزة»: إجمالي الربح، وخط آخر 7 أيام، وربح الشهر ----------
let cardShown = null, cardIdle = null;
function showProfit(rows) {
  const total = moneySum(rows).gain, from = moneyFrom('month'), month = moneySum(rows.filter(x => new Date(x.created_at) >= from)).gain;
  const days = moneyBars(rows, 'week').map(b => b[2]), low = Math.min(0, ...days), high = Math.max(1, ...days);
  // الرسم من الشمال لليمين، والأحدث على الشمال زي الكلام العربي
  const pts = days.map((v, i) => [120 - i * 20, 31 - (v - low) / (high - low) * 27]);
  const curve = pts.map(([x, y], i) => i ? `C${pts[i - 1][0] - 10} ${pts[i - 1][1]} ${x + 10} ${y} ${x} ${y}` : `M${x} ${y}`).join('');
  $('profitLine').innerHTML = `<path class="pc-area" d="${curve}L0 34L120 34Z"/><path class="pc-line" d="${curve}" pathLength="1"/>`;
  $('profitMonth').textContent = `الشهر ده ${pounds(month)}`;
  $('profitCard').classList.toggle('minus', total < 0);
  $('profitCard').classList.toggle('long', pounds(total).length > 8);
  $('profitCard').setAttribute('aria-label', `الأرباح: ${pounds(total)} جنيه. الشهر ده ${pounds(month)} جنيه. دوس للتفاصيل`);
  $('statProfit').textContent = pounds(total);
  if (total !== cardShown) playCard(cardShown || 0, total);
  cardShown = total;
}
function playCard(from, total) {
  if (cardIdle) { cardIdle.progress(1).kill(); cardIdle = null; }
  if (calm()) return;
  const card = $('profitCard'), at = { v: from }, line = card.querySelector('.pc-line');
  cardIdle = gsap.timeline()
    .from(card, { x: -46, scale: .92, opacity: 0, duration: .7, ease: 'back.out(1.6)', clearProps: 'transform,opacity' }, 0)
    .to(at, { v: total, duration: 1.1, ease: 'power2.out', onUpdate: () => { $('statProfit').textContent = pounds(Math.round(at.v)); }, onComplete: () => { $('statProfit').textContent = pounds(total); } }, .1)
    .fromTo(line, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.out', clearProps: 'strokeDasharray,strokeDashoffset' }, .25)
    .from(card.querySelector('.pc-area'), { opacity: 0, duration: .6 }, .8);
}
// النور اللي بيلف على الحافة، واللمعة اللي بتعدّي كل شوية. بيقفوا لما الخانة تتقفل
let cardGlow = null;
function glowCard(on) {
  if (cardGlow) { cardGlow.kill(); cardGlow = null; }
  if (!on || calm()) return;
  const card = $('profitCard');
  cardGlow = gsap.timeline({ repeat: -1 })
    .fromTo(card, { '--turn': '0deg' }, { '--turn': '360deg', duration: 6, ease: 'none' }, 0)
    .fromTo(card.querySelector('.pc-shine'), { xPercent: 160 }, { xPercent: -260, duration: 1.4, ease: 'power2.inOut' }, 2.2);
}
$('profitCard').addEventListener('pointermove', e => {
  const r = e.currentTarget.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  e.currentTarget.style.setProperty('--x', `${x * 100}%`);
  e.currentTarget.style.setProperty('--y', `${y * 100}%`);
  if (e.pointerType === 'mouse' && !calm() && !(cardIdle && cardIdle.isActive())) gsap.to(e.currentTarget, { rotationY: (x - .5) * 12, rotationX: (.5 - y) * 12, transformPerspective: 600, duration: .3, overwrite: 'auto' });
});
$('profitCard').addEventListener('pointerleave', e => {
  if (!calm() && !(cardIdle && cardIdle.isActive())) gsap.to(e.currentTarget, { rotationY: 0, rotationX: 0, duration: .4, overwrite: 'auto' });
});

async function openMoney() {
  const { data, error } = await fetchAll('repairs');
  if (error) return msg(error.message);
  moneyRows = data;
  moneyMore = 0;
  renderMoney();
}

$('moneyPrint').addEventListener('click', e => busy(e.currentTarget, printMoney));
$('moneySpans').addEventListener('click', e => {
  const b = e.target.closest('[data-span]');
  if (!b || b.dataset.span === moneySpan) return;
  moneySpan = b.dataset.span;
  moneyMore = 0;
  renderMoney();
  $('moneySpans').querySelector(`[data-span=${moneySpan}]`).focus({ preventScroll: true });
});
$('moneyBoard').addEventListener('pointermove', glowMoney);
$('moneyBoard').addEventListener('pointerdown', glowMoney);
['pointerleave', 'pointercancel', 'pointerup'].forEach(type => $('moneyBoard').addEventListener(type, e => {
  if (type === 'pointerup' && e.pointerType === 'mouse') return;
  $('moneyBoard').querySelectorAll('.mbox.lit').forEach(unlit);
}));
$('moneyBoard').addEventListener('click', e => {
  const bar = e.target.closest('[data-bar]');
  if (!bar) return;
  $('moneyBoard').querySelectorAll('[data-bar]').forEach(b => b.classList.toggle('on', b === bar));
  $('moneyPick').textContent = `${bar.dataset.bar}: ${pounds(Number(bar.dataset.value))} جنيه`;
});
$('moneyList').addEventListener('click', e => {
  if (e.target.id !== 'moneyNext') return;
  moneyMore += MONEY_PAGE;
  renderMoney(false);
});
