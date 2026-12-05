// SonaBox — servidor de música autoalojado (búsqueda, descargas, biblioteca, letras)
import express from 'express';
import multer from 'multer';
import { DatabaseSync } from 'node:sqlite';
import { spawn } from 'node:child_process';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { Readable } from 'node:stream';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data'));
const MUSIC_DIR = path.join(DATA_DIR, 'music');
const COVER_DIR = path.join(DATA_DIR, 'covers');
const TMP_DIR = path.join(DATA_DIR, 'tmp');
const APP_NAME = process.env.APP_NAME || 'SonaBox';
const APP_PASSWORD = process.env.APP_PASSWORD || '';
const YTDLP = process.env.YTDLP_BIN || 'yt-dlp';
const YTDLP_EXTRA = (process.env.YTDLP_EXTRA_ARGS ?? '--js-runtimes node').split(/\s+/).filter(Boolean);
const COOKIES = process.env.YTDLP_COOKIES || path.join(DATA_DIR, 'cookies.txt');
const MAX_PARALLEL = Number(process.env.MAX_PARALLEL_DOWNLOADS || 3);
for (const d of [MUSIC_DIR, COVER_DIR, TMP_DIR]) fs.mkdirSync(d, { recursive: true });

// Secreto de sesión persistente
const secretFile = path.join(DATA_DIR, '.session_secret');
const SESSION_SECRET = process.env.SESSION_SECRET ||
  (fs.existsSync(secretFile) ? fs.readFileSync(secretFile, 'utf8') :
    (() => { const s = randomBytes(32).toString('hex'); fs.writeFileSync(secretFile, s); return s; })());

// ---------- Base de datos ----------
const db = new DatabaseSync(path.join(DATA_DIR, 'library.db'));
db.exec(`
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS tracks (
  id TEXT PRIMARY KEY, source TEXT DEFAULT 'youtube', title TEXT, artist TEXT, album TEXT,
  genre TEXT, year INTEGER, duration REAL DEFAULT 0, file TEXT, cover TEXT, peaks TEXT,
  size INTEGER DEFAULT 0, speed REAL DEFAULT 1, position REAL DEFAULT 0,
  favorite INTEGER DEFAULT 0, fav_order INTEGER DEFAULT 0, play_count INTEGER DEFAULT 0,
  last_played INTEGER, added_at INTEGER, lyrics TEXT, lyrics_synced INTEGER DEFAULT 0,
  lyrics_manual INTEGER DEFAULT 0, lyrics_offset REAL DEFAULT 0, lyrics_checked INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS playlists (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, pinned INTEGER DEFAULT 0, created_at INTEGER);
CREATE TABLE IF NOT EXISTS playlist_items (playlist_id INTEGER, track_id TEXT, pos INTEGER, PRIMARY KEY (playlist_id, track_id));
CREATE TABLE IF NOT EXISTS history (id INTEGER PRIMARY KEY AUTOINCREMENT, track_id TEXT, title TEXT, artist TEXT, played_at INTEGER);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
`);
const q = (sql) => db.prepare(sql);
const getSetting = (k, def) => { const r = q('SELECT value FROM settings WHERE key=?').get(k); return r ? JSON.parse(r.value) : def; };
const setSetting = (k, v) => q('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(k, JSON.stringify(v));

const TRACK_COLS = 'id,source,title,artist,album,genre,year,duration,size,speed,position,favorite,fav_order,play_count,last_played,added_at,lyrics_offset,cover IS NOT NULL AS has_cover';
const getTrack = (id) => q(`SELECT ${TRACK_COLS} FROM tracks WHERE id=?`).get(id);

// ---------- Utilidades ----------
function run(cmd, args, { onLine, timeout = 0 } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '', buf = '';
    let timer = timeout ? setTimeout(() => p.kill('SIGKILL'), timeout) : null;
    p.stdout.on('data', (d) => { out += d; if (onLine) { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { onLine(buf.slice(0, i)); buf = buf.slice(i + 1); } } });
    p.stderr.on('data', (d) => { err += d; });
    p.on('error', reject);
    p.on('close', (code) => { if (timer) clearTimeout(timer); code === 0 ? resolve(out) : reject(new Error((err || out).trim().split('\n').slice(-3).join(' ') || `${cmd} salió con código ${code}`)); });
    run.last = p;
  });
}
function ytdlpArgs(extra) {
  const a = ['--no-warnings', '--ignore-config', ...YTDLP_EXTRA];
  if (fs.existsSync(COOKIES)) a.push('--cookies', COOKIES);
  return a.concat(extra);
}
const ytdlp = (args, opts) => run(YTDLP, ytdlpArgs(args), opts);

