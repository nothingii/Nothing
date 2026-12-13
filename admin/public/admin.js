'use strict';

/* Nothing Admin Panel — owner-only local console */

const ICONS = {
  refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.34 5.66"/><path d="M20 4v7h-7"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 19h16"/></svg>',
  logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5"/><path d="M15 12H3"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/></svg>',
  warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 4.2 2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12"/><path d="M18 6 6 18"/></svg>',
  chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>',
  key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="15" r="4"/><path d="m11 12 9-9"/><path d="m17 6 3 3"/><path d="m14 9 3 3"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.7 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.2"/><path d="M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a10 10 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="m3 3 18 18"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4.5 4.5L19 6"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z"/><path d="m9 12 2 2 4-4"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
  music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h10"/><path d="M18 7h2"/><circle cx="16" cy="7" r="2"/><path d="M4 17h2"/><path d="M10 17h10"/><circle cx="8" cy="17" r="2"/></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1.2 1.2"/><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1.2-1.2"/></svg>',
  flag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4"/><path d="M5 5h11l-2 3 2 3H5"/></svg>',
  activity: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h4l2.5-7 5 14L17 12h4"/></svg>'
};

const state = {
  session: null,
  sources: [],
  lastSourceId: '',
  accounts: [],
  stats: null,
  selectedId: '',
  selected: null,
  locked: false,
  loading: false,
  requestSeq: 0,
  detailSeq: 0,
  refreshTimer: null,
  searchTimer: null,
  lastFocus: null
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const numberFmt = new Intl.NumberFormat('ru-RU');
const dateFmt = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: 'short', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const timeFmt = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

let dom = {};

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function esc(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (char) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]
  ));
}

function icon(name) {
  return `<span class="icon">${ICONS[name] || ''}</span>`;
}

function hydrateIcons(root = document) {
  for (const node of $$('[data-icon]', root)) {
    if (node.dataset.hydrated === '1') continue;
    node.innerHTML = ICONS[node.dataset.icon] || '';
    node.dataset.hydrated = '1';
  }
}

function plural(count, one, few, many) {
  const n = Math.abs(Number(count) || 0) % 100;
  const n10 = n % 10;
  if (n > 10 && n < 20) return many;
  if (n10 > 1 && n10 < 5) return few;
  if (n10 === 1) return one;
  return many;
}

function fmtNumber(value) {
  const number = Number(value) || 0;
  return numberFmt.format(number);
}

function fmtDate(value) {
  const ms = Number(value) || 0;
  return ms ? dateFmt.format(new Date(ms)) : '—';
}

function fmtDateTime(value) {
  const ms = Number(value) || 0;
  return ms ? dateTimeFmt.format(new Date(ms)) : '—';
}

