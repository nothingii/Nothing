import { esc, openModal, toast } from './ui.js';

const STORAGE_KEY = 'nothing.trackNotes';
const MAX_LENGTH = 2000;

function noteKey(track) {
  if (!track) return '';
  return String(track.id || `${track.artist || ''}|${track.title || ''}`).slice(0, 200);
}

function loadNotes() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  } catch {
    return {};
  }
}

function saveNotes(notes) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}

export function getTrackNote(track) {
  const key = noteKey(track);
  if (!key) return '';
  const value = loadNotes()[key];
  return typeof value === 'string' ? value : '';
}

export function setTrackNote(track, text) {
  const key = noteKey(track);
  if (!key) return '';
  const notes = loadNotes();
  const value = String(text || '').trim().slice(0, MAX_LENGTH);
  if (value) notes[key] = value;
  else delete notes[key];
  saveNotes(notes);
  return value;
}

export function openTrackNoteEditor(track) {
  if (!track) return;
  const current = getTrackNote(track);
  const { close } = openModal({
    title: current ? 'Заметка к треку' : 'Новая заметка',
    sub: `${track.artist || 'Неизвестный исполнитель'} — ${track.title || 'Без названия'}`,
    className: 'note-modal',
    body: `<label class="note-editor">
        <span>Личная заметка</span>
        <textarea class="input" data-note-text maxlength="${MAX_LENGTH}" placeholder="Например: вернуться к этому треку вечером, вспомнить концерт, сохранить строчку…">${esc(current)}</textarea>
      </label>
      <div class="note-editor__meta"><span data-note-count>${current.length}</span> / ${MAX_LENGTH} · хранится только на этом устройстве</div>
      <div class="modal__actions note-editor__actions">
        ${current ? `<button class="btn btn--sm btn--ghost" data-note-delete>${esc('Удалить')}</button>` : ''}
        <button class="btn btn--sm btn--ghost" data-close>Отмена</button>
        <button class="btn btn--sm" data-note-save>Сохранить</button>
      </div>`,
    onMount(root) {
      const input = root.querySelector('[data-note-text]');
      const count = root.querySelector('[data-note-count]');
      const save = root.querySelector('[data-note-save]');
      const remove = root.querySelector('[data-note-delete]');
      const paintCount = () => {
        if (count) count.textContent = String(input ? input.value.length : 0);
      };
      if (input) {
        input.addEventListener('input', paintCount);
        setTimeout(() => {
          input.focus();
          input.setSelectionRange(input.value.length, input.value.length);
        }, 40);
        input.addEventListener('keydown', (event) => {
          if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
            event.preventDefault();
            save?.click();
          }
        });
      }
      paintCount();
      if (save) {
        save.addEventListener('click', () => {
          setTrackNote(track, input ? input.value : '');
          toast('Заметка сохранена', 'success');
          close();
        });
      }
      if (remove) {
        remove.addEventListener('click', () => {
          setTrackNote(track, '');
          toast('Заметка удалена', 'info');
          close();
        });
      }
    }
  });
}
