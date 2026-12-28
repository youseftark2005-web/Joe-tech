// [id الخانة, اسم العمود في الداتابيز, اسم الرابط اللي بيظهر فوق]
const profileFields = [
  ['pShop', 'shop_name'],
  ['pLogo', 'logo_url'],
  ['pWa', 'whatsapp_url', 'واتساب'],
  ['pFb', 'facebook_url', 'فيسبوك'],
  ['pIg', 'instagram_url', 'إنستجرام'],
  ['pTt', 'tiktok_url', 'تيك توك'],
  ['pYt', 'youtube_url', 'يوتيوب'],
  ['pSn', 'snapchat_url', 'سناب'],
  ['pTw', 'twitter_url', 'تويتر'],
  ['pLi', 'linkedin_url', 'لينكدإن']
];

// مانحفظش قبل ما البيانات القديمة تتحمّل، علشان مانمسحهاش
let profileLoaded = false;

// headerOnly = حدّث اللوجو والروابط بس
async function loadProfile(headerOnly) {
  const { data, error } = await sb.from('profiles').select('*').eq('user_id', user.id).maybeSingle();
  if (error) return msg(error.message);
  const p = data || {};

  // بنملا الخانات دايماً عشان الحفظ مايمسحش بيانات قديمة
  if (!headerOnly || data) {
    profileFields.forEach(([id, column]) => { $(id).value = p[column] || ''; });
  }
  profileLoaded = true;

  const logo = safeUrl(p.logo_url);
  if (logo) $('logo').src = logo;
  $('logo').classList.toggle('hidden', !logo);
  $('brandIcon').classList.toggle('hidden', !!logo);
  $('shopTitle').textContent = p.shop_name || 'JOE Tech';
  $('checkShop').textContent = p.shop_name || 'JOE Tech';
  showLogoPreview($('pLogo').value);

  $('links').innerHTML = profileFields
    .filter(([, column, label]) => label && safeUrl(p[column]))
    .map(([, column, label]) => `<a href="${esc(safeUrl(p[column]))}" target="_blank" rel="noopener">${label}</a>`)
    .join('');
}

function showLogoPreview(value) {
  const url = safeUrl(value);
  $('logoPreview').innerHTML = url ? `<img src="${esc(url)}" alt="">` : icon('camera');
}

// اللوجو بيتصغر وبيتحفظ مع بيانات المحل
async function pickLogo(file) {
  const canvas = await resizeImage(file, 256);
  $('pLogo').value = canvas.toDataURL('image/png');
  showLogoPreview($('pLogo').value);
}

async function saveProfile() {
  msg();
  if (!profileLoaded) return msg('بيانات المحل لسه ماتحمّلتش، افتح «حسابي» تاني');
  const row = { user_id: user.id };
  profileFields.forEach(([id, column]) => { row[column] = $(id).value.trim(); });
  const { error } = await sb.from('profiles').upsert(row);
  if (error) return msg(error.message);
  await loadProfile(true);
  alert('اتحفظ');
}
