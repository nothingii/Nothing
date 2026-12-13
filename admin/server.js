'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const http = require('http');
const express = require('express');

const { readEncrypted, writeEncrypted } = require('../server/crypto-store');
const { hashPassword, verifyPassword, randomToken } = require('../server/util');
const { loadConfig } = require('../server/config');

const ROOT = path.join(__dirname, '..');
const PORT = 45873;
const SESSION_TTL = 12 * 60 * 60 * 1000;
const APP_SESSION_TTL = 30 * 24 * 60 * 60 * 1000;
const LOGIN_WINDOW = 10 * 60 * 1000;
const LOGIN_LIMIT = 8;
const MAX_BODY = 64 * 1024;

function parseArgs(argv) {
  const out = { data: [], port: 0, appPort: 0, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const item = argv[index];
    if (item === '--data') {
      if (!argv[index + 1]) throw new Error('--data требует путь к папке data');
      out.data.push(argv[index + 1]);
      index += 1;
    } else if (item.startsWith('--data=')) {
      out.data.push(item.slice('--data='.length));
    } else if (item === '--port') {
      out.port = Number(argv[index + 1]);
      index += 1;
    } else if (item.startsWith('--port=')) {
      out.port = Number(item.slice('--port='.length));
    } else if (item === '--app-port') {
      out.appPort = Number(argv[index + 1]);
      index += 1;
    } else if (item.startsWith('--app-port=')) {
      out.appPort = Number(item.slice('--app-port='.length));
    } else if (item === '--help' || item === '-h') {
      out.help = true;
    } else {
      throw new Error(`Неизвестный аргумент: ${item}`);
    }
  }
  return out;
}

function uniquePaths(items) {
  const seen = new Set();
  const out = [];
  for (const item of items) {
    const resolved = path.resolve(item);
    const key = process.platform === 'win32' ? resolved.toLowerCase() : resolved;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(resolved);
  }
  return out;
}

function dataDirCandidate(input) {
  const resolved = path.resolve(input);
  if (fs.existsSync(path.join(resolved, 'nothing.json')) || fs.existsSync(path.join(resolved, '.nothing-key'))) {
    return resolved;
  }
  const nested = path.join(resolved, 'data');
  if (fs.existsSync(path.join(nested, 'nothing.json')) || fs.existsSync(path.join(nested, '.nothing-key'))) {
    return nested;
  }
  return resolved;
}

function hasDatabase(dir) {
  return fs.existsSync(path.join(dir, 'nothing.json')) && fs.existsSync(path.join(dir, '.nothing-key'));
}

function defaultDataDirs() {
  const candidates = [];
  const env = process.env.NOTHING_ADMIN_DATA || process.env.NOTHING_DATA || process.env.VOLNA_DATA;
  if (env) candidates.push(dataDirCandidate(env));
  if (process.platform === 'win32' && process.env.APPDATA) {
    candidates.push(path.join(process.env.APPDATA, 'Nothing', 'data'));
  } else if (process.platform === 'darwin') {
    candidates.push(path.join(os.homedir(), 'Library', 'Application Support', 'Nothing', 'data'));
  } else {
    candidates.push(path.join(os.homedir(), '.config', 'Nothing', 'data'));
  }
  candidates.push(path.join(ROOT, 'data'));
  return uniquePaths(candidates).filter(hasDatabase);
}

function sourceLabel(dir) {
  if (process.platform === 'win32' && process.env.APPDATA) {
    const appData = path.join(process.env.APPDATA, 'Nothing', 'data');
    if (path.resolve(appData).toLowerCase() === dir.toLowerCase()) return 'Приложение Nothing';
  }
  if (path.resolve(path.join(ROOT, 'data')).toLowerCase() === dir.toLowerCase()) return 'Разработка';
  return `${path.basename(path.dirname(dir))} / ${path.basename(dir)}`;
}

function makeSources(dirs) {
  const sources = dirs.map((dir) => ({
    id: crypto.createHash('sha256').update(dir).digest('hex').slice(0, 12),
    dir,
    label: sourceLabel(dir)
  }));
  sources.sort((a, b) => {
    const appA = a.label === 'Приложение Nothing' ? 0 : 1;
    const appB = b.label === 'Приложение Nothing' ? 0 : 1;
    if (appA !== appB) return appA - appB;
    return a.label.localeCompare(b.label, 'ru');
  });
  return sources;
}

const args = parseArgs(process.argv.slice(2));
if (args.help) {
  console.log('Nothing Admin Panel');
  console.log('  node admin/server.js [--data <папка data>] [--port 45873] [--app-port 45871]');
  console.log('Источники по умолчанию: данные приложения Nothing и ./data.');
  console.log('--app-port задаёт порт Nothing для проверки занятости базы.');
  process.exit(0);
}

const configured = loadConfig();
const configPort = Number(args.appPort || process.env.NOTHING_APP_PORT || configured.port) || 45871;
const sources = makeSources(uniquePaths((args.data.length ? args.data.map(dataDirCandidate) : defaultDataDirs())).filter(hasDatabase));
if (!sources.length) {
  console.error('Не найдена база Nothing: нужна папка data с nothing.json и .nothing-key.');
  console.error('Укажите её: node admin/server.js --data "C:\\Users\\...\\AppData\\Roaming\\Nothing\\data"');
  process.exit(1);
}
for (const source of sources) {
  const keyFile = path.join(source.dir, '.nothing-key');
  const key = fs.readFileSync(keyFile);
  if (key.length !== 32) throw new Error(`Повреждён ключ шифрования: ${keyFile}`);
}

const port = Number(args.port || process.env.NOTHING_ADMIN_PORT || PORT);
const app = express();
const sessions = new Map();
const attempts = new Map();
let appRunningCache = { at: 0, value: false };

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "img-src 'self' data:",
    "font-src 'self'",
    "style-src 'self'",
    "script-src 'self'",
    "connect-src 'self'"
  ].join('; '));
  next();
});
app.use(express.json({ limit: MAX_BODY }));
app.use('/fonts', express.static(path.join(ROOT, 'public', 'fonts'), { maxAge: '7d' }));
app.use(express.static(path.join(__dirname, 'public'), { index: false, maxAge: '1h' }));
app.get('/', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});
app.get('/api/health', (req, res) => {
  res.json({ ok: true, app: 'Nothing Admin Panel', version: '1.1.0' });
});

