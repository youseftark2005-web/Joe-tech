// تصغير الصور ورفعها على Supabase Storage (باكيت خاص اسمه photos)
const MAX_PHOTOS = 4;

function resizeImage(file, maxSide, type) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('الملف ده مش صورة مدعومة')); };
    img.src = url;
  });
}

async function uploadPhotos(files) {
  const paths = [];
  try {
    for (const file of files) {
      const canvas = await resizeImage(file, 1280);
      const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.8));
      const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`;
      const { error } = await sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg' });
      if (error) throw error;
      paths.push(path);
    }
  } catch (e) {
    await removePhotos(paths);
    throw e;
  }
  return paths;
}

async function removePhotos(paths) {
  if (paths.length) await sb.storage.from('photos').remove(paths);
}

// بيرجع { المسار: رابط مؤقت لمدة ساعة }
async function photoUrls(paths) {
  if (!paths.length) return {};
  const all = {};
  for (let i = 0; i < paths.length; i += 500) {
    const { data, error } = await sb.storage.from('photos').createSignedUrls(paths.slice(i, i + 500), 3600);
    if (error) { msg(error.message); break; }
    data.forEach(d => { all[d.path] = d.signedUrl; });
  }
  return all;
}

// خانة اختيار صور مع معاينة
function photoPicker(rootId, label) {
  const root = $(rootId);
  let files = [];
  root.innerHTML = `<div class="thumbs"></div>`;
  const box = root.firstChild;

  function render() {
    box.querySelectorAll('img').forEach(i => URL.revokeObjectURL(i.src));
    box.innerHTML = '';
    files.forEach((file, index) => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'thumb';
      tile.setAttribute('aria-label', 'مسح الصورة');
      tile.innerHTML = '<img alt=""><span>×</span>';
      tile.firstChild.src = URL.createObjectURL(file);
      tile.onclick = () => { files.splice(index, 1); render(); };
      box.appendChild(tile);
    });
    if (files.length >= MAX_PHOTOS) return;
    const add = document.createElement('label');
    add.className = 'thumb add';
    add.innerHTML = `${icon('camera')}<small>${label}</small><input type="file" accept="image/*" multiple>`;
    add.querySelector('input').onchange = e => {
      files = files.concat([...e.target.files]).slice(0, MAX_PHOTOS);
      render();
    };
    box.appendChild(add);
  }

  render();
  return { files: () => files, clear: () => { files = []; render(); } };
}