function splitArtistTitle(rawTitle = '', channel = '') {
  let title = rawTitle.replace(/\s*[\(\[](official|video|audio|lyric|letra|visualizer|oficial|hd|4k|mv)[^\)\]]*[\)\]]/gi, '').trim();
  let artist = (channel || '').replace(/\s*-\s*Topic$/i, '').replace(/VEVO$/i, '').trim();
  const m = title.match(/^(.+?)\s+[-–—|]\s+(.+)$/);
  if (m) { artist = m[1].trim(); title = m[2].trim(); }
  return { title: title || rawTitle, artist: artist || 'Desconocido' };
}
const thumbOf = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
const isYtId = (s) => /^[\w-]{11}$/.test(s);

async function probe(file) {
  try {
    const out = await run('ffprobe', ['-v', 'quiet', '-print_format', 'json', '-show_format', file]);
    const f = JSON.parse(out).format || {};
    const tags = Object.fromEntries(Object.entries(f.tags || {}).map(([k, v]) => [k.toLowerCase(), v]));
    return { duration: Number(f.duration) || 0, size: Number(f.size) || 0, tags };
  } catch { return { duration: 0, size: 0, tags: {} }; }
}
function computePeaks(file, buckets = 160) {
  return new Promise((resolve) => {
    const p = spawn('ffmpeg', ['-v', 'quiet', '-i', file, '-ac', '1', '-ar', '2000', '-f', 's16le', '-']);
    const chunks = []; p.stdout.on('data', (d) => chunks.push(d));
    p.on('error', () => resolve(null));
    p.on('close', () => {
      const buf = Buffer.concat(chunks); const n = Math.floor(buf.length / 2);
      if (!n) return resolve(null);
      const per = Math.max(1, Math.floor(n / buckets)); const peaks = [];
      for (let b = 0; b < buckets; b++) {
        let max = 0; const s = b * per, e = Math.min(n, s + per);
        for (let i = s; i < e; i++) { const v = Math.abs(buf.readInt16LE(i * 2)); if (v > max) max = v; }
        peaks.push(max);
      }
      const top = Math.max(...peaks, 1);
      resolve(peaks.map((v) => Math.round((v / top) * 100)));
    });
  });
}
async function squareCover(src, dest) {
  try { await run('ffmpeg', ['-y', '-v', 'quiet', '-i', src, '-vf', "crop='min(iw,ih)':'min(iw,ih)',scale='min(600,iw)':-2", '-q:v', '3', dest]); return true; }
  catch { return false; }
}
async function fetchJson(url, ms = 8000) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { 'User-Agent': `${APP_NAME}/1.0 (self-hosted)` } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}
async function lookupGenre(artist, title) {
  try {
    const j = await fetchJson(`https://itunes.apple.com/search?entity=song&limit=1&term=${encodeURIComponent(`${artist} ${title}`)}`);
    const r = j.results?.[0];
    if (r) return { genre: r.primaryGenreName, album: r.collectionName, year: r.releaseDate ? Number(r.releaseDate.slice(0, 4)) : null };
  } catch {}
  try {
    const j = await fetchJson(`https://musicbrainz.org/ws/2/recording?fmt=json&limit=1&query=${encodeURIComponent(`artist:"${artist}" AND recording:"${title}"`)}`);
    const rec = j.recordings?.[0]; const tag = rec?.tags?.sort((a, b) => b.count - a.count)[0]?.name;
    return { genre: tag ? tag[0].toUpperCase() + tag.slice(1) : null, album: rec?.releases?.[0]?.title, year: rec?.['first-release-date'] ? Number(rec['first-release-date'].slice(0, 4)) : null };
  } catch {}
  return {};
}