function findSource(id) {
  return sources.find((source) => source.id === id) || null;
}

function readSource(source) {
  const key = fs.readFileSync(path.join(source.dir, '.nothing-key'));
  if (key.length !== 32) throw new Error('Повреждён ключ шифрования');
  const storeFile = path.join(source.dir, 'nothing.json');
  if (!fs.existsSync(storeFile)) throw new Error('Не найден nothing.json');
  const store = readEncrypted(storeFile, key);
  if (!store || !Array.isArray(store.users)) throw new Error('Некорректная база nothing.json');
  let social = { messages: [], sharedTracks: [], friendRequests: [], friendships: [], moderation: null };
  try {
    social = readEncrypted(path.join(source.dir, 'social.json'), key);
  } catch {
    // социальная база необязательна
  }
  if (!social || typeof social !== 'object') social = {};
  for (const keyName of ['messages', 'sharedTracks', 'friendRequests', 'friendships']) {
    if (!Array.isArray(social[keyName])) social[keyName] = [];
  }
  return { key, store, social };
}

function writeSource(source, key, store, social) {
  writeEncrypted(path.join(source.dir, 'nothing.json'), store, key);
  if (social) writeEncrypted(path.join(source.dir, 'social.json'), social, key);
}

function appHealth(portToCheck) {
  return new Promise((resolve) => {
    const req = http.get({
      hostname: '127.0.0.1',
      port: portToCheck,
      path: '/api/health',
      timeout: 450,
      headers: { 'User-Agent': 'nothing-admin-health' }
    }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
          resolve(parsed && parsed.app === 'Nothing');
        } catch {
          resolve(false);
        }
      });
    });
    req.on('timeout', () => req.destroy());
    req.on('error', () => resolve(false));
  });
}

async function appRunning() {
  const now = Date.now();
  if (now - appRunningCache.at < 1500) return appRunningCache.value;
  const checks = [];
  for (let offset = 0; offset < 8; offset += 1) checks.push(appHealth(configPort + offset));
  const result = (await Promise.all(checks)).some(Boolean);
  appRunningCache = { at: now, value: result };
  return result;
}

function parseCookies(header) {
  const out = {};
  for (const part of String(header || '').split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    out[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim());
  }
  return out;
}

function getSession(req) {
  const token = parseCookies(req.headers.cookie).nothing_admin;
  if (!token) return null;
  const session = sessions.get(token);
  if (!session || session.exp <= Date.now()) {
    if (token) sessions.delete(token);
    return null;
  }
  session.token = token;
  return session;
}

