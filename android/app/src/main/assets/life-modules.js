// Life Modules — Run Faster (русское издание), глава «Ряд возможностей».
// Первый срез: национальности с регионами и детство. Остальные этапы
// добавляются в этом же формате; приложение читает данные только через SR_LIFE_DATA.
window.SR_LIFE_DATA = {
  stages: [
    {
      id: 'nationality', label: 'Национальность и регион', cost: 15, required: true,
      hint: 'Выберите страну и регион или демографию. Пакет задаёт языки, знания и первые черты характера. Российские регионы — домашнее дополнение.',
    },
    {
      id: 'childhood', label: 'Детство', cost: 40, required: true, age: 10,
      hint: 'Как прошли первые десять лет персонажа. Можно выбрать один модуль.',
    },
    {
      id: 'youth', label: 'Юность', cost: 50, required: true, age: 17,
      hint: 'Подростковые годы до семнадцати лет. Можно выбрать один модуль.',
    },
    {
      id: 'education', label: 'Дальнейшее образование', cost: 0, required: false,
      hint: 'Необязательный этап: выберите одно учреждение и направление либо пропустите его. Стоимость и срок зависят от выбора.',
    },
    {
      id: 'career', label: 'Реальная жизнь', cost: 100, required: false, multiple: true,
      hint: 'Основная карьера или служба: можно выбрать несколько разных модулей. Обычный модуль занимает 4 года, служба — 5 лет и стоит 100 Кармы.',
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
    {
      "id": "russia",
      "name": "Россия",
      "fullName": "Российская Федерация",
      "common": {
        "attrs": {},
        "skills": {
          "Компьютеры": 1
        },
        "groups": {},
        "knowledge": [
          {
            "name": "История",
            "category": "Академическое",
            "rating": 1
          },
          {
            "name": "Россия",
            "category": "Прочее",
            "rating": 1
          }
        ],
        "languages": [
          {
            "name": "Русский",
            "rating": 6,
            "native": true
          }
        ],
        "qualities": []
      },
      "choices": [
        {
          "id": "secondaryLanguage",
          "type": "language",
          "label": "Вторичный язык (1 ранг)",
          "amount": 1,
          "options": [
            "Английский",
            "Немецкий",
            "Французский",
            "Испанский",
            "Мандаринский",
            "Татарский",
            "Украинский"
          ]
        }
      ],
      "regions": [
        {
          "id": "moscow",
          "name": "Москва",
          "fixed": {
            "attrs": {
              "charisma": 1
            },
            "skills": {
              "Этикет": 1,
              "Переговоры": 1,
              "Запугивание": 1
            },
            "groups": {},
            "knowledge": [
              {
                "name": "Москва",
                "category": "Прочее",
                "rating": 2
              }
            ],
            "languages": [],
            "qualities": [
              {
                "name": "ГРЕшник",
                "polarity": "negative",
                "karma": 5
              }
            ]
          }
        },
        {
          "id": "spb",
          "name": "Санкт-Петербург",
          "fixed": {
            "attrs": {
              "logic": 1
            },
            "skills": {
              "Умелец": 1,
              "Проницательность": 1
            },
            "groups": {},
            "knowledge": [
              {
                "name": "Культура Санкт-Петербурга",
                "category": "Занимательное",
                "rating": 2
              }
            ],
            "languages": [],
            "qualities": [
              {
                "name": "ГРЕшник",
                "polarity": "negative",
                "karma": 5
              }
            ]
          }
        },
        {
          "id": "volga",
          "name": "Поволжье",
          "fixed": {
            "attrs": {
              "body": 1
            },
            "skills": {
              "Промышленная Механика": 1,
              "Пилотирование Наземных Машин": 1
            },
            "groups": {},
            "knowledge": [
              {
                "name": "Поволжье",
                "category": "Прочее",
                "rating": 2
              }
            ],
            "languages": [],
            "qualities": [
              {
                "name": "ГРЕшник",
                "polarity": "negative",
                "karma": 5
              }
            ]
          }
        },
        {
          "id": "ural",
          "name": "Урал",
          "fixed": {
            "attrs": {
              "body": 1
            },
            "skills": {
              "Промышленная Механика": 1,
              "Тяжёлое Оружие": 1,
              "Выживание": 1
            },
            "groups": {},
            "knowledge": [
              {
                "name": "Урал",
                "category": "Прочее",
                "rating": 2
              }
            ],
            "languages": [],
            "qualities": [
              {
                "name": "ГРЕшник",
                "polarity": "negative",
                "karma": 5
              }
            ]
          }
        },
        {
          "id": "siberia",
          "name": "Сибирь",
          "fixed": {
            "attrs": {
              "body": 1,
              "intuition": 1
            },
            "skills": {
              "Выживание": 1,
              "Навигация": 1
            },
            "groups": {
              "Природоведение": 1
            },
            "knowledge": [
              {
                "name": "Сибирь",
                "category": "Прочее",
                "rating": 2
              }
            ],
            "languages": [],
            "qualities": [
              {
                "name": "ГРЕшник",
                "polarity": "negative",
                "karma": 5
              }
            ]
          }
        },
        {
          "id": "fareast",
          "name": "Дальний Восток",
          "fixed": {
            "attrs": {
              "intuition": 1
            },
            "skills": {
              "Навигация": 1,
              "Пилотирование Водных": 1,
              "Пилотирование Наземных Машин": 1
            },
            "groups": {},
            "knowledge": [
              {
                "name": "Владивосток",
                "category": "Уличное",
                "rating": 2
              }
            ],
            "languages": [],
            "qualities": [
              {
                "name": "ГРЕшник",
                "polarity": "negative",
                "karma": 5
              }
            ]
          }
        },
        {
          "id": "caucasus",
          "name": "Северный Кавказ",
          "fixed": {
            "attrs": {
              "agility": 1
            },
            "skills": {
              "Этикет": 1
            },
            "groups": {
              "Ближний Бой": 1
            },
            "knowledge": [
              {
                "name": "Северный Кавказ",
                "category": "Уличное",
                "rating": 2
              }
            ],
            "languages": [],
            "qualities": [
              {
                "name": "ГРЕшник",
                "polarity": "negative",
                "karma": 5
              }
            ]
          }
        }
      ]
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
          { name: 'Флешбэки', polarity: 'negative', karma: 7 },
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
          { name: 'Кодекс чести', polarity: 'negative', karma: 15 },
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

  education: [{"id":"edu-community-college-architecture","stage":"education","title":"Архитектура","cost":55,"years":2,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Умелец":0,"Первая Помощь":1,"Промышленная Механика":1},"groups":{},"specs":{"Умелец":"Рисование"},"knowledge":[{"name":"Здания","category":"Академическое","rating":5}],"languages":[],"qualities":[]},"choices":[],"parentId":"edu-community-college","parentTitle":"Муниципальный колледж"},{"id":"edu-community-college-business","stage":"education","title":"Бизнес","cost":55,"years":2,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Обман":1,"Этикет":1,"Переговоры":2},"groups":{},"specs":{},"knowledge":[{"name":"Экономика","category":"Академическое","rating":5}],"languages":[],"qualities":[]},"choices":[],"parentId":"edu-community-college","parentTitle":"Муниципальный колледж"},{"id":"edu-community-college-computer-science","stage":"education","title":"Компьютерные науки","cost":55,"years":2,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Кибербой":1,"Хакинг":1},"groups":{"Электроника":1},"specs":{},"knowledge":[{"name":"Дизайн Матрицы","category":"Академическое","rating":6}],"languages":[],"qualities":[]},"choices":[],"parentId":"edu-community-college","parentTitle":"Муниципальный колледж"},{"id":"edu-community-college-engineering","stage":"education","title":"Инженерия","cost":55,"years":2,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Химия":1,"Железо":1,"Промышленная Механика":2},"groups":{},"specs":{},"knowledge":[{"name":"Инженерия","category":"Академическое","rating":5}],"languages":[],"qualities":[]},"choices":[],"parentId":"edu-community-college","parentTitle":"Муниципальный колледж"},{"id":"edu-community-college-law","stage":"education","title":"Право","cost":55,"years":2,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Этикет":1,"Переговоры":2,"Выступление":1},"groups":{},"specs":{},"knowledge":[{"name":"Закон","category":"Академическое","rating":5}],"languages":[],"qualities":[]},"choices":[],"parentId":"edu-community-college","parentTitle":"Муниципальный колледж"},{"id":"edu-community-college-magic","stage":"education","title":"Магия","cost":55,"years":2,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{},"groups":{"Волшебство":1},"specs":{},"knowledge":[],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: выберите предмет (+5)","category":"Академическое","amount":5,"options":["Магическая теория","Метапланы"]}],"parentId":"edu-community-college","parentTitle":"Муниципальный колледж"},{"id":"edu-community-college-mathematics","stage":"education","title":"Математика","cost":55,"years":2,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Компьютеры":1,"Этикет":1,"Софт":2},"groups":{},"specs":{},"knowledge":[{"name":"Математика","category":"Академическое","rating":5}],"languages":[],"qualities":[]},"choices":[],"parentId":"edu-community-college","parentTitle":"Муниципальный колледж"},{"id":"edu-community-college-medicine","stage":"education","title":"Медицина","cost":55,"years":2,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Химия":1},"groups":{"Биотех":2},"specs":{},"knowledge":[{"name":"Медицина","category":"Академическое","rating":6}],"languages":[],"qualities":[]},"choices":[],"parentId":"edu-community-college","parentTitle":"Муниципальный колледж"},{"id":"edu-community-college-natural-sciences","stage":"education","title":"Естественные науки","cost":55,"years":2,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Компьютеры":1,"Первая Помощь":1,"Софт":2},"groups":{},"specs":{},"knowledge":[],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: выберите предмет (+5)","category":"Академическое","amount":5,"options":["Химия","Физика","Биология"]}],"parentId":"edu-community-college","parentTitle":"Муниципальный колледж"},{"id":"edu-community-college-art","stage":"education","title":"Искусство","cost":55,"years":2,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Умелец":3},"groups":{},"specs":{},"knowledge":[{"name":"История искусств","category":"Академическое","rating":3}],"languages":[],"qualities":[]},"choices":[],"parentId":"edu-community-college","parentTitle":"Муниципальный колледж"},{"id":"edu-community-college-history","stage":"education","title":"История","cost":55,"years":2,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Компьютеры":1,"Софт":2},"groups":{},"specs":{},"knowledge":[],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Национальная или мировая история (+2)","category":"Академическое","amount":2}],"parentId":"edu-community-college","parentTitle":"Муниципальный колледж"},{"id":"edu-community-college-languages","stage":"education","title":"Языки","cost":55,"years":2,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Переговоры":1,"Этикет":1},"groups":{},"specs":{},"knowledge":[],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"language","label":"Язык: Любое (+6)","amount":6},{"id":"c2","type":"language","label":"Язык: Любое (+5)","amount":5}],"parentId":"edu-community-college","parentTitle":"Муниципальный колледж"},{"id":"edu-community-college-literature","stage":"education","title":"Литература","cost":55,"years":2,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Умелец":0,"Этикет":1},"groups":{},"specs":{"Умелец":"Письмо"},"knowledge":[{"name":"Литература","category":"Академическое","rating":5}],"languages":[],"qualities":[]},"choices":[],"parentId":"edu-community-college","parentTitle":"Муниципальный колледж"},{"id":"edu-community-college-metahumanities","stage":"education","title":"Метагуманитарные науки","cost":55,"years":2,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Компьютеры":1},"groups":{},"specs":{},"knowledge":[],"languages":[],"qualities":[]},"choices":[{"id":"pool","type":"knowledgePool","label":"Академические знания: древние языки / философия / религия","category":"Академическое","total":13,"min":3,"max":9,"requireAll":true,"requireCount":0,"items":["Древний язык","Философия","Религия"],"hint":"минимум по 3 ранга на каждый предмет"}],"parentId":"edu-community-college","parentTitle":"Муниципальный колледж"},{"id":"edu-community-college-social-science","stage":"education","title":"Обществознание","cost":55,"years":2,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Компьютеры":1},"groups":{},"specs":{},"knowledge":[],"languages":[],"qualities":[]},"choices":[{"id":"pool","type":"knowledgePool","label":"Академические знания: социология / психология / археология / криминология / политология","category":"Академическое","total":13,"min":3,"max":9,"requireAll":false,"requireCount":3,"items":["Социология","Психология","Археология","Криминология","Политология"],"hint":"минимум по 3 ранга, не менее чем в 3 предметах"}],"parentId":"edu-community-college","parentTitle":"Муниципальный колледж"},{"id":"edu-community-college-trade-school-shop","stage":"education","title":"Ремесленные курсы","cost":55,"years":2,"fixed":{"attrs":{"logic":1},"skills":{},"groups":{"Инженерия":1},"specs":{},"knowledge":[],"languages":[],"qualities":[{"name":"Мастер-механик","karma":8,"polarity":"positive"}]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Прикладная механика (+2)","category":"Академическое","amount":2},{"id":"c2","type":"knowledge","label":"Профессиональные знания: Промышленные производители (+2)","category":"Профессиональное","amount":2},{"id":"c3","type":"knowledge","label":"Профессиональные знания: Детали машин (+2)","category":"Профессиональное","amount":2}],"parentId":"edu-community-college","parentTitle":"Муниципальный колледж"},{"id":"edu-ivy-league-university-architecture","stage":"education","title":"Архитектура","cost":80,"years":4,"fixed":{"attrs":{"charisma":1,"logic":1,"willpower":1},"skills":{"Компьютеры":1,"Этикет":1,"Проницательность":1,"Первая Помощь":1,"Промышленная Механика":1},"groups":{},"specs":{},"knowledge":[{"name":"Здания","category":"Академическое","rating":6}],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4}],"parentId":"edu-ivy-league-university","parentTitle":"Университет Лиги Плюща"},{"id":"edu-ivy-league-university-business","stage":"education","title":"Бизнес","cost":80,"years":4,"fixed":{"attrs":{"charisma":1,"logic":1,"willpower":1},"skills":{"Компьютеры":1,"Этикет":2,"Проницательность":1,"Переговоры":1},"groups":{},"specs":{},"knowledge":[{"name":"Экономика","category":"Академическое","rating":6}],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4}],"parentId":"edu-ivy-league-university","parentTitle":"Университет Лиги Плюща"},{"id":"edu-ivy-league-university-computer-science","stage":"education","title":"Компьютерные науки","cost":80,"years":4,"fixed":{"attrs":{"charisma":1,"logic":1,"willpower":1},"skills":{"Компьютеры":1,"Этикет":1,"Проницательность":1},"groups":{"Электроника":1},"specs":{},"knowledge":[{"name":"Дизайн Матрицы","category":"Академическое","rating":5}],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4}],"parentId":"edu-ivy-league-university","parentTitle":"Университет Лиги Плюща"},{"id":"edu-ivy-league-university-engineering","stage":"education","title":"Инженерия","cost":80,"years":4,"fixed":{"attrs":{"charisma":1,"logic":1,"willpower":1},"skills":{"Компьютеры":1,"Этикет":1,"Проницательность":1,"Химия":1,"Промышленная Механика":1},"groups":{},"specs":{},"knowledge":[{"name":"Инженерия","category":"Академическое","rating":6}],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4}],"parentId":"edu-ivy-league-university","parentTitle":"Университет Лиги Плюща"},{"id":"edu-ivy-league-university-law","stage":"education","title":"Право","cost":80,"years":4,"fixed":{"attrs":{"charisma":1,"logic":1,"willpower":1},"skills":{"Компьютеры":1,"Этикет":1,"Проницательность":1,"Переговоры":1,"Выступление":1},"groups":{},"specs":{},"knowledge":[{"name":"Закон","category":"Академическое","rating":6}],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4}],"parentId":"edu-ivy-league-university","parentTitle":"Университет Лиги Плюща"},{"id":"edu-ivy-league-university-magic","stage":"education","title":"Магия","cost":80,"years":4,"fixed":{"attrs":{"charisma":1,"logic":1,"willpower":1},"skills":{"Компьютеры":1,"Этикет":1,"Проницательность":1},"groups":{"Волшебство":1},"specs":{},"knowledge":[],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4},{"id":"c2","type":"knowledge","label":"Академические знания: выберите предмет (+5)","category":"Академическое","amount":5,"options":["Магическая теория","Метапланы"]}],"parentId":"edu-ivy-league-university","parentTitle":"Университет Лиги Плюща"},{"id":"edu-ivy-league-university-mathematics","stage":"education","title":"Математика","cost":80,"years":4,"fixed":{"attrs":{"charisma":1,"logic":1,"willpower":1},"skills":{"Компьютеры":1,"Этикет":2,"Проницательность":1,"Софт":1},"groups":{},"specs":{},"knowledge":[{"name":"Математика","category":"Академическое","rating":6}],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4}],"parentId":"edu-ivy-league-university","parentTitle":"Университет Лиги Плюща"},{"id":"edu-ivy-league-university-medicine","stage":"education","title":"Медицина","cost":80,"years":4,"fixed":{"attrs":{"charisma":1,"logic":1,"willpower":1},"skills":{"Компьютеры":1,"Этикет":1,"Проницательность":1},"groups":{"Биотех":1},"specs":{},"knowledge":[{"name":"Медицина","category":"Академическое","rating":5}],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4}],"parentId":"edu-ivy-league-university","parentTitle":"Университет Лиги Плюща"},{"id":"edu-ivy-league-university-natural-sciences","stage":"education","title":"Естественные науки","cost":80,"years":4,"fixed":{"attrs":{"charisma":1,"logic":1,"willpower":1},"skills":{"Компьютеры":2,"Этикет":1,"Проницательность":1,"Софт":1},"groups":{},"specs":{},"knowledge":[],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4},{"id":"c2","type":"knowledge","label":"Академические знания: выберите предмет (+6)","category":"Академическое","amount":6,"options":["Химия","Физика","Биология"]}],"parentId":"edu-ivy-league-university","parentTitle":"Университет Лиги Плюща"},{"id":"edu-ivy-league-university-art","stage":"education","title":"Искусство","cost":80,"years":4,"fixed":{"attrs":{"charisma":1,"logic":1,"willpower":1},"skills":{"Компьютеры":1,"Этикет":1,"Проницательность":1,"Умелец":2},"groups":{},"specs":{},"knowledge":[{"name":"История искусств","category":"Академическое","rating":4}],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4}],"parentId":"edu-ivy-league-university","parentTitle":"Университет Лиги Плюща"},{"id":"edu-ivy-league-university-history","stage":"education","title":"История","cost":80,"years":4,"fixed":{"attrs":{"charisma":1,"logic":1,"willpower":1},"skills":{"Компьютеры":2,"Этикет":1,"Проницательность":1,"Софт":1},"groups":{},"specs":{},"knowledge":[{"name":"История","category":"Академическое","rating":6}],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4}],"parentId":"edu-ivy-league-university","parentTitle":"Университет Лиги Плюща"},{"id":"edu-ivy-league-university-languages","stage":"education","title":"Языки","cost":80,"years":4,"fixed":{"attrs":{"charisma":1,"logic":1,"willpower":1},"skills":{"Компьютеры":1,"Этикет":2,"Проницательность":1},"groups":{},"specs":{},"knowledge":[],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4},{"id":"c2","type":"language","label":"Язык: Любое (+4)","amount":4},{"id":"c3","type":"language","label":"Язык: Любое (+2) · выбор 1","amount":2},{"id":"c4","type":"language","label":"Язык: Любое (+2) · выбор 2","amount":2}],"parentId":"edu-ivy-league-university","parentTitle":"Университет Лиги Плюща"},{"id":"edu-ivy-league-university-literature","stage":"education","title":"Литература","cost":80,"years":4,"fixed":{"attrs":{"charisma":1,"logic":1,"willpower":1},"skills":{"Компьютеры":1,"Этикет":1,"Проницательность":1,"Умелец":1},"groups":{},"specs":{"Умелец":"Письмо"},"knowledge":[{"name":"Литература","category":"Академическое","rating":4}],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4}],"parentId":"edu-ivy-league-university","parentTitle":"Университет Лиги Плюща"},{"id":"edu-ivy-league-university-metahumanities","stage":"education","title":"Метагуманитарные науки","cost":80,"years":4,"fixed":{"attrs":{"charisma":1,"logic":1,"willpower":1},"skills":{"Компьютеры":1,"Этикет":1,"Проницательность":1},"groups":{},"specs":{},"knowledge":[],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4},{"id":"pool","type":"knowledgePool","label":"Академические знания: древние языки / философия / религия","category":"Академическое","total":10,"min":2,"max":9,"requireAll":true,"requireCount":0,"items":["Древний язык","Философия","Религия"],"hint":"минимум по 2 ранга на каждый предмет"}],"parentId":"edu-ivy-league-university","parentTitle":"Университет Лиги Плюща"},{"id":"edu-ivy-league-university-social-sciences","stage":"education","title":"Общественные науки","cost":80,"years":4,"fixed":{"attrs":{"charisma":1,"logic":1,"willpower":1},"skills":{"Компьютеры":1,"Этикет":1,"Проницательность":1},"groups":{},"specs":{},"knowledge":[],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4},{"id":"pool","type":"knowledgePool","label":"Академические знания: социология / психология / археология / криминология / политология","category":"Академическое","total":10,"min":0,"max":6,"requireAll":false,"requireCount":3,"items":["Социология","Психология","Археология","Криминология","Политология"],"hint":"не более 6 рангов на предмет, минимум в 3 предметах"}],"parentId":"edu-ivy-league-university","parentTitle":"Университет Лиги Плюща"},{"id":"edu-military-academy-architecture","stage":"education","title":"Архитектура","cost":115,"years":4,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":2,"Лидерство":1,"Навигация":1,"Плавание":1,"Безоружный Бой":1,"Умелец":0,"Промышленная Механика":1},"groups":{"Огнестрельное оружие":1},"specs":{"Умелец":"Рисование"},"knowledge":[{"name":"Военная история","category":"Академическое","rating":2},{"name":"Армия","category":"Профессиональное","rating":3},{"name":"Здания","category":"Академическое","rating":5}],"languages":[],"qualities":[{"name":"Воинское звание","karma":20,"polarity":"positive"}]},"choices":[],"parentId":"edu-military-academy","parentTitle":"Военная академия"},{"id":"edu-military-academy-business","stage":"education","title":"Бизнес","cost":115,"years":4,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Лидерство":1,"Навигация":1,"Плавание":1,"Безоружный Бой":1,"Обман":1,"Этикет":1,"Переговоры":2},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Военная история","category":"Академическое","rating":2},{"name":"Армия","category":"Профессиональное","rating":3},{"name":"Экономика","category":"Академическое","rating":5}],"languages":[],"qualities":[{"name":"Воинское звание","karma":20,"polarity":"positive"}]},"choices":[],"parentId":"edu-military-academy","parentTitle":"Военная академия"},{"id":"edu-military-academy-computer-science","stage":"education","title":"Компьютерные науки","cost":115,"years":4,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Лидерство":1,"Навигация":1,"Плавание":1,"Безоружный Бой":1,"Кибербой":1,"Хакинг":1},"groups":{"Огнестрельное оружие":1,"Электроника":1},"specs":{},"knowledge":[{"name":"Военная история","category":"Академическое","rating":2},{"name":"Армия","category":"Профессиональное","rating":3},{"name":"Дизайн Матрицы","category":"Академическое","rating":6}],"languages":[],"qualities":[{"name":"Воинское звание","karma":20,"polarity":"positive"}]},"choices":[],"parentId":"edu-military-academy","parentTitle":"Военная академия"},{"id":"edu-military-academy-engineering","stage":"education","title":"Инженерия","cost":115,"years":4,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Лидерство":1,"Навигация":1,"Плавание":1,"Безоружный Бой":1,"Химия":1,"Железо":1,"Промышленная Механика":2},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Военная история","category":"Академическое","rating":2},{"name":"Армия","category":"Профессиональное","rating":3},{"name":"Инженерия","category":"Академическое","rating":5}],"languages":[],"qualities":[{"name":"Воинское звание","karma":20,"polarity":"positive"}]},"choices":[],"parentId":"edu-military-academy","parentTitle":"Военная академия"},{"id":"edu-military-academy-law","stage":"education","title":"Право","cost":115,"years":4,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Лидерство":1,"Навигация":1,"Плавание":1,"Безоружный Бой":1,"Этикет":1,"Переговоры":2,"Выступление":1},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Военная история","category":"Академическое","rating":2},{"name":"Армия","category":"Профессиональное","rating":3},{"name":"Закон","category":"Академическое","rating":5}],"languages":[],"qualities":[{"name":"Воинское звание","karma":20,"polarity":"positive"}]},"choices":[],"parentId":"edu-military-academy","parentTitle":"Военная академия"},{"id":"edu-military-academy-magic","stage":"education","title":"Магия","cost":115,"years":4,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Лидерство":1,"Навигация":1,"Плавание":1,"Безоружный Бой":1},"groups":{"Огнестрельное оружие":1,"Волшебство":1},"specs":{},"knowledge":[{"name":"Военная история","category":"Академическое","rating":2},{"name":"Армия","category":"Профессиональное","rating":3}],"languages":[],"qualities":[{"name":"Воинское звание","karma":20,"polarity":"positive"}]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: выберите предмет (+5)","category":"Академическое","amount":5,"options":["Магическая теория","Метапланы"]}],"parentId":"edu-military-academy","parentTitle":"Военная академия"},{"id":"edu-military-academy-mathematics","stage":"education","title":"Математика","cost":115,"years":4,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Лидерство":1,"Навигация":1,"Плавание":1,"Безоружный Бой":1,"Компьютеры":1,"Этикет":1,"Софт":2},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Военная история","category":"Академическое","rating":2},{"name":"Армия","category":"Профессиональное","rating":3},{"name":"Математика","category":"Академическое","rating":5}],"languages":[],"qualities":[{"name":"Воинское звание","karma":20,"polarity":"positive"}]},"choices":[],"parentId":"edu-military-academy","parentTitle":"Военная академия"},{"id":"edu-military-academy-medicine","stage":"education","title":"Медицина","cost":115,"years":4,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Лидерство":1,"Навигация":1,"Плавание":1,"Безоружный Бой":1,"Химия":1},"groups":{"Огнестрельное оружие":1,"Биотех":2},"specs":{},"knowledge":[{"name":"Военная история","category":"Академическое","rating":2},{"name":"Армия","category":"Профессиональное","rating":3},{"name":"Медицина","category":"Академическое","rating":6}],"languages":[],"qualities":[{"name":"Воинское звание","karma":20,"polarity":"positive"}]},"choices":[],"parentId":"edu-military-academy","parentTitle":"Военная академия"},{"id":"edu-military-academy-natural-sciences","stage":"education","title":"Естественные науки","cost":115,"years":4,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":2,"Лидерство":1,"Навигация":1,"Плавание":1,"Безоружный Бой":1,"Компьютеры":1,"Софт":2},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Военная история","category":"Академическое","rating":2},{"name":"Армия","category":"Профессиональное","rating":3}],"languages":[],"qualities":[{"name":"Воинское звание","karma":20,"polarity":"positive"}]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: выберите предмет (+5)","category":"Академическое","amount":5,"options":["Химия","Физика","Биология"]}],"parentId":"edu-military-academy","parentTitle":"Военная академия"},{"id":"edu-military-academy-art","stage":"education","title":"Искусство","cost":115,"years":4,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Лидерство":1,"Навигация":1,"Плавание":1,"Безоружный Бой":1,"Умелец":3},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Военная история","category":"Академическое","rating":2},{"name":"Армия","category":"Профессиональное","rating":3},{"name":"История искусств","category":"Академическое","rating":3}],"languages":[],"qualities":[{"name":"Воинское звание","karma":20,"polarity":"positive"}]},"choices":[],"parentId":"edu-military-academy","parentTitle":"Военная академия"},{"id":"edu-military-academy-history","stage":"education","title":"История","cost":115,"years":4,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Лидерство":1,"Навигация":1,"Плавание":1,"Безоружный Бой":1,"Компьютеры":1,"Софт":2},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Военная история","category":"Академическое","rating":2},{"name":"Армия","category":"Профессиональное","rating":3}],"languages":[],"qualities":[{"name":"Воинское звание","karma":20,"polarity":"positive"}]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Национальная или мировая история (+5)","category":"Академическое","amount":5}],"parentId":"edu-military-academy","parentTitle":"Военная академия"},{"id":"edu-military-academy-languages","stage":"education","title":"Языки","cost":115,"years":4,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Лидерство":1,"Навигация":1,"Плавание":1,"Безоружный Бой":1,"Этикет":1,"Переговоры":1},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Военная история","category":"Академическое","rating":2},{"name":"Армия","category":"Профессиональное","rating":3}],"languages":[],"qualities":[{"name":"Воинское звание","karma":20,"polarity":"positive"}]},"choices":[{"id":"c1","type":"language","label":"Язык: Любое (+6)","amount":6},{"id":"c2","type":"language","label":"Язык: Любое (+5)","amount":5}],"parentId":"edu-military-academy","parentTitle":"Военная академия"},{"id":"edu-military-academy-literature","stage":"education","title":"Литература","cost":115,"years":4,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Лидерство":1,"Навигация":1,"Плавание":1,"Безоружный Бой":1,"Умелец":1,"Компьютеры":1},"groups":{"Огнестрельное оружие":1},"specs":{"Умелец":"Письмо"},"knowledge":[{"name":"Военная история","category":"Академическое","rating":2},{"name":"Армия","category":"Профессиональное","rating":3},{"name":"Литература","category":"Академическое","rating":5}],"languages":[],"qualities":[{"name":"Воинское звание","karma":20,"polarity":"positive"}]},"choices":[],"parentId":"edu-military-academy","parentTitle":"Военная академия"},{"id":"edu-military-academy-metahumanities","stage":"education","title":"Метагуманитарные науки","cost":115,"years":4,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Лидерство":1,"Навигация":1,"Плавание":1,"Безоружный Бой":1,"Компьютеры":1},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Военная история","category":"Академическое","rating":2},{"name":"Армия","category":"Профессиональное","rating":3}],"languages":[],"qualities":[{"name":"Воинское звание","karma":20,"polarity":"positive"}]},"choices":[{"id":"pool","type":"knowledgePool","label":"Академические знания: древние языки / философия / религия","category":"Академическое","total":13,"min":0,"max":7,"requireAll":true,"requireCount":0,"items":["Древний язык","Философия","Религия"],"hint":"не более 7 рангов на предмет"}],"parentId":"edu-military-academy","parentTitle":"Военная академия"},{"id":"edu-military-academy-social-sciences","stage":"education","title":"Общественные науки","cost":115,"years":4,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Лидерство":1,"Навигация":1,"Плавание":1,"Безоружный Бой":1,"Компьютеры":1},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Военная история","category":"Академическое","rating":2},{"name":"Армия","category":"Профессиональное","rating":3}],"languages":[],"qualities":[{"name":"Воинское звание","karma":20,"polarity":"positive"}]},"choices":[{"id":"pool","type":"knowledgePool","label":"Академические знания: социология / психология / археология / криминология / политология","category":"Академическое","total":13,"min":0,"max":6,"requireAll":false,"requireCount":0,"items":["Социология","Психология","Археология","Криминология","Политология"],"hint":"не более 6 рангов на предмет"}],"parentId":"edu-military-academy","parentTitle":"Военная академия"},{"id":"edu-state-university-architecture","stage":"education","title":"Архитектура","cost":65,"years":4,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Компьютеры":1,"Проницательность":1,"Этикет":1,"Умелец":1,"Первая Помощь":1,"Промышленная Механика":1},"groups":{},"specs":{"Умелец":"Рисование"},"knowledge":[{"name":"Здания","category":"Академическое","rating":5}],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4}],"parentId":"edu-state-university","parentTitle":"Государственный университет"},{"id":"edu-state-university-business","stage":"education","title":"Бизнес","cost":65,"years":4,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Компьютеры":1,"Проницательность":1,"Этикет":2,"Обман":1,"Переговоры":2},"groups":{},"specs":{},"knowledge":[{"name":"Экономика","category":"Академическое","rating":5}],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4}],"parentId":"edu-state-university","parentTitle":"Государственный университет"},{"id":"edu-state-university-computer-science","stage":"education","title":"Компьютерные науки","cost":65,"years":4,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Компьютеры":1,"Проницательность":1,"Этикет":1,"Кибербой":1,"Хакинг":1},"groups":{"Электроника":1},"specs":{},"knowledge":[{"name":"Дизайн Матрицы","category":"Академическое","rating":6}],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4}],"parentId":"edu-state-university","parentTitle":"Государственный университет"},{"id":"edu-state-university-engineering","stage":"education","title":"Инженерия","cost":65,"years":4,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Компьютеры":1,"Проницательность":1,"Этикет":1,"Химия":1,"Железо":1,"Промышленная Механика":2},"groups":{},"specs":{},"knowledge":[{"name":"Инженерия","category":"Академическое","rating":5}],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4}],"parentId":"edu-state-university","parentTitle":"Государственный университет"},{"id":"edu-state-university-law","stage":"education","title":"Право","cost":65,"years":4,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Компьютеры":1,"Проницательность":1,"Этикет":2,"Переговоры":2,"Выступление":1},"groups":{},"specs":{},"knowledge":[{"name":"Закон","category":"Академическое","rating":5}],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4}],"parentId":"edu-state-university","parentTitle":"Государственный университет"},{"id":"edu-state-university-magic","stage":"education","title":"Магия","cost":65,"years":4,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Компьютеры":1,"Проницательность":1,"Этикет":1},"groups":{"Волшебство":1},"specs":{},"knowledge":[],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4},{"id":"c2","type":"knowledge","label":"Академические знания: выберите предмет (+5)","category":"Академическое","amount":5,"options":["Магическая теория","Метапланы"]}],"parentId":"edu-state-university","parentTitle":"Государственный университет"},{"id":"edu-state-university-mathematics","stage":"education","title":"Математика","cost":65,"years":4,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Компьютеры":2,"Проницательность":1,"Этикет":2,"Софт":2},"groups":{},"specs":{},"knowledge":[{"name":"Математика","category":"Академическое","rating":5}],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4}],"parentId":"edu-state-university","parentTitle":"Государственный университет"},{"id":"edu-state-university-medicine","stage":"education","title":"Медицина","cost":65,"years":4,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Компьютеры":1,"Проницательность":1,"Этикет":1,"Химия":1},"groups":{"Биотех":2},"specs":{},"knowledge":[{"name":"Медицина","category":"Академическое","rating":6}],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4}],"parentId":"edu-state-university","parentTitle":"Государственный университет"},{"id":"edu-state-university-natural-sciences","stage":"education","title":"Естественные науки","cost":65,"years":4,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Компьютеры":2,"Проницательность":1,"Этикет":1,"Первая Помощь":1,"Софт":2},"groups":{},"specs":{},"knowledge":[],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4},{"id":"c2","type":"knowledge","label":"Академические знания: выберите предмет (+5)","category":"Академическое","amount":5,"options":["Химия","Физика","Биология"]}],"parentId":"edu-state-university","parentTitle":"Государственный университет"},{"id":"edu-state-university-art","stage":"education","title":"Искусство","cost":65,"years":4,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Компьютеры":1,"Проницательность":1,"Этикет":1,"Умелец":3},"groups":{},"specs":{},"knowledge":[{"name":"История искусств","category":"Академическое","rating":3}],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4}],"parentId":"edu-state-university","parentTitle":"Государственный университет"},{"id":"edu-state-university-history","stage":"education","title":"История","cost":65,"years":4,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Компьютеры":2,"Проницательность":1,"Этикет":1,"Софт":2},"groups":{},"specs":{},"knowledge":[],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4},{"id":"c2","type":"knowledge","label":"Академические знания: Национальная или мировая история (+5)","category":"Академическое","amount":5}],"parentId":"edu-state-university","parentTitle":"Государственный университет"},{"id":"edu-state-university-languages","stage":"education","title":"Языки","cost":65,"years":4,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Компьютеры":1,"Проницательность":1,"Этикет":2,"Переговоры":1},"groups":{},"specs":{},"knowledge":[],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4},{"id":"c2","type":"language","label":"Язык: Любое (+6)","amount":6},{"id":"c3","type":"language","label":"Язык: Любое (+5)","amount":5}],"parentId":"edu-state-university","parentTitle":"Государственный университет"},{"id":"edu-state-university-literature","stage":"education","title":"Литература","cost":65,"years":4,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Компьютеры":2,"Проницательность":1,"Этикет":1,"Умелец":1,"Преподавание":1},"groups":{},"specs":{"Умелец":"Письмо"},"knowledge":[{"name":"Литература","category":"Академическое","rating":5}],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4}],"parentId":"edu-state-university","parentTitle":"Государственный университет"},{"id":"edu-state-university-metahumanities","stage":"education","title":"Метагуманитарные науки","cost":65,"years":4,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Компьютеры":2,"Проницательность":1,"Этикет":1},"groups":{},"specs":{},"knowledge":[],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4},{"id":"pool","type":"knowledgePool","label":"Академические знания: древние языки / философия / религия","category":"Академическое","total":13,"min":0,"max":6,"requireAll":true,"requireCount":0,"items":["Древний язык","Философия","Религия"],"hint":"не более 6 рангов на предмет"}],"parentId":"edu-state-university","parentTitle":"Государственный университет"},{"id":"edu-state-university-social-sciences","stage":"education","title":"Общественные науки","cost":65,"years":4,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Компьютеры":2,"Проницательность":1,"Этикет":1},"groups":{},"specs":{},"knowledge":[],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+4)","category":"Академическое","amount":4},{"id":"pool","type":"knowledgePool","label":"Академические знания: социология / психология / археология / криминология / политология","category":"Академическое","total":13,"min":0,"max":6,"requireAll":false,"requireCount":0,"items":["Социология","Психология","Археология","Криминология","Политология"],"hint":"не более 6 рангов на предмет"}],"parentId":"edu-state-university","parentTitle":"Государственный университет"},{"id":"edu-trade-technical-school-architect","stage":"education","title":"Архитектор","cost":40,"years":2,"fixed":{"attrs":{"logic":1},"skills":{"Компьютеры":1,"Гимнастика":2,"Проницательность":1,"Первая Помощь":1,"Промышленная Механика":1},"groups":{},"specs":{},"knowledge":[{"name":"Здания","category":"Профессиональное","rating":6}],"languages":[],"qualities":[]},"choices":[],"parentId":"edu-trade-technical-school","parentTitle":"Профессиональное училище"},{"id":"edu-trade-technical-school-fashion-designer","stage":"education","title":"Модельер","cost":40,"years":2,"fixed":{"attrs":{"logic":1},"skills":{"Компьютеры":1,"Гимнастика":2,"Проницательность":1,"Умелец":1},"groups":{},"specs":{"Умелец":"Мода"},"knowledge":[{"name":"Мода","category":"Профессиональное","rating":4}],"languages":[],"qualities":[]},"choices":[],"parentId":"edu-trade-technical-school","parentTitle":"Профессиональное училище"},{"id":"edu-trade-technical-school-graphic-designer","stage":"education","title":"Графический дизайнер","cost":40,"years":2,"fixed":{"attrs":{"logic":1},"skills":{"Компьютеры":1,"Гимнастика":2,"Проницательность":1,"Умелец":1},"groups":{},"specs":{"Умелец":"Рисование"},"knowledge":[{"name":"Корпоративные логотипы","category":"Профессиональное","rating":4}],"languages":[],"qualities":[]},"choices":[],"parentId":"edu-trade-technical-school","parentTitle":"Профессиональное училище"},{"id":"edu-trade-technical-school-journalist","stage":"education","title":"Журналист","cost":40,"years":2,"fixed":{"attrs":{"logic":1},"skills":{"Компьютеры":1,"Гимнастика":2,"Проницательность":1,"Обман":1,"Этикет":1,"Переговоры":1},"groups":{},"specs":{},"knowledge":[{"name":"Политика","category":"Профессиональное","rating":4}],"languages":[],"qualities":[]},"choices":[],"parentId":"edu-trade-technical-school","parentTitle":"Профессиональное училище"},{"id":"edu-trade-technical-school-lawyer","stage":"education","title":"Юрист","cost":40,"years":2,"fixed":{"attrs":{"logic":1},"skills":{"Компьютеры":1,"Гимнастика":2,"Проницательность":1,"Этикет":1,"Переговоры":1,"Выступление":1},"groups":{},"specs":{},"knowledge":[{"name":"Закон","category":"Профессиональное","rating":4}],"languages":[],"qualities":[]},"choices":[],"parentId":"edu-trade-technical-school","parentTitle":"Профессиональное училище"},{"id":"edu-trade-technical-school-mechanic","stage":"education","title":"Механик","cost":40,"years":2,"fixed":{"attrs":{"logic":1},"skills":{"Компьютеры":1,"Гимнастика":2,"Проницательность":1,"Первая Помощь":2},"groups":{"Инженерия":1},"specs":{},"knowledge":[{"name":"Механика","category":"Профессиональное","rating":3}],"languages":[],"qualities":[]},"choices":[],"parentId":"edu-trade-technical-school","parentTitle":"Профессиональное училище"},{"id":"edu-trade-technical-school-media-studies","stage":"education","title":"Медиаведение","cost":40,"years":2,"fixed":{"attrs":{"logic":1},"skills":{"Компьютеры":1,"Гимнастика":2,"Проницательность":1,"Этикет":1,"Переговоры":1},"groups":{},"specs":{},"knowledge":[{"name":"Трид-шоу","category":"Профессиональное","rating":6}],"languages":[],"qualities":[]},"choices":[],"parentId":"edu-trade-technical-school","parentTitle":"Профессиональное училище"},{"id":"edu-trade-technical-school-nurse","stage":"education","title":"Медсестра","cost":40,"years":2,"fixed":{"attrs":{"logic":1},"skills":{"Компьютеры":1,"Гимнастика":2,"Проницательность":1,"Этикет":1},"groups":{"Биотех":1},"specs":{},"knowledge":[{"name":"Медицина","category":"Профессиональное","rating":3}],"languages":[],"qualities":[]},"choices":[],"parentId":"edu-trade-technical-school","parentTitle":"Профессиональное училище"},{"id":"edu-trade-technical-school-tradesman","stage":"education","title":"Ремесленник","cost":40,"years":2,"fixed":{"attrs":{"logic":1},"skills":{"Компьютеры":1,"Гимнастика":2,"Проницательность":1,"Автомеханика":1,"Первая Помощь":1,"Промышленная Механика":1},"groups":{},"specs":{},"knowledge":[{"name":"Сделай сам","category":"Профессиональное","rating":4}],"languages":[],"qualities":[]},"choices":[],"parentId":"edu-trade-technical-school","parentTitle":"Профессиональное училище"},{"id":"edu-trade-technical-school-divinity-school-seminary","stage":"education","title":"Духовная семинария","cost":40,"years":2,"fixed":{"attrs":{"logic":1},"skills":{"Компьютеры":1,"Гимнастика":2,"Проницательность":1,"Этикет":1,"Переговоры":1,"Выступление":1},"groups":{},"specs":{},"knowledge":[],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Древний язык (+2)","category":"Академическое","amount":2},{"id":"c2","type":"knowledge","label":"Академические знания: Религия (+5)","category":"Академическое","amount":5}],"parentId":"edu-trade-technical-school","parentTitle":"Профессиональное училище"},{"id":"edu-trade-technical-school-divinity-school-dropout","stage":"education","title":"Недоучившийся в семинарии","cost":40,"years":2,"fixed":{"attrs":{"logic":1},"skills":{"Компьютеры":1,"Гимнастика":2,"Проницательность":1,"Выступление":1},"groups":{},"specs":{},"knowledge":[],"languages":[],"qualities":[{"name":"Циник","karma":6,"polarity":"positive"}]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Религия (+4)","category":"Академическое","amount":4},{"id":"c2","type":"knowledge","label":"Академические знания: Древний язык (+2)","category":"Академическое","amount":2}],"parentId":"edu-trade-technical-school","parentTitle":"Профессиональное училище"},{"id":"edu-trade-technical-school-counseling-behavioral-therapy","stage":"education","title":"Консультирование и поведенческая терапия","cost":40,"years":2,"fixed":{"attrs":{"logic":1},"skills":{"Компьютеры":1,"Гимнастика":2,"Проницательность":1,"Этикет":1,"Переговоры":1},"groups":{},"specs":{},"knowledge":[{"name":"Психология","category":"Профессиональное","rating":4}],"languages":[],"qualities":[]},"choices":[],"parentId":"edu-trade-technical-school","parentTitle":"Профессиональное училище"}],
  career: [{"id":"career-bounty-hunter","stage":"career","title":"Охотник за головами","cost":100,"years":4,"fixed":{"attrs":{"body":1,"willpower":1,"intuition":1},"skills":{"Первая Помощь":1,"Запугивание":1,"Длинноствольное Оружие":1,"Проницательность":1,"Пистолеты":1,"Выживание":1,"Выслеживание":1},"groups":{"Атлетика":1,"Ближний Бой":1},"specs":{},"knowledge":[{"name":"Процедуры Lone Star","category":"Уличное","rating":3},{"name":"Притоны","category":"Уличное","rating":3}],"languages":[],"qualities":[]},"choices":[]},{"id":"career-celebrity","stage":"career","title":"Знаменитость","cost":100,"years":4,"fixed":{"attrs":{"charisma":1},"skills":{"Обман":1,"Искусство Побега":1},"groups":{},"specs":{},"knowledge":[],"languages":[],"qualities":[{"name":"Известность","karma":8,"polarity":"positive"}]},"choices":[{"id":"c1","type":"attr","label":"Выберите атрибут (+1) · выбор 1","amount":1,"options":["body","agility","reaction","strength","logic","intuition","willpower"]},{"id":"c2","type":"attr","label":"Выберите атрибут (+1) · выбор 2","amount":1,"options":["body","agility","reaction","strength","logic","intuition","willpower"]},{"id":"c3","type":"knowledge","label":"Профессиональные знания: выберите предмет (+3)","category":"Профессиональное","amount":3,"options":["Спорт","Музыка","Кино"]},{"id":"skillPool","type":"skillPool","label":"6 очков на любые умения, подходящие для вашей области знаменитости (не более 3 рангов на умение)","total":6,"max":3}]},{"id":"career-combat-correspondent","stage":"career","title":"Военный корреспондент","cost":100,"years":4,"fixed":{"attrs":{"charisma":1,"willpower":1},"skills":{"Навигация":1,"Переговоры":2,"Проницательность":2,"Выживание":1},"groups":{"Электроника":2},"specs":{},"knowledge":[{"name":"Журналистика","category":"Профессиональное","rating":5}],"languages":[],"qualities":[{"name":"Отважный","karma":10,"polarity":"positive"}]},"choices":[{"id":"c1","type":"language","label":"Язык: Любое (+3)","amount":3},{"id":"c2","type":"language","label":"Язык: Любое (+1)","amount":1}]},{"id":"career-corporate-company-man","stage":"career","title":"Человек корпорации","cost":100,"years":4,"fixed":{"attrs":{"logic":1,"intuition":1},"skills":{"Этикет":1,"Подрыв":2,"Пилотирование Наземных Машин":2,"Скрытность":3,"Безоружный Бой":2},"groups":{"Огнестрельное оружие":3},"specs":{},"knowledge":[],"languages":[],"qualities":[{"name":"Ограниченный корпоративный ГРЕх","karma":15,"polarity":"negative"}]},"choices":[{"id":"c1","type":"knowledge","label":"Профессиональные знания: Корпорация (+3)","category":"Профессиональное","amount":3}],"parentId":"career-corporate","parentTitle":"Корпоративный работник"},{"id":"career-corporate-hacker-decker","stage":"career","title":"Хакер/Декер","cost":100,"years":4,"fixed":{"attrs":{"logic":1,"intuition":1},"skills":{"Этикет":1,"Первая Помощь":2},"groups":{"Взлом":2,"Электроника":3},"specs":{},"knowledge":[{"name":"Физика","category":"Академическое","rating":3},{"name":"Дизайн матричной безопасности","category":"Профессиональное","rating":6}],"languages":[],"qualities":[{"name":"Ограниченный корпоративный ГРЕх","karma":15,"polarity":"negative"}]},"choices":[{"id":"c1","type":"knowledge","label":"Профессиональные знания: Корпорация (+3)","category":"Профессиональное","amount":3}],"parentId":"career-corporate","parentTitle":"Корпоративный работник"},{"id":"career-corporate-security-guard","stage":"career","title":"Охранник","cost":100,"years":4,"fixed":{"attrs":{"logic":1,"intuition":1},"skills":{"Этикет":1,"Проницательность":2},"groups":{"Атлетика":2,"Ближний Бой":2,"Огнестрельное оружие":2},"specs":{},"knowledge":[{"name":"Процедуры безопасности","category":"Профессиональное","rating":5},{"name":"Полицейские процедуры","category":"Профессиональное","rating":4}],"languages":[],"qualities":[{"name":"Ограниченный корпоративный ГРЕх","karma":15,"polarity":"negative"}]},"choices":[{"id":"c1","type":"knowledge","label":"Профессиональные знания: Корпорация (+3)","category":"Профессиональное","amount":3}],"parentId":"career-corporate","parentTitle":"Корпоративный работник"},{"id":"career-corporate-security-rigger","stage":"career","title":"Охранник-риггер","cost":100,"years":4,"fixed":{"attrs":{"logic":1,"intuition":1},"skills":{"Этикет":1,"Артиллерия":3,"Проницательность":2,"Пилотирование Воздушных Судов":2,"Пилотирование Шагателей":2,"Пилотирование Наземных Машин":3},"groups":{"Электроника":2},"specs":{},"knowledge":[{"name":"Дроны","category":"Профессиональное","rating":3}],"languages":[],"qualities":[{"name":"Ограниченный корпоративный ГРЕх","karma":15,"polarity":"negative"}]},"choices":[{"id":"c1","type":"knowledge","label":"Профессиональные знания: Корпорация (+3)","category":"Профессиональное","amount":3}],"parentId":"career-corporate","parentTitle":"Корпоративный работник"},{"id":"career-corporate-wage-mage","stage":"career","title":"Корпоративный маг","cost":100,"years":4,"fixed":{"attrs":{"logic":1,"intuition":1},"skills":{"Этикет":1,"Аркана":2,"Чувствование":3,"Астральный Бой":2},"groups":{"Призывание":2,"Зачарование":1,"Волшебство":2},"specs":{},"knowledge":[{"name":"Магическое право","category":"Профессиональное","rating":1}],"languages":[],"qualities":[{"name":"Ограниченный корпоративный ГРЕх","karma":15,"polarity":"negative"}]},"choices":[{"id":"c1","type":"knowledge","label":"Профессиональные знания: Корпорация (+3)","category":"Профессиональное","amount":3}],"parentId":"career-corporate","parentTitle":"Корпоративный работник"},{"id":"career-corporate-wage-slave","stage":"career","title":"Наёмный работник","cost":100,"years":4,"fixed":{"attrs":{"logic":1,"intuition":1,"charisma":1,"willpower":1},"skills":{"Этикет":3,"Обман":1,"Переговоры":2},"groups":{},"specs":{},"knowledge":[{"name":"Администрирование","category":"Профессиональное","rating":6}],"languages":[],"qualities":[{"name":"Ограниченный корпоративный ГРЕх","karma":15,"polarity":"negative"}]},"choices":[{"id":"c1","type":"knowledge","label":"Профессиональные знания: Корпорация (+3)","category":"Профессиональное","amount":3}],"parentId":"career-corporate","parentTitle":"Корпоративный работник"},{"id":"career-covert-operations","stage":"career","title":"Тайные операции","cost":100,"years":4,"fixed":{"attrs":{"intuition":1,"willpower":1},"skills":{"Химия":1,"Обман":1,"Искусство Побега":1,"Этикет":1,"Гимнастика":1,"Навигация":1,"Проницательность":1,"Пистолеты":1,"Скрытность":2,"Выживание":1,"Безоружный Бой":1},"groups":{},"specs":{},"knowledge":[{"name":"Кодексы","category":"Профессиональное","rating":2}],"languages":[],"qualities":[{"name":"Соколиный глаз","karma":3,"polarity":"positive"},{"name":"Плохая связь","karma":8,"polarity":"positive"}]},"choices":[{"id":"c1","type":"language","label":"Язык: Любое (+3)","amount":3},{"id":"c2","type":"knowledge","label":"Профессиональные знания: Любое (+3)","category":"Профессиональное","amount":3},{"id":"c3","type":"knowledge","label":"Уличные знания: Город (+3)","category":"Уличное","amount":3}]},{"id":"career-drifter","stage":"career","title":"Бродяга","cost":100,"years":4,"fixed":{"attrs":{},"skills":{"Обман":2,"Искусство Побега":1,"Переговоры":1,"Бег":1,"Скрытность":1,"Выживание":2,"Плавание":1,"Безоружный Бой":1},"groups":{},"specs":{},"knowledge":[{"name":"Серый рынок","category":"Уличное","rating":3},{"name":"Чёрный рынок","category":"Уличное","rating":3}],"languages":[],"qualities":[{"name":"Высокая болевая устойчивость","karma":7,"polarity":"positive"},{"name":"Чувство направления","karma":3,"polarity":"positive"}]},"choices":[{"id":"c1","type":"attr","label":"Выберите атрибут (+1) · выбор 1","amount":1,"options":["body","agility","reaction","strength","willpower","logic","intuition","charisma"]},{"id":"c2","type":"attr","label":"Выберите атрибут (+1) · выбор 2","amount":1,"options":["body","agility","reaction","strength","willpower","logic","intuition","charisma"]},{"id":"c3","type":"knowledge","label":"Уличные знания: Город (+5)","category":"Уличное","amount":5},{"id":"c4","type":"knowledge","label":"Уличные знания: Любое (+3)","category":"Уличное","amount":3}]},{"id":"career-ganger","stage":"career","title":"Бандит","cost":100,"years":4,"fixed":{"attrs":{"body":1,"strength":1},"skills":{"Клинки":3,"Подрыв":1,"Искусство Побега":1,"Тяжёлое Оружие":1,"Выживание":1,"Проницательность":1,"Пилотирование Наземных Машин":1,"Бег":1},"groups":{"Взлом":1,"Электроника":1,"Огнестрельное оружие":2,"Незаметность":1},"specs":{},"knowledge":[],"languages":[],"qualities":[{"name":"Криминальный ГРЕх","karma":10,"polarity":"negative"}]},"choices":[]},{"id":"career-government-agent","stage":"career","title":"Государственный агент","cost":100,"years":4,"fixed":{"attrs":{"intuition":1,"reaction":1},"skills":{"Первая Помощь":1,"Пистолеты":2,"Проницательность":3,"Пилотирование Наземных Машин":1,"Бег":1,"Выслеживание":1},"groups":{"Влияние":2},"specs":{},"knowledge":[{"name":"Правительственные процедуры","category":"Профессиональное","rating":5},{"name":"Полицейские протоколы","category":"Профессиональное","rating":5},{"name":"Национальные угрозы","category":"Профессиональное","rating":4}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[]},{"id":"career-law-enforcement-beat-cop","stage":"career","title":"Патрульный","cost":100,"years":4,"fixed":{"attrs":{"body":1,"reaction":1,"willpower":1},"skills":{"Дубинки":1,"Этикет":1,"Первая Помощь":1,"Лидерство":1,"Проницательность":1,"Пистолеты":1,"Запугивание":2,"Навигация":1,"Пилотирование Наземных Машин":1},"groups":{},"specs":{},"knowledge":[{"name":"Полицейские процедуры","category":"Профессиональное","rating":3}],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Профессиональные знания: Город (+5)","category":"Профессиональное","amount":5}],"parentId":"career-law-enforcement","parentTitle":"Правоохранительные органы"},{"id":"career-law-enforcement-cyber-crime","stage":"career","title":"Киберпреступность","cost":100,"years":4,"fixed":{"attrs":{"body":1,"reaction":1,"willpower":1},"skills":{"Дубинки":1,"Этикет":1,"Первая Помощь":1,"Лидерство":1,"Проницательность":1,"Пистолеты":1},"groups":{"Взлом":1,"Электроника":1},"specs":{},"knowledge":[{"name":"Полицейские процедуры","category":"Профессиональное","rating":3},{"name":"Матричные преступники","category":"Профессиональное","rating":5}],"languages":[],"qualities":[]},"choices":[],"parentId":"career-law-enforcement","parentTitle":"Правоохранительные органы"},{"id":"career-law-enforcement-cyber-division","stage":"career","title":"Кибер-дивизион","cost":100,"years":4,"fixed":{"attrs":{"body":1,"reaction":1,"willpower":1},"skills":{"Дубинки":1,"Этикет":1,"Первая Помощь":1,"Лидерство":1,"Проницательность":1,"Пистолеты":1,"Кибертехнология":1,"Тяжёлое Оружие":2,"Безоружный Бой":1},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Полицейские процедуры","category":"Профессиональное","rating":3}],"languages":[],"qualities":[]},"choices":[],"parentId":"career-law-enforcement","parentTitle":"Правоохранительные органы"},{"id":"career-law-enforcement-mage-division","stage":"career","title":"Магический дивизион","cost":100,"years":4,"fixed":{"attrs":{"body":1,"reaction":1,"willpower":1},"skills":{"Дубинки":1,"Этикет":1,"Первая Помощь":1,"Лидерство":1,"Проницательность":1,"Пистолеты":1,"Аркана":1,"Чувствование":2},"groups":{"Волшебство":1},"specs":{},"knowledge":[{"name":"Полицейские процедуры","category":"Профессиональное","rating":3},{"name":"Магические угрозы","category":"Профессиональное","rating":2}],"languages":[],"qualities":[]},"choices":[],"parentId":"career-law-enforcement","parentTitle":"Правоохранительные органы"},{"id":"career-law-enforcement-rigger","stage":"career","title":"Риггер","cost":100,"years":4,"fixed":{"attrs":{"body":1,"reaction":1,"willpower":1},"skills":{"Дубинки":1,"Этикет":1,"Первая Помощь":1,"Лидерство":1,"Проницательность":1,"Пистолеты":1,"Автомеханика":1,"Артиллерия":1,"Пилотирование Воздушных Судов":1,"Пилотирование Шагателей":1,"Пилотирование Наземных Машин":2},"groups":{},"specs":{},"knowledge":[{"name":"Полицейские процедуры","category":"Профессиональное","rating":3},{"name":"Дроны","category":"Профессиональное","rating":1}],"languages":[],"qualities":[]},"choices":[],"parentId":"career-law-enforcement","parentTitle":"Правоохранительные органы"},{"id":"career-law-enforcement-swat-team","stage":"career","title":"Группа СВАТ","cost":100,"years":4,"fixed":{"attrs":{"body":1,"reaction":1,"willpower":1},"skills":{"Дубинки":1,"Этикет":1,"Первая Помощь":1,"Лидерство":1,"Проницательность":1,"Пистолеты":1,"Оружейник":1,"Гимнастика":1,"Метательное Оружие":2},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Полицейские процедуры","category":"Профессиональное","rating":3}],"languages":[],"qualities":[]},"choices":[],"parentId":"career-law-enforcement","parentTitle":"Правоохранительные органы"},{"id":"career-organized-crime","stage":"career","title":"Организованная преступность","cost":100,"years":4,"fixed":{"attrs":{},"skills":{"Клинки":1,"Обман":2,"Подрыв":1,"Искусство Побега":1,"Этикет":1,"Подделка":1,"Железо":1,"Запугивание":2,"Лидерство":1,"Переговоры":1,"Проницательность":2,"Пилотирование Наземных Машин":1,"Безоружный Бой":2},"groups":{"Огнестрельное оружие":3,"Незаметность":1},"specs":{},"knowledge":[],"languages":[],"qualities":[{"name":"Приближённый","karma":5,"polarity":"positive"},{"name":"Криминальный ГРЕх","karma":10,"polarity":"negative"}]},"choices":[{"id":"c1","type":"knowledge","label":"Уличные знания: Синдикат (+4)","category":"Уличное","amount":4},{"id":"c2","type":"knowledge","label":"Уличные знания: Город (+3)","category":"Уличное","amount":3}]},{"id":"career-political-activist","stage":"career","title":"Политический активист","cost":100,"years":4,"fixed":{"attrs":{"charisma":1,"willpower":1},"skills":{"Обман":1,"Маскировка":1,"Этикет":2,"Подделка":2,"Преподавание":1,"Лидерство":2,"Переговоры":2,"Ловкость Рук":2,"Проницательность":2,"Пилотирование Наземных Машин":1,"Пистолеты":2},"groups":{},"specs":{},"knowledge":[{"name":"Полицейские процедуры","category":"Уличное","rating":3}],"languages":[],"qualities":[{"name":"Криминальный ГРЕх","karma":10,"polarity":"negative"}]},"choices":[{"id":"c1","type":"knowledge","label":"Уличные знания: Город (+3)","category":"Уличное","amount":3},{"id":"c2","type":"knowledge","label":"Занимательные знания: Политклуб (+4)","category":"Занимательное","amount":4}]},{"id":"career-postgraduate-studies","stage":"career","title":"Аспирантура","cost":100,"years":4,"fixed":{"attrs":{"logic":1,"intuition":1,"charisma":1},"skills":{"Преподавание":2},"groups":{},"specs":{},"knowledge":[],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Специализация (+2)","category":"Академическое","amount":2},{"id":"c2","type":"knowledge","label":"Академические знания: Любое (+2)","category":"Академическое","amount":2},{"id":"skillPool","type":"skillPool","label":"10 очков на умения из вашего модуля образования (не более 4 дополнительных рангов в одно умение)","total":10,"max":4}]},{"id":"career-private-investigator-detective","stage":"career","title":"Частный детектив","cost":100,"years":4,"fixed":{"attrs":{"intuition":1,"logic":1,"willpower":1},"skills":{"Первая Помощь":1,"Проницательность":2,"Пистолеты":2,"Пилотирование Наземных Машин":1,"Выслеживание":1,"Безоружный Бой":1},"groups":{"Атлетика":1,"Влияние":1},"specs":{},"knowledge":[{"name":"Полицейские процедуры","category":"Уличное","rating":3}],"languages":[],"qualities":[{"name":"В долгах","karma":5,"polarity":"negative"}]},"choices":[{"id":"c1","type":"knowledge","label":"Уличные знания: Город (+2)","category":"Уличное","amount":2}]},{"id":"career-regular-job","stage":"career","title":"Обычная работа","cost":100,"years":4,"fixed":{"attrs":{"charisma":1,"logic":1,"willpower":1},"skills":{"Лидерство":1,"Этикет":1,"Переговоры":1},"groups":{},"specs":{},"knowledge":[],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Профессиональные знания: Работа (+1)","category":"Профессиональное","amount":1},{"id":"c2","type":"knowledge","label":"Профессиональные знания: Работа (+2)","category":"Профессиональное","amount":2},{"id":"c3","type":"knowledge","label":"Занимательные знания: Любое (+1)","category":"Занимательное","amount":1},{"id":"skillPool","type":"skillPool","label":"6 очков на профессиональные умения, связанные с вашей работой (не более 3 рангов на умение)","total":6,"max":3}]},{"id":"career-shadow-work-shadowrunner-face","stage":"career","title":"Лицо","cost":100,"years":4,"fixed":{"attrs":{"body":1,"charisma":1},"skills":{"Обман":1,"Запугивание":1,"Проницательность":1,"Пилотирование Наземных Машин":1,"Пистолеты":1},"groups":{"Влияние":3},"specs":{},"knowledge":[],"languages":[],"qualities":[{"name":"Первое впечатление","karma":11,"polarity":"positive"}]},"choices":[],"parentId":"career-shadow-work-shadowrunner","parentTitle":"Теневая работа (бегущий)"},{"id":"career-shadow-work-shadowrunner-decker","stage":"career","title":"Декер","cost":100,"years":4,"fixed":{"attrs":{"body":1,"intuition":1},"skills":{"Подделка":1,"Проницательность":1,"Пистолеты":1},"groups":{"Взлом":2,"Электроника":2},"specs":{},"knowledge":[{"name":"Процедуры матричной безопасности","category":"Уличное","rating":4}],"languages":[],"qualities":[{"name":"Кодсингер","karma":10,"polarity":"positive"}]},"choices":[],"parentId":"career-shadow-work-shadowrunner","parentTitle":"Теневая работа (бегущий)"},{"id":"career-shadow-work-shadowrunner-smuggler","stage":"career","title":"Контрабандист","cost":100,"years":4,"fixed":{"attrs":{"body":1},"skills":{"Радиоэлектронная Война":2,"Этикет":1,"Артиллерия":2,"Навигация":1,"Переговоры":1,"Проницательность":2,"Пилотирование Воздушных Судов":2,"Пилотирование Наземных Машин":2,"Пилотирование Водных":2,"Пистолеты":1,"Скрытность":1},"groups":{},"specs":{},"knowledge":[{"name":"Тактика пограничной стражи","category":"Уличное","rating":6},{"name":"Явочные квартиры контрабандистов","category":"Уличное","rating":6},{"name":"Маршруты контрабандистов","category":"Уличное","rating":6}],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"skill","label":"Выберите умение (+2)","amount":2,"options":["Аэромеханика","Автомеханика","Морская Механика"]}],"parentId":"career-shadow-work-shadowrunner","parentTitle":"Теневая работа (бегущий)"},{"id":"career-shadow-work-shadowrunner-street-samurai","stage":"career","title":"Уличный самурай","cost":100,"years":4,"fixed":{"attrs":{"body":1,"agility":1,"reaction":1},"skills":{"Клинки":2,"Тяжёлое Оружие":1,"Переговоры":1,"Проницательность":2,"Пилотирование Наземных Машин":1,"Скрытность":1,"Безоружный Бой":1},"groups":{"Атлетика":1,"Огнестрельное оружие":2},"specs":{},"knowledge":[{"name":"Явочные квартиры","category":"Уличное","rating":3}],"languages":[],"qualities":[{"name":"Кодекс чести","karma":15,"polarity":"negative"}]},"choices":[],"parentId":"career-shadow-work-shadowrunner","parentTitle":"Теневая работа (бегущий)"},{"id":"career-shadow-work-shadowrunner-weapon-specialist","stage":"career","title":"Специалист по оружию","cost":100,"years":4,"fixed":{"attrs":{"body":1},"skills":{"Стрельба из лука":1,"Оружейник":3,"Химия":2,"Подрыв":1,"Тяжёлое Оружие":1,"Переговоры":1,"Метательное Оружие":1},"groups":{"Ближний Бой":2,"Огнестрельное оружие":2},"specs":{},"knowledge":[{"name":"Дизайн клинков","category":"Профессиональное","rating":4},{"name":"Дизайн оружия","category":"Профессиональное","rating":5},{"name":"Оружейные факты","category":"Занимательное","rating":3}],"languages":[],"qualities":[]},"choices":[],"parentId":"career-shadow-work-shadowrunner","parentTitle":"Теневая работа (бегущий)"},{"id":"career-street-magic-aspected-magician","stage":"career","title":"Аспектный маг","cost":100,"years":4,"fixed":{"attrs":{"willpower":1},"skills":{"Аркана":2,"Чувствование":2,"Клинки":1,"Первая Помощь":1,"Выживание":1},"groups":{},"specs":{},"knowledge":[{"name":"Магическая безопасность","category":"Профессиональное","rating":3},{"name":"Тактика малых групп","category":"Профессиональное","rating":2},{"name":"Магическая теория","category":"Уличное","rating":1}],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"group","label":"Выберите группу умений (+1)","amount":1,"options":["Зачарование","Призывание","Волшебство"]}],"parentId":"career-street-magic","parentTitle":"Уличная магия"},{"id":"career-street-magic-occult-investigator","stage":"career","title":"Оккультный следователь","cost":100,"years":4,"fixed":{"attrs":{"willpower":1},"skills":{"Аркана":1,"Чувствование":3,"Замочник":1,"Проницательность":3,"Пистолеты":1,"Выслеживание":2},"groups":{"Призывание":1,"Влияние":1,"Волшебство":2},"specs":{},"knowledge":[{"name":"Судмедэкспертиза","category":"Профессиональное","rating":5}],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Уличные знания: Город (+4)","category":"Уличное","amount":4}],"parentId":"career-street-magic","parentTitle":"Уличная магия"},{"id":"career-street-magic-eco-shaman","stage":"career","title":"Эко-шаман","cost":100,"years":4,"fixed":{"attrs":{"willpower":1},"skills":{"Чувствование":2,"Астральный Бой":2,"Подрыв":1,"Этикет":1,"Первая Помощь":1,"Подделка":2,"Проницательность":2,"Пистолеты":1},"groups":{"Призывание":2,"Волшебство":2},"specs":{},"knowledge":[{"name":"Право мегакорпораций","category":"Уличное","rating":5},{"name":"Магическая теория","category":"Уличное","rating":3}],"languages":[],"qualities":[]},"choices":[],"parentId":"career-street-magic","parentTitle":"Уличная магия"},{"id":"career-street-magic-street-mage","stage":"career","title":"Уличный маг","cost":100,"years":4,"fixed":{"attrs":{"willpower":1},"skills":{"Чувствование":2,"Клинки":1,"Ловкость Рук":1,"Проницательность":1,"Скрытность":1,"Выживание":1},"groups":{"Призывание":2,"Волшебство":2},"specs":{},"knowledge":[{"name":"Благотворительные приюты","category":"Уличное","rating":5}],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Уличные знания: Город (+4)","category":"Уличное","amount":4}],"parentId":"career-street-magic","parentTitle":"Уличная магия"},{"id":"career-street-magic-street-shaman","stage":"career","title":"Уличный шаман","cost":100,"years":4,"fixed":{"attrs":{"willpower":1},"skills":{"Чувствование":2,"Клинки":1,"Ловкость Рук":1,"Проницательность":1,"Скрытность":1,"Выживание":1},"groups":{"Призывание":3,"Волшебство":2},"specs":{},"knowledge":[{"name":"Благотворительные приюты","category":"Уличное","rating":5}],"languages":[],"qualities":[]},"choices":[{"id":"c1","type":"knowledge","label":"Уличные знания: Разрастание (+4)","category":"Уличное","amount":4}],"parentId":"career-street-magic","parentTitle":"Уличная магия"},{"id":"career-street-magic-talismonger","stage":"career","title":"Талисманщик","cost":100,"years":4,"fixed":{"attrs":{"willpower":1},"skills":{"Чувствование":3,"Химия":1,"Этикет":2,"Первая Помощь":1,"Переговоры":2,"Пистолеты":1},"groups":{"Зачарование":3},"specs":{},"knowledge":[{"name":"Телесма","category":"Профессиональное","rating":5},{"name":"Алхимия","category":"Профессиональное","rating":5}],"languages":[],"qualities":[]},"choices":[],"parentId":"career-street-magic","parentTitle":"Уличная магия"},{"id":"career-terrorist","stage":"career","title":"Террорист","cost":100,"years":4,"fixed":{"attrs":{"logic":1,"willpower":1},"skills":{"Обман":1,"Подрыв":3,"Маскировка":2,"Лидерство":2,"Ловкость Рук":2,"Проницательность":2,"Пилотирование Наземных Машин":1},"groups":{"Огнестрельное оружие":2},"specs":{},"knowledge":[{"name":"Полицейские процедуры","category":"Уличное","rating":2}],"languages":[],"qualities":[{"name":"Криминальный ГРЕх","karma":10,"polarity":"negative"}]},"choices":[{"id":"c1","type":"knowledge","label":"Уличные знания: Город (+3)","category":"Уличное","amount":3}]},{"id":"career-think-tank","stage":"career","title":"Мозговой центр","cost":100,"years":4,"fixed":{"attrs":{"willpower":1,"logic":2},"skills":{"Этикет":2},"groups":{},"specs":{},"knowledge":[],"languages":[],"qualities":[{"name":"Аналитический Ум","karma":5,"polarity":"positive"}]},"choices":[{"id":"c1","type":"knowledge","label":"Академические знания: Любое (+6)","category":"Академическое","amount":6},{"id":"c2","type":"knowledge","label":"Академические знания: Любое (+3) · выбор 1","category":"Академическое","amount":3},{"id":"c3","type":"knowledge","label":"Академические знания: Любое (+3) · выбор 2","category":"Академическое","amount":3}]},{"id":"service-tour-of-duty-mercenary-air-force","stage":"career","title":"Военно-воздушные силы","cost":100,"years":5,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Навигация":1,"Аэромеханика":1,"Оружейник":1,"Клинки":1,"Свободное Падение":1,"Артиллерия":1,"Пилотирование Воздушных Судов":2,"Выживание":1},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Иностранные армии","category":"Профессиональное","rating":3}],"languages":[],"qualities":[]},"choices":[],"parentId":"service-tour-of-duty-mercenary","parentTitle":"Служба (Наёмник)"},{"id":"service-tour-of-duty-mercenary-army","stage":"career","title":"Армия","cost":100,"years":5,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Навигация":1,"Оружейник":1,"Клинки":1,"Свободное Падение":1,"Тяжёлое Оружие":1,"Пилотирование Наземных Машин":1,"Бег":1,"Выживание":1,"Плавание":1,"Метательное Оружие":1},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Иностранные армии","category":"Профессиональное","rating":3}],"languages":[],"qualities":[]},"choices":[],"parentId":"service-tour-of-duty-mercenary","parentTitle":"Служба (Наёмник)"},{"id":"service-tour-of-duty-mercenary-engineering-corps","stage":"career","title":"Инженерные войска","cost":100,"years":5,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Навигация":1,"Оружейник":2,"Подрыв":1,"Артиллерия":1},"groups":{"Огнестрельное оружие":1,"Инженерия":1},"specs":{},"knowledge":[{"name":"Иностранные армии","category":"Профессиональное","rating":3},{"name":"Военный транспорт","category":"Профессиональное","rating":3}],"languages":[],"qualities":[]},"choices":[],"parentId":"service-tour-of-duty-mercenary","parentTitle":"Служба (Наёмник)"},{"id":"service-tour-of-duty-mercenary-mage-corps","stage":"career","title":"Корпус магов","cost":100,"years":5,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Навигация":1,"Чувствование":2,"Аркана":1},"groups":{"Огнестрельное оружие":1,"Призывание":1,"Волшебство":1},"specs":{},"knowledge":[{"name":"Иностранные армии","category":"Профессиональное","rating":3}],"languages":[],"qualities":[]},"choices":[],"parentId":"service-tour-of-duty-mercenary","parentTitle":"Служба (Наёмник)"},{"id":"service-tour-of-duty-mercenary-medical-corps","stage":"career","title":"Медицинский корпус","cost":100,"years":5,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Навигация":1},"groups":{"Огнестрельное оружие":1,"Биотех":2},"specs":{},"knowledge":[{"name":"Иностранные армии","category":"Профессиональное","rating":3}],"languages":[],"qualities":[]},"choices":[],"parentId":"service-tour-of-duty-mercenary","parentTitle":"Служба (Наёмник)"},{"id":"service-tour-of-duty-mercenary-navy","stage":"career","title":"Военно-морской флот","cost":100,"years":5,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Навигация":1,"Оружейник":1,"Клинки":1,"Артиллерия":1,"Проницательность":1,"Пилотирование Водных":2,"Выживание":1,"Плавание":1},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Иностранные армии","category":"Профессиональное","rating":3}],"languages":[],"qualities":[]},"choices":[],"parentId":"service-tour-of-duty-mercenary","parentTitle":"Служба (Наёмник)"},{"id":"service-tour-of-duty-mercenary-rigger-corps","stage":"career","title":"Корпус риггеров","cost":100,"years":5,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Навигация":1,"Артиллерия":2,"Радиоэлектронная Война":2,"Пилотирование Воздушных Судов":1,"Пилотирование Шагателей":1,"Пилотирование Наземных Машин":1},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Иностранные армии","category":"Профессиональное","rating":3}],"languages":[],"qualities":[]},"choices":[],"parentId":"service-tour-of-duty-mercenary","parentTitle":"Служба (Наёмник)"},{"id":"service-tour-of-duty-mercenary-special-forces","stage":"career","title":"Спецназ","cost":100,"years":5,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Навигация":1,"Оружейник":1,"Клинки":1,"Подрыв":1,"Свободное Падение":1,"Проницательность":1,"Пилотирование Наземных Машин":1,"Пилотирование Водных":1,"Скрытность":1,"Выживание":1},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Иностранные армии","category":"Профессиональное","rating":3}],"languages":[],"qualities":[]},"choices":[],"parentId":"service-tour-of-duty-mercenary","parentTitle":"Служба (Наёмник)"},{"id":"service-tour-of-duty-nan-air-force","stage":"career","title":"Военно-воздушные силы","cost":100,"years":5,"fixed":{"attrs":{"body":1,"strength":1,"intuition":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1,"Клинки":1,"Свободное Падение":1,"Артиллерия":1,"Пилотирование Воздушных Судов":2,"Выживание":1,"Выслеживание":1},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Войска ГКА","category":"Профессиональное","rating":3}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-nan","parentTitle":"Служба (ГКА)"},{"id":"service-tour-of-duty-nan-army","stage":"career","title":"Армия","cost":100,"years":5,"fixed":{"attrs":{"body":1,"strength":1,"intuition":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1,"Оружейник":1,"Клинки":1,"Тяжёлое Оружие":1,"Пилотирование Наземных Машин":1,"Выживание":2,"Метательное Оружие":1},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Войска ГКА","category":"Профессиональное","rating":3}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-nan","parentTitle":"Служба (ГКА)"},{"id":"service-tour-of-duty-nan-engineering-corps","stage":"career","title":"Инженерные войска","cost":100,"years":5,"fixed":{"attrs":{"body":1,"strength":1,"intuition":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1,"Оружейник":2,"Подрыв":1,"Артиллерия":1},"groups":{"Огнестрельное оружие":1,"Инженерия":1},"specs":{},"knowledge":[{"name":"Войска ГКА","category":"Профессиональное","rating":3}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-nan","parentTitle":"Служба (ГКА)"},{"id":"service-tour-of-duty-nan-mage-corps","stage":"career","title":"Корпус магов","cost":100,"years":5,"fixed":{"attrs":{"body":1,"strength":1,"intuition":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1,"Чувствование":1,"Клинки":1,"Выживание":1},"groups":{"Огнестрельное оружие":1,"Призывание":1,"Волшебство":1},"specs":{},"knowledge":[{"name":"Войска ГКА","category":"Профессиональное","rating":3}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-nan","parentTitle":"Служба (ГКА)"},{"id":"service-tour-of-duty-nan-medical-corps","stage":"career","title":"Медицинский корпус","cost":100,"years":5,"fixed":{"attrs":{"body":1,"strength":1,"intuition":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1},"groups":{"Огнестрельное оружие":1,"Биотех":2},"specs":{},"knowledge":[{"name":"Войска ГКА","category":"Профессиональное","rating":3}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-nan","parentTitle":"Служба (ГКА)"},{"id":"service-tour-of-duty-nan-navy","stage":"career","title":"Военно-морской флот","cost":100,"years":5,"fixed":{"attrs":{"body":1,"strength":1,"intuition":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1,"Оружейник":1,"Клинки":1,"Артиллерия":1,"Пилотирование Водных":1,"Выживание":2,"Плавание":1},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Войска ГКА","category":"Профессиональное","rating":3}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-nan","parentTitle":"Служба (ГКА)"},{"id":"service-tour-of-duty-nan-rigger-corps","stage":"career","title":"Корпус риггеров","cost":100,"years":5,"fixed":{"attrs":{"body":1,"strength":1,"intuition":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1,"Стрельба из лука":1,"Клинки":1,"Радиоэлектронная Война":1,"Артиллерия":1,"Пилотирование Воздушных Судов":1,"Пилотирование Шагателей":1,"Пилотирование Наземных Машин":1,"Выживание":1},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Войска ГКА","category":"Профессиональное","rating":3}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-nan","parentTitle":"Служба (ГКА)"},{"id":"service-tour-of-duty-nan-special-forces","stage":"career","title":"Спецназ","cost":100,"years":5,"fixed":{"attrs":{"body":1,"strength":1,"intuition":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1,"Оружейник":1,"Клинки":1,"Подрыв":1,"Свободное Падение":1,"Пилотирование Наземных Машин":1,"Пилотирование Водных":1,"Выживание":1,"Скрытность":1},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Войска ГКА","category":"Профессиональное","rating":3}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-nan","parentTitle":"Служба (ГКА)"},{"id":"service-tour-of-duty-tir-tairngire-air-force","stage":"career","title":"Военно-воздушные силы","cost":100,"years":5,"fixed":{"attrs":{"agility":1,"strength":1,"reaction":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1,"Оружейник":1,"Клинки":1,"Свободное Падение":1,"Артиллерия":1,"Пилотирование Воздушных Судов":2,"Выживание":1},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Миротворцы","category":"Профессиональное","rating":4}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-tir-tairngire","parentTitle":"Служба (Тир Тейгирн)"},{"id":"service-tour-of-duty-tir-tairngire-border-patrol","stage":"career","title":"Пограничная стража","cost":100,"years":5,"fixed":{"attrs":{"agility":1,"strength":1,"charisma":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1,"Оружейник":1,"Клинки":1,"Тяжёлое Оружие":1,"Проницательность":1,"Пилотирование Наземных Машин":1,"Скрытность":1,"Плавание":1,"Выживание":1,"Метательное Оружие":1},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Миротворцы","category":"Профессиональное","rating":4}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-tir-tairngire","parentTitle":"Служба (Тир Тейгирн)"},{"id":"service-tour-of-duty-tir-tairngire-engineering-corps","stage":"career","title":"Инженерные войска","cost":100,"years":5,"fixed":{"attrs":{"agility":1,"strength":1,"logic":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1,"Оружейник":2,"Подрыв":1,"Артиллерия":1},"groups":{"Огнестрельное оружие":1,"Инженерия":1},"specs":{},"knowledge":[{"name":"Миротворцы","category":"Профессиональное","rating":4},{"name":"Военный транспорт Тир Тейгирн","category":"Профессиональное","rating":3}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-tir-tairngire","parentTitle":"Служба (Тир Тейгирн)"},{"id":"service-tour-of-duty-tir-tairngire-ghosts","stage":"career","title":"Призраки","cost":100,"years":5,"fixed":{"attrs":{"agility":1,"strength":1,"willpower":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1,"Оружейник":1,"Клинки":1,"Подрыв":1,"Свободное Падение":1,"Проницательность":1,"Пилотирование Наземных Машин":1,"Пилотирование Водных":1,"Скрытность":1,"Выживание":1},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Миротворцы","category":"Профессиональное","rating":4}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-tir-tairngire","parentTitle":"Служба (Тир Тейгирн)"},{"id":"service-tour-of-duty-tir-tairngire-mage-corps","stage":"career","title":"Корпус магов","cost":100,"years":5,"fixed":{"attrs":{"agility":1,"strength":1,"logic":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1,"Аркана":1,"Чувствование":2},"groups":{"Огнестрельное оружие":1,"Призывание":1,"Волшебство":1},"specs":{},"knowledge":[{"name":"Миротворцы","category":"Профессиональное","rating":4}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-tir-tairngire","parentTitle":"Служба (Тир Тейгирн)"},{"id":"service-tour-of-duty-tir-tairngire-medical-corps","stage":"career","title":"Медицинский корпус","cost":100,"years":5,"fixed":{"attrs":{"agility":1,"strength":1,"logic":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1},"groups":{"Огнестрельное оружие":1,"Биотех":2},"specs":{},"knowledge":[{"name":"Миротворцы","category":"Профессиональное","rating":4}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-tir-tairngire","parentTitle":"Служба (Тир Тейгирн)"},{"id":"service-tour-of-duty-tir-tairngire-navy","stage":"career","title":"Военно-морской флот","cost":100,"years":5,"fixed":{"attrs":{"agility":1,"strength":1,"body":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1,"Клинки":1,"Артиллерия":1,"Пилотирование Водных":2,"Оружейник":1,"Проницательность":1,"Выживание":1,"Плавание":1},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Миротворцы","category":"Профессиональное","rating":4}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-tir-tairngire","parentTitle":"Служба (Тир Тейгирн)"},{"id":"service-tour-of-duty-tir-tairngire-netwatch","stage":"career","title":"Netwatch","cost":100,"years":5,"fixed":{"attrs":{"agility":1,"strength":1,"intuition":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1,"Проницательность":1},"groups":{"Огнестрельное оружие":1,"Взлом":1,"Электроника":1},"specs":{},"knowledge":[{"name":"Миротворцы","category":"Профессиональное","rating":4},{"name":"Матричные угрозы","category":"Профессиональное","rating":6}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-tir-tairngire","parentTitle":"Служба (Тир Тейгирн)"},{"id":"service-tour-of-duty-tir-tairngire-peace-keepers","stage":"career","title":"Миротворцы","cost":100,"years":5,"fixed":{"attrs":{"agility":1,"strength":1,"body":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1,"Оружейник":1,"Клинки":1,"Дубинки":1,"Свободное Падение":1,"Тяжёлое Оружие":1,"Пилотирование Наземных Машин":1,"Проницательность":1,"Выживание":1,"Метательное Оружие":1},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Миротворцы","category":"Профессиональное","rating":4}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-tir-tairngire","parentTitle":"Служба (Тир Тейгирн)"},{"id":"service-tour-of-duty-tir-tairngire-rigger-corp","stage":"career","title":"Корпус риггеров","cost":100,"years":5,"fixed":{"attrs":{"agility":1,"strength":1,"reaction":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1,"Радиоэлектронная Война":2,"Артиллерия":2,"Пилотирование Воздушных Судов":1,"Пилотирование Шагателей":1,"Пилотирование Наземных Машин":1},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Миротворцы","category":"Профессиональное","rating":4}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-tir-tairngire","parentTitle":"Служба (Тир Тейгирн)"},{"id":"service-tour-of-duty-ucas-cas-and-cfs-air-force","stage":"career","title":"Военно-воздушные силы","cost":100,"years":5,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1,"Оружейник":2,"Клинки":1,"Свободное Падение":1,"Артиллерия":1,"Пилотирование Воздушных Судов":2,"Выживание":1},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Армия","category":"Профессиональное","rating":4}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-ucas-cas-and-cfs","parentTitle":"Служба (СКАШ, КАШ и КФС)"},{"id":"service-tour-of-duty-ucas-cas-and-cfs-army","stage":"career","title":"Армия","cost":100,"years":5,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1,"Оружейник":1,"Клинки":1,"Свободное Падение":1,"Тяжёлое Оружие":1,"Пилотирование Наземных Машин":1,"Выживание":1,"Метательное Оружие":2},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Армия","category":"Профессиональное","rating":4}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-ucas-cas-and-cfs","parentTitle":"Служба (СКАШ, КАШ и КФС)"},{"id":"service-tour-of-duty-ucas-cas-and-cfs-engineering-corps","stage":"career","title":"Инженерные войска","cost":100,"years":5,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1,"Оружейник":2,"Подрыв":1,"Артиллерия":1},"groups":{"Огнестрельное оружие":1,"Инженерия":1},"specs":{},"knowledge":[{"name":"Армия","category":"Профессиональное","rating":4},{"name":"Военный транспорт","category":"Профессиональное","rating":5}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-ucas-cas-and-cfs","parentTitle":"Служба (СКАШ, КАШ и КФС)"},{"id":"service-tour-of-duty-ucas-cas-and-cfs-mage-corps","stage":"career","title":"Корпус магов","cost":100,"years":5,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1,"Чувствование":2,"Проницательность":1},"groups":{"Огнестрельное оружие":1,"Призывание":1,"Волшебство":1},"specs":{},"knowledge":[{"name":"Армия","category":"Профессиональное","rating":4}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-ucas-cas-and-cfs","parentTitle":"Служба (СКАШ, КАШ и КФС)"},{"id":"service-tour-of-duty-ucas-cas-and-cfs-medical-corps","stage":"career","title":"Медицинский корпус","cost":100,"years":5,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1},"groups":{"Огнестрельное оружие":1,"Биотех":2},"specs":{},"knowledge":[{"name":"Армия","category":"Профессиональное","rating":4},{"name":"Медицина","category":"Профессиональное","rating":3}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-ucas-cas-and-cfs","parentTitle":"Служба (СКАШ, КАШ и КФС)"},{"id":"service-tour-of-duty-ucas-cas-and-cfs-navy","stage":"career","title":"Военно-морской флот","cost":100,"years":5,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1,"Оружейник":1,"Клинки":1,"Артиллерия":2,"Пилотирование Водных":2,"Выживание":1,"Плавание":1},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Армия","category":"Профессиональное","rating":4}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-ucas-cas-and-cfs","parentTitle":"Служба (СКАШ, КАШ и КФС)"},{"id":"service-tour-of-duty-ucas-cas-and-cfs-rigger-corps","stage":"career","title":"Корпус риггеров","cost":100,"years":5,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1,"Радиоэлектронная Война":2,"Артиллерия":2,"Пилотирование Воздушных Судов":1,"Пилотирование Шагателей":1,"Пилотирование Наземных Машин":1},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Армия","category":"Профессиональное","rating":4}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-ucas-cas-and-cfs","parentTitle":"Служба (СКАШ, КАШ и КФС)"},{"id":"service-tour-of-duty-ucas-cas-and-cfs-special-forces","stage":"career","title":"Спецназ","cost":100,"years":5,"fixed":{"attrs":{"body":1,"reaction":1,"strength":1},"skills":{"Первая Помощь":1,"Навигация":1,"Безоружный Бой":1,"Оружейник":1,"Клинки":1,"Подрыв":1,"Свободное Падение":1,"Проницательность":1,"Пилотирование Наземных Машин":1,"Пилотирование Водных":1,"Скрытность":1,"Выживание":1,"Выслеживание":1},"groups":{"Огнестрельное оружие":1},"specs":{},"knowledge":[{"name":"Армия","category":"Профессиональное","rating":4}],"languages":[],"qualities":[{"name":"ГРЕшник","karma":5,"polarity":"negative"}]},"choices":[],"parentId":"service-tour-of-duty-ucas-cas-and-cfs","parentTitle":"Служба (СКАШ, КАШ и КФС)"}]
};
