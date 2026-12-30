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
    // Synch/Синхронизиция: +1 к Проницательности начинает работать только
    // после первого действия в бою/сцене. По умолчанию выключен — тумблер
    // «После первого действия» в карточке включает бонус.
    { id: 'synch', source: 'augment', itemKinds: ['geneware'], names: ['Синхронизиция', 'Синхронизация'], condition: 'scene', conditionLabel: 'После первого действия в бою/сцене', effects: [{ target: 'skill:Проницательность', flat: 1 }] },

    // ---------- Условные бонусы и выбор цели ----------
    // Смартлинк: +2 кубика атаки (и +2 Точности, уже указанной в скобках
    // в характеристике оружия) для смартгана при беспроводном соединении.
    { id: 'smartlink', source: 'augment', names: ['Смартлинк'], condition: 'wireless', conditionLabel: 'Беспроводной смартлинк', effects: [{ target: 'smartlinkDice', flat: 2 }] },
    // Тетрахромность: +3 к визуальной Проницательности при обычном свете.
    { id: 'tetrachromacy', source: 'augment', itemKinds: ['geneware'], names: ['Тетрахромность'], condition: 'scene', conditionLabel: 'Обычный свет', effects: [{ target: 'skill:Проницательность', flat: 3 }] },
    // Регистратор рефлексов настраивается на конкретный навык. Цель
    // выбирается в карточке импланта; до выбора бонус не применяется.
    { id: 'reflex-recorder', source: 'augment', itemKinds: ['bioware'], names: ['Регистратор рефлексов'], choice: 'skillDice', effects: [{ target: '{target}', flat: 1 }] },

    // ---------- Качества ----------
    { id: 'toughness', source: 'quality', names: ['Стойкость'], effects: [{ target: 'soak', flat: 1 }] },
    { id: 'high-pain-tolerance', source: 'quality', names: ['Высокая Болевая Устойчивость'], effects: [{ target: 'woundOffset', perRating: 1 }] },
    { id: 'quick-healer', source: 'quality', names: ['Быстрое Исцеление'], effects: [{ target: 'skill:Медицина', flat: 2 }, { target: 'skill:Первая Помощь', flat: 2 }] },

    // ---------- Броня: беспроводные бонусы ----------
    { id: 'argentum-coat', source: 'armor', names: ['Пальто Аргентум'], condition: 'wireless', conditionLabel: 'Беспроводной бонус пальто', effects: [{ target: 'socialLimit', flat: 1 }, { target: 'skillGroup:Влияние', flat: 1 }, { target: 'skillGroup:Притворство', flat: 1 }, { target: 'skill:Запугивание', flat: 1 }] },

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

  /*
   * Эффекты, которые нельзя честно сложить в постоянные показатели
   * (ситуативные сопротивления, ручные пересчёты, штрафы за вторую руку).
   * Панель «Бонусы, не учтённые автоматически» показывает их рядом с
   * автобонусами: источник → эффект → куда применяется.
   */
  window.SR5_MANUAL_BONUS_NOTES = [
    { id: 'ambidextrous', source: 'quality', names: ['Амбидекстр'], effect: 'Нет штрафа за левую руку', where: 'Проверки двумя руками' },
    { id: 'biocompatibility', source: 'quality', names: ['Биологическая совместимость', 'Биокомпат', 'Biocompatibility'], effect: 'Сущность имплантов одного типа снижена (обычно на 10%) — проверьте расчёт вручную', where: 'Сущность и бюджет имплантов' },
    { id: 'pain-editor', source: 'augment', names: ['Редактор боли', 'Pain Editor'], effect: 'Игнорирует штрафы от ран; уточните −1 к Интуиции и +1 к Силе Воли по книге', where: 'Ранения, Сила Воли, Интуиция' },
    { id: 'tetrachromacy-lowlight', source: 'augment', names: ['Тетрахромность'], effect: 'Сумеречное зрение работает как дневное', where: 'Восприятие в сумерках' },
    { id: 'armor-chemical', source: 'armormod', names: ['Химзащита'], effect: 'Рейтинг добавляется к проверкам сопротивления контактным токсинам', where: 'Сопротивление токсинам' },
    { id: 'armor-nonconductive', source: 'armormod', names: ['Непроводящая'], effect: 'Рейтинг добавляется к Броне при сопротивлении электрическому урону', where: 'Сопротивление электричеству' },
    { id: 'armor-thermal', source: 'armormod', names: ['Гаситель Температуры'], effect: 'Рейтинг добавляется к пределу Скрытности против термографического зрения', where: 'Предел Скрытности' },
    { id: 'armor-insulation', source: 'armormod', names: ['Утеплитель'], effect: 'Рейтинг добавляется к Броне при сопротивлении холоду', where: 'Сопротивление холоду' },
    { id: 'armor-fire', source: 'armormod', names: ['Сопротивление Огню'], effect: 'Рейтинг добавляется к Броне при сопротивлении огню и возгоранию', where: 'Сопротивление огню' },
  ];

  /*
   * Несовместимые импланты. maxTogether — сколько записей из names может
   * быть установлено одновременно; conflictsWith — пары, которые нельзя
   * сочетать (но можно сочетать друг с другом, например мускульная
   * аугментация и мышечный тоник).
   */
  window.SR5_AUGMENT_CONFLICTS = [
    {
      id: 'initiative-boosters', label: 'Рефлексы и инициатива', maxTogether: 1,
      names: ['Вшитые рефлексы', 'Синаптический усилитель', 'Ускоренные рефлексы'],
      message: 'Вшитые рефлексы, Синаптический усилитель и Ускоренные рефлексы несовместимы между собой',
    },
    {
      id: 'muscle-replacement', label: 'Замена мышц',
      names: ['Замена мышц'], conflictsWith: ['Мускульная аугментация', 'Мышечный тоник'],
      message: 'Замена мышц несовместима с Мускульной аугментацией и Мышечным тоником',
    },
    {
      id: 'skin-armor', label: 'Кожа и броня',
      names: ['Кожное покрытие'], conflictsWith: ['Ортокожа'],
      message: 'Кожное покрытие несовместимо с Ортокожей',
    },
    {
      id: 'bone-lacing', label: 'Кости', group: 'Бодивэр',
      names: ['Укрепление костей', 'Пластик', 'Алюминий', 'Титан'], catalogIds: ['cf-aug-104', 'cf-aug-105', 'cf-aug-106'],
      conflictsWith: ['Уплотнение костей'],
      message: 'Укрепление костей несовместимо с Уплотнением костей',
    },
  ];
})();