function timingSafeEqual(a, b) {
  const left = Buffer.from(String(a || ''));
  const right = Buffer.from(String(b || ''));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function sameOrigin(req) {
  const origin = String(req.headers.origin || '');
  if (!origin) return true;
  return origin === `http://127.0.0.1:${port}` || origin === `http://localhost:${port}`;
}

function requireAuth(req, res, next) {
  const session = getSession(req);
  if (!session) return res.status(401).json({ error: 'Требуется вход владельца' });
  req.adminSession = session;
  next();
}

function requireCsrf(req, res, next) {
  if (!sameOrigin(req)) return res.status(403).json({ error: 'Чужой Origin' });
  const session = req.adminSession;
  if (!session || !timingSafeEqual(req.headers['x-csrf-token'], session.csrf)) {
    return res.status(403).json({ error: 'Неверный CSRF-токен' });
  }
  next();
}

function attemptKey(req, sourceId) {
  return `${req.socket.remoteAddress || 'local'}|${sourceId}`;
}

function tooManyAttempts(key) {
  const entry = attempts.get(key);
  if (!entry || entry.resetAt <= Date.now()) {
    attempts.set(key, { count: 0, resetAt: Date.now() + LOGIN_WINDOW });
    return false;
  }
  return entry.count >= LOGIN_LIMIT;
}

function noteAttempt(key) {
  const entry = attempts.get(key) || { count: 0, resetAt: Date.now() + LOGIN_WINDOW };
  entry.count += 1;
  attempts.set(key, entry);
}

function sessionPayload(session, source, locked) {
  return {
    authenticated: Boolean(session),
    csrf: session ? session.csrf : '',
    owner: session ? { login: session.login, role: 'owner', id: session.ownerId } : null,
    source: session && source ? { id: source.id, label: source.label, dir: source.dir } : null,
    sources: sources.map((item) => ({ id: item.id, label: item.label, dir: session ? item.dir : undefined })),
    locked: Boolean(locked),
    generatedAt: Date.now()
  };
}

function userRole(user) {
  return user.role === 'owner' ? 'owner' : 'user';
}

function providerOf(user) {
  if (user.provider) return user.provider;
  if (user.googleId) return 'google';
  if (user.githubId) return 'github';
  if (user.yandexId) return 'yandex';
  return 'local';
}

function onlineData(store) {
  const now = Date.now();
  const active = new Map();
  let latestExp = 0;
  for (const session of Object.values(store.sessions || {})) {
    if (!session || !session.userId || Number(session.exp) <= now) continue;
    active.set(session.userId, (active.get(session.userId) || 0) + 1);
    latestExp = Math.max(latestExp, Number(session.exp) || 0);
  }
  return { active, latestExp };
}

function bannedMap(store, social) {
  const map = new Map();
  for (const entry of (social.moderation && social.moderation.bannedUsers) || []) {
    if (entry && entry.userId) map.set(entry.userId, entry);
  }
  for (const user of store.users) {
    if (user.banned && !map.has(user.id)) {
      map.set(user.id, { userId: user.id, login: user.login, createdAt: 0, source: 'user.banned' });
    }
  }
  return map;
}

function userLibrary(store, user) {
  const all = store.userData || {};
  const ud = all[user.id] || {};
  return {
    likes: Object.keys(ud.likes || {}).length,
    playlists: Array.isArray(ud.playlists) ? ud.playlists : [],
    history: Array.isArray(ud.history) ? ud.history : [],
    uploads: Array.isArray(ud.uploads) ? ud.uploads : [],
    stats: ud.stats || { plays: 0, seconds: 0 },
    settings: ud.settings || {},
    integrations: ud.integrations || {}
  };
}

function socialCounts(user, social) {
  let messagesSent = 0;
  let messagesReceived = 0;
  for (const message of social.messages || []) {
    if (message.from === user.id) messagesSent += 1;
    if (message.to === user.id) messagesReceived += 1;
  }
  let friends = 0;
  for (const friendship of social.friendships || []) {
    if (friendship.a === user.id || friendship.b === user.id) friends += 1;
  }
  let sharedTracks = 0;
  let comments = 0;
  for (const item of social.sharedTracks || []) {
    if (item.ownerId === user.id) sharedTracks += 1;
    for (const comment of item.comments || []) {
      if (comment.userId === user.id) comments += 1;
    }
  }
  return { friends, messagesSent, messagesReceived, sharedTracks, comments };
}

function estimateLastLogin(sessionCount, lastExp) {
  if (!sessionCount || !lastExp) return 0;
  return Math.max(0, lastExp - APP_SESSION_TTL);
}

function summarize(user, store, social, online, bans) {
  const lib = userLibrary(store, user);
  const counts = socialCounts(user, social);
  const role = userRole(user);
  const provider = providerOf(user);
  const ban = bans.get(user.id) || null;
  const activeSessions = online.active.get(user.id) || 0;
  const lastExp = Object.values(store.sessions || {})
    .filter((session) => session && session.userId === user.id)
    .reduce((max, session) => Math.max(max, Number(session.exp) || 0), 0);
  return {
    id: user.id,
    login: user.login || '',
    nickname: user.name || user.login || '',
    name: user.name || user.login || '',
    username: user.username || user.login || '',
    email: user.email || '',
    role,
    provider,
    oauth: provider !== 'local' || Boolean(user.googleId || user.githubId || user.yandexId),
    avatar: user.avatar || '',
    status: user.status || '',
    bio: String(user.bio || '').slice(0, 240),
    birthDate: user.birthDate || '',
    gender: user.gender || '',
    createdAt: Number(user.createdAt) || 0,
    verified: Boolean(user.verified || role === 'owner' || user.moderationVerified),
    verificationStatus: user.verificationStatus || (user.moderationVerified ? 'approved' : (user.verified ? 'owner' : 'none')),
    online: activeSessions > 0,
    sessions: activeSessions,
    lastLoginAt: estimateLastLogin(activeSessions, lastExp),
    banned: Boolean(ban),
    banCreatedAt: ban ? Number(ban.createdAt) || 0 : 0,
    password: {
      set: Boolean(user.pass && user.pass.salt && user.pass.hash),
      scheme: user.pass && user.pass.hash ? 'scrypt' : '',
      changedAt: Number(user.passChangedAt) || 0
    },
    stats: {
      plays: Number(lib.stats.plays) || 0,
      seconds: Number(lib.stats.seconds) || 0,
      likes: lib.likes,
      playlists: lib.playlists.length,
      history: lib.history.length,
      uploads: lib.uploads.length
    },
    social: counts
  };
}

function safeText(value, max = 400) {
  const text = String(value == null ? '' : value);
  if (/^data:/i.test(text)) {
    const comma = text.indexOf(',');
    const prefix = comma >= 0 ? text.slice(0, Math.min(comma + 1, 80)) : 'data:';
    return `${prefix}… (${text.length} символов)`;
  }
  return text.length > max ? `${text.slice(0, max)}… (${text.length} символов)` : text;
}

function settingItem(item) {
  if (item == null) return '';
  if (typeof item === 'number' || typeof item === 'boolean') return String(item);
  if (typeof item === 'string') {
    let text = safeText(item, 200);
    if (/^[a-z]+:\/\/[^/@\s]+@/i.test(text)) text = text.replace(/^([a-z]+:\/\/)[^/@\s]+@/i, '$1***@');
    return text;
  }
  if (Array.isArray(item)) return `[массив ${item.length}]`;
  if (typeof item === 'object') return '[объект]';
  return safeText(item, 200);
}

function sanitizeSettings(settings) {
  const out = {};
  const sensitive = /token|secret|pass(?:word)?|credential|authorization|cookie|api[_-]?key|private[_-]?key/i;
  for (const [key, value] of Object.entries(settings || {})) {
    if (sensitive.test(key)) {
      out[key] = 'скрыто';
      continue;
    }
    if (value == null || typeof value === 'number' || typeof value === 'boolean') {
      out[key] = value;
    } else if (typeof value === 'string') {
      let text = safeText(value, 500);
      if (/^[a-z]+:\/\/[^/@\s]+@/i.test(text)) text = text.replace(/^([a-z]+:\/\/)[^/@\s]+@/i, '$1***@');
      out[key] = text;
    } else if (Array.isArray(value)) {
      out[key] = value.slice(0, 20).map(settingItem);
    } else if (typeof value === 'object') {
      out[key] = '[объект]';
    } else {
      out[key] = safeText(value, 200);
    }
  }
  return out;
}

function integrationNames(integrations) {
  return Object.keys(integrations || {});
}

function playlistSummary(playlist) {
  if (!playlist || typeof playlist !== 'object') return { id: '', name: 'Плейлист', tracks: 0, createdAt: 0 };
  return {
    id: playlist.id || '',
    name: String(playlist.name || playlist.title || 'Без названия').slice(0, 160),
    tracks: Array.isArray(playlist.tracks) ? playlist.tracks.length : Number(playlist.trackCount) || 0,
    createdAt: Number(playlist.createdAt) || 0
  };
}

function uploadSummary(track) {
  if (!track || typeof track !== 'object') return { id: '', title: 'Трек', artist: '', album: '', duration: 0, createdAt: 0 };
  return {
    id: track.id || '',
    title: String(track.title || 'Без названия').slice(0, 200),
    artist: String(track.artist || '').slice(0, 200),
    album: String(track.album || '').slice(0, 200),
    duration: Number(track.duration) || 0,
    createdAt: Number(track.createdAt) || 0
  };
}

function detailOf(user, store, social, online, bans) {
  const summary = summarize(user, store, social, online, bans);
  const lib = userLibrary(store, user);
  const ban = bans.get(user.id) || null;
  return {
    ...summary,
    profile: {
      avatar: user.avatar || '',
      username: user.username || user.login || '',
      email: user.email || '',
      status: user.status || '',
      bio: String(user.bio || ''),
      birthDate: user.birthDate || '',
      gender: user.gender || ''
    },
    settings: sanitizeSettings(lib.settings),
    integrations: integrationNames(lib.integrations),
    playlists: (lib.playlists || []).slice(0, 100).map(playlistSummary),
    uploads: (lib.uploads || []).slice(-100).reverse().map(uploadSummary),
    history: { count: lib.history.length },
    likes: { count: lib.likes },
    moderation: {
      banned: Boolean(ban),
      banCreatedAt: ban ? Number(ban.createdAt) || 0 : 0,
      banReason: ban ? String(ban.reason || '') : '',
      verified: Boolean(user.verified),
      moderationVerified: Boolean(user.moderationVerified),
      ownerVerified: Boolean(user.ownerVerified || user.verified || summary.role === 'owner'),
      verificationStatus: summary.verificationStatus,
      verificationRequestType: user.verificationRequestType || '',
      verificationRequestedAt: Number(user.verificationRequestedAt) || 0,
      verificationReviewedAt: Number(user.verificationReviewedAt) || 0,
      verificationNote: user.verificationNote || '',
      moderationNote: user.moderationNote || ''
    },
    sessions: {
      active: summary.sessions,
      lastLoginAt: summary.lastLoginAt
    }
  };
}

function sourceStats(accounts) {
  return {
    total: accounts.length,
    online: accounts.filter((account) => account.online).length,
    owners: accounts.filter((account) => account.role === 'owner').length,
    banned: accounts.filter((account) => account.banned).length,
    password: accounts.filter((account) => account.password.set).length,
    oauth: accounts.filter((account) => account.oauth).length,
    verified: accounts.filter((account) => account.verified).length,
    pending: accounts.filter((account) => account.verificationStatus === 'pending').length
  };
}

function filterAccounts(accounts, query) {
  const q = String(query.q || '').trim().toLowerCase().slice(0, 80);
  const role = String(query.role || 'all');
  const status = String(query.status || 'all');
  let result = accounts;
  if (q) {
    result = result.filter((account) =>
      account.login.toLowerCase().includes(q)
      || account.nickname.toLowerCase().includes(q)
      || account.email.toLowerCase().includes(q)
      || account.id.toLowerCase().includes(q)
    );
  }
  if (role === 'owner' || role === 'user') result = result.filter((account) => account.role === role);
  if (status === 'online') result = result.filter((account) => account.online);
  if (status === 'offline') result = result.filter((account) => !account.online);
  if (status === 'banned') result = result.filter((account) => account.banned);
  if (status === 'verified') result = result.filter((account) => account.verified);
  if (status === 'unverified') result = result.filter((account) => !account.verified);
  if (status === 'pending') result = result.filter((account) => account.verificationStatus === 'pending');
  if (status === 'local') result = result.filter((account) => account.provider === 'local');
  if (status === 'oauth') result = result.filter((account) => account.oauth);
  if (status === 'password') result = result.filter((account) => account.password.set);
  if (status === 'nopassword') result = result.filter((account) => !account.password.set);
  const sort = String(query.sort || 'created-desc');
  const collator = new Intl.Collator('ru', { sensitivity: 'base', numeric: true });
  if (sort === 'created-asc') result = result.slice().sort((a, b) => a.createdAt - b.createdAt);
  else if (sort === 'login') result = result.slice().sort((a, b) => collator.compare(a.login, b.login));
  else if (sort === 'last-login') result = result.slice().sort((a, b) => b.lastLoginAt - a.lastLoginAt);
  else if (sort === 'plays') result = result.slice().sort((a, b) => b.stats.plays - a.stats.plays);
  else result = result.slice().sort((a, b) => b.createdAt - a.createdAt);
  return result;
}

function csvCell(value) {
  let text = String(value == null ? '' : value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function toCsv(accounts) {
  const columns = [
    ['id', (item) => item.id],
    ['login', (item) => item.login],
    ['nickname', (item) => item.nickname],
    ['email', (item) => item.email],
    ['role', (item) => item.role],
    ['provider', (item) => item.provider],
    ['verified', (item) => item.verified ? 'yes' : 'no'],
    ['banned', (item) => item.banned ? 'yes' : 'no'],
    ['verification', (item) => item.verificationStatus],
    ['createdAt', (item) => item.createdAt ? new Date(item.createdAt).toISOString() : ''],
    ['lastLoginAt', (item) => item.lastLoginAt ? new Date(item.lastLoginAt).toISOString() : ''],
    ['online', (item) => item.online ? 'yes' : 'no'],
    ['sessions', (item) => item.sessions],
    ['passwordSet', (item) => item.password.set ? 'yes' : 'no'],
    ['plays', (item) => item.stats.plays],
    ['seconds', (item) => item.stats.seconds],
    ['likes', (item) => item.stats.likes],
    ['playlists', (item) => item.stats.playlists],
    ['history', (item) => item.stats.history],
    ['uploads', (item) => item.stats.uploads],
    ['friends', (item) => item.social.friends],
    ['messagesSent', (item) => item.social.messagesSent],
    ['messagesReceived', (item) => item.social.messagesReceived],
    ['sharedTracks', (item) => item.social.sharedTracks],
    ['bio', (item) => item.bio],
    ['birthDate', (item) => item.birthDate],
    ['gender', (item) => item.gender],
    ['status', (item) => item.status]
  ];
  const lines = [columns.map(([name]) => csvCell(name)).join(',')];
  for (const account of accounts) {
    lines.push(columns.map(([, getter]) => csvCell(getter(account))).join(','));
  }
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

function moderationOf(social) {
  if (!social.moderation || typeof social.moderation !== 'object') social.moderation = {};
  const mod = social.moderation;
  for (const key of ['bannedTracks', 'bannedArtists', 'bannedUsers', 'audit']) {
    if (!Array.isArray(mod[key])) mod[key] = [];
  }
  return mod;
}

function pushAudit(social, owner, action, detail) {
  const mod = moderationOf(social);
  mod.revision = (Number(mod.revision) || 0) + 1;
  mod.audit.unshift({
    id: crypto.randomUUID(),
    action,
    detail: String(detail == null ? '' : detail).slice(0, 240),
    actorId: owner.id,
    actorLogin: owner.login,
    createdAt: Date.now()
  });
  if (mod.audit.length > 100) mod.audit.length = 100;
}

function auditReset(source, owner, target, sessionsRevoked) {
  try {
    const data = readSource(source);
    pushAudit(data.social, owner, 'admin:reset-password', `@${target.login} · сессий снято: ${sessionsRevoked}`);
    writeEncrypted(path.join(source.dir, 'social.json'), data.social, data.key);
  } catch (err) {
    console.error('[admin] audit:', err.message);
  }
}

function saveChange(source, data, owner, action, detail) {
  pushAudit(data.social, owner, action, detail);
  writeEncrypted(path.join(source.dir, 'nothing.json'), data.store, data.key);
  writeEncrypted(path.join(source.dir, 'social.json'), data.social, data.key);
}

function cleanAdminText(value, max) {
  return String(value == null ? '' : value)
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .trim()
    .slice(0, max);
}

function revokeUserSessions(store, userId) {
  let revoked = 0;
  for (const [token, session] of Object.entries(store.sessions || {})) {
    if (session && session.userId === userId) {
      delete store.sessions[token];
      revoked += 1;
    }
  }
  return revoked;
}

function accountDetail(data, target) {
  return detailOf(target, data.store, data.social, onlineData(data.store), bannedMap(data.store, data.social));
}

function loadWritable(req, res) {
  const source = findSource(req.adminSession.sourceId);
  if (!source) {
    res.status(410).json({ error: 'Источник базы больше недоступен' });
    return null;
  }
  let data;
  try {
    data = readSource(source);
  } catch (err) {
    res.status(500).json({ error: `Не удалось прочитать базу: ${err.message}` });
    return null;
  }
  const owner = data.store.users.find((item) => item.id === req.adminSession.ownerId);
  if (!owner || owner.role !== 'owner') {
    res.status(403).json({ error: 'Владелец не найден' });
    return null;
  }
  return { source, data, owner };
}

async function ensureUnlocked(res) {
  if (!(await appRunning())) return true;
  res.status(409).json({ error: 'Nothing запущена. Закройте приложение, чтобы управлять аккаунтами.' });
  return false;
}

// session
app.get('/api/session', async (req, res) => {
  const session = getSession(req);
  const source = session ? findSource(session.sourceId) : null;
  const locked = await appRunning();
  if (session && !source) {
    sessions.delete(session.token);
    return res.json(sessionPayload(null, null, locked));
  }
  res.json(sessionPayload(session, source, locked));
});

app.post('/api/login', async (req, res) => {
  const source = findSource(String(req.body && req.body.source || ''));
  if (!source) return res.status(400).json({ error: 'Выберите базу данных' });
  if (!sameOrigin(req)) return res.status(403).json({ error: 'Чужой Origin' });
  const key = attemptKey(req, source.id);
  if (tooManyAttempts(key)) return res.status(429).json({ error: 'Слишком много попыток. Подождите 10 минут.' });
  const login = String((req.body && req.body.login) || '').trim().slice(0, 120);
  const password = String((req.body && req.body.password) || '');
  let data;
  try {
    data = readSource(source);
  } catch (err) {
    return res.status(500).json({ error: `Не удалось прочитать базу: ${err.message}` });
  }
  const needle = login.toLowerCase();
  const user = data.store.users.find((item) =>
    String(item.login || '').toLowerCase() === needle || String(item.email || '').toLowerCase() === needle
  );
  if (!user || user.role !== 'owner' || !verifyPassword(password, user.pass)) {
    noteAttempt(key);
    await new Promise((resolve) => setTimeout(resolve, 220));
    return res.status(401).json({ error: 'Неверный логин или пароль владельца' });
  }
  attempts.delete(key);
  const token = randomToken(36);
  const session = {
    token,
    sourceId: source.id,
    ownerId: user.id,
    login: user.login,
    csrf: randomToken(24),
    exp: Date.now() + SESSION_TTL
  };
  sessions.set(token, session);
  res.setHeader('Set-Cookie', `nothing_admin=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${Math.floor(SESSION_TTL / 1000)}`);
  res.json(sessionPayload(session, source, await appRunning()));
});

app.post('/api/logout', requireAuth, requireCsrf, (req, res) => {
  sessions.delete(req.adminSession.token);
  res.setHeader('Set-Cookie', 'nothing_admin=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0');
  res.json({ ok: true });
});

app.get('/api/accounts', requireAuth, async (req, res) => {
  const source = findSource(req.adminSession.sourceId);
  if (!source) return res.status(410).json({ error: 'Источник базы больше недоступен' });
  let data;
  try {
    data = readSource(source);
  } catch (err) {
    return res.status(500).json({ error: `Не удалось прочитать базу: ${err.message}` });
  }
  const online = onlineData(data.store);
  const bans = bannedMap(data.store, data.social);
  const accounts = data.store.users.map((user) => summarize(user, data.store, data.social, online, bans));
  const filtered = filterAccounts(accounts, req.query || {});
  const limited = filtered.slice(0, 500);
  res.json({
    accounts: limited,
    total: accounts.length,
    filtered: filtered.length,
    shown: limited.length,
    stats: sourceStats(accounts),
    locked: await appRunning(),
    source: { id: source.id, label: source.label, dir: source.dir },
    generatedAt: Date.now()
  });
});

app.get('/api/accounts/:id', requireAuth, async (req, res) => {
  const source = findSource(req.adminSession.sourceId);
  if (!source) return res.status(410).json({ error: 'Источник базы больше недоступен' });
  let data;
  try {
    data = readSource(source);
  } catch (err) {
    return res.status(500).json({ error: `Не удалось прочитать базу: ${err.message}` });
  }
  const user = data.store.users.find((item) => item.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'Аккаунт не найден' });
  const online = onlineData(data.store);
  const bans = bannedMap(data.store, data.social);
  res.json({
    account: detailOf(user, data.store, data.social, online, bans),
    locked: await appRunning(),
    source: { id: source.id, label: source.label, dir: source.dir }
  });
});

app.post('/api/accounts/:id/password', requireAuth, requireCsrf, async (req, res) => {
  if (await appRunning()) {
    return res.status(409).json({ error: 'Nothing запущена. Закройте приложение, чтобы изменить пароль.' });
  }
  const source = findSource(req.adminSession.sourceId);
  if (!source) return res.status(410).json({ error: 'Источник базы больше недоступен' });
  const password = String((req.body && req.body.password) || '');
  if (password.length < 6) return res.status(400).json({ error: 'Пароль должен быть не короче 6 символов' });
  if (password.length > 200) return res.status(400).json({ error: 'Пароль слишком длинный' });
  let data;
  try {
    data = readSource(source);
  } catch (err) {
    return res.status(500).json({ error: `Не удалось прочитать базу: ${err.message}` });
  }
  const target = data.store.users.find((item) => item.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'Аккаунт не найден' });
  const owner = data.store.users.find((item) => item.id === req.adminSession.ownerId);
  if (!owner || owner.role !== 'owner') return res.status(403).json({ error: 'Владелец не найден' });
  let revoked = 0;
  for (const [token, session] of Object.entries(data.store.sessions || {})) {
    if (session && session.userId === target.id) {
      delete data.store.sessions[token];
      revoked += 1;
    }
  }
  target.pass = hashPassword(password);
  target.passChangedAt = Date.now();
  try {
    writeEncrypted(path.join(source.dir, 'nothing.json'), data.store, data.key);
  } catch (err) {
    return res.status(500).json({ error: `Не удалось сохранить базу: ${err.message}` });
  }
  auditReset(source, owner, target, revoked);
  res.json({ ok: true, login: target.login, sessionsRevoked: revoked, changedAt: target.passChangedAt });
});

app.post('/api/accounts/:id/ban', requireAuth, requireCsrf, async (req, res) => {
  if (!(await ensureUnlocked(res))) return;
  const ctx = loadWritable(req, res);
  if (!ctx) return;
  const { source, data, owner } = ctx;
  const target = data.store.users.find((item) => item.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'Аккаунт не найден' });
  if (target.role === 'owner') return res.status(400).json({ error: 'Владельца нельзя заблокировать' });
  const mod = moderationOf(data.social);
  if (target.banned || mod.bannedUsers.some((entry) => entry.userId === target.id)) {
    return res.status(409).json({ error: 'Пользователь уже заблокирован' });
  }
  const reason = cleanAdminText(req.body && req.body.reason, 240);
  const revoked = revokeUserSessions(data.store, target.id);
  target.banned = true;
  mod.bannedUsers.push({
    id: crypto.randomUUID(),
    userId: target.id,
    login: target.login,
    reason,
    actorLogin: owner.login,
    createdAt: Date.now()
  });
  try {
    saveChange(source, data, owner, 'admin:ban-user', `@${target.login}${reason ? ` — ${reason}` : ''} · сессий снято: ${revoked}`);
  } catch (err) {
    return res.status(500).json({ error: `Не удалось сохранить базу: ${err.message}` });
  }
  res.json({ ok: true, banned: true, sessionsRevoked: revoked, account: accountDetail(data, target) });
});

app.post('/api/accounts/:id/unban', requireAuth, requireCsrf, async (req, res) => {
  if (!(await ensureUnlocked(res))) return;
  const ctx = loadWritable(req, res);
  if (!ctx) return;
  const { source, data, owner } = ctx;
  const target = data.store.users.find((item) => item.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'Аккаунт не найден' });
  const mod = moderationOf(data.social);
  const before = mod.bannedUsers.length;
  mod.bannedUsers = mod.bannedUsers.filter((entry) => entry.userId !== target.id);
  if (!target.banned && mod.bannedUsers.length === before) {
    return res.status(409).json({ error: 'Пользователь не заблокирован' });
  }
  target.banned = false;
  try {
    saveChange(source, data, owner, 'admin:unban-user', `@${target.login}`);
  } catch (err) {
    return res.status(500).json({ error: `Не удалось сохранить базу: ${err.message}` });
  }
  res.json({ ok: true, banned: false, account: accountDetail(data, target) });
});