// ---------- Cola de descargas ----------
const jobs = new Map(); // id -> {id,title,artist,thumb,status,progress,error}
const sseClients = new Set();
function emit(type, data) { const msg = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`; for (const c of sseClients) c.write(msg); }
let active = 0;

function enqueue(items) {
  const added = [];
  for (const it of items) {
    if (!isYtId(it.id)) continue;
    if (q('SELECT 1 FROM tracks WHERE id=?').get(it.id) && !it.replace) continue;
    const cur = jobs.get(it.id);
    if (cur && ['queued', 'downloading', 'processing'].includes(cur.status)) continue;
    const job = { id: it.id, title: it.title || it.id, artist: it.artist || '', thumb: thumbOf(it.id), status: 'queued', progress: 0, favorite: !!it.favorite, replace: !!it.replace };
    jobs.set(it.id, job); added.push(job); emit('job', job);
  }
  pump();
  return added;
}
function pump() {
  while (active < MAX_PARALLEL) {
    const next = [...jobs.values()].find((j) => j.status === 'queued');
    if (!next) return;
    active++;
    downloadJob(next).finally(() => { active--; pump(); });
  }
}
async function downloadJob(job) {
  job.status = 'downloading'; emit('job', job);
  const quality = getSetting('quality', 'normal');
  const fmt = quality === 'low' ? 'worstaudio[ext=m4a]/bestaudio[ext=m4a]/worstaudio' : 'bestaudio[ext=m4a]/bestaudio';
  const outTpl = path.join(TMP_DIR, `${job.id}.%(ext)s`);
  try {
    let info = null;
    await ytdlp(['-f', fmt, '-x', '--audio-format', 'm4a', '--write-thumbnail', '--convert-thumbnails', 'jpg',
      '--no-playlist', '--newline', '--no-simulate', '--dump-json', '--progress-template', 'download:PROG %(progress._percent_str)s',
      '-o', outTpl, `https://www.youtube.com/watch?v=${job.id}`],
    { onLine: (l) => {
      if (l.startsWith('{')) { try { info = JSON.parse(l); job.title = info.title; emit('job', job); } catch {} }
      const m = l.match(/PROG\s+([\d.]+)%/); if (m) { const p = Math.round(Number(m[1])); if (p !== job.progress) { job.progress = p; emit('job', job); } }
    } });
    job.status = 'processing'; job.progress = 100; emit('job', job);
    const audioTmp = path.join(TMP_DIR, `${job.id}.m4a`);
    if (!fs.existsSync(audioTmp)) throw new Error('No se generó el archivo de audio');
    const finalFile = path.join(MUSIC_DIR, `${job.id}.m4a`);
    fs.renameSync(audioTmp, finalFile);
    let cover = null; const thumbTmp = path.join(TMP_DIR, `${job.id}.jpg`);
    if (fs.existsSync(thumbTmp)) {
      const c = path.join(COVER_DIR, `${job.id}.jpg`);
      if (await squareCover(thumbTmp, c)) cover = c; fs.rmSync(thumbTmp, { force: true });
    }
    const pr = await probe(finalFile);
    const expected = Number(info?.duration) || 0;
    if (expected > 30 && pr.duration && pr.duration < expected * 0.9) throw new Error(`Archivo incompleto (${Math.round(pr.duration)}s de ${expected}s)`);
    let { title, artist } = splitArtistTitle(info?.title || job.title, info?.channel || info?.uploader);
    if (info?.track) title = info.track;
    if (info?.artist || info?.artists?.length) artist = info.artists?.join(', ') || info.artist;
    const peaks = await computePeaks(finalFile);
    const old = q('SELECT favorite, play_count, speed, added_at FROM tracks WHERE id=?').get(job.id);
    q(`INSERT OR REPLACE INTO tracks (id,source,title,artist,album,genre,year,duration,file,cover,peaks,size,speed,favorite,play_count,added_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
      job.id, 'youtube', title, artist, info?.album || null, null, info?.release_year || null,
      pr.duration || expected, finalFile, cover, peaks ? JSON.stringify(peaks) : null, pr.size,
      old?.speed ?? 1, (old?.favorite || job.favorite) ? 1 : 0, old?.play_count ?? 0, old?.added_at ?? Date.now());
    job.status = 'done'; emit('job', job); emit('library', { id: job.id });
    const g = await lookupGenre(artist, title);
    if (g.genre || g.album || g.year) {
      q('UPDATE tracks SET genre=COALESCE(genre,?), album=COALESCE(album,?), year=COALESCE(year,?) WHERE id=?').run(g.genre || null, g.album || null, g.year || null, job.id);
      emit('library', { id: job.id });
    }
  } catch (e) {
    job.status = 'error'; job.error = String(e.message || e).slice(0, 300); emit('job', job);
    for (const f of fs.readdirSync(TMP_DIR)) if (f.startsWith(job.id)) fs.rmSync(path.join(TMP_DIR, f), { force: true });
  }
}

// ---------- Streaming directo (sin descargar) ----------
const urlCache = new Map();
async function directUrl(id) {
  const c = urlCache.get(id); if (c && c.exp > Date.now()) return c.url;
  const out = await ytdlp(['-f', 'bestaudio[ext=m4a]/bestaudio', '-g', '--no-playlist', `https://www.youtube.com/watch?v=${id}`], { timeout: 45000 });
  const url = out.trim().split('\n')[0];
  urlCache.set(id, { url, exp: Date.now() + 3 * 3600e3 });
  return url;
}

