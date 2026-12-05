// SonaBox — cliente PWA
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
const fmtBytes = (b) => { if (!b) return '0 MB'; const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0; while (b >= 1024 && i < 4) { b /= 1024; i++; } return `${b.toFixed(i > 1 ? 1 : 0)} ${u[i]}`; };
const LS = { get: (k, d) => { try { const v = localStorage.getItem(`sb_${k}`); return v == null ? d : JSON.parse(v); } catch { return d; } }, set: (k, v) => localStorage.setItem(`sb_${k}`, JSON.stringify(v)) };

// ---------- Iconos ----------
const P = {
  play: 'M8 5v14l11-7z', pause: 'M6 19h4V5H6v14zm8-14v14h4V5h-4z', next: 'M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z', prev: 'M6 6h2v12H6zm3.5 6l8.5 6V6z',
  shuffle: 'M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z',
  repeat: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z', repeat1: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4zm-4-2V9h-1l-2 1v1h1.5v4H13z',
  heart: 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z',
  heartO: 'M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3zm-4.4 15.55l-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z',
  home: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z', search: 'M15.5 14h-.79l-.28-.27A6.47 6.47 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
  library: 'M20 2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-2 5h-3v5.5a2.5 2.5 0 01-5 0 2.5 2.5 0 012.5-2.5c.57 0 1.08.19 1.5.51V5h4v2zM4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6z',
  lists: 'M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zM17 6v8.18c-.31-.11-.65-.18-1-.18-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3V8h3V6h-5z',
  download: 'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z', more: 'M12 8a2 2 0 100-4 2 2 0 000 4zm0 2a2 2 0 100 4 2 2 0 000-4zm0 6a2 2 0 100 4 2 2 0 000-4z',
  settings: 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 00.12-.61l-1.92-3.32a.49.49 0 00-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.48.48 0 00-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 00-.59.22L2.74 8.87a.48.48 0 00.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 00-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.48.48 0 00-.12-.61l-2.01-1.58zM12 15.6a3.6 3.6 0 110-7.2 3.6 3.6 0 010 7.2z',
  queue: 'M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zM17 6v8.18c-.31-.11-.65-.18-1-.18-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3V8h3V6h-5z',
  lyrics: 'M14 17H4v2h10v-2zm6-8H4v2h16V9zM4 15h16v-2H4v2zM4 5v2h16V5H4z', close: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
  down: 'M16.59 8.59L12 13.17 7.41 8.59 6 10l6 6 6-6z', up: 'M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6-6 6z',
  back10: 'M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z', fwd10: 'M12 5V1l5 5-5 5V7c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6h2c0 4.42-3.58 8-8 8s-8-3.58-8-8 3.58-8 8-8z',
  timer: 'M9.27 4.49c-1.63 7.54 3.75 12.41 7.66 13.8A7.94 7.94 0 0112 20c-4.41 0-8-3.59-8-8 0-3.45 2.2-6.4 5.27-7.51zM11.99 2.01C6.4 2.01 2 6.54 2 12c0 5.52 4.48 10 10 10 5.04 0 9.21-3.73 9.9-8.58A5.98 5.98 0 0117 16c-3.31 0-6-2.69-6-6 0-1.98 1.02-3.8 2.58-4.9-.17-.02-.34-.09-.59-.09z',
  speed: 'M20.38 8.57l-1.23 1.85a8 8 0 01-.22 7.58H5.07A8 8 0 0115.58 6.85l1.85-1.23A10 10 0 003.35 19a2 2 0 001.72 1h13.85a2 2 0 001.74-1 10 10 0 00-.27-10.44zm-9.79 6.84a2 2 0 002.83 0l5.66-8.49-8.49 5.66a2 2 0 000 2.83z',
  add: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z', offline: 'M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm5 16H7v-2h10v2zm-6.7-4L7 10.7l1.4-1.4 1.9 1.9 5.3-5.3L17 7.3 10.3 14z',
  delete: 'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z', edit: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
  video: 'M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z', plAdd: 'M14 10H2v2h12v-2zm0-4H2v2h12V6zm4 8v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zM2 16h8v-2H2v2z',
  playNext: 'M3 10h11v2H3zm0-4h11v2H3zm0 8h7v2H3zm13-1v8l6-4z', backArrow: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
  pin: 'M16 9V4h1a1 1 0 000-2H7a1 1 0 000 2h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1v-7H19v-2c-1.66 0-3-1.34-3-3z', eq: 'M10 20h4V4h-4v16zm-6 0h4v-8H4v8zM16 9v11h4V9h-4z',
  upload: 'M9 16h6v-6h4l-7-7-7 7h4zm-4 2h14v2H5z', image: 'M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z',
  ab: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z', share: 'M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11A2.99 2.99 0 0021 5a3 3 0 10-5.91.7L8.04 9.81A3 3 0 003 12a3 3 0 005.04 2.19l7.12 4.16c-.05.21-.08.43-.08.65A2.92 2.92 0 1018 16.08z',
  cloud: 'M19.35 10.04A7.49 7.49 0 0012 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 000 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z',
};
const ic = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;

// ---------- Estado ----------
const S = {
  lib: LS.get('lib', { tracks: [], playlists: [], playlistItems: [], settings: { quality: 'normal', autoQueue: true } }),
  byId: new Map(), onDevice: new Set(), jobs: new Map(), online: navigator.onLine, appName: 'SonaBox',
  queue: [], index: -1, shuffle: false, repeat: 'off', ab: null, sleep: null, played: [], remaining: false,
  lyrics: null, showLyrics: false, peaks: null, searchCache: LS.get('lastSearch', null),
};
const indexLib = () => { S.byId = new Map(S.lib.tracks.map((t) => [t.id, t])); };
indexLib();

async function api(path, opts = {}) {
  const o = { ...opts, headers: { ...(opts.body && !(opts.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}), ...opts.headers } };
  if (o.body && typeof o.body === 'object' && !(o.body instanceof FormData)) o.body = JSON.stringify(o.body);
  const r = await fetch(path, o);
  if (r.status === 401) { showLogin(); throw new Error('No autorizado'); }
  const j = r.headers.get('content-type')?.includes('json') ? await r.json() : null;
  if (!r.ok) throw new Error(j?.error || (j?.offline ? 'Sin conexión' : `Error ${r.status}`));
  return j;
}
async function loadLibrary() {
  try { const j = await api('/api/library'); if (j && !j.offline) { S.lib = j; LS.set('lib', j); indexLib(); } } catch {}
  render();
}
async function refreshDevice() {
  try { const c = await caches.open('sb-audio'); S.onDevice = new Set((await c.keys()).map((r) => new URL(r.url).pathname.split('/')[3])); } catch {}
}

// ---------- Toast y hojas ----------
let toastT;
function toast(msg, action) {
  const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button>${esc(action.label)}</button>` : ''}`;
  if (action) t.querySelector('button').onclick = () => { action.fn(); t.classList.remove('on'); };
  t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), action ? 5000 : 2600);
}
function openSheet(html, bind) {
  const sh = $('#sheet'); sh.innerHTML = html; sh.hidden = false; $('#sheet-backdrop').hidden = false;
  bind?.(sh); return sh;
}
function closeSheet() { $('#sheet').hidden = true; $('#sheet-backdrop').hidden = true; $('#sheet').innerHTML = ''; }
$('#sheet-backdrop').onclick = closeSheet;
function prompt2(title, value = '', { multiline = false, placeholder = '' } = {}) {
  return new Promise((res) => {
    openSheet(`<div class="sheet-h"><h3>${esc(title)}</h3></div><form class="form">${multiline ? `<textarea rows="12" placeholder="${esc(placeholder)}">${esc(value)}</textarea>` : `<input value="${esc(value)}" placeholder="${esc(placeholder)}">`}
      <div class="actions"><button type="button" class="btn" data-x>Cancelar</button><button class="btn primary">Guardar</button></div></form>`, (sh) => {
      const inp = sh.querySelector('input,textarea'); setTimeout(() => inp.focus(), 50);
      sh.querySelector('[data-x]').onclick = () => { closeSheet(); res(null); };
      sh.querySelector('form').onsubmit = (e) => { e.preventDefault(); closeSheet(); res(inp.value); };
    });
  });
}
function confirm2(msg, okLabel = 'Eliminar') {
  return new Promise((res) => openSheet(`<div class="sheet-h"><h3>${esc(msg)}</h3></div><div class="form"><div class="actions"><button class="btn" data-n>Cancelar</button><button class="btn primary" data-y>${esc(okLabel)}</button></div></div>`,
    (sh) => { sh.querySelector('[data-n]').onclick = () => { closeSheet(); res(false); }; sh.querySelector('[data-y]').onclick = () => { closeSheet(); res(true); }; }));
}

// ---------- Elementos de pista ----------
const coverOf = (it) => (it.lib || S.byId.has(it.id) ? `/api/tracks/${it.id}/cover` : it.thumb || `https://i.ytimg.com/vi/${it.id}/hqdefault.jpg`);
const isYt = (id) => /^[\w-]{11}$/.test(id);
const toItem = (t) => ({ id: t.id, title: t.title, artist: t.artist, duration: t.duration, lib: S.byId.has(t.id), thumb: t.thumb });
function trackRow(t, i, opts = {}) {
  const cur = S.queue[S.index]?.id === t.id;
  const inLib = S.byId.has(t.id);
  const unavailable = !inLib && !S.online;
  const sub = [t.artist, opts.showAlbum && t.album].filter(Boolean).join(' · ');
  return `<li class="tr ${cur ? 'playing' : ''} ${unavailable ? 'dim' : ''}" data-i="${i}" data-id="${esc(t.id)}">
    <img class="cover" loading="lazy" src="${esc(coverOf(t))}" alt="">
    <div class="meta"><div class="t1">${esc(t.title)}</div><div class="t2">${S.onDevice.has(t.id) ? ic('offline') : ''}${!inLib && opts.remote ? ic('cloud') : ''}${esc(sub)}</div></div>
    ${opts.extra ? opts.extra(t) : ''}
    <span class="dur">${t.duration ? fmt(t.duration) : ''}</span>
    <button class="iconbtn sm" data-menu aria-label="Más opciones">${ic('more')}</button></li>`;
}
function bindTrackList(root, list, opts = {}) {
  root.querySelectorAll('.tr').forEach((li) => {
    const t = list[Number(li.dataset.i)];
    li.onclick = (e) => {
      if (e.target.closest('[data-menu]')) return trackMenu(t, opts);
      if (e.target.closest('[data-dl]')) return download([t]);
      if (opts.onClick) return opts.onClick(t, Number(li.dataset.i));
      playList(list.map(toItem), Number(li.dataset.i));
    };
  });
}

function trackMenu(t, opts = {}) {
  const inLib = S.byId.has(t.id); const lt = S.byId.get(t.id);
  const items = [
    ['playNext', 'Reproducir siguiente', () => { queueInsert([toItem(t)], true); toast('Sonará a continuación'); }],
    ['queue', 'Agregar a la cola', () => { queueInsert([toItem(t)], false); toast('Agregada a la cola'); }],
  ];
  if (inLib) {
    items.push([lt.favorite ? 'heart' : 'heartO', lt.favorite ? 'Quitar de favoritos' : 'Agregar a favoritos', () => toggleFav(t.id)]);
    items.push(['plAdd', 'Agregar a playlist', () => addToPlaylistSheet([t.id])]);
    if (opts.playlistId) items.push(['close', 'Quitar de la lista', () => removeFromPlaylist(opts.playlistId, t.id)]);
    items.push(S.onDevice.has(t.id) ? ['offline', 'Quitar de este dispositivo', () => removeFromDevice([t.id])] : ['download', 'Guardar en este dispositivo', () => saveToDevice([t.id])]);
    items.push(['edit', 'Editar', () => editTrack(t.id)]);
    items.push(['image', 'Cambiar portada', () => changeCover(t.id)]);
    if (isYt(t.id)) items.push(['download', 'Volver a descargar', () => download([{ ...t, replace: true }])]);
    if (isYt(t.id)) items.push(['video', 'Ver video', () => showVideo(t)]);
    items.push(['delete', 'Eliminar del servidor', () => deleteTrack(t.id), 'danger']);
  } else {
    items.push(['download', 'Descargar', () => download([t])]);
    items.push(['heartO', 'Descargar y marcar favorito', () => download([{ ...t, favorite: true }])]);
    if (isYt(t.id)) items.push(['video', 'Ver video', () => showVideo(t)]);
  }
  openSheet(`<div class="sheet-h"><img class="cover" src="${esc(coverOf(t))}" alt=""><div class="meta" style="min-width:0;flex:1"><div class="t1">${esc(t.title)}</div><div class="t2">${esc(t.artist)}</div></div></div>
    <div class="menu">${items.map(([i, l, , c], k) => `<button data-k="${k}" class="${c || ''}">${ic(i)}<span>${esc(l)}</span></button>`).join('')}</div>`,
  (sh) => sh.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { closeSheet(); items[Number(b.dataset.k)][2](); }; }));
}

