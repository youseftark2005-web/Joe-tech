// تشغيل التطبيق وربط الأزرار
const tabs = { tabNew: freshReceived, tabPanic: null, tabList: loadRepairs, tabMoney: openMoney, tabCheck: openChecks, tabStore: openStore, tabJoe: openJoe, tabSubs: openSubs, tabProf: () => loadProfile() };

function show(id) {
  msg();
  editingId = returningId = null;
  bench.go(id);
  document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === (id === 'tabMoney' ? 'tabList' : id)));
  window.scrollTo(0, 0);
  Object.keys(tabs).forEach(t => $(t).classList.toggle('hidden', t !== id));
  glowCard(id === 'tabList');
  if (id === 'tabList') cardShown = null; // الكارت يعدّ من الأول كل ما يفتح الخانة
  if (tabs[id]) tabs[id]();
}

$('family').innerHTML = Object.keys(families).map(k => `<option>${k}</option>`).join('');
$('devices').innerHTML = Object.keys(families).map(k =>
  `<button type="button" class="device" data-family="${k}"><img src="${familyPhoto(k)}" alt="" draggable="false"><span>${k}</span></button>`).join('');
$('inspect').innerHTML = `<div class="chips insp-state">${[POWER_OFF, NOT_CHECKED].map(n =>
  `<label class="chip"><input type="checkbox" data-n="${n}" value="نعم"><span>${n}</span></label>`).join('')}</div><div id="inspList"></div>`;
document.querySelectorAll('[data-icon]').forEach(b => b.insertAdjacentHTML('afterbegin', icon(b.dataset.icon)));
$('joeTab').insertAdjacentHTML('afterbegin', intro.face());
$('brandIcon').innerHTML = appLogo('var(--page)', 'var(--on)', 'var(--sky)');
$('hero').innerHTML = appLogo('var(--on)', 'var(--page)', 'var(--sky)');
showLogoPreview('');
intakePicker = photoPicker('intakePhotos', 'ضيف صورة');
// «لم يتم فحص الجهاز» بتخفي المكونات (في style.css) وبتمسح اللي متعلّم عليه فيها
$('inspect').addEventListener('change', e => {
  if (e.target.dataset.n === NOT_CHECKED && e.target.checked) $('inspect').querySelectorAll('.insp input').forEach(i => { i.checked = false; });
});
// ضغطة تانية على نفس الاختيار بتلغيه
let checkedBefore = null;
const inspRadio = e => e.target.closest('.seg label')?.querySelector('input') || null;
['inspect', 'checkParts'].forEach(root => {
// Enter في الملحوظة بيقفل الكيبورد، ومابيحفظش الكشف
$(root).addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.closest('.weak-note')) { e.preventDefault(); e.target.blur(); }
});
$(root).addEventListener('pointerdown', e => {
  const radio = inspRadio(e);
  checkedBefore = radio && radio.checked ? radio : null;
});
$(root).addEventListener('click', e => {
  if (e.target.matches('input') && e.target === checkedBefore) {
    e.target.checked = false;
    checkedBefore = null;
  }
});
});
$('colors').addEventListener('click', e => {
  const swatch = e.target.closest('.swatch');
  if (swatch) pickColor(swatch.dataset.color);
  if (e.target.closest('.swatch')) theme(phoneColor[2]);
});
initSpin();
setFamily();
calc();