// ---------- App ----------
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true);
app.use(express.json({ limit: '2mb' }));

const sign = (v) => createHmac('sha256', SESSION_SECRET).update(v).digest('hex');
const TOKEN = sign(`auth:${APP_PASSWORD}`);
function authed(req) {
  if (!APP_PASSWORD) return true;
  const m = (req.headers.cookie || '').match(/(?:^|;\s*)sb_auth=([a-f0-9]+)/);
  return !!m && m[1].length === TOKEN.length && timingSafeEqual(Buffer.from(m[1]), Buffer.from(TOKEN));
}
app.get('/api/session', (req, res) => res.json({ appName: APP_NAME, authRequired: !!APP_PASSWORD, authenticated: authed(req) }));
app.post('/api/login', (req, res) => {
  const pw = String(req.body?.password || '');
  const ok = APP_PASSWORD && pw.length === APP_PASSWORD.length && timingSafeEqual(Buffer.from(pw), Buffer.from(APP_PASSWORD));
  if (!ok) return setTimeout(() => res.status(401).json({ error: 'Contraseña incorrecta' }), 800);
  res.setHeader('Set-Cookie', `sb_auth=${TOKEN}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${req.secure ? '; Secure' : ''}`);
  res.json({ ok: true });
});
app.post('/api/logout', (req, res) => { res.setHeader('Set-Cookie', 'sb_auth=; Path=/; Max-Age=0'); res.json({ ok: true }); });
app.use('/api', (req, res, next) => (authed(req) ? next() : res.status(401).json({ error: 'No autorizado' })));
const wrap = (fn) => (req, res) => Promise.resolve(fn(req, res)).catch((e) => res.status(500).json({ error: String(e.message || e) }));

