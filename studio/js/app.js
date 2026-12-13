'use strict';

/* Nothing Mod Studio — application shell and project state. */

(function () {
  const { blocks, byId, presets, defaultsFor, CATEGORY_LABELS, helpers } = window.StudioData;
  const Engine = window.StudioEngine;
  const STORAGE_KEY = 'nothing.modstudio.project.v1';
  const MAX_BLOCKS = 40;
  const MAX_HISTORY = 60;

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const esc = Engine.escHtml;

  const el = {
    palette: $('#palette'),
    paletteCount: $('#paletteCount'),
    paletteTabs: $('#paletteTabs'),
    presets: $('#presets'),
    workspace: $('#workspace'),
    canvasScroll: $('#canvasScroll'),
    projectName: $('#projectName'),
    modId: $('#modId'),
    modVersion: $('#modVersion'),
    modAuthor: $('#modAuthor'),
    modDescription: $('#modDescription'),
    exportName: $('#exportName'),
    exportBtn: $('#exportBtn'),
    exportBtnBottom: $('#exportBtnBottom'),
    importBtn: $('#importBtn'),
    importFile: $('#importFile'),
    resetProjectBtn: $('#resetProjectBtn'),
    undoBtn: $('#undoBtn'),
    redoBtn: $('#redoBtn'),
    addBlockBtn: $('#addBlockBtn'),
    blockCount: $('#blockCount'),
    blockStat: $('#blockStat'),
    modTypeLabel: $('#modTypeLabel'),
    cssSize: $('#cssSize'),
    saveState: $('#saveState'),
    saveLabel: $('[data-save-label]'),
    statusHint: $('#statusHint'),
    previewFrame: $('#previewFrame'),
    previewUrl: $('#previewUrl'),
    toasts: $('#toasts')
  };

  const ui = {
    category: 'all',
    collapsed: new Set(),
    draggedUid: '',
    editBaseline: null,
    idLocked: false,
    loaded: false
  };

  const history = { past: [], future: [] };
  let saveTimer = 0;
  let previewTimer = 0;
  let dirty = false;
  let project = null;

  /* ---------------------------------------------------------
     Project construction
     --------------------------------------------------------- */
  function uid() {
    return `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  }

  function blockEntry(blockId, values) {
    const def = byId[blockId];
    if (!def) return null;
    return {
      uid: uid(),
      blockId,
      values: Engine.cleanValues(def, values || {})
    };
  }

  function projectFromPreset(preset) {
    const usable = preset.blocks.filter((item) => byId[item.block]);
    const blocksUsed = usable.map((item) => blockEntry(item.block, item.values)).filter(Boolean);
    return {
      name: preset.meta.name,
      id: preset.meta.id,
      version: '1.0.0',
      author: 'Nothing',
      description: preset.meta.description,
      blocks: blocksUsed,
      importedVars: {},
      importedFeatures: {},
      importedCursor: ''
    };
  }

  function normalizeProject(raw) {
    const fallback = projectFromPreset(presets[0]);
    if (!raw || typeof raw !== 'object') return fallback;
    const list = Array.isArray(raw.blocks) ? raw.blocks.slice(0, MAX_BLOCKS) : [];
    const seen = new Set();
    const cleanBlocks = [];
    for (const item of list) {
      const def = byId[item && item.blockId];
      if (!def) continue;
      const entry = blockEntry(def.id, item.values);
      if (!entry) continue;
      if (item.uid && !seen.has(item.uid)) {
        entry.uid = String(item.uid).slice(0, 64);
        seen.add(entry.uid);
      }
      cleanBlocks.push(entry);
    }
    const importedVars = {};
    if (raw.importedVars && typeof raw.importedVars === 'object') {
      for (const [key, value] of Object.entries(raw.importedVars)) {
        if (/^--[a-z0-9-]+$/i.test(key)) importedVars[key] = String(value).slice(0, 400);
      }
    }
    return {
      name: String(raw.name || fallback.name).slice(0, 80),
      id: String(raw.id || fallback.id).slice(0, 64),
      version: String(raw.version || '1.0.0').slice(0, 24),
      author: String(raw.author || 'Nothing').slice(0, 60),
      description: String(raw.description || '').slice(0, 500),
      blocks: cleanBlocks,
      importedVars,
      importedFeatures: raw.importedFeatures && typeof raw.importedFeatures === 'object' ? raw.importedFeatures : {},
      importedCursor: String(raw.importedCursor || '').slice(0, 20000)
    };
  }

  function restoreProject() {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (stored && stored.project) {
        ui.loaded = true;
        return normalizeProject(stored.project);
      }
    } catch {
      // ignore a corrupted autosave
    }
    ui.loaded = false;
    return projectFromPreset(presets[0]);
  }

  function snapshot() {
    return JSON.stringify(project);
  }

  function pushHistory(baseline) {
    const value = baseline || snapshot();
    if (history.past[history.past.length - 1] === value) return;
    history.past.push(value);
    if (history.past.length > MAX_HISTORY) history.past.shift();
    history.future.length = 0;
    updateHistoryButtons();
  }

  function restoreSnapshot(value) {
    project = normalizeProject(JSON.parse(value));
    ui.collapsed = new Set([...ui.collapsed].filter((id) => project.blocks.some((item) => item.uid === id)));
    renderAll();
    markDirty();
  }

  function undo() {
    if (!history.past.length) return;
    history.future.push(snapshot());
    const value = history.past.pop();
    restoreSnapshot(value);
    updateHistoryButtons();
    setStatus('Отменено');
  }

  function redo() {
    if (!history.future.length) return;
    history.past.push(snapshot());
    const value = history.future.pop();
    restoreSnapshot(value);
    updateHistoryButtons();
    setStatus('Повторено');
  }

  function updateHistoryButtons() {
    if (el.undoBtn) el.undoBtn.disabled = !history.past.length;
    if (el.redoBtn) el.redoBtn.disabled = !history.future.length;
  }

  /* ---------------------------------------------------------
     Rendering
     --------------------------------------------------------- */
  function fieldHtml(def, field, value) {
    const key = field.key;
    if (field.type === 'note') {
      return `<div class="b-field b-field--wide b-note"><p>${esc(field.text || '')}</p></div>`;
    }
    const label = `<span>${esc(field.label || key)}</span>`;
    if (field.type === 'color') {
      const color = helpers.normHex(value, field.def);
      return `<label class="b-field">${label}<div class="b-color"><input type="color" data-key="${esc(key)}" value="${color}"><input type="text" data-key="${esc(key)}" data-color-text value="${color}" spellcheck="false"></div></label>`;
    }
    if (field.type === 'range') {
      const current = helpers.num(value, field.def, field.min, field.max);
      return `<label class="b-field">${label}<div class="b-range"><input type="range" data-key="${esc(key)}" min="${field.min}" max="${field.max}" step="${field.step || 1}" value="${current}"><output data-output="${esc(key)}">${current}${field.suffix || ''}</output></div></label>`;
    }
    if (field.type === 'select') {
      const options = (field.options || []).map(([optionValue, title]) => `<option value="${esc(optionValue)}" ${value === optionValue ? 'selected' : ''}>${esc(title)}</option>`).join('');
      return `<label class="b-field">${label}<select data-key="${esc(key)}">${options}</select></label>`;
    }
    if (field.type === 'toggle') {
      return `<div class="b-field">${label}<div class="b-toggle"><input type="checkbox" id="toggle-${esc(key)}" data-key="${esc(key)}" ${value !== false ? 'checked' : ''}><label for="toggle-${esc(key)}">${value !== false ? 'включено' : 'выключено'}</label></div></div>`;
    }
    if (field.type === 'textarea') {
      return `<label class="b-field b-field--wide">${label}<textarea data-key="${esc(key)}" spellcheck="false" placeholder="${esc(field.placeholder || '')}">${esc(value || '')}</textarea></label>`;
    }
    if (field.type === 'number') {
      return `<label class="b-field">${label}<input type="number" data-key="${esc(key)}" min="${field.min != null ? field.min : ''}" max="${field.max != null ? field.max : ''}" step="${field.step || 1}" value="${esc(value)}"></label>`;
    }
    return `<label class="b-field">${label}<input type="text" data-key="${esc(key)}" value="${esc(value || '')}" spellcheck="false" ${field.placeholder ? `placeholder="${esc(field.placeholder)}"` : ''}></label>`;
  }

  function blockHtml(item, index) {
    const def = byId[item.blockId];
    if (!def) return '';
    const collapsed = ui.collapsed.has(item.uid);
    const fields = (def.fields || []).map((field) => fieldHtml(def, field, item.values[field.key])).join('');
    return `<article class="mod-block${collapsed ? ' is-collapsed' : ''}" data-uid="${esc(item.uid)}" draggable="true" style="--block-color:${def.color}">
      <div class="mod-block__head">
        <span class="mod-block__drag" aria-hidden="true">⋮⋮</span>
        <span class="mod-block__index">${String(index + 1).padStart(2, '0')}</span>
        <span class="mod-block__glyph">${esc(def.glyph)}</span>
        <div class="mod-block__titles"><b>${esc(def.name)}</b><small>${esc(def.hint)}</small></div>
        <span class="mod-block__badge">${esc(CATEGORY_LABELS[def.category] || def.category)}</span>
        <div class="mod-block__actions">
          <button class="block-action" data-act="up" title="Выше" aria-label="Переместить выше" ${index === 0 ? 'disabled' : ''}>↑</button>
          <button class="block-action" data-act="down" title="Ниже" aria-label="Переместить ниже" ${index === project.blocks.length - 1 ? 'disabled' : ''}>↓</button>
          <button class="block-action" data-act="dup" title="Дублировать" aria-label="Дублировать">⧉</button>
          <button class="block-action" data-act="collapse" title="Свернуть" aria-label="Свернуть">${collapsed ? '▸' : '▾'}</button>
          <button class="block-action" data-act="remove" title="Удалить" aria-label="Удалить">✕</button>
        </div>
      </div>
      ${fields ? `<div class="mod-block__fields">${fields}</div>` : ''}
    </article>`;
  }

  function emptyHtml() {
    return `<div class="workspace-empty">
      <span class="workspace-empty__glyph">+</span>
      <b>Соберите первый мод</b>
      <p>Выберите блок в библиотеке слева: акцент, фон, поверхности, типографика, эффекты и функции. Всё сразу видно в превью.</p>
      <button class="btn btn--sm" data-open-palette>Открыть библиотеку <kbd>⌘/Ctrl K</kbd></button>
    </div>`;
  }

  function renderWorkspace() {
    if (!project.blocks.length) {
      el.workspace.innerHTML = emptyHtml();
    } else {
      el.workspace.innerHTML = project.blocks.map(blockHtml).join('');
    }
    updateStats();
  }

  function renderPalette() {
    const categories = ['theme', 'surface', 'effect', 'type', 'feature', 'advanced'];
    const groups = categories.map((category) => ({
      category,
      items: blocks.filter((block) => block.category === category && (ui.category === 'all' || ui.category === category))
    })).filter((group) => group.items.length);

    el.palette.innerHTML = groups.map((group) => `<section class="palette-section">
      <div class="palette-section__label"><span>${esc(CATEGORY_LABELS[group.category] || group.category)}</span><i></i></div>
      ${group.items.map((block) => `<button class="block-chip" data-add="${block.id}" draggable="true" style="--block-color:${block.color}" title="${esc(block.hint)}">
        <span class="block-chip__glyph">${esc(block.glyph)}</span>
        <span class="block-chip__body"><b>${esc(block.name)}</b><small>${esc(block.hint)}</small></span>
        <span class="block-chip__add">+</span>
      </button>`).join('')}
    </section>`).join('');

    el.paletteCount.textContent = String(groups.reduce((sum, group) => sum + group.items.length, 0));
  }

  function renderPresets() {
    el.presets.innerHTML = presets.map((preset) => `<button class="preset-btn" data-preset="${preset.id}" title="Заменить проект пресетом ${esc(preset.name)}">
      <span class="preset-swatch" style="--preset-color:${preset.color}"></span>${esc(preset.name)}
    </button>`).join('');
  }

  function syncMetaInputs() {
    el.projectName.value = project.name;
    el.modId.value = project.id;
    el.modVersion.value = project.version;
    el.modAuthor.value = project.author;
    el.modDescription.value = project.description;
    updateStats();
  }

  function updateStats() {
    const assets = Engine.buildAssets(project);
    const typeNames = { theme: 'тема', style: 'стиль', feature: 'функция', cursor: 'курсор' };
    if (el.blockCount) el.blockCount.textContent = String(project.blocks.length);
    if (el.blockStat) el.blockStat.textContent = `${project.blocks.length} ${project.blocks.length === 1 ? 'блок' : 'блоков'}`;
    if (el.modTypeLabel) el.modTypeLabel.textContent = typeNames[assets.type] || 'тема';
    if (el.cssSize) el.cssSize.textContent = Engine.cssSize(assets.css);
    if (el.exportName) el.exportName.textContent = `${Engine.slugify(project.id, 'my-nothing-mod')}.vmod`;
    if (el.previewUrl) el.previewUrl.textContent = `nothing://preview/${Engine.slugify(project.id, 'mod')}`;
    updateHistoryButtons();
  }

  function renderAll() {
    syncMetaInputs();
    renderWorkspace();
    updatePreview();
  }

  /* ---------------------------------------------------------
     Preview
     --------------------------------------------------------- */
  function updatePreview() {
    const frame = el.previewFrame;
    if (!frame) return;
    const designWidth = 880;
    const designHeight = 620;
    const width = Math.max(220, frame.clientWidth || 360);
    const zoom = Math.min(1, width / designWidth);
    frame.style.height = `${Math.max(210, Math.min(340, Math.round(designHeight * zoom)))}px`;
    try {
      frame.srcdoc = Engine.buildPreviewDoc(project, { zoom });
    } catch {
      // keep the previous preview if a custom block is malformed
    }
  }

  function schedulePreview() {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(updatePreview, 200);
  }

  /* ---------------------------------------------------------
     Persistence & state labels
     --------------------------------------------------------- */
  function setSaveState(kind, text) {
    if (!el.saveState) return;
    el.saveState.classList.toggle('is-dirty', kind === 'dirty');
    el.saveState.classList.toggle('is-saved', kind === 'saved');
    if (el.saveLabel) el.saveLabel.textContent = text;
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, savedAt: Date.now(), project }));
      dirty = false;
      const time = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
      setSaveState('saved', `Сохранено · ${time}`);
    } catch {
      setSaveState('dirty', 'Не удалось сохранить');
      toast('Автосохранение недоступно', 'Локальное хранилище переполнено или отключено. Экспортируйте .vmod.', 'error');
    }
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(persist, 700);
  }

  function markDirty() {
    dirty = true;
    setSaveState('dirty', 'Не сохранено · автосохранение');
    scheduleSave();
  }

  function setStatus(text) {
    if (el.statusHint) el.statusHint.textContent = text || 'Готово к сборке';
  }

  function toast(title, message, kind) {
    if (!el.toasts) return;
    const node = document.createElement('div');
    node.className = `toast${kind ? ` is-${kind}` : ''}`;
    node.innerHTML = `<div><b>${esc(title)}</b>${message ? esc(message) : ''}</div>`;
    el.toasts.append(node);
    setTimeout(() => {
      node.style.opacity = '0';
      node.style.transform = 'translateY(5px)';
      node.style.transition = 'opacity .2s ease, transform .2s ease';
      setTimeout(() => node.remove(), 220);
    }, 4600);
  }

  /* ---------------------------------------------------------
     Mutations
     --------------------------------------------------------- */
  function addBlock(blockId, atIndex) {
    if (project.blocks.length >= MAX_BLOCKS) {
      toast('Лимит блоков', `В одном моде может быть не больше ${MAX_BLOCKS} блоков.`, 'error');
      return;
    }
    const def = byId[blockId];
    if (!def) return;
    pushHistory();
    const entry = blockEntry(blockId);
    const index = atIndex == null ? project.blocks.length : Math.max(0, Math.min(project.blocks.length, atIndex));
    project.blocks.splice(index, 0, entry);
    ui.collapsed.delete(entry.uid);
    renderWorkspace();
    updateStats();
    schedulePreview();
    markDirty();
    setStatus(`Добавлен блок «${def.name}»`);
    requestAnimationFrame(() => {
      const node = el.workspace.querySelector(`[data-uid="${entry.uid}"]`);
      if (node) node.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  }

  function removeBlock(item) {
    pushHistory();
    project.blocks = project.blocks.filter((entry) => entry.uid !== item.uid);
    ui.collapsed.delete(item.uid);
    renderWorkspace();
    schedulePreview();
    markDirty();
    setStatus('Блок удалён · Ctrl+Z вернёт');
  }

  function moveBlock(uidValue, direction) {
    const index = project.blocks.findIndex((item) => item.uid === uidValue);
    const next = index + direction;
    if (index < 0 || next < 0 || next >= project.blocks.length) return;
    pushHistory();
    const [item] = project.blocks.splice(index, 1);
    project.blocks.splice(next, 0, item);
    renderWorkspace();
    schedulePreview();
    markDirty();
  }

  function duplicateBlock(uidValue) {
    if (project.blocks.length >= MAX_BLOCKS) {
      toast('Лимит блоков', `В одном моде может быть не больше ${MAX_BLOCKS} блоков.`, 'error');
      return;
    }
    const index = project.blocks.findIndex((item) => item.uid === uidValue);
    if (index < 0) return;
    pushHistory();
    const source = project.blocks[index];
    const copy = { uid: uid(), blockId: source.blockId, values: { ...source.values } };
    project.blocks.splice(index + 1, 0, copy);
    renderWorkspace();
    schedulePreview();
    markDirty();
    setStatus('Блок дублирован');
  }

  function applyPreset(presetId, { silent = false } = {}) {
    const preset = presets.find((entry) => entry.id === presetId);
    if (!preset) return;
    if (!silent) pushHistory();
    project = projectFromPreset(preset);
    ui.collapsed.clear();
    ui.idLocked = false;
    renderAll();
    if (!silent) markDirty();
    setStatus(`Пресет «${preset.name}»`);
    if (!silent) toast('Пресет применён', `${preset.name}: ${project.blocks.length} блоков. Ctrl+Z вернёт прошлый проект.`, 'success');
  }

  /* ---------------------------------------------------------
     Import / export
     --------------------------------------------------------- */
  function downloadBlob(content, filename) {
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  async function exportMod() {
    const result = Engine.buildVmod(project);
    if (!result.ok) {
      toast('Не удалось собрать мод', result.errors.join(' '), 'error');
      setStatus('Ошибка сборки');
      return;
    }
    if (result.warnings.length) {
      toast('Мод собран с замечаниями', result.warnings.join(' '), 'warning');
    }
    persist();
    if (window.studio && typeof window.studio.saveMod === 'function') {
      const saved = await window.studio.saveMod({
        filename: result.filename.replace(/\.vmod$/i, ''),
        content: result.content
      });
      if (saved && saved.saved) {
        setStatus(`Сохранено · ${result.filename}`);
        toast('Мод сохранён', `${saved.path || result.filename}. Установите его в «Настройки → Моды».`, 'success');
      } else if (saved && saved.error) {
        toast('Не удалось сохранить', saved.error, 'error');
      }
      return;
    }
    downloadBlob(result.content, result.filename);
    setStatus(`Скачано · ${result.filename}`);
    toast('Мод скачан', `${result.filename}: установите в «Настройки → Моды».`, 'success');
  }

  function applyImportedProject(imported, warnings) {
    pushHistory();
    project = normalizeProject(imported);
    ui.collapsed.clear();
    ui.idLocked = true;
    renderAll();
    markDirty();
    setStatus(`Импортирован · ${project.name}`);
    toast('Мод открыт', `${project.name} · ${project.blocks.length} блоков.${warnings.length ? ` ${warnings.join(' ')}` : ''}`, warnings.length ? 'warning' : 'success');
  }

  function importFromText(content) {
    const result = Engine.importVmod(content);
    if (!result.ok) {
      toast('Не удалось открыть мод', result.error, 'error');
      return;
    }
    applyImportedProject(result.project, result.warnings || []);
  }

  async function importMod() {
    if (window.studio && typeof window.studio.openMod === 'function') {
      const opened = await window.studio.openMod();
      if (opened && opened.opened) importFromText(opened.content);
      else if (opened && opened.error) toast('Не удалось открыть файл', opened.error, 'error');
      return;
    }
    if (el.importFile) el.importFile.click();
  }

  /* ---------------------------------------------------------
     Input handling
     --------------------------------------------------------- */
  function findItem(node) {
    const card = node.closest('[data-uid]');
    if (!card) return null;
    return project.blocks.find((item) => item.uid === card.dataset.uid) || null;
  }

  function syncColorPair(target, key, value) {
    const wrap = target.closest('.b-color');
    if (!wrap) return;
    if (target.type === 'color') {
      const text = wrap.querySelector('[data-color-text]');
      if (text) text.value = value;
    } else {
      const color = helpers.normHex(value, '');
      if (color) {
        const picker = wrap.querySelector('input[type="color"]');
        if (picker) picker.value = color;
      }
    }
    const output = wrap.closest('.b-field') && wrap.closest('.b-field').querySelector('output');
    if (output) output.textContent = value;
  }

  function handleFieldInput(event) {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const key = target.dataset.key;
    if (!key || !['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return;
    const item = findItem(target);
    if (!item) return;
    const def = byId[item.blockId];
    const field = (def.fields || []).find((entry) => entry.key === key);
    if (!field) return;

    let value = target.value;
    if (field.type === 'toggle') value = target.checked;
    if (field.type === 'range' || field.type === 'number') value = Number(target.value);

    item.values[key] = value;

    if (field.type === 'color') syncColorPair(target, key, value);
    if (field.type === 'range') {
      const output = target.closest('.b-range') && target.closest('.b-range').querySelector('output');
      if (output) output.textContent = `${value}${field.suffix || ''}`;
    }
    if (field.type === 'toggle') {
      const label = target.closest('.b-toggle') && target.closest('.b-toggle').querySelector('label');
      if (label) label.textContent = target.checked ? 'включено' : 'выключено';
    }

    markDirty();
    schedulePreview();
    updateStats();
  }

  function handleAction(event) {
    const button = event.target.closest('[data-act]');
    if (!button) return;
    const item = findItem(button);
    if (!item) return;
    const action = button.dataset.act;
    if (action === 'up') moveBlock(item.uid, -1);
    if (action === 'down') moveBlock(item.uid, 1);
    if (action === 'dup') duplicateBlock(item.uid);
    if (action === 'remove') removeBlock(item);
    if (action === 'collapse') {
      if (ui.collapsed.has(item.uid)) ui.collapsed.delete(item.uid);
      else ui.collapsed.add(item.uid);
      const card = button.closest('.mod-block');
      if (card) {
        card.classList.toggle('is-collapsed', ui.collapsed.has(item.uid));
        button.textContent = ui.collapsed.has(item.uid) ? '▸' : '▾';
      }
    }
  }

  /* ---------------------------------------------------------
     Drag & drop
     --------------------------------------------------------- */
  let cardDragUid = '';

  function clearDropHints() {
    $$('.mod-block').forEach((node) => node.classList.remove('is-drop-before', 'is-drop-after', 'is-dragging'));
    el.workspace.classList.remove('is-dragover');
  }

  function bindDragAndDrop() {
    el.palette.addEventListener('dragstart', (event) => {
      const chip = event.target.closest('[data-add]');
      if (!chip) return;
      event.dataTransfer.setData('application/x-studio-block', chip.dataset.add);
      event.dataTransfer.setData('text/plain', chip.dataset.add);
      event.dataTransfer.effectAllowed = 'copy';
    });

    el.workspace.addEventListener('dragstart', (event) => {
      const card = event.target.closest('.mod-block');
      if (!card) return;
      if (event.target.closest('input, textarea, select, button, .b-field, .mod-block__actions')) {
        event.preventDefault();
        return;
      }
      cardDragUid = card.dataset.uid;
      event.dataTransfer.setData('application/x-studio-card', cardDragUid);
      event.dataTransfer.setData('text/plain', cardDragUid);
      event.dataTransfer.effectAllowed = 'move';
      card.classList.add('is-dragging');
    });

    el.workspace.addEventListener('dragover', (event) => {
      const types = Array.from(event.dataTransfer.types || []);
      if (!types.includes('application/x-studio-block') && !types.includes('application/x-studio-card') && !cardDragUid) return;
      event.preventDefault();
      el.workspace.classList.add('is-dragover');
      const card = event.target.closest('.mod-block');
      $$('.mod-block').forEach((node) => node.classList.remove('is-drop-before', 'is-drop-after'));
      if (card && cardDragUid) {
        const rect = card.getBoundingClientRect();
        card.classList.add(event.clientY < rect.top + rect.height / 2 ? 'is-drop-before' : 'is-drop-after');
      }
    });

    el.workspace.addEventListener('drop', (event) => {
      event.preventDefault();
      const blockId = event.dataTransfer.getData('application/x-studio-block');
      if (blockId) {
        const card = event.target.closest('.mod-block');
        let index = project.blocks.length;
        if (card) {
          const rect = card.getBoundingClientRect();
          const cardIndex = project.blocks.findIndex((item) => item.uid === card.dataset.uid);
          index = event.clientY < rect.top + rect.height / 2 ? cardIndex : cardIndex + 1;
        }
        addBlock(blockId, index);
        clearDropHints();
        return;
      }
      const dragged = event.dataTransfer.getData('application/x-studio-card') || cardDragUid;
      if (!dragged) return;
      const from = project.blocks.findIndex((item) => item.uid === dragged);
      const card = event.target.closest('.mod-block');
      if (from < 0 || !card) {
        clearDropHints();
        return;
      }
      const targetUid = card.dataset.uid;
      if (targetUid === dragged) {
        clearDropHints();
        return;
      }
      let to = project.blocks.findIndex((item) => item.uid === targetUid);
      const rect = card.getBoundingClientRect();
      if (event.clientY >= rect.top + rect.height / 2) to += 1;
      if (to > from) to -= 1;
      pushHistory();
      const [moved] = project.blocks.splice(from, 1);
      project.blocks.splice(Math.max(0, Math.min(project.blocks.length, to)), 0, moved);
      clearDropHints();
      renderWorkspace();
      schedulePreview();
      markDirty();
    });

    el.workspace.addEventListener('dragend', () => {
      cardDragUid = '';
      clearDropHints();
    });

    el.workspace.addEventListener('dragleave', (event) => {
      if (event.target === el.workspace) el.workspace.classList.remove('is-dragover');
    });

    document.addEventListener('dragover', (event) => {
      if (Array.from(event.dataTransfer.types || []).includes('Files')) event.preventDefault();
    });

    document.addEventListener('drop', (event) => {
      const file = event.dataTransfer.files && event.dataTransfer.files[0];
      if (!file) return;
      event.preventDefault();
      if (!/\.(vmod|json)$/i.test(file.name)) {
        toast('Неизвестный файл', 'Перетащите .vmod или .json, собранный в Nothing Mod Studio.', 'error');
        return;
      }
      file.text().then(importFromText).catch(() => toast('Не удалось прочитать файл', file.name, 'error'));
    });
  }

  /* ---------------------------------------------------------
     Bindings
     --------------------------------------------------------- */
  function bind() {
    el.paletteTabs.addEventListener('click', (event) => {
      const tab = event.target.closest('[data-category]');
      if (!tab) return;
      ui.category = tab.dataset.category;
      $$('.palette-tab', el.paletteTabs).forEach((node) => {
        const active = node === tab;
        node.classList.toggle('is-active', active);
        node.setAttribute('aria-selected', String(active));
      });
      renderPalette();
    });

    el.palette.addEventListener('click', (event) => {
      const chip = event.target.closest('[data-add]');
      if (!chip) return;
      addBlock(chip.dataset.add);
    });

    el.presets.addEventListener('click', (event) => {
      const button = event.target.closest('[data-preset]');
      if (button) applyPreset(button.dataset.preset);
    });

    el.workspace.addEventListener('input', handleFieldInput);
    el.workspace.addEventListener('change', handleFieldInput);
    el.workspace.addEventListener('click', (event) => {
      if (event.target.closest('[data-open-palette]')) {
        const first = el.palette.querySelector('.block-chip');
        if (first) {
          first.scrollIntoView({ block: 'nearest' });
          first.focus({ preventScroll: true });
        }
        return;
      }
      handleAction(event);
    });

    el.workspace.addEventListener('focusin', (event) => {
      if (event.target.matches('input, textarea, select')) {
        if (ui.editBaseline == null) ui.editBaseline = snapshot();
      }
    });

    el.workspace.addEventListener('focusout', () => {
      if (ui.editBaseline != null) {
        if (ui.editBaseline !== snapshot()) pushHistory(ui.editBaseline);
        ui.editBaseline = null;
      }
    });

    const bindMeta = (input, key, transform) => {
      if (!input) return;
      input.addEventListener('input', () => {
        project[key] = transform ? transform(input.value) : input.value;
        markDirty();
        updateStats();
        schedulePreview();
        if (key === 'name' && !ui.idLocked) {
          project.id = Engine.slugify(input.value, 'my-nothing-mod');
          el.modId.value = project.id;
          updateStats();
        }
      });
    };

    bindMeta(el.projectName, 'name');
    bindMeta(el.modVersion, 'version');
    bindMeta(el.modAuthor, 'author');
    bindMeta(el.modDescription, 'description');

    if (el.modId) {
      el.modId.addEventListener('input', () => {
        ui.idLocked = true;
        project.id = el.modId.value;
        markDirty();
        updateStats();
        schedulePreview();
      });
      el.modId.addEventListener('blur', () => {
        project.id = Engine.slugify(el.modId.value, 'my-nothing-mod');
        el.modId.value = project.id;
        updateStats();
      });
    }

    el.importBtn.addEventListener('click', importMod);
    el.exportBtn.addEventListener('click', exportMod);
    el.exportBtnBottom.addEventListener('click', exportMod);
    el.undoBtn.addEventListener('click', undo);
    el.redoBtn.addEventListener('click', redo);

    el.addBlockBtn.addEventListener('click', () => {
      const first = el.palette.querySelector('.block-chip');
      if (first) {
        first.scrollIntoView({ block: 'nearest' });
        first.focus({ preventScroll: true });
      }
    });

    el.resetProjectBtn.addEventListener('click', () => {
      applyPreset(presets[0].id);
    });

    if (el.importFile) {
      el.importFile.addEventListener('change', () => {
        const file = el.importFile.files && el.importFile.files[0];
        if (!file) return;
        file.text().then(importFromText).catch(() => toast('Не удалось прочитать файл', file.name, 'error'));
        el.importFile.value = '';
      });
    }

    $$('[data-win]').forEach((button) => {
      button.addEventListener('click', () => {
        if (!window.studio) return;
        const action = button.dataset.win;
        if (action === 'close') window.studio.close();
        if (action === 'min') window.studio.minimize();
        if (action === 'max') window.studio.toggleMaximize();
      });
    });

    window.addEventListener('resize', () => {
      clearTimeout(previewTimer);
      previewTimer = setTimeout(updatePreview, 160);
    });

    window.addEventListener('keydown', (event) => {
      const mod = event.ctrlKey || event.metaKey;
      if (!mod) return;
      const key = event.key.toLowerCase();
      const editing = event.target.matches('input, textarea, select');
      if (key === 's') {
        event.preventDefault();
        exportMod();
      } else if (key === 'o') {
        event.preventDefault();
        importMod();
      } else if (key === 'z' && !editing) {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
      } else if (key === 'y' && !editing) {
        event.preventDefault();
        redo();
      } else if (key === 'k') {
        event.preventDefault();
        const first = el.palette.querySelector('.block-chip');
        if (first) first.focus();
      }
    });

    window.addEventListener('beforeunload', () => {
      if (dirty) persist();
    });

    bindDragAndDrop();
  }

  /* ---------------------------------------------------------
     Boot
     --------------------------------------------------------- */
  function init() {
    project = restoreProject();
    renderPalette();
    renderPresets();
    syncMetaInputs();
    renderWorkspace();
    bind();
    updatePreview();
    updateHistoryButtons();
    if (ui.loaded) {
      const time = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
      setSaveState('saved', `Восстановлено · ${time}`);
      setStatus('Проект восстановлен из локального хранилища');
    } else {
      setSaveState('saved', 'Локальный проект');
      setStatus('Готово к сборке');
    }
    document.body.classList.add('is-ready');
  }

  window.__studio = {
    get project() {
      return project;
    },
    getProject: () => JSON.parse(snapshot()),
    build: () => Engine.buildVmod(project),
    preview: () => Engine.buildPreviewDoc(project, { zoom: 0.42 }),
    applyPreset,
    addBlock,
    exportMod,
    importFromText,
    undo,
    redo,
    history
  };

  init();
})();