function timeAgo(value) {
  const ms = Number(value) || 0;
  if (!ms) return '—';
  const diff = Math.max(0, Date.now() - ms);
  if (diff < 45 * 1000) return 'только что';
  if (diff < 60 * 60 * 1000) return `${Math.floor(diff / 60000)} мин назад`;
  if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / 3600000)} ч назад`;
  if (diff < 30 * 24 * 60 * 60 * 1000) return `${Math.floor(diff / 86400000)} дн назад`;
  return fmtDate(ms);
}

function formatDuration(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  if (!total) return '0 мин';
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (!hours) return `${minutes} мин`;
  if (!minutes) return `${hours} ч`;
  return `${hours} ч ${minutes} мин`;
}

function initials(name) {
  const clean = String(name || '').trim();
  if (!clean) return '?';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (Array.from(parts[0])[0] + Array.from(parts[1])[0]).toUpperCase();
  return Array.from(parts[0]).slice(0, 2).join('').toUpperCase();
}

function avatarIndex(id) {
  let hash = 0;
  for (const char of String(id || '')) hash = ((hash * 31) + char.charCodeAt(0)) >>> 0;
  return hash % 8;
}

function avatarMarkup(account, large = false) {
  const label = initials(account.nickname || account.name || account.login);
  return `<span class="avatar avatar--${avatarIndex(account.id)}${large ? ' avatar--lg' : ''}" aria-hidden="true">${esc(label)}</span>`;
}

function badge(text, tone = 'muted', dot = false) {
  return `<span class="badge badge--${tone}">${dot ? '<span class="dot"></span>' : ''}${esc(text)}</span>`;
}

function providerLabel(provider) {
  const value = String(provider || 'local');
  const labels = { local: 'Локальный', google: 'Google', github: 'GitHub', yandex: 'Яндекс', telegram: 'Telegram', vk: 'VK' };
  return labels[value] || (value.charAt(0).toUpperCase() + value.slice(1));
}

function verificationLabel(status) {
  const labels = {
    none: 'не запрашивалась',
    owner: 'владелец',
    pending: 'на проверке',
    approved: 'подтверждён',
    rejected: 'отклонён'
  };
  return labels[String(status || 'none')] || String(status || '—');
}

function genderLabel(value) {
  const labels = { male: 'Мужской', female: 'Женский', other: 'Другой', m: 'Мужской', f: 'Женский' };
  return labels[String(value || '').toLowerCase()] || (value || '—');
}

function accountBadges(account) {
  const parts = [];
  if (account.role === 'owner') parts.push(badge('Владелец', 'owner'));
  if (account.online) parts.push(badge('онлайн', 'online', true));
  if (account.banned) parts.push(badge('заблокирован', 'banned', true));
  if (account.verified && account.role !== 'owner') parts.push(badge('подтверждён', 'verified'));
  if (!account.password.set) parts.push(badge('без пароля', 'warn'));
  return parts.join('');
}

async function api(path, options = {}) {
  const headers = new Headers(options.headers || {});
  let body = options.body;
  if (body !== undefined && body !== null && typeof body !== 'string') {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(body);
  }
  const method = options.method || 'GET';
  if (method !== 'GET' && method !== 'HEAD' && state.session && state.session.csrf) {
    headers.set('X-CSRF-Token', state.session.csrf);
  }
  const response = await fetch(path, {
    method,
    headers,
    body,
    credentials: 'same-origin',
    cache: 'no-store'
  });
  let data = null;
  const type = response.headers.get('content-type') || '';
  if (type.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }
  if (!response.ok) {
    const error = new ApiError((data && data.error) || `Ошибка ${response.status}`, response.status);
    if (response.status === 401 && state.session) expireSession();
    throw error;
  }
  return data;
}

/* ---------- views ---------- */

function hydrateStatic() {
  hydrateIcons();
}

function renderSources(sources) {
  const current = state.lastSourceId;
  const items = sources.map((source, index) => {
    const checked = current ? source.id === current : index === 0;
    return `
      <label class="source">
        <input type="radio" name="source" value="${esc(source.id)}"${checked ? ' checked' : ''}>
        <span class="source__dot" aria-hidden="true"></span>
        <span class="source__body">
          <span class="source__label">${esc(source.label)}</span>
          <span class="source__hint">Зашифрованная база Nothing · только локально</span>
        </span>
      </label>`;
  }).join('');

  dom.sourcePicker.innerHTML = `<legend class="field__label">База данных</legend>${
    items || '<p class="source-picker__empty">Базы не найдены. Запустите панель с параметром <code>--data</code>.</p>'
  }`;
  const submit = $('#login-submit');
  if (submit) submit.disabled = sources.length === 0;
}

function showLogin(message = '') {
  stopAutoRefresh();
  state.session = null;
  closeDrawer(true);
  dom.loginView.hidden = false;
  dom.appView.hidden = true;
  document.title = 'Вход · Nothing Admin';
  renderSources(state.sources);
  if (message) {
    dom.loginError.textContent = message;
    dom.loginError.hidden = false;
  } else {
    dom.loginError.hidden = true;
    dom.loginError.textContent = '';
  }
  dom.loginPassword.value = '';
  setTimeout(() => {
    if (!dom.loginView.hidden) dom.loginName.focus({ preventScroll: true });
  }, 40);
}

function applySession(session) {
  state.session = session;
  state.locked = Boolean(session.locked);
  if (Array.isArray(session.sources) && session.sources.length) state.sources = session.sources;

  if (!session.authenticated) {
    showLogin();
    return;
  }

  state.lastSourceId = session.source ? session.source.id : state.lastSourceId;
  dom.loginView.hidden = true;
  dom.appView.hidden = false;
  dom.loginError.hidden = true;
  dom.ownerLabel.textContent = session.owner ? `@${session.owner.login}` : '';
  dom.sourceLabel.textContent = session.source ? session.source.label : '';
  dom.sourceLabel.title = session.source ? session.source.dir || '' : '';
  dom.footerSource.textContent = session.source && session.source.dir ? `Данные: ${session.source.dir}` : '';
  document.title = 'Аккаунты · Nothing Admin';
  setLocked(session.locked);
  startAutoRefresh();
  loadAccounts();
}

function expireSession() {
  const message = 'Сессия панели истекла. Войдите снова.';
  if (!state.session) return;
  showLogin(message);
  toast(message, 'warn');
}

function setLocked(locked) {
  state.locked = Boolean(locked);
  if (!dom.lockBanner) return;
  dom.lockBanner.hidden = !state.locked;
  dom.lockPill.classList.toggle('pill--warn', state.locked);
  dom.lockPill.classList.toggle('pill--ok', !state.locked);
  dom.lockPillText.textContent = state.locked ? 'Nothing запущена' : 'Nothing закрыта';
  dom.lockPill.title = state.locked
    ? 'Nothing запущена: изменение паролей заблокировано'
    : 'Nothing закрыта: можно менять пароли';

  const form = $('#reset-form');
  if (form) {
    for (const field of $$('input, button', form)) field.disabled = state.locked;
    const notice = $('#reset-locked-notice');
    if (notice) notice.hidden = !state.locked;
  }

  for (const field of $$('[data-manage] input, [data-manage] textarea, [data-manage] select')) {
    field.disabled = state.locked;
  }
  for (const button of $$('[data-manage] button')) {
    button.disabled = state.locked || button.dataset.blocked === '1';
  }
  const manageNotice = $('[data-manage-locked]');
  if (manageNotice) manageNotice.hidden = !state.locked;
}

/* ---------- login ---------- */

async function handleLogin(event) {
  event.preventDefault();
  const source = dom.sourcePicker.querySelector('input[name="source"]:checked');
  const login = dom.loginName.value.trim();
  const password = dom.loginPassword.value;

  dom.loginError.hidden = true;
  if (!source) {
    showLoginError('Не найдена база данных. Перезапустите панель с параметром --data.');
    return;
  }
  if (!login || !password) {
    showLoginError('Введите логин и пароль владельца.');
    return;
  }

  const button = dom.loginSubmit;
  state.lastSourceId = source.value;
  setBusy(button, true);
  try {
    const session = await api('/api/login', {
      method: 'POST',
      body: { source: source.value, login, password }
    });
    state.lastSourceId = session.source ? session.source.id : source.value;
    dom.loginPassword.value = '';
    applySession(session);
    toast(`Вход выполнен: @${session.owner.login}`, 'ok');
  } catch (error) {
    if (error.status !== 401) showLoginError(error.message);
    else showLoginError('Неверный логин или пароль владельца.');
    dom.loginPassword.focus();
    dom.loginPassword.select();
  } finally {
    setBusy(button, false);
    if (state.sources.length === 0) button.disabled = true;
  }
}

function showLoginError(message) {
  dom.loginError.textContent = message;
  dom.loginError.hidden = false;
}

async function handleLogout() {
  try {
    await api('/api/logout', { method: 'POST' });
  } catch (error) {
    if (error.status !== 401) toast(error.message, 'error');
  }
  state.session = null;
  showLogin();
  toast('Вы вышли из панели', 'ok');
}

/* ---------- accounts ---------- */

function filterParams() {
  const params = new URLSearchParams();
  const query = dom.searchInput.value.trim();
  if (query) params.set('q', query);
  if (dom.roleFilter.value !== 'all') params.set('role', dom.roleFilter.value);
  if (dom.statusFilter.value !== 'all') params.set('status', dom.statusFilter.value);
  if (dom.sortFilter.value !== 'created-desc') params.set('sort', dom.sortFilter.value);
  return params;
}

async function loadAccounts(options = {}) {
  if (!state.session || !state.session.authenticated) return;
  const seq = ++state.requestSeq;
  const silent = Boolean(options.silent);
  state.loading = true;
  dom.panel.classList.add('is-loading');
  dom.panel.setAttribute('aria-busy', 'true');

  try {
    const data = await api(`/api/accounts?${filterParams().toString()}`);
    if (seq !== state.requestSeq) return;
    state.accounts = data.accounts || [];
    state.stats = data.stats || null;
    setLocked(data.locked);
    renderStats(data.stats);
    renderAccounts(data);
    dom.accountsCounter.textContent = fmtNumber(data.total);
    dom.rangeLabel.textContent = rangeText(data);
    dom.updatedLabel.textContent = `Обновлено в ${timeFmt.format(new Date(data.generatedAt || Date.now()))} · автообновление 60 с`;
    if (data.source) {
      dom.sourceLabel.textContent = data.source.label;
      dom.sourceLabel.title = data.source.dir || '';
      dom.footerSource.textContent = `Данные: ${data.source.dir}`;
    }
  } catch (error) {
    if (error.status === 401) return;
    if (!silent) toast(error.message, 'error');
  } finally {
    if (seq === state.requestSeq) {
      state.loading = false;
      dom.panel.classList.remove('is-loading');
      dom.panel.removeAttribute('aria-busy');
    }
  }
}

function rangeText(data) {
  if (!data.total) return 'В базе пока нет аккаунтов';
  if (data.filtered === data.total) return `Все ${fmtNumber(data.total)} ${plural(data.total, 'аккаунт', 'аккаунта', 'аккаунтов')}`;
  let text = `Найдено ${fmtNumber(data.filtered)} из ${fmtNumber(data.total)} ${plural(data.total, 'аккаунт', 'аккаунта', 'аккаунтов')}`;
  if (data.shown < data.filtered) text += ` · показаны первые ${fmtNumber(data.shown)}`;
  return text;
}

function renderStats(stats) {
  const source = stats || { total: 0, online: 0, owners: 0, banned: 0, oauth: 0, verified: 0, pending: 0 };
  const cards = [
    ['Всего аккаунтов', source.total, 'accent'],
    ['Онлайн', source.online, 'ok'],
    ['Владельцы', source.owners, 'warn'],
    ['Заблокированы', source.banned, 'danger'],
    ['OAuth', source.oauth, 'info'],
    ['Проверены', source.verified, 'ok'],
    ['На проверке', source.pending, 'warn']
  ];
  dom.stats.innerHTML = cards.map(([label, value, tone]) => `
    <div class="stat stat--${tone}">
      <span class="stat__label">${esc(label)}</span>
      <span class="stat__value">${fmtNumber(value)}</span>
    </div>`).join('');
}

function statusBadges(account) {
  const parts = [];
  if (account.banned) parts.push(badge('заблокирован', 'banned', true));
  if (account.online) parts.push(badge('онлайн', 'online', true));
  else parts.push(badge('офлайн', 'muted', true));
  if (account.verified) parts.push(badge('галочка', 'verified'));
  return `<div class="badges">${parts.join('')}</div>`;
}

function renderAccounts(data) {
  const accounts = data.accounts || [];
  if (!accounts.length) {
    dom.tableWrap.hidden = true;
    dom.accountsEmpty.hidden = false;
    dom.accountsBody.innerHTML = '';
    return;
  }
  dom.tableWrap.hidden = false;
  dom.accountsEmpty.hidden = true;
  dom.accountsBody.innerHTML = accounts.map((account) => {
    const name = account.nickname || account.login;
    const email = account.email || '';
    return `
      <tr class="account-row" tabindex="0" data-id="${esc(account.id)}" aria-label="Открыть аккаунт ${esc(name)}">
        <td class="cell-account">
          ${avatarMarkup(account)}
          <span class="cell-account__text">
            <span class="cell-account__name" title="${esc(name)}">${esc(name)}</span>
            <span class="cell-account__login">@${esc(account.login)}</span>
          </span>
        </td>
        <td class="cell-email col-email${email ? '' : ' is-empty'}" title="${esc(email)}">${esc(email || '—')}</td>
        <td class="cell-role col-role">${account.role === 'owner' ? badge('Владелец', 'owner') : badge('Пользователь', 'muted')}</td>
        <td class="cell-provider col-provider">${esc(providerLabel(account.provider))}</td>
        <td class="cell-status col-status">${statusBadges(account)}</td>
        <td class="cell-password col-password">${account.password.set ? badge('задан', 'ok') : badge('не задан', 'warn')}</td>
        <td class="cell-plays col-plays">${fmtNumber(account.stats.plays)}</td>
        <td class="cell-created col-created" title="${esc(fmtDateTime(account.createdAt))}">${esc(fmtDate(account.createdAt))}</td>
        <td class="cell-chevron col-chevron">${icon('chevron')}</td>
      </tr>`;
  }).join('');
}

/* ---------- drawer ---------- */

function drawerSkeleton() {
  return `
    <div class="drawer__head">
      <span class="avatar avatar--lg avatar--0" aria-hidden="true">·</span>
      <div class="drawer__id">
        <div class="drawer-skeleton">
          <span class="skeleton"></span>
          <span class="skeleton"></span>
          <span class="skeleton"></span>
        </div>
      </div>
      <button class="btn btn--icon drawer__close" type="button" data-close-drawer aria-label="Закрыть">${icon('close')}</button>
    </div>`;
}

async function openAccount(id) {
  if (!id) return;
  state.selectedId = id;
  state.selected = null;
  const seq = ++state.detailSeq;
  state.lastFocus = document.activeElement;
  dom.drawerLayer.hidden = false;
  document.body.classList.add('is-locked');
  dom.appView.inert = true;
  dom.drawerContent.innerHTML = drawerSkeleton();
  dom.drawer.focus({ preventScroll: true });

  try {
    const data = await api(`/api/accounts/${encodeURIComponent(id)}`);
    if (seq !== state.detailSeq) return;
    state.selected = data.account;
    renderDrawer(data);
    setLocked(data.locked);
  } catch (error) {
    if (seq !== state.detailSeq) return;
    if (error.status === 401) return;
    dom.drawerContent.innerHTML = `
      <div class="drawer__head">
        <div class="drawer__id"><h2 class="drawer__name" id="drawer-title">Аккаунт</h2></div>
        <button class="btn btn--icon drawer__close" type="button" data-close-drawer aria-label="Закрыть">${icon('close')}</button>
      </div>
      <div class="drawer-error">
        <p>${esc(error.message)}</p>
        <button class="btn btn--sm" type="button" data-retry="${esc(id)}">Повторить</button>
      </div>`;
  }
}

function closeDrawer(silent = false) {
  if (dom.drawerLayer.hidden) return;
  state.detailSeq += 1;
  state.selectedId = '';
  state.selected = null;
  dom.drawerLayer.hidden = true;
  dom.drawerContent.innerHTML = '';
  dom.appView.inert = false;
  document.body.classList.remove('is-locked');
  if (!silent && state.lastFocus && typeof state.lastFocus.focus === 'function') {
    try {
      state.lastFocus.focus({ preventScroll: true });
    } catch {
      // фокус больше не доступен
    }
  }
  state.lastFocus = null;
}

function fact(label, value, extraClass = '') {
  return `<div class="fact ${extraClass}"><span class="fact__label">${esc(label)}</span><span class="fact__value">${value}</span></div>`;
}

function kvRow(label, value, options = {}) {
  const empty = value === '' || value == null || value === '—';
  return `<div class="kv__row"><dt>${esc(label)}</dt><dd class="${[
    empty ? 'is-empty' : '',
    options.pre ? 'is-pre' : ''
  ].filter(Boolean).join(' ')}">${empty ? '—' : (options.raw ? value : esc(value))}</dd></div>`;
}

