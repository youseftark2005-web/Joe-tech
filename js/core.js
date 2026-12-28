// لازم نقرا الرابط قبل ما Supabase يمسحه
let recovering = location.hash.includes('type=recovery');
const linkFailed = location.hash.includes('error_code=');
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = id => document.getElementById(id);
let user = null;

function msg(text) {
  $('msg').textContent = text || '';
  if (text) window.scrollTo(0, 0);
}

// يمنع إن أي نص المستخدم كتبه يتنفّذ كـ HTML
function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

// يقبل روابط http/https بس، ولو الرابط من غير https بيضيفها
function safeUrl(value) {
  let url = (value || '').trim();
  if (!url) return '';
  if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) url = 'https://' + url;
  return /^(https?:\/\/|data:image\/(png|jpeg|webp);base64,)/i.test(url) ? url : '';
}

// يقفل الزرار وقت الحفظ عشان مايتسجلش مرتين
async function busy(button, task) {
  button.disabled = true;
  try {
    await task();
  } catch (e) {
    msg(e.message);
  } finally {
    button.disabled = false;
  }
}

// Supabase بيرجّع 1000 صف بس في المرة، فبنجيبهم على دفعات
async function fetchAll(table) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from(table).select('*')
      .order('created_at', { ascending: false }).order('id', { ascending: false }).range(from, from + 999);
    if (error) return { error };
    rows.push(...data);
    if (data.length < 1000) return { data: rows };
  }
}