app.post('/api/accounts/:id/verify', requireAuth, requireCsrf, async (req, res) => {
  if (!(await ensureUnlocked(res))) return;
  const ctx = loadWritable(req, res);
  if (!ctx) return;
  const { source, data, owner } = ctx;
  const target = data.store.users.find((item) => item.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'Аккаунт не найден' });
  const verified = req.body && req.body.verified !== undefined ? Boolean(req.body.verified) : true;
  if (target.role === 'owner' && !verified) {
    return res.status(400).json({ error: 'У владельца нельзя убрать верификацию' });
  }
  target.verified = verified;
  target.ownerVerified = verified;
  target.moderationVerified = verified;
  if (!verified && target.role !== 'owner' && target.verificationStatus === 'approved') {
    target.verificationStatus = 'none';
    target.verificationRequestedAt = 0;
    target.verificationNote = '';
  }
  target.verificationReviewedAt = Date.now();
  try {
    saveChange(source, data, owner, verified ? 'admin:verify-user' : 'admin:unverify-user', `@${target.login}`);
  } catch (err) {
    return res.status(500).json({ error: `Не удалось сохранить базу: ${err.message}` });
  }
  res.json({ ok: true, verified, account: accountDetail(data, target) });
});

app.post('/api/accounts/:id/verification', requireAuth, requireCsrf, async (req, res) => {
  if (!(await ensureUnlocked(res))) return;
  const ctx = loadWritable(req, res);
  if (!ctx) return;
  const { source, data, owner } = ctx;
  const target = data.store.users.find((item) => item.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'Аккаунт не найден' });
  const decision = String((req.body && req.body.decision) || '');
  if (!['approve', 'reject'].includes(decision)) {
    return res.status(400).json({ error: 'Неизвестное решение' });
  }
  if (!target.verificationStatus || ['none', 'owner'].includes(target.verificationStatus)) {
    return res.status(400).json({ error: 'Активной заявки у пользователя нет' });
  }
  const approve = decision === 'approve';
  const note = cleanAdminText(req.body && req.body.note, 240);
  target.moderationVerified = approve;
  target.verificationStatus = approve ? 'approved' : 'rejected';
  target.verificationReviewedAt = Date.now();
  target.moderationNote = note;
  if (approve) {
    target.verificationNote = '';
    target.verificationRequestedAt = 0;
  }
  try {
    saveChange(
      source,
      data,
      owner,
      approve ? 'admin:approve-verification' : 'admin:reject-verification',
      `@${target.login}${note ? ` — ${note}` : ''}`
    );
  } catch (err) {
    return res.status(500).json({ error: `Не удалось сохранить базу: ${err.message}` });
  }
  res.json({ ok: true, decision, account: accountDetail(data, target) });
});