function formatSetting(value) {
  if (Array.isArray(value)) return value.length ? value.map((item) => String(item)).join(', ') : '—';
  if (value === true) return 'да';
  if (value === false) return 'нет';
  if (value == null || value === '') return '—';
  if (typeof value === 'object') return '[объект]';
  return String(value);
}

function actionButton(label, action, options = {}) {
  const classes = ['btn', 'btn--sm'];
  if (options.tone) classes.push(`btn--${options.tone}`);
  const attrs = [
    'type="button"',
    `data-action="${esc(action)}"`,
    options.disabled ? 'data-blocked="1" disabled' : '',
    options.title ? `title="${esc(options.title)}"` : ''
  ].filter(Boolean).join(' ');
  return `<button class="${classes.join(' ')}" ${attrs}>${label}</button>`;
}

function managementSection(account) {
  const mod = account.moderation || {};
  const sessionOwner = state.session && state.session.owner;
  const isSelf = Boolean(sessionOwner && sessionOwner.id === account.id);
  const isOwner = account.role === 'owner';
  const pending = mod.verificationStatus === 'pending';

  const lockedNotice = `
    <div class="notice notice--warn" data-manage-locked ${state.locked ? '' : 'hidden'}>
      ${icon('warn')}
      <span>Nothing запущена. Закройте приложение, чтобы управлять аккаунтом — иначе возможен конфликт записи.</span>
    </div>`;

  const banCard = isOwner ? `
    <div class="manage-card">
      <div class="manage-card__head">
        <strong>Блокировка</strong>
        ${badge('недоступно', 'muted')}
      </div>
      <p class="manage-note">Владельца нельзя заблокировать. Сначала снимите роль.</p>
    </div>` : account.banned ? `
    <div class="manage-card">
      <div class="manage-card__head">
        <strong>Блокировка</strong>
        ${badge('заблокирован', 'banned', true)}
      </div>
      <p class="manage-note">${mod.banCreatedAt ? `Заблокирован ${esc(fmtDateTime(mod.banCreatedAt))}.` : 'Аккаунт заблокирован.'}${
        mod.banReason ? ` Причина: ${esc(mod.banReason)}.` : ''
      }</p>
      <div class="manage-actions">
        ${actionButton('Разблокировать', 'unban', { tone: 'ok' })}
      </div>
    </div>` : `
    <div class="manage-card">
      <div class="manage-card__head">
        <strong>Блокировка</strong>
        ${badge('активен', 'ok', true)}
      </div>
      <form class="manage-form" data-manage-form="ban">
        <label class="field field--tight">
          <span class="field__label">Причина (необязательно)</span>
          <input name="reason" type="text" maxlength="240" autocomplete="off" spellcheck="false" placeholder="Например: спам">
        </label>
        <p class="manage-note">Блокировка сразу снимет все активные сессии.</p>
        <div class="manage-actions">
          <button class="btn btn--sm btn--danger" type="submit">Заблокировать аккаунт</button>
        </div>
      </form>
    </div>`;

  const verifyCard = `
    <div class="manage-card">
      <div class="manage-card__head">
        <strong>Верификация</strong>
        ${account.verified ? badge('галочка', 'verified') : badge('без галочки', 'muted')}
      </div>
      <p class="manage-note">Статус заявки: ${esc(verificationLabel(mod.verificationStatus))}.${
        mod.verificationRequestedAt ? ` Запрошена ${esc(fmtDateTime(mod.verificationRequestedAt))}.` : ''
      }</p>
      <div class="manage-actions">
        ${account.verified
          ? actionButton('Снять галочку', 'unverify', {
            tone: 'danger',
            disabled: isOwner,
            title: isOwner ? 'У владельца нельзя убрать верификацию' : ''
          })
          : actionButton('Выдать галочку', 'verify', { tone: 'ok' })}
      </div>
      ${pending ? `
        <form class="manage-form" data-manage-form="verification">
          <label class="field field--tight">
            <span class="field__label">Комментарий к заявке${mod.verificationRequestType ? ` · ${esc(mod.verificationRequestType)}` : ''}</span>
            <textarea name="note" rows="2" maxlength="240" placeholder="Необязательно"></textarea>
          </label>
          <div class="manage-actions">
            <button class="btn btn--sm btn--ok" type="submit" name="decision" value="approve">Одобрить заявку</button>
            <button class="btn btn--sm btn--danger" type="submit" name="decision" value="reject">Отклонить</button>
          </div>
        </form>` : '<p class="manage-note">Активной заявки нет.</p>'}
    </div>`;

  const roleCard = `
    <div class="manage-card">
      <div class="manage-card__head">
        <strong>Роль и сессии</strong>
        ${isOwner ? badge('владелец', 'owner') : badge('пользователь', 'muted')}
      </div>
      <div class="manage-actions">
        ${isOwner
          ? actionButton('Снять владельца', 'demote', {
            tone: 'danger',
            disabled: isSelf,
            title: isSelf ? 'Нельзя менять роль текущего владельца панели' : ''
          })
          : actionButton('Сделать владельцем', 'promote', { tone: 'accent' })}
        ${actionButton(`Снять сессии · ${fmtNumber(account.sessions.active)}`, 'revoke', {
          disabled: account.sessions.active === 0,
          title: account.sessions.active ? 'Разлогинить аккаунт на всех устройствах' : 'Активных сессий нет'
        })}
      </div>
      <p class="manage-note">Роль «Владелец» даёт доступ к модерации Nothing. Снятие сессий разлогинит все устройства.</p>
    </div>`;

  return `
    <section class="dsec" data-manage aria-label="Управление аккаунтом">
      <div class="dsec__head">
        <h3 class="dsec__title">Управление</h3>
        <span class="dsec__hint">Все действия пишутся в аудит</span>
      </div>
      ${lockedNotice}
      <div class="manage-grid">${banCard}${verifyCard}${roleCard}</div>

      <h4 class="manage-title">Профиль</h4>
      <form class="manage-form" data-manage-form="profile">
        <div class="manage-fields">
          <label class="field">
            <span class="field__label">Ник</span>
            <input name="name" type="text" maxlength="60" value="${esc(account.name || '')}" autocomplete="off">
          </label>
          <label class="field">
            <span class="field__label">Логин</span>
            <input name="login" type="text" maxlength="32" value="${esc(account.login || '')}" autocomplete="off" spellcheck="false">
          </label>
          <label class="field">
            <span class="field__label">Username</span>
            <input name="username" type="text" maxlength="24" value="${esc(account.profile.username || '')}" autocomplete="off" spellcheck="false">
          </label>
          <label class="field">
            <span class="field__label">E-mail</span>
            <input name="email" type="email" maxlength="200" value="${esc(account.profile.email || '')}" autocomplete="off">
          </label>
          <label class="field">
            <span class="field__label">Статус</span>
            <input name="status" type="text" maxlength="160" value="${esc(account.profile.status || '')}" autocomplete="off">
          </label>
          <label class="field">
            <span class="field__label">Дата рождения</span>
            <input name="birthDate" type="date" value="${esc(account.profile.birthDate || '')}">
          </label>
          <label class="field">
            <span class="field__label">Пол</span>
            <select name="gender">
              <option value=""${account.profile.gender ? '' : ' selected'}>Не указан</option>
              <option value="male"${account.profile.gender === 'male' ? ' selected' : ''}>Мужской</option>
              <option value="female"${account.profile.gender === 'female' ? ' selected' : ''}>Женский</option>
              <option value="other"${account.profile.gender === 'other' ? ' selected' : ''}>Другой</option>
            </select>
          </label>
        </div>
        <label class="field">
          <span class="field__label">О себе</span>
          <textarea name="bio" rows="3" maxlength="600">${esc(account.profile.bio || '')}</textarea>
        </label>
        <div class="manage-actions">
          <button class="btn btn--sm btn--accent" type="submit">Сохранить профиль</button>
        </div>
      </form>

      <h4 class="manage-title">Заметка модерации</h4>
      <form class="manage-form" data-manage-form="note">
        <label class="field">
          <span class="field__label">Видна только в панели и модерации Nothing</span>
          <textarea name="note" rows="2" maxlength="240" placeholder="Необязательно">${esc(mod.moderationNote || '')}</textarea>
        </label>
        <div class="manage-actions">
          <button class="btn btn--sm" type="submit">Сохранить заметку</button>
        </div>
      </form>

      <div class="manage-danger">
        <div class="manage-card__head">
          <strong>Удаление аккаунта</strong>
          ${badge('необратимо', 'banned')}
        </div>
        <p class="manage-note">Удалятся профиль, сессии, библиотека, плейлисты, загрузки, сообщения, дружбы, публикации, лайки и комментарии.</p>
        ${isOwner ? '<p class="manage-note">Аккаунт владельца удалить нельзя.</p>' : `
          <form class="manage-form" data-manage-form="delete">
            <label class="field field--tight">
              <span class="field__label">Введите логин <b>@${esc(account.login)}</b> для подтверждения</span>
              <input name="confirmLogin" type="text" autocomplete="off" spellcheck="false" placeholder="${esc(account.login)}">
            </label>
            <div class="manage-actions">
              <button class="btn btn--sm btn--danger" type="submit">Удалить аккаунт</button>
            </div>
          </form>`}
      </div>
    </section>`;
}