// Búsqueda en YouTube
app.get('/api/search', wrap(async (req, res) => {
  const text = String(req.query.q || '').trim();
  if (!text) return res.json({ results: [] });
  if (/^https?:\/\//i.test(text)) return res.json(await resolveUrl(text));
  const type = req.query.type === 'playlist' ? 'playlist' : 'video';
  const target = type === 'playlist'
    ? `https://www.youtube.com/results?search_query=${encodeURIComponent(text)}&sp=EgIQAw%253D%253D`
    : `ytsearch25:${text}`;
  const out = await ytdlp(['--flat-playlist', '-J', '--playlist-end', '25', target], { timeout: 45000 });
  const j = JSON.parse(out);
  res.json({ results: (j.entries || []).map((e) => mapEntry(e, type)).filter(Boolean) });
}));
function mapEntry(e, forced) {
  if (!e?.id) return null;
  const isPl = forced === 'playlist' || e.ie_key === 'YoutubeTab' || /list=/.test(e.url || '');
  if (isPl) return { type: 'playlist', id: e.id, title: e.title, artist: e.channel || e.uploader || '', count: e.playlist_count || null, thumb: e.thumbnails?.at(-1)?.url || null, url: e.url };
  const { title, artist } = splitArtistTitle(e.title, e.channel || e.uploader);
  return { type: 'video', id: e.id, rawTitle: e.title, title, artist, duration: e.duration || 0, thumb: thumbOf(e.id), inLibrary: !!q('SELECT 1 FROM tracks WHERE id=?').get(e.id) };
}
async function resolveUrl(url) {
  const out = await ytdlp(['--flat-playlist', '-J', '--playlist-end', '100', url], { timeout: 60000 });
  const j = JSON.parse(out);
  if (j.entries) return { playlist: { id: j.id, title: j.title, artist: j.channel || j.uploader || '' }, results: j.entries.map((e) => mapEntry(e, 'video')).filter(Boolean) };
  return { results: [mapEntry({ ...j, ie_key: 'Youtube' }, 'video')].filter(Boolean) };
}
app.get('/api/playlist', wrap(async (req, res) => {
  const id = String(req.query.id || '');
  const url = /^https?:/.test(id) ? id : `https://www.youtube.com/playlist?list=${encodeURIComponent(id)}`;
  res.json(await resolveUrl(url));
}));
app.get('/api/mix/:id', wrap(async (req, res) => {
  const id = req.params.id; if (!isYtId(id)) return res.json({ results: [] });
  const out = await ytdlp(['--flat-playlist', '-J', '--playlist-end', '25', `https://www.youtube.com/watch?v=${id}&list=RD${id}`], { timeout: 45000 });
  res.json({ results: (JSON.parse(out).entries || []).map((e) => mapEntry(e, 'video')).filter((e) => e && e.id !== id) });
}));

// Stream de un video de YouTube sin descargarlo (proxy con soporte de Range)
app.get('/api/stream/:id', wrap(async (req, res) => {
  const id = req.params.id; if (!isYtId(id)) return res.status(400).end();
  const tryOnce = async () => {
    const url = await directUrl(id);
    const headers = {}; if (req.headers.range) headers.Range = req.headers.range;
    return fetch(url, { headers });
  };
  let up = await tryOnce();
  if (up.status === 403 || up.status === 410) { urlCache.delete(id); up = await tryOnce(); }
  res.status(up.status);
  for (const h of ['content-type', 'content-length', 'content-range', 'accept-ranges']) { const v = up.headers.get(h); if (v) res.setHeader(h, v); }
  if (!up.body) return res.end();
  const s = Readable.fromWeb(up.body); req.on('close', () => s.destroy()); s.pipe(res);
}));

// Descargas
app.get('/api/downloads', (req, res) => res.json({ jobs: [...jobs.values()].reverse() }));
app.post('/api/downloads', (req, res) => res.json({ added: enqueue(Array.isArray(req.body?.items) ? req.body.items : []) }));
app.post('/api/downloads/retry', (req, res) => {
  const failed = [...jobs.values()].filter((j) => j.status === 'error');
  failed.forEach((j) => { j.status = 'queued'; j.progress = 0; j.error = null; emit('job', j); }); pump();
  res.json({ retried: failed.length });
});
app.delete('/api/downloads', (req, res) => {
  for (const [k, j] of jobs) if (['done', 'error'].includes(j.status) || j.status === 'queued') jobs.delete(k);
  emit('jobs-cleared', {}); res.json({ ok: true });
});
app.get('/api/events', (req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.write('retry: 4000\n\n'); sseClients.add(res);
  const ping = setInterval(() => res.write(': ping\n\n'), 25000);
  req.on('close', () => { clearInterval(ping); sseClients.delete(res); });
});

// Biblioteca
app.get('/api/library', (req, res) => {
  res.json({
    tracks: q(`SELECT ${TRACK_COLS} FROM tracks ORDER BY added_at DESC`).all(),
    playlists: q('SELECT p.*, (SELECT COUNT(*) FROM playlist_items i WHERE i.playlist_id=p.id) AS count FROM playlists p ORDER BY pinned DESC, created_at DESC').all(),
    playlistItems: q('SELECT playlist_id, track_id, pos FROM playlist_items ORDER BY playlist_id, pos').all(),
    settings: { quality: getSetting('quality', 'normal'), autoQueue: getSetting('autoQueue', true) },
  });
});
app.get('/api/tracks/:id/peaks', (req, res) => { const r = q('SELECT peaks FROM tracks WHERE id=?').get(req.params.id); res.json({ peaks: r?.peaks ? JSON.parse(r.peaks) : null }); });
app.patch('/api/tracks/:id', (req, res) => {
  const allowed = ['title', 'artist', 'album', 'genre', 'year', 'speed', 'position', 'favorite', 'fav_order', 'lyrics_offset'];
  const t = getTrack(req.params.id); if (!t) return res.status(404).json({ error: 'No existe' });
  for (const k of allowed) if (k in (req.body || {})) q(`UPDATE tracks SET ${k}=? WHERE id=?`).run(req.body[k], req.params.id);
  res.json(getTrack(req.params.id));
});
app.delete('/api/tracks/:id', (req, res) => {
  const t = q('SELECT file, cover FROM tracks WHERE id=?').get(req.params.id); if (!t) return res.status(404).end();
  for (const f of [t.file, t.cover]) if (f) fs.rmSync(f, { force: true });
  q('DELETE FROM tracks WHERE id=?').run(req.params.id); q('DELETE FROM playlist_items WHERE track_id=?').run(req.params.id);
  emit('library', { id: req.params.id, deleted: true }); res.json({ ok: true });
});
app.post('/api/tracks/:id/played', (req, res) => {
  const t = getTrack(req.params.id);
  if (t) { q('UPDATE tracks SET play_count=play_count+1, last_played=? WHERE id=?').run(Date.now(), t.id); q('INSERT INTO history(track_id,title,artist,played_at) VALUES(?,?,?,?)').run(t.id, t.title, t.artist, Date.now()); }
  else if (req.body?.title) q('INSERT INTO history(track_id,title,artist,played_at) VALUES(?,?,?,?)').run(req.params.id, req.body.title, req.body.artist || '', Date.now());
  res.json({ ok: true });
});
app.get('/api/tracks/:id/audio', (req, res) => {
  const t = q('SELECT file FROM tracks WHERE id=?').get(req.params.id);
  if (!t?.file || !fs.existsSync(t.file)) return res.status(404).end();
  res.sendFile(t.file, { maxAge: '30d', immutable: true, headers: { 'Content-Type': 'audio/mp4' } });
});
app.get('/api/tracks/:id/cover', (req, res) => {
  const t = q('SELECT cover FROM tracks WHERE id=?').get(req.params.id);
  if (t?.cover && fs.existsSync(t.cover)) return res.sendFile(t.cover, { maxAge: '7d' });
  if (isYtId(req.params.id)) return res.redirect(thumbOf(req.params.id));
  const hue = [...req.params.id].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  res.type('image/svg+xml').set('Cache-Control', 'max-age=86400').send(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="hsl(${hue},55%,45%)"/><stop offset="1" stop-color="hsl(${(hue + 60) % 360},55%,30%)"/></linearGradient></defs><rect width="100" height="100" fill="url(#g)"/><path d="M58 28v29a10 10 0 1 0 6 9V40h12V28z" fill="#fff" opacity=".85"/></svg>`);
});
const upload = multer({ dest: TMP_DIR, limits: { fileSize: 200 * 1024 * 1024 } });
app.post('/api/tracks/:id/cover', upload.single('cover'), wrap(async (req, res) => {
  if (!req.file || !getTrack(req.params.id)) return res.status(400).json({ error: 'Falta imagen' });
  const dest = path.join(COVER_DIR, `${req.params.id}.jpg`);
  const ok = await squareCover(req.file.path, dest); fs.rmSync(req.file.path, { force: true });
  if (!ok) return res.status(400).json({ error: 'Imagen no válida' });
  q('UPDATE tracks SET cover=? WHERE id=?').run(dest, req.params.id); emit('library', { id: req.params.id }); res.json({ ok: true });
}));

// Importar archivos de audio propios
app.post('/api/upload', upload.array('files', 200), wrap(async (req, res) => {
  const added = [];
  for (const f of req.files || []) {
    const id = `up_${randomBytes(6).toString('hex')}`;
    const ext = (path.extname(f.originalname) || '.mp3').toLowerCase().replace(/[^.\w]/g, '');
    if (!/^\.(mp3|m4a|aac|ogg|opus|flac|wav|webm)$/.test(ext)) { fs.rmSync(f.path, { force: true }); continue; }
    const dest = path.join(MUSIC_DIR, id + ext); fs.renameSync(f.path, dest);
    const pr = await probe(dest);
    if (!pr.duration) { fs.rmSync(dest, { force: true }); continue; }
    const base = path.basename(f.originalname, path.extname(f.originalname));
    const parsed = splitArtistTitle(base, '');
    const cover = path.join(COVER_DIR, `${id}.jpg`);
    let hasCover = false;
    try { await run('ffmpeg', ['-y', '-v', 'quiet', '-i', dest, '-an', '-frames:v', '1', cover]); hasCover = fs.existsSync(cover) && fs.statSync(cover).size > 0; } catch {}
    q(`INSERT INTO tracks (id,source,title,artist,album,genre,year,duration,file,cover,peaks,size,added_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
      id, 'upload', pr.tags.title || parsed.title, pr.tags.artist || parsed.artist, pr.tags.album || null, pr.tags.genre || null,
      pr.tags.date ? Number(String(pr.tags.date).slice(0, 4)) || null : null, pr.duration, dest, hasCover ? cover : null,
      JSON.stringify(await computePeaks(dest)), pr.size, Date.now());
    added.push(id);
  }
  emit('library', {}); res.json({ added: added.length });
}));

