'use strict';

/* Nothing Mod Studio — block library and presets. CSS targets the same
   class names as Nothing, so the live preview and the real app share code. */

(function () {
  const CATEGORY_LABELS = {
    theme: 'Тема',
    surface: 'Стиль',
    effect: 'Эффекты',
    type: 'Текст',
    feature: 'Функции',
    advanced: 'Своё'
  };

  const FONTS = {
    doto: '"Doto", "Inter", monospace',
    inter: '"Inter", "Segoe UI Variable", "Segoe UI", sans-serif',
    cascadia: '"Cascadia Mono", "Consolas", ui-monospace, monospace',
    serif: '"Georgia", "Times New Roman", serif',
    grotesk: '"Arial Black", "Inter", sans-serif'
  };

  function normHex(value, fallback) {
    let raw = String(value == null ? '' : value).trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(raw)) raw = raw.split('').map((ch) => ch + ch).join('');
    if (!/^[0-9a-f]{6}$/i.test(raw)) return fallback;
    return `#${raw.toLowerCase()}`;
  }

  function rgb(hex) {
    const value = normHex(hex, '#d71921');
    return {
      r: parseInt(value.slice(1, 3), 16),
      g: parseInt(value.slice(3, 5), 16),
      b: parseInt(value.slice(5, 7), 16)
    };
  }

  function rgba(hex, alpha) {
    const { r, g, b } = rgb(hex);
    const a = Math.max(0, Math.min(1, Number(alpha) || 0));
    return `rgba(${r},${g},${b},${a.toFixed(3).replace(/0+$/, '').replace(/\.$/, '')})`;
  }

  function rgbTuple(hex) {
    const { r, g, b } = rgb(hex);
    return `${r},${g},${b}`;
  }

  function num(value, fallback, min, max) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(max, Math.max(min, parsed));
  }

  function pick(value, allowed, fallback) {
    return allowed.includes(value) ? value : fallback;
  }

  function fontStack(value) {
    return FONTS[value] || FONTS.doto;
  }

  function root(ctx) {
    return ctx && ctx.root ? ctx.root : 'body.mod-theme-studio';
  }

  const blocks = [
    {
      id: 'accent',
      category: 'theme',
      color: '#ff4d55',
      glyph: '◉',
      name: 'Акцент',
      hint: 'Цвет кнопок, навигации и прогресса',
      fields: [
        { key: 'accent', label: 'Основной', type: 'color', def: '#ff2d55' },
        { key: 'accent2', label: 'Вторичный', type: 'color', def: '#ff8a5b' },
        { key: 'ink', label: 'Текст на акценте', type: 'color', def: '#1b0a10' }
      ],
      vars(v) {
        const accent = normHex(v.accent, '#ff2d55');
        const accent2 = normHex(v.accent2, '#ff8a5b');
        return {
          '--accent': accent,
          '--accent-2': accent2,
          '--accent-rgb': rgbTuple(accent),
          '--accent-ink': normHex(v.ink, '#1b0a10'),
          '--neon-soft': rgba(accent, 0.16),
          '--neon-mid': rgba(accent, 0.35),
          '--neon-strong': rgba(accent, 0.7)
        };
      },
      css(v, ctx) {
        const r = root(ctx);
        const a = normHex(v.accent, '#ff2d55');
        const a2 = normHex(v.accent2, '#ff8a5b');
        const ink = normHex(v.ink, '#1b0a10');
        return `${r} .brand-dot, ${r} .hero__dot { background: ${a} !important; box-shadow: 0 0 12px ${rgba(a, 0.8)} !important; }
${r} .nav-item.is-active { background: ${rgba(a, 0.14)} !important; color: var(--text) !important; box-shadow: inset 2px 0 0 ${a} !important; }
${r} .btn--primary { background: ${a} !important; border-color: ${a} !important; color: ${ink} !important; box-shadow: 0 10px 34px ${rgba(a, 0.22)} !important; }
${r} .btn--primary:hover { background: ${a2} !important; border-color: ${a2} !important; color: ${ink} !important; }
${r} .chip.is-active { background: ${a} !important; border-color: ${a} !important; color: ${ink} !important; }
${r} .seek__fill, ${r} .player__progress { background: linear-gradient(90deg, ${a}, ${a2}) !important; box-shadow: 0 0 14px ${rgba(a, 0.4)} !important; }
${r} .text-link, ${r} .accent { color: ${a2} !important; }
${r} .card:hover .card__art, ${r} .card.is-playing .card__art { border-color: ${rgba(a, 0.5)} !important; }
${r} input:focus, ${r} textarea:focus, ${r} select:focus { border-color: ${rgba(a, 0.55)} !important; box-shadow: 0 0 0 3px ${rgba(a, 0.12)} !important; }`;
      }
    },
    {
      id: 'background',
      category: 'theme',
      color: '#7dd3fc',
      glyph: '▦',
      name: 'Фон',
      hint: 'Градиент, сетка или свечение',
      fields: [
        { key: 'base', label: 'Основной', type: 'color', def: '#070709' },
        { key: 'deep', label: 'Глубокий', type: 'color', def: '#0b0b12' },
        { key: 'glow', label: 'Свечение', type: 'color', def: '#d71921' },
        {
          key: 'style',
          label: 'Рисунок',
          type: 'select',
          def: 'aurora',
          options: [
            ['aurora', 'Аврора'],
            ['mesh', 'Меш'],
            ['grid', 'Сетка'],
            ['halo', 'Ореол'],
            ['flat', 'Ровный']
          ]
        },
        { key: 'strength', label: 'Сила', type: 'range', def: 45, min: 0, max: 100, step: 1, suffix: '%' }
      ],
      vars(v) {
        const base = normHex(v.base, '#070709');
        const glow = normHex(v.glow, '#d71921');
        return {
          '--bg': base,
          '--bg-2': normHex(v.deep, '#0b0b12'),
          '--nothing-grid': rgba(glow, 0.12)
        };
      },
      css(v, ctx) {
        const r = root(ctx);
        const base = normHex(v.base, '#070709');
        const deep = normHex(v.deep, '#0b0b12');
        const glow = normHex(v.glow, '#d71921');
        const style = pick(v.style, ['aurora', 'mesh', 'grid', 'halo', 'flat'], 'aurora');
        const a = num(v.strength, 45, 0, 100) / 100;
        const art = {
          aurora: `radial-gradient(680px 460px at 14% -8%, ${rgba(glow, a * 0.5)}, transparent 62%), radial-gradient(780px 520px at 88% 18%, ${rgba(glow, a * 0.24)}, transparent 66%), linear-gradient(160deg, ${deep}, ${base} 62%)`,
          mesh: `conic-gradient(from 210deg at 70% 10%, ${rgba(glow, a * 0.32)}, transparent 28%, ${rgba(glow, a * 0.16)} 52%, transparent 74%), linear-gradient(150deg, ${deep}, ${base})`,
          grid: `linear-gradient(160deg, ${deep}, ${base})`,
          halo: `radial-gradient(720px 520px at 50% 118%, ${rgba(glow, a * 0.4)}, transparent 64%), linear-gradient(180deg, ${deep}, ${base})`,
          flat: `linear-gradient(180deg, ${deep}, ${base})`
        }[style];
        const before = style === 'grid'
          ? `${r} .backdrop::before { background-image: linear-gradient(${rgba(glow, Math.max(0.05, a * 0.16))} 1px, transparent 1px), linear-gradient(90deg, ${rgba(glow, Math.max(0.05, a * 0.16))} 1px, transparent 1px) !important; background-size: 28px 28px !important; opacity: 1 !important; animation: none !important; filter: none !important; mask-image: linear-gradient(180deg, #000 20%, transparent 96%) !important; -webkit-mask-image: linear-gradient(180deg, #000 20%, transparent 96%) !important; }`
          : `${r} .backdrop::before { opacity: ${style === 'flat' ? 0 : Math.min(0.4, a * 0.22)} !important; animation: none !important; }`;
        return `${r}, ${r} .backdrop { background: ${base} !important; }
${r} .backdrop__image { background: ${art} !important; opacity: 1 !important; filter: none !important; transform: none !important; }
${r} .backdrop::after { background: radial-gradient(circle at 76% 6%, ${rgba(glow, a * 0.18)}, transparent 46%) !important; }
${before}
${r} .backdrop__orb { opacity: ${style === 'flat' ? 0 : Math.min(0.45, a * 0.3)} !important; animation: none !important; }
${r} .backdrop__shade { background: linear-gradient(180deg, ${rgba(base, 0.12)}, ${rgba(base, 0.56)}) !important; }`;
      }
    },
    {
      id: 'surfaces',
      category: 'theme',
      color: '#a78bfa',
      glyph: '▤',
      name: 'Поверхности',
      hint: 'Панели, карточки и стекло',
      fields: [
        { key: 'tint', label: 'Оттенок', type: 'color', def: '#111116' },
        { key: 'opacity', label: 'Плотность', type: 'range', def: 62, min: 10, max: 100, step: 1, suffix: '%' },
        { key: 'blur', label: 'Размытие', type: 'range', def: 18, min: 0, max: 40, step: 1, suffix: 'px' },
        { key: 'borders', label: 'Светлые грани', type: 'toggle', def: true }
      ],
      vars(v) {
        const tint = normHex(v.tint, '#111116');
        const opacity = num(v.opacity, 62, 10, 100) / 100;
        const borders = v.borders !== false;
        return {
          '--panel-alpha': String(opacity),
          '--panel': rgba(tint, opacity),
          '--panel-2': rgba(tint, Math.min(0.98, opacity + 0.1)),
          '--panel-solid': tint,
          '--field': rgba('#ffffff', borders ? 0.055 : 0.035),
          '--line': rgba('#ffffff', borders ? 0.1 : 0.035),
          '--line-strong': rgba('#ffffff', borders ? 0.18 : 0.06),
          '--glass-line': rgba('#ffffff', borders ? 0.14 : 0.04)
        };
      },
      css(v, ctx) {
        const r = root(ctx);
        const tint = normHex(v.tint, '#111116');
        const opacity = num(v.opacity, 62, 10, 100) / 100;
        const blur = num(v.blur, 18, 0, 40);
        const border = rgba('#ffffff', v.borders !== false ? 0.12 : 0.03);
        const filter = blur > 0 ? `backdrop-filter: blur(${blur}px) saturate(1.2) !important; -webkit-backdrop-filter: blur(${blur}px) saturate(1.2) !important;` : '';
        return `${r} .titlebar, ${r} .sidebar, ${r} .player { background: ${rgba(tint, Math.min(0.97, opacity + 0.16))} !important; border-color: ${border} !important; ${filter} }
${r} .card__art, ${r} .panel, ${r} .settings-section, ${r} .mod-card, ${r} .stat-block, ${r} .stat-hero__card, ${r} .playlist-hero, ${r} .now-playing__art, ${r} .track { background: linear-gradient(150deg, ${rgba(tint, Math.min(0.96, opacity + 0.18))}, ${rgba(tint, Math.max(0.2, opacity - 0.08))}) !important; border-color: ${border} !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.05), 0 18px 50px rgba(0,0,0,.26) !important; }
${r} .modal, ${r} .queue-panel, ${r} .now-playing__panel, ${r} .palette, ${r} .popover { background: ${rgba(tint, 0.94)} !important; border-color: ${border} !important; ${filter} }
${r} .input, ${r} input, ${r} textarea, ${r} select { background: var(--field) !important; border-color: var(--line) !important; }
${r} .btn { border-color: var(--line-strong) !important; background: rgba(255,255,255,.035) !important; }`;
      }
    },
    {
      id: 'text',
      category: 'theme',
      color: '#f2f2f5',
      glyph: 'T',
      name: 'Текст',
      hint: 'Основной, приглушённый и тусклый',
      fields: [
        { key: 'text', label: 'Основной', type: 'color', def: '#f5f5f6' },
        { key: 'muted', label: 'Вторичный', type: 'color', def: '#a3a3ad' },
        { key: 'dim', label: 'Тихий', type: 'color', def: '#74747f' }
      ],
      vars(v) {
        return {
          '--text': normHex(v.text, '#f5f5f6'),
          '--muted': normHex(v.muted, '#a3a3ad'),
          '--dim': normHex(v.dim, '#74747f')
        };
      },
      css(v, ctx) {
        const r = root(ctx);
        return `${r} .page-title, ${r} .section-title, ${r} .greeting__hello, ${r} .now-playing__title, ${r} .modal__title { color: var(--text) !important; }
${r} .card__title, ${r} .track__title, ${r} .player__title { color: var(--text) !important; }
${r} .card__sub, ${r} .track__artist, ${r} .player__sub, ${r} .muted { color: var(--muted) !important; }
${r} .page-kicker, ${r} .sidebar__label, ${r} .section__meta, ${r} .meta { color: var(--dim) !important; }`;
      }
    },
    {
      id: 'typography',
      category: 'type',
      color: '#febc2e',
      glyph: 'Aa',
      name: 'Типографика',
      hint: 'Шрифт заголовков и трекинг',
      fields: [
        {
          key: 'font',
          label: 'Шрифт',
          type: 'select',
          def: 'doto',
          options: [
            ['doto', 'Doto'],
            ['inter', 'Inter'],
            ['cascadia', 'Cascadia Mono'],
            ['serif', 'Serif'],
            ['grotesk', 'Grotesk']
          ]
        },
        { key: 'uppercase', label: 'ЗАГЛАВНЫЕ', type: 'toggle', def: true },
        { key: 'tracking', label: 'Трекинг', type: 'range', def: 0.05, min: 0, max: 0.2, step: 0.01, suffix: 'em' },
        { key: 'scale', label: 'Размер', type: 'range', def: 100, min: 84, max: 124, step: 1, suffix: '%' }
      ],
      vars(v) {
        return { '--display': fontStack(v.font) };
      },
      css(v, ctx) {
        const r = root(ctx);
        const font = fontStack(v.font);
        const upper = v.uppercase !== false ? 'uppercase' : 'none';
        const tracking = num(v.tracking, 0.05, 0, 0.2);
        const scale = num(v.scale, 100, 84, 124) / 100;
        return `${r} .page-title, ${r} .section-title, ${r} .greeting__hello, ${r} .now-playing__title, ${r} .modal__title, ${r} .playlist-hero__name, ${r} .settings-title, ${r} .wave-hero__title { font-family: ${font} !important; text-transform: ${upper} !important; letter-spacing: ${tracking}em !important; font-weight: 800 !important; }
${r} .page-title { font-size: calc(clamp(30px, 3.8vw, 48px) * ${scale}) !important; }
${r} .section-title, ${r} .now-playing__title { font-size: calc(clamp(18px, 2vw, 27px) * ${scale}) !important; }
${r} .card__title, ${r} .track__title, ${r} .player__title { letter-spacing: ${Math.min(0.12, tracking * 0.5)}em !important; }`;
      }
    },
    {
      id: 'radius',
      category: 'surface',
      color: '#38bdf8',
      glyph: '◜',
      name: 'Скругления',
      hint: 'Радиусы карточек и панелей',
      fields: [
        { key: 'radius', label: 'Базовый', type: 'range', def: 18, min: 0, max: 32, step: 1, suffix: 'px' },
        { key: 'radiusSm', label: 'Малый', type: 'range', def: 12, min: 0, max: 24, step: 1, suffix: 'px' },
        { key: 'radiusLg', label: 'Большой', type: 'range', def: 26, min: 0, max: 44, step: 1, suffix: 'px' }
      ],
      vars(v) {
        const base = num(v.radius, 18, 0, 32);
        return {
          '--radius': `${base}px`,
          '--radius-sm': `${num(v.radiusSm, 12, 0, 24)}px`,
          '--radius-lg': `${num(v.radiusLg, 26, 0, 44)}px`
        };
      },
      css(v, ctx) {
        const r = root(ctx);
        return `${r} .card__art, ${r} .now-playing__art, ${r} .playlist-hero { border-radius: var(--radius-lg) !important; }
${r} .panel, ${r} .settings-section, ${r} .mod-card, ${r} .stat-block, ${r} .stat-hero__card, ${r} .modal, ${r} .queue-panel { border-radius: var(--radius) !important; }
${r} .btn, ${r} .input, ${r} input, ${r} textarea, ${r} select, ${r} .card, ${r} .track { border-radius: var(--radius-sm) !important; }
${r} .player__cover { border-radius: var(--radius-sm) !important; }`;
      }
    },
    {
      id: 'density',
      category: 'surface',
      color: '#48c78e',
      glyph: '▥',
      name: 'Плотность',
      hint: 'Размер сетки и сайдбара',
      fields: [
        {
          key: 'mode',
          label: 'Режим',
          type: 'select',
          def: 'cozy',
          options: [
            ['compact', 'Компактный'],
            ['cozy', 'Обычный'],
            ['spacious', 'Просторный']
          ]
        },
        { key: 'sidebar', label: 'Сайдбар', type: 'range', def: 248, min: 210, max: 290, step: 2, suffix: 'px' }
      ],
      css(v, ctx) {
        const r = root(ctx);
        const mode = pick(v.mode, ['compact', 'cozy', 'spacious'], 'cozy');
        const config = {
          compact: { size: 140, gap: 12, pad: 14, nav: 6 },
          cozy: { size: 172, gap: 18, pad: 20, nav: 9 },
          spacious: { size: 208, gap: 24, pad: 27, nav: 11 }
        }[mode];
        const sidebar = num(v.sidebar, 248, 210, 290);
        return `${r} .sidebar { width: ${sidebar}px !important; flex-basis: ${sidebar}px !important; }
${r} .page { padding: ${config.pad}px 22px 34px !important; }
${r} .cards-grid { grid-template-columns: repeat(auto-fill, minmax(${config.size}px, 1fr)) !important; gap: ${Math.round(config.gap * 1.5)}px ${config.gap}px !important; }
${r} .shelf__row { grid-auto-columns: ${config.size}px !important; gap: ${config.gap}px !important; }
${r} .nav-item { padding-top: ${config.nav}px !important; padding-bottom: ${config.nav}px !important; }
${r} .card__title { font-size: ${mode === 'compact' ? 12 : mode === 'spacious' ? 14.5 : 13}px !important; }`;
      }
    },
    {
      id: 'player',
      category: 'surface',
      color: '#ff8a5b',
      glyph: '♫',
      name: 'Плеер',
      hint: 'Обложка, линия и тень',
      fields: [
        { key: 'cover', label: 'Обложка', type: 'range', def: 56, min: 44, max: 92, step: 2, suffix: 'px' },
        { key: 'glow', label: 'Световая линия', type: 'toggle', def: true }
      ],
      css(v, ctx) {
        const r = root(ctx);
        const cover = num(v.cover, 56, 44, 92);
        const line = v.glow !== false
          ? `${r} .player::before { content: ""; position: absolute; left: 8%; right: 8%; top: -1px; height: 1px; background: linear-gradient(90deg, transparent, var(--accent), transparent); opacity: .6; pointer-events: none; }`
          : `${r} .player::before { display: none !important; }`;
        return `${r} .player__cover { width: ${cover}px !important; height: ${cover}px !important; flex-basis: ${cover}px !important; }
${r} .player { position: relative; box-shadow: 0 -20px 66px rgba(0,0,0,.42) !important; }
${line}
${r} .player__title { font-weight: 650 !important; }`;
      }
    },
    {
      id: 'glass',
      category: 'effect',
      color: '#66f6ff',
      glyph: '◇',
      name: 'Стекло',
      hint: 'Прозрачные панели и blur',
      fields: [
        { key: 'tint', label: 'Оттенок', type: 'color', def: '#0c0c10' },
        { key: 'alpha', label: 'Прозрачность', type: 'range', def: 48, min: 10, max: 92, step: 1, suffix: '%' },
        { key: 'blur', label: 'Blur', type: 'range', def: 26, min: 0, max: 50, step: 1, suffix: 'px' }
      ],
      css(v, ctx) {
        const r = root(ctx);
        const tint = normHex(v.tint, '#0c0c10');
        const alpha = num(v.alpha, 48, 10, 92) / 100;
        const blur = num(v.blur, 26, 0, 50);
        return `${r} .titlebar, ${r} .sidebar, ${r} .player { background: ${rgba(tint, alpha + 0.12)} !important; backdrop-filter: blur(${blur}px) saturate(1.45) !important; -webkit-backdrop-filter: blur(${blur}px) saturate(1.45) !important; border-color: rgba(255,255,255,.14) !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.08), 0 22px 60px rgba(0,0,0,.3) !important; }
${r} .card__art, ${r} .panel, ${r} .settings-section, ${r} .mod-card, ${r} .stat-block, ${r} .stat-hero__card, ${r} .playlist-hero, ${r} .now-playing__art, ${r} .track { background: linear-gradient(145deg, rgba(255,255,255,.08), rgba(255,255,255,.02) 48%, rgba(255,255,255,.05)) !important; border-color: rgba(255,255,255,.15) !important; backdrop-filter: blur(${Math.round(blur * 0.62)}px) saturate(1.35) !important; -webkit-backdrop-filter: blur(${Math.round(blur * 0.62)}px) saturate(1.35) !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.11), 0 18px 46px rgba(0,0,0,.28) !important; }
${r} .modal, ${r} .queue-panel, ${r} .now-playing__panel, ${r} .palette { background: ${rgba(tint, Math.min(0.94, alpha + 0.28))} !important; backdrop-filter: blur(${blur + 6}px) saturate(1.4) !important; -webkit-backdrop-filter: blur(${blur + 6}px) saturate(1.4) !important; border-color: rgba(255,255,255,.15) !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.08), 0 30px 100px rgba(0,0,0,.5) !important; }
${r} .btn { border-color: rgba(255,255,255,.17) !important; background: rgba(255,255,255,.035) !important; }`;
      }
    },
    {
      id: 'glow',
      category: 'effect',
      color: '#ff2bd6',
      glyph: '✦',
      name: 'Свечение',
      hint: 'Неон на карточках и знаке',
      fields: [
        { key: 'color', label: 'Цвет', type: 'color', def: '#d71921' },
        { key: 'strength', label: 'Сила', type: 'range', def: 45, min: 0, max: 100, step: 1, suffix: '%' },
        {
          key: 'scope',
          label: 'Где',
          type: 'select',
          def: 'cards',
          options: [
            ['cards', 'Карточки'],
            ['brand', 'Знак'],
            ['all', 'Всё']
          ]
        }
      ],
      css(v, ctx) {
        const r = root(ctx);
        const color = normHex(v.color, '#d71921');
        const a = num(v.strength, 45, 0, 100) / 100;
        const scope = pick(v.scope, ['cards', 'brand', 'all'], 'cards');
        const cards = `${r} .card:hover .card__art { border-color: ${rgba(color, 0.35 + a * 0.4)} !important; box-shadow: 0 22px 60px rgba(0,0,0,.36), 0 0 ${Math.round(14 + a * 30)}px ${rgba(color, a * 0.24)} !important; }
${r} .card__play { box-shadow: 0 0 ${Math.round(10 + a * 22)}px ${rgba(color, a * 0.28)} !important; }`;
        const brand = `${r} .brand-dot { box-shadow: 0 0 ${Math.round(8 + a * 16)}px ${rgba(color, 0.9)} !important; background: ${rgba(color, 1)} !important; }`;
        const all = scope === 'all'
          ? `${r} .page-title, ${r} .section-title, ${r} .now-playing__title { text-shadow: 0 0 ${Math.round(a * 30)}px ${rgba(color, a * 0.32)} !important; }
${r} .btn--primary { box-shadow: 0 10px 38px ${rgba(color, a * 0.38)} !important; }
${r} .player__progress { box-shadow: 0 0 16px ${rgba(color, a * 0.5)} !important; }`
          : '';
        return `${scope === 'cards' || scope === 'all' ? cards : ''}
${scope === 'brand' || scope === 'all' ? brand : ''}
${all}`;
      }
    },
    {
      id: 'grain',
      category: 'effect',
      color: '#a3a3ad',
      glyph: '▩',
      name: 'Фактура',
      hint: 'Точки, сканлайны или шум',
      fields: [
        {
          key: 'mode',
          label: 'Тип',
          type: 'select',
          def: 'dots',
          options: [
            ['dots', 'Точки'],
            ['scan', 'Сканлайны'],
            ['noise', 'Шум']
          ]
        },
        { key: 'opacity', label: 'Плотность', type: 'range', def: 24, min: 4, max: 80, step: 1, suffix: '%' },
        { key: 'size', label: 'Шаг', type: 'range', def: 22, min: 8, max: 48, step: 1, suffix: 'px' }
      ],
      css(v, ctx) {
        const r = root(ctx);
        const mode = pick(v.mode, ['dots', 'scan', 'noise'], 'dots');
        const a = num(v.opacity, 24, 4, 80) / 100;
        const size = num(v.size, 22, 8, 48);
        if (mode === 'noise') {
          const noise = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)' opacity='.6'/%3E%3C/svg%3E\")";
          return `${r} .backdrop__noise { background-image: ${noise} !important; opacity: ${a} !important; mix-blend-mode: screen !important; animation: none !important; }
${r} .backdrop::before { opacity: 0 !important; animation: none !important; }`;
        }
        const image = mode === 'scan'
          ? `repeating-linear-gradient(180deg, rgba(255,255,255,.18) 0 1px, transparent 1px ${size}px)`
          : `radial-gradient(circle, rgba(255,255,255,.3) 0 1px, transparent 1.4px)`;
        const bgSize = mode === 'scan' ? 'auto' : `${size}px ${size}px`;
        return `${r} .backdrop::before { background-image: ${image} !important; background-size: ${bgSize} !important; opacity: ${a} !important; animation: none !important; filter: none !important; }`;
      }
    },
    {
      id: 'motion',
      category: 'effect',
      color: '#febc2e',
      glyph: '≈',
      name: 'Движение',
      hint: 'Подъём карточек и пульс',
      fields: [
        { key: 'hover', label: 'Подъём при наведении', type: 'toggle', def: true },
        { key: 'ambient', label: 'Пульс акцента', type: 'toggle', def: true }
      ],
      css(v, ctx) {
        const r = root(ctx);
        const id = ctx && ctx.cssId ? ctx.cssId : 'studio';
        const hover = v.hover !== false;
        const ambient = v.ambient !== false;
        const lift = hover
          ? `${r} .card { transition: transform .28s var(--ease), filter .28s var(--ease) !important; }
${r} .card:hover { transform: translateY(-4px); }
${r} .card:active { transform: translateY(-1px) scale(.995); }`
          : '';
        const pulse = ambient
          ? `@keyframes studio-pulse-${id} { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: .55; transform: scale(.78); } }
${r} .brand-dot { animation: studio-pulse-${id} 3.4s ease-in-out infinite !important; }
${r} .backdrop__orb { animation-duration: 26s !important; }`
          : `${r} .backdrop::before, ${r} .backdrop__orb, ${r} .brand-dot { animation: none !important; }`;
        return `${lift}
${pulse}`;
      }
    },
    {
      id: 'cursor',
      category: 'feature',
      color: '#ff3b7a',
      glyph: '↖',
      name: 'Курсор',
      hint: 'Свой указатель Nothing',
      fields: [
        {
          key: 'style',
          label: 'Форма',
          type: 'select',
          def: 'neon',
          options: [
            ['neon', 'Neon arrow'],
            ['dot', 'Точка'],
            ['crosshair', 'Crosshair']
          ]
        },
        { key: 'color', label: 'Цвет', type: 'color', def: '#ff3b7a' }
      ],
      cursor(v) {
        const style = pick(v.style, ['neon', 'dot', 'crosshair'], 'neon');
        const color = normHex(v.color, '#ff3b7a');
        if (style === 'crosshair') return 'crosshair';
        if (style === 'dot') {
          const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 26 26"><circle cx="13" cy="13" r="9" fill="none" stroke="#fff" stroke-width="1.2" opacity=".8"/><circle cx="13" cy="13" r="5" fill="${color}"/><circle cx="13" cy="13" r="1.4" fill="#fff"/></svg>`;
          return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 13 13`;
        }
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 30 30"><path d="M6 2.8 6 23.6 11.2 18.3 15 27 18.2 25.7 14.3 17.2 22 17.2Z" fill="#fff" stroke="#120a16" stroke-width="1.3" stroke-linejoin="round"/><path d="M8 6.2 8 19.4 11.7 15.7 15.8 24.9 16.8 24.5 12.6 15.2 18.3 15.2Z" fill="${color}"/></svg>`;
        return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 5 2`;
      },
      css(v, ctx) {
        const r = root(ctx);
        const value = this.cursor(v);
        return `${r}, ${r} * { cursor: ${value}, auto !important; }
${r} a, ${r} button, ${r} [role="button"], ${r} .card, ${r} .track, ${r} .nav-item, ${r} .side-link { cursor: ${value}, pointer !important; }
${r} input[type="text"], ${r} input[type="search"], ${r} input[type="password"], ${r} textarea { cursor: text !important; }`;
      }
    },
    {
      id: 'download',
      category: 'feature',
      color: '#48c78e',
      glyph: '↓',
      name: 'Скачивание',
      hint: 'Пункт «Скачать трек» в меню',
      fields: [
        { type: 'note', text: 'Добавляет скачивание аудио в меню трека. Код не выполняется — только флаг функции в .vmod.' }
      ],
      features() {
        return { 'download-track': true };
      },
      css() {
        return '';
      }
    },
    {
      id: 'custom',
      category: 'advanced',
      color: '#8a8a99',
      glyph: '{ }',
      name: 'Свой CSS',
      hint: 'Ручные правила поверх блоков',
      fields: [
        { key: 'css', label: 'CSS', type: 'textarea', def: '', placeholder: 'body.mod-theme-my-mod .page-title { color: #fff; }' }
      ],
      css(v) {
        return String(v.css || '').trim();
      }
    }
  ];

  const byId = Object.fromEntries(blocks.map((block) => [block.id, block]));

  function defaultsFor(block) {
    const out = {};
    for (const field of block.fields || []) {
      if (field.key) out[field.key] = field.def;
    }
    return out;
  }

  const presets = [
    {
      id: 'classic',
      name: 'Nothing Classic',
      color: '#d71921',
      meta: {
        name: 'Nothing Classic',
        id: 'nothing-classic',
        description: 'Классический Nothing: красный акцент, глубокая аврора и стеклянные поверхности.'
      },
      blocks: [
        { block: 'accent', values: { accent: '#d71921', accent2: '#ff4d55', ink: '#fff5f5' } },
        { block: 'background', values: { base: '#070709', deep: '#0c0c12', glow: '#d71921', style: 'aurora', strength: 42 } },
        { block: 'surfaces', values: { tint: '#111116', opacity: 62, blur: 18, borders: true } },
        { block: 'text', values: { text: '#f5f5f6', muted: '#a3a3ad', dim: '#74747f' } },
        { block: 'radius', values: { radius: 18, radiusSm: 12, radiusLg: 26 } },
        { block: 'typography', values: { font: 'doto', uppercase: true, tracking: 0.05, scale: 100 } }
      ]
    },
    {
      id: 'paper',
      name: 'Paper',
      color: '#c81e1e',
      meta: {
        name: 'Paper',
        id: 'paper-study',
        description: 'Тёплая бумага, чёрные чернила и красный штамп. Дневная версия Nothing.'
      },
      blocks: [
        { block: 'accent', values: { accent: '#c81e1e', accent2: '#e04a3a', ink: '#fff8f0' } },
        { block: 'background', values: { base: '#efebe2', deep: '#e7e2d7', glow: '#c81e1e', style: 'halo', strength: 14 } },
        { block: 'surfaces', values: { tint: '#fffcf6', opacity: 86, blur: 8, borders: true } },
        { block: 'text', values: { text: '#161513', muted: '#5d5a52', dim: '#8a857a' } },
        { block: 'radius', values: { radius: 16, radiusSm: 10, radiusLg: 22 } },
        { block: 'typography', values: { font: 'inter', uppercase: false, tracking: 0.02, scale: 96 } }
      ]
    },
    {
      id: 'neon',
      name: 'Neon Grid',
      color: '#ff2bd6',
      meta: {
        name: 'Neon Grid',
        id: 'neon-grid-studio',
        description: 'Синтвейв-сетка: пурпурно-бирюзовые блики, глоу и максимальная сцена.'
      },
      blocks: [
        { block: 'accent', values: { accent: '#ff2bd6', accent2: '#22d3ee', ink: '#0c0010' } },
        { block: 'background', values: { base: '#05010a', deep: '#090214', glow: '#ff2bd6', style: 'mesh', strength: 76 } },
        { block: 'glow', values: { color: '#ff2bd6', strength: 70, scope: 'all' } },
        { block: 'grain', values: { mode: 'dots', opacity: 32, size: 18 } },
        { block: 'typography', values: { font: 'doto', uppercase: true, tracking: 0.08, scale: 108 } },
        { block: 'motion', values: { hover: true, ambient: true } }
      ]
    },
    {
      id: 'terminal',
      name: 'Terminal',
      color: '#33ff88',
      meta: {
        name: 'Terminal',
        id: 'green-terminal',
        description: 'Зелёный терминал: сканлайны, моноширинный шрифт и строгая сетка.'
      },
      blocks: [
        { block: 'accent', values: { accent: '#33ff88', accent2: '#a3ffcb', ink: '#04140a' } },
        { block: 'background', values: { base: '#030905', deep: '#050d08', glow: '#33ff88', style: 'grid', strength: 55 } },
        { block: 'text', values: { text: '#d7ffe8', muted: '#89b79a', dim: '#4f7a5e' } },
        { block: 'surfaces', values: { tint: '#071009', opacity: 88, blur: 0, borders: true } },
        { block: 'grain', values: { mode: 'scan', opacity: 18, size: 6 } },
        { block: 'typography', values: { font: 'cascadia', uppercase: true, tracking: 0.06, scale: 94 } }
      ]
    },
    {
      id: 'frost',
      name: 'Frost',
      color: '#7dd3fc',
      meta: {
        name: 'Frost',
        id: 'frost-glass',
        description: 'Ледяное стекло: холодный свет, крупный blur и голубые грани.'
      },
      blocks: [
        { block: 'accent', values: { accent: '#7dd3fc', accent2: '#e0f2fe', ink: '#071522' } },
        { block: 'background', values: { base: '#06111c', deep: '#0b1b2b', glow: '#38bdf8', style: 'aurora', strength: 52 } },
        { block: 'surfaces', values: { tint: '#0d1a26', opacity: 48, blur: 28, borders: true } },
        { block: 'glass', values: { tint: '#0c1520', alpha: 52, blur: 30 } },
        { block: 'radius', values: { radius: 20, radiusSm: 13, radiusLg: 28 } },
        { block: 'typography', values: { font: 'inter', uppercase: true, tracking: 0.1, scale: 98 } }
      ]
    },
    {
      id: 'hologram',
      name: 'Hologram',
      color: '#b478ff',
      meta: {
        name: 'Hologram',
        id: 'hologram-studio',
        description: 'Иридесцентная голограмма: бирюза, фиолет и тонкая сетка Nothing OS.'
      },
      blocks: [
        { block: 'accent', values: { accent: '#66f6ff', accent2: '#b478ff', ink: '#041018' } },
        { block: 'background', values: { base: '#050a12', deep: '#0a1020', glow: '#b478ff', style: 'mesh', strength: 64 } },
        { block: 'glass', values: { tint: '#08111e', alpha: 50, blur: 24 } },
        { block: 'glow', values: { color: '#66f6ff', strength: 48, scope: 'brand' } },
        { block: 'grain', values: { mode: 'noise', opacity: 18, size: 20 } },
        { block: 'typography', values: { font: 'doto', uppercase: true, tracking: 0.07, scale: 104 } }
      ]
    }
  ];

  window.StudioData = {
    CATEGORY_LABELS,
    FONTS,
    blocks,
    byId,
    presets,
    defaultsFor,
    helpers: { normHex, rgb, rgba, rgbTuple, num, pick }
  };
})();