function renderDrawer(data) {
  const account = data.account;
  const source = data.source || (state.session && state.session.source) || {};
  const moderation = account.moderation || {};
  const settings = Object.entries(account.settings || {});
  const playlists = account.playlists || [];
  const uploads = account.uploads || [];
  const integrations = account.integrations || [];
  const lockedNotice = `
    <div class="notice notice--warn" id="reset-locked-notice" hidden>
      ${icon('warn')}
      <span>Nothing запущена. Закройте приложение, чтобы сменить пароль — иначе возможен конфликт записи.</span>
    </div>`;

  dom.drawerContent.innerHTML = `
    <div class="drawer__head">
      ${avatarMarkup(account, true)}
      <div class="drawer__id">
        <h2 class="drawer__name" id="drawer-title">${esc(account.nickname || account.login)}</h2>
        <p class="drawer__login">@${esc(account.login)}${account.email ? ` · ${esc(account.email)}` : ''}</p>
        <div class="badges">${accountBadges(account)}</div>
      </div>
      <button class="btn btn--icon drawer__close" type="button" data-close-drawer aria-label="Закрыть">${icon('close')}</button>
    </div>

    <section class="dsec" aria-label="Основные данные">
      <div class="facts">
        ${fact('Регистрация', esc(fmtDateTime(account.createdAt)))}
        ${fact('Последний вход', `<span title="${esc(fmtDateTime(account.lastLoginAt))}">${esc(timeAgo(account.lastLoginAt))}</span>`)}
        ${fact('Активных сессий', `<span data-sessions-value>${fmtNumber(account.sessions.active)}</span>`)}
        ${fact('Провайдер входа', esc(providerLabel(account.provider)))}
        ${fact('Роль', account.role === 'owner' ? 'Владелец' : 'Пользователь')}
        ${fact('ID аккаунта', `<span class="fact__value--mono">${esc(account.id)}</span><button class="copy-btn" type="button" data-copy="${esc(account.id)}" aria-label="Скопировать ID">${icon('copy')}</button>`, 'fact--wide')}
      </div>
    </section>

    ${managementSection(account)}

    <section class="dsec">
      <h3 class="dsec__title">Профиль</h3>
      <dl class="kv">
        ${kvRow('E-mail', account.profile.email)}
        ${kvRow('Username', account.profile.username)}
        ${kvRow('Статус', account.profile.status)}
        ${kvRow('Дата рождения', account.profile.birthDate)}
        ${kvRow('Пол', genderLabel(account.profile.gender))}
        ${kvRow('О себе', account.profile.bio, { pre: true })}
      </dl>
    </section>

    <section class="dsec">
      <h3 class="dsec__title">Безопасность</h3>
      <div class="facts">
        ${fact('Пароль', `<span data-password-state>${account.password.set ? 'scrypt · задан' : 'не задан'}</span>`)}
        ${fact('Изменён', `<span data-password-changed>${esc(fmtDateTime(account.password.changedAt))}</span>`)}
        ${fact('Блокировка', account.banned ? 'заблокирован' : 'нет')}
        ${fact('Галочка', account.verified ? 'есть' : 'нет')}
      </div>

      <div class="reset-box">
        <div class="reset-box__head">
          <span class="reset-box__icon">${icon('key')}</span>
          <div>
            <strong>Сброс пароля</strong>
            <p>Пароль будет сохранён только как scrypt-хэш. Все активные сессии аккаунта снимутся.</p>
          </div>
        </div>
        ${lockedNotice}
        <form id="reset-form" novalidate>
          <div class="reset-grid">
            <label class="field">
              <span class="field__label">Новый пароль</span>
              <span class="pw-wrap">
                <input id="reset-password" name="password" type="password" minlength="6" maxlength="200" autocomplete="new-password" spellcheck="false" placeholder="Минимум 6 символов">
                <button class="pw-eye" type="button" data-toggle="reset-password" aria-label="Показать пароль">${icon('eye')}</button>
              </span>
            </label>
            <label class="field">
              <span class="field__label">Повторите пароль</span>
              <span class="pw-wrap">
                <input id="reset-repeat" name="repeat" type="password" minlength="6" maxlength="200" autocomplete="new-password" spellcheck="false" placeholder="Ещё раз">
                <button class="pw-eye" type="button" data-toggle="reset-repeat" aria-label="Показать пароль">${icon('eye')}</button>
              </span>
            </label>
          </div>
          <p class="form-error is-block" data-reset-error role="alert" hidden></p>
          <div class="reset-actions">
            <button class="btn btn--accent" id="reset-submit" type="submit">Сбросить пароль</button>
            <button class="btn" id="generate-password" type="button">Сгенерировать</button>
          </div>
          <p class="reset-note">Пароли, хэши и токены не передаются в браузер панели.</p>
          <div class="reset-result" role="status" hidden></div>
        </form>
      </div>
    </section>

    <section class="dsec">
      <h3 class="dsec__title">Активность</h3>
      <div class="mini">
        <div class="mini__item"><b>${fmtNumber(account.stats.plays)}</b><span>прослушиваний</span></div>
        <div class="mini__item"><b>${esc(formatDuration(account.stats.seconds))}</b><span>времени</span></div>
        <div class="mini__item"><b>${fmtNumber(account.stats.likes)}</b><span>лайков</span></div>
        <div class="mini__item"><b>${fmtNumber(account.stats.playlists)}</b><span>плейлистов</span></div>
        <div class="mini__item"><b>${fmtNumber(account.stats.history)}</b><span>в истории</span></div>
        <div class="mini__item"><b>${fmtNumber(account.stats.uploads)}</b><span>загрузок</span></div>
        <div class="mini__item"><b>${fmtNumber(account.social.friends)}</b><span>друзей</span></div>
        <div class="mini__item"><b>${fmtNumber(account.social.messagesSent)}</b><span>отправлено</span></div>
        <div class="mini__item"><b>${fmtNumber(account.social.messagesReceived)}</b><span>получено</span></div>
        <div class="mini__item"><b>${fmtNumber(account.social.sharedTracks)}</b><span>репостов</span></div>
        <div class="mini__item"><b>${fmtNumber(account.social.comments)}</b><span>комментариев</span></div>
        <div class="mini__item"><b>${fmtNumber(account.sessions.active)}</b><span>сессий</span></div>
      </div>
    </section>

    <section class="dsec">
      <h3 class="dsec__title">Плейлисты</h3>
      ${playlists.length ? `
        <ul class="list">
          ${playlists.slice(0, 20).map((playlist) => `
            <li class="list__item">
              <span class="list__title">${esc(playlist.name)}</span>
              <span class="list__meta">${fmtNumber(playlist.tracks)} ${plural(playlist.tracks, 'трек', 'трека', 'треков')} · ${esc(fmtDate(playlist.createdAt))}</span>
            </li>`).join('')}
        </ul>
        ${playlists.length > 20 ? `<p class="dsec__note">Показаны 20 из ${fmtNumber(playlists.length)}.</p>` : ''}
      ` : '<p class="dsec__note">Плейлистов нет.</p>'}
    </section>

    <section class="dsec">
      <h3 class="dsec__title">Загрузки</h3>
      ${uploads.length ? `
        <ul class="list">
          ${uploads.slice(0, 20).map((track) => `
            <li class="list__item">
              <span class="list__title">${esc(track.title)}<small>${esc(track.artist || 'Без исполнителя')}</small></span>
              <span class="list__meta">${esc(fmtDate(track.createdAt))}</span>
            </li>`).join('')}
        </ul>
        ${uploads.length > 20 ? `<p class="dsec__note">Показаны 20 из ${fmtNumber(uploads.length)}.</p>` : ''}
      ` : '<p class="dsec__note">Загруженных треков нет.</p>'}
    </section>

    <section class="dsec">
      <h3 class="dsec__title">Настройки</h3>
      ${settings.length ? `
        <dl class="settings">
          ${settings.map(([key, value]) => `<div><dt>${esc(key)}</dt><dd>${esc(formatSetting(value))}</dd></div>`).join('')}
        </dl>
      ` : '<p class="dsec__note">Настроек нет.</p>'}
    </section>

    <section class="dsec">
      <h3 class="dsec__title">Интеграции</h3>
      ${integrations.length ? `
        <div class="badges">${integrations.map((name) => badge(name, 'muted')).join('')}</div>
        <p class="dsec__note">Показаны только названия. Ключи и токены интеграций скрыты.</p>
      ` : '<p class="dsec__note">Интеграций нет.</p>'}
    </section>

    <section class="dsec">
      <h3 class="dsec__title">Модерация</h3>
      <dl class="kv">
        ${kvRow('Блокировка', account.banned ? `да · ${fmtDateTime(account.banCreatedAt)}` : 'нет')}
        ${kvRow('Верификация', verificationLabel(moderation.verificationStatus))}
        ${kvRow('Заявка', moderation.verificationRequestType || '—')}
        ${kvRow('Запрошена', fmtDateTime(moderation.verificationRequestedAt))}
        ${kvRow('Рассмотрена', fmtDateTime(moderation.verificationReviewedAt))}
        ${kvRow('Заметка модерации', moderation.moderationNote, { pre: true })}
        ${kvRow('Заметка проверки', moderation.verificationNote, { pre: true })}
      </dl>
    </section>

    <div class="drawer__foot">
      Источник: ${esc(source.label || '—')}${source.dir ? ` · <code>${esc(source.dir)}</code>` : ''}.<br>
      Панель не показывает пароли, хэши, OAuth-токены, ключи интеграций и переписку.
    </div>`;

  hydrateIcons(dom.drawerContent);
  setLocked(data.locked);
}