// Letras (LRCLIB)
app.get('/api/tracks/:id/lyrics', wrap(async (req, res) => {
  const t = q('SELECT id,title,artist,album,duration,lyrics,lyrics_synced,lyrics_manual,lyrics_offset,lyrics_checked FROM tracks WHERE id=?').get(req.params.id)
    || { id: req.params.id, title: req.query.title, artist: req.query.artist, duration: Number(req.query.duration) || 0, virtual: true };
  if (t.lyrics || (t.lyrics_checked && !req.query.force)) return res.json({ lyrics: t.lyrics || null, synced: !!t.lyrics_synced, manual: !!t.lyrics_manual, offset: t.lyrics_offset || 0 });
  let found = null;
  try {
    const p = new URLSearchParams({ artist_name: t.artist || '', track_name: t.title || '' }); if (t.duration) p.set('duration', Math.round(t.duration));
    found = await fetchJson(`https://lrclib.net/api/get?${p}`).catch(() => null);
    if (!found || (!found.syncedLyrics && !found.plainLyrics)) {
      const list = await fetchJson(`https://lrclib.net/api/search?q=${encodeURIComponent(`${t.artist || ''} ${t.title || ''}`)}`);
      found = list.find((x) => x.syncedLyrics) || list[0] || null;
    }
  } catch {}
  const lyrics = found?.syncedLyrics || found?.plainLyrics || null; const synced = !!found?.syncedLyrics;
  if (!t.virtual) q('UPDATE tracks SET lyrics=?, lyrics_synced=?, lyrics_checked=1 WHERE id=?').run(lyrics, synced ? 1 : 0, t.id);
  res.json({ lyrics, synced, manual: false, offset: t.lyrics_offset || 0 });
}));
app.put('/api/tracks/:id/lyrics', (req, res) => {
  const text = String(req.body?.lyrics || ''); const synced = /\[\d{1,2}:\d{2}/.test(text);
  q('UPDATE tracks SET lyrics=?, lyrics_synced=?, lyrics_manual=1, lyrics_checked=1 WHERE id=?').run(text || null, synced ? 1 : 0, req.params.id);
  res.json({ ok: true, synced });
});

// Playlists
app.post('/api/playlists', (req, res) => {
  const name = String(req.body?.name || '').trim() || 'Nueva lista';
  const r = q('INSERT INTO playlists(name,created_at) VALUES(?,?)').run(name, Date.now());
  const pid = Number(r.lastInsertRowid);
  if (Array.isArray(req.body?.trackIds)) addToPlaylist(pid, req.body.trackIds);
  res.json({ id: pid });
});
function addToPlaylist(pid, ids) {
  let pos = q('SELECT COALESCE(MAX(pos),-1)+1 AS p FROM playlist_items WHERE playlist_id=?').get(pid).p; let added = 0;
  for (const id of ids) { const r = q('INSERT OR IGNORE INTO playlist_items(playlist_id,track_id,pos) VALUES(?,?,?)').run(pid, id, pos); if (r.changes) { pos++; added++; } }
  return added;
}
app.patch('/api/playlists/:id', (req, res) => {
  if ('name' in req.body) q('UPDATE playlists SET name=? WHERE id=?').run(String(req.body.name), req.params.id);
  if ('pinned' in req.body) q('UPDATE playlists SET pinned=? WHERE id=?').run(req.body.pinned ? 1 : 0, req.params.id);
  if (Array.isArray(req.body.order)) req.body.order.forEach((tid, i) => q('UPDATE playlist_items SET pos=? WHERE playlist_id=? AND track_id=?').run(i, req.params.id, tid));
  res.json({ ok: true });
});
app.delete('/api/playlists/:id', (req, res) => { q('DELETE FROM playlist_items WHERE playlist_id=?').run(req.params.id); q('DELETE FROM playlists WHERE id=?').run(req.params.id); res.json({ ok: true }); });
app.post('/api/playlists/:id/tracks', (req, res) => res.json({ added: addToPlaylist(Number(req.params.id), req.body?.trackIds || []) }));
app.delete('/api/playlists/:id/tracks/:tid', (req, res) => { q('DELETE FROM playlist_items WHERE playlist_id=? AND track_id=?').run(req.params.id, req.params.tid); res.json({ ok: true }); });
app.get('/api/playlists/:id/m3u', (req, res) => {
  const p = q('SELECT name FROM playlists WHERE id=?').get(req.params.id); if (!p) return res.status(404).end();
  const rows = q('SELECT t.* FROM playlist_items i JOIN tracks t ON t.id=i.track_id WHERE i.playlist_id=? ORDER BY i.pos').all(req.params.id);
  const body = ['#EXTM3U', ...rows.flatMap((t) => [`#EXTINF:${Math.round(t.duration)},${t.artist} - ${t.title}`, path.basename(t.file)])].join('\n');
  res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(p.name)}.m3u"`); res.type('audio/x-mpegurl').send(body);
});