app.post('/api/accounts/:id/role', requireAuth, requireCsrf, async (req, res) => {
  if (!(await ensureUnlocked(res))) return;
  const ctx = loadWritable(req, res);
  if (!ctx) return;
  const { source, data, owner } = ctx;
  const target = data.store.users.find((item) => item.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'Аккаунт не найден' });
  const role = String((req.body && req.body.role) || '');
  if (!['owner', 'user'].includes(role)) return res.status(400).json({ error: 'Неизвестная роль' });
  if (target.role === role) return res.status(409).json({ error: 'У аккаунта уже эта роль' });
  if (target.id === req.adminSession.ownerId) {
    return res.status(400).json({ error: 'Нельзя менять роль текущего владельца панели' });
  }
  if (role === 'user') {
    const owners = data.store.users.filter((item) => item.role === 'owner');
    if (owners.length <= 1) return res.status(400).json({ error: 'Нельзя снять роль с последнего владельца' });
    target.role = 'user';
    target.ownerVerified = false;
    target.verified = Boolean(target.moderationVerified);
    if (target.verificationStatus === 'owner') {
      target.verificationStatus = target.moderationVerified ? 'approved' : 'none';
      target.verificationRequestedAt = 0;
    }
  } else {
    if (target.banned) return res.status(400).json({ error: 'Сначала разблокируйте аккаунт' });
    target.role = 'owner';
    target.verified = true;
    target.ownerVerified = true;
    target.verificationStatus = 'owner';
    target.verificationRequestedAt = 0;
    target.verificationNote = '';
  }
  try {
    saveChange(source, data, owner, role === 'owner' ? 'admin:promote-owner' : 'admin:demote-owner', `@${target.login}`);
  } catch (err) {
    return res.status(500).json({ error: `Не удалось сохранить базу: ${err.message}` });
  }
  res.json({ ok: true, role, account: accountDetail(data, target) });
});