async function submitReset(form) {
  const passwordInput = form.querySelector('input[name="password"]');
  const repeatInput = form.querySelector('input[name="repeat"]');
  const errorBox = form.querySelector('[data-reset-error]');
  const result = form.querySelector('.reset-result');
  const submit = form.querySelector('#reset-submit');
  const password = passwordInput.value;
  const repeat = repeatInput.value;

  errorBox.hidden = true;
  errorBox.textContent = '';
  result.hidden = true;
  result.classList.remove('is-error');
  result.textContent = '';

  if (state.locked) {
    errorBox.textContent = 'Nothing запущена. Закройте приложение, чтобы изменить пароль.';
    errorBox.hidden = false;
    return;
  }
  if (password.length < 6) {
    errorBox.textContent = 'Пароль должен быть не короче 6 символов.';
    errorBox.hidden = false;
    passwordInput.focus();
    return;
  }
  if (password.length > 200) {
    errorBox.textContent = 'Пароль слишком длинный.';
    errorBox.hidden = false;
    return;
  }
  if (password !== repeat) {
    errorBox.textContent = 'Пароли не совпадают.';
    errorBox.hidden = false;
    repeatInput.focus();
    return;
  }
  if (!state.selectedId) return;

  setBusy(submit, true);
  try {
    const response = await api(`/api/accounts/${encodeURIComponent(state.selectedId)}/password`, {
      method: 'POST',
      body: { password }
    });
    passwordInput.value = '';
    repeatInput.value = '';
    setReveal(form.querySelector('[data-toggle="reset-password"]'), false);
    setReveal(form.querySelector('[data-toggle="reset-repeat"]'), false);

    result.hidden = false;
    result.classList.remove('is-error');
    result.innerHTML = `${icon('check')} Пароль <b>@${esc(response.login)}</b> обновлён. Снято сессий: <b>${fmtNumber(response.sessionsRevoked)}</b>.`;

    const stateValue = $('#reset-form [data-password-state]');
    if (stateValue) stateValue.textContent = 'scrypt · задан';
    const changedValue = $('#reset-form [data-password-changed]');
    if (changedValue) changedValue.textContent = fmtDateTime(response.changedAt);
    const sessionsValue = $('[data-sessions-value]');
    if (sessionsValue) sessionsValue.textContent = '0';

    if (state.selected) {
      state.selected.password.set = true;
      state.selected.password.changedAt = response.changedAt;
      state.selected.sessions.active = 0;
      state.selected.online = false;
      const headBadges = $('.drawer__id .badges');
      if (headBadges) headBadges.innerHTML = accountBadges(state.selected);
    }
    toast(`Пароль @${response.login} обновлён, сессии сняты`, 'ok');
    loadAccounts({ silent: true });
  } catch (error) {
    if (error.status === 409) {
      setLocked(true);
      errorBox.textContent = error.message;
    } else {
      errorBox.textContent = error.message;
    }
    errorBox.hidden = false;
    result.hidden = false;
    result.classList.add('is-error');
    result.textContent = error.message;
  } finally {
    setBusy(submit, false);
    if (state.locked) submit.disabled = true;
  }
}

