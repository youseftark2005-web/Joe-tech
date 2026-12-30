// ---------- الأرباح ----------
// كل الأرقام من أجهزة الفني نفسه (جدول repairs): تكلفة القطعة، وسعر البيع، والربح
const moneySpans = { day: 'النهاردة', week: 'آخر 7 أيام', month: 'الشهر ده', all: 'الكل' };
let moneySpan = 'month', moneyRows = [], moneyMore = 0, moneyLine = null;
const MONEY_PAGE = 20;
const num = v => Number(v) || 0;
const pounds = v => `${v < 0 ? '−' : ''}${priceText(Math.abs(Math.round(v * 100) / 100))}`;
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

async function openMoney() {
  const { data, error } = await fetchAll('repairs');
  if (error) return msg(error.message);
  moneyRows = data;
  moneyMore = 0;
  renderMoney();
}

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