app.post('/api/accounts/:id/sessions/revoke', requireAuth, requireCsrf, async (req, res) => {
  if (!(await ensureUnlocked(res))) return;
  const ctx = loadWritable(req, res);
  if (!ctx) return;
  const { source, data, owner } = ctx;
  const target = data.store.users.find((item) => item.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'Аккаунт не найден' });
  const revoked = revokeUserSessions(data.store, target.id);
  try {
    saveChange(source, data, owner, 'admin:revoke-sessions', `@${target.login} · снято: ${revoked}`);
  } catch (err) {
    return res.status(500).json({ error: `Не удалось сохранить базу: ${err.message}` });
  }
  res.json({ ok: true, sessionsRevoked: revoked, account: accountDetail(data, target) });
});

app.patch('/api/accounts/:id', requireAuth, requireCsrf, async (req, res) => {
  if (!(await ensureUnlocked(res))) return;
  const ctx = loadWritable(req, res);
  if (!ctx) return;
  const { source, data, owner } = ctx;
  const target = data.store.users.find((item) => item.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'Аккаунт не найден' });
  const patch = req.body && typeof req.body === 'object' ? req.body : {};
  const has = (key) => Object.prototype.hasOwnProperty.call(patch, key);
  const changed = [];

  if (has('name')) {
    const next = cleanAdminText(patch.name, 60);
    target.name = next || target.login;
    changed.push('name');
  }
  if (has('login')) {
    const next = cleanAdminText(patch.login, 32).toLowerCase();
    if (!/^[a-z0-9_.-]{3,32}$/.test(next)) {
      return res.status(400).json({ error: 'Логин: 3–32 символа, латиница, цифры, _ . -' });
    }
    const clash = data.store.users.some((item) => item.id !== target.id && (
      String(item.login || '').toLowerCase() === next || String(item.username || '').toLowerCase() === next
    ));
    if (clash) return res.status(409).json({ error: 'Этот логин уже занят' });
    if (String(target.username || '').toLowerCase() === String(target.login || '').toLowerCase()) {
      target.username = next;
    }
    for (const entry of moderationOf(data.social).bannedUsers) {
      if (entry.userId === target.id) entry.login = next;
    }
    target.login = next;
    changed.push('login');
  }
  if (has('username')) {
    const next = cleanAdminText(patch.username, 24).toLowerCase();
    if (next && !/^[a-z0-9_.-]{3,24}$/.test(next)) {
      return res.status(400).json({ error: 'Юзернейм: 3–24 символа, латиница, цифры, _ . -' });
    }
    if (next && data.store.users.some((item) => item.id !== target.id && (
      String(item.username || '').toLowerCase() === next || String(item.login || '').toLowerCase() === next
    ))) {
      return res.status(409).json({ error: 'Этот юзернейм уже занят' });
    }
    target.username = next || target.login;
    changed.push('username');
  }
  if (has('email')) {
    const next = cleanAdminText(patch.email, 200).toLowerCase();
    if (next && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next)) {
      return res.status(400).json({ error: 'Некорректный e-mail' });
    }
    if (next && data.store.users.some((item) => item.id !== target.id && String(item.email || '').toLowerCase() === next)) {
      return res.status(409).json({ error: 'Этот e-mail уже используется' });
    }
    target.email = next;
    changed.push('email');
  }
  if (has('status')) {
    target.status = cleanAdminText(patch.status, 160);
    changed.push('status');
  }
  if (has('bio')) {
    target.bio = cleanAdminText(patch.bio, 600);
    changed.push('bio');
  }
  if (has('birthDate')) {
    const next = cleanAdminText(patch.birthDate, 10);
    if (next) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(next)) {
        return res.status(400).json({ error: 'Дата рождения должна быть в формате ГГГГ-ММ-ДД' });
      }
      const date = new Date(`${next}T00:00:00Z`);
      if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== next) {
        return res.status(400).json({ error: 'Некорректная дата рождения' });
      }
    }
    target.birthDate = next;
    changed.push('birthDate');
  }
  if (has('gender')) {
    const next = cleanAdminText(patch.gender, 10).toLowerCase();
    if (next && !['male', 'female', 'other'].includes(next)) {
      return res.status(400).json({ error: 'Неизвестный гендер' });
    }
    target.gender = next;
    changed.push('gender');
  }
  if (has('avatar')) {
    const next = cleanAdminText(patch.avatar, 600);
    if (next && !/^https?:\/\//i.test(next)) {
      return res.status(400).json({ error: 'Аватар должен быть ссылкой http(s)' });
    }
    target.avatar = next;
    changed.push('avatar');
  }

  if (!changed.length) return res.status(400).json({ error: 'Нет полей для изменения' });
  if (target.id === req.adminSession.ownerId) req.adminSession.login = target.login;
  try {
    saveChange(source, data, owner, 'admin:edit-account', `@${target.login} · поля: ${[...new Set(changed)].join(', ')}`);
  } catch (err) {
    return res.status(500).json({ error: `Не удалось сохранить базу: ${err.message}` });
  }
  res.json({ ok: true, account: accountDetail(data, target) });
});