function setBusy(button, busy) {
  if (!button) return;
  button.classList.toggle('is-busy', busy);
  button.setAttribute('aria-busy', busy ? 'true' : 'false');
  button.disabled = busy;
}

/* ---------- account management ---------- */

function replaceDrawerAccount(account) {
  state.selected = account;
  const scroll = dom.drawerContent.scrollTop;
  renderDrawer({ account, source: state.session && state.session.source, locked: state.locked });
  dom.drawerContent.scrollTop = scroll;
}

function applyManageResponse(response, message) {
  if (response && response.account) {
    if (state.session && state.session.owner && response.account.id === state.session.owner.id) {
      state.session.owner.login = response.account.login;
      dom.ownerLabel.textContent = `@${response.account.login}`;
    }
    replaceDrawerAccount(response.account);
  }
  toast(message, 'ok');
  loadAccounts({ silent: true });
}

function manageError(error) {
  if (error.status === 409) setLocked(true);
  toast(error.message, 'error');
}

async function handleManageAction(action, button) {
  if (state.locked) {
    toast('Nothing запущена. Закройте приложение, чтобы управлять аккаунтами.', 'warn');
    return;
  }
  const account = state.selected;
  if (!account) return;
  const id = encodeURIComponent(account.id);
  const login = account.login;

  let confirmation = '';
  if (action === 'unban') confirmation = `Разблокировать @${login}?`;
  if (action === 'unverify') confirmation = `Снять галочку с @${login}?`;
  if (action === 'promote') confirmation = `Сделать @${login} владельцем? Аккаунт получит доступ к модерации Nothing.`;
  if (action === 'demote') confirmation = `Снять роль владельца с @${login}?`;
  if (action === 'revoke') confirmation = `Снять все сессии @${login} (${account.sessions.active})? Аккаунт разлогинится на всех устройствах.`;
  if (confirmation && !window.confirm(confirmation)) return;

  setBusy(button, true);
  try {
    let response = null;
    let message = '';
    if (action === 'unban') {
      response = await api(`/api/accounts/${id}/unban`, { method: 'POST' });
      message = `@${login} разблокирован`;
    } else if (action === 'verify') {
      response = await api(`/api/accounts/${id}/verify`, { method: 'POST', body: { verified: true } });
      message = `Галочка выдана @${login}`;
    } else if (action === 'unverify') {
      response = await api(`/api/accounts/${id}/verify`, { method: 'POST', body: { verified: false } });
      message = `Галочка снята с @${login}`;
    } else if (action === 'promote' || action === 'demote') {
      response = await api(`/api/accounts/${id}/role`, {
        method: 'POST',
        body: { role: action === 'promote' ? 'owner' : 'user' }
      });
      message = action === 'promote' ? `@${login} теперь владелец` : `@${login} теперь пользователь`;
    } else if (action === 'revoke') {
      response = await api(`/api/accounts/${id}/sessions/revoke`, { method: 'POST' });
      message = `Снято сессий: ${fmtNumber(response.sessionsRevoked)}`;
    } else {
      throw new ApiError('Неизвестное действие', 400);
    }
    applyManageResponse(response, message);
  } catch (error) {
    manageError(error);
  } finally {
    setBusy(button, false);
    if (state.locked) button.disabled = true;
  }
}