// ---------- Acciones de biblioteca ----------
async function download(list) {
  if (!S.online) return toast('Necesitas conexión para descargar');
  try {
    const j = await api('/api/downloads', { method: 'POST', body: { items: list.map((t) => ({ id: t.id, title: t.rawTitle || t.title, artist: t.artist, favorite: t.favorite, replace: t.replace })) } });
    toast(j.added.length ? `${j.added.length} en cola de descarga` : 'Ya está en tu biblioteca o en cola');
  } catch (e) { toast(e.message); }
}
async function patchTrack(id, body) {
  const t = S.byId.get(id); if (t) Object.assign(t, body); LS.set('lib', S.lib);
  try { await api(`/api/tracks/${id}`, { method: 'PATCH', body }); } catch {}
}
async function toggleFav(id) {
  const t = S.byId.get(id); if (!t) return;
  const fav = t.favorite ? 0 : 1;
  const maxOrder = Math.max(0, ...S.lib.tracks.map((x) => x.fav_order || 0));
  await patchTrack(id, { favorite: fav, fav_order: fav ? maxOrder + 1 : 0 });
  toast(fav ? 'Agregada a favoritos' : 'Quitada de favoritos'); render(); renderPlayer(); renderMini();
}
async function editTrack(id) {
  const t = S.byId.get(id);
  openSheet(`<div class="sheet-h"><h3>Editar canción</h3></div><form class="form">
    ${['title:Título', 'artist:Artista', 'album:Álbum', 'genre:Género', 'year:Año'].map((f) => { const [k, l] = f.split(':'); return `<label>${l}<input name="${k}" value="${esc(t[k] ?? '')}"></label>`; }).join('')}
    <div class="actions"><button type="button" class="btn" data-x>Cancelar</button><button class="btn primary">Guardar</button></div></form>`, (sh) => {
    sh.querySelector('[data-x]').onclick = closeSheet;
    sh.querySelector('form').onsubmit = async (e) => {
      e.preventDefault(); const fd = Object.fromEntries(new FormData(e.target));
      fd.year = fd.year ? Number(fd.year) : null; await patchTrack(id, fd); closeSheet(); toast('Guardado'); render(); renderPlayer();
    };
  });
}
function changeCover(id) {
  const inp = $('#file-input'); inp.accept = 'image/*'; inp.multiple = false;
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return; const fd = new FormData(); fd.append('cover', f);
    try { await api(`/api/tracks/${id}/cover`, { method: 'POST', body: fd }); const c = await caches.open('sb-img'); await c.delete(`/api/tracks/${id}/cover`); toast('Portada actualizada'); bust[id] = Date.now(); render(); }
    catch (e) { toast(e.message); }
    inp.value = '';
  };
  inp.click();
}
const bust = {};
async function deleteTrack(id) {
  if (!(await confirm2('¿Eliminar esta canción del servidor? El archivo se borrará.'))) return;
  await api(`/api/tracks/${id}`, { method: 'DELETE' }); await removeFromDevice([id], true);
  S.lib.tracks = S.lib.tracks.filter((t) => t.id !== id); indexLib(); LS.set('lib', S.lib); toast('Eliminada'); render();
}
async function saveToDevice(ids) {
  const c = await caches.open('sb-audio'); let n = 0;
  navigator.storage?.persist?.();
  for (const id of ids) {
    if (S.onDevice.has(id)) continue;
    try {
      const r = await fetch(`/api/tracks/${id}/audio`); if (!r.ok) throw new Error();
      await c.put(`/api/tracks/${id}/audio`, r); S.onDevice.add(id); n++;
      fetch(`/api/tracks/${id}/cover`).catch(() => {});
      if (ids.length > 1) toast(`Guardando en el dispositivo… ${n}/${ids.length}`);
    } catch { toast('No se pudo guardar una canción'); }
  }
  toast(`${n} canción(es) disponibles sin conexión`); render();
}
async function removeFromDevice(ids, silent) {
  const c = await caches.open('sb-audio');
  for (const id of ids) { await c.delete(`/api/tracks/${id}/audio`); S.onDevice.delete(id); }
  if (!silent) { toast('Quitada del dispositivo'); render(); }
}
function addToPlaylistSheet(ids) {
  const pls = S.lib.playlists;
  openSheet(`<div class="sheet-h"><h3>Agregar a playlist</h3></div><div class="menu">
    <button data-new>${ic('add')}<span>Nueva playlist</span></button>
    ${pls.map((p) => `<button data-p="${p.id}">${ic('lists')}<span>${esc(p.name)}</span></button>`).join('')}</div>`, (sh) => {
    sh.querySelector('[data-new]').onclick = async () => {
      closeSheet(); const name = await prompt2('Nombre de la playlist'); if (!name) return;
      await api('/api/playlists', { method: 'POST', body: { name, trackIds: ids } }); toast('Playlist creada'); loadLibrary();
    };
    sh.querySelectorAll('[data-p]').forEach((b) => { b.onclick = async () => {
      closeSheet(); const j = await api(`/api/playlists/${b.dataset.p}/tracks`, { method: 'POST', body: { trackIds: ids } });
      toast(j.added ? `${j.added} agregada(s)` : 'Ya estaba en esa lista'); loadLibrary();
    }; });
  });
}
async function removeFromPlaylist(pid, tid) {
  await api(`/api/playlists/${pid}/tracks/${tid}`, { method: 'DELETE' });
  const pos = S.lib.playlistItems.find((x) => x.playlist_id == pid && x.track_id === tid)?.pos ?? 0;
  S.lib.playlistItems = S.lib.playlistItems.filter((x) => !(x.playlist_id == pid && x.track_id === tid)); render();
  toast('Quitada de la lista', { label: 'Deshacer', fn: async () => { await api(`/api/playlists/${pid}/tracks`, { method: 'POST', body: { trackIds: [tid] } }); await loadLibrary(); const order = playlistTracks(pid).map((t) => t.id).filter((x) => x !== tid); order.splice(pos, 0, tid); await api(`/api/playlists/${pid}`, { method: 'PATCH', body: { order } }); loadLibrary(); } });
}
function showVideo(t) {
  openSheet(`<div class="sheet-h"><h3>${esc(t.title)}</h3><button class="iconbtn sm" data-x>${ic('close')}</button></div>
    <iframe class="video-frame" src="https://www.youtube-nocookie.com/embed/${esc(t.id)}?autoplay=1&playsinline=1" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`,
  (sh) => { audio.pause(); sh.querySelector('[data-x]').onclick = closeSheet; });
}

// ---------- Listas derivadas ----------
const tracksAll = () => S.lib.tracks;
const playlistTracks = (pid) => S.lib.playlistItems.filter((x) => x.playlist_id == pid).sort((a, b) => a.pos - b.pos).map((x) => S.byId.get(x.track_id)).filter(Boolean);
const favorites = () => tracksAll().filter((t) => t.favorite).sort((a, b) => (a.fav_order || 0) - (b.fav_order || 0));
function seeded(seed) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
function shuffled(arr, rnd = Math.random) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const SMART = {
  top: { name: 'Más escuchadas', emoji: '🔥', get: () => tracksAll().filter((t) => t.play_count > 0).sort((a, b) => b.play_count - a.play_count).slice(0, 100) },
  recent: { name: 'Añadidas recientemente', emoji: '🆕', get: () => [...tracksAll()].sort((a, b) => b.added_at - a.added_at).slice(0, 100) },
  unplayed: { name: 'Sin escuchar', emoji: '👁️', get: () => tracksAll().filter((t) => !t.play_count) },
  daily: { name: 'Mix del día', emoji: '🌟', get: () => {
    const d = new Date(); const rnd = seeded(d.getFullYear() * 1000 + d.getMonth() * 40 + d.getDate());
    const fav = shuffled(favorites(), rnd).slice(0, 12); const old = shuffled(tracksAll().filter((t) => !t.favorite && t.last_played && Date.now() - t.last_played > 14 * 864e5), rnd).slice(0, 8);
    const used = new Set([...fav, ...old].map((t) => t.id)); const rest = shuffled(tracksAll().filter((t) => !used.has(t.id)), rnd).slice(0, 30 - used.size);
    return shuffled([...fav, ...old, ...rest], rnd);
  } },
  forgotten: { name: 'Hace tiempo que no las escuchas', emoji: '🕰️', get: () => tracksAll().filter((t) => t.last_played && Date.now() - t.last_played > 30 * 864e5).sort((a, b) => a.last_played - b.last_played) },
};
const GENRE_ICONS = [[/rock|metal|punk/i, '⚡'], [/pop/i, '⭐'], [/hip.?hop|rap|trap/i, '🎤'], [/electr|dance|house|edm|techno/i, '🎛️'], [/jazz|blues/i, '🎷'], [/r&b|soul|gospel/i, '♥️'], [/latin|reggaet|salsa|cumbia|bachata|urbano/i, '🌐'], [/country|folk/i, '🌲'], [/classical|clásic/i, '🎻']];
const genreEmoji = (g) => (GENRE_ICONS.find(([r]) => r.test(g || '')) || [0, '🎵'])[1];
function groupBy(key) {
  const m = new Map();
  for (const t of tracksAll()) { const k = (t[key] || '').trim() || 'Desconocido'; if (!m.has(k)) m.set(k, []); m.get(k).push(t); }
  return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0], 'es'));
}