app.post('/api/accounts/:id/note', requireAuth, requireCsrf, async (req, res) => {
  if (!(await ensureUnlocked(res))) return;
  const ctx = loadWritable(req, res);
  if (!ctx) return;
  const { source, data, owner } = ctx;
  const target = data.store.users.find((item) => item.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'Аккаунт не найден' });
  const note = cleanAdminText(req.body && req.body.note, 240);
  target.moderationNote = note;
  try {
    saveChange(source, data, owner, 'admin:note', `@${target.login}${note ? ` — ${note}` : ' · заметка очищена'}`);
  } catch (err) {
    return res.status(500).json({ error: `Не удалось сохранить базу: ${err.message}` });
  }
  res.json({ ok: true, note, account: accountDetail(data, target) });
});

app.delete('/api/accounts/:id', requireAuth, requireCsrf, async (req, res) => {
  if (!(await ensureUnlocked(res))) return;
  const ctx = loadWritable(req, res);
  if (!ctx) return;
  const { source, data, owner } = ctx;
  const target = data.store.users.find((item) => item.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'Аккаунт не найден' });
  if (target.role === 'owner') return res.status(400).json({ error: 'Аккаунт владельца нельзя удалить' });
  const confirmLogin = String((req.body && req.body.confirmLogin) || '').trim().toLowerCase();
  if (confirmLogin !== String(target.login || '').toLowerCase()) {
    return res.status(400).json({ error: 'Подтвердите удаление: введите логин аккаунта' });
  }
  const deletedLogin = target.login;
  const userData = (data.store.userData && data.store.userData[target.id]) || {};
  const uploads = Array.isArray(userData.uploads) ? userData.uploads.slice() : [];

  const social = data.social;
  social.messages = (social.messages || []).filter((item) => item && item.from !== target.id && item.to !== target.id);
  social.friendRequests = (social.friendRequests || []).filter((item) => item && item.from !== target.id && item.to !== target.id);
  social.friendships = (social.friendships || []).filter((item) => item && item.a !== target.id && item.b !== target.id);
  social.sharedTracks = (social.sharedTracks || []).filter((item) => {
    if (!item || item.ownerId === target.id) return false;
    if (Array.isArray(item.likedBy)) item.likedBy = item.likedBy.filter((id) => id !== target.id);
    if (Array.isArray(item.comments)) item.comments = item.comments.filter((comment) => comment && comment.userId !== target.id);
    return true;
  });
  const mod = moderationOf(social);
  mod.bannedUsers = mod.bannedUsers.filter((entry) => entry.userId !== target.id);
  if (mod.featuredSharedId && !social.sharedTracks.some((item) => item.id === mod.featuredSharedId)) {
    mod.featuredSharedId = '';
  }
  revokeUserSessions(data.store, target.id);
  data.store.users = data.store.users.filter((item) => item.id !== target.id);
  if (data.store.userData) delete data.store.userData[target.id];

  try {
    saveChange(source, data, owner, 'admin:delete-user', `@${deletedLogin}`);
  } catch (err) {
    return res.status(500).json({ error: `Не удалось сохранить базу: ${err.message}` });
  }
  for (const upload of uploads) {
    if (!upload || !upload.audio || !String(upload.audio).startsWith('/uploads/')) continue;
    fs.promises.unlink(path.join(source.dir, 'uploads', path.basename(upload.audio))).catch(() => {});
  }
  res.json({ ok: true, login: deletedLogin });
});