async function submitBan(form) {
  if (state.locked) return;
  const account = state.selected;
  if (!account) return;
  const reason = String(form.querySelector('[name="reason"]').value || '').trim();
  if (!window.confirm(`Заблокировать @${account.login}?${reason ? `\nПричина: ${reason}` : ''}\nВсе активные сессии будут сняты.`)) return;
  const submit = form.querySelector('button[type="submit"]');
  setBusy(submit, true);
  try {
    const response = await api(`/api/accounts/${encodeURIComponent(account.id)}/ban`, {
      method: 'POST',
      body: { reason }
    });
    applyManageResponse(response, `@${account.login} заблокирован`);
  } catch (error) {
    manageError(error);
  } finally {
    setBusy(submit, false);
    if (state.locked) submit.disabled = true;
  }
}

async function submitVerification(form, submitter) {
  if (state.locked) return;
  const account = state.selected;
  if (!account) return;
  const decision = submitter && submitter.value === 'reject' ? 'reject' : 'approve';
  if (decision === 'reject' && !window.confirm(`Отклонить заявку на верификацию @${account.login}?`)) return;
  const note = String(form.querySelector('[name="note"]').value || '').trim();
  setBusy(submitter, true);
  try {
    const response = await api(`/api/accounts/${encodeURIComponent(account.id)}/verification`, {
      method: 'POST',
      body: { decision, note }
    });
    applyManageResponse(response, decision === 'approve' ? 'Заявка одобрена' : 'Заявка отклонена');
  } catch (error) {
    manageError(error);
  } finally {
    setBusy(submitter, false);
    if (state.locked) submitter.disabled = true;
  }
}

async function submitProfile(form) {
  if (state.locked) return;
  const account = state.selected;
  if (!account) return;
  const read = (name) => String((form.querySelector(`[name="${name}"]`) || {}).value || '').trim();
  const profile = account.profile || {};
  const payload = {};
  const add = (key, next, current) => {
    if (String(next) !== String(current == null ? '' : current)) payload[key] = next;
  };
  add('name', read('name'), account.name);
  add('login', read('login'), account.login);
  add('username', read('username'), profile.username);
  add('email', read('email'), profile.email);
  add('status', read('status'), profile.status);
  add('birthDate', read('birthDate'), profile.birthDate);
  add('gender', read('gender'), profile.gender);
  add('bio', read('bio'), profile.bio);

  if (!Object.keys(payload).length) {
    toast('Изменений нет', 'warn');
    return;
  }
  const submit = form.querySelector('button[type="submit"]');
  setBusy(submit, true);
  try {
    const response = await api(`/api/accounts/${encodeURIComponent(account.id)}`, {
      method: 'PATCH',
      body: payload
    });
    applyManageResponse(response, `Профиль @${account.login} обновлён`);
  } catch (error) {
    manageError(error);
  } finally {
    setBusy(submit, false);
    if (state.locked) submit.disabled = true;
  }
}

async function submitNote(form) {
  if (state.locked) return;
  const account = state.selected;
  if (!account) return;
  const note = String(form.querySelector('[name="note"]').value || '').trim();
  const submit = form.querySelector('button[type="submit"]');
  setBusy(submit, true);
  try {
    const response = await api(`/api/accounts/${encodeURIComponent(account.id)}/note`, {
      method: 'POST',
      body: { note }
    });
    applyManageResponse(response, note ? 'Заметка сохранена' : 'Заметка очищена');
  } catch (error) {
    manageError(error);
  } finally {
    setBusy(submit, false);
    if (state.locked) submit.disabled = true;
  }
}

async function submitDelete(form) {
  if (state.locked) return;
  const account = state.selected;
  if (!account) return;
  const input = form.querySelector('[name="confirmLogin"]');
  const confirmLogin = String(input.value || '').trim();
  if (!confirmLogin) {
    toast(`Введите логин @${account.login} для подтверждения`, 'warn');
    input.focus();
    return;
  }
  if (confirmLogin.toLowerCase() !== account.login.toLowerCase()) {
    toast('Логин не совпадает', 'error');
    input.focus();
    input.select();
    return;
  }
  if (!window.confirm(`Удалить @${account.login} навсегда? Это действие необратимо.`)) return;
  const submit = form.querySelector('button[type="submit"]');
  setBusy(submit, true);
  try {
    const response = await api(`/api/accounts/${encodeURIComponent(account.id)}`, {
      method: 'DELETE',
      body: { confirmLogin }
    });
    closeDrawer();
    toast(`@${response.login} удалён`, 'ok');
    loadAccounts({ silent: true });
  } catch (error) {
    manageError(error);
    setBusy(submit, false);
    if (state.locked) submit.disabled = true;
  }
}

/* ---------- password helpers ---------- */

function setReveal(button, reveal) {
  if (!button) return;
  const wrap = button.closest('.pw-wrap');
  if (!wrap) return;
  const input = wrap.querySelector('input');
  if (!input) return;
  input.type = reveal ? 'text' : 'password';
  button.innerHTML = icon(reveal ? 'eyeOff' : 'eye');
  button.setAttribute('aria-label', reveal ? 'Скрыть пароль' : 'Показать пароль');
}

