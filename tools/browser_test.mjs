// End-to-end smoke test for the local app. It launches headless Chrome through
// the DevTools protocol, interacts with the real DOM, and captures screenshots.

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const WORKSPACE = path.resolve(ROOT, '..');
const SCREENS = path.join(ROOT, 'docs', 'screenshots');
const TOOL_SHOTS = path.join(__dirname, '_browser');
const DOWNLOADS = path.join(TOOL_SHOTS, 'downloads');
fs.mkdirSync(SCREENS, { recursive: true });
fs.mkdirSync(DOWNLOADS, { recursive: true });
for (const entry of fs.readdirSync(TOOL_SHOTS)) {
  if (entry.endsWith('.png')) fs.rmSync(path.join(TOOL_SHOTS, entry), { force: true });
}
for (const entry of fs.readdirSync(DOWNLOADS)) fs.rmSync(path.join(DOWNLOADS, entry), { force: true });

const PORT = 9337;
const DEBUG_URL = `http://127.0.0.1:${PORT}`;
const PROFILE = path.join(TOOL_SHOTS, 'chrome-profile');
fs.rmSync(PROFILE, { recursive: true, force: true });
fs.mkdirSync(PROFILE, { recursive: true });
const APP_URL = pathToFileURL(path.join(ROOT, 'index.html')).href;

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const chrome = spawn(chromePath, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-crashpad',
  '--disable-breakpad', '--disable-crash-reporter', '--no-first-run',
  '--no-default-browser-check', '--disable-background-networking', '--disable-extensions',
  `--remote-debugging-port=${PORT}`, '--remote-allow-origins=*',
  `--user-data-dir=${PROFILE}`, '--window-size=1440,1100', 'about:blank',
], { stdio: 'ignore', windowsHide: true });

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const checks = [];
let failed = 0;
function check(name, condition, detail = '') {
  const ok = Boolean(condition);
  if (!ok) failed += 1;
  checks.push({ name, ok, detail: ok ? '' : detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

async function waitForDebugEndpoint() {
  let lastError;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(`${DEBUG_URL}/json/version`);
      if (response.ok) return await response.json();
    } catch (error) {
      lastError = error;
    }
    await sleep(150);
  }
  throw new Error(`DevTools endpoint did not start: ${lastError}`);
}

let socket;
let messageId = 0;
const pending = new Map();
const runtimeErrors = [];
const consoleMessages = [];

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++messageId;
    pending.set(id, { resolve, reject, method });
    socket.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const response = await send('Runtime.evaluate', {
    expression, returnByValue: true, awaitPromise: true, userGesture: true,
  });
  if (response.exceptionDetails) {
    const description = response.exceptionDetails.exception?.description
      || response.exceptionDetails.text || 'Runtime evaluation failed';
    throw new Error(`${description}\nExpression: ${expression.slice(0, 300)}`);
  }
  return response.result?.value;
}

async function waitFor(expression, description, timeout = 9000) {
  const started = Date.now();
  let lastError;
  while (Date.now() - started < timeout) {
    try {
      if (await evaluate(expression)) return true;
    } catch (error) {
      lastError = error;
    }
    await sleep(80);
  }
  throw new Error(`Timeout waiting for ${description}: ${lastError?.message || ''}`);
}

async function click(selector) {
  const result = await evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return 'missing';
    el.click();
    return 'clicked';
  })()`);
  if (result !== 'clicked') throw new Error(`Click failed, selector not found: ${selector}`);
  await sleep(70);
}

async function setValue(selector, value, eventName = 'input') {
  const result = await evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return 'missing';
    el.focus();
    el.value = ${JSON.stringify(value)};
    el.dispatchEvent(new Event(${JSON.stringify(eventName)}, { bubbles: true }));
    return 'ok';
  })()`);
  if (result !== 'ok') throw new Error(`Could not set value: ${selector}`);
  await sleep(70);
}

async function text(selector) {
  return evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    return el ? el.textContent.replace(/\\s+/g, ' ').trim() : null;
  })()`);
}

async function count(selector) {
  return evaluate(`document.querySelectorAll(${JSON.stringify(selector)}).length`);
}

async function screenshot(name) {
  await sleep(350);
  const shot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
  const filename = path.join(SCREENS, name);
  fs.writeFileSync(filename, Buffer.from(shot.data, 'base64'));
  console.log(`SHOT  ${filename}`);
}

async function stored() {
  return evaluate(`JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1'))`);
}

async function reloadToDemo() {
  await evaluate(`localStorage.removeItem('shadowrun5-shadow-sheet-v1')`);
  await send('Page.reload');
  await waitFor("document.readyState === 'complete' && !!document.querySelector('.hero h1')", 'demo overview reload');
  await sleep(120);
}

async function testFlow() {
  await send('Page.enable');
  await send('Runtime.enable');
  await send('DOM.enable');
  await send('Log.enable');

  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false,
  });
  await send('Page.navigate', { url: APP_URL });
  await waitFor("document.readyState === 'complete' && !!document.querySelector('.hero h1')", 'initial render');

  const initial = await evaluate(`({
    name: document.querySelector('.hero h1')?.textContent.trim(),
    nav: document.querySelectorAll('#mainNav .nav-item').length,
    version: document.querySelector('.sidebar-version')?.textContent.replace(/\\s+/g, ' ').trim() || '',
    data: {
      weapons: SR_DATA.weapons.length, armor: SR_DATA.armor.length,
      augments: SR_DATA.augments.length, vehicles: SR_DATA.vehicles.length,
      spells: SR_DATA.spells.length, powers: SR_DATA.powers.length,
      qualities: SR_DATA.qualities.length, skills: SR_DATA.skills.length,
      metatypes: SR_DATA.metatypes.length,
    },
  })`);
  check('Демо-лист загружается', initial.name === 'Алуна Варела', JSON.stringify(initial));
  check('В подвале боковой панели показана актуальная версия приложения 1.35, а не старая 1.0', initial.version === 'SR5 · локальная версия 1.35', JSON.stringify({ version: initial.version }));
  check('Все 19 разделов навигации на месте', initial.nav === 19, `получено ${initial.nav}`);
  check('В хабе «Игра» первыми идут «Стол», «Журнал» и «Создание»', (await evaluate("[...document.querySelectorAll('#mainNav .nav-item > span:not(.nav-count)')].slice(0, 3).map(item => item.textContent.trim()).join('|')")) === 'Стол|Журнал|Создание');
  check('Каталог содержит семь книг', initial.data.weapons === 194 && initial.data.augments === 481 && initial.data.vehicles === 131 && initial.data.spells >= 190 && initial.data.powers >= 60, JSON.stringify(initial.data));
  check('Все метатипы, метаварианты, метаразумные и оборотни загружены', initial.data.metatypes === 36, `получено ${initial.data.metatypes}`);
  const navLabels = await evaluate("[...document.querySelectorAll('#mainNav .nav-item > span:not(.nav-count)')].map(item => item.textContent.trim())");
  check('Добавлены вкладки «Знания», «Кибердека», «Действия», «Правила» и «Ширма ведущего»', navLabels.includes('Знания') && navLabels.includes('Кибердека') && navLabels.includes('Действия') && navLabels.includes('Правила') && navLabels.includes('Ширма ведущего'), JSON.stringify(navLabels));
  const navHubs = await evaluate(`(() => { const groups = []; let current = null; for (const node of document.querySelectorAll('#mainNav > *')) { if (node.classList.contains('nav-label')) { current = { label: node.textContent.trim(), items: [] }; groups.push(current); } else if (node.classList.contains('nav-item') && current) current.items.push(node.dataset.nav || ''); } return groups; })()`);
  check('Навигация собрана в четыре хаба: «Игра», «Лист», «Имущество», «Справочник»; новые справочники стоят между каталогом и ширмой', JSON.stringify(navHubs) === JSON.stringify([{ label: 'Игра', items: ['overview', 'journal', 'creation'] }, { label: 'Лист', items: ['character', 'skills', 'knowledge', 'qualities', 'magic', 'contacts', 'notes', 'lifestyle'] }, { label: 'Имущество', items: ['gear', 'matrix', 'augments', 'vehicles'] }, { label: 'Справочник', items: ['library', 'actions', 'rules', 'gmscreen'] }]), JSON.stringify(navHubs));
  const themeDefault = await evaluate(`(() => {
    const toggle = document.getElementById('themeToggle');
    const options = [...document.querySelectorAll('.theme-option')];
    return { theme: document.documentElement.dataset.theme, hasTopToggle: Boolean(toggle), options: options.length, darkPressed: options.find(button => button.dataset.themeValue === 'dark')?.getAttribute('aria-pressed'), lightPressed: options.find(button => button.dataset.themeValue === 'light')?.getAttribute('aria-pressed'), toggleLabel: toggle?.getAttribute('aria-label') || '', skipLink: Boolean(document.querySelector('.skip-link')) };
  })()`);
  check('Есть две темы, переключатель в шапке и меню, плюс ссылка к содержимому', themeDefault.theme === 'dark' && themeDefault.hasTopToggle && themeDefault.options === 2 && themeDefault.darkPressed === 'true' && themeDefault.lightPressed === 'false' && themeDefault.toggleLabel.includes('светлую') && themeDefault.skipLink, JSON.stringify(themeDefault));
  await evaluate("document.querySelector('.theme-option[data-theme-value=\"light\"]').click()");
  await sleep(100);
  const lightTheme = await evaluate(`(() => {
    const body = getComputedStyle(document.body);
    const saved = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1'));
    return { theme: document.documentElement.dataset.theme, stored: saved.ui.theme, bodyBg: body.backgroundColor, bodyColor: body.color, pressedLight: document.querySelector('.theme-option[data-theme-value="light"]')?.getAttribute('aria-pressed'), pressedDark: document.querySelector('.theme-option[data-theme-value="dark"]')?.getAttribute('aria-pressed'), toggleLabel: document.getElementById('themeToggle')?.getAttribute('aria-label') || '', meta: document.querySelector('meta[name="theme-color"]')?.getAttribute('content') || '' };
  })()`);
  check('Светлая тема включается, сохраняется в состоянии и меняет цвета страницы', lightTheme.theme === 'light' && lightTheme.stored === 'light' && lightTheme.bodyBg === 'rgb(242, 236, 223)' && lightTheme.bodyColor === 'rgb(32, 37, 30)' && lightTheme.pressedLight === 'true' && lightTheme.pressedDark === 'false' && lightTheme.toggleLabel.includes('тёмную') && lightTheme.meta === '#f2ecdf', JSON.stringify(lightTheme));
  await send('Page.reload');
  await waitFor("document.readyState === 'complete' && !!document.querySelector('.hero h1')", 'light theme reload');
  await sleep(120);
  const lightAfterReload = await evaluate("({ theme: document.documentElement.dataset.theme, stored: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).ui.theme, bg: getComputedStyle(document.body).backgroundColor })");
  check('Выбранная светлая тема сохраняется после перезагрузки', lightAfterReload.theme === 'light' && lightAfterReload.stored === 'light' && lightAfterReload.bg === 'rgb(242, 236, 223)', JSON.stringify(lightAfterReload));
  await evaluate("document.getElementById('themeToggle').click()");
  await sleep(100);
  const darkBack = await evaluate("({ theme: document.documentElement.dataset.theme, stored: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).ui.theme, bg: getComputedStyle(document.body).backgroundColor, label: document.getElementById('themeToggle').getAttribute('aria-label') })");
  check('Кнопка в шапке возвращает тёмную тему', darkBack.theme === 'dark' && darkBack.stored === 'dark' && darkBack.bg === 'rgb(11, 16, 20)' && darkBack.label.includes('светлую'), JSON.stringify(darkBack));

  // --- Game HUD: condition tracks and Edge stay visible and clickable ---
  const hudInitial = await evaluate(`(() => {
    const hud = document.getElementById('gameHud');
    const read = track => hud?.querySelector('[data-hud-meter="' + track + '"] strong')?.textContent.replace(/\\s+/g, ' ').trim() || '';
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const mainEl = document.getElementById('mainContent');
    const previousBehavior = mainEl.style.scrollBehavior;
    mainEl.style.scrollBehavior = 'auto';
    const previousScroll = mainEl.scrollTop;
    mainEl.scrollTop = Math.min(500, mainEl.scrollHeight - mainEl.clientHeight);
    const stickyTop = Math.round(hud?.getBoundingClientRect().top || 0);
    const mainTop = Math.round(mainEl.getBoundingClientRect().top);
    mainEl.scrollTop = previousScroll;
    mainEl.style.scrollBehavior = previousBehavior;
    return {
      present: Boolean(hud), position: hud ? getComputedStyle(hud).position : '', stickyTop, mainTop,
      caption: hud?.querySelector('.game-hud-caption')?.textContent.trim() || '',
      meters: ['physical', 'stun', 'overflow', 'edge'].map(read), buttons: hud?.querySelectorAll('.hud-step').length || 0,
      conditions: c.conditions, edgeUsed: c.edgeUsed, completed: c.creation.completed,
    };
  })()`);
  check('В игровом режиме поверх всех экранов закреплён HUD с уроном, оглушением, переполнением и Гранью', hudInitial.present && hudInitial.completed === true && hudInitial.position === 'sticky' && Math.abs(hudInitial.stickyTop - hudInitial.mainTop) <= 1 && hudInitial.caption === 'Состояние' && hudInitial.buttons === 8 && hudInitial.meters[0].startsWith(`${hudInitial.conditions.physical} / `) && hudInitial.meters[1].startsWith(`${hudInitial.conditions.stun} / `) && hudInitial.meters[2].startsWith(`${hudInitial.conditions.overflow} / `) && hudInitial.meters[3].startsWith('3 / 3'), JSON.stringify(hudInitial));
  await click('[data-action="hud-step"][data-hud-track="physical"][data-hud-delta="1"]');
  const hudDamageAdded = await evaluate(`(() => { const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character; return { physical: c.conditions.physical, hud: document.querySelector('[data-hud-meter="physical"] strong')?.textContent.replace(/\\s+/g, ' ').trim() || '', overview: [...document.querySelectorAll('.condition-block')].find(block => block.querySelector('.condition-name')?.textContent.trim() === 'Физический урон')?.querySelector('.condition-value')?.textContent.trim() || '' }; })()`);
  check('Кнопка «+» в HUD сразу добавляет клетку урона и синхронизирует большой счётчик на обзоре', hudDamageAdded.physical === hudInitial.conditions.physical + 1 && hudDamageAdded.hud.startsWith(`${hudDamageAdded.physical} / `) && hudDamageAdded.overview.startsWith(`${hudDamageAdded.physical} /`), JSON.stringify({ before: hudInitial.conditions.physical, after: hudDamageAdded }));
  await click('[data-action="hud-step"][data-hud-track="physical"][data-hud-delta="-1"]');
  await click('[data-action="hud-step"][data-hud-track="edge"][data-hud-delta="-1"]');
  const hudEdgeSpent = await evaluate(`(() => { const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character; return { edgeUsed: c.edgeUsed, hud: document.querySelector('[data-hud-meter="edge"] strong')?.textContent.replace(/\\s+/g, ' ').trim() || '' }; })()`);
  check('Кнопка «−» в HUD тратит Грань и показывает оставшиеся клетки', hudEdgeSpent.edgeUsed === hudInitial.edgeUsed + 1 && hudEdgeSpent.hud.startsWith(`${3 - hudEdgeSpent.edgeUsed} / 3`), JSON.stringify({ before: hudInitial.edgeUsed, after: hudEdgeSpent }));
  await click('[data-action="hud-step"][data-hud-track="edge"][data-hud-delta="1"]');
  const hudRestored = await evaluate("(() => { const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character; return { physical: c.conditions.physical, edgeUsed: c.edgeUsed }; })()");
  check('Кнопка «+» в HUD возвращает потраченную Грань, а состояние демо-листа восстановлено', hudRestored.physical === hudInitial.conditions.physical && hudRestored.edgeUsed === hudInitial.edgeUsed, JSON.stringify({ hudInitial: { physical: hudInitial.conditions.physical, edgeUsed: hudInitial.edgeUsed }, hudRestored }));

  // --- GM screen: official Shadowrun 5 reference tables as a separate tab ---
  await click('#mainNav [data-nav="gmscreen"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Ширма ведущего'", 'GM screen view');
  await sleep(100);
  const activeNavVisibility = await evaluate(`(() => { const active = document.querySelector('#mainNav .nav-item.is-active'); const sidebar = document.getElementById('sidebar'); if (!active || !sidebar) return null; const ar = active.getBoundingClientRect(); const sr = sidebar.getBoundingClientRect(); return { label: active.textContent.replace(/\\s+/g, ' ').trim(), activeTop: Math.round(ar.top), activeBottom: Math.round(ar.bottom), sidebarTop: Math.round(sr.top), sidebarBottom: Math.round(sr.bottom), sidebarScrollTop: Math.round(sidebar.scrollTop) }; })()`);
  check('После перехода к нижнему разделу активный пункт меню автоматически прокручивается в видимую область', activeNavVisibility && activeNavVisibility.label.startsWith('Ширма ведущего') && activeNavVisibility.activeTop >= activeNavVisibility.sidebarTop - 1 && activeNavVisibility.activeBottom <= activeNavVisibility.sidebarBottom + 1, JSON.stringify(activeNavVisibility));
  const gmInitial = await evaluate(`(() => {
    const cards = [...document.querySelectorAll('#gmScreenResults .gm-card')];
    const tabs = [...document.querySelectorAll('.gm-category-tab')];
    const cheat = [...document.querySelectorAll('.gm-cheat-item')];
    const bodyText = document.getElementById('gmScreenResults')?.textContent || '';
    const sourceOf = id => document.querySelector('#gmScreenResults [data-gm-card="' + id + '"] .gm-card-source')?.textContent.trim() || '';
    const rangeText = document.querySelector('#gmScreenResults [data-gm-card="ranges"]')?.textContent.replace(/\\s+/g, ' ') || '';
    const actionsText = document.querySelector('#gmScreenResults [data-gm-card="combat-actions"]')?.textContent.replace(/\\s+/g, ' ') || '';
    const matrixText = document.querySelector('#gmScreenResults [data-gm-card="matrix-actions"]')?.textContent.replace(/\\s+/g, ' ') || '';
    return {
      activeTab: document.querySelector('#mainNav .nav-item.is-active')?.dataset.nav || '',
      group: [...document.querySelectorAll('#mainNav .nav-label')].some(node => node.textContent.trim() === 'Справочник'),
      cards: cards.length, open: cards.filter(card => card.open).length,
      tabs: tabs.map(tab => tab.textContent.replace(/\\s+/g, ' ').trim()),
      activeCategory: tabs.find(tab => tab.classList.contains('is-active'))?.dataset.tab || '',
      cheat: cheat.length,
      sources: cards.filter(card => card.querySelector('.gm-card-source')?.textContent.trim()).length,
      hasRanges: rangeText.includes('Штурмовая винтовка') && rangeText.includes('26–150') && rangeText.includes('Метательные гранаты'),
      hasActions: actionsText.includes('Уворот') && actionsText.includes('Прицельный выстрел') && actionsText.includes('Изгнание духа'),
      hasMatrix: matrixText.includes('Брутфорс') && matrixText.includes('Удалить резонансную сигнатуру'),
      hasRewards: bodyText.includes('3 000¥') && bodyText.includes('Хладнокровные ублюдки'),
      hasAura: bodyText.includes('биовэра и бетавэр-киберимплантов'),
      sourceSample: [sourceOf('success-thresholds'), sourceOf('ranges')],
    };
  })()`);
  check('Новая вкладка «Ширма ведущего» открывается из группы «Справочник» и содержит 22 раздела официальной ширмы', gmInitial.activeTab === 'gmscreen' && gmInitial.group && gmInitial.cards === 22 && gmInitial.open === 22 && gmInitial.sources === 22 && gmInitial.tabs.join('|') === 'Все 22|Проверки 4|Бой 8|Социум 7|Матрица 2|Оплата 1' && gmInitial.activeCategory === 'all' && gmInitial.cheat === 6 && gmInitial.hasRanges && gmInitial.hasActions && gmInitial.hasMatrix && gmInitial.hasRewards && gmInitial.hasAura && gmInitial.sourceSample[0] === 'ОКП, с. 47' && gmInitial.sourceSample[1] === 'ОКП, с. 197', JSON.stringify(gmInitial));
  await screenshot('91-gm-screen.png');
  const gmCollapse = await evaluate(`(() => {
    const card = document.querySelector('#gmScreenResults [data-gm-card="success-thresholds"]');
    const summary = card?.querySelector('summary');
    const before = Boolean(card?.open);
    summary?.click();
    const after = Boolean(card?.open);
    summary?.click();
    return { before, after, reopened: Boolean(card?.open) };
  })()`);
  check('Карточки ширмы сворачиваются и разворачиваются', gmCollapse.before && !gmCollapse.after && gmCollapse.reopened, JSON.stringify(gmCollapse));
  await click('.gm-category-tab[data-tab="matrix"]');
  await sleep(100);
  const gmMatrixFilter = await evaluate(`(() => ({
    active: document.querySelector('.gm-category-tab.is-active')?.dataset.tab || '',
    pressed: [...document.querySelectorAll('.gm-category-tab')].filter(tab => tab.getAttribute('aria-pressed') === 'true').map(tab => tab.dataset.tab),
    titles: [...document.querySelectorAll('#gmScreenResults .gm-card-title')].map(node => node.textContent.trim()),
    count: document.querySelectorAll('#gmScreenResults .gm-card').length,
  }))()`);
  check('Фильтр категории «Матрица» оставляет только матричные действия и шум Матрицы', gmMatrixFilter.active === 'matrix' && gmMatrixFilter.pressed.join(',') === 'matrix' && gmMatrixFilter.count === 2 && gmMatrixFilter.titles.includes('Матричные действия') && gmMatrixFilter.titles.includes('Шум и использование Матрицы'), JSON.stringify(gmMatrixFilter));
  await setValue('#gmSearch', 'Брутфорс');
  await sleep(100);
  const gmSearch = await evaluate(`(() => ({
    count: document.querySelectorAll('#gmScreenResults .gm-card').length,
    titles: [...document.querySelectorAll('#gmScreenResults .gm-card-title')].map(node => node.textContent.trim()),
    query: document.getElementById('gmSearch')?.value || '',
    source: document.querySelector('#gmScreenResults [data-gm-card="matrix-actions"] .gm-card-source')?.textContent.trim() || '',
  }))()`);
  check('Поиск по ширме находит «Брутфорс» внутри матричных действий', gmSearch.count === 1 && gmSearch.titles[0] === 'Матричные действия' && gmSearch.query === 'Брутфорс' && gmSearch.source === 'ОКП, с. 172', JSON.stringify(gmSearch));
  await screenshot('92-gm-screen-search.png');
  await setValue('#gmSearch', 'нет-такой-таблицы-в-ширме');
  await sleep(80);
  const gmEmptySearch = await evaluate(`({ count: document.querySelectorAll('#gmScreenResults .gm-card').length, empty: Boolean(document.querySelector('#gmScreenResults .empty-state')), active: document.querySelector('.gm-category-tab.is-active')?.dataset.tab || '' })`);
  check('Пустой поиск по ширме показывает понятное сообщение и сохраняет выбранную категорию', gmEmptySearch.count === 0 && gmEmptySearch.empty && gmEmptySearch.active === 'matrix', JSON.stringify(gmEmptySearch));
  await setValue('#gmSearch', 'Брутфорс');
  await sleep(80);
  await send('Page.reload');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Ширма ведущего' && !!document.getElementById('gmSearch')", 'GM screen after reload');
  const gmPersisted = await evaluate(`({
    query: document.getElementById('gmSearch')?.value || '',
    active: document.querySelector('.gm-category-tab.is-active')?.dataset.tab || '',
    count: document.querySelectorAll('#gmScreenResults .gm-card').length,
    title: document.querySelector('#gmScreenResults .gm-card-title')?.textContent.trim() || '',
  })`);
  check('Категория и поисковый запрос ширмы сохраняются после перезагрузки', gmPersisted.query === 'Брутфорс' && gmPersisted.active === 'matrix' && gmPersisted.count === 1 && gmPersisted.title === 'Матричные действия', JSON.stringify(gmPersisted));
  await setValue('#gmSearch', '');
  await click('.gm-category-tab[data-tab="all"]');
  await sleep(100);
  await click('#mainNav [data-nav="overview"]');
  await waitFor("!!document.querySelector('.hero h1')", 'overview after GM screen');

  // --- Reference tabs: actions and general rules, built from the rulebooks ---
  await click('#mainNav [data-nav="actions"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Действия' && !!document.getElementById('actionsSearch')", 'actions reference view');
  const refActionsInitial = await evaluate(`(() => {
    const cards = [...document.querySelectorAll('[data-ref-action]')];
    const groups = [...document.querySelectorAll('.ref-group-tab')];
    const subs = [...document.querySelectorAll('.ref-sub-tab')];
    const countOf = button => Number(button.querySelector('span')?.textContent || 0);
    const groupCounts = groups.map(countOf);
    return {
      activeTab: document.querySelector('#mainNav .nav-item.is-active')?.dataset.nav || '',
      group: [...document.querySelectorAll('#mainNav .nav-label')].some(node => node.textContent.trim() === 'Справочник'),
      title: document.querySelector('.view-title')?.textContent.trim() || '',
      groupIds: groups.map(button => button.dataset.group),
      groupLabels: groups.map(button => button.textContent.replace(/\\s+/g, ' ').trim()),
      groupCounts,
      subIds: subs.map(button => button.dataset.sub),
      subLabels: subs.map(button => button.textContent.replace(/\\s+/g, ' ').trim()),
      cards: cards.length, total: window.SR5_REFERENCE.actions.length,
      open: cards.filter(card => card.open).length,
      activeGroup: document.querySelector('.ref-group-tab.is-active')?.dataset.group || '',
      activeSub: document.querySelector('.ref-sub-tab.is-active')?.dataset.sub || '',
      countsSum: groupCounts.slice(1).reduce((sum, value) => sum + value, 0),
      searchVisible: Boolean(document.getElementById('actionsSearch')),
      sources: cards.filter(card => card.querySelector('.ref-card-source')?.textContent.trim()).length,
    };
  })()`);
  check('Вкладка «Действия» делит материал на группы «Особые/Магические/Прерывающие/Простые/Сложные/Свободные/Варьирующиеся», а темы оставляет подкатегориями', refActionsInitial.activeTab === 'actions' && refActionsInitial.group && refActionsInitial.title === 'Действия' && refActionsInitial.groupIds.join('|') === 'all|special|magic|interrupt|simple|complex|free|varies' && refActionsInitial.groupLabels.join('|') === 'Все 271|Особые 67|Магические 30|Прерывающие 17|Простые 41|Сложные 88|Свободные 25|Варьирующиеся 3' && refActionsInitial.countsSum === refActionsInitial.total && refActionsInitial.subIds.join('|') === 'all|combat|techniques|ranged|melee|decking|magic|rigging|social|world' && refActionsInitial.subLabels.join('|') === 'Все темы 271|Бой 183|Приёмы 132|Стрельба 55|Рукопашная 80|Декинг 51|Магия 30|Риггинг 40|Социум 4|В мире 8' && refActionsInitial.activeGroup === 'all' && refActionsInitial.activeSub === 'all' && refActionsInitial.cards === Math.min(24, refActionsInitial.total) && refActionsInitial.open === refActionsInitial.cards && refActionsInitial.searchVisible && refActionsInitial.sources === refActionsInitial.cards, JSON.stringify(refActionsInitial));
  await screenshot('108-actions-reference.png');
  await click('[data-action="ref-actions-more"]');
  const refActionsMore = await evaluate("({ cards: document.querySelectorAll('[data-ref-action]').length, visible: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).ui.actions.visible })");
  check('Справочник действий догружает следующую порцию карточек кнопкой «Показать ещё»', refActionsMore.cards > refActionsInitial.cards && refActionsMore.visible === 48, JSON.stringify(refActionsMore));
  await click('.ref-group-tab[data-group="simple"]');
  await sleep(100);
  const refSimpleGroup = await evaluate(`(() => {
    const cards = [...document.querySelectorAll('[data-ref-action]')];
    const group = document.querySelector('.ref-group-tab.is-active');
    const subs = [...document.querySelectorAll('.ref-sub-tab')];
    return {
      activeGroup: group?.dataset.group || '',
      activeSub: document.querySelector('.ref-sub-tab.is-active')?.dataset.sub || '',
      groupCount: Number(group?.querySelector('span')?.textContent || 0),
      subIds: subs.map(button => button.dataset.sub),
      subLabels: subs.map(button => button.textContent.replace(/\\s+/g, ' ').trim()),
      cards: cards.length,
      allSimple: cards.every(card => {
        const action = window.SR5_REFERENCE.actions.find(item => item.id === card.dataset.refAction);
        return action?.type === 'simple' && !(action.categories || []).includes('magic');
      }),
    };
  })()`);
  check('Группа «Простые» содержит только простые немагические действия и разбита на тематические подкатегории без «Магии»', refSimpleGroup.activeGroup === 'simple' && refSimpleGroup.activeSub === 'all' && refSimpleGroup.groupCount === 41 && refSimpleGroup.subIds.join('|') === 'all|combat|techniques|ranged|melee|decking|rigging|social|world' && refSimpleGroup.subLabels.join('|') === 'Все темы 41|Бой 28|Приёмы 9|Стрельба 15|Рукопашная 7|Декинг 9|Риггинг 5|Социум 1|В мире 4' && refSimpleGroup.cards === 24 && refSimpleGroup.allSimple, JSON.stringify(refSimpleGroup));
  await click('.ref-sub-tab[data-sub="combat"]');
  await sleep(100);
  const refSimpleCombat = await evaluate(`(() => {
    const cards = [...document.querySelectorAll('[data-ref-action]')];
    return {
      activeGroup: document.querySelector('.ref-group-tab.is-active')?.dataset.group || '',
      activeSub: document.querySelector('.ref-sub-tab.is-active')?.dataset.sub || '',
      cards: cards.length,
      allSimpleCombat: cards.every(card => {
        const action = window.SR5_REFERENCE.actions.find(item => item.id === card.dataset.refAction);
        return action?.type === 'simple' && !(action.categories || []).includes('magic') && (action.categories || []).includes('combat');
      }),
    };
  })()`);
  check('Подкатегория «Бой» внутри «Простых» оставляет только простые боевые действия', refSimpleCombat.activeGroup === 'simple' && refSimpleCombat.activeSub === 'combat' && refSimpleCombat.cards > 0 && refSimpleCombat.allSimpleCombat, JSON.stringify(refSimpleCombat));
  await screenshot('116-actions-simple-combat.png');
  await click('.ref-group-tab[data-group="magic"]');
  await sleep(100);
  const refMagicGroup = await evaluate(`(() => {
    const cards = [...document.querySelectorAll('[data-ref-action]')];
    const group = document.querySelector('.ref-group-tab.is-active');
    const subs = [...document.querySelectorAll('.ref-sub-tab')];
    return {
      activeGroup: group?.dataset.group || '',
      activeSub: document.querySelector('.ref-sub-tab.is-active')?.dataset.sub || '',
      groupCount: Number(group?.querySelector('span')?.textContent || 0),
      subIds: subs.map(button => button.dataset.sub),
      subLabels: subs.map(button => button.textContent.replace(/\\s+/g, ' ').trim()),
      cards: cards.length,
      allMagic: cards.every(card => (window.SR5_REFERENCE.actions.find(item => item.id === card.dataset.refAction)?.categories || []).includes('magic')),
    };
  })()`);
  check('Группа «Магические» собрана отдельно, а её подкатегории — тематические (Бой, Приёмы, Социум)', refMagicGroup.activeGroup === 'magic' && refMagicGroup.activeSub === 'all' && refMagicGroup.groupCount === 30 && refMagicGroup.subIds.join('|') === 'all|combat|techniques|social' && refMagicGroup.subLabels.join('|') === 'Все темы 30|Бой 7|Приёмы 6|Социум 1' && refMagicGroup.cards === 24 && refMagicGroup.allMagic, JSON.stringify(refMagicGroup));
  await screenshot('117-actions-magic-group.png');
  await click('.ref-sub-tab[data-sub="combat"]');
  await sleep(100);
  const refMagicCombat = await evaluate(`(() => {
    const cards = [...document.querySelectorAll('[data-ref-action]')];
    return {
      activeGroup: document.querySelector('.ref-group-tab.is-active')?.dataset.group || '',
      activeSub: document.querySelector('.ref-sub-tab.is-active')?.dataset.sub || '',
      cards: cards.length,
      allMagicCombat: cards.every(card => {
        const action = window.SR5_REFERENCE.actions.find(item => item.id === card.dataset.refAction);
        return (action?.categories || []).includes('magic') && (action?.categories || []).includes('combat');
      }),
    };
  })()`);
  check('Подкатегория «Бой» внутри «Магических» оставляет магические боевые действия', refMagicCombat.activeGroup === 'magic' && refMagicCombat.activeSub === 'combat' && refMagicCombat.cards === 7 && refMagicCombat.allMagicCombat, JSON.stringify(refMagicCombat));
  await click('.ref-group-tab[data-group="free"]');
  await sleep(100);
  await setValue('#actionsSearch', 'голов');
  await waitFor("[...document.querySelectorAll('#actionsResults .ref-card-title')].some(node => node.textContent.trim() === 'Точечная атака')", 'called shot action card');
  const refCalledShot = await evaluate(`(() => {
    const card = [...document.querySelectorAll('[data-ref-action]')].find(node => node.querySelector('.ref-card-title')?.textContent.trim() === 'Точечная атака');
    const text = (card?.textContent || '').replace(/\\s+/g, ' ').trim();
    return {
      title: card?.querySelector('.ref-card-title')?.textContent.trim() || '',
      badge: card?.querySelector('.ref-type-badge')?.textContent.trim() || '',
      source: card?.querySelector('.ref-card-source')?.textContent.trim() || '',
      text,
      open: Boolean(card?.open),
      storedQuery: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).ui.actions.query,
    };
  })()`);
  check('Поиск «голов» находит точечную атаку: свободное действие, штраф −4 и попадание в голову/жизненно важные органы', refCalledShot.title === 'Точечная атака' && refCalledShot.badge === 'Свободное' && refCalledShot.source.startsWith('ОКП') && refCalledShot.open && refCalledShot.storedQuery === 'голов' && /−4|-4/.test(refCalledShot.text) && /голов/i.test(refCalledShot.text) && /жизненно важн/i.test(refCalledShot.text), JSON.stringify(refCalledShot));
  await screenshot('109-actions-called-shot.png');
  await setValue('#actionsSearch', '');
  await click('.ref-group-tab[data-group="complex"]');
  await sleep(100);
  await click('.ref-sub-tab[data-sub="decking"]');
  await sleep(100);
  await setValue('#actionsSearch', 'Брутфорс');
  await waitFor("[...document.querySelectorAll('#actionsResults .ref-card-title')].some(node => node.textContent.trim() === 'Брутфорс')", 'decking action search');
  const refDeckingAction = await evaluate(`(() => {
    const card = [...document.querySelectorAll('[data-ref-action]')].find(node => node.querySelector('.ref-card-title')?.textContent.trim() === 'Брутфорс');
    return {
      activeGroup: document.querySelector('.ref-group-tab.is-active')?.dataset.group || '',
      activeSub: document.querySelector('.ref-sub-tab.is-active')?.dataset.sub || '',
      cards: document.querySelectorAll('[data-ref-action]').length,
      title: card?.querySelector('.ref-card-title')?.textContent.trim() || '',
      badge: card?.querySelector('.ref-type-badge')?.textContent.trim() || '',
      text: (card?.textContent || '').replace(/\\s+/g, ' ').trim(),
      allComplexDecking: [...document.querySelectorAll('[data-ref-action]')].every(node => {
        const action = window.SR5_REFERENCE.actions.find(item => item.id === node.dataset.refAction);
        return action?.type === 'complex' && !(action.categories || []).includes('magic') && (action.categories || []).includes('decking');
      }),
    };
  })()`);
  check('Группа «Сложные» и подкатегория «Декинг» находят «Брутфорс» из матричных действий', refDeckingAction.activeGroup === 'complex' && refDeckingAction.activeSub === 'decking' && refDeckingAction.title === 'Брутфорс' && refDeckingAction.badge === 'Сложное' && /Кибербой/i.test(refDeckingAction.text) && refDeckingAction.allComplexDecking, JSON.stringify(refDeckingAction));
  await screenshot('110-actions-decking.png');
  await send('Page.reload');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Действия' && !!document.getElementById('actionsSearch')", 'actions reference after reload');
  const refActionsPersisted = await evaluate(`(() => ({
    query: document.getElementById('actionsSearch')?.value || '',
    activeGroup: document.querySelector('.ref-group-tab.is-active')?.dataset.group || '',
    activeSub: document.querySelector('.ref-sub-tab.is-active')?.dataset.sub || '',
    cards: document.querySelectorAll('[data-ref-action]').length,
    titles: [...document.querySelectorAll('#actionsResults .ref-card-title')].map(node => node.textContent.trim()),
    stored: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).ui.actions,
  }))()`);
  check('Поиск, группа и подкатегория действия сохраняются после перезагрузки', refActionsPersisted.query === 'Брутфорс' && refActionsPersisted.activeGroup === 'complex' && refActionsPersisted.activeSub === 'decking' && refActionsPersisted.cards > 0 && refActionsPersisted.titles.includes('Брутфорс') && refActionsPersisted.stored.query === 'Брутфорс' && refActionsPersisted.stored.group === 'complex' && refActionsPersisted.stored.category === 'decking', JSON.stringify(refActionsPersisted));
  await setValue('#actionsSearch', '');
  await click('.ref-group-tab[data-group="all"]');
  await click('.ref-sub-tab[data-sub="all"]');
  await sleep(100);

  await click('#mainNav [data-nav="rules"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Правила' && !!document.getElementById('rulesSearch')", 'rules reference view');
  const refRulesInitial = await evaluate(`(() => {
    const cards = [...document.querySelectorAll('[data-ref-rule]')];
    return {
      activeTab: document.querySelector('#mainNav .nav-item.is-active')?.dataset.nav || '',
      group: [...document.querySelectorAll('#mainNav .nav-label')].some(node => node.textContent.trim() === 'Справочник'),
      categoryIds: [...document.querySelectorAll('.ref-filter-tab')].map(tab => tab.dataset.tab),
      cards: cards.length, total: window.SR5_REFERENCE.rules.length,
      open: cards.filter(card => card.open).length,
      sources: cards.filter(card => card.querySelector('.ref-card-source')?.textContent.trim()).length,
    };
  })()`);
  check('Вкладка «Правила» показывает общие правила отдельными карточками с категориями и источниками', refRulesInitial.activeTab === 'rules' && refRulesInitial.group && refRulesInitial.categoryIds.join('|') === 'all|combat|health|gear|decking|magic|rigging|social|world|creation|special' && refRulesInitial.total >= 30 && refRulesInitial.cards === Math.min(12, refRulesInitial.total) && refRulesInitial.open === refRulesInitial.cards && refRulesInitial.sources === refRulesInitial.cards, JSON.stringify(refRulesInitial));
  await screenshot('111-rules-reference.png');
  await setValue('#rulesSearch', 'обуза');
  await waitFor("[...document.querySelectorAll('#rulesResults .ref-card-title')].some(node => node.textContent.trim() === 'Броня и обуза')", 'armor encumbrance rule');
  const refArmorRule = await evaluate(`(() => {
    const card = [...document.querySelectorAll('[data-ref-rule]')].find(node => node.querySelector('.ref-card-title')?.textContent.trim() === 'Броня и обуза');
    const text = (card?.textContent || '').replace(/\\s+/g, ' ').trim();
    return {
      title: card?.querySelector('.ref-card-title')?.textContent.trim() || '',
      source: card?.querySelector('.ref-card-source')?.textContent.trim() || '',
      text,
      open: Boolean(card?.open),
      storedQuery: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).ui.rules.query,
    };
  })()`);
  check('Поиск «обуза» находит «Броню и обузу»: несколько комплектов, Сила, штрафы Ловкости и Реакции и режимы приложения', refArmorRule.title === 'Броня и обуза' && refArmorRule.source.startsWith('ОКП') && refArmorRule.open && refArmorRule.storedQuery === 'обуза' && /Сил/i.test(refArmorRule.text) && /Ловкости/i.test(refArmorRule.text) && /Реакции/i.test(refArmorRule.text) && /RAW/i.test(refArmorRule.text), JSON.stringify(refArmorRule));
  await screenshot('112-rules-armor-encumbrance.png');
  await click('.ref-filter-tab[data-tab="gear"]');
  await sleep(100);
  await setValue('#rulesSearch', '');
  await click('.ref-filter-tab[data-tab="decking"]');
  await sleep(100);
  await setValue('#rulesSearch', 'метки');
  await waitFor("[...document.querySelectorAll('#rulesResults .ref-card-title')].some(node => /метк/i.test(node.textContent))", 'decking marks rule');
  const refDeckingRules = await evaluate(`(() => {
    const cards = [...document.querySelectorAll('[data-ref-rule]')];
    return {
      active: document.querySelector('.ref-filter-tab.is-active')?.dataset.tab || '',
      count: cards.length,
      titles: cards.map(card => card.querySelector('.ref-card-title')?.textContent.trim() || ''),
      allDecking: cards.every(card => (window.SR5_REFERENCE.rules.find(item => item.id === card.dataset.refRule)?.categories || []).includes('decking')),
      text: (document.getElementById('rulesResults')?.textContent || '').replace(/\\s+/g, ' ').trim(),
    };
  })()`);
  check('В «Правилах» есть отдельная категория «Декинг»: метки и связанные матричные правила находятся поиском', refDeckingRules.active === 'decking' && refDeckingRules.count > 0 && refDeckingRules.allDecking && /метк/i.test(refDeckingRules.text), JSON.stringify(refDeckingRules));
  await screenshot('113-rules-decking.png');
  await send('Page.reload');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Правила' && !!document.getElementById('rulesSearch')", 'rules reference after reload');
  const refRulesPersisted = await evaluate(`(() => ({
    query: document.getElementById('rulesSearch')?.value || '',
    active: document.querySelector('.ref-filter-tab.is-active')?.dataset.tab || '',
    cards: document.querySelectorAll('[data-ref-rule]').length,
    text: (document.getElementById('rulesResults')?.textContent || '').replace(/\\s+/g, ' ').trim(),
    stored: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).ui.rules,
  }))()`);
  check('Поиск и категория правил сохраняются после перезагрузки', refRulesPersisted.query === 'метки' && refRulesPersisted.active === 'decking' && refRulesPersisted.cards > 0 && /метк/i.test(refRulesPersisted.text) && refRulesPersisted.stored.query === 'метки', JSON.stringify(refRulesPersisted));
  await setValue('#rulesSearch', '');
  await click('.ref-filter-tab[data-tab="all"]');
  await sleep(100);

  await click('#mainNav [data-nav="matrix"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Кибердека' && !!document.querySelector('.matrix-reference-panel')", 'matrix reference links');
  const matrixReferenceLinks = await evaluate(`(() => ({
    heading: document.querySelector('.matrix-reference-copy h2')?.textContent.trim() || '',
    actions: [...document.querySelectorAll('.matrix-reference-actions [data-action]')].map(node => node.dataset.action),
    labels: [...document.querySelectorAll('.matrix-reference-actions [data-action]')].map(node => node.textContent.replace(/\\s+/g, ' ').trim()),
  }))()`);
  check('Во вкладке «Кибердека» появились ссылки на матричные действия и правила декинга', matrixReferenceLinks.heading === 'Правила декинга' && matrixReferenceLinks.actions.join('|') === 'open-decking-actions|open-decking-rules' && matrixReferenceLinks.labels.some(label => label.includes('Матричные действия')) && matrixReferenceLinks.labels.some(label => label.includes('Правила декинга')), JSON.stringify(matrixReferenceLinks));
  await click('[data-action="open-decking-actions"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Действия' && document.querySelector('.ref-sub-tab.is-active')?.dataset.sub === 'decking'", 'decking actions from cyberdeck');
  const crossLinkActions = await evaluate(`(() => {
    const cards = [...document.querySelectorAll('[data-ref-action]')];
    return { count: cards.length, activeGroup: document.querySelector('.ref-group-tab.is-active')?.dataset.group || '', allDecking: cards.every(card => (window.SR5_REFERENCE.actions.find(item => item.id === card.dataset.refAction)?.categories || []).includes('decking')), title: cards[0]?.querySelector('.ref-card-title')?.textContent.trim() || '' };
  })()`);
  check('Переход «Матричные действия» из «Кибердеки» открывает вкладку действий с подкатегорией «Декинг»', crossLinkActions.count > 0 && crossLinkActions.activeGroup === 'all' && crossLinkActions.allDecking && crossLinkActions.title.length > 0, JSON.stringify(crossLinkActions));
  await click('#mainNav [data-nav="matrix"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Кибердека' && !!document.querySelector('.matrix-reference-panel')", 'matrix reference links again');
  await click('[data-action="open-decking-rules"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Правила' && document.querySelector('.ref-filter-tab.is-active')?.dataset.tab === 'decking'", 'decking rules from cyberdeck');
  const crossLinkRules = await evaluate(`(() => {
    const cards = [...document.querySelectorAll('[data-ref-rule]')];
    return { count: cards.length, allDecking: cards.every(card => (window.SR5_REFERENCE.rules.find(item => item.id === card.dataset.refRule)?.categories || []).includes('decking')), title: cards[0]?.querySelector('.ref-card-title')?.textContent.trim() || '' };
  })()`);
  check('Переход «Правила декинга» из «Кибердеки» открывает вкладку правил с фильтром «Декинг»', crossLinkRules.count > 0 && crossLinkRules.allDecking && crossLinkRules.title.length > 0, JSON.stringify(crossLinkRules));

  await evaluate("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }))");
  await waitFor("!!document.getElementById('searchInput')", 'global search opened for reference rule');
  await setValue('#searchInput', 'Броня и обуза', 'input');
  await waitFor("[...document.querySelectorAll('#searchResults .search-result')].some(node => node.querySelector('.search-result-title')?.textContent.trim() === 'Броня и обуза' && node.querySelector('.badge')?.textContent.trim() === 'Правило')", 'reference rule in global search');
  const globalRuleResult = await evaluate(`(() => { const row = [...document.querySelectorAll('#searchResults .search-result')].find(node => node.querySelector('.search-result-title')?.textContent.trim() === 'Броня и обуза' && node.querySelector('.badge')?.textContent.trim() === 'Правило'); return { badge: row?.querySelector('.badge')?.textContent.trim() || '', meta: row?.querySelector('.search-result-meta')?.textContent.trim() || '', snippet: row?.querySelector('.search-result-snippet')?.textContent.trim() || '' }; })()`);
  check('Глобальный поиск показывает общие правила отдельным результатом с источником и описанием', globalRuleResult.badge === 'Правило' && globalRuleResult.meta.startsWith('Правила · ОКП') && globalRuleResult.snippet.length > 20, JSON.stringify(globalRuleResult));
  await evaluate(`(() => { const row = [...document.querySelectorAll('#searchResults .search-result')].find(node => node.querySelector('.search-result-title')?.textContent.trim() === 'Броня и обуза' && node.querySelector('.badge')?.textContent.trim() === 'Правило'); row?.click(); return Boolean(row); })()`);
  await waitFor("document.querySelector('.view-title')?.textContent === 'Правила' && !document.getElementById('searchInput')", 'global search opens reference rule');
  const globalRuleOpened = await evaluate("({ query: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).ui.rules.query, cards: [...document.querySelectorAll('#rulesResults .ref-card-title')].map(node => node.textContent.trim()) })");
  check('Выбор общего правила из глобального поиска открывает вкладку «Правила» с его карточкой', globalRuleOpened.query === 'Броня и обуза' && globalRuleOpened.cards.includes('Броня и обуза'), JSON.stringify(globalRuleOpened));
  await setValue('#rulesSearch', '');
  await click('.ref-filter-tab[data-tab="all"]');
  await sleep(80);

  await evaluate("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }))");
  await waitFor("!!document.getElementById('searchInput')", 'global search opened for reference action');
  await setValue('#searchInput', 'Точечная атака', 'input');
  await waitFor("[...document.querySelectorAll('#searchResults .search-result')].some(node => node.querySelector('.search-result-title')?.textContent.trim() === 'Точечная атака' && node.querySelector('.badge')?.textContent.trim() === 'Действие')", 'reference action in global search');
  const globalActionResult = await evaluate(`(() => { const row = [...document.querySelectorAll('#searchResults .search-result')].find(node => node.querySelector('.search-result-title')?.textContent.trim() === 'Точечная атака' && node.querySelector('.badge')?.textContent.trim() === 'Действие'); return { badge: row?.querySelector('.badge')?.textContent.trim() || '', meta: row?.querySelector('.search-result-meta')?.textContent.trim() || '', snippet: row?.querySelector('.search-result-snippet')?.textContent.trim() || '' }; })()`);
  check('Глобальный поиск показывает действия отдельным результатом с источником и описанием', globalActionResult.badge === 'Действие' && globalActionResult.meta.startsWith('Действия · ОКП') && globalActionResult.snippet.length > 20, JSON.stringify(globalActionResult));
  await evaluate(`(() => { const row = [...document.querySelectorAll('#searchResults .search-result')].find(node => node.querySelector('.search-result-title')?.textContent.trim() === 'Точечная атака' && node.querySelector('.badge')?.textContent.trim() === 'Действие'); row?.click(); return Boolean(row); })()`);
  await waitFor("document.querySelector('.view-title')?.textContent === 'Действия' && !document.getElementById('searchInput')", 'global search opens reference action');
  const globalActionOpened = await evaluate("({ query: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).ui.actions.query, cards: [...document.querySelectorAll('#actionsResults .ref-card-title')].map(node => node.textContent.trim()) })");
  check('Выбор действия из глобального поиска открывает вкладку «Действия» с его карточкой', globalActionOpened.query === 'Точечная атака' && globalActionOpened.cards.includes('Точечная атака'), JSON.stringify(globalActionOpened));
  await setValue('#actionsSearch', '');
  await click('.ref-group-tab[data-group="all"]');
  await click('.ref-sub-tab[data-sub="all"]');
  await sleep(100);
  await click('#mainNav [data-nav="overview"]');
  await waitFor("!!document.querySelector('.hero h1')", 'overview after reference views');

  const catalogIntegrity = await evaluate(`(() => {
    const lists = ['weapons','armor','augments','vehicles','spells','powers','qualities','weaponMods','armorMods','gearMisc','cyberdecks','lifestyles','lifestyleUpgrades','metatypes','skills','skillGroups'];
    const ids = lists.flatMap(name => (SR_DATA[name] || []).map(item => item.id));
    const junkWeapons = (SR_DATA.weapons || []).filter(item => /<<|Таблиц/.test(item.name) || ['с/ игольчатыми','макс–2','нее питание'].includes(item.name));
    return { unique: new Set(ids).size === ids.length, count: ids.length, junkWeapons: junkWeapons.map(item => item.name) };
  })()`);
  check('В каталоге нет дубликатов id и обрезанных строк оружия', catalogIntegrity.unique && catalogIntegrity.junkWeapons.length === 0, JSON.stringify(catalogIntegrity));
  const overviewGameplay = await evaluate(`(() => {
    const panels = [...document.querySelectorAll('.overview-loadout-grid .panel')];
    const weaponPanel = panels.find(panel => panel.querySelector('h2')?.textContent.includes('Оружие'));
    const armorPanel = panels.find(panel => panel.querySelector('h2')?.textContent.includes('Броня'));
    const stealth = [...document.querySelectorAll('.overview-skills-panel .overview-skill-row')].find(row => row.querySelector('.overview-skill-name strong')?.textContent.trim() === 'Скрытность');
    return {
      weapons: [...(weaponPanel?.querySelectorAll('.overview-loadout-item strong') || [])].map(item => item.textContent.trim()),
      armor: [...(armorPanel?.querySelectorAll('.overview-loadout-item strong') || [])].map(item => item.textContent.trim()),
      armorRating: armorPanel?.querySelector('.overview-armor-rating strong')?.textContent.trim() || '',
      skills: document.querySelectorAll('.overview-skills-panel .overview-skill-row').length,
      stealthPool: stealth?.querySelector('.overview-skill-pool strong')?.textContent.trim() || '',
      stealthSpec: stealth?.querySelector('.overview-spec-bonus')?.textContent.trim() || '',
    };
  })()`);
  check('Обзор показывает оружие персонажа отдельным окном', overviewGameplay.weapons.includes('Боевой нож') && overviewGameplay.weapons.includes('Арес Лайт Фаер 75'), JSON.stringify(overviewGameplay.weapons));
  check('Обзор показывает надетую броню и её рейтинг', overviewGameplay.armor.includes('Бронекуртка') && overviewGameplay.armorRating === '12', JSON.stringify({ armor: overviewGameplay.armor, rating: overviewGameplay.armorRating }));
  check('Обзор выводит пулы кубиков навыков и специализацию', overviewGameplay.skills === 13 && overviewGameplay.stealthPool === '11' && overviewGameplay.stealthSpec === '+2', JSON.stringify({ skills: overviewGameplay.skills, pool: overviewGameplay.stealthPool, spec: overviewGameplay.stealthSpec }));
  const overviewDerived = await evaluate(`(() => {
    const tiles = [...document.querySelectorAll('.stat-tile')].map(tile => tile.querySelector('.stat-label')?.textContent.trim());
    const rows = [...document.querySelectorAll('.derived-row span:first-child')].map(item => item.textContent.trim());
    return {
      hasSoak: tiles.includes('Сопротивление урону'),
      hasDodge: tiles.includes('Уклонение'),
      hasMemory: rows.includes('Память'),
      hasComposure: rows.includes('Самоконтроль'),
      hasLift: rows.includes('Поднятие тяжестей'),
      hasCarry: rows.includes('Переноска'),
      hasSpeed: rows.includes('Скорость'),
      edgeBoxes: document.querySelectorAll('.track.edge .track-box').length,
      nuyenInput: Boolean(document.querySelector('.stat-tile [data-num-bind="nuyenEarned"]')),
    };
  })()`);
  check('Обзор показывает сопротивление урону, уклонение, память, самоконтроль, подъём, переноску и скорость', overviewDerived.hasSoak && overviewDerived.hasDodge && overviewDerived.hasMemory && overviewDerived.hasComposure && overviewDerived.hasLift && overviewDerived.hasCarry && overviewDerived.hasSpeed, JSON.stringify(overviewDerived));
  check('Грань стала счётчиком, а нюйены можно менять прямо на обзоре', overviewDerived.edgeBoxes === 3 && overviewDerived.nuyenInput, JSON.stringify({ edgeBoxes: overviewDerived.edgeBoxes, nuyenInput: overviewDerived.nuyenInput }));
  const nuyenFieldGeometry = await evaluate(`(() => {
    const input = document.querySelector('.stat-tile [data-num-bind="nuyenEarned"]');
    if (!input) return null;
    const tile = input.closest('.stat-tile').getBoundingClientRect();
    const rect = input.getBoundingClientRect();
    const note = getComputedStyle(input.closest('.stat-note'));
    return { width: Math.round(rect.width), height: Math.round(rect.height), withinTile: rect.left >= tile.left - 0.5 && rect.right <= tile.right + 0.5 && rect.bottom <= tile.bottom + 0.5, wrapped: note.whiteSpace !== 'nowrap' };
  })()`);
  check('Поле «Заработано в игре» видно целиком и не обрезано в плитке', Boolean(nuyenFieldGeometry) && nuyenFieldGeometry.width >= 70 && nuyenFieldGeometry.height >= 24 && nuyenFieldGeometry.withinTile && nuyenFieldGeometry.wrapped, JSON.stringify(nuyenFieldGeometry));
  const overviewWeaponPool = await evaluate(`(() => {
    const item = [...document.querySelectorAll('.overview-loadout-item')].find(node => node.querySelector('.overview-loadout-main strong')?.textContent.trim() === 'Арес Лайт Фаер 75');
    return { skill: item?.querySelector('.overview-weapon-pool .badge')?.textContent.trim() || '', pool: item?.querySelector('.overview-weapon-pool strong')?.textContent.trim() || '', note: item?.querySelector('.overview-loadout-note')?.textContent.trim() || '' };
  })()`);
  check('Оружие на обзоре показывает свой навык, кубики и заметку', overviewWeaponPool.skill === 'Пистолеты' && overviewWeaponPool.pool.includes('к6') && overviewWeaponPool.note.includes('Скрытая кобура'), JSON.stringify(overviewWeaponPool));
  await setValue('.stat-tile [data-num-bind="nuyenEarned"]', '500', 'change');
  await sleep(120);
  const nuyenEarned = await evaluate("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.nuyenEarned");
  check('Заработанные нюйены можно ввести прямо на обзоре', nuyenEarned === 500, String(nuyenEarned));
  await evaluate("document.querySelector('.overview-loadout-grid')?.scrollIntoView({ block: 'start' })");
  await sleep(220);
  await screenshot('29-overview-gameplay.png');
  await evaluate("window.scrollTo(0, 0)");
  const primaryButtonColor = await evaluate("getComputedStyle(document.querySelector('.demo-banner .btn-primary')).backgroundColor");
  check('Основная кнопка использует латунный акцент новой темы', primaryButtonColor === 'rgb(216, 166, 83)', primaryButtonColor);

  // --- Automatic bonuses from augments and adept powers ---
  const initialAutoBonuses = await evaluate(`(() => {
    const panel = document.getElementById('overviewBonuses');
    const rows = [...document.querySelectorAll('#overviewBonuses .bonus-row')];
    const dodge = [...document.querySelectorAll('.stat-tile')].find(tile => tile.querySelector('.stat-label')?.textContent.trim() === 'Уклонение');
    return {
      rules: Array.isArray(window.SR5_AUTO_BONUS_RULES) ? window.SR5_AUTO_BONUS_RULES.length : 0,
      panel: Boolean(panel), heading: panel?.querySelector('h2')?.textContent.replace(/\\s+/g, ' ').trim() || '',
      rows: rows.map(row => ({ kind: row.dataset.bonusKind || '', target: row.dataset.bonusTarget || '', value: row.dataset.bonusValue || '', effect: row.querySelector('.bonus-effect')?.textContent.replace(/\\s+/g, ' ').trim() || '', source: row.querySelector('.bonus-source-name')?.textContent.trim() || '', detail: row.querySelector('.bonus-source small')?.textContent.replace(/\\s+/g, ' ').trim() || '' })),
      warning: Boolean(panel?.querySelector('.bonus-warning')),
      dodgeValue: dodge?.querySelector('.stat-value')?.textContent.trim() || '', dodgeNote: dodge?.querySelector('.stat-note')?.textContent.replace(/\\s+/g, ' ').trim() || '',
    };
  })()`);
  const reactionBonusRow = initialAutoBonuses.rows.find(row => row.target === 'attr:reaction');
  const dodgeBonusRow = initialAutoBonuses.rows.find(row => row.target === 'dodge');
  check('Обзор показывает источник автоматических бонусов: Реакция +1 от усилителей реакции и Уклонение +2 от Боевого чутья', initialAutoBonuses.rules >= 25 && initialAutoBonuses.panel && initialAutoBonuses.heading.startsWith('Бонусы и источники 5') && initialAutoBonuses.rows.length === 5 && !initialAutoBonuses.warning && reactionBonusRow?.kind === 'augment' && reactionBonusRow.value === '1' && reactionBonusRow.effect === 'Реакция +1' && reactionBonusRow.source === 'Усилители реакции' && reactionBonusRow.detail === 'Кибервэр · рейтинг 1' && dodgeBonusRow?.kind === 'power' && dodgeBonusRow.value === '2' && dodgeBonusRow.effect === 'Уклонение +2к6' && dodgeBonusRow.source === 'Боевое Чутьё' && dodgeBonusRow.detail === 'Сила адепта · уровень 2' && initialAutoBonuses.dodgeValue === '11' && initialAutoBonuses.dodgeNote.includes('Боевое Чутьё +2к6'), JSON.stringify(initialAutoBonuses));
  const bonusDefault = await evaluate(`(() => { const panel = document.getElementById('overviewBonuses'); const body = panel?.querySelector('.panel-body'); return { open: panel?.open ?? null, rows: panel?.querySelectorAll('.bonus-row').length || 0, stored: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).ui.overviewBonusesOpen, touched: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).ui.overviewBonusesTouched, bodyVisible: Boolean(body?.checkVisibility ? body.checkVisibility() : body?.getClientRects().length) }; })()`);
  check('Блок «Бонусы и источники» по умолчанию свёрнут и не отодвигает игровой пульт вниз', bonusDefault.open === false && bonusDefault.rows === 5 && bonusDefault.stored === false && bonusDefault.touched === false && bonusDefault.bodyVisible === false, JSON.stringify(bonusDefault));
  await evaluate("document.querySelector('#overviewBonuses > summary')?.click()");
  await sleep(120);
  await evaluate("document.getElementById('overviewBonuses')?.scrollIntoView({ block: 'start' })");
  await sleep(160);
  await screenshot('99-overview-bonuses.png');
  await evaluate('window.scrollTo(0, 0)');
  const bonusCollapseBefore = await evaluate(`(() => {
    const panel = document.getElementById('overviewBonuses');
    return { tag: panel?.tagName || '', open: panel?.open ?? null, panelHeight: Math.round(panel?.getBoundingClientRect().height || 0), bodyHeight: Math.round(panel?.querySelector('.panel-body')?.getBoundingClientRect().height || 0), summaryTag: panel?.querySelector(':scope > summary')?.tagName || '', toggleOpen: getComputedStyle(panel?.querySelector('.bonus-toggle-open') || panel).display, toggleClosed: getComputedStyle(panel?.querySelector('.bonus-toggle-closed') || panel).display };
  })()`);
  await evaluate("document.querySelector('#overviewBonuses > summary')?.click()");
  await sleep(120);
  const bonusCollapsed = await evaluate(`(() => {
    const panel = document.getElementById('overviewBonuses');
    return { open: panel?.open ?? null, panelHeight: Math.round(panel?.getBoundingClientRect().height || 0), stored: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).ui.overviewBonusesOpen, toggleOpen: getComputedStyle(panel?.querySelector('.bonus-toggle-open') || panel).display, toggleClosed: getComputedStyle(panel?.querySelector('.bonus-toggle-closed') || panel).display };
  })()`);
  await send('Page.reload');
  await waitFor("document.readyState === 'complete' && !!document.querySelector('.hero h1')", 'collapsed bonuses persisted');
  const bonusAfterReload = await evaluate(`(() => {
    const panel = document.getElementById('overviewBonuses');
    return { open: panel?.open ?? null, panelHeight: Math.round(panel?.getBoundingClientRect().height || 0), stored: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).ui.overviewBonusesOpen, rows: panel?.querySelectorAll('.bonus-row').length || 0 };
  })()`);
  check('Блок «Бонусы и источники» сворачивается кликом по заголовку, скрывает строки и остаётся свёрнутым после перезагрузки', bonusCollapseBefore.tag === 'DETAILS' && bonusCollapseBefore.summaryTag === 'SUMMARY' && bonusCollapseBefore.open === true && bonusCollapseBefore.bodyHeight > 0 && bonusCollapseBefore.panelHeight > bonusCollapseBefore.bodyHeight && bonusCollapseBefore.toggleOpen !== 'none' && bonusCollapseBefore.toggleClosed === 'none' && bonusCollapsed.open === false && bonusCollapsed.panelHeight < bonusCollapseBefore.panelHeight - 40 && bonusCollapsed.stored === false && bonusCollapsed.toggleOpen === 'none' && bonusCollapsed.toggleClosed !== 'none' && bonusAfterReload.open === false && bonusAfterReload.panelHeight === bonusCollapsed.panelHeight && bonusAfterReload.stored === false && bonusAfterReload.rows === 5, JSON.stringify({ bonusCollapseBefore, bonusCollapsed, bonusAfterReload }));
  await evaluate("document.getElementById('overviewBonuses')?.scrollIntoView({ block: 'start' })");
  await sleep(120);
  await screenshot('101-overview-bonuses-collapsed.png');
  await evaluate("document.querySelector('#overviewBonuses > summary')?.click()");
  await sleep(120);
  const bonusReopened = await evaluate(`(() => {
    const panel = document.getElementById('overviewBonuses');
    return { open: panel?.open ?? null, panelHeight: Math.round(panel?.getBoundingClientRect().height || 0), stored: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).ui.overviewBonusesOpen };
  })()`);
  check('Повторный клик раскрывает блок обратно и сохраняет раскрытое состояние', bonusReopened.open === true && bonusReopened.panelHeight > bonusCollapsed.panelHeight + 40 && bonusReopened.stored === true, JSON.stringify(bonusReopened));
  await evaluate('window.scrollTo(0, 0)');

  // --- Dice roller ---
  check('В левой панели есть кнопка броска кубиков', await evaluate("Boolean(document.querySelector('.sidebar-dice [data-action=\"open-dice\"]'))"));
  await click('.sidebar-dice [data-action="open-dice"]');
  await waitFor("!!document.getElementById('diceModalTitle')", 'dice modal opened');
  check('Окно кубиков открывается с полем пула и правилом шести', await evaluate("document.getElementById('diceModalTitle')?.textContent.trim() === 'Кубики Shadowrun' && Boolean(document.getElementById('dicePool') && document.getElementById('diceEdge'))"));
  await setValue('#dicePool', '5');
  await evaluate(`(() => {
    document.getElementById('diceEdge').checked = false;
    window.__origRandom = Math.random;
    const values = [0.9, 0.9, 0.3, 0.3, 0.3];
    let index = 0;
    Math.random = () => values[index++] ?? 0.3;
    return true;
  })()`);
  await evaluate("window.__diceModalRef = document.querySelector('.dice-modal')");
  await click('[data-action="roll-dice"]');
  await evaluate("Math.random = window.__origRandom");
  const diceNormal = await evaluate(`(() => {
    const stats = [...document.querySelectorAll('.dice-stat strong')].map(item => item.textContent.trim());
    return { values: [...document.querySelectorAll('.dice-values .die')].map(item => item.textContent.trim()), stats, status: document.querySelector('.dice-status .badge')?.textContent.trim() || '' };
  })()`);
  check('Обычный бросок показывает кубики, успехи и единицы', JSON.stringify(diceNormal.values) === JSON.stringify(['6', '6', '2', '2', '2']) && diceNormal.stats[0] === '2' && diceNormal.stats[1] === '0' && diceNormal.stats[2] === '5' && diceNormal.status === 'Без глюка', JSON.stringify(diceNormal));
  check('Бросок обновляет результаты на месте, не пересоздавая окно кубиков', await evaluate("window.__diceModalRef === document.querySelector('.dice-modal')"));

  await setValue('#dicePool', '3');
  await evaluate(`(() => {
    document.getElementById('diceEdge').checked = true;
    const values = [0.9, 0.9, 0.3, 0.9, 0.3, 0.3];
    let index = 0;
    Math.random = () => values[index++] ?? 0.3;
    return true;
  })()`);
  await click('[data-action="roll-dice"]');
  await evaluate("Math.random = window.__origRandom");
  const diceEdge = await evaluate(`(() => {
    const stats = [...document.querySelectorAll('.dice-stat strong')].map(item => item.textContent.trim());
    return { values: [...document.querySelectorAll('.dice-values .die')].map(item => item.textContent.trim()), stats, badges: [...document.querySelectorAll('.dice-status .badge')].map(item => item.textContent.trim()) };
  })()`);
  check('Правило шести перебрасывает шестёрки и добавляет успехи', JSON.stringify(diceEdge.values) === JSON.stringify(['6', '6', '2', '6', '2', '2']) && diceEdge.stats[0] === '3' && diceEdge.stats[2] === '6' && diceEdge.badges.includes('Правило шести') && diceEdge.badges.some(text => text.includes('доп. кубиков: 3')), JSON.stringify(diceEdge));
  await screenshot('33-dice-roller.png');

  await setValue('#dicePool', '5');
  await evaluate(`(() => {
    document.getElementById('diceEdge').checked = false;
    const values = [0.9, 0.9, 0.3, 0.3, 0.3, 0.9, 0.9, 0.9];
    let index = 0;
    Math.random = () => values[index++] ?? 0.3;
    return true;
  })()`);
  await click('[data-action="roll-dice"]');
  await click('[data-action="reroll-failed"]');
  await evaluate("Math.random = window.__origRandom");
  const diceReroll = await evaluate(`({ hits: document.querySelector('.dice-stat strong')?.textContent.trim() || '', count: document.querySelectorAll('.dice-values .die').length, badges: [...document.querySelectorAll('.dice-status .badge')].map(item => item.textContent.trim()) })`);
  check('Переброс неудачных оставляет успехи и перебрасывает только промахи', diceReroll.hits === '5' && diceReroll.count === 5 && diceReroll.badges.some(text => text.includes('переброшено: 3')), JSON.stringify(diceReroll));
  await setValue('#dicePool', '1');
  await click('[data-action="reroll-failed"]');
  const diceGuard = await evaluate(`({ hits: document.querySelector('.dice-stat strong')?.textContent.trim() || '', count: document.querySelectorAll('.dice-values .die').length, toast: [...document.querySelectorAll('.toast')].map(item => item.textContent).join(' | ') })`);
  check('Переброс не смешивает новый размер пула со старым результатом', diceGuard.hits === '5' && diceGuard.count === 5 && diceGuard.toast.includes('изменились'), JSON.stringify(diceGuard));

  await setValue('#dicePool', '4');
  await evaluate(`(() => {
    const values = [0.1, 0.1, 0.1, 0.9];
    let index = 0;
    Math.random = () => values[index++] ?? 0.1;
    return true;
  })()`);
  await click('[data-action="roll-dice"]');
  await evaluate("Math.random = window.__origRandom");
  const diceGlitch = await evaluate("document.querySelector('.dice-status .badge')?.textContent.trim() || ''");
  check('Глюк считается при единицах не меньше половины кубиков', diceGlitch === 'Глюк', diceGlitch);
  await evaluate(`(() => {
    const values = [0.1, 0.1, 0.1, 0.1];
    let index = 0;
    Math.random = () => values[index++] ?? 0.1;
    return true;
  })()`);
  await click('[data-action="roll-dice"]');
  await evaluate("Math.random = window.__origRandom");
  const diceCritical = await evaluate("document.querySelector('.dice-status .badge')?.textContent.trim() || ''");
  check('Критический глюк — глюк без единого успеха', diceCritical === 'Критический глюк', diceCritical);
  await click('.modal-footer [data-action="close-modal"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'dice modal closed');

  // --- Overview: click-to-roll skills, weapons, defense and initiative ---
  await evaluate("document.querySelectorAll('.toast').forEach(node => node.remove())");
  const readDiceContextModal = async () => evaluate(`(() => {
    const modal = document.querySelector('.dice-modal');
    const ctx = modal?.querySelector('.dice-context');
    return { micro: ctx?.querySelector('.micro')?.textContent.trim() || '', context: ctx?.querySelector('.dice-context-copy strong')?.textContent.trim() || '', detail: ctx?.querySelector('.dice-context-copy small')?.textContent.trim() || '', note: ctx?.querySelector('.dice-context-note')?.textContent.trim() || '', badge: ctx?.querySelector('.badge')?.textContent.trim() || '', contextKind: ctx?.dataset.diceContext || '', pool: document.getElementById('dicePool')?.value || '', edge: document.getElementById('diceEdge')?.checked ?? null, dice: [...document.querySelectorAll('.dice-values .die')].map(node => node.textContent.trim()), stats: [...document.querySelectorAll('.dice-stat strong')].map(node => node.textContent.trim()), actionText: modal?.querySelector('.dice-actions [data-action="roll-dice"]')?.textContent.trim() || '', edgeExists: Boolean(document.getElementById('diceEdge')) };
  })()`);
  const overviewSkillRollData = await evaluate(`(() => {
    const row = [...document.querySelectorAll('.overview-skill-row')].find(node => node.querySelector('.overview-skill-name strong')?.textContent.trim() === 'Скрытность');
    return { action: row?.dataset.action || '', kind: row?.dataset.rollKind || '', pool: row?.dataset.rollPool || '', label: row?.dataset.rollLabel || '', detail: row?.dataset.rollDetail || '', note: row?.dataset.rollNote || '', aria: row?.getAttribute('aria-label') || '', displayed: row?.querySelector('.overview-skill-pool strong')?.textContent.trim() || '' };
  })()`);
  check('Строка навыка на обзоре размечена как бросок: Скрытность показывает 11к6 и специализацию в пояснении', overviewSkillRollData.action === 'roll-pool' && overviewSkillRollData.kind === 'skill' && overviewSkillRollData.pool === '11' && overviewSkillRollData.displayed === '11' && overviewSkillRollData.label === 'Скрытность' && overviewSkillRollData.detail.includes('Ловкость 5 + рейтинг 6') && overviewSkillRollData.note.includes('Городская среда') && overviewSkillRollData.aria.includes('11к6'), JSON.stringify(overviewSkillRollData));
  await evaluate(`(() => { const row = [...document.querySelectorAll('.overview-skill-row')].find(node => node.querySelector('.overview-skill-name strong')?.textContent.trim() === 'Скрытность'); window.__origRandom = Math.random; Math.random = () => 0.9; row.click(); Math.random = window.__origRandom; })()`);
  await waitFor("!!document.getElementById('diceModalTitle')", 'context dice modal from skill');
  const skillRollModal = await readDiceContextModal();
  check('Клик по навыку «Скрытность» сразу бросает 11 кубиков и показывает результат в контекстном броскомоде', skillRollModal.context === 'Скрытность' && skillRollModal.detail.includes('Ловкость 5 + рейтинг 6') && skillRollModal.note.includes('Городская среда') && skillRollModal.badge === 'Навык' && skillRollModal.contextKind === 'skill' && skillRollModal.pool === '11' && skillRollModal.edge === false && skillRollModal.dice.length === 11 && JSON.stringify(skillRollModal.stats) === JSON.stringify(['11', '0', '11']), JSON.stringify(skillRollModal));
  await screenshot('86-overview-roll-skill.png');
  await click('.dice-modal .modal-footer [data-action="close-modal"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'context skill roll closed');

  const overviewWeaponRollData = await evaluate(`(() => {
    const item = [...document.querySelectorAll('.overview-loadout-item')].find(node => node.querySelector('.overview-loadout-main strong')?.textContent.trim() === 'Арес Лайт Фаер 75');
    return { action: item?.dataset.action || '', kind: item?.dataset.rollKind || '', pool: item?.dataset.rollPool || '', label: item?.dataset.rollLabel || '', detail: item?.dataset.rollDetail || '', note: item?.dataset.rollNote || '', displayed: item?.querySelector('.overview-weapon-pool strong')?.textContent.trim() || '', aria: item?.getAttribute('aria-label') || '' };
  })()`);
  check('Карточка оружия на обзоре несёт пул атаки и пояснение, а не только переход в снаряжение', overviewWeaponRollData.action === 'roll-pool' && overviewWeaponRollData.kind === 'weapon' && overviewWeaponRollData.pool === '9' && overviewWeaponRollData.displayed === '9к6' && overviewWeaponRollData.label.includes('Арес Лайт Фаер 75') && overviewWeaponRollData.detail.includes('Ловкость 5 + Пистолеты 4') && overviewWeaponRollData.note.includes('Лёгкие пистолеты') && overviewWeaponRollData.aria.includes('9к6'), JSON.stringify(overviewWeaponRollData));
  await evaluate("([...document.querySelectorAll('.overview-loadout-item')].find(node => node.querySelector('.overview-loadout-main strong')?.textContent.trim() === 'Арес Лайт Фаер 75')).click()");
  await waitFor("!!document.getElementById('diceModalTitle')", 'context dice modal from weapon');
  const weaponRollModal = await readDiceContextModal();
  check('Клик по оружию сразу бросает атаку с навыком и специализацией', weaponRollModal.context.includes('Арес Лайт Фаер 75') && weaponRollModal.badge === 'Оружие' && weaponRollModal.contextKind === 'weapon' && weaponRollModal.pool === '9' && weaponRollModal.dice.length === 9 && weaponRollModal.detail.includes('Пистолеты 4') && weaponRollModal.note.includes('Лёгкие пистолеты') && weaponRollModal.edge === false, JSON.stringify(weaponRollModal));
  await click('.dice-modal .modal-footer [data-action="close-modal"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'context weapon roll closed');

  const overviewRollEntries = await evaluate(`(() => {
    const tiles = [...document.querySelectorAll('.stat-tile-roll')].map(tile => ({ label: tile.querySelector('.stat-label')?.textContent.trim() || '', action: tile.dataset.action || '', pool: tile.dataset.rollPool || '', kind: tile.dataset.rollKind || '', mode: tile.dataset.rollMode || '', base: tile.dataset.rollBase || '', value: tile.querySelector('.stat-value')?.textContent.trim() || '' }));
    const rows = [...document.querySelectorAll('.derived-row-roll')].map(row => ({ label: row.querySelector('span')?.textContent.trim() || '', action: row.dataset.action || '', pool: row.dataset.rollPool || '', kind: row.dataset.rollKind || '', value: row.querySelector('strong')?.textContent.trim() || '' }));
    return { tiles, rows, help: document.querySelector('.overview-roll-help')?.textContent.replace(/\\s+/g, ' ').trim() || '', skillRolls: document.querySelectorAll('.overview-skill-row[data-action="roll-pool"]').length, allSkills: document.querySelectorAll('.overview-skill-row').length };
  })()`);
  const rollTile = label => overviewRollEntries.tiles.find(tile => tile.label === label);
  const rollRow = label => overviewRollEntries.rows.find(row => row.label === label);
  const dodgeTile = rollTile('Уклонение');
  const soakTile = rollTile('Сопротивление урону');
  const initiativeTile = rollTile('Инициатива');
  const composureRow = rollRow('Самоконтроль');
  const memoryRow = rollRow('Память');
  check('На обзоре кликабельны все навыки, оружие, защита, инициатива, самоконтроль и память — с подсказкой', overviewRollEntries.help.includes('Кубики по клику') && overviewRollEntries.skillRolls === overviewRollEntries.allSkills && overviewRollEntries.allSkills === 13 && dodgeTile?.action === 'roll-pool' && soakTile?.action === 'roll-pool' && initiativeTile?.action === 'roll-pool' && dodgeTile.kind === 'defense' && soakTile.kind === 'defense' && dodgeTile.pool === dodgeTile.value && soakTile.pool === soakTile.value && initiativeTile.mode === 'initiative' && Number(initiativeTile.base) > 0 && Number(initiativeTile.pool) > 0 && composureRow?.action === 'roll-pool' && memoryRow?.action === 'roll-pool' && parseInt(composureRow.value, 10) === Number(composureRow.pool) && parseInt(memoryRow.value, 10) === Number(memoryRow.pool), JSON.stringify(overviewRollEntries));

  const overviewAttributeRolls = await evaluate(`(() => {
    const items = [...document.querySelectorAll('.overview-attribute-item')];
    return {
      count: items.length,
      help: document.querySelector('.overview-roll-help')?.textContent.replace(/\\s+/g, ' ').trim() || '',
      entries: Object.fromEntries(items.map(item => {
        const name = item.querySelector('.overview-attribute-name')?.textContent.trim() || '';
        return [name, {
          action: item.dataset.action || '', kind: item.dataset.rollKind || '', pool: item.dataset.rollPool || '', label: item.dataset.rollLabel || '',
          detail: item.dataset.rollDetail || '', note: item.dataset.rollNote || '',
          displayed: item.querySelector('.overview-attribute-value')?.textContent.replace(/\\s+/g, '').trim() || '',
          aria: item.getAttribute('aria-label') || '',
        }];
      })),
    };
  })()`);
  const attrRoll = name => overviewAttributeRolls.entries[name] || {};
  check('На обзоре есть чистые броски всех восьми характеристик с итоговыми значениями и бонусом Реакции', overviewAttributeRolls.count === 8 && overviewAttributeRolls.help.includes('характеристику') && attrRoll('Тело').pool === '3' && attrRoll('Ловкость').pool === '5' && attrRoll('Реакция').pool === '5' && attrRoll('Сила').pool === '3' && attrRoll('Сила Воли').pool === '4' && attrRoll('Логика').pool === '3' && attrRoll('Интуиция').pool === '4' && attrRoll('Харизма').pool === '4' && Object.values(overviewAttributeRolls.entries).every(entry => entry.action === 'roll-pool' && entry.kind === 'attribute' && entry.label && entry.displayed === entry.pool + 'к6' && entry.note.includes('без навыка') && entry.note.includes('ситуативных') && entry.aria.includes(entry.pool + 'к6')) && attrRoll('Реакция').detail === 'Реакция 5 (база 4 + бонус 1)' && attrRoll('Ловкость').detail === 'Ловкость 5' && attrRoll('Тело').displayed === '3к6', JSON.stringify(overviewAttributeRolls));
  await evaluate(`(() => { const item = [...document.querySelectorAll('.overview-attribute-item')].find(node => node.querySelector('.overview-attribute-name')?.textContent.trim() === 'Ловкость'); window.__origRandom = Math.random; Math.random = () => 0.9; item.click(); Math.random = window.__origRandom; })()`);
  await waitFor("!!document.getElementById('diceModalTitle')", 'context dice modal from pure attribute');
  const attributeRollModal = await readDiceContextModal();
  check('Клик по характеристике «Ловкость» сразу бросает 5 кубиков без навыка и показывает бейдж «Характеристика»', attributeRollModal.context === 'Ловкость' && attributeRollModal.badge === 'Характеристика' && attributeRollModal.contextKind === 'attribute' && attributeRollModal.pool === '5' && attributeRollModal.edge === false && attributeRollModal.dice.length === 5 && JSON.stringify(attributeRollModal.stats) === JSON.stringify(['5', '0', '5']) && attributeRollModal.detail === 'Ловкость 5' && attributeRollModal.note.includes('без навыка') && attributeRollModal.note.includes('ситуативных'), JSON.stringify(attributeRollModal));
  await screenshot('94-overview-attribute-roll.png');
  await click('.dice-modal .modal-footer [data-action="close-modal"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'context pure attribute roll closed');

  const overviewSpellCards = await evaluate(`(() => {
    const items = [...document.querySelectorAll('.overview-spells-panel .overview-spell-item')];
    const byName = Object.fromEntries(items.map(item => {
      const name = item.querySelector('.overview-spell-main strong')?.textContent.trim() || '';
      return [name, {
        uid: item.dataset.uid || '', action: item.dataset.action || '', pool: item.querySelector('.overview-spell-pool strong')?.textContent.trim() || '',
        formula: item.querySelector('.overview-spell-formula')?.textContent.trim() || '', disabled: item.disabled, aria: item.getAttribute('aria-label') || '',
      }];
    }));
    return { count: items.length, byName };
  })()`);
  check('На обзоре появилась панель заклинаний с пулами по формуле, включая специализацию «Иллюзии»', overviewAttributeRolls.help.includes('заклинание') && overviewSpellCards.count === 4 && Object.values(overviewSpellCards.byName).every(card => card.action === 'cast-spell' && !card.disabled && card.aria.includes('к6')) && overviewSpellCards.byName['Невидимость']?.pool === '12' && overviewSpellCards.byName['Маска']?.pool === '12' && overviewSpellCards.byName['Исцеление']?.pool === '10' && overviewSpellCards.byName['Свет']?.pool === '10' && overviewSpellCards.byName['Невидимость']?.formula.includes('специализация «Иллюзии» 2') && overviewSpellCards.byName['Невидимость']?.formula.includes('[Мощь]') && !overviewSpellCards.byName['Свет']?.formula.includes('специализация'), JSON.stringify(overviewSpellCards));
  const readSpellCastUi = async () => evaluate(`(() => {
    const factText = name => document.querySelector('#modalRoot [data-spell-fact="' + name + '"]')?.textContent.replace(/\\s+/g, ' ').trim() || '';
    const outcome = document.getElementById('spellCastOutcome');
    const select = document.getElementById('castSpellSelect');
    const force = document.getElementById('castForce');
    return {
      title: document.getElementById('diceModalTitle')?.textContent.trim() || '',
      options: select ? [...select.options].map(option => option.textContent.trim()) : [],
      selected: select?.selectedOptions?.[0]?.textContent.trim() || '',
      force: force?.value || '', maxForce: force?.max || '',
      limit: factText('limit'), range: factText('range'), area: factText('area'), duration: factText('duration'), drain: factText('drain'), damage: factText('damage'),
      warning: document.querySelector('.spell-cast-warning')?.textContent.replace(/\\s+/g, ' ').trim() || '',
      placeholder: document.querySelector('#diceResults .save-note')?.textContent.trim() || '',
      outcome: outcome ? {
        hitsBefore: outcome.querySelector('.spell-outcome-stat:nth-child(1) strong')?.textContent.trim() || '',
        hitsAfter: outcome.querySelector('[data-spell-result="hits"] strong')?.textContent.trim() || '',
        drain: outcome.querySelector('[data-spell-result="drain"] strong')?.textContent.trim() || '',
        drainNote: outcome.querySelector('[data-spell-result="drain"] small')?.textContent.trim() || '',
        tags: [...outcome.querySelectorAll('.spell-outcome-tags .badge')].map(node => node.textContent.trim()),
        notes: [...outcome.querySelectorAll('.spell-outcome-note')].map(node => node.textContent.replace(/\\s+/g, ' ').trim()),
      } : null,
    };
  })()`);
  await evaluate(`(() => { const item = [...document.querySelectorAll('.overview-spell-item')].find(node => node.querySelector('.overview-spell-main strong')?.textContent.trim() === 'Свет'); item.click(); })()`);
  await waitFor("!!document.getElementById('castForce') && !!document.getElementById('castSpellSelect')", 'spell casting modal');
  const spellContext = await readDiceContextModal();
  const spellSetup = await readSpellCastUi();
  check('Клик по заклинанию открывает выбор заклинания и Мощи, а до броска показывает область, длительность и Истощение', spellSetup.title === 'Бросок заклинания' && spellContext.micro === 'Бросок заклинания' && spellContext.context === 'Свет' && spellContext.badge === 'Заклинание' && spellContext.contextKind === 'spell' && spellContext.pool === '10' && spellContext.edge === false && spellContext.dice.length === 0 && spellContext.detail === 'Магия 5 + Чародейство 5 [Мощь]' && spellSetup.options.length === 4 && spellSetup.selected === 'Свет' && spellSetup.force === '5' && spellSetup.maxForce === '10' && spellSetup.limit === 'Предел Мощь 5' && spellSetup.range.includes('Линия прямой видимости, площадное') && spellSetup.area.includes('Сфера радиусом 5 м') && spellSetup.duration.includes('Поддерживаемая') && spellSetup.duration.includes('Каждое поддерживаемое заклинание') && spellSetup.drain.includes('2') && spellSetup.drain.includes('Мощь − 4, минимум 2') && spellSetup.warning === '' && !spellSetup.outcome && spellSetup.placeholder.includes('Пока не брошено'), JSON.stringify({ spellContext, spellSetup }));
  await setValue('#castForce', '10', 'input');
  await sleep(70);
  const spellMaxForce = await readSpellCastUi();
  check('Изменение Мощи пересчитывает радиус области, Истощение и предупреждение о физическом перерасходе', spellMaxForce.force === '10' && spellMaxForce.limit === 'Предел Мощь 10' && spellMaxForce.area.includes('Сфера радиусом 10 м') && spellMaxForce.drain.includes('6') && spellMaxForce.warning.includes('Мощь выше Магии') && spellMaxForce.warning.includes('останется больше 5 успехов') && !spellMaxForce.outcome, JSON.stringify(spellMaxForce));
  const castOptionValue = async name => evaluate(`([...document.querySelectorAll('#castSpellSelect option')].find(option => option.textContent.trim() === ${JSON.stringify(name)})?.value || '')`);
  await setValue('#castSpellSelect', await castOptionValue('Исцеление'), 'change');
  await sleep(70);
  const healContext = await readDiceContextModal();
  const healSpell = await readSpellCastUi();
  check('Выбор «Исцеления» меняет формулу и показывает стабильную длительность, касание и отсутствие области', healContext.context === 'Исцеление' && healContext.pool === '10' && healContext.detail === 'Магия 5 + Чародейство 5 [Мощь]' && healSpell.selected === 'Исцеление' && healSpell.force === '10' && healSpell.range.includes('Касание') && !healSpell.range.includes('площадное') && healSpell.area === '' && healSpell.duration.includes('Стабильная') && healSpell.duration.includes('Удерживайте 10 боевых ходов') && healSpell.drain.includes('6'), JSON.stringify({ healContext, healSpell }));
  await setValue('#castSpellSelect', await castOptionValue('Невидимость'), 'change');
  await sleep(70);
  const invisContext = await readDiceContextModal();
  const invisSpell = await readSpellCastUi();
  check('Выбор «Невидимости» добавляет специализацию «Иллюзии» (+2) и меняет длительность и Истощение', invisContext.context === 'Невидимость' && invisContext.pool === '12' && invisContext.detail === 'Магия 5 + Чародейство 5 + специализация «Иллюзии» 2 [Мощь]' && invisSpell.range.includes('Линия прямой видимости') && invisSpell.area === '' && invisSpell.duration.includes('Поддерживаемая') && invisSpell.drain.includes('8') && invisSpell.limit === 'Предел Мощь 10', JSON.stringify({ invisContext, invisSpell }));
  await setValue('#castSpellSelect', overviewSpellCards.byName['Свет'].uid, 'change');
  await sleep(70);
  await evaluate(`(() => { window.__origRandom = Math.random; Math.random = () => 0.9; document.querySelector('.dice-modal [data-action="roll-dice"]').click(); Math.random = window.__origRandom; })()`);
  await waitFor("!!document.getElementById('spellCastOutcome')", 'spell outcome after overcast roll');
  const overcastRollContext = await readDiceContextModal();
  const overcastRoll = await readSpellCastUi();
  check('Бросок заклинания выводит учтённые успехи, физическое Истощение, радиус области и длительность', overcastRollContext.stats[0] === '10' && overcastRollContext.dice.length === 10 && overcastRoll.outcome?.hitsBefore === '10' && overcastRoll.outcome?.hitsAfter === '10' && overcastRoll.outcome?.drain === '6' && overcastRoll.outcome?.drainNote.includes('физический') && overcastRoll.outcome?.tags.includes('Область: радиус 10 м') && overcastRoll.outcome?.tags.includes('Поддерживаемая') && overcastRoll.outcome?.notes.some(note => note.includes('Предел Мощи уже применён')), JSON.stringify({ overcastRollContext, overcastRoll }));
  await evaluate("document.getElementById('spellCastOutcome')?.scrollIntoView({ block: 'end' })");
  await sleep(120);
  await screenshot('95-overview-spell-cast.png');
  await setValue('#castForce', '5', 'input');
  await sleep(70);
  const loweredForce = await readSpellCastUi();
  check('Смена Мощи после броска сбрасывает старый результат и пересчитывает область и Истощение', !loweredForce.outcome && loweredForce.placeholder.includes('Пока не брошено') && loweredForce.force === '5' && loweredForce.area.includes('Сфера радиусом 5 м') && loweredForce.drain.includes('2') && loweredForce.warning === '', JSON.stringify(loweredForce));
  await evaluate(`(() => { window.__origRandom = Math.random; Math.random = () => 0.9; document.querySelector('.dice-modal [data-action="roll-dice"]').click(); Math.random = window.__origRandom; })()`);
  await waitFor("!!document.getElementById('spellCastOutcome')", 'spell outcome after limited roll');
  const limitedRoll = await readSpellCastUi();
  check('Предел Мощи ограничивает учтённые успехи, а Истощение при непревышении Магии становится оглушающим', limitedRoll.outcome?.hitsBefore === '10' && limitedRoll.outcome?.hitsAfter === '5' && limitedRoll.outcome?.drain === '2' && limitedRoll.outcome?.drainNote.includes('оглушающий') && limitedRoll.outcome?.tags.includes('Область: радиус 5 м') && limitedRoll.outcome?.tags.includes('Поддерживаемая'), JSON.stringify(limitedRoll));
  await click('.dice-modal .modal-footer [data-action="close-modal"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'spell casting modal closed');
  await evaluate("document.querySelector('.overview-spells-panel')?.scrollIntoView({ block: 'start' })");
  await sleep(120);
  await screenshot('96-overview-spells-panel.png');

  // --- Untrained skills: defaulting (−1), specialization suppression and blocked rolls ---
  const setSkillRatingInTable = async (name, value) => {
    await evaluate(`(() => {
      const row = [...document.querySelectorAll('#skillsBody tbody tr.skill-row')].find(item => item.querySelector('.skill-name strong')?.textContent.trim() === ${JSON.stringify(name)});
      const input = row?.querySelector('input[data-key="rating"]');
      if (!input) return;
      input.value = ${JSON.stringify(String(value))};
      input.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await sleep(140);
  };
  await click('#mainNav [data-nav="skills"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Навыки'", 'skills for defaulting');
  await setSkillRatingInTable('Пистолеты', 0);
  const untrainedSkillTable = await evaluate(`(() => {
    const row = [...document.querySelectorAll('#skillsBody tbody tr.skill-row')].find(item => item.querySelector('.skill-name strong')?.textContent.trim() === 'Пистолеты');
    return { pool: row?.querySelector('.skill-pool strong')?.textContent.trim() || '', unit: row?.querySelector('.skill-pool small')?.textContent.trim() || '', note: row?.querySelector('.skill-default-note')?.textContent.replace(/\\s+/g, ' ').trim() || '', special: row?.querySelector('.skill-special')?.textContent.trim() || '' };
  })()`);
  check('Таблица навыков при нулевом рейтинге показывает проверку по умолчанию: 4 кубика, штраф −1 и без специализации', untrainedSkillTable.pool === '4' && untrainedSkillTable.unit === 'куб.' && untrainedSkillTable.note.includes('Штраф −1 за проверку по умолчанию') && untrainedSkillTable.special === '', JSON.stringify(untrainedSkillTable));
  await click('#mainNav [data-nav="overview"]');
  await waitFor("!!document.querySelector('.hero h1')", 'overview for defaulting');
  const untrainedOverview = await evaluate(`(() => {
    const row = [...document.querySelectorAll('.overview-skill-row')].find(node => node.querySelector('.overview-skill-name strong')?.textContent.trim() === 'Пистолеты');
    const weapon = [...document.querySelectorAll('.overview-loadout-item')].find(node => node.querySelector('.overview-loadout-main strong')?.textContent.trim() === 'Арес Лайт Фаер 75');
    const read = node => ({
      action: node?.dataset.action || '', kind: node?.dataset.rollKind || '', pool: node?.dataset.rollPool || '', detail: node?.dataset.rollDetail || '', note: node?.dataset.rollNote || '',
      displayed: (node?.querySelector('.overview-skill-pool strong') || node?.querySelector('.overview-weapon-pool strong'))?.textContent.trim() || '',
      badge: node?.querySelector('.defaulting-badge')?.textContent.trim() || '',
    });
    return { row: read(row), weapon: read(weapon) };
  })()`);
  check('На обзоре отсутствие рейтинга даёт −1 и навыку, и атаке из пистолета, а специализация больше не добавляется', untrainedOverview.row.action === 'roll-pool' && untrainedOverview.row.kind === 'skill' && untrainedOverview.row.pool === '4' && untrainedOverview.row.displayed === '4' && untrainedOverview.row.badge === '−1' && untrainedOverview.row.detail === 'Ловкость 5 + рейтинг 0 − по умолчанию 1' && untrainedOverview.row.note.includes('штраф −1 уже учтён') && untrainedOverview.weapon.action === 'roll-pool' && untrainedOverview.weapon.kind === 'weapon' && untrainedOverview.weapon.pool === '4' && untrainedOverview.weapon.displayed === '4к6' && untrainedOverview.weapon.badge === '−1' && untrainedOverview.weapon.detail === 'Ловкость 5 + Пистолеты 0 − по умолчанию 1' && untrainedOverview.weapon.note.includes('по умолчанию уже учтён'), JSON.stringify(untrainedOverview));
  await evaluate("[...document.querySelectorAll('.overview-skill-row')].find(node => node.querySelector('.overview-skill-name strong')?.textContent.trim() === 'Пистолеты')?.scrollIntoView({ block: 'center' })");
  await sleep(120);
  await screenshot('97-overview-defaulting.png');
  await evaluate(`(() => { const row = [...document.querySelectorAll('.overview-skill-row')].find(node => node.querySelector('.overview-skill-name strong')?.textContent.trim() === 'Пистолеты'); window.__origRandom = Math.random; Math.random = () => 0.9; row.click(); Math.random = window.__origRandom; })()`);
  await waitFor("!!document.getElementById('diceModalTitle')", 'context dice modal from untrained skill');
  const untrainedSkillRoll = await readDiceContextModal();
  check('Клик по навыку без рейтинга действительно бросает 4 кубика с учтённым штрафом по умолчанию', untrainedSkillRoll.context === 'Пистолеты' && untrainedSkillRoll.badge === 'Навык' && untrainedSkillRoll.pool === '4' && untrainedSkillRoll.dice.length === 4 && JSON.stringify(untrainedSkillRoll.stats) === JSON.stringify(['4', '0', '4']) && untrainedSkillRoll.detail === 'Ловкость 5 + рейтинг 0 − по умолчанию 1' && untrainedSkillRoll.note.includes('штраф −1 уже учтён'), JSON.stringify(untrainedSkillRoll));
  await click('.dice-modal .modal-footer [data-action="close-modal"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'untrained skill roll closed');
  await click('#mainNav [data-nav="skills"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Навыки'", 'skills for restoring rating');
  await setSkillRatingInTable('Пистолеты', 4);
  await setSkillRatingInTable('Чародейство', 0);
  const nonDefaultableTable = await evaluate(`(() => {
    const row = [...document.querySelectorAll('#skillsBody tbody tr.skill-row')].find(item => item.querySelector('.skill-name strong')?.textContent.trim() === 'Чародейство');
    return { pool: row?.querySelector('.skill-pool strong')?.textContent.trim() || '', unit: row?.querySelector('.skill-pool small')?.textContent.trim() || '', note: row?.querySelector('.skill-default-note')?.textContent.replace(/\\s+/g, ' ').trim() || '', special: row?.querySelector('.skill-special')?.textContent.trim() || '' };
  })()`);
  check('Навык, который нельзя применять по умолчанию, при нулевом рейтинге показывает запрет вместо пула', nonDefaultableTable.pool === '—' && nonDefaultableTable.unit === 'нельзя' && nonDefaultableTable.note.includes('Нельзя по умолчанию: нужен рейтинг') && nonDefaultableTable.special === '', JSON.stringify(nonDefaultableTable));
  await click('#mainNav [data-nav="overview"]');
  await waitFor("!!document.querySelector('.hero h1')", 'overview for blocked skill');
  const nonDefaultableOverview = await evaluate(`(() => {
    const row = [...document.querySelectorAll('.overview-skill-row')].find(node => node.querySelector('.overview-skill-name strong')?.textContent.trim() === 'Чародейство');
    const spells = [...document.querySelectorAll('.overview-spell-item')];
    return {
      rowAction: row?.dataset.action || '', rowDisabled: Boolean(row?.disabled), rowDisplayed: row?.querySelector('.overview-skill-pool strong')?.textContent.trim() || '', rowUnit: row?.querySelector('.overview-skill-pool small')?.textContent.trim() || '', rowBadge: row?.querySelector('.defaulting-badge')?.textContent.trim() || '',
      disabledSpells: spells.filter(spell => spell.disabled).length, spellCount: spells.length,
      panelText: document.querySelector('.overview-spells-panel .panel-head p')?.textContent.replace(/\\s+/g, ' ').trim() || '',
    };
  })()`);
  check('Навык с запретом по умолчанию не бросается, а панель заклинаний блокируется без изученного Чародейства', nonDefaultableOverview.rowAction === '' && nonDefaultableOverview.rowDisabled && nonDefaultableOverview.rowDisplayed === '—' && nonDefaultableOverview.rowUnit === 'нельзя' && nonDefaultableOverview.rowBadge === '' && nonDefaultableOverview.spellCount === 4 && nonDefaultableOverview.disabledSpells === 4 && nonDefaultableOverview.panelText.includes('нужен навык «Чародейство» с рейтингом 1+') && nonDefaultableOverview.panelText.includes('по умолчанию он не используется'), JSON.stringify(nonDefaultableOverview));
  await evaluate("[...document.querySelectorAll('.overview-skill-row')].find(node => node.querySelector('.overview-skill-name strong')?.textContent.trim() === 'Чародейство')?.scrollIntoView({ block: 'center' })");
  await sleep(120);
  await screenshot('98-overview-blocked-skill.png');
  await click('#mainNav [data-nav="skills"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Навыки'", 'skills for restoring spellcasting');
  await setSkillRatingInTable('Чародейство', 5);
  await click('#mainNav [data-nav="overview"]');
  await waitFor("!!document.querySelector('.hero h1')", 'overview after restoring ratings');

  await evaluate("([...document.querySelectorAll('.stat-tile-roll')].find(tile => tile.querySelector('.stat-label')?.textContent.trim() === 'Уклонение')).click()");
  await waitFor("!!document.getElementById('diceModalTitle')", 'context dice modal from dodge');
  const dodgeRollModal = await readDiceContextModal();
  check('Клик по плитке «Уклонение» бросает защитный пул с формулой Реакция + Интуиция', dodgeRollModal.context === 'Уклонение' && dodgeRollModal.badge === 'Защита' && dodgeRollModal.contextKind === 'defense' && dodgeRollModal.pool === dodgeTile.pool && dodgeRollModal.dice.length === Number(dodgeTile.pool) && dodgeRollModal.detail.includes('Реакция') && dodgeRollModal.detail.includes('Интуиция'), JSON.stringify(dodgeRollModal));
  await click('.dice-modal .modal-footer [data-action="close-modal"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'context dodge roll closed');

  await evaluate("([...document.querySelectorAll('.derived-row-roll')].find(row => row.querySelector('span')?.textContent.trim() === 'Память')).click()");
  await waitFor("!!document.getElementById('diceModalTitle')", 'context dice modal from memory');
  const memoryRollModal = await readDiceContextModal();
  check('Клик по строке «Память» бросает пул Логика + Воля', memoryRollModal.context === 'Память' && memoryRollModal.badge === 'Защита' && memoryRollModal.pool === memoryRow.pool && memoryRollModal.dice.length === Number(memoryRow.pool) && memoryRollModal.detail.includes('Логика') && memoryRollModal.detail.includes('Воля'), JSON.stringify(memoryRollModal));
  await click('.dice-modal .modal-footer [data-action="close-modal"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'context memory roll closed');

  await evaluate(`(() => { const tile = [...document.querySelectorAll('.stat-tile-roll')].find(node => node.querySelector('.stat-label')?.textContent.trim() === 'Инициатива'); window.__origRandom = Math.random; Math.random = () => 0.9; tile.click(); Math.random = window.__origRandom; })()`);
  await waitFor("!!document.getElementById('diceModalTitle')", 'context dice modal from initiative');
  const initiativeRollModal = await readDiceContextModal();
  const initiativeSum = Number(initiativeTile.pool) * 6;
  const initiativeTotal = Number(initiativeTile.base) + initiativeSum;
  check('Клик по инициативе складывает базу и кубики, а не считает успехи как обычный пул', initiativeRollModal.context === 'Инициатива' && initiativeRollModal.micro === 'Инициатива' && initiativeRollModal.badge === 'Инициатива' && initiativeRollModal.contextKind === 'initiative' && initiativeRollModal.pool === initiativeTile.pool && initiativeRollModal.dice.length === Number(initiativeTile.pool) && initiativeRollModal.dice.every(value => value === '6') && JSON.stringify(initiativeRollModal.stats) === JSON.stringify([String(initiativeTotal), String(Number(initiativeTile.base)), `+${initiativeSum}`]) && initiativeRollModal.actionText === 'Бросить инициативу' && !initiativeRollModal.edgeExists, JSON.stringify({ initiativeTile, initiativeRollModal, expected: [String(initiativeTotal), String(Number(initiativeTile.base)), `+${initiativeSum}`] }));
  await click('.dice-modal .modal-footer [data-action="close-modal"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'context initiative roll closed');

  // --- Skills: picker + add + rating ---
  await click('#mainNav [data-nav="skills"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Навыки'", 'skills view');
  check('Навыки: демо-лист содержит 13 строк', await count('#skillsBody tbody tr.skill-row') === 13, `получено ${await count('#skillsBody tbody tr.skill-row')}`);
  const skillDescription = await evaluate(`(() => {
    const details = document.querySelector('#skillsBody .skill-description');
    if (!details) return null;
    const wasClosed = !details.open;
    const text = details.querySelector('p')?.textContent.trim() || '';
    details.querySelector('summary').click();
    return { wasClosed, nowOpen: details.open, text, all: document.querySelectorAll('#skillsBody .skill-description').length };
  })()`);
  check('У навыков есть сворачиваемое описание', skillDescription && skillDescription.wasClosed && skillDescription.nowOpen && skillDescription.text.length > 40 && skillDescription.all === 13, JSON.stringify({ all: skillDescription?.all, wasClosed: skillDescription?.wasClosed, nowOpen: skillDescription?.nowOpen }));
  await screenshot('27-skill-description.png');
  await click('#mainContent [data-action="open-picker"][data-kinds="skill"]');
  await waitFor("!!document.getElementById('pickerSearch')", 'skill picker');
  await setValue('#pickerAttribute', 'charisma', 'change');
  const charismaSkills = await evaluate(`(() => {
    const names = [...document.querySelectorAll('#pickerResults .picker-row-name')].map(item => item.textContent.trim());
    return { count: names.length, hasHacking: names.includes('Хакинг'), hasCon: names.includes('Обман') };
  })()`);
  check('Фильтр по атрибуту сужает список навыков', charismaSkills.count > 0 && !charismaSkills.hasHacking && charismaSkills.hasCon, JSON.stringify(charismaSkills));
  await setValue('#pickerAttribute', 'all', 'change');
  await setValue('#pickerSearch', 'хак');
  const skillResults = await count('#pickerResults .picker-row');
  check('Пикер навыков ищет по русскому названию', skillResults > 0, `совпадений: ${skillResults}`);
  await evaluate(`(() => {
    const row = [...document.querySelectorAll('#pickerResults .picker-row')].find(item => item.querySelector('.picker-row-name')?.textContent.trim() === 'Хакинг');
    if (row) row.click();
    return Boolean(row);
  })()`);
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'picker closed after add');
  check('Навык из пикера добавляется', await count('#skillsBody tbody tr.skill-row') === 14, `получено ${await count('#skillsBody tbody tr.skill-row')}`);
  const skillSet = await evaluate(`(() => {
    const rows = [...document.querySelectorAll('#skillsBody tbody tr.skill-row')];
    const row = rows.find(item => item.textContent.includes('Хакинг'));
    if (!row) return false;
    const input = row.querySelector('input[data-key="rating"]');
    input.value = '3';
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`);
  await sleep(100);
  const hackPool = await evaluate(`(() => {
    const rows = [...document.querySelectorAll('#skillsBody tbody tr.skill-row')];
    const row = rows.find(item => item.textContent.includes('Хакинг'));
    return row ? row.querySelector('.skill-pool strong').textContent.trim() : null;
  })()`);
  check('Рейтинг навыка пересчитывает пул', skillSet && hackPool === '6', `получено ${hackPool}`);

  // --- Character: attributes, derived values, metatype ---
  await click('#mainNav [data-nav="character"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Досье'", 'character view');
  await evaluate(`(() => {
    const el = document.querySelector('[data-num-bind="attributes.reaction"]');
    window.__attributeInputMarker = el;
    el.focus();
    el.value = '5';
    el.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await sleep(80);
  const afterReaction = await evaluate(`(() => {
    const tile = document.querySelector('.summary-strip .summary-box strong');
    return {
      initiative: tile ? tile.textContent.replace(/\\s+/g, ' ').trim() : null,
      stored: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.attributes.reaction,
      sameInput: window.__attributeInputMarker === document.querySelector('[data-num-bind="attributes.reaction"]'),
      stillFocused: document.activeElement === window.__attributeInputMarker,
    };
  })()`);
  check('Атрибут сохраняется и пересчитывает инициативу', afterReaction.stored === 5 && String(afterReaction.initiative).includes('10 + 1к6'), JSON.stringify(afterReaction));
  check('Поле атрибута не пересоздаётся и не теряет фокус', afterReaction.sameInput && afterReaction.stillFocused, JSON.stringify(afterReaction));

  await evaluate("document.getElementById('mainContent').scrollTo({ top: 0 })");
  await sleep(160);
  await click('[data-action="toggle-metatype-menu"]');
  await waitFor("!document.getElementById('metatypeDropdown').hidden", 'metatype dropdown opens');
  check('В выпадающем списке все 36 метатипов и метарас', await count('#metatypeDropdown .meta-option') === 36, `получено ${await count('#metatypeDropdown .meta-option')}`);
  const pixieId = await evaluate("SR_DATA.metatypes.find(item => item.name === 'Пикси').id");
  await evaluate(`(() => {
    const option = document.querySelector('.meta-option[data-metatype-id="${pixieId}"]');
    option.scrollIntoView({ block: 'nearest' });
    option.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
  })()`);
  await sleep(100);
  const pixiePreview = await text('#metaPreview');
  check('При наведении показывается, что даёт метатип', pixiePreview.includes('Пикси') && pixiePreview.includes('Восприятие Астрала') && pixiePreview.includes('Магия'), pixiePreview.slice(0, 220));
  await screenshot('13-metatype-picker.png');
  await click('.meta-option[data-metatype-id="meta-dwarf"]');
  await waitFor("document.getElementById('sideSub').textContent.startsWith('Дварф')", 'dwarf selected');
  const dwarfState = await evaluate(`({ meta: document.getElementById('sideSub').textContent, saved: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.metatype, dropdownHidden: document.getElementById('metatypeDropdown').hidden })`);
  check('Смена метатипа применяется из списка и закрывает его', dwarfState.saved === 'meta-dwarf' && dwarfState.meta.startsWith('Дварф') && dwarfState.dropdownHidden, JSON.stringify(dwarfState));

  // --- Library: tabs, search, adding to the sheet ---
  await click('#mainNav [data-nav="library"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Каталог'", 'library view');
  check('Каталог показывает карточки каталога', await count('.lib-card') > 20, `карточек ${await count('.lib-card')}`);
  await setValue('#librarySearch', 'пистолет');
  const gunSearchCount = await count('.lib-card');
  check('Поиск по библиотеке находит оружие', gunSearchCount > 0 && await evaluate("document.getElementById('libraryResults').textContent.includes('Показано')"), `результатов ${gunSearchCount}`);
  await click('.lib-tab[data-tab="qualities"]');
  await waitFor("document.querySelector('.lib-tab.is-active')?.dataset.tab === 'qualities'", 'quality tab');
  await setValue('#librarySearch', 'счастливчик');
  await waitFor("!!document.querySelector('#libraryResults [data-action=\"picker-add\"]')", 'lucky quality result');
  await click('#libraryResults [data-action="picker-add"]');
  await waitFor("!!document.querySelector('[data-action=\"confirm-add-quality\"]')", 'quality add dialog');
  const qualityDialog = await evaluate(`(() => {
    const modal = document.querySelector('.modal');
    return { description: modal?.querySelector('.modal-text')?.textContent.trim() || '', cost: modal?.querySelector('.badge.acid')?.textContent.trim() || '' };
  })()`);
  check('Перед добавлением качества показано, что оно делает', qualityDialog.description.length > 30, JSON.stringify(qualityDialog));
  await click('[data-action="confirm-add-quality"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'quality add dialog closed');
  const afterQualityAdd = await stored();
  check('Позиция из библиотеки добавляется в лист', afterQualityAdd.character.qualities.length === 6 && afterQualityAdd.character.qualities.some(q => q.name === 'Счастливчик'), `качеств ${afterQualityAdd.character.qualities.length}`);
  await click('#mainNav [data-nav="qualities"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Качества'", 'qualities view');
  check('Качества отображаются в двух колонках', await count('.quality-row') === 6 && await count('.quality-col.positive .quality-row') === 4, `всего ${await count('.quality-row')}`);
  const qualityDescription = await evaluate(`(() => {
    const details = document.querySelector('.quality-row .quality-effect');
    if (!details) return null;
    const wasClosed = !details.open;
    const text = details.querySelector('p')?.textContent.trim() || '';
    details.querySelector('summary').click();
    return { wasClosed, nowOpen: details.open, text, all: document.querySelectorAll('.quality-row .quality-effect').length };
  })()`);
  check('У качеств есть сворачиваемое описание', qualityDescription && qualityDescription.wasClosed && qualityDescription.nowOpen && qualityDescription.text.length > 30 && qualityDescription.all === 6, JSON.stringify({ all: qualityDescription?.all, wasClosed: qualityDescription?.wasClosed, nowOpen: qualityDescription?.nowOpen }));
  await screenshot('28-quality-description.png');

  // --- Gear: armor toggle ---
  await click('#mainNav [data-nav="gear"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Снаряжение'", 'gear view');
  const armorBefore = await evaluate(`document.querySelector('#mainContent .summary-box strong').textContent.replace(/\\s+/g, ' ').trim()`);
  await click('[data-action="toggle-armor"]');
  const armorAfter = await evaluate(`document.querySelector('#mainContent .summary-box strong').textContent.replace(/\\s+/g, ' ').trim()`);
  check('Снятие брони обнуляет её вклад в общий рейтинг', armorBefore.startsWith('12') && armorAfter.startsWith('0'), `${armorBefore} → ${armorAfter}`);
  await click('[data-action="toggle-armor"]');

  // --- Augments: grade and rating mathematics ---
  await click('#mainNav [data-nav="augments"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Импланты и препараты'", 'augments view');
  const augmentResult = await evaluate(`(() => {
    const cards = [...document.querySelectorAll('#mainContent .item-card')];
    const card = cards.find(item => item.querySelector('.item-title')?.textContent.includes('Усилители реакции'));
    if (!card) return { error: 'card missing' };
    const rating = card.querySelector('select[data-key="rating"]');
    rating.value = '2';
    rating.dispatchEvent(new Event('change', { bubbles: true }));
    return { ok: true };
  })()`);
  await sleep(100);
  const augmentAfter = await stored();
  const reactionAug = augmentAfter.character.augments.find(entry => entry.name.includes('Усилители реакции'));
  const essenceAfterRating = await evaluate(`document.querySelector('#mainContent .summary-box strong').textContent.replace(/\\s+/g, ' ').trim()`);
  check('Уровень импланта меняет его Сущность', augmentResult.ok && reactionAug.rating === 2 && Math.abs(reactionAug.unitEssence - 0.6) < 0.0001 && essenceAfterRating.startsWith('5,20'), `unitEssence=${reactionAug?.unitEssence}, essence=${essenceAfterRating}`);
  const reactionAutoChip = await evaluate(`(() => {
    const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.includes('Усилители реакции'));
    const chip = card?.querySelector('.auto-bonus-chip');
    return { text: chip?.textContent.replace(/\\s+/g, ' ').trim() || '', title: chip?.getAttribute('title') || '' };
  })()`);
  check('Смена рейтинга «Усилителей реакции» сразу пересчитывает и подпись авто-бонуса: Реакция +2', reactionAutoChip.text === 'Реакция +2' && reactionAutoChip.title.includes('Усилители реакции'), JSON.stringify(reactionAutoChip));
  const gradeResult = await evaluate(`(() => {
    const cards = [...document.querySelectorAll('#mainContent .item-card')];
    const card = cards.find(item => item.querySelector('.item-title')?.textContent.includes('Усилители реакции'));
    const grade = card.querySelector('select[data-key="grade"]');
    grade.value = 'alpha';
    grade.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`);
  await sleep(100);
  const afterGrade = await stored();
  const reactionAugAlpha = afterGrade.character.augments.find(entry => entry.name.includes('Усилители реакции'));
  const essenceAfterGrade = await evaluate(`document.querySelector('#mainContent .summary-box strong').textContent.replace(/\\s+/g, ' ').trim()`);
  check('Сорт «Альфа» применяет множитель 0,8 к выбранному импланту', gradeResult && reactionAugAlpha.grade === 'alpha' && essenceAfterGrade.startsWith('5,32'), `grade=${reactionAugAlpha?.grade}, essence=${essenceAfterGrade}`);

  // --- Magic: add spell, power points reflected ---
  await click('#mainNav [data-nav="magic"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Магия'", 'magic view');
  const magicBefore = await evaluate(`document.querySelector('.magic-summary strong').textContent.trim()`);
  await click('#mainContent [data-action="open-picker"][data-kinds="spell"]');
  await waitFor("!!document.getElementById('pickerSearch')", 'spell picker');
  await setValue('#pickerSearch', 'нокаут');
  await click('#pickerResults .picker-row');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'spell picker closed');
  const magicAfter = await stored();
  check('Заклинание добавляется из пикера', magicAfter.character.spells.length === 5 && magicAfter.character.spells.some(entry => entry.name === 'Нокаут'), `заклинаний ${magicAfter.character.spells.length}`);
  check('Очки силы адепта считаются по уровням', /^2\s*\/\s*5$/.test(magicBefore), `получено ${magicBefore}`);
  const combatSenseAutoChip = await evaluate(`(() => {
    const row = [...document.querySelectorAll('#mainContent .line-item')].find(item => item.querySelector('.line-item-title')?.textContent.trim() === 'Боевое Чутьё');
    const chip = row?.querySelector('.auto-bonus-chip');
    return { text: chip?.textContent.replace(/\\s+/g, ' ').trim() || '', title: chip?.getAttribute('title') || '' };
  })()`);
  check('У силы адепта «Боевое Чутьё» видно, что она автоматически даёт Уклонение +2к6', combatSenseAutoChip.text === 'Уклонение +2к6' && combatSenseAutoChip.title.includes('Боевое Чутьё'), JSON.stringify(combatSenseAutoChip));

  // --- Track boxes and reload persistence ---
  await click('#mainNav [data-nav="overview"]');
  await waitFor("!!document.querySelector('.hero h1')", 'overview after edits');
  await click('[data-action="track"][data-track="physical"][data-index="2"]');
  const damageAfter = await text('.condition-block .condition-value');
  check('Клетки состояния переключаются', damageAfter.startsWith('3 /'), `получено «${damageAfter}»`);
  await click('[data-action="track"][data-track="physical"][data-index="2"]');
  const damageBack = await text('.condition-block .condition-value');
  check('Повторный клик снимает урон', damageBack.startsWith('2 /'), `получено «${damageBack}»`);

  await send('Page.reload');
  await waitFor("document.readyState === 'complete' && !!document.querySelector('.hero h1')", 'reload persistence');
  const persisted = await stored();
  check('Автосохранение переживает перезагрузку', persisted.character.attributes.reaction === 5 && persisted.character.skills.length === 14 && persisted.character.spells.length === 5, JSON.stringify({ reaction: persisted.character.attributes.reaction, skills: persisted.character.skills.length, spells: persisted.character.spells.length }));

  // --- Export / import round trip ---
  await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DOWNLOADS, eventsEnabled: true });
  await click('[data-action="export"]');
  await waitFor("!!document.getElementById('exportDialogTitle')", 'export filename dialog');
  const exportDialog = await evaluate(`(() => { const input = document.getElementById('exportFileName'); return { title: document.getElementById('exportDialogTitle')?.textContent.trim() || '', value: input?.value || '', focused: document.activeElement === input, hint: document.getElementById('exportFilenameHint')?.textContent.replace(/\\s+/g, ' ').trim() || '', preview: document.getElementById('exportFilenamePreview')?.textContent.replace(/\\s+/g, ' ').trim() || '' }; })()`);
  check('Экспорт открывает окно с именем файла, уникальным именем по умолчанию (персонаж + дата/время) и пояснением про перезапись', exportDialog.title === 'Экспорт листа' && exportDialog.focused && /^shadowrun5-Тихий-Шаг-\d{4}-\d{2}-\d{2}-\d{6}\.json$/.test(exportDialog.value) && exportDialog.hint.includes('не перезапишет старую') && exportDialog.hint.includes('суффикс -2') && exportDialog.preview.includes(exportDialog.value), JSON.stringify(exportDialog));
  await screenshot('106-export-dialog.png');
  await setValue('#exportFileName', 'shadowrun5-Тигр-сессия-12', 'input');
  const exportFilenamePreview = await text('#exportFilenamePreview');
  check('В окне экспорта можно ввести своё имя файла, а расширение .json добавится автоматически', exportFilenamePreview.includes('shadowrun5-Тигр-сессия-12.json'), exportFilenamePreview);
  await click('[data-action="confirm-export"]');
  await waitFor("!document.getElementById('exportDialogTitle')", 'export filename dialog closed');
  const exportedPath = path.join(DOWNLOADS, 'shadowrun5-Тигр-сессия-12.json');
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (fs.existsSync(exportedPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(exportedPath, 'utf8'));
        if (parsed.character) break;
      } catch {}
    }
    await sleep(100);
  }
  let exportOk = false;
  let exported = null;
  if (exportedPath && fs.existsSync(exportedPath)) {
    try {
      exported = JSON.parse(fs.readFileSync(exportedPath, 'utf8'));
      exportOk = exported.app === 'shadowrun5-character-sheet' && exported.character.skills.length === 14;
    } catch {}
  }
  check('Экспорт создаёт JSON листа с выбранным именем, не используя старое имя по умолчанию', exportOk && fs.existsSync(exportedPath) && !fs.existsSync(path.join(DOWNLOADS, 'shadowrun5-Тихий-Шаг.json')), exportedPath);
  await evaluate(`(() => {
    window.__sr5OriginalFetch = window.fetch;
    window.__sr5DirectSave = null;
    window.fetch = async (url, options) => {
      window.__sr5DirectSave = { url: String(url), method: options?.method || '', headers: options?.headers || {}, body: options?.body || '' };
      return new Response(JSON.stringify({ ok: true, path: 'C:/Exports/shadowrun5-Тест.json' }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    };
    window.__SR5_FORCE_DESKTOP_EXPORT__ = true;
    return true;
  })()`);
  await click('[data-action="export"]');
  await waitFor("!!document.getElementById('exportDialogTitle')", 'export filename dialog for desktop save');
  await setValue('#exportFileName', 'shadowrun5-Тигр-лаунчер', 'input');
  await click('[data-action="confirm-export"]');
  await sleep(200);
  const directSaveCall = await evaluate(`(() => {
    const call = window.__sr5DirectSave || {};
    window.fetch = window.__sr5OriginalFetch || window.fetch;
    window.__SR5_FORCE_DESKTOP_EXPORT__ = false;
    let payload = null;
    try { payload = JSON.parse(call.body || 'null'); } catch {}
    return { saved: Boolean(window.__sr5DirectSave), url: call.url || '', method: call.method || '', exportHeader: call.headers?.['X-SR5-Export'] || '', filenameHeader: call.headers?.['X-SR5-Filename'] || '', app: payload?.app || '', filename: payload ? decodeURIComponent(call.headers?.['X-SR5-Filename'] || '') : '', toast: [...document.querySelectorAll('.toast')].map(node => node.textContent.trim()).join(' | ') };
  })()`);
  check('В лаунчере экспорт сохраняет JSON напрямую через локальный сервер, без системного диалога, под выбранным именем', directSaveCall.saved && directSaveCall.url === '/__save-json' && directSaveCall.method === 'POST' && directSaveCall.exportHeader === '1' && directSaveCall.filename === 'shadowrun5-Тигр-лаунчер.json' && directSaveCall.app === 'shadowrun5-character-sheet' && directSaveCall.toast.includes('Лист сохранён: C:/Exports/shadowrun5-Тест.json'), JSON.stringify(directSaveCall));
  if (exportOk) {
    exported.character.name = 'Импорт Тест';
    const importPath = path.join(DOWNLOADS, 'import-test.json');
    fs.writeFileSync(importPath, JSON.stringify(exported, null, 2), 'utf8');
    const nameBeforeImport = await text('.hero h1');
    const openImportPreview = async () => {
      const documentNode = await send('DOM.getDocument', { depth: 0 });
      const fileInput = await send('DOM.querySelector', { nodeId: documentNode.root.nodeId, selector: '#importFile' });
      await send('DOM.setFileInputFiles', { nodeId: fileInput.nodeId, files: [importPath] });
      await sleep(350);
      if (!(await evaluate("!!document.getElementById('importPreviewTitle')"))) {
        await evaluate("document.getElementById('importFile').dispatchEvent(new Event('change', { bubbles: true }))");
        await sleep(350);
      }
      await waitFor("!!document.getElementById('importPreviewTitle')", 'import preview modal');
    };
    await openImportPreview();
    const importPreview = await evaluate(`(() => ({
      title: document.getElementById('importPreviewTitle')?.textContent.trim() || '',
      name: document.querySelector('.import-preview-card h3')?.textContent.trim() || '',
      current: document.querySelector('.import-preview-current')?.textContent.replace(/\\s+/g, ' ').trim() || '',
      stats: [...document.querySelectorAll('.import-preview-stat')].map(node => node.textContent.replace(/\\s+/g, ' ').trim()),
      buttons: [...document.querySelectorAll('.import-preview-actions button')].map(node => node.textContent.replace(/\\s+/g, ' ').trim()),
      currentUnchanged: document.querySelector('.hero h1')?.textContent.trim() === ${JSON.stringify(nameBeforeImport)},
      optionHelp: document.querySelector('.import-preview-options')?.textContent.replace(/\\s+/g, ' ').trim() || '',
    }))()`);
    check('Перед импортом показывается предпросмотр с именем, составом листа и вариантами замены/копии; текущий лист ещё не изменён', importPreview.title === 'Импорт листа' && importPreview.name === 'Импорт Тест' && importPreview.current.includes(nameBeforeImport) && importPreview.stats.length === 5 && importPreview.stats.some(text => text.includes('Навыки')) && importPreview.buttons.includes('Заменить лист') && importPreview.buttons.includes('Импортировать копией') && importPreview.optionHelp.includes('сохранить текущий лист') && importPreview.currentUnchanged, JSON.stringify(importPreview));
    await click('[data-action="confirm-import-replace"]');
    await waitFor("!document.getElementById('importPreviewTitle') && document.querySelector('.hero h1')?.textContent.trim() === 'Импорт Тест'", 'import applied after confirmation');
    const importedName = await text('.hero h1');
    const importToast = await evaluate("[...document.querySelectorAll('.toast')].map(node => node.textContent.replace(/\\s+/g, ' ').trim()).join(' | ')");
    check('Импорт JSON заменяет лист только после подтверждения и оставляет кнопку отмены', importedName === 'Импорт Тест' && importToast.includes('Лист импортирован: Импорт Тест') && importToast.includes('Отменить'), JSON.stringify({ importedName, importToast }));
    await click('.toast.has-action [data-action="undo-last"]');
    await waitFor(`document.querySelector('.hero h1')?.textContent.trim() === ${JSON.stringify(nameBeforeImport)}`, 'import undo restored previous sheet');
    const afterImportUndo = await evaluate(`({ name: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.name, nameInView: document.querySelector('.hero h1')?.textContent.trim() || '' })`);
    check('Отмена импорта возвращает прежний лист целиком', afterImportUndo.name === nameBeforeImport && afterImportUndo.nameInView === nameBeforeImport, JSON.stringify(afterImportUndo));
    await openImportPreview();
    const latestJsonMtime = () => Math.max(0, ...fs.readdirSync(DOWNLOADS).filter(name => name.endsWith('.json')).map(name => fs.statSync(path.join(DOWNLOADS, name)).mtimeMs));
    const downloadMtimeBeforeCopy = latestJsonMtime();
    await click('[data-action="confirm-import-copy"]');
    await waitFor("!document.getElementById('importPreviewTitle') && document.querySelector('.hero h1')?.textContent.trim() === 'Импорт Тест'", 'import as copy applied');
    await sleep(350);
    const importCopy = await evaluate(`({ toast: [...document.querySelectorAll('.toast')].map(node => node.textContent.replace(/\\s+/g, ' ').trim()).join(' | '), name: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.name })`);
    const downloadMtimeAfterCopy = latestJsonMtime();
    check('«Импортировать копией» сначала сохраняет текущий лист в JSON, затем открывает импортированный', importCopy.name === 'Импорт Тест' && importCopy.toast.includes('текущий сохранён в файл') && downloadMtimeAfterCopy > downloadMtimeBeforeCopy, JSON.stringify({ importCopy, downloadMtimeBeforeCopy, downloadMtimeAfterCopy }));
  }

  // --- P0 data-safety: Undo for resets/deletions, new-sheet undo, persistent save error banner ---
  await evaluate("document.querySelectorAll('.toast').forEach(node => node.remove())");
  await click('[data-action="track"][data-track="physical"][data-index="5"]');
  const physicalBeforeReset = await evaluate("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.conditions.physical");
  await evaluate("document.querySelectorAll('.toast').forEach(node => node.remove())");
  await click('[data-action="reset-damage"]');
  const resetUndo = await evaluate(`(() => ({ physical: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.conditions.physical, undo: Boolean(document.querySelector('.toast.has-action [data-action="undo-last"]')) }))()`);
  check('Сброс урона показывает кнопку «Отменить», а не оставляет пользователя без выхода', resetUndo.physical === 0 && physicalBeforeReset > 0 && resetUndo.undo, JSON.stringify({ physicalBeforeReset, resetUndo }));
  await click('.toast.has-action [data-action="undo-last"]');
  await sleep(100);
  const physicalAfterUndo = await evaluate("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.conditions.physical");
  check('Отмена сброса урона возвращает прежние клетки состояния', physicalAfterUndo === physicalBeforeReset, JSON.stringify({ physicalBeforeReset, physicalAfterUndo }));
  await evaluate("document.querySelectorAll('.toast').forEach(node => node.remove())");
  await click('#mainNav [data-nav="contacts"]');
  await waitFor("!!document.querySelector('[data-action=\"remove-contact\"]')", 'contacts for delete undo');
  const contactCountBeforeDelete = await evaluate("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.contacts.length");
  await click('[data-action="remove-contact"]');
  await sleep(100);
  const contactDelete = await evaluate(`(() => ({ count: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.contacts.length, undo: Boolean(document.querySelector('.toast.has-action [data-action="undo-last"]')) }))()`);
  check('Удаление контакта показывает «Отменить» и уменьшает список', contactCountBeforeDelete > 0 && contactDelete.count === contactCountBeforeDelete - 1 && contactDelete.undo, JSON.stringify({ contactCountBeforeDelete, contactDelete }));
  await click('.toast.has-action [data-action="undo-last"]');
  await sleep(100);
  const contactCountAfterDeleteUndo = await evaluate("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.contacts.length");
  check('Отмена удаления контакта возвращает запись', contactCountAfterDeleteUndo === contactCountBeforeDelete, JSON.stringify({ contactCountBeforeDelete, contactCountAfterDeleteUndo }));
  await evaluate("document.querySelectorAll('.toast').forEach(node => node.remove())");
  await click('#mainNav [data-nav="overview"]');
  await waitFor("!!document.querySelector('.hero h1')", 'overview before new-sheet undo');
  await click('.sidebar-actions [data-action="new-character"]');
  await waitFor("!!document.getElementById('newCharTitle')", 'new-sheet modal for undo');
  await click('[data-action="new-blank"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание по приоритетам'", 'blank sheet for undo');
  const newSheetUndo = await evaluate(`(() => ({ name: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.name, completed: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.creation.completed, undo: Boolean(document.querySelector('.toast.has-action [data-action="undo-last"]')) }))()`);
  check('Новый лист создаётся в режиме создания и показывает «Отменить»', newSheetUndo.name === '' && newSheetUndo.completed === false && newSheetUndo.undo, JSON.stringify(newSheetUndo));
  await click('.toast.has-action [data-action="undo-last"]');
  await waitFor("document.querySelector('.hero h1')?.textContent.trim() === 'Импорт Тест'", 'new-sheet undo restored imported sheet');
  const newSheetAfterUndo = await evaluate(`(() => ({ name: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.name, completed: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.creation.completed, heading: document.querySelector('.hero h1')?.textContent.trim() || '' }))()`);
  check('Отмена нового листа возвращает прежний лист и его игровой режим', newSheetAfterUndo.name === 'Импорт Тест' && newSheetAfterUndo.completed === true && newSheetAfterUndo.heading === 'Импорт Тест', JSON.stringify(newSheetAfterUndo));
  await evaluate("document.querySelectorAll('.toast').forEach(node => node.remove())");
  await evaluate("window.__origStorageSetItem = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new DOMException('QuotaExceededError'); }; true");
  await click('[data-action="track"][data-track="physical"][data-index="0"]');
  const saveFailure = await evaluate(`(() => { const banner = document.getElementById('saveErrorBanner'); const pill = document.getElementById('savePill'); return { hidden: banner?.hidden ?? true, text: banner?.textContent.replace(/\\s+/g, ' ').trim() || '', button: banner?.querySelector('[data-action="export"]')?.textContent.trim() || '', pillError: Boolean(pill?.classList.contains('is-error')), pillText: document.getElementById('saveText')?.textContent.trim() || '' }; })()`);
  check('При ошибке сохранения появляется постоянный баннер с кнопкой «Экспортировать сейчас», а индикатор сохранения сообщает об ошибке', saveFailure.hidden === false && saveFailure.text.includes('Изменения не сохраняются') && saveFailure.button === 'Экспортировать сейчас' && saveFailure.pillError && saveFailure.pillText === 'Не сохраняется', JSON.stringify(saveFailure));
  await evaluate("Storage.prototype.setItem = window.__origStorageSetItem; delete window.__origStorageSetItem; true");
  await click('[data-action="reset-damage"]');
  await sleep(120);
  const saveRecovered = await evaluate(`(() => { const banner = document.getElementById('saveErrorBanner'); return { hidden: banner?.hidden ?? true, pillError: Boolean(document.getElementById('savePill')?.classList.contains('is-error')), pillText: document.getElementById('saveText')?.textContent.trim() || '' }; })()`);
  check('После успешного сохранения баннер ошибки исчезает', saveRecovered.hidden === true && saveRecovered.pillError === false && saveRecovered.pillText === 'Сохранено', JSON.stringify(saveRecovered));
  for (let index = consoleMessages.length - 1; index >= 0; index -= 1) {
    if (consoleMessages[index].text.includes('Не удалось сохранить лист')) consoleMessages.splice(index, 1);
  }
  await evaluate("document.querySelectorAll('.toast').forEach(node => node.remove())");

  // --- Fresh demo for final screenshots ---
  await reloadToDemo();
  await screenshot('01-overview.png');

  await click('#mainNav [data-nav="character"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Досье'", 'character screenshot');
  await screenshot('02-character.png');

  await click('#mainNav [data-nav="skills"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Навыки'", 'skills screenshot');
  await screenshot('03-skills.png');
  const skillsRollButton = await evaluate(`(() => {
    const rows = [...document.querySelectorAll('#skillsBody tr.skill-row')];
    const row = rows.find(item => item.querySelector('.skill-name strong')?.textContent.trim() === 'Скрытность');
    const button = row?.querySelector('.skill-roll-btn');
    return {
      rows: rows.length, buttons: document.querySelectorAll('#skillsBody .skill-roll-btn').length,
      action: button?.dataset.action || '', kind: button?.dataset.rollKind || '', pool: button?.dataset.rollPool || '',
      shownPool: row?.querySelector('.skill-pool strong')?.textContent.trim() || '', label: button?.dataset.rollLabel || '',
      detail: button?.dataset.rollDetail || '', text: button?.textContent.replace(/\\s+/g, ' ').trim() || '', disabled: button?.disabled ?? null,
    };
  })()`);
  check('В таблице навыков у каждой строки есть кнопка «Бросить», и она использует тот же пул, что показан в строке', skillsRollButton.rows > 0 && skillsRollButton.buttons === skillsRollButton.rows && skillsRollButton.action === 'roll-pool' && skillsRollButton.kind === 'skill' && skillsRollButton.pool === skillsRollButton.shownPool && skillsRollButton.text === 'Бросить' && skillsRollButton.disabled === false && skillsRollButton.label.includes('Скрытность') && skillsRollButton.detail.includes('Ловкость'), JSON.stringify(skillsRollButton));
  await evaluate(`(() => { const row = [...document.querySelectorAll('#skillsBody tr.skill-row')].find(item => item.querySelector('.skill-name strong')?.textContent.trim() === 'Скрытность'); row?.querySelector('.skill-roll-btn')?.click(); return Boolean(row); })()`);
  await waitFor("!!document.getElementById('diceModalTitle')", 'skill roll from skills table');
  const skillTableRoll = await readDiceContextModal();
  check('Кнопка в строке навыка открывает контекстный бросок с пулом, подписью и формулой', skillTableRoll.contextKind === 'skill' && skillTableRoll.context.includes('Скрытность') && skillTableRoll.pool === skillsRollButton.pool && skillTableRoll.detail.includes('Ловкость') && skillTableRoll.badge === 'Навык', JSON.stringify(skillTableRoll));
  await click('.dice-modal .modal-footer [data-action="close-modal"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'skill table roll modal closed');

  await click('#mainNav [data-nav="library"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Каталог'", 'library screenshot');
  await screenshot('04-library.png');

  await click('#mainNav [data-nav="augments"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Импланты и препараты'", 'augments screenshot');
  await screenshot('05-augments.png');

  await click('#mainNav [data-nav="magic"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Магия'", 'magic screenshot');
  await screenshot('06-magic.png');

  await click('#mainNav [data-nav="gear"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Снаряжение'", 'gear screenshot');
  await screenshot('07-gear.png');
  const weaponRollButton = await evaluate(`(() => {
    const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.includes('Арес Лайт Фаер 75'));
    const button = card?.querySelector('.weapon-pool-row .skill-roll-btn');
    return { exists: Boolean(button), action: button?.dataset.action || '', kind: button?.dataset.rollKind || '', pool: button?.dataset.rollPool || '', label: button?.dataset.rollLabel || '', detail: button?.dataset.rollDetail || '', note: button?.dataset.rollNote || '', shownPool: card?.querySelector('.weapon-pool-row strong')?.textContent.replace('к6', '') || '', text: button?.textContent.replace(/\\s+/g, ' ').trim() || '', disabled: button?.disabled ?? null };
  })()`);
  check('В карточке оружия в «Снаряжении» есть кнопка «Бросить» с пулом навыка и формулы', weaponRollButton.exists && weaponRollButton.action === 'roll-pool' && weaponRollButton.kind === 'weapon' && weaponRollButton.pool === weaponRollButton.shownPool && weaponRollButton.label === 'Атака: Арес Лайт Фаер 75' && weaponRollButton.detail.includes('Пистолеты') && weaponRollButton.text === 'Бросить' && weaponRollButton.disabled === false, JSON.stringify(weaponRollButton));
  await evaluate(`(() => { const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.includes('Арес Лайт Фаер 75')); card?.querySelector('.weapon-pool-row .skill-roll-btn')?.click(); return Boolean(card); })()`);
  await waitFor("!!document.getElementById('diceModalTitle')", 'weapon roll from gear card');
  const weaponCardRollModal = await readDiceContextModal();
  check('Кнопка в карточке оружия открывает контекстный бросок атаки с пулом и формулой', weaponCardRollModal.contextKind === 'weapon' && weaponCardRollModal.context === 'Атака: Арес Лайт Фаер 75' && weaponCardRollModal.badge === 'Оружие' && weaponCardRollModal.pool === weaponRollButton.pool && weaponCardRollModal.detail.includes('Пистолеты'), JSON.stringify(weaponCardRollModal));
  await click('.dice-modal .modal-footer [data-action="close-modal"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'weapon roll modal closed');
  const multilineNote = await evaluate(`(() => {
    const area = document.querySelector('#mainContent textarea.note-input');
    if (!area) return null;
    const original = area.value;
    area.value = 'Первая строка длинной заметки оружия.\\nВторая строка: обвес, боеприпасы и кобура.\\nТретья строка: напоминание мастеру.';
    area.dispatchEvent(new Event('input', { bubbles: true }));
    const first = { tag: area.tagName, value: area.value, height: Math.round(area.getBoundingClientRect().height), scrollHeight: area.scrollHeight, clientHeight: area.clientHeight, rows: area.rows };
    area.value = original;
    area.dispatchEvent(new Event('input', { bubbles: true }));
    return { ...first, restored: area.value === original, restoredHeight: Math.round(area.getBoundingClientRect().height) };
  })()`);
  check('Заметки в карточках стали многострочными textarea и автоматически растут под длинный текст', multilineNote && multilineNote.tag === 'TEXTAREA' && multilineNote.rows === 1 && multilineNote.value.includes('Вторая строка') && multilineNote.value.includes('Третья строка') && multilineNote.height > 50 && multilineNote.clientHeight >= multilineNote.scrollHeight - 2 && multilineNote.restored && multilineNote.restoredHeight < multilineNote.height, JSON.stringify(multilineNote));

  // --- Creation: priority matrix and live counters ---
  await click('#mainNav [data-nav="creation"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание по приоритетам'", 'creation view');
  check('Создание: видны 25 ячеек приоритетов и 6 типов персонажа', await count('.priority-option') === 25 && await count('.creation-type') === 6, `ячеек ${await count('.priority-option')}, типов ${await count('.creation-type')}`);
  check('Недоступный приоритет метатипа заблокирован', await evaluate("document.querySelector('.priority-option[data-category=\"metatype\"][data-level=\"E\"]').disabled === true"));
  await click('.priority-option[data-category="attributes"][data-level="A"]');
  const attributesPlan = await evaluate("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.creation.priorities");
  check('Приоритет A в атрибутах сохраняется', attributesPlan.attributes === 'A', JSON.stringify(attributesPlan));
  await click('.priority-option[data-category="skills"][data-level="A"]');
  const swappedPlan = await evaluate("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.creation.priorities");
  check('Занятая буква приоритета переносится в другую колонку без дубля', swappedPlan.skills === 'A' && swappedPlan.attributes === null, JSON.stringify(swappedPlan));
  await click('.priority-option[data-category="attributes"][data-level="A"]');
  await click('.priority-option[data-category="skills"][data-level="B"]');
  await click('.priority-option[data-category="magic"][data-level="C"]');
  await click('.priority-option[data-category="metatype"][data-level="D"]');
  await click('.priority-option[data-category="resources"][data-level="E"]');
  const fullPlan = await evaluate(`(() => {
    const p = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.creation.priorities;
    return { p, countersOnCreation: document.querySelectorAll('[data-budget]').length };
  })()`);
  check('Все пять приоритетов назначены без повторов', ['A','B','C','D','E'].every(level => Object.values(fullPlan.p).includes(level)) && fullPlan.p.attributes === 'A' && fullPlan.p.skills === 'B' && fullPlan.p.magic === 'C' && fullPlan.p.metatype === 'D' && fullPlan.p.resources === 'E', JSON.stringify(fullPlan.p));
  check('Счётчики убраны со вкладки «Создание»', fullPlan.countersOnCreation === 0);
  await click('#mainNav [data-nav="character"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Досье'", 'character with compact counters');
  const compactCounters = await evaluate(`(() => {
    const cards = {};
    for (const el of document.querySelectorAll('#characterCounters [data-budget]')) {
      cards[el.dataset.budget] = { used: el.dataset.budgetUsed, limit: el.dataset.budgetLimit, cls: el.className };
    }
    return { count: document.querySelectorAll('#characterCounters .compact-budget').length, cards, fullCards: document.querySelectorAll('#mainContent .budget-card').length };
  })()`);
  check('Счётчики распределения находятся на вкладке «Персонаж» и компактны', compactCounters.count === 6 && compactCounters.fullCards === 0, JSON.stringify(compactCounters));
  check('Компактный счётчик атрибутов показывает 19/24', compactCounters.cards.attributes.used === '19' && compactCounters.cards.attributes.limit === '24' && compactCounters.cards.attributes.cls.includes('is-under'), JSON.stringify(compactCounters.cards.attributes));
  check('Счётчик спец. атрибутов учитывает Магию, Грань и приоритет метатипа', compactCounters.cards.sap.used === '4' && compactCounters.cards.sap.limit === '0' && compactCounters.cards.sap.cls.includes('is-over'), JSON.stringify(compactCounters.cards.sap));
  check('Счётчики умений и ресурсов ловят перерасход', compactCounters.cards.skills.used === '62' && compactCounters.cards.skills.limit === '36' && compactCounters.cards.skills.cls.includes('is-over') && compactCounters.cards.resources.used === '28050' && compactCounters.cards.resources.limit === '6000' && compactCounters.cards.resources.cls.includes('is-over'), JSON.stringify({ skills: compactCounters.cards.skills, resources: compactCounters.cards.resources }));
  check('Счётчик знаний считает отдельный бюджет (Логика + Интуиция) × 2', compactCounters.cards.knowledge?.used === '0' && compactCounters.cards.knowledge?.limit === '14' && compactCounters.cards.knowledge?.cls.includes('is-under'), JSON.stringify(compactCounters.cards.knowledge));
  await evaluate("document.querySelector('.character-counters-panel').scrollIntoView({ block: 'center' })");
  await sleep(250);
  await screenshot('14-character-counters.png');
  await click('#mainNav [data-nav="creation"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание по приоритетам'", 'creation view for conversion');
  await setValue('[data-num-bind="creation.karmaToNuyen"]', '5', 'change');
  check('План выводит предупреждения о перерасходе', await count('#creationWarnings .warning-box') === 1 && (await text('#creationWarnings')).includes('превышены'));
  await screenshot('12-creation.png');
  await click('#mainNav [data-nav="character"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Досье'", 'character after conversion');
  const conversionResult = await evaluate(`(() => {
    const el = document.querySelector('[data-budget="resources"]');
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.creation;
    return { limit: el.dataset.budgetLimit, conversion: c.karmaToNuyen };
  })()`);
  check('Обмен Кармы на нюйены увеличивает бюджет ресурсов', conversionResult.limit === '16000' && conversionResult.conversion === 5, JSON.stringify(conversionResult));
  await click('#mainNav [data-nav="creation"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание по приоритетам'", 'creation view before reset');
  await click('[data-action="reset-creation-plan"]');
  const clearedPlan = await evaluate("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.creation");
  check('Сброс очищает приоритеты и обмен Кармы', clearedPlan.karmaToNuyen === 0 && Object.values(clearedPlan.priorities).every(value => value === null), JSON.stringify(clearedPlan));
  check('В обычном режиме «Приоритеты» блок «Карма на создание» остаётся на месте', await evaluate("Boolean(document.querySelector('.karma-breakdown')) && document.querySelector('[data-num-bind=\"creation.karmaToNuyen\"]') && document.getElementById('mainContent').innerText.includes('Карма на создание')"));

  // --- New sheet: method choice and "Всего Десять" (Run Faster) ---
  await click('.sidebar-actions [data-action="new-character"]');
  await waitFor("!!document.getElementById('newCharTitle')", 'new character modal with creation methods');
  const creationMethods = await evaluate(`(() => {
    const inputs = [...document.querySelectorAll('input[name="newCharacterMethod"]')];
    const checked = inputs.find(input => input.checked);
    return {
      count: inputs.length,
      values: inputs.map(input => input.value),
      labels: [...document.querySelectorAll('.creation-method-option-body strong')].map(node => node.textContent.trim()),
      checked: checked?.value || '',
      lock: document.querySelector('.creation-method-lock')?.textContent.trim() || '',
      exportButton: [...document.querySelectorAll('#modalRoot .modal-footer button')].map(node => node.textContent.replace(/\\s+/g, ' ').trim()).find(text => text.includes('Экспортировать текущий')) || '',
      navItems: document.querySelectorAll('#mainNav .nav-item').length,
    };
  })()`);
  check('Окно нового листа предлагает выбрать способ создания, не добавляя пункты в меню, и позволяет экспортировать текущий лист прямо из окна', creationMethods.count === 4 && creationMethods.values.includes('priority') && creationMethods.values.includes('sum10') && creationMethods.values.includes('pointbuy') && creationMethods.values.includes('life') && creationMethods.labels.includes('Всего Десять') && creationMethods.labels.includes('Покупка за Очки') && creationMethods.labels.includes('Модули Жизни') && creationMethods.checked === 'priority' && creationMethods.lock.includes('нельзя поменять') && creationMethods.exportButton === 'Экспортировать текущий' && creationMethods.navItems === 19, JSON.stringify(creationMethods));
  await click('[data-action="export-from-new-sheet"]');
  await waitFor("!!document.getElementById('exportDialogTitle')", 'export filename dialog from new-sheet modal');
  const exportFromNewSheet = await evaluate(`(() => ({ title: document.getElementById('exportDialogTitle')?.textContent.trim() || '', name: document.getElementById('exportFileName')?.value || '', buttons: [...document.querySelectorAll('#modalRoot .modal-footer button')].map(node => node.textContent.replace(/\\s+/g, ' ').trim()) }))()`);
  check('«Экспортировать текущий» открывает выбор имени файла, а не сохраняет молча под старым именем', exportFromNewSheet.title === 'Экспорт листа' && /^shadowrun5-.*-\d{4}-\d{2}-\d{2}-\d{6}\.json$/.test(exportFromNewSheet.name) && exportFromNewSheet.buttons.includes('Сохранить JSON') && exportFromNewSheet.buttons.includes('Отмена'), JSON.stringify(exportFromNewSheet));
  await click('[data-action="export-cancel"]');
  await waitFor("!!document.getElementById('newCharTitle')", 'new-sheet modal restored after cancelling export');
  check('Отмена выбора имени возвращает в окно нового листа, не теряя выбор способа создания', await evaluate("!!document.getElementById('newCharTitle') && document.querySelectorAll('input[name=\"newCharacterMethod\"]').length === 4"));
  await evaluate("document.querySelectorAll('.toast').forEach(node => node.remove())");
  await screenshot('43-new-sheet-methods.png');
  await click('input[name="newCharacterMethod"][value="sum10"]');
  await click('[data-action="new-blank"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание по приоритетам'", 'Sum-to-Ten creation view');
  const sum10Start = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.creation;
    const points = document.getElementById('priorityPoints');
    return { method: c.method, title: document.querySelector('.view-title')?.textContent.trim() || '', note: document.querySelector('.creation-method-note')?.textContent.replace(/\\s+/g, ' ').trim() || '', pointsText: points?.textContent.replace(/\\s+/g, ' ').trim() || '', spent: points?.dataset.prioritySpent || '', budget: points?.dataset.priorityBudget || '', sub: document.querySelector('.priority-option[data-category="attributes"][data-level="A"] .priority-sub')?.textContent.trim() || '' };
  })()`);
  check('Можно создать лист «Всего Десять»: способ сохранён, видны бюджет 0 / 10 и цена букв', sum10Start.method === 'sum10' && sum10Start.note.includes('Всего Десять') && sum10Start.spent === '0' && sum10Start.budget === '10' && sum10Start.pointsText.includes('0 / 10') && sum10Start.sub.startsWith('4 очк.'), JSON.stringify(sum10Start));
  const sum10Karma = await evaluate(`(() => {
    const root = document.getElementById('mainContent');
    const marks = root.innerText.match(/Карма|Кармы|Карму|Кармой/g) || [];
    return { breakdown: Boolean(root.querySelector('.karma-breakdown')), conversion: Boolean(root.querySelector('[data-num-bind="creation.karmaToNuyen"]')), heading: [...root.querySelectorAll('h2')].map(node => node.textContent.trim()).find(text => text.includes('Карма на создание')) || '', mentions: marks.length };
  })()`);
  check('В «Всего Десять» блок «Карма на создание» остаётся, как требует Run Faster', sum10Karma.breakdown && sum10Karma.conversion && sum10Karma.heading.includes('Карма на создание') && sum10Karma.mentions > 0, JSON.stringify(sum10Karma));
  await click('.priority-option[data-category="attributes"][data-level="A"]');
  await click('.priority-option[data-category="skills"][data-level="A"]');
  const sum10Repeats = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.creation;
    const points = document.getElementById('priorityPoints');
    return { p: c.priorities, spent: points?.dataset.prioritySpent || '', text: points?.textContent.replace(/\\s+/g, ' ').trim() || '', next: Boolean(document.querySelector('.priority-next-step')) };
  })()`);
  check('В режиме «Всего Десять» одна буква A может стоять в двух категориях, очки суммируются', sum10Repeats.p.attributes === 'A' && sum10Repeats.p.skills === 'A' && sum10Repeats.spent === '8' && sum10Repeats.text.includes('8 / 10') && !sum10Repeats.next, JSON.stringify(sum10Repeats));
  await click('.priority-option[data-category="magic"][data-level="C"]');
  check('10 очков при трёх категориях ещё не завершают выбор — нужны все пять', await evaluate("document.getElementById('priorityPoints')?.dataset.prioritySpent === '10' && !document.querySelector('.priority-next-step')"));
  await click('.priority-option[data-category="metatype"][data-level="E"]');
  await click('.priority-option[data-category="resources"][data-level="E"]');
  const sum10Complete = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.creation;
    const points = document.getElementById('priorityPoints');
    return { p: c.priorities, spent: points?.dataset.prioritySpent || '', next: Boolean(document.querySelector('.priority-next-step')), warnings: [...document.querySelectorAll('#creationWarnings .warning-box')].map(node => node.textContent.replace(/\\s+/g, ' ').trim()).join(' | ') };
  })()`);
  check('Ровно 10 очков и все 5 категорий завершают «Всего Десять»', sum10Complete.spent === '10' && sum10Complete.next && sum10Complete.p.metatype === 'E' && sum10Complete.p.resources === 'E' && !sum10Complete.warnings.includes('Очки приоритетов превышены'), JSON.stringify(sum10Complete));
  await click('.priority-option[data-category="skills"][data-level="D"]');
  const sum10Under = await evaluate(`(() => {
    const points = document.getElementById('priorityPoints');
    return { spent: points?.dataset.prioritySpent || '', next: Boolean(document.querySelector('.priority-next-step')), warnings: [...document.querySelectorAll('#creationWarnings .warning-box')].map(node => node.textContent.replace(/\\s+/g, ' ').trim()).join(' | ') };
  })()`);
  check('Если все пять категорий заняты, но потрачено меньше 10 очков, план не завершён и видно, сколько осталось', sum10Under.spent === '7' && !sum10Under.next && sum10Under.warnings.includes('Осталось 3 очков приоритетов'), JSON.stringify(sum10Under));
  await click('.priority-option[data-category="skills"][data-level="A"]');
  check('Возврат навыков на A снова даёт ровно 10 очков и завершает «Всего Десять»', await evaluate("document.getElementById('priorityPoints')?.dataset.prioritySpent === '10' && Boolean(document.querySelector('.priority-next-step'))"));
  await evaluate("document.querySelectorAll('.toast').forEach(node => node.remove()); document.getElementById('priorityPanel')?.scrollIntoView({ block: 'start' })");
  await sleep(150);
  await screenshot('41-sum-to-ten.png');
  await click('.priority-option[data-category="resources"][data-level="A"]');
  const sum10Over = await evaluate(`(() => {
    const points = document.getElementById('priorityPoints');
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.creation;
    return { spent: points?.dataset.prioritySpent || '', className: points?.className || '', next: Boolean(document.querySelector('.priority-next-step')), warnings: [...document.querySelectorAll('#creationWarnings .warning-box')].map(node => node.textContent.replace(/\\s+/g, ' ').trim()).join(' | '), p: c.priorities };
  })()`);
  check('Превышение 10 очков «Всего Десять» подсвечивается и не завершает план', sum10Over.spent === '14' && sum10Over.className.includes('is-over') && !sum10Over.next && sum10Over.warnings.includes('Очки приоритетов превышены на 4'), JSON.stringify(sum10Over));
  await click('.priority-option[data-category="resources"][data-level="E"]');
  check('Возврат ресурсов на бесплатный E снова завершает «Всего Десять»', await evaluate("document.getElementById('priorityPoints')?.dataset.prioritySpent === '10' && Boolean(document.querySelector('.priority-next-step'))"));

  // --- Point Buy (Run Faster, pp. 73–74): 800 Karma ledger ---
  await click('.sidebar-actions [data-action="new-character"]');
  await waitFor("!!document.getElementById('newCharTitle')", 'Point Buy new-sheet modal');
  await click('input[name="newCharacterMethod"][value="pointbuy"]');
  await click('[data-action="new-blank"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание: Покупка за Очки'", 'Point Buy creation view');
  const pointBuyStart = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.creation;
    const budget = document.getElementById('pointBuyBudget');
    return { method: c.method, type: c.type, budget: budget?.dataset.pointbuyBudget || '', spent: budget?.dataset.pointbuySpent || '', remaining: budget?.dataset.pointbuyRemaining || '', lines: document.querySelectorAll('.point-buy-line').length, typeCosts: [...document.querySelectorAll('.creation-type-cost')].map(node => node.textContent.trim()), priorityPanel: Boolean(document.getElementById('priorityPoints')), overflow: document.documentElement.scrollWidth - window.innerWidth };
  })()`);
  check('Создан пустой лист «Покупка за Очки»: 800 Кармы, путь «Без магии», реестр из 13 строк', pointBuyStart.method === 'pointbuy' && pointBuyStart.type === 'mundane' && pointBuyStart.budget === '800' && pointBuyStart.spent === '0' && pointBuyStart.remaining === '800' && pointBuyStart.lines === 13 && pointBuyStart.typeCosts.length === 6 && pointBuyStart.typeCosts.includes('30 Кармы') && !pointBuyStart.priorityPanel && pointBuyStart.overflow <= 1, JSON.stringify(pointBuyStart));
  const pointBuyMetatypePanel = await evaluate(`(() => {
    const panel = document.getElementById('pointBuyMetatypePanel');
    const options = [...document.querySelectorAll('#pointBuyMetatypePanel .meta-option')];
    const costs = options.map(option => option.querySelector('.meta-option-cost')?.textContent.trim() || '');
    const costOf = id => options.find(option => option.dataset.metatypeId === id)?.querySelector('.meta-option-cost')?.textContent.trim() || '';
    return { panel: Boolean(panel), options: options.length, allPriced: costs.length === 36 && costs.every(cost => /^\\d+ Кармы$/.test(cost)), human: costOf('meta-human'), elf: costOf('meta-elf'), troll: costOf('meta-troll'), leonin: costOf('meta-extra-31') };
  })()`);
  check('На странице «Покупка за Очки» есть выбор метатипа, и у всех 36 вариантов показана цена', pointBuyMetatypePanel.panel && pointBuyMetatypePanel.options === 36 && pointBuyMetatypePanel.allPriced && pointBuyMetatypePanel.human === '0 Кармы' && pointBuyMetatypePanel.elf === '40 Кармы' && pointBuyMetatypePanel.troll === '90 Кармы' && pointBuyMetatypePanel.leonin === '160 Кармы', JSON.stringify(pointBuyMetatypePanel));
  await evaluate("document.querySelectorAll('.toast').forEach(node => node.remove())");
  await screenshot('45-pointbuy-creation.png');

  await click('#mainNav [data-nav="character"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Досье'", 'Point Buy character view');
  const pointBuyCounters = await evaluate(`(() => {
    const cards = [...document.querySelectorAll('#characterCounters .compact-budget')].map(card => ({ id: card.dataset.budget, used: card.dataset.budgetUsed }));
    return { heading: [...document.querySelectorAll('#mainContent h2')].map(node => node.textContent.trim()).find(text => text.includes('Покупка за Очки')) || '', cards, allZero: cards.every(card => card.used === '0'), headingBadge: document.querySelector('.character-counters-panel .badge')?.textContent.trim() || '' };
  })()`);
  check('На вкладке «Персонаж» для Покупки за Очки показываются кармовые счётчики вместо счётчиков приоритетов', pointBuyCounters.heading && pointBuyCounters.cards.length === 7 && pointBuyCounters.cards.some(card => card.id === 'pb-attributes') && pointBuyCounters.allZero && pointBuyCounters.headingBadge.includes('800'), JSON.stringify(pointBuyCounters));
  const pointBuyCharacterMetaCosts = await evaluate(`({ options: document.querySelectorAll('#metatypePicker .meta-option').length, priced: document.querySelectorAll('#metatypePicker .meta-option .meta-option-cost').length })`);
  check('Стоимость всех метатипов видна и в списке метапикера на вкладке «Персонаж»', pointBuyCharacterMetaCosts.options === 36 && pointBuyCharacterMetaCosts.priced === 36, JSON.stringify(pointBuyCharacterMetaCosts));
  await setValue('[data-num-bind="attributes.body"]', '3', 'change');
  await sleep(140);
  const pointBuyBody = await evaluate(`(() => {
    const card = document.querySelector('#characterCounters [data-budget="pb-attributes"]');
    return { used: card?.dataset.budgetUsed || '', badge: document.querySelector('.character-counters-panel .badge')?.textContent.trim() || '' };
  })()`);
  check('Покупка за Очки считает повышение Тела с 1 до 3 в 25 Кармы (10 + 15)', pointBuyBody.used === '25' && pointBuyBody.badge.includes('775'), JSON.stringify(pointBuyBody));
  await click('#mainNav [data-nav="creation"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание: Покупка за Очки'", 'Point Buy creation before metatype');
  await click('#pointBuyMetatypePanel .meta-trigger');
  await waitFor("!!document.querySelector('#pointBuyMetatypePanel [data-metatype-id=\"meta-elf\"]')", 'metatype menu on Point Buy creation page');
  await screenshot('79-pointbuy-metatype-picker.png');
  await click('#pointBuyMetatypePanel [data-metatype-id="meta-elf"]');
  await waitFor("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.metatype === 'meta-elf'", 'Point Buy elf metatype from creation page');
  const pointBuyMetaPick = await evaluate(`(() => ({ title: document.querySelector('.view-title')?.textContent || '', panel: Boolean(document.getElementById('pointBuyMetatypePanel')), selected: document.querySelector('#pointBuyMetatypePanel .meta-option.is-selected')?.dataset.metatypeId || '', trigger: document.querySelector('#pointBuyMetatypePanel .meta-trigger-copy strong')?.textContent || '' }))()`);
  check('Метатип выбирается прямо на странице создания, без ухода на вкладку «Персонаж»', pointBuyMetaPick.title === 'Создание: Покупка за Очки' && pointBuyMetaPick.panel && pointBuyMetaPick.selected === 'meta-elf' && pointBuyMetaPick.trigger === 'Эльф', JSON.stringify(pointBuyMetaPick));
  const pointBuyElf = await evaluate(`(() => {
    const line = document.querySelector('.point-buy-line[data-pointbuy-line="metatype"]');
    const budget = document.getElementById('pointBuyBudget');
    const ch = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    return { metatypeCost: line?.dataset.pointbuyCost || '', spent: budget?.dataset.pointbuySpent || '', attrCost: document.querySelector('.point-buy-line[data-pointbuy-line="attributes"]')?.dataset.pointbuyCost || '', edgeCost: document.querySelector('.point-buy-line[data-pointbuy-line="edge"]')?.dataset.pointbuyCost || '', attributes: ch.attributes, edge: ch.edge };
  })()`);
  check('Покупка за Очки добавляет метатип в реестр: Эльф — 40 Кармы', pointBuyElf.metatypeCost === '40' && pointBuyElf.attrCost === '25' && pointBuyElf.spent === '65', JSON.stringify(pointBuyElf));
  await click('.creation-type[data-type="magician"]');
  await waitFor("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.creation.type === 'magician'", 'Point Buy magician path');
  const pointBuyMagician = await evaluate(`(() => {
    const state = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const budget = document.getElementById('pointBuyBudget');
    return { magic: state.magic, magicCost: document.querySelector('.point-buy-line[data-pointbuy-line="magicQuality"]')?.dataset.pointbuyCost || '', spent: budget?.dataset.pointbuySpent || '', remaining: budget?.dataset.pointbuyRemaining || '', lineSum: [...document.querySelectorAll('.point-buy-line')].reduce((sum, line) => sum + Number(line.dataset.pointbuyCost || 0), 0) };
  })()`);
  check('Путь «Маг» стоит 30 Кармы, выставляет Магию 1, а итог равен сумме строк реестра', pointBuyMagician.magic === 1 && pointBuyMagician.magicCost === '30' && pointBuyMagician.spent === '95' && pointBuyMagician.remaining === '705' && pointBuyMagician.lineSum === 95, JSON.stringify(pointBuyMagician));
  await evaluate("document.querySelectorAll('.toast').forEach(node => node.remove())");
  await screenshot('46-pointbuy-magician.png');
  await click('#mainNav [data-nav="character"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Досье'", 'Point Buy character after magic');
  await setValue('[data-num-bind="attributes.body"]', '30', 'change');
  await sleep(140);
  await click('#mainNav [data-nav="creation"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание: Покупка за Очки'", 'Point Buy over-budget view');
  const pointBuyOver = await evaluate(`(() => {
    const budget = document.getElementById('pointBuyBudget');
    return { className: budget?.className || '', remaining: budget?.dataset.pointbuyRemaining || '', warning: [...document.querySelectorAll('#mainContent .warning-box')].map(node => node.textContent.replace(/\\s+/g, ' ').trim()).join(' | ') };
  })()`);
  check('Перерасход 800 Кармы в Покупке за Очки подсвечивается и показывает сумму превышения', Number(pointBuyOver.remaining) < 0 && pointBuyOver.className.includes('is-over') && pointBuyOver.warning.includes('Бюджет покупки превышен'), JSON.stringify(pointBuyOver));

  // --- Life Modules: nationality + childhood + youth, explicit choices ---
  await click('.sidebar-actions [data-action="new-character"]');
  await waitFor("!!document.getElementById('newCharTitle')", 'Life Modules new-sheet modal');
  const lifeMethodOption = await evaluate("document.querySelector('input[name=\"newCharacterMethod\"][value=\"life\"]')?.closest('.creation-method-option')?.innerText || ''");
  check('В окне нового листа есть четвёртый способ — Модули Жизни', lifeMethodOption.includes('Модули Жизни'), lifeMethodOption.slice(0, 160));
  await click('input[name="newCharacterMethod"][value="life"]');
  await click('[data-action="new-blank"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание: Модули Жизни'", 'Life Modules creation view');
  const lifeStart = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const budget = document.getElementById('lifeBudget');
    return { method: c.creation.method, type: c.creation.type, budget: budget?.dataset.lifeBudget || '', spent: budget?.dataset.lifeSpent || '', remaining: budget?.dataset.lifeRemaining || '', regions: document.querySelectorAll('.life-option[data-life-stage="nationality"]').length, countries: document.querySelectorAll('#lifeStage-nationality .life-country').length, russiaRegions: [...document.querySelectorAll('#lifeStage-nationality .life-country')].find(node => node.querySelector('.life-country-head strong')?.textContent.trim() === 'Россия')?.querySelectorAll('.life-option').length || 0, childhood: document.querySelectorAll('.life-option[data-life-stage="childhood"]').length, youth: document.querySelectorAll('.life-option[data-life-stage="youth"]').length, education: document.querySelectorAll('.life-option[data-life-stage="education"]').length, career: document.querySelectorAll('.life-option[data-life-stage="career"]').length, stages: document.querySelectorAll('.life-stage').length, overflow: document.documentElement.scrollWidth - innerWidth };
  })()`);
  check('Модули Жизни: чистый лист с 750 Кармы, 27 регионами (включая российские) и полным каталогом всех пяти этапов', lifeStart.method === 'life' && lifeStart.type === 'mundane' && lifeStart.budget === '750' && lifeStart.spent === '0' && lifeStart.remaining === '750' && lifeStart.regions === 27 && lifeStart.countries === 5 && lifeStart.russiaRegions === 7 && lifeStart.childhood === 7 && lifeStart.youth === 16 && lifeStart.education === 73 && lifeStart.career === 71 && lifeStart.stages === 5 && lifeStart.overflow <= 1, JSON.stringify(lifeStart));
  const lifeBonusBefore = await evaluate(`(() => {
    const card = document.querySelector('.life-option-card[data-life-option-card="arcology"]');
    const details = card?.querySelector('.life-bonus-details');
    return { card: Boolean(card), optionButton: Boolean(card?.querySelector('.life-option[data-life-option="arcology"]')), detailsTag: details?.tagName || '', open: details?.open ?? null, badge: details?.querySelector('summary .badge')?.textContent.trim() || '', label: details?.querySelector('summary .life-bonus-toggle-open')?.textContent.trim() || '', summary: card?.querySelector('.life-option-summary')?.textContent.replace(/\\s+/g, ' ').trim() || '' };
  })()`);
  check('У модуля с длинным списком бонусов есть раскрывающий «Все бонусы» со счётчиком, а краткая подпись по-прежнему показывает «ещё N»', lifeBonusBefore.card && lifeBonusBefore.optionButton && lifeBonusBefore.detailsTag === 'DETAILS' && lifeBonusBefore.open === false && lifeBonusBefore.badge === '7' && lifeBonusBefore.label === 'Все бонусы' && lifeBonusBefore.summary.includes('ещё 4'), JSON.stringify(lifeBonusBefore));
  await evaluate("document.querySelector('.life-option-card[data-life-option-card=\"arcology\"] .life-bonus-details > summary')?.click()");
  await sleep(140);
  const lifeBonusExpanded = await evaluate(`(() => {
    const card = document.querySelector('.life-option-card[data-life-option-card="arcology"]');
    const details = card?.querySelector('.life-bonus-details');
    const groups = {};
    for (const group of card?.querySelectorAll('.life-bonus-group') || []) {
      groups[group.dataset.lifeBonusGroup || ''] = [...group.querySelectorAll('li')].map(item => item.textContent.replace(/\\s+/g, ' ').trim());
    }
    return { open: details?.open ?? null, groupKeys: Object.keys(groups), groups, selected: Boolean(card?.querySelector('.life-option.is-selected')), bodyHeight: Math.round(details?.querySelector('.life-bonus-body')?.getBoundingClientRect().height || 0) };
  })()`);
  check('Раскрытые бонусы «Жизни в аркологии» показывают все 7 пунктов по категориям и не выбирают модуль случайно', lifeBonusExpanded.open === true && lifeBonusExpanded.bodyHeight > 0 && !lifeBonusExpanded.selected && lifeBonusExpanded.groupKeys.join(',') === ['attrs', 'skills', 'groups', 'knowledge', 'qualities'].join(',') && JSON.stringify(lifeBonusExpanded.groups.attrs) === JSON.stringify(['Логика +1', 'Харизма +1']) && JSON.stringify(lifeBonusExpanded.groups.skills) === JSON.stringify(['Этикет +2', 'Проницательность +1']) && JSON.stringify(lifeBonusExpanded.groups.groups) === JSON.stringify(['«Электроника» +2']) && JSON.stringify(lifeBonusExpanded.groups.knowledge) === JSON.stringify(['Корпорация · Академическое +3']) && JSON.stringify(lifeBonusExpanded.groups.qualities) === JSON.stringify(['Ограниченный корпоративный ГРЕх недостаток · 15 Кармы']), JSON.stringify(lifeBonusExpanded));
  await evaluate("document.querySelector('.life-option-card[data-life-option-card=\"arcology\"]')?.scrollIntoView({ block: 'center' })");
  await sleep(120);
  await screenshot('102-life-module-bonuses.png');
  await click('.life-option[data-life-option="nat-russia-moscow"]');
  await sleep(180);
  const russiaOrigin = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const budget = document.getElementById('lifeBudget');
    const skill = name => c.skills.find(entry => entry.name === name)?.rating ?? null;
    const knowledge = name => c.knowledge.find(entry => entry.name === name);
    return { selected: document.querySelector('.life-option.is-selected')?.dataset.lifeOption || '', spent: budget?.dataset.lifeSpent || '', remaining: budget?.dataset.lifeRemaining || '', charisma: c.attributes.charisma, computers: skill('Компьютеры'), etiquette: skill('Этикет'), negotiation: skill('Переговоры'), intimidation: skill('Запугивание'), russian: knowledge('Русский'), moscow: knowledge('Москва'), history: knowledge('История'), country: knowledge('Россия'), quality: c.qualities.find(entry => entry.name === 'ГРЕшник'), secondary: document.querySelector('select[data-life-option="nat-russia-moscow"][data-life-choice-id="secondaryLanguage"]')?.value ?? null };
  })()`);
  check('Новое происхождение «Россия — Москва» даёт русский язык, историю, знание Москвы, навыки и ГРЕшник', russiaOrigin.selected === 'nat-russia-moscow' && russiaOrigin.spent === '15' && russiaOrigin.remaining === '735' && russiaOrigin.charisma === 2 && russiaOrigin.computers === 1 && russiaOrigin.etiquette === 1 && russiaOrigin.negotiation === 1 && russiaOrigin.intimidation === 1 && russiaOrigin.russian?.rating === 6 && russiaOrigin.russian?.spec === 'Родной язык' && russiaOrigin.moscow?.rating === 2 && russiaOrigin.history?.rating === 1 && russiaOrigin.country?.rating === 1 && russiaOrigin.quality?.karma === 5 && russiaOrigin.secondary === '', JSON.stringify(russiaOrigin));
  await evaluate("document.querySelector('.life-option.is-selected[data-life-option=\"nat-russia-moscow\"]')?.scrollIntoView({ block: 'start' })");
  await sleep(120);
  await screenshot('80-russia-origin.png');
  await click('.life-option[data-life-option="nat-ucas-main"]');
  await sleep(180);
  const lifeNationality = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const budget = document.getElementById('lifeBudget');
    const skill = name => c.skills.find(entry => entry.name === name)?.rating ?? null;
    const knowledge = name => c.knowledge.find(entry => entry.name === name);
    return { selected: document.querySelector('.life-option.is-selected')?.dataset.lifeOption || '', spent: budget?.dataset.lifeSpent || '', remaining: budget?.dataset.lifeRemaining || '', logic: c.attributes.logic, etiquette: skill('Этикет'), computers: skill('Компьютеры'), english: knowledge('Английский'), spanish: knowledge('Испанский'), history: knowledge('История'), quality: c.qualities.find(entry => entry.name === 'ГРЕшник'), choose: document.querySelector('select[data-life-choice-id="secondaryLanguage"]')?.value || '', input: document.querySelector('input[data-life-choice-id="languageExtra"]')?.value || '', warnings: [...document.querySelectorAll('#mainContent .warning-box')].map(node => node.textContent).join(' ') };
  })()`);
  check('Национальность СКАШ: 15 Кармы и фиксированные бонусы применяются, а выборы ждут действия игрока', lifeNationality.selected === 'nat-ucas-main' && lifeNationality.spent === '15' && lifeNationality.remaining === '735' && lifeNationality.logic === 2 && lifeNationality.etiquette === 1 && lifeNationality.computers === 1 && lifeNationality.english?.rating === 6 && lifeNationality.english?.spec === 'Родной язык' && !lifeNationality.spanish && lifeNationality.history?.rating === 1 && lifeNationality.quality?.polarity === 'negative' && lifeNationality.quality?.karma === 5 && lifeNationality.choose === '' && lifeNationality.input === '' && lifeNationality.warnings.includes('заполните выборы'), JSON.stringify(lifeNationality));
  await setValue('select[data-life-option="nat-ucas-main"][data-life-choice-id="secondaryLanguage"]', 'Испанский', 'change');
  await sleep(150);
  await setValue('input[data-life-option="nat-ucas-main"][data-life-choice-id="languageExtra"]', 'Испанский', 'change');
  await sleep(150);
  await setValue('input[data-life-option="nat-ucas-main"][data-life-choice-id="city"]', 'Сиэтл', 'change');
  await sleep(160);
  const lifeNationalityChosen = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const knowledge = name => c.knowledge.find(entry => entry.name === name);
    return { spanish: knowledge('Испанский')?.rating ?? null, city: knowledge('Сиэтл')?.rating ?? null, choose: document.querySelector('select[data-life-option="nat-ucas-main"][data-life-choice-id="secondaryLanguage"]')?.value || '', input: document.querySelector('input[data-life-option="nat-ucas-main"][data-life-choice-id="languageExtra"]')?.value || '', missing: [...document.querySelectorAll('#mainContent .warning-box')].some(node => node.textContent.includes('заполните выборы')) };
  })()`);
  check('Язык и город применяются только после осознанного выбора; пустые выборы больше не считаются ошибкой', lifeNationalityChosen.spanish === 3 && lifeNationalityChosen.city === 2 && lifeNationalityChosen.choose === 'Испанский' && lifeNationalityChosen.input === 'Испанский' && lifeNationalityChosen.missing === false, JSON.stringify(lifeNationalityChosen));
  await click('.life-option[data-life-option="arcology"]');
  await sleep(180);
  const lifeChildhood = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const budget = document.getElementById('lifeBudget');
    const skill = name => c.skills.find(entry => entry.name === name)?.rating ?? null;
    const group = c.skillGroups.find(entry => entry.name === 'Электроника');
    return { spent: budget?.dataset.lifeSpent || '', remaining: budget?.dataset.lifeRemaining || '', age: (document.getElementById('lifeBudget')?.nextElementSibling?.textContent || ''), logic: c.attributes.logic, charisma: c.attributes.charisma, etiquette: skill('Этикет'), perception: skill('Проницательность'), group: group?.rating ?? null, corp: c.knowledge.find(entry => entry.name === 'Корпорация' && entry.category === 'Академическое')?.rating ?? null, qualities: c.qualities.map(entry => entry.name), selected: document.querySelector('.life-option.is-selected')?.dataset.lifeOption || '' };
  })()`);
  check('Детство «Жизнь в аркологии» добавляет 40 Кармы, атрибуты, группу и корпоративный ГРЕх', lifeChildhood.spent === '55' && lifeChildhood.remaining === '695' && lifeChildhood.logic === 3 && lifeChildhood.charisma === 2 && lifeChildhood.etiquette === 3 && lifeChildhood.perception === 1 && lifeChildhood.group === 2 && lifeChildhood.corp === 3 && lifeChildhood.qualities.includes('ГРЕшник') && lifeChildhood.qualities.includes('Ограниченный корпоративный ГРЕх'), JSON.stringify(lifeChildhood));
  await click('.life-option[data-life-option="highschool"]');
  await sleep(180);
  const lifeYouth = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const budget = document.getElementById('lifeBudget');
    const skill = name => c.skills.find(entry => entry.name === name)?.rating ?? null;
    const group = c.skillGroups.find(entry => entry.name === 'Атлетика');
    return { spent: budget?.dataset.lifeSpent || '', remaining: budget?.dataset.lifeRemaining || '', logic: c.attributes.logic, charisma: c.attributes.charisma, computers: skill('Компьютеры'), software: skill('Софт'), chemistry: skill('Химия'), group: group?.rating ?? null, age17: (budget?.textContent || '').includes('Возраст: 17 лет'), missing: [...document.querySelectorAll('#mainContent .warning-box')].some(node => node.textContent.includes('заполните выборы')) };
  })()`);
  check('Юность: «Средняя школа» стоит 50 Кармы, поднимает возраст до 17 и добавляет атрибуты, навыки и группу', lifeYouth.spent === '105' && lifeYouth.remaining === '645' && lifeYouth.logic === 4 && lifeYouth.charisma === 3 && lifeYouth.computers === 3 && lifeYouth.software === 2 && lifeYouth.chemistry === 1 && lifeYouth.group === 1 && lifeYouth.age17 && lifeYouth.missing, JSON.stringify(lifeYouth));
  const highschoolBonusDetails = await evaluate(`(() => {
    const card = document.querySelector('.life-option-card[data-life-option-card="highschool"]');
    const details = card?.querySelector('.life-bonus-details');
    const groups = {};
    for (const group of card?.querySelectorAll('.life-bonus-group') || []) groups[group.dataset.lifeBonusGroup || ''] = [...group.querySelectorAll('li')].map(item => item.textContent.replace(/\\s+/g, ' ').trim());
    return { badge: details?.querySelector('summary .badge')?.textContent.trim() || '', choices: groups.choices || [], groups: Object.keys(groups), summary: card?.querySelector('.life-option-summary')?.textContent.replace(/\\s+/g, ' ').trim() || '' };
  })()`);
  check('В развёртке «Средней школы» видны все четыре выбора и полный список из 10 пунктов, даже если краткая подпись их не помещает', highschoolBonusDetails.badge === '10' && highschoolBonusDetails.choices.length === 4 && highschoolBonusDetails.choices.includes('Академические знания: [Любое] (+1)') && highschoolBonusDetails.choices.includes('Языки (+1)') && highschoolBonusDetails.choices.includes('Уличные знания: [Родной город] (+1)') && highschoolBonusDetails.groups.includes('choices') && highschoolBonusDetails.summary.includes('ещё 7'), JSON.stringify(highschoolBonusDetails));
  await setValue('input[data-life-option="highschool"][data-life-choice-id="academicA"]', 'История', 'change');
  await sleep(130);
  await setValue('input[data-life-option="highschool"][data-life-choice-id="academicB"]', 'Политология', 'change');
  await sleep(130);
  await setValue('input[data-life-option="highschool"][data-life-choice-id="language"]', 'Французский', 'change');
  await sleep(130);
  await setValue('input[data-life-option="highschool"][data-life-choice-id="city"]', 'Сиэтл', 'change');
  await sleep(160);
  const lifeYouthChosen = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const knowledge = name => c.knowledge.find(entry => entry.name === name)?.rating ?? null;
    return { history: knowledge('История'), politics: knowledge('Политология'), french: knowledge('Французский'), warnings: document.querySelectorAll('#mainContent .warning-box').length };
  })()`);
  check('Выборы юности складываются с уже полученными знаниями и языками; после заполнения предупреждений нет', lifeYouthChosen.history === 2 && lifeYouthChosen.politics === 1 && lifeYouthChosen.french === 1 && lifeYouthChosen.warnings === 0, JSON.stringify(lifeYouthChosen));
  await evaluate("document.querySelectorAll('.toast').forEach(node => node.remove()); document.getElementById('lifeBudget')?.scrollIntoView({ block: 'start' })");
  await sleep(160);
  await screenshot('58-life-modules.png');
  await evaluate("document.querySelector('#lifeStage-youth .life-current')?.scrollIntoView({ block: 'start' })");
  await sleep(150);
  await screenshot('59-life-modules-choices.png');
  await click('#mainNav [data-nav="character"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Досье'", 'Life Modules character counters');
  const lifeCounters = await evaluate(`(() => ({ heading: [...document.querySelectorAll('#mainContent h2')].map(node => node.textContent.trim()).find(text => text.includes('Модули Жизни')) || '', cards: document.querySelectorAll('#characterCounters [data-life-counter]').length, badge: document.getElementById('characterBudgetBadge')?.textContent.trim() || '', note: document.getElementById('characterCounters')?.textContent || '' }))()`);
  check('На вкладке «Персонаж» видны собственные счётчики всех пяти этапов Модулей Жизни и остаток 645 Кармы', lifeCounters.cards === 5 && lifeCounters.badge.includes('645') && lifeCounters.heading.includes('Модули Жизни'), JSON.stringify(lifeCounters));

  // --- Life Modules: Further Education, Real Life and the Karma remainder ---
  await click('#mainNav [data-nav="creation"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание: Модули Жизни'", 'Life Modules creation after character tab');
  await click('.life-option[data-life-option="edu-community-college-architecture"]');
  await sleep(200);
  const lifeEducation = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const budget = document.getElementById('lifeBudget');
    const skill = name => c.skills.find(entry => entry.name === name) || null;
    const groupOpen = [...document.querySelectorAll('#lifeStage-education .life-variant-group')].filter(group => group.open).length;
    return { spent: budget?.dataset.lifeSpent || '', remaining: budget?.dataset.lifeRemaining || '', age19: (budget?.textContent || '').includes('Возраст: 19 лет'), logic: c.attributes.logic, willpower: c.attributes.willpower, artisan: skill('Умелец'), firstAid: skill('Первая Помощь')?.rating ?? null, mechanic: skill('Промышленная Механика')?.rating ?? null, buildings: c.knowledge.find(entry => entry.name === 'Здания')?.rating ?? null, groupOpen };
  })()`);
  check('Образование: «Архитектура» муниципального колледжа — 55 Кармы, 2 года, Умелец с рисованием и академические Здания +5', lifeEducation.spent === '160' && lifeEducation.remaining === '590' && lifeEducation.age19 && lifeEducation.logic === 5 && lifeEducation.willpower === 2 && lifeEducation.artisan?.rating === 0 && lifeEducation.artisan?.spec === 'Рисование' && lifeEducation.firstAid === 1 && lifeEducation.mechanic === 1 && lifeEducation.buildings === 5 && lifeEducation.groupOpen === 1, JSON.stringify(lifeEducation));
  const architectureBonusDetails = await evaluate(`(() => {
    const card = document.querySelector('.life-option-card[data-life-option-card="edu-community-college-architecture"]');
    const details = card?.querySelector('.life-bonus-details');
    const read = key => [...(card?.querySelectorAll('[data-life-bonus-group="' + key + '"] li') || [])].map(item => item.textContent.replace(/\\s+/g, ' ').trim());
    return { badge: details?.querySelector('summary .badge')?.textContent.trim() || '', specs: read('specs'), skills: read('skills'), knowledge: read('knowledge') };
  })()`);
  check('Развёртка «Архитектуры» показывает специализацию «Умелец: Рисование», не выдавая нулевой рейтинг навыка за бонус', architectureBonusDetails.badge === '6' && JSON.stringify(architectureBonusDetails.specs) === JSON.stringify(['Умелец «Рисование»']) && architectureBonusDetails.skills.includes('Первая Помощь +1') && architectureBonusDetails.skills.includes('Промышленная Механика +1') && !architectureBonusDetails.skills.some(item => item.startsWith('Умелец')) && JSON.stringify(architectureBonusDetails.knowledge) === JSON.stringify(['Здания · Академическое +5']), JSON.stringify(architectureBonusDetails));
  await click('.life-option[data-life-option="edu-community-college-metahumanities"]');
  await sleep(200);
  const lifeEduPoolStart = await evaluate(`(() => {
    const budget = document.getElementById('lifeBudget');
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const warnings = [...document.querySelectorAll('#mainContent .warning-box')].map(node => node.textContent).join(' ');
    return { spent: budget?.dataset.lifeSpent || '', computers: c.skills.find(entry => entry.name === 'Компьютеры')?.rating ?? null, poolInputs: document.querySelectorAll('input[data-life-pool-item]').length, warnings, status: document.querySelector('.life-pool-status')?.textContent || '' };
  })()`);
  check('Метагуманитарные науки требуют распределить 13 рангов по трём предметам и показывают предупреждение', lifeEduPoolStart.spent === '160' && lifeEduPoolStart.computers === 4 && lifeEduPoolStart.poolInputs === 3 && lifeEduPoolStart.warnings.includes('распределите 13 очков') && lifeEduPoolStart.status.includes('распределите'), JSON.stringify(lifeEduPoolStart));
  await setValue('input[data-life-option="edu-community-college-metahumanities"][data-life-pool-item="Древний язык"]', '3', 'change');
  await sleep(130);
  await setValue('input[data-life-option="edu-community-college-metahumanities"][data-life-pool-item="Философия"]', '4', 'change');
  await sleep(130);
  await setValue('input[data-life-option="edu-community-college-metahumanities"][data-life-pool-item="Религия"]', '6', 'change');
  await sleep(180);
  const lifeEduPoolDone = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const knowledge = name => c.knowledge.find(entry => entry.name === name)?.rating ?? null;
    return { ancient: knowledge('Древний язык'), philosophy: knowledge('Философия'), religion: knowledge('Религия'), warnings: document.querySelectorAll('#mainContent .warning-box').length, status: document.querySelector('.life-pool-status')?.textContent || '' };
  })()`);
  check('Распределение 13 рангов применяется к листу как три академических знания; пул закрывается', lifeEduPoolDone.ancient === 3 && lifeEduPoolDone.philosophy === 4 && lifeEduPoolDone.religion === 6 && lifeEduPoolDone.warnings === 0 && lifeEduPoolDone.status.includes('распределено 13 из 13'), JSON.stringify(lifeEduPoolDone));

  await click('.life-option[data-life-option="career-bounty-hunter"]');
  await sleep(160);
  const lifeFirstCareer = await evaluate(`(() => {
    const budget = document.getElementById('lifeBudget');
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    return { spent: budget?.dataset.lifeSpent || '', remaining: budget?.dataset.lifeRemaining || '', age23: (budget?.textContent || '').includes('Возраст: 23 лет'), body: c.attributes.body, willpower: c.attributes.willpower, survival: c.skills.find(entry => entry.name === 'Выживание')?.rating ?? null, selected: [...document.querySelectorAll('#lifeStage-career .life-option.is-selected')].map(node => node.dataset.lifeOption) };
  })()`);
  check('Реальная жизнь: «Охотник за головами» добавляет 100 Кармы, 4 года, атрибуты, умения и знания', lifeFirstCareer.spent === '260' && lifeFirstCareer.remaining === '490' && lifeFirstCareer.age23 && lifeFirstCareer.body === 2 && lifeFirstCareer.willpower === 3 && lifeFirstCareer.survival === 1 && lifeFirstCareer.selected.includes('career-bounty-hunter'), JSON.stringify(lifeFirstCareer));
  await click('.life-option[data-life-option="career-celebrity"]');
  await sleep(180);
  const lifeCelebrityStart = await evaluate(`(() => {
    const budget = document.getElementById('lifeBudget');
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    return { spent: budget?.dataset.lifeSpent || '', remaining: budget?.dataset.lifeRemaining || '', age27: (budget?.textContent || '').includes('Возраст: 27 лет'), careers: (c.creation.life.careers || []).length, attrSelects: document.querySelectorAll('select[data-life-option="career-celebrity"][data-life-choice-id^="c"]').length, poolSelects: document.querySelectorAll('select[data-life-option="career-celebrity"][data-life-pool-skill]').length, warnings: document.querySelectorAll('#mainContent .warning-box').length };
  })()`);
  check('Можно взять вторую карьеру: «Знаменитость» доводит возраст до 27 лет, а её выборы пула ждут заполнения', lifeCelebrityStart.spent === '360' && lifeCelebrityStart.remaining === '390' && lifeCelebrityStart.age27 && lifeCelebrityStart.careers === 2 && lifeCelebrityStart.attrSelects >= 2 && lifeCelebrityStart.poolSelects >= 1 && lifeCelebrityStart.warnings > 0, JSON.stringify(lifeCelebrityStart));
  await setValue('select[data-life-option="career-celebrity"][data-life-choice-id="c1"]', 'agility', 'change');
  await sleep(120);
  await setValue('select[data-life-option="career-celebrity"][data-life-choice-id="c2"]', 'strength', 'change');
  await sleep(120);
  await setValue('select[data-life-option="career-celebrity"][data-life-choice-id="c3"]', 'Спорт', 'change');
  await sleep(150);
  await setValue('select[data-life-option="career-celebrity"][data-life-choice-id="skillPool"][data-life-pool-new="1"]', 'Выступление', 'change');
  await sleep(180);
  await setValue('input[data-life-option="career-celebrity"][data-life-choice-id="skillPool"][data-life-pool-points][data-life-pool-name="Выступление"]', '3', 'change');
  await sleep(150);
  await setValue('select[data-life-option="career-celebrity"][data-life-choice-id="skillPool"][data-life-pool-new="1"]', 'Лидерство', 'change');
  await sleep(180);
  await setValue('input[data-life-option="career-celebrity"][data-life-choice-id="skillPool"][data-life-pool-points][data-life-pool-name="Лидерство"]', '3', 'change');
  await sleep(200);
  const lifeFull = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const budget = document.getElementById('lifeBudget');
    const skill = name => c.skills.find(entry => entry.name === name)?.rating ?? null;
    return { spent: budget?.dataset.lifeSpent || '', remaining: budget?.dataset.lifeRemaining || '', age: c.creation.life, agility: c.attributes.agility, strength: c.attributes.strength, charisma: c.attributes.charisma, performance: skill('Выступление'), leadership: skill('Лидерство'), sport: c.knowledge.find(entry => entry.name === 'Спорт')?.rating ?? null, warnings: document.querySelectorAll('#mainContent .warning-box').length, status: [...document.querySelectorAll('.life-pool-status')].map(node => node.textContent).join(' | ') };
  })()`);
  check('Все выборы Знаменитости заполнены, включая пул из 6 очков (3 Выступление + 3 Лидерство); итог 360 Кармы, 390 остатка', lifeFull.spent === '360' && lifeFull.remaining === '390' && lifeFull.agility === 2 && lifeFull.strength === 2 && lifeFull.charisma === 4 && lifeFull.performance === 3 && lifeFull.leadership === 3 && lifeFull.sport === 3 && lifeFull.warnings === 0 && lifeFull.status.includes('распределено 6 из 6'), JSON.stringify(lifeFull));
  await evaluate("document.querySelectorAll('.toast').forEach(node => node.remove()); document.getElementById('lifeBudget')?.scrollIntoView({ block: 'start' })");
  await sleep(150);
  await screenshot('74-life-modules-full.png');
  await evaluate("document.querySelector('#lifeStage-education .life-current')?.scrollIntoView({ block: 'start' })");
  await sleep(150);
  await screenshot('75-life-modules-education-pool.png');
  await evaluate("[...document.querySelectorAll('#lifeStage-career .life-current')].find(node => node.textContent.includes('Знаменитость'))?.scrollIntoView({ block: 'start' })");
  await sleep(150);
  await screenshot('76-life-modules-career-pool.png');
  await evaluate("document.getElementById('lifeRemainder')?.scrollIntoView({ block: 'start' })");
  await sleep(150);
  await screenshot('77-life-modules-remainder.png');

  // --- Spend the remaining Karma and buy off a module negative quality ---
  await click('#mainNav [data-nav="character"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Досье'", 'Life character for remainder');
  await setValue('[data-num-bind="attributes.body"]', '3', 'change');
  await sleep(180);
  await click('#mainNav [data-nav="creation"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание: Модули Жизни'", 'Life creation after Body increase');
  const lifeAfterBody = await evaluate(`(() => {
    const budget = document.getElementById('lifeBudget');
    const line = document.querySelector('[data-pointbuy-line="attributes"]');
    return { spent: budget?.dataset.lifeSpent || '', remaining: budget?.dataset.lifeRemaining || '', attrCost: line?.dataset.pointbuyCost || '', title: line?.textContent.replace(/\\s+/g, ' ').trim() || '' };
  })()`);
  check('Повышение Тела с 2 до 3 после модулей стоит 15 Кармы: 375 из 750, остаток 375', lifeAfterBody.spent === '375' && lifeAfterBody.remaining === '375' && lifeAfterBody.attrCost === '15' && lifeAfterBody.title.includes('Атрибуты'), JSON.stringify(lifeAfterBody));
  await click('#mainNav [data-nav="qualities"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Качества'", 'Life qualities buyoff');
  const removedModuleQuality = await evaluate(`(() => {
    const row = [...document.querySelectorAll('.quality-row')].find(node => node.querySelector('.quality-row-name')?.textContent.trim() === 'ГРЕшник');
    if (!row) return false;
    row.querySelector('[data-action="remove-row"]')?.click();
    return true;
  })()`);
  await sleep(220);
  await click('#mainNav [data-nav="creation"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание: Модули Жизни'", 'Life creation after quality buyoff');
  const lifeAfterBuyoff = await evaluate(`(() => {
    const budget = document.getElementById('lifeBudget');
    const line = document.querySelector('[data-pointbuy-line="qualities"]');
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    return { spent: budget?.dataset.lifeSpent || '', remaining: budget?.dataset.lifeRemaining || '', qualityCost: line?.dataset.pointbuyCost || '', title: line?.textContent.replace(/\\s+/g, ' ').trim() || '', stillThere: c.qualities.some(entry => entry.name === 'ГРЕшник') };
  })()`);
  check('Выкуп модульного недостатка «ГРЕшник» стоит 5 Кармы и учитывается в доборе', removedModuleQuality && lifeAfterBuyoff.spent === '380' && lifeAfterBuyoff.remaining === '370' && lifeAfterBuyoff.qualityCost === '5' && lifeAfterBuyoff.stillThere === false && lifeAfterBuyoff.title.includes('выкуп 5'), JSON.stringify(lifeAfterBuyoff));

  // --- Random character generation in every creation method ---
  await evaluate("document.querySelectorAll('.toast').forEach(node => node.remove())");
  const randomSamples = [];
  for (const method of ['priority', 'sum10', 'pointbuy', 'life']) {
    for (let sample = 0; sample < 2; sample += 1) {
      await click('.sidebar-actions [data-action="new-character"]');
      await waitFor("!!document.getElementById('newCharTitle')", `random modal ${method}`);
      await click(`input[name="newCharacterMethod"][value="${method}"]`);
      await click('[data-action="new-random"]');
      await waitFor(`JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.creation.method === '${method}' && !!document.querySelector('.view-title')`, `random ${method}`);
      await sleep(100);
      const info = await evaluate(`(() => {
        const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
        const points = { A: 4, B: 3, C: 2, D: 1, E: 0 };
        const p = c.creation.priorities || {};
        const values = Object.values(p);
        const buy = document.getElementById('pointBuyBudget');
        const life = document.getElementById('lifeBudget');
        return { method: c.creation.method, type: c.creation.type, meta: c.metatype, name: c.name || '', alias: c.alias || '', warnings: [...document.querySelectorAll('#mainContent .warning-box')].map(node => node.textContent.replace(/\\s+/g, ' ').trim()), title: document.querySelector('.view-title')?.textContent || '', priorityComplete: values.length === 5 && values.every(value => Object.prototype.hasOwnProperty.call(points, value)), priorityUnique: new Set(values).size === 5, prioritySum: values.reduce((sum, value) => sum + (points[value] || 0), 0), pointBuySpent: buy?.dataset.pointbuySpent || '', pointBuyRemaining: buy?.dataset.pointbuyRemaining || '', lifeSpent: life?.dataset.lifeSpent || '', lifeRemaining: life?.dataset.lifeRemaining || '' };
      })()`);
      randomSamples.push(info);
    }
  }
  const randomMethodOk = method => randomSamples.filter(sample => sample.method === method).length === 2
    && randomSamples.filter(sample => sample.method === method).every(sample => sample.warnings.length === 0 && sample.name && sample.alias && sample.title.startsWith('Создание'));
  const randomPrioritiesOk = randomSamples.filter(sample => sample.method === 'priority').every(sample => sample.priorityComplete && sample.priorityUnique);
  const randomSum10Ok = randomSamples.filter(sample => sample.method === 'sum10').every(sample => sample.priorityComplete && sample.prioritySum === 10);
  const randomPointBuyOk = randomSamples.filter(sample => sample.method === 'pointbuy').every(sample => Number(sample.pointBuySpent) > 0 && Number(sample.pointBuyRemaining) >= 0);
  const randomLifeOk = randomSamples.filter(sample => sample.method === 'life').every(sample => Number(sample.lifeSpent) > 0 && Number(sample.lifeRemaining) >= 0);
  check('Случайный лист создаётся во всех четырёх способах и не оставляет предупреждений', randomSamples.length === 8 && ['priority', 'sum10', 'pointbuy', 'life'].every(randomMethodOk) && randomPrioritiesOk && randomSum10Ok && randomPointBuyOk && randomLifeOk, JSON.stringify(randomSamples));

  // --- Hand-built example sheets for every creation method ---
  const exampleFiles = {
    priority: '81-example-priority.png', sum10: '82-example-sum10.png',
    pointbuy: '83-example-pointbuy.png', life: '84-example-life.png',
  };
  const exampleSamples = [];
  for (const method of ['priority', 'sum10', 'pointbuy', 'life']) {
    await click('.sidebar-actions [data-action="new-character"]');
    await waitFor("!!document.getElementById('newCharTitle')", `example modal ${method}`);
    await click(`input[name="newCharacterMethod"][value="${method}"]`);
    await click('[data-action="new-example"]');
    await waitFor(`JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).exampleId === '${method}' && document.querySelector('[data-example-guide="${method}"]')`, `example ${method}`);
    await sleep(140);
    await evaluate("document.querySelectorAll('.toast').forEach(node => node.remove())");
    const info = await evaluate(`(() => {
      const st = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1'));
      const c = st.character;
      const guide = document.querySelector('[data-example-guide]');
      const points = c.creation.priorities || {};
      const values = Object.values(points);
      const weights = { A: 4, B: 3, C: 2, D: 1, E: 0 };
      const buy = document.getElementById('pointBuyBudget');
      const life = document.getElementById('lifeBudget');
      return { exampleId: st.exampleId, isDemo: st.isDemo, method: c.creation.method, type: c.creation.type, meta: c.metatype, name: c.name || '', alias: c.alias || '', title: document.querySelector('.view-title')?.textContent || '', warnings: [...document.querySelectorAll('#mainContent .warning-box')].map(node => node.textContent.replace(/\\s+/g, ' ').trim()), guide: Boolean(guide), guideMethod: guide?.dataset.exampleGuide || '', guidePoints: document.querySelectorAll('[data-example-guide] .example-guide-list > li').length, guideText: guide ? guide.innerText.replace(/\\s+/g, ' ').trim() : '', priority: points, prioritySum: values.reduce((sum, value) => sum + (weights[value] || 0), 0), priorityUnique: new Set(values).size === values.length, pointBuySpent: buy?.dataset.pointbuySpent || '', pointBuyRemaining: buy?.dataset.pointbuyRemaining || '', lifeSpent: life?.dataset.lifeSpent || '', lifeRemaining: life?.dataset.lifeRemaining || '', karmaBalance: c.karmaBalance, nuyenBalance: c.nuyenBalance, edge: c.edge, magic: c.magic };
    })()`);
    exampleSamples.push(info);
    await screenshot(exampleFiles[method]);
  }
  const exampleOf = method => exampleSamples.find(sample => sample.method === method);
  const exampleCommonOk = example => example && example.exampleId === example.method && example.isDemo === true && example.warnings.length === 0 && example.guide && example.guideMethod === example.method && example.guidePoints === 5 && example.guideText.toLowerCase().includes('разбор') && example.title.startsWith('Создание');
  const examplePriority = exampleOf('priority');
  const exampleSum10 = exampleOf('sum10');
  const examplePointBuy = exampleOf('pointbuy');
  const exampleLife = exampleOf('life');
  check('Все четыре способа открывают учебный пример с разбором «как и почему»', exampleSamples.length === 4 && exampleSamples.every(exampleCommonOk), JSON.stringify(exampleSamples.map(({ guideText, ...rest }) => rest)));
  check('Пример «Приоритеты»: человек-телохранитель с A–E по одному разу, Гранью 7 и Кармой 0', exampleCommonOk(examplePriority) && examplePriority.name === 'Илья Ветров' && examplePriority.meta === 'meta-human' && examplePriority.type === 'mundane' && JSON.stringify(examplePriority.priority) === JSON.stringify({ metatype: 'C', attributes: 'A', magic: 'E', skills: 'B', resources: 'D' }) && examplePriority.priorityUnique && examplePriority.karmaBalance === 0 && examplePriority.edge === 7 && examplePriority.guideText.includes('A → атрибуты (24)') && examplePriority.guideText.includes('60 050') && examplePriority.guideText.includes('Итог: 0 Кармы'), JSON.stringify(examplePriority));
  check('Пример «Всего Десять»: три C и A дают 10 очков, дварф-дешифровщица с 5 Кармы остатка', exampleCommonOk(exampleSum10) && exampleSum10.name === 'Вера Кузнецова' && exampleSum10.meta === 'meta-dwarf' && exampleSum10.type === 'mundane' && JSON.stringify(exampleSum10.priority) === JSON.stringify({ metatype: 'C', attributes: 'C', magic: 'E', skills: 'A', resources: 'C' }) && exampleSum10.prioritySum === 10 && exampleSum10.karmaBalance === 5 && exampleSum10.guideText.includes('A + C + C + C + E = 10'), JSON.stringify(exampleSum10));
  check('Пример «Покупка за Очки»: орк-адепт с 800/800 Кармы, силами на 4 ОС и без остатка', exampleCommonOk(examplePointBuy) && examplePointBuy.name === 'Тимур Сафин' && examplePointBuy.meta === 'meta-ork' && examplePointBuy.type === 'adept' && examplePointBuy.pointBuySpent === '800' && examplePointBuy.pointBuyRemaining === '0' && examplePointBuy.edge === 4 && examplePointBuy.magic === 4 && examplePointBuy.guideText.includes('800 из 800'), JSON.stringify(examplePointBuy));
  check('Пример «Модули Жизни»: россиянка из Москвы, 747/750 Кармы, все выборы и пулы заполнены', exampleCommonOk(exampleLife) && exampleLife.name === 'Диана Ветрова' && exampleLife.meta === 'meta-human' && exampleLife.type === 'mundane' && exampleLife.lifeSpent === '747' && exampleLife.lifeRemaining === '3' && exampleLife.guideText.includes('Россия — Москва') && exampleLife.guideText.includes('домашнее дополнение'), JSON.stringify(exampleLife));
  await send('Page.reload');
  await waitFor("document.readyState === 'complete' && !!document.querySelector('[data-example-guide=\"life\"]')", 'example guide after reload');
  const persistedExample = await evaluate(`(() => { const st = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')); return { exampleId: st.exampleId, isDemo: st.isDemo, tab: st.ui.activeTab, guide: document.querySelector('[data-example-guide]')?.dataset.exampleGuide || '' }; })()`);
  check('Пример и его разбор сохраняются после перезагрузки', persistedExample.exampleId === 'life' && persistedExample.isDemo === true && persistedExample.tab === 'creation' && persistedExample.guide === 'life', JSON.stringify(persistedExample));
  await click('#mainNav [data-nav="overview"]');
  await waitFor("!!document.querySelector('.demo-banner [data-action=\"demo-dismiss\"]')", 'example overview banner');
  const exampleBanner = await evaluate("document.querySelector('.demo-banner')?.innerText.replace(/\\s+/g, ' ').trim() || ''");
  await click('.demo-banner [data-action="demo-dismiss"]');
  await sleep(160);
  await click('#mainNav [data-nav="creation"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание: Модули Жизни'", 'creation after example dismiss');
  const dismissedExample = await evaluate(`(() => { const st = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')); return { isDemo: st.isDemo, exampleId: st.exampleId, guide: Boolean(document.querySelector('[data-example-guide]')), name: st.character.name }; })()`);
  check('«Оставить как свой» снимает отметку примера и убирает разбор, не меняя лист', exampleBanner.includes('Разбор «как и почему»') && dismissedExample.isDemo === false && dismissedExample.exampleId === null && dismissedExample.guide === false && dismissedExample.name === 'Диана Ветрова', JSON.stringify({ exampleBanner: exampleBanner.slice(0, 260), dismissedExample }));

  // --- Qualities: positive-only picker, effect descriptions, fixed costs and levels ---
  await reloadToDemo();
  await click('#mainNav [data-nav="qualities"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Качества'", 'qualities feature view');
  await click('.quality-col.positive .quality-col-side [data-action="open-picker"]');
  await waitFor("!!document.getElementById('pickerSearch')", 'positive quality picker');
  const qualityPickerFilter = await evaluate(`(() => {
    const rows = [...document.querySelectorAll('#pickerResults .picker-row')];
    const hasNegative = rows.some(row => [...row.querySelectorAll('.picker-row-meta .badge')].some(badge => badge.textContent.trim() === 'Недостаток'));
    const hasPositive = rows.some(row => [...row.querySelectorAll('.picker-row-meta .badge')].some(badge => badge.textContent.trim() === 'Достоинство'));
    return { rows: rows.length, hasNegative, hasPositive, selects: [...document.querySelectorAll('.picker-controls select')].map(select => select.id) };
  })()`);
  check('Пикер колонки «Достоинства» содержит только положительные качества', qualityPickerFilter.rows > 0 && qualityPickerFilter.hasPositive && !qualityPickerFilter.hasNegative, JSON.stringify(qualityPickerFilter));
  check('В пикере качества есть фильтр по книге', qualityPickerFilter.selects.includes('pickerBook'), JSON.stringify(qualityPickerFilter.selects));
  await setValue('#pickerSearch', 'воля к жизни');
  await waitFor("!!document.querySelector('#pickerResults .picker-row')", 'quality search result');
  const qualityPickerSummary = await text('#pickerResults .picker-row-summary');
  check('В разворачиваемом списке качеств написано, что качество делает', Boolean(qualityPickerSummary) && qualityPickerSummary.includes('дополнительную клетку Блока Переполнения'), String(qualityPickerSummary).slice(0, 180));
  await screenshot('15-quality-picker.png');
  await click('#pickerResults .picker-row');
  await waitFor("!!document.getElementById('addQualityLevel')", 'quality level dialog');
  await screenshot('16-quality-levels.png');
  check('У качества можно выбрать уровень', await evaluate("document.querySelectorAll('#addQualityLevel option').length") === 3);
  await setValue('#addQualityLevel', '2', 'change');
  await click('[data-action="confirm-add-quality"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'quality level dialog closed');
  await sleep(100);
  const qualityAfterAdd = await evaluate(`(() => {
    const q = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.qualities.find(item => item.name === 'Воля к Жизни');
    const row = [...document.querySelectorAll('.quality-row')].find(item => item.querySelector('.quality-row-name')?.textContent === 'Воля к Жизни');
    return { rating: q?.rating, karma: q?.karma, levels: q?.levels?.length, badge: row?.querySelector('.quality-cost-badge')?.textContent.trim() || '', options: row?.querySelectorAll('select[data-key="rating"] option').length || 0, karmaInput: Boolean(row?.querySelector('input[data-key="karma"]')) };
  })()`);
  check('Карма качества фиксирована и считается по выбранному уровню', qualityAfterAdd.rating === 2 && qualityAfterAdd.options === 3 && !qualityAfterAdd.karmaInput && qualityAfterAdd.badge.includes('6') && qualityAfterAdd.badge.includes('Кармы'), JSON.stringify(qualityAfterAdd));
  await evaluate(`(() => {
    const row = [...document.querySelectorAll('.quality-row')].find(item => item.querySelector('.quality-row-name')?.textContent === 'Воля к Жизни');
    const select = row.querySelector('select[data-key="rating"]');
    select.value = '3';
    select.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await sleep(100);
  const qualityAfterLevel = await evaluate(`(() => {
    const q = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.qualities.find(item => item.name === 'Воля к Жизни');
    const row = [...document.querySelectorAll('.quality-row')].find(item => item.querySelector('.quality-row-name')?.textContent === 'Воля к Жизни');
    return { rating: q?.rating, badge: row?.querySelector('.quality-cost-badge')?.textContent.trim() || '' };
  })()`);
  check('Смена уровня качества пересчитывает Карму', qualityAfterLevel.rating === 3 && qualityAfterLevel.badge.includes('9'), JSON.stringify(qualityAfterLevel));
  await click('.quality-col.negative .quality-col-side [data-action="open-picker"]');
  await waitFor("!!document.getElementById('pickerSearch')", 'negative quality picker');
  const negativePicker = await evaluate(`(() => {
    const rows = [...document.querySelectorAll('#pickerResults .picker-row')];
    return {
      rows: rows.length,
      positive: rows.filter(row => [...row.querySelectorAll('.picker-row-meta .badge')].some(badge => badge.textContent.trim() === 'Достоинство')).length,
      negative: rows.filter(row => [...row.querySelectorAll('.picker-row-meta .badge')].some(badge => badge.textContent.trim() === 'Недостаток')).length,
    };
  })()`);
  check('Пикер колонки «Недостатки» содержит только отрицательные качества', negativePicker.rows > 0 && negativePicker.negative === negativePicker.rows && negativePicker.positive === 0, JSON.stringify(negativePicker));
  await click('.modal-head [data-action="close-modal"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'negative quality picker closed');

  // --- Contacts: new row stays inside the panel ---
  await click('#mainNav [data-nav="contacts"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Контакты'", 'contacts view');
  await click('[data-action="add-contact"]');
  await sleep(150);
  const contactsLayout = await evaluate(`(() => {
    const rows = [...document.querySelectorAll('.contact-row')];
    const panel = rows[rows.length - 1]?.closest('.panel');
    const panelRect = panel.getBoundingClientRect();
    return { rows: rows.length, panelRight: panelRect.right, maxRight: Math.max(...rows.map(row => row.getBoundingClientRect().right)), horizontalOverflow: rows.filter(row => row.scrollWidth > row.clientWidth + 1).length };
  })()`);
  check('Добавленный контакт не вылезает за границы панели', contactsLayout.rows === 3 && contactsLayout.maxRight <= contactsLayout.panelRight + 1 && contactsLayout.horizontalOverflow === 0, JSON.stringify(contactsLayout));
  await screenshot('20-contacts.png');

  // --- Skill groups ---
  await click('#mainNav [data-nav="skills"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Навыки'", 'skills group view');
  await click('#skillGroupsPanel [data-action="open-picker"]');
  await waitFor("!!document.getElementById('pickerSearch')", 'skill group picker');
  check('В пикере 15 групп умений', await evaluate("document.querySelectorAll('#pickerResults .picker-row').length") === 15);
  const groupCategories = await evaluate("[...document.querySelectorAll('#pickerGroup option')].map(option => option.textContent.trim())");
  check('В пикере групп есть фильтр по категориям', ['Социальные', 'Боевые', 'Технические'].every(name => groupCategories.includes(name)), JSON.stringify(groupCategories));
  await setValue('#pickerSearch', 'Притворство');
  await waitFor("!!document.querySelector('#pickerResults .picker-row')", 'skill group result');
  const groupSummary = await text('#pickerResults .picker-row-summary');
  check('В пикере группы перечислены входящие навыки', Boolean(groupSummary) && groupSummary.includes('Обман') && groupSummary.includes('Имитация') && groupSummary.includes('Выступление'), String(groupSummary));
  await click('#pickerResults .picker-row');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'skill group picker closed');
  await sleep(120);
  const groupAdded = await evaluate(`(() => {
    const ch = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const group = ch.skillGroups.find(item => item.name === 'Притворство');
    const members = ch.skills.filter(skill => skill.groupUid === group?.uid);
    return { groupRating: group?.rating, memberNames: members.map(skill => skill.name).sort(), memberRatings: members.map(skill => skill.rating) };
  })()`);
  check('Группа умений сразу добавляет всех участников', groupAdded.groupRating === 1 && groupAdded.memberNames.join(',') === ['Выступление', 'Имитация', 'Обман'].join(',') && groupAdded.memberRatings.every(value => value === 0), JSON.stringify(groupAdded));
  await evaluate(`(() => {
    const input = document.querySelector('#skillGroupsPanel input[data-arr="skillGroups"][data-key="rating"]');
    input.value = '3';
    input.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await sleep(120);
  const groupPool = await evaluate(`(() => {
    const ch = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const group = ch.skillGroups.find(item => item.name === 'Притворство');
    const row = [...document.querySelectorAll('#skillsBody tbody tr.skill-row')].find(item => item.querySelector('.skill-name strong')?.textContent === 'Обман');
    return { rating: group?.rating, pool: row?.querySelector('.skill-pool strong')?.textContent.trim(), badge: row?.querySelector('.skill-name')?.textContent.replace(/\\s+/g, ' ').trim() };
  })()`);
  check('Рейтинг группы даёт пул участникам, даже если личный рейтинг равен 0', groupPool.rating === 3 && groupPool.pool === '7', JSON.stringify(groupPool));
  await evaluate("document.getElementById('skillGroupsPanel').scrollIntoView({ block: 'center' })");
  await sleep(250);
  await screenshot('17-skill-groups.png');
  await click('#mainNav [data-nav="creation"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание по приоритетам'", 'group points in creation');
  await click('.priority-option[data-category="skills"][data-level="A"]');
  await click('#mainNav [data-nav="character"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Досье'", 'group points on character');
  const groupBudget = await evaluate(`(() => {
    const el = document.querySelector('[data-budget="skillgroups"]');
    return { used: el?.dataset.budgetUsed, limit: el?.dataset.budgetLimit };
  })()`);
  check('Очки групп считаются отдельным счётчиком по приоритету умений', groupBudget.used === '3' && groupBudget.limit === '10', JSON.stringify(groupBudget));

  // --- Weapon editor ---
  await click('#mainNav [data-nav="gear"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Снаряжение'", 'weapon editor view');
  const openedWeaponEditor = await evaluate(`(() => {
    const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.includes('Арес Лайт Фаер 75'));
    if (!card) return false;
    card.querySelector('[data-action="edit-weapon"]').click();
    return true;
  })()`);
  await waitFor("!!document.getElementById('weaponModalTitle')", 'weapon editor modal');
  check('Кнопка модификаций на оружии открывает редактор', openedWeaponEditor && await evaluate("document.querySelectorAll('.weapon-stats-edit [data-weapon-stat]').length") >= 3);
  const weaponModChoices = await evaluate(`(() => {
    const rows = [...document.querySelectorAll('#weaponModResults .weapon-mod-option')];
    return { count: rows.length, names: rows.map(row => row.querySelector('strong')?.textContent.trim() || ''), summaries: rows.map(row => row.querySelector('.weapon-mod-option-summary')?.textContent.trim() || '') };
  })()`);
  check('В редакторе оружия видны совместимые модификации с описанием', weaponModChoices.count > 8 && !weaponModChoices.names.includes('Подствольный гранатомет') && weaponModChoices.summaries.every(text => text.length > 15), JSON.stringify({ count: weaponModChoices.count, first: weaponModChoices.names.slice(0, 6) }));
  await setValue('#weaponModSearch', 'гранатомет');
  await sleep(120);
  check('Пистолету не предлагается подствольный гранатомёт', await count('#weaponModResults .weapon-mod-option') === 0);
  await setValue('#weaponModSearch', 'глушитель');
  await waitFor("!!document.querySelector('#weaponModResults .weapon-mod-option')", 'weapon mod search result');
  await click('#weaponModResults .weapon-mod-option');
  await sleep(120);
  const weaponAfterMod = await evaluate(`(() => {
    const ch = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const weapon = ch.weapons.find(item => item.name === 'Арес Лайт Фаер 75');
    return { mods: weapon?.mods?.length, name: weapon?.mods?.[0]?.name, summary: weapon?.mods?.[0]?.summary || '', rows: document.querySelectorAll('.weapon-mod-row').length };
  })()`);
  check('Модификация из Run & Gun добавляется к оружию вместе с описанием', weaponAfterMod.mods === 1 && weaponAfterMod.rows === 1 && /Глушитель/.test(weaponAfterMod.name || '') && weaponAfterMod.summary.length > 20, JSON.stringify(weaponAfterMod));
  await sleep(80);
  check('Уже установленную модификацию нельзя добавить второй раз', await count('#weaponModResults .weapon-mod-option') === 0, 'после установки глушителя список пуст');
  await setValue('#weaponModSearch', 'лазерный');
  await sleep(120);
  await setValue('[data-weapon-mod-cost]', '100', 'change');
  await setValue('#customWeaponModName', 'Настраиваемый прицел');
  await setValue('#customWeaponModCost', '250', 'change');
  await setValue('#customWeaponModNote', 'Проверка редактора оружия');
  await click('[data-action="add-custom-weapon-mod"]');
  await sleep(120);
  await setValue('[data-weapon-stat="0"]', '99', 'change');
  await setValue('[data-weapon-field="avail"]', '77', 'change');
  const weaponEdits = await evaluate(`(() => {
    const ch = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const weapon = ch.weapons.find(item => item.name === 'Арес Лайт Фаер 75');
    return { mods: weapon.mods.map(mod => ({ name: mod.name, cost: mod.cost, note: mod.note })), stat: weapon.stats[0].value, avail: weapon.avail, availStat: weapon.stats.find(stat => stat.label === 'Доступность')?.value };
  })()`);
  check('Своя модификация и изменение характеристик сохраняются в оружии', weaponEdits.mods.length === 2 && weaponEdits.mods[0].cost === 100 && weaponEdits.mods[1].name === 'Настраиваемый прицел' && weaponEdits.mods[1].cost === 250 && weaponEdits.stat === '99' && weaponEdits.avail === '77' && weaponEdits.availStat === '77', JSON.stringify(weaponEdits));
  await screenshot('18-weapon-editor.png');
  await click('.modal-footer [data-action="close-modal"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'weapon editor closed');
  await sleep(100);
  const weaponCardAfterClose = await evaluate(`(() => {
    const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.includes('Арес Лайт Фаер 75'));
    return card ? card.textContent.replace(/\\s+/g, ' ').trim() : '';
  })()`);
  check('После закрытия редактора карточка оружия показывает правки и модификации', weaponCardAfterClose.includes('99') && weaponCardAfterClose.includes('Модификаций: 2'), weaponCardAfterClose.slice(0, 220));
  await evaluate(`(() => {
    const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.includes('Боевой нож'));
    card?.querySelector('[data-action="edit-weapon"]')?.click();
    return Boolean(card);
  })()`);
  await waitFor("!!document.getElementById('weaponModalTitle')", 'melee weapon editor');
  await setValue('#weaponModSearch', 'глушитель');
  await sleep(120);
  const meleeModChoices = await evaluate("[...document.querySelectorAll('#weaponModResults .weapon-mod-option strong')].map(item => item.textContent.trim())");
  check('Для ближнего оружия недоступны огнестрельные модификации', meleeModChoices.length === 0, JSON.stringify(meleeModChoices));
  await click('.modal-footer [data-action="close-modal"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'melee weapon editor closed');
  await sleep(100);

  // --- Augment add dialog and rating-driven values ---
  await reloadToDemo();
  await click('#mainNav [data-nav="augments"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Импланты и препараты'", 'augments feature view');
  const autoBonusCardLayout = await evaluate(`(() => {
    const shown = el => {
      if (!el) return false;
      const closed = el.closest('details:not([open])');
      if (closed && !el.closest('summary')) return false;
      return el.checkVisibility ? el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) : el.getBoundingClientRect().height > 0;
    };
    const cards = [...document.querySelectorAll('#mainContent .item-card')].filter(card => card.querySelector('.auto-bonus-row'));
    const rows = cards.map(card => {
      const cr = card.getBoundingClientRect();
      const row = card.querySelector('.auto-bonus-row');
      const rr = row.getBoundingClientRect();
      const fields = card.querySelector('.item-fields');
      const fr = fields.getBoundingClientRect();
      return {
        title: card.querySelector('.item-title')?.textContent.trim() || '',
        rowHeight: Math.round(rr.height), cardHeight: Math.round(cr.height),
        overflow: card.scrollHeight - card.clientHeight,
        rowInside: rr.bottom <= cr.bottom + 1, fieldsInside: fr.bottom <= cr.bottom + 1,
        fieldsVisible: shown(fields) && (!card.querySelector('[data-key="rating"]') || shown(card.querySelector('[data-key="rating"]'))) && shown(card.querySelector('.note-input')),
      };
    });
    return { count: cards.length, rows };
  })()`);
  check('Блок «В расчётах» в карточках имплантов не растягивается на всю карточку: поля рейтинга, цены и заметки остаются внутри рамки и не перекрывают соседние карточки', autoBonusCardLayout.count > 0 && autoBonusCardLayout.rows.every(row => row.rowHeight < 80 && row.overflow <= 1 && row.rowInside && row.fieldsInside && row.fieldsVisible), JSON.stringify(autoBonusCardLayout));
  const augmentDescriptions = await evaluate(`(() => {
    const cards = document.querySelectorAll('#mainContent .item-card');
    const details = [...document.querySelectorAll('#mainContent .augment-effect')];
    return { cards: cards.length, details: details.length, first: details[0]?.querySelector('p')?.textContent.trim() || '', allData: (SR_DATA.augments || []).every(item => (item.summary || '').length > 20) };
  })()`);
  check('У киберимплантов и других аугментаций есть описание', augmentDescriptions.cards > 0 && augmentDescriptions.details === augmentDescriptions.cards && augmentDescriptions.first.length > 30 && augmentDescriptions.allData, JSON.stringify({ cards: augmentDescriptions.cards, details: augmentDescriptions.details, allData: augmentDescriptions.allData }));
  await click('#mainContent .view-head [data-action="open-picker"]');
  await waitFor("!!document.getElementById('pickerSearch')", 'augment picker');
  const pickerFirstPage = await evaluate(`(() => ({ rows: document.querySelectorAll('#pickerResults .picker-row').length, more: document.querySelector('#pickerResults [data-action="picker-more"]')?.textContent.trim() || '', summary: document.querySelector('#pickerResults .picker-more span')?.textContent.trim() || '' }))()`);
  check('Пикер показывает первые 80 позиций и кнопку «Показать ещё» вместо молчаливого обрыва списка', pickerFirstPage.rows === 80 && pickerFirstPage.more === 'Показать ещё 80' && pickerFirstPage.summary.startsWith('Показано 80 из '), JSON.stringify(pickerFirstPage));
  await click('#pickerResults [data-action="picker-more"]');
  await sleep(100);
  const pickerSecondPage = await evaluate(`(() => ({ rows: document.querySelectorAll('#pickerResults .picker-row').length, more: document.querySelector('#pickerResults [data-action="picker-more"]')?.textContent.trim() || '', summary: document.querySelector('#pickerResults .picker-more span')?.textContent.trim() || '' }))()`);
  check('Кнопка «Показать ещё» догружает следующую порцию позиций пикера', pickerSecondPage.rows === 160 && pickerSecondPage.summary.startsWith('Показано 160 из ') && (pickerSecondPage.more === '' || pickerSecondPage.more.startsWith('Показать ещё')), JSON.stringify(pickerSecondPage));
  check('В пикере имплантов есть фильтры типа и подтипа', await evaluate("!!document.getElementById('pickerKind') && !!document.getElementById('pickerGroup')"));
  await setValue('#pickerKind', 'cyberware', 'change');
  await sleep(100);
  check('Фильтр типа оставляет только выбранный тип позиций', await evaluate("document.querySelector('#pickerResults .picker-row .picker-row-meta .badge')?.textContent.trim() === 'Кибервэр'"));
  await setValue('#pickerSearch', 'радарный сенсор');
  await waitFor("!!document.querySelector('#pickerResults .picker-row')", 'rated augment result');
  await evaluate(`(() => {
    const row = [...document.querySelectorAll('#pickerResults .picker-row')].find(item => item.querySelector('.picker-row-name')?.textContent.trim().startsWith('Радарный сенсор'));
    row?.click();
    return Boolean(row);
  })()`);
  await waitFor("!!document.getElementById('addAugmentRating')", 'augment rating dialog');
  check('Для импланта можно выбрать рейтинг до максимума', await evaluate("document.querySelectorAll('#addAugmentRating option').length") === 4);
  await setValue('#addAugmentRating', '2', 'change');
  const augmentPreview = await text('#addAugmentPreview');
  check('Выбор рейтинга заранее показывает цену, Сущность, доступность и ёмкость', augmentPreview.includes('8 000 ¥') && augmentPreview.includes('0,5') && augmentPreview.includes('6') && augmentPreview.includes('[2]'), augmentPreview);
  await screenshot('19-augment-rating.png');
  await click('[data-action="confirm-add-augment"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'augment rating dialog closed');
  await sleep(120);
  const radarAfterAdd = await evaluate(`(() => {
    const ch = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const augment = ch.augments.find(item => item.name.includes('Радарный сенсор'));
    const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.includes('Радарный сенсор'));
    return { rating: augment?.rating, unitCost: augment?.unitCost, unitEssence: augment?.unitEssence, avail: augment?.availPerLevel, capacity: augment?.capacityPerLevel, chips: card?.querySelector('.stat-chips')?.textContent.replace(/\\s+/g, ' ').trim() || '' };
  })()`);
  check('Добавленный имплант получает выбранный рейтинг и пересчитанные параметры', radarAfterAdd.rating === 2 && radarAfterAdd.unitCost === 8000 && Math.abs(radarAfterAdd.unitEssence - 0.5) < 0.0001 && radarAfterAdd.avail === 3 && radarAfterAdd.capacity === 1 && radarAfterAdd.chips.includes('[2]') && radarAfterAdd.chips.includes('6'), JSON.stringify(radarAfterAdd));
  const changedRadarRating = await evaluate(`(() => {
    const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.includes('Радарный сенсор'));
    const select = card.querySelector('select[data-key="rating"]');
    select.value = '4';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`);
  await sleep(120);
  const radarAtFour = await evaluate(`(() => {
    const ch = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const augment = ch.augments.find(item => item.name.includes('Радарный сенсор'));
    const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.includes('Радарный сенсор'));
    return { rating: augment?.rating, unitCost: augment?.unitCost, unitEssence: augment?.unitEssence, chips: card?.querySelector('.stat-chips')?.textContent.replace(/\\s+/g, ' ').trim() || '' };
  })()`);
  check('Смена рейтинга импланта в карточке пересчитывает цену, Сущность, доступность и ёмкость', changedRadarRating && radarAtFour.rating === 4 && radarAtFour.unitCost === 16000 && Math.abs(radarAtFour.unitEssence - 1) < 0.0001 && radarAtFour.chips.includes('[4]') && radarAtFour.chips.includes('12'), JSON.stringify(radarAtFour));
  await click('#mainContent .view-head [data-action="open-picker"]');
  await waitFor("!!document.getElementById('pickerSearch')", 'tiered augment picker');
  await setValue('#pickerSearch', 'вшитые рефлексы');
  await waitFor("!!document.querySelector('#pickerResults .picker-row')", 'tiered augment result');
  await evaluate(`(() => {
    const row = [...document.querySelectorAll('#pickerResults .picker-row')].find(item => item.querySelector('.picker-row-name')?.textContent.trim().startsWith('Вшитые рефлексы'));
    row?.click();
    return Boolean(row);
  })()`);
  await waitFor("!!document.getElementById('addAugmentRating')", 'tiered augment rating dialog');
  await setValue('#addAugmentRating', '2', 'change');
  const tierPreview = await text('#addAugmentPreview');
  check('Для импланта с таблицей рейтингов берутся значения выбранной строки', tierPreview.includes('149 000 ¥') && tierPreview.includes('3') && tierPreview.includes('12Л'), tierPreview);
  await screenshot('22-augment-tiers.png');
  await click('[data-action="confirm-add-augment"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'tiered augment dialog closed');
  const tierAugment = await stored();
  const wired = tierAugment.character.augments.find(item => item.name.includes('Вшитые рефлексы'));
  const wiredChips = await evaluate(`(() => {
    const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.includes('Вшитые рефлексы'));
    return card?.querySelector('.stat-chips')?.textContent.replace(/\\s+/g, ' ').trim() || '';
  })()`);
  check('Имплант с таблицей рейтингов получает цену, Сущность и доступность выбранного уровня', wired?.rating === 2 && wired?.unitCost === 149000 && Math.abs(wired?.unitEssence - 3) < 0.0001 && wiredChips.includes('12Л'), JSON.stringify(wired && { rating: wired.rating, unitCost: wired.unitCost, unitEssence: wired.unitEssence, chips: wiredChips }));
  await evaluate(`(() => {
    const input = [...document.querySelectorAll('#mainContent input[data-key="unitCost"]')].find(item => item.closest('.item-card')?.querySelector('.item-title')?.textContent.includes('Вшитые рефлексы'));
    if (!input) return false;
    input.value = '50000';
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`);
  await sleep(150);
  await send('Page.reload');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Импланты и препараты'", 'augments after reload with manual price');
  const manualAfterReload = await stored();
  const wiredAfterReload = manualAfterReload.character.augments.find(item => item.name.includes('Вшитые рефлексы'));
  check('Ручная правка цены рейтингового импланта переживает перезагрузку', wiredAfterReload?.unitCost === 50000, JSON.stringify({ unitCost: wiredAfterReload?.unitCost }));
  await click('#mainNav [data-nav="magic"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Магия'", 'magic after implants');
  const essenceMagic = await evaluate(`(() => ({ rating: document.querySelector('.magic-rating strong')?.textContent.trim() || '', warnings: [...document.querySelectorAll('#mainContent .warning-box')].map(item => item.textContent.replace(/\\s+/g, ' ').trim()).join(' | ') }))()`);
  check('Импланты снижают эффективную Магию на полные потерянные пункты Сущности', essenceMagic.rating === '1' && essenceMagic.warnings.includes('с 5 до 1'), JSON.stringify(essenceMagic));

  // --- Sidebar, wound penalties, attribute limits, lifestyle, junk ---
  await reloadToDemo();
  const sidebarBefore = await evaluate(`(() => {
    const sidebar = document.getElementById('sidebar');
    return { visible: getComputedStyle(sidebar).display !== 'none', collapsed: document.body.classList.contains('sidebar-collapsed'), contentWidth: document.getElementById('mainContent').getBoundingClientRect().width };
  })()`);
  await click('#menuToggle');
  await sleep(150);
  const sidebarCollapsed = await evaluate(`(() => {
    const sidebar = document.getElementById('sidebar');
    return { collapsed: document.body.classList.contains('sidebar-collapsed'), display: getComputedStyle(sidebar).display, expanded: document.getElementById('menuToggle').getAttribute('aria-expanded'), contentWidth: document.getElementById('mainContent').getBoundingClientRect().width };
  })()`);
  check('Кнопка меню сворачивает боковую панель на компьютере', sidebarBefore.visible && !sidebarBefore.collapsed && sidebarCollapsed.collapsed && sidebarCollapsed.display === 'none' && sidebarCollapsed.expanded === 'false' && sidebarCollapsed.contentWidth > sidebarBefore.contentWidth, JSON.stringify({ before: sidebarBefore, after: sidebarCollapsed }));
  await screenshot('23-sidebar-collapsed.png');
  await click('#menuToggle');
  await sleep(150);
  const sidebarBack = await evaluate(`(() => {
    const sidebar = document.getElementById('sidebar');
    return { collapsed: document.body.classList.contains('sidebar-collapsed'), display: getComputedStyle(sidebar).display, expanded: document.getElementById('menuToggle').getAttribute('aria-expanded') };
  })()`);
  check('Повторное нажатие возвращает боковую панель', !sidebarBack.collapsed && sidebarBack.display !== 'none' && sidebarBack.expanded === 'true', JSON.stringify(sidebarBack));

  await click('#mainNav [data-nav="character"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Досье'", 'character attribute caps');
  const attributeCap = await evaluate(`(() => {
    const row = document.querySelector('[data-attr-row="agility"]');
    const limit = row?.querySelector('[data-attr-max]');
    const note = document.querySelector('.attribute-limit-note');
    return { text: limit?.textContent.replace(/\\s+/g, ' ').trim() || '', title: limit?.getAttribute('title') || '', note: note?.textContent.replace(/\\s+/g, ' ').trim() || '' };
  })()`);
  check('В атрибутах в скобках показан предел с учётом имплантов', attributeCap.text.includes('2–7') && attributeCap.text.includes('(11)') && attributeCap.note.includes('с учётом имплантов') && attributeCap.note.includes('+4'), JSON.stringify(attributeCap));
  const attributeAutoBonus = await evaluate(`(() => {
    const row = document.querySelector('[data-attr-row="reaction"]');
    const auto = row?.querySelector('[data-attr-auto]');
    return { auto: auto?.textContent.trim() || '', manual: row?.querySelector('input[data-num-bind="attrBonus.reaction"]')?.value ?? '', total: row?.querySelector('[data-attr-total]')?.textContent.trim() || '', sources: auto?.getAttribute('data-attr-auto-sources') || '', title: auto?.getAttribute('title') || '' };
  })()`);
  check('В таблице атрибутов бонус импланта показан отдельно от ручного: Авто +1, вручную 0, итог 5', attributeAutoBonus.auto === '+1' && attributeAutoBonus.manual === '0' && attributeAutoBonus.total === '5' && attributeAutoBonus.sources.includes('Усилители реакции') && attributeAutoBonus.title.includes('Усилители реакции'), JSON.stringify(attributeAutoBonus));
  const characterLayout = await evaluate(`(() => {
    const details = document.querySelector('.meta-selected-preview.meta-selected-details');
    const firstInput = document.querySelector('[data-attr-row="agility"] .table-input');
    return { tag: details?.tagName || '', open: details?.open ?? null, firstAttrTop: Math.round(firstInput?.getBoundingClientRect().top || 0), viewport: window.innerHeight };
  })()`);
  check('Справка о метатипе свёрнута и не отодвигает атрибуты за первый экран', characterLayout.tag === 'DETAILS' && characterLayout.open === false && characterLayout.firstAttrTop > 0 && characterLayout.firstAttrTop < characterLayout.viewport, JSON.stringify(characterLayout));

  await click('#mainNav [data-nav="overview"]');
  await waitFor("!!document.querySelector('.hero h1')", 'overview for wounds');
  await click('[data-action="reset-damage"]');
  await sleep(120);
  const baseInitiative = await evaluate("parseInt(document.querySelector('.stat-tile .stat-value')?.textContent.trim(), 10)");
  const baseDefensive = await evaluate(`(() => {
    const tiles = [...document.querySelectorAll('.stat-tile')];
    const soak = tiles.find(tile => tile.querySelector('.stat-label')?.textContent.trim() === 'Сопротивление урону');
    const rows = [...document.querySelectorAll('.derived-row')];
    const row = name => rows.find(item => item.querySelector('span')?.textContent.trim() === name)?.querySelector('strong');
    return { soak: parseInt(soak?.querySelector('.stat-value')?.textContent.trim(), 10), composure: parseInt(row('Самоконтроль')?.textContent.trim(), 10), memory: parseInt(row('Память')?.textContent.trim(), 10) };
  })()`);
  for (let index = 0; index < 6; index += 1) {
    await click(`[data-action="track"][data-track="physical"][data-index="${index}"]`);
  }
  const physicalWound = await evaluate(`(() => {
    const blocks = [...document.querySelectorAll('.condition-block')];
    const byName = name => blocks.find(block => block.querySelector('.condition-name')?.textContent.trim() === name);
    const physical = byName('Физический урон');
    const stun = byName('Оглушающий урон');
    return {
      initiative: parseInt(document.querySelector('.stat-tile .stat-value')?.textContent.trim(), 10),
      physical: physical?.querySelector('.track-penalty')?.textContent.replace(/\\s+/g, ' ').trim() || '',
      stun: stun?.querySelector('.track-penalty')?.textContent.replace(/\\s+/g, ' ').trim() || '',
      footer: document.querySelector('.condition-foot')?.textContent.replace(/\\s+/g, ' ').trim() || '',
      reactionAttrPool: document.querySelector('.overview-attribute-item[data-roll-label="Реакция"]')?.dataset.rollPool || '',
      reactionAttrDetail: document.querySelector('.overview-attribute-item[data-roll-label="Реакция"]')?.dataset.rollDetail || '',
    };
  })()`);
  check('Под счётчиками урона подписано, сколько даёт штраф', physicalWound.physical.includes('−2') && physicalWound.stun.includes('0') && physicalWound.footer.includes('Итоговый штраф') && physicalWound.footer.includes('−2'), JSON.stringify(physicalWound));
  check('Штраф от физического урона сразу уменьшает инициативу', physicalWound.initiative === baseInitiative - 2, `${baseInitiative} → ${physicalWound.initiative}`);
  const woundedDefensive = await evaluate(`(() => {
    const tiles = [...document.querySelectorAll('.stat-tile')];
    const soak = tiles.find(tile => tile.querySelector('.stat-label')?.textContent.trim() === 'Сопротивление урону');
    const rows = [...document.querySelectorAll('.derived-row')];
    const row = name => rows.find(item => item.querySelector('span')?.textContent.trim() === name)?.querySelector('strong');
    return { soak: parseInt(soak?.querySelector('.stat-value')?.textContent.trim(), 10), composure: parseInt(row('Самоконтроль')?.textContent.trim(), 10), memory: parseInt(row('Память')?.textContent.trim(), 10) };
  })()`);
  check('Штраф от ран уменьшает сопротивление урону, самоконтроль и память', baseDefensive.soak === woundedDefensive.soak + 2 && baseDefensive.composure === woundedDefensive.composure + 2 && baseDefensive.memory === woundedDefensive.memory + 2, JSON.stringify({ base: baseDefensive, wounded: woundedDefensive }));
  check('Штраф от ран уменьшает и пул чистой характеристики вместе с маской Реакции', overviewAttributeRolls.entries['Реакция'].pool === '5' && physicalWound.reactionAttrPool === '3' && physicalWound.reactionAttrDetail === 'Реакция 5 (база 4 + бонус 1) − раны 2', JSON.stringify({ attr: overviewAttributeRolls.entries['Реакция'], woundedPool: physicalWound.reactionAttrPool, detail: physicalWound.reactionAttrDetail }));
  await screenshot('26-wounds.png');
  await click('#mainNav [data-nav="skills"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Навыки'", 'skills for wounds');
  const woundSkills = await evaluate(`(() => {
    const row = [...document.querySelectorAll('#skillsBody tbody tr.skill-row')].find(item => item.querySelector('.skill-name strong')?.textContent === 'Скрытность');
    return { pool: row?.querySelector('.skill-pool strong')?.textContent.trim() || '', wounded: [...document.querySelectorAll('#mainContent .toolbar .badge')].some(badge => badge.textContent.includes('Раны: −2')) };
  })()`);
  check('Штраф от ран сразу вычитается из пула навыков', woundSkills.pool === '9' && woundSkills.wounded, JSON.stringify(woundSkills));
  await click('#mainNav [data-nav="overview"]');
  await waitFor("!!document.querySelector('.hero h1')", 'overview for stun wounds');
  await click('[data-action="reset-damage"]');
  await sleep(100);
  for (let index = 0; index < 6; index += 1) {
    await click(`[data-action="track"][data-track="stun"][data-index="${index}"]`);
  }
  const stunWound = await evaluate(`(() => {
    const blocks = [...document.querySelectorAll('.condition-block')];
    const stun = blocks.find(block => block.querySelector('.condition-name')?.textContent.trim() === 'Оглушающий урон');
    return { penalty: stun?.querySelector('.track-penalty')?.textContent.replace(/\\s+/g, ' ').trim() || '', initiative: parseInt(document.querySelector('.stat-tile .stat-value')?.textContent.trim(), 10) };
  })()`);
  check('Оглушающий урон тоже сразу даёт штраф', stunWound.penalty.includes('−2') && stunWound.initiative === baseInitiative - 2, JSON.stringify(stunWound));
  await click('[data-action="reset-damage"]');
  await sleep(120);

  await click('#mainNav [data-nav="lifestyle"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Уровень жизни'", 'lifestyle view');
  const lifestyleView = await evaluate(`(() => {
    const summary = label => {
      const box = [...document.querySelectorAll('#mainContent .summary-box')].find(item => item.querySelector('.micro')?.textContent.trim() === label);
      return box?.querySelector('strong')?.textContent.replace(/\\s+/g, ' ').trim() || '';
    };
    return { categories: document.querySelectorAll('.lifestyle-category').length, levels: document.querySelector('[data-bind="lifestyle"]')?.options.length || 0, filters: Boolean(document.getElementById('lifestyleSearch') && document.getElementById('lifestyleType')), upgrades: document.querySelectorAll('.lifestyle-upgrade').length, total: summary('Итого в месяц') };
  })()`);
  check('Страница уровня жизни показывает категории, улучшения и фильтры', lifestyleView.categories === 4 && lifestyleView.levels === 9 && lifestyleView.filters && lifestyleView.upgrades > 10 && lifestyleView.total.includes('2 000'), JSON.stringify(lifestyleView));
  const toggledUpgrade = await evaluate(`(() => {
    const card = [...document.querySelectorAll('.lifestyle-upgrade')].find(item => item.querySelector('.lifestyle-upgrade-head strong')?.textContent === 'Арсенал');
    if (!card) return false;
    card.querySelector('[data-action="toggle-lifestyle-upgrade"]').click();
    return true;
  })()`);
  await sleep(150);
  const lifestyleAfter = await evaluate(`(() => {
    const ch = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const summary = label => {
      const box = [...document.querySelectorAll('#mainContent .summary-box')].find(item => item.querySelector('.micro')?.textContent.trim() === label);
      return box?.querySelector('strong')?.textContent.replace(/\\s+/g, ' ').trim() || '';
    };
    return { selected: ch.lifestyleUpgrades || [], total: summary('Итого в месяц'), points: summary('Очки улучшений'), selectedCards: document.querySelectorAll('.lifestyle-upgrade.is-selected').length };
  })()`);
  check('Улучшение жилья добавляет ежемесячную плату и очки', toggledUpgrade && lifestyleAfter.selected.includes('rf-lifestyle-upgrade-01') && lifestyleAfter.total.includes('3 000') && lifestyleAfter.points.includes('2 / 3') && lifestyleAfter.selectedCards === 1, JSON.stringify(lifestyleAfter));
  await screenshot('24-lifestyle.png');
  await setValue('#lifestyleType', 'Услуга', 'change');
  const serviceTypes = await evaluate("[...document.querySelectorAll('#lifestyleUpgradeCards .lifestyle-upgrade-meta .badge:first-child')].map(badge => badge.textContent.trim())");
  check('Фильтр типа улучшения оставляет только выбранный тип', serviceTypes.length > 0 && serviceTypes.every(value => value === 'Услуга'), JSON.stringify(serviceTypes.slice(0, 8)));
  await setValue('#lifestyleType', 'all', 'change');
  await setValue('[data-bind="lifestyle"]', 'sr5-lifestyle-9', 'change');
  await sleep(120);
  const commercialLife = await evaluate(`(() => {
    const ch = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const select = document.querySelector('[data-bind="lifestyle"]');
    return { lifestyle: ch.lifestyle, label: select?.options[select.selectedIndex]?.textContent.trim() || '', categories: [...document.querySelectorAll('.lifestyle-category-head strong')].map(item => item.textContent.replace(/\\s+/g, ' ').trim()) };
  })()`);
  check('Можно выбрать новый уровень жизни и увидеть его категории', commercialLife.lifestyle === 'sr5-lifestyle-9' && commercialLife.label.includes('Коммерческий') && commercialLife.categories.length === 4 && commercialLife.categories[0].includes('3'), JSON.stringify(commercialLife));

  await reloadToDemo();
  await click('#mainNav [data-nav="gear"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Снаряжение'", 'gear for junk');
  const gearWorkspace = await evaluate(`(() => {
    const tabs = [...document.querySelectorAll('.gear-tab')].map(tab => tab.textContent.replace(/\\s+/g, ' ').trim());
    return { tabs, oldButton: Boolean(document.querySelector('[data-action="open-inventory"]')), street: Boolean(document.getElementById('streetGearPanel')), deck: Boolean(document.getElementById('cyberdeckPanel')), matrixPanel: Boolean(document.getElementById('matrixGearPanel')), matrixTab: Boolean(document.querySelector('.gear-tab[data-tab="matrix"]')) };
  })()`);
  check('Снаряжение объединяет оружие, броню, оптику и аудио, уличное снаряжение и снаряжение нетраннера; кибердека вынесена в «Матрицу»', gearWorkspace.tabs.length === 6 && gearWorkspace.tabs.some(label => label.startsWith('Оптика и аудио')) && gearWorkspace.tabs.some(label => label.startsWith('Уличное снаряжение')) && gearWorkspace.tabs.some(label => label.startsWith('Снаряжение нетраннера')) && !gearWorkspace.tabs.some(label => label.startsWith('Кибердека')) && !gearWorkspace.oldButton && gearWorkspace.street && gearWorkspace.matrixPanel && gearWorkspace.matrixTab && !gearWorkspace.deck, JSON.stringify(gearWorkspace.tabs));
  const streetCatalogData = await evaluate(`(() => {
    const items = SR_DATA.gearMisc || [];
    const groups = [...new Set(items.map(item => item.group).filter(Boolean))];
    return { count: items.length, withSummary: items.filter(item => (item.summary || '').length > 20).length, groups: groups.length, gloves: items.some(item => item.name === 'Перчатки геккона'), tag: items.some(item => item.name === 'Метка безопасности'), binocular: items.some(item => item.name === 'Бинокль'), decks: (SR_DATA.cyberdecks || []).length };
  })()`);
  check('В каталоге уличного снаряжения больше сотни позиций с описаниями', streetCatalogData.count > 100 && streetCatalogData.withSummary === streetCatalogData.count && streetCatalogData.groups >= 8 && streetCatalogData.gloves && streetCatalogData.binocular && streetCatalogData.decks === 9, JSON.stringify({ count: streetCatalogData.count, groups: streetCatalogData.groups }));
  await click('.gear-tab[data-tab="street"]');
  await sleep(120);
  const streetOnly = await evaluate(`(() => ({ active: document.querySelector('.gear-tab.is-active')?.dataset.tab, street: Boolean(document.getElementById('streetGearPanel')), matrix: Boolean(document.getElementById('matrixGearPanel')), weapon: Boolean([...document.querySelectorAll('#mainContent .item-card .item-title')].find(item => item.textContent.includes('Арес Лайт Фаер 75'))), deck: Boolean(document.getElementById('cyberdeckPanel')) }))()`);
  check('Вкладка уличного снаряжения переключает содержимое окна и скрывает снаряжение нетраннера', streetOnly.active === 'street' && streetOnly.street && !streetOnly.matrix && !streetOnly.weapon && !streetOnly.deck, JSON.stringify(streetOnly));
  const gearTotalBefore = await evaluate(`(() => {
    const box = [...document.querySelectorAll('#mainContent .summary-box')].find(item => item.querySelector('.micro')?.textContent.trim() === 'Стоимость снаряжения');
    return Number.parseInt((box?.querySelector('strong')?.textContent || '').replace(/\\D/g, ''), 10);
  })()`);
  await evaluate("window.__streetOpenView = document.querySelector('.view')");
  await click('[data-action="toggle-street-catalog"]');
  await waitFor("!!document.getElementById('streetResults')", 'street catalog opened');
  const streetOpen = await evaluate(`({ results: document.querySelectorAll('#streetResults .street-gear-result').length, groups: document.querySelectorAll('#streetGroup option').length, description: document.querySelector('#streetResults .street-gear-result p')?.textContent.trim() || '', expanded: document.querySelector('[data-action="toggle-street-catalog"]')?.getAttribute('aria-expanded') })`);
  check('Каталог уличного снаряжения раскрывается и показывает категории с описаниями', streetOpen.results > 60 && streetOpen.groups > 6 && streetOpen.description.length > 30 && streetOpen.expanded === 'true', JSON.stringify({ results: streetOpen.results, groups: streetOpen.groups, description: streetOpen.description.slice(0, 70) }));
  const streetOpenInPlace = await evaluate(`({ sameView: document.querySelector('.view') === window.__streetOpenView, entering: !!document.querySelector('.view.is-entering') })`);
  check('Каталог уличного снаряжения раскрывается на месте, не пересобирая всю страницу', streetOpenInPlace.sameView, JSON.stringify(streetOpenInPlace));
  await setValue('#streetSearch', 'гекк');
  await sleep(120);
  const geckoRow = await evaluate(`(() => {
    const row = [...document.querySelectorAll('#streetResults .street-gear-result')].find(item => item.querySelector('strong')?.textContent.includes('Перчатки геккона'));
    return row ? { name: row.querySelector('strong')?.textContent.trim(), summary: row.querySelector('p')?.textContent.trim() || '' } : null;
  })()`);
  check('Поиск находит перчатки геккона и показывает описание', Boolean(geckoRow) && /клея|поверхность/i.test(geckoRow.summary), JSON.stringify(geckoRow && { name: geckoRow.name, summary: geckoRow.summary.slice(0, 90) }));
  const streetScrollBefore = await evaluate(`(() => {
    const row = [...document.querySelectorAll('#streetResults .street-gear-result')].find(item => item.querySelector('strong')?.textContent.includes('Перчатки геккона'));
    const mainEl = document.getElementById('mainContent');
    const previous = mainEl.style.scrollBehavior;
    mainEl.style.scrollBehavior = 'auto';
    row?.scrollIntoView({ block: 'center' });
    const top = mainEl.scrollTop;
    mainEl.style.scrollBehavior = previous;
    return top;
  })()`);
  await sleep(90);
  const streetAnchorBefore = await evaluate(`(() => {
    const row = [...document.querySelectorAll('#streetResults .street-gear-result')].find(item => item.querySelector('strong')?.textContent.includes('Перчатки геккона'));
    const button = row?.querySelector('[data-action="add-inventory-item"]');
    return button ? button.getBoundingClientRect().top : null;
  })()`);
  await evaluate(`(() => {
    const row = [...document.querySelectorAll('#streetResults .street-gear-result')].find(item => item.querySelector('strong')?.textContent.includes('Перчатки геккона'));
    row?.querySelector('[data-action="add-inventory-item"]')?.click();
    return Boolean(row);
  })()`);
  await sleep(160);
  const streetScrollAfter = await evaluate("document.getElementById('mainContent').scrollTop");
  check('Добавление уличного снаряжения не прокручивает страницу наверх', streetScrollAfter >= streetScrollBefore - 2 && streetScrollAfter - streetScrollBefore < 200, JSON.stringify({ before: streetScrollBefore, after: streetScrollAfter }));
  const streetAnchorAfter = await evaluate(`(() => {
    const row = [...document.querySelectorAll('#streetResults .street-gear-result')].find(item => item.querySelector('strong')?.textContent.includes('Перчатки геккона'));
    return row?.querySelector('[data-action="add-inventory-item"]')?.getBoundingClientRect().top ?? null;
  })()`);
  check('Добавленная строка не сдвигает нажатую карточку каталога: позиция карточки сохраняется', streetAnchorBefore !== null && streetAnchorAfter !== null && Math.abs(streetAnchorAfter - streetAnchorBefore) <= 1, JSON.stringify({ before: streetAnchorBefore, after: streetAnchorAfter, scrollBefore: streetScrollBefore, scrollAfter: streetScrollAfter }));
  const gearAdded = await evaluate(`(() => {
    const ch = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const entry = ch.inventory?.[0] || null;
    return { rows: document.querySelectorAll('.inventory-row').length, item: entry, description: document.querySelector('.inventory-row-summary')?.textContent.trim() || '' };
  })()`);
  check('Позиция из уличного снаряжения добавляется в инвентарь вместе с описанием', gearAdded.rows === 1 && gearAdded.item?.name.includes('Перчатки геккона') && gearAdded.item?.cost === 250 && gearAdded.item?.qty === 1 && gearAdded.item?.summary.length > 20 && gearAdded.description.length > 20, JSON.stringify({ rows: gearAdded.rows, name: gearAdded.item?.name, cost: gearAdded.item?.cost, qty: gearAdded.item?.qty }));
  const compactInventory = await evaluate(`(() => {
    const row = document.querySelector('#streetInventoryList .inventory-row');
    const details = row?.querySelector('.inventory-row-more');
    const qty = row?.querySelector('[data-inventory-field="qty"]');
    const cost = row?.querySelector('[data-inventory-field="cost"]');
    const summary = row?.querySelector('.inventory-row-summary');
    const shown = el => {
      if (!el) return false;
      const closed = el.closest('details:not([open])');
      if (closed && !el.closest('summary')) return false;
      return el.checkVisibility ? el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) : el.getBoundingClientRect().height > 0;
    };
    return { compact: Boolean(row?.classList.contains('is-compact')), detailsOpen: details?.open ?? null, summaryText: details?.querySelector('summary')?.textContent.trim() || '', qtyVisible: shown(qty), costVisible: shown(cost), summaryVisible: shown(summary), costInDetails: Boolean(details?.querySelector('[data-inventory-field="cost"]')), summaryInDetails: Boolean(details?.querySelector('.inventory-row-summary')), rowHeight: Math.round(row?.getBoundingClientRect().height || 0) };
  })()`);
  check('Строка инвентаря компактная: видны название, количество и рейтинг, а описание, цена, заметка, онлайн и удаление спрятаны в спойлер «Подробнее»', compactInventory.compact && compactInventory.detailsOpen === false && compactInventory.summaryText === 'Подробнее' && compactInventory.qtyVisible && !compactInventory.costVisible && !compactInventory.summaryVisible && compactInventory.costInDetails && compactInventory.summaryInDetails && compactInventory.rowHeight < 100, JSON.stringify(compactInventory));
  await click('#streetInventoryList .inventory-row .inventory-row-more > summary');
  await sleep(100);
  const compactInventoryOpened = await evaluate(`(() => { const row = document.querySelector('#streetInventoryList .inventory-row'); const details = row?.querySelector('.inventory-row-more'); const cost = row?.querySelector('[data-inventory-field="cost"]'); const summary = row?.querySelector('.inventory-row-summary'); const shown = el => Boolean(el && (el.checkVisibility ? el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) : el.getBoundingClientRect().height > 0)); return { open: details?.open === true, costVisible: shown(cost), summaryVisible: shown(summary) }; })()`);
  check('Спойлер «Подробнее» раскрывает описание и поле цены прямо в строке инвентаря', compactInventoryOpened.open && compactInventoryOpened.costVisible && compactInventoryOpened.summaryVisible, JSON.stringify(compactInventoryOpened));
  await click('#streetInventoryList .inventory-row .inventory-row-more > summary');
  await sleep(80);
  await setValue('[data-inventory-field="qty"]', '2', 'change');
  await sleep(160);
  const junkQty = await evaluate("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.inventory[0].qty");
  check('Количество уличного снаряжения меняется', junkQty === 2, String(junkQty));
  await setValue('#streetSearch', '');
  await setValue('#streetGroup', 'Оптика', 'change');
  await sleep(140);
  const opticsResults = await evaluate(`(() => {
    const rows = [...document.querySelectorAll('#streetResults .street-gear-result')];
    return { count: rows.length, groups: rows.map(row => row.querySelector('.badge')?.textContent.trim() || ''), hasBinocular: rows.some(row => row.querySelector('strong')?.textContent.trim() === 'Бинокль') };
  })()`);
  check('Категория уличного снаряжения оставляет только оптику', opticsResults.count > 2 && opticsResults.hasBinocular && opticsResults.groups.every(group => group === 'Оптика'), JSON.stringify({ count: opticsResults.count, groups: [...new Set(opticsResults.groups)] }));
  await click('.street-custom-details > summary');
  await setValue('#customInventoryName', 'Моток изоленты');
  await setValue('#customInventoryCost', '50', 'change');
  await setValue('#customInventoryNote', 'Тестовая позиция');
  await click('[data-action="add-custom-inventory-item"]');
  await sleep(160);
  const junkCustom = await evaluate(`(() => {
    const ch = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    return { rows: document.querySelectorAll('.inventory-row').length, names: (ch.inventory || []).map(item => item.name), costs: (ch.inventory || []).map(item => item.cost) };
  })()`);
  check('В уличное снаряжение можно добавить свою позицию', junkCustom.rows === 2 && junkCustom.names.includes('Моток изоленты') && junkCustom.names.includes('Перчатки геккона') && junkCustom.costs.includes(50), JSON.stringify(junkCustom));
  await screenshot('25-street-gear.png');
  const junkClosed = await evaluate(`(() => {
    const box = [...document.querySelectorAll('#mainContent .summary-box')].find(item => item.querySelector('.micro')?.textContent.trim() === 'Стоимость снаряжения');
    const tab = document.querySelector('.gear-tab[data-tab="street"]');
    return { total: Number.parseInt((box?.querySelector('strong')?.textContent || '').replace(/\\D/g, ''), 10), tab: tab?.textContent.replace(/\\s+/g, ' ').trim() || '' };
  })()`);
  check('Стоимость уличного снаряжения входит в стоимость снаряжения', junkClosed.total - gearTotalBefore === 550 && junkClosed.tab.includes('2'), JSON.stringify({ before: gearTotalBefore, ...junkClosed }));
  await click('[data-action="toggle-street-catalog"]');
  await sleep(120);
  const streetClosed = await evaluate(`({ resultsGone: !document.getElementById('streetResults'), expanded: document.querySelector('[data-action="toggle-street-catalog"]')?.getAttribute('aria-expanded') === 'false', sameView: document.querySelector('.view') === window.__streetOpenView, entering: !!document.querySelector('.view.is-entering') })`);
  check('Каталог уличного снаряжения сворачивается обратно без пересоздания страницы', streetClosed.resultsGone && streetClosed.expanded && streetClosed.sameView, JSON.stringify(streetClosed));

  // --- Optics & audio: devices with capacity and compatible visual/audio enhancements ---
  await reloadToDemo();
  await click('#mainNav [data-nav="gear"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Снаряжение'", 'gear for optics/audio');
  const opticsGearTotalBefore = await evaluate(`(() => {
    const box = [...document.querySelectorAll('#mainContent .summary-box')].find(item => item.querySelector('.micro')?.textContent.trim() === 'Стоимость снаряжения');
    return Number.parseInt((box?.querySelector('strong')?.textContent || '').replace(/\\D/g, ''), 10);
  })()`);
  await click('.gear-tab[data-tab="optics"]');
  await sleep(180);
  const opticsWorkspace = await evaluate(`(() => {
    const cards = [...document.querySelectorAll('#opticsPanel [data-optics-device]')];
    const names = cards.map(card => card.querySelector('strong')?.textContent.trim() || '');
    const glasses = cards.find(card => card.dataset.opticsDevice === 'sr5-street-027');
    const headset = cards.find(card => card.dataset.opticsDevice === 'sr5-street-043');
    const activeTab = document.querySelector('.gear-tab.is-active')?.dataset.tab || '';
    const details = document.querySelector('#opticsPanel .optics-device-details');
    return {
      panel: Boolean(document.getElementById('opticsPanel')), activeTab, names,
      spoilerClosed: details ? details.open === false : null,
      spoilerLabel: details?.querySelector('summary strong')?.textContent.trim() || '',
      spoilerHint: details?.querySelector('.optics-device-summary-hint')?.textContent.trim() || '',
      glassesCapacityOptions: glasses?.querySelectorAll('[data-optics-capacity] option').length || 0,
      glassesPrice: glasses?.querySelector('[data-optics-price]')?.textContent.trim() || '',
      headsetTitle: headset?.querySelector('strong')?.textContent.trim() || '',
      emptyOwned: Boolean(document.querySelector('#opticsOwnedList .empty-state')),
      street: Boolean(document.getElementById('streetGearPanel')), matrix: Boolean(document.getElementById('matrixGearPanel')),
    };
  })()`);
  check('Вкладка «Оптика и аудио» прячет каталог из 11 устройств под закрытый спойлер «Добавить устройство» и показывает компактную подсказку', opticsWorkspace.panel && opticsWorkspace.activeTab === 'optics' && opticsWorkspace.names.length === 11 && ['Очки', 'Линзы', 'Гоглы', 'Бинокль', 'Монокль', 'Камера', 'Гарнитура (наушники)', 'Ушной вкладыш (наушники-вкладыши)', 'Направленный микрофон', 'Всенаправленный микрофон', 'Лазерный микрофон'].every(name => opticsWorkspace.names.includes(name)) && opticsWorkspace.spoilerClosed === true && opticsWorkspace.spoilerLabel === 'Добавить устройство' && opticsWorkspace.spoilerHint.includes('Очки') && opticsWorkspace.glassesCapacityOptions === 4 && opticsWorkspace.glassesPrice === '100 ¥' && opticsWorkspace.headsetTitle === 'Гарнитура (наушники)' && opticsWorkspace.emptyOwned && !opticsWorkspace.street && !opticsWorkspace.matrix, JSON.stringify(opticsWorkspace));
  await click('#opticsPanel .optics-device-details > summary');
  await sleep(130);
  const opticsSpoilerOpen = await evaluate(`(() => { const details = document.querySelector('#opticsPanel .optics-device-details'); const host = document.getElementById('opticsCatalogHost'); return { open: details?.open ?? false, hostHeight: Math.round(host?.getBoundingClientRect().height || 0), cards: host?.querySelectorAll('[data-optics-device]').length || 0 }; })()`);
  check('Спойлер «Добавить устройство» раскрывается по клику и показывает каталог очков, гарнитур и микрофонов', opticsSpoilerOpen.open && opticsSpoilerOpen.hostHeight > 0 && opticsSpoilerOpen.cards === 11, JSON.stringify(opticsSpoilerOpen));

  await setValue('[data-optics-device="sr5-street-027"] [data-optics-capacity]', '3', 'change');
  await sleep(120);
  const opticsGlassesPrice = await text('[data-optics-device="sr5-street-027"] [data-optics-price]');
  await click('[data-optics-device="sr5-street-027"] [data-action="add-optics-device"]');
  await sleep(220);
  const opticsGlassesAdded = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const entry = c.inventory.find(item => item.catalogId === 'sr5-street-027');
    const row = document.querySelector('#opticsOwnedList [data-inventory-host]');
    return { priceBeforeAdd: ${JSON.stringify(opticsGlassesPrice)}, capacity: entry?.capacity, cost: entry?.cost, accessories: entry?.accessories?.length, rows: document.querySelectorAll('#opticsOwnedList .inventory-row').length, rowText: row?.textContent.replace(/\\s+/g, ' ').trim() || '', optionValues: [...(row?.querySelectorAll('[data-inventory-accessory-select] option') || [])].map(option => option.value) };
  })()`);
  check('Очки за 100 ¥/ёмкость: выбор ёмкости 3 сразу показывает 300 ¥, добавление создаёт устройство с 3 свободными слотами и списком усилителей зрения', opticsGlassesPrice === '300 ¥' && opticsGlassesAdded.priceBeforeAdd === '300 ¥' && opticsGlassesAdded.capacity === 3 && opticsGlassesAdded.cost === 300 && opticsGlassesAdded.accessories === 0 && opticsGlassesAdded.rows === 1 && opticsGlassesAdded.rowText.includes('Занято 0 из 3 ёмкости') && opticsGlassesAdded.optionValues.includes('sr5-street-034') && opticsGlassesAdded.optionValues.includes('sr5-street-039:2') && !opticsGlassesAdded.optionValues.includes('sr5-street-047:1'), JSON.stringify(opticsGlassesAdded));

  await setValue('[data-inventory-accessory-select]', 'sr5-street-039:2', 'change');
  await click('#opticsOwnedList [data-action="add-inventory-accessory"]');
  await sleep(180);
  await setValue('[data-inventory-accessory-select]', 'sr5-street-034', 'change');
  await click('#opticsOwnedList [data-action="add-inventory-accessory"]');
  await sleep(180);
  const opticsGlassesModded = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const entry = c.inventory.find(item => item.catalogId === 'sr5-street-027');
    const row = document.querySelector('#opticsOwnedList [data-inventory-host]');
    return { capacity: entry?.capacity, hostCost: entry?.cost, totalCost: entry?.cost + (entry?.accessories || []).reduce((sum, item) => sum + item.cost, 0), accessories: (entry?.accessories || []).map(item => ({ catalogId: item.catalogId, rating: item.rating, capacity: item.capacity, cost: item.cost })), rowText: row?.textContent.replace(/\\s+/g, ' ').trim() || '' };
  })()`);
  check('В очки на 3 ёмкости устанавливаются «Усиление зрения» рейтинга 2 (занимает 2, стоит 1 000 ¥) и «Сумеречное Зрение» (1 ёмкость, 500 ¥)', opticsGlassesModded.capacity === 3 && opticsGlassesModded.hostCost === 300 && opticsGlassesModded.totalCost === 1800 && JSON.stringify(opticsGlassesModded.accessories) === JSON.stringify([{ catalogId: 'sr5-street-039', rating: 2, capacity: 2, cost: 1000 }, { catalogId: 'sr5-street-034', rating: null, capacity: 1, cost: 500 }]) && opticsGlassesModded.rowText.includes('Занято 3 из 3 ёмкости') && opticsGlassesModded.rowText.includes('Итого с комплектующими1 800 ¥') && opticsGlassesModded.rowText.includes('Свободной ёмкости не хватает'), JSON.stringify(opticsGlassesModded));

  await setValue('[data-inventory-capacity]', '1', 'change');
  await sleep(160);
  const opticsShrinkBlocked = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const entry = c.inventory.find(item => item.catalogId === 'sr5-street-027');
    return { capacity: entry?.capacity, selected: document.querySelector('[data-inventory-capacity]')?.value || '', lastToast: [...document.querySelectorAll('.toast')].pop()?.textContent || '' };
  })()`);
  check('Нельзя уменьшить ёмкость очков ниже занятой: значение возвращается к 3 и показывается понятное объяснение', opticsShrinkBlocked.capacity === 3 && opticsShrinkBlocked.selected === '3' && opticsShrinkBlocked.lastToast.includes('Нельзя уменьшить ёмкость ниже 3'), JSON.stringify(opticsShrinkBlocked));

  await setValue('[data-inventory-capacity]', '4', 'change');
  await sleep(160);
  const opticsCapacityUp = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const entry = c.inventory.find(item => item.catalogId === 'sr5-street-027');
    return { capacity: entry?.capacity, cost: entry?.cost, rowText: document.querySelector('#opticsOwnedList [data-inventory-host]')?.textContent.replace(/\\s+/g, ' ').trim() || '' };
  })()`);
  check('Увеличение ёмкости очков до 4 пересчитывает цену устройства до 400 ¥ и итог с комплектующими до 1 900 ¥', opticsCapacityUp.capacity === 4 && opticsCapacityUp.cost === 400 && opticsCapacityUp.rowText.includes('Занято 3 из 4 ёмкости') && opticsCapacityUp.rowText.includes('Итого с комплектующими1 900 ¥'), JSON.stringify(opticsCapacityUp));

  const removedTwilight = await evaluate(`(() => {
    const row = document.querySelector('#opticsOwnedList [data-inventory-host]');
    const item = [...(row?.querySelectorAll('.inventory-accessories-list li') || [])].find(node => node.textContent.includes('Сумеречное Зрение'));
    item?.querySelector('[data-action="remove-inventory-accessory"]')?.click();
    return Boolean(item);
  })()`);
  await sleep(180);
  const opticsAfterRemove = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const entry = c.inventory.find(item => item.catalogId === 'sr5-street-027');
    return { capacity: entry?.capacity, accessories: entry?.accessories?.map(item => item.catalogId), rowText: document.querySelector('#opticsOwnedList [data-inventory-host]')?.textContent.replace(/\\s+/g, ' ').trim() || '' };
  })()`);
  check('Комплектующую можно снять: «Сумеречное Зрение» освобождает ёмкость, а «Усиление зрения» остаётся', removedTwilight && opticsAfterRemove.capacity === 4 && JSON.stringify(opticsAfterRemove.accessories) === JSON.stringify(['sr5-street-039']) && opticsAfterRemove.rowText.includes('Занято 2 из 4 ёмкости') && opticsAfterRemove.rowText.includes('Итого с комплектующими1 400 ¥'), JSON.stringify(opticsAfterRemove));

  await setValue('[data-optics-device="sr5-street-043"] [data-optics-capacity]', '3', 'change');
  await click('[data-optics-device="sr5-street-043"] [data-action="add-optics-device"]');
  await sleep(220);
  const headsetFirstOption = await evaluate(`(() => {
    const row = [...document.querySelectorAll('#opticsOwnedList [data-inventory-host]')].find(node => node.textContent.includes('Гарнитура'));
    const select = row?.querySelector('[data-inventory-accessory-select]');
    const values = [...(select?.options || [])].map(option => option.value);
    if (select) { select.value = 'sr5-street-047:1'; select.dispatchEvent(new Event('change', { bubbles: true })); }
    row?.querySelector('[data-action="add-inventory-accessory"]')?.click();
    return { values, clicked: Boolean(select) };
  })()`);
  await sleep(200);
  const headsetSecondOption = await evaluate(`(() => {
    const row = [...document.querySelectorAll('#opticsOwnedList [data-inventory-host]')].find(node => node.textContent.includes('Гарнитура'));
    const select = row?.querySelector('[data-inventory-accessory-select]');
    const values = [...(select?.options || [])].map(option => option.value);
    if (select) { select.value = 'sr5-street-049'; select.dispatchEvent(new Event('change', { bubbles: true })); }
    row?.querySelector('[data-action="add-inventory-accessory"]')?.click();
    return { values, clicked: Boolean(select) };
  })()`);
  await sleep(220);
  const headsetResult = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const entry = c.inventory.find(item => item.catalogId === 'sr5-street-043');
    const row = [...document.querySelectorAll('#opticsOwnedList [data-inventory-host]')].find(node => node.textContent.includes('Гарнитура'));
    const totalBox = [...document.querySelectorAll('#mainContent .summary-box')].find(item => item.querySelector('.micro')?.textContent.trim() === 'Стоимость снаряжения');
    return { capacity: entry?.capacity, hostCost: entry?.cost, accessories: (entry?.accessories || []).map(item => ({ catalogId: item.catalogId, rating: item.rating, capacity: item.capacity, cost: item.cost })), rowText: row?.textContent.replace(/\\s+/g, ' ').trim() || '', gearTotal: Number.parseInt((totalBox?.querySelector('strong')?.textContent || '').replace(/\\D/g, ''), 10), summary: document.getElementById('opticsInventorySummary')?.textContent || '' };
  })()`);
  check('Гарнитура (наушники) с ёмкостью 3 принимает «Усиление слуха» рейтинга 1 и «Пространственное распознавание»; в списке только совместимые аудиоусилители', headsetFirstOption.clicked && headsetFirstOption.values.includes('sr5-street-047:1') && headsetFirstOption.values.includes('sr5-street-049') && !headsetFirstOption.values.includes('sr5-street-034') && headsetSecondOption.clicked && headsetResult.capacity === 3 && headsetResult.hostCost === 150 && JSON.stringify(headsetResult.accessories) === JSON.stringify([{ catalogId: 'sr5-street-047', rating: 1, capacity: 1, cost: 500 }, { catalogId: 'sr5-street-049', rating: null, capacity: 2, cost: 1000 }]) && headsetResult.rowText.includes('Занято 3 из 3 ёмкости') && headsetResult.rowText.includes('Итого с комплектующими1 650 ¥'), JSON.stringify({ headsetFirstOption, headsetSecondOption, headsetResult }));
  check('Стоимость устройств и установленных комплектующих входит в общий бюджет снаряжения: 1 400 ¥ за очки + 1 650 ¥ за гарнитуру = +3 050 ¥', headsetResult.gearTotal - opticsGearTotalBefore === 3050 && headsetResult.summary.replace(/\u00a0/g, ' ').includes('3 050 ¥'), JSON.stringify({ before: opticsGearTotalBefore, after: headsetResult.gearTotal, summary: headsetResult.summary }));
  await sleep(4800);
  await evaluate("document.getElementById('opticsPanel')?.scrollIntoView({ block: 'start' })");
  await sleep(150);
  await screenshot('104-optics-accessories.png');

  await evaluate(`(() => {
    const saved = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1'));
    saved.character.inventory.push({ uid: 'legacy-glasses', catalogId: 'sr5-street-027', name: 'Очки', group: 'Оптика', qty: 1, cost: 0, summary: 'Носятся на переносице.', wireless: true });
    saved.ui.gearTab = 'optics';
    localStorage.setItem('shadowrun5-shadow-sheet-v1', JSON.stringify(saved));
    return true;
  })()`);
  await send('Page.reload');
  await waitFor("document.readyState === 'complete' && !!document.querySelector('.view-title')", 'optics after legacy import');
  await sleep(200);
  const opticsLegacy = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const entry = c.inventory.find(item => item.uid === 'legacy-glasses');
    const row = [...document.querySelectorAll('#opticsOwnedList [data-inventory-host]')].find(node => node.textContent.includes('Занято 0 из 1 ёмкости'));
    return { capacity: entry?.capacity, cost: entry?.cost, accessories: entry?.accessories?.length, wired: entry?.wireless === true, rowFound: Boolean(row), capacityField: Boolean(row?.querySelector('[data-inventory-capacity]')), rowText: row?.textContent.replace(/\\s+/g, ' ').trim() || '' };
  })()`);
  check('Старые очки без ёмкости и комплектующих при загрузке автоматически получают минимальную ёмкость 1 за 100 ¥ и становятся настраиваемыми', opticsLegacy.capacity === 1 && opticsLegacy.cost === 100 && opticsLegacy.accessories === 0 && opticsLegacy.wired && opticsLegacy.rowFound && opticsLegacy.capacityField && opticsLegacy.rowText.includes('Ёмкость') && opticsLegacy.rowText.includes('Комплектующие'), JSON.stringify(opticsLegacy));

  // --- Armor modifications and cyberdeck workspace ---
  await reloadToDemo();
  await click('#mainNav [data-nav="gear"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Снаряжение'", 'gear for armor mods');
  await click('.gear-tab[data-tab="armor"]');
  await sleep(120);
  const armorModSetup = await evaluate(`(() => {
    const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.trim() === 'Бронекуртка');
    const details = card?.querySelector('.armor-mods-details');
    if (!details) return null;
    details.open = true;
    const select = details.querySelector('[data-armor-mod-select]');
    const options = [...select.options].map(option => option.textContent);
    const chemical = [...select.options].find(option => option.textContent.startsWith('Химзащита'));
    select.value = chemical.value;
    details.querySelector('[data-armor-mod-rating]').value = '2';
    details.querySelector('[data-action="add-armor-mod"]').click();
    return { options, cardName: card.querySelector('.item-title')?.textContent.trim() };
  })()`);
  check('У брони есть выбор модификаций с ёмкостью, ценами и описаниями', armorModSetup && armorModSetup.options.length === 7 && armorModSetup.options.some(option => option.includes('Химзащита') && option.includes('ёмкость × рейтинг')) && armorModSetup.options.some(option => option.includes('Шоковые Примочки') && option.includes('ёмкость 2')), JSON.stringify(armorModSetup?.options));
  await sleep(150);
  const armorModAfter = await evaluate(`(() => {
    const ch = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const armor = ch.armor.find(item => item.name === 'Бронекуртка');
    const mod = armor?.mods?.[0] || null;
    const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.trim() === 'Бронекуртка');
    return { count: armor?.mods?.length, name: mod?.name, rating: mod?.rating, cost: mod?.cost, summary: mod?.summary || '', card: card?.textContent.replace(/\\s+/g, ' ').trim() || '' };
  })()`);
  check('Модификация брони получает рейтинг, цену и описание', armorModAfter.count === 1 && armorModAfter.name === 'Химзащита' && armorModAfter.rating === 2 && armorModAfter.cost === 500 && armorModAfter.summary.includes('токсинов') && armorModAfter.card.includes('Химзащита') && armorModAfter.card.includes('ёмкость 2 / 12'), JSON.stringify({ count: armorModAfter.count, name: armorModAfter.name, rating: armorModAfter.rating, cost: armorModAfter.cost }));
  const armorRepeatOptions = await evaluate(`(() => {
    const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.trim() === 'Бронекуртка');
    const details = card?.querySelector('.armor-mods-details');
    if (!details) return [];
    details.open = true;
    return [...details.querySelectorAll('[data-armor-mod-select] option')].map(option => option.textContent);
  })()`);
  check('Уже установленная модификация брони не предлагается повторно', armorRepeatOptions.length === 6 && armorRepeatOptions.every(option => !option.startsWith('Химзащита')), JSON.stringify(armorRepeatOptions));
  await evaluate(`(() => {
    const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.trim() === 'Бронекуртка');
    const details = card?.querySelector('.armor-mods-details');
    if (details) details.open = true;
  })()`);
  await sleep(120);
  await screenshot('30-armor-mods.png');

  await click('#mainNav [data-nav="matrix"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Кибердека'", 'matrix view');
  const deckCatalog = await evaluate(`(() => {
    const decks = SR_DATA.cyberdecks || [];
    return { panel: Boolean(document.getElementById('cyberdeckPanel')), count: decks.length, descriptions: decks.filter(deck => (deck.summary || '').length > 30).length, cards: document.querySelectorAll('.cyberdeck-catalog-card').length, hasChars: [...new Set(decks.flatMap(deck => [deck.attack, deck.sleaze, deck.dataProcessing, deck.firewall, deck.programs]))].every(value => typeof value === 'number'), matrixGear: Boolean(document.getElementById('matrixGearPanel')), matrixGearSummary: [...document.querySelectorAll('#mainContent .summary-box')].some(item => item.querySelector('.micro')?.textContent.trim() === 'Снаряжение нетраннера') };
  })()`);
  check('Для нетраннера осталась отдельная вкладка с каталогом кибердек и характеристиками; снаряжения нетраннера там больше нет', deckCatalog.panel && !deckCatalog.matrixGear && !deckCatalog.matrixGearSummary && deckCatalog.count === 9 && deckCatalog.descriptions === 9 && deckCatalog.cards === 9 && deckCatalog.hasChars, JSON.stringify(deckCatalog));
  const deckAnchor = await evaluate(`(() => {
    const mainEl = document.getElementById('mainContent');
    const previous = mainEl.style.scrollBehavior;
    mainEl.style.scrollBehavior = 'auto';
    const button = document.querySelector('[data-action="add-cyberdeck"][data-id="sr5-cyberdeck-01"]');
    button?.scrollIntoView({ block: 'center' });
    const top = mainEl.scrollTop;
    const rect = button?.getBoundingClientRect();
    mainEl.style.scrollBehavior = previous;
    window.__matrixViewBefore = document.querySelector('.view');
    return { scrollTop: top, buttonTop: rect?.top ?? null };
  })()`);
  await sleep(90);
  const deckTotalBefore = await evaluate(`(() => { const box = [...document.querySelectorAll('#mainContent .summary-box')].find(item => item.querySelector('.micro')?.textContent.trim() === 'Стоимость Матрицы'); return Number.parseInt((box?.querySelector('strong')?.textContent || '').replace(/\\D/g, ''), 10); })()`);
  await click('[data-action="add-cyberdeck"][data-id="sr5-cyberdeck-01"]');
  await sleep(150);
  const deckAfter = await evaluate(`(() => {
    const ch = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const deck = ch.cyberdecks?.[0] || null;
    const card = document.querySelector('#mainContent .item-card[data-arr="cyberdecks"]') || document.querySelector('#mainContent .item-card');
    const box = [...document.querySelectorAll('#mainContent .summary-box')].find(item => item.querySelector('.micro')?.textContent.trim() === 'Стоимость Матрицы');
    return { count: ch.cyberdecks?.length, name: deck?.name, deviceRating: deck?.deviceRating, attack: deck?.attack, cost: deck?.cost, summary: deck?.summary || '', activeTab: document.querySelector('#mainNav .nav-item.is-active')?.dataset.nav, total: Number.parseInt((box?.querySelector('strong')?.textContent || '').replace(/\\D/g, ''), 10), disabled: document.querySelector('[data-action="add-cyberdeck"][data-id="sr5-cyberdeck-01"]')?.disabled };
  })()`);
  check('Кибердека добавляется в отдельную вкладку декера и в стоимость Матрицы', deckAfter.count === 1 && deckAfter.name === 'Эрика МЦД-1' && deckAfter.deviceRating === 1 && deckAfter.attack === 4 && deckAfter.cost === 49500 && deckAfter.summary.length > 30 && deckAfter.activeTab === 'matrix' && deckAfter.total - deckTotalBefore === 49500 && deckAfter.disabled, JSON.stringify({ count: deckAfter.count, name: deckAfter.name, attack: deckAfter.attack, totalDelta: deckAfter.total - deckTotalBefore, disabled: deckAfter.disabled }));
  const deckStability = await evaluate(`(() => {
    const button = document.querySelector('[data-action="add-cyberdeck"][data-id="sr5-cyberdeck-01"]');
    return { sameView: document.querySelector('.view') === window.__matrixViewBefore, entering: !!document.querySelector('.view.is-entering'), scrollTop: document.getElementById('mainContent').scrollTop, buttonTop: button?.getBoundingClientRect().top ?? null };
  })()`);
  check('Добавление кибердеки обновляет только её раздел: страница не мигает и не возвращается наверх', deckStability.sameView && deckStability.scrollTop > 100 && deckAnchor.buttonTop !== null && deckStability.buttonTop !== null && Math.abs(deckStability.buttonTop - deckAnchor.buttonTop) <= 4, JSON.stringify({ anchor: deckAnchor, after: deckStability }));
  await screenshot('31-cyberdeck.png');
  await click('#mainNav [data-nav="gear"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Снаряжение'", 'gear for matrix gear');
  await click('.gear-tab[data-tab="matrix"]');
  await waitFor("!!document.getElementById('matrixGearPanel')", 'matrix gear inside gear tab');
  const gearMatrix = await evaluate(`(() => ({
    activeTab: document.querySelector('#mainNav .nav-item.is-active')?.dataset.nav || '',
    activeGearTab: document.querySelector('.gear-tab.is-active')?.dataset.tab || '',
    tabLabel: document.querySelector('.gear-tab[data-tab="matrix"]')?.textContent.replace(/\s+/g, ' ').trim() || '',
    panel: Boolean(document.getElementById('matrixGearPanel')),
    heading: document.querySelector('#matrixGearPanel h2')?.textContent.replace(/\s+/g, ' ').trim() || '',
    street: Boolean(document.getElementById('streetGearPanel')),
    weapon: Boolean([...document.querySelectorAll('#mainContent .item-card .item-title')].find(item => item.textContent.includes('Арес Лайт Фаер 75'))),
    deckCatalog: Boolean(document.querySelector('.cyberdeck-catalog-card')),
    toggle: Boolean(document.querySelector('#matrixGearPanel [data-action="toggle-matrix-catalog"]')),
  }))()`);
  check('Снаряжение нетраннера перенесено в «Снаряжение» отдельной вкладкой, а не осталось в «Матрице»', gearMatrix.activeTab === 'gear' && gearMatrix.activeGearTab === 'matrix' && gearMatrix.tabLabel.startsWith('Снаряжение нетраннера') && gearMatrix.panel && gearMatrix.heading.startsWith('Снаряжение нетраннера') && !gearMatrix.street && !gearMatrix.weapon && !gearMatrix.deckCatalog && gearMatrix.toggle, JSON.stringify(gearMatrix));
  await evaluate("document.querySelectorAll('.toast').forEach(node => node.remove())");
  await screenshot('89-gear-matrix.png');
  await evaluate("window.__matrixCatalogView = document.querySelector('.view')");
  await click('[data-action="toggle-matrix-catalog"]');
  await waitFor("!!document.getElementById('matrixResults')", 'matrix catalog opened');
  const matrixOpenInPlace = await evaluate(`({ sameView: document.querySelector('.view') === window.__matrixCatalogView, entering: !!document.querySelector('.view.is-entering') })`);
  check('Каталог снаряжения нетраннера раскрывается на месте, без перерисовки всей страницы', matrixOpenInPlace.sameView, JSON.stringify(matrixOpenInPlace));
  await setValue('#matrixSearch', 'Метка безопасности');
  await sleep(120);
  const matrixTag = await evaluate(`(() => {
    const row = [...document.querySelectorAll('#matrixResults .street-gear-result')].find(item => item.querySelector('strong')?.textContent.trim() === 'Метка безопасности');
    return row ? { present: true, summary: row.querySelector('p')?.textContent.trim() || '' } : { present: false };
  })()`);
  check('Снаряжение нетраннера в «Снаряжении» содержит метки безопасности с описанием', matrixTag.present && matrixTag.summary.length > 20, JSON.stringify(matrixTag));
  await sleep(300);
  const matrixAnchorBefore = await evaluate(`(() => {
    const mainEl = document.getElementById('mainContent');
    const previous = mainEl.style.scrollBehavior;
    mainEl.style.scrollBehavior = 'auto';
    const row = [...document.querySelectorAll('#matrixResults .street-gear-result')].find(item => item.querySelector('strong')?.textContent.trim() === 'Метка безопасности');
    row?.scrollIntoView({ block: 'center' });
    const top = mainEl.scrollTop;
    const rect = row?.querySelector('[data-action="add-inventory-item"]')?.getBoundingClientRect();
    mainEl.style.scrollBehavior = previous;
    return { scrollTop: top, buttonTop: rect?.top ?? null };
  })()`);
  await sleep(90);
  await evaluate(`(() => {
    const row = [...document.querySelectorAll('#matrixResults .street-gear-result')].find(item => item.querySelector('strong')?.textContent.trim() === 'Метка безопасности');
    row?.querySelector('[data-action="add-inventory-item"]')?.click();
    return Boolean(row);
  })()`);
  await sleep(150);
  const matrixInventory = await evaluate(`(() => {
    const ch = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const matrixItems = (ch.inventory || []).filter(item => ['Электроника и связь', 'Комлинки', 'Метки и безопасность', 'Безопасность и связь', 'Взлом и инструменты', 'Документы и софт'].includes(item.group));
    return { rows: document.querySelectorAll('#matrixInventoryList .inventory-row').length, names: matrixItems.map(item => item.name) };
  })()`);
  check('Метка безопасности попадает в снаряжение нетраннера внутри «Снаряжения», а не в уличное', matrixInventory.rows === 1 && matrixInventory.names.includes('Метка безопасности'), JSON.stringify(matrixInventory));
  const matrixAnchorAfter = await evaluate(`(() => {
    const row = [...document.querySelectorAll('#matrixResults .street-gear-result')].find(item => item.querySelector('strong')?.textContent.trim() === 'Метка безопасности');
    const mainEl = document.getElementById('mainContent'); return { buttonTop: row?.querySelector('[data-action="add-inventory-item"]')?.getBoundingClientRect().top ?? null, sameView: document.querySelector('.view') === window.__matrixCatalogView, entering: !!document.querySelector('.view.is-entering'), scrollTop: mainEl.scrollTop, maxScroll: mainEl.scrollHeight - mainEl.clientHeight };
  })()`);
  check('Добавление метки Матрицы не перерисовывает страницу и прокручивает к нажатой карточке до предела (она остаётся в кадре)', matrixAnchorBefore.buttonTop !== null && matrixAnchorAfter.buttonTop !== null && matrixAnchorAfter.sameView && (Math.abs(matrixAnchorAfter.buttonTop - matrixAnchorBefore.buttonTop) <= 1 || (matrixAnchorAfter.scrollTop > 0 && matrixAnchorAfter.scrollTop >= matrixAnchorAfter.maxScroll - 1 && matrixAnchorAfter.buttonTop < 900) || (matrixAnchorAfter.maxScroll <= 0 && matrixAnchorAfter.buttonTop > 0 && matrixAnchorAfter.buttonTop < 900)), JSON.stringify({ before: matrixAnchorBefore, after: matrixAnchorAfter }));

  // --- Knowledge/languages tab ---
  await reloadToDemo();
  await click('#mainNav [data-nav="knowledge"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Знания и языки'", 'knowledge view');
  await setValue('#customKnowledgeName', 'История Третьей Мировой');
  await setValue('#customKnowledgeCategory', 'Академическое', 'change');
  await setValue('#customKnowledgeAttribute', 'logic', 'change');
  await setValue('#customKnowledgeRating', '4', 'change');
  await setValue('#customKnowledgeSpec', 'Войны корпораций');
  await click('[data-action="add-knowledge"]');
  await sleep(160);
  const knowledgeAdded = await evaluate(`(() => {
    const ch = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const entry = ch.knowledge?.[0] || null;
    const card = document.querySelector('.knowledge-card');
    const budgetBox = [...document.querySelectorAll('#mainContent .summary-box')].find(item => item.querySelector('.micro')?.textContent.trim() === 'Очки знаний и языков');
    return { count: ch.knowledge?.length, name: entry?.name, rating: entry?.rating, category: entry?.category, attr: entry?.attribute, spec: entry?.spec, pool: card?.querySelector('.knowledge-card-pool strong')?.textContent.trim() || '', budget: budgetBox?.querySelector('strong')?.textContent.trim() || '' };
  })()`);
  check('Вкладка «Знания» добавляет своё знание с категорией, атрибутом и пулом кубиков', knowledgeAdded.count === 1 && knowledgeAdded.name === 'История Третьей Мировой' && knowledgeAdded.rating === 4 && knowledgeAdded.category === 'Академическое' && knowledgeAdded.attr === 'logic' && knowledgeAdded.spec === 'Войны корпораций' && knowledgeAdded.pool === '7к6' && knowledgeAdded.budget === '4 / 14', JSON.stringify(knowledgeAdded));
  const knowledgeNoteLayout = await evaluate(`(() => { const card = document.querySelector('.knowledge-card'); const fields = card?.querySelector('.knowledge-card-fields'); const note = card?.querySelector('[data-key="note"]'); const rating = card?.querySelector('[data-key="rating"]'); const spec = card?.querySelector('[data-key="spec"]'); if (!fields || !note || !rating || !spec) return null; const fr = fields.getBoundingClientRect(); const nr = note.getBoundingClientRect(); const rr = rating.getBoundingClientRect(); const sr = spec.getBoundingClientRect(); return { fieldsWidth: Math.round(fr.width), noteWidth: Math.round(nr.width), ratingWidth: Math.round(rr.width), noteTop: Math.round(nr.top), specTop: Math.round(sr.top) }; })()`);
  check('Поле заметки знания вынесено в отдельную строку на всю ширину карточки и больше не зажато в колонке рейтинга', knowledgeNoteLayout && knowledgeNoteLayout.noteWidth > knowledgeNoteLayout.fieldsWidth - 8 && knowledgeNoteLayout.noteWidth > knowledgeNoteLayout.ratingWidth * 2 && knowledgeNoteLayout.noteTop > knowledgeNoteLayout.specTop, JSON.stringify(knowledgeNoteLayout));
  const knowledgeRollButton = await evaluate(`(() => { const card = document.querySelector('.knowledge-card'); const button = card?.querySelector('.skill-roll-btn'); return { exists: Boolean(button), action: button?.dataset.action || '', kind: button?.dataset.rollKind || '', pool: button?.dataset.rollPool || '', label: button?.dataset.rollLabel || '', detail: button?.dataset.rollDetail || '', note: button?.dataset.rollNote || '', disabled: button?.disabled ?? null }; })()`);
  check('В карточке знания есть кнопка «Бросить» с тем же пулом и формулой', knowledgeRollButton.exists && knowledgeRollButton.action === 'roll-pool' && knowledgeRollButton.kind === 'knowledge' && knowledgeRollButton.pool === '7' && knowledgeRollButton.label.includes('История Третьей Мировой') && knowledgeRollButton.detail.includes('Логика') && knowledgeRollButton.note.includes('Войны корпораций') && knowledgeRollButton.disabled === false, JSON.stringify(knowledgeRollButton));
  await click('.knowledge-card .skill-roll-btn');
  await waitFor("!!document.getElementById('diceModalTitle')", 'knowledge roll from card');
  const knowledgeRollModal = await readDiceContextModal();
  check('Кнопка в карточке знания открывает контекстный бросок с подписью «Знание» и формулой', knowledgeRollModal.contextKind === 'knowledge' && knowledgeRollModal.context.includes('История Третьей Мировой') && knowledgeRollModal.badge === 'Знание' && knowledgeRollModal.pool === '7' && knowledgeRollModal.detail.includes('Логика') && knowledgeRollModal.note.includes('Войны корпораций') && knowledgeRollModal.micro === 'Контекстный бросок', JSON.stringify(knowledgeRollModal));
  await click('.dice-modal .modal-footer [data-action="close-modal"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'knowledge roll modal closed');
  await screenshot('32-knowledge.png');

  // --- Wireless toggle ---
  await reloadToDemo();
  await click('#mainNav [data-nav="gear"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Снаряжение'", 'gear for wireless');
  const wirelessBefore = await evaluate(`(() => {
    const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.includes('Арес Лайт Фаер 75'));
    const chip = card?.querySelector('.wireless-chip');
    return { text: chip?.textContent.trim(), online: chip?.classList.contains('is-online') };
  })()`);
  await evaluate(`(() => {
    const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.includes('Арес Лайт Фаер 75'));
    card?.querySelector('.wireless-chip')?.click();
    return Boolean(card);
  })()`);
  await sleep(100);
  const wirelessAfter = await evaluate(`(() => {
    const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.includes('Арес Лайт Фаер 75'));
    const chip = card?.querySelector('.wireless-chip');
    return { text: chip?.textContent.trim(), offline: chip?.classList.contains('is-offline'), note: card?.querySelector('.wireless-note')?.textContent.trim() || '' };
  })()`);
  check('У оружия есть переключатель Онлайн/Офлайн с предупреждением о беспроводных бонусах', wirelessBefore.text === 'Онлайн' && wirelessBefore.online && wirelessAfter.text === 'Офлайн' && wirelessAfter.offline && wirelessAfter.note.includes('беспроводные бонусы недоступны'), JSON.stringify({ before: wirelessBefore, after: wirelessAfter }));

  // --- Spell/power descriptions ---
  await reloadToDemo();
  await click('#mainNav [data-nav="magic"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Магия'", 'magic descriptions');
  const magicDescriptions = await evaluate(`(() => {
    const spell = document.querySelector('.line-item [data-arr="spells"]')?.closest('.line-item')?.querySelector('.augment-effect p');
    const power = document.querySelector('.line-item [data-arr="powers"]')?.closest('.line-item')?.querySelector('.augment-effect p');
    return { spell: spell?.textContent.trim() || '', power: power?.textContent.trim() || '' };
  })()`);
  check('У заклинаний и сил адепта есть выпадающее описание', magicDescriptions.spell.length > 20 && magicDescriptions.power.length > 20, JSON.stringify(magicDescriptions));

  // --- Medkit rating ---
  await reloadToDemo();
  await click('#mainNav [data-nav="gear"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Снаряжение'", 'gear for medkit');
  await click('.gear-tab[data-tab="street"]');
  await sleep(100);
  await click('[data-action="toggle-street-catalog"]');
  await waitFor("!!document.getElementById('streetResults')", 'street catalog for medkit');
  await setValue('#streetSearch', 'Аптечка');
  await sleep(120);
  const medkitRow = await evaluate(`(() => {
    const row = [...document.querySelectorAll('#streetResults .street-gear-result')].find(item => item.querySelector('strong')?.textContent.trim() === 'Аптечка');
    const select = row?.querySelector('[data-gear-rating]');
    return { present: Boolean(row), rated: Boolean(select), options: select?.options.length || 0 };
  })()`);
  check('Аптечка теперь рейтинговая (1–6) с ценой за рейтинг', medkitRow.present && medkitRow.rated && medkitRow.options === 6, JSON.stringify(medkitRow));
  await evaluate(`(() => {
    const row = [...document.querySelectorAll('#streetResults .street-gear-result')].find(item => item.querySelector('strong')?.textContent.trim() === 'Аптечка');
    const select = row?.querySelector('[data-gear-rating]');
    if (select) select.value = '4';
    row?.querySelector('[data-action="add-inventory-item"]')?.click();
    return Boolean(row);
  })()`);
  await sleep(160);
  const medkitAdded = await evaluate(`(() => {
    const ch = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const entry = (ch.inventory || []).find(item => item.name === 'Аптечка');
    return { rating: entry?.rating, cost: entry?.cost };
  })()`);
  check('Добавленная аптечка получает выбранный рейтинг и пересчитывает цену', medkitAdded.rating === 4 && medkitAdded.cost === 1000, JSON.stringify(medkitAdded));

  // --- Overview quick items: medkits, patches, respirator and tools ---
  await click('#mainNav [data-nav="overview"]');
  await waitFor("!!document.getElementById('overviewQuickItems')", 'overview quick items after medkit');
  const medkitQuick = await evaluate(`(() => {
    const panel = document.getElementById('overviewQuickItems');
    const card = [...panel.querySelectorAll('.overview-quick-item')].find(item => item.querySelector('.overview-quick-main strong')?.textContent.trim() === 'Аптечка');
    return { panel: Boolean(panel), heading: panel?.querySelector('h2')?.textContent.replace(/\\s+/g, ' ').trim() || '', cards: panel?.querySelectorAll('.overview-quick-item').length || 0, action: card?.dataset.action || '', kind: card?.dataset.rollKind || '', pool: card?.dataset.rollPool || '', label: card?.dataset.rollLabel || '', detail: card?.dataset.rollDetail || '', note: card?.dataset.rollNote || '', displayed: card?.querySelector('.overview-quick-pool strong')?.textContent.trim() || '', aria: card?.getAttribute('aria-label') || '' };
  })()`);
  check('Аптечка вынесена на обзор как бросок по умолчанию: Логика 3 + Первая Помощь 0 − 1 + рейтинг 4 + Быстрое Исцеление 2 = 8к6', medkitQuick.panel && medkitQuick.heading.startsWith('Предметы под рукой') && medkitQuick.cards === 1 && medkitQuick.action === 'roll-pool' && medkitQuick.kind === 'item' && medkitQuick.pool === '8' && medkitQuick.label === 'Аптечка' && medkitQuick.detail === 'Логика 3 + Первая Помощь 0 − по умолчанию 1 + аптечка 4' && medkitQuick.note.includes('добавляет свой рейтинг к проверке Первой Помощи') && medkitQuick.note.includes('штраф −1 уже учтён') && medkitQuick.note.includes('Быстрое Исцеление +2') && medkitQuick.displayed === '8к6' && medkitQuick.aria.includes('8к6'), JSON.stringify(medkitQuick));
  await evaluate(`(() => { const card = [...document.querySelectorAll('#overviewQuickItems .overview-quick-item')].find(item => item.querySelector('.overview-quick-main strong')?.textContent.trim() === 'Аптечка'); window.__origRandom = Math.random; Math.random = () => 0.9; card.click(); Math.random = window.__origRandom; })()`);
  await waitFor("!!document.getElementById('diceModalTitle')", 'context dice modal from medkit');
  const medkitQuickRoll = await readDiceContextModal();
  check('Клик по аптечке сразу бросает 8 кубиков с учтённым штрафом за отсутствие Первой Помощи и бонусом Быстрого Исцеления', medkitQuickRoll.context === 'Аптечка' && medkitQuickRoll.badge === 'Предмет' && medkitQuickRoll.contextKind === 'item' && medkitQuickRoll.pool === '8' && medkitQuickRoll.edge === false && medkitQuickRoll.dice.length === 8 && JSON.stringify(medkitQuickRoll.stats) === JSON.stringify(['8', '0', '8']) && medkitQuickRoll.detail === 'Логика 3 + Первая Помощь 0 − по умолчанию 1 + аптечка 4' && medkitQuickRoll.note.includes('рейтинг к проверке Первой Помощи') && medkitQuickRoll.note.includes('штраф −1 уже учтён'), JSON.stringify(medkitQuickRoll));
  await screenshot('87-overview-quick-medkit.png');
  await click('.dice-modal .modal-footer [data-action="close-modal"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'medkit quick roll closed');

  await evaluate(`(() => {
    const st = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1'));
    const catalog = SR_DATA.gearMisc || [];
    const specs = [['Пластырь-противоядие', 4], ['Респиратор', 4], ['Травмо-пластырь', null], ['Стим-пластырь', 4], ['Сканер жучков', 3], ['Копир ключ-карт', 2], ['Автоотмычка', 3]];
    const existing = new Set((st.character.inventory || []).map(item => item.catalogId));
    for (const [name, level] of specs) {
      const item = catalog.find(row => row.name === name);
      if (!item || existing.has(item.id)) continue;
      const rated = Boolean(item.isRated);
      const rating = rated ? level : null;
      st.character.inventory.push({ uid: 'test-quick-' + item.id, catalogId: item.id, name: item.name, group: item.group || 'Прочее', qty: 1, cost: rated ? Number(item.costPerRating) * level : Number(item.cost || 0), costKnown: true, isRated: rated, rating, ratingMax: Number(item.ratingMax || 1), costPerRating: Number(item.costPerRating || 0), note: '', summary: item.summary || '', wireless: true });
    }
    localStorage.setItem('shadowrun5-shadow-sheet-v1', JSON.stringify(st));
    return st.character.inventory.length;
  })()`);
  await send('Page.reload');
  await waitFor("document.readyState === 'complete' && !!document.getElementById('overviewQuickItems')", 'overview with quick item fixtures');
  await sleep(140);
  const quickItemsAll = await evaluate(`(() => {
    const cards = [...document.querySelectorAll('#overviewQuickItems .overview-quick-item')];
    const byName = {};
    for (const card of cards) {
      const name = card.querySelector('.overview-quick-main strong')?.textContent.trim() || '';
      byName[name] = { action: card.dataset.action || '', kind: card.dataset.rollKind || '', pool: card.dataset.rollPool || '', detail: card.dataset.rollDetail || '', note: card.dataset.rollNote || '', displayed: card.querySelector('.overview-quick-pool strong')?.textContent.trim() || '', visibleDetail: card.querySelector('.overview-quick-pool small')?.textContent.replace(/\\s+/g, ' ').trim() || '', title: card.getAttribute('title') || '', aria: card.getAttribute('aria-label') || '', disabled: Boolean(card.disabled), passive: card.classList.contains('is-passive'), button: card.tagName };
    }
    return { count: cards.length, rollable: cards.filter(card => card.dataset.action === 'roll-pool').length, blocked: cards.filter(card => card.disabled).length, passive: cards.filter(card => card.classList.contains('is-passive')).length, names: cards.map(card => card.querySelector('.overview-quick-main strong')?.textContent.trim()), byName };
  })()`);
  check('На обзоре виден медицинский набор и инструменты: штрафы за отсутствие навыка учтены, а Замочник без рейтинга заблокирован', quickItemsAll.count === 8 && quickItemsAll.rollable === 6 && quickItemsAll.blocked === 1 && quickItemsAll.passive === 1 && quickItemsAll.byName['Пластырь-противоядие'].kind === 'item' && quickItemsAll.byName['Пластырь-противоядие'].pool === '11' && quickItemsAll.byName['Пластырь-противоядие'].detail === 'Тело 3 + Сила Воли 4 + рейтинг 4' && quickItemsAll.byName['Респиратор'].pool === '11' && quickItemsAll.byName['Травмо-пластырь'].pool === '3' && quickItemsAll.byName['Травмо-пластырь'].detail === 'Тело 3' && quickItemsAll.byName['Стим-пластырь'].passive === true && quickItemsAll.byName['Стим-пластырь'].button === 'DIV' && quickItemsAll.byName['Сканер жучков'].pool === '2' && quickItemsAll.byName['Сканер жучков'].detail === 'Логика 3 + Радиоэлектронная Война 0 − по умолчанию 1' && quickItemsAll.byName['Сканер жучков'].note.includes('Предел проверки — рейтинг сканера 3') && quickItemsAll.byName['Сканер жучков'].note.includes('штраф −1 уже учтён') && quickItemsAll.byName['Копир ключ-карт'].pool === '2' && quickItemsAll.byName['Копир ключ-карт'].detail === 'Логика 3 + Железо 0 − по умолчанию 1' && quickItemsAll.byName['Автоотмычка'].pool === '' && quickItemsAll.byName['Автоотмычка'].action === '' && quickItemsAll.byName['Автоотмычка'].disabled === true && quickItemsAll.byName['Автоотмычка'].displayed === '—' && quickItemsAll.byName['Автоотмычка'].visibleDetail === 'Ловкость 5 + Замочник 0 — нельзя по умолчанию' && quickItemsAll.byName['Автоотмычка'].title.includes('Нельзя по умолчанию') && quickItemsAll.byName['Автоотмычка'].aria.includes('Нельзя применить «Автоотмычка» без навыка'), JSON.stringify(quickItemsAll));
  await evaluate("document.getElementById('overviewQuickItems')?.scrollIntoView({ block: 'start' })");
  await sleep(160);
  await screenshot('88-overview-quick-items.png');
  await evaluate(`(() => { const card = [...document.querySelectorAll('#overviewQuickItems .overview-quick-item')].find(item => item.querySelector('.overview-quick-main strong')?.textContent.trim() === 'Пластырь-противоядие'); window.__origRandom = Math.random; Math.random = () => 0.9; card.click(); Math.random = window.__origRandom; })()`);
  await waitFor("!!document.getElementById('diceModalTitle')", 'context dice modal from antidote patch');
  const antidoteQuickRoll = await readDiceContextModal();
  check('Клик по пластырю-противоядию бросает сопротивление токсинам с рейтингом предмета', antidoteQuickRoll.context === 'Пластырь-противоядие' && antidoteQuickRoll.badge === 'Предмет' && antidoteQuickRoll.contextKind === 'item' && antidoteQuickRoll.pool === '11' && antidoteQuickRoll.dice.length === 11 && antidoteQuickRoll.stats[0] === '11' && antidoteQuickRoll.detail === 'Тело 3 + Сила Воли 4 + рейтинг 4' && antidoteQuickRoll.note.includes('сопротивления токсинам'), JSON.stringify(antidoteQuickRoll));
  await click('.dice-modal .modal-footer [data-action="close-modal"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'antidote quick roll closed');

  // --- Earned/spent Karma ledger ---
  const readKarmaLedger = async () => evaluate(`(() => {
    const st = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1'));
    const c = st.character;
    const log = Array.isArray(c.karmaLog) ? c.karmaLog : [];
    const readout = name => document.querySelector('[data-karma-readout="' + name + '"]')?.value ?? '';
    return {
      base: c.karmaBase, current: c.karmaBalance,
      earned: log.filter(entry => entry.type !== 'spent').reduce((sum, entry) => sum + entry.amount, 0),
      spent: log.filter(entry => entry.type === 'spent').reduce((sum, entry) => sum + entry.amount, 0),
      log: log.map(entry => ({ type: entry.type, amount: entry.amount, note: entry.note, date: entry.date })),
      readouts: { base: document.querySelector('[data-num-bind="karmaBase"]')?.value ?? '', earned: readout('earned'), spent: readout('spent'), current: readout('current') },
      rows: [...document.querySelectorAll('#karmaLogList .karma-log-row')].map(row => ({ date: row.querySelector('.karma-log-date')?.textContent.trim() || '', badge: row.querySelector('.badge')?.textContent.trim() || '', amount: row.querySelector('.karma-log-amount')?.textContent.trim() || '', note: row.querySelector('.karma-log-note')?.textContent.trim() || '', uid: row.dataset.karmaLogUid || '' })),
      empty: Boolean(document.querySelector('#karmaLogList .karma-log-empty')),
      toast: [...document.querySelectorAll('.toast')].map(node => node.textContent.trim()).join(' | '),
    };
  })()`);

  const legacySeed = await evaluate(`(() => {
    const st = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1'));
    st.character.karmaBalance = 7;
    delete st.character.karmaBase;
    delete st.character.karmaLog;
    st.ui.activeTab = 'journal';
    localStorage.setItem('shadowrun5-shadow-sheet-v1', JSON.stringify(st));
    return true;
  })()`);
  await send('Page.reload');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Журнал Кармы и развития'", 'legacy karma migration view');
  const migratedKarma = await readKarmaLedger();
  check('Старый ручной запас Кармы при обновлении становится начальным запасом нового журнала и не теряется', legacySeed && migratedKarma.base === 7 && migratedKarma.current === 7 && migratedKarma.earned === 0 && migratedKarma.spent === 0 && migratedKarma.log.length === 0 && migratedKarma.readouts.base === '7' && migratedKarma.readouts.current === '7' && migratedKarma.empty, JSON.stringify(migratedKarma));

  await reloadToDemo();
  await click('#mainNav [data-nav="journal"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Журнал Кармы и развития'", 'Karma ledger character view');
  const karmaStart = await readKarmaLedger();
  check('Журнал Кармы стартует с начального запаса, а «Заработано» и «Потрачено» равны нулю', karmaStart.base === 9 && karmaStart.current === 9 && karmaStart.earned === 0 && karmaStart.spent === 0 && karmaStart.log.length === 0 && karmaStart.readouts.base === '9' && karmaStart.readouts.earned === '0' && karmaStart.readouts.spent === '0' && karmaStart.readouts.current === '9', JSON.stringify(karmaStart));

  await setValue('#karmaLogType', 'earned', 'change');
  await setValue('#karmaLogAmount', '12', 'input');
  await setValue('#karmaLogDate', '2026-12-26', 'change');
  await setValue('#karmaLogNote', 'Награда за забег', 'input');
  await click('[data-action="add-karma-log"]');
  await sleep(160);
  const karmaAfterEarned = await readKarmaLedger();
  check('Начисление Кармы добавляет запись в журнал, отдельное поле «Заработано» и пересчитывает текущий запас', karmaAfterEarned.base === 9 && karmaAfterEarned.earned === 12 && karmaAfterEarned.spent === 0 && karmaAfterEarned.current === 21 && karmaAfterEarned.readouts.earned === '12' && karmaAfterEarned.readouts.spent === '0' && karmaAfterEarned.readouts.current === '21' && karmaAfterEarned.log.length === 1 && karmaAfterEarned.log[0].type === 'earned' && karmaAfterEarned.log[0].amount === 12 && karmaAfterEarned.log[0].note === 'Награда за забег' && karmaAfterEarned.rows.length === 1 && karmaAfterEarned.rows[0].date === '26.12.2026' && karmaAfterEarned.rows[0].badge === 'Начислено' && karmaAfterEarned.rows[0].amount === '+12' && karmaAfterEarned.rows[0].note === 'Награда за забег', JSON.stringify(karmaAfterEarned));

  await setValue('#karmaLogType', 'spent', 'change');
  await setValue('#karmaLogAmount', '10', 'input');
  await setValue('#karmaLogDate', '2026-12-27', 'change');
  await setValue('#karmaLogNote', 'Покупка навыка', 'input');
  await click('[data-action="add-karma-log"]');
  await sleep(160);
  const karmaAfterSpent = await readKarmaLedger();
  check('Списание Кармы уменьшает текущий запас и попадает в журнал отдельной записью', karmaAfterSpent.earned === 12 && karmaAfterSpent.spent === 10 && karmaAfterSpent.current === 11 && karmaAfterSpent.readouts.earned === '12' && karmaAfterSpent.readouts.spent === '10' && karmaAfterSpent.readouts.current === '11' && karmaAfterSpent.log.length === 2 && karmaAfterSpent.rows.length === 2 && karmaAfterSpent.rows.some(row => row.badge === 'Списано' && row.amount === '−10' && row.note === 'Покупка навыка' && row.date === '27.12.2026'), JSON.stringify(karmaAfterSpent));

  await evaluate("document.getElementById('karmaLedgerPanel')?.scrollIntoView({ block: 'start' })");
  await sleep(120);
  await evaluate("document.querySelectorAll('.toast').forEach(node => node.remove())");
  await screenshot('90-karma-ledger.png');

  await setValue('#karmaLogType', 'spent', 'change');
  await setValue('#karmaLogAmount', '25', 'input');
  await click('[data-action="add-karma-log"]');
  await sleep(90);
  const karmaOverdraft = await readKarmaLedger();
  check('Журнал не даёт списать больше Кармы, чем есть в текущем запасе', karmaOverdraft.log.length === 2 && karmaOverdraft.current === 11 && karmaOverdraft.toast.includes('Недостаточно Кармы'), JSON.stringify(karmaOverdraft));

  await evaluate(`(() => {
    const row = [...document.querySelectorAll('#karmaLogList .karma-log-row')].find(item => item.querySelector('.karma-log-note')?.textContent.trim() === 'Награда за забег');
    row?.querySelector('[data-action="remove-karma-log"]')?.click();
  })()`);
  await sleep(100);
  const karmaBlockedRemoval = await readKarmaLedger();
  check('Нельзя удалить начисление, если от этого текущий запас станет отрицательным', karmaBlockedRemoval.log.length === 2 && karmaBlockedRemoval.current === 11 && karmaBlockedRemoval.toast.includes('Нельзя удалить начисление'), JSON.stringify(karmaBlockedRemoval));

  await evaluate(`(() => {
    const row = [...document.querySelectorAll('#karmaLogList .karma-log-row')].find(item => item.querySelector('.karma-log-note')?.textContent.trim() === 'Покупка навыка');
    row?.querySelector('[data-action="remove-karma-log"]')?.click();
  })()`);
  await sleep(140);
  const karmaAfterRemovingSpent = await readKarmaLedger();
  check('Удаление записи о трате пересчитывает журнал и возвращает Карму в текущий запас', karmaAfterRemovingSpent.log.length === 1 && karmaAfterRemovingSpent.earned === 12 && karmaAfterRemovingSpent.spent === 0 && karmaAfterRemovingSpent.current === 21 && karmaAfterRemovingSpent.rows.length === 1 && karmaAfterRemovingSpent.rows[0].badge === 'Начислено' && karmaAfterRemovingSpent.readouts.spent === '0' && karmaAfterRemovingSpent.readouts.current === '21', JSON.stringify(karmaAfterRemovingSpent));

  await setValue('[data-num-bind="karmaBase"]', '8', 'change');
  await sleep(130);
  const karmaAfterBase = await readKarmaLedger();
  check('Изменение начального запаса Кармы сразу пересчитывает текущий запас, не теряя журнал', karmaAfterBase.base === 8 && karmaAfterBase.earned === 12 && karmaAfterBase.spent === 0 && karmaAfterBase.current === 20 && karmaAfterBase.log.length === 1 && karmaAfterBase.readouts.base === '8' && karmaAfterBase.readouts.current === '20', JSON.stringify(karmaAfterBase));

  await send('Page.reload');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Журнал Кармы и развития'", 'Karma ledger after reload');
  const karmaReloaded = await readKarmaLedger();
  check('Журнал Кармы, начальный запас и пересчитанный текущий запас сохраняются после перезагрузки', karmaReloaded.base === 8 && karmaReloaded.earned === 12 && karmaReloaded.spent === 0 && karmaReloaded.current === 20 && karmaReloaded.log.length === 1 && karmaReloaded.rows.length === 1 && karmaReloaded.readouts.current === '20', JSON.stringify(karmaReloaded));

  // --- Karma advancement: attributes and active skills by the advancement table ---
  await reloadToDemo();
  await click('#mainNav [data-nav="journal"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Журнал Кармы и развития'", 'character for karma advancement');
  await setValue('[data-num-bind="karmaBase"]', '100', 'change');
  await sleep(180);
  const advancementStart = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const skill = c.skills.find(item => item.name === 'Скрытность');
    const panel = document.getElementById('karmaAdvancementPanel');
    return { panel: Boolean(panel), available: c.karmaBalance, body: c.attributes.body, skillRating: skill?.rating, skillUid: skill?.uid, heading: panel?.querySelector('h2')?.textContent.replace(/\\s+/g, ' ').trim() || '', attrCostLabel: panel?.querySelector('[data-advance-kind="advance-attribute"][data-advance-key="body"] button')?.textContent.trim() || '', skillCostLabel: [...(panel?.querySelectorAll('[data-advance-kind="advance-skill"]') || [])].find(row => row.querySelector('.advancement-name strong')?.textContent.trim() === 'Скрытность')?.querySelector('button')?.textContent.trim() || '' };
  })()`);
  check('На вкладке «Персонаж» есть отдельный блок «Развитие за Карму» с ценой по таблице: Тело 3→4 стоит 20 Кармы, навык показывает «новый рейтинг × 2»', advancementStart.panel && advancementStart.available === 100 && advancementStart.body === 3 && advancementStart.heading.includes('Развитие за Карму') && advancementStart.attrCostLabel === '+1 · 20 Кармы' && advancementStart.skillCostLabel === `+1 · ${(advancementStart.skillRating + 1) * 2} Кармы`, JSON.stringify(advancementStart));
  await evaluate(`(() => document.querySelector('#karmaAdvancementPanel [data-advance-kind="advance-attribute"][data-advance-key="body"] button')?.click())()`);
  await sleep(200);
  const advancementAttr = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const log = c.karmaLog || [];
    const last = log[log.length - 1] || {};
    const row = [...document.querySelectorAll('#karmaLogList .karma-log-row')].find(node => node.querySelector('.karma-log-note')?.textContent.includes('Повышение атрибута'));
    return { body: c.attributes.body, bodyBonus: c.attrBonus.body, current: c.karmaBalance, spent: log.filter(entry => entry.type === 'spent').reduce((sum, entry) => sum + entry.amount, 0), entry: { type: last.type, amount: last.amount, note: last.note, locked: last.locked }, lockedBadge: [...(row?.querySelectorAll('.badge') || [])].map(node => node.textContent.trim()).join(' ') || '', removeButtons: row?.querySelectorAll('[data-action="remove-karma-log"]').length ?? -1, nextAttrLabel: document.querySelector('#karmaAdvancementPanel [data-advance-kind="advance-attribute"][data-advance-key="body"] button')?.textContent.trim() || '' };
  })()`);
  check('Повышение Тела 3→4 списывает 20 Кармы, меняет именно базовый рейтинг, пишет защищённую запись в журнал и оставляет 80 Кармы', advancementAttr.body === 4 && advancementAttr.bodyBonus === 0 && advancementAttr.current === 80 && advancementAttr.spent === 20 && advancementAttr.entry.type === 'spent' && advancementAttr.entry.amount === 20 && advancementAttr.entry.note === 'Повышение атрибута «Тело»: 3 → 4' && advancementAttr.entry.locked === true && advancementAttr.lockedBadge.includes('развитие') && advancementAttr.removeButtons === 0 && advancementAttr.nextAttrLabel === '+1 · 25 Кармы', JSON.stringify(advancementAttr));
  const advancementSkillBefore = await evaluate(`(() => { const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character; const skill = c.skills.find(item => item.name === 'Скрытность'); return { rating: skill.rating, current: c.karmaBalance }; })()`);
  await evaluate(`(() => { const row = [...document.querySelectorAll('#karmaAdvancementPanel [data-advance-kind="advance-skill"]')].find(node => node.querySelector('.advancement-name strong')?.textContent.trim() === 'Скрытность'); row?.querySelector('button')?.click(); return Boolean(row); })()`);
  await sleep(200);
  const advancementSkillAfter = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const skill = c.skills.find(item => item.name === 'Скрытность');
    const log = c.karmaLog || [];
    const last = log[log.length - 1] || {};
    return { rating: skill?.rating, current: c.karmaBalance, spent: log.filter(entry => entry.type === 'spent').reduce((sum, entry) => sum + entry.amount, 0), lastNote: last.note, lastAmount: last.amount, lockedRows: document.querySelectorAll('#karmaLogList [data-action="remove-karma-log"]').length };
  })()`);
  check('Повышение навыка «Скрытность» берёт стоимость нового рейтинга ×2, увеличивает личный рейтинг и также блокирует удаление записи развития', advancementSkillAfter.rating === advancementSkillBefore.rating + 1 && advancementSkillAfter.current === advancementSkillBefore.current - (advancementSkillAfter.rating * 2) && advancementSkillAfter.spent === 20 + advancementSkillAfter.rating * 2 && advancementSkillAfter.lastNote === `Повышение навыка «Скрытность»: ${advancementSkillBefore.rating} → ${advancementSkillAfter.rating}` && advancementSkillAfter.lastAmount === advancementSkillAfter.rating * 2 && advancementSkillAfter.lockedRows === 0, JSON.stringify({ before: advancementSkillBefore, after: advancementSkillAfter }));
  const advancementInsufficient = await evaluate(`(() => {
    const buttons = [...document.querySelectorAll('#karmaAdvancementPanel .advancement-row button')];
    return { count: buttons.length, disabled: buttons.filter(button => button.disabled).length, title: buttons.find(button => button.disabled)?.title || '', availableBadge: document.querySelector('#karmaAdvancementPanel .panel-head .badge')?.textContent || '' };
  })()`);
  check('В блоке развития после покупок обновляются доступная Карма и подписи следующих повышений; недоступные кнопки заблокированы', advancementInsufficient.count > 5 && advancementInsufficient.availableBadge.includes('Кармы доступно') && advancementInsufficient.availableBadge !== '100 Кармы доступно', JSON.stringify(advancementInsufficient));
  await evaluate("document.getElementById('karmaAdvancementPanel')?.scrollIntoView({ block: 'start' })");
  await sleep(160);
  await screenshot('105-karma-advancement.png');
  await send('Page.reload');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Журнал Кармы и развития'", 'character after reload with locked advancement');
  const advancementReloaded = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const locked = (c.karmaLog || []).filter(entry => entry.locked);
    const rows = [...document.querySelectorAll('#karmaLogList .karma-log-row')];
    const lockedRows = rows.filter(row => [...row.querySelectorAll('.badge')].some(node => node.textContent.trim() === 'развитие'));
    return {
      lockedCount: locked.length, lockedNotes: locked.map(entry => entry.note),
      lockedRows: lockedRows.length, removeButtons: document.querySelectorAll('#karmaLogList [data-action="remove-karma-log"]').length,
      body: c.attributes.body, skillRating: c.skills.find(item => item.name === 'Скрытность')?.rating,
      current: c.karmaBalance, spent: (c.karmaLog || []).filter(entry => entry.type === 'spent').reduce((sum, entry) => sum + entry.amount, 0),
    };
  })()`);
  check('После перезагрузки защита записей развития сохраняется: обе записи помечены locked, корзин нет, баланс Кармы и рейтинги не изменились', advancementReloaded.lockedCount === 2 && advancementReloaded.lockedRows === 2 && advancementReloaded.lockedNotes.some(note => note.includes('Повышение атрибута')) && advancementReloaded.lockedNotes.some(note => note.includes('Повышение навыка')) && advancementReloaded.removeButtons === 0 && advancementReloaded.body === advancementAttr.body && advancementReloaded.skillRating === advancementSkillAfter.rating && advancementReloaded.current === advancementSkillAfter.current && advancementReloaded.spent === advancementSkillAfter.spent, JSON.stringify(advancementReloaded));

  // --- Magic path restrictions ---
  await reloadToDemo();
  await click('#mainNav [data-nav="creation"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание по приоритетам'", 'creation for magic path');
  await click('[data-action="set-creation-type"][data-type="magician"]');
  await sleep(150);
  await click('#mainNav [data-nav="magic"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Магия'", 'magician magic view');
  const magicianPath = await evaluate(`(() => ({
    notice: document.querySelector('.path-notice')?.textContent.replace(/\\s+/g, ' ').trim() || '',
    spellAdd: document.querySelectorAll('#mainContent [data-action="open-picker"][data-kinds="spell"]').length,
    powerAdd: document.querySelectorAll('#mainContent [data-action="open-picker"][data-kinds="power"]').length,
    warnings: [...document.querySelectorAll('#mainContent .warning-box')].map(item => item.textContent.replace(/\\s+/g, ' ').trim()).join(' | '),
  }))()`);
  check('У мага остаются заклинания, но нельзя выбрать силы адепта', magicianPath.spellAdd > 0 && magicianPath.powerAdd === 0 && magicianPath.notice.includes('Силы адепта недоступны') && magicianPath.warnings.includes('несовместимые'), JSON.stringify({ spellAdd: magicianPath.spellAdd, powerAdd: magicianPath.powerAdd, notice: magicianPath.notice.slice(0, 120) }));
  await click('#mainNav [data-nav="creation"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание по приоритетам'", 'creation for adept');
  await click('[data-action="set-creation-type"][data-type="adept"]');
  await sleep(150);
  await click('#mainNav [data-nav="magic"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Магия'", 'adept magic view');
  const adeptPath = await evaluate(`(() => ({
    notice: document.querySelector('.path-notice')?.textContent.replace(/\\s+/g, ' ').trim() || '',
    spellAdd: document.querySelectorAll('#mainContent [data-action="open-picker"][data-kinds="spell"]').length,
    powerAdd: document.querySelectorAll('#mainContent [data-action="open-picker"][data-kinds="power"]').length,
    warnings: [...document.querySelectorAll('#mainContent .warning-box')].map(item => item.textContent.replace(/\\s+/g, ' ').trim()).join(' | '),
  }))()`);
  check('У адепта остаются силы адепта, но нельзя выбрать заклинания', adeptPath.spellAdd === 0 && adeptPath.powerAdd > 0 && adeptPath.notice.includes('Заклинания недоступны') && adeptPath.warnings.includes('несовместимые'), JSON.stringify({ spellAdd: adeptPath.spellAdd, powerAdd: adeptPath.powerAdd, notice: adeptPath.notice.slice(0, 120) }));
  await click('#mainNav [data-nav="creation"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание по приоритетам'", 'creation for mystic');
  await click('[data-action="set-creation-type"][data-type="mystic"]');
  await sleep(150);
  await click('#mainNav [data-nav="magic"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Магия'", 'mystic magic view');
  const mysticPath = await evaluate(`(() => ({
    notice: document.querySelector('.path-notice')?.textContent.replace(/\\s+/g, ' ').trim() || '',
    spellAdd: document.querySelectorAll('#mainContent [data-action="open-picker"][data-kinds="spell"]').length,
    powerAdd: document.querySelectorAll('#mainContent [data-action="open-picker"][data-kinds="power"]').length,
  }))()`);
  check('Мистический адепт — исключение: ему доступны и заклинания, и силы адепта', mysticPath.spellAdd > 0 && mysticPath.powerAdd > 0 && mysticPath.notice.includes('исключение'), JSON.stringify({ spellAdd: mysticPath.spellAdd, powerAdd: mysticPath.powerAdd, notice: mysticPath.notice.slice(0, 120) }));

  // --- Lifestyle and metatype costs ---
  await reloadToDemo();
  await click('#mainNav [data-nav="character"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Досье'", 'character for troll lifestyle');
  await click('[data-action="toggle-metatype-menu"]');
  await sleep(100);
  await click('.meta-option[data-metatype-id="meta-troll"]');
  await sleep(160);
  await click('#mainNav [data-nav="lifestyle"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Уровень жизни'", 'troll lifestyle');
  const trollLife = await evaluate(`(() => {
    const boxes = [...document.querySelectorAll('#mainContent .summary-box')];
    const find = label => boxes.find(box => box.querySelector('.micro')?.textContent.trim() === label)?.querySelector('strong')?.textContent.replace(/\\s+/g, ' ').trim() || '';
    return { base: find('Базовый уровень'), total: find('Итого в месяц'), notes: [...document.querySelectorAll('#mainContent .save-note')].map(item => item.textContent.replace(/\\s+/g, ' ').trim()).join(' | ') };
  })()`);
  check('Уровень жизни тролля учитывает метатип и удваивает базовую плату', trollLife.base.includes('4 000 ¥') && trollLife.total === '4 000 ¥' && trollLife.notes.includes('Тролль') && trollLife.notes.includes('вдвое'), JSON.stringify(trollLife));
  await reloadToDemo();
  await click('#mainNav [data-nav="character"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Досье'", 'character for dwarf lifestyle');
  await click('[data-action="toggle-metatype-menu"]');
  await sleep(100);
  await click('.meta-option[data-metatype-id="meta-dwarf"]');
  await sleep(160);
  await click('#mainNav [data-nav="lifestyle"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Уровень жизни'", 'dwarf lifestyle');
  const dwarfLife = await evaluate(`(() => {
    const boxes = [...document.querySelectorAll('#mainContent .summary-box')];
    const find = label => boxes.find(box => box.querySelector('.micro')?.textContent.trim() === label)?.querySelector('strong')?.textContent.replace(/\\s+/g, ' ').trim() || '';
    return { base: find('Базовый уровень'), total: find('Итого в месяц'), notes: [...document.querySelectorAll('#mainContent .save-note')].map(item => item.textContent.replace(/\\s+/g, ' ').trim()).join(' | ') };
  })()`);
  check('Уровень жизни дварфа учитывает метатип и наценку 20%', dwarfLife.base.includes('2 400 ¥') && dwarfLife.total === '2 400 ¥' && dwarfLife.notes.includes('Дварф') && dwarfLife.notes.includes('20%'), JSON.stringify(dwarfLife));

  // --- Armor stacking: highest base suit, accessories are capped by Strength ---
  await reloadToDemo();
  await click('#mainNav [data-nav="gear"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Снаряжение'", 'gear for armor stacking');
  await click('#mainContent [data-action="open-picker"][data-kinds="armor"]');
  await waitFor("!!document.getElementById('pickerSearch')", 'armor picker for stacking');
  await setValue('#pickerSearch', 'Полная броня');
  await waitFor("!!document.querySelector('#pickerResults .picker-row')", 'full armor result');
  await evaluate(`(() => {
    const row = [...document.querySelectorAll('#pickerResults .picker-row')].find(item => item.querySelector('.picker-row-name')?.textContent.trim() === 'Полная броня');
    row?.click();
    return Boolean(row);
  })()`);
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'armor stacking picker closed');
  await click('#mainNav [data-nav="overview"]');
  await waitFor("!!document.querySelector('.hero h1')", 'overview after two suits');
  const armorStacking = await evaluate(`(() => {
    const tile = [...document.querySelectorAll('.stat-tile')].find(item => item.querySelector('.stat-label')?.textContent.trim() === 'Сопротивление урону');
    const row = [...document.querySelectorAll('.derived-row')].find(item => item.querySelector('span')?.textContent.trim() === 'Броня (надето)');
    const ch = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    return { equipped: ch.armor.filter(item => item.equipped).map(item => item.name), soak: parseInt(tile?.querySelector('.stat-value')?.textContent.trim(), 10), armor: row?.querySelector('strong')?.textContent.replace(/\\s+/g, ' ').trim() || '' };
  })()`);
  check('Две надетые брони не суммируются: берётся наибольший рейтинг', armorStacking.equipped.length === 2 && armorStacking.armor.startsWith('15') && armorStacking.soak === 18, JSON.stringify(armorStacking));

  // --- Invalid import must not corrupt the current sheet ---
  await reloadToDemo();
  const invalidImport = await evaluate(`(() => {
    const input = document.getElementById('importFile');
    const transfer = new DataTransfer();
    transfer.items.add(new File([JSON.stringify({ character: { attributes: {}, name: ['boom'] } })], 'broken-sheet.json', { type: 'application/json' }));
    input.files = transfer.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`);
  await sleep(250);
  const afterInvalidImport = await evaluate(`(() => {
    const ch = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    return { name: ch.name, heading: document.querySelector('.hero h1')?.textContent.trim() || '', toasts: [...document.querySelectorAll('.toast')].map(item => item.textContent).join(' | ') };
  })()`);
  check('Некорректный импорт отклоняется и не портит текущий лист', invalidImport && afterInvalidImport.name === 'Алуна Варела' && afterInvalidImport.heading === 'Алуна Варела' && afterInvalidImport.toasts.includes('Не удалось прочитать'), JSON.stringify(afterInvalidImport));
  await reloadToDemo();

  // --- Final wave: separate Journal/Contacts, completed catalog, global search ---
  await click('#mainNav [data-nav="journal"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Журнал Кармы и развития'", 'final Journal view');
  const finalJournalView = await evaluate(`(() => ({ title: document.querySelector('.view-title')?.textContent.trim() || '', advancement: Boolean(document.getElementById('karmaAdvancementPanel')), ledger: Boolean(document.getElementById('karmaLedgerPanel')), hud: Boolean(document.getElementById('gameHud')), navActive: document.querySelector('#mainNav .nav-item.is-active')?.dataset.nav || '' }))()`);
  check('«Журнал» стал отдельным разделом: в нём развитие за Карму, журнал Кармы и нюйены', finalJournalView.title === 'Журнал Кармы и развития' && finalJournalView.advancement && finalJournalView.ledger && finalJournalView.hud && finalJournalView.navActive === 'journal', JSON.stringify(finalJournalView));
  await click('#mainNav [data-nav="character"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Досье'", 'final Dossier view');
  const finalDossierView = await evaluate(`(() => ({ title: document.querySelector('.view-title')?.textContent.trim() || '', advancement: Boolean(document.getElementById('karmaAdvancementPanel')), ledger: Boolean(document.getElementById('karmaLedgerPanel')), attributes: Boolean(document.querySelector('[data-attr-row="body"]')), name: Boolean(document.querySelector('[data-bind="name"]')), counters: getComputedStyle(document.querySelector('.character-counters-panel')).display }))()`);
  check('«Досье» отвечает за личность и атрибуты и больше не смешивает строительные счётчики и журнал развития', finalDossierView.title === 'Досье' && !finalDossierView.advancement && !finalDossierView.ledger && finalDossierView.attributes && finalDossierView.name && finalDossierView.counters === 'none', JSON.stringify(finalDossierView));
  await click('#mainNav [data-nav="contacts"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Контакты'", 'final Contacts view');
  const finalContactsView = await evaluate(`({ title: document.querySelector('.view-title')?.textContent.trim() || '', rows: document.querySelectorAll('.contact-row').length, hasNotes: Boolean(document.querySelector('textarea[data-bind="notes"]')), addButton: Boolean(document.querySelector('[data-action="add-contact"]')) })`);
  check('«Контакты» — отдельный раздел со связями и без поля истории; прежние контакты на месте', finalContactsView.title === 'Контакты' && finalContactsView.rows > 0 && !finalContactsView.hasNotes && finalContactsView.addButton, JSON.stringify(finalContactsView));
  await click('#mainNav [data-nav="notes"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Заметки'", 'final Notes view');
  const finalNotesView = await evaluate(`({ title: document.querySelector('.view-title')?.textContent.trim() || '', notes: Boolean(document.querySelector('textarea[data-bind="notes"]')), contacts: document.querySelectorAll('.contact-row').length, storyLength: (document.querySelector('textarea[data-bind="notes"]')?.value || '').length })`);
  check('«Заметки» теперь содержат только историю персонажа, без контактов', finalNotesView.title === 'Заметки' && finalNotesView.notes && finalNotesView.contacts === 0 && finalNotesView.storyLength > 20, JSON.stringify(finalNotesView));

  await click('#mainNav [data-nav="library"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Каталог'", 'final Catalog view');
  const catalogCoverage = await evaluate(`(() => {
    const tabs = [...document.querySelectorAll('.lib-tab')].map(tab => ({ id: tab.dataset.tab || '', label: tab.textContent.replace(/\\s+/g, ' ').trim(), role: tab.getAttribute('role') || '', selected: tab.getAttribute('aria-selected') || '' }));
    const firstPage = document.querySelectorAll('#libraryResults .lib-card').length;
    const summary = document.querySelector('#libraryResults .lib-summary');
    return { tabs, firstPage, activeTabs: tabs.filter(tab => tab.selected === 'true').length, summaryRole: summary?.getAttribute('role') || '', summaryLive: summary?.getAttribute('aria-live') || '', lead: document.querySelector('.view-lead')?.textContent.replace(/\\s+/g, ' ').trim() || '' };
  })()`);
  const catalogTab = id => catalogCoverage.tabs.find(tab => tab.id === id);
  check('Единый «Каталог» включает все пропущенные типы: снаряжение, кибердеки, навыки, группы, моды оружия и брони', catalogCoverage.tabs.length === 14 && ['weapon', 'armor', 'gear', 'cyberdecks', 'augments', 'vehicles', 'spells', 'powers', 'qualities', 'skills', 'skillgroups', 'weaponmods', 'armormods'].every(id => catalogTab(id)) && /113/.test(catalogTab('gear').label) && /9/.test(catalogTab('cyberdecks').label) && /80/.test(catalogTab('skills').label) && /15/.test(catalogTab('skillgroups').label) && /53/.test(catalogTab('weaponmods').label) && /7/.test(catalogTab('armormods').label) && catalogCoverage.lead.includes('снаряжение, кибердеки, навыки, группы и модификации'), JSON.stringify({ tabs: catalogCoverage.tabs, lead: catalogCoverage.lead }));
  check('Вкладки каталога размечены как ARIA tabs, а live-сводка найденного объявляется скринридеру', catalogCoverage.tabs.every(tab => tab.role === 'tab' && (tab.selected === 'true' || tab.selected === 'false')) && catalogCoverage.activeTabs === 1 && catalogCoverage.summaryRole === 'status' && catalogCoverage.summaryLive === 'polite', JSON.stringify({ activeTabs: catalogCoverage.activeTabs, summaryRole: catalogCoverage.summaryRole, summaryLive: catalogCoverage.summaryLive }));
  await click('.lib-tab[data-tab="gear"]');
  await waitFor("document.querySelector('.lib-tab.is-active')?.dataset.tab === 'gear'", 'gear catalog tab');
  await setValue('#librarySearch', 'Первой Помощи', 'input');
  await waitFor("[...document.querySelectorAll('#libraryResults .lib-card h3')].some(node => node.textContent.trim() === 'Аптечка')", 'library description search finds medkit');
  const catalogGearSearch = await evaluate(`(() => { const cards = [...document.querySelectorAll('#libraryResults .lib-card')]; const card = cards.find(node => node.querySelector('h3')?.textContent.trim() === 'Аптечка'); return { titles: cards.map(node => node.querySelector('h3')?.textContent.trim() || ''), action: card?.querySelector('button[data-action]')?.dataset.action || '', label: card?.querySelector('button[data-action]')?.textContent.replace(/\\s+/g, ' ').trim() || '', medkits: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.inventory.filter(item => item.name === 'Аптечка').length }; })()`);
  check('Поиск каталога идёт и по описанию: «Первой Помощи» находит «Аптечку» в разделе снаряжения', catalogGearSearch.titles.includes('Аптечка') && catalogGearSearch.action === 'library-add' && catalogGearSearch.label === 'В лист', JSON.stringify(catalogGearSearch));
  await evaluate(`(() => { const card = [...document.querySelectorAll('#libraryResults .lib-card')].find(node => node.querySelector('h3')?.textContent.trim() === 'Аптечка'); card?.querySelector('[data-action="library-add"]')?.click(); return Boolean(card); })()`);
  await sleep(160);
  const finalMedkitAdded = await evaluate(`(() => ({ medkits: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.inventory.filter(item => item.name === 'Аптечка').length, lastToast: [...document.querySelectorAll('.toast')].map(node => node.textContent.trim()).join(' | ') }))()`);
  check('Позицию нового типа можно добавить в лист прямо из единого каталога: «Аптечка» уходит в инвентарь', finalMedkitAdded.medkits === catalogGearSearch.medkits + 1 && finalMedkitAdded.lastToast.length > 0, JSON.stringify({ before: catalogGearSearch.medkits, after: finalMedkitAdded }));
  await reloadToDemo();

  // Global command palette: sections, catalog items, rules and keyboard listbox navigation.
  await evaluate("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }))");
  await waitFor("!!document.getElementById('searchInput')", 'global search opened with Ctrl+K');
  await sleep(80);
  const searchDialog = await evaluate(`(() => { const input = document.getElementById('searchInput'); const results = document.getElementById('searchResults'); const status = document.getElementById('searchStatus'); return { title: document.querySelector('#searchPaletteTitle')?.textContent.trim() || '', focused: document.activeElement === input, role: input?.getAttribute('role') || '', controls: input?.getAttribute('aria-controls') || '', listRole: results?.getAttribute('role') || '', statusRole: status?.getAttribute('role') || '', statusLive: status?.getAttribute('aria-live') || '', topSearch: Boolean(document.querySelector('.topbar-search')) }; })()`);
  check('Ctrl+K открывает глобальный поиск; поле связано с listbox и live-статусом, на мобильном есть дублирующий пункт в меню «Лист»', searchDialog.title === 'Глобальный поиск' && searchDialog.focused && searchDialog.role === 'combobox' && searchDialog.controls === 'searchResults' && searchDialog.listRole === 'listbox' && searchDialog.statusRole === 'status' && searchDialog.statusLive === 'polite' && searchDialog.topSearch, JSON.stringify(searchDialog));
  await setValue('#searchInput', 'Аптечка', 'input');
  await waitFor("!!document.querySelector('#searchResults .search-result')", 'search result for medkit');
  const searchMedkit = await evaluate(`(() => { const rows = [...document.querySelectorAll('#searchResults .search-result')]; return { count: rows.length, titles: rows.map(row => row.querySelector('.search-result-title')?.textContent.trim() || ''), firstMeta: rows[0]?.querySelector('.search-result-meta')?.textContent.trim() || '', firstSnippet: rows[0]?.querySelector('.search-result-snippet')?.textContent.trim() || '', firstBadge: rows[0]?.querySelector('.badge')?.textContent.trim() || '', status: document.getElementById('searchStatus')?.textContent.trim() || '', activeDesc: document.getElementById('searchInput')?.getAttribute('aria-activedescendant') || '', selected: rows.filter(row => row.getAttribute('aria-selected') === 'true').length, optionIds: rows.map(row => row.id) }; })()`);
  check('Глобальный поиск находит «Аптечку» в каталоге, показывает источник и описание, отмечает активный результат для listbox', searchMedkit.count >= 1 && searchMedkit.titles[0] === 'Аптечка' && searchMedkit.firstMeta.includes('Уличное снаряжение') && searchMedkit.firstSnippet.length > 20 && searchMedkit.firstBadge === 'Каталог' && searchMedkit.status.includes('Найдено:') && searchMedkit.selected === 1 && searchMedkit.activeDesc === 'search-option-0', JSON.stringify(searchMedkit));
  await screenshot('107-global-search.png');
  await evaluate("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))");
  await sleep(80);
  const searchKeyboard = await evaluate(`(() => { const active = document.querySelector('#searchResults .search-result[aria-selected="true"]'); return { activeId: active?.id || '', activeTitle: active?.querySelector('.search-result-title')?.textContent.trim() || '', activeDesc: document.getElementById('searchInput')?.getAttribute('aria-activedescendant') || '', selected: document.querySelectorAll('#searchResults .search-result[aria-selected="true"]').length }; })()`);
  check('Стрелка вниз перемещает активную опцию listbox и обновляет aria-activedescendant', searchKeyboard.activeId === 'search-option-1' && searchKeyboard.activeDesc === 'search-option-1' && searchKeyboard.selected === 1, JSON.stringify(searchKeyboard));
  await evaluate("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }))");
  await sleep(60);
  await setValue('#searchInput', 'контакт', 'input');
  await waitFor("[...document.querySelectorAll('#searchResults .search-result .search-result-title')].some(node => node.textContent.trim() === 'Контакты')", 'search result for contacts section');
  const searchContacts = await evaluate(`(() => { const row = [...document.querySelectorAll('#searchResults .search-result')].find(node => node.querySelector('.search-result-title')?.textContent.trim() === 'Контакты'); return { title: row?.querySelector('.search-result-title')?.textContent.trim() || '', meta: row?.querySelector('.search-result-meta')?.textContent.trim() || '', badge: row?.querySelector('.badge')?.textContent.trim() || '', index: row?.dataset.index || '' }; })()`);
  check('Глобальный поиск находит не только предметы, но и разделы листа: «контакт» ведёт в «Контакты»', searchContacts.title === 'Контакты' && searchContacts.badge === 'Раздел' && searchContacts.meta === 'Раздел · Лист', JSON.stringify(searchContacts));
  await evaluate(`(() => { const row = [...document.querySelectorAll('#searchResults .search-result')].find(node => node.querySelector('.search-result-title')?.textContent.trim() === 'Контакты'); row?.click(); return Boolean(row); })()`);
  await waitFor("document.querySelector('.view-title')?.textContent === 'Контакты'", 'global search navigates to contacts');
  check('Выбор результата-раздела открывает нужный экран и закрывает поиск', await evaluate("!document.getElementById('searchInput') && document.querySelector('.view-title')?.textContent === 'Контакты'"));
  await click('.topbar-search');
  await waitFor("!!document.getElementById('searchInput')", 'global search reopened from topbar');
  await setValue('#searchInput', 'Пороги проверок успеха', 'input');
  await waitFor("[...document.querySelectorAll('#searchResults .search-result .search-result-title')].some(node => node.textContent.trim() === 'Пороги проверок успеха')", 'search result for GM rule');
  await evaluate(`(() => { const row = [...document.querySelectorAll('#searchResults .search-result')].find(node => node.querySelector('.search-result-title')?.textContent.trim() === 'Пороги проверок успеха'); row?.click(); return Boolean(row); })()`);
  await waitFor("document.querySelector('.view-title')?.textContent === 'Ширма ведущего' && !document.getElementById('searchInput')", 'global search opens GM rule');
  const searchRuleResult = await evaluate(`({ title: document.querySelector('.view-title')?.textContent.trim() || '', query: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).ui.gmQuery, cards: [...document.querySelectorAll('#gmScreenResults .gm-card-title')].map(node => node.textContent.trim()) })`);
  check('Один поиск находит правило ширмы ведущего и открывает его карточку', searchRuleResult.title === 'Ширма ведущего' && searchRuleResult.query === 'Пороги проверок успеха' && searchRuleResult.cards.includes('Пороги проверок успеха'), JSON.stringify(searchRuleResult));
  await click('.topbar-search');
  await waitFor("!!document.getElementById('searchInput')", 'global search for cyberdeck');
  await setValue('#searchInput', 'Эрика МЦД-1', 'input');
  await waitFor("[...document.querySelectorAll('#searchResults .search-result .search-result-title')].some(node => node.textContent.trim() === 'Эрика МЦД-1')", 'search result for cyberdeck');
  await evaluate(`(() => { const row = [...document.querySelectorAll('#searchResults .search-result')].find(node => node.querySelector('.search-result-title')?.textContent.trim() === 'Эрика МЦД-1'); row?.click(); return Boolean(row); })()`);
  await waitFor("document.querySelector('.view-title')?.textContent === 'Каталог' && document.querySelector('.lib-tab.is-active')?.dataset.tab === 'cyberdecks' && [...document.querySelectorAll('#libraryResults .lib-card h3')].some(node => node.textContent.trim() === 'Эрика МЦД-1')", 'search result opens catalog cyberdeck');
  const searchCatalogResult = await evaluate(`({ tab: document.querySelector('.lib-tab.is-active')?.dataset.tab || '', query: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).ui.library.query, cards: [...document.querySelectorAll('#libraryResults .lib-card h3')].map(node => node.textContent.trim()) })`);
  check('Поиск по каталогу открывает «Каталог» с нужной вкладкой и найденной позицией', searchCatalogResult.tab === 'cyberdecks' && searchCatalogResult.query === 'Эрика МЦД-1' && searchCatalogResult.cards.includes('Эрика МЦД-1'), JSON.stringify(searchCatalogResult));
  await click('.topbar-search');
  await waitFor("!!document.getElementById('searchInput')", 'global search paging');
  await setValue('#searchInput', 'а', 'input');
  await waitFor("document.querySelectorAll('#searchResults .search-result').length >= 20", 'broad search first page');
  const searchPagingBefore = await evaluate(`({ rows: document.querySelectorAll('#searchResults .search-result').length, more: document.querySelector('#searchMore [data-action="search-more"]')?.textContent.trim() || '', status: document.getElementById('searchStatus')?.textContent.trim() || '' })`);
  await click('#searchMore [data-action="search-more"]');
  await sleep(100);
  const searchPagingAfter = await evaluate(`({ rows: document.querySelectorAll('#searchResults .search-result').length, more: document.querySelector('#searchMore [data-action="search-more"]')?.textContent.trim() || '' })`);
  check('Глобальный поиск показывает первые 20 результатов и даёт «Показать ещё» для продолжения выдачи', searchPagingBefore.rows === 20 && searchPagingBefore.more.startsWith('Показать ещё') && searchPagingAfter.rows > searchPagingBefore.rows && searchPagingAfter.rows <= 40, JSON.stringify({ before: searchPagingBefore, after: searchPagingAfter }));
  await evaluate("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))");
  await waitFor("!document.getElementById('searchInput')", 'global search closed with Escape');
  await reloadToDemo();

  // Full-sheet print: one operation collects all character sections, expands spoilers and prints on a light theme.
  await evaluate("window.__origPrint = window.print; window.__printCalls = 0; window.print = function () { window.__printCalls += 1; }; true");
  await click('.topbar-actions > [data-action="print"]');
  await waitFor("document.body.classList.contains('print-all-mode') && !!document.getElementById('printSheetRoot')", 'full-sheet print prepared');
  const fullPrint = await evaluate(`(() => {
    const root = document.getElementById('printSheetRoot');
    const sections = [...root.querySelectorAll('.print-section')];
    const details = [...root.querySelectorAll('details')];
    return {
      calls: window.__printCalls,
      ids: sections.map(section => section.dataset.printView || ''),
      heading: root.querySelector('.print-sheet-cover h1')?.textContent.trim() || '',
      sectionCount: sections.length,
      details: details.length, detailsOpen: details.filter(detailsNode => detailsNode.open).length,
      journal: Boolean(root.querySelector('[data-print-view="journal"] #karmaAdvancementPanel')),
      contacts: Boolean(root.querySelector('[data-print-view="contacts"] .contact-row')),
      notes: Boolean(root.querySelector('[data-print-view="notes"] textarea[data-bind="notes"]')),
      hudInPrint: Boolean(root.querySelector('#gameHud')),
      screenDisplay: getComputedStyle(root).display,
    };
  })()`);
  check('Печать всего листа одной операцией собирает 14 разделов персонажа, раскрывает спойлеры и скрывает интерфейс с экрана', fullPrint.calls === 1 && fullPrint.ids.join(',') === 'overview,character,skills,knowledge,qualities,magic,contacts,notes,lifestyle,gear,matrix,augments,vehicles,journal' && fullPrint.heading === 'Алуна Варела' && fullPrint.sectionCount === 14 && fullPrint.details > 5 && fullPrint.detailsOpen === fullPrint.details && fullPrint.journal && fullPrint.contacts && fullPrint.notes && !fullPrint.hudInPrint && fullPrint.screenDisplay === 'none', JSON.stringify(fullPrint));
  await send('Emulation.setEmulatedMedia', { media: 'print' });
  const printStyle = await evaluate(`(() => { const root = document.getElementById('printSheetRoot'); const sheet = document.querySelector('.app-shell'); const cover = root.querySelector('.print-sheet-cover h1'); return { rootDisplay: getComputedStyle(root).display, sheetDisplay: getComputedStyle(sheet).display, coverColor: getComputedStyle(cover).color, rootColor: getComputedStyle(root).color, coverSize: Math.round(parseFloat(getComputedStyle(cover).fontSize) || 0) }; })()`);
  const fullPdf = await send('Page.printToPDF', { printBackground: true, preferCSSPageSize: true });
  const fullPdfPath = path.join(SCREENS, 'full-sheet-print.pdf');
  fs.writeFileSync(fullPdfPath, Buffer.from(fullPdf.data, 'base64'));
  check('В режиме печати показывается только полный лист на белом фоне с контрастным тёмным текстом; PDF сохраняется', printStyle.rootDisplay === 'block' && printStyle.sheetDisplay === 'none' && printStyle.coverColor === 'rgb(18, 24, 28)' && printStyle.rootColor === 'rgb(18, 24, 28)' && printStyle.coverSize >= 30 && fs.statSync(fullPdfPath).size > 50000, JSON.stringify({ printStyle, pdfBytes: fs.statSync(fullPdfPath).size }));
  await send('Emulation.setEmulatedMedia', { media: '' });
  await evaluate("window.dispatchEvent(new Event('afterprint')); window.print = window.__origPrint; delete window.__origPrint; window.__printCalls = 0; true");
  await sleep(120);
  const fullPrintCleanup = await evaluate("({ root: Boolean(document.getElementById('printSheetRoot')), mode: document.body.classList.contains('print-all-mode') })");
  check('После печати временный документ удаляется и не оставляет дублирующихся элементов на странице', !fullPrintCleanup.root && !fullPrintCleanup.mode, JSON.stringify(fullPrintCleanup));
  await reloadToDemo();

  // Accessibility: focus survives a full render; picker and dice results use live regions.
  await click('#mainNav [data-nav="skills"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Навыки'", 'skills for focus restoration');
  const focusBefore = await evaluate(`(() => {
    const row = [...document.querySelectorAll('#skillsBody tr.skill-row')].find(item => item.querySelector('.skill-name strong')?.textContent === 'Скрытность');
    const input = row?.querySelector('input[data-key="spec"]');
    if (!input) return null;
    const before = input.value;
    input.focus();
    input.value = before + ' · проверка';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return { uid: input.dataset.uid || '', before, after: input.value };
  })()`);
  await sleep(160);
  const focusAfter = await evaluate(`(() => { const active = document.activeElement; return { tag: active?.tagName || '', arr: active?.dataset?.arr || '', key: active?.dataset?.key || '', uid: active?.dataset?.uid || '', value: active?.value || '', stored: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.skills.find(skill => skill.uid === active?.dataset?.uid)?.spec || '' }; })()`);
  check('После полного перерендера при изменении специализации навыка фокус остаётся в том же поле', focusBefore && focusAfter.tag === 'INPUT' && focusAfter.arr === 'skills' && focusAfter.key === 'spec' && focusAfter.uid === focusBefore.uid && focusAfter.value === focusBefore.after && focusAfter.stored === focusBefore.after, JSON.stringify({ before: focusBefore, after: focusAfter }));
  await click('#mainContent .view-head [data-action="open-picker"]');
  await waitFor("!!document.getElementById('pickerSearch')", 'picker for live region check');
  const pickerLive = await evaluate(`(() => { const count = document.getElementById('pickerCount'); return { role: count?.getAttribute('role') || '', live: count?.getAttribute('aria-live') || '', text: count?.textContent.trim() || '' }; })()`);
  await click('.modal-head [data-action="close-modal"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'picker live region modal closed');
  await click('#mainNav [data-nav="overview"]');
  await waitFor("!!document.querySelector('.hero h1')", 'overview for dice live region');
  await click('.topbar-dice');
  await waitFor("!!document.getElementById('diceModalTitle')", 'dice modal for live region check');
  const diceLive = await evaluate(`(() => { const results = document.getElementById('diceResults'); return { role: results?.getAttribute('role') || '', live: results?.getAttribute('aria-live') || '', atomic: results?.getAttribute('aria-atomic') || '' }; })()`);
  await click('.dice-modal .modal-footer [data-action="close-modal"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'dice live region modal closed');
  check('Счётчик найденных позиций в пикере и результаты броска размечены как live-регионы', pickerLive.role === 'status' && pickerLive.live === 'polite' && diceLive.role === 'status' && diceLive.live === 'polite' && diceLive.atomic === 'true', JSON.stringify({ pickerLive, diceLive }));
  await reloadToDemo();

  // --- Ronin bug report: calculations, budgets, import and finalization ---
  // 1) Specializations count as 1 skill point in priority/Sum-to-Ten, or 7 Karma
  //    when the player explicitly pays for them. Contacts above the natural
  //    Charisma pool cost Karma exactly once. A manual journal entry for the
  //    same contacts must not be subtracted from the plan a second time.
  await reloadToDemo();
  await evaluate(`(() => {
    const st = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1'));
    const ch = st.character;
    ch.name = 'Ронин-регресс';
    ch.metatype = 'meta-human';
    ch.creation.method = 'sum10';
    ch.creation.completed = false;
    ch.creation.type = 'mundane';
    ch.creation.karmaToNuyen = 0;
    ch.creation.priorities = { metatype: 'E', attributes: 'B', magic: 'E', skills: 'B', resources: 'A' };
    ch.attributes = { body: 4, agility: 4, reaction: 4, strength: 4, willpower: 3, logic: 2, intuition: 3, charisma: 4 };
    ch.attrBonus = { body: 0, agility: 0, reaction: 0, strength: 0, willpower: 0, logic: 0, intuition: 0, charisma: 0 };
    ch.qualities = [];
    ch.powers = [];
    ch.spells = [];
    ch.skillGroups = [];
    ch.augments = [];
    ch.armor = [];
    ch.edge = 2;
    const ratings = [6, 5, 5, 4, 4, 3, 2, 1, 1, 1, 1, 0, 0];
    ch.skills.forEach((skill, index) => {
      skill.rating = ratings[index] ?? 0;
      skill.spec = index < 3 ? ['Городская среда', 'Паркур', 'Ножи'][index] : '';
      skill.specKarma = false;
    });
    ch.contacts = [
      { uid: 'rb-c1', name: 'Контакт Восемь', role: '', connection: 4, loyalty: 4 },
      { uid: 'rb-c2', name: 'Контакт Пять', role: '', connection: 3, loyalty: 2 },
      { uid: 'rb-c3', name: 'Контакт Четыре', role: '', connection: 2, loyalty: 2 },
      { uid: 'rb-c4', name: 'Контакт Три', role: '', connection: 2, loyalty: 1 },
      { uid: 'rb-c5', name: 'Контакт Два', role: '', connection: 1, loyalty: 1 },
    ];
    ch.karmaBase = 25;
    ch.karmaLog = [{ uid: 'rb-manual-contacts', type: 'spent', amount: 10, note: 'Контакты сверх бесплатных 12', date: '', locked: false }];
    st.ui.activeTab = 'character';
    localStorage.setItem('shadowrun5-shadow-sheet-v1', JSON.stringify(st));
    return true;
  })()`);
  await send('Page.reload');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Досье'", 'ronin regression dossier');
  const rbSkillBudget = await evaluate(`(() => { const card = document.querySelector('#characterCounters [data-budget="skills"]'); return { used: card?.dataset.budgetUsed || '', limit: card?.dataset.budgetLimit || '', note: card?.querySelector('.compact-budget-note')?.textContent.replace(/\\s+/g, ' ').trim() || '', cls: card?.className || '' }; })()`);
  check('Sum-to-Ten: специализации входят в бюджет умений и показываются разбивкой 33 + 3 = 36/36', rbSkillBudget.used === '36' && rbSkillBudget.limit === '36' && rbSkillBudget.cls.includes('is-done') && rbSkillBudget.note.includes('рейтинги 33 + специализации 3'), JSON.stringify(rbSkillBudget));
  await click('#mainNav [data-nav="creation"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание по приоритетам'", 'ronin regression creation');
  const rbKarmaPanel = await evaluate(`(() => {
    const items = [...document.querySelectorAll('.karma-breakdown .karma-item')].map(node => ({ label: node.querySelector('.micro')?.textContent.trim() || '', value: node.querySelector('strong')?.textContent.trim() || '', note: node.querySelector('small')?.textContent.replace(/\\s+/g, ' ').trim() || '' }));
    return {
      items,
      total: document.querySelector('.karma-breakdown .karma-item.is-total strong')?.textContent.trim() || '',
      extras: document.getElementById('creationKarmaExtras')?.textContent.replace(/\\s+/g, ' ').trim() || '',
      warnings: document.getElementById('creationWarnings')?.textContent.replace(/\\s+/g, ' ').trim() || '',
      storedBalance: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.karmaBalance,
    };
  })()`);
  check('Sum-to-Ten: контакты 22/12 вычитают 10 Кармы из плана; ручная запись журнала не вычитается второй раз', rbKarmaPanel.total === '15' && rbKarmaPanel.items.some(item => item.label === 'Контакты сверх пула' && item.value === '−10' && item.note.includes('22 из 12')) && rbKarmaPanel.extras.includes('22 из 12') && rbKarmaPanel.extras.includes('сверх пула — 10') && rbKarmaPanel.storedBalance === 15 && rbKarmaPanel.warnings.includes('максимум 7 за контакт') && rbKarmaPanel.warnings.includes('Контакт Восемь'), JSON.stringify(rbKarmaPanel));
  await click('#mainNav [data-nav="skills"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Навыки'", 'ronin regression skills');
  const rbSpecToggleBefore = await evaluate(`(() => { const row = [...document.querySelectorAll('#skillsBody tr.skill-row')].find(item => item.querySelector('.skill-name strong')?.textContent.trim() === 'Скрытность'); const cb = row?.querySelector('input[data-key="specKarma"]'); return { exists: Boolean(cb), checked: cb?.checked ?? null, label: row?.querySelector('.spec-payment')?.textContent.replace(/\\s+/g, ' ').trim() || '' }; })()`);
  await evaluate(`(() => { const row = [...document.querySelectorAll('#skillsBody tr.skill-row')].find(item => item.querySelector('.skill-name strong')?.textContent.trim() === 'Скрытность'); row?.querySelector('input[data-key="specKarma"]')?.click(); })()`);
  await waitFor("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.skills.some(skill => skill.name === 'Скрытность' && skill.specKarma === true)", 'spec paid with karma');
  await click('#mainNav [data-nav="character"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Досье'", 'ronin regression dossier after spec karma');
  const rbSkillBudgetAfter = await evaluate(`(() => { const card = document.querySelector('#characterCounters [data-budget="skills"]'); return { used: card?.dataset.budgetUsed || '', limit: card?.dataset.budgetLimit || '', note: card?.querySelector('.compact-budget-note')?.textContent.replace(/\\s+/g, ' ').trim() || '' }; })()`);
  await click('#mainNav [data-nav="creation"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание по приоритетам'", 'ronin regression creation after spec karma');
  const rbKarmaAfterSpec = await evaluate("document.querySelector('.karma-breakdown .karma-item.is-total strong')?.textContent.trim() || ''");
  check('Специализацию можно оплатить 7 Кармой: бюджет умений уменьшается на 1 очко, Карма — на 7', rbSpecToggleBefore.exists && rbSpecToggleBefore.checked === false && rbSpecToggleBefore.label.includes('1 очко умений') && rbSkillBudgetAfter.used === '35' && rbSkillBudgetAfter.limit === '36' && rbSkillBudgetAfter.note.includes('ещё 1 за 7 Кармы') && rbKarmaAfterSpec === '8', JSON.stringify({ before: rbSpecToggleBefore, after: rbSkillBudgetAfter, karma: rbKarmaAfterSpec }));

  // 2) Knowledge and contacts use natural attributes; the native-language flag
  //    makes a language free. An injected auto-bonus to Charisma/Logic proves
  //    that augmented values do not inflate the free pools.
  await reloadToDemo();
  await evaluate(`(() => {
    const st = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1'));
    const ch = st.character;
    ch.creation.method = 'pointbuy';
    ch.creation.type = 'mundane';
    ch.creation.completed = false;
    ch.metatype = 'meta-human';
    ch.qualities = [];
    ch.attributes.charisma = 4;
    ch.attributes.logic = 3;
    ch.attributes.intuition = 4;
    ch.attrBonus = { body: 0, agility: 0, reaction: 0, strength: 0, willpower: 0, logic: 0, intuition: 0, charisma: 0 };
    ch.contacts = [
      { uid: 'rb-pc1', name: 'Контакт A', role: '', connection: 4, loyalty: 3 },
      { uid: 'rb-pc2', name: 'Контакт B', role: '', connection: 4, loyalty: 3 },
      { uid: 'rb-pc3', name: 'Контакт C', role: '', connection: 3, loyalty: 3 },
    ];
    ch.knowledge = [
      { uid: 'rb-k1', name: 'Русский язык', category: 'Язык', attribute: 'intuition', rating: 6, spec: '', note: '' },
      { uid: 'rb-k2', name: 'Английский язык', category: 'Язык', attribute: 'intuition', rating: 4, spec: '', note: '' },
    ];
    st.ui.activeTab = 'knowledge';
    localStorage.setItem('shadowrun5-shadow-sheet-v1', JSON.stringify(st));
    return true;
  })()`);
  await send('Page.reload');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Знания и языки'", 'ronin regression knowledge');
  const rbKnowBefore = await evaluate(`(() => {
    const boxes = [...document.querySelectorAll('.summary-box')].map(box => ({ label: box.querySelector('.micro')?.textContent.trim() || '', value: box.querySelector('strong')?.textContent.replace(/\\s+/g, ' ').trim() || '' }));
    const card = [...document.querySelectorAll('.knowledge-card')].find(item => item.querySelector('strong')?.textContent.trim() === 'Русский язык');
    const cb = card?.querySelector('input[data-key="nativeLanguage"]');
    return { boxes, hasFlag: Boolean(cb), checked: cb?.checked ?? null, badge: card?.textContent.includes('родной · 0 очков') || false };
  })()`);
  check('Знания: обычный язык стоит очки, родной язык ещё не отмечен — 10/14 от природных Логики и Интуиции', rbKnowBefore.hasFlag && rbKnowBefore.checked === false && rbKnowBefore.badge === false && rbKnowBefore.boxes.some(box => box.label === 'Очки знаний и языков' && box.value === '10 / 14'), JSON.stringify(rbKnowBefore));
  await evaluate(`(() => { const card = [...document.querySelectorAll('.knowledge-card')].find(item => item.querySelector('strong')?.textContent.trim() === 'Русский язык'); card?.querySelector('input[data-key="nativeLanguage"]')?.click(); })()`);
  await waitFor("[...document.querySelectorAll('.summary-box')].some(box => box.querySelector('.micro')?.textContent.trim() === 'Очки знаний и языков' && box.querySelector('strong')?.textContent.replace(/\\s+/g, ' ').trim() === '4 / 14')", 'native language excluded from knowledge points');
  const rbKnowAfter = await evaluate(`(() => { const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character; const card = [...document.querySelectorAll('.knowledge-card')].find(item => item.querySelector('strong')?.textContent.trim() === 'Русский язык'); return { native: c.knowledge.find(entry => entry.name === 'Русский язык')?.nativeLanguage, badge: card?.textContent.includes('родной · 0 очков') || false }; })()`);
  check('Флажок «Родной язык» исключает рейтинг из knowledgeSpent и показывает «родной · 0 очков»', rbKnowAfter.native === true && rbKnowAfter.badge === true, JSON.stringify(rbKnowAfter));
  await evaluate(`(() => { window.SR5_AUTO_BONUS_RULES.push({ id: 'rb-test-charisma-logic', source: 'power', names: ['Кинесика'], effects: [{ target: 'attr:charisma', flat: 2 }, { target: 'attr:logic', flat: 2 }] }); return true; })()`);
  await click('#mainNav [data-nav="overview"]');
  await waitFor("!!document.querySelector('.hero h1')", 'ronin regression overview with injected charisma logic bonus');
  const rbNaturalProof = await evaluate(`(() => ({ charisma: document.querySelector('.overview-attribute-item[data-roll-label="Харизма"]')?.dataset.rollPool || '', logic: document.querySelector('.overview-attribute-item[data-roll-label="Логика"]')?.dataset.rollPool || '' }))()`);
  await click('#mainNav [data-nav="creation"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание: Покупка за Очки'", 'ronin regression pointbuy creation');
  const rbPointbuyContacts = await evaluate(`(() => { const line = document.querySelector('.point-buy-line[data-pointbuy-line="contacts"]'); return { detail: line?.querySelector('.point-buy-line-copy small')?.textContent.replace(/\\s+/g, ' ').trim() || '', cost: line?.dataset.pointbuyCost || '' }; })()`);
  await click('#mainNav [data-nav="knowledge"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Знания и языки'", 'ronin regression knowledge after auto bonus');
  const rbKnowWithBonus = await evaluate(`(() => ({ boxes: [...document.querySelectorAll('.summary-box')].map(box => ({ label: box.querySelector('.micro')?.textContent.trim() || '', value: box.querySelector('strong')?.textContent.replace(/\\s+/g, ' ').trim() || '' })) }))()`);
  const rbKnowBudgetAfterBonus = rbKnowWithBonus.boxes.find(box => box.label === 'Очки знаний и языков')?.value || '';
  check('Автобонусы к Харизме и Логике не увеличивают бесплатные пулы: контакты 20 из 12 (8 Кармы), знания 4 / 14', rbNaturalProof.charisma === '6' && rbNaturalProof.logic === '5' && rbPointbuyContacts.detail === '20 из 12 бесплатных' && rbPointbuyContacts.cost === '8' && rbKnowBudgetAfterBonus === '4 / 14', JSON.stringify({ proof: rbNaturalProof, contacts: rbPointbuyContacts, knowledge: rbKnowBudgetAfterBonus }));

  // 3) Social Limit floors Essence: 0.1 -> 0, 2.9 -> 2, 5.9 -> 5.
  await reloadToDemo();
  const rbSocialResults = [];
  for (const scenario of [
    { usedEssence: 5.9, willpower: 4, expected: 4 },
    { usedEssence: 3.1, willpower: 5, expected: 5 },
    { usedEssence: 0.1, willpower: 5, expected: 6 },
    { usedEssence: 5.9, willpower: 3, expected: 5, armor: [{ uid: 'rb-social-coat', name: 'Пальто Аргентум', kind: 'armor', rating: 12, ratingLabel: '12/+4', qty: 1, equipped: true, mods: [], wireless: true, cost: 0, costKnown: false, stats: [] }] },
  ]) {
    await evaluate(`(() => {
      const st = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1'));
      const ch = st.character;
      ch.attributes.charisma = 4;
      ch.attributes.willpower = ${scenario.willpower};
      ch.attrBonus = { body: 0, agility: 0, reaction: 0, strength: 0, willpower: 0, logic: 0, intuition: 0, charisma: 0 };
      ch.adjustments.socialLimit = 0;
      ch.powers = [];
      ch.qualities = [];
      ch.armor = ${JSON.stringify(scenario.armor || [])};
      ch.augments = [{ uid: 'rb-essence-test', name: 'Тест Сущности', kind: 'cyberware', unitEssence: ${scenario.usedEssence}, unitCost: 0, essenceKnown: true, costKnown: false, rating: null, ratingMax: 1, isRated: false, grade: 'standard', qty: 1, addons: [], wireless: true, summary: '', note: '' }];
      st.ui.activeTab = 'overview';
      localStorage.setItem('shadowrun5-shadow-sheet-v1', JSON.stringify(st));
      return true;
    })()`);
    await send('Page.reload');
    await waitFor("!!document.querySelector('.hero h1')", 'ronin regression social limit');
    const rbSocialValue = await evaluate(`(() => { const card = [...document.querySelectorAll('.limit-card')].find(node => node.querySelector('.limit-label')?.textContent.trim() === 'Социальный'); return { value: card?.querySelector('.limit-value')?.textContent.trim() || '', coatBonus: [...document.querySelectorAll('#overviewBonuses .bonus-row')].some(row => row.dataset.bonusTarget === 'socialLimit' && row.querySelector('.bonus-source-name')?.textContent.trim() === 'Пальто Аргентум' && row.dataset.bonusValue === '1') }; })()`);
    rbSocialResults.push({ usedEssence: scenario.usedEssence, willpower: scenario.willpower, expected: scenario.expected, actual: Number(rbSocialValue.value), coatBonus: rbSocialValue.coatBonus });
  }
  check('Социальный предел округляет Сущность вниз до целого: 0,1→0 (предел 4), 2,9→2 (предел 5), 5,9→5 (предел 6); пальто «Аргентум» добавляет +1 (4 → 5)', rbSocialResults.every(item => item.actual === item.expected) && rbSocialResults[3].coatBonus === true, JSON.stringify(rbSocialResults));

  // 4) lifestyleUpgrades round-trip: UI writes string ids, reload must not
  //    fall back to the demo. Legacy objects {id} are accepted and normalized.
  await reloadToDemo();
  await click('#mainNav [data-nav="character"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Досье'", 'ronin regression character for lifestyle');
  await setValue('[data-bind="name"]', 'Тест Улучшений', 'input');
  await sleep(120);
  await click('#mainNav [data-nav="lifestyle"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Уровень жизни'", 'ronin regression lifestyle');
  await click('.lifestyle-upgrade [data-action="toggle-lifestyle-upgrade"]');
  await waitFor("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.lifestyleUpgrades.length === 1", 'lifestyle upgrade added');
  const rbLifestyleId = await evaluate("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.lifestyleUpgrades[0]");
  await send('Page.reload');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Уровень жизни'", 'ronin regression lifestyle after reload');
  const rbLifestyleReload = await evaluate(`(() => { const st = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')); const c = st.character; return { name: c.name, upgrades: c.lifestyleUpgrades, firstType: typeof c.lifestyleUpgrades[0], selected: document.querySelectorAll('.lifestyle-upgrade.is-selected').length }; })()`);
  check('Непустой lifestyleUpgrades переживает перезагрузку: лист не падает в демо, id сохраняются строками', rbLifestyleReload.name === 'Тест Улучшений' && rbLifestyleReload.firstType === 'string' && rbLifestyleReload.upgrades.length === 1 && rbLifestyleReload.upgrades[0] === rbLifestyleId && rbLifestyleReload.selected >= 1, JSON.stringify(rbLifestyleReload));
  await evaluate(`(() => { const st = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')); st.character.name = 'Тест Объектов'; st.character.lifestyleUpgrades = [{ id: ${JSON.stringify(rbLifestyleId)} }]; localStorage.setItem('shadowrun5-shadow-sheet-v1', JSON.stringify(st)); return true; })()`);
  await send('Page.reload');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Уровень жизни'", 'ronin regression lifestyle legacy objects');
  const rbLifestyleLegacy = await evaluate(`(() => { const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character; return { name: c.name, upgrades: c.lifestyleUpgrades, firstType: typeof c.lifestyleUpgrades[0] }; })()`);
  check('Старый формат lifestyleUpgrades с объектами {id} принимается и приводится к массиву строк', rbLifestyleLegacy.name === 'Тест Объектов' && rbLifestyleLegacy.firstType === 'string' && rbLifestyleLegacy.upgrades[0] === rbLifestyleId, JSON.stringify(rbLifestyleLegacy));

  // 5) Skill group import creates missing members with rating 0 and groupUid.
  await reloadToDemo();
  await evaluate(`(() => {
    const st = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1'));
    const ch = st.character;
    const group = SR_DATA.skillGroups.find(item => item.name === 'Огнестрельное оружие');
    ch.skillGroups = [{ ...group, uid: 'rb-group-test', rating: 5, note: '' }];
    ch.skills = ch.skills.filter(skill => !['Автоматы', 'Длинноствольное Оружие', 'Пистолеты'].includes(skill.name));
    st.ui.activeTab = 'skills';
    localStorage.setItem('shadowrun5-shadow-sheet-v1', JSON.stringify(st));
    return true;
  })()`);
  await send('Page.reload');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Навыки'", 'ronin regression skill group import');
  const rbGroupImport = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const group = c.skillGroups.find(item => item.uid === 'rb-group-test');
    const members = c.skills.filter(skill => ['Автоматы', 'Длинноствольное Оружие', 'Пистолеты'].includes(skill.name));
    const row = [...document.querySelectorAll('#skillsBody tr.skill-row')].find(item => item.querySelector('.skill-name strong')?.textContent.trim() === 'Автоматы');
    return { groupRating: group?.rating, names: members.map(skill => skill.name).sort(), ratings: members.map(skill => skill.rating), groupUids: members.map(skill => skill.groupUid), count: members.length, pool: row?.querySelector('.skill-pool strong')?.textContent.trim() || '' };
  })()`);
  check('Импорт группы «Огнестрельное оружие» создаёт недостающих участников с рейтингом 0 и groupUid, рейтинг группы 5 работает', rbGroupImport.count === 3 && rbGroupImport.groupRating === 5 && rbGroupImport.names.join(',') === ['Автоматы', 'Длинноствольное Оружие', 'Пистолеты'].join(',') && rbGroupImport.ratings.every(value => value === 0) && rbGroupImport.groupUids.every(value => value === 'rb-group-test') && rbGroupImport.pool === '10', JSON.stringify(rbGroupImport));

  // 6) Finalization keeps manual karma log entries and recalculates karmaBase
  //    so the current balance equals the creation plan's starting Karma.
  await reloadToDemo();
  await click('.sidebar-actions [data-action="new-character"]');
  await waitFor("!!document.getElementById('newCharTitle')", 'ronin regression new sheet for finish');
  await click('[data-action="new-example"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание по приоритетам'", 'ronin regression priority example');
  await evaluate(`(() => { const st = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')); st.character.karmaBase = 100; st.character.karmaLog = []; localStorage.setItem('shadowrun5-shadow-sheet-v1', JSON.stringify(st)); return true; })()`);
  await send('Page.reload');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание по приоритетам'", 'ronin regression priority example reload');
  await click('#mainNav [data-nav="journal"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Журнал Кармы и развития'", 'ronin regression journal for manual entry');
  await setValue('#karmaLogType', 'spent', 'change');
  await setValue('#karmaLogAmount', '10', 'input');
  await setValue('#karmaLogNote', 'Ручная запись до финала', 'input');
  await click('[data-action="add-karma-log"]');
  await waitFor("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.karmaLog.some(entry => entry.note === 'Ручная запись до финала')", 'manual karma entry before finalization');
  await click('#mainNav [data-nav="creation"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание по приоритетам'", 'ronin regression creation before finish');
  const rbStartKarma = await evaluate("Number((document.querySelector('#creationFinishPanel .summary-box strong')?.textContent || '').replace(/[^0-9]/g, ''))");
  await click('[data-action="finish-creation"]');
  await waitFor("!!document.getElementById('finishCreationTitle')", 'ronin regression finish modal');
  await click('[data-action="confirm-finish-creation"]');
  await waitFor("!!document.querySelector('.hero h1') && document.body.classList.contains('is-play-mode')", 'ronin regression finish applied');
  const rbFinish = await evaluate(`(() => { const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character; const log = c.karmaLog || []; const spent = log.filter(entry => entry.type === 'spent').reduce((sum, entry) => sum + entry.amount, 0); const earned = log.filter(entry => entry.type !== 'spent').reduce((sum, entry) => sum + entry.amount, 0); return { base: c.karmaBase, current: c.karmaBalance, spent, earned, logLength: log.length, manual: log.some(entry => entry.note === 'Ручная запись до финала'), completed: c.creation.completed }; })()`);
  check('Завершение создания сохраняет ручные записи журнала и пересчитывает karmaBase так, что текущая Карма равна плану', rbFinish.completed && rbFinish.manual && rbFinish.current === rbStartKarma && rbFinish.base === rbStartKarma + rbFinish.spent - rbFinish.earned, JSON.stringify({ start: rbStartKarma, after: rbFinish }));

  await reloadToDemo();

  // --- Ronin bug report: grades, armor, conditional bonuses, conflicts, catalog ---
  // 7) Grades: alpha x1.2 +2 Availability, beta x1.5 +4, delta x2.5 +8,
  //    used x0.75 / Essence x1.25 / Availability -4. Beta/delta and final
  //    Availability above 12 warn during creation; GM approval silences it.
  await reloadToDemo();
  await evaluate(`(() => {
    const st = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1'));
    const ch = st.character;
    ch.creation.method = 'priority';
    ch.creation.completed = false;
    ch.augments = [{
      uid: 'rb2-grade-test', name: 'Тестовый имплант', kind: 'cyberware', group: 'Тест',
      unitCost: 50000, unitEssence: 1, costKnown: true, essenceKnown: true,
      rating: null, ratingMax: 1, isRated: false, grade: 'standard', qty: 1,
      addons: [], wireless: true, avail: '12', availBase: '12', availPerLevel: null, availSuffix: '',
      capacity: '—', capacityBase: '—', capacityPerLevel: null, ratingTiers: [],
      summary: '', note: '', essenceLabel: '1', costLabel: '50 000 ¥',
    }];
    st.ui.activeTab = 'augments';
    localStorage.setItem('shadowrun5-shadow-sheet-v1', JSON.stringify(st));
    return true;
  })()`);
  await send('Page.reload');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Импланты и препараты'", 'ronin regression augments for grades');
  const rb2GradeInitial = await evaluate(`(() => { const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.trim() === 'Тестовый имплант'); const select = card?.querySelector('select[data-key="grade"]'); return { options: select ? [...select.options].map(option => option.value) : [], chips: card?.querySelector('.stat-chips')?.textContent.replace(/\\s+/g, ' ').trim() || '', note: [...(card?.querySelectorAll('.save-note') || [])].map(node => node.textContent.replace(/\\s+/g, ' ').trim()).join(' | ') }; })()`);
  check('В карточке импланта пять сортов, включая Б/у; стандарт показывает 50 000 ¥ и Доступность 12', JSON.stringify(rb2GradeInitial.options) === JSON.stringify(['standard', 'alpha', 'beta', 'delta', 'used']) && rb2GradeInitial.chips.includes('50 000 ¥') && rb2GradeInitial.chips.includes('Доступность') && rb2GradeInitial.chips.includes('12') && rb2GradeInitial.note.includes('цена ×1'), JSON.stringify(rb2GradeInitial));
  await evaluate(`(() => { const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.trim() === 'Тестовый имплант'); const select = card?.querySelector('select[data-key="grade"]'); if (select) { select.value = 'alpha'; select.dispatchEvent(new Event('change', { bubbles: true })); } })()`);
  await waitFor("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.augments[0].grade === 'alpha'", 'alpha grade applied');
  const rb2Alpha = await evaluate(`(() => { const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.trim() === 'Тестовый имплант'); return { chips: card?.querySelector('.stat-chips')?.textContent.replace(/\\s+/g, ' ').trim() || '', note: [...(card?.querySelectorAll('.save-note') || [])].map(node => node.textContent.replace(/\\s+/g, ' ').trim()).join(' | '), warning: document.querySelector('#mainContent .warning-box')?.textContent.replace(/\\s+/g, ' ').trim() || '', gm: Boolean(card?.querySelector('.gm-approval-toggle input')) }; })()`);
  check('Альфа: 50 000 ¥ → 60 000 ¥, Доступность 12 → 14, есть предупреждение о превышении 12 и переключатель разрешения МИ', rb2Alpha.chips.includes('60 000 ¥') && rb2Alpha.chips.includes('14') && rb2Alpha.note.includes('Доступность +2 (12 → 14)') && rb2Alpha.warning.includes('Доступность 14 выше 12') && rb2Alpha.gm, JSON.stringify(rb2Alpha));
  await evaluate(`(() => { const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.trim() === 'Тестовый имплант'); const select = card?.querySelector('select[data-key="grade"]'); if (select) { select.value = 'beta'; select.dispatchEvent(new Event('change', { bubbles: true })); } })()`);
  await waitFor("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.augments[0].grade === 'beta'", 'beta grade applied');
  const rb2Beta = await evaluate(`(() => { const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.trim() === 'Тестовый имплант'); return { chips: card?.querySelector('.stat-chips')?.textContent.replace(/\\s+/g, ' ').trim() || '', warning: document.querySelector('#mainContent .warning-box')?.textContent.replace(/\\s+/g, ' ').trim() || '' }; })()`);
  check('Бета: 75 000 ¥, Доступность 16; при создании предупреждает о недоступном сорте и превышении 12', rb2Beta.chips.includes('75 000 ¥') && rb2Beta.chips.includes('16') && rb2Beta.warning.includes('сорт «Бета» недоступен при создании') && rb2Beta.warning.includes('Доступность 16 выше 12'), JSON.stringify(rb2Beta));
  await evaluate(`(() => { const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.trim() === 'Тестовый имплант'); card?.querySelector('.gm-approval-toggle input')?.click(); })()`);
  await waitFor("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.augments[0].gmApproved === true", 'GM approval applied');
  const rb2Approved = await evaluate(`(() => ({ warning: document.querySelector('#mainContent .warning-box')?.textContent.replace(/\\s+/g, ' ').trim() || '', count: document.querySelectorAll('#mainContent .warning-box').length }))()`);
  check('Разрешение МИ / Restricted Gear снимает замечания к сорту и Доступности', !rb2Approved.warning.includes('недоступен при создании') && !rb2Approved.warning.includes('выше 12'), JSON.stringify(rb2Approved));
  await evaluate(`(() => { const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.trim() === 'Тестовый имплант'); const select = card?.querySelector('select[data-key="grade"]'); if (select) { select.value = 'used'; select.dispatchEvent(new Event('change', { bubbles: true })); } })()`);
  await waitFor("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.augments[0].grade === 'used'", 'used grade applied');
  const rb2Used = await evaluate(`(() => { const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.trim() === 'Тестовый имплант'); return { chips: card?.querySelector('.stat-chips')?.textContent.replace(/\\s+/g, ' ').trim() || '', note: [...(card?.querySelectorAll('.save-note') || [])].map(node => node.textContent.replace(/\\s+/g, ' ').trim()).join(' | ') }; })()`);
  check('Б/у: 37 500 ¥ (×0,75), Сущность 1,25, Доступность 8 (12 − 4)', rb2Used.chips.includes('37 500 ¥') && rb2Used.chips.includes('1,25') && rb2Used.chips.includes('8') && rb2Used.note.includes('Доступность −4 (12 → 8)'), JSON.stringify(rb2Used));

  // 8) Armor accessories vs Strength: RAW applies the full bonus and a penalty
  //    to Agility/Reaction for every 2 full points over Strength; the cap mode
  //    is the old conservative behavior. The coat's +4 stack is separate and
  //    can be included in the accessory pool explicitly.
  await reloadToDemo();
  await evaluate(`(() => {
    const st = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1'));
    const ch = st.character;
    ch.conditions = { physical: 0, stun: 0, overflow: 0 };
    ch.adjustments.armor = 0;
    ch.armor = [
      { uid: 'rb2-coat', catalogId: 'rg-armor-053', name: 'Пальто Аргентум', kind: 'armor', group: 'Модная Бронеодежда', rating: 12, ratingLabel: '12/+4', stats: [{ label: 'Рейтинг брони', value: '12/+4' }], cost: 3600, costKnown: true, qty: 1, equipped: true, mods: [{ uid: 'rb2-mod-chem', name: 'Химзащита', rating: 3, capacity: 3, cost: 750, summary: '', ratingBased: true }], wireless: true, note: '' },
      { uid: 'rb2-helmet', name: 'Шлем', kind: 'armor', group: 'Аксессуар', rating: 0, ratingLabel: '+2', stats: [], cost: 100, costKnown: true, qty: 1, equipped: true, mods: [], wireless: true, note: '' },
      { uid: 'rb2-mask', name: 'Баллистическая маска', kind: 'armor', group: 'Аксессуар', rating: 0, ratingLabel: '+2', stats: [], cost: 100, costKnown: true, qty: 1, equipped: true, mods: [], wireless: true, note: '' },
    ];
    st.ui.activeTab = 'gear';
    st.ui.gearTab = 'all';
    localStorage.setItem('shadowrun5-shadow-sheet-v1', JSON.stringify(st));
    return true;
  })()`);
  await send('Page.reload');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Снаряжение'", 'ronin regression gear for armor');
  const readGearArmor = async () => evaluate(`(() => { const box = [...document.querySelectorAll('.summary-box')].find(item => item.querySelector('.micro')?.textContent.trim() === 'Броня сейчас'); return { text: box?.querySelector('strong')?.textContent.replace(/\\s+/g, ' ').trim() || '', mode: document.querySelector('select[data-bind="armorStrengthMode"]')?.value || '', stack: document.querySelector('[data-item-uid="rb2-coat"] input[data-key="stackBonus"]')?.checked ?? null }; })()`);
  const readOverviewArmor = async () => {
    await click('#mainNav [data-nav="overview"]');
    await waitFor("!!document.querySelector('.hero h1')", 'overview for armor regression');
    return evaluate(`(() => {
      const tile = label => [...document.querySelectorAll('.stat-tile')].find(item => item.querySelector('.stat-label')?.textContent.trim() === label)?.querySelector('.stat-value')?.textContent.replace(/\\s+/g, ' ').trim() || '';
      const attr = label => document.querySelector('.overview-attribute-item[data-roll-label="' + label + '"]')?.dataset.rollPool || '';
      const limit = label => [...document.querySelectorAll('.limit-card')].find(item => item.querySelector('.limit-label')?.textContent.trim() === label)?.querySelector('.limit-value')?.textContent.trim() || '';
      return { agility: attr('Ловкость'), reaction: attr('Реакция'), initiative: tile('Инициатива'), dodge: tile('Уклонение'), physicalLimit: limit('Физический'), armorWarning: document.querySelector('#mainContent .warning-box')?.textContent.replace(/\\s+/g, ' ').trim() || '', manualOnly: document.getElementById('overviewManualOnly')?.textContent.replace(/\\s+/g, ' ').trim() || '' };
    })()`);
  };
  const rb2ArmorInitial = await readGearArmor();
  const rb2ArmorInitialOverview = await readOverviewArmor();
  check('RAW, стек пальто: броня 20 без штрафа; +4 пальто не входит в пул Силы, а +2 шлема и +2 маски дают лишь 4 аксессуара', rb2ArmorInitial.mode === 'raw' && rb2ArmorInitial.stack === true && rb2ArmorInitial.text.startsWith('20') && rb2ArmorInitialOverview.agility === '5' && rb2ArmorInitialOverview.reaction === '5' && rb2ArmorInitialOverview.dodge === '11' && rb2ArmorInitialOverview.physicalLimit === '5' && rb2ArmorInitialOverview.armorWarning === '', JSON.stringify({ gear: rb2ArmorInitial, overview: rb2ArmorInitialOverview }));
  await click('#mainNav [data-nav="gear"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Снаряжение'", 'gear for armor stack toggle');
  await evaluate(`(() => { document.querySelector('[data-item-uid="rb2-coat"] input[data-key="stackBonus"]')?.click(); })()`);
  await waitFor("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.armor.find(entry => entry.uid === 'rb2-coat')?.stackBonus === false", 'coat stack disabled');
  const rb2ArmorRaw = await readGearArmor();
  const rb2ArmorRawOverview = await readOverviewArmor();
  check('RAW без стека: +8 аксессуаров при Силе 3 дают штраф −2 к Ловкости и Реакции; броня 20, уклонение 9, инициатива 7, физический предел 4', rb2ArmorRaw.text.startsWith('20') && rb2ArmorRawOverview.agility === '3' && rb2ArmorRawOverview.reaction === '3' && rb2ArmorRawOverview.dodge === '9' && rb2ArmorRawOverview.initiative === '7 + 1к6' && rb2ArmorRawOverview.physicalLimit === '4' && rb2ArmorRawOverview.armorWarning.includes('Бонус аксессуаров брони 8 превышает Силу 3') && rb2ArmorRawOverview.armorWarning.includes('−2 к Ловкости и Реакции'), JSON.stringify({ gear: rb2ArmorRaw, overview: rb2ArmorRawOverview }));
  await click('#mainNav [data-nav="gear"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Снаряжение'", 'gear for armor cap mode');
  await setValue('select[data-bind="armorStrengthMode"]', 'cap', 'change');
  await sleep(140);
  const rb2ArmorCap = await readGearArmor();
  const rb2ArmorCapOverview = await readOverviewArmor();
  check('Режим «кап»: аксессуары 8 ограничены Силой 3 → броня 15 и никакого штрафа (Ловкость 5, Реакция 5, уклонение 11)', rb2ArmorCap.mode === 'cap' && rb2ArmorCap.text.startsWith('15') && rb2ArmorCapOverview.agility === '5' && rb2ArmorCapOverview.reaction === '5' && rb2ArmorCapOverview.dodge === '11' && rb2ArmorCapOverview.physicalLimit === '5' && rb2ArmorCapOverview.armorWarning === '', JSON.stringify({ gear: rb2ArmorCap, overview: rb2ArmorCapOverview }));
  check('Панель «Бонусы, не учтённые автоматически» перечисляет броня-мод «Химзащита» с эффектом и местом применения', rb2ArmorCapOverview.manualOnly.includes('Химзащита') && rb2ArmorCapOverview.manualOnly.includes('Сопротивление токсинам'), rb2ArmorCapOverview.manualOnly);

  // 9) Auto bonuses: Synch and Tetrachromacy are conditional and off by default;
  //    Reflex Recorder uses a chosen skill; Smartlink adds +2 only to a smartgun
  //    while wireless is on.
  await reloadToDemo();
  await evaluate(`(() => {
    const st = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1'));
    const ch = st.character;
    const addAug = (id, uid) => {
      const item = SR_DATA.augments.find(entry => entry.id === id);
      ch.augments.push({ ...item, uid, catalogId: id, rating: item.rating || null, ratingMax: item.ratingMax || 1, isRated: Boolean(item.isRated), unitEssence: item.essence ?? 0, unitCost: item.cost ?? 0, essenceKnown: item.essence !== null && item.essence !== undefined, costKnown: item.cost !== null && item.cost !== undefined, grade: 'standard', qty: 1, addons: [], wireless: true, note: '' });
    };
    addAug('cf-aug-466', 'rb2-synch');
    addAug('cf-aug-469', 'rb2-tetra');
    addAug('cf-aug-287', 'rb2-reflex');
    const weapon = SR_DATA.weapons.find(item => item.name === 'Арес Хищник V');
    ch.weapons = [
      { ...weapon, uid: 'rb2-smartgun', catalogId: weapon.id, costKnown: true, qty: 1, note: '', wireless: true, mods: [{ uid: 'rb2-smartmod', modId: 'rg-mod-042', name: 'Смартган, внешний', cost: 200, costLabel: '200 ¥', avail: '4Л', note: '', summary: '' }] },
      { ...weapon, uid: 'rb2-plaingun', catalogId: weapon.id, costKnown: true, qty: 1, note: '', wireless: true, mods: [] },
    ];
    st.ui.activeTab = 'augments';
    localStorage.setItem('shadowrun5-shadow-sheet-v1', JSON.stringify(st));
    return true;
  })()`);
  await send('Page.reload');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Импланты и препараты'", 'ronin regression augments for conditional bonuses');
  const rb2ConditionalBefore = await evaluate(`(() => {
    const card = title => [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.trim() === title);
    const synch = card('Синхронизиция');
    const tetra = card('Тетрахромность');
    const reflex = card('Регистратор рефлексов (Умение)');
    const checkbox = (node, key) => node?.querySelector('input[data-key="' + key + '"]');
    return {
      synch: { exists: Boolean(synch), checked: checkbox(synch, 'sceneActive')?.checked ?? null, chips: synch?.querySelectorAll('.auto-bonus-chip').length ?? -1, label: synch?.querySelector('.auto-bonus-condition')?.textContent.replace(/\\s+/g, ' ').trim() || '' },
      tetra: { exists: Boolean(tetra), checked: checkbox(tetra, 'sceneActive')?.checked ?? null, chips: tetra?.querySelectorAll('.auto-bonus-chip').length ?? -1, label: tetra?.querySelector('.auto-bonus-condition')?.textContent.replace(/\\s+/g, ' ').trim() || '' },
      reflex: { exists: Boolean(reflex), target: reflex?.querySelector('select[data-key="target"]')?.value ?? null, options: reflex ? [...reflex.querySelectorAll('select[data-key="target"] option')].map(option => option.value) : [], chips: reflex?.querySelectorAll('.auto-bonus-chip').length ?? -1 },
    };
  })()`);
  check('Synch и Тетрахромность по умолчанию выключены (тумблеры «После первого действия» и «Обычный свет»); у Регистратора рефлексов есть выбор навыка', rb2ConditionalBefore.synch.exists && rb2ConditionalBefore.synch.checked === false && rb2ConditionalBefore.synch.chips === 0 && rb2ConditionalBefore.synch.label.includes('После первого действия') && rb2ConditionalBefore.tetra.exists && rb2ConditionalBefore.tetra.checked === false && rb2ConditionalBefore.tetra.chips === 0 && rb2ConditionalBefore.tetra.label.includes('Обычный свет') && rb2ConditionalBefore.reflex.exists && rb2ConditionalBefore.reflex.target === '' && rb2ConditionalBefore.reflex.chips === 0 && rb2ConditionalBefore.reflex.options.includes('skill:Клинки'), JSON.stringify(rb2ConditionalBefore));
  await click('#mainNav [data-nav="skills"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Навыки'", 'skills before conditional bonuses');
  const readSkillPool = async name => evaluate(`(() => { const row = [...document.querySelectorAll('#skillsBody tr.skill-row')].find(item => item.querySelector('.skill-name strong')?.textContent.trim() === ${JSON.stringify(name)}); return { pool: row?.querySelector('.skill-pool strong')?.textContent.trim() || '', note: row?.querySelector('.skill-default-note.is-bonus')?.textContent.replace(/\\s+/g, ' ').trim() || '' }; })()`);
  const rb2Perception0 = await readSkillPool('Проницательность');
  const rb2Blades0 = await readSkillPool('Клинки');
  await click('#mainNav [data-nav="augments"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Импланты и препараты'", 'augments for Synch toggle');
  await evaluate(`(() => { const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.trim() === 'Синхронизиция'); card?.querySelector('input[data-key="sceneActive"]')?.click(); })()`);
  await waitFor("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.augments.some(entry => entry.uid === 'rb2-synch' && entry.sceneActive === true)", 'Synch scene condition enabled');
  await click('#mainNav [data-nav="skills"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Навыки'", 'skills after Synch');
  const rb2PerceptionSynch = await readSkillPool('Проницательность');
  await click('#mainNav [data-nav="augments"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Импланты и препараты'", 'augments for Tetrachromacy toggle');
  await evaluate(`(() => { const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.trim() === 'Тетрахромность'); card?.querySelector('input[data-key="sceneActive"]')?.click(); })()`);
  await waitFor("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.augments.some(entry => entry.uid === 'rb2-tetra' && entry.sceneActive === true)", 'Tetrachromacy scene condition enabled');
  await click('#mainNav [data-nav="skills"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Навыки'", 'skills after Tetrachromacy');
  const rb2PerceptionTetra = await readSkillPool('Проницательность');
  await click('#mainNav [data-nav="augments"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Импланты и препараты'", 'augments for Reflex Recorder target');
  await evaluate(`(() => { const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.trim() === 'Регистратор рефлексов (Умение)'); const select = card?.querySelector('select[data-key="target"]'); if (select) { select.value = 'skill:Клинки'; select.dispatchEvent(new Event('change', { bubbles: true })); } })()`);
  await waitFor("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.augments.some(entry => entry.uid === 'rb2-reflex' && entry.target === 'skill:Клинки')", 'Reflex Recorder target chosen');
  await click('#mainNav [data-nav="skills"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Навыки'", 'skills after Reflex Recorder');
  const rb2BladesReflex = await readSkillPool('Клинки');
  check('Synch и Тетрахромность включаются только тумблерами: Проницательность 9 → 10 → 13; Регистратор рефлексов даёт Клинкам +1 (10 → 11)', rb2Perception0.pool === '9' && rb2PerceptionSynch.pool === '10' && rb2PerceptionSynch.note.includes('Синхронизиция +1') && rb2PerceptionTetra.pool === '13' && rb2PerceptionTetra.note.includes('Тетрахромность +3') && rb2Blades0.pool === '10' && rb2BladesReflex.pool === '11' && rb2BladesReflex.note.includes('Регистратор рефлексов +1'), JSON.stringify({ p0: rb2Perception0, synch: rb2PerceptionSynch, tetra: rb2PerceptionTetra, blades0: rb2Blades0, blades: rb2BladesReflex }));
  await click('#mainNav [data-nav="gear"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Снаряжение'", 'gear for smartlink smartgun pool');
  await sleep(120);
  const rb2SmartgunPools = await evaluate(`(() => { const card = uid => document.querySelector('[data-item-uid="' + uid + '"]'); const pool = uid => card(uid)?.querySelector('.weapon-pool-row strong')?.textContent.trim() || ''; const note = uid => card(uid)?.querySelector('.weapon-smartlink-note')?.textContent.replace(/\\s+/g, ' ').trim() || ''; return { smart: pool('rb2-smartgun'), plain: pool('rb2-plaingun'), smartNote: note('rb2-smartgun'), plainNote: note('rb2-plaingun') }; })()`);
  await click('#mainNav [data-nav="augments"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Импланты и препараты'", 'augments for smartlink wireless off');
  await evaluate(`(() => { const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.trim() === 'Смартлинк'); card?.querySelector('[data-action="toggle-wireless"]')?.click(); })()`);
  await waitFor("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.augments.some(entry => entry.name === 'Смартлинк' && entry.wireless === false)", 'Smartlink wireless off');
  await click('#mainNav [data-nav="gear"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Снаряжение'", 'gear after smartlink offline');
  const rb2SmartgunOffline = await evaluate(`(() => { const card = uid => document.querySelector('[data-item-uid="' + uid + '"]'); const pool = uid => card(uid)?.querySelector('.weapon-pool-row strong')?.textContent.trim() || ''; const note = uid => card(uid)?.querySelector('.weapon-smartlink-note')?.textContent.replace(/\\s+/g, ' ').trim() || ''; return { smart: pool('rb2-smartgun'), plain: pool('rb2-plaingun'), smartNote: note('rb2-smartgun') }; })()`);
  check('Смартлинк даёт +2 кубика и +2 Точности (5→7) только смартгану и только по беспроводной связи: 9/9 → 11/9 → офлайн 9/9', rb2SmartgunPools.smart === '11к6' && rb2SmartgunPools.plain === '9к6' && rb2SmartgunPools.smartNote.includes('+2к6 к атаке') && rb2SmartgunPools.smartNote.includes('Точность 7 (база 5 + 2)') && rb2SmartgunPools.plainNote === '' && rb2SmartgunOffline.smart === '9к6' && rb2SmartgunOffline.plain === '9к6' && rb2SmartgunOffline.smartNote === '', JSON.stringify({ online: rb2SmartgunPools, offline: rb2SmartgunOffline }));
  await click('#mainNav [data-nav="augments"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Импланты и препараты'", 'augments for Reflex Recorder note migration');
  await evaluate(`(() => { const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.trim() === 'Регистратор рефлексов (Умение)'); const select = card?.querySelector('select[data-key="target"]'); if (select) { select.value = ''; select.dispatchEvent(new Event('change', { bubbles: true })); } })()`);
  await waitFor("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.augments.some(entry => entry.uid === 'rb2-reflex' && entry.target === '')", 'Reflex Recorder target cleared');
  await evaluate(`(() => { const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.trim() === 'Регистратор рефлексов (Умение)'); const note = card?.querySelector('textarea[data-key="note"]'); if (note) { note.value = 'Настроен на Клинки: +1 кубик к проверкам Клинков.'; note.dispatchEvent(new Event('input', { bubbles: true })); } })()`);
  await waitFor("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.augments.some(entry => entry.uid === 'rb2-reflex' && String(entry.note || '').includes('Настроен на Клинки'))", 'Reflex Recorder note set');
  await send('Page.reload');
  await waitFor("document.readyState === 'complete' && !!document.querySelector('#mainNav')", 'reload after Reflex Recorder note migration');
  const rb2ReloadInfo = await evaluate(`(() => { const st = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')); const reflex = st.character.augments.find(entry => entry.uid === 'rb2-reflex'); return { title: document.querySelector('.view-title')?.textContent.trim() || '', target: reflex?.target || '', note: reflex?.note || '', view: st.ui.activeTab || '' }; })()`);
  await click('#mainNav [data-nav="skills"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Навыки'", 'skills after Reflex Recorder note migration');
  const rb2InferredReflex = await evaluate(`(() => { const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character; const reflex = c.augments.find(entry => entry.uid === 'rb2-reflex'); const row = [...document.querySelectorAll('#skillsBody tr.skill-row')].find(item => item.querySelector('.skill-name strong')?.textContent.trim() === 'Клинки'); return { target: reflex?.target || '', note: reflex?.note || '', pool: row?.querySelector('.skill-pool strong')?.textContent.trim() || '' }; })()`);
  check('Если цель Регистратора рефлексов указана только в старой заметке, импорт сам выбирает навык «Клинки» и даёт +1 кубик', rb2InferredReflex.target === 'skill:Клинки' && rb2InferredReflex.note.includes('Настроен на Клинки') && rb2InferredReflex.pool === '11', JSON.stringify({ reload: rb2ReloadInfo, result: rb2InferredReflex }));

  // 10) Qualities with direct mechanics: Toughness +1 soak, High Pain Tolerance
  //     ignores boxes, Ambidextrous and Pain Editor land in the manual panel.
  await reloadToDemo();
  await evaluate(`(() => {
    const st = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1'));
    const ch = st.character;
    const quality = (name, uid, rating = 1) => { const item = SR_DATA.qualities.find(entry => entry.name === name); return { ...item, uid, catalogId: item.id, rating }; };
    const pain = SR_DATA.augments.find(entry => entry.name === 'Редактор боли');
    ch.qualities = [quality('Стойкость', 'rb2-q-tough'), quality('Высокая Болевая Устойчивость', 'rb2-q-hpt'), quality('Амбидекстр', 'rb2-q-amb')];
    ch.augments.push({ ...pain, uid: 'rb2-pain', catalogId: pain.id, rating: null, ratingMax: 1, isRated: false, unitEssence: pain.essence, unitCost: pain.cost, essenceKnown: pain.essence !== null, costKnown: pain.cost !== null, grade: 'standard', qty: 1, addons: [], wireless: true, note: '' });
    ch.conditions = { physical: 3, stun: 0, overflow: 0 };
    ch.armor = [];
    st.ui.activeTab = 'overview';
    localStorage.setItem('shadowrun5-shadow-sheet-v1', JSON.stringify(st));
    return true;
  })()`);
  await send('Page.reload');
  await waitFor("!!document.querySelector('.hero h1')", 'overview for quality bonuses');
  const rb2Qualities = await evaluate(`(() => {
    const tile = label => [...document.querySelectorAll('.stat-tile')].find(item => item.querySelector('.stat-label')?.textContent.trim() === label)?.querySelector('.stat-value')?.textContent.replace(/\\s+/g, ' ').trim() || '';
    const rows = [...document.querySelectorAll('#overviewBonuses .bonus-row')].map(row => ({ target: row.dataset.bonusTarget || '', source: row.querySelector('.bonus-source-name')?.textContent.trim() || '', value: row.dataset.bonusValue || '', kind: row.dataset.bonusKind || '' }));
    return { soak: tile('Сопротивление урону'), rows, manual: document.getElementById('overviewManualOnly')?.textContent.replace(/\\s+/g, ' ').trim() || '', wound: [...document.querySelectorAll('.derived-row')].find(row => row.querySelector('span')?.textContent.trim() === 'Ранения')?.querySelector('strong')?.textContent.trim() || '' };
  })()`);
  check('Стойкость даёт +1 к сопротивлению урону, Высокая Болевая Устойчивость 1 игнорирует клетку при расчёте штрафа от ран; Амбидекстр и Редактор боли — в панели неавтоматизированных эффектов', rb2Qualities.soak === '4' && rb2Qualities.rows.some(row => row.target === 'soak' && row.source === 'Стойкость' && row.value === '1' && row.kind === 'quality') && rb2Qualities.rows.some(row => row.target === 'woundOffset' && row.source === 'Высокая Болевая Устойчивость' && row.value === '1') && rb2Qualities.manual.includes('Амбидекстр') && rb2Qualities.manual.includes('Нет штрафа за левую руку') && rb2Qualities.manual.includes('Редактор боли') && rb2Qualities.manual.includes('Игнорирует штрафы от ран'), JSON.stringify(rb2Qualities));

  // 11) Incompatibility groups warn on import/change; compatible muscle
  //     augmentation + toner must not be flagged.
  await reloadToDemo();
  await evaluate(`(() => {
    const st = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1'));
    const ch = st.character;
    const augment = (id, uid, rating) => { const item = SR_DATA.augments.find(entry => entry.id === id); return { ...item, uid, catalogId: id, rating, grade: 'standard', qty: 1, addons: [], wireless: true, note: '' }; };
    ch.augments = [augment('cf-aug-071', 'rb2-inc-wired', 2), augment('cf-aug-290', 'rb2-inc-synaptic', 2)];
    st.ui.activeTab = 'overview';
    localStorage.setItem('shadowrun5-shadow-sheet-v1', JSON.stringify(st));
    return true;
  })()`);
  await send('Page.reload');
  await waitFor("!!document.querySelector('.hero h1')", 'overview for incompatibility');
  const rb2Conflict = await evaluate("document.querySelector('#mainContent .warning-box')?.textContent.replace(/\\s+/g, ' ').trim() || ''");
  check('Wired Reflexes 2 + Synaptic Booster 2 получают предупреждение о несовместимости', rb2Conflict.includes('Несовместимые импланты') && rb2Conflict.includes('Вшитые рефлексы') && rb2Conflict.includes('Синаптический усилитель') && rb2Conflict.includes('несовместимы между собой'), rb2Conflict);
  await evaluate(`(() => {
    const st = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1'));
    const ch = st.character;
    const augment = (id, uid, rating) => { const item = SR_DATA.augments.find(entry => entry.id === id); return { ...item, uid, catalogId: id, rating, grade: 'standard', qty: 1, addons: [], wireless: true, note: '' }; };
    ch.augments = [augment('cf-aug-221', 'rb2-ok-aug', 2), augment('cf-aug-222', 'rb2-ok-toner', 2)];
    localStorage.setItem('shadowrun5-shadow-sheet-v1', JSON.stringify(st));
    return true;
  })()`);
  await send('Page.reload');
  await waitFor("!!document.querySelector('.hero h1')", 'overview for compatible muscles');
  const rb2Compatible = await evaluate("document.querySelector('#mainContent .warning-box')?.textContent.replace(/\\s+/g, ' ').trim() || ''");
  check('Совместимые Мускульная аугментация + Мышечный тоник не получают ложного предупреждения', !rb2Compatible.includes('Несовместимые импланты'), rb2Compatible);

  // 12) Catalog fixes: Datajack price/Essence, fake SIN rating 1–6 and no
  //     fragment names. The fake SIN can be added at rating 4 for 10 000 ¥.
  await reloadToDemo();
  const rb2Catalog = await evaluate(`(() => { const dj = SR_DATA.augments.find(item => item.id === 'cf-aug-005'); const sin = SR_DATA.gearMisc.find(item => item.name === 'Фальшивый ГРЕХ'); return { datajack: { cost: dj?.cost, essence: dj?.essence }, sin: { isRated: sin?.isRated, max: sin?.ratingMax, perRating: sin?.costPerRating, label: sin?.costLabel }, bad: SR_DATA.augments.filter(item => /^ность|^сти выше|^Каждое очко/.test(item.name)).map(item => item.name), augCount: SR_DATA.augments.length }; })()`);
  check('Каталог: Датаджек 1 000 ¥ / 0,1, Фальшивый ГРЕХ 1–6 с ценой за рейтинг, обрывки имён удалены', rb2Catalog.datajack.cost === 1000 && rb2Catalog.datajack.essence === 0.1 && rb2Catalog.sin.isRated === true && rb2Catalog.sin.max === 6 && rb2Catalog.sin.perRating === 2500 && rb2Catalog.sin.label.includes('2 500') && rb2Catalog.bad.length === 0 && rb2Catalog.augCount === 481, JSON.stringify(rb2Catalog));
  await click('#mainNav [data-nav="gear"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Снаряжение'", 'gear for fake SIN');
  await click('.gear-tab[data-tab="matrix"]');
  await sleep(100);
  await click('[data-action="toggle-matrix-catalog"]');
  await waitFor("!!document.getElementById('matrixResults')", 'matrix catalog for fake SIN');
  await setValue('#matrixSearch', 'Фальшивый ГРЕХ');
  await waitFor("[...document.querySelectorAll('#matrixResults .street-gear-result strong')].some(node => node.textContent.trim() === 'Фальшивый ГРЕХ')", 'fake SIN result');
  const rb2SinRow = await evaluate(`(() => { const row = [...document.querySelectorAll('#matrixResults .street-gear-result')].find(item => item.querySelector('strong')?.textContent.trim() === 'Фальшивый ГРЕХ'); const select = row?.querySelector('[data-gear-rating]'); return { present: Boolean(row), options: select?.options.length || 0, rating: select?.value || '', price: row?.querySelector('.street-gear-result-meta strong')?.textContent.replace(/\\s+/g, ' ').trim() || '' }; })()`);
  await evaluate(`(() => { const row = [...document.querySelectorAll('#matrixResults .street-gear-result')].find(item => item.querySelector('strong')?.textContent.trim() === 'Фальшивый ГРЕХ'); const select = row?.querySelector('[data-gear-rating]'); if (select) select.value = '4'; row?.querySelector('[data-action="add-inventory-item"]')?.click(); })()`);
  await sleep(140);
  const rb2SinAdded = await evaluate(`(() => { const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character; const entry = (c.inventory || []).find(item => item.name === 'Фальшивый ГРЕХ'); return { rating: entry?.rating, cost: entry?.cost }; })()`);
  check('Фальшивый ГРЕХ добавляется из уличного каталога с рейтингом 1–6; рейтинг 4 стоит 10 000 ¥', rb2SinRow.present && rb2SinRow.options === 6 && rb2SinRow.price.includes('2 500') && rb2SinAdded.rating === 4 && rb2SinAdded.cost === 10000, JSON.stringify({ row: rb2SinRow, added: rb2SinAdded }));

  await reloadToDemo();

  // Desktop print to PDF from the overview
  await click('#mainNav [data-nav="overview"]');
  await waitFor("!!document.querySelector('.hero h1')", 'overview print');
  const pdf = await send('Page.printToPDF', { printBackground: true, preferCSSPageSize: true });
  const pdfPath = path.join(SCREENS, 'overview-print.pdf');
  fs.writeFileSync(pdfPath, Buffer.from(pdf.data, 'base64'));
  check('Печатный PDF формируется', fs.statSync(pdfPath).size > 20000, `${fs.statSync(pdfPath).size} байт`);

  // --- Mobile overview and menu ---
  await send('Emulation.setDeviceMetricsOverride', {
    width: 390, height: 844, deviceScaleFactor: 1, mobile: true, screenWidth: 390, screenHeight: 844,
  });
  await reloadToDemo();
  const mobileTools = await evaluate(`(() => {
    const dice = document.querySelector('.topbar-dice');
    const diceRect = dice?.getBoundingClientRect();
    const pill = document.getElementById('savePill');
    return {
      diceVisible: Boolean(dice && getComputedStyle(dice).display !== 'none' && diceRect.width > 0 && diceRect.height > 0),
      diceLabel: dice?.getAttribute('aria-label') || '',
      saveVisible: Boolean(pill && getComputedStyle(pill).display !== 'none'),
      saveRole: pill?.getAttribute('role') || '',
      ariaCurrent: document.querySelector('#mainNav .nav-item.is-active')?.getAttribute('aria-current') || '',
      topbarOff: [...document.querySelectorAll('.topbar-actions > *')].filter(element => {
        const rect = element.getBoundingClientRect();
        return getComputedStyle(element).display !== 'none' && (rect.right > window.innerWidth + 0.5 || rect.left < 0);
      }).map(element => element.className || element.id),
    };
  })()`);
  check('На телефоне «Кубики» доступны в верхней панели одним нажатием', mobileTools.diceVisible && mobileTools.diceLabel === 'Бросить кубики' && mobileTools.topbarOff.length === 0, JSON.stringify(mobileTools));
  check('Индикатор сохранения виден на телефоне и размечен как live-регион', mobileTools.saveVisible && mobileTools.saveRole === 'status', JSON.stringify(mobileTools));
  const mobileSheetMenu = await evaluate(`(() => { const toggle = document.querySelector('.sheet-menu-toggle'); const importButton = document.querySelector('.topbar-actions > [data-action="open-import"]'); const exportButton = document.querySelector('.topbar-actions > [data-action="export"]'); const saveText = document.getElementById('saveText'); const menu = document.getElementById('sheetMenu'); const tr = toggle?.getBoundingClientRect(); const sr = saveText?.getBoundingClientRect(); return { toggleVisible: Boolean(toggle && getComputedStyle(toggle).display !== 'none' && tr.width > 0 && tr.height > 0), toggleLabel: toggle?.textContent.replace(/\\s+/g, ' ').trim() || '', toggleExpanded: toggle?.getAttribute('aria-expanded') || '', menuHidden: menu?.hidden ?? null, importHidden: importButton ? getComputedStyle(importButton).display === 'none' : false, exportHidden: exportButton ? getComputedStyle(exportButton).display === 'none' : false, saveText: saveText?.textContent.trim() || '', saveTextVisible: Boolean(saveText && getComputedStyle(saveText).display !== 'none' && sr.width > 0), topbarOff: [...document.querySelectorAll('.topbar-actions > *')].filter(element => { const rect = element.getBoundingClientRect(); return getComputedStyle(element).display !== 'none' && (rect.right > window.innerWidth + 0.5 || rect.left < 0); }).map(element => element.className || element.id) }; })()`);
  check('На телефоне импорт, экспорт и печать собраны в меню «Лист», а статус сохранения читается текстом', mobileSheetMenu.toggleVisible && mobileSheetMenu.toggleLabel === 'Лист' && mobileSheetMenu.toggleExpanded === 'false' && mobileSheetMenu.menuHidden === true && mobileSheetMenu.importHidden && mobileSheetMenu.exportHidden && mobileSheetMenu.saveText === 'Сохранено' && mobileSheetMenu.saveTextVisible && mobileSheetMenu.topbarOff.length === 0 && mobileTools.topbarOff.length === 0, JSON.stringify(mobileSheetMenu));
  await click('.sheet-menu-toggle');
  await sleep(100);
  const mobileSheetMenuOpen = await evaluate(`(() => { const menu = document.getElementById('sheetMenu'); const items = [...(menu?.querySelectorAll('.sheet-menu-item') || [])]; return { hidden: menu?.hidden ?? null, expanded: document.querySelector('.sheet-menu-toggle')?.getAttribute('aria-expanded') || '', items: items.map(item => item.textContent.replace(/\\s+/g, ' ').trim()), visibleItems: items.filter(item => item.getBoundingClientRect().height > 0).length, focusedItem: document.activeElement?.textContent.replace(/\\s+/g, ' ').trim() || '' }; })()`);
  check('Меню «Лист» раскрывается по нажатию и показывает текстовые пункты поиска, импорта, экспорта и печати', mobileSheetMenuOpen.hidden === false && mobileSheetMenuOpen.expanded === 'true' && JSON.stringify(mobileSheetMenuOpen.items) === JSON.stringify(['Поиск по листу', 'Импорт листа', 'Экспорт листа', 'Печать']) && mobileSheetMenuOpen.visibleItems === 4 && mobileSheetMenuOpen.focusedItem === 'Поиск по листу', JSON.stringify(mobileSheetMenuOpen));
  await click('#sheetMenu [data-action="export"]');
  await waitFor("!!document.getElementById('exportDialogTitle')", 'mobile export dialog from sheet menu');
  const mobileExportFromMenu = await evaluate("({ title: document.getElementById('exportDialogTitle')?.textContent.trim() || '', menuHidden: document.getElementById('sheetMenu')?.hidden ?? null, filename: document.getElementById('exportFileName')?.value || '' })");
  check('Пункт «Экспорт листа» из мобильного меню открывает выбор имени файла и закрывает меню', mobileExportFromMenu.title === 'Экспорт листа' && mobileExportFromMenu.menuHidden === true && mobileExportFromMenu.filename.endsWith('.json'), JSON.stringify(mobileExportFromMenu));
  await click('[data-action="export-cancel"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'mobile export dialog closed');
  const mobileTheme = await evaluate(`(() => {
    const toggle = document.getElementById('themeToggle');
    const rect = toggle?.getBoundingClientRect();
    return { visible: Boolean(toggle && rect.width > 0 && rect.height > 0), width: Math.round(rect?.width || 0), height: Math.round(rect?.height || 0), label: toggle?.getAttribute('aria-label') || '', theme: document.documentElement.dataset.theme };
  })()`);
  check('На телефоне виден переключатель темы размером 44×44', mobileTheme.visible && mobileTheme.width === 44 && mobileTheme.height === 44 && mobileTheme.label.includes('светлую') && mobileTheme.theme === 'dark', JSON.stringify(mobileTheme));
  await click('#themeToggle');
  const mobileLightTheme = await evaluate("({ theme: document.documentElement.dataset.theme, bg: getComputedStyle(document.body).backgroundColor, stored: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).ui.theme })");
  check('Переключатель в телефонной шапке включает светлую тему', mobileLightTheme.theme === 'light' && mobileLightTheme.bg === 'rgb(242, 236, 223)' && mobileLightTheme.stored === 'light', JSON.stringify(mobileLightTheme));
  await click('#themeToggle');
  await sleep(80);
  await click('.topbar-dice');
  await waitFor("!!document.getElementById('diceModalTitle')", 'mobile dice modal from topbar');
  check('Мобильная кнопка «Кубики» открывает броскомод', await evaluate("document.getElementById('diceModalTitle')?.textContent.trim() === 'Кубики Shadowrun'"));
  await click('.modal-footer [data-action="close-modal"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'mobile dice modal closed');
  const mobileOverflow = await evaluate(`({
    viewport: window.innerWidth,
    docWidth: document.documentElement.scrollWidth,
    contentWidth: document.getElementById('mainContent').scrollWidth,
  })`);
  check('Мобильная вёрстка без горизонтального переполнения', mobileOverflow.docWidth <= mobileOverflow.viewport + 1, JSON.stringify(mobileOverflow));
  const mobileTrackTargets = await evaluate(`(() => {
    const box = document.querySelector('.track-box')?.getBoundingClientRect();
    const track = document.querySelector('.track');
    return { boxWidth: Math.round(box?.width || 0), boxHeight: Math.round(box?.height || 0), columns: getComputedStyle(track).gridTemplateColumns };
  })()`);
  check('Клетки состояния на телефоне увеличены до 44×44 и переносятся по пять в ряд', mobileTrackTargets.boxWidth === 44 && mobileTrackTargets.boxHeight === 44 && mobileTrackTargets.columns.split(' ').length === 5, JSON.stringify(mobileTrackTargets));
  await screenshot('08-mobile-overview.png');
  for (const width of [360, 320]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: true, screenWidth: width, screenHeight: 800 });
    await sleep(220);
    const smallMobile = await evaluate(`(() => {
      const dice = document.querySelector('.topbar-dice');
      const topbarOff = [...document.querySelectorAll('.topbar-actions > *')].filter(element => {
        const rect = element.getBoundingClientRect();
        return getComputedStyle(element).display !== 'none' && (rect.right > window.innerWidth + 0.5 || rect.left < 0);
      }).map(element => element.className || element.id);
      return { overflow: document.documentElement.scrollWidth - window.innerWidth, diceVisible: Boolean(dice && getComputedStyle(dice).display !== 'none' && dice.getBoundingClientRect().width > 0), diceLabel: dice?.getAttribute('aria-label') || '', printDisplay: getComputedStyle(document.querySelector('[data-action="print"]')).display, topbarOff };
    })()`);
    check(`На ${width}px «Кубики» доступны без горизонтального переполнения`, smallMobile.diceVisible && smallMobile.overflow <= 1 && smallMobile.diceLabel === 'Бросить кубики' && smallMobile.topbarOff.length === 0, JSON.stringify(smallMobile));
  }
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true, screenWidth: 390, screenHeight: 844 });
  await sleep(200);
  await evaluate("document.querySelector('#mainNav [data-nav=\"skills\"]').click()");
  await waitFor("document.querySelector('.view-title')?.textContent === 'Навыки'", 'mobile skills');
  const mobileNavFocus = await evaluate(`({ headingFocused: document.activeElement?.classList.contains('view-title') && document.activeElement.textContent.trim() === 'Навыки', current: document.querySelector('#mainNav .nav-item.is-active')?.getAttribute('aria-current') || '' })`);
  check('После перехода по меню фокус у заголовка, активный пункт помечен aria-current', mobileNavFocus.headingFocused && mobileNavFocus.current === 'page', JSON.stringify(mobileNavFocus));
  const mobileSkillTargets = await evaluate(`(() => {
    const summary = document.querySelector('.skills-table summary');
    const summaryRect = summary?.getBoundingClientRect();
    const specCell = [...document.querySelectorAll('.skills-table td')].find(cell => cell.dataset.label === 'Специализация');
    return { summaryHeight: Math.round(summaryRect?.height || 0), labelWidth: Math.round(parseFloat(getComputedStyle(specCell, '::before').width) || 0), cellOverflow: specCell ? specCell.scrollWidth - specCell.clientWidth : -1 };
  })()`);
  check('На телефоне раскрытие описания навыка имеет цель 44px, подпись специализации не обрезается', mobileSkillTargets.summaryHeight >= 44 && mobileSkillTargets.labelWidth >= 108 && mobileSkillTargets.cellOverflow <= 1, JSON.stringify(mobileSkillTargets));
  const mobileSkillsOverflow = await evaluate("document.documentElement.scrollWidth - window.innerWidth");
  check('Таблица навыков на телефоне не ломает страницу', mobileSkillsOverflow <= 1, `переполнение ${mobileSkillsOverflow}px`);
  await screenshot('10-mobile-skills.png');
  await evaluate("document.querySelector('#mainNav [data-nav=\"contacts\"]').click()");
  await waitFor("document.querySelector('.view-title')?.textContent === 'Контакты'", 'mobile contacts');
  await evaluate("document.querySelector('[data-action=\"add-contact\"]').click()");
  await sleep(200);
  const mobileContacts = await evaluate(`({ overflow: document.documentElement.scrollWidth - window.innerWidth, rows: document.querySelectorAll('.contact-row').length })`);
  check('Добавленный контакт не ломает мобильную вёрстку', mobileContacts.rows === 3 && mobileContacts.overflow <= 1, JSON.stringify(mobileContacts));
  await screenshot('21-mobile-contacts.png');
  await evaluate("document.querySelector('#mainNav [data-nav=\"library\"]').click()");
  await waitFor("document.querySelector('.view-title')?.textContent === 'Каталог'", 'mobile library');
  const mobileLibraryOverflow = await evaluate("document.documentElement.scrollWidth - window.innerWidth");
  check('Каталог на телефоне не ломает страницу', mobileLibraryOverflow <= 1, `переполнение ${mobileLibraryOverflow}px`);
  await screenshot('11-mobile-library.png');
  await evaluate("document.querySelector('#mainNav [data-nav=\"gmscreen\"]').click()");
  await waitFor("document.querySelector('.view-title')?.textContent === 'Ширма ведущего'", 'mobile GM screen');
  const mobileGmScreen = await evaluate(`(() => {
    const grid = document.querySelector('.gm-screen-grid');
    const cards = [...document.querySelectorAll('#gmScreenResults .gm-card')];
    const first = cards[0];
    const search = document.getElementById('gmSearch');
    const strip = document.querySelector('.gm-cheat-strip');
    return {
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      gridColumns: (getComputedStyle(grid)?.gridTemplateColumns || '').split(' ').filter(Boolean).length,
      cards: cards.length, width: Math.round(first?.getBoundingClientRect().width || 0), viewport: window.innerWidth,
      cardOpen: Boolean(first?.open), title: first?.querySelector('.gm-card-title')?.textContent.trim() || '',
      searchVisible: Boolean(search) && search.getBoundingClientRect().width > 200,
      stripColumns: (getComputedStyle(strip)?.gridTemplateColumns || '').split(' ').filter(Boolean).length,
      tableScrolls: [...document.querySelectorAll('.gm-table-wrap')].some(wrap => wrap.scrollWidth > wrap.clientWidth + 1),
    };
  })()`);
  check('На телефоне ширма мастера складывается в одну колонку, не ломает страницу и даёт таблицам собственный горизонтальный скролл', mobileGmScreen.overflow <= 1 && mobileGmScreen.gridColumns === 1 && mobileGmScreen.cards === 22 && mobileGmScreen.width > 270 && mobileGmScreen.width < mobileGmScreen.viewport && mobileGmScreen.cardOpen && mobileGmScreen.title === 'Пороги проверок успеха' && mobileGmScreen.searchVisible && mobileGmScreen.stripColumns === 2 && mobileGmScreen.tableScrolls, JSON.stringify(mobileGmScreen));
  await screenshot('93-mobile-gm-screen.png');
  await evaluate("document.querySelector('#mainNav [data-nav=\"actions\"]').click()");
  await waitFor("document.querySelector('.view-title')?.textContent === 'Действия' && !!document.getElementById('actionsSearch')", 'mobile actions reference');
  const mobileActions = await evaluate(`(() => {
    const grid = document.querySelector('.ref-grid-actions');
    const cards = [...document.querySelectorAll('[data-ref-action]')];
    const first = cards[0];
    const search = document.getElementById('actionsSearch');
    const filter = document.querySelector('.ref-filter-tab');
    return {
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      gridColumns: (getComputedStyle(grid)?.gridTemplateColumns || '').split(' ').filter(Boolean).length,
      cards: cards.length, width: Math.round(first?.getBoundingClientRect().width || 0), viewport: window.innerWidth,
      cardOpen: Boolean(first?.open), title: first?.querySelector('.ref-card-title')?.textContent.trim() || '',
      searchVisible: Boolean(search) && search.getBoundingClientRect().width > 200,
      filtersVisible: Boolean(filter) && filter.getBoundingClientRect().height > 20,
    };
  })()`);
  check('На телефоне «Действия» складываются в одну колонку, поиск и фильтры видны, страница не переполняется', mobileActions.overflow <= 1 && mobileActions.gridColumns === 1 && mobileActions.cards > 0 && mobileActions.width > 250 && mobileActions.width < mobileActions.viewport && mobileActions.cardOpen && mobileActions.searchVisible && mobileActions.filtersVisible, JSON.stringify(mobileActions));
  await screenshot('114-mobile-actions.png');
  await evaluate("document.querySelector('#mainNav [data-nav=\"rules\"]').click()");
  await waitFor("document.querySelector('.view-title')?.textContent === 'Правила' && !!document.getElementById('rulesSearch')", 'mobile rules reference');
  const mobileRules = await evaluate(`(() => {
    const grid = document.querySelector('.ref-grid-rules');
    const cards = [...document.querySelectorAll('[data-ref-rule]')];
    const first = cards[0];
    const search = document.getElementById('rulesSearch');
    return {
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      gridColumns: (getComputedStyle(grid)?.gridTemplateColumns || '').split(' ').filter(Boolean).length,
      cards: cards.length, width: Math.round(first?.getBoundingClientRect().width || 0), viewport: window.innerWidth,
      cardOpen: Boolean(first?.open), title: first?.querySelector('.ref-card-title')?.textContent.trim() || '',
      searchVisible: Boolean(search) && search.getBoundingClientRect().width > 200,
    };
  })()`);
  check('На телефоне «Правила» читаются в одну колонку, поиск виден, страница не переполняется', mobileRules.overflow <= 1 && mobileRules.gridColumns === 1 && mobileRules.cards > 0 && mobileRules.width > 250 && mobileRules.width < mobileRules.viewport && mobileRules.cardOpen && mobileRules.searchVisible, JSON.stringify(mobileRules));
  await screenshot('115-mobile-rules.png');
  await evaluate("document.querySelector('#mainNav [data-nav=\"overview\"]').click()");
  await waitFor("!!document.querySelector('.hero h1')", 'mobile overview return');
  await evaluate("document.getElementById('menuToggle').click()");
  await sleep(250);
  const menuState = await evaluate("({ open: document.body.classList.contains('nav-open'), expanded: document.getElementById('menuToggle').getAttribute('aria-expanded') })");
  check('Мобильное меню открывается', menuState.open && menuState.expanded === 'true', JSON.stringify(menuState));
  const menuFocus = await evaluate("Boolean(document.activeElement && document.activeElement.closest('#mainNav'))");
  check('При открытии мобильного меню фокус переходит на его пункт', menuFocus);
  await screenshot('09-mobile-menu.png');
  await evaluate("document.getElementById('sidebarScrim').click()");

  // --- Mobile character-creation flow ---
  await sleep(120);
  await evaluate("document.getElementById('menuToggle').click()");
  await sleep(150);
  await click('.sidebar-actions [data-action="new-character"]');
  await waitFor("!!document.getElementById('newCharTitle')", 'mobile new character dialog');
  await click('[data-action="new-blank"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание по приоритетам'", 'blank sheet opens creation on mobile');
  const blankLanding = await evaluate(`(() => {
    const st = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1'));
    return { activeTab: st?.ui?.activeTab, isDemo: st?.isDemo, title: document.querySelector('.view-title')?.textContent.trim() || '', menuOpen: document.body.classList.contains('nav-open') };
  })()`);
  check('После «Чистый лист» из мобильного меню сразу открывается «Создание», а меню закрывается', blankLanding.activeTab === 'creation' && blankLanding.isDemo === false && blankLanding.title === 'Создание по приоритетам' && blankLanding.menuOpen === false, JSON.stringify(blankLanding));
  const mobilePriorityLayout = await evaluate(`(() => {
    const mobile = document.querySelector('.priority-mobile');
    const matrix = document.querySelector('.priority-scroll');
    const slots = [...document.querySelectorAll('.priority-mobile-slot')].map(slot => slot.textContent.replace(/\\s+/g, ' ').trim());
    const tabs = [...document.querySelectorAll('.priority-mobile-tab')];
    return {
      mobileDisplay: getComputedStyle(mobile).display,
      matrixDisplay: getComputedStyle(matrix).display,
      tabs: tabs.length,
      options: document.querySelectorAll('.priority-mobile-option').length,
      active: tabs.find(tab => tab.classList.contains('is-active'))?.textContent.replace(/\\s+/g, ' ').trim() || '',
      slots,
      boardHead: document.querySelector('.priority-mobile-board-head')?.textContent.replace(/\\s+/g, ' ').trim() || '',
      hint: document.querySelector('.priority-mobile-hint')?.textContent.trim() || '',
      overflow: document.documentElement.scrollWidth - window.innerWidth,
    };
  })()`);
  check('На телефоне вместо горизонтальной матрицы показан пошаговый выбор приоритетов', mobilePriorityLayout.mobileDisplay !== 'none' && mobilePriorityLayout.matrixDisplay === 'none' && mobilePriorityLayout.tabs === 5 && mobilePriorityLayout.options === 5 && mobilePriorityLayout.overflow <= 1, JSON.stringify(mobilePriorityLayout));
  check('Сводка «Ваш выбор» и подсказка видны до назначения приоритетов', mobilePriorityLayout.boardHead.includes('0 из 5') && mobilePriorityLayout.slots.length === 5 && mobilePriorityLayout.slots.every(text => text.includes('свободно')) && mobilePriorityLayout.hint.includes('обменяется'), JSON.stringify({ head: mobilePriorityLayout.boardHead, slots: mobilePriorityLayout.slots }));
  const hasPriorityJump = await evaluate("Boolean(document.querySelector('.creation-type-footer [data-jump=\"priority\"]'))");
  await click('.creation-type-footer [data-jump="priority"]');
  await waitFor("(() => { const panel = document.getElementById('priorityPanel'); if (!panel) return false; const rect = panel.getBoundingClientRect(); return rect.top >= 0 && rect.top < 220 && rect.bottom > 0; })()", 'type footer jumps to priorities');
  check('Кнопка «К приоритетам» под выбором типа ведёт к следующему шагу', hasPriorityJump && await evaluate("(() => { const rect = document.getElementById('priorityPanel').getBoundingClientRect(); return rect.top >= 0 && rect.top < 220; })()"));
  await sleep(160);
  await evaluate("document.querySelectorAll('.toast').forEach(node => node.remove())");
  await screenshot('37-mobile-creation-priority.png');

  await click('.creation-type[data-type="technomancer"]');
  await waitFor("[...document.querySelectorAll('.priority-mobile-tab')].some(tab => tab.textContent.includes('Резонанс'))", 'technomancer magic tab label');
  check('Выбор техноманта переименовывает магический приоритет в «Резонанс»', await evaluate("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.creation.type === 'technomancer' && [...document.querySelectorAll('.priority-mobile-tab')].some(tab => tab.textContent.includes('Резонанс'))"));

  for (const [category, level] of Object.entries({ metatype: 'B', attributes: 'A', magic: 'C', skills: 'D', resources: 'E' })) {
    const activeCategory = await evaluate("document.querySelector('.priority-mobile-tab.is-active')?.dataset.category || ''");
    if (activeCategory !== category) {
      await click(`.priority-mobile-tab[data-category="${category}"]`);
      await waitFor(`document.querySelector('.priority-mobile-tab.is-active')?.dataset.category === '${category}'`, `mobile priority category ${category}`);
    }
    await click(`.priority-mobile-option[data-category="${category}"][data-level="${level}"]`);
    await waitFor(`JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.creation.priorities.${category} === '${level}'`, `mobile priority ${category}=${level}`);
    await sleep(90);
  }
  const mobileFilled = await evaluate(`(() => {
    const p = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.creation.priorities;
    return {
      p,
      unique: new Set(Object.values(p)).size,
      slots: [...document.querySelectorAll('.priority-mobile-slot')].map(slot => slot.textContent.replace(/\\s+/g, ' ').trim()),
      boardHead: document.querySelector('.priority-mobile-board-head')?.textContent.replace(/\\s+/g, ' ').trim() || '',
      nextStep: Boolean(document.querySelector('.priority-next-step [data-nav="character"]')),
    };
  })()`);
  check('Пошаговый мобильный выбор назначает все пять приоритетов без повторов', mobileFilled.unique === 5 && mobileFilled.p.metatype === 'B' && mobileFilled.p.attributes === 'A' && mobileFilled.p.magic === 'C' && mobileFilled.p.skills === 'D' && mobileFilled.p.resources === 'E', JSON.stringify(mobileFilled));
  check('Сводка «Ваш выбор» показывает все занятые буквы и итог 5 из 5', mobileFilled.boardHead.includes('5 из 5') && mobileFilled.slots[0].includes('Атрибуты') && mobileFilled.slots[1].includes('Метатип') && mobileFilled.slots[2].includes('Резонанс') && mobileFilled.slots[3].includes('Умения') && mobileFilled.slots[4].includes('Ресурсы'), JSON.stringify(mobileFilled.slots));
  check('После расстановки всех приоритетов появляется переход к следующему шагу', mobileFilled.nextStep);
  await evaluate("document.querySelector('.priority-mobile')?.scrollIntoView({ block: 'start' })");
  await sleep(160);
  await evaluate("document.querySelectorAll('.toast').forEach(node => node.remove())");
  await screenshot('38-mobile-creation-complete.png');

  await click('.priority-next-step [data-nav="character"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Досье'", 'priority next step opens character');
  await waitFor("(() => { const row = document.querySelector('[data-attr-row=\"body\"]'); if (!row) return false; const rect = row.getBoundingClientRect(); return rect.top >= 0 && rect.top < window.innerHeight; })()", 'priority next step lands on attributes');
  const mobileCharacter = await evaluate(`(() => {
    const card = document.querySelector('#characterCounters [data-budget="attributes"]');
    const row = document.querySelector('[data-attr-row="body"]');
    return { title: document.querySelector('.view-title')?.textContent.trim() || '', limit: card?.dataset.budgetLimit || '', used: card?.dataset.budgetUsed || '', nameInput: Boolean(document.querySelector('[data-bind="name"]')), bodyTop: Math.round(row?.getBoundingClientRect().top || -1) };
  })()`);
  check('Переход «К атрибутам» открывает распределение очков с бюджетом выбранного приоритета и сразу прокручивает к атрибутам', mobileCharacter.title === 'Досье' && mobileCharacter.limit === '24' && mobileCharacter.used === '0' && mobileCharacter.nameInput && mobileCharacter.bodyTop >= 0 && mobileCharacter.bodyTop < 844, JSON.stringify(mobileCharacter));
  await setValue('[data-num-bind="attributes.body"]', '5', 'change');
  await sleep(130);
  const mobileAttributeEdit = await evaluate(`(() => {
    const card = document.querySelector('#characterCounters [data-budget="attributes"]');
    const stored = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    return { used: card?.dataset.budgetUsed || '', body: stored.attributes.body, total: document.querySelector('[data-attr-total="body"]')?.textContent.trim() || '', title: document.querySelector('.view-title')?.textContent.trim() || '' };
  })()`);
  check('Ввод базового атрибута на телефоне обновляет бюджет и итог', mobileAttributeEdit.used === '4' && mobileAttributeEdit.body === 5 && mobileAttributeEdit.total === '5', JSON.stringify(mobileAttributeEdit));
  await evaluate("document.querySelector('#mainNav [data-nav=\"journal\"]').click()");
  await waitFor("document.querySelector('.view-title')?.textContent === 'Журнал Кармы и развития'", 'mobile Journal view');
  const mobileKarmaLedger = await evaluate(`(() => {
    const panel = document.getElementById('karmaLedgerPanel');
    const form = panel?.querySelector('.karma-log-form');
    const grid = panel?.querySelector('.karma-ledger-grid');
    const controls = [...(form?.querySelectorAll('input, select, button') || [])];
    const within = controls.every(control => { const rect = control.getBoundingClientRect(); return rect.left >= 0 && rect.right <= window.innerWidth + 1; });
    return {
      panel: Boolean(panel), overflow: document.documentElement.scrollWidth - window.innerWidth,
      gridColumns: (getComputedStyle(grid).gridTemplateColumns || '').split(' ').filter(Boolean).length,
      formColumns: (getComputedStyle(form).gridTemplateColumns || '').split(' ').filter(Boolean).length,
      controls: controls.length, within, formWidth: Math.round(form?.getBoundingClientRect().width || 0),
      baseField: panel?.querySelector('[data-num-bind="karmaBase"]')?.getBoundingClientRect().width || 0,
    };
  })()`);
  check('На телефоне журнал Кармы складывается в одну колонку, а поля и кнопка не выходят за экран', mobileKarmaLedger.panel && mobileKarmaLedger.overflow <= 1 && mobileKarmaLedger.gridColumns === 1 && mobileKarmaLedger.formColumns === 1 && mobileKarmaLedger.controls === 5 && mobileKarmaLedger.within && mobileKarmaLedger.formWidth > 250 && mobileKarmaLedger.baseField > 200, JSON.stringify(mobileKarmaLedger));
  await evaluate("document.querySelector('#mainNav [data-nav=\"character\"]').click()");
  await waitFor("document.querySelector('.view-title')?.textContent === 'Досье'", 'mobile Dossier view for attributes');
  await evaluate("document.querySelector('[data-attr-row=\"body\"]')?.scrollIntoView({ block: 'center' })");
  await sleep(200);
  await screenshot('39-mobile-creation-attributes.png');

  await evaluate("document.querySelector('#mainNav [data-nav=\"creation\"]').click()");
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание по приоритетам'", 'back to creation for priority swap');
  await click('.priority-mobile-tab[data-category="resources"]');
  await waitFor("document.querySelector('.priority-mobile-tab.is-active')?.dataset.category === 'resources'", 'resources priority tab');
  await click('.priority-mobile-option[data-category="resources"][data-level="A"]');
  await waitFor("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.creation.priorities.resources === 'A'", 'resources priority A');
  const mobileSwap = await evaluate(`(() => {
    const p = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.creation.priorities;
    return { p, slots: [...document.querySelectorAll('.priority-mobile-slot')].map(slot => slot.textContent.replace(/\\s+/g, ' ').trim()) };
  })()`);
  check('В мобильном выборе занятая буква переносится в другую категорию, и сводка обновляется', mobileSwap.p.resources === 'A' && mobileSwap.p.attributes === 'E' && mobileSwap.slots[0].includes('Ресурсы') && mobileSwap.slots[4].includes('Атрибуты'), JSON.stringify(mobileSwap));

  // --- Mobile Sum-to-Ten: repeated letters and shared level in the summary ---
  await evaluate("document.getElementById('menuToggle').click()");
  await sleep(150);
  await click('.sidebar-actions [data-action="new-character"]');
  await waitFor("!!document.getElementById('newCharTitle')", 'mobile new sheet with method choice');
  await click('input[name="newCharacterMethod"][value="sum10"]');
  await click('[data-action="new-blank"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание по приоритетам'", 'mobile Sum-to-Ten creation view');
  const mobileSumStart = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.creation;
    const points = document.getElementById('priorityPoints');
    return { method: c.method, menuOpen: document.body.classList.contains('nav-open'), mobileDisplay: getComputedStyle(document.querySelector('.priority-mobile')).display, matrixDisplay: getComputedStyle(document.querySelector('.priority-scroll')).display, note: document.querySelector('.creation-method-note')?.textContent.replace(/\\s+/g, ' ').trim() || '', hint: document.querySelector('.priority-mobile-hint')?.textContent.trim() || '', spent: points?.dataset.prioritySpent || '', head: document.querySelector('.priority-mobile-board-head')?.textContent.replace(/\\s+/g, ' ').trim() || '' };
  })()`);
  check('На телефоне «Всего Десять» открывается в пошаговом виде с бюджетом 10 очков', mobileSumStart.method === 'sum10' && !mobileSumStart.menuOpen && mobileSumStart.mobileDisplay !== 'none' && mobileSumStart.matrixDisplay === 'none' && mobileSumStart.note.includes('Всего Десять') && mobileSumStart.spent === '0' && mobileSumStart.head.includes('0 / 10 очков') && mobileSumStart.hint.includes('Буквы можно повторять'), JSON.stringify(mobileSumStart));
  await click('.priority-mobile-tab[data-category="attributes"]');
  await waitFor("document.querySelector('.priority-mobile-tab.is-active')?.dataset.category === 'attributes'", 'Sum-to-Ten attributes tab');
  await click('.priority-mobile-option[data-category="attributes"][data-level="A"]');
  await waitFor("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.creation.priorities.attributes === 'A'", 'Sum-to-Ten attributes A');
  await sleep(90);
  await click('.priority-mobile-tab[data-category="skills"]');
  await waitFor("document.querySelector('.priority-mobile-tab.is-active')?.dataset.category === 'skills'", 'Sum-to-Ten skills tab');
  await click('.priority-mobile-option[data-category="skills"][data-level="A"]');
  await waitFor("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.creation.priorities.skills === 'A'", 'Sum-to-Ten skills A');
  await sleep(90);
  const mobileSum = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.creation;
    const points = document.getElementById('priorityPoints');
    return { p: c.priorities, spent: points?.dataset.prioritySpent || '', head: document.querySelector('.priority-mobile-board-head')?.textContent.replace(/\\s+/g, ' ').trim() || '', slotA: document.querySelector('.priority-mobile-slot')?.textContent.replace(/\\s+/g, ' ').trim() || '', hint: document.querySelector('.priority-mobile-hint')?.textContent.trim() || '' };
  })()`);
  check('В мобильном «Всего Десять» две категории могут делить букву A, а сводка показывает обе', mobileSum.p.attributes === 'A' && mobileSum.p.skills === 'A' && mobileSum.spent === '8' && mobileSum.head.includes('8 / 10 очков') && mobileSum.slotA.includes('Атрибуты') && mobileSum.slotA.includes('Умения'), JSON.stringify(mobileSum));
  await evaluate("document.querySelector('.priority-mobile')?.scrollIntoView({ block: 'start' })");
  await sleep(160);
  await evaluate("document.querySelectorAll('.toast').forEach(node => node.remove())");
  await screenshot('42-mobile-sum-to-ten.png');

  // --- Mobile Point Buy ---
  await evaluate("document.getElementById('menuToggle').click()");
  await sleep(150);
  await click('.sidebar-actions [data-action="new-character"]');
  await waitFor("!!document.getElementById('newCharTitle')", 'mobile Point Buy new-sheet modal');
  await click('input[name="newCharacterMethod"][value="pointbuy"]');
  await click('[data-action="new-blank"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание: Покупка за Очки'", 'mobile Point Buy creation view');
  const mobilePointBuy = await evaluate(`(() => {
    const budget = document.getElementById('pointBuyBudget');
    const lines = [...document.querySelectorAll('.point-buy-line')];
    const firstLine = lines[0];
    const first = firstLine?.getBoundingClientRect();
    const last = lines[lines.length - 1]?.getBoundingClientRect();
    return { method: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.creation.method, budget: budget?.dataset.pointbuyBudget || '', spent: budget?.dataset.pointbuySpent || '', lines: lines.length, overflow: document.documentElement.scrollWidth - window.innerWidth, columns: getComputedStyle(document.querySelector('.point-buy-lines')).gridTemplateColumns, lineWidth: Math.round(first?.width || 0), viewport: window.innerWidth, lastBottom: Math.round(last?.bottom || 0), hasKarmaMentions: (document.getElementById('mainContent').innerText.match(/Карма|Кармы|Карму/g) || []).length };
  })()`);
  check('На телефоне «Покупка за Очки» показывает бюджет 800 и одну колонку реестра без переполнения', mobilePointBuy.method === 'pointbuy' && mobilePointBuy.budget === '800' && mobilePointBuy.spent === '0' && mobilePointBuy.lines === 13 && mobilePointBuy.overflow <= 1 && mobilePointBuy.columns.split(' ').length === 1 && mobilePointBuy.lineWidth > 250 && mobilePointBuy.lineWidth <= mobilePointBuy.viewport, JSON.stringify(mobilePointBuy));
  await screenshot('47-mobile-pointbuy.png');

  // --- Mobile Life Modules: long grouped catalog, pool allocator and no horizontal scroll ---
  await evaluate("document.getElementById('menuToggle').click()");
  await sleep(150);
  await click('.sidebar-actions [data-action="new-character"]');
  await waitFor("!!document.getElementById('newCharTitle')", 'mobile Life Modules new-sheet modal');
  await click('input[name="newCharacterMethod"][value="life"]');
  await click('[data-action="new-blank"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание: Модули Жизни'", 'mobile Life Modules creation');
  await click('.life-option[data-life-option="edu-community-college-metahumanities"]');
  await sleep(180);
  const mobileLife = await evaluate(`(() => {
    const budget = document.getElementById('lifeBudget');
    const pool = document.querySelector('.life-pool-grid');
    const grid = document.querySelector('#lifeStage-nationality .life-country-grid');
    const poolRect = pool?.getBoundingClientRect();
    const bodyRect = document.querySelector('#lifeStage-education')?.getBoundingClientRect();
    return { method: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.creation.method, budget: budget?.dataset.lifeBudget || '', spent: budget?.dataset.lifeSpent || '', overflow: document.documentElement.scrollWidth - innerWidth, poolInputs: document.querySelectorAll('.life-pool-grid input').length, poolColumns: pool ? getComputedStyle(pool).gridTemplateColumns.split(' ').length : 0, poolWidth: Math.round(poolRect?.width || 0), bodyWidth: Math.round(bodyRect?.width || 0), sectionOverflow: (bodyRect?.right || 0) - innerWidth, countryColumns: grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 0, variantGroups: document.querySelectorAll('#lifeStage-education .life-variant-group').length };
  })()`);
  check('На телефоне «Модули Жизни» не дают горизонтального переполнения, а пул знаний складывается в одну колонку', mobileLife.method === 'life' && mobileLife.budget === '750' && mobileLife.spent === '55' && mobileLife.overflow <= 1 && mobileLife.poolInputs === 3 && mobileLife.poolColumns === 1 && mobileLife.poolWidth <= mobileLife.bodyWidth + 1 && mobileLife.sectionOverflow <= 0 && mobileLife.countryColumns === 1 && mobileLife.variantGroups === 5, JSON.stringify(mobileLife));
  await evaluate("document.querySelector('#lifeStage-education .life-current')?.scrollIntoView({ block: 'start' })");
  await sleep(150);
  await screenshot('78-mobile-life-education-pool.png');

  // --- Mobile example-sheet guide ---
  await evaluate("document.getElementById('menuToggle').click()");
  await sleep(150);
  await click('.sidebar-actions [data-action="new-character"]');
  await waitFor("!!document.getElementById('newCharTitle')", 'mobile example new-sheet modal');
  await click('input[name="newCharacterMethod"][value="life"]');
  await click('[data-action="new-example"]');
  await waitFor("JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).exampleId === 'life' && !!document.querySelector('[data-example-guide=\"life\"]')", 'mobile life example guide');
  await sleep(160);
  await evaluate("document.querySelectorAll('.toast').forEach(node => node.remove())");
  const mobileExample = await evaluate(`(() => {
    const guide = document.querySelector('[data-example-guide="life"]');
    const list = guide?.querySelector('.example-guide-list');
    const rect = guide?.getBoundingClientRect();
    const mainRect = document.querySelector('#mainContent')?.getBoundingClientRect();
    return { exampleId: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).exampleId, overflow: document.documentElement.scrollWidth - innerWidth, guideOverflow: guide ? guide.scrollWidth - guide.clientWidth : null, columns: list ? getComputedStyle(list).gridTemplateColumns.split(' ').length : 0, width: Math.round(rect?.width || 0), mainWidth: Math.round(mainRect?.width || 0), top: Math.round(rect?.top || 0), mainTop: Math.round(document.getElementById('mainContent')?.scrollTop || 0), pageTop: Math.round(document.scrollingElement?.scrollTop || 0), points: guide?.querySelectorAll('.example-guide-list > li').length || 0, buttons: guide?.querySelectorAll('.example-guide-actions .btn').length || 0 };
  })()`);
  check('На телефоне разбор примера складывается в одну колонку, открывается сверху и не даёт горизонтального переполнения', mobileExample.exampleId === 'life' && mobileExample.overflow <= 1 && mobileExample.guideOverflow <= 1 && mobileExample.columns === 1 && mobileExample.width <= mobileExample.mainWidth + 1 && mobileExample.points === 5 && mobileExample.buttons === 2 && mobileExample.top >= 0 && mobileExample.top < 500 && mobileExample.mainTop === 0 && mobileExample.pageTop === 0, JSON.stringify(mobileExample));
  await screenshot('85-mobile-example-guide.png');

  // Restore desktop for future runs.
  await send('Emulation.clearDeviceMetricsOverride');
  await reloadToDemo();

  // --- Automatic bonus engine: broad target coverage and choice-based powers ---
  await evaluate(`(() => {
    const st = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1'));
    const ch = st.character;
    const addAug = (name, rating = 1) => {
      const item = SR_DATA.augments.find(aug => aug.name === name) || SR_DATA.augments.find(aug => aug.name.startsWith(name + ' ('));
      if (!item) throw new Error('augment not found: ' + name);
      ch.augments.push({ uid: 'fx-' + item.id, catalogId: item.id, name: item.name, kind: item.kind, group: item.group || '', book: item.book, source: item.source, page: item.page, essenceKnown: true, costKnown: true, unitEssence: 0.1, unitCost: 0, grade: 'standard', qty: 1, rating: item.isRated ? rating : null, ratingMax: item.ratingMax || 6, note: '', wireless: true, summary: item.summary || '' });
    };
    const addPower = (prefix, rating = 1) => {
      const item = SR_DATA.powers.find(power => power.name.startsWith(prefix));
      if (!item) throw new Error('power not found: ' + prefix);
      ch.powers.push({ uid: 'fx-' + item.id, catalogId: item.id, name: item.name, kind: 'power', powerCost: item.powerCost, perLevel: item.perLevel, costLabel: item.costLabel, ratingMax: item.ratingMax, book: item.book, source: item.source, page: item.page, rating, note: '', summary: item.summary || '', target: '' });
    };
    addAug('Кожное покрытие', 3);
    addAug('Мышечный тоник', 2);
    addAug('Уплотнение костей', 2);
    addAug('Мнемонический усилитель', 1);
    addAug('Индивидуальные феромоны', 2);
    addAug('Ускоренные рефлексы');
    addPower('Мистическая Броня', 2);
    addPower('Усиленная Проницательность', 2);
    addPower('Усиленный Физический Атрибут', 1);
    addPower('Усиленная Эффективность', 2);
    addPower('Повышенный Потенциал', 1);
    addPower('Сопротивление Боли', 1);
    ch.conditions.physical = 3;
    ch.conditions.stun = 0;
    ch.conditions.overflow = 0;
    localStorage.setItem('shadowrun5-shadow-sheet-v1', JSON.stringify(st));
  })()`);
  await send('Page.reload');
  await waitFor("document.readyState === 'complete' && !!document.querySelector('.hero h1')", 'overview with bonus fixture');
  await sleep(140);
  await click('#mainNav [data-nav="magic"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Магия'", 'magic bonus targets');
  const choiceControls = await evaluate(`(() => {
    const rows = [...document.querySelectorAll('#mainContent .line-item')];
    const info = prefix => {
      const row = rows.find(item => item.querySelector('.line-item-title')?.textContent.trim().startsWith(prefix));
      const select = row?.querySelector('select[data-key="target"]');
      return { exists: Boolean(select), value: select?.value || '', options: select ? [...select.options].map(option => option.textContent.trim()) : [] };
    };
    return { attr: info('Усиленный Физический Атрибут'), skill: info('Усиленная Эффективность'), limit: info('Повышенный Потенциал') };
  })()`);
  check('У сил адепта с выбором цели есть селекторы атрибута, умения и предела, а до выбора бонус не применяется', choiceControls.attr.exists && choiceControls.skill.exists && choiceControls.limit.exists && choiceControls.attr.value === '' && choiceControls.skill.value === '' && choiceControls.limit.value === '' && choiceControls.attr.options.includes('Ловкость') && choiceControls.skill.options.includes('Скрытность') && choiceControls.limit.options.includes('Социальный') && choiceControls.limit.options.includes('Физический'), JSON.stringify(choiceControls));
  const chooseBonusTarget = async (prefix, optionText) => {
    const result = await evaluate(`(() => {
      const row = [...document.querySelectorAll('#mainContent .line-item')].find(item => item.querySelector('.line-item-title')?.textContent.trim().startsWith(${JSON.stringify(prefix)}));
      const select = row?.querySelector('select[data-key="target"]');
      if (!select) return '';
      const option = [...select.options].find(item => item.textContent.trim() === ${JSON.stringify(optionText)});
      if (!option) return '';
      select.value = option.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      return option.value;
    })()`);
    await sleep(100);
    return result;
  };
  const selectedAttrTarget = await chooseBonusTarget('Усиленный Физический Атрибут', 'Сила');
  const selectedSkillTarget = await chooseBonusTarget('Усиленная Эффективность', 'Скрытность');
  const selectedLimitTarget = await chooseBonusTarget('Повышенный Потенциал', 'Социальный');
  await click('#mainNav [data-nav="overview"]');
  await waitFor("!!document.querySelector('.hero h1')", 'overview after bonus targets');
  const fixtureBonuses = await evaluate(`(() => {
    const rows = [...document.querySelectorAll('#overviewBonuses .bonus-row')];
    const attrPool = name => document.querySelector('.overview-attribute-item[data-roll-label="' + name + '"]')?.dataset.rollPool || '';
    const skill = name => [...document.querySelectorAll('.overview-skill-row')].find(row => row.querySelector('.overview-skill-name strong')?.textContent.trim() === name);
    const row = name => [...document.querySelectorAll('.derived-row')].find(item => item.querySelector('span')?.textContent.trim() === name)?.querySelector('strong')?.textContent.replace(/\\s+/g, ' ').trim() || '';
    const tile = label => [...document.querySelectorAll('.stat-tile')].find(item => item.querySelector('.stat-label')?.textContent.trim() === label);
    const tileValue = label => tile(label)?.querySelector('.stat-value')?.textContent.replace(/\\s+/g, ' ').trim() || '';
    const tileNote = label => tile(label)?.querySelector('.stat-note')?.textContent.replace(/\\s+/g, ' ').trim() || '';
    const readSkill = name => { const node = skill(name); return { pool: node?.dataset.rollPool || '', detail: node?.dataset.rollDetail || '', note: node?.dataset.rollNote || '' }; };
    return {
      stored: JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character.powers.filter(power => power.target).map(power => power.target).sort(),
      count: rows.length,
      rows: rows.map(node => ({ kind: node.dataset.bonusKind || '', target: node.dataset.bonusTarget || '', value: node.dataset.bonusValue || '', effect: node.querySelector('.bonus-effect')?.textContent.replace(/\\s+/g, ' ').trim() || '', source: node.querySelector('.bonus-source-name')?.textContent.trim() || '', detail: node.querySelector('.bonus-source small')?.textContent.replace(/\\s+/g, ' ').trim() || '' })),
      agility: attrPool('Ловкость'), strength: attrPool('Сила'), reaction: attrPool('Реакция'),
      dodge: tileValue('Уклонение'), soak: tileValue('Сопротивление урону'), initiative: tileValue('Инициатива'), soakNote: tileNote('Сопротивление урону'),
      limits: Object.fromEntries([...document.querySelectorAll('.limit-card')].map(card => [card.querySelector('.limit-label')?.textContent.trim() || '', card.querySelector('.limit-value')?.textContent.trim() || ''])),
      memory: row('Память'), memoryDetail: [...document.querySelectorAll('.derived-row-roll')].find(item => item.querySelector('span')?.textContent.trim() === 'Память')?.dataset.rollDetail || '',
      foot: document.querySelector('.condition-foot')?.textContent.replace(/\\s+/g, ' ').trim() || '',
      perception: readSkill('Проницательность'), assensing: readSkill('Чувствование'), stealth: readSkill('Скрытность'),
    };
  })()`);
  const bonusRow = (target, source) => fixtureBonuses.rows.find(row => row.target === target && row.source === source);
  check('Автобонусы покрывают атрибуты, броню, сопротивление урону, инициативные кубики, пределы, память, навыки и штраф от ран', fixtureBonuses.count === 19 && fixtureBonuses.agility === '7' && fixtureBonuses.strength === '4' && fixtureBonuses.reaction === '5' && fixtureBonuses.dodge === '11' && fixtureBonuses.soak === '22' && fixtureBonuses.initiative === '9 + 2к6' && fixtureBonuses.limits['Ментальный'] === '6' && fixtureBonuses.limits['Социальный'] === '9' && parseInt(fixtureBonuses.memory, 10) === 8 && fixtureBonuses.perception.pool === '11' && fixtureBonuses.assensing.pool === '10' && fixtureBonuses.stealth.pool === '15' && bonusRow('armor', 'Кожное покрытие')?.value === '3' && bonusRow('armor', 'Мистическая Броня')?.value === '2' && bonusRow('soak', 'Уплотнение костей')?.value === '2' && bonusRow('initiativeDice', 'Ускоренные рефлексы')?.value === '1' && bonusRow('mentalLimit', 'Мнемонический усилитель')?.value === '1' && bonusRow('memory', 'Мнемонический усилитель')?.value === '1' && bonusRow('socialLimit', 'Индивидуальные феромоны')?.value === '2' && bonusRow('socialLimit', 'Повышенный Потенциал')?.value === '1' && bonusRow('attr:strength', 'Усиленный Физический Атрибут')?.value === '1' && bonusRow('skillRating:Скрытность', 'Усиленная Эффективность')?.value === '2' && bonusRow('skill:Проницательность', 'Усиленная Проницательность')?.value === '2' && bonusRow('woundOffset', 'Сопротивление Боли')?.value === '1' && fixtureBonuses.soakNote.includes('Уплотнение костей +2к6') && fixtureBonuses.initiative.includes('2к6') && fixtureBonuses.foot.includes('Итоговый штраф от ран: 0') && fixtureBonuses.stealth.detail.includes('рейтинг 8') && fixtureBonuses.stealth.note.includes('Рейтинг усилен: Усиленная Эффективность +2.') && fixtureBonuses.memoryDetail.includes('Мнемонический усилитель +1к6'), JSON.stringify(fixtureBonuses));
  check('Выбор целей для сил адепта сохраняется и подставляет нужные цели бонусов', selectedAttrTarget === 'attr:strength' && selectedSkillTarget === 'skillRating:Скрытность' && selectedLimitTarget === 'socialLimit' && fixtureBonuses.stored.join(',') === ['attr:strength', 'socialLimit', 'skillRating:Скрытность'].sort().join(','), JSON.stringify({ selectedAttrTarget, selectedSkillTarget, selectedLimitTarget, stored: fixtureBonuses.stored }));
  await evaluate("if (!document.getElementById('overviewBonuses')?.open) document.querySelector('#overviewBonuses > summary')?.click()");
  await sleep(160);
  await evaluate("document.getElementById('overviewBonuses')?.scrollIntoView({ block: 'start' })");
  await sleep(160);
  await screenshot('100-overview-bonuses-full.png');

  await evaluate(`(() => {
    const st = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1'));
    st.character.attrBonus.reaction = 1;
    localStorage.setItem('shadowrun5-shadow-sheet-v1', JSON.stringify(st));
  })()`);
  await send('Page.reload');
  await waitFor("document.readyState === 'complete' && !!document.querySelector('.hero h1')", 'overview with manual overlap');
  const manualOverlap = await evaluate(`(() => {
    const rows = [...document.querySelectorAll('#overviewBonuses .bonus-row')].filter(row => row.dataset.bonusKind === 'manual');
    const warning = document.querySelector('#overviewBonuses .bonus-warning')?.textContent.replace(/\\s+/g, ' ').trim() || '';
    return {
      warning, manualCount: rows.length,
      manual: rows.map(row => ({ target: row.dataset.bonusTarget || '', effect: row.querySelector('.bonus-effect')?.textContent.replace(/\\s+/g, ' ').trim() || '', source: row.querySelector('.bonus-source-name')?.textContent.trim() || '', detail: row.querySelector('.bonus-source small')?.textContent.trim() || '' })),
      reactionPool: document.querySelector('.overview-attribute-item[data-roll-label="Реакция"]')?.dataset.rollPool || '',
    };
  })()`);
  check('Ручная поправка показана отдельным источником, складывается с авто, а совпадение целей вызывает предупреждение о двойном счёте', manualOverlap.warning.includes('Автобонусы уже учтены') && manualOverlap.warning.includes('Реакция: вручную +1') && manualOverlap.manualCount === 1 && manualOverlap.manual[0].target === 'attr:reaction' && manualOverlap.manual[0].effect === 'Реакция +1' && manualOverlap.manual[0].source === 'Вручную' && manualOverlap.manual[0].detail.includes('Колонка «Бонус»') && manualOverlap.reactionPool === '6', JSON.stringify(manualOverlap));

  // --- Mnemonic enhancer auto limit and live manual Mental Limit correction ---
  await reloadToDemo();
  const mnemonicBaseline = await evaluate(`(() => {
    const card = [...document.querySelectorAll('.limit-card')].find(node => node.querySelector('.limit-label')?.textContent.trim() === 'Ментальный');
    return { value: card?.querySelector('.limit-value')?.textContent.trim() || '', source: card?.querySelector('.limit-source')?.textContent.trim() || '' };
  })()`);
  await click('#mainNav [data-nav="augments"]');
  await sleep(180);
  await click('#mainContent .view-head [data-action="open-picker"]');
  await waitFor("!!document.getElementById('pickerSearch')", 'mnemonic picker');
  await setValue('#pickerSearch', 'мнемонический');
  await waitFor("!!document.querySelector('#pickerResults .picker-row')", 'mnemonic result');
  await click('#pickerResults .picker-row');
  await waitFor("!!document.getElementById('addAugmentRating')", 'mnemonic rating dialog');
  await setValue('#addAugmentRating', '1', 'change');
  await click('[data-action="confirm-add-augment"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'mnemonic added');
  await sleep(180);
  const mnemonicCard = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const item = c.augments.find(augment => augment.name.includes('Мнемонический усилитель'));
    const card = [...document.querySelectorAll('#mainContent .item-card')].find(node => node.querySelector('.item-title')?.textContent.includes('Мнемонический'));
    return { rating: item?.rating, kind: item?.kind, bonusChips: card?.querySelector('.auto-bonus-chips')?.textContent.replace(/\\s+/g, ' ').trim() || card?.textContent.replace(/\\s+/g, ' ').match(/Ментальный предел[^.]{0,70}/)?.[0] || '', cardText: card?.textContent.replace(/\\s+/g, ' ').trim().slice(0, 500) || '' };
  })()`);
  await click('#mainNav [data-nav="overview"]');
  await sleep(220);
  const mnemonicAuto = await evaluate(`(() => {
    const card = [...document.querySelectorAll('.limit-card')].find(node => node.querySelector('.limit-label')?.textContent.trim() === 'Ментальный');
    const rows = [...document.querySelectorAll('#overviewBonuses .bonus-row')].map(row => row.textContent.replace(/\\s+/g, ' ').trim()).filter(text => text.includes('Мнемонический'));
    return { baseline: ${JSON.stringify(mnemonicBaseline)}, value: card?.querySelector('.limit-value')?.textContent.trim() || '', source: card?.querySelector('.limit-source')?.textContent.trim() || '', rows };
  })()`);
  check('Мнемонический усилитель рейтинга 1 автоматически поднимает ментальный предел с 5 до 6, даёт +1к6 к Памяти и показывает источник в карточке предела', mnemonicCard.rating === 1 && mnemonicCard.kind === 'bioware' && mnemonicAuto.baseline.value === '5' && mnemonicAuto.value === '6' && mnemonicAuto.source === 'база 5 · импланты +1' && mnemonicAuto.rows.length === 2 && mnemonicAuto.rows.some(text => text.includes('Ментальный предел +1')) && mnemonicAuto.rows.some(text => text.includes('Память +1к6')), JSON.stringify({ mnemonicCard, mnemonicAuto }));
  await click('#mainNav [data-nav="character"]');
  await sleep(180);
  const mentalBeforeTyping = await text('[data-derived="limits"]');
  await evaluate(`(() => {
    const input = document.querySelector('[data-num-bind="adjustments.mentalLimit"]');
    input.focus();
    input.value = '1';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`);
  await sleep(140);
  const mentalWhileTyping = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    return { stored: c.adjustments.mentalLimit, summary: document.querySelector('[data-derived="limits"]')?.textContent.trim() || '', value: document.querySelector('[data-num-bind="adjustments.mentalLimit"]')?.value || '' };
  })()`);
  await evaluate(`(() => {
    const input = document.querySelector('[data-num-bind="adjustments.mentalLimit"]');
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`);
  await sleep(140);
  const mentalAfterBlur = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    return { stored: c.adjustments.mentalLimit, summary: document.querySelector('[data-derived="limits"]')?.textContent.trim() || '' };
  })()`);
  check('Ручная поправка +1 к ментальному пределу применяется сразу при вводе цифры (без потери фокуса), не удваивается после blur и даёт 7 / 5 / 6', mentalBeforeTyping === '6 / 5 / 6' && mentalWhileTyping.stored === 1 && mentalWhileTyping.summary === '7 / 5 / 6' && mentalWhileTyping.value === '1' && mentalAfterBlur.stored === 1 && mentalAfterBlur.summary === '7 / 5 / 6', JSON.stringify({ mentalBeforeTyping, mentalWhileTyping, mentalAfterBlur }));
  await click('#mainNav [data-nav="overview"]');
  await sleep(180);
  const mentalOverview = await evaluate(`(() => {
    const card = [...document.querySelectorAll('.limit-card')].find(node => node.querySelector('.limit-label')?.textContent.trim() === 'Ментальный');
    return { value: card?.querySelector('.limit-value')?.textContent.trim() || '', source: card?.querySelector('.limit-source')?.textContent.trim() || '', bonusRows: [...document.querySelectorAll('#overviewBonuses .bonus-row')].map(row => row.textContent.replace(/\\s+/g, ' ').trim()).filter(text => text.includes('Поправка к ментальному пределу')).length };
  })()`);
  check('На обзоре ментальный предел 7 разложен на базу 5, имплант +1 и ручную поправку +1 — видно обе составляющие', mentalOverview.value === '7' && mentalOverview.source === 'база 5 · импланты +1 · вручную +1' && mentalOverview.bonusRows === 1, JSON.stringify(mentalOverview));

  // --- Original English names beside Russian attribute and skill labels ---
  await reloadToDemo();
  const bilingualOverview = await evaluate(`(() => {
    const labels = [...document.querySelectorAll('.overview-attribute-item .overview-attribute-name')];
    const agility = labels.find(node => node.textContent.trim() === 'Ловкость');
    const after = agility ? getComputedStyle(agility, '::after') : null;
    return { count: labels.length, agilityOriginal: agility?.dataset.original || '', pseudo: after?.content || '', pseudoSize: parseFloat(after?.fontSize || '0'), labelSize: parseFloat(agility ? getComputedStyle(agility).fontSize : '0'), allHaveOriginal: labels.length === 8 && labels.every(node => Boolean(node.dataset.original)), originals: labels.map(node => node.dataset.original || '') };
  })()`);
  check('На обзоре у всех восьми характеристик рядом с русским названием показано оригинальное английское в скобках — блеклым и меньшим шрифтом', bilingualOverview.allHaveOriginal && bilingualOverview.agilityOriginal === 'Agility' && bilingualOverview.pseudo.includes('(Agility)') && bilingualOverview.pseudoSize > 0 && bilingualOverview.pseudoSize < bilingualOverview.labelSize && bilingualOverview.originals.includes('Body') && bilingualOverview.originals.includes('Logic'), JSON.stringify(bilingualOverview));
  await click('#mainNav [data-nav="skills"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Навыки'", 'skills for original names');
  const bilingualSkills = await evaluate(`(() => {
    const rows = [...document.querySelectorAll('#skillsBody tbody tr.skill-row')];
    const stealth = rows.find(row => row.querySelector('.skill-name strong')?.textContent.trim() === 'Скрытность');
    return { rows: rows.length, allHaveOriginal: rows.length > 0 && rows.every(row => Boolean(row.querySelector('.skill-name strong')?.dataset.original)), stealthOriginal: stealth?.querySelector('.skill-name strong')?.dataset.original || '', stealthPseudo: stealth ? getComputedStyle(stealth.querySelector('.skill-name strong'), '::after').content : '', magicOriginal: rows.find(row => row.querySelector('.skill-name strong')?.textContent.trim() === 'Чародейство')?.querySelector('.skill-name strong')?.dataset.original || '' };
  })()`);
  check('В таблице навыков у каждой строки есть английский оригинал: Скрытность (Sneaking), Чародейство (Spellcasting)', bilingualSkills.allHaveOriginal && bilingualSkills.stealthOriginal === 'Sneaking' && bilingualSkills.stealthPseudo.includes('Sneaking') && bilingualSkills.magicOriginal === 'Spellcasting', JSON.stringify({ rows: bilingualSkills.rows, allHaveOriginal: bilingualSkills.allHaveOriginal, stealthOriginal: bilingualSkills.stealthOriginal, magicOriginal: bilingualSkills.magicOriginal }));

  // --- Cyberware capacity add-ons: cybereyes catalog picker and vehicle custom modifications ---
  await click('#mainNav [data-nav="augments"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Импланты и препараты'", 'augments for capacity add-ons');
  await click('#mainContent .view-head [data-action="open-picker"]');
  await waitFor("!!document.getElementById('pickerSearch')", 'cybereyes picker');
  await setValue('#pickerSearch', 'базовая система киберглаз');
  await waitFor("!!document.querySelector('#pickerResults .picker-row')", 'cybereyes picker result');
  await click('#pickerResults .picker-row');
  await waitFor("!!document.getElementById('addAugmentRating')", 'cybereyes rating dialog');
  await setValue('#addAugmentRating', '1', 'change');
  await click('[data-action="confirm-add-augment"]');
  await waitFor("document.getElementById('modalRoot').childElementCount === 0", 'cybereyes added');
  await sleep(220);
  const cybereyesInitial = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const host = c.augments.find(item => item.catalogId === 'cf-aug-032');
    const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.includes('Базовая система киберглаз'));
    const panel = card?.querySelector('.capacity-addons');
    const select = panel?.querySelector('[data-cyber-addon-select]');
    return { hostRating: host?.rating, capacity: panel?.querySelector('.inventory-capacity-pill')?.textContent.replace(/\\s+/g, ' ').trim() || '', optionCount: select?.options.length || 0, hasTwilight: [...(select?.options || [])].some(option => option.value.startsWith('cf-aug-045:')), hasThermal: [...(select?.options || [])].some(option => option.value.startsWith('cf-aug-046:')), hasVisionEnhancement: [...(select?.options || [])].some(option => option.value.startsWith('cf-aug-047:2')), hasHearingEnhancement: [...(select?.options || [])].some(option => option.value.startsWith('cf-aug-059:')), disabledOversize: [...(select?.options || [])].some(option => option.disabled && option.value.startsWith('cf-aug-039:')), customForm: Boolean(panel?.querySelector('[data-addon-name]')), panelText: panel?.textContent.replace(/\\s+/g, ' ').slice(0, 260) || '' };
  })()`);
  check('У киберглаз рейтинга 1 в карточке появляются 4 ёмкости, выбор совместимых усилений зрения из каталога и ручной доп; слуховые усилители и слишком большие допы недоступны', cybereyesInitial.hostRating === 1 && cybereyesInitial.capacity === 'Занято 0 из 4 · свободно 4' && cybereyesInitial.optionCount > 10 && cybereyesInitial.hasTwilight && cybereyesInitial.hasThermal && cybereyesInitial.hasVisionEnhancement && !cybereyesInitial.hasHearingEnhancement && cybereyesInitial.disabledOversize && cybereyesInitial.customForm && cybereyesInitial.panelText.includes('Допы импланта'), JSON.stringify(cybereyesInitial));
  const twilightValue = await evaluate(`(() => { const s = document.querySelector('[data-cyber-addon-select]'); return [...(s?.options || [])].find(option => option.value.startsWith('cf-aug-045:'))?.value || ''; })()`);
  await setValue('[data-cyber-addon-select]', twilightValue, 'change');
  const cyberAddClicked = await evaluate(`(() => { const b = [...document.querySelectorAll('[data-action="add-cyber-addon"]')].find(node => node.getBoundingClientRect().height > 0); b?.click(); return Boolean(b); })()`);
  await sleep(220);
  const cybereyesAfter = await evaluate(`(() => {
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const host = c.augments.find(item => item.catalogId === 'cf-aug-032');
    const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.includes('Базовая система киберглаз'));
    const chips = card?.querySelector('.stat-chips')?.textContent.replace(/\\s+/g, ' ').trim() || '';
    return { added: ${JSON.stringify(cyberAddClicked)}, addons: host?.addons || [], chips, panelText: card?.querySelector('.capacity-addons')?.textContent.replace(/\\s+/g, ' ').slice(0, 300) || '', costTotal: c.karmaBalance };
  })()`);
  check('«Сумеречное зрение» устанавливается в киберглаза из каталога: занимает 2 из 4 ёмкости, прибавляет 1 500 ¥ и отражается в цене импланта', cybereyesAfter.added && cybereyesAfter.addons.length === 1 && cybereyesAfter.addons[0].catalogId === 'cf-aug-045' && cybereyesAfter.addons[0].capacity === 2 && cybereyesAfter.addons[0].cost === 1500 && cybereyesAfter.chips.includes('5 500 ¥') && cybereyesAfter.panelText.includes('Занято 2 из 4'), JSON.stringify(cybereyesAfter));
  const removedCyber = await evaluate(`(() => { const row = [...document.querySelectorAll('#mainContent .capacity-addons .inventory-accessories-list li')].find(node => node.textContent.includes('Сумеречное зрение')); row?.querySelector('[data-action="remove-capacity-addon"]')?.click(); return Boolean(row); })()`);
  await sleep(180);
  const cyberAfterRemove = await evaluate(`(() => { const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character; const host = c.augments.find(item => item.catalogId === 'cf-aug-032'); return { addons: host?.addons?.length, chips: [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent.includes('Базовая система киберглаз'))?.querySelector('.stat-chips')?.textContent.replace(/\\s+/g, ' ').trim() || '' }; })()`);
  check('Установленный доп к импланту можно снять; цена и занятая ёмкость возвращаются к исходным', removedCyber && cyberAfterRemove.addons === 0 && cyberAfterRemove.chips.includes('4 000 ¥') && cyberAfterRemove.chips.includes('Ёмкость4'), JSON.stringify(cyberAfterRemove));

  await evaluate(`(() => {
    const saved = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1'));
    const v = SR_DATA.vehicles.find(item => item.id === 'r5-vehicle-001');
    saved.character.vehicles.push({ ...v, uid: 'veh-capacity-test', catalogId: v.id, costKnown: true, qty: 1, note: '', wireless: true });
    saved.ui.activeTab = 'vehicles';
    localStorage.setItem('shadowrun5-shadow-sheet-v1', JSON.stringify(saved));
    return true;
  })()`);
  await send('Page.reload');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Транспорт и дроны'", 'vehicles for capacity add-ons');
  await sleep(200);
  const vehicleBefore = await evaluate(`(() => { const box = [...document.querySelectorAll('#mainContent .summary-box')].find(item => item.querySelector('.micro')?.textContent.trim() === 'Стоимость'); const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent === 'Cocotaxi HT'); return { total: Number.parseInt((box?.querySelector('strong')?.textContent || '').replace(/\\D/g, ''), 10), capacity: card?.querySelector('.inventory-capacity-pill')?.textContent.replace(/\\s+/g, ' ').trim() || '', form: Boolean(card?.querySelector('[data-addon-name]')), title: card?.querySelector('.item-title')?.textContent || '' }; })()`);
  const vehicleAdd = await evaluate(`(() => { const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent === 'Cocotaxi HT'); const p = card?.querySelector('.capacity-addons'); const name = p?.querySelector('[data-addon-name]'); const cap = p?.querySelector('[data-addon-capacity]'); const cost = p?.querySelector('[data-addon-cost]'); if (!name || !cap || !cost) return false; name.value = 'Аэродинамический обвес'; cap.value = '2'; cost.value = '1200'; p.querySelector('[data-action="add-custom-capacity-addon"]')?.click(); return true; })()`);
  await sleep(180);
  const vehicleAfter = await evaluate(`(() => { const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character; const v = c.vehicles.find(item => item.uid === 'veh-capacity-test'); const box = [...document.querySelectorAll('#mainContent .summary-box')].find(item => item.querySelector('.micro')?.textContent.trim() === 'Стоимость'); const card = [...document.querySelectorAll('#mainContent .item-card')].find(item => item.querySelector('.item-title')?.textContent === 'Cocotaxi HT'); return { addons: v?.addons || [], total: Number.parseInt((box?.querySelector('strong')?.textContent || '').replace(/\\D/g, ''), 10), capacity: card?.querySelector('.inventory-capacity-pill')?.textContent.replace(/\\s+/g, ' ').trim() || '', panelText: card?.querySelector('.capacity-addons')?.textContent.replace(/\\s+/g, ' ').slice(0, 340) || '' }; })()`);
  check('В карточке машины считаются слоты модификаций от Тела (Body×6) и можно прямо на месте добавить свой доп с ёмкостью и ценой: 2 из 30 слотов и +1 200 ¥', vehicleBefore.title === 'Cocotaxi HT' && vehicleBefore.capacity === 'Занято 0 из 30 · свободно 30' && vehicleBefore.form && vehicleAdd && vehicleAfter.addons.length === 1 && vehicleAfter.addons[0].name === 'Аэродинамический обвес' && vehicleAfter.addons[0].capacity === 2 && vehicleAfter.addons[0].cost === 1200 && vehicleAfter.total - vehicleBefore.total === 1200 && vehicleAfter.capacity === 'Занято 2 из 30 · свободно 28', JSON.stringify({ before: vehicleBefore, added: vehicleAdd, after: vehicleAfter }));
  const vehicleRemove = await evaluate(`(() => { const row = [...document.querySelectorAll('#mainContent .capacity-addons .inventory-accessories-list li')].find(node => node.textContent.includes('Аэродинамический обвес')); row?.querySelector('[data-action="remove-capacity-addon"]')?.click(); return Boolean(row); })()`);
  await sleep(180);
  const vehicleRemoved = await evaluate(`(() => { const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character; const v = c.vehicles.find(item => item.uid === 'veh-capacity-test'); const box = [...document.querySelectorAll('#mainContent .summary-box')].find(item => item.querySelector('.micro')?.textContent.trim() === 'Стоимость'); return { addons: v?.addons?.length, total: Number.parseInt((box?.querySelector('strong')?.textContent || '').replace(/\\D/g, ''), 10) }; })()`);
  check('Модификацию транспорта можно снять, и её стоимость исчезает из бюджета', vehicleRemove && vehicleRemoved.addons === 0 && vehicleRemoved.total === vehicleBefore.total, JSON.stringify(vehicleRemoved));

  // --- Creation finish: transfer starting resources, switch to game mode and undo ---
  await reloadToDemo();
  await click('.sidebar-actions [data-action="new-character"]');
  await waitFor("!!document.getElementById('newCharTitle')", 'new-sheet modal for finish flow');
  await click('[data-action="new-example"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание по приоритетам'", 'priority example for finish flow');
  const finishBefore = await evaluate(`(() => {
    const panel = document.getElementById('creationFinishPanel');
    const boxes = [...document.querySelectorAll('#creationFinishPanel .summary-box')].map(box => ({ label: box.querySelector('.micro')?.textContent.trim() || '', value: box.querySelector('strong')?.textContent.replace(/\\s+/g, ' ').trim() || '' }));
    const c = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')).character;
    const button = panel?.querySelector('[data-action="finish-creation"]');
    return { panel: Boolean(panel), heading: panel?.querySelector('h2')?.textContent.replace(/\\s+/g, ' ').trim() || '', boxes, buttonDisabled: button?.disabled ?? null, completed: c.creation.completed, karmaBase: c.karmaBase, nuyenBalance: c.nuyenBalance, playMode: document.body.classList.contains('is-play-mode'), blockers: panel?.querySelector('.creation-finish-blockers')?.textContent.trim() || '', hasHud: Boolean(document.getElementById('gameHud')) };
  })()`);
  const finishKarmaBox = finishBefore.boxes.find(box => box.label === 'Карма на старте игры');
  const finishNuyenBox = finishBefore.boxes.find(box => box.label === 'Нюйены на старте');
  const finishExpectedKarma = Number((finishKarmaBox?.value || '').replace(/[^0-9]/g, ''));
  const finishExpectedNuyen = Number((finishNuyenBox?.value || '').replace(/[^0-9]/g, ''));
  check('На вкладке «Создание» есть готовая к финишу панель «Завершить создание» со стартовыми Кармой и нюйенами; до финиша HUD скрыт', finishBefore.panel && finishBefore.heading.includes('Завершить создание') && finishBefore.buttonDisabled === false && finishBefore.completed === false && finishBefore.playMode === false && finishBefore.hasHud === false && finishBefore.blockers === '' && finishBefore.boxes.length === 3 && finishKarmaBox?.value.endsWith('Кармы') && finishNuyenBox?.value.includes('¥') && Number.isFinite(finishExpectedKarma) && Number.isFinite(finishExpectedNuyen), JSON.stringify(finishBefore));
  await evaluate("document.querySelectorAll('.toast').forEach(node => node.remove())");
  await click('[data-action="finish-creation"]');
  await waitFor("!!document.getElementById('finishCreationTitle')", 'finish creation confirmation');
  const finishModal = await evaluate(`(() => { const modal = document.getElementById('modalRoot'); return { title: modal?.querySelector('h2')?.textContent.trim() || '', text: modal?.textContent.replace(/\\s+/g, ' ').trim() || '', buttons: [...modal.querySelectorAll('.modal-footer button')].map(node => node.textContent.replace(/\\s+/g, ' ').trim()) }; })()`);
  check('Перед завершением показывается подтверждение с итогом и предупреждением о сохранении журнала и пересчёте стартового запаса', finishModal.title === 'Завершить создание?' && finishModal.text.includes('Старт игры') && finishModal.text.includes('Карма на старте') && finishModal.text.includes('Ручные записи журнала Кармы сохранятся') && finishModal.buttons.includes('Завершить создание') && finishModal.buttons.includes('Отмена'), JSON.stringify(finishModal));
  await click('[data-action="confirm-finish-creation"]');
  await waitFor("!!document.querySelector('.hero h1') && document.body.classList.contains('is-play-mode')", 'finish creation applied');
  const finishAfter = await evaluate(`(() => {
    const st = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1'));
    return { name: st.character.name, completed: st.character.creation.completed, activeTab: st.ui.activeTab, karmaBase: st.character.karmaBase, karmaLog: st.character.karmaLog.length, nuyenBalance: st.character.nuyenBalance, playMode: document.body.classList.contains('is-play-mode'), hasHud: Boolean(document.getElementById('gameHud')), toast: [...document.querySelectorAll('.toast.has-action')].map(node => node.textContent.replace(/\\s+/g, ' ').trim()).join(' | ') };
  })()`);
  check('Завершение создания переносит расчётные Карму и нюйены, очищает журнал развития, включает HUD и показывает «Отменить»', finishAfter.completed === true && finishAfter.activeTab === 'overview' && finishAfter.karmaBase === finishExpectedKarma && finishAfter.nuyenBalance === finishExpectedNuyen && finishAfter.karmaLog === 0 && finishAfter.playMode && finishAfter.hasHud && finishAfter.toast.includes('Создание завершено') && finishAfter.toast.includes('Отменить'), JSON.stringify({ expected: { karma: finishExpectedKarma, nuyen: finishExpectedNuyen }, finishAfter }));
  await click('#mainNav [data-nav="character"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Досье'", 'character in game mode after finish');
  const playModeView = await evaluate(`(() => ({ counters: getComputedStyle(document.querySelector('.character-counters-panel')).display, advancementInDossier: Boolean(document.getElementById('karmaAdvancementPanel')), hud: Boolean(document.getElementById('gameHud')), bodyPlay: document.body.classList.contains('is-play-mode') }))()`);
  check('В игровом режиме строительные счётчики в «Досье» скрыты, а развитие вынесено из досье в отдельный «Журнал»', playModeView.counters === 'none' && !playModeView.advancementInDossier && playModeView.hud && playModeView.bodyPlay, JSON.stringify(playModeView));
  await click('#mainNav [data-nav="journal"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Журнал Кармы и развития'", 'Journal in game mode after finish');
  const journalModeView = await evaluate(`(() => ({ advancement: getComputedStyle(document.getElementById('karmaAdvancementPanel')).display, ledger: Boolean(document.getElementById('karmaLedgerPanel')), hud: Boolean(document.getElementById('gameHud')), bodyPlay: document.body.classList.contains('is-play-mode') }))()`);
  check('В игровом режиме блок развития за Карму доступен в «Журнале»', journalModeView.advancement !== 'none' && journalModeView.ledger && journalModeView.hud && journalModeView.bodyPlay, JSON.stringify(journalModeView));
  await click('.toast.has-action [data-action="undo-last"]');
  await waitFor("document.querySelector('.view-title')?.textContent === 'Создание по приоритетам'", 'finish creation undone');
  const finishUndone = await evaluate(`(() => { const st = JSON.parse(localStorage.getItem('shadowrun5-shadow-sheet-v1')); return { completed: st.character.creation.completed, activeTab: st.ui.activeTab, karmaBase: st.character.karmaBase, nuyenBalance: st.character.nuyenBalance, playMode: document.body.classList.contains('is-play-mode'), hasHud: Boolean(document.getElementById('gameHud')) }; })()`);
  check('Отмена завершения возвращает режим создания, прежние значения Кармы/нюйенов и убирает HUD', finishUndone.completed === false && finishUndone.activeTab === 'creation' && finishUndone.karmaBase === finishBefore.karmaBase && finishUndone.nuyenBalance === finishBefore.nuyenBalance && finishUndone.playMode === false && finishUndone.hasHud === false, JSON.stringify({ before: finishBefore, afterUndo: finishUndone }));
  await reloadToDemo();

  // --- GitHub Releases updater: startup/manual check, banner, checksum handoff, staged install and Android link ---
  const updateMockHash = 'a'.repeat(64);
  const updateMockExeUrl = 'https://github.com/Baraikan/shadowrun5-character-sheet/releases/download/v1.99/ShadowrunSheet5.exe';
  const updateMockApkUrl = 'https://github.com/Baraikan/shadowrun5-character-sheet/releases/download/v1.99/ShadowrunSheet5.apk';
  const updateMockSumsUrl = 'https://github.com/Baraikan/shadowrun5-character-sheet/releases/download/v1.99/SHA256SUMS.txt';
  const updateMockRelease = {
    tag_name: 'v1.99',
    name: 'Обновление 1.99',
    body: '## Что нового\n- Проверка обновлений из GitHub.\n- Безопасная загрузка EXE.',
    html_url: 'https://github.com/Baraikan/shadowrun5-character-sheet/releases/tag/v1.99',
    published_at: '2026-12-26T18:00:00Z',
    assets: [
      { name: 'Шадоуран Жить пожить.exe', browser_download_url: updateMockExeUrl, size: 2200000 },
      { name: 'Шадоуран Жить пожить.apk', browser_download_url: updateMockApkUrl, size: 400000 },
      { name: 'SHA256SUMS.txt', browser_download_url: updateMockSumsUrl, size: 180 },
    ],
  };
  const updateMockSums = `${updateMockHash}  Шадоуран Жить пожить.exe\n${'b'.repeat(64)}  Шадоуран Жить пожить.apk\n`;
  await evaluate(`(() => {
    window.__updaterOriginalFetch = window.fetch.bind(window);
    window.__updaterMockRelease = ${JSON.stringify(updateMockRelease)};
    window.__updaterMockSums = ${JSON.stringify(updateMockSums)};
    window.__updaterTest = { calls: [] };
    window.fetch = function(url, options) {
      const target = String(url);
      const method = options && options.method ? options.method : 'GET';
      const headers = options && options.headers ? options.headers : {};
      window.__updaterTest.calls.push({ url: target, method, headers });
      if (target === 'https://api.github.com/repos/Baraikan/shadowrun5-character-sheet/releases/latest') {
        return Promise.resolve(new Response(JSON.stringify(window.__updaterMockRelease), { status: 200, headers: { 'Content-Type': 'application/json' } }));
      }
      if (target.endsWith('/SHA256SUMS.txt')) return Promise.resolve(new Response(window.__updaterMockSums, { status: 200 }));
      if (target === '/__update/download') return Promise.resolve(new Response(JSON.stringify({ ok: true, version: '1.99' }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
      if (target === '/__update/install') return Promise.resolve(new Response(JSON.stringify({ ok: true, restarting: true }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
      return window.__updaterOriginalFetch(url, options);
    };
    window.__SR5_FORCE_DESKTOP_EXPORT__ = true;
    return true;
  })()`);
  const updaterCurrent = await evaluate(`(async () => {
    window.__updaterMockRelease.tag_name = 'v1.35';
    const state = await window.SR5Updater.check({ manual: true });
    return { status: state.status, version: state.version, currentVersion: window.SR5Updater.version, banner: Boolean(document.getElementById('updateBanner')), sidebar: document.getElementById('updateCheckText')?.textContent || '', lastToast: document.querySelector('.toast:last-child')?.textContent || '' };
  })()`);
  check('Проверка обновлений считает текущую 1.35 актуальной, не показывает баннер и сообщает об этом только при ручной проверке', updaterCurrent.status === 'idle' && updaterCurrent.version === '1.35' && updaterCurrent.currentVersion === '1.35' && !updaterCurrent.banner && updaterCurrent.sidebar === 'Проверить обновления' && updaterCurrent.lastToast.includes('актуальная версия 1.35'), JSON.stringify(updaterCurrent));
  const updaterAvailable = await evaluate(`(async () => {
    window.__updaterMockRelease.tag_name = 'v1.99';
    const state = await window.SR5Updater.check({ manual: true });
    const banner = document.getElementById('updateBanner');
    return { status: state.status, releaseVersion: state.version, currentVersion: window.SR5Updater.version, title: banner?.querySelector('.update-banner-copy strong')?.textContent || '', summary: banner?.querySelector('.update-banner-copy p')?.textContent || '', actions: [...(banner?.querySelectorAll('.update-banner-actions button') || [])].map(button => button.textContent.trim()), sidebar: document.getElementById('updateCheckText')?.textContent || '', assets: state.release?.assets?.length || 0, bannerAtTop: Boolean(banner?.parentElement?.classList.contains('view')) };
  })()`);
  check('Ручная проверка GitHub Releases показывает баннер о версии 1.99 с описанием и кнопками «Скачать и обновить»/«Позже»', updaterAvailable.status === 'available' && updaterAvailable.releaseVersion === '1.99' && updaterAvailable.currentVersion === '1.35' && updaterAvailable.title === 'Доступна версия 1.99' && updaterAvailable.summary === 'Что нового Проверка обновлений из GitHub. Безопасная загрузка EXE.' && JSON.stringify(updaterAvailable.actions) === JSON.stringify(['Скачать и обновить', 'Позже']) && updaterAvailable.sidebar === 'Доступно обновление 1.99' && updaterAvailable.assets === 3 && updaterAvailable.bannerAtTop, JSON.stringify(updaterAvailable));
  await evaluate("document.getElementById('mainContent').scrollTop = 0; document.getElementById('updateBanner')?.scrollIntoView({ block: 'start' })");
  await sleep(160);
  await screenshot('103-github-update-banner.png');
  await click('[data-action="update-download"]');
  await waitFor("window.SR5Updater.state.status === 'ready'", 'GitHub update staged');
  const updaterReady = await evaluate(`(() => {
    const banner = document.getElementById('updateBanner');
    const calls = window.__updaterTest.calls;
    const download = calls.find(call => call.url === '/__update/download');
    const checksum = calls.find(call => call.url.endsWith('/SHA256SUMS.txt'));
    return { status: window.SR5Updater.state.status, actions: [...(banner?.querySelectorAll('.update-banner-actions button') || [])].map(button => button.textContent.trim()), summary: banner?.querySelector('.update-banner-copy p')?.textContent || '', sidebar: document.getElementById('updateCheckText')?.textContent || '', downloadMethod: download?.method || '', sentUrl: download?.headers?.['X-SR5-Update-Url'] || '', expectedEncodedUrl: encodeURIComponent(${JSON.stringify(updateMockExeUrl)}), sentSha: download?.headers?.['X-SR5-Update-Sha256'] || '', sentVersion: download?.headers?.['X-SR5-Update-Version'] || '', checksumFetched: Boolean(checksum), error: window.SR5Updater.state.error };
  })()`);
  check('«Скачать и обновить» получает SHA-256 из релиза, передаёт лаунчеру защищённую ссылку, хэш и версию и переходит к «Установить и перезапустить»', updaterReady.status === 'ready' && updaterReady.actions.includes('Установить и перезапустить') && updaterReady.actions.includes('Позже') && updaterReady.summary === 'Обновление скачано и проверено. Можно установить и перезапустить приложение.' && updaterReady.sidebar === 'Обновление 1.99 готово' && updaterReady.downloadMethod === 'POST' && updaterReady.sentUrl === updaterReady.expectedEncodedUrl && updaterReady.sentSha === updateMockHash && updaterReady.sentVersion === '1.99' && updaterReady.checksumFetched && !updaterReady.error, JSON.stringify(updaterReady));
  await click('[data-action="update-install"]');
  await waitFor("window.SR5Updater.state.status === 'installing'", 'GitHub update install requested');
  const updaterInstalling = await evaluate(`(() => { const banner = document.getElementById('updateBanner'); return { status: window.SR5Updater.state.status, actionsText: banner?.querySelector('.update-banner-actions')?.textContent.trim() || '', busy: banner?.classList.contains('is-busy') || false, summary: banner?.querySelector('.update-banner-copy p')?.textContent || '', installCalls: window.__updaterTest.calls.filter(call => call.url === '/__update/install' && call.method === 'POST').length, sidebarDisabled: document.getElementById('updateCheckButton')?.disabled || false }; })()`);
  check('«Установить и перезапустить» вызывает нативный установщик лаунчера и показывает состояние перезапуска', updaterInstalling.status === 'installing' && updaterInstalling.busy && updaterInstalling.summary === 'Перезапускаем приложение…' && updaterInstalling.actionsText.includes('Перезапуск…') && updaterInstalling.installCalls === 1 && updaterInstalling.sidebarDisabled, JSON.stringify(updaterInstalling));
  const updaterAndroid = await evaluate(`(async () => {
    window.SR5Updater.state.status = 'available';
    delete window.__SR5_FORCE_DESKTOP_EXPORT__;
    window.SR5Android = { lastUrl: '', openExternal(url) { this.lastUrl = url; } };
    await window.SR5Updater.check({ manual: true });
    const button = document.querySelector('#updateBanner [data-action="update-download"]');
    const label = button?.textContent.trim() || '';
    button?.click();
    return { label, opened: window.SR5Android.lastUrl, expected: ${JSON.stringify(updateMockApkUrl)}, status: window.SR5Updater.state.status };
  })()`);
  check('В Android-оболочке баннер предлагает «Скачать APK» и открывает файл релиза через системный браузер', updaterAndroid.label === 'Скачать APK' && updaterAndroid.opened === updaterAndroid.expected && updaterAndroid.status === 'available', JSON.stringify(updaterAndroid));
  await evaluate("window.fetch = window.__updaterOriginalFetch; delete window.SR5Android; delete window.__SR5_FORCE_DESKTOP_EXPORT__;");

  console.log('\nRuntime exceptions:', runtimeErrors.length);
  for (const error of runtimeErrors) console.log('  EXC', error);
  console.log('Console errors/warnings:', consoleMessages.filter(item => item.type !== 'log').length);
  for (const message of consoleMessages.filter(item => item.type !== 'log')) console.log('  CONSOLE', message.type, message.text);
  check('Нет JavaScript-исключений в ходе сценария', runtimeErrors.length === 0, runtimeErrors.join(' | '));
  const errorMessages = consoleMessages.filter(item => item.type === 'error' || item.type === 'warning');
  check('Нет ошибок в консоли браузера', errorMessages.length === 0, errorMessages.map(item => item.text).join(' | '));
}

let exitCode = 0;
try {
  await waitForDebugEndpoint();
  const targets = await (await fetch(`${DEBUG_URL}/json/list`)).json();
  const target = targets.find(item => item.type === 'page');
  if (!target) throw new Error('No page target in Chrome');
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.id) {
      const item = pending.get(message.id);
      if (!item) return;
      pending.delete(message.id);
      if (message.error) item.reject(new Error(`${item.method}: ${message.error.message}`));
      else item.resolve(message.result);
      return;
    }
    if (message.method === 'Runtime.exceptionThrown') {
      runtimeErrors.push(message.params.exceptionDetails?.exception?.description || message.params.exceptionDetails?.text || 'exception');
    }
    if (message.method === 'Runtime.consoleAPICalled') {
      consoleMessages.push({
        type: message.params.type,
        text: message.params.args.map(item => item.value ?? item.description ?? '').join(' '),
      });
    }
    if (message.method === 'Log.entryAdded' && message.params.entry.level !== 'info' && message.params.entry.level !== 'verbose') {
      consoleMessages.push({ type: message.params.entry.level, text: message.params.entry.text });
    }
  });
  await testFlow();
} catch (error) {
  console.error('BROWSER TEST CRASHED:', error.stack || error);
  failed += 1;
  try {
    if (socket?.readyState === 1) {
      const shot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
      fs.writeFileSync(path.join(TOOL_SHOTS, 'crash.png'), Buffer.from(shot.data, 'base64'));
    }
  } catch {}
} finally {
  try { socket?.close(); } catch {}
  try { chrome.kill(); } catch {}
  if (process.platform === 'win32') {
    try { spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' }); } catch {}
  }
  fs.writeFileSync(path.join(__dirname, 'browser_test_report.json'), JSON.stringify({ checks, failed, runtimeErrors, consoleMessages }, null, 2));
  console.log(`\n${checks.filter(item => item.ok).length}/${checks.length} checks passed; failed=${failed}`);
  if (failed) exitCode = 1;
  process.exit(exitCode);
}
