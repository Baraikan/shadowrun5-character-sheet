// Life Modules — Run Faster (русское издание), глава «Ряд возможностей».
// Первый срез: национальности с регионами и детство. Остальные этапы
// добавляются в этом же формате; приложение читает данные только через SR_LIFE_DATA.
window.SR_LIFE_DATA = {
  stages: [
    {
      id: 'nationality', label: 'Национальность и регион', cost: 15, required: true,
      hint: 'Выберите страну и регион или демографию. Пакет задаёт языки, знания и первые черты характера.',
    },
    {
      id: 'childhood', label: 'Детство', cost: 40, required: true, age: 10,
      hint: 'Как прошли первые десять лет персонажа. Можно выбрать один модуль.',
    },
  ],

  nationalities: [
    {
      id: 'ucas', name: 'СКАШ',
      fullName: 'Соединённые Канадо-Американские Штаты',
      common: {
        attrs: {}, skills: { 'Компьютеры': 1 }, groups: {},
        knowledge: [
          { name: 'История', category: 'Академическое', rating: 1 },
          { name: 'СКАШ', category: 'Прочее', rating: 1 },
        ],
        languages: [{ name: 'Английский', rating: 6, native: true }],
        qualities: [],
      },
      choices: [
        {
          id: 'secondaryLanguage', type: 'language', label: 'Вторичный язык (1 ранг)',
          amount: 1, options: ['Испанский', 'Немецкий', 'Итальянский', 'Французский', 'Мандаринский', 'Польский', 'Идиш'], default: 'Испанский',
        },
      ],
      regions: [
        {
          id: 'main', name: 'Основные СКАШ',
          fixed: {
            attrs: { logic: 1 }, skills: { 'Этикет': 1 }, groups: {}, knowledge: [], languages: [],
            qualities: [{ name: 'ГРЕшник', polarity: 'negative', karma: 5 }],
          },
          choices: [
            { id: 'city', type: 'knowledge', label: 'Город для уличных знаний (+2)', category: 'Уличное', amount: 2, default: 'Сиэтл' },
            { id: 'languageExtra', type: 'language', label: 'Ещё один язык (+2)', amount: 2, default: 'Испанский' },
          ],
        },
        {
          id: 'canada', name: 'Канада',
          fixed: {
            attrs: { body: 1 }, skills: { 'Навигация': 1, 'Выживание': 1, 'Этикет': 1 }, groups: {}, knowledge: [], languages: [],
            qualities: [{ name: 'ГРЕшник', polarity: 'negative', karma: 5 }],
          },
        },
        {
          id: 'denver', name: 'Денвер (сектор СКАШ)',
          fixed: {
            attrs: { intuition: 1 }, skills: { 'Переговоры': 1, 'Этикет': 1 }, groups: {},
            knowledge: [{ name: 'Денвер', category: 'Прочее', rating: 2 }], languages: [],
            qualities: [{ name: 'ГРЕшник', polarity: 'negative', karma: 5 }],
          },
        },
        {
          id: 'seattle', name: 'Сиэтл',
          fixed: {
            attrs: { reaction: 1 }, skills: { 'Проницательность': 1, 'Запугивание': 1 }, groups: {},
            knowledge: [{ name: 'Сиэтл', category: 'Прочее', rating: 2 }], languages: [],
            qualities: [{ name: 'ГРЕшник', polarity: 'negative', karma: 5 }],
          },
        },
        {
          id: 'sinless', name: 'БезГРЕшный',
          fixed: {
            attrs: { agility: 1 }, skills: {}, groups: {}, knowledge: [], languages: [], qualities: [],
          },
          choices: [
            { id: 'city', type: 'knowledge', label: 'Город (знание города +1)', category: 'Прочее', amount: 1, default: 'Сиэтл' },
          ],
        },
      ],
    },
    {
      id: 'cas', name: 'КАШ',
      fullName: 'Конфедерация Американских Штатов',
      common: {
        attrs: {}, skills: { 'Этикет': 1 }, groups: {},
        knowledge: [
          { name: 'История', category: 'Академическое', rating: 1 },
          { name: 'КАШ', category: 'Прочее', rating: 1 },
        ],
        languages: [{ name: 'Английский', rating: 6, native: true }],
        qualities: [],
      },
      choices: [
        {
          id: 'secondaryLanguage', type: 'language', label: 'Вторичный язык (1 ранг)',
          amount: 1, options: ['Испанский', 'Немецкий', 'Польский', 'Идиш'], default: 'Испанский',
        },
      ],
      regions: [
        {
          id: 'main', name: 'Основные КАШ',
          fixed: {
            attrs: { charisma: 1 }, skills: { 'Компьютеры': 2 }, groups: {}, knowledge: [], languages: [],
            qualities: [{ name: 'ГРЕшник', polarity: 'negative', karma: 5 }],
          },
        },
        {
          id: 'denver', name: 'Денвер',
          fixed: {
            attrs: { intuition: 1 }, skills: { 'Переговоры': 1, 'Компьютеры': 1 }, groups: {},
            knowledge: [{ name: 'Денвер', category: 'Прочее', rating: 2 }], languages: [],
            qualities: [{ name: 'ГРЕшник', polarity: 'negative', karma: 5 }],
          },
        },
        {
          id: 'sinless', name: 'БезГРЕшный',
          fixed: { attrs: { body: 1 }, skills: {}, groups: {}, knowledge: [], languages: [], qualities: [] },
          choices: [
            { id: 'city', type: 'knowledge', label: 'Город (знание города +1)', category: 'Прочее', amount: 1, default: 'Денвер' },
          ],
        },
      ],
    },
    {
      id: 'nan', name: 'ГКА',
      fullName: 'Государства Коренных Американцев',
      common: {
        attrs: {}, skills: { 'Стрельба из лука': 1 }, groups: {},
        knowledge: [
          { name: 'История', category: 'Академическое', rating: 1 },
          { name: 'ГКА', category: 'Прочее', rating: 1 },
        ],
        languages: [], qualities: [],
      },
      regions: [
        {
          id: 'algonkian', name: 'Альгонско-Манитоунский Совет',
          fixed: {
            attrs: {}, skills: { 'Проницательность': 1, 'Клинки': 1, 'Безоружный Бой': 1 }, groups: { 'Природоведение': 1 },
            knowledge: [], languages: [], qualities: [{ name: 'ГРЕшник', polarity: 'negative', karma: 5 }],
          },
          choices: [
            { id: 'primaryLanguage', type: 'language', label: 'Основной язык (родной)', amount: 6, native: true, options: ['Атабаскский', 'Анишинаабе', 'Ирокезский'], default: 'Атабаскский' },
            { id: 'secondaryLanguage', type: 'language', label: 'Вторичный язык (1 ранг)', amount: 1, options: ['Атабаскский', 'Анишинаабе', 'Ирокезский', 'Английский'], default: 'Английский' },
            { id: 'tribe', type: 'knowledge', label: 'Племя для уличных знаний (+1)', category: 'Уличное', amount: 1, default: 'Сиу' },
          ],
        },
        {
          id: 'athabaskan', name: 'Атабаскский Совет',
          fixed: { attrs: { body: 1 }, skills: { 'Выживание': 1 }, groups: {}, knowledge: [], languages: [], qualities: [{ name: 'ГРЕшник', polarity: 'negative', karma: 5 }] },
          choices: [
            { id: 'primaryLanguage', type: 'language', label: 'Основной язык (родной)', amount: 6, native: true, options: ['Атабаскский', 'Эскимосско-Алеутский'], default: 'Атабаскский' },
            { id: 'secondaryLanguage', type: 'language', label: 'Вторичный язык (1 ранг)', amount: 1, options: ['Атабаскский', 'Эскимосско-Алеутский', 'Английский'], default: 'Английский' },
          ],
        },
        {
          id: 'pueblo', name: 'Корпоративный Совет Пуэбло',
          fixed: {
            attrs: {}, skills: { 'Этикет': 2 }, groups: { 'Электроника': 1 },
            knowledge: [{ name: 'Деловые практики', category: 'Профессиональное', rating: 1 }], languages: [],
            qualities: [{ name: 'ГРЕшник', polarity: 'negative', karma: 5 }],
          },
          choices: [
            { id: 'primaryLanguage', type: 'language', label: 'Основной язык (родной)', amount: 6, native: true, options: ['Юто-Ацтекский', 'Зуни'], default: 'Зуни' },
            { id: 'secondaryLanguage', type: 'language', label: 'Вторичный язык (1 ранг)', amount: 1, options: ['Юто-Ацтекский', 'Зуни', 'Английский'], default: 'Английский' },
          ],
        },
        {
          id: 'salish', name: 'Совет Салиш-Ши',
          fixed: { attrs: { logic: 1 }, skills: { 'Выживание': 1 }, groups: {}, knowledge: [], languages: [], qualities: [{ name: 'ГРЕшник', polarity: 'negative', karma: 5 }] },
          choices: [
            { id: 'primaryLanguage', type: 'language', label: 'Основной язык (родной)', amount: 6, native: true, options: ['Салиш', 'Сиуанский', 'Орзет'], default: 'Салиш' },
            { id: 'secondaryLanguage', type: 'language', label: 'Вторичный язык (1 ранг)', amount: 1, options: ['Салиш', 'Сиуанский', 'Орзет', 'Английский'], default: 'Английский' },
          ],
        },
        {
          id: 'sioux', name: 'Нация Сиу',
          fixed: {
            attrs: {}, skills: { 'Клинки': 1 }, groups: { 'Природоведение': 1 },
            knowledge: [{ name: 'Культура Сиу', category: 'Уличное', rating: 1 }], languages: [],
            qualities: [{ name: 'ГРЕшник', polarity: 'negative', karma: 5 }],
          },
          choices: [
            { id: 'primaryLanguage', type: 'language', label: 'Основной язык (родной)', amount: 6, native: true, options: ['Анишинаабе', 'Атабаскский', 'Ирокезский', 'Сиуанский'], default: 'Сиуанский' },
            { id: 'secondaryLanguage', type: 'language', label: 'Вторичный язык (1 ранг)', amount: 1, options: ['Анишинаабе', 'Атабаскский', 'Ирокезский', 'Сиуанский', 'Английский'], default: 'Английский' },
          ],
        },
        {
          id: 'aleut', name: 'Транс-Полярная Алеутская Нация',
          fixed: {
            attrs: {}, skills: { 'Экзотическое Рукопашное Оружие (конкретное)': 2, 'Проницательность': 1, 'Выживание': 1 }, groups: {},
            knowledge: [{ name: 'Полярные твари', category: 'Профессиональное', rating: 2 }],
            languages: [{ name: 'Эскимосско-Алеутский', rating: 6, native: true }, { name: 'Английский', rating: 1 }],
            qualities: [{ name: 'ГРЕшник', polarity: 'negative', karma: 5 }],
          },
        },
        {
          id: 'tsimshian', name: 'Цимшианская Нация',
          fixed: {
            attrs: { strength: 1 }, skills: { 'Клинки': 1 }, groups: {}, knowledge: [], languages: [],
            qualities: [{ name: 'Аллергия (редкая, слабая)', polarity: 'negative', karma: 5 }],
          },
          choices: [
            { id: 'primaryLanguage', type: 'language', label: 'Основной язык (родной)', amount: 6, native: true, options: ['Атабаскский', 'Тлингитский', 'Цимшианский', 'Сиуанский'], default: 'Цимшианский' },
            { id: 'secondaryLanguage', type: 'language', label: 'Вторичный язык (1 ранг)', amount: 1, options: ['Атабаскский', 'Тлингитский', 'Цимшианский', 'Сиуанский', 'Английский'], default: 'Английский' },
          ],
        },
        {
          id: 'denver', name: 'Денвер',
          fixed: {
            attrs: { intuition: 1 }, skills: { 'Компьютеры': 1 }, groups: {}, knowledge: [], languages: [],
            qualities: [{ name: 'ГРЕшник', polarity: 'negative', karma: 5 }],
          },
        },
        {
          id: 'vegas', name: 'Лас-Вегас',
          fixed: {
            attrs: {}, skills: { 'Проницательность': 1, 'Обман': 2, 'Этикет': 1 }, groups: {},
            knowledge: [{ name: 'Азартные игры', category: 'Уличное', rating: 2 }], languages: [],
            qualities: [{ name: 'ГРЕшник', polarity: 'negative', karma: 5 }],
          },
          choices: [
            { id: 'tribalLanguage', type: 'language', label: 'Язык коренного американского племени (родной)', amount: 6, native: true, default: 'Навахо' },
          ],
        },
        {
          id: 'saltlake', name: 'Солт-Лейк-Сити',
          fixed: {
            attrs: {}, skills: { 'Умелец': 1, 'Компьютеры': 1, 'Этикет': 1, 'Переговоры': 1, 'Проницательность': 1 }, groups: {},
            knowledge: [{ name: 'Мормоны', category: 'Уличное', rating: 2 }], languages: [],
            qualities: [{ name: 'ГРЕшник', polarity: 'negative', karma: 5 }],
          },
          choices: [
            { id: 'primaryLanguage', type: 'language', label: 'Основной язык (родной)', amount: 6, native: true, default: 'Английский' },
            { id: 'secondaryLanguage', type: 'language', label: 'Вторичный язык (1 ранг)', amount: 1, default: 'Испанский' },
          ],
        },
      ],
    },
    {
      id: 'tir', name: 'Тир Тейгирн',
      fullName: 'Тир Тейгирн',
      common: {
        attrs: {}, skills: { 'Этикет': 1 }, groups: {},
        knowledge: [
          { name: 'История', category: 'Академическое', rating: 1 },
          { name: 'Тир Тейгирн', category: 'Уличное', rating: 1 },
        ],
        languages: [{ name: 'Сперетель', rating: 6, native: true }, { name: 'Английский', rating: 2 }],
        qualities: [],
      },
      regions: [
        {
          id: 'elves', name: 'Эльфы и люди',
          fixed: {
            attrs: { charisma: 1 }, skills: { 'Компьютеры': 2 }, groups: {}, knowledge: [], languages: [],
            qualities: [{ name: 'ГРЕшник', polarity: 'negative', karma: 5 }],
          },
        },
        {
          id: 'others', name: 'Орки, тролли и дварфы',
          fixed: {
            attrs: {}, skills: { 'Обман': 2, 'Маскировка': 1, 'Запугивание': 1, 'Скрытность': 1, 'Проницательность': 1 }, groups: {},
            knowledge: [{ name: 'Контркультура', category: 'Уличное', rating: 2 }], languages: [],
            qualities: [{ name: 'ГРЕшник', polarity: 'negative', karma: 5 }],
          },
        },
      ],
    },
  ],

  childhood: [
    {
      id: 'arcology', title: 'Жизнь в аркологии',
      fixed: {
        attrs: { logic: 1, charisma: 1 }, skills: { 'Этикет': 2, 'Проницательность': 1 }, groups: { 'Электроника': 2 },
        knowledge: [{ name: 'Корпорация', category: 'Академическое', rating: 3 }], languages: [],
        qualities: [{ name: 'Ограниченный корпоративный ГРЕх', polarity: 'negative', karma: 15 }],
      },
    },
    {
      id: 'corpdrone', title: 'Корпоративный дрон',
      fixed: {
        attrs: { logic: 1, charisma: 1 }, skills: { 'Этикет': 2, 'Проницательность': 1 }, groups: { 'Электроника': 2 },
        knowledge: [{ name: 'Корпорация', category: 'Академическое', rating: 3 }], languages: [], qualities: [],
      },
    },
    {
      id: 'farm', title: 'Жизнь на ферме',
      fixed: {
        attrs: { body: 1, strength: 1 }, skills: { 'Промышленная Механика': 1 }, groups: {},
        knowledge: [{ name: 'Фермерство', category: 'Профессиональное', rating: 5 }], languages: [],
        qualities: [
          { name: 'Необразованный', polarity: 'negative', karma: 8 },
          { name: 'Стойкость', polarity: 'positive', karma: 9 },
        ],
      },
    },
    {
      id: 'fugitive', title: 'Беглец',
      fixed: {
        attrs: { reaction: 1, willpower: 1, intuition: 1 }, skills: { 'Проницательность': 1, 'Скрытность': 1 }, groups: { 'Притворство': 2 },
        knowledge: [], languages: [],
        qualities: [
          { name: 'Паранойя', polarity: 'negative', karma: 7 },
          { name: 'Криминальный ГРЕх', polarity: 'negative', karma: 10 },
          { name: 'Плохая репутация', polarity: 'negative', karma: 7 },
        ],
      },
      choices: [
        { id: 'city', type: 'knowledge', label: 'Город для уличных знаний (+2)', category: 'Уличное', amount: 2, default: 'Сиэтл' },
      ],
    },
    {
      id: 'isolated', title: 'Изолированное деревенское воспитание',
      fixed: {
        attrs: { body: 1, strength: 1 }, skills: { 'Клинки': 1, 'Бег': 1, 'Безоружный Бой': 1 }, groups: { 'Природоведение': 2 },
        knowledge: [{ name: 'Фермерство', category: 'Профессиональное', rating: 2 }], languages: [],
        qualities: [
          { name: 'Грубиян', polarity: 'negative', karma: 14 },
          { name: 'Необразованный', polarity: 'negative', karma: 8 },
          { name: 'Стойкость', polarity: 'positive', karma: 9 },
        ],
      },
    },
    {
      id: 'militarybrat', title: 'Армейский ребёнок',
      fixed: {
        attrs: { strength: 1, reaction: 1 }, skills: { 'Переговоры': 1, 'Проницательность': 1 }, groups: { 'Ближний Бой': 2 },
        knowledge: [
          { name: 'Армия', category: 'Профессиональное', rating: 3 },
          { name: 'Военная история', category: 'Занимательное', rating: 2 },
        ],
        languages: [], qualities: [{ name: 'Грубиян', polarity: 'negative', karma: 14 }],
      },
    },
    {
      id: 'orphan', title: 'Сирота',
      fixed: {
        attrs: { willpower: 1 }, skills: { 'Компьютеры': 1, 'Проницательность': 2, 'Скрытность': 2, 'Выживание': 1 }, groups: {},
        knowledge: [{ name: 'Система опеки', category: 'Профессиональное', rating: 3 }], languages: [], qualities: [],
      },
      choices: [
        { id: 'city', type: 'knowledge', label: 'Город для уличных знаний (+3)', category: 'Уличное', amount: 3, default: 'Сиэтл' },
      ],
    },
  ],
};