// Historial
app.get('/api/history', (req, res) => res.json({ history: q('SELECT h.*, (SELECT 1 FROM tracks t WHERE t.id=h.track_id) AS available FROM history h ORDER BY played_at DESC LIMIT 500').all() }));
app.delete('/api/history', (req, res) => { q('DELETE FROM history').run(); res.json({ ok: true }); });
app.get('/api/history.csv', (req, res) => {
  const rows = q('SELECT * FROM history ORDER BY played_at DESC').all();
  const esc = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
  res.setHeader('Content-Disposition', 'attachment; filename="historial.csv"');
  res.type('text/csv').send(['fecha,artista,titulo,id', ...rows.map((r) => [new Date(r.played_at).toISOString(), esc(r.artist), esc(r.title), r.track_id].join(','))].join('\n'));
});

// Ajustes y mantenimiento
app.put('/api/settings', (req, res) => { for (const k of ['quality', 'autoQueue']) if (k in req.body) setSetting(k, req.body[k]); res.json({ ok: true }); });
app.get('/api/stats', (req, res) => {
  const s = q('SELECT COUNT(*) AS tracks, COALESCE(SUM(size),0) AS bytes, COALESCE(SUM(duration),0) AS seconds, COALESCE(SUM(play_count),0) AS plays FROM tracks').get();
  let disk = null; try { const st = fs.statfsSync(DATA_DIR); disk = { free: st.bavail * st.bsize, total: st.blocks * st.bsize }; } catch {}
  res.json({ ...s, disk, cookies: fs.existsSync(COOKIES) });
});
app.post('/api/maintenance/genres', wrap(async (req, res) => {
  const rows = q("SELECT id,title,artist FROM tracks WHERE genre IS NULL OR genre=''").all();
  res.json({ pending: rows.length });
  for (const r of rows) { const g = await lookupGenre(r.artist, r.title); if (g.genre) q('UPDATE tracks SET genre=?, album=COALESCE(album,?), year=COALESCE(year,?) WHERE id=?').run(g.genre, g.album || null, g.year || null, r.id); await new Promise((r2) => setTimeout(r2, 1100)); }
  emit('library', {});
}));
app.post('/api/maintenance/scan', wrap(async (req, res) => {
  const rows = q("SELECT id,title,artist,file,duration FROM tracks WHERE source='youtube'").all(); const broken = [];
  for (const r of rows) { const pr = fs.existsSync(r.file || '') ? await probe(r.file) : { duration: 0 }; if (!pr.duration || (r.duration > 30 && pr.duration < r.duration * 0.9)) broken.push(r); }
  enqueue(broken.map((b) => ({ id: b.id, title: b.title, artist: b.artist, replace: true })));
  res.json({ checked: rows.length, broken: broken.length });
}));
app.post('/api/maintenance/ytdlp-update', wrap(async (req, res) => {
  const out = await run('sh', ['-c', 'pip install -U --break-system-packages --no-cache-dir "yt-dlp[default]" 2>&1 | tail -1 || yt-dlp -U'], { timeout: 180000 }).catch((e) => e.message);
  res.json({ output: out, version: (await run(YTDLP, ['--version']).catch(() => '?')).trim() });
}));
app.get('/api/version', wrap(async (req, res) => res.json({ ytdlp: (await run(YTDLP, ['--version']).catch(() => 'no instalado')).trim() })));

// Archivos estáticos (PWA)
app.get('/manifest.webmanifest', (req, res) => {
  const m = JSON.parse(fs.readFileSync(path.join(__dirname, 'public', 'manifest.webmanifest'), 'utf8'));
  m.name = APP_NAME; m.short_name = APP_NAME; res.type('application/manifest+json').send(JSON.stringify(m));
});
app.use(express.static(path.join(__dirname, 'public'), {
  setHeaders: (res, p) => { if (/sw\.js$|index\.html$/.test(p)) res.setHeader('Cache-Control', 'no-cache'); },
}));
app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.listen(PORT, () => console.log(`${APP_NAME} escuchando en :${PORT} — datos en ${DATA_DIR}`));