// ---------- Vistas ----------
const NAV = [['home', 'Inicio', 'home'], ['search', 'Buscar', 'search'], ['favorites', 'Favoritos', 'heart'], ['lists', 'Listas', 'lists'], ['library', 'Biblioteca', 'library']];
function renderNav() {
  const route = location.hash.slice(2).split(/[/?]/)[0] || 'home';
  const active = [...S.jobs.values()].filter((j) => ['queued', 'downloading', 'processing'].includes(j.status)).length;
  $('#nav').innerHTML = `<div class="brand"><img src="/icons/icon.svg" alt="">${esc(S.appName)}</div>` +
    NAV.map(([r, l, i]) => `<a href="#/${r}" class="${route === r ? 'on' : ''}">${ic(i)}<span>${l}</span>${r === 'library' && active ? `<span class="badge">${active}</span>` : ''}</a>`).join('');
}
let sortMode = LS.get('sort', 'default'); let filterText = '';
function sortList(list, mode, isFav) {
  const a = [...list];
  if (mode === 'title') a.sort((x, y) => x.title.localeCompare(y.title, 'es'));
  else if (mode === 'artist') a.sort((x, y) => (x.artist || '').localeCompare(y.artist || '', 'es') || x.title.localeCompare(y.title, 'es'));
  else if (mode === 'plays') a.sort((x, y) => y.play_count - x.play_count);
  else if (mode === 'added' && isFav) a.sort((x, y) => (y.fav_order || 0) - (x.fav_order || 0));
  return a;
}
function listView({ title, sub = '', list, back = false, isFav = false, playlistId = null, headerExtra = '', emptyMsg = 'No hay canciones aquí todavía.' }) {
  const modes = [['default', isFav ? 'Mi orden' : 'Por defecto'], ...(isFav ? [['added', 'Agregadas recientemente']] : []), ['title', 'Título A-Z'], ['artist', 'Artista A-Z'], ['plays', 'Más escuchadas']];
  const ft = filterText.toLowerCase();
  const shown = sortList(list, sortMode, isFav).filter((t) => !ft || `${t.title} ${t.artist} ${t.album} ${t.genre} ${t.year}`.toLowerCase().includes(ft));
  const v = $('#view');
  v.innerHTML = `<div class="top">${back ? `<button class="iconbtn" onclick="history.back()" aria-label="Atrás">${ic('backArrow')}</button>` : ''}<div style="flex:1;min-width:0"><h1>${esc(title)}</h1><div class="sub">${esc(sub || `${list.length} canciones · ${fmt(list.reduce((s, t) => s + (t.duration || 0), 0))}`)}</div></div>${headerExtra}</div>
    ${list.length ? `<div class="row-btns"><button class="btn primary" data-play>${ic('play')}Reproducir</button><button class="btn" data-shuf>${ic('shuffle')}Aleatorio</button><button class="btn" data-addall>${ic('plAdd')}A playlist</button><button class="btn" data-dev>${ic('download')}Sin conexión</button></div>
    <input class="filter" placeholder="Buscar en esta lista…" value="${esc(filterText)}" style="margin-bottom:10px">
    <div class="chips">${modes.map(([k, l]) => `<button class="chip ${sortMode === k ? 'on' : ''}" data-sort="${k}">${l}</button>`).join('')}</div>` : ''}
    ${shown.length ? `<ul class="tracks">${shown.map((t, i) => trackRow(t, i, { showAlbum: true, extra: playlistId || (isFav && sortMode === 'default') ? () => `<button class="iconbtn sm" data-mv="-1" aria-label="Subir">${ic('up')}</button>` : null })).join('')}</ul>` : `<div class="empty">${ic('library')}<p>${esc(emptyMsg)}</p></div>`}`;
  bindTrackList(v, shown, { playlistId, onClick: undefined });
  v.querySelectorAll('[data-mv]').forEach((b) => b.addEventListener('click', async (e) => {
    e.stopPropagation(); const li = b.closest('.tr'); const i = Number(li.dataset.i); if (i === 0) return;
    const order = shown.map((t) => t.id); [order[i - 1], order[i]] = [order[i], order[i - 1]];
    if (playlistId) { await api(`/api/playlists/${playlistId}`, { method: 'PATCH', body: { order } }); await loadLibrary(); }
    else { for (const [k, id] of order.entries()) patchTrack(id, { fav_order: k + 1 }); render(); }
  }, true));
  const f = v.querySelector('.filter'); if (f) f.oninput = () => { filterText = f.value; const pos = f.selectionStart; render(); const nf = $('#view .filter'); nf.focus(); nf.setSelectionRange(pos, pos); };
  v.querySelectorAll('[data-sort]').forEach((b) => { b.onclick = () => { sortMode = b.dataset.sort; LS.set('sort', sortMode); render(); }; });
  v.querySelector('[data-play]')?.addEventListener('click', () => playList(shown.map(toItem), 0));
  v.querySelector('[data-shuf]')?.addEventListener('click', () => playList(shuffled(shown).map(toItem), 0));
  v.querySelector('[data-addall]')?.addEventListener('click', () => addToPlaylistSheet(shown.map((t) => t.id)));
  v.querySelector('[data-dev]')?.addEventListener('click', () => saveToDevice(shown.map((t) => t.id)));
}

function viewHome(params) {
  const h = new Date().getHours(); const greet = h < 12 ? 'Buenos días' : h < 20 ? 'Buenas tardes' : 'Buenas noches';
  const last = LS.get('session', null);
  const recent = SMART.recent.get().slice(0, 12);
  const pinned = S.lib.playlists.filter((p) => p.pinned);
  const v = $('#view');
  v.innerHTML = `<div class="top"><h1>${greet}</h1>${S.online ? '' : `<span class="offline-pill">${ic('cloud')}Sin conexión</span>`}
      <a class="iconbtn" href="#/downloads" aria-label="Descargas">${ic('download')}</a><a class="iconbtn" href="#/settings" aria-label="Ajustes">${ic('settings')}</a></div>
    <div class="quick">
      <button data-q="shuffle"><span class="e">🔀</span>Aleatorio</button><button data-q="daily"><span class="e">🌟</span>Mix del día</button>
      <button data-q="fav"><span class="e">❤️</span>Favoritos</button><button data-q="search"><span class="e">🔍</span>Buscar</button></div>
    ${last?.queue?.length && S.index < 0 ? `<h2>Seguir escuchando</h2><ul class="tracks" id="resume">${trackRow(last.queue[last.index] || last.queue[0], 0)}</ul>` : ''}
    ${pinned.length ? `<h2>Tus listas fijadas</h2><div class="hscroll">${pinned.map((p) => plTile(p)).join('')}</div>` : ''}
    <h2>Añadidas recientemente <a class="more" href="#/list/smart/recent">Ver todo</a></h2>
    ${recent.length ? `<div class="hscroll">${recent.map((t, i) => `<div class="tile" data-i="${i}"><img loading="lazy" src="${esc(coverOf(t))}${bust[t.id] ? `?v=${bust[t.id]}` : ''}" alt=""><div class="t1">${esc(t.title)}</div><div class="t2">${esc(t.artist)}</div></div>`).join('')}</div>`
      : `<div class="empty">${ic('search')}<p>Tu biblioteca está vacía.<br>Ve a <a href="#/search">Buscar</a>, escribe una canción o pega un enlace de YouTube y toca descargar.</p></div>`}
    ${S.lib.playlists.length ? `<h2>Tus playlists <a class="more" href="#/lists">Ver todo</a></h2><div class="hscroll">${S.lib.playlists.slice(0, 10).map((p) => plTile(p)).join('')}</div>` : ''}`;
  v.querySelectorAll('.hscroll .tile[data-i]').forEach((el) => { el.onclick = () => playList(recent.map(toItem), Number(el.dataset.i)); });
  v.querySelectorAll('[data-pl]').forEach((el) => { el.onclick = () => (location.hash = `#/list/pl/${el.dataset.pl}`); });
  const qa = { shuffle: () => playList(shuffled(tracksAll()).map(toItem), 0), daily: () => (location.hash = '#/list/smart/daily'), fav: () => (location.hash = '#/favorites'), search: () => (location.hash = '#/search') };
  v.querySelectorAll('[data-q]').forEach((b) => { b.onclick = qa[b.dataset.q]; });
  const res = $('#resume'); if (res) res.onclick = (e) => { if (e.target.closest('[data-menu]')) return; restoreSession(true); };
  if (params.get('action') === 'shuffle' && tracksAll().length && S.index < 0) { history.replaceState(null, '', '#/home'); qa.shuffle(); }
}
function plTile(p) {
  const first = playlistTracks(p.id)[0];
  return `<div class="tile" data-pl="${p.id}">${first ? `<img loading="lazy" src="${esc(coverOf(first))}" alt="">` : '<div class="ph">🎶</div>'}<div class="t1">${p.pinned ? '📌 ' : ''}${esc(p.name)}</div><div class="t2">${p.count ?? playlistTracks(p.id).length} canciones</div></div>`;
}

let searchType = 'video'; let searchSeq = 0;
function viewSearch() {
  const v = $('#view'); const last = S.searchCache;
  v.innerHTML = `<div class="top"><h1>Buscar</h1>${S.online ? '' : `<span class="offline-pill">${ic('cloud')}Sin conexión: solo tu biblioteca</span>`}</div>
    <form class="searchbar"><input type="search" name="q" placeholder="Canción, artista o enlace de YouTube" value="${esc(last?.q || '')}" enterkeyhint="search" autocomplete="off"><button class="btn primary" aria-label="Buscar">${ic('search')}</button></form>
    <div class="seg" style="margin-bottom:12px"><button data-t="video" class="${searchType === 'video' ? 'on' : ''}">Canciones</button><button data-t="playlist" class="${searchType === 'playlist' ? 'on' : ''}">Playlists</button></div>
    <div id="local"></div><div id="results"></div>`;
  const form = v.querySelector('form'); const inp = form.q;
  const doSearch = async (q) => {
    q = q.trim(); renderLocal(q); if (!q) { $('#results').innerHTML = ''; return; }
    if (!S.online) { $('#results').innerHTML = ''; return; }
    const seq = ++searchSeq; $('#results').innerHTML = '<p class="muted">Buscando en YouTube…</p>';
    try {
      const j = await api(`/api/search?type=${searchType}&q=${encodeURIComponent(q)}`); if (seq !== searchSeq) return;
      S.searchCache = { q, type: searchType, ...j }; LS.set('lastSearch', S.searchCache); renderResults(j);
    } catch (e) { if (seq === searchSeq) $('#results').innerHTML = `<div class="empty"><p>No se pudo buscar: ${esc(e.message)}</p></div>`; }
  };
  form.onsubmit = (e) => { e.preventDefault(); inp.blur(); doSearch(inp.value); };
  inp.oninput = () => { renderLocal(inp.value); if (/^https?:\/\/\S+$/.test(inp.value.trim())) doSearch(inp.value); };
  v.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { searchType = b.dataset.t; v.querySelectorAll('[data-t]').forEach((x) => x.classList.toggle('on', x === b)); if (inp.value.trim()) doSearch(inp.value); }; });
  if (last?.results && last.type === searchType) { renderLocal(last.q); renderResults(last); } else setTimeout(() => inp.focus(), 50);
}
function renderLocal(q) {
  const el = $('#local'); if (!el) return; q = (q || '').trim().toLowerCase();
  if (!q || /^https?:/.test(q)) { el.innerHTML = ''; return; }
  const hits = tracksAll().filter((t) => `${t.title} ${t.artist} ${t.album}`.toLowerCase().includes(q)).slice(0, 5);
  el.innerHTML = hits.length ? `<h2>En tu biblioteca</h2><ul class="tracks">${hits.map((t, i) => trackRow(t, i)).join('')}</ul>` : '';
  bindTrackList(el, hits);
}
function renderResults(j) {
  const el = $('#results'); if (!el) return; const res = j.results || [];
  if (!res.length) { el.innerHTML = '<div class="empty"><p>Sin resultados.</p></div>'; return; }
  const videos = res.filter((r) => r.type === 'video'); const pls = res.filter((r) => r.type === 'playlist');
  el.innerHTML = `${j.playlist ? `<h2>${esc(j.playlist.title)}</h2><div class="row-btns"><button class="btn primary" data-playall>${ic('play')}Reproducir todo</button><button class="btn" data-dlall>${ic('download')}Descargar todas (${videos.length})</button></div>` : `<h2>YouTube</h2>`}
    ${pls.length ? `<ul class="tracks">${pls.map((p, i) => `<li class="tr" data-pli="${i}"><img class="cover" loading="lazy" src="${esc(p.thumb || '')}" alt=""><div class="meta"><div class="t1">${esc(p.title)}</div><div class="t2">PLAYLIST · ${esc(p.artist)} · Toca para ver canciones</div></div><button class="iconbtn sm" data-pldl aria-label="Descargar playlist">${ic('download')}</button></li>`).join('')}</ul>` : ''}
    <ul class="tracks" id="vres">${videos.map((t, i) => trackRow({ ...t, lib: false }, i, { remote: true, extra: (x) => (S.byId.has(x.id) ? '' : `<button class="iconbtn sm" data-dl aria-label="Descargar">${ic('download')}</button>`) })).join('')}</ul>`;
  bindTrackList($('#vres'), videos);
  el.querySelector('[data-playall]')?.addEventListener('click', () => playList(videos.map(toItem), 0));
  el.querySelector('[data-dlall]')?.addEventListener('click', () => download(videos));
  el.querySelectorAll('[data-pli]').forEach((li) => {
    const p = pls[Number(li.dataset.pli)];
    li.onclick = async (e) => {
      if (e.target.closest('[data-pldl]')) { toast('Leyendo la playlist…'); const r = await api(`/api/playlist?id=${encodeURIComponent(p.id)}`); return download(r.results); }
      openPlaylistSheet(p);
    };
  });
}
async function openPlaylistSheet(p) {
  openSheet(`<div class="sheet-h"><h3>${esc(p.title)}</h3></div><p class="muted">Cargando canciones…</p>`);
  try {
    const r = await api(`/api/playlist?id=${encodeURIComponent(p.id)}`); const list = r.results;
    const sh = openSheet(`<div class="sheet-h"><h3>${esc(p.title)}</h3><button class="iconbtn sm" data-x>${ic('close')}</button></div>
      <div class="row-btns"><button class="btn primary" data-pa>${ic('play')}Reproducir</button><button class="btn" data-da>${ic('download')}Descargar todas (${list.length})</button></div>
      <ul class="tracks">${list.map((t, i) => trackRow(t, i, { remote: true, extra: (x) => (S.byId.has(x.id) ? '' : `<button class="iconbtn sm" data-dl>${ic('download')}</button>`) })).join('')}</ul>`);
    sh.querySelector('[data-x]').onclick = closeSheet;
    sh.querySelector('[data-pa]').onclick = () => { closeSheet(); playList(list.map(toItem), 0); };
    sh.querySelector('[data-da]').onclick = () => { closeSheet(); download(list); };
    bindTrackList(sh, list, { onClick: (t, i) => { closeSheet(); playList(list.map(toItem), i); } });
  } catch (e) { closeSheet(); toast(e.message); }
}

