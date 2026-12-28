let refPicker;
const refStatuses = ['جديد', 'قيد التنفيذ', 'تم', 'مرفوض'];

async function sendRef() {
  msg();
  if (!$('rModel').value.trim()) return msg('اكتب الموديل الأول');
  const photos = await uploadPhotos(refPicker.files());
  const { error } = await sb.from('referrals').insert({
    from_tech_name: $('rTech').value,
    family: $('rFamily').value,
    model: $('rModel').value,
    service_needed: $('rService').value,
    device_details: $('rDetails').value,
    notes: $('rNotes').value,
    photos
  });
  if (error) {
    await removePhotos(photos);
    return msg(error.message);
  }
  $('rDetails').value = '';
  $('rNotes').value = '';
  refPicker.clear();
  await loadRefs();
}

async function loadRefs() {
  // لو ملف SQL الجديد لسه ماتشغّلش، الحساب بيتعامل كحساب عادي
  const { data: specialist } = await sb.rpc('is_specialist');
  const { data, error } = await fetchAll('referrals');
  if (error) return msg(error.message);
  const urls = await photoUrls(data.flatMap(r => r.photos || []));
  $('refTitle').textContent = specialist ? 'كل الطلبات' : 'طلباتي المرسلة';
  $('refList').innerHTML = data.map(r => {
    const cover = urls[(r.photos || [])[0]];
    const options = [...new Set([...refStatuses, r.status])].map(s =>
      `<option ${s === r.status ? 'selected' : ''}>${esc(s)}</option>`).join('');
    const more = !specialist ? '' : `
      ${r.device_details ? `<p>${esc(r.device_details)}</p>` : ''}
      ${r.notes ? `<p class="muted">${esc(r.notes)}</p>` : ''}
      ${gallery(r.photos, 'صور الجهاز', urls)}
      <label>الحالة<select data-status="${esc(r.id)}">${options}</select></label>`;
    return `<article class="card repair"><header>
      <div class="avatar">${cover ? `<img src="${esc(cover)}" alt="">` : icon(familyIcons[r.family])}</div>
      <div class="grow"><b dir="auto">${esc(r.model) || esc(r.family)}</b>
        <small>${esc(r.service_needed)}${specialist ? ` · ${esc(r.from_tech_name) || '-'} · ${new Date(r.created_at).toLocaleDateString('ar-EG')}` : ''}</small></div>
      <span class="badge info">${esc(r.status)}</span>
    </header>${more}</article>`;
  }).join('') || '<div class="card empty"><p>مفيش طلبات</p></div>';
}

async function setStatus(id, status) {
  msg();
  const { error } = await sb.from('referrals').update({ status }).eq('id', id);
  await loadRefs();
  if (error) msg(error.message);
}
