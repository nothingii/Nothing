'use strict';

/* Nothing Mod Studio — project → .vmod / preview compiler. */

(function () {
  const { byId, defaultsFor, helpers } = window.StudioData;
  const { normHex, num } = helpers;

  function slugify(value, fallback = 'my-nothing-mod') {
    const slug = String(value || '')
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '-')
      .replace(/^[-._]+|[-._]+$/g, '')
      .replace(/--+/g, '-')
      .slice(0, 64);
    return slug || fallback;
  }

  function cssId(value) {
    return String(value || 'studio').replace(/[^a-z0-9-]+/gi, '-').toLowerCase();
  }

  function safeCss(value) {
    return String(value || '').replace(/<\/style/gi, '<\\/style');
  }

  function safeVarValue(value) {
    return String(value == null ? '' : value)
      .replace(/[\r\n;{}<>]/g, ' ')
      .trim()
      .slice(0, 400);
  }

  function projectBlocks(project) {
    return Array.isArray(project.blocks) ? project.blocks.filter((item) => item && byId[item.blockId]) : [];
  }

  function projectType(project) {
    const defs = projectBlocks(project).map((item) => byId[item.blockId]);
    if (!defs.length) return project.importedVars && Object.keys(project.importedVars).length ? 'theme' : 'style';
    if (defs.every((def) => def.category === 'feature')) {
      return defs.some((def) => def.id === 'download') ? 'feature' : 'cursor';
    }
    if (defs.some((def) => def.category === 'theme')) return 'theme';
    return 'style';
  }

  function buildVars(project) {
    const vars = { ...(project.importedVars || {}) };
    for (const item of projectBlocks(project)) {
      const def = byId[item.blockId];
      if (typeof def.vars !== 'function') continue;
      Object.assign(vars, def.vars({ ...defaultsFor(def), ...item.values }));
    }
    const clean = {};
    for (const [key, value] of Object.entries(vars)) {
      if (!/^--[a-z0-9-]+$/i.test(key)) continue;
      const safe = safeVarValue(value);
      if (safe) clean[key] = safe;
    }
    return clean;
  }

  function buildAssets(project) {
    const id = cssId(project.id);
    const root = `body.mod-theme-${id}`;
    const cssChunks = [];
    const features = { ...(project.importedFeatures || {}) };
    let cursor = String(project.importedCursor || '').trim();

    for (const item of projectBlocks(project)) {
      const def = byId[item.blockId];
      const values = { ...defaultsFor(def), ...item.values };
      if (typeof def.css === 'function') {
        const css = def.css(values, { root, id, cssId: id, project });
        if (css && String(css).trim()) cssChunks.push(String(css).trim());
      }
      if (typeof def.features === 'function') Object.assign(features, def.features(values));
      if (typeof def.cursor === 'function') {
        const value = def.cursor(values);
        if (value) cursor = value;
      }
    }

    return {
      id,
      root,
      vars: buildVars(project),
      css: safeCss(cssChunks.join('\n\n')),
      features,
      cursor,
      type: projectType(project)
    };
  }

  function validate(project, assets) {
    const errors = [];
    const warnings = [];
    const name = String(project.name || '').trim();
    const id = slugify(project.id, '');
    const version = String(project.version || '').trim();
    const author = String(project.author || '').trim() || 'Nothing';
    const description = String(project.description || '').trim();

    if (!name) errors.push('Укажите название мода.');
    if (name.length > 80) warnings.push('Название длиннее 80 символов — будет обрезано.');
    if (!id) errors.push('ID мода может содержать только латиницу, цифры, точку, дефис и подчёркивание.');
    if (!/^\d+\.\d+\.\d+$/.test(version)) errors.push('Версия должна быть в формате 1.0.0.');
    if (!projectBlocks(project).length && !Object.keys(assets.vars).length) {
      errors.push('Добавьте хотя бы один блок.');
    }
    if (assets.css.length > 120000) errors.push('CSS больше 120 КБ — сократите мод.');
    if (String(project.id || '') !== id && id) warnings.push(`ID приведён к «${id}».`);
    if (description.length > 500) warnings.push('Описание длиннее 500 символов — будет обрезано.');

    return { errors, warnings, name: name.slice(0, 80), id, version, author: author.slice(0, 60), description: description.slice(0, 500) };
  }

  function buildVmod(project) {
    const assets = buildAssets(project);
    const checked = validate(project, assets);
    if (checked.errors.length) {
      return { ok: false, errors: checked.errors, warnings: checked.warnings, assets };
    }

    const features = {};
    for (const [key, value] of Object.entries(assets.features || {})) {
      if (value) features[key] = true;
    }

    const mod = {
      format: 'nothing-mod',
      id: checked.id,
      name: checked.name,
      version: checked.version,
      author: checked.author,
      description: checked.description,
      features
    };
    if (Object.keys(assets.vars).length) mod.theme = { vars: assets.vars };
    if (assets.cursor) mod.cursor = safeVarValue(assets.cursor);
    mod.css = assets.css || '/* Nothing Mod Studio: empty mod */';
    mod.studio = {
      version: '1.0.0',
      template: assets.type,
      generator: 'Nothing Mod Studio 1.0.0',
      blocks: projectBlocks(project).map((item) => ({
        blockId: item.blockId,
        values: { ...defaultsFor(byId[item.blockId]), ...item.values }
      }))
    };

    const content = `${JSON.stringify(mod, null, 2)}\n`;
    return {
      ok: true,
      errors: [],
      warnings: checked.warnings,
      content,
      filename: `${checked.id}.vmod`,
      assets,
      mod
    };
  }

  function cleanValues(def, values) {
    const merged = { ...defaultsFor(def), ...(values && typeof values === 'object' ? values : {}) };
    for (const field of def.fields || []) {
      if (!field.key) continue;
      const value = merged[field.key];
      if (field.type === 'color') merged[field.key] = normHex(value, field.def);
      else if (field.type === 'range') merged[field.key] = num(value, field.def, field.min, field.max);
      else if (field.type === 'toggle') merged[field.key] = Boolean(value);
      else if (field.type === 'select') merged[field.key] = (field.options || []).some(([key]) => key === value) ? value : field.def;
      else if (field.type === 'textarea') merged[field.key] = String(value == null ? '' : value).slice(0, 120000);
      else if (field.type !== 'note') merged[field.key] = String(value == null ? '' : value).slice(0, 600);
    }
    return merged;
  }

  function importVmod(text) {
    let raw;
    try {
      raw = JSON.parse(text);
    } catch {
      return { ok: false, error: 'Это не JSON-файл .vmod.' };
    }
    if (!raw || typeof raw !== 'object') return { ok: false, error: 'Пустой или повреждённый файл.' };
    const format = String(raw.format || '').toLowerCase();
    if (format !== 'nothing-mod' && format !== 'volna-mod') {
      return { ok: false, error: 'Неизвестный формат: ожидается nothing-mod.' };
    }

    const warnings = [];
    const project = {
      name: String(raw.name || 'Imported Mod').slice(0, 80),
      id: slugify(raw.id || raw.name, 'imported-mod'),
      version: /^\d+\.\d+\.\d+$/.test(String(raw.version || '')) ? String(raw.version) : '1.0.0',
      author: String(raw.author || 'Nothing').slice(0, 60),
      description: String(raw.description || '').slice(0, 500),
      blocks: [],
      importedVars: {},
      importedFeatures: {},
      importedCursor: ''
    };

    const studioBlocks = raw.studio && Array.isArray(raw.studio.blocks) ? raw.studio.blocks : [];
    for (const entry of studioBlocks.slice(0, 60)) {
      const def = byId[entry && entry.blockId];
      if (!def) continue;
      project.blocks.push({
        uid: `b${Math.random().toString(36).slice(2, 9)}`,
        blockId: def.id,
        values: cleanValues(def, entry.values)
      });
    }

    if (raw.theme && raw.theme.vars && typeof raw.theme.vars === 'object') {
      for (const [key, value] of Object.entries(raw.theme.vars)) {
        if (/^--[a-z0-9-]+$/i.test(key)) project.importedVars[key] = safeVarValue(value);
      }
    }
    if (raw.features && typeof raw.features === 'object') {
      for (const [key, value] of Object.entries(raw.features)) {
        if (value && key !== 'download-track') project.importedFeatures[key] = true;
      }
      if (raw.features['download-track'] && !project.blocks.some((item) => item.blockId === 'download')) {
        const def = byId.download;
        project.blocks.push({ uid: `b${Math.random().toString(36).slice(2, 9)}`, blockId: 'download', values: defaultsFor(def) });
      }
    }
    if (typeof raw.cursor === 'string' && raw.cursor.trim()) project.importedCursor = raw.cursor.trim().slice(0, 20000);

    if (!studioBlocks.length) {
      if (typeof raw.css === 'string' && raw.css.trim()) {
        const def = byId.custom;
        project.blocks.push({
          uid: `b${Math.random().toString(36).slice(2, 9)}`,
          blockId: 'custom',
          values: { ...defaultsFor(def), css: raw.css.slice(0, 120000) }
        });
        warnings.push('Мод собран не в студии: CSS перенесён в блок «Свой CSS», переменные сохранены.');
      } else {
        warnings.push('В файле не было CSS или блоков студии.');
      }
    }

    return { ok: true, project, warnings };
  }

  function previewFonts() {
    const base = new URL('assets/fonts/', location.href).href;
    return `@font-face { font-family: 'Doto'; font-style: normal; font-weight: 100 900; font-display: swap; src: url('${base}doto-latin-ext.woff2') format('woff2'); unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF; }
@font-face { font-family: 'Doto'; font-style: normal; font-weight: 100 900; font-display: swap; src: url('${base}doto-latin.woff2') format('woff2'); unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD; }
@font-face { font-family: 'Inter'; font-style: normal; font-weight: 100 900; font-display: swap; src: url('${base}inter-cyrillic.woff2') format('woff2'); unicode-range: U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116; }
@font-face { font-family: 'Inter'; font-style: normal; font-weight: 100 900; font-display: swap; src: url('${base}inter-latin.woff2') format('woff2'); unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD; }`;
  }

  function previewBaseCss() {
    return `* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; }
html { overflow: hidden; background: #070709; }
body { width: 880px; height: 620px; overflow: hidden; background: #070709; color: #f5f5f6; font-family: 'Inter', 'Segoe UI', sans-serif; font-size: 12px; -webkit-font-smoothing: antialiased; }
button { font: inherit; }
.backdrop { position: fixed; inset: 0; z-index: 0; pointer-events: none; }
.backdrop__image { position: absolute; inset: 0; background: radial-gradient(700px 460px at 16% -8%, rgba(215,25,33,.18), transparent 62%), linear-gradient(160deg,#101016,#070709 62%); }
.backdrop::before { content: ""; position: absolute; inset: 0; background-image: radial-gradient(circle, rgba(255,255,255,.16) 1px, transparent 1.4px); background-size: 22px 22px; opacity: .22; }
.backdrop__orb { position: absolute; width: 360px; height: 360px; border-radius: 50%; filter: blur(90px); opacity: .22; }
.backdrop__orb--a { top: -120px; left: 14%; background: #d71921; }
.backdrop__orb--b { right: -90px; top: 8%; background: #a855f7; }
.backdrop__shade { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(7,7,9,.1), rgba(7,7,9,.42)); }
.backdrop__noise { position: absolute; inset: 0; opacity: .16; }
.app { position: relative; z-index: 1; height: 100%; display: flex; flex-direction: column; }
.titlebar { height: 38px; flex: 0 0 38px; display: flex; align-items: center; gap: 16px; padding: 0 16px; border-bottom: 1px solid var(--line, rgba(255,255,255,.09)); background: var(--panel, rgba(17,17,21,.62)); }
.win-dots { display: flex; gap: 5px; }
.win-dots i { width: 6px; height: 6px; border-radius: 50%; background: rgba(255,255,255,.2); }
.win-dots i:first-child { background: rgba(215,25,33,.8); }
.titlebar__brand { display: flex; align-items: center; gap: 1px; font-family: var(--display, 'Doto', monospace); font-size: 16px; font-weight: 900; letter-spacing: .07em; text-transform: lowercase; }
.brand-dot { width: 4px; height: 4px; margin-left: 2px; border-radius: 50%; background: var(--accent, #d71921); box-shadow: 0 0 8px rgba(var(--accent-rgb, 215,25,33), .8); }
.titlebar__meta { color: var(--dim, #74747f); font-size: 8px; font-family: 'Cascadia Mono', monospace; letter-spacing: .12em; text-transform: uppercase; }
.titlebar__right { margin-left: auto; display: flex; align-items: center; gap: 9px; color: var(--dim, #74747f); font-size: 8px; font-family: 'Cascadia Mono', monospace; }
.app__body { flex: 1; min-height: 0; display: grid; grid-template-columns: 190px minmax(0, 1fr); }
.sidebar { min-height: 0; display: flex; flex-direction: column; gap: 13px; padding: 14px 12px; border-right: 1px solid var(--line, rgba(255,255,255,.09)); background: var(--panel, rgba(17,17,21,.6)); }
.sidebar__brand { display: flex; align-items: center; font-family: var(--display, 'Doto', monospace); font-size: 20px; font-weight: 900; letter-spacing: .06em; line-height: 1; text-transform: lowercase; }
.sidebar__label { color: var(--dim, #74747f); font-size: 7px; font-weight: 700; letter-spacing: .2em; text-transform: uppercase; }
.side-nav { display: grid; gap: 2px; }
.nav-item { display: flex; align-items: center; gap: 9px; padding: 8px 9px; border-radius: 8px; color: var(--muted, #a3a3ad); font-size: 10px; font-weight: 550; }
.nav-item.is-active { color: var(--text, #f5f5f6); background: rgba(var(--accent-rgb, 215,25,33), .14); box-shadow: inset 2px 0 0 var(--accent, #d71921); }
.nav-glyph { width: 14px; text-align: center; font-family: 'Cascadia Mono', monospace; font-size: 10px; opacity: .9; }
.sidebar__footer { margin-top: auto; display: flex; align-items: center; justify-content: space-between; padding-top: 10px; border-top: 1px solid var(--line, rgba(255,255,255,.09)); color: var(--dim, #74747f); font-size: 7px; font-family: 'Cascadia Mono', monospace; }
.page { min-width: 0; min-height: 0; overflow: hidden; padding: 19px 22px 14px; }
.page-kicker { color: var(--dim, #74747f); font-size: 7px; font-weight: 700; letter-spacing: .2em; text-transform: uppercase; }
.page-title { margin: 5px 0 11px; font-family: var(--display, 'Doto', monospace); font-size: 38px; font-weight: 900; line-height: 1.02; letter-spacing: .05em; text-transform: uppercase; color: var(--text, #f5f5f6); }
.chips { display: flex; gap: 5px; margin-bottom: 13px; }
.chip { padding: 5px 9px; border: 1px solid var(--line, rgba(255,255,255,.09)); border-radius: 100px; color: var(--muted, #a3a3ad); font-size: 8px; }
.chip.is-active { background: var(--accent, #d71921); border-color: var(--accent, #d71921); color: var(--accent-ink, #fff); }
.section-head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 8px; }
.section-title { margin: 0; font-family: var(--display, 'Doto', monospace); font-size: 18px; font-weight: 900; letter-spacing: .04em; text-transform: uppercase; color: var(--text, #f5f5f6); }
.section-meta { color: var(--dim, #74747f); font-size: 7px; font-family: 'Cascadia Mono', monospace; }
.cards-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 9px; }
.card { min-width: 0; }
.card__art { position: relative; aspect-ratio: 1 / 1; overflow: hidden; border: 1px solid var(--line, rgba(255,255,255,.1)); border-radius: var(--radius-lg, 20px); background: linear-gradient(145deg,#1a1a22,#0d0d12); box-shadow: 0 12px 28px rgba(0,0,0,.24); }
.card__art::before { content: ""; position: absolute; inset: 0; background: var(--cover, linear-gradient(145deg,#ff4d55,#7c0c18)); opacity: .88; }
.card__art::after { content: attr(data-glyph); position: absolute; right: 9px; bottom: 5px; color: rgba(255,255,255,.8); font-family: var(--display, 'Doto', monospace); font-size: 20px; font-weight: 900; letter-spacing: -.02em; }
.card__play { position: absolute; right: 7px; top: 7px; width: 19px; height: 19px; display: grid; place-items: center; border: 1px solid rgba(255,255,255,.3); border-radius: 50%; background: rgba(5,5,7,.56); color: #fff; font-size: 7px; backdrop-filter: blur(6px); }
.card__title { margin-top: 5px; overflow: hidden; color: var(--text, #f5f5f6); font-size: 9px; font-weight: 650; text-overflow: ellipsis; white-space: nowrap; }
.card__sub { margin-top: 1px; overflow: hidden; color: var(--muted, #a3a3ad); font-size: 7.5px; text-overflow: ellipsis; white-space: nowrap; }
.panel { display: flex; align-items: center; gap: 11px; margin-top: 12px; padding: 10px 12px; border: 1px solid var(--line, rgba(255,255,255,.09)); border-radius: var(--radius, 16px); background: var(--panel, rgba(17,17,21,.56)); }
.panel__glyph { width: 30px; height: 30px; display: grid; place-items: center; border: 1px solid var(--line, rgba(255,255,255,.1)); border-radius: 9px; background: rgba(var(--accent-rgb, 215,25,33), .1); color: var(--accent, #d71921); font-family: 'Cascadia Mono', monospace; font-size: 10px; }
.panel__text { display: grid; gap: 2px; }
.panel__text b { font-size: 9.5px; font-weight: 650; }
.panel__text small { color: var(--muted, #a3a3ad); font-size: 7.5px; }
.panel__btn { margin-left: auto; padding: 6px 9px; border: 1px solid var(--line-strong, rgba(255,255,255,.16)); border-radius: 7px; color: var(--muted, #a3a3ad); font-size: 7.5px; }
.player { position: relative; z-index: 2; height: 68px; flex: 0 0 68px; display: grid; grid-template-columns: minmax(0,1fr) minmax(220px,1.5fr) minmax(0,1fr); align-items: center; gap: 18px; padding: 0 18px; border-top: 1px solid var(--line, rgba(255,255,255,.09)); background: var(--panel-2, rgba(17,17,21,.7)); }
.player__left { min-width: 0; display: flex; align-items: center; gap: 9px; }
.player__cover { position: relative; width: 56px; height: 56px; flex: 0 0 56px; overflow: hidden; border: 1px solid var(--line, rgba(255,255,255,.1)); border-radius: 10px; background: linear-gradient(145deg,#ff4d55,#5b0b13); }
.player__cover::after { content: "n."; position: absolute; right: 6px; bottom: 3px; color: rgba(255,255,255,.85); font-family: var(--display, 'Doto', monospace); font-size: 14px; font-weight: 900; }
.player__meta { min-width: 0; }
.player__title { overflow: hidden; color: var(--text, #f5f5f6); font-size: 9.5px; font-weight: 650; text-overflow: ellipsis; white-space: nowrap; }
.player__sub { overflow: hidden; margin-top: 2px; color: var(--muted, #a3a3ad); font-size: 7.5px; text-overflow: ellipsis; white-space: nowrap; }
.player__center { display: grid; gap: 6px; }
.player__controls { display: flex; align-items: center; justify-content: center; gap: 13px; color: var(--muted, #a3a3ad); font-size: 10px; }
.player__controls b { display: grid; place-items: center; width: 21px; height: 21px; border-radius: 50%; background: var(--text, #f5f5f6); color: #08080a; font-size: 8px; }
.player__rail { position: relative; height: 2px; border-radius: 2px; background: rgba(255,255,255,.12); }
.player__progress { position: absolute; inset: 0 auto 0 0; width: 44%; border-radius: 2px; background: linear-gradient(90deg, var(--accent, #d71921), var(--accent-2, #ff4d55)); }
.player__times { display: flex; justify-content: space-between; color: var(--dim, #74747f); font-family: 'Cascadia Mono', monospace; font-size: 6.5px; }
.player__right { display: flex; align-items: center; justify-content: flex-end; gap: 9px; color: var(--muted, #a3a3ad); font-size: 9px; }
.volume { width: 54px; height: 2px; border-radius: 2px; background: rgba(255,255,255,.14); position: relative; }
.volume::after { content: ""; position: absolute; inset: 0 40% 0 0; border-radius: 2px; background: var(--text, #f5f5f6); opacity: .75; }
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 5px; height: 25px; padding: 0 9px; border: 1px solid var(--line-strong, rgba(255,255,255,.16)); border-radius: 7px; background: rgba(255,255,255,.04); color: var(--text, #f5f5f6); font-size: 8px; font-weight: 650; }
.btn--primary { border-color: var(--accent, #d71921); background: var(--accent, #d71921); color: var(--accent-ink, #fff); }`;
  }

  function buildPreviewDoc(project, { zoom = 1 } = {}) {
    const assets = buildAssets(project);
    const vars = {
      '--accent': '#d71921',
      '--accent-2': '#ff4d55',
      '--accent-rgb': '215,25,33',
      '--accent-ink': '#fff5f5',
      '--bg': '#070709',
      '--bg-2': '#0b0b12',
      '--panel': 'rgba(17,17,21,.62)',
      '--panel-2': 'rgba(17,17,21,.74)',
      '--panel-solid': '#131316',
      '--text': '#f5f5f6',
      '--muted': '#a3a3ad',
      '--dim': '#74747f',
      '--line': 'rgba(255,255,255,.09)',
      '--line-strong': 'rgba(255,255,255,.16)',
      '--field': 'rgba(255,255,255,.055)',
      '--radius': '18px',
      '--radius-sm': '12px',
      '--radius-lg': '26px',
      '--display': "'Doto', 'Inter', monospace",
      ...assets.vars
    };
    const varCss = Object.entries(vars).map(([key, value]) => `${key}: ${safeVarValue(value)};`).join(' ');
    const title = escHtml(String(project.name || 'Nothing Mod'));
    const id = cssId(project.id);
    const scale = Math.max(0.2, Math.min(1.6, Number(zoom) || 1));
    return `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><title>${title}</title>
<style>${previewFonts()}
:root { ${varCss} }
${previewBaseCss()}
body { zoom: ${scale}; }
${assets.css}
</style></head>
<body class="mod-theme-${id}">
<div class="backdrop"><div class="backdrop__image"></div><div class="backdrop__orb backdrop__orb--a"></div><div class="backdrop__orb backdrop__orb--b"></div><div class="backdrop__shade"></div><div class="backdrop__noise"></div></div>
<div class="app">
  <header class="titlebar">
    <span class="win-dots"><i></i><i></i><i></i></span>
    <span class="titlebar__brand">nothing<span class="brand-dot"></span></span>
    <span class="titlebar__meta">mod preview</span>
    <span class="titlebar__right"><span>${escHtml(String(project.version || '1.0.0'))}</span><span>·</span><span>${escHtml(String(project.author || 'Nothing'))}</span></span>
  </header>
  <div class="app__body">
    <aside class="sidebar">
      <div class="sidebar__brand">nothing<span class="brand-dot"></span></div>
      <div>
        <div class="sidebar__label">Библиотека</div>
        <nav class="side-nav">
          <div class="nav-item is-active"><span class="nav-glyph">◉</span>Главная</div>
          <div class="nav-item"><span class="nav-glyph">⌕</span>Поиск</div>
          <div class="nav-item"><span class="nav-glyph">≋</span>Моя волна</div>
          <div class="nav-item"><span class="nav-glyph">▤</span>Плейлисты</div>
          <div class="nav-item"><span class="nav-glyph">♡</span>Любимые</div>
        </nav>
      </div>
      <div>
        <div class="sidebar__label">Система</div>
        <nav class="side-nav">
          <div class="nav-item"><span class="nav-glyph">⚙</span>Настройки</div>
          <div class="nav-item"><span class="nav-glyph">◫</span>Моды</div>
        </nav>
      </div>
      <div class="sidebar__footer"><span>v1.2.0</span><span>nothing os</span></div>
    </aside>
    <main class="page">
      <div class="page-kicker">персональная волна · ${escHtml(assets.type)}</div>
      <h1 class="page-title">ничего лишнего</h1>
      <div class="chips"><span class="chip is-active">Для вас</span><span class="chip">Новое</span><span class="chip">Спокойное</span><span class="chip">Ночное</span></div>
      <div class="section-head"><h2 class="section-title">сейчас в тренде</h2><span class="section-meta">04 / 20</span></div>
      <div class="cards-grid">
        <div class="card"><div class="card__art" data-glyph="N" style="--cover: linear-gradient(145deg,#ff4d55,#7c0c18)"><span class="card__play">▶</span></div><div class="card__title">Neon Nothing</div><div class="card__sub">Nothing OS</div></div>
        <div class="card"><div class="card__art" data-glyph="◌" style="--cover: linear-gradient(145deg,#7dd3fc,#1e3a8a)"><span class="card__play">▶</span></div><div class="card__title">Cold Storage</div><div class="card__sub">Frost</div></div>
        <div class="card"><div class="card__art" data-glyph="✦" style="--cover: linear-gradient(145deg,#b478ff,#4c1d95)"><span class="card__play">▶</span></div><div class="card__title">Hologram</div><div class="card__sub">Studio</div></div>
        <div class="card"><div class="card__art" data-glyph="." style="--cover: linear-gradient(145deg,#f5f5f6,#6b6b75)"><span class="card__play">▶</span></div><div class="card__title">Monochrome</div><div class="card__sub">Mono</div></div>
      </div>
      <div class="panel"><span class="panel__glyph">≋</span><span class="panel__text"><b>Моя волна</b><small>подстраивается под вас</small></span><span class="panel__btn">Слушать</span></div>
    </main>
  </div>
  <footer class="player">
    <div class="player__left"><div class="player__cover"></div><div class="player__meta"><div class="player__title">Nothing — Mod Preview</div><div class="player__sub">${escHtml(String(project.author || 'Nothing'))} · local</div></div></div>
    <div class="player__center">
      <div class="player__controls"><span>↺</span><span>⏮</span><b>▶</b><span>⏭</span><span>↻</span></div>
      <div class="player__rail"><div class="player__progress"></div></div>
      <div class="player__times"><span>1:24</span><span>3:58</span></div>
    </div>
    <div class="player__right"><span>♡</span><span>▤</span><span class="volume"></span></div>
  </footer>
</div>
</body></html>`;
  }

  function escHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
    ));
  }

  function cssSize(css) {
    const bytes = new Blob([String(css || '')]).size;
    return bytes >= 1024 ? `${(bytes / 1024).toFixed(1)} КБ` : `${bytes} Б`;
  }

  window.StudioEngine = {
    slugify,
    cssId,
    projectType,
    buildVars,
    buildAssets,
    buildVmod,
    importVmod,
    buildPreviewDoc,
    cssSize,
    cleanValues,
    safeCss,
    escHtml
  };
})();