function viewLists() {
  const v = $('#view');
  v.innerHTML = `<div class="top"><h1>Listas</h1><button class="iconbtn" data-new aria-label="Nueva lista">${ic('add')}</button></div>
    <h2>Listas inteligentes</h2><div class="grid">${Object.entries(SMART).map(([k, s]) => `<div class="tile" data-s="${k}"><div class="ph">${s.emoji}</div><div class="t1">${s.name}</div><div class="t2">${s.get().length} canciones</div></div>`).join('')}</div>
    <h2>Tus playlists</h2>${S.lib.playlists.length ? `<div class="grid">${S.lib.playlists.map((p) => plTile(p)).join('')}</div>` : '<p class="muted">Aún no tienes playlists. Toca ＋ para crear una.</p>'}`;
  v.querySelectorAll('[data-s]').forEach((el) => { el.onclick = () => (location.hash = `#/list/smart/${el.dataset.s}`); });
  v.querySelectorAll('[data-pl]').forEach((el) => { el.onclick = () => (location.hash = `#/list/pl/${el.dataset.pl}`); });
  v.querySelector('[data-new]').onclick = () => openSheet(`<div class="sheet-h"><h3>Nueva lista</h3></div><div class="menu">
      <button data-a="create">${ic('add')}<span>Crear lista</span></button><button data-a="text">${ic('lyrics')}<span>Importar desde texto</span></button><button data-a="m3u">${ic('upload')}<span>Importar archivo M3U</span></button></div>`, (sh) => {
    sh.querySelector('[data-a=create]').onclick = async () => { closeSheet(); const n = await prompt2('Nombre de la lista'); if (n) { await api('/api/playlists', { method: 'POST', body: { name: n } }); loadLibrary(); } };
    sh.querySelector('[data-a=text]').onclick = async () => {
      closeSheet(); const name = await prompt2('Nombre de la playlist'); if (!name) return;
      const txt = await prompt2('Pega tu lista (una por línea: Artista - Título)', '', { multiline: true, placeholder: 'Artista - Título\nArtista - Título' }); if (txt == null) return;
      importLines(name, txt.split('\n'));
    };
    sh.querySelector('[data-a=m3u]').onclick = () => {
      closeSheet(); const inp = $('#file-input'); inp.accept = '.m3u,.m3u8,audio/x-mpegurl'; inp.multiple = false;
      inp.onchange = async () => { const f = inp.files[0]; if (!f) return; const txt = await f.text(); const lines = txt.split('\n').filter((l) => l.startsWith('#EXTINF')).map((l) => l.replace(/^#EXTINF:[^,]*,/, '')); importLines(f.name.replace(/\.m3u8?$/i, ''), lines.length ? lines : txt.split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split(/[\\/]/).pop().replace(/\.\w+$/, ''))); inp.value = ''; };
      inp.click();
    };
  });
}
async function importLines(name, lines) {
  const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const ids = [];
  for (const raw of lines) {
    const l = raw.trim(); if (!l) continue;
    const [a, ...rest] = l.split(/\s+[-–—/]\s+/); const title = norm(rest.join(' ') || a); const artist = rest.length ? norm(a) : '';
    const hit = tracksAll().find((t) => norm(t.title) === title && (!artist || norm(t.artist).includes(artist) || artist.includes(norm(t.artist))))
      || tracksAll().find((t) => norm(t.title).includes(title) && (!artist || norm(t.artist).includes(artist)));
    if (hit && !ids.includes(hit.id)) ids.push(hit.id);
  }
  await api('/api/playlists', { method: 'POST', body: { name, trackIds: ids } });
  toast(`Lista creada con ${ids.length} de ${lines.filter((l) => l.trim()).length} canciones`); loadLibrary();
}

let libTab = 'songs';
function viewLibrary(sub) {
  libTab = sub || libTab;
  const tabs = [['songs', 'Descargas'], ['albums', 'Álbumes'], ['artists', 'Artistas'], ['genres', 'Géneros'], ['history', 'Historial']];
  const tabsHtml = `<div class="chips">${tabs.map(([k, l]) => `<a class="chip ${libTab === k ? 'on' : ''}" href="#/library/${k}" style="text-decoration:none">${l}</a>`).join('')}</div>`;
  if (libTab === 'songs') {
    listView({ title: 'Biblioteca', list: tracksAll(), headerExtra: `<button class="iconbtn" data-up aria-label="Importar archivos">${ic('upload')}</button><a class="iconbtn" href="#/downloads" aria-label="Descargas">${ic('download')}</a>`, emptyMsg: 'Aún no has descargado música. Ve a Buscar para empezar.' });
    $('#view .top').insertAdjacentHTML('afterend', tabsHtml); $('#view [data-up]').onclick = uploadFiles; return;
  }
  const v = $('#view');
  if (libTab === 'history') return viewHistory(v, tabsHtml);
  const key = { albums: 'album', artists: 'artist', genres: 'genre' }[libTab];
  const groups = groupBy(key);
  v.innerHTML = `<div class="top"><h1>Biblioteca</h1></div>${tabsHtml}
    ${groups.length ? `<div class="grid">${groups.map(([name, list]) => `<div class="tile" data-g="${esc(name)}">${key === 'genre' && !list[0] ? `<div class="ph">${genreEmoji(name)}</div>` : `<img loading="lazy" src="${esc(coverOf(list[0]))}" alt="" ${key === 'artist' ? 'style="border-radius:50%"' : ''}>`}<div class="t1">${key === 'genre' ? `${genreEmoji(name)} ` : ''}${esc(name)}</div><div class="t2">${list.length} canciones</div></div>`).join('')}</div>` : '<div class="empty"><p>Nada por aquí todavía.</p></div>'}`;
  v.querySelectorAll('[data-g]').forEach((el) => { el.onclick = () => (location.hash = `#/list/${key}/${encodeURIComponent(el.dataset.g)}`); });
}
async function viewHistory(v, tabsHtml) {
  v.innerHTML = `<div class="top"><h1>Biblioteca</h1><a class="iconbtn" href="/api/history.csv" download aria-label="Exportar CSV">${ic('share')}</a><button class="iconbtn" data-clear aria-label="Borrar historial">${ic('delete')}</button></div>${tabsHtml}<p class="muted">Cargando…</p>`;
  v.querySelector('[data-clear]').onclick = async () => { if (await confirm2('¿Borrar todo el historial? No se puede deshacer.', 'Borrar')) { await api('/api/history', { method: 'DELETE' }); render(); } };
  let h = [];
  try { h = (await api('/api/history')).history || []; } catch {}
  if (libTab !== 'history' || !location.hash.includes('library')) return;
  let lastDay = '';
  const rows = h.map((x, i) => {
    const d = new Date(x.played_at); const day = d.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
    const head = day !== lastDay ? `<h2>${esc(day)}</h2>` : ''; lastDay = day;
    return `${head}<ul class="tracks">${trackRow({ id: x.track_id, title: x.title, artist: `${x.artist} · ${d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}` }, i, { remote: !x.available })}</ul>`;
  }).join('');
  v.querySelector('.muted')?.remove();
  v.insertAdjacentHTML('beforeend', rows || '<div class="empty"><p>Todavía no has escuchado nada.</p></div>');
  v.querySelectorAll('.tr').forEach((li) => {
    const x = h[Number(li.dataset.i)];
    li.onclick = (e) => { const t = S.byId.get(x.track_id) || { id: x.track_id, title: x.title, artist: x.artist }; if (e.target.closest('[data-menu]')) return trackMenu(t); playList([toItem(t)], 0); };
  });
}
function uploadFiles() {
  const inp = $('#file-input'); inp.accept = 'audio/*,.mp3,.m4a,.flac,.ogg,.opus,.wav'; inp.multiple = true;
  inp.onchange = async () => {
    if (!inp.files.length) return; const fd = new FormData(); for (const f of inp.files) fd.append('files', f);
    toast(`Subiendo ${inp.files.length} archivo(s)…`);
    try { const j = await api('/api/upload', { method: 'POST', body: fd }); toast(`${j.added} canción(es) importadas`); loadLibrary(); } catch (e) { toast(e.message); }
    inp.value = '';
  };
  inp.click();
}

function viewListRoute(kind, key) {
  key = decodeURIComponent(key || '');
  if (kind === 'smart') { const s = SMART[key]; if (!s) return viewHome(new URLSearchParams()); return listView({ title: `${s.emoji} ${s.name}`, list: s.get(), back: true }); }
  if (kind === 'pl') {
    const p = S.lib.playlists.find((x) => String(x.id) === key); if (!p) return listView({ title: 'Lista no encontrada', list: [], back: true });
    listView({ title: p.name, list: playlistTracks(p.id), back: true, playlistId: p.id, headerExtra: `<button class="iconbtn" data-plm aria-label="Opciones">${ic('more')}</button>`, emptyMsg: 'Lista vacía. Agrega canciones desde el menú ⋮ de cualquier canción.' });
    $('#view [data-plm]').onclick = () => openSheet(`<div class="sheet-h"><h3>${esc(p.name)}</h3></div><div class="menu">
      <button data-a="pin">${ic('pin')}<span>${p.pinned ? 'Desfijar' : 'Fijar arriba'}</span></button><button data-a="ren">${ic('edit')}<span>Cambiar nombre</span></button>
      <a href="/api/playlists/${p.id}/m3u" download>${ic('share')}<span>Exportar M3U</span></a><button data-a="del" class="danger">${ic('delete')}<span>Eliminar lista</span></button></div>`, (sh) => {
      sh.querySelector('[data-a=pin]').onclick = async () => { closeSheet(); await api(`/api/playlists/${p.id}`, { method: 'PATCH', body: { pinned: !p.pinned } }); loadLibrary(); };
      sh.querySelector('[data-a=ren]').onclick = async () => { closeSheet(); const n = await prompt2('Nuevo nombre', p.name); if (n) { await api(`/api/playlists/${p.id}`, { method: 'PATCH', body: { name: n } }); loadLibrary(); } };
      sh.querySelector('[data-a=del]').onclick = async () => { closeSheet(); if (await confirm2('¿Eliminar la lista? Las canciones no se borran.')) { await api(`/api/playlists/${p.id}`, { method: 'DELETE' }); history.back(); loadLibrary(); } };
    });
    return;
  }
  const field = { album: 'album', artist: 'artist', genre: 'genre' }[kind];
  const list = tracksAll().filter((t) => ((t[field] || '').trim() || 'Desconocido') === key);
  listView({ title: kind === 'genre' ? `${genreEmoji(key)} ${key}` : key, list, back: true, headerExtra: kind === 'genre' && key !== 'Desconocido' ? `<button class="iconbtn" data-rg aria-label="Renombrar género">${ic('edit')}</button>` : '' });
  const rg = $('#view [data-rg]'); if (rg) rg.onclick = async () => { const n = await prompt2('Renombrar género', key); if (!n || n === key) return; for (const t of list) await patchTrack(t.id, { genre: n }); location.hash = `#/list/genre/${encodeURIComponent(n)}`; };
}

function viewDownloads() {
  const v = $('#view'); const jobs = [...S.jobs.values()].reverse();
  const failed = jobs.filter((j) => j.status === 'error').length;
  const label = { queued: 'En espera', downloading: 'Descargando', processing: 'Procesando', done: 'Lista', error: 'Error' };
  v.innerHTML = `<div class="top"><button class="iconbtn" onclick="history.back()" aria-label="Atrás">${ic('backArrow')}</button><h1>Descargas</h1></div>
    <div class="row-btns">${failed ? `<button class="btn primary" data-retry>Reintentar fallidas (${failed})</button>` : ''}${jobs.length ? '<button class="btn" data-clear>Limpiar terminadas</button>' : ''}</div>
    ${jobs.length ? `<ul class="tracks">${jobs.map((j) => `<li class="tr" data-id="${esc(j.id)}"><img class="cover" src="${esc(j.thumb)}" alt=""><div class="meta"><div class="t1">${esc(j.title)}</div>
      <div class="t2">${label[j.status]}${j.status === 'downloading' ? ` · ${j.progress}%` : ''}${j.error ? ` · ${esc(j.error)}` : ''}</div>
      ${['downloading', 'processing'].includes(j.status) ? `<div class="prog-line"><i style="width:${j.progress}%"></i></div>` : ''}</div></li>`).join('')}</ul>` : '<div class="empty"><p>No hay descargas en curso.</p></div>'}`;
  v.querySelector('[data-retry]')?.addEventListener('click', () => api('/api/downloads/retry', { method: 'POST' }));
  v.querySelector('[data-clear]')?.addEventListener('click', async () => { await api('/api/downloads', { method: 'DELETE' }); await loadJobs(); render(); });
}

async function viewSettings() {
  const v = $('#view'); const st = S.lib.settings || {}; const eq = LS.get('eq', { on: false, bass: 0, mid: 0, treble: 0 });
  let stats = {}; let est = null; let version = '';
  v.innerHTML = '<div class="top"><h1>Ajustes</h1></div><p class="muted">Cargando…</p>';
  try { stats = await api('/api/stats'); } catch {}
  try { est = await navigator.storage?.estimate?.(); } catch {}
  try { version = (await api('/api/version')).ytdlp; } catch {}
  if (!location.hash.startsWith('#/settings')) return;
  const sw = (id, on) => `<input type="checkbox" class="switch" id="${id}" ${on ? 'checked' : ''}>`;
  v.innerHTML = `<div class="top"><button class="iconbtn" onclick="history.back()" aria-label="Atrás">${ic('backArrow')}</button><h1>Ajustes</h1></div>
    <div class="stats"><div><b>${stats.tracks ?? tracksAll().length}</b><span>canciones</span></div><div><b>${fmt(stats.seconds || 0)}</b><span>de música</span></div>
      <div><b>${fmtBytes(stats.bytes)}</b><span>en el servidor</span></div><div><b>${S.onDevice.size}</b><span>en este dispositivo</span></div></div>
    <h2>Reproducción</h2><div class="card-box">
      <div class="set-row"><div class="meta"><div class="t1">Cola automática</div><div class="t2">Agrega canciones parecidas al terminar la cola</div></div>${sw('s-auto', st.autoQueue !== false)}</div>
      <div class="set-row"><div class="meta"><div class="t1">Ecualizador</div><div class="t2">Graves, medios y agudos${/iPhone|iPad/.test(navigator.userAgent) ? ' · en iPhone puede pausar el audio en segundo plano' : ''}</div></div><button class="btn" data-eq>${eq.on ? 'Activado' : 'Apagado'}</button></div>
    </div>
    <h2>Descargas</h2><div class="card-box">
      <div class="set-row"><div class="meta"><div class="t1">Calidad</div><div class="t2">Las canciones que ya tienes no cambian</div></div><select id="s-q"><option value="normal" ${st.quality !== 'low' ? 'selected' : ''}>Normal (~128 kbps)</option><option value="low" ${st.quality === 'low' ? 'selected' : ''}>Baja (ocupa menos)</option></select></div>
      <div class="set-row"><div class="meta"><div class="t1">Importar música</div><div class="t2">Sube MP3, M4A, FLAC… desde este dispositivo</div></div><button class="btn" data-up>Seleccionar</button></div>
      ${stats.disk ? `<div class="set-row"><div class="meta"><div class="t1">Espacio en el servidor</div><div class="t2">${fmtBytes(stats.disk.free)} libres de ${fmtBytes(stats.disk.total)}</div></div></div>` : ''}
    </div>
    <h2>Sin conexión (este dispositivo)</h2><div class="card-box">
      <div class="set-row"><div class="meta"><div class="t1">Guardar favoritos</div><div class="t2">Descarga tus favoritos al teléfono</div></div><button class="btn" data-dev="fav">Guardar</button></div>
      <div class="set-row"><div class="meta"><div class="t1">Guardar toda la biblioteca</div><div class="t2">${tracksAll().length} canciones · ${fmtBytes(stats.bytes)}</div></div><button class="btn" data-dev="all">Guardar</button></div>
      <div class="set-row"><div class="meta"><div class="t1">Espacio usado</div><div class="t2">${est ? `${fmtBytes(est.usage)} de ${fmtBytes(est.quota)} disponibles` : 'Desconocido'}</div></div><button class="btn danger" data-dev="clear">Vaciar</button></div>
    </div>
    <h2>Apariencia</h2><div class="card-box">
      <div class="set-row"><div class="meta"><div class="t1">Tema</div></div><select id="s-theme"><option value="dark">Oscuro</option><option value="light">Claro</option><option value="auto">Automático</option></select></div>
      <div class="set-row"><div class="meta"><div class="t1">Color de acento</div></div><input type="color" id="s-acc" value="${LS.get('accent', '#a78bfa')}" style="width:60px;padding:2px;height:36px"></div>
    </div>
    <h2>Mantenimiento de biblioteca</h2><div class="card-box">
      <div class="set-row"><div class="meta"><div class="t1">Reparar canciones dañadas</div><div class="t2">Detecta archivos incompletos y los vuelve a descargar</div></div><button class="btn" data-m="scan">Escanear</button></div>
      <div class="set-row"><div class="meta"><div class="t1">Completar géneros</div><div class="t2">Busca en iTunes y MusicBrainz</div></div><button class="btn" data-m="genres">Completar</button></div>
      <div class="set-row"><div class="meta"><div class="t1">Motor de descargas (yt-dlp)</div><div class="t2">Versión ${esc(version || '?')}${stats.cookies ? ' · usando cookies' : ''}</div></div><button class="btn" data-m="ytdlp-update">Actualizar</button></div>
    </div>
    <h2>App</h2><div class="card-box">
      <div class="set-row" id="install-row" ${deferredInstall ? '' : 'hidden'}><div class="meta"><div class="t1">Instalar app</div><div class="t2">Añádela a tu pantalla de inicio</div></div><button class="btn primary" data-install>Instalar</button></div>
      <div class="set-row"><div class="meta"><div class="t1">Cerrar sesión</div></div><button class="btn" data-logout>Salir</button></div>
    </div>`;
  $('#s-theme').value = LS.get('theme', 'dark');
  $('#s-theme').onchange = (e) => { LS.set('theme', e.target.value); applyTheme(); };
  $('#s-acc').oninput = (e) => { LS.set('accent', e.target.value); applyTheme(); };
  const saveSet = async (b) => { S.lib.settings = { ...S.lib.settings, ...b }; LS.set('lib', S.lib); await api('/api/settings', { method: 'PUT', body: b }).catch(() => {}); };
  $('#s-auto').onchange = (e) => saveSet({ autoQueue: e.target.checked });
  $('#s-q').onchange = (e) => saveSet({ quality: e.target.value });
  v.querySelector('[data-up]').onclick = uploadFiles;
  v.querySelector('[data-eq]').onclick = eqSheet;
  v.querySelector('[data-install]')?.addEventListener('click', async () => { deferredInstall?.prompt(); deferredInstall = null; });
  v.querySelector('[data-logout]').onclick = async () => { await api('/api/logout', { method: 'POST' }).catch(() => {}); location.reload(); };
  v.querySelectorAll('[data-dev]').forEach((b) => { b.onclick = async () => {
    if (b.dataset.dev === 'fav') saveToDevice(favorites().map((t) => t.id));
    else if (b.dataset.dev === 'all') saveToDevice(tracksAll().map((t) => t.id));
    else if (await confirm2('¿Quitar toda la música guardada en este dispositivo? Sigue en el servidor.', 'Vaciar')) { await caches.delete('sb-audio'); S.onDevice.clear(); toast('Dispositivo vaciado'); render(); }
  }; });
  v.querySelectorAll('[data-m]').forEach((b) => { b.onclick = async () => {
    b.disabled = true; b.textContent = '…';
    try {
      const j = await api(`/api/maintenance/${b.dataset.m}`, { method: 'POST' });
      toast(b.dataset.m === 'scan' ? `${j.checked} revisadas, ${j.broken} dañadas` : b.dataset.m === 'genres' ? `Buscando géneros de ${j.pending} canciones` : `yt-dlp ${j.version}`);
    } catch (e) { toast(e.message); }
    b.disabled = false; b.textContent = 'Listo';
  }; });
}

function render() {
  renderNav();
  const [route, a, b] = location.hash.slice(2).split('?')[0].split('/');
  const params = new URLSearchParams(location.hash.split('?')[1] || '');
  if (render.last !== location.hash.split('?')[0]) { filterText = ''; render.last = location.hash.split('?')[0]; window.scrollTo(0, 0); }
  switch (route) {
    case 'search': if (!$('#view .searchbar')) viewSearch(); break;
    case 'favorites': listView({ title: 'Favoritos', list: favorites(), isFav: true, emptyMsg: 'Marca canciones con ♥ para verlas aquí.' }); break;
    case 'lists': viewLists(); break;
    case 'library': viewLibrary(a); break;
    case 'list': viewListRoute(a, b); break;
    case 'downloads': viewDownloads(); break;
    case 'settings': viewSettings(); break;
    default: viewHome(params);
  }
}
window.addEventListener('hashchange', () => { if (!$('#sheet').hidden) closeSheet(); if (!location.hash.startsWith('#/search')) $('#view').innerHTML = ''; render(); });

// ---------- Reproductor ----------
const audio = new Audio(); audio.preload = 'auto'; audio.crossOrigin = 'anonymous';
audio.setAttribute('playsinline', ''); document.body.appendChild(audio); audio.hidden = true;
const srcOf = (it) => (S.byId.has(it.id) ? `/api/tracks/${it.id}/audio` : `/api/stream/${it.id}`);
const cur = () => S.queue[S.index];

function playList(items, start = 0) {
  if (!items.length) return;
  if (!S.online) { items = items.filter((it) => S.byId.has(it.id) && S.onDevice.has(it.id)).concat(); if (!items.length) return toast('Sin conexión: guarda canciones en el dispositivo para escucharlas offline'); start = 0; }
  S.queue = items.map((x) => ({ ...x })); S.index = Math.min(start, S.queue.length - 1); S.ab = null;
  loadCurrent(true);
}
function queueInsert(items, next) {
  if (S.index < 0) return playList(items, 0);
  if (next) S.queue.splice(S.index + 1, 0, ...items); else S.queue.push(...items);
  saveSession(); renderQueueIfOpen();
}
let playCounted = false;
async function loadCurrent(autoplay, startAt = 0) {
  const it = cur(); if (!it) return;
  const lt = S.byId.get(it.id);
  if (lt) Object.assign(it, { title: lt.title, artist: lt.artist, duration: lt.duration, lib: true });
  audio.src = srcOf(it); playCounted = false;
  audio.playbackRate = lt?.speed || 1; audio.defaultPlaybackRate = audio.playbackRate;
  if (startAt) audio.addEventListener('loadedmetadata', () => { audio.currentTime = startAt; }, { once: true });
  if (autoplay) audio.play().catch((e) => { if (e.name !== 'AbortError') toast('No se pudo reproducir'); });
  updateMediaSession(); S.lyrics = null; S.peaks = null;
  renderMini(); renderPlayer(); render(); saveSession(); loadExtras(it);
  if (S.index === S.queue.length - 1) autoQueue();
  setThemeColorFromCover(it);
}
async function loadExtras(it) {
  if (S.byId.has(it.id)) { try { const j = await api(`/api/tracks/${it.id}/peaks`); if (cur()?.id === it.id) { S.peaks = j.peaks; drawWave(); } } catch {} }
  if (S.showLyrics) loadLyrics();
}
function next(auto = false) {
  if (auto && S.repeat === 'one') { audio.currentTime = 0; audio.play(); return; }
  if (S.shuffle && S.queue.length > 1) {
    const rest = S.queue.slice(S.index + 1); if (rest.length) { const j = S.index + 1 + Math.floor(Math.random() * rest.length); const [x] = S.queue.splice(j, 1); S.queue.splice(S.index + 1, 0, x); }
  }
  if (S.index < S.queue.length - 1) { pushPlayed(); S.index++; loadCurrent(true); }
  else if (S.repeat === 'all' && S.queue.length) { pushPlayed(); S.index = 0; loadCurrent(true); }
  else if (auto) { audio.pause(); audio.currentTime = 0; renderPlayer(); renderMini(); }
}
function prev() {
  if (audio.currentTime > 4 || S.index <= 0) { audio.currentTime = 0; return; }
  S.index--; loadCurrent(true);
}
function pushPlayed() { const c = cur(); if (c) { S.played = [c, ...S.played.filter((x) => x.id !== c.id)].slice(0, 50); } }
function togglePlay() { if (!cur()) return; if (audio.paused) audio.play().catch(() => {}); else audio.pause(); }
function seek(t) { if (!isFinite(t)) return; audio.currentTime = Math.max(0, Math.min(t, (audio.duration || cur()?.duration || 0) - 0.25)); }
async function autoQueue() {
  if (S.lib.settings?.autoQueue === false || S.repeat !== 'off') return;
  const c = cur(); if (!c) return; const inQ = new Set(S.queue.map((x) => x.id));
  let add = [];
  if (S.online && isYt(c.id)) { try { add = (await api(`/api/mix/${c.id}`)).results.filter((r) => !inQ.has(r.id)).slice(0, 10).map(toItem); } catch {} }
  if (!add.length) {
    const lt = S.byId.get(c.id); const pool = tracksAll().filter((t) => !inQ.has(t.id) && (S.online || S.onDevice.has(t.id)));
    const sim = pool.filter((t) => lt && ((lt.genre && t.genre === lt.genre) || t.artist === lt.artist));
    add = shuffled(sim).concat(shuffled(pool.filter((t) => !sim.includes(t)))).slice(0, 10).map(toItem);
  }
  if (add.length && S.index === S.queue.length - 1) { S.queue.push(...add); saveSession(); renderQueueIfOpen(); }
}

audio.addEventListener('play', () => { renderMini(); renderPlayerState(); navigator.mediaSession && (navigator.mediaSession.playbackState = 'playing'); });
audio.addEventListener('pause', () => { renderMini(); renderPlayerState(); navigator.mediaSession && (navigator.mediaSession.playbackState = 'paused'); saveSession(); });
audio.addEventListener('ended', () => { if (S.sleep?.endOfTrack) { S.sleep = null; audio.pause(); return; } next(true); });
audio.addEventListener('error', () => { if (cur()) { toast(S.online ? 'Error al cargar la canción, saltando…' : 'No disponible sin conexión'); setTimeout(() => S.queue.length > 1 && next(true), 1200); } });
let lastSave = 0;
audio.addEventListener('timeupdate', () => {
  const t = audio.currentTime;
  if (S.ab && S.ab.b != null && t >= S.ab.b) audio.currentTime = S.ab.a;
  if (!playCounted && t > 10) { playCounted = true; const c = cur(); api(`/api/tracks/${c.id}/played`, { method: 'POST', body: { title: c.title, artist: c.artist } }).catch(() => {}); const lt = S.byId.get(c.id); if (lt) { lt.play_count++; lt.last_played = Date.now(); } }
  if (S.sleep?.at && Date.now() >= S.sleep.at) { S.sleep = null; fadeOutPause(); }
  updateProgress();
  if (Date.now() - lastSave > 5000) { lastSave = Date.now(); saveSession(); updatePositionState(); }
});
function fadeOutPause() { const v0 = audio.volume; let k = 0; const iv = setInterval(() => { k++; audio.volume = Math.max(0, v0 * (1 - k / 20)); if (k >= 20) { clearInterval(iv); audio.pause(); audio.volume = v0; toast('Temporizador: música detenida'); renderPlayer(); } }, 150); }
function saveSession() { if (S.queue.length) LS.set('session', { queue: S.queue.slice(0, 300), index: S.index, pos: audio.currentTime || 0, shuffle: S.shuffle, repeat: S.repeat }); }
function restoreSession(play) {
  const s = LS.get('session', null); if (!s?.queue?.length) return;
  S.queue = s.queue; S.index = Math.max(0, s.index); S.shuffle = !!s.shuffle; S.repeat = s.repeat || 'off';
  loadCurrent(!!play, s.pos || 0);
}

// Media Session (controles en pantalla de bloqueo, notificación, auriculares, coche)
function updateMediaSession() {
  if (!('mediaSession' in navigator)) return; const it = cur(); if (!it) return;
  const art = new URL(coverOf(it), location.href).href;
  navigator.mediaSession.metadata = new MediaMetadata({ title: it.title, artist: it.artist || '', album: S.byId.get(it.id)?.album || S.appName, artwork: [96, 192, 512].map((s) => ({ src: art, sizes: `${s}x${s}`, type: 'image/jpeg' })) });
}
function updatePositionState() {
  try { if (navigator.mediaSession?.setPositionState && audio.duration && isFinite(audio.duration)) navigator.mediaSession.setPositionState({ duration: audio.duration, playbackRate: audio.playbackRate, position: Math.min(audio.currentTime, audio.duration) }); } catch {}
}
if ('mediaSession' in navigator) {
  const h = { play: () => audio.play(), pause: () => audio.pause(), previoustrack: prev, nexttrack: () => next(), seekbackward: (d) => seek(audio.currentTime - (d.seekOffset || 10)), seekforward: (d) => seek(audio.currentTime + (d.seekOffset || 10)), seekto: (d) => seek(d.seekTime), stop: () => audio.pause() };
  for (const [k, fn] of Object.entries(h)) { try { navigator.mediaSession.setActionHandler(k, fn); } catch {} }
}

// Ecualizador (opcional, Web Audio)
let eqNodes = null;
function ensureEq() {
  if (eqNodes) return eqNodes;
  const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return null;
  const ctx = new Ctx(); const src = ctx.createMediaElementSource(audio);
  const mk = (type, f) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; if (type === 'peaking') n.Q.value = 0.9; return n; };
  const bass = mk('lowshelf', 120), mid = mk('peaking', 1000), treble = mk('highshelf', 6000);
  src.connect(bass).connect(mid).connect(treble).connect(ctx.destination);
  eqNodes = { ctx, bass, mid, treble };
  document.addEventListener('visibilitychange', () => { if (ctx.state === 'suspended' && !audio.paused) ctx.resume(); });
  audio.addEventListener('play', () => ctx.state === 'suspended' && ctx.resume());
  return eqNodes;
}
function applyEq() { const eq = LS.get('eq', { on: false }); if (!eq.on && !eqNodes) return; const n = ensureEq(); if (!n) return; for (const k of ['bass', 'mid', 'treble']) n[k].gain.value = eq.on ? Number(eq[k] || 0) : 0; }
function eqSheet() {
  const eq = LS.get('eq', { on: false, bass: 0, mid: 0, treble: 0 });
  const presets = { Plano: [0, 0, 0], Graves: [7, 0, -1], Voz: [-2, 4, 2], Agudos: [-1, 0, 6], Rock: [5, -2, 4], Pop: [-1, 3, 2] };
  openSheet(`<div class="sheet-h"><h3>Ecualizador</h3><input type="checkbox" class="switch" id="eq-on" ${eq.on ? 'checked' : ''}></div>
    ${['bass:Graves', 'mid:Medios', 'treble:Agudos'].map((x) => { const [k, l] = x.split(':'); return `<div class="slider-row"><span>${l}</span><input type="range" min="-12" max="12" step="1" data-k="${k}" value="${eq[k] || 0}"><span data-v="${k}">${eq[k] || 0} dB</span></div>`; }).join('')}
    <div class="chips">${Object.keys(presets).map((p) => `<button class="chip" data-p="${p}">${p}</button>`).join('')}</div>
    <p class="muted" style="font-size:12px">El ajuste se guarda y se aplica desde la primera canción al abrir la app.</p>`, (sh) => {
    const save = () => { LS.set('eq', eq); applyEq(); };
    sh.querySelector('#eq-on').onchange = (e) => { eq.on = e.target.checked; save(); };
    sh.querySelectorAll('[data-k]').forEach((r) => { r.oninput = () => { eq[r.dataset.k] = Number(r.value); sh.querySelector(`[data-v=${r.dataset.k}]`).textContent = `${r.value} dB`; save(); }; });
    sh.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => { const [x, y, z] = presets[b.dataset.p]; Object.assign(eq, { bass: x, mid: y, treble: z, on: true }); sh.querySelector('#eq-on').checked = true;
      for (const k of ['bass', 'mid', 'treble']) { sh.querySelector(`[data-k=${k}]`).value = eq[k]; sh.querySelector(`[data-v=${k}]`).textContent = `${eq[k]} dB`; } save(); }; });
  });
}