$('authForm').addEventListener('submit', e => {
  e.preventDefault();
  busy($('authGo'), newAccount ? signUp : signIn);
});
$('signUpBtn').addEventListener('click', () => setAuthMode(!newAccount));
$('signOutBtn').addEventListener('click', signOut);
$('lockOut').addEventListener('click', signOut);
$('lockBack').addEventListener('click', closeLock);
document.querySelectorAll('[data-del-open]').forEach(b => b.addEventListener('click', openDelete));
$('delBack').addEventListener('click', closeDelete);
$('delWord').addEventListener('input', () => { $('delGo').disabled = $('delWord').value.trim() !== 'مسح'; });
$('delForm').addEventListener('submit', e => { e.preventDefault(); if (!$('delGo').disabled) busy($('delGo'), deleteAccount); });
if (inClaude) document.querySelectorAll('.privacy').forEach(a => a.classList.add('hidden')); // المعاينة صفحة واحدة
// زرار الرجوع في أندرويد
window.androidBack = () => {
  if ($('paperView').open) { $('paperView').close(); return true; }
  if (!$('delBox').classList.contains('hidden')) { closeDelete(); return true; }
  if ($('app').classList.contains('hidden') || !$('tabNew').classList.contains('hidden')) return false;
  show($('tabMoney').classList.contains('hidden') ? 'tabNew' : 'tabList');
  return true;
};
$('renewBtn').addEventListener('click', showLock);
$('daysBtn').addEventListener('click', () => show('tabSubs'));
document.addEventListener('visibilitychange', () => { if (!document.hidden && user && mySub) showDaysLeft(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) freshReceived(); });
freshReceived();
$('subPlans').addEventListener('click', e => {
  const edit = e.target.closest('[data-edit-plan]');
  if (edit) return editPlan(edit.dataset.editPlan);
  const b = e.target.closest('[data-plan]');
  if (!b) return;
  wantPlan = +b.dataset.plan;
  scrollTo(0, 0);
  showLock();
});
$('subNote').addEventListener('click', showLock);
$('payCopy').addEventListener('click', copyPay);
$('payOpen').addEventListener('click', () => { if (!$('payOpen').href) copyPay(); });
$('payOpen').addEventListener('keydown', e => { if (e.key === 'Enter' && !$('payOpen').href) copyPay(); });
$('payForm').addEventListener('submit', e => { e.preventDefault(); busy($('paySend'), sendPay); });
$('payPlans').addEventListener('change', () => { payText(); $('payTo').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
$('payChange').addEventListener('click', () => { payPicked(false); payText(); });
$('subsList').addEventListener('change', e => {
  const pick = e.target.closest('[data-sub-months]');
  if (!pick) return;
  const box = pick.closest('[data-sub]');
  subPick[box.dataset.sub] = +pick.value;
  box.querySelector('[data-sub-do=renew]').textContent = renewText(allSubs.find(x => x.user_id === box.dataset.sub), +pick.value);
});
$('subsList').addEventListener('click', e => {
  const b = e.target.closest('[data-sub-do]');
  if (b) busy(b, () => changeSub(b.closest('[data-sub]').dataset.sub, b.dataset.subDo));
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && user && mySub && daysLeft(mySub) <= 0 && !$('app').classList.contains('hidden')) checkSub();
});
$('forgotBtn').addEventListener('click', e => busy(e.target, forgotPassword));
$('resetForm').addEventListener('submit', e => {
  e.preventDefault();
  busy(e.target.querySelector('button'), saveNewPassword);
});
document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => show(b.dataset.tab)));
$('family').addEventListener('change', setFamily);
$('price').addEventListener('input', calc);
$('partCost').addEventListener('input', calc);
$('saveRepairBtn').addEventListener('click', e => busy(e.target, saveRepair));
$('saveProfileBtn').addEventListener('click', e => busy(e.target, saveProfile));
$('devices').addEventListener('click', e => {
  const tile = e.target.closest('.device');
  if (!tile) return;
  $('family').value = tile.dataset.family;
  setFamily();
});
$('scanFile').addEventListener('change', e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (file) scanPhoto(file);
});
$('checkScan').addEventListener('change', e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (file) scanPhoto(file, 'checkSerial');
});
$('checkSerial').addEventListener('input', () => scanSay('', '', 'checkScanMsg'));
$('panicModel').innerHTML = '<option value="">اعرفه من الصورة</option>' + [...iphones].reverse().map(m => `<option>${m}</option>`).join('');
$('panicFiles').addEventListener('change', e => {
  const files = [...e.target.files];
  e.target.value = '';
  if (files.length) busy($('panicBtn'), async () => {
    showShots(files);
    try { if (!await aiReadShots(files)) await readShots(files); } finally { shotsDone(); }
  });
});
$('panicBtn').addEventListener('click', () => showPanic());
$('shotStop').addEventListener('click', () => { if (aiStop) aiStop.abort(); panicSay(''); });
$('aiForm').addEventListener('submit', e => {
  e.preventDefault();
  busy($('aiSend'), aiAsk);
});
$('panicModel').addEventListener('change', () => { if ($('panicText').value.trim()) showPanic(); });
$('storeModel').addEventListener('change', () => { storeSay('priceMsg', '', ''); loadPrices(); });
$('storeView').addEventListener('click', () => { storeEditing = !storeEditing; renderStore(); });
$('storeParts').addEventListener('click', e => {
  const tile = e.target.closest('[data-part]');
  if (!tile) return;
  storePart = tile.dataset.part;
  $('storeParts').querySelectorAll('.store-part').forEach(b => b.setAttribute('aria-pressed', b === tile));
  renderDeal();
  $('storeDeal').scrollIntoView({ behavior: 'smooth', block: 'start' });
});
$('storeDeal').addEventListener('submit', e => { e.preventDefault(); busy($('orderSend'), sendOrder); });
$('storeDeal').addEventListener('click', e => {
  const button = e.target.closest('#orderUrgent');
  if (!button) return;
  orderUrgent = !orderUrgent;
  button.setAttribute('aria-pressed', orderUrgent);
  button.textContent = orderUrgent ? 'مستعجل ✓' : 'مستعجل';
});
$('tabStore').addEventListener('click', e => {
  const page = e.target.closest('[data-store-page]'), show = e.target.closest('[data-mine]');
  if (show) { mineShow = show.dataset.mine; renderWaiting(); }
  if (!page) return;
  storePage = page.dataset.storePage;
  if (storePage === 'mine') { mineShow = 'all'; storePart = ''; loadOrders(); }
  renderStore();
  scrollTo({ top: 0 });
});
$('orderInbox').addEventListener('click', e => {
  const b = e.target.closest('[data-step]');
  if (b) busy(b, () => stepOrder(b.closest('form').dataset.order, b.dataset.step));
});
$('orderInbox').addEventListener('submit', e => {
  e.preventDefault();
  busy(e.target.querySelector('[type=submit]'), () => replyOrder(e.target));
});
$('priceForm').addEventListener('submit', e => { e.preventDefault(); busy($('priceSave'), savePrices); });
$('storeForm').addEventListener('submit', e => { e.preventDefault(); busy($('storeSave'), saveStore); });
$('addPart').addEventListener('click', addPart);
$('newPart').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addPart(); } });
$('checkForm').addEventListener('submit', e => {
  e.preventDefault();
  busy($('checkSave'), saveCheck);
});
$('checkCancel').addEventListener('click', () => checkReset());
$('checkAll').addEventListener('click', () => { $('checkParts').querySelectorAll('.good input').forEach(i => { if (!i.closest('.insp').querySelector('.none input:checked, .skip input:checked, .weak input:checked')) i.checked = true; }); checkProgress(); });
$('checkModel').addEventListener('change', checkDevice);
$('checkShop').addEventListener('input', () => { if ($('checkShop').value.trim()) shopFine(); });
// اسم المكان الأول: الكلمة الحمرا بدل رسالة المتصفح
$('checkForm').addEventListener('invalid', e => {
  if ($('checkShop').value.trim()) return;
  e.preventDefault();
  shopMissing();
}, true);
$('checkParts').addEventListener('change', checkProgress);
$('checkList').addEventListener('click', e => {
  const del = e.target.closest('[data-check-del]'), edit = e.target.closest('[data-check-edit]');
  const print = e.target.closest('[data-check-print]');
  const hand = e.target.closest('[data-hand]');
  if (print) busy(print, () => printCheck(print.dataset.checkPrint));
  if (hand) busy(hand, async () => { await setDelivered('device_checks', allChecks.find(x => String(x.id) === hand.dataset.hand)); await loadChecks(); });
  if (del) busy(del, () => delCheck(del.dataset.checkDel));
  if (edit) {
    checkReset(allChecks.find(x => String(x.id) === edit.dataset.checkEdit));
    $('checkForm').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
});
$('imei').addEventListener('input', () => scanSay(''));
$('model').addEventListener('change', () => { renderInspect(); renderColors(); theme(phoneColor && phoneColor[2]); });
$('search').addEventListener('input', renderRepairs);
$('boxes').addEventListener('click', e => {
  const box = e.target.closest('[data-box]');
  if (!box) return;
  boxNow = box.dataset.box;
  $('search').value = $('listSaid').textContent = '';
  renderRepairs();
  $('boxes').querySelector(`[data-box="${boxNow}"]`).focus();
});
$('listSaid').addEventListener('click', e => { const undo = e.target.closest('[data-undo-move]'); if (undo) busy(undo, undoLastMove); });
$('list').addEventListener('click', e => {
  const button = e.target.closest('[data-delete]');
  if (button) busy(button, () => delRepair(button.dataset.delete));
  const print = e.target.closest('[data-print]');
  if (print) busy(print, () => printRepair(print.dataset.id, print.dataset.print));
  const move = e.target.closest('[data-move]');
  if (move) busy(move, () => moveRepair(move.dataset.id, move.dataset.move));
  const reveal = e.target.closest('[data-code]');
  if (reveal) {
    const hidden = reveal.textContent === 'إظهار';
    reveal.previousElementSibling.textContent = hidden ? allRepairs.find(x => String(x.id) === reveal.dataset.code).passcode : '••••••';
    reveal.textContent = hidden ? 'إخفاء' : 'إظهار';
  }
  const edit = e.target.closest('[data-edit-btn]');
  if (edit) { editingId = edit.dataset.editBtn; returningId = null; renderRepairs(); }
  const back = e.target.closest('[data-return]');
  if (back) {
    returningId = back.dataset.return; editingId = null; renderRepairs();
    const form = $('list').querySelector('[data-return-form]');
    form.scrollIntoView({ block: 'start' }); form.elements.fault.focus({ preventScroll: true });
  }
  if (e.target.closest('[data-cancel]')) { editingId = returningId = null; renderRepairs(); }
});
$('list').addEventListener('submit', e => {
  e.preventDefault();
  busy(e.target.querySelector('[type=submit]'), () => e.target.dataset.returnForm ? saveReturn(e.target) : saveEdit(e.target));
});
$('list').addEventListener('change', e => {
  const input = e.target.closest('[data-deliver]');
  if (input) busy(input, () => addDeliveryPhotos(input.dataset.deliver, [...input.files]));
});
$('logoFile').addEventListener('change', e => {
  if (e.target.files[0]) busy(e.target, () => pickLogo(e.target.files[0]));
});

// نفس حدود السيرفر
Object.entries({ custName: 120, custPhone: 30, imei: 40, passcode: 100, details: 1500, diagnosis: 4000, notes: 4000, checkCustName: 120, checkCustPhone: 30, checkSerial: 40, checkNotes: 4000 })
  .forEach(([id, max]) => { $(id).maxLength = max; });

sb.auth.onAuthStateChange(event => {
  if (event === 'PASSWORD_RECOVERY') showReset();
  if (event === 'SIGNED_OUT' && user) location.reload(); // خرج من نافذة تانية أو الدخول انتهى
});
sb.auth.getSession().then(({ data }) => {
  if (!data.session) {
    if (recovering || linkFailed) msg('الرابط انتهى أو مش صالح، اطلب رابط جديد');
    recovering = false;
    showLogin();
    return;
  }
  if (recovering) showReset();
  else start();
});

// روابط الصور بتنتهي بعد ساعة، فبنحدّثها لما ترجع للصفحة
let shownAt = Date.now();
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !user || Date.now() - shownAt < 50 * 60 * 1000 || editingId !== null || returningId !== null) return;
  shownAt = Date.now();
  if (!$('tabList').classList.contains('hidden')) loadRepairs();
});