app.get('/api/export', requireAuth, async (req, res) => {
  const source = findSource(req.adminSession.sourceId);
  if (!source) return res.status(410).json({ error: 'Источник базы больше недоступен' });
  let data;
  try {
    data = readSource(source);
  } catch (err) {
    return res.status(500).json({ error: `Не удалось прочитать базу: ${err.message}` });
  }
  const online = onlineData(data.store);
  const bans = bannedMap(data.store, data.social);
  const accounts = filterAccounts(
    data.store.users.map((user) => summarize(user, data.store, data.social, online, bans)),
    req.query || {}
  );
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  if (String(req.query.format || 'csv') === 'json') {
    const detailed = accounts.map((summary) => {
      const user = data.store.users.find((item) => item.id === summary.id);
      return user ? detailOf(user, data.store, data.social, online, bans) : summary;
    });
    const payload = {
      app: 'Nothing Admin Panel',
      exportedAt: new Date().toISOString(),
      source: { label: source.label, dir: source.dir },
      stats: sourceStats(accounts),
      accounts: detailed
    };
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="nothing-accounts-${stamp}.json"`);
    return res.send(JSON.stringify(payload, null, 2));
  }
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="nothing-accounts-${stamp}.csv"`);
  res.send(toCsv(accounts));
});

app.use('/api', (req, res) => res.status(404).json({ error: 'Не найдено' }));
app.use((err, req, res, next) => {
  console.error('[admin]', err.message);
  if (res.headersSent) return next(err);
  res.status(err.type === 'entity.too.large' ? 413 : 500).json({ error: 'Ошибка сервера' });
});

const cleanup = setInterval(() => {
  const now = Date.now();
  for (const [token, session] of sessions) if (session.exp <= now) sessions.delete(token);
  for (const [key, entry] of attempts) if (entry.resetAt <= now) attempts.delete(key);
}, 60 * 1000);
cleanup.unref();

const server = app.listen(port, '127.0.0.1', () => {
  console.log('');
  console.log('  Nothing Admin Panel');
  console.log('  http://127.0.0.1:' + port);
  for (const source of sources) console.log('  База: ' + source.label + ' — ' + source.dir);
  console.log('  Пароли и токены не отображаются. Изменения — только при закрытом Nothing.');
  console.log('');
});
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Порт ${port} занят. Запустите с --port 45874.`);
  } else {
    console.error(err.message);
  }
  process.exit(1);
});

function shutdown() {
  clearInterval(cleanup);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1000);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