// Color de portada para mini reproductor
function setThemeColorFromCover(it) {
  const img = new Image(); img.crossOrigin = 'anonymous'; img.src = coverOf(it);
  img.onload = () => {
    try { const c = document.createElement('canvas'); c.width = c.height = 8; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 8, 8); const d = x.getImageData(0, 0, 8, 8).data;
      let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } const n = d.length / 4;
      const col = `rgb(${Math.round(r / n)},${Math.round(g / n)},${Math.round(b / n)})`; document.documentElement.style.setProperty('--mini-c', col); document.documentElement.style.setProperty('--pc', col);
    } catch {}
  };
}

// ---------- UI del reproductor ----------
function renderMini() {
  const m = $('#mini'); const it = cur();
  m.hidden = !it || !$('#player').hidden; if (m.hidden) return;
  const fav = S.byId.get(it.id)?.favorite;
  m.innerHTML = `<img class="cover" src="${esc(coverOf(it))}" alt=""><div class="meta"><div class="t1">${esc(it.title)}</div><div class="t2">${esc(it.artist || '')}</div></div>
    ${S.byId.has(it.id) ? `<button class="iconbtn sm fav" data-fav aria-label="Favorito">${ic(fav ? 'heart' : 'heartO')}</button>` : ''}
    <button class="play" data-pp aria-label="${audio.paused ? 'Reproducir' : 'Pausar'}">${ic(audio.paused ? 'play' : 'pause')}</button>
    <button class="iconbtn sm" data-next aria-label="Siguiente">${ic('next')}</button><i class="bar"></i>`;
  m.onclick = (e) => { if (e.target.closest('[data-pp]')) return togglePlay(); if (e.target.closest('[data-next]')) return next(); if (e.target.closest('[data-fav]')) return toggleFav(it.id); openPlayer(); };
  let sy = null; m.ontouchstart = (e) => { sy = e.touches[0].clientY; }; m.ontouchend = (e) => { if (sy != null && sy - e.changedTouches[0].clientY > 40) openPlayer(); sy = null; };
  updateProgress();
}
function openPlayer() { $('#player').hidden = false; $('#mini').hidden = true; renderPlayer(); history.pushState({ player: 1 }, ''); }
function closePlayer() { $('#player').hidden = true; renderMini(); }
window.addEventListener('popstate', () => { if (!$('#player').hidden) closePlayer(); });

