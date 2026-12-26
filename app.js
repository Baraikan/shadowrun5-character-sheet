/* global SR_DATA */
(() => {
  'use strict';

  const DATA = window.SR_DATA;
  const main = document.getElementById('mainContent');
  if (!DATA) {
    main.innerHTML = '<div class="view"><div class="panel panel-inner">Не найден файл каталога <code>data/catalog.js</code>. Откройте index.html рядом с папкой data.</div></div>';
    return;
  }

  const ATTRS = ['body', 'agility', 'reaction', 'strength', 'willpower', 'logic', 'intuition', 'charisma'];
  const ATTR_LABELS = {
    body: 'Тело', agility: 'Ловкость', reaction: 'Реакция', strength: 'Сила',
    willpower: 'Сила Воли', logic: 'Логика', intuition: 'Интуиция', charisma: 'Харизма',
  };
  const ATTR_EN = {
    body: 'BODY', agility: 'AGILITY', reaction: 'REACTION', strength: 'STRENGTH',
    willpower: 'WILLPOWER', logic: 'LOGIC', intuition: 'INTUITION', charisma: 'CHARISMA',
  };
  const AUGMENT_KINDS = ['cyberware', 'bioware', 'nanoware', 'geneware', 'drug'];
  const KIND_LABELS = {
    weapon: 'Оружие', armor: 'Броня', cyberware: 'Кибервэр', bioware: 'Биовэр',
    nanoware: 'Нановэр', geneware: 'Генетика', drug: 'Препарат', vehicle: 'Транспорт',
    drone: 'Дрон', quality: 'Качество', spell: 'Заклинание', power: 'Сила адепта',
    skill: 'Навык', skillgroup: 'Группа навыков', weaponmod: 'Модификация оружия',
    metatype: 'Метатип', lifestyle: 'Уровень жизни', armormod: 'Модификация брони',
    cyberdeck: 'Кибердека', gearMisc: 'Уличное снаряжение',
  };
  const GRADES = {
    standard: { label: 'Стандарт', essence: 1, cost: 1 },
    alpha: { label: 'Альфа', essence: 0.8, cost: 2 },
    beta: { label: 'Бета', essence: 0.7, cost: 4 },
    delta: { label: 'Дельта', essence: 0.5, cost: 10 },
  };
  const PRIORITY_LEVELS = ['A', 'B', 'C', 'D', 'E'];
  const CORE_ATTRIBUTE_BUDGET = { A: 24, B: 20, C: 16, D: 14, E: 12 };
  const CORE_SKILL_BUDGET = {
    A: { normal: 46, group: 10 }, B: { normal: 36, group: 5 }, C: { normal: 28, group: 2 },
    D: { normal: 22, group: 0 }, E: { normal: 18, group: 0 },
  };
  const CORE_RESOURCE_BUDGET = { A: 450000, B: 275000, C: 140000, D: 50000, E: 6000 };
  const AUGMENTED_ATTRIBUTE_CAP = 4;
  const CREATION_TYPES = [
    { id: 'magician', label: 'Маг', hint: 'Магия, заклинания и три магические группы умений' },
    { id: 'mystic', label: 'Мистический адепт', hint: 'Магия и силы адепта' },
    { id: 'aspect', label: 'Аспектный маг', hint: 'Одна магическая группа умений' },
    { id: 'adept', label: 'Адепт', hint: 'Силы адепта без заклинаний' },
    { id: 'technomancer', label: 'Техномант', hint: 'Резонанс и комплексные формы' },
    { id: 'mundane', label: 'Без магии', hint: 'Магия и Резонанс не развиваются приоритетом' },
  ];
  const CREATION_METHODS = [
    { id: 'priority', label: 'Приоритеты', hint: 'Классическая таблица A–E из основной книги: каждая буква используется один раз.' },
    { id: 'sum10', label: 'Всего Десять', hint: '10 очков на приоритеты из Run Faster: A = 4, B = 3, C = 2, D = 1, E = 0. Буквы можно повторять.' },
    { id: 'pointbuy', label: 'Покупка за Очки', hint: '800 Кармы на всё: метатип, атрибуты, умения, качества, магию и снаряжение по правилам развития SR5.' },
    { id: 'life', label: 'Модули Жизни', hint: '750 Кармы на биографию из Run Faster: национальность, детство, юность, образование и карьера.' },
  ];
  const PRIORITY_POINT_COSTS = { A: 4, B: 3, C: 2, D: 1, E: 0 };
  const POINT_BUY_TOTAL = 800;
  const POINT_BUY_NUYEN_PER_KARMA = 2000;
  const POINT_BUY_MAX_NUYEN_KARMA = 235;
  const POINT_BUY_METATYPE_COST = {
    'meta-human': 0, 'meta-dwarf': 50, 'meta-elf': 40, 'meta-ork': 50, 'meta-troll': 90,
    'meta-variant-1': 50, 'meta-variant-2': 100, 'meta-variant-3': 70, 'meta-variant-4': 50,
    'meta-variant-5': 90, 'meta-variant-6': 60, 'meta-variant-7': 70, 'meta-variant-8': 80,
    'meta-variant-9': 40, 'meta-variant-10': 40, 'meta-variant-11': 40, 'meta-variant-12': 50,
    'meta-variant-13': 50, 'meta-variant-14': 100, 'meta-variant-15': 100, 'meta-variant-16': 90,
    'meta-variant-17': 100, 'meta-extra-23': 60, 'meta-extra-24': 95, 'meta-extra-25': 70,
    'meta-extra-26': 90, 'meta-extra-27': 100, 'meta-extra-28': 110, 'meta-extra-29': 120,
    'meta-extra-30': 110, 'meta-extra-31': 160, 'meta-extra-32': 120, 'meta-extra-33': 150,
    'meta-extra-34': 150, 'meta-extra-35': 160, 'meta-extra-36': 100,
  };
  const POINT_BUY_MAGIC_COST = { magician: 30, mystic: 35, aspect: 15, adept: 20, technomancer: 15, mundane: 0 };
  const LIFE_DATA = window.SR_LIFE_DATA || { stages: [], nationalities: [], childhood: [] };
  const LIFE_BUDGET = 750;
  const LIFE_MAX_NUYEN_KARMA = 200;
  const LIFE_NUYEN_PER_KARMA = 2000;
  const METATYPE_GROUPS = [
    { id: 'core', label: 'Базовые метатипы' },
    { id: 'variant', label: 'Метаварианты · Run Faster' },
    { id: 'metasapient', label: 'Метаразумные · Run Faster' },
    { id: 'shapeshifter', label: 'Оборотни · Run Faster' },
  ];
  const MAGIC_BUDGETS = {
    magician: {
      A: { magic: 6, freeSkills: 2, freeSkillRating: 5, formulas: 10, text: 'Магия 6 · два магических умения рейтинга 5 · 10 формул' },
      B: { magic: 4, freeSkills: 2, freeSkillRating: 4, formulas: 7, text: 'Магия 4 · два магических умения рейтинга 4 · 7 формул' },
      C: { magic: 3, freeSkills: 0, formulas: 5, text: 'Магия 3 · 5 формул' },
    },
    mystic: {
      A: { magic: 6, freeSkills: 2, freeSkillRating: 5, formulas: 10, text: 'Магия 6 · два магических умения рейтинга 5 · 10 формул' },
      B: { magic: 4, freeSkills: 2, freeSkillRating: 4, formulas: 7, text: 'Магия 4 · два магических умения рейтинга 4 · 7 формул' },
      C: { magic: 3, freeSkills: 0, formulas: 5, text: 'Магия 3 · 5 формул' },
    },
    aspect: {
      B: { magic: 5, groupRating: 4, text: 'Магия 5 · одна магическая группа умений рейтинга 4' },
      C: { magic: 3, groupRating: 2, text: 'Магия 3 · одна магическая группа умений рейтинга 2' },
      D: { magic: 2, text: 'Магия 2' },
    },
    adept: {
      B: { magic: 6, freeSkills: 1, freeSkillRating: 4, text: 'Магия 6 · одно активное умение рейтинга 4' },
      C: { magic: 4, freeSkills: 1, freeSkillRating: 2, text: 'Магия 4 · одно активное умение рейтинга 2' },
      D: { magic: 2, text: 'Магия 2' },
    },
    technomancer: {
      A: { resonance: 6, freeSkills: 3, freeSkillRating: 5, complexForms: 7, text: 'Резонанс 6 · три умения из групп Резонанс, Электроника или Взлом рейтинга 5 · 7 комплексных форм' },
      B: { resonance: 4, freeSkills: 3, freeSkillRating: 4, complexForms: 4, text: 'Резонанс 4 · три умения из групп Резонанс, Электроника или Взлом рейтинга 4 · 4 комплексные формы' },
      C: { resonance: 3, freeSkills: 3, freeSkillRating: 2, complexForms: 3, text: 'Резонанс 3 · три умения из групп Резонанс, Электроника или Взлом рейтинга 2 · 3 комплексные формы' },
    },
  };
  const LIB_TABS = [
    { id: 'all', label: 'Все', kinds: null },
    { id: 'weapon', label: 'Оружие', kinds: ['weapon'] },
    { id: 'armor', label: 'Броня', kinds: ['armor'] },
    { id: 'augments', label: 'Аугментации', kinds: AUGMENT_KINDS },
    { id: 'vehicles', label: 'Транспорт', kinds: ['vehicle', 'drone'] },
    { id: 'spells', label: 'Заклинания', kinds: ['spell'] },
    { id: 'powers', label: 'Силы', kinds: ['power'] },
    { id: 'qualities', label: 'Качества', kinds: ['quality'] },
  ];
  const MATRIX_GEAR_GROUPS = [
    'Электроника и связь', 'Комлинки', 'Метки и безопасность',
    'Безопасность и связь', 'Взлом и инструменты', 'Документы и софт',
  ];
  const WEAPON_SKILL_MAP = {
    'Автоматические Пистолеты': 'Пистолеты', 'Лёгкие Пистолеты': 'Пистолеты',
    'Тяжёлые Пистолеты': 'Пистолеты', 'Скрытые Пистолеты': 'Пистолеты', 'Тазеры': 'Пистолеты',
    'Пистолеты-Пулемёты': 'Автоматы', 'Штурмовые Винтовки': 'Автоматы',
    'Дробовики': 'Длинноствольное Оружие', 'Снайперские Винтовки': 'Длинноствольное Оружие',
    'Спортивные Винтовки': 'Длинноствольное Оружие',
    'Пулемёты': 'Тяжёлое Оружие', 'Пушки/Пусковые Установки': 'Тяжёлое Оружие',
    'Специальное Оружие': 'Экзотическое Стрелковое Оружие (конкретное)',
    'Арбалеты': 'Стрельба из лука', 'Метательное Оружие': 'Метательное Оружие',
    'Клинки': 'Клинки', 'Дубинки': 'Дубинки',
    'Экзотическое Рукопашное Оружие': 'Экзотическое Рукопашное Оружие (конкретное)',
    'Экзотическое Стрелковое Оружие': 'Экзотическое Стрелковое Оружие (конкретное)',
    'Лазерное Оружие': 'Экзотическое Стрелковое Оружие (конкретное)',
    'Огнемёты': 'Экзотическое Стрелковое Оружие (конкретное)',
    'Сетемёты': 'Экзотическое Стрелковое Оружие (конкретное)',
    'Импровизированное Оружие': 'Дубинки', 'Иное': 'Безоружный Бой',
  };
  const NAV_GROUPS = [
    {
      label: 'Персонаж',
      items: [
        { id: 'overview', label: 'Обзор', icon: 'overview' },
        { id: 'creation', label: 'Создание', icon: 'creation' },
        { id: 'character', label: 'Персонаж', icon: 'character' },
        { id: 'skills', label: 'Навыки', icon: 'skills' },
        { id: 'knowledge', label: 'Знания', icon: 'knowledge' },
        { id: 'qualities', label: 'Качества', icon: 'quality' },
        { id: 'lifestyle', label: 'Уровень жизни', icon: 'home' },
        { id: 'notes', label: 'Заметки', icon: 'notes' },
      ],
    },
    {
      label: 'Снаряжение',
      items: [
        { id: 'gear', label: 'Снаряжение', icon: 'gear' },
        { id: 'matrix', label: 'Матрица', icon: 'matrix' },
        { id: 'augments', label: 'Аугментации', icon: 'augment' },
        { id: 'magic', label: 'Магия', icon: 'magic' },
        { id: 'vehicles', label: 'Транспорт', icon: 'vehicle' },
      ],
    },
    { label: 'Книги', items: [{ id: 'library', label: 'Библиотека', icon: 'library' }] },
  ];
  const VALID_VIEWS = NAV_GROUPS.flatMap(group => group.items.map(item => item.id));
  const VIEW_LABELS = Object.fromEntries(NAV_GROUPS.flatMap(group => group.items.map(item => [item.id, item.label])));
  const STORAGE_KEY = 'shadowrun5-shadow-sheet-v1';
  let recoveredStorageRaw = null;
  let mobilePriorityCategory = null;

  const ICONS = {
    overview: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    creation: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1"/><circle cx="15" cy="9" r="1"/><circle cx="9" cy="15" r="1"/><circle cx="15" cy="15" r="1"/>',
    character: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.6-4.5 3.1-7 8-7s7.4 2.5 8 7"/>',
    skills: '<path d="M4 6h16M4 12h16M4 18h10"/><path d="m18 16 2 2 3-4"/>',
    quality: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/>',
    gear: '<path d="M6 8V6a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v2M4 8h16v12H4zM9 12h6"/>',
    augment: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
    magic: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
    vehicle: '<path d="M3 16V9l3-5h12l3 5v7M3 16h18M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"/>',
    home: '<path d="m3 11 9-8 9 8M5 10v10h5v-6h4v6h5V10"/>',
    inventory: '<path d="M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9"/>',
    notes: '<path d="M5 3h11l3 3v15H5zM15 3v4h4M8 11h8M8 15h8M8 7h3"/>',
    library: '<path d="M4 5a2 2 0 0 1 2-2h3v18H6a2 2 0 0 1-2-2zM11 3h3v18h-3zM16 4l4 1-3 16-4-1z"/>',
    knowledge: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2M12 15v1"/>',
    matrix: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 17v3M8 20h8"/>',
    dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="8.5" cy="8.5" r="1"/><circle cx="15.5" cy="8.5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="8.5" cy="15.5" r="1"/><circle cx="15.5" cy="15.5" r="1"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chevron: '<path d="m7 9 5 5 5-5"/>',
    upload: '<path d="M12 3v12m0 0-4-4m4 4 4-4M5 17v3h14v-3"/>',
    download: '<path d="M12 15V3m0 0L8 7m4-4 4 4M5 14v6h14v-6"/>',
    search: '<circle cx="10.7" cy="10.7" r="6.7"/><path d="m16 16 5 5"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M7 7l1 14h8l1-14M10 11v6M14 11v6"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.2"/>',
    warning: '<path d="M12 3 2.8 20h18.4zM12 9v5M12 17v.2"/>',
    arrow: '<path d="M5 12h14m0 0-5-5m5 5-5 5"/>',
    check: '<path d="m5 12 4.5 4.5L19 7"/>',
    wrench: '<path d="M14.5 6.5a3.5 3.5 0 0 0-4.8 4.8L4 17v3h3l5.7-5.7a3.5 3.5 0 0 0 4.8-4.8l-2.1 2.1-2.1-.5-.5-2.1z"/>',
    dot: '<circle cx="12" cy="12" r="7"/>',
  };

  function icon(name) {
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.dot}</svg>`;
  }

  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[char]));
  }

  function num(value, fallback = 0) {
    if (typeof value === 'number') return Number.isFinite(value) ? value : fallback;
    const parsed = Number.parseFloat(String(value ?? '').replace(/\u00a0/g, '').replace(/\s/g, '').replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  function int(value, fallback = 0) {
    const parsed = Math.round(num(value, fallback));
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  function clamp(value, minimum, maximum) {
    return Math.min(maximum, Math.max(minimum, value));
  }

  function roundTo(value, precision = 2) {
    const factor = 10 ** precision;
    return Math.round((num(value) + Number.EPSILON) * factor) / factor;
  }

  function fmt(value, digits = 0) {
    const formatter = new Intl.NumberFormat('ru-RU', {
      minimumFractionDigits: digits, maximumFractionDigits: digits,
    });
    return formatter.format(num(value));
  }

  function fmtMoney(value) {
    if (value === null || value === undefined) return '—';
    return `${fmt(value, 0)} ¥`;
  }

  function plural(n, forms) {
    const mod10 = Math.abs(n) % 10;
    const mod100 = Math.abs(n) % 100;
    if (mod100 > 10 && mod100 < 20) return forms[2];
    if (mod10 === 1) return forms[0];
    if (mod10 >= 2 && mod10 <= 4) return forms[1];
    return forms[2];
  }

  function norm(value) {
    return String(value ?? '').toLocaleLowerCase('ru-RU').replace(/ё/g, 'е').trim();
  }

  let uidCounter = 0;
  function uid(prefix = 'id') {
    uidCounter += 1;
    return `${prefix}-${Date.now().toString(36)}-${uidCounter.toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function bookClass(book) {
    return `source-${esc(book || 'sr5')}`;
  }

  function sourceBadge(item) {
    if (!item || !item.source) return '';
    return `<span class="badge source ${bookClass(item.book)}">${esc(item.source)}${item.page ? ` · PDF ${esc(item.page)}` : ''}</span>`;
  }

  function chip(label, value) {
    return `<span class="stat-chip"><span class="k">${esc(label)}</span><span class="v">${esc(value)}</span></span>`;
  }

  function statChips(stats, limit = 8) {
    return (stats || []).slice(0, limit).map(stat => chip(stat.label, stat.value)).join('');
  }

  function parseArmorRating(value) {
    const match = String(value ?? '').replace(',', '.').match(/[+-]?\d+(?:\.\d+)?/);
    return match ? num(match[0]) : 0;
  }

  function armorRatingParts(entry) {
    // Рейтинг брони в каталоге бывает трёх видов: "12", "+2" (аксессуар)
    // и "10/+3" (база/бонус). Для многосоставного формата учитываем обе части.
    const label = String(entry?.ratingLabel ?? '').trim();
    const match = label.match(/^\s*([+-]?\d+)\s*(?:\/\s*([+-]?\d+))?\s*$/);
    if (match) {
      const firstRaw = match[1];
      const first = num(firstRaw, 0);
      if (firstRaw.startsWith('+')) return { base: 0, bonus: first };
      if (match[2] !== undefined) {
        if (first === num(entry.rating, 0)) return { base: first, bonus: num(match[2], 0) };
      } else {
        return { base: first, bonus: 0 };
      }
    }
    return { base: Math.max(0, num(entry?.rating, 0)), bonus: 0 };
  }

  function parsePerLevel(label, moneyMode = false) {
    if (!label) return null;
    const compact = String(label).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ');
    const match = compact.match(/Рейтинг\s*\)?\s*[xх×]\s*([\d\s.,]+)/i);
    if (!match) return null;
    const raw = match[1].replace(/\s/g, '');
    const parsed = Number.parseFloat(moneyMode ? raw.replace(/,/g, '') : raw.replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : null;
  }

  // -----------------------------------------------------------------------
  // Catalog indexes and derived catalog-only metadata
  // -----------------------------------------------------------------------

  const BOOKS = Object.fromEntries(DATA.sources.map(book => [book.id, book]));
  const ALL_CATALOG = [
    ...DATA.weapons, ...DATA.armor, ...DATA.augments, ...DATA.vehicles,
    ...DATA.spells, ...DATA.powers, ...DATA.qualities,
  ];
  const PICKABLE_CATALOG = [...ALL_CATALOG, ...DATA.skills, ...(DATA.skillGroups || [])];
  const LIBRARY_BY_ID = new Map(ALL_CATALOG.map(item => [item.id, item]));
  const PICKABLE_BY_ID = new Map(PICKABLE_CATALOG.map(item => [item.id, item]));
  const AUGMENTS_BY_ID = new Map(DATA.augments.map(item => [item.id, item]));
  const SKILLS_BY_ID = new Map(DATA.skills.map(item => [item.id, item]));
  const SKILL_GROUPS_BY_ID = new Map((DATA.skillGroups || []).map(item => [item.id, item]));
  const WEAPON_MODS_BY_ID = new Map((DATA.weaponMods || []).map(item => [item.id, item]));
  const METATYPES_BY_ID = new Map(DATA.metatypes.map(item => [item.id, item]));
  const LIFESTYLES_BY_ID = new Map(DATA.lifestyles.map(item => [item.id, item]));
  const LIFESTYLE_UPGRADES_BY_ID = new Map((DATA.lifestyleUpgrades || []).map(item => [item.id, item]));
  const GEAR_MISC_BY_ID = new Map((DATA.gearMisc || []).map(item => [item.id, item]));
  const ARMOR_MODS_BY_ID = new Map((DATA.armorMods || []).map(item => [item.id, item]));
  const CYBERDECKS_BY_ID = new Map((DATA.cyberdecks || []).map(item => [item.id, item]));

  for (const item of DATA.augments) {
    item._essencePerLevel = item.essencePerLevel ?? parsePerLevel(item.essenceLabel, false);
    item._costPerLevel = item.costPerLevel ?? parsePerLevel(item.costLabel, true);
    const range = String(item.name).match(/Рейтинг\s*(\d+)\s*[-–—]\s*(\d+)/i)
      || String(item.name).match(/\((\d+)\s*[-–—]\s*(\d+)\)/);
    item._ratingMax = item.ratingMax || (range ? Number(range[2]) : null);
  }

  function findMetatype(id) {
    return METATYPES_BY_ID.get(id) || DATA.metatypes[0];
  }

  function findLifestyle(id) {
    return LIFESTYLES_BY_ID.get(id) || DATA.lifestyles[2] || DATA.lifestyles[0];
  }

  function findCatalog(kind, name) {
    return PICKABLE_CATALOG.find(item => item.kind === kind && item.name === name) || null;
  }

  function libraryKinds() {
    return ALL_CATALOG;
  }

  function kindLabel(kind) {
    return KIND_LABELS[kind] || kind || 'Позиция';
  }

  function catalogPrice(item) {
    if (!item) return '—';
    if (item.kind === 'quality') return item.karmaLabel || `${item.karma} Кармы`;
    if (item.kind === 'spell') return '5 Кармы при изучении';
    if (item.kind === 'power') return item.costLabel || '—';
    if (AUGMENT_KINDS.includes(item.kind)) {
      return item.costLabel && item.costLabel !== '—' ? item.costLabel : 'Цена не указана';
    }
    return item.costLabel || '—';
  }

  function catalogChips(item, limit = 6) {
    const output = [];
    if (item.kind === 'skill') {
      output.push(chip('Атрибут', item.special === 'magic' ? 'Магия' : item.special === 'resonance' ? 'Резонанс' : (ATTR_LABELS[item.attribute] || '—')));
      if (item.canDefault === false) output.push(chip('По умолчанию', 'нельзя'));
      return output.join('');
    }
    if (item.kind === 'quality') {
      output.push(chip('Карма', item.karmaLabel || String(item.karma)));
      output.push(chip('Вид', item.polarity === 'positive' ? 'Достоинство' : 'Недостаток'));
      if (num(item.ratingMax) > 1) output.push(chip(item.costMode === 'perLevel' ? 'Уровней' : 'Вариантов', String(item.ratingMax)));
      return output.join('');
    }
    if (item.kind === 'skillgroup') {
      output.push(chip('Участников', String((item.skills || []).length)));
      return output.join('');
    }
    if (item.kind === 'spell') {
      output.push(chip('Тип', item.spellType || '—'));
      output.push(chip('Категория', item.group || '—'));
      for (const stat of (item.stats || []).slice(0, 4)) output.push(chip(stat.label, stat.value));
      return output.join('');
    }
    if (item.kind === 'power') {
      output.push(chip('Стоимость', item.costLabel || '—'));
      if (item.perLevel) output.push(chip('За уровень', 'да'));
      return output.join('');
    }
    if (AUGMENT_KINDS.includes(item.kind)) {
      if (item.essenceLabel && item.essenceLabel !== '—') output.push(chip('Сущность', item.essenceLabel));
      if (item.costLabel && item.costLabel !== '—') output.push(chip('Цена', item.costLabel));
      if (item.capacity && item.capacity !== '—') output.push(chip('Ёмкость', item.capacity));
      if (item.ratingLabel) output.push(chip('Рейтинг', item.ratingLabel));
      else if (item.isRated) output.push(chip('Рейтинг', `1–${num(item.ratingMax) || 6}`));
    }
    for (const stat of (item.stats || []).slice(0, limit)) {
      output.push(chip(stat.label, stat.value));
    }
    if (item.avail && item.avail !== '—' && !output.some(part => part.includes('Доступность'))) {
      output.push(chip('Доступность', item.avail));
    }
    if (item.kind === 'weapon' || item.kind === 'armor' || item.kind === 'vehicle' || item.kind === 'drone') {
      if (item.costLabel && item.costLabel !== '—' && !output.some(part => part.includes('Цена'))) {
        output.push(chip('Цена', item.costLabel));
      }
    }
    return output.slice(0, limit + 3).join('');
  }

  function itemKindBadge(item) {
    if (item.kind === 'quality') {
      return `<span class="badge ${item.polarity === 'positive' ? 'acid' : 'pink'}">${item.polarity === 'positive' ? 'Достоинство' : 'Недостаток'}</span>`;
    }
    return `<span class="badge">${esc(kindLabel(item.kind))}</span>`;
  }

  // -----------------------------------------------------------------------
  // Character state: blank sheet, demo sheet, import normalisation
  // -----------------------------------------------------------------------

  function blankAdjustments() {
    return {
      initiative: 0, initiativeDice: 0, armor: 0,
      physicalMonitor: 0, stunMonitor: 0, overflow: 0,
      mentalLimit: 0, physicalLimit: 0, socialLimit: 0,
    };
  }

  function blankLifeState() {
    return { nationality: null, childhood: null, youth: null, education: null, careers: [], choices: {} };
  }

  function blankCreation() {
    return {
      method: 'priority',
      type: 'magician',
      priorities: { metatype: null, attributes: null, magic: null, skills: null, resources: null },
      karmaToNuyen: 0,
      life: blankLifeState(),
    };
  }

  function normalizeCreation(raw) {
    const creation = blankCreation();
    if (!raw || typeof raw !== 'object') return creation;
    if (CREATION_METHODS.some(method => method.id === raw.method)) creation.method = raw.method;
    if (CREATION_TYPES.some(type => type.id === raw.type)) creation.type = raw.type;
    if (raw.priorities && typeof raw.priorities === 'object') {
      for (const key of Object.keys(creation.priorities)) {
        const value = raw.priorities[key];
        creation.priorities[key] = PRIORITY_LEVELS.includes(value) ? value : null;
      }
    }
    creation.karmaToNuyen = clamp(int(raw.karmaToNuyen, 0), 0, 10);
    if (raw.life && typeof raw.life === 'object') {
      for (const key of ['nationality', 'childhood', 'youth', 'education']) {
        if (typeof raw.life[key] === 'string') creation.life[key] = raw.life[key];
      }
      if (Array.isArray(raw.life.careers)) creation.life.careers = raw.life.careers.filter(value => typeof value === 'string');
      if (raw.life.choices && typeof raw.life.choices === 'object') {
        for (const [moduleId, choices] of Object.entries(raw.life.choices)) {
          if (!choices || typeof choices !== 'object' || Array.isArray(choices)) continue;
          const clean = {};
          for (const [choiceId, value] of Object.entries(choices)) {
            if (typeof value === 'string') clean[choiceId] = value;
            else if (value && typeof value === 'object' && !Array.isArray(value)) {
              const pool = {};
              for (const [key, amount] of Object.entries(value)) {
                if (key !== '__proto__' && typeof amount === 'number' && Number.isFinite(amount) && amount >= 0) {
                  pool[key] = Math.floor(amount);
                }
              }
              clean[choiceId] = pool;
            }
          }
          creation.life.choices[moduleId] = clean;
        }
      }
    }
    return creation;
  }

  function createBlankCharacter() {
    return {
      name: '', alias: '', concept: '', metatype: 'meta-human', ageSex: '', home: '',
      lifestyle: 'sr5-lifestyle-3', tradition: '', mentor: '',
      attributes: { body: 1, agility: 1, reaction: 1, strength: 1, willpower: 1, logic: 1, intuition: 1, charisma: 1 },
      attrBonus: { body: 0, agility: 0, reaction: 0, strength: 0, willpower: 0, logic: 0, intuition: 0, charisma: 0 },
      edge: 2, magic: 0, resonance: 0,
      adjustments: blankAdjustments(),
      conditions: { physical: 0, stun: 0, overflow: 0 },
      creation: blankCreation(),
      karmaBalance: 0, karmaBase: 0, karmaLog: [], nuyenBalance: 0, nuyenEarned: 0, edgeUsed: 0,
      skills: [], skillGroups: [], qualities: [], weapons: [], armor: [], augments: [], spells: [], powers: [], vehicles: [],
      contacts: [], inventory: [], lifestyleUpgrades: [], cyberdecks: [], knowledge: [], notes: '',
    };
  }

  function normalizeKarmaLogEntry(entry) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return null;
    const type = entry.type === 'spent' ? 'spent' : 'earned';
    const amount = Math.max(1, int(entry.amount, 1));
    const note = String(entry.note || '').trim().slice(0, 240);
    const rawDate = String(entry.date || '');
    const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : '';
    return { uid: String(entry.uid || uid('karma')), type, amount, note, date };
  }

  function karmaLedgerSummary(character = state.character) {
    const log = Array.isArray(character.karmaLog) ? character.karmaLog : [];
    let earned = 0;
    let spent = 0;
    for (const entry of log) {
      if (!entry || typeof entry !== 'object') continue;
      const amount = Math.max(0, num(entry.amount, 0));
      if (entry.type === 'spent') spent += amount;
      else earned += amount;
    }
    const base = Math.max(0, int(character.karmaBase, 0));
    return { base, earned, spent, current: base + earned - spent, entries: log.length };
  }

  function syncKarmaBalance(character = state.character) {
    const summary = karmaLedgerSummary(character);
    character.karmaBalance = summary.current;
    return summary;
  }

  function setKarmaLedgerStarting(character, amount) {
    character.karmaBase = Math.max(0, int(amount, 0));
    character.karmaLog = [];
    return syncKarmaBalance(character);
  }

  function karmaTodayIso() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }

  function karmaDateLabel(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
    return match ? `${match[3]}.${match[2]}.${match[1]}` : 'Без даты';
  }

  function karmaLogListHtml(character = state.character) {
    const log = Array.isArray(character.karmaLog) ? character.karmaLog : [];
    if (!log.length) return '<p class="save-note karma-log-empty">Журнал пуст. Начислите Карму за сессию или внесите трату — итог пересчитается сразу.</p>';
    return log.map((entry, index) => ({ entry, index }))
      .sort((left, right) => String(right.entry.date || '').localeCompare(String(left.entry.date || '')) || right.index - left.index)
      .map(({ entry }) => {
        const spent = entry.type === 'spent';
        return `<div class="karma-log-row ${spent ? 'is-spent' : 'is-earned'}" data-karma-log-uid="${esc(entry.uid)}">
          <span class="karma-log-date">${esc(karmaDateLabel(entry.date))}</span>
          <span class="badge ${spent ? 'amber' : 'acid'}">${spent ? 'Списано' : 'Начислено'}</span>
          <strong class="karma-log-amount">${spent ? '−' : '+'}${fmt(entry.amount)}</strong>
          <span class="karma-log-note">${esc(entry.note || 'Без комментария')}</span>
          <button class="icon-btn is-danger" type="button" data-action="remove-karma-log" data-uid="${esc(entry.uid)}" aria-label="Удалить запись журнала Кармы" title="Удалить запись">${icon('trash')}</button>
        </div>`;
      }).join('');
  }

  function addKarmaLogEntry() {
    const type = document.getElementById('karmaLogType')?.value === 'spent' ? 'spent' : 'earned';
    const rawAmount = Number(document.getElementById('karmaLogAmount')?.value);
    const amount = Number.isFinite(rawAmount) ? Math.round(rawAmount) : 0;
    if (amount <= 0) {
      showToast('Укажите сумму Кармы больше нуля', 'error');
      document.getElementById('karmaLogAmount')?.focus();
      return;
    }
    const summary = karmaLedgerSummary(state.character);
    if (type === 'spent' && amount > summary.current) {
      showToast(`Недостаточно Кармы: сейчас ${fmt(summary.current)}, нельзя списать ${fmt(amount)}`, 'error');
      document.getElementById('karmaLogAmount')?.focus();
      return;
    }
    const rawDate = String(document.getElementById('karmaLogDate')?.value || '').trim();
    const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : '';
    const note = String(document.getElementById('karmaLogNote')?.value || '').trim().slice(0, 240);
    if (!Array.isArray(state.character.karmaLog)) state.character.karmaLog = [];
    state.character.karmaLog.push({ uid: uid('karma'), type, amount, note, date });
    syncKarmaBalance();
    saveState();
    renderView(true);
    showToast(type === 'spent' ? `Списано ${fmt(amount)} Кармы` : `Начислено ${fmt(amount)} Кармы`, 'success');
  }

  function removeKarmaLogEntry(uidValue) {
    const log = Array.isArray(state.character.karmaLog) ? state.character.karmaLog : [];
    const entry = log.find(item => item.uid === uidValue);
    if (!entry) return;
    const summary = karmaLedgerSummary(state.character);
    if (entry.type === 'earned' && summary.current - num(entry.amount, 0) < 0) {
      showToast('Нельзя удалить начисление: текущий запас Кармы станет отрицательным', 'error');
      return;
    }
    state.character.karmaLog = log.filter(item => item.uid !== uidValue);
    syncKarmaBalance();
    saveState();
    renderView(true);
    showToast('Запись журнала Кармы удалена', 'info');
  }

  function normalizeCharacter(raw) {
    const template = createBlankCharacter();
    const safe = raw && typeof raw === 'object' ? raw : {};
    const character = { ...template, ...safe };
    character.attributes = { ...template.attributes, ...(safe.attributes || {}) };
    character.attrBonus = { ...template.attrBonus, ...(safe.attrBonus || {}) };
    character.adjustments = { ...template.adjustments, ...(safe.adjustments || {}) };
    character.conditions = { ...template.conditions, ...(safe.conditions || {}) };
    character.creation = normalizeCreation(safe.creation);
    character.nuyenEarned = Math.max(0, num(character.nuyenEarned, 0));
    character.edgeUsed = Math.max(0, int(character.edgeUsed, 0));
    // Old sheets only had a manually edited karmaBalance. Treat that value as
    // the opening stock once and let the new ledger own all later changes.
    character.karmaBase = safe.karmaBase === undefined || safe.karmaBase === null
      ? Math.max(0, int(safe.karmaBalance, 0))
      : Math.max(0, int(safe.karmaBase, 0));
    character.karmaLog = (Array.isArray(character.karmaLog) ? character.karmaLog : [])
      .map(normalizeKarmaLogEntry).filter(Boolean);
    syncKarmaBalance(character);
    for (const key of ['skills', 'skillGroups', 'qualities', 'weapons', 'armor', 'augments', 'spells', 'powers', 'vehicles', 'contacts', 'inventory', 'lifestyleUpgrades', 'cyberdecks', 'knowledge']) {
      if (!Array.isArray(character[key])) character[key] = [];
    }
    for (const quality of character.qualities) enrichQualityEntry(quality);
    for (const augment of character.augments) enrichAugmentEntry(augment);
    for (const weapon of character.weapons) {
      if (!Array.isArray(weapon.mods)) weapon.mods = [];
      if (weapon.wireless === undefined) weapon.wireless = true;
    }
    for (const armor of character.armor) {
      if (!Array.isArray(armor.mods)) armor.mods = [];
      if (armor.wireless === undefined) armor.wireless = true;
    }
    for (const augment of character.augments) {
      if (augment.wireless === undefined) augment.wireless = true;
    }
    for (const vehicle of character.vehicles) {
      if (vehicle.wireless === undefined) vehicle.wireless = true;
    }
    for (const inventory of character.inventory) {
      if (inventory.wireless === undefined) inventory.wireless = true;
    }
    for (const cyberdeck of character.cyberdecks) {
      if (cyberdeck.wireless === undefined) cyberdeck.wireless = true;
    }
    for (const group of character.skillGroups) {
      if (!Array.isArray(group.skills)) group.skills = [];
    }
    return character;
  }

  function validateCharacterShape(raw) {
    const errors = [];
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return ['лист не является объектом'];
    for (const key of ['name', 'alias', 'concept', 'home', 'ageSex', 'tradition', 'mentor', 'notes', 'lifestyle', 'metatype']) {
      if (raw[key] !== undefined && raw[key] !== null && typeof raw[key] !== 'string') errors.push(key);
    }
    for (const key of ['attributes', 'attrBonus', 'adjustments', 'conditions']) {
      if (raw[key] !== undefined && (raw[key] === null || typeof raw[key] !== 'object' || Array.isArray(raw[key]))) errors.push(key);
    }
    const arrays = ['skills', 'skillGroups', 'qualities', 'weapons', 'armor', 'augments', 'spells', 'powers', 'vehicles', 'contacts', 'inventory', 'lifestyleUpgrades', 'cyberdecks', 'knowledge', 'karmaLog'];
    for (const key of arrays) {
      if (raw[key] === undefined) continue;
      if (!Array.isArray(raw[key])) { errors.push(key); continue; }
      raw[key].forEach((item, index) => {
        if (!item || typeof item !== 'object' || Array.isArray(item)) errors.push(`${key}[${index}]`);
      });
    }
    return errors;
  }

  function makeEntry(item, overrides = {}) {
    if (!item) return null;
    const base = {
      uid: uid(item.kind),
      catalogId: item.id, name: item.name, kind: item.kind, group: item.group || '',
      book: item.book, source: item.source, page: item.page,
    };
    let entry;
    if (item.kind === 'skill') {
      entry = {
        ...base, attribute: item.attribute, special: item.special || null,
        rating: 1, spec: '', note: '', summary: item.summary || '',
      };
    } else if (item.kind === 'quality') {
      const levels = Array.isArray(item.levels) ? item.levels.map(level => ({ ...level })) : [];
      const levelValues = levels.map(level => int(level.value, 1));
      entry = {
        ...base, polarity: item.polarity, karma: num(item.karma),
        karmaLabel: item.karmaLabel || '', levels, costMode: item.costMode || 'fixed',
        summary: item.summary || '',
        rating: levels.length ? levels[0].value : 1,
        ratingMax: levels.length ? Math.max(...levelValues) : (num(item.ratingMax) > 1 ? num(item.ratingMax) : 1),
        note: '',
      };
    } else if (item.kind === 'skillgroup') {
      entry = {
        ...base, skills: Array.isArray(item.skills) ? [...item.skills] : [], rating: 1, note: '',
      };
    } else if (item.kind === 'weapon') {
      entry = {
        ...base, weaponType: item.weaponType, stats: (item.stats || []).map(stat => ({ ...stat })),
        cost: item.cost === null || item.cost === undefined ? 0 : num(item.cost),
        costKnown: item.cost !== null && item.cost !== undefined, costLabel: item.costLabel || '',
        qty: 1, avail: item.avail || '', pageRef: item.pageRef || '', note: '', mods: [], wireless: true,
      };
    } else if (item.kind === 'armor') {
      entry = {
        ...base, rating: parseArmorRating(item.rating), ratingLabel: item.rating || '',
        stats: (item.stats || []).map(stat => ({ ...stat })),
        cost: item.cost === null || item.cost === undefined ? 0 : num(item.cost),
        costKnown: item.cost !== null && item.cost !== undefined, costLabel: item.costLabel || '',
        qty: 1, equipped: true, avail: item.avail || '', pageRef: item.pageRef || '', note: '', mods: [], wireless: true,
      };
    } else if (item.kind === 'cyberdeck') {
      entry = {
        ...base, deviceRating: num(item.deviceRating, 1), attack: num(item.attack, 1),
        sleaze: num(item.sleaze, 1), dataProcessing: num(item.dataProcessing, 1),
        firewall: num(item.firewall, 1), programs: num(item.programs, 1),
        cost: num(item.cost, 0), costKnown: item.cost !== null && item.cost !== undefined,
        costLabel: item.costLabel || '', avail: item.avail || '', summary: item.summary || '', note: '', wireless: true,
      };
    } else if (AUGMENT_KINDS.includes(item.kind)) {
      const hasRating = item.isRated !== undefined
        ? Boolean(item.isRated)
        : Boolean(item._essencePerLevel !== null && item._essencePerLevel !== undefined
          || item._costPerLevel !== null && item._costPerLevel !== undefined
          || num(item._ratingMax) > 1 || item.ratingLabel);
      const perLevelEssence = item.essencePerLevel ?? item._essencePerLevel ?? 0;
      const perLevelCost = item.costPerLevel ?? item._costPerLevel ?? 0;
      entry = {
        ...base, rating: hasRating ? 1 : null, ratingMax: num(item.ratingMax || item._ratingMax) || (hasRating ? 6 : 1), isRated: hasRating,
        essencePerLevel: perLevelEssence, costPerLevel: perLevelCost,
        unitEssence: roundTo(perLevelEssence || num(item.essence), 3),
        essenceKnown: perLevelEssence > 0 || item.essence !== null && item.essence !== undefined,
        unitCost: roundTo(perLevelCost || num(item.cost), 0),
        costKnown: perLevelCost > 0 || item.cost !== null && item.cost !== undefined,
        costLabel: item.costLabel || '', essenceLabel: item.essenceLabel || '',
        capacity: item.capacity || '—', avail: item.avail || '—', qty: 1, grade: 'standard', note: '',
        availBase: item.avail || '—', availPerLevel: item.availMode === 'perLevel' ? num(item.availPerLevel, 0) : null,
        availSuffix: item.availSuffix || '',
        capacityBase: item.capacity || '—', capacityPerLevel: item.capacityMode === 'perLevel' ? num(item.capacityPerLevel, 0) : null,
        ratingTiers: Array.isArray(item.ratingTiers) ? item.ratingTiers.map(tier => ({ ...tier })) : [],
        summary: item.summary || '',
        wireless: true,
      };
    } else if (item.kind === 'spell') {
      entry = {
        ...base, spellType: item.spellType, stats: (item.stats || []).map(stat => ({ ...stat })),
        range: item.range || '', damage: item.damage || '', duration: item.duration || '',
        drain: item.drain || '', note: '', summary: item.summary || '',
      };
    } else if (item.kind === 'power') {
      entry = {
        ...base, powerCost: num(item.powerCost), perLevel: Boolean(item.perLevel || num(item.ratingMax) > 1),
        costLabel: item.costLabel || '', rating: 1, ratingMax: num(item.ratingMax) || 1, note: '', summary: item.summary || '',
      };
    } else if (item.kind === 'vehicle' || item.kind === 'drone') {
      entry = {
        ...base, vehicleClass: item.vehicleClass || '', stats: (item.stats || []).map(stat => ({ ...stat })),
        cost: item.cost === null || item.cost === undefined ? 0 : num(item.cost),
        costKnown: item.cost !== null && item.cost !== undefined, costLabel: item.costLabel || '',
        qty: 1, avail: item.avail || '', note: '', wireless: true,
      };
    } else {
      return null;
    }
    return Object.assign(entry, overrides);
  }

  function addDemoEntry(character, bucket, kind, name, extra = {}) {
    const catalogItem = findCatalog(kind, name);
    if (!catalogItem) {
      console.warn('[demo] Не найдено в каталоге:', kind, name);
      return;
    }
    const entry = makeEntry(catalogItem, extra);
    if (entry) character[bucket].push(entry);
  }

  function qualityLevels(quality) {
    if (Array.isArray(quality.levels) && quality.levels.length) return quality.levels;
    const maximum = Math.max(1, num(quality.ratingMax, 1));
    if (maximum > 1) {
      return Array.from({ length: maximum }, (_, index) => ({
        value: index + 1,
        karma: Math.abs(num(quality.karma)) * (index + 1),
        label: `${index + 1} ур. · ${Math.abs(num(quality.karma)) * (index + 1)} Кармы`,
      }));
    }
    return [];
  }

  function enrichQualityEntry(quality) {
    const item = PICKABLE_BY_ID.get(quality.catalogId)
      || DATA.qualities.find(candidate => norm(candidate.name) === norm(quality.name));
    if (!item) {
      quality.levels = Array.isArray(quality.levels) ? quality.levels : [];
      return;
    }
    quality.levels = Array.isArray(item.levels) ? item.levels.map(level => ({ ...level })) : [];
    quality.karma = num(item.karma, quality.karma);
    quality.karmaLabel = item.karmaLabel || '';
    quality.costMode = item.costMode || 'fixed';
    quality.summary = item.summary || '';
    quality.polarity = item.polarity || quality.polarity;
    quality.name = item.name || quality.name;
    quality.catalogId = item.id || quality.catalogId;
    quality.ratingMax = quality.levels.length
      ? Math.max(...quality.levels.map(level => int(level.value, 1)))
      : 1;
    const selected = quality.levels.find(level => num(level.value) === num(quality.rating, 1));
    quality.rating = selected ? num(selected.value, 1) : (quality.levels.length ? num(quality.levels[0].value, 1) : 1);
  }

  function enrichAugmentEntry(augment) {
    const item = AUGMENTS_BY_ID.get(augment.catalogId)
      || DATA.augments.find(candidate => norm(candidate.name) === norm(augment.name));
    if (!item) return;
    const previousRating = Math.max(1, int(augment.rating, 1));
    const previousCostPerLevel = num(augment.costPerLevel, 0);
    const previousEssencePerLevel = num(augment.essencePerLevel, 0);
    const autoCost = previousCostPerLevel > 0
      && Math.abs(num(augment.unitCost) - previousCostPerLevel * previousRating) < 0.01;
    const autoEssence = previousEssencePerLevel > 0
      && Math.abs(num(augment.unitEssence) - previousEssencePerLevel * previousRating) < 0.001;
    augment.isRated = item.isRated !== undefined ? Boolean(item.isRated) : Boolean(previousCostPerLevel || previousEssencePerLevel);
    if (augment.isRated && (augment.rating === null || augment.rating === undefined)) augment.rating = 1;
    augment.ratingMax = augment.isRated ? (num(item.ratingMax) || 6) : 1;
    augment.costPerLevel = num(item.costPerLevel, 0);
    augment.essencePerLevel = num(item.essencePerLevel, 0);
    augment.availBase = item.avail || augment.avail || '—';
    augment.availPerLevel = item.availMode === 'perLevel' ? num(item.availPerLevel, 0) : null;
    augment.availSuffix = item.availSuffix || '';
    augment.capacityBase = item.capacity || augment.capacity || '—';
    augment.capacityPerLevel = item.capacityMode === 'perLevel' ? num(item.capacityPerLevel, 0) : null;
    augment.ratingTiers = Array.isArray(item.ratingTiers) ? item.ratingTiers.map(tier => ({ ...tier })) : [];
    augment.summary = item.summary || augment.summary || '';
    if (augment.isRated) {
      augment.rating = clamp(int(augment.rating, 1), 1, Math.max(1, num(augment.ratingMax, 6)));
      if (autoCost && augment.costPerLevel > 0) {
        augment.unitCost = roundTo(augment.costPerLevel * augment.rating, 0);
        augment.costKnown = true;
      }
      if (autoEssence && augment.essencePerLevel > 0) {
        augment.unitEssence = roundTo(augment.essencePerLevel * augment.rating, 3);
        augment.essenceKnown = true;
      }
      if (augment.ratingTiers.length) syncAugmentForRating(augment);
    }
  }

  function buildDemoCharacter() {
    const character = createBlankCharacter();
    Object.assign(character, {
      name: 'Алуна Варела',
      alias: 'Тихий Шаг',
      concept: 'Эльфийская мистическая адептка и бывшая курьерка. Идёт по городу бесшумно, говорит с духами и не любит, когда её загоняют в угол.',
      metatype: 'meta-elf', ageSex: '31 год · женщина', home: 'Сиэтл, Пьюаллап',
      lifestyle: 'sr5-lifestyle-3', tradition: 'Городское шаманство', mentor: 'Крыса в переулках',
      attributes: { body: 3, agility: 5, reaction: 4, strength: 3, willpower: 4, logic: 3, intuition: 4, charisma: 4 },
      edge: 3, magic: 5, resonance: 0, karmaBalance: 9, karmaBase: 9, nuyenBalance: 1340,
      creation: { type: 'mystic', priorities: { metatype: null, attributes: null, magic: null, skills: null, resources: null }, karmaToNuyen: 0 },
      conditions: { physical: 2, stun: 0, overflow: 0 },
      notes: 'Работает на фиксеров Балтимора и Редмонда. Не берёт заказы на детей, журналистов и тех, кто не может ответить. В сумке всегда лежит запасной комлинк и три дозы стимуляторов.\n\nСоседка по квартире — Нула, техномантка и вечная проблема. Мастер игры: у нее остался должок перед «Ковчегом».',
      contacts: [
        { uid: uid('contact'), name: 'Мама Кори', role: 'Фиксер Редмонда', connection: 4, loyalty: 3 },
        { uid: uid('contact'), name: 'Шрам', role: 'Уличный док', connection: 3, loyalty: 4 },
      ],
    });

    addDemoEntry(character, 'qualities', 'quality', 'Котоподобный');
    addDemoEntry(character, 'qualities', 'quality', 'Дух-Наставник', { note: 'Крыса — городской дух-проводник' });
    addDemoEntry(character, 'qualities', 'quality', 'Быстрое Исцеление');
    addDemoEntry(character, 'qualities', 'quality', 'Кодекс Чести', { note: 'Не вредить безоружным и не бить в спину' });
    addDemoEntry(character, 'qualities', 'quality', 'Социальный Стресс', { note: 'Теряется на официальных приёмах' });

    const skills = [
      ['Скрытность', 6, 'Городская среда'], ['Гимнастика', 5, 'Паркур'], ['Клинки', 5, 'Ножи'],
      ['Пистолеты', 4, 'Лёгкие пистолеты'], ['Проницательность', 5, 'Мотивы'], ['Чувствование', 4, ''],
      ['Этикет', 3, 'Уличные банды'], ['Переговоры', 3, ''], ['Бег', 3, ''],
      ['Пилотирование Наземных Машин', 3, 'Мотоциклы'], ['Чародейство', 5, 'Иллюзии'],
      ['Контрчародейство', 4, ''], ['Призыв', 3, 'Духи города'],
    ];
    for (const [name, rating, spec] of skills) {
      addDemoEntry(character, 'skills', 'skill', name, { rating, spec });
    }

    addDemoEntry(character, 'weapons', 'weapon', 'Боевой нож', { note: 'Подарок от старого наставника' });
    addDemoEntry(character, 'weapons', 'weapon', 'Арес Лайт Фаер 75', { qty: 1, note: 'Скрытая кобура, 3 обоймы' });
    addDemoEntry(character, 'armor', 'armor', 'Бронекуртка', { note: 'Непроводящая подкладка, тёмно-серый' });
    addDemoEntry(character, 'augments', 'cyberware', 'Смартлинк', {
      note: 'Подключён к умным линзам; +2 кубика при стрельбе из оружия со смартганом.',
    });
    addDemoEntry(character, 'augments', 'cyberware', 'Усилители реакции (Рейтинг 1-3)', {
      rating: 1, note: 'Первый уровень; учтён в бонусе к Реакции на вкладке «Персонаж».',
    });
    character.attrBonus.reaction = 1;

    for (const name of ['Невидимость', 'Маска', 'Исцеление', 'Свет']) {
      addDemoEntry(character, 'spells', 'spell', name);
    }
    addDemoEntry(character, 'powers', 'power', 'Боевое Чутьё', { rating: 2 });
    addDemoEntry(character, 'powers', 'power', 'Кинесика', { rating: 2 });
    addDemoEntry(character, 'powers', 'power', 'Улучшенные Чувства', { rating: 2 });
    addDemoEntry(character, 'vehicles', 'vehicle', 'Мираж', { note: 'Городской байк, покрашен в матовый графит' });

    return normalizeCharacter(character);
  }

  // Four hand-built, rules-valid sheets that explain one creation method each.
  // They are ordinary characters, not snapshots: the same planners and budgets
  // validate them as any player's sheet.
  function exampleAddKnowledge(character, name, category, rating, spec = '') {
    character.knowledge.push({
      uid: uid('knowledge'), name, category,
      attribute: ['Академическое', 'Профессиональное'].includes(category) ? 'logic' : 'intuition',
      rating, spec, note: '',
    });
  }

  function exampleAddContact(character, name, role, connection, loyalty) {
    character.contacts.push({ uid: uid('contact'), name, role, connection, loyalty });
  }

  function exampleSpendRemainingKarma(character, options = {}) {
    const caps = options.attributeCaps || {};
    for (const attr of options.attributeOrder || []) {
      const meta = currentMetatype(character);
      const cap = Math.min(num(caps[attr], num(meta.attrs[attr].max)), num(meta.attrs[attr].max));
      while (num(character.attributes[attr]) < cap) {
        const plan = computeCreationPlan(character);
        if (plan.warnings.length || num(plan.remaining) <= 0) break;
        character.attributes[attr] = num(character.attributes[attr]) + 1;
        const after = computeCreationPlan(character);
        if (after.warnings.length || after.remaining < 0) {
          character.attributes[attr] = num(character.attributes[attr]) - 1;
          break;
        }
      }
    }
    for (const name of options.skillOrder || []) {
      const catalogSkill = (DATA.skills || []).find(skill => norm(skill.name) === norm(name));
      if (!catalogSkill) continue;
      let entry = character.skills.find(skill => norm(skill.name) === norm(name));
      const created = !entry;
      if (created) {
        entry = makeEntry(catalogSkill, { rating: 0 });
        if (!entry) continue;
        character.skills.push(entry);
      }
      while (num(entry.rating) < 6) {
        const plan = computeCreationPlan(character);
        if (plan.warnings.length || num(plan.remaining) <= 0) break;
        const oldRating = num(entry.rating);
        entry.rating = oldRating + 1;
        const after = computeCreationPlan(character);
        const accepted = after.warnings.length === 0 && after.remaining >= 0
          && num(after.remaining) < num(plan.remaining);
        if (!accepted) {
          entry.rating = oldRating;
          break;
        }
      }
      if (created && num(entry.rating) === 0) character.skills = character.skills.filter(skill => skill !== entry);
    }
    return computeCreationPlan(character);
  }

  function buildPriorityExample() {
    const character = createBlankCharacter();
    Object.assign(character, {
      name: 'Илья Ветров', alias: 'Замок',
      concept: 'Бывший корпоративный телохранитель, который прикрывает людей и не задаёт лишних вопросов. Предпочитает решить дело без крови, но готов к худшему.',
      metatype: 'meta-human', ageSex: '34 года · мужчина', home: 'Детройт',
      edge: 7, magic: 0, resonance: 0, nuyenBalance: 70000,
      attributes: { body: 4, agility: 5, reaction: 4, strength: 4, willpower: 4, logic: 3, intuition: 4, charisma: 4 },
    });
    character.creation.method = 'priority';
    character.creation.type = 'mundane';
    character.creation.priorities = { metatype: 'C', attributes: 'A', magic: 'E', skills: 'B', resources: 'D' };
    character.creation.karmaToNuyen = 10;

    addDemoEntry(character, 'qualities', 'quality', 'Счастливчик');
    addDemoEntry(character, 'qualities', 'quality', 'Котоподобный', { note: 'Тихая походка и цепкие инстинкты бывшего охранника' });
    addDemoEntry(character, 'qualities', 'quality', 'Амбидекстр');
    addDemoEntry(character, 'qualities', 'quality', 'Социальный Стресс', { note: 'Теряется на официальных приёмах и светских раутах' });

    randomAddGroupEntry(character, DATA.skillGroups.find(group => group.name === 'Огнестрельное оружие'), 5);
    for (const [name, rating] of [
      ['Скрытность', 5], ['Клинки', 5], ['Безоружный Бой', 4], ['Проницательность', 4],
      ['Гимнастика', 4], ['Запугивание', 3], ['Этикет', 3], ['Переговоры', 3],
      ['Пилотирование Наземных Машин', 2], ['Бег', 1], ['Первая Помощь', 1], ['Хакинг', 1],
    ]) addDemoEntry(character, 'skills', 'skill', name, { rating });

    exampleAddKnowledge(character, 'Английский', 'Язык', 6, 'Родной язык');
    exampleAddKnowledge(character, 'Русский', 'Язык', 3);
    exampleAddKnowledge(character, 'Корпоративная безопасность', 'Профессиональное', 3);
    exampleAddKnowledge(character, 'Уличные слухи', 'Уличное', 2);

    addDemoEntry(character, 'vehicles', 'vehicle', 'Минотавр', { note: 'Служебный внедорожник на каждый выезд' });
    addDemoEntry(character, 'vehicles', 'vehicle', 'Мираж', { note: 'Быстрый городской мотоцикл' });
    addDemoEntry(character, 'weapons', 'weapon', 'Арес Лайт Фаер 75', { note: 'Основной пистолет' });
    addDemoEntry(character, 'weapons', 'weapon', 'Боевой нож', { note: 'Запасной вариант в ближнем бою' });
    addDemoEntry(character, 'armor', 'armor', 'Бронекуртка', { note: 'Тёмно-серый, с карманами для запасных обойм' });
    addDemoEntry(character, 'augments', 'cyberware', 'Смартлинк', { note: 'Подключён к умным линзам' });

    exampleAddContact(character, 'Вера Стеклова', 'Бывший офицер корпоративной безопасности', 4, 3);
    exampleAddContact(character, 'Кирилл «Проводник»', 'Уличный риелтор и посредник', 3, 2);

    const plan = computeCreationPlan(character);
    setKarmaLedgerStarting(character, plan.karmaBalance);
    return character;
  }

  function buildSum10Example() {
    const character = createBlankCharacter();
    Object.assign(character, {
      name: 'Вера Кузнецова', alias: 'Пломба',
      concept: 'Дварф-дешифровщица и оператор дронов. Верит в резервные копии, тишину и в то, что у каждого плана должен быть план Б.',
      metatype: 'meta-dwarf', ageSex: '47 лет · женщина', home: 'Сиэтл, Такома',
      edge: 2, magic: 0, resonance: 0, nuyenBalance: 140000,
      attributes: { body: 5, agility: 3, reaction: 3, strength: 3, willpower: 3, logic: 5, intuition: 4, charisma: 3 },
    });
    character.creation.method = 'sum10';
    character.creation.type = 'mundane';
    character.creation.priorities = { metatype: 'C', attributes: 'C', magic: 'E', skills: 'A', resources: 'C' };

    addDemoEntry(character, 'qualities', 'quality', 'Аналитический Ум');
    addDemoEntry(character, 'qualities', 'quality', 'Счастливчик');
    addDemoEntry(character, 'qualities', 'quality', 'Быстрое Исцеление');

    randomAddGroupEntry(character, DATA.skillGroups.find(group => group.name === 'Электроника'), 5);
    randomAddGroupEntry(character, DATA.skillGroups.find(group => group.name === 'Взлом'), 5);
    for (const [name, rating] of [
      ['Проницательность', 5], ['Скрытность', 5], ['Пилотирование Наземных Машин', 5],
      ['Пилотирование Воздушных Судов', 4], ['Пилотирование Шагателей', 4],
      ['Промышленная Механика', 4], ['Автомеханика', 4], ['Навигация', 3],
      ['Первая Помощь', 3], ['Этикет', 3], ['Переговоры', 3], ['Обман', 3],
    ]) addDemoEntry(character, 'skills', 'skill', name, { rating });

    exampleAddKnowledge(character, 'Английский', 'Язык', 6, 'Родной язык');
    exampleAddKnowledge(character, 'Матрица', 'Профессиональное', 4);
    exampleAddKnowledge(character, 'Корпоративная политика', 'Уличное', 3);
    exampleAddKnowledge(character, 'Дроны', 'Профессиональное', 3);
    exampleAddKnowledge(character, 'История', 'Академическое', 2);

    const deck = (DATA.cyberdecks || []).find(item => item.name === 'Микродек Саммит');
    if (deck) {
      const deckEntry = makeEntry(deck, { note: 'Рабочая дека для взлома и защиты' });
      if (deckEntry) character.cyberdecks.push(deckEntry);
    }
    addDemoEntry(character, 'vehicles', 'drone', 'Нептун', { note: 'Разведывательный дрон' });
    addDemoEntry(character, 'vehicles', 'vehicle', 'Гофер', { note: 'Рабочая машина для выездов' });
    addDemoEntry(character, 'vehicles', 'vehicle', 'Мираж', { note: 'Личный городской мотоцикл' });
    addDemoEntry(character, 'weapons', 'weapon', 'Арес Лайт Фаер 75', { note: 'Компактный пистолет на всякий случай' });
    addDemoEntry(character, 'weapons', 'weapon', 'Боевой нож', { note: 'Последний аргумент' });
    addDemoEntry(character, 'armor', 'armor', 'Бронекуртка', { note: 'Лёгкая защита для полевой работы' });

    exampleAddContact(character, 'Ханна Ли', 'Фиксер и поставщик заказов', 4, 3);
    setKarmaLedgerStarting(character, computeCreationPlan(character).karmaBalance);
    return character;
  }

  function buildPointBuyExample() {
    const character = createBlankCharacter();
    Object.assign(character, {
      name: 'Тимур Сафин', alias: 'Кремень',
      concept: 'Орк-адепт и бывший спасатель с окраин. Вкладывает Карму в собственное тело и рефлексы: спасать надо успеть раньше, чем приедет поддержка.',
      metatype: 'meta-ork', ageSex: '28 лет · мужчина', home: 'Сиэтл, Оберн',
      edge: 4, magic: 4, resonance: 0,
      attributes: { body: 5, agility: 6, reaction: 4, strength: 5, willpower: 4, logic: 2, intuition: 4, charisma: 2 },
    });
    character.creation.method = 'pointbuy';
    character.creation.type = 'adept';

    addDemoEntry(character, 'qualities', 'quality', 'Котоподобный');
    addDemoEntry(character, 'qualities', 'quality', 'Быстрое Исцеление');
    addDemoEntry(character, 'qualities', 'quality', 'Амбидекстр');
    addDemoEntry(character, 'qualities', 'quality', 'Кодекс Чести', { note: 'Не вредить гражданским и не добивать лежачих' });

    for (const [name, rating, spec] of [
      ['Безоружный Бой', 5, ''], ['Клинки', 4, 'Мечи'], ['Скрытность', 4, 'Городская среда'],
      ['Проницательность', 4, 'Мотивы'], ['Гимнастика', 3, ''], ['Бег', 3, ''],
      ['Запугивание', 3, ''], ['Первая Помощь', 2, ''], ['Пилотирование Наземных Машин', 2, ''],
      ['Переговоры', 1, ''], ['Этикет', 1, ''],
    ]) addDemoEntry(character, 'skills', 'skill', name, { rating, spec });

    exampleAddKnowledge(character, 'Английский', 'Язык', 6);
    exampleAddKnowledge(character, 'Банды', 'Уличное', 3);
    exampleAddKnowledge(character, 'Травматология', 'Профессиональное', 2);
    exampleAddKnowledge(character, 'Уличная кухня', 'Занимательное', 1);

    addDemoEntry(character, 'powers', 'power', 'Боевое Чутьё', { rating: 4 });
    addDemoEntry(character, 'powers', 'power', 'Кинесика', { rating: 4 });
    addDemoEntry(character, 'powers', 'power', 'Улучшенные Чувства', { rating: 4 });

    addDemoEntry(character, 'weapons', 'weapon', 'Боевой нож');
    addDemoEntry(character, 'weapons', 'weapon', 'Арес Лайт Фаер 75');
    addDemoEntry(character, 'armor', 'armor', 'Бронекуртка');
    addDemoEntry(character, 'vehicles', 'vehicle', 'Гофер', { note: 'Машина для выездов' });
    addDemoEntry(character, 'vehicles', 'vehicle', 'Мираж', { note: 'Городской мотоцикл' });
    addDemoEntry(character, 'augments', 'cyberware', 'Смартлинк');

    exampleAddContact(character, 'Доктор Пилюля', 'Подпольный врач', 3, 3);

    exampleSpendRemainingKarma(character, {
      attributeOrder: [],
      skillOrder: [
        'Безоружный Бой', 'Клинки', 'Скрытность', 'Проницательность', 'Гимнастика',
        'Бег', 'Запугивание', 'Первая Помощь', 'Пилотирование Наземных Машин',
        'Переговоры', 'Этикет',
      ],
    });
    return character;
  }

  function buildLifeExample() {
    const character = createBlankCharacter();
    Object.assign(character, {
      name: 'Диана Ветрова', alias: 'Сатурн',
      concept: 'Бывшая звезда трешевых боевиков, которая переквалифицировалась в охотницу за головами. Харизма открывает двери, а полицейские процедуры помогают их закрывать.',
      metatype: 'meta-human', ageSex: '27 лет · женщина', home: 'Москва',
    });
    character.creation.method = 'life';
    character.creation.type = 'mundane';
    const life = character.creation.life;
    life.nationality = 'nat-russia-moscow';
    life.childhood = 'arcology';
    life.youth = 'highschool';
    life.education = 'edu-community-college-metahumanities';
    life.careers = ['career-bounty-hunter', 'career-celebrity'];
    const choices = {
      'nat-russia-moscow': { secondaryLanguage: 'Английский' },
      highschool: { academicA: 'История', academicB: 'Политология', language: 'Французский', city: 'Москва' },
      'edu-community-college-metahumanities': { pool: { 'Древний язык': 3, 'Философия': 4, 'Религия': 6 } },
      'career-celebrity': { c1: 'agility', c2: 'strength', c3: 'Спорт', skillPool: { 'Выступление': 3, 'Лидерство': 3 } },
    };
    for (const option of lifeSelectedModules(life)) {
      const values = ensureLifeChoices(life, option);
      Object.assign(values, choices[option.id] || {});
    }
    applyLifeModulesToSheet(character);
    character.attributes.body = 3;
    character.qualities = character.qualities.filter(quality => quality.name !== 'ГРЕшник');

    exampleSpendRemainingKarma(character, {
      attributeOrder: ['body', 'agility', 'reaction', 'strength', 'willpower', 'logic', 'intuition', 'charisma'],
      attributeCaps: { body: 4, agility: 4, reaction: 3, strength: 3, willpower: 4, logic: 5, intuition: 4, charisma: 6 },
      skillOrder: [
        'Проницательность', 'Переговоры', 'Запугивание', 'Первая Помощь', 'Выживание',
        'Выслеживание', 'Обман', 'Искусство Побега', 'Химия',
      ],
    });
    const plan = computeLifePlan(character);
    character.ageSex = `${plan.age} лет · женщина`;
    return character;
  }

  function buildCreationExample(method) {
    if (method === 'priority') return buildPriorityExample();
    if (method === 'sum10') return buildSum10Example();
    if (method === 'pointbuy') return buildPointBuyExample();
    if (method === 'life') return buildLifeExample();
    return null;
  }

  const CREATION_EXAMPLES = {
    priority: {
      title: '«Замок»: телохранитель, который знает цену прикрытию',
      lead: 'Илья Ветров — человек без магии. Все пять букв A–E использованы по одному разу; ниже — почему выбран каждый приоритет и как сошлась Карма.',
      points: [
        { title: 'A → атрибуты (24)', text: 'Человек начинает с восьми единиц; 24 очка дают Тело 4, Ловкость 5, Реакцию 4, Силу 4, Волю 4, Логику 3, Интуицию 4 и Харизму 4. Ни один атрибут не упирается в максимум.' },
        { title: 'B → умения (36 + 5)', text: '36 личных очков ушли в Скрытность 5, Клинки 5 и остальные навыки. Группа «Огнестрельное оружие» 5 использует отдельный бюджет и сразу даёт 5 Автоматам, Длинноствольному Оружию и Пистолетам.' },
        { title: 'C → метатип, E → без магии', text: 'Человек на C даёт 5 особых очков. Они целиком ушли в Грань: 2 → 7. Для не-магического пути приоритет E в Магии — правильный выбор: колонка не даёт бонусов, и персонажу она не нужна.' },
        { title: 'D → ресурсы и обмен Кармы', text: '50 000₦ из D плюс 20 000₦ за 10 Кармы — бюджет 70 000₦. Снаряжение, транспорт и смартлинк обошлись в 60 050₦, на руках остаётся 9 950₦.' },
        { title: 'Карма на качества', text: '25 стартовых + 8 от «Социального Стресса» = 33. Достоинства «Счастливчик» 12, «Котоподобный» 7 и «Амбидекстр» 4 стоят 23; ещё 10 ушли в обмен на нюйены. Итог: 0 Кармы.' },
      ],
    },
    sum10: {
      title: '«Пломба»: дварф-дешифровщица и три буквы C',
      lead: 'Вера Кузнецова — дварф без магии. Пример показывает главное отличие «Всего Десять»: буквы можно повторять, а сумма очков должна быть ровно 10.',
      points: [
        { title: 'A + C + C + C + E = 10', text: 'Навыки A = 4, атрибуты C = 2, ресурсы C = 2, метатип C = 2, магия E = 0. Три C подряд — законный способ сказать «мне нужно понемногу в трёх колонках».' },
        { title: 'C → атрибуты дварфа (16 очков)', text: 'Минимумы дварфа — Тело 3, Сила 3, Воля 2 и остальные по 1. Ещё 16 очков дают Тело 5, Логику 5, Интуицию 4, Ловкость 3, Реакцию 3, Силу 3, Волю 3 и Харизму 3.' },
        { title: 'A → навыки (46 + 10)', text: 'Две группы по 5 — «Электроника» и «Взлом» — закрывают Компьютеры, Железо, Софт, Кибербой, Радиоэлектронную Войну и Хакинг. 46 личных очков ушли в навигацию, пилотирование, «Проницательность» и ремонт.' },
        { title: 'C → метатип и ресурсы', text: 'Дварф на C даёт 1 особое очко: Грань 1 → 2. Ресурсы C — 140 000₦; дека, дрон, транспорт и снаряжение стоят 111 550₦, остаётся 28 450₦.' },
        { title: 'Карма и качества', text: 'На 20 Кармы куплены «Аналитический Ум» 5, «Счастливчик» 12 и «Быстрое Исцеление» 3. Остаток — 5 Кармы. Магия E не даёт Магии: это осознанный не-магический билд.' },
      ],
    },
    pointbuy: {
      title: '«Кремень»: орк-адепт, который платит за тело и рефлексы',
      lead: 'Тимур Сафин — орк-адепт. Все 800 Кармы распределены по реестру покупок: от метатипа и атрибутов до специализаций, качеств и снаряжения.',
      points: [
        { title: 'Метатип и атрибуты — 50 + 325', text: 'Орк стоит 50 Кармы. Его минимумы: Тело 4, Сила 3 и остальные по 1. Повышения до Тела 5, Ловкости 6, Реакции 4, Силы 5, Воли 4, Логики 2, Интуиции 4 и Харизмы 2 стоят 325; Ловкость 6 — единственный природный максимум.' },
        { title: 'Адепт: 20 + 45 + Грань 45', text: 'Путь адепта стоит 20 Кармы. Магия с 1 до 4 — ещё 45; Грань с 1 до 4 — 45. Три силы («Боевое Чутьё», «Кинесика», «Улучшенные Чувства» по 4 уровня) дают ровно 4 ОС и укладываются в Магию 4, поэтому отдельно Кармой не оплачиваются.' },
        { title: 'Умения и специализации — 274 + 21', text: 'Пять профильных навыков выросли до 6: Безоружный Бой, Клинки, Скрытность, Проницательность и Гимнастика. Специализации «Мечи», «Городская среда» и «Мотивы» — по 7 Кармы каждая.' },
        { title: 'Качества — −1 Карма', text: '«Котоподобный» 7, «Быстрое Исцеление» 3 и «Амбидекстр» 4 дают +14; «Кодекс Чести» — 15. Недостаток оплачивает достоинства и возвращает 1 Карму в бюджет.' },
        { title: 'Снаряжение и итог', text: 'Снаряжение на 40 050₦ стоит 21 Карму (округление вверх до 2000₦). Контакт «Доктор Пилюля» укладывается в бесплатные 6 очков от Харизмы 2×3. Итого 800 из 800, остатка нет.' },
      ],
    },
    life: {
      title: '«Сатурн»: из знаменитости в охотницу за головами',
      lead: 'Диана Ветрова — человек без магии из Москвы. Пример показывает, как «Модули Жизни» собирают биографию из пяти этапов, а затем добор расходует остаток Кармы.',
      points: [
        { title: 'Россия — Москва (15)', text: 'Русский язык 6, история, знание России, Компьютеры 1, Этикет 1, Переговоры 1, Запугивание 1, знание Москвы 2. Харизма +1; вторичный язык — английский. ГРЕшник 5 потом выкуплен.' },
        { title: 'Детство и школа (40 + 50)', text: 'Жизнь в аркологии: +Логика, +Харизма, Электроника 2, Проницательность, корпоративный ГРЕх 15. Средняя школа: Компьютеры +2, Химия, Софт, Атлетика 1; выборы — История, Политология, Французский и Москва.' },
        { title: 'Образование (55)', text: 'Муниципальный колледж, «Метагуманитарные науки», 2 года. Пул 13: Древний язык 3, Философия 4, Религия 6; плюс Логика, Воля и Компьютеры.' },
        { title: 'Две карьеры (100 + 100)', text: 'Охотник за головами: Тело, Воля, Интуиция, навыки выслеживания, оружия и группы. Знаменитость: +Харизма, Известность 8, выборы +Ловкость и +Сила, спорт, пул 6 — Выступление 3 и Лидерство 3.' },
        { title: 'Почему добор такой', text: 'Модули дают 360 Кармы. Тело поднято до 3 (+15), а ГРЕшник выкуплен за 5. Оставшиеся 370 вложены в добор атрибутов и навыков по реестру; итог 747 из 750, остаток 3 Кармы.' },
      ],
      note: 'Происхождение «Россия — Москва» — домашнее дополнение к «Модулям Жизни», не из Run Faster.',
    },
  };

  function currentCreationExample() {
    return state.isDemo && state.exampleId ? CREATION_EXAMPLES[state.exampleId] || null : null;
  }

  function creationExampleGuideHtml() {
    const example = currentCreationExample();
    if (!example || state.character.creation.method !== state.exampleId) return '';
    const method = state.exampleId;
    return `<section class="panel example-guide" data-example-guide="${esc(method)}" aria-labelledby="exampleGuideTitle">
      <div class="panel-body">
        <div class="example-guide-head">
          <div>
            <p class="eyebrow">Пример · ${esc(creationMethodLabel(method))} · разбор</p>
            <h2 id="exampleGuideTitle">${esc(example.title)}</h2>
            <p class="example-guide-lead">${esc(example.lead)}</p>
          </div>
          <div class="example-guide-actions">
            <button class="btn btn-sm" type="button" data-nav="overview">${icon('character')} К обзору</button>
            <button class="btn btn-sm" type="button" data-action="new-character">${icon('plus')} Новый лист</button>
          </div>
        </div>
        <ol class="example-guide-list">
          ${example.points.map(point => `<li><strong>${esc(point.title)}</strong><span>${esc(point.text)}</span></li>`).join('')}
        </ol>
        ${example.note ? `<p class="example-guide-note">${esc(example.note)}</p>` : ''}
        <p class="example-guide-foot">Это исходный разбор примера. Меняйте лист как хотите: если цифры разошлись, сверяйтесь с бюджетами и реестром ниже.</p>
      </div>
    </section>`;
  }

  function loadCreationExample(method) {
    const character = buildCreationExample(method);
    if (!character) {
      showToast('Не удалось открыть пример — попробуйте ещё раз', 'error');
      return;
    }
    const theme = state.ui.theme;
    state = createState(character, true);
    state.exampleId = method;
    state.ui.theme = theme;
    state.ui.activeTab = 'creation';
    mobilePriorityCategory = null;
    saveState();
    closeModal();
    closeMobileNav();
    renderView(false);
    // On narrow screens the document itself can be the scroller; make sure
    // a fresh example opens at its "how and why" guide on every layout.
    const previousScrollBehavior = main.style.scrollBehavior;
    main.style.scrollBehavior = 'auto';
    main.scrollTop = 0;
    main.style.scrollBehavior = previousScrollBehavior;
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    main.querySelector('.view-title')?.focus({ preventScroll: true });
    showToast(`Пример по способу «${creationMethodLabel(method)}» открыт`, 'info');
  }

  function createUi() {
    return {
      activeTab: 'overview', theme: 'dark', skillFilter: '',
      sidebarCollapsed: false, lifestyleQuery: '', lifestyleType: 'all',
      gearTab: 'all', streetQuery: '', streetGroup: 'all', streetCatalogOpen: false,
      matrixQuery: '', matrixGroup: 'all', matrixCatalogOpen: false,
      dicePool: 6, diceEdge: false,
      library: { tab: 'all', query: '', book: 'all', group: 'all', visible: 24 },
    };
  }

  function createState(character, isDemo = false) {
    return { version: 1, isDemo, exampleId: null, character: normalizeCharacter(character), ui: createUi() };
  }

  function normalizeState(raw) {
    const safe = raw && typeof raw === 'object' ? raw : {};
    const state = createState(safe.character, Boolean(safe.isDemo));
    if (safe.isDemo && typeof safe.exampleId === 'string' && CREATION_METHODS.some(method => method.id === safe.exampleId)) {
      state.exampleId = safe.exampleId;
    }
    const incomingUi = safe.ui && typeof safe.ui === 'object' ? safe.ui : {};
    if (typeof incomingUi.activeTab === 'string' && VALID_VIEWS.includes(incomingUi.activeTab)) {
      state.ui.activeTab = incomingUi.activeTab;
    }
    if (incomingUi.theme === 'light' || incomingUi.theme === 'dark') state.ui.theme = incomingUi.theme;
    if (typeof incomingUi.skillFilter === 'string') state.ui.skillFilter = incomingUi.skillFilter;
    if (typeof incomingUi.lifestyleQuery === 'string') state.ui.lifestyleQuery = incomingUi.lifestyleQuery;
    if (['all', 'Актив', 'Услуга', 'Внешние'].includes(incomingUi.lifestyleType)) state.ui.lifestyleType = incomingUi.lifestyleType;
    if (['all', 'weapons', 'armor', 'street', 'matrix'].includes(incomingUi.gearTab)) state.ui.gearTab = incomingUi.gearTab;
    if (typeof incomingUi.streetQuery === 'string') state.ui.streetQuery = incomingUi.streetQuery;
    if (typeof incomingUi.streetGroup === 'string') state.ui.streetGroup = incomingUi.streetGroup;
    state.ui.streetCatalogOpen = Boolean(incomingUi.streetCatalogOpen);
    if (typeof incomingUi.matrixQuery === 'string') state.ui.matrixQuery = incomingUi.matrixQuery;
    if (typeof incomingUi.matrixGroup === 'string') state.ui.matrixGroup = incomingUi.matrixGroup;
    state.ui.matrixCatalogOpen = Boolean(incomingUi.matrixCatalogOpen);
    if (incomingUi.dicePool !== undefined) state.ui.dicePool = clamp(int(incomingUi.dicePool, 6), 1, 100);
    state.ui.diceEdge = Boolean(incomingUi.diceEdge);
    state.ui.sidebarCollapsed = Boolean(incomingUi.sidebarCollapsed);
    if (incomingUi.library && typeof incomingUi.library === 'object') {
      state.ui.library = { ...state.ui.library, ...incomingUi.library };
      if (!LIB_TABS.some(tab => tab.id === state.ui.library.tab)) state.ui.library.tab = 'all';
      state.ui.library.visible = Math.max(12, int(state.ui.library.visible, 24));
    }
    return state;
  }

  function readStoredState() {
    let raw = null;
    try {
      raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.character) {
          const shapeErrors = validateCharacterShape(parsed.character);
          if (!shapeErrors.length) return normalizeState(parsed);
          console.warn('Сохранённый лист имеет неверную структуру:', shapeErrors.slice(0, 5).join(', '));
        }
      }
    } catch (error) {
      console.warn('Не удалось прочитать сохранённый лист:', error);
    }
    if (raw) {
      // Не теряем исходник: демо-лист может заменить основной ключ, но копия
      // повреждённых данных останется для восстановления вручную.
      recoveredStorageRaw = raw;
    }
    return createState(buildDemoCharacter(), true);
  }

  let state = readStoredState();
  const toastRoot = document.getElementById('toastRoot');
  let lastFocusedBeforeModal = null;

  // -----------------------------------------------------------------------
  // Calculations
  // -----------------------------------------------------------------------

  function attrTotal(key, character = state.character) {
    return num(character.attributes[key]) + num(character.attrBonus[key]);
  }

  function gradeOf(entry) {
    return GRADES[entry.grade] || GRADES.standard;
  }

  function augmentEffectiveEssence(entry) {
    return roundTo(num(entry.unitEssence) * gradeOf(entry).essence, 3);
  }

  function augmentEffectiveCost(entry) {
    return roundTo(num(entry.unitCost) * gradeOf(entry).cost, 2);
  }

  function augmentAvailText(entry) {
    if (num(entry.rating) > 0 && Array.isArray(entry.ratingTiers) && entry.ratingTiers.length) {
      const tier = entry.ratingTiers.find(candidate => num(candidate.rating) === num(entry.rating));
      if (tier && tier.avail !== undefined && tier.avail !== null) return String(tier.avail);
    }
    if (num(entry.rating) > 0 && num(entry.availPerLevel) > 0) {
      return `${num(entry.rating) * num(entry.availPerLevel)}${entry.availSuffix || ''}`;
    }
    return entry.availBase || entry.avail || '—';
  }

  function augmentCapacityText(entry) {
    if (num(entry.rating) > 0 && Array.isArray(entry.ratingTiers) && entry.ratingTiers.length) {
      const tier = entry.ratingTiers.find(candidate => num(candidate.rating) === num(entry.rating));
      if (tier && tier.capacity !== undefined && tier.capacity !== null) return String(tier.capacity);
    }
    if (num(entry.rating) > 0 && num(entry.capacityPerLevel) > 0) {
      return `[${num(entry.rating) * num(entry.capacityPerLevel)}]`;
    }
    return entry.capacityBase || entry.capacity || '—';
  }

  function weaponModsCost(entry) {
    return (Array.isArray(entry.mods) ? entry.mods : []).reduce((sum, mod) => sum + num(mod.cost), 0);
  }

  function weaponEffectiveUnitCost(entry) {
    return num(entry.cost) + weaponModsCost(entry);
  }

  function weaponModBaseName(name) {
    return String(name || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
  }

  function weaponModeText(weapon) {
    return (weapon?.stats || []).find(stat => stat.label === 'Режим')?.value || '';
  }

  function weaponSkillFor(entry) {
    if (norm(entry?.name) === 'моноволоконный кнут') return 'Экзотическое Рукопашное Оружие (конкретное)';
    return WEAPON_SKILL_MAP[entry.group] || 'Экзотическое Стрелковое Оружие (конкретное)';
  }

  function weaponDicePool(entry, character = state.character) {
    const skillName = weaponSkillFor(entry);
    const skill = (character.skills || []).find(candidate => norm(candidate.name) === norm(skillName));
    const rating = skill ? effectiveSkillRating(skill, character) : 0;
    const attr = skill
      ? skillAttributeValue(skill, character)
      : num(character.attributes.agility) + num(character.attrBonus.agility);
    const wound = getDerived(character).woundPenalty;
    const pool = Math.max(0, attr + rating - wound);
    return { skillName, skill, rating, attr, wound, pool, hasSpec: Boolean(skill?.spec), attrLabel: skill ? attrLabelForSkill(skill) : 'Ловкость' };
  }

  function weaponModCompatible(mod, weapon) {
    if (!mod || !weapon) return false;
    const compat = mod.compat || 'ranged';
    if (compat === 'any') return true;
    if (weapon.weaponType !== 'ranged') return false;
    if (compat === 'ranged') return true;
    if (compat === 'pistol') return /Пистолет|Тазер/i.test(weapon.group || '');
    if (compat === 'longgun') return ['Штурмовые Винтовки', 'Спортивные Винтовки', 'Снайперские Винтовки', 'Дробовики', 'Пистолеты-пулемёты', 'Пулемёты'].includes(weapon.group || '');
    if (compat === 'auto') return /ОЧ|ПА/.test(weaponModeText(weapon));
    if (compat === 'firearm') return !['Арбалеты', 'Лазерное Оружие', 'Метательное Оружие', 'Огнемёты', 'Сетемёты', 'Пушки/Пусковые Установки', 'Экзотическое Стрелковое Оружие'].includes(weapon.group || '');
    return false;
  }

  function weaponModAvailable(mod, weapon) {
    if (!weaponModCompatible(mod, weapon)) return false;
    const installed = Array.isArray(weapon.mods) ? weapon.mods : [];
    const base = norm(weaponModBaseName(mod.name));
    for (const entry of installed) {
      const existingBase = norm(weaponModBaseName(entry.name));
      if (existingBase === base) return false;
      const existingMod = DATA.weaponMods.find(candidate => candidate.id === entry.modId || norm(weaponModBaseName(candidate.name)) === existingBase);
      if (existingMod?.incompatible?.some(name => norm(weaponModBaseName(name)) === base)) return false;
      if ((mod.incompatible || []).some(name => norm(weaponModBaseName(name)) === existingBase)) return false;
    }
    return true;
  }

  function weaponModSummary(mod) {
    if (!mod) return '';
    if (mod.summary) return mod.summary;
    const catalogItem = DATA.weaponMods.find(candidate => candidate.id === mod.modId || norm(weaponModBaseName(candidate.name)) === norm(weaponModBaseName(mod.name)));
    return catalogItem?.summary || '';
  }

  function armorModsCost(entry) {
    return (Array.isArray(entry.mods) ? entry.mods : []).reduce((sum, mod) => sum + num(mod.cost), 0);
  }

  function armorEffectiveUnitCost(entry) {
    return num(entry.cost) + armorModsCost(entry);
  }

  function armorModsUsed(entry) {
    // У рейтинговых модификаций (Химзащита, Утеплитель и т. п.) ёмкость
    // равна выбранному рейтингу, а не фиксированному числу из таблицы.
    return (Array.isArray(entry.mods) ? entry.mods : []).reduce((sum, mod) => sum + (mod.ratingBased ? num(mod.rating, 1) : num(mod.capacity)), 0);
  }

  function armorModCostFor(mod, rating = 1) {
    return mod.ratingBased ? num(mod.costPerRating) * rating : num(mod.cost);
  }

  function armorModPriceLabel(mod) {
    if (mod.ratingBased) return `${fmtMoney(num(mod.costPerRating))} × рейтинг`;
    return fmtMoney(num(mod.cost));
  }

  function cyberdeckTotalCost(character = state.character) {
    return (character.cyberdecks || []).reduce((sum, entry) => sum + num(entry.cost), 0);
  }

  function qualityValue(quality) {
    const levels = qualityLevels(quality);
    if (levels.length > 1) {
      const selected = levels.find(level => num(level.value) === num(quality.rating, 1)) || levels[0];
      return Math.abs(num(selected.karma));
    }
    return Math.abs(num(quality.karma)) * (levels.length ? 1 : (num(quality.ratingMax) > 1 ? Math.max(1, int(quality.rating, 1)) : 1));
  }

  function powerValue(power, character = state.character) {
    return num(power.powerCost) * (power.perLevel || num(power.ratingMax) > 1 ? Math.max(1, int(power.rating, 1)) : 1);
  }

  function getDerived(character = state.character) {
    const attrs = Object.fromEntries(ATTRS.map(key => [key, attrTotal(key, character)]));
    const meta = currentMetatype(character);
    const adjustments = character.adjustments || blankAdjustments();
    const usedEssence = character.augments.reduce((sum, entry) => sum + augmentEffectiveEssence(entry) * Math.max(1, num(entry.qty, 1)), 0);
    const essence = roundTo(6 - usedEssence, 2);
    // Each *full* point of Essence lost reduces Magic/Resonance by 1. Use the
    // unrounded sum here: rounding Essence to 2 decimals first could turn
    // 0.999 into 1.00 (wrongly penalising) or 1.004 into 1.00 (skipping a point).
    const essencePenalty = Math.max(0, Math.floor(usedEssence + 1e-9));
    const effectiveMagic = Math.max(0, num(character.magic) - essencePenalty);
    const effectiveResonance = Math.max(0, num(character.resonance) - essencePenalty);
    const metatypeKey = meta.ancestor || String(meta.id || '').replace(/^meta-/, '');
    // ОКП SR5, «Броня и обуза»: из нескольких комплектов работает только
    // наибольший базовый рейтинг, а бонусы аксессуаров (+N) суммируются,
    // но не могут превысить Силу персонажа.
    let armorBase = 0;
    let armorBonusRaw = 0;
    for (const entry of character.armor) {
      if (!entry.equipped) continue;
      const parts = armorRatingParts(entry);
      armorBase = Math.max(armorBase, parts.base);
      armorBonusRaw += parts.bonus;
    }
    const armorFromItems = armorBase + Math.min(armorBonusRaw, Math.max(0, attrs.strength));
    const armor = armorFromItems + num(adjustments.armor);
    const initiativeDice = Math.max(1, 1 + int(adjustments.initiativeDice, 0) + int(meta.initiativeDiceBonus, 0));
    const physicalMax = Math.max(1, 8 + Math.ceil(attrs.body / 2) + int(adjustments.physicalMonitor, 0));
    const stunMax = Math.max(1, 8 + Math.ceil(attrs.willpower / 2) + int(adjustments.stunMonitor, 0));
    const overflowMax = Math.max(1, attrs.body + int(adjustments.overflow, 0));
    const physicalLimit = Math.max(0, Math.ceil((attrs.strength * 2 + attrs.body + attrs.reaction) / 3) + int(adjustments.physicalLimit, 0));
    const mentalLimit = Math.max(0, Math.ceil((attrs.logic * 2 + attrs.intuition + attrs.willpower) / 3) + int(adjustments.mentalLimit, 0));
    const socialLimit = Math.max(0, Math.ceil((attrs.charisma * 2 + attrs.willpower + Math.max(0, essence)) / 3) + int(adjustments.socialLimit, 0));
    const physical = Math.max(0, Math.min(int(character.conditions.physical), physicalMax));
    const stun = Math.max(0, Math.min(int(character.conditions.stun), stunMax));
    const overflow = Math.max(0, int(character.conditions.overflow));
    const woundPenaltyPhysical = Math.floor(physical / 3);
    const woundPenaltyStun = Math.floor(stun / 3);
    const woundPenalty = Math.max(woundPenaltyPhysical, woundPenaltyStun);
    const initiative = Math.max(0, attrs.reaction + attrs.intuition + num(adjustments.initiative) - woundPenalty);
    const dodge = Math.max(0, attrs.reaction + attrs.intuition - woundPenalty);
    // Wound modifiers apply to all tests in SR5, including damage resistance
    // and the Composure / Memory pools (Core, "Wound Modifiers").
    const soak = Math.max(0, attrs.body + armor - woundPenalty);
    const composure = Math.max(0, attrs.charisma + attrs.willpower - woundPenalty);
    const memory = Math.max(0, attrs.logic + attrs.willpower - woundPenalty);
    const lift = attrs.strength * 15;
    const overheadLift = attrs.strength * 5;
    const carry = attrs.strength * 10;
    const walk = attrs.agility * 2;
    const run = attrs.agility * 4;
    const sprintPerSuccess = metatypeKey === 'dwarf' || metatypeKey === 'troll' ? 1 : 2;
    const nuyenSpent = character.weapons.reduce((sum, entry) => sum + weaponEffectiveUnitCost(entry) * Math.max(1, num(entry.qty, 1)), 0)
      + character.armor.reduce((sum, entry) => sum + armorEffectiveUnitCost(entry) * Math.max(1, num(entry.qty, 1)), 0)
      + character.augments.reduce((sum, entry) => sum + augmentEffectiveCost(entry) * Math.max(1, num(entry.qty, 1)), 0)
      + character.vehicles.reduce((sum, entry) => sum + num(entry.cost) * Math.max(1, num(entry.qty, 1)), 0)
      + (character.inventory || []).reduce((sum, entry) => sum + num(entry.cost) * Math.max(1, num(entry.qty, 1)), 0)
      + cyberdeckTotalCost(character);
    const availableNuyen = ['pointbuy', 'life'].includes(getCreation(character).method)
      ? num(character.nuyenBalance) + num(character.nuyenEarned)
      : num(character.nuyenBalance) + num(character.nuyenEarned) - nuyenSpent;
    const edgeMax = Math.max(0, int(character.edge, 0));
    const edgeUsed = clamp(int(character.edgeUsed, 0), 0, edgeMax);
    const positiveKarma = character.qualities.filter(q => q.polarity === 'positive').reduce((sum, q) => sum + qualityValue(q), 0);
    const negativeKarma = character.qualities.filter(q => q.polarity === 'negative').reduce((sum, q) => sum + qualityValue(q), 0);
    const powerPoints = character.powers.reduce((sum, p) => sum + powerValue(p, character), 0);
    return {
      attrs, adjustments, usedEssence: roundTo(usedEssence, 2), essence, essencePenalty,
      effectiveMagic, effectiveResonance, armor, armorFromItems,
      initiative, initiativeDice, dodge, soak, composure, memory,
      lift, overheadLift, carry, walk, run, sprintPerSuccess,
      physicalMax, stunMax, overflowMax,
      physicalLimit, mentalLimit, socialLimit, physical, stun, overflow,
      woundPenalty, woundPenaltyPhysical, woundPenaltyStun,
      nuyenSpent, availableNuyen, edgeMax, edgeUsed, positiveKarma, negativeKarma, powerPoints,
    };
  }

  function attrLabelForSkill(skill) {
    if (skill.special === 'magic') return 'Магия';
    if (skill.special === 'resonance') return 'Резонанс';
    return ATTR_LABELS[skill.attribute] || '—';
  }

  function skillAttributeValue(skill, character = state.character) {
    if (skill.special === 'magic') return num(getDerived(character).effectiveMagic);
    if (skill.special === 'resonance') return num(getDerived(character).effectiveResonance);
    return attrTotal(skill.attribute, character);
  }

  function skillGroupRatingFor(skill, character = state.character) {
    let best = 0;
    for (const group of (character.skillGroups || [])) {
      if ((group.skills || []).includes(skill.name)) best = Math.max(best, num(group.rating));
    }
    return best;
  }

  function skillGroupNamesFor(skill, character = state.character) {
    return (character.skillGroups || [])
      .filter(group => (group.skills || []).includes(skill.name) && num(group.rating) > 0)
      .map(group => `${group.name} ${num(group.rating)}`);
  }

  function effectiveSkillRating(skill, character = state.character) {
    return Math.max(num(skill.rating), skillGroupRatingFor(skill, character));
  }

  function skillSummaryFor(skill) {
    if (skill.summary) return skill.summary;
    const item = SKILLS_BY_ID.get(skill.catalogId)
      || DATA.skills.find(candidate => norm(candidate.name) === norm(skill.name));
    return item?.summary || '';
  }

  function spellSummaryFor(spell) {
    if (spell.summary) return spell.summary;
    const item = DATA.spells.find(candidate => candidate.id === spell.catalogId || norm(candidate.name) === norm(spell.name));
    return item?.summary || '';
  }

  function powerSummaryFor(power) {
    if (power.summary) return power.summary;
    const item = DATA.powers.find(candidate => candidate.id === power.catalogId || norm(candidate.name) === norm(power.name));
    return item?.summary || '';
  }

  function currentMetatype(character = state.character) {
    return findMetatype(character.metatype);
  }

  function currentLifestyle(character = state.character) {
    return findLifestyle(character.lifestyle);
  }

  function lifestyleMetatypeMultiplier(character = state.character) {
    const meta = currentMetatype(character);
    const key = meta.ancestor || String(meta.id || '').replace(/^meta-/, '');
    if (key === 'dwarf') return 1.2;
    if (key === 'troll') return 2;
    return 1;
  }

  function lifestyleBaseMonthly(character = state.character) {
    const lifestyle = currentLifestyle(character);
    return roundTo(num(lifestyle.cost, 0) * lifestyleMetatypeMultiplier(character), 0);
  }

  function getCreation(character = state.character) {
    if (!character.creation) character.creation = blankCreation();
    return character.creation;
  }

  function creationTypeLabel(typeId) {
    return CREATION_TYPES.find(type => type.id === typeId)?.label || 'Не выбран';
  }

  function creationMethodLabel(methodId) {
    return CREATION_METHODS.find(method => method.id === methodId)?.label || 'Приоритеты';
  }

  function creationAllowsSpells(character = state.character) {
    return ['magician', 'mystic', 'aspect'].includes(getCreation(character).type);
  }

  function creationAllowsPowers(character = state.character) {
    return ['adept', 'mystic'].includes(getCreation(character).type);
  }

  function magicBudgetFor(typeId, level) {
    if (!typeId || !level || typeId === 'mundane') return null;
    return MAGIC_BUDGETS[typeId]?.[level] || null;
  }

  function creationMagicBase(character = state.character) {
    const creation = getCreation(character);
    const meta = currentMetatype(character);
    const natural = num(meta.magicMin, 0);
    const budget = magicBudgetFor(creation.type, creation.priorities.magic);
    if (creation.type === 'technomancer') {
      return { magic: natural, resonance: num(budget?.resonance, 0) };
    }
    return { magic: Math.max(natural, num(budget?.magic, 0)), resonance: 0 };
  }

  const KNOWLEDGE_SKILL_NAMES = new Set([
    'язык (конкретный)',
    'занимательное знание',
    'уличное знание',
    'академическое знание',
    'профессиональное знание',
  ]);

  function isKnowledgeSkill(skill) {
    return KNOWLEDGE_SKILL_NAMES.has(norm(skill?.name));
  }

  function computeCreationPlan(character = state.character) {
    const creation = getCreation(character);
    if (creation.method === 'pointbuy') return computePointBuyPlan(character);
    if (creation.method === 'life') return computeLifePlan(character);
    const meta = currentMetatype(character);
    const priorities = creation.priorities;
    const method = creation.method === 'sum10' ? 'sum10' : 'priority';
    const sum10 = method === 'sum10';
    const derived = getDerived(character);
    const metaInfo = priorities.metatype ? meta.priority?.[priorities.metatype] || null : null;
    const attributeBudget = priorities.attributes ? CORE_ATTRIBUTE_BUDGET[priorities.attributes] : null;
    let attributeSpent = 0;
    for (const attr of ATTRS) {
      attributeSpent += Math.max(0, num(character.attributes[attr]) - meta.attrs[attr].min);
    }
    const skillBudget = priorities.skills ? CORE_SKILL_BUDGET[priorities.skills] : null;
    const skillSpent = character.skills.reduce((sum, skill) => sum + (isKnowledgeSkill(skill) ? 0 : num(skill.rating)), 0);
    const knowledgeBudget = Math.max(0, (derived.attrs.logic + derived.attrs.intuition) * 2);
    const knowledgeSpent = character.skills.reduce((sum, skill) => sum + (isKnowledgeSkill(skill) ? num(skill.rating) : 0), 0)
      + (character.knowledge || []).reduce((sum, entry) => sum + num(entry.rating), 0);
    const groupSpent = (character.skillGroups || []).reduce((sum, group) => sum + num(group.rating), 0);
    const magicBudget = magicBudgetFor(creation.type, priorities.magic);
    const magicBase = creationMagicBase(character);
    const edgeSpent = Math.max(0, num(character.edge) - meta.edge.min);
    const magicSpent = Math.max(0, num(character.magic) - magicBase.magic);
    const resonanceSpent = Math.max(0, num(character.resonance) - magicBase.resonance);
    const sapSpent = edgeSpent + magicSpent + resonanceSpent;
    const sapBudget = metaInfo ? num(metaInfo.sap) : null;
    const conversion = clamp(int(creation.karmaToNuyen, 0), 0, 10);
    const resourceBudget = priorities.resources ? CORE_RESOURCE_BUDGET[priorities.resources] + conversion * 2000 : null;
    const resourceSpent = derived.nuyenSpent;
    const negativeRaw = derived.negativeKarma;
    const negativeUsable = Math.min(negativeRaw, 25);
    const positiveCost = derived.positiveKarma;
    const metatypeKarmaCost = num(metaInfo?.karma, 0);
    const karmaStart = 25;
    const karmaBalance = karmaStart + negativeUsable - positiveCost - metatypeKarmaCost - conversion;
    const metaPriority = priorities.metatype;
    const assigned = Object.values(priorities).filter(value => PRIORITY_LEVELS.includes(value));
    const values = Object.values(priorities).filter(Boolean);
    const duplicates = values.filter((value, index) => values.indexOf(value) !== index);
    const prioritySpent = sum10
      ? Object.values(priorities).filter(value => PRIORITY_LEVELS.includes(value))
        .reduce((total, level) => total + PRIORITY_POINT_COSTS[level], 0)
      : null;
    const priorityBudget = sum10 ? 10 : null;
    const warnings = [];

    if (priorities.metatype && !metaInfo) {
      warnings.push(`Метатип «${meta.name}» недоступен на приоритете ${priorities.metatype}`);
    }
    if (priorities.magic && !magicBudget && creation.type !== 'mundane') {
      warnings.push(`Тип «${creationTypeLabel(creation.type)}» не получает Магию или Резонанс на приоритете ${priorities.magic}`);
    }
    if (priorities.magic && creation.type === 'mundane' && priorities.magic !== 'E' && priorities.magic !== null) {
      warnings.push('Персонаж без магии не получает преимуществ от приоритета в колонке Магии');
    }
    if (creation.type === 'technomancer' && num(meta.magicMin) > 0) {
      warnings.push('Метаразумные и оборотни с природной Магией не могут быть техномантами');
    }
    if (creation.type !== 'technomancer' && num(character.resonance) > Math.max(0, magicBase.resonance)) {
      warnings.push('Резонанс выше стартового значения для выбранного типа и приоритета');
    }
    if (creation.type === 'technomancer' && num(character.magic) > magicBase.magic) {
      warnings.push('У техноманта не должно быть Магии выше природной — проверьте специальные атрибуты');
    }
    if (attributeBudget !== null && attributeSpent > attributeBudget) {
      warnings.push(`Очки атрибутов превышены на ${attributeSpent - attributeBudget}`);
    }
    for (const attr of ATTRS) {
      if (num(character.attributes[attr]) > meta.attrs[attr].max) {
        warnings.push(`${ATTR_LABELS[attr]} выше природного лимита ${meta.attrs[attr].max}`);
      }
    }
    if (sapBudget !== null && sapSpent > sapBudget) {
      warnings.push(`Очки специальных атрибутов превышены на ${sapSpent - sapBudget}`);
    }
    if (sapBudget === null && priorities.metatype) {
      warnings.push('Выберите доступный приоритет метатипа, чтобы рассчитать специальные атрибуты');
    }
    if (num(character.magic) < magicBase.magic) {
      warnings.push(`Магия ниже стартового значения ${magicBase.magic}`);
    }
    if (num(character.resonance) < magicBase.resonance) {
      warnings.push(`Резонанс ниже стартового значения ${magicBase.resonance}`);
    }
    if (num(character.edge) < meta.edge.min) {
      warnings.push(`Грань ниже расового минимума ${meta.edge.min}`);
    }
    if (skillBudget && skillSpent > skillBudget.normal) {
      warnings.push(`Очки умений превышены на ${skillSpent - skillBudget.normal}`);
    }
    if (skillBudget && groupSpent > skillBudget.group) {
      warnings.push(`Очки групп умений превышены на ${groupSpent - skillBudget.group}`);
    }
    if (knowledgeSpent > knowledgeBudget) {
      warnings.push(`Очки знаний и языков превышены на ${knowledgeSpent - knowledgeBudget}`);
    }
    if (resourceBudget !== null && resourceSpent > resourceBudget) {
      warnings.push(`Стоимость снаряжения превышает стартовые ресурсы на ${fmtMoney(resourceSpent - resourceBudget)}`);
    }
    if (negativeRaw > 25) warnings.push('Недостатки дают больше 25 Кармы — по базовым правилам учитывается максимум 25');
    if (positiveCost > 25) warnings.push('Достоинства стоят больше 25 Кармы — на создание обычно можно потратить не более 25');
    if (karmaBalance < 0) warnings.push('Стартовой Кармы не хватает — уменьшите расходы или добавьте недостатки');
    if (!sum10 && duplicates.length) warnings.push(`Буквы приоритетов повторяются: ${[...new Set(duplicates)].join(', ')}`);
    if (values.length > 0 && values.length < PRIORITY_LEVELS.length) warnings.push('Назначены не все пять приоритетов');
    if (sum10 && values.length > 0 && prioritySpent > 10) {
      warnings.push(`Очки приоритетов превышены на ${prioritySpent - 10}`);
    }
    if (sum10 && values.length === PRIORITY_LEVELS.length && prioritySpent < 10) {
      warnings.push(`Осталось ${10 - prioritySpent} очков приоритетов — потратьте ровно 10`);
    }
    if (resourceBudget !== null && conversion > 10) warnings.push('В нюйены можно перевести не более 10 Кармы');
    const complete = values.length === PRIORITY_LEVELS.length && Boolean(metaInfo)
      && (sum10 ? prioritySpent === 10 : duplicates.length === 0);
    return {
      meta, creation, priorities, derived, metaInfo, metaPriority, method, sum10, prioritySpent, priorityBudget,
      attributeBudget, attributeSpent, skillBudget, skillSpent, groupSpent, knowledgeBudget, knowledgeSpent,
      magicBudget, magicBase, edgeSpent, magicSpent, resonanceSpent, sapBudget, sapSpent,
      conversion, resourceBudget, resourceSpent, negativeRaw, negativeUsable, positiveCost,
      metatypeKarmaCost, karmaStart, karmaBalance, warnings, complete,
      assignedCount: values.length,
    };
  }

  function karmaLadderCost(start, end, multiplier) {
    const from = Math.max(0, int(start, 0));
    const to = Math.max(from, int(end, from));
    let total = 0;
    for (let rating = from + 1; rating <= to; rating += 1) total += rating * multiplier;
    return total;
  }

  function computePointBuyPlan(character = state.character) {
    const creation = getCreation(character);
    const meta = currentMetatype(character);
    const d = getDerived(character);
    const ch = character;
    const type = creation.type;
    const hasMetaCost = Object.prototype.hasOwnProperty.call(POINT_BUY_METATYPE_COST, meta.id);
    const metatypeCost = hasMetaCost ? POINT_BUY_METATYPE_COST[meta.id] : 0;

    const attrDetails = ATTRS.map(key => {
      const limit = meta.attrs[key] || { min: 1, max: 30 };
      const value = num(ch.attributes[key], limit.min);
      return {
        key, label: ATTR_LABELS[key], value, min: num(limit.min, 1), max: num(limit.max, 30),
        cost: karmaLadderCost(limit.min, value, 5), below: value < num(limit.min, 1), over: value > num(limit.max, 30),
      };
    });
    const attrCost = attrDetails.reduce((sum, item) => sum + item.cost, 0);
    const edgeMin = num(meta.edge?.min, 1);
    const edgeCost = karmaLadderCost(edgeMin, ch.edge, 5);
    const magicBase = ['magician', 'mystic', 'aspect', 'adept'].includes(type) ? 1 : 0;
    const resonanceBase = type === 'technomancer' ? 1 : 0;
    const magicCost = karmaLadderCost(magicBase, ch.magic, 5);
    const resonanceCost = karmaLadderCost(resonanceBase, ch.resonance, 5);
    const magicQualityCost = Object.prototype.hasOwnProperty.call(POINT_BUY_MAGIC_COST, type) ? POINT_BUY_MAGIC_COST[type] : 0;

    let activeSkillCost = 0;
    for (const skill of ch.skills.filter(skill => !isKnowledgeSkill(skill))) {
      const personal = num(skill.rating, 0);
      const groupRating = skillGroupRatingFor(skill, ch);
      if (personal > groupRating) activeSkillCost += karmaLadderCost(groupRating, personal, 2);
    }
    const groupCost = (ch.skillGroups || []).reduce((sum, group) => sum + karmaLadderCost(0, group.rating, 5), 0);
    const specializationCount = ch.skills.filter(skill => String(skill.spec || '').trim()).length
      + (ch.knowledge || []).filter(entry => String(entry.spec || '').trim()).length;
    const specializationCost = specializationCount * 7;

    const positiveCost = d.positiveKarma;
    const negativeRaw = d.negativeKarma;
    const negativeUsable = Math.min(negativeRaw, 25);
    const qualityCost = positiveCost - negativeUsable;
    const spellCost = (ch.spells || []).length * 5;
    const powerPoints = d.powerPoints;
    const powerCost = type === 'mystic' ? roundTo(powerPoints * 5, 2) : 0;
    const nuyenSpent = d.nuyenSpent;
    const gearKarma = Math.min(POINT_BUY_MAX_NUYEN_KARMA, Math.ceil(nuyenSpent / POINT_BUY_NUYEN_PER_KARMA));
    const contactTotal = (ch.contacts || []).reduce((sum, contact) => sum + num(contact.connection, 1) + num(contact.loyalty, 1), 0);
    const contactFree = Math.max(0, num(d.attrs.charisma)) * 3;
    const contactKarma = Math.max(0, contactTotal - contactFree);
    const knowledgeBudget = Math.max(0, (d.attrs.logic + d.attrs.intuition) * 2);
    const knowledgeSpent = ch.skills.reduce((sum, skill) => sum + (isKnowledgeSkill(skill) ? num(skill.rating) : 0), 0)
      + (ch.knowledge || []).reduce((sum, entry) => sum + num(entry.rating), 0);

    const lines = [
      { key: 'metatype', label: 'Метатип', detail: meta.name, cost: metatypeCost, action: 'creation', actionLabel: 'К метатипу', jump: 'metatype' },
      { key: 'attributes', label: 'Атрибуты', detail: 'Повышения сверх минимума метатипа', cost: attrCost, action: 'character', actionLabel: 'К атрибутам', jump: 'attributes' },
      { key: 'edge', label: 'Грань', detail: `Минимум ${fmt(edgeMin)} → ${fmt(ch.edge)}`, cost: edgeCost, action: 'character', actionLabel: 'Грань и Магия', jump: 'special' },
      { key: 'magic', label: 'Магия', detail: magicBase ? `Старт ${magicBase} → ${fmt(ch.magic)}` : 'Путь не даёт Магию', cost: magicCost, action: 'character', actionLabel: 'К Магии', jump: 'special' },
      { key: 'resonance', label: 'Резонанс', detail: resonanceBase ? `Старт ${resonanceBase} → ${fmt(ch.resonance)}` : 'Доступен только техноманту', cost: resonanceCost, action: 'character', actionLabel: 'К Резонансу', jump: 'special' },
      { key: 'skills', label: 'Умения и группы', detail: `Личные ${fmt(activeSkillCost)} + группы ${fmt(groupCost)}`, cost: activeSkillCost + groupCost, action: 'skills', actionLabel: 'К умениям' },
      { key: 'specializations', label: 'Специализации', detail: `${specializationCount} × 7 Кармы`, cost: specializationCost, action: 'skills', actionLabel: 'К умениям' },
      { key: 'qualities', label: 'Качества', detail: `Достоинства ${fmt(positiveCost)} − недостатки ${fmt(negativeUsable)}`, cost: qualityCost, action: 'qualities', actionLabel: 'К качествам' },
      { key: 'magicQuality', label: `Путь: ${creationTypeLabel(type)}`, detail: 'Качество магического пути', cost: magicQualityCost, action: 'creation', actionLabel: 'Сменить путь' },
      { key: 'spells', label: 'Заклинания', detail: `${(ch.spells || []).length} × 5 Кармы`, cost: spellCost, action: 'magic', actionLabel: 'К магии' },
      { key: 'powers', label: 'Силы адепта', detail: type === 'mystic' ? `${fmtAuto(powerPoints, 2)} ОС × 5 Кармы` : type === 'adept' ? `${fmtAuto(powerPoints, 2)} ОС в пределах Магии` : 'Нет пути адепта', cost: powerCost, action: 'magic', actionLabel: 'К магии' },
      { key: 'gear', label: 'Снаряжение', detail: `${fmtMoney(nuyenSpent)} → ${fmt(gearKarma)} Кармы`, cost: gearKarma, action: 'gear', actionLabel: 'К снаряжению' },
      { key: 'contacts', label: 'Контакты', detail: `${contactTotal} из ${contactFree} бесплатных`, cost: contactKarma, action: 'notes', actionLabel: 'К контактам' },
    ];
    const total = lines.reduce((sum, line) => sum + line.cost, 0);
    const remaining = POINT_BUY_TOTAL - total;
    const warnings = [];
    if (!hasMetaCost) warnings.push(`Для метатипа «${meta.name}» не задана цена Покупки за Очки`);
    if (negativeRaw > 25) warnings.push('Недостатки дают больше 25 Кармы — по базовым правилам учитывается максимум 25');
    if (positiveCost > 25) warnings.push('Достоинства стоят больше 25 Кармы — на создание обычно можно потратить не более 25');
    const belowAttrs = attrDetails.filter(item => item.below).map(item => item.label);
    const overAttrs = attrDetails.filter(item => item.over).map(item => item.label);
    if (belowAttrs.length) warnings.push(`Ниже минимума метатипа: ${belowAttrs.join(', ')}`);
    if (overAttrs.length) warnings.push(`Выше природного максимума: ${overAttrs.join(', ')}`);
    const maxedAttrs = attrDetails.filter(item => item.value >= item.max).map(item => item.label);
    if (maxedAttrs.length > 1) warnings.push(`На естественном максимуме больше одного физического/ментального атрибута: ${maxedAttrs.join(', ')}`);
    if (type !== 'mundane' && num(ch.magic) < magicBase) warnings.push(`Магия ниже стартового значения ${magicBase} для пути «${creationTypeLabel(type)}»`);
    if (type === 'technomancer' && num(ch.resonance) < resonanceBase) warnings.push('Резонанс ниже стартового значения 1 для техноманта');
    if ((type === 'adept' || type === 'mystic') && powerPoints > num(d.effectiveMagic)) warnings.push(`Очки силы (${fmtAuto(powerPoints, 2)}) превышают Магию (${fmt(d.effectiveMagic)})`);
    if (nuyenSpent > POINT_BUY_MAX_NUYEN_KARMA * POINT_BUY_NUYEN_PER_KARMA) warnings.push(`Снаряжение дороже ${fmtMoney(POINT_BUY_MAX_NUYEN_KARMA * POINT_BUY_NUYEN_PER_KARMA)} — максимум ${POINT_BUY_MAX_NUYEN_KARMA} Кармы на нюйены`);
    for (const contact of (ch.contacts || [])) {
      const oneContact = num(contact.connection, 1) + num(contact.loyalty, 1);
      if (oneContact > 7) warnings.push(`Контакт «${contact.name || 'без имени'}» стоит ${oneContact} Кармы — максимум 7 за контакт`);
    }
    if (remaining < 0) warnings.push(`Бюджет покупки превышен на ${fmt(-remaining)} Кармы`);
    return {
      method: 'pointbuy', creation, meta, derived: d, lines, total, spent: total, remaining, budget: POINT_BUY_TOTAL, warnings, complete: remaining >= 0,
      attributeDetails: attrDetails, attrCost, edgeCost, magicCost, resonanceCost, activeSkillCost, groupCost,
      specializationCount, specializationCost, positiveCost, negativeRaw, negativeUsable, qualityCost,
      magicQualityCost, spellCost, powerCost, gearKarma, nuyenSpent, contactTotal, contactFree, contactKarma,
      knowledgeBudget, knowledgeSpent, metatypeCost, magicBase, resonanceBase, powerPoints,
    };
  }

  function emptyLifeEffects() {
    return { attrs: {}, skills: {}, groups: {}, specs: {}, knowledge: [], languages: [], qualities: [] };
  }

  function mergeLifeEffects(...parts) {
    const result = emptyLifeEffects();
    for (const part of parts) {
      if (!part) continue;
      for (const [key, value] of Object.entries(part.attrs || {})) result.attrs[key] = (result.attrs[key] || 0) + num(value);
      for (const [key, value] of Object.entries(part.skills || {})) result.skills[key] = (result.skills[key] || 0) + num(value);
      for (const [key, value] of Object.entries(part.groups || {})) result.groups[key] = (result.groups[key] || 0) + num(value);
      for (const [key, value] of Object.entries(part.specs || {})) result.specs[key] = value;
      for (const entry of part.knowledge || []) result.knowledge.push({ ...entry });
      for (const entry of part.languages || []) result.languages.push({ ...entry });
      for (const entry of part.qualities || []) result.qualities.push({ ...entry });
    }
    return result;
  }

  function lifeNationalityOptions() {
    return LIFE_DATA.nationalities.flatMap(country => country.regions.map(region => ({
      id: `nat-${country.id}-${region.id}`,
      stage: 'nationality', group: country.name, groupFull: country.fullName || country.name,
      title: region.name, cost: 15,
      fixed: mergeLifeEffects(country.common, region.fixed),
      choices: [...(country.choices || []), ...(region.choices || [])],
      source: 'Run Faster, Национальности и регионы',
    })));
  }

  function lifeStageOptions(stage) {
    if (stage === 'nationality') return lifeNationalityOptions();
    const stageDef = LIFE_DATA.stages.find(item => item.id === stage);
    const list = Array.isArray(LIFE_DATA[stage]) ? LIFE_DATA[stage] : [];
    return list.map(item => ({ ...item, stage, cost: num(item.cost, num(stageDef?.cost, 0)) }));
  }

  function lifeAllOptions() {
    return (LIFE_DATA.stages || []).flatMap(stage => lifeStageOptions(stage.id));
  }

  function lifeOptionById(id) {
    if (!id) return null;
    return lifeAllOptions().find(option => option.id === id) || null;
  }

  function ensureLifeChoices(life, option) {
    if (!life.choices || typeof life.choices !== 'object') life.choices = {};
    const previous = life.choices[option.id] && typeof life.choices[option.id] === 'object' ? life.choices[option.id] : {};
    const next = {};
    for (const choice of option.choices || []) {
      const value = previous[choice.id];
      if (['knowledgePool', 'skillPool'].includes(choice.type)) {
        next[choice.id] = value && typeof value === 'object' && !Array.isArray(value) ? { ...value } : {};
      } else {
        next[choice.id] = typeof value === 'string' ? value : '';
      }
    }
    life.choices[option.id] = next;
    return next;
  }

  function lifeStageSelectedIds(life, stage) {
    const stateKey = stage.multiple ? (stage.stateKey || `${stage.id}s`) : stage.id;
    if (stage.multiple) return Array.isArray(life[stateKey]) ? life[stateKey] : [];
    return life[stateKey] ? [life[stateKey]] : [];
  }

  function lifePoolValues(choice, value) {
    const raw = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    const out = {};
    if (choice.type === 'knowledgePool') {
      for (const item of choice.items || []) {
        const amount = int(raw[item], 0);
        if (amount > 0) out[item] = amount;
      }
    } else if (choice.type === 'skillPool') {
      for (const [name, points] of Object.entries(raw)) {
        const amount = int(points, 0);
        if (name.trim() && amount > 0) out[name] = amount;
      }
    }
    return out;
  }

  function lifeChoiceIssue(choice, value) {
    if (choice.type === 'knowledgePool' || choice.type === 'skillPool') {
      const distributed = lifePoolValues(choice, value);
      const total = Object.values(distributed).reduce((sum, amount) => sum + amount, 0);
      if (!total) return `распределите ${choice.total} очков`;
      if (total !== num(choice.total, 0)) return `распределите ровно ${choice.total} очков (сейчас ${total})`;
      if (choice.type === 'knowledgePool') {
        const filled = Object.entries(distributed).filter(([, amount]) => amount > 0);
        if (choice.requireAll && filled.length < (choice.items || []).length) return 'распределите ранги по всем предметам';
        if (num(choice.requireCount, 0) && filled.length < num(choice.requireCount)) return `распределите ранги как минимум по ${choice.requireCount} предметам`;
        for (const [item, amount] of Object.entries(distributed)) {
          if (num(choice.max, 0) && amount > num(choice.max)) return `«${item}»: не более ${choice.max} рангов`;
          if (num(choice.min, 0) && amount > 0 && amount < num(choice.min)) return `«${item}»: минимум ${choice.min} ранга`;
        }
      } else {
        for (const [name, amount] of Object.entries(distributed)) {
          if (num(choice.max, 0) && amount > num(choice.max)) return `«${name}»: не более ${choice.max} рангов`;
        }
      }
      return '';
    }
    if (value === undefined || value === null || typeof value === 'object') return 'выберите значение';
    return String(value).trim() ? '' : 'выберите значение';
  }

  function lifeSelectedModules(life) {
    const selected = [];
    for (const stage of LIFE_DATA.stages || []) {
      for (const id of lifeStageSelectedIds(life, stage)) {
        const option = lifeOptionById(id);
        if (option) selected.push(option);
      }
    }
    return selected;
  }

  function computeLifeGrant(life) {
    const grant = emptyLifeEffects();
    const selected = lifeSelectedModules(life);
    for (const option of selected) {
      const add = mergeLifeEffects(option.fixed);
      for (const [key, value] of Object.entries(add.attrs)) grant.attrs[key] = (grant.attrs[key] || 0) + value;
      for (const [key, value] of Object.entries(add.skills)) grant.skills[key] = (grant.skills[key] || 0) + value;
      for (const [key, value] of Object.entries(add.groups)) grant.groups[key] = (grant.groups[key] || 0) + value;
      for (const [key, value] of Object.entries(add.specs || {})) grant.specs[key] = value;
      for (const entry of add.knowledge) grant.knowledge.push(entry);
      for (const entry of add.languages) grant.languages.push(entry);
      for (const entry of add.qualities) grant.qualities.push(entry);

      const values = life.choices?.[option.id] || {};
      for (const choice of option.choices || []) {
        const rawValue = values[choice.id];
        if (choice.type === 'knowledgePool') {
          for (const [item, amount] of Object.entries(lifePoolValues(choice, rawValue))) {
            grant.knowledge.push({ name: item, category: choice.category || 'Академическое', rating: amount, note: choice.label || '' });
          }
          continue;
        }
        if (choice.type === 'skillPool') {
          for (const [name, amount] of Object.entries(lifePoolValues(choice, rawValue))) {
            grant.skills[name] = (grant.skills[name] || 0) + amount;
          }
          continue;
        }
        const value = rawValue !== undefined && rawValue !== null ? String(rawValue).trim() : '';
        if (!value) continue;
        const amount = num(choice.amount, 1);
        if (choice.type === 'attr') {
          grant.attrs[value] = (grant.attrs[value] || 0) + amount;
        } else if (choice.type === 'skill') {
          grant.skills[value] = (grant.skills[value] || 0) + amount;
        } else if (choice.type === 'group') {
          grant.groups[value] = (grant.groups[value] || 0) + amount;
        } else if (choice.type === 'knowledge') {
          grant.knowledge.push({ name: value, category: choice.category || 'Прочее', rating: amount, note: choice.label || '' });
        } else if (choice.type === 'language') {
          grant.languages.push({ name: value, rating: amount, native: Boolean(choice.native), note: choice.label || '' });
        }
      }
    }
    return { ...grant, selected };
  }

  function lifeSummaryShort(option, limit = 3) {
    const effects = mergeLifeEffects(option.fixed);
    const parts = [];
    for (const [key, value] of Object.entries(effects.attrs)) parts.push(`${ATTR_LABELS[key]} +${fmt(value)}`);
    for (const [name, value] of Object.entries(effects.groups)) parts.push(`Группа «${name}» +${fmt(value)}`);
    for (const [name, value] of Object.entries(effects.skills)) parts.push(`${name} +${fmt(value)}`);
    for (const entry of effects.knowledge) parts.push(`Знание: ${entry.name} +${fmt(entry.rating)}`);
    for (const entry of effects.languages) parts.push(`${entry.native ? 'Родной язык' : 'Язык'}: ${entry.name}${entry.native ? '' : ` +${fmt(entry.rating)}`}`);
    for (const entry of effects.qualities) parts.push(`${entry.name} (${fmt(entry.karma)})`);
    for (const choice of option.choices || []) parts.push(choice.label);
    return parts.slice(0, limit).join(' · ') + (parts.length > limit ? ` · ещё ${parts.length - limit}` : '');
  }

  function lifeBaselineQualities(grant) {
    const byName = new Map();
    for (const quality of grant.qualities || []) {
      const key = norm(quality.name);
      const existing = byName.get(key);
      if (existing && num(existing.karma) >= num(quality.karma)) continue;
      byName.set(key, quality);
    }
    return [...byName.values()];
  }

  function computeLifeRemainder(character, grant, derived, meta, creation) {
    const attrDetails = ATTRS.map(key => {
      const limit = meta.attrs[key] || { min: 1, max: 30 };
      const min = num(limit.min, 1);
      const max = num(limit.max, 30);
      const baseline = clamp(min + num(grant.attrs[key], 0), min, max);
      const value = num(character.attributes[key], baseline);
      return {
        key, label: ATTR_LABELS[key], value, baseline, min, max,
        cost: karmaLadderCost(baseline, value, 5), below: value < min, over: value > max,
      };
    });
    const attrCost = attrDetails.reduce((sum, item) => sum + item.cost, 0);
    const edgeBase = num(meta.edge?.min, 1);
    const edgeCost = karmaLadderCost(edgeBase, character.edge, 5);
    const type = creation.type;
    const magicBase = ['magician', 'mystic', 'aspect', 'adept'].includes(type) ? 1 : 0;
    const resonanceBase = type === 'technomancer' ? 1 : 0;
    const magicCost = karmaLadderCost(magicBase, character.magic, 5);
    const resonanceCost = karmaLadderCost(resonanceBase, character.resonance, 5);

    const currentGroups = new Map((character.skillGroups || []).map(group => [norm(group.name), num(group.rating)]));
    const baseGroups = new Map(Object.entries(grant.groups || {}).map(([name, value]) => [norm(name), clamp(int(value, 0), 0, 7)]));
    const baseSkills = new Map(Object.entries(grant.skills || {}).map(([name, value]) => [norm(name), clamp(int(value, 0), 0, 7)]));
    let currentSkillCost = (character.skillGroups || []).reduce((sum, group) => sum + karmaLadderCost(0, group.rating, 5), 0);
    for (const skill of (character.skills || []).filter(entry => !isKnowledgeSkill(entry))) {
      const personal = num(skill.rating, 0);
      const groupRating = skillGroupRatingFor(skill, character);
      if (personal > groupRating) currentSkillCost += karmaLadderCost(groupRating, personal, 2);
    }
    let baseSkillCost = 0;
    for (const [name, rating] of baseGroups) {
      if (DATA.skillGroups.some(group => norm(group.name) === name)) baseSkillCost += karmaLadderCost(0, rating, 5);
    }
    const baseSkillNames = new Set(baseSkills.keys());
    for (const group of DATA.skillGroups || []) {
      if ((baseGroups.get(norm(group.name)) || 0) <= 0) continue;
      for (const member of group.skills || []) baseSkillNames.add(norm(member));
    }
    for (const name of baseSkillNames) {
      const group = (DATA.skillGroups || []).find(item => (item.skills || []).some(member => norm(member) === name));
      const groupRating = group ? (baseGroups.get(norm(group.name)) || 0) : 0;
      const personal = baseSkills.get(name) || 0;
      if (personal > groupRating) baseSkillCost += karmaLadderCost(groupRating, personal, 2);
    }
    const activeSkillCost = Math.max(0, currentSkillCost - baseSkillCost);

    const baseSpecCount = Object.values(grant.specs || {}).filter(spec => String(spec || '').trim()).length;
    const currentSpecCount = (character.skills || []).filter(skill => !isKnowledgeSkill(skill) && String(skill.spec || '').trim()).length
      + (character.knowledge || []).filter(entry => {
        const spec = String(entry.spec || '').trim();
        return spec && norm(spec) !== 'родной язык';
      }).length;
    const specializationCount = Math.max(0, currentSpecCount - baseSpecCount);
    const specializationCost = specializationCount * 7;

    const baselineQualities = lifeBaselineQualities(grant);
    const baseQualityNames = new Set(baselineQualities.map(quality => norm(quality.name)));
    let moduleNegativePresent = 0;
    let buyoffCost = 0;
    for (const baseQuality of baselineQualities) {
      if (baseQuality.polarity !== 'negative') continue;
      const present = (character.qualities || []).some(quality => norm(quality.name) === norm(baseQuality.name));
      if (present) moduleNegativePresent += num(baseQuality.karma);
      else buyoffCost += num(baseQuality.karma);
    }
    let newPositiveCost = 0;
    let newNegativeRaw = 0;
    for (const quality of character.qualities || []) {
      if (baseQualityNames.has(norm(quality.name))) continue;
      if (quality.polarity === 'positive') newPositiveCost += qualityValue(quality);
      else newNegativeRaw += qualityValue(quality);
    }
    const newNegativeUsable = Math.min(newNegativeRaw, Math.max(0, 25 - moduleNegativePresent));
    const qualityCost = buyoffCost + newPositiveCost - newNegativeUsable;
    const negativeTotal = moduleNegativePresent + newNegativeRaw;

    const spellCost = (character.spells || []).length * 5;
    const powerPoints = derived.powerPoints;
    const powerCost = type === 'mystic' ? roundTo(powerPoints * 5, 2) : 0;
    const nuyenSpent = derived.nuyenSpent;
    const gearKarma = Math.min(LIFE_MAX_NUYEN_KARMA, Math.ceil(nuyenSpent / LIFE_NUYEN_PER_KARMA));
    const contactTotal = (character.contacts || []).reduce((sum, contact) => sum + num(contact.connection, 1) + num(contact.loyalty, 1), 0);
    const contactFree = Math.max(0, num(derived.attrs.charisma)) * 3;
    const contactKarma = Math.max(0, contactTotal - contactFree);

    const lines = [
      { key: 'attributes', label: 'Атрибуты', detail: 'Повышения сверх модульной базы', cost: attrCost, action: 'character', actionLabel: 'К атрибутам', jump: 'attributes' },
      { key: 'edge', label: 'Грань', detail: `Минимум ${fmt(edgeBase)} → ${fmt(character.edge)}`, cost: edgeCost, action: 'character', actionLabel: 'Грань и Магия', jump: 'special' },
      { key: 'magic', label: 'Магия', detail: magicBase ? `Старт ${magicBase} → ${fmt(character.magic)}` : 'Путь не даёт Магию', cost: magicCost, action: 'character', actionLabel: 'К Магии', jump: 'special' },
      { key: 'resonance', label: 'Резонанс', detail: resonanceBase ? `Старт ${resonanceBase} → ${fmt(character.resonance)}` : 'Доступен только техноманту', cost: resonanceCost, action: 'character', actionLabel: 'К Резонансу', jump: 'special' },
      { key: 'skills', label: 'Умения и группы', detail: 'Повышения сверх модульных рангов', cost: activeSkillCost, action: 'skills', actionLabel: 'К умениям' },
      { key: 'specializations', label: 'Специализации', detail: `${specializationCount} × 7 Кармы сверх модульных`, cost: specializationCost, action: 'skills', actionLabel: 'К умениям' },
      { key: 'qualities', label: 'Качества', detail: `Новые достоинства ${fmt(newPositiveCost)} + выкуп ${fmt(buyoffCost)} − новые недостатки ${fmt(newNegativeUsable)}`, cost: qualityCost, action: 'qualities', actionLabel: 'К качествам' },
      { key: 'spells', label: 'Заклинания', detail: `${(character.spells || []).length} × 5 Кармы`, cost: spellCost, action: 'magic', actionLabel: 'К магии' },
      { key: 'powers', label: 'Силы адепта', detail: type === 'mystic' ? `${fmtAuto(powerPoints, 2)} ОС × 5 Кармы` : type === 'adept' ? `${fmtAuto(powerPoints, 2)} ОС в пределах Магии` : 'Нет пути адепта', cost: powerCost, action: 'magic', actionLabel: 'К магии' },
      { key: 'gear', label: 'Снаряжение', detail: `${fmtMoney(nuyenSpent)} → ${fmt(gearKarma)} Кармы`, cost: gearKarma, action: 'gear', actionLabel: 'К снаряжению' },
      { key: 'contacts', label: 'Контакты', detail: `${contactTotal} из ${contactFree} бесплатных`, cost: contactKarma, action: 'notes', actionLabel: 'К контактам' },
    ];
    const total = lines.reduce((sum, line) => sum + line.cost, 0);
    return {
      lines, total, attrDetails, attrCost, edgeCost, magicCost, resonanceCost, activeSkillCost,
      specializationCount, specializationCost, positiveCost: newPositiveCost, negativeRaw: newNegativeRaw,
      negativeUsable: newNegativeUsable, negativeTotal, moduleNegativePresent, buyoffCost, qualityCost,
      spellCost, powerCost, powerPoints, gearKarma, nuyenSpent, contactTotal, contactFree, contactKarma,
      magicBase, resonanceBase, metatypeCost: 0,
    };
  }

  function computeLifePlan(character = state.character) {
    const creation = getCreation(character);
    const meta = currentMetatype(character);
    const d = getDerived(character);
    const life = creation.life || blankLifeState();
    const selectedOptions = lifeSelectedModules(life);
    const grant = computeLifeGrant(life);
    const metatypeCost = Object.prototype.hasOwnProperty.call(POINT_BUY_METATYPE_COST, meta.id) ? POINT_BUY_METATYPE_COST[meta.id] : 0;
    const magicQualityCost = Object.prototype.hasOwnProperty.call(POINT_BUY_MAGIC_COST, creation.type) ? POINT_BUY_MAGIC_COST[creation.type] : 0;
    const moduleCost = selectedOptions.reduce((sum, option) => sum + num(option.cost), 0);
    const moduleSpent = metatypeCost + magicQualityCost + moduleCost;
    const remainder = computeLifeRemainder(character, grant, d, meta, creation);
    const spent = moduleSpent + remainder.total;
    const remaining = LIFE_BUDGET - spent;
    const warnings = [];
    for (const stage of LIFE_DATA.stages || []) {
      if (stage.required && lifeStageSelectedIds(life, stage).length === 0) warnings.push(`Шаг «${stage.label}»: выберите модуль`);
    }
    const prerequisiteWarnings = [];
    const magicPathFor = { 'magic-magician': 'magician', 'magic-adept': 'adept', 'magic-aspect': 'aspect', 'magic-mystic': 'mystic' };
    for (const option of selectedOptions) {
      const requiredPath = magicPathFor[option.id];
      if (requiredPath && creation.type !== requiredPath) {
        prerequisiteWarnings.push(`«${option.title}» требует купить качество пути «${creationTypeLabel(requiredPath)}»`);
      }
    }
    const mercenary = selectedOptions.some(option => option.parentId === 'service-tour-of-duty-mercenary');
    const mercenaryUnlocked = selectedOptions.some(option => !option.parentId?.includes('mercenary') && (
      option.parentId === 'career-corporate'
      || option.parentId === 'career-shadow-work-shadowrunner'
      || String(option.parentId || '').startsWith('service-')
    ));
    if (mercenary && !mercenaryUnlocked) {
      prerequisiteWarnings.push('Служба (Наёмник) доступна только после другой службы, Корпоративного работника или Теневой работы');
    }
    const medicalCorps = selectedOptions.some(option => option.title === 'Медицинский корпус');
    const medicalEducation = selectedOptions.some(option => option.stage === 'education' && ['Медицина', 'Медсестра'].includes(option.title));
    if (medicalCorps && !medicalEducation) {
      prerequisiteWarnings.push('Для Медицинского корпуса нужно дальнейшее образование «Медицина» или «Медсестра»');
    }
    warnings.push(...prerequisiteWarnings);
    const choiceIssues = [];
    for (const option of selectedOptions) {
      const values = life.choices?.[option.id] || {};
      for (const choice of option.choices || []) {
        const issue = lifeChoiceIssue(choice, values[choice.id]);
        if (issue) choiceIssues.push(`${option.title}: заполните выборы — ${choice.label}: ${issue}`);
      }
    }
    warnings.push(...choiceIssues);
    if (remaining < 0) warnings.push(`Бюджет Модулей Жизни превышен на ${fmt(-remaining)} Кармы`);
    if (remainder.newNegativeRaw > 0 && remainder.newNegativeRaw > remainder.newNegativeUsable) {
      warnings.push(`Новые недостатки дают ${fmt(remainder.newNegativeRaw)} Кармы, но с учётом модульных недостатков засчитано ${fmt(remainder.newNegativeUsable)} (лимит 25)`);
    }
    const belowAttrs = remainder.attrDetails.filter(item => item.below).map(item => item.label);
    const overAttrs = remainder.attrDetails.filter(item => item.over).map(item => item.label);
    if (belowAttrs.length) warnings.push(`Ниже минимума метатипа: ${belowAttrs.join(', ')}`);
    if (overAttrs.length) warnings.push(`Выше природного максимума: ${overAttrs.join(', ')}`);
    if (remainder.activeSkillCost > 0) {
      const tooHigh = character.skills.filter(skill => !isKnowledgeSkill(skill) && num(skill.rating) > 7);
      if (tooHigh.length) warnings.push(`Активные умения выше 7: ${tooHigh.map(skill => skill.name).join(', ')}`);
    }
    if (creation.type !== 'mundane' && num(character.magic) < remainder.magicBase) warnings.push(`Магия ниже стартового значения ${remainder.magicBase}`);
    if (creation.type === 'technomancer' && num(character.resonance) < remainder.resonanceBase) warnings.push('Резонанс ниже стартового значения 1 для техноманта');
    if ((creation.type === 'adept' || creation.type === 'mystic') && remainder.powerPoints > num(d.effectiveMagic)) {
      warnings.push(`Очки силы (${fmtAuto(remainder.powerPoints, 2)}) превышают Магию (${fmt(d.effectiveMagic)})`);
    }
    if (remainder.gearKarma >= LIFE_MAX_NUYEN_KARMA && remainder.nuyenSpent > LIFE_MAX_NUYEN_KARMA * LIFE_NUYEN_PER_KARMA) {
      warnings.push(`Снаряжение дороже ${fmtMoney(LIFE_MAX_NUYEN_KARMA * LIFE_NUYEN_PER_KARMA)} — максимум ${LIFE_MAX_NUYEN_KARMA} Кармы на нюйены`);
    }
    for (const contact of character.contacts || []) {
      const oneContact = num(contact.connection, 1) + num(contact.loyalty, 1);
      if (oneContact > 7) warnings.push(`Контакт «${contact.name || 'без имени'}» стоит ${oneContact} Кармы — максимум 7 за контакт`);
    }
    let age = 0;
    for (const stage of LIFE_DATA.stages || []) {
      if (stage.age && lifeStageSelectedIds(life, stage).length) age = Math.max(age, num(stage.age, 0));
    }
    for (const option of selectedOptions) age += num(option.years, 0);
    const knowledgeBudget = Math.max(0, (d.attrs.logic + d.attrs.intuition) * 2);
    const knowledgeSpent = character.skills.reduce((sum, skill) => sum + (isKnowledgeSkill(skill) ? num(skill.rating) : 0), 0)
      + (character.knowledge || []).filter(entry => !entry.lifeSource).reduce((sum, entry) => sum + num(entry.rating), 0);
    const complete = (LIFE_DATA.stages || []).filter(stage => stage.required).every(stage => lifeStageSelectedIds(life, stage).length > 0)
      && choiceIssues.length === 0 && prerequisiteWarnings.length === 0 && remaining >= 0;
    return {
      method: 'life', creation, meta, derived: d, life, selectedOptions, grant,
      budget: LIFE_BUDGET, spent, remaining, moduleSpent, moduleCost, metatypeCost, magicQualityCost,
      remainder, lines: remainder.lines, extraSpent: remainder.total,
      warnings, complete, age, knowledgeBudget, knowledgeSpent,
    };
  }

  function applyLifeModulesToSheet(character = state.character) {
    const creation = getCreation(character);
    const life = creation.life || blankLifeState();
    const meta = currentMetatype(character);
    const grant = computeLifeGrant(life);
    for (const attr of ATTRS) {
      const limit = meta.attrs[attr];
      character.attributes[attr] = Math.min(limit.max, limit.min + num(grant.attrs[attr], 0));
    }
    character.edge = Math.min(meta.edge.max, meta.edge.min + num(grant.edge, 0));

    const groups = [];
    for (const [name, value] of Object.entries(grant.groups)) {
      const catalog = DATA.skillGroups.find(item => norm(item.name) === norm(name));
      if (!catalog) continue;
      const entry = makeEntry(catalog, { rating: clamp(int(value, 0), 0, 7) });
      if (entry) {
        entry.note = 'Получено из Модулей Жизни';
        entry.lifeSource = true;
        groups.push(entry);
      }
    }

    const skillDraft = new Map();
    for (const [name, value] of Object.entries(grant.skills)) {
      const catalog = DATA.skills.find(item => norm(item.name) === norm(name));
      if (!catalog) continue;
      const key = norm(catalog.name);
      const existing = skillDraft.get(key);
      skillDraft.set(key, {
        catalog, rating: Math.min(7, (existing?.rating || 0) + num(value)), spec: existing?.spec || '',
      });
    }
    for (const [name, spec] of Object.entries(grant.specs || {})) {
      const catalog = DATA.skills.find(item => norm(item.name) === norm(name));
      if (!catalog) continue;
      const key = norm(catalog.name);
      const existing = skillDraft.get(key) || { catalog, rating: 0, spec: '' };
      existing.spec = spec;
      skillDraft.set(key, existing);
    }
    for (const group of groups) {
      const members = Array.isArray(group.skills) ? group.skills : [];
      for (const memberName of members) {
        const catalog = DATA.skills.find(item => norm(item.name) === norm(memberName));
        if (!catalog) continue;
        const key = norm(catalog.name);
        if (!skillDraft.has(key)) skillDraft.set(key, { catalog, rating: 0, spec: '' });
      }
    }
    const skills = [];
    for (const draft of skillDraft.values()) {
      const entry = makeEntry(draft.catalog, { rating: clamp(int(draft.rating, 0), 0, 7) });
      if (!entry) continue;
      if (draft.spec) entry.spec = draft.spec;
      if (draft.rating === 0 && !draft.spec) entry.note = 'Участник группы умений из Модулей Жизни';
      entry.lifeSource = true;
      skills.push(entry);
    }
    character.skills = skills;
    character.skillGroups = groups;

    const knowledgeMap = new Map();
    const addKnowledge = (name, category, rating, note = '', spec = '') => {
      const cleanName = String(name || '').trim();
      if (!cleanName) return;
      const key = `${norm(category)}|${norm(cleanName)}`;
      const existing = knowledgeMap.get(key);
      const nextRating = clamp((existing?.rating || 0) + int(rating, 0), 0, 9);
      knowledgeMap.set(key, { name: cleanName, category, rating: nextRating, note, spec, attribute: existing?.attribute
        || (category === 'Академическое' || category === 'Профессиональное' ? 'logic' : 'intuition') });
    };
    for (const entry of grant.knowledge) addKnowledge(entry.name, entry.category || 'Прочее', entry.rating, entry.note || '');
    for (const entry of grant.languages) addKnowledge(entry.name, 'Язык', entry.native ? 6 : entry.rating, entry.note || '', entry.native ? 'Родной язык' : '');
    character.knowledge = [...knowledgeMap.values()].map(entry => ({
      uid: uid('knowledge'), name: entry.name, category: entry.category, attribute: entry.attribute,
      rating: entry.rating, spec: entry.spec, note: entry.note, lifeSource: true,
    }));

    const qualityMap = new Map();
    for (const quality of grant.qualities) {
      const key = norm(quality.name);
      const existing = qualityMap.get(key);
      if (existing && num(existing.karma) >= num(quality.karma)) continue;
      qualityMap.set(key, quality);
    }
    character.qualities = [...qualityMap.values()].map(quality => {
      const catalog = DATA.qualities.find(item => norm(item.name) === norm(quality.name));
      return {
        uid: uid('quality'), catalogId: catalog?.id || '', name: quality.name, kind: 'quality', group: '',
        book: catalog?.book || 'rf', source: catalog?.source || 'Run Faster · Модули Жизни', page: catalog?.page || 0,
        polarity: quality.polarity || catalog?.polarity || 'negative',
        karma: num(quality.karma, num(catalog?.karma, 0)), karmaLabel: `${num(quality.karma, num(catalog?.karma, 0))} Кармы`,
        levels: [], costMode: 'fixed', summary: catalog?.summary || 'Получено из Модуля Жизни',
        rating: 1, ratingMax: 1, note: 'Получено из Модуля Жизни',
      };
    });
  }

  function syncAugmentForRating(entry) {
    if (entry.rating === null || entry.rating === undefined) return;
    const rating = clamp(int(entry.rating, 1), 1, num(entry.ratingMax, 6) || 6);
    entry.rating = rating;
    if (Array.isArray(entry.ratingTiers) && entry.ratingTiers.length) {
      const tier = entry.ratingTiers.find(candidate => num(candidate.rating) === rating);
      if (tier) {
        if (!entry.manualEssence && tier.essence !== undefined && tier.essence !== null) {
          entry.unitEssence = roundTo(num(tier.essence), 3);
          entry.essenceKnown = true;
        }
        if (!entry.manualCost && tier.cost !== undefined && tier.cost !== null) {
          entry.unitCost = roundTo(num(tier.cost), 0);
          entry.costKnown = true;
        }
        return;
      }
    }
    if (!entry.manualEssence && num(entry.essencePerLevel) > 0) {
      entry.unitEssence = roundTo(num(entry.essencePerLevel) * rating, 3);
      entry.essenceKnown = true;
    }
    if (!entry.manualCost && num(entry.costPerLevel) > 0) {
      entry.unitCost = roundTo(num(entry.costPerLevel) * rating, 0);
      entry.costKnown = true;
    }
  }

  // -----------------------------------------------------------------------
  // Save indicator
  // -----------------------------------------------------------------------

  let saveFailureNotified = false;

  function setSaveStatus(kind, text) {
    const pill = document.getElementById('savePill');
    const label = document.getElementById('saveText');
    if (!pill || !label) return;
    pill.classList.toggle('is-saving', kind === 'saving');
    pill.classList.toggle('is-error', kind === 'error');
    pill.setAttribute('aria-label', text);
    pill.title = text;
    label.textContent = text;
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setSaveStatus('saved', 'Сохранено');
      saveFailureNotified = false;
    } catch (error) {
      console.warn('Не удалось сохранить лист:', error);
      setSaveStatus('error', 'Не сохраняется');
      if (!saveFailureNotified) {
        saveFailureNotified = true;
        showToast('Не удалось сохранить лист — сделайте Экспорт, чтобы не потерять изменения', 'error');
      }
    }
  }

  // -----------------------------------------------------------------------
  // HTML pieces shared by several tabs
  // -----------------------------------------------------------------------

  function viewHead(eyebrow, title, lead, actions = '') {
    return `
      <div class="view-head">
        <div class="view-head-copy">
          <p class="eyebrow">${esc(eyebrow)}</p>
          <h1 class="view-title" tabindex="-1">${esc(title)}</h1>
          ${lead ? `<p class="view-lead">${esc(lead)}</p>` : ''}
        </div>
        ${actions ? `<div class="view-actions">${actions}</div>` : ''}
      </div>`;
  }

  function pickerTrigger(label, kinds, title = label) {
    const value = Array.isArray(kinds) ? kinds.join(',') : kinds;
    return `<button class="btn picker-trigger" type="button" data-action="open-picker" data-kinds="${esc(value)}" data-picker-title="${esc(title)}">${icon('plus')}<span>${esc(label)}</span>${icon('chevron')}</button>`;
  }

  function emptyState(iconName, title, text, action = '') {
    return `<div class="empty-state">${icon(iconName)}<strong>${esc(title)}</strong><p>${esc(text)}</p>${action}</div>`;
  }

  function summaryBox(label, valueHtml, extra = '', derivedKey = '') {
    const derived = derivedKey ? ` data-derived="${esc(derivedKey)}"` : '';
    return `<div class="summary-box"><span class="micro">${esc(label)}</span><strong${derived}>${valueHtml}</strong>${extra}</div>`;
  }

  function metatypeOptions(selectedId) {
    const base = DATA.metatypes.filter(meta => !meta.ancestor);
    const variants = DATA.metatypes.filter(meta => meta.ancestor);
    const baseHtml = base.map(meta => `<option value="${esc(meta.id)}"${meta.id === selectedId ? ' selected' : ''}>${esc(meta.name)}</option>`).join('');
    const variantHtml = variants.map(meta => {
      const ancestor = findMetatype(meta.ancestor);
      return `<option value="${esc(meta.id)}"${meta.id === selectedId ? ' selected' : ''}>${esc(meta.name)} — ${esc(ancestor.name)}</option>`;
    }).join('');
    return `<optgroup label="Базовые метатипы">${baseHtml}</optgroup>${variants.length ? `<optgroup label="Метаварианты · Run Faster">${variantHtml}</optgroup>` : ''}`;
  }

  function lifestyleOptions(selectedId, character = state.character) {
    const multiplier = lifestyleMetatypeMultiplier(character);
    return DATA.lifestyles.map(lifestyle => {
      const costLabel = multiplier === 1 ? lifestyle.costLabel : fmtMoney(roundTo(num(lifestyle.cost, 0) * multiplier, 0));
      return `<option value="${esc(lifestyle.id)}"${lifestyle.id === selectedId ? ' selected' : ''}>${esc(lifestyle.name)} · ${esc(costLabel)}${multiplier === 1 ? '' : ' (с метатипом)'}</option>`;
    }).join('');
  }

  function displayName(character = state.character) {
    return character.alias ? `«${character.alias}»` : (character.name || 'Новый бегущий');
  }

  function initials(character = state.character) {
    const source = (character.name || character.alias || 'НБ').trim();
    const words = source.split(/\s+/).filter(Boolean);
    if (!words.length) return 'НБ';
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return `${words[0][0] || ''}${words[1][0] || ''}`.toUpperCase();
  }

  function renderTrack(trackKey, label, current, maximum) {
    const boxes = Array.from({ length: Math.max(1, maximum) }, (_unused, index) => {
      const filled = index < current;
      return `<button class="track-box ${filled ? 'is-filled' : ''}" type="button" data-action="track" data-track="${trackKey}" data-index="${index}" aria-pressed="${filled}" aria-label="${esc(label)}: клетка ${index + 1} из ${maximum}" title="${esc(label)}: ${index + 1}"></button>`;
    }).join('');
    const penalty = trackKey === 'overflow' ? 0 : Math.floor(current / 3);
    const penaltyText = trackKey === 'overflow'
      ? 'Переполнение не даёт отдельного штрафа от ран'
      : `Штраф от этого счётчика: <strong class="${penalty ? 'value-amber' : ''}">${penalty ? `−${penalty}` : '0'}</strong>`;
    return `<div class="condition-block">
      <div class="condition-top"><span class="condition-name">${esc(label)}</span><span class="condition-value">${current} / ${maximum}</span></div>
      <div class="track ${trackKey === 'physical' ? 'physical' : trackKey === 'stun' ? 'stun' : 'overflow'}" role="group" aria-label="${esc(label)}">${boxes}</div>
      <div class="track-penalty">${penaltyText}${trackKey === 'overflow' ? '' : ' · за каждые 3 клетки'}</div>
    </div>`;
  }

  function renderEdgeTrack(maximum, used) {
    const boxes = Array.from({ length: Math.max(1, maximum) }, (_unused, index) => {
      const filled = index < used;
      return `<button class="track-box ${filled ? 'is-filled' : ''}" type="button" data-action="track" data-track="edge" data-index="${index}" aria-pressed="${filled}" aria-label="Грань: клетка ${index + 1} из ${maximum}" title="Грань: ${index + 1}"></button>`;
    }).join('');
    return `<div class="condition-block">
      <div class="condition-top"><span class="condition-name">Грань</span><span class="condition-value">${used} / ${maximum}</span></div>
      <div class="track edge" role="group" aria-label="Грань">${boxes}</div>
      <div class="track-penalty">Осталось ${Math.max(0, maximum - used)} очков Грань</div>
    </div>`;
  }

  function attributeWarnings(character, meta) {
    const warnings = [];
    for (const attr of ATTRS) {
      const value = num(character.attributes[attr]);
      const limit = meta.attrs[attr];
      if (value < limit.min) warnings.push(`${ATTR_LABELS[attr]} ниже расового минимума (${limit.min})`);
      if (value > limit.max) warnings.push(`${ATTR_LABELS[attr]} выше природного лимита ${limit.max} (нужно качество или одобрение МИ)`);
      const total = value + num(character.attrBonus[attr]);
      if (total > limit.max + AUGMENTED_ATTRIBUTE_CAP) {
        warnings.push(`${ATTR_LABELS[attr]}: итог ${total} выше предела с имплантами ${limit.max + AUGMENTED_ATTRIBUTE_CAP}`);
      }
    }
    if (num(character.magic) > 0 && num(character.resonance) > 0) warnings.push('Магия и Резонанс одновременно — проверьте, разрешено ли это вашей игрой');
    return warnings;
  }

  function warningBox(lines) {
    if (!lines.length) return '';
    return `<div class="warning-box">${icon('warning')}<div><strong>Проверьте значения:</strong> ${lines.map(esc).join('; ')}.</div></div>`;
  }

  function summaryStripFromDerived(d) {
    return `<div class="summary-strip">
      ${summaryBox('Инициатива', `${d.initiative} <small>+ ${d.initiativeDice}к6</small>`, '', 'initiative')}
      ${summaryBox('Броня', String(d.armor), '', 'armor')}
      ${summaryBox('Сущность', `${fmt(d.essence, 1)} <small>/ 6</small>`, '', 'essence')}
      ${summaryBox('Пределы', `${d.mentalLimit} / ${d.physicalLimit} / ${d.socialLimit}`, '<div class="save-note" style="margin-top:6px">ментальный / физический / социальный</div>', 'limits')}
    </div>`;
  }

  function navButtonForItem(item, countLabel, label = null) {
    const meta = NAV_GROUPS.flatMap(group => group.items).find(itemDef => itemDef.id === item);
    return `<button class="quick-nav" type="button" data-nav="${esc(item)}">
      ${icon(meta ? meta.icon : 'dot')}
      <span>${esc(label || VIEW_LABELS[item] || item)}</span>
      <strong>${esc(countLabel)}</strong>
    </button>`;
  }

  function overviewRollAttrs({ pool, label, detail = '', note = '', kind = 'pool', mode = 'pool', base = '' }) {
    const attrs = [
      'data-action="roll-pool"',
      `data-roll-kind="${esc(kind)}"`,
      `data-roll-mode="${esc(mode)}"`,
      `data-roll-pool="${esc(pool)}"`,
      `data-roll-label="${esc(label)}"`,
      `data-roll-detail="${esc(detail)}"`,
    ];
    if (note) attrs.push(`data-roll-note="${esc(note)}"`);
    if (base !== '') attrs.push(`data-roll-base="${esc(base)}"`);
    return attrs.join(' ');
  }

  function overviewRollHelpHtml() {
    return `<div class="overview-roll-help">${icon('dice')}<span><strong>Кубики по клику.</strong> Нажмите на навык, оружие, инициативу, уклонение, сопротивление урону, самоконтроль или память — кубики бросятся сразу.</span></div>`;
  }

  function rollableStatTileHtml({ label, valueHtml, noteHtml, pool, detail, kind = 'defense', mode = 'pool', base = '', extraClass = '', ariaLabel = '' }) {
    const attrs = overviewRollAttrs({ pool, label, detail, kind, mode, base });
    return `<button class="stat-tile stat-tile-roll${extraClass ? ` ${extraClass}` : ''}" type="button" ${attrs} aria-label="${esc(ariaLabel || `Бросить ${label}: ${fmt(pool)}к6`)}">
      <span class="stat-label">${esc(label)}<span class="stat-roll-mark" aria-hidden="true">${icon('dice')}</span></span>
      <span class="stat-value">${valueHtml}</span>
      <span class="stat-note">${noteHtml}</span>
    </button>`;
  }

  function quickItemSkillData(skillName, character = state.character) {
    const skill = (character.skills || []).find(row => norm(row.name) === norm(skillName));
    const catalogSkill = (DATA.skills || []).find(row => norm(row.name) === norm(skillName));
    const fallbackAttr = catalogSkill?.attribute || 'logic';
    return skill
      ? { attribute: skillAttributeValue(skill, character), rating: effectiveSkillRating(skill, character), attrLabel: attrLabelForSkill(skill) }
      : { attribute: attrTotal(fallbackAttr, character), rating: 0, attrLabel: ATTR_LABELS[fallbackAttr] || '—' };
  }

  function inventoryQuickAction(entry, derived = getDerived()) {
    if (!entry) return null;
    const name = norm(entry.name);
    const rating = Math.max(1, int(entry.rating, 1));
    const wound = Math.max(0, num(derived.woundPenalty, 0));
    const make = (detail, basePool, note) => ({
      label: entry.name,
      detail: `${detail}${wound ? ` − раны ${wound}` : ''}`,
      pool: Math.max(0, basePool - wound),
      note,
    });
    if (name === 'аптечка') {
      const firstAid = quickItemSkillData('Первая Помощь');
      return make(`${firstAid.attrLabel} ${fmt(firstAid.attribute)} + Первая Помощь ${fmt(firstAid.rating)} + аптечка ${fmt(rating)}`, firstAid.attribute + firstAid.rating + rating, 'Аптечка добавляет свой рейтинг к проверке Первой Помощи.');
    }
    if (name === 'пластырь-противоядие' || name === 'респиратор') {
      const body = attrTotal('body');
      const willpower = attrTotal('willpower');
      return make(`Тело ${fmt(body)} + Сила Воли ${fmt(willpower)} + рейтинг ${fmt(rating)}`, body + willpower + rating, 'Предмет добавляет свой рейтинг к проверке сопротивления токсинам.');
    }
    if (name === 'травмо-пластырь') {
      const body = attrTotal('body');
      return make(`Тело ${fmt(body)}`, body, 'Проверка Тела вместо Первой Помощи для стабилизации умирающего.');
    }
    if (name === 'сканер жучков') {
      const warfare = quickItemSkillData('Радиоэлектронная Война');
      return make(`${warfare.attrLabel} ${fmt(warfare.attribute)} + Радиоэлектронная Война ${fmt(warfare.rating)}`, warfare.attribute + warfare.rating, `Предел проверки — рейтинг сканера ${fmt(rating)}.`);
    }
    if (name === 'копир ключ-карт') {
      const hardware = quickItemSkillData('Железо');
      return make(`${hardware.attrLabel} ${fmt(hardware.attribute)} + Железо ${fmt(hardware.rating)}`, hardware.attribute + hardware.rating, `Порог 2; рейтинг копира ${fmt(rating)} учитывается во встречной проверке.`);
    }
    if (name === 'автоотмычка') {
      const locksmith = quickItemSkillData('Замочник');
      return make(`${locksmith.attrLabel} ${fmt(locksmith.attribute)} + Замочник ${fmt(locksmith.rating)}`, locksmith.attribute + locksmith.rating, `Рейтинг автоотмычки ${fmt(rating)} добавляется к пределу при взломе механического замка.`);
    }
    return null;
  }

  function overviewQuickItemsHtml() {
    const d = getDerived();
    const quickItems = (state.character.inventory || [])
      .map(entry => ({ entry, action: inventoryQuickAction(entry, d) }))
      .filter(item => item.action || item.entry.group === 'Медицина и химия');
    if (!quickItems.length) return '';
    quickItems.sort((left, right) => Number(Boolean(right.action)) - Number(Boolean(left.action)));
    const cards = quickItems.map(({ entry, action }) => {
      const qty = Math.max(1, num(entry.qty, 1));
      const meta = [entry.isRated ? `Рейтинг ${num(entry.rating, 1)}` : '', qty > 1 ? `×${fmt(qty)}` : ''].filter(Boolean).join(' · ');
      if (action) {
        return `<button class="overview-quick-item overview-quick-roll" type="button" ${overviewRollAttrs({ pool: action.pool, label: action.label, detail: action.detail, note: action.note, kind: 'item' })} aria-label="${esc(`Бросить «${entry.name}»: ${fmt(action.pool)}к6`)}" title="Бросить ${fmt(action.pool)}к6">
          <span class="overview-quick-main"><strong>${esc(entry.name)}</strong><small>${esc(meta || entry.group || 'Предмет')}</small></span>
          <span class="overview-quick-pool"><strong>${fmt(action.pool)}к6</strong><small>${esc(action.detail)}</small><span class="overview-roll-mark" aria-hidden="true">${icon('dice')}</span></span>
        </button>`;
      }
      return `<div class="overview-quick-item is-passive">
        <span class="overview-quick-main"><strong>${esc(entry.name)}</strong><small>${esc(meta || entry.group || 'Предмет')}</small></span>
        ${entry.summary ? `<span class="overview-quick-summary">${esc(entry.summary)}</span>` : ''}
      </div>`;
    }).join('');
    return `<section class="panel mt-16 overview-quick-panel" id="overviewQuickItems">
      <div class="panel-head">
        <div><h2>Предметы под рукой <span class="badge">${quickItems.length}</span></h2><p>Аптечки, пластыри, респиратор и другие предметы, для которых есть проверка. Нажмите на карточку с кубиком — бросок откроется сразу; количество и заряд он не списывает.</p></div>
        <button class="btn btn-sm" type="button" data-nav="gear">Снаряжение</button>
      </div>
      <div class="panel-body"><div class="overview-quick-grid">${cards}</div></div>
    </section>`;
  }

  // -----------------------------------------------------------------------
  // Overview
  // -----------------------------------------------------------------------

  function overviewLoadoutHtml() {
    const ch = state.character;
    const weaponsHtml = ch.weapons.length
      ? `<div class="overview-loadout-list">${ch.weapons.map(weapon => {
          const pool = weaponDicePool(weapon);
          const skillSpec = pool.hasSpec ? String(pool.skill?.spec || '').trim() : '';
          const detail = `${pool.attrLabel} ${fmt(pool.attr)} + ${pool.skillName} ${fmt(pool.rating)}${pool.wound ? ` − раны ${pool.wound}` : ''}`;
          const note = skillSpec ? `Специализация «${skillSpec}»: добавьте +2 к пулу, если применима.` : '';
          const rollAttrs = overviewRollAttrs({ pool: pool.pool, label: `Атака: ${weapon.name}`, detail, note, kind: 'weapon' });
          return `<button class="overview-loadout-item" type="button" ${rollAttrs} aria-label="${esc(`Бросить атаку «${weapon.name}»: ${pool.pool}к6`)}" title="Бросить атаку: ${pool.pool}к6">
          <div class="overview-loadout-main"><strong>${esc(weapon.name)}</strong><small>${esc(weapon.group || 'Оружие')}${(weapon.mods || []).length ? ` · модификаций: ${weapon.mods.length}` : ''}</small></div>
          <div class="stat-chips">${statChips(weapon.stats || [], 5)}</div>
          <div class="overview-weapon-pool"><span class="badge">${esc(pool.skillName)}</span><strong>${pool.pool}к6</strong><small>${esc(pool.attrLabel)} ${fmt(pool.attr)} + рейтинг ${fmt(pool.rating)}${pool.wound ? ` − ${pool.wound}` : ''}</small>${pool.hasSpec ? '<small>+2 со специализацией</small>' : ''}<span class="overview-roll-mark" aria-hidden="true">${icon('dice')}</span></div>
          ${weapon.note ? `<p class="overview-loadout-note">${esc(weapon.note)}</p>` : ''}
        </button>`;
        }).join('')}</div>`
      : emptyState('gear', 'Оружия нет', 'Добавьте оружие на вкладке «Снаряжение» — оно появится здесь с точностью, уроном и режимом.', '');
    const equippedArmor = ch.armor.filter(entry => entry.equipped);
    const armorHtml = equippedArmor.length
      ? `<div class="overview-loadout-list">${equippedArmor.map(armor => `<button class="overview-loadout-item" type="button" data-nav="gear">
          <div class="overview-loadout-main"><strong>${esc(armor.name)}</strong><small>${esc(armor.group || 'Броня')}${(armor.mods || []).length ? ` · модификаций: ${armor.mods.length}` : ''}</small></div>
          <div class="overview-armor-rating"><strong>${fmtAuto(armor.rating, 2)}</strong><small>броня</small></div>
        </button>`).join('')}</div>`
      : emptyState('armor', 'Броня не надета', ch.armor.length ? 'На вкладке «Снаряжение» отметьте нужную броню кнопкой «Надето».' : 'Добавьте броню на вкладке «Снаряжение» и отметьте её надетой.', '');
    return `<div class="overview-loadout-grid mt-16">
      <section class="panel"><div class="panel-head"><div><h2>Оружие <span class="badge">${ch.weapons.length}</span></h2><p>Нажмите на оружие, чтобы бросить атаку. Модификации и замена — на вкладке «Снаряжение».</p></div><button class="btn btn-sm" type="button" data-nav="gear">Снаряжение</button></div><div class="panel-body">${weaponsHtml}</div></section>
      <section class="panel"><div class="panel-head"><div><h2>Броня надета <span class="badge">${equippedArmor.length}</span></h2><p>Только отмеченные надетые вещи. Их рейтинг уже сложён в броне выше. Нажмите на броню, чтобы открыть «Снаряжение».</p></div></div><div class="panel-body">${armorHtml}</div></section>
    </div>`;
  }

  function overviewSkillsHtml(d) {
    const ch = state.character;
    if (!ch.skills.length) {
      return `<section class="panel mt-16 overview-skills-panel"><div class="panel-head"><div><h2>Навыки в игре</h2><p>Здесь появятся пулы кубиков всех навыков персонажа.</p></div></div><div class="panel-body">${emptyState('skills', 'Навыков нет', 'Добавьте навыки на вкладке «Навыки» — пулы сразу появятся на обзоре.', '')}</div></section>`;
    }
    const rows = ch.skills.map(skill => {
      const groupRating = skillGroupRatingFor(skill);
      const effective = Math.max(num(skill.rating), groupRating);
      const attributeValue = skillAttributeValue(skill);
      const pool = Math.max(0, attributeValue + effective - d.woundPenalty);
      const hasSpec = Boolean((skill.spec || '').trim());
      const attr = attrLabelForSkill(skill);
      const detail = `${attr} ${fmt(attributeValue)} + рейтинг ${fmt(effective)}${d.woundPenalty ? ` − раны ${d.woundPenalty}` : ''}`;
      const note = hasSpec ? `Специализация «${skill.spec}»: добавьте +2 к пулу, если проверка подходит.` : '';
      return { skill, pool, hasSpec, attr, detail, note };
    }).sort((left, right) => right.pool - left.pool || String(left.skill.name).localeCompare(String(right.skill.name), 'ru'));
    return `<section class="panel mt-16 overview-skills-panel">
      <div class="panel-head">
        <div><h2>Навыки в игре <span class="badge">${rows.length}</span></h2><p>Нажмите на навык, чтобы бросить пул: атрибут + рейтинг${d.woundPenalty ? ` − ${d.woundPenalty} за раны` : ''}. Специализация показана отдельным «+2».</p></div>
        <button class="btn btn-sm" type="button" data-nav="skills">Все навыки</button>
      </div>
      <div class="panel-body">
        <div class="overview-skill-grid">
          ${rows.map(row => `<button class="overview-skill-row" type="button" ${overviewRollAttrs({ pool: row.pool, label: row.skill.name, detail: row.detail, note: row.note, kind: 'skill' })} aria-label="${esc(`Бросить навык «${row.skill.name}»: ${row.pool}к6`)}" title="Бросить ${row.pool}к6">
            <span class="overview-skill-name"><strong>${esc(row.skill.name)}</strong><small>${esc(row.attr)}${row.skill.spec ? ` · ${esc(row.skill.spec)}` : ''}</small></span>
            <span class="overview-skill-pool"><strong>${row.pool}</strong><small>к6</small>${row.hasSpec ? `<span class="overview-spec-bonus">+2</span>` : ''}<span class="overview-roll-mark" aria-hidden="true">${icon('dice')}</span></span>
          </button>`).join('')}
        </div>
      </div>
    </section>`;
  }

  function renderOverview() {
    const ch = state.character;
    const meta = currentMetatype();
    const lifestyle = currentLifestyle();
    const d = getDerived();
    const karmaSummary = karmaLedgerSummary(ch);
    const warnings = attributeWarnings(ch, meta);
    if (d.usedEssence > 6) warnings.push('Сумма Сущности аугментаций превышает 6');
    if (d.essence < 0) warnings.push('Сущность ушла ниже нуля');
    const activeExample = currentCreationExample();
    const demoBanner = state.isDemo ? (activeExample ? `
      <div class="demo-banner">
        <div><strong>Пример: ${esc(activeExample.title)}.</strong> Разбор «как и почему» — на вкладке «Создание»; бюджеты и выборы видны там же.</div>
        <div class="demo-banner-actions">
          <button class="btn btn-sm" type="button" data-nav="creation">К разбору</button>
          <button class="btn btn-sm" type="button" data-action="demo-dismiss">Оставить как свой</button>
          <button class="btn btn-sm btn-primary" type="button" data-action="new-character">Новый лист</button>
        </div>
      </div>` : `
      <div class="demo-banner">
        <div><strong>Это пример персонажа.</strong> Осмотритесь, меняйте значения или начните свой лист — всё сохраняется в браузере.</div>
        <div class="demo-banner-actions">
          <button class="btn btn-sm" type="button" data-action="demo-dismiss">Оставить как свой</button>
          <button class="btn btn-sm btn-primary" type="button" data-action="new-character">Новый лист</button>
        </div>
      </div>`) : '';
    const name = ch.name || 'Безымянный бегущий';
    const concept = ch.concept || 'Пока без концепции. Самое время придумать, кем этот бегущий выходит в тени.';
    const magicLabel = num(d.effectiveMagic) > 0 ? `Магия ${fmt(d.effectiveMagic)}` : '';
    const resonanceLabel = num(d.effectiveResonance) > 0 ? `Резонанс ${fmt(d.effectiveResonance)}` : '';
    const knightCount = ch.weapons.length + ch.armor.length + inventoryStreetList().length;

    return `
      ${demoBanner}
      <section class="hero">
        <div class="hero-content">
          <div class="hero-kicker">
            <span class="eyebrow">Активный лист</span>
            ${sourceBadge(meta)}
          </div>
          <h1>${esc(name)}</h1>
          ${ch.alias ? `<p class="hero-alias">«${esc(ch.alias)}»</p>` : ''}
          <p class="hero-concept">${esc(concept)}</p>
          <div class="hero-bottom">
            <span class="badge acid">${esc(meta.name)}</span>
            ${lifestyle ? `<span class="hero-meta">${esc(lifestyle.name)} уровень жизни</span>` : ''}
            ${magicLabel ? `<span class="hero-meta">${esc(magicLabel)}</span>` : ''}
            ${resonanceLabel ? `<span class="hero-meta">${esc(resonanceLabel)}</span>` : ''}
            ${ch.ageSex ? `<span class="hero-meta">${esc(ch.ageSex)}</span>` : ''}
            <button class="btn btn-sm" type="button" data-nav="character">${icon('character')} Редактировать</button>
            <button class="btn btn-sm btn-primary" type="button" data-nav="library">${icon('library')} Из книг</button>
          </div>
        </div>
      </section>
      ${warningBox(warnings)}
      ${overviewRollHelpHtml()}
      <div class="stat-grid">
        ${rollableStatTileHtml({
          label: 'Инициатива',
          valueHtml: `${d.initiative} + ${d.initiativeDice}к6`,
          noteHtml: `Реакция ${fmt(d.attrs.reaction)} + Интуиция ${fmt(d.attrs.intuition)}${d.woundPenalty ? ` · раны −${d.woundPenalty}` : ''}`,
          pool: d.initiativeDice, kind: 'initiative', mode: 'initiative', base: d.initiative, extraClass: 'is-accent',
          detail: `База ${fmt(d.initiative)} + ${fmt(d.initiativeDice)}к6: Реакция ${fmt(d.attrs.reaction)} + Интуиция ${fmt(d.attrs.intuition)}${d.woundPenalty ? ` − раны ${d.woundPenalty}` : ''}${num(d.adjustments.initiative) || num(d.adjustments.initiativeDice) ? '; учтены ручные поправки' : ''}`,
          ariaLabel: `Бросить инициативу: ${d.initiative} + ${d.initiativeDice}к6`,
        })}
        <div class="stat-tile">
          <div class="stat-label">Сущность</div>
          <div class="stat-value">${fmt(d.essence, 1)}</div>
          <div class="stat-note">Занято ${fmt(d.usedEssence, 2)} из 6</div>
        </div>
        ${rollableStatTileHtml({
          label: 'Сопротивление урону',
          valueHtml: fmt(d.soak),
          noteHtml: `Тело ${fmt(d.attrs.body)} + броня ${fmt(d.armor)}${d.woundPenalty ? ` · раны −${d.woundPenalty}` : ''}`,
          pool: d.soak, kind: 'defense',
          detail: `Тело ${fmt(d.attrs.body)} + броня ${fmt(d.armor)}${d.woundPenalty ? ` − раны ${d.woundPenalty}` : ''}`,
          ariaLabel: `Бросить сопротивление урону: ${fmt(d.soak)}к6`,
        })}
        ${rollableStatTileHtml({
          label: 'Уклонение',
          valueHtml: fmt(d.dodge),
          noteHtml: `Реакция ${fmt(d.attrs.reaction)} + Интуиция ${fmt(d.attrs.intuition)}${d.woundPenalty ? ` · раны −${d.woundPenalty}` : ''}`,
          pool: d.dodge, kind: 'defense',
          detail: `Реакция ${fmt(d.attrs.reaction)} + Интуиция ${fmt(d.attrs.intuition)}${d.woundPenalty ? ` − раны ${d.woundPenalty}` : ''}`,
          ariaLabel: `Бросить уклонение: ${fmt(d.dodge)}к6`,
        })}
        <div class="stat-tile" title="${['pointbuy', 'life'].includes(getCreation().method) ? 'Текущие и заработанные нюйены; покупка снаряжения за Карму уже учтена в реестре' : 'Остаток: стартовые нюйены + заработанные в игре − расходы на снаряжение'}">
          <div class="stat-label">${['pointbuy', 'life'].includes(getCreation().method) ? 'Нюйены · на руках' : 'Нюйены · остаток'}</div>
          <div class="stat-value">${fmt(d.availableNuyen)} <small style="font-size:14px;font-family:var(--body);color:var(--muted)">¥</small></div>
          <div class="stat-note">Заработано в игре: <input class="input stat-inline-input" type="number" data-num-bind="nuyenEarned" value="${esc(ch.nuyenEarned)}" min="0" step="1" aria-label="Заработано нюйенов"></div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Грань</div>
          <div class="stat-value">${fmt(d.edgeMax - d.edgeUsed)}</div>
          <div class="stat-note">Осталось из ${fmt(d.edgeMax)} · использовано ${fmt(d.edgeUsed)}</div>
        </div>
      </div>
      <div class="grid grid-main-side mt-16">
        <section class="panel">
          <div class="panel-head">
            <div>
              <h2>Счётчики состояния</h2>
              <p>Кликайте по клеткам, чтобы отметить урон или потратить Грань. Клетки переполнения работают как обычные клетки физического состояния после его заполнения.</p>
            </div>
            <div class="panel-actions">
              <button class="btn btn-sm" type="button" data-action="reset-damage">Сбросить урон</button>
              <button class="btn btn-sm" type="button" data-action="reset-edge">Сбросить Грань</button>
            </div>
          </div>
          <div class="panel-body">
            ${renderTrack('physical', 'Физический урон', d.physical, d.physicalMax)}
            ${renderTrack('stun', 'Оглушающий урон', d.stun, d.stunMax)}
            ${renderTrack('overflow', 'Переполнение', d.overflow, d.overflowMax)}
            ${renderEdgeTrack(d.edgeMax, d.edgeUsed)}
            <div class="condition-foot">
              <span>Итоговый штраф от ран: <strong class="value-amber">${d.woundPenalty ? `−${d.woundPenalty}` : '0'}</strong> (больший из двух) — уже вычтен из инициативы и пулов навыков</span>
              <span>Порог беспамятства: заполнен счётчик оглушения</span>
            </div>
          </div>
        </section>
        <section class="panel">
          <div class="panel-head">
            <div>
              <h2>Пределы и расчёт</h2>
              <p>Считаются из итоговых атрибутов и Сущности. Ручные поправки — на вкладке «Персонаж».</p>
            </div>
          </div>
          <div class="panel-body">
            <div class="limit-row">
              <div class="limit-card"><div class="limit-value">${d.mentalLimit}</div><div class="limit-label">Ментальный</div></div>
              <div class="limit-card"><div class="limit-value">${d.physicalLimit}</div><div class="limit-label">Физический</div></div>
              <div class="limit-card"><div class="limit-value">${d.socialLimit}</div><div class="limit-label">Социальный</div></div>
            </div>
            <div class="derived-list">
              <div class="derived-row"><span>Бросок инициативы</span><strong>${d.initiative} + ${d.initiativeDice}к6</strong></div>
              <div class="derived-row"><span>Кубик инициативы</span><strong>${d.initiativeDice > 1 ? `1к6 + ${d.initiativeDice - 1}к6` : '1к6'}</strong></div>
            <button class="derived-row derived-row-roll" type="button" ${overviewRollAttrs({ pool: d.composure, label: 'Самоконтроль', detail: `Харизма ${fmt(d.attrs.charisma)} + Воля ${fmt(d.attrs.willpower)}${d.woundPenalty ? ` − раны ${d.woundPenalty}` : ''}`, kind: 'defense' })} aria-label="Бросить самоконтроль: ${fmt(d.composure)}к6" title="Бросить ${fmt(d.composure)}к6">
              <span>Самоконтроль</span>
              <span class="derived-roll-value"><strong>${fmt(d.composure)} <small>(Харизма + Сила Воли${d.woundPenalty ? ` − раны ${d.woundPenalty}` : ''})</small></strong><span class="overview-roll-mark" aria-hidden="true">${icon('dice')}</span></span>
            </button>
            <button class="derived-row derived-row-roll" type="button" ${overviewRollAttrs({ pool: d.memory, label: 'Память', detail: `Логика ${fmt(d.attrs.logic)} + Воля ${fmt(d.attrs.willpower)}${d.woundPenalty ? ` − раны ${d.woundPenalty}` : ''}`, kind: 'defense' })} aria-label="Бросить память: ${fmt(d.memory)}к6" title="Бросить ${fmt(d.memory)}к6">
              <span>Память</span>
              <span class="derived-roll-value"><strong>${fmt(d.memory)} <small>(Логика + Сила Воли${d.woundPenalty ? ` − раны ${d.woundPenalty}` : ''})</small></strong><span class="overview-roll-mark" aria-hidden="true">${icon('dice')}</span></span>
            </button>
              <div class="derived-row"><span>Поднятие тяжестей</span><strong>${fmt(d.lift)} кг <small>· над головой ${fmt(d.overheadLift)} кг</small></strong></div>
              <div class="derived-row"><span>Переноска</span><strong>${fmt(d.carry)} кг</strong></div>
              <div class="derived-row"><span>Скорость</span><strong>Шаг ${fmt(d.walk)} м · Бег ${fmt(d.run)} м · Спринт +${fmt(d.sprintPerSuccess)} м/успех</strong></div>
              <div class="derived-row"><span>Запас Кармы</span><strong>${fmt(karmaSummary.current)} <small>· нач. ${fmt(karmaSummary.base)} · +${fmt(karmaSummary.earned)} / −${fmt(karmaSummary.spent)}</small></strong></div>
              <div class="derived-row"><span>Броня (надето)</span><strong>${fmt(d.armorFromItems)}${d.adjustments.armor ? ` <small>+ ${fmt(d.adjustments.armor)} поправка</small>` : ''}</strong></div>
              <div class="derived-row"><span>Очки силы адепта</span><strong>${fmt(d.powerPoints, 2)}${num(d.effectiveMagic) ? ` / ${fmt(d.effectiveMagic)}` : ''}</strong></div>
              <div class="derived-row"><span>Ранения</span><strong class="${d.woundPenalty ? 'value-amber' : ''}">${d.woundPenalty ? `−${d.woundPenalty}` : '0'}</strong></div>
            </div>
          </div>
        </section>
      </div>
      ${overviewLoadoutHtml()}
      ${overviewQuickItemsHtml()}
      ${overviewSkillsHtml(d)}`;
  }

  // -----------------------------------------------------------------------
  // Character: identity, attributes, special attributes, corrections
  // -----------------------------------------------------------------------

  function numberField(label, bind, value, extra = '') {
    return `<label class="field"><span class="field-label">${esc(label)}</span><input class="input" type="number" data-num-bind="${esc(bind)}" value="${esc(value)}" ${extra}></label>`;
  }

  function metatypeGroupOf(meta) {
    if (meta.metaGroup) return meta.metaGroup;
    return meta.ancestor ? 'variant' : 'core';
  }

  function metatypeHighlights(meta) {
    const highlights = [];
    if (num(meta.magicMin) > 0) highlights.push(`Магия ${meta.magicMin}`);
    if (num(meta.initiativeDiceBonus) > 0) highlights.push(`Иниц. +${meta.initiativeDiceBonus}к6`);
    for (const attr of ATTRS) {
      const range = meta.attrs[attr];
      if (range.min !== 1 || range.max !== 6) highlights.push(`${ATTR_LABELS[attr]} ${range.min}–${range.max}`);
    }
    if (meta.edge.min !== 2 || meta.edge.max !== 7) highlights.push(`Грань ${meta.edge.min}–${meta.edge.max}`);
    return highlights;
  }

  function metatypeHintChipsHtml(meta, limit = 3) {
    const hints = metatypeHighlights(meta);
    if (!hints.length) return '<span class="meta-hint">Универсальный</span>';
    const visible = hints.slice(0, limit).map(hint => `<span class="meta-hint">${esc(hint)}</span>`);
    if (hints.length > limit) visible.push(`<span class="meta-hint meta-hint-more">+${hints.length - limit}</span>`);
    return visible.join('');
  }

  function metatypeKarmaCost(metatypeId) {
    return Object.prototype.hasOwnProperty.call(POINT_BUY_METATYPE_COST, metatypeId) ? POINT_BUY_METATYPE_COST[metatypeId] : null;
  }

  function metatypeCostsShown(character = state.character) {
    return ['pointbuy', 'life'].includes(getCreation(character).method);
  }

  function metatypePreviewHtml(meta) {
    const group = metatypeGroupOf(meta);
    const ancestor = meta.ancestor ? findMetatype(meta.ancestor) : null;
    const showCost = metatypeCostsShown();
    const cost = metatypeKarmaCost(meta.id);
    const costLabel = cost === null ? 'стоимость не задана' : `${fmt(cost)} Кармы`;
    const priorityMode = ['priority', 'sum10'].includes(getCreation().method);
    const groupBadge = group === 'metasapient'
      ? '<span class="badge violet">Метаразумный</span>'
      : group === 'shapeshifter' ? '<span class="badge amber">Оборотень</span>' : '';
    return `
      <div class="meta-preview-head">
        <div>
          <span class="micro">Что даёт метатип</span>
          <h3>${esc(meta.name)}</h3>
          <div class="chip-row">${sourceBadge(meta)}${ancestor ? `<span class="badge">Вариант: ${esc(ancestor.name)}</span>` : ''}${groupBadge}</div>
        </div>
      </div>
      <div class="meta-stat-grid">
        ${ATTRS.map(attr => `<div><span>${ATTR_LABELS[attr]}</span><strong>${meta.attrs[attr].min}–${meta.attrs[attr].max}</strong></div>`).join('')}
        <div><span>Грань</span><strong>${meta.edge.min}–${meta.edge.max}</strong></div>
        <div><span>Магия</span><strong>${num(meta.magicMin) > 0 ? `${meta.magicMin} природная` : '0, покупается'}</strong></div>
        <div><span>Инициатива</span><strong>${num(meta.initiativeDiceBonus) > 0 ? `+${meta.initiativeDiceBonus}к6` : 'обычная'}</strong></div>
      </div>
      <p class="meta-traits"><span class="micro">Расовые особенности</span>${esc(meta.note || 'Дополнительных особенностей нет.')}</p>
      ${showCost ? `<p class="meta-preview-foot">Стоимость метатипа: <strong>${esc(costLabel)}</strong> — уже учтена в бюджете.</p>` : ''}
      ${priorityMode && num(meta.magicMin) > 0 ? '<p class="meta-preview-foot">Природная Магия 1. Приоритет A–D в колонке Магии заменяет её значением из таблицы; на E остаётся 1.</p>' : ''}`;
  }

  function metatypePickerHtml(character = state.character) {
    const selectedMeta = currentMetatype(character);
    const showCost = metatypeCostsShown(character);
    const groupsHtml = METATYPE_GROUPS.map(group => {
      const metas = DATA.metatypes.filter(meta => metatypeGroupOf(meta) === group.id);
      if (!metas.length) return '';
      const options = metas.map(meta => {
        const selected = meta.id === selectedMeta.id;
        const cost = metatypeKarmaCost(meta.id);
        return `<button class="meta-option${selected ? ' is-selected' : ''}" type="button" role="option" aria-selected="${selected}" data-action="choose-metatype" data-metatype-id="${esc(meta.id)}">
          <span class="meta-option-check" aria-hidden="true">${selected ? icon('check') : ''}</span>
          <span class="meta-option-body">
            <strong>${esc(meta.name)}</strong>
            <span class="meta-option-hints">${metatypeHintChipsHtml(meta, 3)}</span>
          </span>
          ${showCost ? `<span class="meta-option-cost">${cost === null ? '—' : `${fmt(cost)} Кармы`}</span>` : ''}
        </button>`;
      }).join('');
      return `<div class="meta-option-group"><div class="meta-option-group-label">${esc(group.label)} <span>${metas.length}</span></div>${options}</div>`;
    }).join('');
    return `<div class="meta-picker" id="metatypePicker">
      <button class="meta-trigger" type="button" data-action="toggle-metatype-menu" aria-expanded="false" aria-controls="metatypeDropdown">
        <span class="meta-trigger-copy"><strong>${esc(selectedMeta.name)}</strong></span>
        ${icon('chevron')}
      </button>
      <div class="meta-dropdown" id="metatypeDropdown" hidden>
        <div class="meta-options" role="listbox" aria-label="Все метатипы, метаварианты, метаразумные и оборотни">${groupsHtml}</div>
        <aside class="meta-preview" id="metaPreview" aria-live="polite">${metatypePreviewHtml(selectedMeta)}</aside>
      </div>
      <p class="meta-picker-hint">${DATA.metatypes.length} вариантов. Откройте список и наведите на метатип — появится его карточка с бонусами.${showCost ? ' Стоимость каждого метатипа указана в списке.' : ''}</p>
    </div>`;
  }

  function refreshCharacterDerived() {
    const character = state.character;
    const meta = currentMetatype(character);
    const d = getDerived(character);
    for (const attr of ATTRS) {
      const total = document.querySelector(`[data-attr-total="${attr}"]`);
      if (total) {
        total.textContent = fmt(d.attrs[attr]);
        total.classList.toggle('is-bonus', num(character.attrBonus[attr]) !== 0);
      }
      const max = document.querySelector(`[data-attr-max="${attr}"]`);
      if (max) {
        const base = num(character.attributes[attr]);
        const cap = meta.attrs[attr].max + AUGMENTED_ATTRIBUTE_CAP;
        max.classList.toggle('is-over', base > meta.attrs[attr].max || base < meta.attrs[attr].min || d.attrs[attr] > cap);
      }
    }
    const initiative = document.querySelector('[data-derived="initiative"]');
    if (initiative) initiative.innerHTML = `${d.initiative} <small>+ ${d.initiativeDice}к6</small>`;
    const armor = document.querySelector('[data-derived="armor"]');
    if (armor) armor.textContent = String(d.armor);
    const essence = document.querySelector('[data-derived="essence"]');
    if (essence) essence.innerHTML = `${fmt(d.essence, 1)} <small>/ 6</small>`;
    const limits = document.querySelector('[data-derived="limits"]');
    if (limits) limits.textContent = `${d.mentalLimit} / ${d.physicalLimit} / ${d.socialLimit}`;
    const warningsHost = document.getElementById('characterWarnings');
    if (warningsHost) warningsHost.innerHTML = warningBox(attributeWarnings(character, meta));
    const countersHost = document.getElementById('characterCounters');
    if (countersHost) countersHost.innerHTML = compactCountersHtml();
    const budgetBadge = document.getElementById('characterBudgetBadge');
    if (budgetBadge) {
      const plan = computeCreationPlan(character);
      if (plan.method === 'pointbuy' || plan.method === 'life') {
        budgetBadge.textContent = plan.remaining >= 0 ? `${fmt(plan.remaining)} Кармы осталось` : `перерасход ${fmt(-plan.remaining)}`;
        budgetBadge.className = `badge ${plan.remaining < 0 ? 'danger' : 'acid'}`;
      }
    }
  }

  function renderCharacter() {
    const ch = state.character;
    const meta = currentMetatype();
    const d = getDerived();
    const plan = computeCreationPlan();
    const karmaSummary = karmaLedgerSummary(ch);
    const warnings = attributeWarnings(ch, meta);
    const countersTitle = plan.method === 'life' ? 'Модули Жизни' : plan.method === 'pointbuy' ? 'Покупка за Очки' : 'Счётчики распределения';
    const countersBadgeClass = plan.method === 'life' || plan.method === 'pointbuy'
      ? (plan.remaining < 0 ? 'danger' : 'acid')
      : (plan.complete ? 'acid' : '');
    const countersBadgeText = plan.method === 'life' || plan.method === 'pointbuy'
      ? (plan.remaining >= 0 ? `${fmt(plan.remaining)} Кармы осталось` : `перерасход ${fmt(-plan.remaining)}`)
      : `${plan.assignedCount} из 5`;
    const countersNote = plan.method === 'life'
      ? `Бюджет Модулей Жизни: ${fmt(plan.spent)} из ${fmt(plan.budget)} Кармы; возраст — ${plan.age ? `${fmt(plan.age)} лет` : 'не определён'}. Добор за остаток Кармы учитывается в реестре на вкладке «Создание».`
      : plan.method === 'pointbuy'
        ? `Израсходовано ${fmt(plan.spent)} из ${fmt(plan.budget)} Кармы. Покупки — в разделах «Персонаж», «Умения», «Качества», «Магия», «Снаряжение» и «Контакты».`
        : 'Компактные счётчики по назначенным приоритетам. Матрица и выбор типа персонажа — на вкладке «Создание».';
    const countersButton = plan.method === 'life' ? 'К модулям жизни' : plan.method === 'pointbuy' ? 'К реестру покупок' : 'К приоритетам';

    const attributeRows = ATTRS.map(attr => {
      const limit = meta.attrs[attr];
      const base = num(ch.attributes[attr]);
      const bonus = num(ch.attrBonus[attr]);
      const total = d.attrs[attr];
      const cap = limit.max + AUGMENTED_ATTRIBUTE_CAP;
      const over = base > limit.max || total > cap;
      const below = base < limit.min;
      return `<tr data-attr-row="${attr}">
        <td><div class="attr-name"><strong>${ATTR_LABELS[attr]}</strong><small>${ATTR_EN[attr]}</small></div></td>
        <td><input class="input table-input" type="number" data-num-bind="attributes.${attr}" value="${esc(ch.attributes[attr])}" min="0" max="30" step="1" aria-label="${ATTR_LABELS[attr]} — базовое значение"></td>
        <td><input class="input table-input" type="number" data-num-bind="attrBonus.${attr}" value="${esc(ch.attrBonus[attr])}" step="1" aria-label="${ATTR_LABELS[attr]} — бонус"></td>
        <td><div class="attr-total ${bonus ? 'is-bonus' : ''}" data-attr-total="${attr}">${fmt(total)}</div></td>
        <td><span class="attr-max ${over || below ? 'is-over' : ''}" data-attr-max="${attr}" title="Природный минимум–максимум; в скобках — предел с учётом имплантов (расовый максимум +4)">${limit.min}–${limit.max} <span class="attr-cap">(${cap})</span></span></td>
      </tr>`;
    }).join('');

    const specialCards = `
      <div class="special-attr">
        <div><strong>Грань</strong><small>Удача · лимит ${meta.edge.max}${meta.edge.min > 1 ? `, минимум ${meta.edge.min}` : ''}</small></div>
        <input class="input special-input" type="number" data-num-bind="edge" value="${esc(ch.edge)}" min="0" max="20" step="1" aria-label="Грань">
      </div>
      <div class="special-attr">
        <div><strong>Магия</strong><small>${d.essencePenalty ? `Эффективно ${fmt(d.effectiveMagic)} из ${fmt(ch.magic)} — снижено имплантами` : 'Заклинания, духи, силы адепта'}</small></div>
        <input class="input special-input" type="number" data-num-bind="magic" value="${esc(ch.magic)}" min="0" max="20" step="1" aria-label="Магия">
      </div>
      <div class="special-attr">
        <div><strong>Резонанс</strong><small>${d.essencePenalty ? `Эффективно ${fmt(d.effectiveResonance)} из ${fmt(ch.resonance)} — снижено имплантами` : 'Техномантия и комплексные формы'}</small></div>
        <input class="input special-input" type="number" data-num-bind="resonance" value="${esc(ch.resonance)}" min="0" max="20" step="1" aria-label="Резонанс">
      </div>`;

    return `
      ${viewHead('Досье', 'Персонаж', 'Имя, метатип, атрибуты и поправки. Всё, что вы меняете здесь, сразу пересчитывает производные показатели.', `<button class="btn" type="button" data-nav="overview">${icon('overview')} К обзору</button><button class="btn" type="button" data-nav="library">${icon('library')} Библиотека</button>`)}
      <div id="characterWarnings">${warningBox(warnings)}</div>
      <section class="panel">
        <div class="panel-head">
          <div><h2>Личность</h2><p>Необязательные поля помогают вспомнить, кто этот бегущий и зачем он вышел в тени.</p></div>
        </div>
        <div class="panel-body">
          <div class="form-grid">
            <label class="field"><span class="field-label">Настоящее имя</span><input class="input" type="text" data-bind="name" value="${esc(ch.name)}" placeholder="Например, Алуна Варела" autocomplete="off"></label>
            <label class="field"><span class="field-label">Уличное имя / псевдоним</span><input class="input" type="text" data-bind="alias" value="${esc(ch.alias)}" placeholder="Например, Тихий Шаг" autocomplete="off"></label>
            <label class="field span-2"><span class="field-label">Концепция</span><input class="input" type="text" data-bind="concept" value="${esc(ch.concept)}" placeholder="Кто он в тенях: роль, стиль, мотивация" autocomplete="off"></label>
            <div class="field meta-field"><span class="field-label">Метатип</span>${metatypePickerHtml(ch)}</div>
            <label class="field"><span class="field-label">Уровень жизни</span><select class="input" data-bind="lifestyle">${lifestyleOptions(ch.lifestyle)}</select></label>
            <label class="field"><span class="field-label">Пол и возраст</span><input class="input" type="text" data-bind="ageSex" value="${esc(ch.ageSex)}" placeholder="Необязательно" autocomplete="off"></label>
            <label class="field"><span class="field-label">Родной город / район</span><input class="input" type="text" data-bind="home" value="${esc(ch.home)}" placeholder="Необязательно" autocomplete="off"></label>
          </div>
          <details class="meta-selected-preview meta-selected-details">
            <summary>Что даёт метатип: ${esc(meta.name)}</summary>
            <div class="meta-selected-body">${metatypePreviewHtml(meta)}</div>
          </details>
        </div>
      </section>

      <section class="panel mt-16">
        <div class="panel-head">
          <div>
            <h2>Атрибуты</h2>
            <p>База — природное значение метатипа. В колонке «Бонус» учитывайте аугментации, качества, заклинания и прочие постоянные эффекты. Итог используется во всех расчётах.</p>
          </div>
        </div>
        <div class="panel-body">
          <div class="table-wrap">
            <table class="sheet-table">
              <thead><tr><th>Атрибут</th><th>База</th><th>Бонус</th><th>Итог</th><th>Расовый лимит</th></tr></thead>
              <tbody>${attributeRows}</tbody>
            </table>
          </div>
          <p class="attribute-limit-note">В скобках — предел с учётом имплантов: расовый максимум +${AUGMENTED_ATTRIBUTE_CAP}. Выше этого итоговое значение поднять нельзя; исключения вроде особых качеств требуют согласования с Мастером.</p>
        </div>
      </section>

      <div class="mt-16">${summaryStripFromDerived(d)}</div>

      <section class="panel mt-16 character-counters-panel">
        <div class="panel-head">
          <div><h2>${countersTitle} <span id="characterBudgetBadge" class="badge ${countersBadgeClass}">${countersBadgeText}</span></h2><p>${countersNote}</p></div>
          <button class="btn btn-sm" type="button" data-nav="creation">${icon('creation')} ${countersButton}</button>
        </div>
        <div class="panel-body" id="characterCounters">${compactCountersHtml(plan)}</div>
      </section>

      <section class="panel mt-16" id="specialAttributesPanel">
        <div class="panel-head">
          <div><h2>Специальные атрибуты</h2><p>Грань зависит от метатипа. Магия и Резонанс обычно начинаются с 0 и покупаются по правилам вашей игры.</p></div>
        </div>
        <div class="panel-body">
          <div class="grid grid-3">${specialCards}</div>
          <div class="form-grid mt-16">
            <label class="field"><span class="field-label">Традиция / путь</span><input class="input" type="text" data-bind="tradition" value="${esc(ch.tradition)}" placeholder="Например, городское шаманство" autocomplete="off"></label>
            <label class="field"><span class="field-label">Дух-наставник / тотем</span><input class="input" type="text" data-bind="mentor" value="${esc(ch.mentor)}" placeholder="Например, Крыса в переулках" autocomplete="off"></label>
          </div>
        </div>
      </section>

      <section class="panel mt-16" id="karmaLedgerPanel">
        <div class="panel-head">
          <div><h2>Карма и средства</h2><p>Карма ведётся журналом: начальный запас + начисления − траты. «Заработано» и «Потрачено» считаются из журнала, текущий запас пересчитывается сразу. Нюйены вносятся вручную.</p></div>
        </div>
        <div class="panel-body">
          <div class="form-grid karma-ledger-grid">
            ${numberField('Начальный запас Кармы', 'karmaBase', karmaSummary.base, 'min="0" step="1"')}
            <label class="field"><span class="field-label">Заработано</span><input class="input" data-karma-readout="earned" value="${esc(fmt(karmaSummary.earned))}" readonly aria-readonly="true"></label>
            <label class="field"><span class="field-label">Потрачено</span><input class="input" data-karma-readout="spent" value="${esc(fmt(karmaSummary.spent))}" readonly aria-readonly="true"></label>
            <label class="field karma-current-field"><span class="field-label">Текущий запас Кармы</span><input class="input" data-karma-readout="current" value="${esc(fmt(karmaSummary.current))}" readonly aria-readonly="true"></label>
          </div>
          <p class="save-note">Начальный запас — Карма, которая уже была у персонажа до начала журнала. Начисления и списания меняют текущий запас; запись журнала можно удалить крестиком.</p>
          <div class="karma-log-form">
            <label class="field"><span class="field-label">Операция</span><select class="input" id="karmaLogType"><option value="earned">Начисление</option><option value="spent">Списание</option></select></label>
            <label class="field"><span class="field-label">Сумма Кармы</span><input class="input" id="karmaLogAmount" type="number" min="1" step="1" inputmode="numeric" placeholder="25"></label>
            <label class="field"><span class="field-label">Дата</span><input class="input" id="karmaLogDate" type="date" value="${esc(karmaTodayIso())}"></label>
            <label class="field karma-log-note-field"><span class="field-label">Комментарий</span><input class="input" id="karmaLogNote" type="text" placeholder="Сессия, награда, покупка…" autocomplete="off"></label>
            <button class="btn btn-primary" type="button" data-action="add-karma-log">${icon('plus')} Добавить в журнал</button>
          </div>
          <div class="karma-log-head"><h3>Журнал Кармы <span class="badge">${karmaSummary.entries}</span></h3><span class="save-note">Сначала новые. Удаление записи пересчитывает итог.</span></div>
          <div class="karma-log-list" id="karmaLogList">${karmaLogListHtml(ch)}</div>
          <div class="form-grid mt-16">
            ${numberField('Текущие нюйены', 'nuyenBalance', ch.nuyenBalance, 'min="0" step="1"')}
          </div>
        </div>
      </section>

      <section class="panel mt-16">
        <div class="panel-body">
          <details class="details-panel">
            <summary>Корректировки и бонусы, не входящие в базовые формулы</summary>
            <div class="details-body">
              <p class="view-lead" style="margin-top:12px">Вносятся вручную: бонусы от аугментаций, качеств, заклинаний, брони и ситуаций, которые должны попасть в расчёт. Отрицательные значения допустимы.</p>
              <div class="form-grid mt-16">
                ${numberField('Бонус к инициативе', 'adjustments.initiative', ch.adjustments.initiative, 'step="1"')}
                ${numberField('Доп. кубики инициативы (кроме 1к6)', 'adjustments.initiativeDice', ch.adjustments.initiativeDice, 'step="1"')}
                ${numberField('Бонус к броне', 'adjustments.armor', ch.adjustments.armor, 'step="1"')}
                ${numberField('Доп. клетки физического урона', 'adjustments.physicalMonitor', ch.adjustments.physicalMonitor, 'step="1"')}
                ${numberField('Доп. клетки оглушающего урона', 'adjustments.stunMonitor', ch.adjustments.stunMonitor, 'step="1"')}
                ${numberField('Доп. клетки переполнения', 'adjustments.overflow', ch.adjustments.overflow, 'step="1"')}
                ${numberField('Поправка к ментальному пределу', 'adjustments.mentalLimit', ch.adjustments.mentalLimit, 'step="1"')}
                ${numberField('Поправка к физическому пределу', 'adjustments.physicalLimit', ch.adjustments.physicalLimit, 'step="1"')}
                ${numberField('Поправка к социальному пределу', 'adjustments.socialLimit', ch.adjustments.socialLimit, 'step="1"')}
              </div>
            </div>
          </details>
        </div>
      </section>`;
  }

  // -----------------------------------------------------------------------
  // Creation: priority matrix and live point counters
  // -----------------------------------------------------------------------

  function magicOptionSub(budget, type) {
    if (!budget) return '';
    const parts = [];
    if (budget.freeSkills) {
      parts.push(`${budget.freeSkills} ${type === 'technomancer' ? 'ум.' : 'магич. ум.'} ×${budget.freeSkillRating}`);
    } else if (budget.groupRating) {
      parts.push(`1 группа ×${budget.groupRating}`);
    }
    if (budget.formulas) parts.push(`${budget.formulas} формул`);
    if (budget.complexForms) parts.push(`${budget.complexForms} форм`);
    return parts.join(' · ');
  }

  function priorityOption(category, level, plan) {
    if (category === 'metatype') {
      const info = plan.meta.priority?.[level];
      return {
        disabled: !info,
        empty: false,
        main: info ? `${info.sap} очк.` : '—',
        sub: info ? (info.karma > 0 ? `+ ${info.karma} Кармы` : 'спец. атрибуты') : 'недоступно',
        title: info
          ? `Метатип «${plan.meta.name}», приоритет ${level}: ${info.sap} очков специальных атрибутов${info.karma > 0 ? `, требуется ${info.karma} Кармы` : ''}.`
          : `Метатип «${plan.meta.name}» недоступен на приоритете ${level}.`,
      };
    }
    if (category === 'attributes') {
      return { disabled: false, empty: false, main: `${CORE_ATTRIBUTE_BUDGET[level]}`, sub: 'очков', title: `Приоритет ${level}: ${CORE_ATTRIBUTE_BUDGET[level]} очков атрибутов.` };
    }
    if (category === 'skills') {
      const budget = CORE_SKILL_BUDGET[level];
      return { disabled: false, empty: false, main: `${budget.normal} / ${budget.group}`, sub: 'очки / группы', title: `Приоритет ${level}: ${budget.normal} очков активных умений и ${budget.group} очков групп.` };
    }
    if (category === 'resources') {
      const amount = CORE_RESOURCE_BUDGET[level];
      return { disabled: false, empty: false, main: fmtMoney(amount), sub: 'стартовые нюйены', title: `Приоритет ${level}: ${fmtMoney(amount)} стартовых нюйен.` };
    }
    // Magic or Resonance
    const budget = magicBudgetFor(plan.creation.type, level);
    if (!budget) {
      return {
        disabled: false, empty: true, main: '—',
        sub: plan.creation.type === 'mundane' ? 'без магии' : 'нет бонуса',
        title: `Приоритет ${level}: выбранный тип «${creationTypeLabel(plan.creation.type)}» не получает Магию или Резонанс.`,
      };
    }
    if (budget.resonance !== undefined) {
      return {
        disabled: false, empty: false, main: `Резонанс ${budget.resonance}`,
        sub: magicOptionSub(budget, 'technomancer'), title: `Приоритет ${level}: ${budget.text}.`,
      };
    }
    return {
      disabled: false, empty: false, main: `Магия ${budget.magic}`,
      sub: magicOptionSub(budget, plan.creation.type), title: `Приоритет ${level}: ${budget.text}.`,
    };
  }

  const PRIORITY_CATEGORY_KEYS = ['metatype', 'attributes', 'magic', 'skills', 'resources'];

  function priorityCategoryLabel(category, type) {
    if (category === 'metatype') return 'Метатип';
    if (category === 'attributes') return 'Атрибуты';
    if (category === 'magic') return type === 'technomancer' ? 'Резонанс' : 'Магия';
    if (category === 'skills') return 'Умения';
    if (category === 'resources') return 'Ресурсы';
    return '';
  }

  function priorityMobileHtml(plan) {
    const creation = plan.creation;
    const sum10 = plan.sum10;
    const unassigned = PRIORITY_CATEGORY_KEYS.find(key => !creation.priorities[key]);
    const active = PRIORITY_CATEGORY_KEYS.includes(mobilePriorityCategory)
      ? mobilePriorityCategory
      : (unassigned || PRIORITY_CATEGORY_KEYS[0]);
    const ownersForLevel = level => PRIORITY_CATEGORY_KEYS.filter(key => creation.priorities[key] === level);
    const activeLabel = priorityCategoryLabel(active, creation.type);

    const summary = PRIORITY_LEVELS.map(level => {
      const owners = ownersForLevel(level);
      if (!owners.length) {
        return `<span class="priority-mobile-slot is-free"><b>${level}</b><span>свободно</span></span>`;
      }
      const labels = owners.map(key => priorityCategoryLabel(key, creation.type));
      return `<button class="priority-mobile-slot is-used" type="button" data-action="select-priority-category" data-category="${owners[0]}" aria-label="Приоритет ${level}: ${esc(labels.join(', '))}. Открыть категорию"><b>${level}</b><span>${labels.map(label => esc(label)).join('<br>')}</span></button>`;
    }).join('');

    const tabs = PRIORITY_CATEGORY_KEYS.map(key => {
      const level = creation.priorities[key] || '';
      return `<button class="priority-mobile-tab${key === active ? ' is-active' : ''}" type="button" data-action="select-priority-category" data-category="${key}" aria-pressed="${key === active}">
        <span>${esc(priorityCategoryLabel(key, creation.type))}</span><strong>${level || '—'}</strong>
      </button>`;
    }).join('');

    const options = PRIORITY_LEVELS.map(level => {
      const option = priorityOption(active, level, plan);
      const selected = creation.priorities[active] === level;
      const owner = sum10 ? null : ownersForLevel(level)[0];
      const exchange = owner && owner !== active
        ? `<span class="priority-mobile-swap">↔ заберёт у «${esc(priorityCategoryLabel(owner, creation.type))}»</span>`
        : '';
      const optionSub = `${sum10 ? `${PRIORITY_POINT_COSTS[level]} очк. · ` : ''}${option.sub}`;
      return `<button class="priority-mobile-option${selected ? ' is-selected' : ''}${option.empty ? ' is-empty' : ''}${option.disabled ? ' is-unavailable' : ''}" type="button" data-action="set-priority" data-category="${active}" data-level="${level}" aria-pressed="${selected}" title="${esc(option.title)}" ${option.disabled ? 'disabled' : ''}>
        <span class="priority-level">${level}</span>
        <span class="priority-mobile-option-copy">
          <strong class="priority-main">${esc(option.main)}</strong>
          <small class="priority-sub">${esc(optionSub)}</small>
          ${exchange}
        </span>
        <span class="priority-mobile-option-mark" aria-hidden="true">${selected ? '✓' : ''}</span>
      </button>`;
    }).join('');

    const note = active === 'metatype' ? plan.meta.name
      : active === 'attributes' ? '24 / 20 / 16 / 14 / 12'
        : active === 'magic' ? creationTypeLabel(creation.type)
          : active === 'skills' ? 'очки / группы'
            : 'стартовые нюйены';

    return `<section class="priority-mobile-board" aria-label="Ваш выбор приоритетов">
        <div class="priority-mobile-board-head"><strong>Ваш выбор</strong><span>${plan.assignedCount} из 5${sum10 ? ` · ${plan.prioritySpent} / 10 очков` : ''}</span></div>
        <div class="priority-mobile-slots">${summary}</div>
      </section>
      <p class="priority-mobile-hint">${sum10 ? 'Выберите категорию, затем букву. Буквы можно повторять; в сумме должно быть ровно 10 очков.' : 'Выберите категорию, затем букву. Если буква уже занята, она обменяется с выбранной категорией.'}</p>
      <div class="priority-mobile-tabs" aria-label="Категории приоритета">${tabs}</div>
      <section class="priority-mobile-picker" aria-label="Выберите приоритет: ${esc(activeLabel)}">
        <div class="priority-mobile-picker-head"><h3>${esc(activeLabel)}</h3><span>${esc(note)}</span></div>
        <div class="priority-mobile-options">${options}</div>
      </section>`;
  }

  function priorityMatrixHtml(plan) {
    const sum10 = plan.sum10;
    const columns = [
      { key: 'metatype', label: 'Метатип', note: plan.meta.name },
      { key: 'attributes', label: 'Атрибуты', note: '24 / 20 / 16 / 14 / 12' },
      { key: 'magic', label: plan.creation.type === 'technomancer' ? 'Резонанс' : 'Магия / Резонанс', note: creationTypeLabel(plan.creation.type) },
      { key: 'skills', label: 'Умения', note: 'очки / группы' },
      { key: 'resources', label: 'Ресурсы', note: 'стартовые нюйены' },
    ];
    return `<div class="priority-columns">
      ${columns.map(column => `<section class="priority-column">
        <div class="priority-column-head"><h3>${esc(column.label)}</h3><span>${esc(column.note)}</span></div>
        ${PRIORITY_LEVELS.map(level => {
          const option = priorityOption(column.key, level, plan);
          const selected = plan.priorities[column.key] === level;
          const optionSub = `${sum10 ? `${PRIORITY_POINT_COSTS[level]} очк. · ` : ''}${option.sub}`;
          return `<button class="priority-option${selected ? ' is-selected' : ''}${option.empty ? ' is-empty' : ''}${option.disabled ? ' is-unavailable' : ''}" type="button" data-action="set-priority" data-category="${column.key}" data-level="${level}" aria-pressed="${selected}" ${option.disabled ? 'disabled' : ''} title="${esc(option.title)}">
            <span class="priority-level">${level}</span>
            <span class="priority-main">${esc(option.main)}</span>
            <span class="priority-sub">${esc(optionSub)}</span>
          </button>`;
        }).join('')}
      </section>`).join('')}
    </div>`;
  }

  function creationTypePickerHtml(creation, showCost = false) {
    return `<div class="creation-type-grid" role="radiogroup" aria-label="Тип персонажа">
      ${CREATION_TYPES.map(type => {
        const cost = Object.prototype.hasOwnProperty.call(POINT_BUY_MAGIC_COST, type.id) ? POINT_BUY_MAGIC_COST[type.id] : 0;
        return `<button class="creation-type${creation.type === type.id ? ' is-selected' : ''}" type="button" role="radio" aria-checked="${creation.type === type.id}" data-action="set-creation-type" data-type="${type.id}" title="${esc(type.hint)}${showCost ? ` · ${cost} Кармы` : ''}">
          <strong>${esc(type.label)}</strong><span>${esc(type.hint)}</span>${showCost ? `<em class="creation-type-cost">${cost ? `${cost} Кармы` : '0 Кармы'}</em>` : ''}
        </button>`;
      }).join('')}
    </div>`;
  }

  function budgetTone(used, budget) {
    if (budget === null || budget === undefined) return 'incomplete';
    const remaining = budget - used;
    if (remaining < 0) return 'over';
    if (remaining === 0) return 'done';
    return 'under';
  }

  function budgetCardHtml(id, label, used, budget, formatValue, extraNote = '') {
    const hasBudget = budget !== null && budget !== undefined;
    const remaining = hasBudget ? budget - used : null;
    const tone = budgetTone(used, budget);
    const percent = hasBudget ? clamp(Math.round((used / Math.max(1, budget)) * 100), 0, 100) : 0;
    const badges = {
      incomplete: '<span class="badge">выберите приоритет</span>',
      over: '<span class="badge danger">перерасход</span>',
      done: '<span class="badge acid">точно</span>',
      under: '<span class="badge amber">есть запас</span>',
    };
    const foot = !hasBudget
      ? 'Назначьте приоритет в этой колонке.'
      : remaining < 0 ? `Перерасход: ${formatValue(Math.abs(remaining))}`
        : remaining === 0 ? 'Распределено полностью'
          : `Свободно: ${formatValue(remaining)}`;
    return `<div class="budget-card is-${tone}" data-budget="${id}" data-budget-used="${used}" data-budget-limit="${hasBudget ? budget : ''}">
      <div class="budget-card-top"><span class="micro">${esc(label)}</span>${badges[tone]}</div>
      <div class="budget-numbers"><strong>${formatValue(used)}</strong><span>/ ${hasBudget ? formatValue(budget) : '—'}</span></div>
      <div class="meter"><div class="meter-fill${tone === 'over' ? ' is-danger' : ''}" style="width:${percent}%"></div></div>
      <div class="budget-foot">${esc(foot)}${extraNote ? `<br>${extraNote}` : ''}</div>
    </div>`;
  }

  function compactCountersHtml(plan = computeCreationPlan()) {
    if (plan.method === 'pointbuy') return pointBuyCompactCountersHtml(plan);
    if (plan.method === 'life') return lifeCompactCountersHtml(plan);
    const entries = [
      { id: 'attributes', label: 'Атрибуты', used: plan.attributeSpent, limit: plan.attributeBudget, format: value => fmt(value) },
      { id: 'sap', label: 'Спец. атрибуты', used: plan.sapSpent, limit: plan.sapBudget, format: value => fmt(value) },
      { id: 'skills', label: 'Умения', used: plan.skillSpent, limit: plan.skillBudget ? plan.skillBudget.normal : null, format: value => fmt(value) },
      { id: 'knowledge', label: 'Знания и языки', used: plan.knowledgeSpent, limit: plan.knowledgeBudget, format: value => fmt(value) },
      { id: 'resources', label: 'Ресурсы', used: plan.resourceSpent, limit: plan.resourceBudget, format: value => fmtMoney(value) },
      { id: 'skillgroups', label: 'Группы умений', used: plan.groupSpent, limit: plan.skillBudget ? plan.skillBudget.group : null, format: value => fmt(value) },
    ];
    return `<div class="compact-budget-grid">${entries.map(entry => {
      const hasBudget = entry.limit !== null && entry.limit !== undefined;
      const tone = budgetTone(entry.used, entry.limit);
      const remaining = hasBudget ? entry.limit - entry.used : null;
      const percent = hasBudget ? clamp(Math.round((entry.used / Math.max(1, entry.limit)) * 100), 0, 100) : 0;
      const status = !hasBudget ? 'приоритет не задан' : tone === 'over' ? `перерасход ${entry.format(Math.abs(remaining))}` : tone === 'done' ? 'точно' : `свободно ${entry.format(remaining)}`;
      return `<div class="compact-budget is-${tone}" data-budget="${entry.id}" data-budget-used="${entry.used}" data-budget-limit="${hasBudget ? entry.limit : ''}" title="${esc(entry.label)}: ${esc(status)}">
        <div class="compact-budget-head"><span class="micro">${esc(entry.label)}</span><span class="compact-budget-status">${esc(status)}</span></div>
        <div class="compact-budget-numbers"><strong>${entry.format(entry.used)}</strong><span>/ ${hasBudget ? entry.format(entry.limit) : '—'}</span></div>
        <div class="meter compact-meter"><div class="meter-fill${tone === 'over' ? ' is-danger' : ''}" style="width:${percent}%"></div></div>
      </div>`;
    }).join('')}</div>`;
  }

  function pointBuyCompactCountersHtml(plan) {
    const groups = [
      { id: 'pb-metatype', label: 'Метатип', keys: ['metatype'] },
      { id: 'pb-attributes', label: 'Атрибуты', keys: ['attributes', 'edge', 'magic', 'resonance'] },
      { id: 'pb-skills', label: 'Умения', keys: ['skills', 'specializations'] },
      { id: 'pb-qualities', label: 'Качества', keys: ['qualities'] },
      { id: 'pb-magic', label: 'Магия', keys: ['magicQuality', 'spells', 'powers'] },
      { id: 'pb-gear', label: 'Снаряжение', keys: ['gear'] },
      { id: 'pb-contacts', label: 'Контакты', keys: ['contacts'] },
    ];
    return `<div class="compact-budget-grid">${groups.map(group => {
      const spent = plan.lines.filter(line => group.keys.includes(line.key)).reduce((sum, line) => sum + line.cost, 0);
      const percent = clamp(Math.round((spent / plan.budget) * 100), 0, 100);
      return `<div class="compact-budget is-under" data-budget="${group.id}" data-budget-used="${spent}" title="${esc(group.label)}: ${fmt(spent)} Кармы">
        <div class="compact-budget-head"><span class="micro">${esc(group.label)}</span><span class="compact-budget-status">${fmt(spent)} Кармы</span></div>
        <div class="compact-budget-numbers"><strong>${fmt(spent)}</strong><span>Кармы</span></div>
        <div class="meter compact-meter"><div class="meter-fill" style="width:${percent}%"></div></div>
      </div>`;
    }).join('')}</div>`;
  }

  function lifeCompactCountersHtml(plan) {
    return `<div class="compact-budget-grid">${(LIFE_DATA.stages || []).map(stage => {
      const ids = lifeStageSelectedIds(plan.life, stage);
      const selected = ids.map(lifeOptionById).filter(Boolean);
      const cost = selected.reduce((sum, option) => sum + num(option.cost), 0);
      const status = ids.length ? (stage.multiple ? `${ids.length} ${plural(ids.length, ['модуль', 'модуля', 'модулей'])}` : 'выбран') : (stage.required ? 'не выбран' : 'пропущено');
      return `<div class="compact-budget ${ids.length ? 'is-done' : 'is-incomplete'}" data-life-counter="${esc(stage.id)}">
        <div class="compact-budget-head"><span class="micro">${esc(stage.label)}</span><span class="compact-budget-status">${esc(status)}</span></div>
        <div class="compact-budget-numbers"><strong>${ids.length ? fmt(cost) : '—'}</strong><span>Кармы</span></div>
        <div class="meter compact-meter"><div class="meter-fill${ids.length ? ' is-done' : ''}" style="width:${ids.length ? 100 : 0}%"></div></div>
      </div>`;
    }).join('')}</div>
    <p class="save-note" style="margin-top:10px">Модули Жизни: ${fmt(plan.spent)} из ${fmt(plan.budget)} Кармы израсходовано${plan.age ? `, возраст — ${fmt(plan.age)} лет` : ''}. ${plan.complete ? 'Обязательные этапы и выборы готовы.' : 'Заполните обязательные этапы и выборы на вкладке «Создание».'}</p>`;
  }

  function renderKarmaBreakdownHtml(plan) {
    const items = [
      ['Стартовая Карма', `+${plan.karmaStart}`, ''],
      ['Недостатки', `+${plan.negativeUsable}`, plan.negativeRaw > 25 ? `дано ${plan.negativeRaw}, учтено максимум 25` : ''],
      ['Достоинства', `−${plan.positiveCost}`, ''],
      ['Метатип', `−${plan.metatypeKarmaCost}`, plan.metatypeKarmaCost ? 'доплата за вариант или метаразумного' : ''],
      ['Обмен в нюйены', `−${plan.conversion}`, plan.conversion ? `+${fmtMoney(plan.conversion * 2000)} к ресурсам` : ''],
    ];
    return `<div class="karma-breakdown">
      ${items.map(([label, value, note]) => `<div class="karma-item"><span class="micro">${esc(label)}</span><strong>${esc(value)}</strong>${note ? `<small>${esc(note)}</small>` : ''}</div>`).join('')}
      <div class="karma-item is-total"><span class="micro">Остаток Кармы</span><strong class="${plan.karmaBalance < 0 ? 'value-danger' : 'value-acid'}">${esc(plan.karmaBalance)}</strong><small>без учёта будущих покупок за Карму</small></div>
    </div>`;
  }

  function renderCreationCommon(plan) {
    const c = plan.creation;
    const assigned = plan.assignedCount;
    const hasPlan = assigned > 0;
    const sum10 = plan.sum10;
    const methodLabel = creationMethodLabel(c.method);
    const lead = sum10
      ? 'Потратьте 10 очков на приоритеты A–E: A = 4, B = 3, C = 2, D = 1, E = 0. Буквы можно повторять. Счётчики распределения и баланс Кармы — на вкладке «Персонаж».'
      : 'Распределите A–E между пятью колонками. Счётчики распределения и баланс Кармы переехали на вкладку «Персонаж» — они пересчитываются по текущему листу.';

    return `
      ${viewHead('Конструктор', 'Создание по приоритетам', lead, `<button class="btn" type="button" data-action="reset-creation-plan" ${hasPlan ? '' : 'disabled'}>${icon('close')} Сбросить приоритеты</button>`)}
      ${creationExampleGuideHtml()}

      <p class="creation-method-note">Способ создания: <strong>${esc(methodLabel)}</strong>${sum10 ? ' · 10 очков приоритетов' : ''}</p>

      <section class="panel">
        <div class="panel-head">
          <div><h2>Тип персонажа</h2><p>От типа зависит колонка «Магия / Резонанс»: маг получает заклинания, адепт — силы, техномант — Резонанс и комплексные формы.</p></div>
        </div>
        <div class="panel-body">
          ${creationTypePickerHtml(c)}
          <div class="creation-type-footer">
            <span>Тип можно поменять позже — несовместимый приоритет Магии сбросится.</span>
            <button class="btn btn-sm" type="button" data-jump="priority">К приоритетам ${icon('arrow')}</button>
          </div>
        </div>
      </section>

      <section class="panel mt-16" id="priorityPanel">
        <div class="panel-head">
          <div>
            <h2>Приоритеты <span class="badge ${plan.complete ? 'acid' : ''}">${assigned} из 5</span></h2>
            <p>${sum10 ? 'Потратьте ровно 10 очков на пять категорий: A = 4, B = 3, C = 2, D = 1, E = 0. Буквы можно повторять, но каждая категория выбирает приоритет только один раз.' : 'Каждая буква используется один раз. Нажмите на ячейку, чтобы назначить приоритет; если буква уже занята, колонки поменяются местами.'} Значения — из ОКП SR5 (PDF 71–72) и расширенных таблиц Run Faster (PDF 132–133).</p>
          </div>
        </div>
        <div class="panel-body flush">
          <div class="priority-context">Таблица для метатипа <strong>${esc(plan.meta.name)}</strong> · тип <strong>${esc(creationTypeLabel(c.type))}</strong>. Нажмите на вариант, чтобы применить его.</div>
          ${sum10 ? `<div class="priority-points${plan.prioritySpent === 10 ? ' is-done' : plan.prioritySpent > 10 ? ' is-over' : ''}" id="priorityPoints" data-priority-spent="${plan.prioritySpent}" data-priority-budget="10"><span>Очки приоритетов</span><strong>${plan.prioritySpent} / 10</strong></div>` : ''}
          <div class="priority-mobile">${priorityMobileHtml(plan)}</div>
          <div class="priority-scroll">${priorityMatrixHtml(plan)}</div>
          ${plan.complete ? `<div class="priority-next-step">
            <span><strong>${sum10 ? '10 очков приоритетов распределены.' : 'Приоритеты расставлены.'}</strong> Теперь распределите очки атрибутов, умений и ресурсов на вкладке «Персонаж».</span>
            <button class="btn btn-primary" type="button" data-nav="character" data-jump="attributes">К атрибутам ${icon('arrow')}</button>
          </div>` : ''}
          <p class="save-note" style="margin:12px 2px 0">${sum10 ? 'Буквы приоритетов можно повторять; каждая категория выбрана один раз, сумма — ровно 10 очков.' : 'Буквы приоритетов не повторяются.'} У приоритета метатипа в скобках — очки специальных атрибутов; для метавариантов, метаразумных и оборотней также указана доплата Кармой.</p>
        </div>
      </section>

      ${plan.warnings.length ? `<div id="creationWarnings">${warningBox(plan.warnings)}</div>` : ''}
    `;
  }

  function renderCreationKarmaPanel(plan) {
    const c = plan.creation;
    return `
      <section class="panel mt-16">
        <div class="panel-head">
          <div><h2>Карма на создание <span class="badge ${plan.karmaBalance < 0 ? 'danger' : 'acid'}">${plan.karmaBalance}</span></h2><p>25 стартовой Кармы, не более 25 от недостатков, не более 25 на достоинства. Здесь же — доплата за метатип и обмен Кармы на стартовые нюйены.</p></div>
        </div>
        <div class="panel-body">
          ${renderKarmaBreakdownHtml(plan)}
          <div class="form-grid mt-16">
            <label class="field"><span class="field-label">Перевести Карму в нюйены (0–10)</span><input class="input" type="number" data-num-bind="creation.karmaToNuyen" value="${esc(c.karmaToNuyen)}" min="0" max="10" step="1"></label>
            <div class="save-note" style="align-self:end;padding-bottom:7px">1 очко Кармы = 2 000 ¥. Максимум 10 очков Кармы дают +20 000 ¥ к бюджету ресурсов.</div>
          </div>
          <div class="save-note" style="margin-top:14px">В расчёт входят только качества, метатип и обмен в нюйены. Заклинания сверх бесплатных, фокусы, контакты, связывание духов и покупка очков силы мистического адепта за Карму требуют отдельного учёта.</div>
        </div>
      </section>`;
  }

  function renderCreationPriority(plan) {
    return `${renderCreationCommon(plan)}${renderCreationKarmaPanel(plan)}`;
  }

  function renderCreationSumToTen(plan) {
    return `${renderCreationCommon(plan)}${renderCreationKarmaPanel(plan)}`;
  }

  function renderCreation() {
    const plan = computeCreationPlan();
    if (plan.method === 'life') return renderLifeModulesCreation(plan);
    if (plan.method === 'pointbuy') return renderPointBuyCreation(plan);
    return plan.sum10 ? renderCreationSumToTen(plan) : renderCreationPriority(plan);
  }

  function lifeOptionButtonHtml(option, selected, multiple = false) {
    return `<button class="life-option${selected ? ' is-selected' : ''}" type="button" role="${multiple ? 'checkbox' : 'radio'}" aria-checked="${selected}" data-action="select-life-module" data-life-stage="${esc(option.stage)}" data-life-option="${esc(option.id)}">
      <span class="life-option-title">${esc(option.title)}</span>
      <span class="life-option-summary">${esc(lifeSummaryShort(option, 3))}</span>
    </button>`;
  }

  function lifeActiveSkillNames() {
    const seen = new Set();
    return (DATA.skills || []).filter(skill => {
      const key = norm(skill.name);
      if (isKnowledgeSkill(skill) || seen.has(key)) return false;
      seen.add(key);
      return true;
    }).map(skill => skill.name);
  }

  function lifePoolStatusHtml(choice, value) {
    const distributed = lifePoolValues(choice, value);
    const total = Object.values(distributed).reduce((sum, amount) => sum + amount, 0);
    const issue = lifeChoiceIssue(choice, value);
    const status = issue
      ? issue
      : `Готово: распределено ${total} из ${choice.total}${choice.type === 'skillPool' ? `, не более ${choice.max} на навык` : ''}.`;
    return `<p class="life-pool-status${issue ? ' is-warning' : ''}">${esc(status)}</p>`;
  }

  function lifeSkillPoolRowHtml(option, choice, name, amount, usedNames, isNew = false) {
    const names = lifeActiveSkillNames();
    const currentName = isNew ? '' : name;
    const options = names.map(candidate => `<option value="${esc(candidate)}"${candidate === currentName ? ' selected' : ''}${usedNames.has(candidate) && candidate !== currentName ? ' disabled' : ''}>${esc(candidate)}</option>`).join('');
    const nameAttrs = isNew ? 'data-life-pool-new="1"' : `data-life-pool-name="${esc(name)}"`;
    const pointsAttrs = isNew ? 'data-life-pool-points-new="1"' : `data-life-pool-points data-life-pool-name="${esc(name)}"`;
    const controlAttrs = `data-life-option="${esc(option.id)}" data-life-choice-id="${esc(choice.id)}"`;
    return `<div class="life-pool-row"${isNew ? ' data-life-pool-row="new"' : ''}>
      <select class="input" data-life-pool-skill ${controlAttrs} ${nameAttrs} aria-label="${isNew ? 'Добавить навык в пул' : 'Навык в пуле'}">
        <option value="">${isNew ? '— добавить навык —' : '— выберите —'}</option>${options}
      </select>
      <input class="input num-field" type="number" ${controlAttrs} ${pointsAttrs} min="${isNew ? 1 : 0}" max="${esc(choice.max || 99)}" value="${isNew ? 1 : amount}" aria-label="Ранги навыка">
    </div>`;
  }

  function lifePoolControlHtml(option, choice, value) {
    const label = esc(choice.label);
    if (choice.type === 'knowledgePool') {
      const distributed = lifePoolValues(choice, value);
      const rows = (choice.items || []).map(item => `<label class="life-pool-item">
        <span>${esc(item)}</span>
        <input class="input num-field" type="number" data-life-pool-item="${esc(item)}" data-life-option="${esc(option.id)}" data-life-choice-id="${esc(choice.id)}" min="0" max="${esc(choice.max || 9)}" value="${distributed[item] || 0}" aria-label="${esc(item)}">
      </label>`).join('');
      return `<div class="field life-choice life-pool-field">
        <span class="field-label">${label}</span>
        ${choice.hint ? `<p class="life-pool-hint">${esc(choice.hint)}</p>` : ''}
        <div class="life-pool-grid">${rows}</div>
        ${lifePoolStatusHtml(choice, value)}
      </div>`;
    }
    const distributed = lifePoolValues(choice, value);
    const usedNames = new Set(Object.keys(distributed));
    const rows = Object.entries(distributed).map(([name, amount]) => lifeSkillPoolRowHtml(option, choice, name, amount, usedNames)).join('');
    return `<div class="field life-choice life-pool-field">
      <span class="field-label">${label}</span>
      <div class="life-pool-rows">${rows}${lifeSkillPoolRowHtml(option, choice, '', 1, usedNames, true)}</div>
      ${lifePoolStatusHtml(choice, value)}
    </div>`;
  }

  function lifeChoiceControlHtml(option, choice, value) {
    if (choice.type === 'knowledgePool' || choice.type === 'skillPool') return lifePoolControlHtml(option, choice, value);
    const label = esc(choice.label);
    const attrs = `data-life-choice data-life-option="${esc(option.id)}" data-life-choice-id="${esc(choice.id)}"`;
    const hasOptions = Array.isArray(choice.options) && choice.options.length > 0;
    if (hasOptions) {
      const options = `<option value=""${value ? '' : ' selected'}>— выберите —</option>` + choice.options.map(candidate => {
        const text = choice.type === 'attr' ? (ATTR_LABELS[candidate] || candidate) : candidate;
        return `<option value="${esc(candidate)}"${String(candidate) === String(value) ? ' selected' : ''}>${esc(text)}</option>`;
      }).join('');
      return `<label class="field life-choice"><span class="field-label">${label}</span><select class="input" ${attrs}>${options}</select></label>`;
    }
    return `<label class="field life-choice"><span class="field-label">${label}</span><input class="input" type="text" value="${esc(value || '')}" ${attrs} autocomplete="off" placeholder="Введите значение"></label>`;
  }

  function lifeSelectedPanelHtml(option, stageId, plan, multiple = false) {
    if (!option) return '';
    const values = plan.life.choices?.[option.id] || {};
    const fields = (option.choices || []).map(choice =>
      lifeChoiceControlHtml(option, choice, values[choice.id] ?? '')
    ).join('');
    return `<div class="life-current">
      <div class="life-current-head">
        <div><span class="micro">Выбранный модуль</span><strong>${esc(option.title)}</strong></div>
        <button class="link-btn" type="button" data-action="clear-life-module" data-life-stage="${esc(stageId)}"${multiple ? ` data-life-option="${esc(option.id)}"` : ''}>${multiple ? 'Убрать модуль' : 'Убрать выбор'}</button>
      </div>
      ${fields ? `<div class="life-choice-grid">${fields}</div>` : ''}
    </div>`;
  }

  function lifeStagePanelHtml(stage, index, plan) {
    const options = lifeStageOptions(stage.id);
    const selectedIds = lifeStageSelectedIds(plan.life, stage);
    const multiple = Boolean(stage.multiple);
    let optionsHtml = '';
    if (stage.id === 'nationality') {
      optionsHtml = `<div class="life-country-grid">${LIFE_DATA.nationalities.map(country => {
        const regions = options.filter(option => option.group === country.name);
        return `<div class="life-country">
          <div class="life-country-head"><strong>${esc(country.name)}</strong><small>${esc(country.fullName || '')}</small></div>
          <div class="life-region-list" role="radiogroup" aria-label="${esc(country.name)} — регион или демография">${regions.map(option => lifeOptionButtonHtml(option, selectedIds.includes(option.id))).join('')}</div>
        </div>`;
      }).join('')}</div>`;
    } else {
      const groups = new Map();
      const ungrouped = [];
      for (const option of options) {
        if (option.parentId) {
          if (!groups.has(option.parentId)) groups.set(option.parentId, { title: option.parentTitle || option.title, options: [] });
          groups.get(option.parentId).options.push(option);
        } else {
          ungrouped.push(option);
        }
      }
      const cards = list => `<div class="life-module-grid" role="${multiple ? 'group' : 'radiogroup'}" aria-label="${esc(stage.label)}">${list.map(option => lifeOptionButtonHtml(option, selectedIds.includes(option.id), multiple)).join('')}</div>`;
      const pieces = [];
      if (ungrouped.length) pieces.push(cards(ungrouped));
      for (const group of groups.values()) {
        const isOpen = group.options.some(option => selectedIds.includes(option.id));
        const first = group.options[0];
        const years = num(first.years, 0);
        const yearsLabel = years ? ([2, 3, 4].includes(years) ? `${years} года` : `${years} лет`) : '';
        const meta = `${group.options.length} ${plural(group.options.length, ['направление', 'направления', 'направлений'])} · ${fmt(first.cost)} Кармы${yearsLabel ? ` · ${yearsLabel}` : ''}`;
        pieces.push(`<details class="life-variant-group"${isOpen ? ' open' : ''}>
          <summary><span class="life-variant-title">${esc(group.title)}</span><span class="life-variant-meta">${esc(meta)}</span></summary>
          <div class="life-variant-body">${cards(group.options)}</div>
        </details>`);
      }
      optionsHtml = pieces.join('');
    }
    const selectedPanels = selectedIds.map(id => options.find(option => option.id === id)).filter(Boolean)
      .map(option => lifeSelectedPanelHtml(option, stage.id, plan, multiple)).join('');
    const badge = stage.id === 'education' ? 'Необязательно · 40–115 Кармы'
      : stage.id === 'career' ? '100 Кармы за модуль'
      : `${fmt(stage.cost)} Кармы`;
    return `<section class="panel life-stage" id="lifeStage-${esc(stage.id)}" data-life-stage-panel="${esc(stage.id)}">
      <div class="panel-head">
        <div>
          <h2><span class="life-stage-step">${String(index + 1).padStart(2, '0')}</span>${esc(stage.label)} <span class="badge">${esc(badge)}</span></h2>
          <p>${esc(stage.hint)}</p>
        </div>
      </div>
      <div class="panel-body">
        ${optionsHtml}
        ${selectedPanels}
      </div>
    </section>`;
  }

  function renderLifeModulesCreation(plan) {
    const progress = clamp(Math.round((plan.spent / plan.budget) * 100), 0, 100);
    const stagePanels = (LIFE_DATA.stages || []).map((stage, index) => lifeStagePanelHtml(stage, index, plan)).join('');
    const afterModules = LIFE_BUDGET - plan.moduleSpent;
    const remainder = plan.remainder;
    return `
      ${viewHead('Конструктор', 'Создание: Модули Жизни', '750 Кармы на биографию: национальность и регион, детство, юность, дальнейшее образование, реальная жизнь и добор за остаток Кармы. Модули дают атрибуты, умения, знания, языки и качества. Способ фиксируется за листом.', '')}
      ${creationExampleGuideHtml()}
      <p class="creation-method-note">Способ создания: <strong>Модули Жизни</strong> · 750 Кармы</p>

      <section class="panel life-budget${plan.remaining < 0 ? ' is-over' : ''}" id="lifeBudget" data-life-spent="${plan.spent}" data-life-budget="${plan.budget}" data-life-remaining="${plan.remaining}">
        <div class="panel-body">
          <div class="life-budget-head">
            <span>Израсходовано</span>
            <strong>${fmt(plan.spent)} / ${fmt(plan.budget)} Кармы</strong>
            <span>${plan.remaining >= 0 ? `Осталось ${fmt(plan.remaining)} Кармы` : `Перерасход ${fmt(-plan.remaining)} Кармы`}</span>
          </div>
          <div class="meter"><div class="meter-fill${plan.remaining < 0 ? ' is-danger' : ''}" style="width:${progress}%"></div></div>
          <p class="save-note">В бюджет входят метатип, качество магического пути и выбранные модули; ниже — добор за остаток Кармы по правилам развития SR5. В игру переносится не более 7 неиспользованных Кармы. Возраст: ${plan.age ? `${fmt(plan.age)} лет` : 'пока не определён'}.</p>
        </div>
      </section>
      ${plan.warnings.length ? warningBox(plan.warnings) : ''}

      <section class="panel">
        <div class="panel-head"><div><h2>Путь и Магия</h2><p>Модули Жизни не выдают Магию или Резонанс. Купите качество пути за Карму — оно уже учтено в бюджете; Магия или Резонанс начинаются с 1.</p></div></div>
        <div class="panel-body">${creationTypePickerHtml(plan.creation, true)}</div>
      </section>

      <div class="life-stages">${stagePanels}</div>

      <section class="panel life-remainder" id="lifeRemainder">
        <div class="panel-head"><div><h2>Остаток Кармы <span class="badge ${plan.remaining < 0 ? 'danger' : 'acid'}">${fmt(afterModules)} после модулей</span></h2><p>Добор сверх модульной базы: атрибуты, умения, специализации, качества, заклинания, силы, снаряжение и контакты. Строки ведут в разделы листа.</p></div></div>
        <div class="panel-body">
          <div class="point-buy-lines">${remainder.lines.map(pointBuyLineHtml).join('')}</div>
          <div class="point-buy-total"><span>Добор</span><strong>${fmt(remainder.total)} Кармы</strong><span>${plan.remaining >= 0 ? `Осталось ${fmt(plan.remaining)}` : `Перерасход ${fmt(-plan.remaining)}`}</span></div>
          <p class="save-note">Бесплатные пулы: знания и языки — ${fmt(plan.knowledgeSpent)} / ${fmt(plan.knowledgeBudget)}; контакты — ${fmt(remainder.contactTotal)} / ${fmt(remainder.contactFree)}. Модульные знания и языки не расходуют пул; контакты сверх бесплатного пула учтены в доборе. Непотраченные 7 Кармы переносятся в игру; всё, что сверх них, сгорает. Изменение состава модулей пересобирает бонусы и сбрасывает ручные покупки.</p>
        </div>
      </section>

      <div class="point-buy-actions">
        <button class="btn btn-primary" type="button" data-nav="character" data-jump="attributes">К атрибутам ${icon('arrow')}</button>
        <button class="btn" type="button" data-nav="skills">Умения</button>
        <button class="btn" type="button" data-nav="qualities">Качества</button>
        <button class="btn" type="button" data-nav="magic">Магия</button>
        <button class="btn" type="button" data-nav="gear">Снаряжение</button>
      </div>
      <p class="save-note point-buy-unknown">Цены добора — правила развития SR5. Комплексные формы и фокусы в этот реестр пока не входят — их нужно учитывать отдельно.</p>`;
  }

  function pointBuyLineHtml(line) {
    const cost = line.cost;
    const costText = cost < 0 ? `−${fmt(Math.abs(cost))}` : fmt(cost);
    const actionAttrs = line.action
      ? ` data-nav="${esc(line.action)}"${line.jump ? ` data-jump="${esc(line.jump)}"` : ''}`
      : '';
    return `<article class="point-buy-line${cost < 0 ? ' is-credit' : ''}" data-pointbuy-line="${esc(line.key)}" data-pointbuy-cost="${cost}">
      <div class="point-buy-line-copy"><strong>${esc(line.label)}</strong><small>${esc(line.detail)}</small></div>
      <div class="point-buy-line-number"><strong>${costText}</strong><span>Кармы</span></div>
      ${line.action ? `<button class="btn btn-sm point-buy-line-go" type="button"${actionAttrs}>${esc(line.actionLabel || 'Перейти')} ${icon('arrow')}</button>` : ''}
    </article>`;
  }

  function renderPointBuyCreation(plan) {
    const c = plan.creation;
    const progress = clamp(Math.round((plan.spent / plan.budget) * 100), 0, 100);
    return `
      ${viewHead('Конструктор', 'Создание: Покупка за Очки', '800 Кармы на всё: метатип, атрибуты, умения, качества, магию и снаряжение. Повышения покупаются по правилам развития SR5; знания, языки и контакты сохраняют бесплатные пулы. Остаток Кармы после создания не переносится в игру.', '')}
      ${creationExampleGuideHtml()}
      <p class="creation-method-note">Способ создания: <strong>Покупка за Очки</strong> · 800 Кармы</p>

      <section class="panel point-buy-budget${plan.remaining < 0 ? ' is-over' : plan.remaining === 0 ? ' is-done' : ''}" id="pointBuyBudget" data-pointbuy-spent="${plan.spent}" data-pointbuy-budget="${plan.budget}" data-pointbuy-remaining="${plan.remaining}">
        <div class="panel-body">
          <div class="point-buy-budget-head">
            <span>Израсходовано</span>
            <strong>${fmt(plan.spent)} / ${fmt(plan.budget)} Кармы</strong>
            <span>${plan.remaining >= 0 ? `Осталось ${fmt(plan.remaining)} Кармы` : `Перерасход ${fmt(-plan.remaining)} Кармы`}</span>
          </div>
          <div class="meter"><div class="meter-fill${plan.remaining < 0 ? ' is-danger' : ''}" style="width:${progress}%"></div></div>
          <p class="save-note">Остаток Кармы после создания сгорает. На снаряжение можно потратить не более ${POINT_BUY_MAX_NUYEN_KARMA} Кармы — это ${fmtMoney(POINT_BUY_MAX_NUYEN_KARMA * POINT_BUY_NUYEN_PER_KARMA)}.</p>
        </div>
      </section>
      ${plan.warnings.length ? warningBox(plan.warnings) : ''}

      <section class="panel point-buy-metatype-panel" id="pointBuyMetatypePanel">
        <div class="panel-head">
          <div><h2>Метатип <span class="badge acid">${fmt(plan.metatypeCost)} Кармы</span></h2><p>Выберите метатип прямо здесь: в списке показана стоимость каждого из ${DATA.metatypes.length} вариантов. Она уже входит в 800 Кармы; после выбора обновятся минимумы атрибутов, Грани и строка реестра.</p></div>
        </div>
        <div class="panel-body">${metatypePickerHtml(state.character)}</div>
      </section>

      <section class="panel">
        <div class="panel-head"><div><h2>Путь и Магия</h2><p>Качество пути покупается за Карму: Маг — 30, Мистический адепт — 35, Аспектный маг — 15, Адепт — 20, Техномант — 15. Магия или Резонанс после покупки начинаются с 1.</p></div></div>
        <div class="panel-body">${creationTypePickerHtml(c, true)}</div>
      </section>

      <section class="panel mt-16">
        <div class="panel-head"><div><h2>Реестр покупок <span class="badge ${plan.remaining < 0 ? 'danger' : 'acid'}">${fmt(plan.spent)} / ${fmt(plan.budget)}</span></h2><p>Каждая строка ведёт в раздел, где она редактируется. Цены — из Run Faster, стр. 73–74, и правил развития SR5.</p></div></div>
        <div class="panel-body">
          <div class="point-buy-lines">${plan.lines.map(pointBuyLineHtml).join('')}</div>
          <div class="point-buy-total"><span>Итого</span><strong>${fmt(plan.spent)} Кармы</strong><span>${plan.remaining >= 0 ? `Осталось ${fmt(plan.remaining)}` : `Перерасход ${fmt(-plan.remaining)}`}</span></div>
          <p class="save-note">Бесплатные пулы: знания и языки — ${fmt(plan.knowledgeSpent)} / ${fmt(plan.knowledgeBudget)}; контакты — ${fmt(plan.contactTotal)} / ${fmt(plan.contactFree)} очков. Всё, что сверх бесплатного пула контактов, уже добавлено в реестр.</p>
        </div>
      </section>

      <div class="point-buy-actions">
        <button class="btn btn-primary" type="button" data-nav="character" data-jump="attributes">К атрибутам ${icon('arrow')}</button>
        <button class="btn" type="button" data-nav="skills">Умения</button>
        <button class="btn" type="button" data-nav="qualities">Качества</button>
        <button class="btn" type="button" data-nav="magic">Магия</button>
        <button class="btn" type="button" data-nav="gear">Снаряжение</button>
      </div>
      <p class="save-note point-buy-unknown">Вкладки «Матрица» и «Транспорт» тоже входят в снаряжение. Комплексные формы и фокусы в этот реестр пока не входят — их нужно учитывать отдельно.</p>
    `;
  }

  // -----------------------------------------------------------------------
  // Skills
  // -----------------------------------------------------------------------

  function skillsTableHtml() {
    const ch = state.character;
    const query = norm(state.ui.skillFilter);
    const d = getDerived();
    const rows = ch.skills.filter(skill => {
      if (!query) return true;
      return norm(`${skill.name} ${skill.spec || ''} ${attrLabelForSkill(skill)} ${skillSummaryFor(skill)}`).includes(query);
    });
    if (!ch.skills.length) {
      return emptyState('skills', 'Пока нет навыков', 'Выберите навык из книги в списке «Добавить навык» сверху. После добавления рейтинг, специализацию и бросок можно менять прямо в строке.', pickerTrigger('Добавить навык', 'skill', 'Добавить навык'));
    }
    if (!rows.length) {
      return emptyState('search', 'Ничего не найдено', `По запросу «${state.ui.skillFilter}» навыков нет. Измените поиск или очистите строку.`);
    }
    const tableRows = rows.map(skill => {
      const groupRating = skillGroupRatingFor(skill);
      const effectiveRating = Math.max(num(skill.rating), groupRating);
      const groupHint = skillGroupNamesFor(skill);
      const pool = Math.max(0, skillAttributeValue(skill) + effectiveRating - d.woundPenalty);
      const hasSpec = Boolean((skill.spec || '').trim());
      const special = skill.special === 'magic' || skill.special === 'resonance';
      const summary = skillSummaryFor(skill);
      return `<tr class="skill-row" data-skill-row="${esc(skill.uid)}">
        <td data-label="Навык">
          <div class="skill-name">
            <strong>${esc(skill.name)}</strong>
            ${special ? `<div><span class="badge ${skill.special === 'magic' ? 'violet' : 'cyan'}">${skill.special === 'magic' ? 'Магия' : 'Резонанс'}</span></div>` : ''}
            ${groupHint.length ? `<div><span class="badge amber" title="Рейтинг берётся из группы умений">Группа: ${esc(groupHint.join(', '))}</span></div>` : ''}
          </div>
        </td>
        <td data-label="Атрибут"><span class="badge ${special ? 'violet' : 'cyan'}">${esc(attrLabelForSkill(skill))}</span></td>
        <td data-label="Рейтинг"><input class="input table-input" type="number" data-arr="skills" data-uid="${esc(skill.uid)}" data-key="rating" value="${esc(skill.rating)}" min="0" max="13" step="1" aria-label="Рейтинг навыка ${esc(skill.name)}"></td>
        <td data-label="Специализация"><input class="input skill-spec-input" type="text" data-arr="skills" data-uid="${esc(skill.uid)}" data-key="spec" value="${esc(skill.spec || '')}" placeholder="Специализация (если есть)" aria-label="Специализация навыка ${esc(skill.name)}"></td>
        <td data-label="Бросок"><div class="skill-pool"><strong>${pool}</strong><small>куб.</small>${hasSpec ? `<span class="skill-special">+2 → ${pool + 2}</span>` : ''}</div></td>
        <td data-label="Удалить"><button class="icon-btn is-danger" type="button" data-action="remove-row" data-arr="skills" data-uid="${esc(skill.uid)}" aria-label="Удалить навык ${esc(skill.name)}" title="Удалить">${icon('trash')}</button></td>
      </tr>${summary ? `<tr class="skill-description-row"><td colspan="6"><details class="skill-description"><summary>Что делает навык</summary><p>${esc(summary)}</p></details></td></tr>` : ''}`;
    }).join('');
    return `<div class="table-wrap"><table class="sheet-table skills-table">
      <thead><tr><th>Навык</th><th>Атрибут</th><th>Рейтинг</th><th>Специализация</th><th>Бросок</th><th></th></tr></thead>
      <tbody>${tableRows}</tbody>
    </table></div>`;
  }

  function renderSkills() {
    const ch = state.character;
    const d = getDerived();
    let maxPool = 0;
    let topSkill = '';
    for (const skill of ch.skills) {
      const pool = Math.max(0, skillAttributeValue(skill) + effectiveSkillRating(skill) + ((skill.spec || '').trim() ? 2 : 0) - d.woundPenalty);
      if (pool > maxPool) {
        maxPool = pool;
        topSkill = skill.name;
      }
    }
    return `
      ${viewHead('Умения', 'Навыки', 'Бросок навыка = связанный атрибут + эффективный рейтинг − штраф от ран. Если навык входит в группу, берётся больший из личного рейтинга и рейтинга группы. Специализация добавляет +2 кубика, когда она применима; прочие штрафы вносит мастер.', pickerTrigger('Добавить навык', 'skill', 'Добавить навык'))}
      <section class="panel">
        <div class="panel-head">
          <div>
            <h2>Активные умения <span class="badge">${ch.skills.length} ${plural(ch.skills.length, ['навык', 'навыка', 'навыков'])}</span></h2>
            <p>Навыки с пометкой «Магия» или «Резонанс» считают бросок от специального атрибута. Группа умений даёт рейтинг всем своим участникам, но не тратит очки личных рейтингов.</p>
          </div>
          <div class="toolbar">
            ${d.woundPenalty ? `<span class="badge pink" title="Штраф от физического или оглушающего урона уже вычтен из пулов">Раны: −${d.woundPenalty}</span>` : ''}
            ${topSkill ? `<span class="badge acid" title="С учётом специализации">Максимум: ${maxPool} куб. · ${esc(topSkill)}</span>` : ''}
            <div class="input-wrap">${icon('search')}<input class="input" id="skillFilter" type="search" placeholder="Поиск по навыкам…" value="${esc(state.ui.skillFilter)}" aria-label="Поиск по навыкам" autocomplete="off"></div>
          </div>
        </div>
        <div class="panel-body flush" id="skillsBody">${skillsTableHtml()}</div>
      </section>
      ${skillGroupsSectionHtml()}`;
  }

  function skillGroupRowHtml(group) {
    const members = Array.isArray(group.skills) ? group.skills : [];
    return `<article class="skill-group-row" data-skill-group-uid="${esc(group.uid)}">
      <div class="skill-group-main">
        <div class="skill-group-title"><strong>${esc(group.name)}</strong><span class="badge">Группа умений</span>${sourceBadge(group)}</div>
        <div class="chip-row" style="margin-top:7px">${members.map(name => `<span class="badge">${esc(name)}</span>`).join('')}</div>
        <p class="skill-group-hint">Общий рейтинг группы применяется ко всем умениям выше. Если у навыка личный рейтинг больше, в броске используется он.</p>
      </div>
      <div class="skill-group-side">
        <label class="mini-field">Рейтинг группы<input class="input num-field" type="number" data-arr="skillGroups" data-uid="${esc(group.uid)}" data-key="rating" value="${esc(group.rating)}" min="0" max="13" step="1" aria-label="Рейтинг группы ${esc(group.name)}"></label>
        <button class="icon-btn is-danger" type="button" data-action="remove-row" data-arr="skillGroups" data-uid="${esc(group.uid)}" aria-label="Удалить группу ${esc(group.name)}" title="Удалить">${icon('trash')}</button>
      </div>
    </article>`;
  }

  function skillGroupsSectionHtml() {
    const groups = state.character.skillGroups || [];
    return `<section class="panel mt-16" id="skillGroupsPanel">
      <div class="panel-head">
        <div>
          <h2>Группы умений <span class="badge">${groups.length}</span></h2>
          <p>Группа добавляет всех своих участников в таблицу навыков. Её рейтинг действует как общий рейтинг для участников; при покупке отдельного рейтинга выше группового в броске используется больший. Очки групп считаются отдельно от личных очков навыков.</p>
        </div>
        ${pickerTrigger('Добавить группу', 'skillgroup', 'Добавить группу умений')}
      </div>
      <div class="panel-body ${groups.length ? 'flush' : ''}">
        ${groups.length ? `<div class="skill-group-list">${groups.map(skillGroupRowHtml).join('')}</div>` : emptyState('skills', 'Групп умений пока нет', 'Например, «Атлетика» сразу даст рейтинг Гимнастике, Бегу и Плаванию. Участники группы появятся в таблице навыков; их личный рейтинг можно поднять отдельно.', `<button class="btn btn-sm" type="button" data-action="open-picker" data-kinds="skillgroup" data-picker-title="Добавить группу умений">${icon('plus')} Выбрать группу</button>`)}
      </div>
    </section>`;
  }

  // -----------------------------------------------------------------------
  // Qualities
  // -----------------------------------------------------------------------

  function qualityValueHtml(q) {
    const levels = qualityLevels(q);
    const levelLabel = q.costMode === 'perLevel' ? 'ур.' : 'вар.';
    const levelControl = levels.length > 1
      ? `<label class="mini-field">Уровень / вариант<select class="input" data-arr="qualities" data-uid="${esc(q.uid)}" data-key="rating" aria-label="Уровень качества ${esc(q.name)}">${levels.map(level => `<option value="${esc(level.value)}"${num(level.value) === num(q.rating, 1) ? ' selected' : ''}>${esc(level.label)}</option>`).join('')}</select></label>`
      : '';
    const summary = q.summary || '';
    return `<div class="quality-row" data-quality-uid="${esc(q.uid)}">
      <div class="quality-row-top">
        <div class="quality-row-copy">
          <p class="quality-row-name">${esc(q.name)}</p>
          <div class="quality-row-meta">${sourceBadge(q)}${levels.length > 1 ? `<span class="badge">${levels.length} ${levelLabel}</span>` : ''}<span class="quality-cost-badge">${fmt(qualityValue(q))} Кармы</span></div>
        </div>
        <button class="icon-btn is-danger" type="button" data-action="remove-row" data-arr="qualities" data-uid="${esc(q.uid)}" aria-label="Удалить качество ${esc(q.name)}" title="Удалить">${icon('trash')}</button>
      </div>
      <div class="quality-row-controls">
        ${levelControl}
        <input class="note-input" type="text" data-arr="qualities" data-uid="${esc(q.uid)}" data-key="note" value="${esc(q.note || '')}" placeholder="Уточнение: атрибут, дух, кодекс…" aria-label="Примечание к качеству ${esc(q.name)}">
      </div>
      ${summary ? `<details class="quality-effect"><summary>Что делает</summary><p>${esc(summary)}</p></details>` : ''}
    </div>`;
  }

  function qualitiesColumnHtml(polarity) {
    const ch = state.character;
    const items = ch.qualities.filter(q => q.polarity === polarity);
    const total = items.reduce((sum, q) => sum + qualityValue(q), 0);
    const positive = polarity === 'positive';
    const pickerTitle = positive ? 'Добавить достоинство' : 'Добавить недостаток';
    return `<section class="quality-col ${polarity}">
      <div class="quality-col-head">
        <div><h3 class="quality-col-title">${positive ? 'Достоинства' : 'Недостатки'} <span class="badge">${items.length}</span></h3></div>
        <div class="quality-col-side">
          <span class="quality-col-points">${positive ? '−' : '+'}${fmt(total)} Кармы</span>
          <button class="btn btn-sm" type="button" data-action="open-picker" data-kinds="quality" data-picker-title="${pickerTitle}" data-polarity="${polarity}" data-polarity-lock="true">${icon('plus')} Добавить</button>
        </div>
      </div>
      ${items.length ? `<div class="quality-list">${items.map(qualityValueHtml).join('')}</div>` : emptyState('quality', positive ? 'Нет достоинств' : 'Нет недостатков', positive ? 'Плюсы персонажа: качества, которые дают преимущества и стоят Кармы.' : 'Минусы характера и тела: за них персонаж получает Карму.', `<button class="btn btn-sm" type="button" data-action="open-picker" data-kinds="quality" data-picker-title="${pickerTitle}" data-polarity="${polarity}" data-polarity-lock="true">${icon('plus')} Выбрать из книг</button>`)}
    </section>`;
  }

  function renderQualities() {
    const ch = state.character;
    const positive = ch.qualities.filter(q => q.polarity === 'positive').reduce((sum, q) => sum + qualityValue(q), 0);
    const negative = ch.qualities.filter(q => q.polarity === 'negative').reduce((sum, q) => sum + qualityValue(q), 0);
    return `
      ${viewHead('Характер и цена', 'Качества', 'Достоинства тратят Карму, недостатки возвращают её персонажу. Стоимость фиксирована по книге; для качеств с уровнями или вариантами выберите подходящий в карточке. Добавляйте качества кнопками в нужной колонке — достоинства и недостатки не смешиваются.')}
      <section class="panel">
        <div class="panel-head">
          <div><h2>Баланс качеств</h2><p>Достоинства: <strong class="value-acid">−${fmt(positive)} Кармы</strong>. Недостатки: <strong style="color:var(--pink)">+${fmt(negative)} Кармы</strong>. Эти числа справочные: итоговый бюджет Кармы — на вкладке «Персонаж».</p></div>
          <span class="badge ${positive > negative ? 'amber' : 'acid'}">${positive > negative ? 'нужно покрыть Кармой' : 'есть запас'}</span>
        </div>
        <div class="panel-body">
          <div class="quality-grid">
            ${qualitiesColumnHtml('positive')}
            ${qualitiesColumnHtml('negative')}
          </div>
        </div>
      </section>`;
  }

  function fmtAuto(value, digits = 3) {
    return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: digits }).format(num(value));
  }

  function gradeOptions(selected) {
    return Object.entries(GRADES).map(([id, grade]) => `<option value="${id}"${id === selected ? ' selected' : ''}>${esc(grade.label)}</option>`).join('');
  }

  // -----------------------------------------------------------------------
  // Gear: weapons and armor
  // -----------------------------------------------------------------------

  function wirelessControlHtml(entry, arr) {
    const online = entry.wireless !== false;
    return `<button class="wireless-chip ${online ? 'is-online' : 'is-offline'}" type="button" data-action="toggle-wireless" data-arr="${esc(arr)}" data-uid="${esc(entry.uid)}" aria-pressed="${online}" title="${online ? 'Беспроводной онлайн — беспроводные бонусы активны' : 'Офлайн — беспроводные бонусы недоступны'}">${online ? 'Онлайн' : 'Офлайн'}</button>`;
  }

  function wirelessNoteHtml(entry) {
    return entry.wireless === false
      ? '<div class="save-note wireless-note">Офлайн: беспроводные бонусы недоступны.</div>'
      : '<div class="save-note wireless-note"></div>';
  }

  function weaponPoolHtml(entry) {
    const pool = weaponDicePool(entry);
    return `<div class="weapon-pool-row"><span class="badge">${esc(pool.skillName)}</span><strong>${pool.pool}к6</strong><small>${esc(pool.attrLabel)} ${fmt(pool.attr)} + рейтинг ${fmt(pool.rating)}${pool.wound ? ` − ${pool.wound}` : ''}</small>${pool.hasSpec ? '<small>+2 со специализацией</small>' : ''}</div>`;
  }

  function weaponCardHtml(entry) {
    return `<article class="item-card" data-item-uid="${esc(entry.uid)}">
      <div class="item-head">
        <div class="item-heading">
          <h3 class="item-title">${esc(entry.name)}</h3>
          <div class="chip-row" style="margin-top:6px">
            <span class="badge">${esc(entry.group || 'Оружие')}</span>
            ${sourceBadge(entry)}
          </div>
        </div>
        <div class="item-actions">
          ${wirelessControlHtml(entry, 'weapons')}
          <button class="btn btn-sm" type="button" data-action="edit-weapon" data-uid="${esc(entry.uid)}" aria-label="Модификации оружия ${esc(entry.name)}">${icon('wrench')} Модификации</button>
          <button class="icon-btn is-danger" type="button" data-action="remove-row" data-arr="weapons" data-uid="${esc(entry.uid)}" aria-label="Удалить оружие ${esc(entry.name)}" title="Удалить">${icon('trash')}</button>
        </div>
      </div>
      <div class="stat-chips">${statChips(entry.stats, 9)}</div>
      ${weaponPoolHtml(entry)}
      <div class="item-fields">
        <label class="mini-field">Цена за ед.<input class="input" type="number" data-arr="weapons" data-uid="${esc(entry.uid)}" data-key="cost" value="${entry.costKnown ? esc(entry.cost) : ''}" min="0" step="1" placeholder="—"></label>
        <label class="mini-field">Кол-во<input class="input" type="number" data-arr="weapons" data-uid="${esc(entry.uid)}" data-key="qty" value="${esc(entry.qty)}" min="1" step="1"></label>
      </div>
      ${!entry.costKnown ? '<div class="warning-text">Цена не указана в каталоге — введите её вручную.</div>' : ''}
      ${(entry.mods || []).length ? `<div class="save-note">Модификаций: ${entry.mods.length} · их стоимость +${fmtMoney(weaponModsCost(entry))}</div>` : ''}
      ${wirelessNoteHtml(entry)}
      <input class="note-input" type="text" data-arr="weapons" data-uid="${esc(entry.uid)}" data-key="note" value="${esc(entry.note || '')}" placeholder="Заметка: обвес, боеприпасы, кобура…" aria-label="Заметка к оружию ${esc(entry.name)}">
    </article>`;
  }

  function armorModsSectionHtml(entry) {
    const mods = Array.isArray(entry.mods) ? entry.mods : [];
    const capacity = Math.max(0, num(entry.rating));
    const used = armorModsUsed(entry);
    const available = (DATA.armorMods || []).filter(mod =>
      !mods.some(installed => installed.modId === mod.id || norm(installed.name) === norm(mod.name))
      && used + num(mod.capacity) <= capacity
    );
    if (!mods.length && !available.length) return '';
      const options = available.map(mod => {
        const capacityLabel = mod.ratingBased ? 'ёмкость × рейтинг' : `ёмкость ${mod.capacity}`;
        return `<option value="${esc(mod.id)}">${esc(mod.name)} · ${capacityLabel} · ${esc(armorModPriceLabel(mod))}</option>`;
      }).join('');
    return `<details class="armor-mods-details">
      <summary>Модификации брони <span class="badge">${mods.length}</span><span class="armor-mods-capacity">ёмкость ${used} / ${capacity}</span></summary>
      <div class="armor-mods-body">
        ${mods.length ? mods.map(mod => `<div class="armor-mod-row">
          <div class="armor-mod-row-head"><strong>${esc(mod.name)}${mod.rating > 1 ? ` · рейтинг ${esc(mod.rating)}` : ''}</strong><button class="icon-btn is-danger" type="button" data-action="remove-armor-mod" data-uid="${esc(entry.uid)}" data-mod-uid="${esc(mod.uid)}" aria-label="Убрать модификацию ${esc(mod.name)}" title="Убрать">${icon('trash')}</button></div>
          <p>${esc(mod.summary || '')}</p>
          <small>${fmtMoney(mod.cost)} · ёмкость ${esc(mod.capacity)}</small>
        </div>`).join('') : '<p class="save-note">Модификаций пока нет.</p>'}
        ${available.length
          ? `<div class="armor-mod-add">
              <select class="input" data-armor-mod-select="${esc(entry.uid)}" aria-label="Модификация брони ${esc(entry.name)}">${options}</select>
              <label class="mini-field">Рейтинг<input class="input" type="number" data-armor-mod-rating="${esc(entry.uid)}" min="1" max="6" step="1" value="1" aria-label="Рейтинг модификации"></label>
              <button class="btn btn-sm" type="button" data-action="add-armor-mod" data-uid="${esc(entry.uid)}">${icon('plus')} Добавить</button>
            </div>`
          : `<p class="save-note">Свободной ёмкости нет: занято ${used} из ${capacity}.</p>`}
      </div>
    </details>`;
  }

  function armorCardHtml(entry) {
    return `<article class="item-card ${entry.equipped ? '' : 'is-off'}" data-item-uid="${esc(entry.uid)}">
      <div class="item-head">
        <div class="item-heading">
          <h3 class="item-title">${esc(entry.name)}</h3>
          <div class="chip-row" style="margin-top:6px">
            <span class="badge">${esc(entry.group || 'Броня')}</span>
            ${sourceBadge(entry)}
          </div>
        </div>
        <div class="item-actions">
          ${wirelessControlHtml(entry, 'armor')}
          <button class="btn btn-sm ${entry.equipped ? 'btn-cyan' : ''}" type="button" data-action="toggle-armor" data-uid="${esc(entry.uid)}" aria-pressed="${Boolean(entry.equipped)}">${entry.equipped ? 'Надето' : 'Снято'}</button>
          <button class="icon-btn is-danger" type="button" data-action="remove-row" data-arr="armor" data-uid="${esc(entry.uid)}" aria-label="Удалить броню ${esc(entry.name)}" title="Удалить">${icon('trash')}</button>
        </div>
      </div>
      <div class="stat-chips">
        ${chip('Броня', fmtAuto(entry.rating, 2))}
        ${statChips((entry.stats || []).filter(stat => stat.label !== 'Рейтинг брони'), 4)}
      </div>
      <div class="item-fields">
        <label class="mini-field">Рейтинг брони<input class="input" type="number" data-arr="armor" data-uid="${esc(entry.uid)}" data-key="rating" value="${esc(entry.rating)}" min="0" step="1"></label>
        <label class="mini-field">Цена за ед.<input class="input" type="number" data-arr="armor" data-uid="${esc(entry.uid)}" data-key="cost" value="${entry.costKnown ? esc(entry.cost) : ''}" min="0" step="1" placeholder="—"></label>
        <label class="mini-field">Кол-во<input class="input" type="number" data-arr="armor" data-uid="${esc(entry.uid)}" data-key="qty" value="${esc(entry.qty)}" min="1" step="1"></label>
      </div>
      ${armorModsSectionHtml(entry)}
      ${wirelessNoteHtml(entry)}
      <input class="note-input" type="text" data-arr="armor" data-uid="${esc(entry.uid)}" data-key="note" value="${esc(entry.note || '')}" placeholder="Заметка: цвет, подкладка, модификации…" aria-label="Заметка к броне ${esc(entry.name)}">
    </article>`;
  }

  function isMatrixGear(item) {
    return MATRIX_GEAR_GROUPS.includes(item.group);
  }

  function streetGearCatalog() {
    return (DATA.gearMisc || []).filter(item => !isMatrixGear(item));
  }

  function matrixGearCatalog() {
    return (DATA.gearMisc || []).filter(isMatrixGear);
  }

  function streetGearGroups() {
    return [...new Set(streetGearCatalog().map(item => item.group).filter(Boolean))]
      .sort((left, right) => left.localeCompare(right, 'ru'));
  }

  function matrixGearGroups() {
    return [...new Set(matrixGearCatalog().map(item => item.group).filter(Boolean))]
      .sort((left, right) => left.localeCompare(right, 'ru'));
  }

  function streetGearFiltered() {
    const query = norm(state.ui.streetQuery || '');
    const group = state.ui.streetGroup || 'all';
    return streetGearCatalog().filter(item => {
      if (group !== 'all' && (item.group || '') !== group) return false;
      if (!query) return true;
      return norm(`${item.name} ${item.group || ''} ${item.summary || ''}`).includes(query);
    });
  }

  function streetGearResultsHtml() {
    const items = streetGearFiltered();
    if (!items.length) return '<div class="weapon-mod-empty">По этому запросу и категории ничего нет. Измените фильтр или добавьте свою позицию.</div>';
    return `<div class="street-gear-results-grid">${items.slice(0, 150).map(item => {
      const rated = Boolean(item.isRated);
      const ratingControl = rated
        ? `<label class="mini-field">Рейтинг<select class="input" data-gear-rating="${esc(item.id)}" aria-label="Рейтинг ${esc(item.name)}">${Array.from({ length: Math.max(1, num(item.ratingMax, 6)) }, (_unused, index) => `<option value="${index + 1}">${index + 1}</option>`).join('')}</select></label>`
        : '';
      return `<article class="street-gear-result">
      <div class="street-gear-result-head">
        <div><strong>${esc(item.name)}</strong><span class="badge">${esc(item.group || 'Уличное снаряжение')}</span></div>
        <div class="street-gear-result-add">${ratingControl}<button class="btn btn-sm" type="button" data-action="add-inventory-item" data-id="${esc(item.id)}">${icon('plus')} Добавить</button></div>
      </div>
      <p>${esc(item.summary || '')}</p>
      <div class="street-gear-result-meta"><strong>${esc(rated ? `Рейтинг × ${fmt(item.costPerRating)} ¥` : (item.costLabel || '—'))}</strong>${item.avail ? `<span>Доступность ${esc(item.avail)}</span>` : ''}</div>
    </article>`;
    }).join('')}</div>`;
  }

  function streetCatalogHtml() {
    if (!state.ui.streetCatalogOpen) return '';
    const groups = streetGearGroups();
    const options = pickerOptionsHtml([['all', 'Все категории'], ...groups.map(group => [group, group])], state.ui.streetGroup || 'all');
    return `<div class="street-gear-catalog">
      <div class="weapon-mod-controls">
        <div class="input-wrap picker-search">${icon('search')}<input class="input" id="streetSearch" type="search" placeholder="Метка, перчатки, аптечка, описание…" value="${esc(state.ui.streetQuery || '')}" autocomplete="off" aria-label="Поиск по уличному снаряжению"></div>
        <select class="input picker-filter" id="streetGroup" aria-label="Категория уличного снаряжения">${options}</select>
      </div>
      <div class="street-gear-results" id="streetResults">${streetGearResultsHtml()}</div>
      <details class="street-custom-details">
        <summary>Своя позиция</summary>
        <div class="inventory-custom">
          <input class="input" id="customInventoryName" type="text" placeholder="Название" aria-label="Название своей позиции">
          <input class="input" id="customInventoryGroup" type="text" placeholder="Категория" aria-label="Категория своей позиции" value="Прочее">
          <input class="input" id="customInventoryQty" type="number" min="1" step="1" value="1" aria-label="Количество">
          <input class="input" id="customInventoryCost" type="number" min="0" step="1" placeholder="Цена, ¥" aria-label="Цена">
          <input class="input" id="customInventoryNote" type="text" placeholder="Заметка" aria-label="Заметка">
          <button class="btn btn-sm" type="button" data-action="add-custom-inventory-item">${icon('plus')} Добавить</button>
        </div>
      </details>
    </div>`;
  }

  function cyberdeckChips(deck) {
    return [
      chip('Устройство', String(deck.deviceRating)),
      chip('Атака', String(deck.attack)),
      chip('Скрытность', String(deck.sleaze)),
      chip('Обработка', String(deck.dataProcessing)),
      chip('Фаервол', String(deck.firewall)),
      chip('Программы', String(deck.programs)),
    ].join('');
  }

  function cyberdeckCardHtml(entry) {
    return `<article class="item-card" data-item-uid="${esc(entry.uid)}">
      <div class="item-head">
        <div class="item-heading">
          <h3 class="item-title">${esc(entry.name)}</h3>
          <div class="chip-row" style="margin-top:6px"><span class="badge cyan">Кибердека</span>${sourceBadge(entry)}</div>
        </div>
        <div class="item-actions">${wirelessControlHtml(entry, 'cyberdecks')}<button class="icon-btn is-danger" type="button" data-action="remove-row" data-arr="cyberdecks" data-uid="${esc(entry.uid)}" aria-label="Удалить деку ${esc(entry.name)}" title="Удалить">${icon('trash')}</button></div>
      </div>
      <div class="stat-chips">${cyberdeckChips(entry)}</div>
      <div class="item-fields">
        <label class="mini-field">Цена<input class="input" type="number" data-arr="cyberdecks" data-uid="${esc(entry.uid)}" data-key="cost" value="${esc(entry.cost)}" min="0" step="1"></label>
        <label class="mini-field">Доступность<input class="input" type="text" data-arr="cyberdecks" data-uid="${esc(entry.uid)}" data-key="avail" value="${esc(entry.avail || '')}"></label>
      </div>
      <p class="street-gear-description">${esc(entry.summary || '')}</p>
      ${wirelessNoteHtml(entry)}
      <input class="note-input" type="text" data-arr="cyberdecks" data-uid="${esc(entry.uid)}" data-key="note" value="${esc(entry.note || '')}" placeholder="Заметка: загруженные программы, хост, канал…" aria-label="Заметка к деке ${esc(entry.name)}">
    </article>`;
  }

  function cyberdeckCatalogHtml() {
    const owned = new Set((state.character.cyberdecks || []).map(entry => entry.catalogId));
    return `<div class="cyberdeck-catalog-grid">${(DATA.cyberdecks || []).map(deck => `<article class="cyberdeck-catalog-card">
      <div class="item-head">
        <div class="item-heading"><h3 class="item-title">${esc(deck.name)}</h3><div class="chip-row" style="margin-top:6px"><span class="badge cyan">Кибердека</span></div></div>
        <button class="btn btn-sm ${owned.has(deck.id) ? '' : 'btn-primary'}" type="button" data-action="add-cyberdeck" data-id="${esc(deck.id)}" ${owned.has(deck.id) ? 'disabled' : ''}>${owned.has(deck.id) ? 'Уже в списке' : `${icon('plus')} Добавить`}</button>
      </div>
      <div class="stat-chips">${cyberdeckChips(deck)}</div>
      <p class="street-gear-description">${esc(deck.summary || '')}</p>
      <div class="street-gear-result-meta"><strong>${esc(deck.costLabel || '—')}</strong><span>Доступность ${esc(deck.avail || '—')}</span></div>
    </article>`).join('')}</div>`;
  }

  function cyberdeckSectionHtml() {
    const ch = state.character;
    return `<section class="panel mt-16" id="cyberdeckPanel">
      <div class="panel-head">
        <div><h2>Кибердека нетраннера <span class="badge">${ch.cyberdecks.length}</span></h2><p>Отдельный раздел для декера: рейтинг устройства, Атака, Скрытность, Обработка данных, Фаервол и слоты программ. Модели и цены — из основной книги.</p></div>
      </div>
      <div class="panel-body">
        ${ch.cyberdecks.length ? `<div class="cards-grid">${ch.cyberdecks.map(cyberdeckCardHtml).join('')}</div>` : emptyState('gear', 'Кибердеки пока нет', 'Если персонаж — декер, добавьте деку из каталога ниже. Без деки он не сможет взламывать Матрицу.', '')}
        <h3 class="section-subtitle">Кибердеки из каталога</h3>
        ${cyberdeckCatalogHtml()}
      </div>
    </section>`;
  }

  function matrixGearFiltered() {
    const query = norm(state.ui.matrixQuery || '');
    const group = state.ui.matrixGroup || 'all';
    return matrixGearCatalog().filter(item => {
      if (group !== 'all' && (item.group || '') !== group) return false;
      if (!query) return true;
      return norm(`${item.name} ${item.group || ''} ${item.summary || ''}`).includes(query);
    });
  }

  function matrixGearResultsHtml() {
    const items = matrixGearFiltered();
    if (!items.length) return '<div class="weapon-mod-empty">По этому запросу и категории ничего нет. Измените фильтр или добавьте свою позицию.</div>';
    return `<div class="street-gear-results-grid">${items.slice(0, 150).map(item => {
      const rated = Boolean(item.isRated);
      const ratingControl = rated
        ? `<label class="mini-field">Рейтинг<select class="input" data-gear-rating="${esc(item.id)}" aria-label="Рейтинг ${esc(item.name)}">${Array.from({ length: Math.max(1, num(item.ratingMax, 6)) }, (_unused, index) => `<option value="${index + 1}">${index + 1}</option>`).join('')}</select></label>`
        : '';
      return `<article class="street-gear-result">
      <div class="street-gear-result-head">
        <div><strong>${esc(item.name)}</strong><span class="badge">${esc(item.group || 'Матрица')}</span></div>
        <div class="street-gear-result-add">${ratingControl}<button class="btn btn-sm" type="button" data-action="add-inventory-item" data-id="${esc(item.id)}">${icon('plus')} Добавить</button></div>
      </div>
      <p>${esc(item.summary || '')}</p>
      <div class="street-gear-result-meta"><strong>${esc(rated ? `Рейтинг × ${fmt(item.costPerRating)} ¥` : (item.costLabel || '—'))}</strong>${item.avail ? `<span>Доступность ${esc(item.avail)}</span>` : ''}</div>
    </article>`;
    }).join('')}</div>`;
  }

  function matrixCatalogHtml() {
    if (!state.ui.matrixCatalogOpen) return '';
    const groups = matrixGearGroups();
    const options = pickerOptionsHtml([['all', 'Все категории'], ...groups.map(group => [group, group])], state.ui.matrixGroup || 'all');
    return `<div class="street-gear-catalog">
      <div class="weapon-mod-controls">
        <div class="input-wrap picker-search">${icon('search')}<input class="input" id="matrixSearch" type="search" placeholder="Комлинк, метка, взлом, описание…" value="${esc(state.ui.matrixQuery || '')}" autocomplete="off" aria-label="Поиск по снаряжению нетраннера"></div>
        <select class="input picker-filter" id="matrixGroup" aria-label="Категория снаряжения нетраннера">${options}</select>
      </div>
      <div class="street-gear-results" id="matrixResults">${matrixGearResultsHtml()}</div>
    </div>`;
  }

  function matrixGearPanelHtml(matrixEntries = inventoryMatrixList()) {
    return `<section class="panel mt-16" id="matrixGearPanel">
      <div class="panel-head">
        <div><h2>Снаряжение нетраннера <span class="badge">${matrixEntries.length}</span></h2><p>Комлинки, RFID-метки, глушилки, тройники данных, отмычки, секвенсоры и софт. Каталог можно раскрыть и свернуть.</p></div>
        <button class="btn ${state.ui.matrixCatalogOpen ? '' : 'btn-primary'}" type="button" data-action="toggle-matrix-catalog" aria-expanded="${state.ui.matrixCatalogOpen ? 'true' : 'false'}">${icon('plus')} ${state.ui.matrixCatalogOpen ? 'Скрыть каталог' : 'Добавить из каталога'}</button>
      </div>
      <div class="panel-body">
        <div class="save-note" id="matrixInventorySummary" style="margin-bottom:9px">${esc(inventorySummaryHtml(matrixEntries))}</div>
        <div class="inventory-list" id="matrixInventoryList">${inventoryListHtml(matrixEntries)}</div>
        <div id="matrixCatalogHost">${matrixCatalogHtml()}</div>
      </div>
    </section>`;
  }

  function renderMatrix() {
    const ch = state.character;
    const matrixEntries = inventoryMatrixList();
    const matrixCost = cyberdeckTotalCost(ch) + matrixEntries.reduce((sum, entry) => sum + num(entry.cost) * Math.max(1, num(entry.qty, 1)), 0);
    return `
      ${viewHead('Матрица', 'Матрица нетраннера', 'Кибердека нетраннера: модели, рейтинг устройства, Атака, Скрытность, Обработка данных, Фаервол и программы. Комлинки, метки и прочее снаряжение нетраннера перенесены в «Снаряжение» → «Снаряжение нетраннера». Беспроводные бонусы зависят от переключателя Онлайн/Офлайн на каждой позиции.')}
      <div class="summary-strip">
        ${summaryBox('Кибердеки', `${ch.cyberdecks.length} <small>${plural(ch.cyberdecks.length, ['дека', 'деки', 'дек'])}</small>`)}
        ${summaryBox('Стоимость Матрицы', `${fmtMoney(matrixCost)}`)}
      </div>
      ${cyberdeckSectionHtml()}`;
  }

  function renderGear() {
    const ch = state.character;
    const d = getDerived();
    const gearSpent = ch.weapons.reduce((sum, e) => sum + weaponEffectiveUnitCost(e) * Math.max(1, num(e.qty, 1)), 0)
      + ch.armor.reduce((sum, e) => sum + armorEffectiveUnitCost(e) * Math.max(1, num(e.qty, 1)), 0)
      + inventoryTotalCost(ch);
    const weaponEmpty = emptyState('gear', 'Оружия пока нет', 'В каталоге Run & Gun — пистолеты, винтовки, клинки, экзотическое оружие и многое другое. Выберите подходящее и укажите количество.', `<button class="btn btn-sm" type="button" data-action="open-picker" data-kinds="weapon" data-picker-title="Добавить оружие">${icon('plus')} Выбрать оружие</button>`);
    const armorEmpty = emptyState('armor', 'Брони пока нет', 'Добавьте бронекуртку, костюм или бронепластины. Отмечайте надетое: в расчёт идёт только отмеченная броня.', `<button class="btn btn-sm" type="button" data-action="open-picker" data-kinds="armor" data-picker-title="Добавить броню">${icon('plus')} Выбрать броню</button>`);
    const activeGearTab = ['all', 'weapons', 'armor', 'street', 'matrix'].includes(state.ui.gearTab) ? state.ui.gearTab : 'all';
    const showWeapons = activeGearTab === 'all' || activeGearTab === 'weapons';
    const showArmor = activeGearTab === 'all' || activeGearTab === 'armor';
    const showStreet = activeGearTab === 'all' || activeGearTab === 'street';
    const showMatrix = activeGearTab === 'all' || activeGearTab === 'matrix';
    const streetEntries = inventoryStreetList();
    const matrixEntries = inventoryMatrixList();
    const gearTabs = [
      ['all', 'Всё', ch.weapons.length + ch.armor.length + streetEntries.length + matrixEntries.length],
      ['weapons', 'Оружие', ch.weapons.length],
      ['armor', 'Броня', ch.armor.length],
      ['street', 'Уличное снаряжение', streetEntries.length],
      ['matrix', 'Снаряжение нетраннера', matrixEntries.length],
    ];
    return `
      ${viewHead('Арсенал', 'Снаряжение', 'Оружие, броня, уличное снаряжение и снаряжение нетраннера. Кибердека осталась на вкладке «Матрица». Броня складывается из отмеченных предметов; снаряжение и модификации входят в стоимость.', pickerTrigger('Добавить оружие', 'weapon', 'Добавить оружие'))}
      <div class="summary-strip">
        ${summaryBox('Броня сейчас', `${fmt(d.armor)} <small>${d.armorFromItems ? `(${fmt(d.armorFromItems)} с вещей + ${fmt(d.adjustments.armor)} поправка)` : 'по поправкам'}</small>`)}
        ${summaryBox('Оружие', `${ch.weapons.length} <small>${plural(ch.weapons.length, ['позиция', 'позиции', 'позиций'])}</small>`)}
        ${summaryBox('Уличное снаряжение', `${streetEntries.length} <small>${plural(streetEntries.length, ['позиция', 'позиции', 'позиций'])}</small>`)}
        ${summaryBox('Снаряжение нетраннера', `${matrixEntries.length} <small>${plural(matrixEntries.length, ['позиция', 'позиции', 'позиций'])}</small>`)}
        ${summaryBox('Стоимость снаряжения', `${fmtMoney(gearSpent)}`)}
      </div>
      <div class="gear-tabs" role="tablist" aria-label="Разделы снаряжения">
        ${gearTabs.map(([id, label, count]) => `<button class="gear-tab ${activeGearTab === id ? 'is-active' : ''}" type="button" role="tab" aria-selected="${activeGearTab === id ? 'true' : 'false'}" data-action="set-gear-tab" data-tab="${esc(id)}">${esc(label)} <span>${fmt(count)}</span></button>`).join('')}
      </div>
      ${showWeapons ? `<section class="panel mt-16">
        <div class="panel-head">
          <div><h2>Оружие <span class="badge">${ch.weapons.length}</span></h2><p>Характеристики перенесены из таблиц книг. Кнопка «Модификации» открывает редактор: там меняются характеристики, доступность, обвес и его цена.</p></div>
          ${pickerTrigger('Добавить оружие', 'weapon', 'Добавить оружие')}
        </div>
        <div class="panel-body flush">
          ${ch.weapons.length ? `<div class="cards-grid">${ch.weapons.map(weaponCardHtml).join('')}</div>` : weaponEmpty}
        </div>
      </section>` : ''}
      ${showArmor ? `<section class="panel mt-16">
        <div class="panel-head">
          <div><h2>Броня <span class="badge">${ch.armor.length}</span></h2><p>Кнопка «Надето / Снято» включает предмет в общий рейтинг брони. В карточке можно раскрыть модификации брони: они тратят её ёмкость и добавляют описание эффекта.</p></div>
          ${pickerTrigger('Добавить броню', 'armor', 'Добавить броню')}
        </div>
        <div class="panel-body flush">
          ${ch.armor.length ? `<div class="cards-grid">${ch.armor.map(armorCardHtml).join('')}</div>` : armorEmpty}
        </div>
      </section>` : ''}
      ${showStreet ? `<section class="panel mt-16" id="streetGearPanel">
        <div class="panel-head">
          <div><h2>Уличное снаряжение <span class="badge">${streetEntries.length}</span></h2><p>Расходники, перчатки геккона, оптика, аудио, сенсоры, замки, инструменты, химикаты, выживание и медицина. Каталог можно раскрыть и свернуть; поиск и категории учитывают описание.</p></div>
          <button class="btn ${state.ui.streetCatalogOpen ? '' : 'btn-primary'}" type="button" data-action="toggle-street-catalog" aria-expanded="${state.ui.streetCatalogOpen ? 'true' : 'false'}">${icon('plus')} ${state.ui.streetCatalogOpen ? 'Скрыть каталог' : 'Добавить из уличного снаряжения'}</button>
        </div>
        <div class="panel-body">
          <div class="save-note" id="streetInventorySummary" style="margin-bottom:9px">${esc(inventorySummaryHtml(streetEntries))}</div>
          <div class="inventory-list" id="streetInventoryList">${inventoryListHtml(streetEntries)}</div>
          <div id="streetCatalogHost">${streetCatalogHtml()}</div>
        </div>
      </section>` : ''}
      ${showMatrix ? matrixGearPanelHtml(matrixEntries) : ''}
      `;
  }

  // -----------------------------------------------------------------------
  // Augmentations and drugs
  // -----------------------------------------------------------------------

  function augmentCardHtml(entry) {
    const grade = gradeOf(entry);
    const qty = Math.max(1, num(entry.qty, 1));
    const effectiveEssence = augmentEffectiveEssence(entry);
    const effectiveCost = augmentEffectiveCost(entry);
    const totalEssence = roundTo(effectiveEssence * qty, 3);
    const totalCost = roundTo(effectiveCost * qty, 2);
    const ratingControl = entry.rating !== null && entry.rating !== undefined
      ? `<label class="mini-field">Рейтинг<select class="input" data-arr="augments" data-uid="${esc(entry.uid)}" data-key="rating" aria-label="Рейтинг импланта ${esc(entry.name)}">${Array.from({ length: Math.max(1, num(entry.ratingMax, 6)) }, (_, index) => `<option value="${index + 1}"${index + 1 === num(entry.rating, 1) ? ' selected' : ''}>${index + 1}</option>`).join('')}</select></label>`
      : '';
    const availability = augmentAvailText(entry);
    const capacity = augmentCapacityText(entry);
    return `<article class="item-card" data-item-uid="${esc(entry.uid)}">
      <div class="item-head">
        <div class="item-heading">
          <h3 class="item-title">${esc(entry.name)}</h3>
          <div class="chip-row" style="margin-top:6px">
            <span class="badge ${AUGMENT_KINDS.includes(entry.kind) && entry.kind === 'drug' ? 'amber' : 'violet'}">${esc(kindLabel(entry.kind))}</span>
            ${entry.group ? `<span class="badge">${esc(entry.group)}</span>` : ''}
            ${sourceBadge(entry)}
          </div>
        </div>
        <div class="item-actions">${wirelessControlHtml(entry, 'augments')}<button class="icon-btn is-danger" type="button" data-action="remove-row" data-arr="augments" data-uid="${esc(entry.uid)}" aria-label="Удалить ${esc(entry.name)}" title="Удалить">${icon('trash')}</button></div>
      </div>
      <div class="stat-chips">
        ${chip('Сущность', entry.essenceKnown ? fmtAuto(totalEssence, 3) : '—')}
        ${chip('Цена', entry.costKnown ? fmtMoney(totalCost) : '—')}
        ${capacity && capacity !== '—' ? chip('Ёмкость', capacity) : ''}
        ${availability && availability !== '—' ? chip('Доступность', availability) : ''}
      </div>
      ${entry.summary ? `<details class="augment-effect"><summary>Что делает</summary><p>${esc(entry.summary)}</p></details>` : ''}
      <div class="item-fields">
        <label class="mini-field">Класс / сорт<select class="input" data-arr="augments" data-uid="${esc(entry.uid)}" data-key="grade">${gradeOptions(entry.grade || 'standard')}</select></label>
        ${ratingControl}
        <label class="mini-field">${entry.rating !== null && entry.rating !== undefined ? 'Цена (за рейтинг)' : 'Цена (база)'}<input class="input" type="number" data-arr="augments" data-uid="${esc(entry.uid)}" data-key="unitCost" value="${entry.costKnown ? esc(entry.unitCost) : ''}" min="0" step="1" placeholder="—"></label>
        <label class="mini-field">${entry.rating !== null && entry.rating !== undefined ? 'Сущность (за рейтинг)' : 'Сущность (база)'}<input class="input" type="number" data-arr="augments" data-uid="${esc(entry.uid)}" data-key="unitEssence" value="${entry.essenceKnown ? esc(entry.unitEssence) : ''}" min="0" step="0.01" placeholder="—"></label>
        <label class="mini-field">Кол-во<input class="input" type="number" data-arr="augments" data-uid="${esc(entry.uid)}" data-key="qty" value="${esc(entry.qty)}" min="1" step="1"></label>
      </div>
      ${entry.rating !== null && entry.rating !== undefined ? `<div class="save-note">Рейтинг ${esc(entry.rating)} из ${esc(entry.ratingMax || 6)}: цена, Сущность, доступность и ёмкость уже пересчитаны. Ёмкость и доступность — по формулам «Рейтинг × N» из таблицы.</div>` : ''}
      ${!entry.costKnown || !entry.essenceKnown ? '<div class="warning-text">В источнике значение не указано или приведено формулой — введите базовые цену и Сущность вручную.</div>' : ''}
      <div class="save-note">Сорт «${esc(grade.label)}»: Сущность ×${esc(fmtAuto(grade.essence, 2))}, цена ×${esc(fmtAuto(grade.cost, 2))}.</div>
      ${wirelessNoteHtml(entry)}
      <input class="note-input" type="text" data-arr="augments" data-uid="${esc(entry.uid)}" data-key="note" value="${esc(entry.note || '')}" placeholder="Заметка: где установлено, побочные эффекты…" aria-label="Заметка к ${esc(entry.name)}">
    </article>`;
  }

  function renderAugments() {
    const ch = state.character;
    const d = getDerived();
    const augmentCost = ch.augments.reduce((sum, entry) => sum + augmentEffectiveCost(entry) * Math.max(1, num(entry.qty, 1)), 0);
    const unknown = ch.augments.filter(entry => !entry.costKnown || !entry.essenceKnown).length;
    const essencePercent = clamp((d.usedEssence / 6) * 100, 0, 100);
    return `
      ${viewHead('Хром и биология', 'Аугментации', 'Кибервэр, биовэр, нанотех, генетика и препараты. Сорт меняет Сущность и цену: Альфа — 0,8 и ×2, Бета — 0,7 и ×4, Дельта — 0,5 и ×10. Базовые значения можно поправить вручную.', pickerTrigger('Добавить аугментацию', AUGMENT_KINDS, 'Добавить аугментацию или препарат'))}
      <section class="panel">
        <div class="panel-head">
          <div><h2>Сущность и вложения</h2><p>Сущность = 6 − сумма эффективной Сущности установленного. Учитывайте Несовместимость и правила вашей игры для генетики, нанотеха и препаратов.</p></div>
        </div>
        <div class="panel-body">
          <div class="summary-strip">
            ${summaryBox('Сущность', `${fmt(d.essence, 2)} <small>/ 6</small>`)}
            ${summaryBox('Занято аугментациями', `${fmtAuto(d.usedEssence, 3)} <small>Сущности</small>`)}
            ${summaryBox('Стоимость', fmtMoney(augmentCost))}
            ${summaryBox('Позиций', `${ch.augments.length} <small>${plural(ch.augments.length, ['запись', 'записи', 'записей'])}</small>`)}
          </div>
          <div class="meter"><div class="meter-fill ${d.usedEssence > 6 ? 'is-danger' : ''}" style="width:${essencePercent}%"></div></div>
          ${d.usedEssence > 6 ? `<div class="warning-box">${icon('warning')}<div>Сумма Сущности превышает 6. Уберите лишние импланты или проверьте базовые значения.</div></div>` : ''}
          ${unknown ? `<div class="warning-box">${icon('info')}<div>У ${unknown} ${plural(unknown, ['позиции', 'позиций', 'позиций'])} цена или Сущность не распознаны из книги. Введите значения вручную — без них сумма неполная.</div></div>` : ''}
        </div>
      </section>
      <section class="panel mt-16">
        <div class="panel-head">
          <div><h2>Установленные позиции <span class="badge">${ch.augments.length}</span></h2><p>Сущность и стоимость в карточке уже учитывают сорт и количество. Поля «база» редактируются до применения множителей сорта.</p></div>
          ${pickerTrigger('Добавить', AUGMENT_KINDS, 'Добавить аугментацию или препарат')}
        </div>
        <div class="panel-body flush">
          ${ch.augments.length ? `<div class="cards-grid">${ch.augments.map(augmentCardHtml).join('')}</div>` : emptyState('augment', 'Имплантов пока нет', 'Здесь появятся кибервэр, биовэр, нанотех, генетика и препараты. В каталоге Chrome Flesh — сотни вариантов; начните с поиска по названию.', `<button class="btn btn-sm" type="button" data-action="open-picker" data-kinds="${AUGMENT_KINDS.join(',')}" data-picker-title="Добавить аугментацию или препарат">${icon('plus')} Выбрать из книг</button>`)}
        </div>
      </section>`;
  }

  // -----------------------------------------------------------------------
  // Magic: spells and adept powers
  // -----------------------------------------------------------------------

  function spellRowHtml(entry) {
    return `<div class="line-item">
      <div class="line-item-main">
        <p class="line-item-title">${esc(entry.name)}</p>
        <div class="chip-row" style="margin-top:5px">
          <span class="badge violet">${esc(entry.group || 'Заклинание')}</span>
          <span class="badge">${esc(entry.spellType || '')}</span>
          ${sourceBadge(entry)}
        </div>
      </div>
      <button class="icon-btn is-danger" type="button" data-action="remove-row" data-arr="spells" data-uid="${esc(entry.uid)}" aria-label="Удалить заклинание ${esc(entry.name)}" title="Удалить">${icon('trash')}</button>
      <div class="stat-chips line-item-full">${statChips(entry.stats, 6)}</div>
      ${spellSummaryFor(entry) ? `<details class="augment-effect"><summary>Что делает</summary><p>${esc(spellSummaryFor(entry))}</p></details>` : ''}
      <input class="note-input" type="text" data-arr="spells" data-uid="${esc(entry.uid)}" data-key="note" value="${esc(entry.note || '')}" placeholder="Заметка: формула, фок, особые условия…" aria-label="Заметка к заклинанию ${esc(entry.name)}">
    </div>`;
  }

  function powerRowHtml(entry) {
    const perLevel = Boolean(entry.perLevel || num(entry.ratingMax) > 1);
    const ratingControl = perLevel
      ? `<label class="mini-field">Уровень<input class="input num-field" type="number" data-arr="powers" data-uid="${esc(entry.uid)}" data-key="rating" value="${esc(entry.rating)}" min="1" max="${esc(entry.ratingMax || 6)}" step="1" aria-label="Уровень силы ${esc(entry.name)}"></label>`
      : '';
    const valueLabel = `${fmtAuto(powerValue(entry), 2)} ОС`;
    return `<div class="line-item">
      <div class="line-item-main">
        <p class="line-item-title">${esc(entry.name)}</p>
        <div class="chip-row" style="margin-top:5px">
          <span class="badge violet">Сила адепта</span>
          ${sourceBadge(entry)}
        </div>
      </div>
      <div class="line-item-controls">
        ${ratingControl}
        <span class="badge acid" title="Стоимость с учётом уровня">${esc(valueLabel)}</span>
        <button class="icon-btn is-danger" type="button" data-action="remove-row" data-arr="powers" data-uid="${esc(entry.uid)}" aria-label="Удалить силу ${esc(entry.name)}" title="Удалить">${icon('trash')}</button>
      </div>
      ${powerSummaryFor(entry) ? `<details class="augment-effect"><summary>Что делает</summary><p>${esc(powerSummaryFor(entry))}</p></details>` : ''}
      <input class="note-input" type="text" data-arr="powers" data-uid="${esc(entry.uid)}" data-key="note" value="${esc(entry.note || '')}" placeholder="Заметка: эффект, ограничение, активация…" aria-label="Заметка к силе ${esc(entry.name)}">
    </div>`;
  }

  function renderMagic() {
    const ch = state.character;
    const d = getDerived();
    const magic = num(d.effectiveMagic);
    const magicReduced = d.essencePenalty > 0 && num(ch.magic) > 0;
    const totalMagicItems = ch.spells.length + ch.powers.length;
    const pathType = getCreation(ch).type;
    const pathLabel = creationTypeLabel(pathType);
    const allowSpells = creationAllowsSpells(ch);
    const allowPowers = creationAllowsPowers(ch);
    const pathNotice = `<div class="path-notice">${icon('magic')}<div><strong>Путь: ${esc(pathLabel)}.</strong> ${allowSpells ? 'Заклинания доступны.' : 'Заклинания недоступны.'} ${allowPowers ? 'Силы адепта доступны.' : 'Силы адепта недоступны.'}${pathType === 'mystic' ? ' Мистический адепт — исключение: ему доступно и то и другое.' : ' Сменить путь можно на вкладке «Создание».'}</div></div>`;
    const incompatibleSpells = !allowSpells && ch.spells.length ? `<div class="warning-box">${icon('warning')}<div>У персонажа есть заклинания, несовместимые с путём «${esc(pathLabel)}». Удалите их или смените путь.</div></div>` : '';
    const incompatiblePowers = !allowPowers && ch.powers.length ? `<div class="warning-box">${icon('warning')}<div>У персонажа есть силы адепта, несовместимые с путём «${esc(pathLabel)}». Удалите их или смените путь.</div></div>` : '';
    const spellAddAction = allowSpells
      ? `<button class="btn btn-sm" type="button" data-action="open-picker" data-kinds="spell" data-picker-title="Добавить заклинание">${icon('plus')} Выбрать заклинание</button>`
      : '<span class="badge amber">Недоступно для этого пути</span>';
    const powerAddAction = allowPowers
      ? `<button class="btn btn-sm" type="button" data-action="open-picker" data-kinds="power" data-picker-title="Добавить силу адепта">${icon('plus')} Выбрать силу</button>`
      : '<span class="badge amber">Недоступно для этого пути</span>';
    const topPanel = `<section class="panel">
      <div class="panel-head">
        <div><h2>Магический профиль</h2><p>Рейтинг Магии задаётся на вкладке «Персонаж». Здесь хранятся заклинания, известные формулы и силы адепта.</p></div>
      </div>
      <div class="panel-body">
        <div class="magic-top">
          <div class="magic-rating"><strong>${fmt(magic)}</strong><span class="muted">Магия</span></div>
          <div class="magic-fields">
            <label class="field"><span class="field-label">Традиция / путь</span><input class="input" type="text" data-bind="tradition" value="${esc(ch.tradition)}" placeholder="Например, герметическая традиция" autocomplete="off"></label>
            <label class="field"><span class="field-label">Наставник / тотем</span><input class="input" type="text" data-bind="mentor" value="${esc(ch.mentor)}" placeholder="Например, Крыса" autocomplete="off"></label>
          </div>
          <div class="magic-summary"><span class="micro">Очки силы</span><strong>${fmtAuto(d.powerPoints, 2)}${magic ? ` / ${fmt(magic)}` : ''}</strong><small>${magic ? 'по ценам выбранных сил' : 'сначала задайте Магию'}</small></div>
        </div>
        ${magic <= 0 ? `<div class="warning-box">${icon('info')}<div>Магия сейчас равна 0. Поставьте рейтинг Магии в разделе «Персонаж», если персонаж — адепт, маг или мистический адепт. Ниже можно заранее заполнить заклинания и силы.</div></div>` : ''}
        ${magicReduced ? `<div class="warning-box">${icon('info')}<div>Импланты снизили Сущность, поэтому эффективная Магия уменьшена с ${fmt(ch.magic)} до ${fmt(magic)} (каждый потерянный полный пункт Сущности отнимает 1 Магии/Резонанса).</div></div>` : ''}
      </div>
    </section>`;

    if (!magic && !totalMagicItems) {
      return `
        ${viewHead('Практики маны', 'Магия', 'Заклинания, формулы и силы адепта. Раздел можно заполнить заранее, но производные расчёты требуют рейтинга Магии.', `<button class="btn" type="button" data-nav="character">${icon('character')} Задать Магию</button>`)}
        ${pathNotice}
        ${topPanel}
        <section class="panel mt-16"><div class="panel-body">${emptyState('magic', 'Магия пока не активна', 'Откройте вкладку «Персонаж» и установите рейтинг Магии, если персонаж пробуждённый. После этого добавьте заклинания из Street Grimoire или силы адепта.', `<button class="btn btn-sm btn-primary" type="button" data-nav="character">Перейти к атрибутам</button>`)}</div></section>`;
    }

    const spellsPanel = `<section class="panel">
      <div class="panel-head">
        <div><h3>Заклинания <span class="badge">${ch.spells.length}</span></h3><p>Тип, дальность, длительность и Истощение — из книги. Обучение обычно стоит 5 Кармы, но при создании часть заклинаний может быть бесплатной.</p></div>
        ${allowSpells ? pickerTrigger('Добавить', 'spell', 'Добавить заклинание') : '<span class="badge amber">Недоступно для этого пути</span>'}
      </div>
      <div class="panel-body flush">
        ${ch.spells.length ? `<div class="line-items">${ch.spells.map(spellRowHtml).join('')}</div>` : emptyState('magic', 'Заклинаний пока нет', allowSpells ? 'В каталоге — основные заклинания и расширенный Street Grimoire. Найдите нужное по названию или категории.' : `Заклинания недоступны для пути «${pathLabel}».`, allowSpells ? spellAddAction : '')}
      </div>
    </section>`;

    const powersPanel = `<section class="panel">
      <div class="panel-head">
        <div><h3>Силы адепта <span class="badge">${ch.powers.length}</span></h3><p>Для рейтинговых сил стоимость умножается на уровень. Обычный адепт получает количество ОС, равное рейтингу Магии; мистический адепт покупает их за Карму.</p></div>
        ${allowPowers ? pickerTrigger('Добавить', 'power', 'Добавить силу адепта') : '<span class="badge amber">Недоступно для этого пути</span>'}
      </div>
      <div class="panel-body flush">
        ${ch.powers.length ? `<div class="line-items">${ch.powers.map(powerRowHtml).join('')}</div>` : emptyState('magic', 'Сил адепта пока нет', allowPowers ? 'Боевое чутьё, кинесика, повышенная точность и десятки других сил из основной книги и Street Grimoire.' : `Силы адепта недоступны для пути «${pathLabel}».`, allowPowers ? powerAddAction : '')}
      </div>
    </section>`;

    return `
      ${viewHead('Пробуждённые', 'Магия', 'Заклинания, известные формулы и силы адепта. Пункты меню показывают, сколько позиций уже добавлено; всё можно править в любой момент.')}
      ${pathNotice}
      ${topPanel}
      ${incompatibleSpells}
      ${incompatiblePowers}
      ${d.powerPoints > magic && magic ? `<div class="warning-box">${icon('warning')}<div>Стоимость сил (${fmtAuto(d.powerPoints, 2)} ОС) превышает текущую Магию (${fmt(magic)}). Проверьте уровни сил или рейтинг Магии.</div></div>` : ''}
      <div class="grid grid-2 mt-16">
        ${spellsPanel}
        ${powersPanel}
      </div>`;
  }

  function knowledgeAttributeFor(entry) {
    return ATTRS.includes(entry.attribute) ? entry.attribute : 'intuition';
  }

  function knowledgePool(entry) {
    const attr = attrTotal(knowledgeAttributeFor(entry));
    return Math.max(0, attr + num(entry.rating) - getDerived().woundPenalty);
  }

  function knowledgeCardHtml(entry) {
    const attr = knowledgeAttributeFor(entry);
    const pool = knowledgePool(entry);
    return `<article class="knowledge-card" data-item-uid="${esc(entry.uid)}">
      <div class="knowledge-card-head">
        <div><strong>${esc(entry.name)}</strong><div class="chip-row" style="margin-top:4px"><span class="badge">${esc(entry.category || 'Прочее')}</span><span class="badge cyan">${esc(ATTR_LABELS[attr])}</span></div></div>
        <button class="icon-btn is-danger" type="button" data-action="remove-row" data-arr="knowledge" data-uid="${esc(entry.uid)}" aria-label="Удалить знание ${esc(entry.name)}" title="Удалить">${icon('trash')}</button>
      </div>
      <div class="knowledge-card-fields">
        <label class="mini-field">Рейтинг<input class="input" type="number" data-arr="knowledge" data-uid="${esc(entry.uid)}" data-key="rating" value="${esc(entry.rating)}" min="0" max="12" step="1"></label>
        <label class="mini-field">Атрибут<select class="input" data-arr="knowledge" data-uid="${esc(entry.uid)}" data-key="attribute">${['logic', 'intuition', 'charisma'].map(key => `<option value="${key}"${key === attr ? ' selected' : ''}>${ATTR_LABELS[key]}</option>`).join('')}</select></label>
        <input class="input" type="text" data-arr="knowledge" data-uid="${esc(entry.uid)}" data-key="spec" value="${esc(entry.spec || '')}" placeholder="Специализация / язык" aria-label="Специализация ${esc(entry.name)}">
        <input class="input" type="text" data-arr="knowledge" data-uid="${esc(entry.uid)}" data-key="note" value="${esc(entry.note || '')}" placeholder="Заметка" aria-label="Заметка к ${esc(entry.name)}">
      </div>
      <div class="knowledge-card-pool"><strong>${pool}к6</strong><small>кубиков</small></div>
    </article>`;
  }

  function renderKnowledge() {
    const ch = state.character;
    const plan = computeCreationPlan();
    const categories = ['Академическое', 'Профессиональное', 'Занимательное', 'Уличное', 'Язык', 'Прочее'];
    return `
      ${viewHead('Справочник бегущего', 'Знания и языки', 'Здесь хранятся знания, языки и собственные компетенции персонажа. Добавляйте свои записи: рейтинг, категорию, атрибут и специализацию. Пул кубиков считается как атрибут + рейтинг − раны.')}
      <div class="summary-strip">
        ${summaryBox('Очки знаний и языков', `${plan.knowledgeSpent} / ${plan.knowledgeBudget}`)}
        ${summaryBox('Формула бюджета', '(Логика + Интуиция) × 2')}
        ${summaryBox('Записей в разделе', `${ch.knowledge.length}`)}
      </div>
      ${plan.knowledgeSpent > plan.knowledgeBudget ? warningBox([`Очки знаний и языков превышены на ${plan.knowledgeSpent - plan.knowledgeBudget}`]) : ''}
      <section class="panel mt-16">
        <div class="panel-head">
          <div><h2>Добавить знание или язык</h2><p>Укажите название, выберите категорию и атрибут. Для языка в качестве названия впишите язык, а в специализацию — диалект или жаргон.</p></div>
        </div>
        <div class="panel-body">
          <div class="knowledge-add-grid">
            <input class="input" id="customKnowledgeName" type="text" placeholder="Название (например, «История Третьей Мировой» или «Русский язык»)" aria-label="Название знания">
            <select class="input" id="customKnowledgeCategory" aria-label="Категория знания">${categories.map(category => `<option value="${category}">${category}</option>`).join('')}</select>
            <select class="input" id="customKnowledgeAttribute" aria-label="Атрибут знания">${['logic', 'intuition', 'charisma'].map(key => `<option value="${key}"${key === 'intuition' ? ' selected' : ''}>${ATTR_LABELS[key]}</option>`).join('')}</select>
            <label class="mini-field">Рейтинг<input class="input" id="customKnowledgeRating" type="number" min="0" max="12" step="1" value="1"></label>
            <input class="input" id="customKnowledgeSpec" type="text" placeholder="Специализация / язык" aria-label="Специализация знания">
            <input class="input" id="customKnowledgeNote" type="text" placeholder="Заметка" aria-label="Заметка к знанию">
            <button class="btn btn-primary" type="button" data-action="add-knowledge">${icon('plus')} Добавить</button>
          </div>
        </div>
      </section>
      <section class="panel mt-16">
        <div class="panel-head"><div><h2>Мои знания <span class="badge">${ch.knowledge.length}</span></h2><p>Рейтинг, атрибут и специализацию можно менять прямо в карточке.</p></div></div>
        <div class="panel-body flush">
          ${ch.knowledge.length ? `<div class="knowledge-grid">${ch.knowledge.map(knowledgeCardHtml).join('')}</div>` : emptyState('knowledge', 'Пока нет знаний', 'Добавьте первое знание или язык через форму выше.', '')}
        </div>
      </section>`;
  }

  // -----------------------------------------------------------------------
  // Vehicles
  // -----------------------------------------------------------------------

  function vehicleCardHtml(entry) {
    return `<article class="item-card" data-item-uid="${esc(entry.uid)}">
      <div class="item-head">
        <div class="item-heading">
          <h3 class="item-title">${esc(entry.name)}</h3>
          <div class="chip-row" style="margin-top:6px">
            <span class="badge cyan">${esc(kindLabel(entry.kind))}</span>
            <span class="badge">${esc(entry.group || entry.vehicleClass || '')}</span>
            ${sourceBadge(entry)}
          </div>
        </div>
        <div class="item-actions">${wirelessControlHtml(entry, 'vehicles')}<button class="icon-btn is-danger" type="button" data-action="remove-row" data-arr="vehicles" data-uid="${esc(entry.uid)}" aria-label="Удалить транспорт ${esc(entry.name)}" title="Удалить">${icon('trash')}</button></div>
      </div>
      <div class="stat-chips">${statChips(entry.stats, 9)}</div>
      <div class="item-fields">
        <label class="mini-field">Цена за ед.<input class="input" type="number" data-arr="vehicles" data-uid="${esc(entry.uid)}" data-key="cost" value="${entry.costKnown ? esc(entry.cost) : ''}" min="0" step="1" placeholder="—"></label>
        <label class="mini-field">Кол-во<input class="input" type="number" data-arr="vehicles" data-uid="${esc(entry.uid)}" data-key="qty" value="${esc(entry.qty)}" min="1" step="1"></label>
      </div>
      ${!entry.costKnown ? '<div class="warning-text">Цена не указана — введите её вручную.</div>' : ''}
      ${wirelessNoteHtml(entry)}
      <input class="note-input" type="text" data-arr="vehicles" data-uid="${esc(entry.uid)}" data-key="note" value="${esc(entry.note || '')}" placeholder="Заметка: имя машины, тюнинг, оружие, хозяин…" aria-label="Заметка к ${esc(entry.name)}">
    </article>`;
  }

  function renderVehicles() {
    const ch = state.character;
    const total = ch.vehicles.reduce((sum, entry) => sum + num(entry.cost) * Math.max(1, num(entry.qty, 1)), 0);
    const drones = ch.vehicles.filter(entry => entry.kind === 'drone').length;
    return `
      ${viewHead('Колеса, крылья и дроны', 'Транспорт', 'Наземные, водные и воздушные машины, а также дроны из Rigger 5.0. Характеристики и цена берутся из каталога, количество и заметки редактируются.', pickerTrigger('Добавить транспорт', 'vehicle,drone', 'Добавить транспорт или дрон'))}
      <div class="summary-strip">
        ${summaryBox('Транспорт и дроны', `${ch.vehicles.length} <small>${plural(ch.vehicles.length, ['позиция', 'позиции', 'позиций'])}</small>`)}
        ${summaryBox('Из них дронов', String(drones))}
        ${summaryBox('Стоимость', fmtMoney(total))}
      </div>
      <section class="panel mt-16">
        <div class="panel-head">
          <div><h2>Гараж <span class="badge">${ch.vehicles.length}</span></h2><p>Сюда попадают и личные машины, и дроны. Для управления дронами понадобится соответствующий навык «Пилотирование».</p></div>
          ${pickerTrigger('Добавить', 'vehicle,drone', 'Добавить транспорт или дрон')}
        </div>
        <div class="panel-body flush">
          ${ch.vehicles.length ? `<div class="cards-grid">${ch.vehicles.map(vehicleCardHtml).join('')}</div>` : emptyState('vehicle', 'Гараж пуст', 'Добавьте байк, фургон, катер или дрон. В таблицах Rigger 5.0 есть десятки моделей для любой роли.', `<button class="btn btn-sm" type="button" data-action="open-picker" data-kinds="vehicle,drone" data-picker-title="Добавить транспорт или дрон">${icon('plus')} Выбрать из книг</button>`)}
        </div>
      </section>`;
  }

  // -----------------------------------------------------------------------
  // Notes and contacts
  // -----------------------------------------------------------------------

  function contactRowHtml(contact) {
    return `<div class="contact-row">
      <input class="input contact-name" type="text" data-arr="contacts" data-uid="${esc(contact.uid)}" data-key="name" value="${esc(contact.name || '')}" placeholder="Имя контакта" aria-label="Имя контакта">
      <input class="input contact-role" type="text" data-arr="contacts" data-uid="${esc(contact.uid)}" data-key="role" value="${esc(contact.role || '')}" placeholder="Кто он и чем полезен" aria-label="Описание контакта">
      <div class="contact-numbers">
        <label class="mini-field">Связи<input class="input" type="number" data-arr="contacts" data-uid="${esc(contact.uid)}" data-key="connection" value="${esc(contact.connection)}" min="1" max="12" step="1"></label>
        <label class="mini-field">Лояльность<input class="input" type="number" data-arr="contacts" data-uid="${esc(contact.uid)}" data-key="loyalty" value="${esc(contact.loyalty)}" min="1" max="12" step="1"></label>
      </div>
      <button class="icon-btn is-danger contact-remove" type="button" data-action="remove-contact" data-uid="${esc(contact.uid)}" aria-label="Удалить контакт" title="Удалить">${icon('trash')}</button>
    </div>`;
  }

  function renderNotes() {
    const ch = state.character;
    return `
      ${viewHead('Между бегами', 'Заметки и контакты', 'История персонажа, цели, долги и связи. Контакты хранятся отдельно, чтобы не искать их среди длинного текста.')}
      <div class="grid grid-main-side">
        <section class="panel">
          <div class="panel-head">
            <div><h2>История и заметки</h2><p>Всё, что не влезло в поля листа: предыстория, отношения, планы, подозрения.</p></div>
          </div>
          <div class="panel-body">
            <textarea class="input" data-bind="notes" rows="16" placeholder="Кто этот бегущий? Откуда он? Чего хочет? Кому должен?" aria-label="Заметки персонажа">${esc(ch.notes)}</textarea>
          </div>
        </section>
        <section class="panel">
          <div class="panel-head">
            <div><h2>Контакты <span class="badge">${ch.contacts.length}</span></h2><p>Связи — влияние и доступность контакта, Лояльность — готовность помочь.</p></div>
            <button class="btn btn-sm" type="button" data-action="add-contact">${icon('plus')} Добавить</button>
          </div>
          <div class="panel-body flush">
            ${ch.contacts.length ? ch.contacts.map(contactRowHtml).join('') : emptyState('notes', 'Контактов пока нет', 'Фиксер, уличный док, торговец информацией — добавьте тех, к кому персонаж может обратиться.', `<button class="btn btn-sm" type="button" data-action="add-contact">${icon('plus')} Добавить контакт</button>`)}
          </div>
        </section>
      </div>`;
  }

  // -----------------------------------------------------------------------
  // Lifestyle: base level, categories, home upgrades
  // -----------------------------------------------------------------------

  function lifestyleCategoryHtml(label, value, maximum) {
    const percent = maximum ? clamp(Math.round((num(value) / Math.max(1, num(maximum))) * 100), 0, 100) : 0;
    return `<div class="lifestyle-category">
      <div class="lifestyle-category-head"><span>${esc(label)}</span><strong>${esc(value)}${maximum !== null && maximum !== undefined ? ` <small>/ ${esc(maximum)}</small>` : ''}</strong></div>
      ${maximum !== null && maximum !== undefined ? `<div class="meter compact-meter"><div class="meter-fill" style="width:${percent}%"></div></div>` : ''}
    </div>`;
  }

  function lifestyleUpgradeCardsHtml() {
    const query = norm(state.ui.lifestyleQuery || '');
    const type = state.ui.lifestyleType || 'all';
    const selectedIds = state.character.lifestyleUpgrades || [];
    const items = (DATA.lifestyleUpgrades || []).filter(item => {
      if (type !== 'all' && item.type !== type) return false;
      if (!query) return true;
      return norm(`${item.name} ${item.type || ''} ${item.summary || ''} ${item.minLifestyle || ''}`).includes(query);
    });
    if (!items.length) return emptyState('search', 'Улучшений не найдено', 'Попробуйте другое слово или сбросьте фильтр типа.');
    return `<div class="lifestyle-upgrade-grid">${items.map(item => {
      const selected = selectedIds.includes(item.id);
      return `<article class="lifestyle-upgrade ${selected ? 'is-selected' : ''}">
        <div class="lifestyle-upgrade-head">
          <strong>${esc(item.name)}</strong>
          <button class="btn btn-sm ${selected ? '' : 'btn-primary'}" type="button" data-action="toggle-lifestyle-upgrade" data-id="${esc(item.id)}" aria-pressed="${selected}">${selected ? 'Убрать' : '+ Добавить'}</button>
        </div>
        <div class="chip-row lifestyle-upgrade-meta">
          <span class="badge">${esc(item.type)}</span>
          <span class="badge amber">${esc(item.points)} ${plural(num(item.points), ['очко', 'очка', 'очков'])}</span>
          <span class="badge">от «${esc(item.minLifestyle)}»</span>
        </div>
        <div class="lifestyle-upgrade-cost">${esc(item.monthlyLabel)}</div>
        <p class="lifestyle-upgrade-summary">${esc(item.summary)}</p>
      </article>`;
    }).join('')}</div>`;
  }

  function renderLifestyle() {
    const ch = state.character;
    const life = currentLifestyle();
    const meta = currentMetatype();
    const multiplier = lifestyleMetatypeMultiplier(ch);
    const selected = (ch.lifestyleUpgrades || []).map(id => LIFESTYLE_UPGRADES_BY_ID.get(id)).filter(Boolean);
    const extras = selected.reduce((sum, item) => sum + num(item.monthlyCost, 0), 0);
    const baseMonthly = lifestyleBaseMonthly(ch);
    const monthlyTotal = baseMonthly + extras;
    const spentPoints = selected.reduce((sum, item) => sum + num(item.points, 0), 0);
    const bonusPoints = typeof life.points === 'number' ? life.points : null;
    const type = state.ui.lifestyleType || 'all';
    const typeOptions = ['all', 'Актив', 'Услуга', 'Внешние'].map(value => `<option value="${esc(value)}"${value === type ? ' selected' : ''}>${value === 'all' ? 'Все типы' : value}</option>`).join('');
    return `
      ${viewHead('Быт', 'Уровень жизни', 'Базовый уровень жизни, его категории и улучшения жилья из Run Faster. Отмечайте активы, услуги и внешние опции; ежемесячная стоимость и очки улучшений сразу пересчитываются.', `<button class="btn" type="button" data-nav="character">${icon('character')} К персонажу</button>`)}
      <section class="panel">
        <div class="panel-head">
          <div><h2>Базовый уровень жизни</h2><p>Категории: Комфорт и потребности, Охрана, Соседство. В скобках — допустимый максимум категории; очки можно тратить на повышение категорий или на улучшения.</p></div>
        </div>
        <div class="panel-body">
          <div class="lifestyle-current">
            <label class="field"><span class="field-label">Выбранный уровень жизни</span><select class="input" data-bind="lifestyle">${lifestyleOptions(ch.lifestyle)}</select></label>
            <p class="lifestyle-current-note">${esc(life.note || '')}</p>
          </div>
          <div class="lifestyle-category-grid">
            ${lifestyleCategoryHtml('Комфорт и потребности', life.comfort, life.comfortMax)}
            ${lifestyleCategoryHtml('Охрана', life.security, life.securityMax)}
            ${lifestyleCategoryHtml('Соседство', life.neighborhood, life.neighborhoodMax)}
            ${lifestyleCategoryHtml('Очки улучшений', life.points, null)}
          </div>
          <div class="summary-strip mt-16">
            ${summaryBox('Базовый уровень', `${esc(life.name)} <small>${fmtMoney(baseMonthly)}</small>`, multiplier === 1 ? '' : `<small>${esc(meta.name)}: ×${fmt(multiplier, 1)} к цене уровня</small>`)}
            ${summaryBox('Улучшения', `+${fmtMoney(extras)} <small>${selected.length} ${plural(selected.length, ['опция', 'опции', 'опций'])}</small>`)}
            ${summaryBox('Итого в месяц', fmtMoney(monthlyTotal))}
            ${summaryBox('Очки улучшений', `${spentPoints} <small>/ ${esc(life.points)}</small>`)}
          </div>
          ${multiplier !== 1 ? `<div class="save-note" style="margin-top:10px"><strong>${esc(meta.name)}:</strong> базовый ежемесячный уровень жизни стоит ×${fmt(multiplier, 1)}. Дварфы платят на 20% больше, тролли — вдвое (ОКП SR5, стр. 459).</div>` : ''}
          ${bonusPoints !== null && spentPoints > bonusPoints ? `<div class="warning-text">Отмеченные улучшения требуют больше очков, чем даёт уровень жизни: превышение на ${spentPoints - bonusPoints}.</div>` : ''}
          <p class="save-note" style="margin-top:12px">Подборка активов и услуг из главы Run Faster «Уровень жизни» (PDF 281–286). Стоимость улучшений прибавляется к базовой ежемесячной плате с учётом метатипа; правила повышения категорий и особые ограничения сверяйте с книгой.</p>
        </div>
      </section>
      <section class="panel mt-16">
        <div class="panel-head">
          <div><h2>Улучшения, активы и услуги <span class="badge">${selected.length}</span></h2><p>Нажмите «Добавить», чтобы отметить улучшение. Повторное нажатие убирает его и уменьшает ежемесячную стоимость.</p></div>
          <div class="lifestyle-filters">
            <div class="input-wrap">${icon('search')}<input class="input" id="lifestyleSearch" type="search" placeholder="Найти: бассейн, тир…" value="${esc(state.ui.lifestyleQuery || '')}" autocomplete="off" aria-label="Поиск по улучшениям"></div>
            <select class="input picker-filter" id="lifestyleType" aria-label="Тип улучшения">${typeOptions}</select>
          </div>
        </div>
        <div class="panel-body" id="lifestyleUpgradeCards">${lifestyleUpgradeCardsHtml()}</div>
      </section>`;
  }

  function toggleLifestyleUpgrade(id) {
    if (!LIFESTYLE_UPGRADES_BY_ID.has(id)) return;
    const current = Array.isArray(state.character.lifestyleUpgrades) ? state.character.lifestyleUpgrades : [];
    if (current.includes(id)) state.character.lifestyleUpgrades = current.filter(item => item !== id);
    else state.character.lifestyleUpgrades = [...current, id];
    saveState();
    renderView(true);
  }

  // -----------------------------------------------------------------------
  // Library: the browsable catalog
  // -----------------------------------------------------------------------

  const KIND_ORDER = {
    weapon: 0, armor: 1, cyberware: 2, bioware: 3, nanoware: 4, geneware: 5, drug: 6,
    vehicle: 7, drone: 8, spell: 9, power: 10, quality: 11,
  };

  function sortCatalog(items, tabId = 'all') {
    return [...items].sort((left, right) => {
      if (tabId === 'all') {
        const kindDiff = (KIND_ORDER[left.kind] ?? 99) - (KIND_ORDER[right.kind] ?? 99);
        if (kindDiff) return kindDiff;
      }
      const groupDiff = String(left.group || '').localeCompare(String(right.group || ''), 'ru');
      if (groupDiff) return groupDiff;
      return String(left.name || '').localeCompare(String(right.name || ''), 'ru');
    });
  }

  function libraryTabConfig() {
    return LIB_TABS.find(tab => tab.id === state.ui.library.tab) || LIB_TABS[0];
  }

  function libraryBaseItems(tab = libraryTabConfig()) {
    return tab.kinds ? ALL_CATALOG.filter(item => tab.kinds.includes(item.kind)) : ALL_CATALOG;
  }

  function libraryGroupValues(tab = libraryTabConfig()) {
    return [...new Set(libraryBaseItems(tab).map(item => item.group).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, 'ru'));
  }

  function libraryBookValues(tab = libraryTabConfig()) {
    const ids = new Set(libraryBaseItems(tab).map(item => item.book).filter(Boolean));
    return DATA.sources.filter(book => ids.has(book.id));
  }

  function ensureLibraryFilters() {
    const lib = state.ui.library;
    const tab = libraryTabConfig();
    if (!libraryBookValues(tab).some(book => book.id === lib.book)) lib.book = 'all';
    if (lib.group !== 'all' && !libraryGroupValues(tab).includes(lib.group)) lib.group = 'all';
    lib.query = String(lib.query || '');
    lib.visible = Math.max(12, int(lib.visible, 24));
  }

  function libraryFilteredItems() {
    const lib = state.ui.library;
    const tab = libraryTabConfig();
    const query = norm(lib.query);
    return sortCatalog(libraryBaseItems(tab).filter(item => {
      if (lib.book !== 'all' && item.book !== lib.book) return false;
      if (lib.group !== 'all' && (item.group || '') !== lib.group) return false;
      if (!query) return true;
      return norm(`${item.name} ${item.group || ''} ${item.source || ''} ${kindLabel(item.kind)}`).includes(query);
    }), tab.id);
  }

  function isUniqueKindAdded(item) {
    if (item.kind === 'quality') return state.character.qualities.some(entry => entry.catalogId === item.id || norm(entry.name) === norm(item.name));
    if (item.kind === 'spell') return state.character.spells.some(entry => entry.catalogId === item.id);
    if (item.kind === 'power') return state.character.powers.some(entry => entry.catalogId === item.id);
    return false;
  }

  function libraryCardHtml(item) {
    const added = isUniqueKindAdded(item);
    return `<article class="lib-card">
      <div class="lib-card-top">
        <div class="chip-row">${itemKindBadge(item)}${sourceBadge(item)}</div>
      </div>
      <h3>${esc(item.name)}</h3>
      ${item.group ? `<p class="item-sub" style="margin-top:-3px">${esc(item.group)}</p>` : ''}
      <div class="stat-chips">${catalogChips(item, 6)}</div>
      <div class="lib-card-bottom">
        <span class="cost">${esc(catalogPrice(item))}</span>
        <button class="btn btn-sm ${added ? '' : 'btn-primary'}" type="button" data-action="picker-add" data-id="${esc(item.id)}">${icon(added ? 'check' : 'plus')} ${added ? 'Уже в листе' : 'В лист'}</button>
      </div>
    </article>`;
  }

  function libraryResultsHtml() {
    ensureLibraryFilters();
    const filtered = libraryFilteredItems();
    const lib = state.ui.library;
    const visible = filtered.slice(0, lib.visible);
    if (!filtered.length) {
      return `<div class="lib-summary"><span class="lib-count">Найдено: <strong style="color:var(--text)">0</strong></span></div>
        ${emptyState('search', 'По этому запросу ничего нет', 'Попробуйте другое название, смените источник или подтип. В библиотеке ищутся русские названия, группы и названия книг.')}`;
    }
    return `<div class="lib-summary">
      <span class="lib-count">Найдено: <strong>${fmt(filtered.length)}</strong> ${plural(filtered.length, ['позиция', 'позиции', 'позиций'])}</span>
      <span class="lib-count">Показано: ${visible.length}</span>
    </div>
    <div class="lib-grid">${visible.map(libraryCardHtml).join('')}</div>
    ${filtered.length > visible.length ? `<div class="lib-more"><button class="btn" type="button" data-action="library-more">Показать ещё ${Math.min(24, filtered.length - visible.length)}</button></div>` : ''}`;
  }

  function renderLibrary() {
    ensureLibraryFilters();
    const lib = state.ui.library;
    const tab = libraryTabConfig();
    const counts = Object.fromEntries(LIB_TABS.map(item => [item.id, libraryBaseItems(item).length]));
    const tabsHtml = LIB_TABS.map(item => `<button class="lib-tab ${item.id === tab.id ? 'is-active' : ''}" type="button" data-action="library-tab" data-tab="${item.id}">${esc(item.label)} <span>${counts[item.id]}</span></button>`).join('');
    const books = libraryBookValues(tab);
    const emptyBookSelect = books.length ? '' : '<option value="all">Все источники</option>';
    const bookOptions = `<option value="all"${lib.book === 'all' ? ' selected' : ''}>Все источники</option>` + books.map(book => `<option value="${esc(book.id)}"${lib.book === book.id ? ' selected' : ''}>${esc(book.short)}</option>`).join('') + emptyBookSelect;
    const groups = libraryGroupValues(tab);
    const groupOptions = `<option value="all"${lib.group === 'all' ? ' selected' : ''}>Все подтипы</option>` + groups.map(group => `<option value="${esc(group)}"${lib.group === group ? ' selected' : ''}>${esc(group)}</option>`).join('');
    return `
      ${viewHead('Справочник', 'Библиотека', `${fmt(ALL_CATALOG.length)} ${plural(ALL_CATALOG.length, ['позиция', 'позиции', 'позиций'])} из семи книг: оружие и броня, аугментации, транспорт, заклинания, силы и качества. Ищите по названию и добавляйте нужное в лист.`)}
      <section class="panel">
        <div class="panel-body">
          <div class="lib-tabs" role="tablist" aria-label="Категории библиотеки">${tabsHtml}</div>
          <div class="library-toolbar">
            <div class="input-wrap">${icon('search')}<input class="input" id="librarySearch" type="search" placeholder="Найти в книгах: «пистолет», «реакция», «дух»…" value="${esc(lib.query)}" aria-label="Поиск по библиотеке" autocomplete="off"></div>
            <select class="input" id="libraryBook" aria-label="Источник">${bookOptions}</select>
            <select class="input" id="libraryGroup" aria-label="Подтип">${groupOptions}</select>
          </div>
          <div id="libraryResults">${libraryResultsHtml()}</div>
        </div>
      </section>`;
  }

  function refreshLibraryResults() {
    const host = document.getElementById('libraryResults');
    if (host) host.innerHTML = libraryResultsHtml();
  }

  // -----------------------------------------------------------------------
  // Picker modal and new-character modal
  // -----------------------------------------------------------------------

  function modalRoot() {
    return document.getElementById('modalRoot');
  }

  function modalIsOpen() {
    return modalRoot().childElementCount > 0;
  }

  function closeModal() {
    const hadEditableModal = Boolean(weaponModalState || inventoryModalState);
    modalRoot().innerHTML = '';
    document.body.classList.remove('modal-open');
    const appShell = document.querySelector('.app-shell');
    if (appShell) appShell.inert = false;
    pickerState = null;
    pendingAddState = null;
    weaponModalState = null;
    inventoryModalState = null;
    diceModalState = null;
    if (lastFocusedBeforeModal && lastFocusedBeforeModal.isConnected) {
      lastFocusedBeforeModal.focus({ preventScroll: true });
    } else {
      document.getElementById('mainContent')?.focus({ preventScroll: true });
    }
    lastFocusedBeforeModal = null;
    if (hadEditableModal) renderView(true);
  }

  function showModal(html) {
    const active = document.activeElement;
    // При замене одного диалога другим (пикер → карточка) сохраняем
    // исходную кнопку-инициатор, а не элемент исчезающего окна.
    if (active && active !== document.body && !modalRoot().contains(active)) lastFocusedBeforeModal = active;
    modalRoot().innerHTML = html;
    document.body.classList.add('modal-open');
    const appShell = document.querySelector('.app-shell');
    if (appShell) appShell.inert = true;
    const dialog = modalRoot().querySelector('[role="dialog"]');
    if (dialog) {
      if (!dialog.hasAttribute('tabindex')) dialog.setAttribute('tabindex', '-1');
      dialog.focus({ preventScroll: true });
    }
  }

  function trapModalFocus(event) {
    const dialog = modalRoot().querySelector('[role="dialog"]');
    if (!dialog) return;
    const focusable = [...dialog.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
      .filter(element => element.getClientRects().length > 0);
    if (!focusable.length) { event.preventDefault(); dialog.focus({ preventScroll: true }); return; }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!dialog.contains(document.activeElement)) { event.preventDefault(); first.focus({ preventScroll: true }); return; }
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus({ preventScroll: true }); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus({ preventScroll: true }); }
  }

  let pickerState = null;
  let pendingAddState = null;
  let weaponModalState = null;
  let inventoryModalState = null;
  let diceModalState = null;

  function pickerSearchText(item) {
    return norm(`${item.name} ${item.group || ''} ${item.source || ''} ${kindLabel(item.kind)} ${item.summary || ''} ${(item.skills || []).join(' ')}`);
  }

  function pickerSummaryText(item) {
    if (item.kind === 'quality') return item.summary || '';
    if (item.kind === 'skillgroup') return `В группу входят: ${(item.skills || []).join(', ')}`;
    return '';
  }

  function pickerFacetItems() {
    const s = pickerState;
    return s.items.filter(item => {
      if (s.book !== 'all' && item.book !== s.book) return false;
      if (s.kind !== 'all' && item.kind !== s.kind) return false;
      if (s.polarity !== 'all' && item.kind === 'quality' && item.polarity !== s.polarity) return false;
      if (s.attribute !== 'all' && pickerAttributeValue(item) !== s.attribute) return false;
      return true;
    });
  }

  function pickerFilteredItems() {
    if (!pickerState) return [];
    const s = pickerState;
    const query = norm(s.query);
    return s.items.filter(item => {
      if (s.book !== 'all' && item.book !== s.book) return false;
      if (s.kind !== 'all' && item.kind !== s.kind) return false;
      if (s.polarity !== 'all' && item.kind === 'quality' && item.polarity !== s.polarity) return false;
      if (s.group !== 'all' && (item.group || '') !== s.group) return false;
      if (s.attribute !== 'all' && pickerAttributeValue(item) !== s.attribute) return false;
      if (!query) return true;
      return pickerSearchText(item).includes(query);
    });
  }

  function pickerAttributeValue(item) {
    if (item.special === 'magic') return 'magic';
    if (item.special === 'resonance') return 'resonance';
    return item.attribute || '';
  }

  function ensurePickerFilters() {
    const s = pickerState;
    if (!s) return;
    const books = new Set(s.items.map(item => item.book).filter(Boolean));
    if (s.book !== 'all' && !books.has(s.book)) s.book = 'all';
    const kinds = new Set(s.items.map(item => item.kind));
    if (s.kind !== 'all' && !kinds.has(s.kind)) s.kind = 'all';
    const facets = pickerFacetItems();
    const groups = new Set(facets.map(item => item.group).filter(Boolean));
    if (s.group !== 'all' && !groups.has(s.group)) s.group = 'all';
    const attributes = new Set(s.items.map(pickerAttributeValue).filter(Boolean));
    if (s.attribute !== 'all' && !attributes.has(s.attribute)) s.attribute = 'all';
  }

  function pickerOptionsHtml(entries, selected) {
    return entries.map(([value, label]) => `<option value="${esc(value)}"${value === selected ? ' selected' : ''}>${esc(label)}</option>`).join('');
  }

  function pickerModalHtml() {
    const s = pickerState;
    const counts = Object.fromEntries(s.items.map(item => [item.kind, 0]));
    for (const item of s.items) counts[item.kind] = (counts[item.kind] || 0) + 1;
    const books = [...new Set(s.items.map(item => item.book).filter(Boolean))];
    const kinds = [...new Set(s.items.map(item => item.kind))];
    const facets = pickerFacetItems();
    const groups = [...new Set(facets.map(item => item.group).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ru'));
    const attributes = [...new Set(s.items.map(pickerAttributeValue).filter(Boolean))];
    const hasPolarities = s.items.some(item => item.kind === 'quality' && item.polarity === 'positive')
      && s.items.some(item => item.kind === 'quality' && item.polarity === 'negative');
    const controls = [];
    if (kinds.length > 1) {
      controls.push(`<select class="input picker-filter" id="pickerKind" aria-label="Тип позиции">${pickerOptionsHtml([['all', 'Все типы'], ...kinds.map(kind => [kind, `${kindLabel(kind)} (${counts[kind] || 0})`])], s.kind)}</select>`);
    }
    if (books.length > 1) {
      controls.push(`<select class="input picker-filter" id="pickerBook" aria-label="Книга">${pickerOptionsHtml([['all', 'Все книги'], ...books.map(book => [book, BOOKS[book]?.short || book])], s.book)}</select>`);
    }
    if (groups.length > 1) {
      controls.push(`<select class="input picker-filter" id="pickerGroup" aria-label="Подтип">${pickerOptionsHtml([['all', 'Все подтипы'], ...groups.map(group => [group, group])], s.group)}</select>`);
    }
    if (attributes.length > 1) {
      const attributeLabels = { ...ATTR_LABELS, magic: 'Магия', resonance: 'Резонанс' };
      controls.push(`<select class="input picker-filter" id="pickerAttribute" aria-label="Атрибут навыка">${pickerOptionsHtml([['all', 'Все атрибуты'], ...attributes.map(value => [value, attributeLabels[value] || value])], s.attribute)}</select>`);
    }
    if (hasPolarities && !s.lockPolarity) {
      controls.push(`<select class="input picker-filter" id="pickerPolarity" aria-label="Вид качества">${pickerOptionsHtml([['all', 'Все качества'], ['positive', 'Достоинства'], ['negative', 'Недостатки']], s.polarity)}</select>`);
    }
    const active = s.book !== 'all' || s.kind !== 'all' || s.group !== 'all'
      || s.attribute !== 'all' || (!s.lockPolarity && s.polarity !== s.defaultPolarity);
    if (active) controls.push('<button class="btn btn-sm picker-reset" type="button" data-action="picker-reset">Сбросить фильтры</button>');
    const total = s.items.length;
    const found = pickerFilteredItems().length;
    return `<div class="modal-backdrop">
      <section class="modal" role="dialog" aria-modal="true" aria-labelledby="pickerTitle">
        <div class="modal-head">
          <div><h2 id="pickerTitle">${esc(s.title)}</h2><p>Кликните по строке, чтобы выбрать позицию. Для качеств и имплантов откроется окно с описанием и выбором уровня.</p></div>
          <button class="icon-btn" type="button" data-action="close-modal" aria-label="Закрыть">${icon('close')}</button>
        </div>
        <div class="modal-content">
          <div class="picker-controls">
            <div class="input-wrap picker-search">${icon('search')}<input class="input" id="pickerSearch" type="search" placeholder="Поиск по названию, подтипу или книге…" value="${esc(s.query)}" autocomplete="off" aria-label="Поиск по каталогу"></div>
            ${controls.join('')}
          </div>
          <div class="picker-summary"><span id="pickerCount">Найдено: ${found} из ${total}</span><span>Доступно: ${total}</span></div>
          <div class="picker-list" id="pickerResults">${pickerResultsHtml()}</div>
        </div>
      </section>
    </div>`;
  }

  function pickerResultsHtml() {
    if (!pickerState) return '';
    const filtered = pickerFilteredItems();
    const visible = filtered.slice(0, 80);
    if (!filtered.length) {
      return emptyState('search', 'Ничего не найдено', 'Попробуйте другое название или сбросьте фильтры: книгу, подтип и тип позиции.');
    }
    return visible.map(item => {
      const summary = pickerSummaryText(item);
      return `<button class="picker-row" type="button" data-action="picker-add" data-id="${esc(item.id)}">
        <div class="picker-row-main">
          <p class="picker-row-name">${esc(item.name)}</p>
          <div class="picker-row-meta">${itemKindBadge(item)}${sourceBadge(item)}${item.group ? `<span class="badge">${esc(item.group)}</span>` : ''}</div>
          ${summary ? `<p class="picker-row-summary">${esc(summary)}</p>` : ''}
          <div class="stat-chips" style="margin-top:6px">${catalogChips(item, 4)}</div>
        </div>
        <span class="picker-row-add" aria-hidden="true">${icon('plus')}</span>
      </button>`;
    }).join('') + (filtered.length > visible.length ? `<div class="picker-summary" style="padding-top:12px"><span>Показано ${visible.length} из ${filtered.length}</span><span>Уточните поиск или фильтры, чтобы сузить список</span></div>` : '');
  }

  function refreshPickerResults() {
    if (!pickerState) return;
    const host = document.getElementById('pickerResults');
    const count = document.getElementById('pickerCount');
    const filtered = pickerFilteredItems();
    if (host) host.innerHTML = pickerResultsHtml();
    if (count) count.textContent = `Найдено: ${filtered.length} из ${pickerState.items.length}`;
  }

  function renderPickerModal(focusSelector = '') {
    if (!pickerState) return;
    ensurePickerFilters();
    modalRoot().innerHTML = pickerModalHtml();
    if (focusSelector) window.requestAnimationFrame(() => document.querySelector(focusSelector)?.focus());
  }

  function openPicker(kinds, title, options = {}) {
    const allowed = new Set(kinds || []);
    const items = sortCatalog(PICKABLE_CATALOG.filter(item => allowed.has(item.kind)));
    const polarity = ['positive', 'negative'].includes(options.polarity) ? options.polarity : 'all';
    pickerState = {
      kinds: [...allowed], title: title || 'Выбрать из книг', items, query: '',
      book: 'all', group: 'all', kind: 'all', attribute: 'all', polarity, defaultPolarity: polarity,
      lockPolarity: Boolean(options.polarityLock && polarity !== 'all'),
    };
    ensurePickerFilters();
    showModal(pickerModalHtml());
    window.requestAnimationFrame(() => document.getElementById('pickerSearch')?.focus());
  }

  function qualityAddModalHtml(item) {
    const levels = Array.isArray(item.levels) ? item.levels : [];
    const rating = pendingAddState && pendingAddState.rating ? pendingAddState.rating : (levels[0]?.value ?? 1);
    const levelControl = levels.length > 1
      ? `<label class="field"><span class="field-label">Уровень качества</span><select class="input" id="addQualityLevel">${levels.map(level => `<option value="${esc(level.value)}"${num(level.value) === num(rating) ? ' selected' : ''}>${esc(level.label)}</option>`).join('')}</select></label>`
      : '';
    return `<div class="modal-backdrop">
      <section class="modal modal-narrow" role="dialog" aria-modal="true" aria-labelledby="qualityAddTitle">
        <div class="modal-head">
          <div><h2 id="qualityAddTitle">${esc(item.name)}</h2><p>Стоимость качества фиксирована по книге${levels.length > 1 ? '; выберите уровень или вариант ниже' : ''}.</p></div>
          <button class="icon-btn" type="button" data-action="close-modal" aria-label="Закрыть">${icon('close')}</button>
        </div>
        <div class="modal-content">
          <div class="chip-row">${itemKindBadge(item)}${sourceBadge(item)}<span class="badge acid">${esc(item.karmaLabel || `${fmt(num(item.karma))} Кармы`)}</span></div>
          <div class="modal-text" style="margin-top:12px"><p>${esc(item.summary || 'Описание не распознано — смотрите указанную страницу книги.')}</p></div>
          ${levelControl}
        </div>
        <div class="modal-footer">
          <button class="btn" type="button" data-action="close-modal">Отмена</button>
          <button class="btn btn-primary" type="button" data-action="confirm-add-quality">${icon('plus')} Добавить качество</button>
        </div>
      </section>
    </div>`;
  }

  function openQualityAddModal(item) {
    pendingAddState = { kind: 'quality', item, rating: item.levels?.[0]?.value ?? 1 };
    showModal(qualityAddModalHtml(item));
  }

  function augmentPreviewHtml(item, rating) {
    const preview = makeEntry(item, { rating });
    if (preview.rating !== null && preview.rating !== undefined) syncAugmentForRating(preview);
    return `<div class="augment-preview-grid">
      <div><span class="micro">Рейтинг</span><strong>${preview.rating !== null && preview.rating !== undefined ? esc(preview.rating) : '—'}</strong></div>
      <div><span class="micro">Цена (стандарт)</span><strong>${preview.costKnown ? fmtMoney(preview.unitCost) : '—'}</strong></div>
      <div><span class="micro">Сущность (стандарт)</span><strong>${preview.essenceKnown ? fmtAuto(preview.unitEssence, 3) : '—'}</strong></div>
      <div><span class="micro">Доступность</span><strong>${esc(augmentAvailText(preview))}</strong></div>
      <div><span class="micro">Ёмкость</span><strong>${esc(augmentCapacityText(preview))}</strong></div>
    </div>`;
  }

  function augmentAddModalHtml(item) {
    const max = Math.max(1, num(item.ratingMax, 6));
    const rating = pendingAddState?.rating || 1;
    const ratingControl = item.isRated
      ? `<label class="field"><span class="field-label">Рейтинг импланта</span><select class="input" id="addAugmentRating">${Array.from({ length: max }, (_, index) => `<option value="${index + 1}"${index + 1 === rating ? ' selected' : ''}>${index + 1}</option>`).join('')}</select></label>`
      : '';
    return `<div class="modal-backdrop">
      <section class="modal modal-narrow" role="dialog" aria-modal="true" aria-labelledby="augmentAddTitle">
        <div class="modal-head">
          <div><h2 id="augmentAddTitle">${esc(item.name)}</h2><p>${item.isRated ? `Выберите рейтинг от 1 до ${max}: от него зависят цена, Сущность, доступность и ёмкость.` : 'У этой позиции нет рейтинга.'}</p></div>
          <button class="icon-btn" type="button" data-action="close-modal" aria-label="Закрыть">${icon('close')}</button>
        </div>
        <div class="modal-content">
          <div class="chip-row">${itemKindBadge(item)}${sourceBadge(item)}${item.group ? `<span class="badge">${esc(item.group)}</span>` : ''}</div>
          ${ratingControl}
          <div id="addAugmentPreview">${augmentPreviewHtml(item, rating)}</div>
          <p class="save-note">Показаны значения для стандартного сорта. Сорт (Альфа, Бета, Дельта) выбирается в карточке после добавления; он изменит цену и Сущность.</p>
        </div>
        <div class="modal-footer">
          <button class="btn" type="button" data-action="close-modal">Отмена</button>
          <button class="btn btn-primary" type="button" data-action="confirm-add-augment">${icon('plus')} Добавить имплант</button>
        </div>
      </section>
    </div>`;
  }

  function openAugmentAddModal(item) {
    pendingAddState = { kind: 'augment', item, rating: Math.max(1, num(item.ratingMin, 1)) };
    showModal(augmentAddModalHtml(item));
  }

  function confirmAddPending() {
    if (!pendingAddState) return;
    const item = pendingAddState.item;
    if (pendingAddState.kind === 'quality') {
      const select = document.getElementById('addQualityLevel');
      const rating = select ? int(select.value, 1) : (item.levels?.[0]?.value ?? 1);
      if (addCatalogItem(item, { rating })) {
        closeModal();
        renderView(true);
      }
      return;
    }
    if (pendingAddState.kind === 'augment') {
      const select = document.getElementById('addAugmentRating');
      const rating = select ? int(select.value, 1) : Math.max(1, num(pendingAddState.rating, 1));
      const overrides = item.isRated ? { rating } : {};
      if (addCatalogItem(item, overrides)) {
        closeModal();
        renderView(true);
      }
    }
  }

  function weaponModalEntry() {
    if (!weaponModalState) return null;
    return state.character.weapons.find(entry => entry.uid === weaponModalState.uid) || null;
  }

  function weaponModFilteredItems() {
    if (!weaponModalState) return [];
    const query = norm(weaponModalState.query);
    const weapon = weaponModalEntry();
    if (!weapon) return [];
    return (DATA.weaponMods || []).filter(mod => {
      if (!weaponModAvailable(mod, weapon)) return false;
      if (weaponModalState.group !== 'all' && (mod.group || '') !== weaponModalState.group) return false;
      if (!query) return true;
      return norm(`${mod.name} ${mod.group || ''} ${mod.avail || ''} ${mod.summary || ''}`).includes(query);
    });
  }

  function weaponModResultsHtml() {
    const items = weaponModFilteredItems();
    if (!items.length) return '<div class="weapon-mod-empty">Совместимых модификаций по этому запросу нет. Список уже учитывает тип оружия, занятые модификации и известную несовместимость.</div>';
    return items.slice(0, 80).map(mod => `<button class="weapon-mod-option" type="button" data-action="add-weapon-mod" data-id="${esc(mod.id)}">
      <span class="weapon-mod-option-main"><strong>${esc(mod.name)}</strong><small>${esc(mod.group || 'Аксессуары')}</small><span class="weapon-mod-option-summary">${esc(mod.summary || '')}</span></span>
      <span class="weapon-mod-option-meta">${esc(mod.costLabel || '—')} · ${esc(mod.avail || '—')}</span>
    </button>`).join('');
  }

  function refreshWeaponModResults() {
    const host = document.getElementById('weaponModResults');
    if (host) host.innerHTML = weaponModResultsHtml();
  }

  function weaponModsListHtml(entry) {
    const mods = Array.isArray(entry.mods) ? entry.mods : [];
    if (!mods.length) return '<p class="save-note">Пока нет модификаций. Добавьте штатную из списка ниже или создайте свою.</p>';
    return mods.map(mod => `<div class="weapon-mod-row">
      <div class="weapon-mod-row-head">
        <div><strong>${esc(mod.name)}</strong>${mod.avail ? `<span class="badge" style="margin-left:6px">${esc(mod.avail)}</span>` : ''}</div>
        <button class="icon-btn is-danger" type="button" data-action="remove-weapon-mod" data-mod-uid="${esc(mod.uid)}" aria-label="Убрать модификацию ${esc(mod.name)}" title="Убрать">${icon('trash')}</button>
      </div>
      ${weaponModSummary(mod) ? `<p class="weapon-mod-row-summary">${esc(weaponModSummary(mod))}</p>` : ''}
      <div class="weapon-mod-row-fields">
        <label class="mini-field">Цена модификации<input class="input" type="number" data-weapon-mod-cost="${esc(mod.uid)}" value="${esc(mod.cost || 0)}" min="0" step="1"></label>
        <input class="note-input" type="text" data-weapon-mod-note="${esc(mod.uid)}" value="${esc(mod.note || '')}" placeholder="Что меняет: прицел, обвес, режим…" aria-label="Заметка к модификации ${esc(mod.name)}">
      </div>
    </div>`).join('');
  }

  function weaponModalHtml() {
    const entry = weaponModalEntry();
    if (!entry) return '';
    const groups = [...new Set((DATA.weaponMods || []).filter(mod => weaponModAvailable(mod, entry)).map(mod => mod.group).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ru'));
    const stats = Array.isArray(entry.stats) ? entry.stats : [];
    const statsHtml = stats.map((stat, index) => ({ stat, index }))
      .filter(pair => pair.stat.label !== 'Доступность')
      .map(({ stat, index }) => `<label class="mini-field">${esc(stat.label)}<input class="input" type="text" data-weapon-stat="${index}" value="${esc(stat.value)}" aria-label="${esc(stat.label)}"></label>`).join('');
    const groupOptions = pickerOptionsHtml([['all', 'Все категории'], ...groups.map(group => [group, group])], weaponModalState.group);
    return `<div class="modal-backdrop">
      <section class="modal modal-wide" role="dialog" aria-modal="true" aria-labelledby="weaponModalTitle">
        <div class="modal-head">
          <div><h2 id="weaponModalTitle">${esc(entry.name)}</h2><p>Поправьте характеристики, доступность и модификации. Стоимость модификаций прибавляется к цене оружия; итог складывается в бюджет снаряжения.</p></div>
          <button class="icon-btn" type="button" data-action="close-modal" aria-label="Закрыть">${icon('close')}</button>
        </div>
        <div class="modal-content weapon-modal">
          <section class="weapon-modal-section">
            <h3>Характеристики</h3>
            <div class="weapon-stats-edit">${statsHtml}<label class="mini-field">Доступность<input class="input" type="text" data-weapon-field="avail" value="${esc(entry.avail || '')}" aria-label="Доступность оружия"></label></div>
          </section>
          <section class="weapon-modal-section">
            <h3>Модификации <span class="badge">${(entry.mods || []).length}</span></h3>
            <div class="weapon-mod-list">${weaponModsListHtml(entry)}</div>
          </section>
          <section class="weapon-modal-section">
            <h3>Добавить из Run &amp; Gun</h3>
            <div class="weapon-mod-controls">
              <div class="input-wrap picker-search">${icon('search')}<input class="input" id="weaponModSearch" type="search" placeholder="Найти прицел, глушитель, газоотвод…" value="${esc(weaponModalState.query)}" autocomplete="off" aria-label="Поиск модификаций"></div>
              <select class="input picker-filter" id="weaponModGroup" aria-label="Категория модификации">${groupOptions}</select>
            </div>
            <div class="weapon-mod-results" id="weaponModResults">${weaponModResultsHtml()}</div>
          </section>
          <section class="weapon-modal-section">
            <h3>Своя модификация</h3>
            <div class="weapon-mod-custom">
              <input class="input" id="customWeaponModName" type="text" placeholder="Название (например, «Умный прицел»)" aria-label="Название своей модификации">
              <input class="input" id="customWeaponModCost" type="number" min="0" step="1" placeholder="Цена, ¥" aria-label="Цена своей модификации">
              <input class="input" id="customWeaponModNote" type="text" placeholder="Что меняет" aria-label="Описание своей модификации">
              <button class="btn btn-sm" type="button" data-action="add-custom-weapon-mod">${icon('plus')} Добавить</button>
            </div>
          </section>
        </div>
        <div class="modal-footer">
          <span class="save-note" style="margin-right:auto">Текущая цена за ед.: ${fmtMoney(weaponEffectiveUnitCost(entry))}</span>
          <button class="btn btn-primary" type="button" data-action="close-modal">Готово</button>
        </div>
      </section>
    </div>`;
  }

  function openWeaponModal(uidValue) {
    weaponModalState = { uid: uidValue, query: '', group: 'all' };
    if (!weaponModalEntry()) {
      weaponModalState = null;
      return;
    }
    showModal(weaponModalHtml());
  }

  function renderWeaponModal() {
    if (!weaponModalState) return;
    modalRoot().innerHTML = weaponModalHtml();
  }

  function resetPickerFilters() {
    if (!pickerState) return;
    pickerState.query = '';
    pickerState.book = 'all';
    pickerState.group = 'all';
    pickerState.kind = 'all';
    pickerState.attribute = 'all';
    pickerState.polarity = pickerState.defaultPolarity;
    renderPickerModal('#pickerSearch');
  }

  function addWeaponModFromCatalog(weaponUid, modId) {
    const weapon = state.character.weapons.find(entry => entry.uid === weaponUid);
    const mod = WEAPON_MODS_BY_ID.get(modId);
    if (!weapon || !mod) return;
    if (!weaponModAvailable(mod, weapon)) {
      showToast('Эта модификация несовместима с оружием или уже установлена', 'error');
      return;
    }
    if (!Array.isArray(weapon.mods)) weapon.mods = [];
    weapon.mods.push({
      uid: uid('wmod'), modId: mod.id, name: mod.name, cost: num(mod.cost, 0), costLabel: mod.costLabel || '',
      avail: mod.avail || '', note: '', summary: mod.summary || '',
    });
    saveState();
    renderWeaponModal();
  }

  function removeWeaponMod(weaponUid, modUid) {
    const weapon = state.character.weapons.find(entry => entry.uid === weaponUid);
    if (!weapon || !Array.isArray(weapon.mods)) return;
    weapon.mods = weapon.mods.filter(mod => mod.uid !== modUid);
    saveState();
    renderWeaponModal();
  }

  function addCustomWeaponMod() {
    const weapon = weaponModalEntry();
    if (!weapon) return;
    const name = String(document.getElementById('customWeaponModName')?.value || '').trim();
    if (!name) {
      showToast('Укажите название своей модификации', 'error');
      return;
    }
    const cost = Math.max(0, num(document.getElementById('customWeaponModCost')?.value, 0));
    const note = String(document.getElementById('customWeaponModNote')?.value || '').trim();
    if (!Array.isArray(weapon.mods)) weapon.mods = [];
    weapon.mods.push({ uid: uid('wmod'), name, cost, costLabel: fmtMoney(cost), avail: '', note });
    saveState();
    renderWeaponModal();
  }

  function inventoryTotalCost(character = state.character) {
    return (character.inventory || []).reduce((sum, entry) => sum + num(entry.cost) * Math.max(1, num(entry.qty, 1)), 0);
  }

  function inventoryMiscFiltered() {
    if (!inventoryModalState) return [];
    const query = norm(inventoryModalState.query);
    return (DATA.gearMisc || []).filter(item => {
      if (inventoryModalState.group !== 'all' && (item.group || '') !== inventoryModalState.group) return false;
      if (!query) return true;
      return norm(`${item.name} ${item.group || ''} ${item.summary || ''}`).includes(query);
    });
  }

  function inventoryMiscResultsHtml() {
    const items = inventoryMiscFiltered();
    if (!items.length) return '<div class="weapon-mod-empty">Такого в базовом наборе нет. Добавьте свою позицию ниже.</div>';
    return items.slice(0, 80).map(item => `<button class="weapon-mod-option" type="button" data-action="add-inventory-item" data-id="${esc(item.id)}">
      <span class="weapon-mod-option-main"><strong>${esc(item.name)}</strong><small>${esc(item.group || 'Прочее')}</small></span>
      <span class="weapon-mod-option-meta">${esc(item.costLabel || '—')}</span>
    </button>`).join('');
  }

  function refreshInventoryResults() {
    const host = document.getElementById('inventoryResults');
    if (host) host.innerHTML = inventoryMiscResultsHtml();
  }

  function inventoryStreetList() {
    return (state.character.inventory || []).filter(entry => !MATRIX_GEAR_GROUPS.includes(entry.group));
  }

  function inventoryMatrixList() {
    return (state.character.inventory || []).filter(entry => MATRIX_GEAR_GROUPS.includes(entry.group));
  }

  function inventorySummaryHtml(entries = state.character.inventory) {
    const list = entries || [];
    const count = list.reduce((sum, entry) => sum + Math.max(1, num(entry.qty, 1)), 0);
    const total = list.reduce((sum, entry) => sum + num(entry.cost) * Math.max(1, num(entry.qty, 1)), 0);
    return `${list.length} ${plural(list.length, ['позиция', 'позиции', 'позиций'])} · всего ${count} ${plural(count, ['штука', 'штуки', 'штук'])} · ${fmtMoney(total)}`;
  }

  function updateInventorySummary() {
    for (const id of ['inventorySummary', 'streetInventorySummary']) {
      const host = document.getElementById(id);
      if (host) host.textContent = inventorySummaryHtml();
    }
  }

  function inventoryRowHtml(entry) {
    const catalogItem = GEAR_MISC_BY_ID.get(entry.catalogId);
    const summary = entry.summary || catalogItem?.summary || '';
    const rated = entry.isRated ?? catalogItem?.isRated;
    const ratingMax = num(entry.ratingMax || catalogItem?.ratingMax, 1);
    const ratingControl = rated
      ? `<label class="mini-field">Рейтинг<select class="input" data-inventory-rating="${esc(entry.uid)}" aria-label="Рейтинг ${esc(entry.name)}">${Array.from({ length: Math.max(1, ratingMax) }, (_unused, index) => `<option value="${index + 1}"${index + 1 === num(entry.rating, 1) ? ' selected' : ''}>${index + 1}</option>`).join('')}</select></label>`
      : '';
    return `<div class="inventory-row">
      <div class="inventory-row-head"><div><strong>${esc(entry.name)}</strong>${entry.group ? `<span class="badge" style="margin-left:6px">${esc(entry.group)}</span>` : ''}</div><div class="inventory-row-actions">${wirelessControlHtml(entry, 'inventory')}<button class="icon-btn is-danger" type="button" data-action="remove-inventory-item" data-uid="${esc(entry.uid)}" aria-label="Убрать ${esc(entry.name)}" title="Убрать">${icon('trash')}</button></div></div>
      ${summary ? `<p class="inventory-row-summary">${esc(summary)}</p>` : ''}
      <div class="inventory-row-fields">
        ${ratingControl}
        <label class="mini-field">Кол-во<input class="input" type="number" min="1" step="1" data-inventory-field="qty" data-uid="${esc(entry.uid)}" value="${esc(entry.qty)}"></label>
        <label class="mini-field">Цена за ед.<input class="input" type="number" min="0" step="1" data-inventory-field="cost" data-uid="${esc(entry.uid)}" value="${esc(entry.cost)}"></label>
        <input class="note-input" type="text" data-inventory-field="note" data-uid="${esc(entry.uid)}" value="${esc(entry.note || '')}" placeholder="Заметка: где лежит, остаток…" aria-label="Заметка к ${esc(entry.name)}">
      </div>
      ${wirelessNoteHtml(entry)}
    </div>`;
  }

  function inventoryListHtml(entries = state.character.inventory) {
    const list = entries || [];
    if (!list.length) return '<p class="save-note">Пока пусто. Добавьте расходники из базового набора или создайте свою позицию.</p>';
    return list.map(entry => inventoryRowHtml(entry)).join('');
  }

  function inventoryModalHtml() {
    const groups = [...new Set((DATA.gearMisc || []).map(item => item.group).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ru'));
    const groupOptions = pickerOptionsHtml([['all', 'Все категории'], ...groups.map(group => [group, group])], inventoryModalState.group);
    return `<div class="modal-backdrop">
      <section class="modal modal-wide" role="dialog" aria-modal="true" aria-labelledby="inventoryModalTitle">
        <div class="modal-head">
          <div><h2 id="inventoryModalTitle">Хлам и расходники</h2><p>Базовый инвентарь: медикаменты, пластыри, тросы, инструменты и мелочи, которые не являются оружием или бронёй. Количество и цену можно поправить.</p></div>
          <button class="icon-btn" type="button" data-action="close-modal" aria-label="Закрыть">${icon('close')}</button>
        </div>
        <div class="modal-content weapon-modal">
          <section class="weapon-modal-section">
            <h3>В инвентаре <span class="badge">${(state.character.inventory || []).length}</span></h3>
            <div class="save-note" id="inventorySummary" style="margin-bottom:9px">${esc(inventorySummaryHtml())}</div>
            <div class="inventory-list">${inventoryListHtml()}</div>
          </section>
          <section class="weapon-modal-section">
            <h3>Добавить из базового набора</h3>
            <div class="weapon-mod-controls">
              <div class="input-wrap picker-search">${icon('search')}<input class="input" id="inventorySearch" type="search" placeholder="Аптечка, пластырь, трос…" value="${esc(inventoryModalState.query)}" autocomplete="off" aria-label="Поиск по хламу"></div>
              <select class="input picker-filter" id="inventoryGroup" aria-label="Категория хлама">${groupOptions}</select>
            </div>
            <div class="weapon-mod-results" id="inventoryResults">${inventoryMiscResultsHtml()}</div>
          </section>
          <section class="weapon-modal-section">
            <h3>Добавить свою позицию</h3>
            <div class="inventory-custom">
              <input class="input" id="customInventoryName" type="text" placeholder="Название" aria-label="Название своей позиции">
              <input class="input" id="customInventoryGroup" type="text" placeholder="Категория" aria-label="Категория своей позиции" value="Прочее">
              <input class="input" id="customInventoryQty" type="number" min="1" step="1" value="1" aria-label="Количество">
              <input class="input" id="customInventoryCost" type="number" min="0" step="1" placeholder="Цена, ¥" aria-label="Цена">
              <input class="input" id="customInventoryNote" type="text" placeholder="Заметка" aria-label="Заметка">
              <button class="btn btn-sm" type="button" data-action="add-custom-inventory-item">${icon('plus')} Добавить</button>
            </div>
          </section>
        </div>
        <div class="modal-footer">
          <span class="save-note" style="margin-right:auto">Стоимость хлама входит в общую стоимость снаряжения.</span>
          <button class="btn btn-primary" type="button" data-action="close-modal">Готово</button>
        </div>
      </section>
    </div>`;
  }

  function openInventoryModal() {
    inventoryModalState = { query: '', group: 'all' };
    showModal(inventoryModalHtml());
  }

  function renderInventoryModal() {
    if (!inventoryModalState) return;
    modalRoot().innerHTML = inventoryModalHtml();
  }

  function addInventoryItemFromCatalog(itemId, ratingValue = null) {
    const item = GEAR_MISC_BY_ID.get(itemId);
    if (!item) return;
    if (!Array.isArray(state.character.inventory)) state.character.inventory = [];
    const rated = Boolean(item.isRated);
    const rating = rated ? clamp(int(ratingValue, 1), 1, num(item.ratingMax, 6)) : null;
    const cost = rated ? num(item.costPerRating, 0) * rating : num(item.cost, 0);
    const entry = {
      uid: uid('inventory'), catalogId: item.id, name: item.name, group: item.group || 'Прочее',
      qty: 1, cost, costKnown: true,
      isRated: rated, rating, ratingMax: num(item.ratingMax, 1), costPerRating: num(item.costPerRating, 0),
      note: rated ? `Цена за рейтинг ${rating}: ${fmtMoney(cost)}` : '',
      summary: item.summary || '',
      wireless: true,
    };
    const anchor = !inventoryModalState
      ? [...document.querySelectorAll('[data-action="add-inventory-item"]')].find(button => button.dataset.id === itemId && button.getBoundingClientRect().height > 0) || null
      : null;
    const anchorTop = anchor ? anchor.getBoundingClientRect().top : null;
    state.character.inventory.push(entry);
    saveState();
    if (inventoryModalState) renderInventoryModal();
    else if (['gear', 'matrix'].includes(state.ui.activeTab)) refreshGearInventoryPanels(entry);
    else renderView(false);
    if (anchor && anchor.isConnected && anchorTop !== null) {
      const delta = anchor.getBoundingClientRect().top - anchorTop;
      if (Math.abs(delta) > 0.5) scrollMainInstantlyBy(delta);
    }
  }

  function addCustomInventoryItem() {
    const name = String(document.getElementById('customInventoryName')?.value || '').trim();
    if (!name) {
      showToast('Укажите название позиции', 'error');
      return;
    }
    const group = String(document.getElementById('customInventoryGroup')?.value || '').trim() || 'Прочее';
    const qty = Math.max(1, int(document.getElementById('customInventoryQty')?.value, 1));
    const cost = Math.max(0, num(document.getElementById('customInventoryCost')?.value, 0));
    const note = String(document.getElementById('customInventoryNote')?.value || '').trim();
    if (!Array.isArray(state.character.inventory)) state.character.inventory = [];
    const entry = { uid: uid('inventory'), name, group, qty, cost, costKnown: true, note, summary: '', isRated: false, wireless: true };
    const anchor = !inventoryModalState
      ? [...document.querySelectorAll('[data-action="add-custom-inventory-item"]')].find(button => button.getBoundingClientRect().height > 0) || null
      : null;
    const anchorTop = anchor ? anchor.getBoundingClientRect().top : null;
    state.character.inventory.push(entry);
    saveState();
    if (inventoryModalState) renderInventoryModal();
    else if (['gear', 'matrix'].includes(state.ui.activeTab)) refreshGearInventoryPanels(entry);
    else renderView(false);
    if (anchor && anchor.isConnected && anchorTop !== null) {
      const delta = anchor.getBoundingClientRect().top - anchorTop;
      if (Math.abs(delta) > 0.5) scrollMainInstantlyBy(delta);
    }
  }

  function gearSpentValue() {
    const ch = state.character;
    return ch.weapons.reduce((sum, e) => sum + weaponEffectiveUnitCost(e) * Math.max(1, num(e.qty, 1)), 0)
      + ch.armor.reduce((sum, e) => sum + armorEffectiveUnitCost(e) * Math.max(1, num(e.qty, 1)), 0)
      + inventoryTotalCost(ch);
  }

  function updateGearSpentSummary() {
    const box = [...document.querySelectorAll('#mainContent .summary-box')]
      .find(item => item.querySelector('.micro')?.textContent.trim() === 'Стоимость снаряжения');
    const strong = box?.querySelector('strong');
    if (strong) strong.textContent = fmtMoney(gearSpentValue());
  }

  function scrollMainInstantlyBy(delta) {
    if (!delta) return;
    const previous = main.style.scrollBehavior;
    main.style.scrollBehavior = 'auto';
    main.scrollTop += delta;
    main.style.scrollBehavior = previous;
  }

  function updateGearTabCounts() {
    const ch = state.character;
    const counts = {
      all: ch.weapons.length + ch.armor.length + inventoryStreetList().length + inventoryMatrixList().length,
      street: inventoryStreetList().length,
      matrix: inventoryMatrixList().length,
    };
    for (const [tab, count] of Object.entries(counts)) {
      const host = document.querySelector(`.gear-tab[data-tab="${tab}"] span`);
      if (host) host.textContent = fmt(count);
    }
  }

  function refreshStreetGearPanel(appendEntry = null) {
    const entries = inventoryStreetList();
    const summary = document.getElementById('streetInventorySummary');
    if (summary) summary.textContent = inventorySummaryHtml(entries);
    const list = document.getElementById('streetInventoryList');
    if (list) {
      const canAppend = appendEntry && !MATRIX_GEAR_GROUPS.includes(appendEntry.group) && list.querySelector('.inventory-row');
      if (canAppend) list.insertAdjacentHTML('beforeend', inventoryRowHtml(appendEntry));
      else list.innerHTML = inventoryListHtml(entries);
    }
    updateGearSpentSummary();
    updateGearTabCounts();
    const box = [...document.querySelectorAll('#mainContent .summary-box')]
      .find(item => item.querySelector('.micro')?.textContent.trim() === 'Уличное снаряжение');
    const strong = box?.querySelector('strong');
    if (strong) strong.innerHTML = `${entries.length} <small>${plural(entries.length, ['позиция', 'позиции', 'позиций'])}</small>`;
    updateChrome();
  }

  function refreshMatrixGearPanel(appendEntry = null) {
    const entries = inventoryMatrixList();
    const summary = document.getElementById('matrixInventorySummary');
    if (summary) summary.textContent = inventorySummaryHtml(entries);
    const list = document.getElementById('matrixInventoryList');
    if (list) {
      const canAppend = appendEntry && MATRIX_GEAR_GROUPS.includes(appendEntry.group) && list.querySelector('.inventory-row');
      if (canAppend) list.insertAdjacentHTML('beforeend', inventoryRowHtml(appendEntry));
      else list.innerHTML = inventoryListHtml(entries);
    }
    updateGearSpentSummary();
    updateGearTabCounts();
    const box = [...document.querySelectorAll('#mainContent .summary-box')]
      .find(item => item.querySelector('.micro')?.textContent.trim() === 'Снаряжение нетраннера');
    const strong = box?.querySelector('strong');
    if (strong) strong.innerHTML = `${entries.length} <small>${plural(entries.length, ['позиция', 'позиции', 'позиций'])}</small>`;
    updateMatrixCostSummary();
    updateChrome();
  }

  function refreshGearInventoryPanels(appendEntry = null) {
    refreshStreetGearPanel(appendEntry);
    refreshMatrixGearPanel(appendEntry);
  }

  function matrixCostValue() {
    const ch = state.character;
    return cyberdeckTotalCost(ch) + inventoryMatrixList().reduce((sum, entry) => sum + num(entry.cost) * Math.max(1, num(entry.qty, 1)), 0);
  }

  function updateMatrixCostSummary() {
    const box = [...document.querySelectorAll('#mainContent .summary-box')]
      .find(item => item.querySelector('.micro')?.textContent.trim() === 'Стоимость Матрицы');
    const strong = box?.querySelector('strong');
    if (strong) strong.textContent = fmtMoney(matrixCostValue());
  }

  function setGearTab(tab) {
    if (!['all', 'weapons', 'armor', 'street', 'matrix'].includes(tab)) return;
    state.ui.gearTab = tab;
    saveState();
    renderView(false);
  }

  function toggleStreetCatalog() {
    state.ui.streetCatalogOpen = !state.ui.streetCatalogOpen;
    saveState();
    const host = document.getElementById('streetCatalogHost');
    if (host) host.innerHTML = streetCatalogHtml();
    const toggle = document.querySelector('[data-action="toggle-street-catalog"]');
    if (toggle) {
      toggle.classList.toggle('btn-primary', !state.ui.streetCatalogOpen);
      toggle.setAttribute('aria-expanded', String(state.ui.streetCatalogOpen));
      toggle.innerHTML = `${icon('plus')} ${state.ui.streetCatalogOpen ? 'Скрыть каталог' : 'Добавить из уличного снаряжения'}`;
    }
  }

  function toggleMatrixCatalog() {
    state.ui.matrixCatalogOpen = !state.ui.matrixCatalogOpen;
    saveState();
    const host = document.getElementById('matrixCatalogHost');
    if (host) host.innerHTML = matrixCatalogHtml();
    const toggle = document.querySelector('[data-action="toggle-matrix-catalog"]');
    if (toggle) {
      toggle.classList.toggle('btn-primary', !state.ui.matrixCatalogOpen);
      toggle.setAttribute('aria-expanded', String(state.ui.matrixCatalogOpen));
      toggle.innerHTML = `${icon('plus')} ${state.ui.matrixCatalogOpen ? 'Скрыть каталог' : 'Добавить из каталога'}`;
    }
  }

  function addKnowledgeEntry() {
    const name = String(document.getElementById('customKnowledgeName')?.value || '').trim();
    if (!name) {
      showToast('Укажите название знания или языка', 'error');
      return;
    }
    const category = String(document.getElementById('customKnowledgeCategory')?.value || '').trim() || 'Прочее';
    const attribute = ATTRS.includes(document.getElementById('customKnowledgeAttribute')?.value)
      ? document.getElementById('customKnowledgeAttribute').value
      : 'intuition';
    const rating = Math.max(0, int(document.getElementById('customKnowledgeRating')?.value, 0));
    const spec = String(document.getElementById('customKnowledgeSpec')?.value || '').trim();
    const note = String(document.getElementById('customKnowledgeNote')?.value || '').trim();
    if (!Array.isArray(state.character.knowledge)) state.character.knowledge = [];
    state.character.knowledge.push({ uid: uid('knowledge'), name, category, attribute, rating, spec, note });
    saveState();
    renderView(false);
    showToast(`Знание «${name}» добавлено`);
  }

  function toggleWireless(button) {
    const bucket = state.character[button.dataset.arr];
    const entry = Array.isArray(bucket) ? bucket.find(item => item.uid === button.dataset.uid) : null;
    if (!entry) return;
    entry.wireless = entry.wireless === false ? true : false;
    saveState();
    const online = entry.wireless !== false;
    button.classList.toggle('is-online', online);
    button.classList.toggle('is-offline', !online);
    button.textContent = online ? 'Онлайн' : 'Офлайн';
    button.setAttribute('aria-pressed', String(online));
    button.title = online ? 'Беспроводной онлайн — беспроводные бонусы активны' : 'Офлайн — беспроводные бонусы недоступны';
    const note = button.closest('[data-item-uid], .inventory-row')?.querySelector('.wireless-note');
    if (note) note.textContent = online ? '' : 'Офлайн: беспроводные бонусы недоступны.';
  }

  function addArmorModFromControl(button) {
    const armor = state.character.armor.find(entry => entry.uid === button.dataset.uid);
    if (!armor) return;
    const wrap = button.closest('.armor-mod-add');
    const mod = ARMOR_MODS_BY_ID.get(wrap?.querySelector('[data-armor-mod-select]')?.value);
    if (!mod) return;
    if (!Array.isArray(armor.mods)) armor.mods = [];
    const rating = mod.ratingBased ? clamp(int(wrap?.querySelector('[data-armor-mod-rating]')?.value, 1), 1, num(mod.ratingMax) || 6) : 1;
    const capacity = mod.ratingBased ? rating : num(mod.capacity);
    if (armorModsUsed(armor) + capacity > num(armor.rating)) {
      showToast('Для этой модификации не хватает ёмкости брони', 'error');
      return;
    }
    armor.mods.push({
      uid: uid('amod'), modId: mod.id, name: mod.name, rating, capacity,
      cost: armorModCostFor(mod, rating), summary: mod.summary || '', ratingBased: Boolean(mod.ratingBased),
    });
    saveState();
    renderView(false);
    showToast(`Модификация брони «${mod.name}» добавлена`);
  }

  function removeArmorMod(armorUid, modUid) {
    const armor = state.character.armor.find(entry => entry.uid === armorUid);
    if (!armor || !Array.isArray(armor.mods)) return;
    armor.mods = armor.mods.filter(mod => mod.uid !== modUid);
    saveState();
    renderView(false);
  }

  function refreshCyberdeckPanel() {
    const panel = document.getElementById('cyberdeckPanel');
    if (panel) {
      const holder = document.createElement('div');
      holder.innerHTML = cyberdeckSectionHtml();
      if (holder.firstElementChild) panel.replaceWith(holder.firstElementChild);
    }
    const ch = state.character;
    const matrixEntries = inventoryMatrixList();
    for (const box of document.querySelectorAll('#mainContent .summary-strip .summary-box')) {
      const strong = box.querySelector('strong');
      if (!strong) continue;
      const label = box.querySelector('.micro')?.textContent.trim();
      if (label === 'Кибердеки') strong.innerHTML = `${ch.cyberdecks.length} <small>${plural(ch.cyberdecks.length, ['дека', 'деки', 'дек'])}</small>`;
      else if (label === 'Снаряжение нетраннера') strong.innerHTML = `${matrixEntries.length} <small>${plural(matrixEntries.length, ['позиция', 'позиции', 'позиций'])}</small>`;
      else if (label === 'Стоимость Матрицы') strong.textContent = fmtMoney(matrixCostValue());
    }
    updateChrome();
  }

  function addCyberdeckFromCatalog(deckId) {
    const deck = CYBERDECKS_BY_ID.get(deckId);
    if (!deck) return;
    if (state.character.cyberdecks.some(entry => entry.catalogId === deck.id)) {
      showToast('Эта кибердека уже есть в списке', 'info');
      return;
    }
    const anchor = [...document.querySelectorAll('[data-action="add-cyberdeck"]')].find(button => button.dataset.id === deckId && button.getBoundingClientRect().height > 0) || null;
    const anchorTop = anchor ? anchor.getBoundingClientRect().top : null;
    if (!addCatalogItem(deck)) return;
    refreshCyberdeckPanel();
    if (anchorTop !== null) {
      const nextAnchor = [...document.querySelectorAll('[data-action="add-cyberdeck"]')].find(button => button.dataset.id === deckId && button.getBoundingClientRect().height > 0);
      if (nextAnchor) {
        const delta = nextAnchor.getBoundingClientRect().top - anchorTop;
        if (Math.abs(delta) > 0.5) scrollMainInstantlyBy(delta);
      }
    }
  }

  function diceRollOne() {
    return Math.floor(Math.random() * 6) + 1;
  }

  function diceRollPool(pool, edge) {
    const rolls = [];
    for (let index = 0; index < pool; index += 1) {
      let value = diceRollOne();
      rolls.push({ value, original: true });
      if (!edge) continue;
      let guard = 0;
      while (value === 6 && guard < 100) {
        value = diceRollOne();
        rolls.push({ value, original: false });
        guard += 1;
      }
    }
    return rolls;
  }

  function diceStats(rolls, pool) {
    let hits = 0;
    let ones = 0;
    let extra = 0;
    for (const die of rolls) {
      if (die.value >= 5) hits += 1;
      if (die.original && die.value === 1) ones += 1;
      if (!die.original) extra += 1;
    }
    const glitch = ones > 0 && ones * 2 >= pool;
    return { hits, ones, total: rolls.length, extra, glitch, critical: glitch && hits === 0 };
  }

  function readDiceControls() {
    const poolInput = document.getElementById('dicePool');
    const edgeInput = document.getElementById('diceEdge');
    const pool = clamp(int(poolInput?.value, state.ui.dicePool || 6), 1, 100);
    const edge = edgeInput ? Boolean(edgeInput.checked) : Boolean(diceModalState?.edge);
    state.ui.dicePool = pool;
    if (edgeInput) state.ui.diceEdge = edge;
    saveState();
    return { pool, edge };
  }

  function initiativeDiceResultHtml(s) {
    if (!s || !s.rolled) return '<p class="save-note">Пока не брошено. Нажмите «Бросить инициативу».</p>';
    const rolls = s.rolls || [];
    const sum = rolls.reduce((total, die) => total + die.value, 0);
    const total = num(s.base) + sum;
    const diceHtml = rolls.map(die => `<span class="die die-initiative" title="Кубик инициативы">${die.value}</span>`).join('');
    return `<div class="dice-results initiative-results">
      <div class="dice-summary">
        <div class="dice-stat"><strong>${fmt(total)}</strong><span>инициатива</span></div>
        <div class="dice-stat"><strong>${fmt(s.base)}</strong><span>база</span></div>
        <div class="dice-stat"><strong>+${fmt(sum)}</strong><span>на кубиках</span></div>
      </div>
      <div class="dice-values" aria-label="Кубики инициативы">${diceHtml}</div>
      <div class="dice-status"><span class="badge acid">Бросок инициативы</span><span class="badge">${fmt(s.base)} + ${fmt(sum)} = ${fmt(total)}</span></div>
      <p class="save-note">Инициатива — база (Реакция + Интуиция и поправки) плюс сумма кубиков. Успехи и глюки для неё не считаются.</p>
    </div>`;
  }

  function diceContextHtml(s) {
    const c = s.context;
    if (!c) return '';
    const kindLabels = { skill: 'Навык', weapon: 'Оружие', defense: 'Защита', initiative: 'Инициатива', item: 'Предмет' };
    return `<div class="dice-context" data-dice-context="${esc(c.kind || 'pool')}">
      <div class="dice-context-copy">
        <span class="micro">${s.mode === 'initiative' ? 'Инициатива' : 'Бросок с обзора'}</span>
        <strong>${esc(c.label || 'Бросок')}</strong>
        ${c.detail ? `<small>${esc(c.detail)}</small>` : ''}
        ${c.note ? `<span class="dice-context-note">${esc(c.note)}</span>` : ''}
      </div>
      <span class="badge acid">${esc(kindLabels[c.kind] || 'Бросок')}</span>
    </div>`;
  }

  function diceResultHtml() {
    const s = diceModalState;
    if (!s || !s.rolled) return '<p class="save-note">Пока не брошено. Нажмите «Бросить».</p>';
    if (s.mode === 'initiative') return initiativeDiceResultHtml(s);
    const stats = diceStats(s.rolls || [], s.pool);
    const diceHtml = (s.rolls || []).map(die => {
      const classes = ['die'];
      if (die.value >= 5) classes.push('die-hit');
      if (die.value === 1) classes.push('die-one');
      if (!die.original) classes.push('die-extra');
      return `<span class="${classes.join(' ')}" title="${die.original ? 'Кубик пула' : 'Доп. кубик от правила шести'}">${die.value}</span>`;
    }).join('');
    const status = stats.critical ? 'Критический глюк' : stats.glitch ? 'Глюк' : 'Без глюка';
    const statusClass = stats.critical ? 'pink' : stats.glitch ? 'amber' : 'acid';
    return `<div class="dice-results">
      <div class="dice-summary">
        <div class="dice-stat"><strong>${stats.hits}</strong><span>успехов</span></div>
        <div class="dice-stat"><strong>${stats.ones}</strong><span>единиц</span></div>
        <div class="dice-stat"><strong>${stats.total}</strong><span>кубиков</span></div>
      </div>
      <div class="dice-values" aria-label="Результаты кубиков">${diceHtml}</div>
      <div class="dice-status"><span class="badge ${statusClass}">${status}</span>${s.edge ? '<span class="badge">Правило шести</span>' : ''}${stats.extra ? `<span class="badge">доп. кубиков: ${stats.extra}</span>` : ''}${s.rerolled ? `<span class="badge">переброшено: ${s.rerolled}</span>` : ''}</div>
      ${s.edge ? '<p class="save-note">Правило шести: шестёрки перебрасываются и остаются успехами.</p>' : ''}
      <p class="save-note">Глюк — если единиц не меньше половины кубиков пула. Критический глюк — глюк без единого успеха.</p>
    </div>`;
  }

  function diceModalHtml() {
    const s = diceModalState;
    if (!s) return '';
    const initiative = s.mode === 'initiative';
    const intro = initiative
      ? 'Инициатива: база + сумма выпавших кубиков. Успехи и глюки здесь не считаются.'
      : s.context
        ? 'Пул рассчитан по листу. Можно поправить количество кубиков, включить Грань или перебросить результат.'
        : 'Свободный пул кубиков без привязки к навыкам. Укажите количество и бросьте. Успех — 5 или 6 на кубике.';
    return `<div class="modal-backdrop">
      <section class="modal modal-narrow dice-modal" role="dialog" aria-modal="true" aria-labelledby="diceModalTitle">
        <div class="modal-head">
          <div><h2 id="diceModalTitle">Кубики Shadowrun</h2><p>${intro}</p></div>
          <button class="icon-btn" type="button" data-action="close-modal" aria-label="Закрыть">${icon('close')}</button>
        </div>
        <div class="modal-content">
          ${s.context ? diceContextHtml(s) : ''}
          <div class="dice-controls">
            <label class="field"><span class="field-label">${initiative ? 'Кубики инициативы' : 'Количество кубиков'}</span><input class="input" id="dicePool" type="number" min="1" max="100" step="1" value="${esc(s.pool)}" aria-label="${initiative ? 'Кубики инициативы' : 'Количество кубиков'}"></label>
            ${initiative ? '' : `<label class="dice-edge-toggle"><input type="checkbox" id="diceEdge" ${s.edge ? 'checked' : ''}><span><strong>С Гранью: правило шести</strong><small>Каждая 6 приносит успех и перебрасывается; если снова 6 — ещё раз.</small></span></label>`}
          </div>
          <div class="dice-actions">
            <button class="btn btn-primary" type="button" data-action="roll-dice">${initiative ? 'Бросить инициативу' : 'Бросить'}</button>
            ${initiative ? '' : `<button class="btn" type="button" data-action="reroll-failed" ${s.rolled ? '' : 'disabled'}>Перебросить неудачные</button>
            <button class="btn" type="button" data-action="reroll-all">Перебросить всё</button>`}
          </div>
          <div id="diceResults">${diceResultHtml()}</div>
        </div>
        <div class="modal-footer">
          <span class="save-note" style="margin-right:auto">${initiative ? 'Кубики инициативы складываются; Грань как ресурс здесь не списывается.' : s.context ? 'Это бросок пула с обзора: ситуативные модификаторы и защита цели не учитываются.' : 'Грань как ресурс здесь не списывается — это свободный калькулятор бросков.'}</span>
          <button class="btn btn-primary" type="button" data-action="close-modal">Готово</button>
        </div>
      </section>
    </div>`;
  }

  function renderDiceModal() {
    if (!diceModalState) return;
    modalRoot().innerHTML = diceModalHtml();
  }

  function refreshDiceResults() {
    const host = document.getElementById('diceResults');
    if (host) host.innerHTML = diceResultHtml();
    const rerollButton = document.querySelector('.dice-modal [data-action="reroll-failed"]');
    if (rerollButton) rerollButton.disabled = !(diceModalState && diceModalState.rolled);
  }

  function openDiceModal(options = null) {
    const context = options && typeof options === 'object' ? options : null;
    const mode = context?.mode === 'initiative' ? 'initiative' : 'pool';
    const pool = clamp(int(context ? context.pool : state.ui.dicePool, 6), 1, 100);
    const edge = context ? false : Boolean(state.ui.diceEdge);
    if (context) {
      state.ui.dicePool = pool;
      state.ui.diceEdge = false;
      saveState();
    }
    diceModalState = {
      mode, pool, edge,
      base: context ? num(context.base, 0) : 0,
      context: context ? {
        label: context.label || '', detail: context.detail || '',
        note: context.note || '', kind: context.kind || 'pool',
      } : null,
      rolled: Boolean(context),
      rolls: context ? diceRollPool(pool, edge) : [],
      rerolled: 0,
    };
    showModal(diceModalHtml());
  }

  function openOverviewDiceRoll(element) {
    const pool = Math.max(0, int(element.dataset.rollPool, 0));
    const label = element.dataset.rollLabel || 'Бросок с обзора';
    if (pool <= 0) {
      showToast(`Пул «${label}» — 0к6: сейчас бросать нечего. Проверьте навык, штрафы или снаряжение.`, 'info');
      return;
    }
    openDiceModal({
      mode: element.dataset.rollMode === 'initiative' ? 'initiative' : 'pool',
      pool,
      base: int(element.dataset.rollBase, 0),
      label,
      detail: element.dataset.rollDetail || '',
      note: element.dataset.rollNote || '',
      kind: element.dataset.rollKind || 'pool',
    });
  }

  function rollDiceFresh() {
    const { pool, edge } = readDiceControls();
    if (!diceModalState) diceModalState = {};
    diceModalState.pool = pool;
    diceModalState.edge = edge;
    diceModalState.rolled = true;
    diceModalState.rolls = diceRollPool(pool, edge);
    diceModalState.rerolled = 0;
    refreshDiceResults();
  }

  function rerollDiceFailed() {
    if (!diceModalState || !diceModalState.rolled) return;
    const controls = readDiceControls();
    if (controls.pool !== diceModalState.pool || controls.edge !== diceModalState.edge) {
      showToast('Пул или «С Гранью» изменились — нажмите «Бросить» для нового броска', 'info');
      return;
    }
    const { pool, edge } = diceModalState;
    let changed = 0;
    const old = diceModalState.rolls;
    for (let index = 0; index < old.length; index += 1) {
      if (old[index].value >= 5) continue;
      old[index].value = diceRollOne();
      changed += 1;
      if (edge && old[index].value === 6) {
        let value = old[index].value;
        let guard = 0;
        while (value === 6 && guard < 100) {
          value = diceRollOne();
          old.push({ value, original: false });
          guard += 1;
        }
      }
    }
    diceModalState.rerolled = (diceModalState.rerolled || 0) + changed;
    refreshDiceResults();
  }

  function selectedNewCharacterMethod() {
    const selected = document.querySelector('input[name="newCharacterMethod"]:checked');
    return selected && CREATION_METHODS.some(method => method.id === selected.value)
      ? selected.value
      : 'priority';
  }

  function openNewCharacterModal() {
    showModal(`<div class="modal-backdrop">
      <section class="modal modal-narrow" role="dialog" aria-modal="true" aria-labelledby="newCharTitle">
        <div class="modal-head">
          <div><h2 id="newCharTitle">Начать новый лист?</h2><p>Текущий лист будет заменён. Если он вам нужен, сначала нажмите «Экспорт».</p></div>
          <button class="icon-btn" type="button" data-action="close-modal" aria-label="Закрыть">${icon('close')}</button>
        </div>
        <div class="modal-content">
          <div class="modal-text">
            <p>Чистый лист — человек с базовыми атрибутами, без имени и снаряжения.</p>
            <p>Случайный лист заполнит характеристики, умения, качества и магию по выбранному ниже способу в пределах его бюджета и правил.</p>
            <p>Для каждого способа есть готовый пример: выберите способ ниже и нажмите «Пример по способу» — лист откроется вместе с разбором «как и почему».</p>
          </div>
          <fieldset class="creation-method-picker">
            <legend>Способ создания</legend>
            <div class="creation-method-options">
              ${CREATION_METHODS.map(method => `<label class="creation-method-option">
                <input type="radio" name="newCharacterMethod" value="${method.id}" ${method.id === 'priority' ? 'checked' : ''}>
                <span class="creation-method-option-body"><strong>${esc(method.label)}</strong><small>${esc(method.hint)}</small></span>
              </label>`).join('')}
            </div>
            <p class="creation-method-lock">Способ нельзя поменять после создания листа — для другого способа создайте новый лист.</p>
          </fieldset>
        </div>
        <div class="modal-footer">
          <button class="btn" type="button" data-action="close-modal">Отмена</button>
          <button class="btn" type="button" data-action="new-random">${icon('dice')} Случайный лист</button>
          <button class="btn" type="button" data-action="new-example">${icon('magic')} Пример по способу</button>
          <button class="btn btn-primary" type="button" data-action="new-blank">${icon('plus')} Чистый лист</button>
        </div>
      </section>
    </div>`);
  }

  // -----------------------------------------------------------------------
  // Import / export / toast
  // -----------------------------------------------------------------------

  function showToast(message, type = 'success', duration = 3300) {
    const node = document.createElement('div');
    node.className = `toast${type === 'error' ? ' is-error' : type === 'info' ? ' is-info' : ''}`;
    node.textContent = message;
    toastRoot.appendChild(node);
    window.setTimeout(() => {
      node.style.opacity = '0';
      node.style.transform = 'translateY(5px)';
      node.style.transition = 'opacity 180ms ease, transform 180ms ease';
      window.setTimeout(() => node.remove(), 220);
    }, duration);
  }

  function isSr5DesktopRuntime() {
    if (window.__SR5_FORCE_DESKTOP_EXPORT__) return true;
    return location.protocol === 'http:'
      && location.port === '48731'
      && (location.hostname === '127.0.0.1' || location.hostname === 'localhost');
  }

  async function exportCharacter() {
    const payload = {
      app: 'shadowrun5-character-sheet',
      version: 1,
      exportedAt: new Date().toISOString(),
      character: state.character,
    };
    const text = JSON.stringify(payload, null, 2);
    const label = (state.character.alias || state.character.name || 'personazh').replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '') || 'personazh';
    const filename = `shadowrun5-${label}.json`;
    if (window.SR5Android && typeof window.SR5Android.saveTextFile === 'function') {
      try {
        window.SR5Android.saveTextFile(filename, text);
        return;
      } catch (error) {
        console.info('Нативный экспорт недоступен:', error);
      }
    }
    if (isSr5DesktopRuntime()) {
      try {
        const response = await fetch('/__save-json', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-SR5-Export': '1',
            'X-SR5-Filename': encodeURIComponent(filename),
          },
          body: text,
        });
        let result = null;
        try { result = await response.json(); } catch (error) {}
        if (response.ok && result && result.ok && result.path) {
          showToast(`Лист сохранён: ${result.path}`, 'success', 9000);
          return;
        }
        throw new Error((result && result.error) || `HTTP ${response.status}`);
      } catch (error) {
        console.info('Прямое сохранение в лаунчере недоступно, открываю диалог:', error);
      }
    }
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast('Лист экспортирован в JSON', 'info');
  }

  function importCharacterText(text) {
    try {
      const parsed = JSON.parse(text);
      const rawCharacter = parsed && parsed.character ? parsed.character : (parsed && parsed.attributes ? parsed : null);
      if (!rawCharacter || typeof rawCharacter !== 'object' || !rawCharacter.attributes) {
        throw new Error('В файле нет данных листа персонажа');
      }
      const shapeErrors = validateCharacterShape(rawCharacter);
      if (shapeErrors.length) throw new Error(`Некорректные поля: ${shapeErrors.slice(0, 4).join(', ')}`);
      const candidate = createState(normalizeCharacter(rawCharacter), false);
      candidate.ui.theme = state.ui.theme;
      const normalizedErrors = validateCharacterShape(candidate.character);
      if (normalizedErrors.length) throw new Error(`Некорректные поля: ${normalizedErrors.slice(0, 4).join(', ')}`);
      candidate.ui.activeTab = 'overview';
      state = candidate;
      saveState();
      renderView(false);
      showToast('Лист импортирован', 'success');
    } catch (error) {
      console.info('Импорт отклонён:', error?.message || error);
      showToast('Не удалось прочитать JSON листа. Проверьте, что это экспорт из этого приложения.', 'error');
    }
  }

  // -----------------------------------------------------------------------
  // Catalog actions and state mutations
  // -----------------------------------------------------------------------

  function bucketForKind(kind) {
    if (kind === 'skill') return 'skills';
    if (kind === 'skillgroup') return 'skillGroups';
    if (kind === 'quality') return 'qualities';
    if (kind === 'weapon') return 'weapons';
    if (kind === 'armor') return 'armor';
    if (kind === 'cyberdeck') return 'cyberdecks';
    if (kind === 'spell') return 'spells';
    if (kind === 'power') return 'powers';
    if (AUGMENT_KINDS.includes(kind)) return 'augments';
    if (kind === 'vehicle' || kind === 'drone') return 'vehicles';
    return null;
  }

  function addCatalogItem(item, overrides = {}) {
    if (!item) return false;
    if (item.kind === 'quality' && state.character.qualities.some(entry => entry.catalogId === item.id || norm(entry.name) === norm(item.name))) {
      showToast(`«${item.name}» уже есть в листе`, 'info');
      return false;
    }
    if (item.kind === 'spell' && state.character.spells.some(entry => entry.catalogId === item.id)) {
      showToast(`«${item.name}» уже есть в листе`, 'info');
      return false;
    }
    if (item.kind === 'power' && state.character.powers.some(entry => entry.catalogId === item.id)) {
      showToast(`«${item.name}» уже есть в листе`, 'info');
      return false;
    }
    if (item.kind === 'spell' && !creationAllowsSpells()) {
      showToast(`Путь «${creationTypeLabel(getCreation().type)}» не позволяет добавлять заклинания`, 'error');
      return false;
    }
    if (item.kind === 'power' && !creationAllowsPowers()) {
      showToast(`Путь «${creationTypeLabel(getCreation().type)}» не позволяет добавлять силы адепта`, 'error');
      return false;
    }
    if (item.kind === 'skillgroup') {
      if (state.character.skillGroups.some(entry => entry.catalogId === item.id)) {
        showToast(`Группа «${item.name}» уже есть в листе`, 'info');
        return false;
      }
      const groupEntry = makeEntry(item);
      if (!groupEntry) {
        showToast('Не удалось добавить группу умений', 'error');
        return false;
      }
      state.character.skillGroups.push(groupEntry);
      let addedSkills = 0;
      for (const skillName of (item.skills || [])) {
        if (state.character.skills.some(skill => norm(skill.name) === norm(skillName))) continue;
        const skillItem = DATA.skills.find(skill => norm(skill.name) === norm(skillName));
        if (!skillItem) continue;
        const memberEntry = makeEntry(skillItem, { rating: 0 });
        memberEntry.groupUid = groupEntry.uid;
        state.character.skills.push(memberEntry);
        addedSkills += 1;
      }
      saveState();
      showToast(`Группа «${item.name}» добавлена${addedSkills ? `, участников: ${addedSkills}` : ''}`);
      return true;
    }
    const bucket = bucketForKind(item.kind);
    const entry = makeEntry(item, overrides);
    if (!bucket || !entry) {
      showToast('Этот тип позиции пока нельзя добавить', 'error');
      return false;
    }
    if (AUGMENT_KINDS.includes(item.kind) && entry.rating !== null && entry.rating !== undefined) {
      syncAugmentForRating(entry);
    }
    state.character[bucket].push(entry);
    saveState();
    showToast(`«${item.name}» добавлено в лист`);
    return true;
  }

  function addCatalogFromButton(id) {
    const item = PICKABLE_BY_ID.get(id);
    if (!item) return;
    if (item.kind === 'quality') {
      openQualityAddModal(item);
      return;
    }
    if (AUGMENT_KINDS.includes(item.kind)) {
      openAugmentAddModal(item);
      return;
    }
    if (!addCatalogItem(item)) return;
    const wasPicker = Boolean(pickerState);
    if (wasPicker) closeModal();
    renderView(true);
    if (wasPicker) window.requestAnimationFrame(() => main.focus({ preventScroll: true }));
  }

  function findArrayEntry(element) {
    const bucket = state.character[element.dataset.arr];
    if (!Array.isArray(bucket)) return null;
    return bucket.find(entry => entry.uid === element.dataset.uid) || null;
  }

  function removeEntryByUid(bucketName, entryUid) {
    const bucket = state.character[bucketName];
    if (!Array.isArray(bucket)) return;
    const index = bucket.findIndex(entry => entry.uid === entryUid);
    if (index < 0) return;
    const [removed] = bucket.splice(index, 1);
    if (bucketName === 'skillGroups') {
      for (const skill of state.character.skills) {
        if (skill.groupUid === entryUid) {
          if (num(skill.rating) === 0) skill._removeForGroup = true;
          else delete skill.groupUid;
        }
      }
      state.character.skills = state.character.skills.filter(skill => !skill._removeForGroup);
    }
    saveState();
    renderView(true);
    showToast(`Удалено: ${removed.name}`, 'info');
  }

  function updateArrayNumber(element) {
    const entry = findArrayEntry(element);
    if (!entry) return;
    const bucketName = element.dataset.arr;
    const key = element.dataset.key;
    const raw = element.value;
    let value = num(raw, 0);
    if (key === 'rating') {
      if (bucketName === 'skills') entry[key] = clamp(Math.round(value), 0, 13);
      else if (bucketName === 'skillGroups') entry[key] = clamp(Math.round(value), 0, 13);
      else if (bucketName === 'powers') entry[key] = clamp(Math.round(value) || 1, 1, Math.max(1, num(entry.ratingMax, 6)));
      else if (bucketName === 'qualities') entry[key] = clamp(Math.round(value) || 1, 1, Math.max(1, num(entry.ratingMax, 1)));
      else if (bucketName === 'augments') {
        entry[key] = clamp(Math.round(value) || 1, 1, Math.max(1, num(entry.ratingMax, 6)));
        entry.manualCost = false;
        entry.manualEssence = false;
        syncAugmentForRating(entry);
      } else if (bucketName === 'armor') {
        entry[key] = value;
        entry.ratingLabel = String(value);
      } else {
        entry[key] = value;
      }
    } else if (key === 'qty') {
      entry[key] = Math.max(1, Math.round(value) || 1);
    } else if (key === 'karma') {
      entry[key] = Math.max(0, value);
    } else if (key === 'connection' || key === 'loyalty') {
      entry[key] = clamp(Math.round(value) || 1, 1, 12);
    } else if (bucketName === 'augments' && (key === 'unitEssence' || key === 'unitCost')) {
      entry[key] = Math.max(0, value);
      if (key === 'unitEssence') entry.essenceKnown = raw !== '';
      if (key === 'unitCost') entry.costKnown = raw !== '';
      // Ручная правка важнее автоматической таблицы рейтингов и должна
      // переживать перезагрузку страницы.
      if (key === 'unitEssence') entry.manualEssence = true;
      if (key === 'unitCost') entry.manualCost = true;
    } else if (bucketName === 'weapons' || bucketName === 'armor' || bucketName === 'vehicles') {
      entry[key] = Math.max(0, value);
      if (key === 'cost') entry.costKnown = raw !== '';
    } else {
      entry[key] = value;
    }
  }

  function updateArrayText(element) {
    const entry = findArrayEntry(element);
    if (!entry) return;
    entry[element.dataset.key] = element.value;
    saveState();
  }

  function setByPath(target, path, value) {
    const parts = path.split('.');
    let cursor = target;
    for (let index = 0; index < parts.length - 1; index += 1) {
      if (!cursor[parts[index]] || typeof cursor[parts[index]] !== 'object') cursor[parts[index]] = {};
      cursor = cursor[parts[index]];
    }
    cursor[parts[parts.length - 1]] = value;
  }

  function applyMetatypeChange(newMetatypeId) {
    const character = state.character;
    const meta = findMetatype(newMetatypeId);
    if (!meta) return;
    const previousMeta = currentMetatype(character);
    const creation = getCreation(character);
    const pointBuy = creation.method === 'pointbuy';
    character.metatype = newMetatypeId;
    let changed = 0;
    for (const attr of ATTRS) {
      const minimum = meta.attrs[attr].min;
      const oldMinimum = num(previousMeta.attrs[attr]?.min, 1);
      if (num(character.attributes[attr]) < minimum || (pointBuy && num(character.attributes[attr]) <= oldMinimum)) {
        character.attributes[attr] = minimum;
        changed += 1;
      }
    }
    const oldEdgeMinimum = num(previousMeta.edge?.min, 1);
    if (num(character.edge) < meta.edge.min || (pointBuy && num(character.edge) <= oldEdgeMinimum)) {
      character.edge = meta.edge.min;
      changed += 1;
    }
    if (num(character.magic) < num(meta.magicMin, 0)) {
      character.magic = num(meta.magicMin, 0);
      changed += 1;
    }
    let clearedPriority = false;
    if (creation.priorities.metatype && !meta.priority?.[creation.priorities.metatype]) {
      creation.priorities.metatype = null;
      clearedPriority = true;
    }
    if (changed) showToast('Минимумы нового метатипа применены к атрибутам', 'info');
    if (clearedPriority) showToast('Приоритет метатипа сброшен: новый метатип недоступен на прежнем уровне', 'info');
    if (num(meta.magicMin) > 0 && num(character.resonance) > 0) {
      showToast('У метаразумных и оборотней с природной Магией не бывает Резонанса — проверьте значение', 'error');
    }
  }

  let metaDropdownOpen = false;

  function closeMetatypeMenu() {
    const dropdown = document.getElementById('metatypeDropdown');
    if (dropdown) dropdown.hidden = true;
    const trigger = document.querySelector('.meta-trigger');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
    document.querySelectorAll('#metatypeDropdown .meta-option.is-hovered').forEach(option => option.classList.remove('is-hovered'));
    metaDropdownOpen = false;
  }

  function renderMetatypePreview(metatypeId) {
    const meta = METATYPES_BY_ID.get(metatypeId);
    if (!meta) return;
    const preview = document.getElementById('metaPreview');
    if (preview) preview.innerHTML = metatypePreviewHtml(meta);
    document.querySelectorAll('#metatypeDropdown .meta-option').forEach(option => {
      option.classList.toggle('is-hovered', option.dataset.metatypeId === metatypeId);
    });
  }

  function toggleMetatypeMenu() {
    const dropdown = document.getElementById('metatypeDropdown');
    if (!dropdown) return;
    if (metaDropdownOpen) {
      closeMetatypeMenu();
      return;
    }
    metaDropdownOpen = true;
    dropdown.hidden = false;
    const trigger = document.querySelector('.meta-trigger');
    if (trigger) trigger.setAttribute('aria-expanded', 'true');
    renderMetatypePreview(currentMetatype().id);
  }

  function handleMetatypeHover(event) {
    if (!metaDropdownOpen) return;
    const target = event.target instanceof Element ? event.target.closest('.meta-option') : null;
    if (!target || !target.closest('#metatypeDropdown')) return;
    renderMetatypePreview(target.dataset.metatypeId);
  }

  function chooseMetatypeFromMenu(metatypeId) {
    if (!METATYPES_BY_ID.has(metatypeId)) return;
    closeMetatypeMenu();
    applyMetatypeChange(metatypeId);
    saveState();
    renderView(true);
  }

  function handleSetPriority(category, level) {
    const creation = getCreation();
    if (!Object.prototype.hasOwnProperty.call(creation.priorities, category) || !PRIORITY_LEVELS.includes(level)) return;
    if (category === 'metatype' && !currentMetatype().priority?.[level]) {
      showToast('Этот метатип недоступен на выбранном приоритете', 'error');
      return;
    }
    const previous = creation.priorities[category];
    if (previous === level) return;
    const sum10 = creation.method === 'sum10';
    const owner = sum10 ? null : Object.keys(creation.priorities).find(key => key !== category && creation.priorities[key] === level);
    creation.priorities[category] = level;
    if (owner) creation.priorities[owner] = previous || null;
    const nextUnassigned = PRIORITY_CATEGORY_KEYS.find(key => !creation.priorities[key]);
    mobilePriorityCategory = nextUnassigned || category;
    saveState();
    renderView(true);
  }

  function handleSetCreationType(typeId) {
    if (!CREATION_TYPES.some(type => type.id === typeId)) return;
    const creation = getCreation();
    creation.type = typeId;
    if (creation.method === 'pointbuy' || creation.method === 'life') {
      if (typeId === 'technomancer') {
        if (num(state.character.resonance) < 1) state.character.resonance = 1;
        state.character.magic = 0;
      } else if (typeId === 'mundane') {
        state.character.magic = 0;
        state.character.resonance = 0;
      } else {
        if (num(state.character.magic) < 1) state.character.magic = 1;
        state.character.resonance = 0;
      }
    }
    const level = creation.priorities.magic;
    if (level) {
      const keepMagic = typeId === 'mundane' ? level === 'E' : Boolean(magicBudgetFor(typeId, level));
      if (!keepMagic) {
        creation.priorities.magic = null;
        showToast('Приоритет Магии сброшен — он не подходит выбранному типу', 'info');
      }
    }
    saveState();
    renderView(true);
  }

  function resetCreationPlan() {
    const creation = getCreation();
    creation.priorities = { metatype: null, attributes: null, magic: null, skills: null, resources: null };
    creation.karmaToNuyen = 0;
    mobilePriorityCategory = null;
    saveState();
    renderView(true);
    showToast('Приоритеты и обмен Кармы сброшены', 'info');
  }

  // -----------------------------------------------------------------------
  // Rendering the shell and views
  // -----------------------------------------------------------------------

  function navCountFor(view) {
    const ch = state.character;
    if (view === 'creation') {
      const creation = getCreation(ch);
      if (creation.method === 'pointbuy') return null;
      if (creation.method === 'life') {
        const life = creation.life || blankLifeState();
        return (LIFE_DATA.stages || []).reduce((sum, stage) => sum + lifeStageSelectedIds(life, stage).length, 0);
      }
      return Object.values(creation.priorities).filter(Boolean).length;
    }
    if (view === 'lifestyle') return (ch.lifestyleUpgrades || []).length;
    if (view === 'skills') return ch.skills.length;
    if (view === 'knowledge') return ch.knowledge.length;
    if (view === 'qualities') return ch.qualities.length;
    if (view === 'gear') return ch.weapons.length + ch.armor.length + inventoryStreetList().length + inventoryMatrixList().length;
    if (view === 'matrix') return ch.cyberdecks.length;
    if (view === 'augments') return ch.augments.length;
    if (view === 'magic') return ch.spells.length + ch.powers.length;
    if (view === 'vehicles') return ch.vehicles.length;
    if (view === 'notes') return ch.contacts.length;
    if (view === 'library') return ALL_CATALOG.length;
    return null;
  }

  function navHtml() {
    return NAV_GROUPS.map(group => `<div class="nav-label">${esc(group.label)}</div>${group.items.map(item => {
      const count = navCountFor(item.id);
      const countHtml = count !== null && (count > 0 || item.id === 'library') ? `<span class="nav-count">${fmt(count)}</span>` : '';
      return `<button class="nav-item ${state.ui.activeTab === item.id ? 'is-active' : ''}" type="button" data-nav="${item.id}"${state.ui.activeTab === item.id ? ' aria-current="page"' : ''}>${icon(item.icon)}<span>${esc(item.label)}</span>${countHtml}</button>`;
    }).join('')}`).join('');
  }

  function sidebarCharacterHtml() {
    const ch = state.character;
    const meta = currentMetatype();
    return `<div class="side-id">
      <div class="side-avatar" id="sideAvatar" aria-hidden="true">${esc(initials())}</div>
      <div class="side-id-copy"><p class="side-name" id="sideName">${esc(displayName())}</p><p class="side-sub" id="sideSub">${esc(meta.name)}</p></div>
    </div>
    ${state.isDemo ? '<span class="side-demo-tag">Пример листа</span>' : ''}
    <div class="side-divider"></div>`;
  }

  function updateSideIdentity() {
    const ch = state.character;
    const meta = currentMetatype();
    const avatar = document.getElementById('sideAvatar');
    const name = document.getElementById('sideName');
    const sub = document.getElementById('sideSub');
    if (avatar) avatar.textContent = initials();
    if (name) name.textContent = displayName();
    if (sub) {
      const text = ch.concept ? `${meta.name} · ${ch.concept}` : meta.name;
      sub.textContent = text;
      sub.title = text;
    }
    const context = document.getElementById('topbarContext');
    if (context) {
      const title = state.ui.activeTab === 'overview' ? '' : ` / ${VIEW_LABELS[state.ui.activeTab] || ''}`;
      context.innerHTML = `<strong>${esc(displayName())}</strong> · ${esc(meta.name)}${state.isDemo ? ' · пример' : ''}${title}`;
    }
  }

  function updateChrome() {
    const ch = state.character;
    document.getElementById('sidebarCharacter').innerHTML = sidebarCharacterHtml();
    document.getElementById('mainNav').innerHTML = navHtml();
    const context = document.getElementById('topbarContext');
    if (context) {
      const title = state.ui.activeTab === 'overview' ? '' : ` / ${VIEW_LABELS[state.ui.activeTab] || ''}`;
      context.innerHTML = `<strong>${esc(displayName())}</strong> · ${esc(currentMetatype().name)}${state.isDemo ? ' · пример' : ''}${title}`;
    }
    applyTheme(state.ui.theme);
    syncSidebarControls();
  }

  function applyTheme(theme = state?.ui?.theme) {
    const chosen = theme === 'light' ? 'light' : 'dark';
    if (state && state.ui) state.ui.theme = chosen;
    document.documentElement.dataset.theme = chosen;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.setAttribute('content', chosen === 'light' ? '#f2ecdf' : '#0b1014');
    document.querySelectorAll('[data-action="set-theme"]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.themeValue === chosen));
    });
    const topToggle = document.getElementById('themeToggle');
    if (topToggle) {
      const nextLabel = chosen === 'light' ? 'Включить тёмную тему' : 'Включить светлую тему';
      topToggle.setAttribute('aria-label', nextLabel);
      topToggle.title = nextLabel;
    }
  }

  const VIEW_RENDERERS = {
    overview: renderOverview,
    character: renderCharacter,
    creation: renderCreation,
    skills: renderSkills,
    knowledge: renderKnowledge,
    qualities: renderQualities,
    lifestyle: renderLifestyle,
    gear: renderGear,
    matrix: renderMatrix,
    augments: renderAugments,
    magic: renderMagic,
    vehicles: renderVehicles,
    notes: renderNotes,
    library: renderLibrary,
  };

  function renderView(preserveScroll = false) {
    const previousScroll = main.scrollTop;
    if (metaDropdownOpen) closeMetatypeMenu();
    const renderer = VIEW_RENDERERS[state.ui.activeTab] || renderOverview;
    main.innerHTML = `<div class="view${preserveScroll ? '' : ' is-entering'}">${renderer()}</div>`;
    updateChrome();
    main.scrollTop = preserveScroll ? previousScroll : 0;
  }

  function navigateTo(view) {
    if (!VALID_VIEWS.includes(view)) return;
    closeMobileNav();
    if (state.ui.activeTab === view) {
      main.scrollTo({ top: 0, behavior: 'smooth' });
      main.querySelector('.view-title')?.focus({ preventScroll: true });
      return;
    }
    state.ui.activeTab = view;
    saveState();
    renderView(false);
    main.querySelector('.view-title')?.focus({ preventScroll: true });
  }

  function closeMobileNav() {
    const wasOpen = document.body.classList.contains('nav-open') && window.matchMedia('(max-width: 900px)').matches;
    document.body.classList.remove('nav-open');
    syncSidebarControls();
    if (wasOpen) document.getElementById('menuToggle')?.focus({ preventScroll: true });
  }

  function toggleMobileNav() {
    if (window.matchMedia('(max-width: 900px)').matches) {
      document.body.classList.toggle('nav-open');
    } else {
      state.ui.sidebarCollapsed = !state.ui.sidebarCollapsed;
      saveState();
    }
    syncSidebarControls();
    if (window.matchMedia('(max-width: 900px)').matches && document.body.classList.contains('nav-open')) {
      const active = document.querySelector('#mainNav .nav-item.is-active') || document.querySelector('#mainNav .nav-item');
      if (active) window.requestAnimationFrame(() => active.focus({ preventScroll: true }));
    }
  }

  function syncSidebarControls() {
    const mobile = window.matchMedia('(max-width: 900px)').matches;
    const collapsed = !mobile && Boolean(state.ui && state.ui.sidebarCollapsed);
    document.body.classList.toggle('sidebar-collapsed', collapsed);
    const sidebar = document.getElementById('sidebar');
    if (sidebar) {
      const hidden = mobile && !document.body.classList.contains('nav-open');
      sidebar.inert = hidden;
      sidebar.setAttribute('aria-hidden', String(hidden));
    }
    const toggle = document.getElementById('menuToggle');
    if (!toggle) return;
    const expanded = mobile ? document.body.classList.contains('nav-open') : !collapsed;
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.setAttribute('aria-label', expanded ? 'Свернуть меню' : 'Открыть меню');
    toggle.title = expanded ? 'Свернуть меню' : 'Открыть меню';
  }

  // -----------------------------------------------------------------------
  // Random character generator
  // -----------------------------------------------------------------------

  const RANDOM_PEOPLE = [
    { name: 'Алексей Ветров', sex: 'мужчина' }, { name: 'Мария Соколова', sex: 'женщина' },
    { name: 'Илья Морозов', sex: 'мужчина' }, { name: 'Анна Орлова', sex: 'женщина' },
    { name: 'Дмитрий Волков', sex: 'мужчина' }, { name: 'Екатерина Лебедева', sex: 'женщина' },
    { name: 'Тимур Сафин', sex: 'мужчина' }, { name: 'Ольга Кузнецова', sex: 'женщина' },
    { name: 'Роман Белов', sex: 'мужчина' }, { name: 'Нина Ковалёва', sex: 'женщина' },
    { name: 'Артём Лесков', sex: 'мужчина' }, { name: 'Вера Новикова', sex: 'женщина' },
    { name: 'Марк Рид', sex: 'мужчина' }, { name: 'Дана Кросс', sex: 'женщина' },
  ];
  const RANDOM_ALIASES = ['Тихий Ветер', 'Пепел', 'Ключ', 'Компас', 'Сумрак', 'Игла', 'Штиль', 'Пиксель', 'Фантом', 'Гром', 'Север', 'Искра', 'Шов', 'Кромка'];
  const RANDOM_CONCEPTS = [
    'Бывший курьер, который знает все задворки города.',
    'Независимый специалист с принципами и старым долгом.',
    'Тот, кто выжил там, где остальные не стали бы пробовать.',
    'Искатель опасных заказов и неожиданных напарников.',
    'Беглец из корпоративной системы, нашедший себя в тенях.',
    'Местный житель, который не привык отступать.',
  ];
  const RANDOM_HOMES = ['Сиэтл', 'Чикаго', 'Денвер', 'Бостон', 'Атланта', 'Москва', 'Санкт-Петербург', 'Новосибирск', 'Владивосток', 'Екатеринбург'];
  const RANDOM_LANGUAGE_POOL = ['Английский', 'Испанский', 'Немецкий', 'Французский', 'Китайский', 'Японский', 'Корейский', 'Русский', 'Польский', 'Турецкий', 'Арабский', 'Хинди', 'Португальский', 'Итальянский'];
  const RANDOM_CITY_POOL = ['Сиэтл', 'Москва', 'Санкт-Петербург', 'Новосибирск', 'Владивосток', 'Денвер', 'Чикаго', 'Лондон', 'Берлин', 'Токио', 'Шанхай', 'Сан-Франциско', 'Даллас', 'Атланта'];
  const RANDOM_CORPORATION_POOL = ['Арес', 'Ацтек', 'EVO', 'Мицухама', 'Ренраку', 'Горизонт', 'Саэдер-Крупп', 'Wuxing', 'Shiawase', 'Нарусика'];
  const RANDOM_JOB_POOL = ['Охранник', 'Курьер', 'Механик', 'Водитель', 'Техник', 'Бармен', 'Грузчик', 'Программист', 'Журналист', 'Медбрат', 'Электрик', 'Повар'];
  const RANDOM_MAJOR_POOL = ['История', 'Политология', 'Социология', 'Экономика', 'Философия', 'Математика', 'Инженерия', 'Химия', 'Физика', 'Биология', 'Медицина', 'Литература', 'Искусство', 'Магическая теория', 'Дизайн Матрицы'];
  const RANDOM_KNOWLEDGE_BANK = {
    'Академическое': RANDOM_MAJOR_POOL.concat(['Военная история']),
    'Профессиональное': ['Охрана объектов', 'Логистика', 'Механика', 'Программирование', 'Юриспруденция', 'Журналистика', 'Медицина', 'Курьерское дело', 'Бизнес', 'Военное дело', 'Инженерия', 'Криминалистика'],
    'Занимательное': ['Спорт', 'Музыка', 'Кино', 'Оружие', 'Трид-шоу', 'Видеоигры', 'Путешествия'],
    'Уличное': ['Банды', 'Чёрный рынок', 'Уличные слухи', 'Контрабандистские тропы', 'Ночные клубы', 'Оружейные рынки', 'Корпоративная политика'],
    'Язык': RANDOM_LANGUAGE_POOL,
  };

  function randomIntInclusive(min, max) {
    const low = Math.ceil(min);
    const high = Math.floor(max);
    return low + Math.floor(Math.random() * Math.max(1, high - low + 1));
  }

  function randomPickOne(items) {
    return items.length ? items[Math.floor(Math.random() * items.length)] : null;
  }

  function randomChance(probability) {
    return Math.random() < probability;
  }

  function randomShuffle(items) {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const other = Math.floor(Math.random() * (index + 1));
      [copy[index], copy[other]] = [copy[other], copy[index]];
    }
    return copy;
  }

  function randomApplyIdentity(character) {
    const person = randomPickOne(RANDOM_PEOPLE);
    character.name = person.name;
    character.alias = randomPickOne(RANDOM_ALIASES);
    character.concept = randomPickOne(RANDOM_CONCEPTS);
    character.home = randomPickOne(RANDOM_HOMES);
    character.ageSex = `${randomIntInclusive(20, 42)} лет · ${person.sex}`;
  }

  function randomMetatypePool() {
    return (DATA.metatypes || []).filter(meta => num(meta.magicMin, 0) === 0);
  }

  function randomCreationType() {
    return randomPickOne(['mundane', 'mundane', 'magician', 'mystic', 'aspect', 'adept', 'technomancer']);
  }

  function randomInitializeCharacter(method, type, meta) {
    const character = createBlankCharacter();
    character.creation.method = method;
    character.creation.type = type;
    character.metatype = meta.id;
    for (const attr of ATTRS) character.attributes[attr] = meta.attrs[attr].min;
    character.edge = meta.edge.min;
    if (method === 'pointbuy' || method === 'life') {
      if (type === 'technomancer') character.resonance = 1;
      else if (type !== 'mundane') character.magic = 1;
    }
    randomApplyIdentity(character);
    return character;
  }

  function randomAllowedSkillItems(type) {
    return (DATA.skills || []).filter(skill => {
      if (isKnowledgeSkill(skill)) return false;
      if (/\(конкретное\)/i.test(skill.name)) return false;
      if (skill.special === 'magic') return ['magician', 'mystic', 'aspect', 'adept'].includes(type);
      if (skill.special === 'resonance') return type === 'technomancer';
      return true;
    });
  }

  function randomAllowedGroupItems(type) {
    const magicGroups = new Set(['Волшебство', 'Призывание', 'Зачарование']);
    return (DATA.skillGroups || []).filter(group => {
      if (magicGroups.has(group.name)) return ['magician', 'mystic', 'aspect'].includes(type);
      if (group.name === 'Поручение') return type === 'technomancer';
      return true;
    });
  }

  function randomAddGroupEntry(character, groupCatalog, rating) {
    if (!groupCatalog || rating <= 0) return null;
    let entry = character.skillGroups.find(group => norm(group.name) === norm(groupCatalog.name));
    if (!entry) {
      entry = makeEntry(groupCatalog, { rating: 0 });
      if (!entry) return null;
      character.skillGroups.push(entry);
    }
    entry.rating = rating;
    for (const memberName of groupCatalog.skills || []) {
      if (character.skills.some(skill => norm(skill.name) === norm(memberName))) continue;
      const skillItem = DATA.skills.find(skill => norm(skill.name) === norm(memberName));
      if (!skillItem) continue;
      const member = makeEntry(skillItem, { rating: 0 });
      if (member) {
        member.groupUid = entry.uid;
        character.skills.push(member);
      }
    }
    return entry;
  }

  function randomFillKnowledge(character) {
    const plan = computeCreationPlan(character);
    if (plan.warnings.length) return;
    let left = Math.max(0, num(plan.knowledgeBudget, 0) - num(plan.knowledgeSpent, 0));
    if (!Array.isArray(character.knowledge)) character.knowledge = [];
    const already = character.knowledge;
    let guard = 0;
    while (left > 0 && guard < 120) {
      guard += 1;
      const category = randomPickOne(Object.keys(RANDOM_KNOWLEDGE_BANK).filter(cat =>
        RANDOM_KNOWLEDGE_BANK[cat].some(name => !already.some(entry => norm(entry.category) === norm(cat) && norm(entry.name) === norm(name)))
      ));
      if (!category) break;
      const candidates = RANDOM_KNOWLEDGE_BANK[category].filter(name =>
        !already.some(entry => norm(entry.category) === norm(category) && norm(entry.name) === norm(name))
      );
      const name = randomPickOne(candidates);
      if (!name) break;
      const rating = randomIntInclusive(1, Math.max(1, Math.min(left, 6)));
      const entry = {
        uid: uid('knowledge'), name, category,
        attribute: ['Академическое', 'Профессиональное'].includes(category) ? 'logic' : 'intuition',
        rating, spec: '', note: '',
      };
      character.knowledge.push(entry);
      left -= rating;
    }
  }

  function randomAddQualities(character) {
    for (let round = 0; round < 3; round += 1) {
      const before = computeCreationPlan(character);
      if (before.warnings.length) return false;
      const polarity = randomPickOne(['positive', 'negative', 'positive', 'negative']);
      const candidates = (DATA.qualities || []).filter(item => item.polarity === polarity
        && !character.qualities.some(entry => norm(entry.name) === norm(item.name)));
      let added = false;
      for (let attempt = 0; attempt < 10 && !added; attempt += 1) {
        const item = randomPickOne(candidates);
        if (!item) break;
        if (character.qualities.some(entry => norm(entry.name) === norm(item.name))) continue;
        const entry = makeEntry(item);
        if (!entry) continue;
        character.qualities.push(entry);
        const after = computeCreationPlan(character);
        const valid = after.warnings.length === 0 && (after.remaining === undefined || after.remaining >= 0);
        if (valid) added = true;
        else character.qualities.pop();
      }
      if (!added) break;
    }
    return true;
  }

  function randomPriorityAssignment(method, type) {
    const allowedMagic = type === 'mundane'
      ? ['E']
      : Object.keys(MAGIC_BUDGETS[type] || {}).filter(level => magicBudgetFor(type, level));
    if (!allowedMagic.length) return null;
    if (method === 'priority') {
      const magic = randomPickOne(allowedMagic);
      const otherLevels = randomShuffle(PRIORITY_LEVELS.filter(level => level !== magic));
      const categories = ['metatype', 'attributes', 'skills', 'resources'];
      const result = { magic };
      categories.forEach((category, index) => { result[category] = otherLevels[index]; });
      return result;
    }
    const combos = [];
    const categories = ['metatype', 'attributes', 'magic', 'skills', 'resources'];
    const build = (index, current) => {
      if (index === categories.length) {
        const sum = current.reduce((total, level) => total + PRIORITY_POINT_COSTS[level], 0);
        if (sum === 10 && allowedMagic.includes(current[2])) {
          combos.push({ metatype: current[0], attributes: current[1], magic: current[2], skills: current[3], resources: current[4] });
        }
        return;
      }
      for (const level of PRIORITY_LEVELS) {
        current.push(level);
        build(index + 1, current);
        current.pop();
      }
    };
    build(0, []);
    return combos.length ? randomPickOne(combos) : null;
  }

  function randomSpendPriorityAttributes(character, budget) {
    const meta = currentMetatype(character);
    let spent = 0;
    let guard = 0;
    while (spent < budget && guard < 1500) {
      guard += 1;
      const maxed = ATTRS.filter(attr => num(character.attributes[attr]) >= num(meta.attrs[attr].max)).length;
      const candidates = ATTRS.filter(attr => {
        const next = num(character.attributes[attr]) + 1;
        return next <= num(meta.attrs[attr].max) && !(next === num(meta.attrs[attr].max) && maxed >= 1);
      });
      if (!candidates.length) break;
      const attr = randomPickOne(candidates);
      character.attributes[attr] = num(character.attributes[attr]) + 1;
      spent += 1;
    }
  }

  function randomFillPrioritySkills(character, priorities, type) {
    const budget = CORE_SKILL_BUDGET[priorities.skills] || { normal: 0, group: 0 };
    const allowedGroups = randomAllowedGroupItems(type);
    const chosenGroups = new Map();
    let groupLeft = num(budget.group, 0);
    let guard = 0;
    while (groupLeft > 0 && guard < 500) {
      guard += 1;
      const candidates = allowedGroups.filter(group => (chosenGroups.get(group.name) || 0) < 6);
      if (!candidates.length) break;
      const group = randomPickOne(candidates);
      const current = chosenGroups.get(group.name) || 0;
      const add = randomIntInclusive(1, Math.max(1, Math.min(6 - current, groupLeft)));
      chosenGroups.set(group.name, current + add);
      groupLeft -= add;
    }
    for (const [name, rating] of chosenGroups) {
      const groupCatalog = DATA.skillGroups.find(group => norm(group.name) === norm(name));
      randomAddGroupEntry(character, groupCatalog, rating);
    }
    const groupMembers = new Set();
    for (const name of chosenGroups.keys()) {
      const group = DATA.skillGroups.find(item => norm(item.name) === norm(name));
      for (const member of group?.skills || []) groupMembers.add(norm(member));
    }
    const allowedSkills = randomAllowedSkillItems(type);
    let normalLeft = num(budget.normal, 0);
    guard = 0;
    while (normalLeft > 0 && guard < 1500) {
      guard += 1;
      const candidates = allowedSkills.filter(skill => {
        if (groupMembers.has(norm(skill.name))) return false;
        const entry = character.skills.find(row => norm(row.name) === norm(skill.name));
        return (entry ? num(entry.rating, 0) : 0) < 6;
      });
      if (!candidates.length) break;
      const item = randomPickOne(candidates);
      let entry = character.skills.find(row => norm(row.name) === norm(item.name));
      if (!entry) {
        entry = makeEntry(item, { rating: 0 });
        if (!entry) break;
        character.skills.push(entry);
      }
      entry.rating = num(entry.rating, 0) + 1;
      normalLeft -= 1;
    }
  }

  function randomAddRandomPowers(character) {
    if (!['adept', 'mystic'].includes(character.creation.type)) return true;
    for (let round = 0; round < 3; round += 1) {
      const before = computeCreationPlan(character);
      if (before.warnings.length) return false;
      const derived = getDerived(character);
      const maxPoints = num(derived.effectiveMagic);
      const currentPoints = num(derived.powerPoints);
      if (currentPoints >= maxPoints) break;
      const candidates = (DATA.powers || []).filter(power => {
        const cost = num(power.powerCost, 0);
        return cost > 0 && cost <= maxPoints - currentPoints && !character.powers.some(entry => entry.catalogId === power.id);
      });
      let added = false;
      for (let attempt = 0; attempt < 8 && !added; attempt += 1) {
        const item = randomPickOne(candidates);
        if (!item) break;
        if (character.powers.some(entry => entry.catalogId === item.id)) continue;
        const entry = makeEntry(item, { rating: 1 });
        if (!entry) continue;
        const maxRating = num(item.ratingMax, 1) || 1;
        if (maxRating > 1 && randomChance(0.4)) {
          const affordable = Math.max(1, Math.floor((maxPoints - currentPoints) / Math.max(0.5, num(item.powerCost, 0.5))));
          entry.rating = randomIntInclusive(1, Math.min(maxRating, affordable));
        }
        character.powers.push(entry);
        const after = computeCreationPlan(character);
        if (after.warnings.length === 0 && (after.remaining === undefined || after.remaining >= 0)) added = true;
        else character.powers.pop();
      }
      if (!added) break;
    }
    return true;
  }

  function randomFillPriorityMagic(character, priorities, type) {
    const budget = magicBudgetFor(type, priorities.magic);
    if (!budget) return;
    if (['magician', 'mystic', 'aspect'].includes(type)) {
      const count = Math.min(10, Math.max(1, num(budget.formulas, Math.floor(num(budget.magic, 3)))));
      const candidates = randomShuffle((DATA.spells || []).filter(spell => !character.spells.some(entry => entry.catalogId === spell.id)));
      for (const spell of candidates.slice(0, count)) {
        const entry = makeEntry(spell);
        if (entry) character.spells.push(entry);
      }
    }
    if (['adept', 'mystic'].includes(type)) randomAddRandomPowers(character);
  }

  function randomPriorityCharacter(method) {
    for (let attempt = 0; attempt < 80; attempt += 1) {
      const type = randomCreationType();
      const priorities = randomPriorityAssignment(method, type);
      if (!priorities) continue;
      const metas = randomMetatypePool().filter(meta => meta.priority && meta.priority[priorities.metatype]);
      if (!metas.length) continue;
      const meta = randomPickOne(metas);
      const character = randomInitializeCharacter(method, type, meta);
      character.creation.priorities = priorities;
      const bases = creationMagicBase(character);
      character.magic = bases.magic;
      character.resonance = bases.resonance;
      const metaInfo = meta.priority[priorities.metatype];
      let sapLeft = num(metaInfo?.sap, 0);
      if (type === 'technomancer') {
        const add = randomIntInclusive(0, Math.min(6 - num(character.resonance), sapLeft));
        character.resonance = num(character.resonance) + add;
        sapLeft -= add;
      } else if (['magician', 'mystic', 'aspect', 'adept'].includes(type)) {
        const add = randomIntInclusive(0, Math.min(6 - num(character.magic), sapLeft));
        character.magic = num(character.magic) + add;
        sapLeft -= add;
      }
      const edgeAdd = randomIntInclusive(0, Math.min(num(meta.edge.max) - num(character.edge), sapLeft));
      character.edge = num(character.edge) + edgeAdd;
      randomSpendPriorityAttributes(character, CORE_ATTRIBUTE_BUDGET[priorities.attributes]);
      randomFillPrioritySkills(character, priorities, type);
      let plan = computeCreationPlan(character);
      if (plan.warnings.length) continue;
      randomAddQualities(character);
      plan = computeCreationPlan(character);
      if (plan.warnings.length) continue;
      randomFillPriorityMagic(character, priorities, type);
      plan = computeCreationPlan(character);
      if (plan.warnings.length) continue;
      randomFillKnowledge(character);
      plan = computeCreationPlan(character);
      if (plan.warnings.length) continue;
      setKarmaLedgerStarting(character, plan.karmaBalance);
      return character;
    }
    return null;
  }

  function randomSpendRemainingKarma(character) {
    const meta = currentMetatype(character);
    const type = character.creation.type;
    const allowed = randomAllowedSkillItems(type);
    let guard = 0;
    while (guard < 700) {
      guard += 1;
      const plan = computeCreationPlan(character);
      if (plan.warnings.length) return plan;
      if (num(plan.remaining) <= 0) break;
      const attrDetails = plan.method === 'pointbuy' ? (plan.attributeDetails || []) : (plan.remainder?.attrDetails || []);
      const maxedCount = attrDetails.filter(item => num(item.value) >= num(item.max)).length;
      const attrCandidate = item => num(item.value) < num(item.max) && !(num(item.value) + 1 >= num(item.max) && maxedCount >= 1);
      const actions = [];
      if (attrDetails.some(attrCandidate)) actions.push('attr', 'attr');
      if (allowed.some(item => {
        const entry = character.skills.find(row => norm(row.name) === norm(item.name));
        return (entry ? num(entry.rating, 0) : 0) < 6;
      })) actions.push('skill', 'skill');
      if (num(character.edge) < num(meta.edge.max)) actions.push('edge');
      if (type === 'technomancer' && num(character.resonance) < 6) actions.push('resonance');
      if (['magician', 'mystic', 'aspect', 'adept'].includes(type) && num(character.magic) < 6) actions.push('magic');
      if (['magician', 'mystic', 'aspect'].includes(type) && (character.spells || []).length < 20) actions.push('spell');
      if (!actions.length) break;
      const action = randomPickOne(actions);
      let undo = null;
      if (action === 'attr') {
        const detail = randomPickOne(attrDetails.filter(attrCandidate));
        if (!detail) continue;
        character.attributes[detail.key] = num(character.attributes[detail.key]) + 1;
        undo = () => { character.attributes[detail.key] = num(character.attributes[detail.key]) - 1; };
      } else if (action === 'skill') {
        const candidates = allowed.filter(item => {
          const entry = character.skills.find(row => norm(row.name) === norm(item.name));
          return (entry ? num(entry.rating, 0) : 0) < 6;
        });
        const item = randomPickOne(candidates);
        if (!item) continue;
        let entry = character.skills.find(row => norm(row.name) === norm(item.name));
        let created = false;
        if (!entry) {
          entry = makeEntry(item, { rating: 0 });
          if (!entry) continue;
          character.skills.push(entry);
          created = true;
        }
        const oldRating = num(entry.rating, 0);
        entry.rating = oldRating + 1;
        undo = () => {
          if (created) character.skills = character.skills.filter(row => row !== entry);
          else entry.rating = oldRating;
        };
      } else if (action === 'edge') {
        character.edge = num(character.edge) + 1;
        undo = () => { character.edge = num(character.edge) - 1; };
      } else if (action === 'resonance') {
        character.resonance = num(character.resonance) + 1;
        undo = () => { character.resonance = num(character.resonance) - 1; };
      } else if (action === 'magic') {
        character.magic = num(character.magic) + 1;
        undo = () => { character.magic = num(character.magic) - 1; };
      } else if (action === 'spell') {
        const candidates = (DATA.spells || []).filter(spell => !(character.spells || []).some(entry => entry.catalogId === spell.id));
        const item = randomPickOne(candidates);
        if (!item) continue;
        const entry = makeEntry(item);
        if (!entry) continue;
        character.spells = character.spells || [];
        character.spells.push(entry);
        undo = () => { character.spells = character.spells.filter(row => row !== entry); };
      }
      const after = computeCreationPlan(character);
      const valid = after.warnings.length === 0 && Object.prototype.hasOwnProperty.call(after, 'remaining')
        && num(after.remaining) >= 0 && num(after.remaining) < num(plan.remaining);
      if (!valid) undo();
    }
    return computeCreationPlan(character);
  }

  function randomPointBuyCharacter() {
    for (let attempt = 0; attempt < 80; attempt += 1) {
      const type = randomCreationType();
      const meta = randomPickOne(randomMetatypePool());
      const character = randomInitializeCharacter('pointbuy', type, meta);
      let plan = computeCreationPlan(character);
      if (plan.warnings.length) continue;
      randomAddQualities(character);
      plan = computeCreationPlan(character);
      if (plan.warnings.length) continue;
      randomAddRandomPowers(character);
      plan = computeCreationPlan(character);
      if (plan.warnings.length) continue;
      randomSpendRemainingKarma(character);
      plan = computeCreationPlan(character);
      if (plan.warnings.length) continue;
      randomFillKnowledge(character);
      plan = computeCreationPlan(character);
      if (plan.warnings.length) continue;
      return character;
    }
    return null;
  }

  function randomLifeKnowledgePool(choice) {
    const items = Array.isArray(choice.items) ? choice.items : [];
    const values = Object.fromEntries(items.map(name => [name, 0]));
    const min = num(choice.min, 0);
    const max = num(choice.max, 9);
    const total = num(choice.total, 0);
    const requiredCount = num(choice.requireCount, 0);
    const required = choice.requireAll
      ? new Set(items)
      : new Set(requiredCount ? randomShuffle(items).slice(0, requiredCount) : []);
    for (const name of required) values[name] = Math.max(1, min);
    let left = total - Object.values(values).reduce((sum, value) => sum + value, 0);
    const allowed = min > 0 && !choice.requireAll ? [...required] : items;
    let guard = 0;
    while (left > 0 && guard < 1000) {
      guard += 1;
      const candidates = allowed.filter(name => values[name] < max);
      if (!candidates.length) break;
      const name = randomPickOne(candidates);
      values[name] += 1;
      left -= 1;
    }
    return values;
  }

  function randomLifeSkillPool(choice, option, life, type) {
    let allowed = randomAllowedSkillItems(type).map(item => item.name);
    if (option.id === 'career-postgraduate-studies') {
      const education = lifeOptionById(life.education);
      const names = [];
      for (const name of Object.keys(education?.fixed?.skills || {})) names.push(name);
      for (const groupName of Object.keys(education?.fixed?.groups || {})) {
        const group = DATA.skillGroups.find(item => norm(item.name) === norm(groupName));
        for (const member of group?.skills || []) names.push(member);
      }
      const permitted = new Set(allowed.map(norm));
      const filtered = [...new Set(names)].filter(name => permitted.has(norm(name)));
      if (filtered.length) allowed = filtered;
    }
    const values = {};
    const max = num(choice.max, 3);
    let left = num(choice.total, 6);
    let guard = 0;
    while (left > 0 && guard < 300) {
      guard += 1;
      const candidates = allowed.filter(name => (values[name] || 0) < max);
      if (!candidates.length) break;
      const name = randomPickOne(candidates);
      values[name] = (values[name] || 0) + 1;
      left -= 1;
    }
    return values;
  }

  function randomLifeKnowledgeSubject(choice, used) {
    const label = String(choice.label || '');
    let pool = null;
    if (/Город|Разрастание|спролл/i.test(label)) pool = RANDOM_CITY_POOL;
    else if (/Корпорац/i.test(label)) pool = RANDOM_CORPORATION_POOL;
    else if (/Работ/i.test(label)) pool = RANDOM_JOB_POOL;
    else if (/Специализ|Major/i.test(label)) pool = RANDOM_MAJOR_POOL;
    else if (/Религ/i.test(label)) pool = ['Буддизм', 'Христианство', 'Ислам', 'Иудаизм', 'Индуизм', 'Синтоизм', 'Даосизм'];
    else if (/Плем/i.test(label)) pool = ['Сиу', 'Навахо', 'Чероки', 'Апачи', 'Алеуты'];
    else if (/Древн/i.test(label)) pool = ['Латынь', 'Древнегреческий', 'Санскрит', 'Арамейский'];
    else if (/Политклуб/i.test(label)) pool = ['Клуб анархистов', 'Консервативный клуб', 'Рабочий союз', 'Студенческий совет'];
    else pool = RANDOM_KNOWLEDGE_BANK[choice.category || 'Прочее'] || RANDOM_MAJOR_POOL;
    const fresh = pool.filter(value => !used.has(value));
    const value = randomPickOne(fresh.length ? fresh : pool) || 'Общая тема';
    used.add(value);
    return value;
  }

  function randomLifeChoiceValue(option, choice, used, life, character) {
    if (choice.type === 'knowledgePool') return randomLifeKnowledgePool(choice);
    if (choice.type === 'skillPool') return randomLifeSkillPool(choice, option, life, character.creation.type);
    const options = Array.isArray(choice.options) ? choice.options : [];
    if (options.length) {
      const fresh = options.filter(value => !used.has(value));
      const value = randomPickOne(fresh.length ? fresh : options);
      used.add(value);
      return value;
    }
    if (choice.type === 'language') {
      const fresh = RANDOM_LANGUAGE_POOL.filter(value => !used.has(value));
      const value = randomPickOne(fresh.length ? fresh : RANDOM_LANGUAGE_POOL) || 'Английский';
      used.add(value);
      return value;
    }
    if (choice.type === 'knowledge') return randomLifeKnowledgeSubject(choice, used);
    if (choice.type === 'skill') {
      const items = randomAllowedSkillItems(character.creation.type);
      return randomPickOne(items)?.name || '';
    }
    if (choice.type === 'group') {
      const items = randomAllowedGroupItems(character.creation.type);
      return randomPickOne(items)?.name || '';
    }
    if (choice.type === 'attr') return randomPickOne(ATTRS) || 'body';
    return 'Уточнение';
  }

  function randomLifeCareerCandidates(life, existingIds, educationOption) {
    const existing = existingIds.map(id => lifeOptionById(id)).filter(Boolean);
    const parents = new Set(existing.map(option => option.parentId).filter(Boolean));
    const otherService = [...parents].some(parent => String(parent).startsWith('service-') && parent !== 'service-tour-of-duty-mercenary');
    const corporateOrShadow = parents.has('career-corporate') || parents.has('career-shadow-work-shadowrunner');
    const medicalEducation = Boolean(educationOption && ['Медицина', 'Медсестра'].includes(educationOption.title));
    return lifeStageOptions('career').filter(option => {
      if (existingIds.includes(option.id)) return false;
      if (option.parentId && parents.has(option.parentId)) return false;
      if (option.parentId === 'service-tour-of-duty-mercenary' && !(otherService || corporateOrShadow)) return false;
      if (option.title === 'Медицинский корпус' && !medicalEducation) return false;
      if (option.id === 'career-postgraduate-studies' && !educationOption) return false;
      return true;
    });
  }

  function randomLifeCharacter() {
    const magicPaths = { magician: 'magic-magician', adept: 'magic-adept', aspect: 'magic-aspect', mystic: 'magic-mystic' };
    for (let attempt = 0; attempt < 80; attempt += 1) {
      const type = randomCreationType();
      const meta = randomPickOne(randomMetatypePool());
      const character = randomInitializeCharacter('life', type, meta);
      const life = character.creation.life;
      life.nationality = randomPickOne(lifeStageOptions('nationality')).id;
      life.childhood = randomPickOne(lifeStageOptions('childhood')).id;
      const matchingMagicId = magicPaths[type] || null;
      const youthOptions = lifeStageOptions('youth').filter(option => {
        if (!option.id.startsWith('magic-')) return true;
        return option.id === matchingMagicId;
      });
      const magicYouth = matchingMagicId ? youthOptions.find(option => option.id === matchingMagicId) : null;
      const nonMagicYouth = youthOptions.filter(option => !option.id.startsWith('magic-'));
      life.youth = magicYouth && randomChance(0.5) ? magicYouth.id : randomPickOne(nonMagicYouth).id;
      life.education = null;
      let educationOption = null;
      if (randomChance(0.75)) {
        educationOption = randomPickOne(lifeStageOptions('education'));
        life.education = educationOption.id;
      }
      life.careers = [];
      const careerCount = randomIntInclusive(1, 3);
      for (let index = 0; index < careerCount; index += 1) {
        const candidates = randomLifeCareerCandidates(life, life.careers, educationOption);
        if (!candidates.length) break;
        life.careers.push(randomPickOne(candidates).id);
      }
      for (const option of lifeSelectedModules(life)) {
        const values = ensureLifeChoices(life, option);
        const used = new Set();
        for (const choice of option.choices || []) {
          values[choice.id] = randomLifeChoiceValue(option, choice, used, life, character);
        }
      }
      applyLifeModulesToSheet(character);
      let plan = computeLifePlan(character);
      if (plan.warnings.length) continue;
      randomAddRandomPowers(character);
      plan = computeLifePlan(character);
      if (plan.warnings.length) continue;
      randomSpendRemainingKarma(character);
      plan = computeLifePlan(character);
      if (plan.warnings.length) continue;
      randomFillKnowledge(character);
      plan = computeLifePlan(character);
      if (plan.warnings.length) continue;
      character.ageSex = character.ageSex.replace(/^\d+ лет/, `${plan.age} лет`);
      return character;
    }
    return null;
  }

  function buildRandomCharacter(method) {
    if (method === 'priority' || method === 'sum10') return randomPriorityCharacter(method);
    if (method === 'pointbuy') return randomPointBuyCharacter();
    if (method === 'life') return randomLifeCharacter();
    return null;
  }

  function loadRandomCharacter(method = null) {
    const chosen = method || randomPickOne(CREATION_METHODS).id;
    const character = buildRandomCharacter(chosen);
    if (!character) {
      showToast('Не удалось собрать случайного персонажа — попробуйте ещё раз', 'error');
      return;
    }
    const theme = state.ui.theme;
    state = createState(character, false);
    state.ui.theme = theme;
    state.ui.activeTab = 'creation';
    mobilePriorityCategory = null;
    saveState();
    closeModal();
    closeMobileNav();
    renderView(false);
    main.querySelector('.view-title')?.focus({ preventScroll: true });
    showToast(`Случайный лист: ${creationMethodLabel(chosen)}`, 'success');
  }

  function loadNewCharacter(useDemo, method = 'priority') {
    const theme = state.ui.theme;
    state = createState(useDemo ? buildDemoCharacter() : createBlankCharacter(), useDemo);
    state.ui.theme = theme;
    state.character.creation.method = useDemo ? 'priority' : (CREATION_METHODS.some(item => item.id === method) ? method : 'priority');
    if (!useDemo && ['pointbuy', 'life'].includes(state.character.creation.method)) {
      state.character.creation.type = 'mundane';
      state.character.magic = 0;
      state.character.resonance = 0;
      state.character.edge = currentMetatype(state.character).edge.min;
    }
    state.ui.activeTab = useDemo ? 'overview' : 'creation';
    mobilePriorityCategory = null;
    saveState();
    closeModal();
    closeMobileNav();
    renderView(false);
    main.querySelector('.view-title')?.focus({ preventScroll: true });
    showToast(useDemo ? 'Загружен пример персонажа' : `Создан новый лист: ${creationMethodLabel(state.character.creation.method)}`, useDemo ? 'info' : 'success');
  }

  // -----------------------------------------------------------------------
  // Event handling
  // -----------------------------------------------------------------------

  function handleClick(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (metaDropdownOpen && !target.closest('.meta-picker')) closeMetatypeMenu();
    if (target.classList.contains('modal-backdrop')) {
      closeModal();
      return;
    }
    const nav = target.closest('[data-nav]');
    if (nav) {
      event.preventDefault();
      navigateTo(nav.dataset.nav);
      if (nav.dataset.jump === 'attributes') {
        window.requestAnimationFrame(() => {
          main.querySelector('[data-attr-row="body"]')?.scrollIntoView({ block: 'start' });
        });
      }
      if (nav.dataset.jump === 'special') {
        window.requestAnimationFrame(() => {
          document.getElementById('specialAttributesPanel')?.scrollIntoView({ block: 'start' });
        });
      }
      if (nav.dataset.jump === 'metatype') {
        window.requestAnimationFrame(() => {
          document.getElementById('pointBuyMetatypePanel')?.scrollIntoView({ block: 'start' });
        });
      }
      return;
    }
    const jump = target.closest('[data-jump]');
    if (jump) {
      event.preventDefault();
      if (jump.dataset.jump === 'priority') document.getElementById('priorityPanel')?.scrollIntoView({ block: 'start' });
      return;
    }
    const actionElement = target.closest('[data-action]');
    if (!actionElement) return;
    const action = actionElement.dataset.action;
    switch (action) {
      case 'open-picker': {
        const kinds = (actionElement.dataset.kinds || '').split(',').map(value => value.trim()).filter(Boolean);
        openPicker(kinds, actionElement.dataset.pickerTitle || 'Выбрать из книг', {
          polarity: actionElement.dataset.polarity || 'all',
          polarityLock: actionElement.dataset.polarityLock === 'true',
        });
        break;
      }
      case 'picker-reset':
        resetPickerFilters();
        break;
      case 'open-inventory':
        openInventoryModal();
        break;
      case 'open-dice':
        openDiceModal();
        break;
      case 'roll-pool':
        openOverviewDiceRoll(actionElement);
        break;
      case 'set-theme': {
        const theme = actionElement.dataset.themeValue === 'light' ? 'light' : 'dark';
        if (state.ui.theme !== theme) {
          state.ui.theme = theme;
          saveState();
          applyTheme();
        }
        break;
      }
      case 'toggle-theme':
        state.ui.theme = state.ui.theme === 'light' ? 'dark' : 'light';
        saveState();
        applyTheme();
        break;
      case 'select-life-module': {
        const stage = actionElement.dataset.lifeStage;
        const option = lifeOptionById(actionElement.dataset.lifeOption);
        if (!option || !stage || option.stage !== stage) break;
        const life = getCreation().life;
        const stageDef = (LIFE_DATA.stages || []).find(item => item.id === stage);
        if (!stageDef) break;
        if (stageDef.multiple) {
          const key = stageDef.stateKey || `${stageDef.id}s`;
          if (!Array.isArray(life[key])) life[key] = [];
          if (life[key].includes(option.id)) life[key] = life[key].filter(id => id !== option.id);
          else {
            life[key] = [...life[key], option.id];
            ensureLifeChoices(life, option);
          }
        } else {
          life[stage] = option.id;
          ensureLifeChoices(life, option);
        }
        applyLifeModulesToSheet();
        saveState();
        renderView(true);
        break;
      }
      case 'clear-life-module': {
        const stage = actionElement.dataset.lifeStage;
        const life = getCreation().life;
        const stageDef = (LIFE_DATA.stages || []).find(item => item.id === stage);
        if (!stage || !stageDef) break;
        if (stageDef.multiple) {
          const key = stageDef.stateKey || `${stageDef.id}s`;
          const optionId = actionElement.dataset.lifeOption;
          if (!Array.isArray(life[key]) || !life[key].length) break;
          life[key] = optionId ? life[key].filter(id => id !== optionId) : [];
        } else {
          if (!life[stage]) break;
          life[stage] = null;
        }
        applyLifeModulesToSheet();
        saveState();
        renderView(true);
        break;
      }
      case 'roll-dice':
        rollDiceFresh();
        break;
      case 'reroll-failed':
        rerollDiceFailed();
        break;
      case 'reroll-all':
        rollDiceFresh();
        break;
      case 'add-inventory-item': {
        const rating = actionElement.closest('.street-gear-result-add')?.querySelector('[data-gear-rating]')?.value;
        addInventoryItemFromCatalog(actionElement.dataset.id, rating);
        break;
      }
      case 'add-custom-inventory-item':
        addCustomInventoryItem();
        break;
      case 'add-karma-log':
        addKarmaLogEntry();
        break;
      case 'remove-karma-log':
        removeKarmaLogEntry(actionElement.dataset.uid);
        break;
      case 'set-gear-tab':
        setGearTab(actionElement.dataset.tab);
        break;
      case 'toggle-street-catalog':
        toggleStreetCatalog();
        break;
      case 'toggle-matrix-catalog':
        toggleMatrixCatalog();
        break;
      case 'add-knowledge':
        addKnowledgeEntry();
        break;
      case 'toggle-wireless':
        toggleWireless(actionElement);
        break;
      case 'add-armor-mod':
        addArmorModFromControl(actionElement);
        break;
      case 'remove-armor-mod':
        removeArmorMod(actionElement.dataset.uid, actionElement.dataset.modUid);
        break;
      case 'add-cyberdeck':
        addCyberdeckFromCatalog(actionElement.dataset.id);
        break;
      case 'toggle-lifestyle-upgrade':
        toggleLifestyleUpgrade(actionElement.dataset.id);
        break;
      case 'remove-inventory-item':
        state.character.inventory = (state.character.inventory || []).filter(item => item.uid !== actionElement.dataset.uid);
        saveState();
        if (inventoryModalState) renderInventoryModal();
        else if (['gear', 'matrix'].includes(state.ui.activeTab)) refreshGearInventoryPanels();
        else renderView(false);
        break;
      case 'confirm-add-quality':
      case 'confirm-add-augment':
        confirmAddPending();
        break;
      case 'close-modal':
        closeModal();
        break;
      case 'open-import':
        document.getElementById('importFile')?.click();
        break;
      case 'export':
        exportCharacter();
        break;
      case 'print':
        if (window.SR5Android && typeof window.SR5Android.printPage === 'function') {
          window.SR5Android.printPage();
        } else {
          window.print();
        }
        break;
      case 'toggle-metatype-menu':
        toggleMetatypeMenu();
        break;
      case 'choose-metatype':
        chooseMetatypeFromMenu(actionElement.dataset.metatypeId);
        break;
      case 'set-priority':
        handleSetPriority(actionElement.dataset.category, actionElement.dataset.level);
        break;
      case 'select-priority-category':
        if (PRIORITY_CATEGORY_KEYS.includes(actionElement.dataset.category)) {
          mobilePriorityCategory = actionElement.dataset.category;
          renderView(true);
        }
        break;
      case 'set-creation-type':
        handleSetCreationType(actionElement.dataset.type);
        break;
      case 'reset-creation-plan':
        resetCreationPlan();
        break;
      case 'new-character':
        openNewCharacterModal();
        break;
      case 'new-blank':
        loadNewCharacter(false, selectedNewCharacterMethod());
        break;
      case 'new-random':
        loadRandomCharacter(selectedNewCharacterMethod());
        break;
      case 'new-example':
        loadCreationExample(selectedNewCharacterMethod());
        break;
      case 'new-demo':
        loadNewCharacter(true);
        break;
      case 'demo-dismiss':
        state.isDemo = false;
        state.exampleId = null;
        saveState();
        renderView(true);
        showToast('Пример стал вашим листом — меняйте что угодно', 'info');
        break;
      case 'picker-add':
        addCatalogFromButton(actionElement.dataset.id);
        break;
      case 'edit-weapon':
        openWeaponModal(actionElement.dataset.uid);
        break;
      case 'add-weapon-mod':
        if (weaponModalState) addWeaponModFromCatalog(weaponModalState.uid, actionElement.dataset.id);
        break;
      case 'remove-weapon-mod':
        if (weaponModalState) removeWeaponMod(weaponModalState.uid, actionElement.dataset.modUid);
        break;
      case 'add-custom-weapon-mod':
        addCustomWeaponMod();
        break;
      case 'remove-row':
        removeEntryByUid(actionElement.dataset.arr, actionElement.dataset.uid);
        break;
      case 'toggle-armor': {
        const armor = state.character.armor.find(entry => entry.uid === actionElement.dataset.uid);
        if (armor) {
          armor.equipped = !armor.equipped;
          saveState();
          renderView(true);
        }
        break;
      }
      case 'track': {
        const trackName = actionElement.dataset.track;
        const boxIndex = int(actionElement.dataset.index, 0);
        const derived = getDerived();
        if (trackName === 'edge') {
          state.character.edgeUsed = int(state.character.edgeUsed, 0) === boxIndex + 1 ? boxIndex : clamp(boxIndex + 1, 0, derived.edgeMax);
          saveState();
          renderView(true);
          break;
        }
        const maximum = trackName === 'physical' ? derived.physicalMax : trackName === 'stun' ? derived.stunMax : derived.overflowMax;
        if (!['physical', 'stun', 'overflow'].includes(trackName)) break;
        const current = int(state.character.conditions[trackName], 0);
        state.character.conditions[trackName] = current === boxIndex + 1 ? boxIndex : clamp(boxIndex + 1, 0, maximum);
        saveState();
        renderView(true);
        break;
      }
      case 'reset-damage':
        state.character.conditions = { physical: 0, stun: 0, overflow: 0 };
        saveState();
        renderView(true);
        showToast('Счётчики состояния сброшены', 'info');
        break;
      case 'reset-edge':
        state.character.edgeUsed = 0;
        saveState();
        renderView(true);
        showToast('Грань восстановлена', 'info');
        break;
      case 'add-contact': {
        const contact = { uid: uid('contact'), name: '', role: '', connection: 1, loyalty: 1 };
        state.character.contacts.push(contact);
        saveState();
        renderView(true);
        window.requestAnimationFrame(() => {
          const input = main.querySelector(`[data-arr="contacts"][data-uid="${contact.uid}"][data-key="name"]`);
          if (input) {
            input.scrollIntoView({ block: 'center', behavior: 'smooth' });
            input.focus({ preventScroll: true });
          }
        });
        break;
      }
      case 'remove-contact':
        removeEntryByUid('contacts', actionElement.dataset.uid);
        break;
      case 'library-tab': {
        const tabId = actionElement.dataset.tab;
        if (!LIB_TABS.some(tab => tab.id === tabId)) break;
        state.ui.library.tab = tabId;
        state.ui.library.book = 'all';
        state.ui.library.group = 'all';
        state.ui.library.query = '';
        state.ui.library.visible = 24;
        saveState();
        renderView(true);
        break;
      }
      case 'library-more':
        state.ui.library.visible = int(state.ui.library.visible, 24) + 24;
        saveState();
        renderView(true);
        break;
      default:
        break;
    }
  }

  function handleInput(event) {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) && !(target instanceof HTMLTextAreaElement) && !(target instanceof HTMLSelectElement)) return;

    if (target.id === 'pickerSearch') {
      if (pickerState) {
        pickerState.query = target.value;
        refreshPickerResults();
      }
      return;
    }
    if (target.id === 'weaponModSearch' && weaponModalState) {
      weaponModalState.query = target.value;
      refreshWeaponModResults();
      return;
    }
    if (target.id === 'inventorySearch' && inventoryModalState) {
      inventoryModalState.query = target.value;
      refreshInventoryResults();
      return;
    }
    if (target.id === 'streetSearch') {
      state.ui.streetQuery = target.value;
      const host = document.getElementById('streetResults');
      if (host) host.innerHTML = streetGearResultsHtml();
      saveState();
      return;
    }
    if (target.id === 'matrixSearch') {
      state.ui.matrixQuery = target.value;
      const host = document.getElementById('matrixResults');
      if (host) host.innerHTML = matrixGearResultsHtml();
      saveState();
      return;
    }
    if (target.id === 'librarySearch') {
      state.ui.library.query = target.value;
      state.ui.library.visible = 24;
      refreshLibraryResults();
      saveState();
      return;
    }
    if (target.id === 'skillFilter') {
      state.ui.skillFilter = target.value;
      const host = document.getElementById('skillsBody');
      if (host) host.innerHTML = skillsTableHtml();
      saveState();
      return;
    }
    if (target.id === 'lifestyleSearch') {
      state.ui.lifestyleQuery = target.value;
      const host = document.getElementById('lifestyleUpgradeCards');
      if (host) host.innerHTML = lifestyleUpgradeCardsHtml();
      saveState();
      return;
    }
    if (target.matches('[data-bind]') && target.tagName !== 'SELECT' && !target.matches('[data-num-bind]')) {
      const key = target.dataset.bind;
      state.character[key] = target.value;
      saveState();
      updateSideIdentity();
      return;
    }
    if (target.matches('[data-arr][data-key]') && target.tagName !== 'SELECT' && target.type !== 'number') {
      updateArrayText(target);
    }
  }

  function handleChange(event) {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) && !(target instanceof HTMLSelectElement)) return;

    if (target.matches('[data-life-pool-item], [data-life-pool-points], [data-life-pool-skill]')) {
      const option = lifeOptionById(target.dataset.lifeOption);
      const choice = option?.choices?.find(item => item.id === target.dataset.lifeChoiceId);
      if (!option || !choice) return;
      const life = getCreation().life;
      ensureLifeChoices(life, option);
      const bucket = life.choices[option.id];
      if (!bucket[choice.id] || typeof bucket[choice.id] !== 'object' || Array.isArray(bucket[choice.id])) bucket[choice.id] = {};
      const pool = bucket[choice.id];
      if (target.matches('[data-life-pool-item]')) {
        const item = target.dataset.lifePoolItem;
        const amount = clamp(int(target.value, 0), 0, num(choice.max, 99));
        if (amount > 0) pool[item] = amount; else delete pool[item];
      } else if (target.matches('[data-life-pool-points]')) {
        const name = target.dataset.lifePoolName;
        const amount = clamp(int(target.value, 0), 0, num(choice.max, 99));
        if (name && amount > 0) pool[name] = amount; else if (name) delete pool[name];
      } else {
        const isNew = target.dataset.lifePoolNew === '1';
        const oldName = target.dataset.lifePoolName || '';
        const newName = String(target.value || '').trim();
        const row = target.closest('.life-pool-row');
        const pointsInput = row?.querySelector(isNew ? '[data-life-pool-points-new]' : '[data-life-pool-points]');
        if (isNew) {
          if (newName && !Object.prototype.hasOwnProperty.call(pool, newName)) {
            pool[newName] = clamp(int(pointsInput?.value, 1), 1, num(choice.max, 99));
          }
        } else if (oldName && newName !== oldName) {
          const amount = pool[oldName] || 1;
          delete pool[oldName];
          if (newName) pool[newName] = clamp(amount, 1, num(choice.max, 99));
        } else if (!newName) {
          delete pool[oldName];
        }
      }
      applyLifeModulesToSheet();
      saveState();
      renderView(true);
      return;
    }

    if (target.matches('[data-life-choice]')) {
      const optionId = target.dataset.lifeOption;
      const choiceId = target.dataset.lifeChoiceId;
      const option = lifeOptionById(optionId);
      if (option && choiceId) {
        const life = getCreation().life;
        ensureLifeChoices(life, option);
        life.choices[option.id][choiceId] = target.value;
        applyLifeModulesToSheet();
        saveState();
        renderView(true);
      }
      return;
    }

    if (pickerState && ['pickerKind', 'pickerBook', 'pickerGroup', 'pickerAttribute', 'pickerPolarity'].includes(target.id)) {
      const keys = { pickerKind: 'kind', pickerBook: 'book', pickerGroup: 'group', pickerAttribute: 'attribute', pickerPolarity: 'polarity' };
      pickerState[keys[target.id]] = target.value;
      renderPickerModal(`#${target.id}`);
      return;
    }
    if (target.id === 'addAugmentRating' && pendingAddState && pendingAddState.kind === 'augment') {
      pendingAddState.rating = int(target.value, 1);
      const host = document.getElementById('addAugmentPreview');
      if (host) host.innerHTML = augmentPreviewHtml(pendingAddState.item, pendingAddState.rating);
      return;
    }
    if (target.id === 'weaponModGroup' && weaponModalState) {
      weaponModalState.group = target.value;
      refreshWeaponModResults();
      return;
    }
    if (target.id === 'inventoryGroup' && inventoryModalState) {
      inventoryModalState.group = target.value;
      refreshInventoryResults();
      return;
    }
    if (target.id === 'streetGroup') {
      state.ui.streetGroup = target.value;
      const host = document.getElementById('streetResults');
      if (host) host.innerHTML = streetGearResultsHtml();
      saveState();
      return;
    }
    if (target.id === 'matrixGroup') {
      state.ui.matrixGroup = target.value;
      const host = document.getElementById('matrixResults');
      if (host) host.innerHTML = matrixGearResultsHtml();
      saveState();
      return;
    }
    if (target.id === 'lifestyleType') {
      state.ui.lifestyleType = target.value;
      const host = document.getElementById('lifestyleUpgradeCards');
      if (host) host.innerHTML = lifestyleUpgradeCardsHtml();
      saveState();
      return;
    }
    if (target.matches('[data-inventory-field]')) {
      const entry = (state.character.inventory || []).find(item => item.uid === target.dataset.uid);
      if (entry) {
        const field = target.dataset.inventoryField;
        if (field === 'qty') entry.qty = Math.max(1, int(target.value, 1));
        else if (field === 'cost') {
          entry.cost = Math.max(0, num(target.value, 0));
          entry.costKnown = true;
        } else if (field === 'note') entry.note = target.value;
        saveState();
        if (inventoryModalState) updateInventorySummary();
        else if (['gear', 'matrix'].includes(state.ui.activeTab)) refreshGearInventoryPanels();
        else renderView(false);
      }
      return;
    }
    if (target.matches('[data-inventory-rating]')) {
      const entry = (state.character.inventory || []).find(item => item.uid === target.dataset.inventoryRating);
      if (entry && entry.isRated) {
        entry.rating = clamp(int(target.value, 1), 1, num(entry.ratingMax, 6));
        entry.cost = num(entry.costPerRating, 0) * entry.rating;
        if (/^Цена за рейтинг \d+:/.test(entry.note || '')) entry.note = `Цена за рейтинг ${entry.rating}: ${fmtMoney(entry.cost)}`;
        saveState();
        if (['gear', 'matrix'].includes(state.ui.activeTab)) refreshGearInventoryPanels();
        else renderView(false);
      }
      return;
    }
    if (weaponModalState && target.matches('[data-weapon-stat]')) {
      const weapon = weaponModalEntry();
      const stat = weapon?.stats?.[int(target.dataset.weaponStat, 0)];
      if (stat) {
        stat.value = target.value;
        saveState();
      }
      return;
    }
    if (weaponModalState && target.matches('[data-weapon-field]')) {
      const weapon = weaponModalEntry();
      if (weapon) {
        weapon.avail = target.value;
        const availabilityStat = (weapon.stats || []).find(stat => stat.label === 'Доступность');
        if (availabilityStat) availabilityStat.value = target.value;
        saveState();
      }
      return;
    }
    if (weaponModalState && target.matches('[data-weapon-mod-cost]')) {
      const weapon = weaponModalEntry();
      const mod = weapon?.mods?.find(item => item.uid === target.dataset.weaponModCost);
      if (weapon && mod) {
        mod.cost = Math.max(0, num(target.value, 0));
        mod.costLabel = fmtMoney(mod.cost);
        saveState();
        const footer = modalRoot().querySelector('.modal-footer .save-note');
        if (footer) footer.textContent = `Текущая цена за ед.: ${fmtMoney(weaponEffectiveUnitCost(weapon))}`;
      }
      return;
    }
    if (weaponModalState && target.matches('[data-weapon-mod-note]')) {
      const weapon = weaponModalEntry();
      const mod = weapon?.mods?.find(item => item.uid === target.dataset.weaponModNote);
      if (mod) {
        mod.note = target.value;
        saveState();
      }
      return;
    }
    if (target.id === 'libraryBook') {
      state.ui.library.book = target.value;
      state.ui.library.group = 'all';
      state.ui.library.visible = 24;
      saveState();
      renderView(true);
      return;
    }
    if (target.id === 'libraryGroup') {
      state.ui.library.group = target.value;
      state.ui.library.visible = 24;
      saveState();
      renderView(true);
      return;
    }
    if (target.matches('select[data-bind]')) {
      const key = target.dataset.bind;
      if (key === 'metatype') applyMetatypeChange(target.value);
      else state.character[key] = target.value;
      saveState();
      renderView(true);
      return;
    }
    if (target.matches('[data-num-bind]')) {
      const path = target.dataset.numBind;
      let value = num(target.value, 0);
      if (path === 'creation.karmaToNuyen') {
        value = clamp(Math.round(value), 0, 10);
      } else if (path === 'karmaBase') {
        value = Math.max(0, Math.round(value));
      } else if (path === 'edge' || path === 'magic' || path === 'resonance') {
        value = Math.max(0, Math.round(value));
      } else if (path.startsWith('attributes.')) {
        value = Math.max(0, Math.round(value));
      } else if (path.startsWith('attrBonus.') || path.startsWith('adjustments.')) {
        value = Math.round(value);
      }
      target.value = String(value);
      setByPath(state.character, path, value);
      if (path === 'karmaBase') syncKarmaBalance();
      saveState();
      if (state.ui.activeTab === 'character' && !path.startsWith('creation.') && path !== 'karmaBase') refreshCharacterDerived();
      else renderView(true);
      return;
    }
    if (target.matches('select[data-arr]')) {
      const entry = findArrayEntry(target);
      if (entry) {
        if (target.dataset.key === 'rating') updateArrayNumber(target);
        else entry[target.dataset.key] = target.value;
        saveState();
        renderView(true);
      }
      return;
    }
    if (target.matches('input[data-arr][data-key]')) {
      if (target.type === 'number') {
        updateArrayNumber(target);
        saveState();
        renderView(true);
      } else if (target.dataset.key === 'spec') {
        saveState();
        renderView(true);
      }
    }
  }

  function handleImportFile(event) {
    const input = event.target;
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      importCharacterText(String(reader.result || ''));
      input.value = '';
    };
    reader.onerror = () => {
      showToast('Не удалось открыть файл', 'error');
      input.value = '';
    };
    reader.readAsText(file, 'utf-8');
  }

  function init() {
    document.addEventListener('click', handleClick);
    document.addEventListener('input', handleInput);
    document.addEventListener('change', handleChange);
    document.addEventListener('mouseover', handleMetatypeHover);
    document.addEventListener('focusin', handleMetatypeHover);
    document.getElementById('menuToggle')?.addEventListener('click', toggleMobileNav);
    document.getElementById('sidebarScrim')?.addEventListener('click', closeMobileNav);
    window.addEventListener('resize', syncSidebarControls);
    document.getElementById('importFile')?.addEventListener('change', handleImportFile);
    document.addEventListener('keydown', event => {
      if (event.key === 'Tab' && modalIsOpen()) { trapModalFocus(event); return; }
      if (event.key !== 'Escape') return;
      if (modalIsOpen()) closeModal();
      else if (metaDropdownOpen) closeMetatypeMenu();
      else closeMobileNav();
    });
    applyTheme(state.ui.theme);
    renderView(false);
    if (recoveredStorageRaw) {
      try { window.localStorage.setItem(`${STORAGE_KEY}:recovery:${Date.now()}`, recoveredStorageRaw); } catch { /* нет места — не блокируем запуск */ }
      showToast('Сохранённый лист повреждён и не загружен — открыт пример. Исходник сохранён в резервной копии.', 'error');
    } else {
      saveState();
    }
  }

  init();
})();
