/*
 * Пассивные численные бонусы аугментаций и сил адепта.
 *
 * Правило сопоставляется по источнику (augment/power), типу/группе записи
 * (необязательно) и базовому названию без уточнения рейтинга в скобках.
 * perRating умножается на рейтинг записи (для сил — на уровень), flat
 * добавляется один раз. Формулы сверены с ОКП SR5 (стр. 501–510, 339–342)
 * и Chrome Flesh (стр. 90, 93, 120–126, 154–156, 171).
 *
 * Сюда попадают только последствия, которые уже представлены в листе:
 * атрибуты, инициатива, броня/сопротивление урону, защита, пределы, память,
 * штраф от ран и конкретные пулы навыков. Ситуативные и требующие выбора
 * эффекты (например, «Активация» или «Критический удар») не складываются
 * в постоянные показатели.
 */
(function () {
  window.SR5_AUTO_BONUS_RULES = [
    // ---------- Импланты: атрибуты и инициатива ----------
    { id: 'reaction-enhancers', source: 'augment', itemKinds: ['cyberware'], names: ['Усилители реакции'], effects: [{ target: 'attr:reaction', perRating: 1 }] },
    { id: 'wired-reflexes', source: 'augment', itemKinds: ['cyberware'], names: ['Вшитые рефлексы'], effects: [{ target: 'attr:reaction', perRating: 1 }, { target: 'initiativeDice', perRating: 1 }] },
    { id: 'synaptic-booster', source: 'augment', itemKinds: ['bioware'], names: ['Синаптический усилитель'], effects: [{ target: 'attr:reaction', perRating: 1 }, { target: 'initiativeDice', perRating: 1 }] },
    { id: 'boosted-reflexes', source: 'augment', itemKinds: ['bioware'], names: ['Ускоренные рефлексы'], effects: [{ target: 'initiativeDice', flat: 1 }] },
    { id: 'cerebellum-booster', source: 'augment', itemKinds: ['bioware'], names: ['Усилитель мозжечка'], effects: [{ target: 'attr:intuition', perRating: 1 }] },
    { id: 'muscle-augmentation', source: 'augment', itemKinds: ['bioware'], names: ['Мускульная аугментация'], effects: [{ target: 'attr:strength', perRating: 1 }] },
    { id: 'muscle-toner', source: 'augment', itemKinds: ['bioware'], names: ['Мышечный тоник'], effects: [{ target: 'attr:agility', perRating: 1 }] },
    { id: 'muscle-replacement', source: 'augment', itemKinds: ['cyberware'], names: ['Замена мышц'], effects: [{ target: 'attr:strength', perRating: 1 }, { target: 'attr:agility', perRating: 1 }] },
    { id: 'cerebral-booster', source: 'augment', itemKinds: ['bioware'], names: ['Церебральный усилитель'], effects: [{ target: 'attr:logic', perRating: 1 }] },

    // ---------- Импланты: защита и производные ----------
    { id: 'dermal-plating', source: 'augment', itemKinds: ['cyberware'], names: ['Кожное покрытие'], effects: [{ target: 'armor', perRating: 1 }] },
    { id: 'orthoskin', source: 'augment', itemKinds: ['bioware'], names: ['Ортокожа'], effects: [{ target: 'armor', perRating: 1 }] },
    { id: 'bone-density', source: 'augment', itemKinds: ['bioware'], names: ['Уплотнение костей'], effects: [{ target: 'soak', perRating: 1 }] },
    { id: 'damage-compensator', source: 'augment', itemKinds: ['bioware'], names: ['Компенсатор повреждений'], effects: [{ target: 'woundOffset', perRating: 1 }] },
    { id: 'bone-lacing-plastic', source: 'augment', itemKinds: ['cyberware'], groups: ['Бодивэр'], names: ['Пластик'], sourceLabel: 'Укрепление костей (пластик)', effects: [{ target: 'armor', flat: 1 }, { target: 'soak', flat: 1 }] },
    { id: 'bone-lacing-aluminum', source: 'augment', itemKinds: ['cyberware'], groups: ['Бодивэр'], names: ['Алюминий'], sourceLabel: 'Укрепление костей (алюминий)', effects: [{ target: 'armor', flat: 2 }, { target: 'soak', flat: 2 }] },
    { id: 'bone-lacing-titanium', source: 'augment', itemKinds: ['cyberware'], groups: ['Бодивэр'], names: ['Титан'], sourceLabel: 'Укрепление костей (титан)', effects: [{ target: 'armor', flat: 3 }, { target: 'soak', flat: 3 }] },
    { id: 'tailored-pheromones', source: 'augment', itemKinds: ['bioware'], names: ['Индивидуальные феромоны'], effects: [{ target: 'socialLimit', perRating: 1 }] },
    { id: 'mnemonic-enhancer', source: 'augment', itemKinds: ['bioware'], names: ['Мнемонический усилитель'], effects: [{ target: 'mentalLimit', perRating: 1 }, { target: 'memory', perRating: 1 }] },
    { id: 'symbiotes', source: 'augment', itemKinds: ['bioware'], names: ['Симбиоты'], effects: [{ target: 'skill:Первая Помощь', perRating: 1 }] },
    { id: 'synthacardium', source: 'augment', itemKinds: ['bioware'], names: ['Синтекардиум'], effects: [{ target: 'skillGroup:Атлетика', perRating: 1 }] },
    { id: 'synch', source: 'augment', itemKinds: ['geneware'], names: ['Синхронизиция', 'Синхронизация'], effects: [{ target: 'skill:Проницательность', flat: 1 }] },

    // ---------- Силы адепта ----------
    { id: 'combat-sense', source: 'power', names: ['Боевое Чутьё'], effects: [{ target: 'dodge', perRating: 1 }] },
    { id: 'rapid-healing', source: 'power', names: ['Быстрое Заживление'], effects: [{ target: 'skill:Первая Помощь', perRating: 1 }] },
    { id: 'voice-control', source: 'power', names: ['Контроль Голоса'], effects: [{ target: 'socialLimit', perRating: 1 }] },
    { id: 'mystic-armor', source: 'power', names: ['Мистическая Броня'], effects: [{ target: 'armor', perRating: 1 }] },
    { id: 'pain-resistance', source: 'power', names: ['Сопротивление Боли'], effects: [{ target: 'woundOffset', perRating: 1 }] },
    { id: 'enhanced-perception', source: 'power', names: ['Усиленная Проницательность'], effects: [{ target: 'skill:Проницательность', perRating: 1 }, { target: 'skill:Чувствование', perRating: 1 }] },
    { id: 'improved-reflexes', source: 'power', names: ['Улучшенные Рефлексы'], effects: [{ target: 'attr:reaction', perRating: 1 }, { target: 'initiativeDice', perRating: 1 }] },
    { id: 'improved-physical-attribute', source: 'power', names: ['Усиленный Физический Атрибут'], choice: 'physicalAttr', effects: [{ target: '{target}', perRating: 1 }] },
    { id: 'improved-ability', source: 'power', names: ['Усиленная Эффективность'], choice: 'skill', effects: [{ target: '{target}', perRating: 1 }] },
    { id: 'improved-potential', source: 'power', names: ['Повышенный Потенциал'], choice: 'limit', effects: [{ target: '{target}', perRating: 1 }] },
  ];
})();