function renderPlayer() {
  const pl = $('#player'); if (pl.hidden) return; const it = cur(); if (!it) return closePlayer();
  const lt = S.byId.get(it.id);
  pl.innerHTML = `<div class="p-wrap">
    <div class="p-head"><button class="iconbtn" data-close aria-label="Cerrar">${ic('down')}</button><div class="ttl">${S.index + 1} de ${S.queue.length}${!lt ? ' · en streaming' : ''}</div>
      <button class="iconbtn ${S.showLyrics ? 'on' : ''}" data-lyr aria-label="Letras" style="${S.showLyrics ? 'color:var(--accent)' : ''}">${ic('lyrics')}</button><button class="iconbtn" data-queue aria-label="Cola">${ic('queue')}</button></div>
    <div class="p-side" id="p-visual">${S.showLyrics ? '<div class="lyrics" id="lyr"><p class="muted">Buscando letra…</p></div><div class="lyr-tools" id="lyr-tools"></div>' : `<img class="p-art" src="${esc(coverOf(it))}${bust[it.id] ? `?v=${bust[it.id]}` : ''}" alt="">`}</div>
    <div class="p-main" style="display:grid;gap:14px">
      <div class="p-info"><div class="meta"><div class="t1">${esc(it.title)}</div><div class="t2">${esc(it.artist || '')}${lt?.album ? ` · ${esc(lt.album)}` : ''}</div></div>
        ${lt ? `<button class="iconbtn" data-fav aria-label="Favorito" style="${lt.favorite ? 'color:var(--accent2)' : ''}">${ic(lt.favorite ? 'heart' : 'heartO')}</button>` : `<button class="iconbtn" data-dl aria-label="Descargar">${ic('download')}</button>`}
        <button class="iconbtn" data-more aria-label="Más">${ic('more')}</button></div>
      <div><canvas class="wave" id="wave"></canvas><div class="times"><span id="t-cur">0:00</span>${S.ab ? `<span style="color:var(--accent)">A-B ${fmt(S.ab.a)}–${S.ab.b != null ? fmt(S.ab.b) : '…'}</span>` : ''}<span id="t-dur" style="cursor:pointer">0:00</span></div></div>
      <div class="ctrls"><button class="iconbtn sm ${S.shuffle ? 'on' : ''}" data-shuf aria-label="Aleatorio">${ic('shuffle')}</button><button class="iconbtn" data-prev aria-label="Anterior">${ic('prev')}</button>
        <button class="big" data-pp aria-label="Reproducir o pausar">${ic(audio.paused ? 'play' : 'pause')}</button>
        <button class="iconbtn" data-next aria-label="Siguiente">${ic('next')}</button><button class="iconbtn sm ${S.repeat !== 'off' ? 'on' : ''}" data-rep aria-label="Repetir">${ic(S.repeat === 'one' ? 'repeat1' : 'repeat')}</button></div>
      <div class="quickrow"><button data-b10>${ic('back10')}−10s</button><button data-speed class="${audio.playbackRate !== 1 ? 'on' : ''}">${ic('speed')}${audio.playbackRate}×</button>
        <button data-sleep class="${S.sleep ? 'on' : ''}">${ic('timer')}${S.sleep ? (S.sleep.endOfTrack ? 'Fin' : `${Math.max(1, Math.round((S.sleep.at - Date.now()) / 60000))} min`) : 'Temporizador'}</button>
        <button data-f10>${ic('fwd10')}+10s</button></div>
    </div></div>`;
  const on = (sel, fn) => pl.querySelector(sel)?.addEventListener('click', fn);
  on('[data-close]', () => history.back());
  on('[data-pp]', togglePlay); on('[data-next]', () => next()); on('[data-prev]', prev);
  on('[data-shuf]', () => { S.shuffle = !S.shuffle; toast(S.shuffle ? 'Aleatorio activado' : 'Aleatorio desactivado'); renderPlayer(); saveSession(); });
  on('[data-rep]', () => { S.repeat = { off: 'all', all: 'one', one: 'off' }[S.repeat]; toast({ off: 'Repetir: no', all: 'Repetir: todo', one: 'Repetir: una' }[S.repeat]); renderPlayer(); saveSession(); });
  on('[data-b10]', () => seek(audio.currentTime - 10)); on('[data-f10]', () => seek(audio.currentTime + 10));
  on('[data-fav]', () => toggleFav(it.id)); on('[data-dl]', () => download([it]));
  on('[data-queue]', queueSheet); on('[data-more]', moreSheet); on('[data-speed]', speedSheet); on('[data-sleep]', sleepSheet);
  on('[data-lyr]', () => { S.showLyrics = !S.showLyrics; renderPlayer(); });
  on('#t-dur', () => { S.remaining = !S.remaining; updateProgress(); });
  bindWave(pl.querySelector('#wave')); drawWave(); updateProgress();
  if (S.showLyrics) loadLyrics();
  let sy = null; pl.ontouchstart = (e) => { sy = pl.scrollTop <= 0 && !e.target.closest('#wave,.lyrics') ? e.touches[0].clientY : null; }; pl.ontouchend = (e) => { if (sy != null && e.changedTouches[0].clientY - sy > 90) history.back(); sy = null; };
}
function renderPlayerState() {
  const pp = $('#player [data-pp]'); if (pp) pp.innerHTML = ic(audio.paused ? 'play' : 'pause');
}
function updateProgress() {
  const d = audio.duration && isFinite(audio.duration) ? audio.duration : cur()?.duration || 0; const t = audio.currentTime || 0;
  const bar = $('#mini .bar'); if (bar) bar.style.width = `${d ? (t / d) * 100 : 0}%`;
  const tc = $('#t-cur'); if (tc) { tc.textContent = fmt(dragT ?? t); $('#t-dur').textContent = S.remaining ? `-${fmt(d - t)}` : fmt(d); drawWave(); }
  if (S.lyrics?.synced) highlightLyric(t);
}
let dragT = null;
function drawWave() {
  const c = $('#wave'); if (!c) return; const dpr = devicePixelRatio || 1; const w = c.clientWidth, h = c.clientHeight;
  if (c.width !== w * dpr) { c.width = w * dpr; c.height = h * dpr; }
  const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
  const d = audio.duration && isFinite(audio.duration) ? audio.duration : cur()?.duration || 0; const t = dragT ?? audio.currentTime;
  const frac = d ? t / d : 0; const cs = getComputedStyle(document.documentElement);
  const acc = cs.getPropertyValue('--accent').trim(); const dim = cs.getPropertyValue('--line').trim();
  const peaks = S.peaks || Array.from({ length: 160 }, (_, i) => 30 + 25 * Math.abs(Math.sin(i * 0.37) * Math.cos(i * 0.13)));
  const n = Math.max(40, Math.floor(w / 4)); const bw = w / n;
  for (let i = 0; i < n; i++) {
    const p = peaks[Math.floor((i / n) * peaks.length)] / 100; const bh = Math.max(3, p * (h - 6));
    x.fillStyle = i / n < frac ? acc : dim; x.beginPath(); x.roundRect?.(i * bw + 0.5, (h - bh) / 2, Math.max(1.5, bw - 1.5), bh, 1.5) ?? x.rect(i * bw, (h - bh) / 2, bw - 1.5, bh); x.fill();
  }
  if (S.ab) { x.fillStyle = `${acc}33`; const a = (S.ab.a / d) * w; const b = S.ab.b != null ? (S.ab.b / d) * w : a + 2; x.fillRect(a, 0, b - a, h); }
}
function bindWave(c) {
  if (!c) return;
  const tAt = (e) => { const r = c.getBoundingClientRect(); const d = audio.duration || cur()?.duration || 0; return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * d; };
  c.onpointerdown = (e) => { c.setPointerCapture(e.pointerId); dragT = tAt(e); updateProgress(); };
  c.onpointermove = (e) => { if (dragT != null) { dragT = tAt(e); updateProgress(); } };
  c.onpointerup = (e) => { if (dragT != null) { seek(tAt(e)); dragT = null; updateProgress(); } };
  c.onpointercancel = () => { dragT = null; };
}
function speedSheet() {
  const it = cur(); const rates = [0.5, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 2];
  openSheet(`<div class="sheet-h"><h3>Velocidad</h3></div><div class="opt-grid">${rates.map((r) => `<button data-r="${r}" class="${audio.playbackRate === r ? 'on' : ''}">${r}×</button>`).join('')}</div>
    <p class="muted" style="font-size:12px">${S.byId.has(it.id) ? 'Se recuerda para esta canción.' : ''}</p>`, (sh) => sh.querySelectorAll('[data-r]').forEach((b) => { b.onclick = () => {
    const r = Number(b.dataset.r); audio.playbackRate = r; audio.defaultPlaybackRate = r; if (S.byId.has(it.id)) patchTrack(it.id, { speed: r }); closeSheet(); renderPlayer(); updatePositionState();
  }; }));
}
function sleepSheet() {
  openSheet(`<div class="sheet-h"><h3>Temporizador</h3></div><div class="opt-grid">${[15, 30, 45, 60].map((m) => `<button data-m="${m}">${m} min</button>`).join('')}</div>
    <div class="menu"><button data-end>${ic('timer')}<span>Al terminar la canción</span></button>${S.sleep ? `<button data-off class="danger">${ic('close')}<span>Cancelar temporizador</span></button>` : ''}</div>`, (sh) => {
    sh.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { S.sleep = { at: Date.now() + Number(b.dataset.m) * 60000 }; closeSheet(); toast(`La música se detendrá en ${b.dataset.m} min`); renderPlayer(); }; });
    sh.querySelector('[data-end]').onclick = () => { S.sleep = { endOfTrack: true }; closeSheet(); toast('Se detendrá al terminar la canción'); renderPlayer(); };
    sh.querySelector('[data-off]')?.addEventListener('click', () => { S.sleep = null; closeSheet(); renderPlayer(); });
  });
}
setInterval(() => { if (S.sleep?.at && Date.now() >= S.sleep.at && !audio.paused) { S.sleep = null; fadeOutPause(); } }, 5000);
function moreSheet() {
  const it = cur(); const inLib = S.byId.has(it.id);
  const items = [
    ['ab', !S.ab ? 'Fijar punto A' : S.ab.b == null ? 'Fijar punto B' : 'Desactivar A-B', () => {
      if (!S.ab) { S.ab = { a: audio.currentTime, b: null }; toast('Punto A fijado'); } else if (S.ab.b == null) { if (audio.currentTime <= S.ab.a + 0.5) return toast('B debe ir después de A'); S.ab.b = audio.currentTime; toast('Repitiendo A-B'); } else { S.ab = null; toast('A-B desactivado'); }
      renderPlayer(); }],
    ['eq', 'Ecualizador', eqSheet],
    ...(inLib ? [[S.onDevice.has(it.id) ? 'offline' : 'download', S.onDevice.has(it.id) ? 'Quitar de este dispositivo' : 'Guardar en este dispositivo', () => (S.onDevice.has(it.id) ? removeFromDevice([it.id]) : saveToDevice([it.id]))],
      ['plAdd', 'Agregar a playlist', () => addToPlaylistSheet([it.id])], ['edit', 'Editar letra', editLyrics], ['edit', 'Editar canción', () => editTrack(it.id)]]
      : [['download', 'Descargar', () => download([it])]]),
    ...(isYt(it.id) ? [['video', 'Ver video', () => showVideo(it)]] : []),
    ...(navigator.share ? [['share', 'Compartir', () => navigator.share({ title: it.title, text: `${it.artist} - ${it.title}`, url: isYt(it.id) ? `https://youtu.be/${it.id}` : location.origin }).catch(() => {})]] : []),
  ];
  openSheet(`<div class="sheet-h"><h3>Más opciones</h3></div><div class="menu">${items.map(([i, l], k) => `<button data-k="${k}">${ic(i)}<span>${esc(l)}</span></button>`).join('')}</div>`,
    (sh) => sh.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { closeSheet(); items[Number(b.dataset.k)][2](); }; }));
}
function queueSheet() {
  const html = () => `<div class="sheet-h"><h3>A continuación</h3><button class="btn" data-clear>Limpiar</button></div>
    ${S.queue.map((q, i) => `<div class="q-item ${i === S.index ? 'cur' : ''}" data-i="${i}" ${i < S.index ? 'style="opacity:.55"' : ''}><img class="cover" src="${esc(coverOf(q))}" alt=""><div class="meta" data-go><div class="t1">${esc(q.title)}</div><div class="t2">${esc(q.artist || '')}</div></div>
      ${i !== S.index ? `<button class="iconbtn sm" data-up aria-label="Subir">${ic('up')}</button><button class="iconbtn sm" data-dn aria-label="Bajar">${ic('down')}</button><button class="iconbtn sm" data-rm aria-label="Quitar">${ic('close')}</button>` : ''}</div>`).join('')}
    ${S.played.length ? `<h2>Escuchadas antes</h2>${S.played.map((q, i) => `<div class="q-item" data-pi="${i}"><img class="cover" src="${esc(coverOf(q))}" alt=""><div class="meta"><div class="t1">${esc(q.title)}</div><div class="t2">${esc(q.artist || '')}</div></div></div>`).join('')}` : ''}`;
  const bind = (sh) => {
    sh.querySelector('[data-clear]').onclick = () => { S.queue = [cur()]; S.index = 0; saveSession(); sh.innerHTML = html(); bind(sh); };
    sh.querySelectorAll('[data-i]').forEach((row) => {
      const i = Number(row.dataset.i);
      row.querySelector('[data-go]').onclick = () => { pushPlayed(); S.index = i; loadCurrent(true); sh.innerHTML = html(); bind(sh); };
      const mv = (d) => { const j = i + d; if (j < 0 || j >= S.queue.length || j === S.index) return; [S.queue[i], S.queue[j]] = [S.queue[j], S.queue[i]]; saveSession(); sh.innerHTML = html(); bind(sh); };
      row.querySelector('[data-up]')?.addEventListener('click', () => mv(-1)); row.querySelector('[data-dn]')?.addEventListener('click', () => mv(1));
      row.querySelector('[data-rm]')?.addEventListener('click', () => { S.queue.splice(i, 1); if (i < S.index) S.index--; saveSession(); sh.innerHTML = html(); bind(sh); });
    });
    sh.querySelectorAll('[data-pi]').forEach((row) => { row.onclick = () => { queueInsert([S.played[Number(row.dataset.pi)]], true); next(); sh.innerHTML = html(); bind(sh); }; });
  };
  const sh = openSheet(html(), bind); sh.dataset.queue = '1';
  sh.querySelector('.q-item.cur')?.scrollIntoView({ block: 'center' });
}
function renderQueueIfOpen() { const sh = $('#sheet'); if (!sh.hidden && sh.dataset.queue) { closeSheet(); queueSheet(); } }
new MutationObserver(() => { if ($('#sheet').hidden) delete $('#sheet').dataset.queue; }).observe($('#sheet'), { attributes: true, attributeFilter: ['hidden'] });

