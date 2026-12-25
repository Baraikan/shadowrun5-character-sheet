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
    {
      id: 'youth', label: 'Юность', cost: 50, required: true, age: 17,
      hint: 'Подростковые годы до семнадцати лет. Можно выбрать один модуль.',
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

  youth: [
    {
      id: 'richkid', title: 'Богатый ребёнок',
      fixed: {
        attrs: { charisma: 1 }, skills: { 'Умелец': 1, 'Лидерство': 2, 'Компьютеры': 2 }, groups: {}, specs: {},
        knowledge: [], languages: [],
        qualities: [
          { name: 'Трастовый фонд', polarity: 'positive', karma: 10 },
          { name: 'Предвзятость: Бедняки', polarity: 'negative', karma: 7 },
        ],
      },
      choices: [
        { id: 'interest', type: 'knowledge', label: 'Занимательные знания: [Любое] (+3)', category: 'Занимательное', amount: 3 },
        { id: 'language', type: 'language', label: 'Языки (+3)', amount: 3 },
      ],
    },
    {
      id: 'urchin', title: 'Беспризорник',
      fixed: {
        attrs: { body: 1, willpower: 1 }, skills: { 'Проницательность': 1, 'Бег': 1, 'Скрытность': 1 }, groups: { 'Ближний Бой': 2 }, specs: {},
        knowledge: [], languages: [],
        qualities: [
          { name: 'Паранойя', polarity: 'negative', karma: 7 },
          { name: 'Флешбэки I', polarity: 'negative', karma: 7 },
          { name: 'Необразованный', polarity: 'negative', karma: 8 },
          { name: 'Стойкость', polarity: 'positive', karma: 9 },
        ],
      },
      choices: [
        { id: 'city', type: 'knowledge', label: 'Город для уличных знаний (+3)', category: 'Уличное', amount: 3 },
      ],
    },
    {
      id: 'whitecollar', title: 'Белый воротничок',
      fixed: {
        attrs: { logic: 1, charisma: 1 }, skills: { 'Этикет': 0, 'Переговоры': 1 }, groups: {},
        specs: { 'Этикет': 'Профессиональный' }, knowledge: [], languages: [], qualities: [],
      },
      choices: [
        { id: 'interest', type: 'knowledge', label: 'Занимательные знания: [Любое] (+3)', category: 'Занимательное', amount: 3 },
        { id: 'language', type: 'language', label: 'Языки (+3)', amount: 3 },
      ],
    },
    {
      id: 'corpedu', title: 'Корпоративное образование',
      fixed: {
        attrs: { charisma: 1, logic: 1 }, skills: { 'Химия': 1, 'Гимнастика': 1 }, groups: { 'Электроника': 1 }, specs: {},
        knowledge: [], languages: [], qualities: [],
      },
      choices: [
        { id: 'academicA', type: 'knowledge', label: 'Академические знания: [Любое] (+1)', category: 'Академическое', amount: 1 },
        { id: 'academicB', type: 'knowledge', label: 'Академические знания: [Любое] (+1)', category: 'Академическое', amount: 1 },
        { id: 'corporation', type: 'knowledge', label: 'Профессиональные знания: [Корпорация] (+2)', category: 'Профессиональное', amount: 2 },
        { id: 'job', type: 'knowledge', label: 'Профессиональные знания: [Работа] (+2)', category: 'Профессиональное', amount: 2 },
      ],
    },
    {
      id: 'highschool', title: 'Средняя школа',
      fixed: {
        attrs: { charisma: 1, logic: 1 }, skills: { 'Компьютеры': 2, 'Химия': 1, 'Софт': 2 }, groups: { 'Атлетика': 1 }, specs: {},
        knowledge: [], languages: [], qualities: [],
      },
      choices: [
        { id: 'academicA', type: 'knowledge', label: 'Академические знания: [Любое] (+1)', category: 'Академическое', amount: 1 },
        { id: 'academicB', type: 'knowledge', label: 'Академические знания: [Любое] (+1)', category: 'Академическое', amount: 1 },
        { id: 'language', type: 'language', label: 'Языки (+1)', amount: 1 },
        { id: 'city', type: 'knowledge', label: 'Уличные знания: [Родной город] (+1)', category: 'Уличное', amount: 1 },
      ],
    },
    {
      id: 'farmyouth', title: 'Жизнь на ферме',
      fixed: {
        attrs: { body: 1, intuition: 1 }, skills: { 'Промышленная Механика': 2, 'Длинноствольное Оружие': 1, 'Пилотирование Наземных Машин': 2, 'Пистолеты': 1 }, groups: {}, specs: {},
        knowledge: [{ name: 'Фермерство', category: 'Профессиональное', rating: 1 }], languages: [],
        qualities: [{ name: 'Животная эмпатия', polarity: 'positive', karma: 3 }],
      },
      choices: [
        { id: 'interest', type: 'knowledge', label: 'Занимательные знания: [Любое] (+1)', category: 'Занимательное', amount: 1 },
      ],
    },
    {
      id: 'gang', title: 'Бандитские разборки',
      fixed: {
        attrs: { body: 1, reaction: 1, willpower: 1 }, skills: { 'Клинки': 2, 'Первая Помощь': 1, 'Переговоры': 1, 'Проницательность': 1, 'Бег': 1, 'Скрытность': 1, 'Выживание': 1 }, groups: { 'Огнестрельное оружие': 1 }, specs: {},
        knowledge: [], languages: [],
        qualities: [
          { name: 'Контакт с чёрного рынка', polarity: 'positive', karma: 10 },
          { name: 'Паранойя', polarity: 'negative', karma: 7 },
          { name: 'Необразованный', polarity: 'negative', karma: 8 },
          { name: 'Криминальный ГРЕх', polarity: 'negative', karma: 10 },
        ],
      },
      choices: [
        { id: 'city', type: 'knowledge', label: 'Уличные знания: [Город] (+2)', category: 'Уличное', amount: 2 },
      ],
    },
    {
      id: 'homeschool', title: 'Домашнее обучение',
      fixed: {
        attrs: { logic: 1, willpower: 1 }, skills: { 'Химия': 1, 'Компьютеры': 3, 'Софт': 2 }, groups: {}, specs: {},
        knowledge: [], languages: [],
        qualities: [{ name: 'Социальный стресс', polarity: 'negative', karma: 8 }],
      },
      choices: [
        { id: 'academicA', type: 'knowledge', label: 'Академические знания: [Любое] (+3)', category: 'Академическое', amount: 3 },
        { id: 'academicB', type: 'knowledge', label: 'Академические знания: [Любое] (+3)', category: 'Академическое', amount: 3 },
        { id: 'language', type: 'language', label: 'Языки (+2)', amount: 2 },
      ],
    },
    {
      id: 'isolatedyouth', title: 'Изолированное деревенское воспитание',
      fixed: {
        attrs: { body: 1, willpower: 1 }, skills: { 'Клинки': 1, 'Первая Помощь': 1, 'Гимнастика': 1, 'Длинноствольное Оружие': 1, 'Проницательность': 2, 'Скрытность': 1 }, groups: { 'Природоведение': 1 }, specs: {},
        knowledge: [{ name: 'Твари', category: 'Уличное', rating: 2 }], languages: [],
        qualities: [{ name: 'Некомпетентный: Электроника', polarity: 'negative', karma: 5 }],
      },
    },
    {
      id: 'magic-magician', title: 'Магическое образование — Маг',
      fixed: {
        attrs: { willpower: 1, charisma: 1 }, skills: { 'Аркана': 2 }, groups: {}, specs: {},
        knowledge: [{ name: 'Магическая теория', category: 'Академическое', rating: 5 }], languages: [],
        qualities: [{ name: 'Ограниченный корпоративный ГРЕх', polarity: 'negative', karma: 15 }],
      },
      choices: [
        { id: 'group1', type: 'group', label: 'Группа умений +1 (выберите первую)', amount: 1, options: ['Волшебство', 'Призывание', 'Зачарование'] },
        { id: 'group2', type: 'group', label: 'Группа умений +1 (выберите вторую)', amount: 1, options: ['Волшебство', 'Призывание', 'Зачарование'] },
        { id: 'academicA', type: 'knowledge', label: 'Академические знания: [Любое] (+4)', category: 'Академическое', amount: 4 },
        { id: 'academicB', type: 'knowledge', label: 'Академические знания: [Любое] (+4)', category: 'Академическое', amount: 4 },
        { id: 'academicC', type: 'knowledge', label: 'Академические знания: [Любое] (+3)', category: 'Академическое', amount: 3 },
        { id: 'language', type: 'language', label: 'Язык [Любой] (+2)', amount: 2 },
      ],
    },
    {
      id: 'magic-adept', title: 'Магическое образование — Адепт',
      fixed: {
        attrs: { willpower: 1, charisma: 1 }, skills: { 'Аркана': 2 }, groups: {}, specs: {},
        knowledge: [{ name: 'Магическая теория', category: 'Академическое', rating: 5 }], languages: [],
        qualities: [{ name: 'Ограниченный корпоративный ГРЕх', polarity: 'negative', karma: 15 }],
      },
      choices: [
        { id: 'group1', type: 'group', label: 'Группа умений +1 (выберите первую)', amount: 1, options: ['Ближний Бой', 'Огнестрельное оружие', 'Незаметность'] },
        { id: 'group2', type: 'group', label: 'Группа умений +1 (выберите вторую)', amount: 1, options: ['Ближний Бой', 'Огнестрельное оружие', 'Незаметность'] },
        { id: 'academicA', type: 'knowledge', label: 'Академические знания: [Любое] (+4)', category: 'Академическое', amount: 4 },
        { id: 'academicB', type: 'knowledge', label: 'Академические знания: [Любое] (+4)', category: 'Академическое', amount: 4 },
        { id: 'academicC', type: 'knowledge', label: 'Академические знания: [Любое] (+3)', category: 'Академическое', amount: 3 },
        { id: 'language', type: 'language', label: 'Язык [Любой] (+2)', amount: 2 },
      ],
    },
    {
      id: 'magic-aspect', title: 'Магическое образование — Аспектный маг',
      fixed: {
        attrs: { willpower: 1, charisma: 1 }, skills: { 'Аркана': 2 }, groups: {}, specs: {},
        knowledge: [{ name: 'Магическая теория', category: 'Академическое', rating: 5 }], languages: [],
        qualities: [{ name: 'Ограниченный корпоративный ГРЕх', polarity: 'negative', karma: 15 }],
      },
      choices: [
        { id: 'group1', type: 'group', label: 'Группа умений +1 (выберите одну)', amount: 1, options: ['Волшебство', 'Призывание', 'Зачарование'] },
        { id: 'skill1', type: 'skill', label: 'Умение +2 (выберите первое)', amount: 2, options: ['Аркана', 'Чувствование', 'Астральный Бой'] },
        { id: 'skill2', type: 'skill', label: 'Умение +2 (выберите второе)', amount: 2, options: ['Аркана', 'Чувствование', 'Астральный Бой'] },
        { id: 'academicA', type: 'knowledge', label: 'Академические знания: [Любое] (+4)', category: 'Академическое', amount: 4 },
        { id: 'academicB', type: 'knowledge', label: 'Академические знания: [Любое] (+4)', category: 'Академическое', amount: 4 },
        { id: 'academicC', type: 'knowledge', label: 'Академические знания: [Любое] (+3)', category: 'Академическое', amount: 3 },
        { id: 'language', type: 'language', label: 'Язык [Любой] (+2)', amount: 2 },
      ],
    },
    {
      id: 'magic-mystic', title: 'Магическое образование — Мистический адепт',
      fixed: {
        attrs: { willpower: 1, charisma: 1 }, skills: { 'Аркана': 2 }, groups: {}, specs: {},
        knowledge: [{ name: 'Магическая теория', category: 'Академическое', rating: 5 }], languages: [],
        qualities: [{ name: 'Ограниченный корпоративный ГРЕх', polarity: 'negative', karma: 15 }],
      },
      choices: [
        { id: 'group1', type: 'group', label: 'Группа умений +1 (выберите первую)', amount: 1, options: ['Волшебство', 'Призывание', 'Зачарование', 'Ближний Бой', 'Огнестрельное оружие', 'Незаметность'] },
        { id: 'group2', type: 'group', label: 'Группа умений +1 (выберите вторую)', amount: 1, options: ['Волшебство', 'Призывание', 'Зачарование', 'Ближний Бой', 'Огнестрельное оружие', 'Незаметность'] },
        { id: 'academicA', type: 'knowledge', label: 'Академические знания: [Любое] (+4)', category: 'Академическое', amount: 4 },
        { id: 'academicB', type: 'knowledge', label: 'Академические знания: [Любое] (+4)', category: 'Академическое', amount: 4 },
        { id: 'academicC', type: 'knowledge', label: 'Академические знания: [Любое] (+3)', category: 'Академическое', amount: 3 },
        { id: 'language', type: 'language', label: 'Язык [Любой] (+2)', amount: 2 },
      ],
    },
    {
      id: 'militaryschool', title: 'Военное училище',
      fixed: {
        attrs: { body: 1, charisma: 1 }, skills: { 'Клинки': 1, 'Первая Помощь': 1, 'Безоружный Бой': 1, 'Бег': 1, 'Плавание': 1 }, groups: { 'Электроника': 1, 'Огнестрельное оружие': 1 }, specs: {},
        knowledge: [
          { name: 'Армия', category: 'Профессиональное', rating: 3 },
          { name: 'Военная история', category: 'Академическое', rating: 3 },
          { name: 'Стратегия', category: 'Профессиональное', rating: 1 },
        ],
        languages: [],
        qualities: [
          { name: 'Воинское звание', polarity: 'positive', karma: 5 },
          { name: 'Кодекс Чести', polarity: 'positive', karma: 15 },
        ],
      },
      choices: [
        { id: 'academic', type: 'knowledge', label: 'Академические знания: [Любое] (+1)', category: 'Академическое', amount: 1 },
      ],
    },
    {
      id: 'prepschool', title: 'Подготовительная школа',
      fixed: {
        attrs: { charisma: 1, logic: 1 }, skills: { 'Химия': 1, 'Компьютеры': 1, 'Этикет': 1 }, groups: {}, specs: {},
        knowledge: [], languages: [],
        qualities: [{ name: 'Первое впечатление', polarity: 'positive', karma: 11 }],
      },
      choices: [
        { id: 'academicA', type: 'knowledge', label: 'Академические знания: [Любое] (+1)', category: 'Академическое', amount: 1 },
        { id: 'academicB', type: 'knowledge', label: 'Академические знания: [Любое] (+1)', category: 'Академическое', amount: 1 },
        { id: 'language', type: 'language', label: 'Язык [Любой] (+1)', amount: 1 },
      ],
    },
    {
      id: 'streetkid', title: 'Уличный ребёнок',
      fixed: {
        attrs: { strength: 1, willpower: 1 }, skills: { 'Дубинки': 1, 'Этикет': 1, 'Гимнастика': 1, 'Запугивание': 1, 'Первая Помощь': 1, 'Переговоры': 1, 'Проницательность': 1, 'Бег': 1 }, groups: { 'Притворство': 2, 'Незаметность': 1 }, specs: {},
        knowledge: [], languages: [],
        qualities: [
          { name: 'Плохая репутация', polarity: 'negative', karma: 7 },
          { name: 'Враг', polarity: 'negative', karma: 10 },
        ],
      },
      choices: [
        { id: 'city', type: 'knowledge', label: 'Уличные знания: [Город] (+1)', category: 'Уличное', amount: 1 },
      ],
    },
  ],
};
