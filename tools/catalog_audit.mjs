// Release-time catalog audit: lists catalog entries whose price or Essence
// still have to be entered manually, and checks the critical fixes from the
// Ronin bug report. Run: node tools/catalog_audit.mjs [--check]

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'catalog.json'), 'utf8'));
const augments = catalog.augments || [];
const gear = catalog.gearMisc || [];

const tiersHave = (entry, key) => Array.isArray(entry.ratingTiers) && entry.ratingTiers.length > 0
  && entry.ratingTiers.every(tier => tier[key] !== null && tier[key] !== undefined);
const hasCost = entry => entry.cost !== null && entry.cost !== undefined
  || Number(entry.costPerLevel) > 0 || Number(entry.costPerRating) > 0 || tiersHave(entry, 'cost');
const hasEssence = entry => entry.essence !== null && entry.essence !== undefined
  || Number(entry.essencePerLevel) > 0 || tiersHave(entry, 'essence');
const hasFormula = value => {
  const text = String(value || '').trim();
  return Boolean(text) && text !== '—' && text !== '-' && /\d/.test(text);
};
const brief = entry => ({
  id: entry.id, name: entry.name, kind: entry.kind, group: entry.group || '',
  cost: entry.cost, costLabel: entry.costLabel || '',
  essence: entry.essence, essenceLabel: entry.essenceLabel || '',
  avail: entry.avail || '', source: entry.source || '', page: entry.page ?? null,
});

const costMissing = augments.filter(entry => !hasCost(entry));
// Препараты не тратят Сущность: «—» в этой колонке — норма, а не пробел.
const essenceNotApplicable = augments.filter(entry => entry.kind === 'drug');
const essenceMissing = augments.filter(entry => entry.kind !== 'drug' && !hasEssence(entry));
const costUnknown = costMissing.filter(entry => !hasFormula(entry.costLabel));
const essenceUnknown = essenceMissing.filter(entry => !hasFormula(entry.essenceLabel));

const ids = new Map();
for (const section of ['weapons', 'armor', 'augments', 'vehicles', 'qualities', 'gearMisc', 'cyberdecks', 'spells', 'powers', 'skills', 'skillGroups', 'armorMods', 'weaponMods', 'lifestyles', 'lifestyleUpgrades']) {
  for (const entry of catalog[section] || []) {
    if (!entry.id) continue;
    if (ids.has(entry.id)) ids.set(entry.id, [...ids.get(entry.id), section]);
    else ids.set(entry.id, [section]);
  }
}
const duplicateIds = [...ids.entries()].filter(([, sections]) => sections.length > 1);
const brokenNames = [
  ['augments', /^ность|^сти выше|^Каждое очко/i],
].flatMap(([section, pattern]) => (catalog[section] || [])
  .filter(entry => pattern.test(String(entry.name || '')))
  .map(entry => ({ section, id: entry.id, name: entry.name })));

const datajack = augments.find(entry => entry.id === 'cf-aug-005');
const fakeSin = gear.find(entry => entry.name === 'Фальшивый ГРЕХ');
const critical = {
  datajack: Boolean(datajack && Number(datajack.cost) === 1000 && Number(datajack.essence) === 0.1),
  fakeSin: Boolean(fakeSin && fakeSin.isRated && Number(fakeSin.ratingMax) === 6 && Number(fakeSin.costPerRating) === 2500),
  brokenNames: brokenNames.length === 0,
  duplicateIds: duplicateIds.length === 0,
};

const report = {
  generatedAt: new Date().toISOString(),
  counts: {
    augments: augments.length,
    costMissing: costMissing.length,
    costUnknown: costUnknown.length,
    essenceMissing: essenceMissing.length,
    essenceUnknown: essenceUnknown.length,
    essenceNotApplicable: essenceNotApplicable.length,
    brokenNames: brokenNames.length,
    duplicateIds: duplicateIds.length,
  },
  critical,
  costUnknown: costUnknown.map(brief),
  costFormula: costMissing.filter(entry => !costUnknown.includes(entry)).map(brief),
  essenceUnknown: essenceUnknown.map(brief),
  essenceFormula: essenceMissing.filter(entry => !essenceUnknown.includes(entry)).map(brief),
  brokenNames,
  duplicateIds: duplicateIds.map(([id, sections]) => ({ id, sections })),
};

const reportPath = path.join(ROOT, 'tools', 'catalog_audit_report.json');
fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

console.log('Каталог: аудит ресурсов');
console.log(`  Аугментаций: ${augments.length}`);
console.log(`  Цена не задана: ${costMissing.length} (только формула в подписи: ${costMissing.length - costUnknown.length}, неизвестно: ${costUnknown.length})`);
console.log(`  Сущность не задана (кроме препаратов): ${essenceMissing.length} (только формула в подписи: ${essenceMissing.length - essenceUnknown.length}, неизвестно: ${essenceUnknown.length}); препаратов без Сущности: ${essenceNotApplicable.length}`);
console.log(`  Битые имена: ${brokenNames.length}; дубли id: ${duplicateIds.length}`);
console.log(`  Датаджек 1 000 ¥ / 0,1: ${critical.datajack ? 'ок' : 'НЕТ'}`);
console.log(`  Фальшивый ГРЕХ 1–6: ${critical.fakeSin ? 'ок' : 'НЕТ'}`);
console.log(`  Отчёт: ${reportPath}`);

if (process.argv.includes('--check') && Object.values(critical).some(ok => !ok)) {
  process.exitCode = 1;
}