// Letras
function parseLrc(text) {
  const lines = [];
  for (const raw of (text || '').split('\n')) {
    const tags = [...raw.matchAll(/\[(\d{1,2}):(\d{2}(?:[.:]\d{1,3})?)\]/g)]; const txt = raw.replace(/\[[^\]]*\]/g, '').trim();
    for (const m of tags) lines.push({ t: Number(m[1]) * 60 + Number(m[2].replace(':', '.')), txt });
  }
  return lines.sort((a, b) => a.t - b.t);
}
async function loadLyrics(force) {
  const it = cur(); if (!it) return;
  if (!S.lyrics || S.lyrics.id !== it.id || force) {
    try {
      const j = await api(`/api/tracks/${it.id}/lyrics?${new URLSearchParams({ title: it.title, artist: it.artist || '', duration: it.duration || 0, ...(force ? { force: 1 } : {}) })}`);
      if (cur()?.id !== it.id) return;
      S.lyrics = { id: it.id, ...j, lines: j.synced ? parseLrc(j.lyrics) : null };
    } catch { S.lyrics = { id: it.id, lyrics: null }; }
  }
  const el = $('#lyr'); if (!el) return; const L = S.lyrics;
  if (!L.lyrics) el.innerHTML = `<p class="muted" style="opacity:1">No encontramos la letra de esta canción.</p>`;
  else if (L.lines?.length) { el.classList.remove('plain'); el.innerHTML = L.lines.map((l, i) => `<p data-t="${l.t}" data-li="${i}">${esc(l.txt) || '♪'}</p>`).join(''); el.querySelectorAll('p').forEach((p) => { p.onclick = () => seek(Number(p.dataset.t) - (L.offset || 0)); }); }
  else { el.classList.add('plain'); el.innerHTML = L.lyrics.split('\n').map((l) => `<p>${esc(l) || '&nbsp;'}</p>`).join(''); }
  const tools = $('#lyr-tools');
  if (tools) {
    tools.innerHTML = `${L.lines ? `<button class="btn" data-o="-0.5">−0.5s</button><span>Ajuste ${(L.offset || 0) > 0 ? '+' : ''}${(L.offset || 0).toFixed(1)}s</span><button class="btn" data-o="0.5">+0.5s</button>` : ''}${S.byId.has(it.id) ? `<button class="btn" data-ed>${ic('edit')}</button>` : ''}`;
    tools.querySelectorAll('[data-o]').forEach((b) => { b.onclick = () => { L.offset = Math.round(((L.offset || 0) + Number(b.dataset.o)) * 10) / 10; patchTrack(it.id, { lyrics_offset: L.offset }); loadLyrics(); }; });
    tools.querySelector('[data-ed]')?.addEventListener('click', editLyrics);
  }
  if (L.lines) highlightLyric(audio.currentTime, true);
}
let lastLi = -1;
function highlightLyric(t, force) {
  const L = S.lyrics; const el = $('#lyr'); if (!L?.lines || !el) return;
  const tt = t + (L.offset || 0); let idx = -1; for (let i = 0; i < L.lines.length; i++) { if (L.lines[i].t <= tt) idx = i; else break; }
  if (idx === lastLi && !force) return; lastLi = idx;
  el.querySelectorAll('p.on').forEach((p) => p.classList.remove('on'));
  const p = el.querySelector(`[data-li="${idx}"]`); if (p) { p.classList.add('on'); el.scrollTo({ top: p.offsetTop - el.clientHeight * 0.35, behavior: 'smooth' }); }
}
async function editLyrics() {
  const it = cur(); if (!S.lyrics || S.lyrics.id !== it.id) await loadLyrics();
  const txt = await prompt2('Letra (formato LRC: [mm:ss.xx] texto)', S.lyrics?.lyrics || '', { multiline: true, placeholder: '[00:12.50] Primera línea\n[00:16.00] Segunda línea' });
  if (txt == null) return; await api(`/api/tracks/${it.id}/lyrics`, { method: 'PUT', body: { lyrics: txt } }); S.lyrics = null; S.showLyrics = true; renderPlayer(); toast('Letra guardada');
}