function generatePassword(form) {
  if (state.locked) return;
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*';
  const bytes = new Uint32Array(18);
  crypto.getRandomValues(bytes);
  let password = '';
  for (const byte of bytes) password += alphabet[byte % alphabet.length];
  const passwordInput = form.querySelector('input[name="password"]');
  const repeatInput = form.querySelector('input[name="repeat"]');
  passwordInput.value = password;
  repeatInput.value = password;
  setReveal(form.querySelector('[data-toggle="reset-password"]'), true);
  setReveal(form.querySelector('[data-toggle="reset-repeat"]'), true);
  const errorBox = form.querySelector('[data-reset-error]');
  errorBox.hidden = true;
  passwordInput.focus();
  passwordInput.select();
  toast('Пароль сгенерирован. Сохраните его перед сбросом.', 'ok');
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/* ---------- export / refresh / timers ---------- */

function exportData(format) {
  const params = filterParams();
  params.set('format', format);
  const link = document.createElement('a');
  link.href = `/api/export?${params.toString()}`;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  toast(`Экспорт ${format.toUpperCase()} начат`, 'ok');
}

async function manualRefresh() {
  if (state.loading) return;
  dom.refreshBtn.classList.add('is-busy');
  try {
    await loadAccounts();
    toast('Данные обновлены', 'ok');
  } finally {
    dom.refreshBtn.classList.remove('is-busy');
  }
}

function startAutoRefresh() {
  stopAutoRefresh();
  state.refreshTimer = setInterval(() => {
    if (!state.session || !state.session.authenticated) return;
    if (document.visibilityState !== 'visible') return;
    if (!dom.drawerLayer.hidden) return;
    if (state.loading) return;
    loadAccounts({ silent: true });
  }, 60 * 1000);
}

function stopAutoRefresh() {
  if (state.refreshTimer) clearInterval(state.refreshTimer);
  state.refreshTimer = null;
}

function resetFilters() {
  dom.searchInput.value = '';
  dom.roleFilter.value = 'all';
  dom.statusFilter.value = 'all';
  dom.sortFilter.value = 'created-desc';
  loadAccounts();
}

/* ---------- toasts ---------- */

function toast(message, tone = 'ok') {
  const text = String(message);
  for (const existing of dom.toasts.children) {
    if (existing.dataset.message === text && existing.dataset.tone === tone) return;
  }
  while (dom.toasts.children.length >= 4) dom.toasts.firstElementChild.remove();
  const element = document.createElement('div');
  element.className = `toast toast--${tone}`;
  element.dataset.message = text;
  element.dataset.tone = tone;
  element.innerHTML = `${icon(tone === 'error' ? 'warn' : tone === 'warn' ? 'warn' : 'check')}<span>${esc(text)}</span>`;
  dom.toasts.appendChild(element);
  setTimeout(() => {
    element.classList.add('is-out');
    setTimeout(() => element.remove(), 220);
  }, 4200);
}

/* ---------- events ---------- */

function bindEvents() {
  dom.loginForm.addEventListener('submit', handleLogin);

  dom.refreshBtn.addEventListener('click', manualRefresh);
  dom.exportCsv.addEventListener('click', () => exportData('csv'));
  dom.exportJson.addEventListener('click', () => exportData('json'));
  dom.logoutBtn.addEventListener('click', handleLogout);

  dom.searchInput.addEventListener('input', () => {
    clearTimeout(state.searchTimer);
    state.searchTimer = setTimeout(() => loadAccounts(), 280);
  });

  for (const select of [dom.roleFilter, dom.statusFilter, dom.sortFilter]) {
    select.addEventListener('change', () => loadAccounts());
  }

  dom.resetFiltersBtn.addEventListener('click', resetFilters);

  dom.accountsBody.addEventListener('click', (event) => {
    const row = event.target.closest('tr[data-id]');
    if (row) openAccount(row.dataset.id);
  });

  dom.accountsBody.addEventListener('keydown', (event) => {
    const row = event.target.closest('tr[data-id]');
    if (!row) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openAccount(row.dataset.id);
    }
  });

  dom.drawerLayer.addEventListener('click', (event) => {
    if (event.target.closest('[data-close-drawer]')) closeDrawer();
  });

  dom.drawerContent.addEventListener('click', async (event) => {
    const action = event.target.closest('[data-action]');
    if (action) {
      await handleManageAction(action.dataset.action, action);
      return;
    }

    const copyButton = event.target.closest('[data-copy]');
    if (copyButton) {
      const ok = await copyText(copyButton.dataset.copy || '');
      toast(ok ? 'Скопировано' : 'Не удалось скопировать', ok ? 'ok' : 'error');
      return;
    }

    const retry = event.target.closest('[data-retry]');
    if (retry) {
      openAccount(retry.dataset.retry);
      return;
    }

    const toggle = event.target.closest('[data-toggle]');
    if (toggle) {
      const wrap = toggle.closest('.pw-wrap');
      const input = wrap && wrap.querySelector('input');
      if (input) setReveal(toggle, input.type === 'password');
      return;
    }

    if (event.target.closest('#generate-password')) {
      const form = $('#reset-form');
      if (form) generatePassword(form);
    }
  });

  dom.drawerContent.addEventListener('submit', (event) => {
    if (event.target && event.target.id === 'reset-form') {
      event.preventDefault();
      submitReset(event.target);
      return;
    }
    const manageForm = event.target.closest && event.target.closest('[data-manage-form]');
    if (!manageForm) return;
    event.preventDefault();
    const kind = manageForm.dataset.manageForm;
    if (kind === 'ban') submitBan(manageForm);
    else if (kind === 'verification') submitVerification(manageForm, event.submitter);
    else if (kind === 'profile') submitProfile(manageForm);
    else if (kind === 'note') submitNote(manageForm);
    else if (kind === 'delete') submitDelete(manageForm);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !dom.drawerLayer.hidden) closeDrawer();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (!state.session || !state.session.authenticated) return;
    if (!dom.drawerLayer.hidden || state.loading) return;
    loadAccounts({ silent: true });
  });
}

/* ---------- boot ---------- */

function cacheDom() {
  dom = {
    loginView: $('#login-view'),
    loginForm: $('#login-form'),
    loginName: $('#login-name'),
    loginPassword: $('#login-password'),
    loginError: $('#login-error'),
    loginSubmit: $('#login-submit'),
    sourcePicker: $('#source-picker'),
    sourcesEmpty: $('#sources-empty'),
    appView: $('#app-view'),
    ownerLabel: $('#owner-label'),
    sourceLabel: $('#source-label'),
    footerSource: $('#footer-source'),
    lockPill: $('#lock-pill'),
    lockPillText: $('#lock-pill-text'),
    lockBanner: $('#lock-banner'),
    refreshBtn: $('#refresh-btn'),
    exportCsv: $('#export-csv'),
    exportJson: $('#export-json'),
    logoutBtn: $('#logout-btn'),
    stats: $('#stats'),
    panel: $('.panel'),
    accountsCounter: $('#accounts-counter'),
    searchInput: $('#search-input'),
    roleFilter: $('#role-filter'),
    statusFilter: $('#status-filter'),
    sortFilter: $('#sort-filter'),
    resetFiltersBtn: $('#reset-filters'),
    rangeLabel: $('#range-label'),
    updatedLabel: $('#updated-label'),
    tableWrap: $('.table-wrap'),
    accountsBody: $('#accounts-body'),
    accountsEmpty: $('#accounts-empty'),
    loadLine: $('#load-line'),
    drawerLayer: $('#drawer-layer'),
    drawer: $('.drawer'),
    drawerContent: $('#drawer-content'),
    toasts: $('#toasts')
  };
}

async function boot() {
  hydrateStatic();
  bindEvents();
  try {
    const session = await api('/api/session');
    state.sources = Array.isArray(session.sources) ? session.sources : [];
    applySession(session);
  } catch (error) {
    state.sources = [];
    showLogin('Не удалось связаться с панелью. Проверьте, что сервер запущен, и обновите страницу.');
  }
}

function init() {
  cacheDom();
  boot();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