// Atajos de teclado (escritorio)
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input,textarea,select')) return;
  if (e.code === 'Space') { e.preventDefault(); togglePlay(); } else if (e.key === 'ArrowRight') seek(audio.currentTime + 10); else if (e.key === 'ArrowLeft') seek(audio.currentTime - 10);
  else if (e.key === 'n') next(); else if (e.key === 'p') prev(); else if (e.key === 'Escape') { if (!$('#sheet').hidden) closeSheet(); else if (!$('#player').hidden) history.back(); }
});

// ---------- Tema, login, eventos ----------
function applyTheme() {
  const t = LS.get('theme', 'dark'); const light = t === 'light' || (t === 'auto' && matchMedia('(prefers-color-scheme: light)').matches);
  document.documentElement.classList.toggle('light', light);
  document.documentElement.style.setProperty('--accent', LS.get('accent', light ? '#7c3aed' : '#a78bfa'));
  $('meta[name=theme-color]').content = light ? '#f7f6fb' : '#0f0f14';
}
function showLogin() {
  const l = $('#login'); if (!l.hidden) return; l.hidden = false;
  l.innerHTML = `<form><img src="/icons/icon.svg" alt=""><h1 style="margin:0">${esc(S.appName)}</h1><p class="muted" style="margin:0">Introduce la contraseña de tu servidor</p>
    <input type="password" name="pw" autocomplete="current-password" placeholder="Contraseña" required><button class="btn primary">Entrar</button><p class="err" style="color:var(--danger);margin:0"></p></form>`;
  const f = l.querySelector('form'); setTimeout(() => f.pw.focus(), 50);
  f.onsubmit = async (e) => {
    e.preventDefault();
    const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: f.pw.value }) });
    if (r.ok) { l.hidden = true; boot(); } else f.querySelector('.err').textContent = 'Contraseña incorrecta';
  };
}
async function loadJobs() { try { const j = await api('/api/downloads'); S.jobs = new Map(j.jobs.map((x) => [x.id, x])); } catch {} }
let es;
function connectEvents() {
  es?.close(); es = new EventSource('/api/events');
  let libT;
  es.addEventListener('job', (e) => {
    const j = JSON.parse(e.data); const prevSt = S.jobs.get(j.id)?.status; S.jobs.set(j.id, j);
    if (j.status === 'done' && prevSt !== 'done') toast(`Descargada: ${j.title}`);
    if (j.status === 'error' && prevSt !== 'error') toast(`Falló: ${j.title}`);
    if (location.hash.startsWith('#/downloads')) viewDownloads(); else if (prevSt !== j.status) renderNav();
  });
  es.addEventListener('jobs-cleared', () => loadJobs().then(render));
  es.addEventListener('library', () => { clearTimeout(libT); libT = setTimeout(async () => { await loadLibrary(); if (location.hash.startsWith('#/search')) renderResults(S.searchCache || {}); }, 400); });
}
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; const r = $('#install-row'); if (r) r.hidden = false; });
window.addEventListener('online', () => { S.online = true; loadLibrary(); connectEvents(); toast('Conexión recuperada'); });
window.addEventListener('offline', () => { S.online = false; render(); toast('Sin conexión: solo música guardada en el dispositivo'); });

let booted = false;
async function boot() {
  applyTheme(); await refreshDevice();
  try {
    const s = await fetch('/api/session').then((r) => r.json());
    if (s.appName) { S.appName = s.appName; document.title = s.appName; }
    if (s.authRequired && !s.authenticated && !s.offline) { render(); return showLogin(); }
  } catch {}
  if (!location.hash) history.replaceState(null, '', '#/home');
  render(); await loadLibrary(); await loadJobs(); render();
  if (navigator.onLine) connectEvents();
  if (!booted) { booted = true; if (LS.get('eq', {}).on) document.addEventListener('pointerdown', applyEq, { once: true }); restoreSession(false); }
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
boot();
