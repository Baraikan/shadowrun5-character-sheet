"""Builds the offline game catalog from the supplied Russian rulebooks.

Only game options and short numeric facts are shipped. Long prose, artwork and
the PDFs themselves stay outside the web application.
"""

from __future__ import annotations

import json
import math
import re
from pathlib import Path


HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
LAYOUT = HERE / "_layout"

ATTRS = ["body", "agility", "reaction", "strength", "willpower", "logic", "intuition", "charisma"]
ATTR_LABELS = {
    "body": "Тело",
    "agility": "Ловкость",
    "reaction": "Реакция",
    "strength": "Сила",
    "willpower": "Сила Воли",
    "logic": "Логика",
    "intuition": "Интуиция",
    "charisma": "Харизма",
}

SOURCES = {
    "sr5": {"title": "Shadowrun 5: Основные правила", "short": "ОКП SR5", "accent": "#c8ff3f"},
    "rg": {"title": "Run & Gun", "short": "Run & Gun", "accent": "#ff6b3d"},
    "r5": {"title": "Rigger 5.0", "short": "Rigger 5.0", "accent": "#38d9ff"},
    "sg": {"title": "Street Grimoire", "short": "Street Grimoire", "accent": "#bf7cff"},
    "cf": {"title": "Chrome Flesh", "short": "Chrome Flesh", "accent": "#ffcf4a"},
    "dt": {"title": "Data Trails", "short": "Data Trails", "accent": "#59f5d0"},
    "rf": {"title": "Run Faster", "short": "Run Faster", "accent": "#ff7eb6"},
}


def fix_legacy_page(text: str) -> str:
    """Undo CP1251 bytes that a legacy translation left decoded as Latin-1."""
    high_latin = sum(0x80 <= ord(char) <= 0xFF for char in text)
    cyrillic = sum(0x400 <= ord(char) <= 0x4FF for char in text)
    if high_latin > 30 and high_latin > cyrillic:
        chars = []
        for char in text:
            if 0x80 <= ord(char) <= 0xFF:
                try:
                    chars.append(char.encode("latin-1").decode("cp1251"))
                except UnicodeError:
                    chars.append(char)
            else:
                chars.append(char)
        return "".join(chars)
    return text


def load_layout() -> dict[tuple[str, int], str]:
    pages: dict[tuple[str, int], str] = {}
    for path in sorted(LAYOUT.glob("*.txt")):
        stem = path.name.split("__", 1)[0]
        text = path.read_text(encoding="utf-8")
        parts = re.split(r"\n===== PDF PAGE (\d+) =====\n", text)
        for index in range(1, len(parts), 2):
            number = int(parts[index])
            value = parts[index + 1]
            if "Run_Faster" in stem:
                value = fix_legacy_page(value)
            pages[(stem, number)] = value
    return pages


PAGES = load_layout()


def layout(stem: str, start: int, end: int) -> dict[int, str]:
    missing = [number for number in range(start, end + 1) if (stem, number) not in PAGES]
    if missing:
        raise RuntimeError(f"Missing layout pages: {stem} {missing}")
    return {number: PAGES[(stem, number)] for number in range(start, end + 1)}


def cells_of(line: str) -> list[str]:
    return [cell.strip() for cell in re.split(r"\s{2,}", line.strip()) if cell.strip()]


def clean_name(value: str) -> str:
    value = re.sub(r"\s+", " ", value).strip()
    value = re.sub(r"^Таблицы\s+", "", value)
    value = re.sub(r"^аугмент(?=[А-ЯЁ])", "", value)
    return value


def number(value: str | None) -> float | None:
    if value is None:
        return None
    value = value.strip().replace(",", ".")
    if re.fullmatch(r"\d+(?:\.\d+)?", value):
        result = float(value)
        return int(result) if result.is_integer() else result
    return None


def money(value: str | None) -> int | None:
    if not value:
        return None
    value = value.strip()
    if not re.search(r"\d", value) or re.search(r"[A-Za-zА-Яа-яЁё]", value):
        return None
    # Only accept a plain price cell, not an additive/computed expression.
    if re.search(r"[+()]", value):
        return None
    digits = re.sub(r"\D", "", value)
    return int(digits) if digits else None


def format_money(value: int | float | None) -> str:
    return f"{int(value):,}".replace(",", " ") + " ¥" if value is not None else "—"


def source_info(book_id: str, page: int, book_page: str | None = None) -> dict:
    return {
        "book": book_id,
        "source": SOURCES[book_id]["short"],
        "page": page,
    }


# ---------------------------------------------------------------------------
# Metatypes
# ---------------------------------------------------------------------------

METATYPE_ROWS = {
    "human": ("Человек", [1, 1, 1, 1, 1, 1, 1, 1], [6, 6, 6, 6, 6, 6, 6, 6], 2, 7,
              "Универсальность: без расовых штрафов и бонусов к атрибутам."),
    "dwarf": ("Дварф", [3, 1, 1, 3, 2, 1, 1, 1], [8, 6, 5, 8, 7, 6, 6, 6], 1, 6,
              "Термографическое зрение; +2 кубика на сопротивление патогенам и токсинам; уровень жизни дороже на 20%."),
    "elf": ("Эльф", [1, 2, 1, 1, 1, 1, 1, 3], [6, 7, 6, 6, 6, 6, 6, 8], 1, 6,
            "Сумеречное зрение."),
    "ork": ("Орк", [4, 1, 1, 3, 1, 1, 1, 1], [9, 6, 6, 8, 6, 5, 6, 5], 1, 6,
            "Сумеречное зрение."),
    "troll": ("Тролль", [5, 1, 1, 5, 1, 1, 1, 1], [10, 5, 6, 10, 6, 5, 6, 5], 1, 6,
              "Термографическое зрение; +1 к Досягаемости; +1 к броне (кожный панцирь); уровень жизни дороже на 100%."),
}

CORE_METATYPE_PRIORITY = {
    "Человек": {"A": 9, "B": 7, "C": 5, "D": 3, "E": 1},
    "Эльф": {"A": 8, "B": 6, "C": 3, "D": 0},
    "Дварф": {"A": 7, "B": 4, "C": 1},
    "Орк": {"A": 7, "B": 4, "C": 0},
    "Тролль": {"A": 5, "B": 0},
}

# Run Faster, extended priority tables, PDF pages 132–133.
# Each value is (special attribute points, required karma).
VARIANT_PRIORITY = {
    "Нартаки": {"A": (8, 0), "B": (6, 0), "C": (4, 0), "D": (2, 0), "E": (1, 0)},
    "Дриада": {"A": (8, 0), "B": (6, 0), "C": (3, 0), "D": (0, 0)},
    "Ноктюрна": {"A": (8, 0), "B": (6, 0), "C": (3, 0), "D": (0, 0)},
    "Вакьямби": {"A": (8, 12), "B": (6, 12), "C": (3, 12), "D": (0, 12)},
    "Запири Тепе": {"A": (8, 0), "B": (6, 0), "C": (3, 0), "D": (0, 0)},
    "Гном": {"A": (7, 7), "B": (4, 7), "C": (1, 7)},
    "Хануман": {"A": (7, 5), "B": (4, 5), "C": (1, 5)},
    "Коборокуру": {"A": (7, 0), "B": (4, 0), "C": (1, 0)},
    "Менехун": {"A": (7, 2), "B": (4, 2), "C": (1, 2)},
    "Хобгоблин": {"A": (7, 5), "B": (4, 5), "C": (1, 5)},
    "Огр": {"A": (7, 8), "B": (4, 8), "C": (0, 8)},
    "Они": {"A": (7, 4), "B": (4, 4), "C": (0, 4)},
    "Сатир": {"A": (7, 10), "B": (4, 10), "C": (0, 10)},
    "Циклоп": {"A": (5, 2), "B": (0, 2)},
    "Фомор": {"A": (5, 12), "B": (0, 12)},
    "Гигант": {"A": (5, 2), "B": (0, 2)},
    "Минотавр": {"A": (5, 2), "B": (0, 2)},
    "Кентавр": {"A": (6, 25), "B": (3, 25), "C": (0, 25)},
    "Нага": {"A": (4, 25), "B": (2, 25), "C": (0, 25)},
    "Пикси": {"A": (6, 15), "B": (3, 15), "C": (0, 15)},
    "Сасквоч": {"A": (5, 20), "B": (2, 20), "C": (0, 20)},
    "Бовин": {"A": (8, 5), "B": (6, 5), "C": (4, 5)},
    "Вульпин": {"A": (8, 5), "B": (6, 5), "C": (4, 5)},
    "Канин": {"A": (7, 10), "B": (5, 10), "C": (3, 10)},
    "Фальконин": {"A": (7, 10), "B": (5, 10), "C": (3, 10)},
    "Люпин": {"A": (6, 15), "B": (4, 15), "C": (2, 15)},
    "Эквин": {"A": (6, 15), "B": (4, 15), "C": (2, 15)},
    "Урсин": {"A": (4, 20), "B": (2, 20), "C": (0, 20)},
    "Леонин": {"A": (4, 20), "B": (2, 20), "C": (0, 20)},
    "Пантерин": {"A": (4, 25), "B": (2, 25), "C": (0, 25)},
    "Тигрин": {"A": (4, 25), "B": (2, 25), "C": (0, 25)},
}


def priority_map(values: dict) -> dict:
    result = {}
    for level, value in values.items():
        if isinstance(value, tuple):
            special, karma = value
        else:
            special, karma = value, 0
        result[level] = {"sap": special, "karma": karma}
    return result


# Attributes in the same order as ATTRS, then Edge and Magic.
META_RACES_EXTRA = [
    {
        "group": "metasapient", "name": "Кентавр",
        "attrs": [(3, 8), (1, 6), (1, 6), (3, 8), (1, 6), (1, 6), (1, 5), (1, 5)],
        "edge": (1, 5), "magic": 1, "initiativeDice": 0,
        "note": "Сумеречное зрение, термографическое зрение, Чувство магии, естественное оружие (удар копытом: ЗУ (Сила + 2)Ф, БР +1, +1 Досягаемость), Поиск; передвижение (x1/x4/+4 м).",
    },
    {
        "group": "metasapient", "name": "Нага",
        "attrs": [(3, 8), (1, 4), (2, 7), (4, 9), (2, 7), (1, 6), (1, 6), (2, 7)],
        "edge": (1, 5), "magic": 1, "initiativeDice": 0,
        "note": "Броня 8, Хладнокровие, Двойственность, Охранитель, естественное оружие (укус: ЗУ (Сила + 1)Ф, БР −2, Досягаемость −1), Яд.",
    },
    {
        "group": "metasapient", "name": "Пикси",
        "attrs": [(1, 2), (3, 8), (3, 8), (1, 2), (3, 8), (2, 7), (2, 7), (3, 8)],
        "edge": (2, 7), "magic": 1, "initiativeDice": 0,
        "note": "Восприятие Астрала, Сокрытие (только себя), Исчезновение, Необра.; передвижение (x1/x2/+1 м; полёт x2/x6/+2 м).",
    },
    {
        "group": "metasapient", "name": "Сасквоч",
        "attrs": [(6, 11), (1, 6), (1, 6), (5, 10), (1, 6), (1, 6), (1, 6), (1, 6)],
        "edge": (1, 6), "magic": 1, "initiativeDice": 0,
        "note": "Двойственная имитация, естественное оружие (когти: ЗУ (Сила + 1)Ф, БР —, +1 Досягаемость), Необра.",
    },
    {
        "group": "shapeshifter", "name": "Бовин",
        "attrs": [(3, 8), (1, 4), (1, 4), (4, 9), (1, 6), (1, 5), (1, 6), (1, 6)],
        "edge": (1, 5), "magic": 1, "initiativeDice": 1,
        "note": "Пронзающие рога, Смена формы (метачеловеческая), Необра.; передвижение (x1/x4/+1 м).",
    },
    {
        "group": "shapeshifter", "name": "Канин",
        "attrs": [(1, 5), (1, 6), (2, 7), (1, 5), (2, 7), (1, 5), (2, 7), (2, 7)],
        "edge": (1, 5), "magic": 1, "initiativeDice": 1,
        "note": "Расширенный акустический спектр (ультразвук), сумеречное зрение, естественное оружие (укус: ЗУ (Сила + 1)Ф, БР −1), смена формы, вомероназальный орган; передвижение (x2/x6/+3 м).",
    },
    {
        "group": "shapeshifter", "name": "Эквин",
        "attrs": [(4, 9), (1, 4), (1, 6), (5, 10), (1, 6), (1, 6), (1, 6), (1, 6)],
        "edge": (1, 5), "magic": 1, "initiativeDice": 1,
        "note": "Стремоухий, смена формы (метачеловеческая), Необра.; передвижение (x1/x4/+4 м).",
    },
    {
        "group": "shapeshifter", "name": "Фальконин",
        "attrs": [(1, 4), (2, 7), (3, 8), (1, 4), (1, 6), (1, 5), (2, 7), (2, 7)],
        "edge": (1, 5), "magic": 1, "initiativeDice": 2,
        "note": "Соколиный глаз, естественное оружие (укус: ЗУ (Сила + 2)Ф, БР −1, Досягаемость −1; когти: ЗУ (Сила)Ф, БР —), смена формы; передвижение (x1/x2/+0,5 м; полёт x2/x6/+2 м).",
    },
    {
        "group": "shapeshifter", "name": "Леонин",
        "attrs": [(3, 8), (1, 6), (2, 7), (4, 9), (1, 5), (1, 4), (2, 7), (2, 7)],
        "edge": (1, 4), "magic": 1, "initiativeDice": 2,
        "note": "Рецептор баланса, расширенный акустический спектр (ультразвук), сумеречное зрение, естественное оружие (укус: ЗУ (Сила + 1)Ф, БР −1; когти: ЗУ (Сила + 1)Ф, БР −1, Досягаемость +1), смена формы, Необразованный; передвижение (x2/x5/+2 м).",
    },
    {
        "group": "shapeshifter", "name": "Люпин",
        "attrs": [(1, 6), (2, 7), (1, 6), (1, 6), (1, 6), (1, 5), (2, 7), (2, 7)],
        "edge": (1, 5), "magic": 1, "initiativeDice": 2,
        "note": "Расширенный акустический спектр (ультразвук), сумеречное зрение, естественное оружие (укус: ЗУ (Сила + 1)Ф, БР −1), смена формы, Необразованный, вомероназальный орган; передвижение (x1/x5/+3 м).",
    },
    {
        "group": "shapeshifter", "name": "Пантерин",
        "attrs": [(2, 7), (2, 7), (2, 7), (1, 6), (1, 6), (1, 5), (3, 8), (3, 8)],
        "edge": (1, 5), "magic": 1, "initiativeDice": 2,
        "note": "Рецептор баланса, расширенный акустический спектр (ультразвук), сумеречное зрение, естественное оружие (укус: ЗУ (Сила + 2)Ф, БР −3; когти: ЗУ (Сила + 1)Ф, БР —), смена формы, Необразованный; передвижение (x1/x5/+2 м).",
    },
    {
        "group": "shapeshifter", "name": "Тигрин",
        "attrs": [(3, 8), (2, 7), (2, 7), (3, 8), (1, 5), (1, 4), (3, 8), (2, 7)],
        "edge": (1, 4), "magic": 1, "initiativeDice": 2,
        "note": "Рецептор баланса, расширенный акустический спектр (ультразвук), сумеречное зрение, естественное оружие (укус: ЗУ (Сила + 2)Ф, БР −2; когти: ЗУ (Сила + 1)Ф, БР −1, Досягаемость +1), смена формы, Необразованный; передвижение (x1/x5/+2 м).",
    },
    {
        "group": "shapeshifter", "name": "Урсин",
        "attrs": [(6, 11), (1, 5), (1, 5), (7, 12), (1, 5), (1, 5), (1, 6), (1, 6)],
        "edge": (1, 5), "magic": 1, "initiativeDice": 1,
        "note": "Расширенный акустический спектр (ультразвук), стремоухий, сумеречное зрение, естественное оружие (укус: ЗУ (Сила + 2)Ф, БР −2; когти: ЗУ (Сила + 3)Ф, БР −1, Досягаемость +1), смена формы, Необразованный, вомероназальный орган; передвижение (x1/x3/+2 м).",
    },
    {
        "group": "shapeshifter", "name": "Вульпин",
        "attrs": [(1, 4), (2, 7), (1, 6), (1, 4), (1, 6), (1, 5), (2, 7), (2, 7)],
        "edge": (1, 5), "magic": 1, "initiativeDice": 2,
        "note": "Расширенный акустический спектр (ультразвук), стремоухий, сумеречное зрение, естественное оружие (укус: ЗУ (Сила + 1)Ф, БР —), смена формы, Необразованный, вомероназальный орган; передвижение (x1/x3/+2 м).",
    },
]


def build_metatypes() -> list[dict]:
    result = []
    for key, (name, minimum, maximum, edge_min, edge_max, note) in METATYPE_ROWS.items():
        result.append({
            "id": f"meta-{key}",
            "name": name,
            "kind": "metatype",
            "ancestor": None,
            "attrs": {attr: {"min": minimum[index], "max": maximum[index]} for index, attr in enumerate(ATTRS)},
            "edge": {"min": edge_min, "max": edge_max},
            "essence": 6,
            "magicMin": 0,
            "initiativeDiceBonus": 0,
            "metaGroup": "core",
            "priority": priority_map(CORE_METATYPE_PRIORITY.get(name, {})),
            "note": note,
            **source_info("sr5", 72),
        })

    meta_layout = layout("Shadowrun_5_rus_Run_Faster_v_1_2", 130, 130)[130]
    variant_ancestor = {
        "Гном": "dwarf", "Хануман": "dwarf", "Коборокуру": "dwarf", "Менехун": "dwarf",
        "Дриада": "elf", "Ноктюрна": "elf", "Вакьямби": "elf", "Запири Тепе": "elf",
        "Нартаки": "human",
        "Хобгоблин": "ork", "Огр": "ork", "Они": "ork", "Сатир": "ork",
        "Циклоп": "troll", "Фомор": "troll", "Гигант": "troll", "Минотавр": "troll",
    }
    variant_traits = {
        "Гном": "Магический стопор (2), Неотения, Термографическое зрение.",
        "Хануман": "Сумеречное зрение, Обезьяньи лапы, Цепкий хвост, Необычные волосы (Тело).",
        "Коборокуру": "Стремительность, Устойчивость к патогенам/токсинам, Термографическое зрение, Необычные волосы.",
        "Менехун": "Устойчивость к патогенам/токсинам, Термографическое зрение, Подводное зрение.",
        "Дриада": "Гламур, Сумеречное зрение, Симбиоз.",
        "Ноктюрна": "Аллергия (Солнечный свет, Слабая), Сумеречное зрение, Стремоухий, Ноктюрн, Необычные волосы (Цветная шерсть).",
        "Вакьямби": "Стремительность, Удлинённые конечности, Сумеречное зрение.",
        "Запири Тепе": "Аллергия (Загрязнение, Слабая), Сумеречное зрение, Фотометаболизм.",
        "Нартаки": "Руки Шивы, Поразительная расцветка кожи.",
        "Хобгоблин": "Клыки, Сумеречное зрение, Необыкновенные глаза, Слабый самоконтроль (Мстительность).",
        "Огр": "Сумеречное зрение, Огрский желудок.",
        "Они": "Сумеречное зрение, Поразительная расцветка кожи.",
        "Сатир": "Сумеречное зрение, Ноги сатира.",
        "Циклоп": "Глаз циклопа, +1 Досягаемость.",
        "Фомор": "Магический стопор (1), Термографическое зрение, +1 Досягаемость.",
        "Гигант": "Деформация кожи (Кора), Термографическое зрение, +1 Досягаемость.",
        "Минотавр": "Пронзающие рога, Термографическое зрение, +1 Досягаемость.",
    }
    lines = [line.strip() for line in meta_layout.splitlines() if line.strip()]
    counter = 0
    for line in lines:
        tokens = re.split(r"\s{2,}", line)
        if len(tokens) != 10:
            continue
        name = tokens[0].strip()
        if name not in variant_ancestor or not all(re.fullmatch(r"\d+/\d+", token.strip()) for token in tokens[1:]):
            continue
        pairs = [tuple(map(int, token.strip().split("/"))) for token in tokens[1:]]
        counter += 1
        key = f"variant-{counter}"
        result.append({
            "id": f"meta-{key}",
            "name": name,
            "kind": "metatype",
            "ancestor": variant_ancestor[name],
            "attrs": {attr: {"min": pairs[index][0], "max": pairs[index][1]} for index, attr in enumerate(ATTRS)},
            "edge": {"min": pairs[8][0], "max": pairs[8][1]},
            "essence": 6,
            "magicMin": 0,
            "initiativeDiceBonus": 0,
            "metaGroup": "variant",
            "priority": priority_map(VARIANT_PRIORITY.get(name, {})),
            "note": variant_traits.get(name, "") + " Метавариант: расход приоритета и Кармы уточняется по расширенным таблицам Run Faster.",
            **source_info("rf", 130),
        })

    for extra in META_RACES_EXTRA:
        pairs = extra["attrs"]
        result.append({
            "id": f"meta-extra-{len(result)+1:02d}",
            "name": extra["name"],
            "kind": "metatype",
            "ancestor": None,
            "metaGroup": extra["group"],
            "attrs": {attr: {"min": pairs[index][0], "max": pairs[index][1]} for index, attr in enumerate(ATTRS)},
            "edge": {"min": extra["edge"][0], "max": extra["edge"][1]},
            "essence": 6,
            "magicMin": extra["magic"],
            "initiativeDiceBonus": extra["initiativeDice"],
            "priority": priority_map(VARIANT_PRIORITY.get(extra["name"], {})),
            "note": extra["note"],
            **source_info("rf", 131),
        })
    return result


# ---------------------------------------------------------------------------
# Skills
# ---------------------------------------------------------------------------

SKILL_GROUPS = {
    "agility": [
        ("Стрельба из лука", True), ("Искусство Побега", True), ("Гимнастика", True),
        ("Ловкость Рук", True), ("Метательное Оружие", True), ("Скрытность", True),
        ("Безоружный Бой", True), ("Экзотическое Рукопашное Оружие (конкретное)", False),
        ("Экзотическое Стрелковое Оружие (конкретное)", False), ("Автоматы", True),
        ("Дубинки", True), ("Клинки", True), ("Артиллерия", True), ("Тяжёлое Оружие", True),
        ("Длинноствольное Оружие", True), ("Пистолеты", True), ("Замочник", False),
    ],
    "body": [("Ныряние", True), ("Свободное Падение", True)],
    "reaction": [
        ("Пилотирование Аэрокосмических", True), ("Пилотирование Шагателей", True),
        ("Пилотирование Наземных Машин", True), ("Пилотирование Воздушных Судов", True),
        ("Пилотирование Экзотических (конкретное)", False), ("Пилотирование Водных", True),
    ],
    "strength": [("Бег", True), ("Плавание", True)],
    "charisma": [
        ("Обращение с Животными", True), ("Выступление", True), ("Запугивание", True),
        ("Имитация", True), ("Лидерство", True), ("Обман", True), ("Переговоры", True),
        ("Преподавание", True), ("Этикет", True),
    ],
    "intuition": [
        ("Умелец", True), ("Маскировка", True), ("Язык (конкретный)", True),
        ("Проницательность", True), ("Чувствование", True), ("Занимательное Знание", True),
        ("Навигация", True), ("Уличное Знание", True), ("Выслеживание", True),
    ],
    "logic": [
        ("Аэромеханика", False), ("Оружейник", False), ("Биотехнология", False),
        ("Компьютеры", True), ("Кибербой", True), ("Радиоэлектронная Война", True),
        ("Промышленная Механика", True), ("Железо", True), ("Морская Механика", True),
        ("Софт", True), ("Академическое Знание", True), ("Аркана", True),
        ("Автомеханика", True), ("Химия", True), ("Кибертехнология", True),
        ("Подрыв", False), ("Первая Помощь", True), ("Хакинг", True), ("Медицина", True),
        ("Профессиональное Знание", True), ("Подделка", True),
    ],
    "willpower": [("Астральный Бой", False), ("Выживание", True)],
    "magic": [
        ("Алхимия", False), ("Изгнание", False), ("Связывание", False),
        ("Контрчародейство", False), ("Ритуальное Чародейство", False), ("Чародейство", False),
        ("Призыв", False), ("Артефакторика", False), ("Освобождение", False),
    ],
    "resonance": [("Компиляция", False), ("Декомпиляция", False), ("Регистрация", False)],
}


def build_skills() -> list[dict]:
    result = []
    for attr, skills in SKILL_GROUPS.items():
        for name, can_default in skills:
            attr_id = attr if attr not in ("magic", "resonance") else "willpower"
            result.append({
                "id": f"skill-{len(result)+1:03d}",
                "name": name,
                "kind": "skill",
                "attribute": attr_id,
                "special": attr if attr in ("magic", "resonance") else None,
                "canDefault": can_default,
                **source_info("sr5", 161),
            })
    return result


SKILL_GROUP_DATA = [
    ("Притворство", ["Обман", "Имитация", "Выступление"]),
    ("Атлетика", ["Гимнастика", "Бег", "Плавание"]),
    ("Ближний Бой", ["Клинки", "Дубинки", "Безоружный Бой"]),
    ("Призывание", ["Изгнание", "Связывание", "Призыв"]),
    ("Биотех", ["Кибертехнология", "Первая Помощь", "Медицина"]),
    ("Электроника", ["Компьютеры", "Железо", "Софт"]),
    ("Зачарование", ["Алхимия", "Артефакторика", "Освобождение"]),
    ("Огнестрельное оружие", ["Автоматы", "Длинноствольное Оружие", "Пистолеты"]),
    ("Влияние", ["Этикет", "Лидерство", "Переговоры"]),
    ("Природоведение", ["Навигация", "Выживание", "Выслеживание"]),
    ("Незаметность", ["Маскировка", "Ловкость Рук", "Скрытность"]),
    ("Волшебство", ["Контрчародейство", "Ритуальное Чародейство", "Чародейство"]),
    ("Инженерия", ["Аэромеханика", "Автомеханика", "Промышленная Механика", "Морская Механика"]),
    ("Взлом", ["Кибербой", "Радиоэлектронная Война", "Хакинг"]),
    ("Поручение", ["Компиляция", "Декомпиляция", "Регистрация"]),
]

SKILL_GROUP_CATEGORIES = {
    "Притворство": "Социальные",
    "Атлетика": "Физические",
    "Ближний Бой": "Боевые",
    "Призывание": "Магические",
    "Биотех": "Технические",
    "Электроника": "Технические",
    "Зачарование": "Магические",
    "Огнестрельное оружие": "Боевые",
    "Влияние": "Социальные",
    "Природоведение": "Исследование",
    "Незаметность": "Физические",
    "Волшебство": "Магические",
    "Инженерия": "Технические",
    "Взлом": "Матрица",
    "Поручение": "Матрица",
}


def build_skill_groups() -> list[dict]:
    return [
        {
            "id": f"skillgroup-{index+1:02d}",
            "name": name,
            "kind": "skillgroup",
            "skills": members,
            "group": SKILL_GROUP_CATEGORIES.get(name, "Прочее"),
            "book": "sr5",
            "source": "ОКП SR5",
            "page": 98,
        }
        for index, (name, members) in enumerate(SKILL_GROUP_DATA)
    ]


# ---------------------------------------------------------------------------
# Aligned tables: Run & Gun weapons/armor, Chrome Flesh augment tables
# ---------------------------------------------------------------------------

WEAPON_FIELDS = {
    "Точн.": "accuracy", "Досяг.": "reach", "ЗУ": "damage", "БР": "ap", "Режим": "mode",
    "КО": "recoil", "Маг.": "ammo", "Доступность": "avail", "Дост.": "avail", "Цена": "costRaw",
    "Стр.": "pageRef", "Рейтинг брони": "rating", "Рейтинг": "rating",
}
WEAPON_STAT_LABELS = {
    "accuracy": "Точность", "reach": "Досяг.", "damage": "Урон", "ap": "БР", "mode": "Режим",
    "recoil": "КО", "ammo": "Боеприпасы", "rating": "Рейтинг брони", "avail": "Доступность",
}


def aligned_rows(stem: str, start: int, end: int, first_columns: set[str]):
    table_pages = layout(stem, start, end)
    header = None
    section = None
    pending_section = None
    result = []
    for page_number in sorted(table_pages):
        for raw_line in table_pages[page_number].splitlines():
            line = raw_line.strip()
            if not line:
                continue
            cells = cells_of(line)
            if len(cells) >= 4 and cells[0] in first_columns and any("Цена" in cell for cell in cells):
                header = cells
                section = pending_section or section
                continue
            if len(cells) == 1:
                if line.isupper() and len(line) < 90 and not re.fullmatch(r"\d+", line):
                    pending_section = line
                    header = None
                continue
            if header is None:
                continue
            if len(cells) > len(header):
                extra = len(cells) - len(header)
                cells = [" ".join(cells[: extra + 1])] + cells[extra + 1:]
            row = {}
            for column, value in zip(header, cells):
                field = WEAPON_FIELDS.get(column, column)
                row[field] = value.strip()
            row["name"] = clean_name(cells[0])
            if not row["name"] or re.match(r"^(?:Рейтинг\s*\d|Таблица)", row["name"], re.I):
                continue
            result.append({"page": page_number, "section": section or "", "row": row})
    return result


MELEE_SECTIONS = {
    "КЛИНКИ", "ДУБИНКИ", "ИНОЕ", "ЭКЗОТИЧЕСКОЕ РУКОПАШНОЕ ОРУЖИЕ",
    "ИМПРОВИЗИРОВАННОЕ ОРУЖИЕ",
}
SKIP_WEAPON_SECTIONS = {"БОЕПРИПАСЫ", "НАКОНЕЧНИКИ"}
WEAPON_NAME_FIXES = {
    "ППСК-4": "Складной автоматический пистолет ППСК-4",
    "XL": "Сетемёт XL",
}

# Rows of multi-line weapon tables whose name column was split into fragments.
# They are not weapons on their own and carry no usable price/availability.
SKIP_WEAPON_NAMES = {
    "<<Таблицы",
    "с/ игольчатыми",
    "макс–2",
    "нее питание",
}


def title_section(section: str) -> str:
    section = re.sub(r"\s*\(ПРОДОЛЖЕНИЕ\)\s*$", "", section.strip(" ."), flags=re.I)
    return section.title()


def weapon_stats(row: dict) -> list[dict]:
    stats = []
    for field, label in WEAPON_STAT_LABELS.items():
        if field in row and row[field] not in ("", "—"):
            stats.append({"label": label, "value": row[field]})
    return stats


def build_weapons() -> list[dict]:
    result = []
    for entry in aligned_rows("Run_amp_Gun_rus_v1_0", 250, 258, {"Предмет"}):
        section = entry["section"].upper().strip()
        if section in SKIP_WEAPON_SECTIONS or not section:
            continue
        row = entry["row"]
        name = WEAPON_NAME_FIXES.get(row["name"], row["name"])
        if name in SKIP_WEAPON_NAMES or "<<" in name:
            continue
        if not name or name.isdigit():
            continue
        stats = weapon_stats(row)
        if any("Таблиц" in stat["value"] or ">>" in stat["value"] for stat in stats):
            continue
        cost = money(row.get("costRaw"))
        item = {
            "id": f"rg-weapon-{len(result)+1:03d}",
            "name": name,
            "kind": "weapon",
            "group": title_section(section),
            "weaponType": "melee" if section in MELEE_SECTIONS else "ranged",
            "stats": stats,
            "cost": cost,
            "costLabel": format_money(cost) if cost is not None else row.get("costRaw", "—"),
            "avail": row.get("avail", "—"),
            "pageRef": row.get("pageRef", ""),
            **source_info("rg", entry["page"]),
        }
        result.append(item)
    return result


def build_armor() -> list[dict]:
    result = []
    for entry in aligned_rows("Run_amp_Gun_rus_v1_0", 261, 264, {"Предмет"}):
        row = entry["row"]
        if not row.get("rating") or not re.search(r"\d", row.get("rating", "")):
            continue
        cost = money(row.get("costRaw"))
        if cost is None:
            continue
        item = {
            "id": f"rg-armor-{len(result)+1:03d}",
            "name": row["name"],
            "kind": "armor",
            "group": title_section(entry["section"] or "Броня"),
            "rating": row.get("rating", "—"),
            "stats": [
                {"label": "Рейтинг брони", "value": row.get("rating", "—")},
                {"label": "Доступность", "value": row.get("avail", "—")},
            ],
            "cost": cost,
            "costLabel": format_money(cost),
            "avail": row.get("avail", "—"),
            "pageRef": row.get("pageRef", ""),
            **source_info("rg", entry["page"]),
        }
        result.append(item)
    return result


def build_weapon_mods() -> list[dict]:
    """Accessory/modification table from Run & Gun, PDF pages 259–260."""
    result = []
    group = ""
    for page_number, page_text in layout("Run_amp_Gun_rus_v1_0", 259, 260).items():
        for raw_line in page_text.splitlines():
            if not raw_line.strip():
                continue
            indented = raw_line.startswith(("    ", "\t"))
            line = raw_line.strip()
            if "¥" not in line:
                if len(line) < 80 and not re.search(r"PDF PAGE|Предмет|Таблицы|АКСЕССУАРЫ", line):
                    group = line if indented else line if not line[0].isdigit() else ""
                continue
            cells = cells_of(line)
            if len(cells) < 4:
                continue
            page_ref = cells[-1]
            cost_raw = cells[-2]
            avail = cells[-3]
            name = " ".join(cells[:-3]).strip()
            if not name or re.search(r"Таблиц|Предмет", name, re.I):
                continue
            cost = money(cost_raw)
            result.append({
                "id": f"rg-mod-{len(result)+1:03d}",
                "name": name,
                "kind": "weaponmod",
                "group": group if indented and group else "Аксессуары и модификации",
                "cost": cost,
                "costLabel": format_money(cost) if cost is not None else cost_raw,
                "avail": avail,
                "pageRef": page_ref,
                **source_info("rg", page_number),
            })
    return result


AUGMENT_SECTIONS = {
    "ХЭДВЭР": ("cyberware", "Хэдвэр"),
    "АЙВЭР": ("cyberware", "Айвэр"),
    "ЭРВЭР": ("cyberware", "Эрвэр"),
    "БОДИВЭР": ("cyberware", "Бодивэр"),
    "БОДИВЭР, ОКОНЧАНИЕ": ("cyberware", "Бодивэр"),
    "КИБЕРКОНЕЧНОСТИ": ("cyberware", "Киберконечности"),
    "КИБЕРКОНЕЧНОСТИ, ОКОНЧАНИЕ": ("cyberware", "Киберконечности"),
    "ИМПЛАНТИРУЕМОЕ ОРУЖИЕ": ("cyberware", "Имплантируемое оружие"),
    "БАЗОВЫЙ БИОВЭР": ("bioware", "Биовэр"),
    "БАЗОВЫЙ БИОВЭР, ОКОНЧАНИЕ": ("bioware", "Биовэр"),
    "ВЫРАЩЕННЫЙ БИОВЭР": ("bioware", "Выращенный биовэр"),
    "БИО-ОРУЖИЕ": ("bioware", "Био-оружие"),
    "СИМБИОНТЫ": ("bioware", "Симбионты"),
    "БИОСКУЛЬПТИНГ": ("bioware", "Биоскульптинг"),
    "КОСМЕТИЧЕСКИЙ БИОВЭР": ("bioware", "Косметический биовэр"),
    "ХАРДНАНОВЭР": ("nanoware", "Харднановэр"),
    "СОФТНАНОВЭР": ("nanoware", "Софтнановэр"),
    "НАНОКИБЕРНЕТИКА": ("nanoware", "Нанокибернетика"),
    "НАНОСНАРЯЖЕНИЕ": ("nanoware", "Наноснаряжение"),
    "ПРЕПАРАТЫ": ("drug", "Препараты"),
    "ПРЕПАРАТЫ, ОКОНЧАНИЕ": ("drug", "Препараты"),
    "ГЕНЕТИЧЕСКОЕ ВОССТАНОВЛЕНИЕ": ("geneware", "Генетическое восстановление"),
    "КОРРЕКТИРОВКА ФЕНОТИПА": ("geneware", "Корректировка фенотипа"),
    "ЭКЗОТИЧЕСКАЯ МЕТАГЕНЕТИКА": ("geneware", "Экзотическая метагенетика"),
    "ТРАНСГЕНИКА": ("geneware", "Трансгеника"),
    "МИКРОАДАПТАЦИИ К ОКРУЖАЮЩЕЙ СРЕДЕ": ("geneware", "Микроадаптации"),
    "КОМПЛЕМЕНТАРНАЯ ГЕНЕТИКА": ("geneware", "Комплементарная генетика"),
}

AUGMENT_FIRST_COLUMNS = {
    "Устройство", "Оружие", "Биовэр", "Биоскульпт", "Симбионт", "Нановэр", "Вещество",
    "Наноснаряжение", "Процедура",
}

AUGMENT_NAME_FIXES = {
    "У силение зрения (Рейтинг 1-3)": "Усиление зрения (Рейтинг 1-3)",
    "тинг 1-3)": "Внутренний кислородный резервуар (Рейтинг 1-3)",
    "Трахеальный фильт (Рейтинг 1-6)": "Трахеальный фильтр (Рейтинг 1-6)",
}

AUGMENT_RATING_TIERS = {
    "Модуль контроля": [
        {"rating": 1, "essence": 1.0, "capacity": "—", "avail": "5Л", "cost": 43000},
        {"rating": 2, "essence": 2.0, "capacity": "—", "avail": "10Л", "cost": 97000},
        {"rating": 3, "essence": 3.0, "capacity": "—", "avail": "15Л", "cost": 208000},
    ],
    "Базовая система киберглаз": [
        {"rating": 1, "essence": 0.2, "capacity": "4", "avail": "3", "cost": 4000},
        {"rating": 2, "essence": 0.3, "capacity": "8", "avail": "6", "cost": 6000},
        {"rating": 3, "essence": 0.4, "capacity": "12", "avail": "9", "cost": 10000},
        {"rating": 4, "essence": 0.5, "capacity": "16", "avail": "12", "cost": 14000},
    ],
    "Базовая система киберушей": [
        {"rating": 1, "essence": 0.2, "capacity": "4", "avail": "3", "cost": 3000},
        {"rating": 2, "essence": 0.3, "capacity": "8", "avail": "6", "cost": 4500},
        {"rating": 3, "essence": 0.4, "capacity": "12", "avail": "9", "cost": 7500},
        {"rating": 4, "essence": 0.5, "capacity": "16", "avail": "12", "cost": 11000},
    ],
    "Вшитая система": [
        {"rating": 1, "essence": 3.0, "capacity": "—", "avail": "12Н", "cost": 40000},
        {"rating": 2, "essence": 4.0, "capacity": "—", "avail": "18Н", "cost": 125000},
        {"rating": 3, "essence": 5.0, "capacity": "—", "avail": "24Н", "cost": 205000},
    ],
    "Вшитые рефлексы (Рейтинг 1-3)": [
        {"rating": 1, "essence": 2.0, "capacity": "—", "avail": "8Л", "cost": 39000},
        {"rating": 2, "essence": 3.0, "capacity": "—", "avail": "12Л", "cost": 149000},
        {"rating": 3, "essence": 5.0, "capacity": "—", "avail": "20Л", "cost": 217000},
    ],
}


def compact_formula(text: str) -> str:
    value = str(text or "").lower().replace("ё", "е").replace("х", "x").replace("×", "x")
    return re.sub(r"[\s\[\]()]", "", value)


def rating_multiplier(text: str, money_mode: bool = False):
    """Reads the multiplier in expressions such as «Рейтинг x 0,2» or «(Рейтинг) x 1 000¥»."""
    compact = compact_formula(text)
    match = re.search(r"рейтинг(?:x([\d.,]+))?", compact)
    if not match:
        return None
    raw = match.group(1) or "1"
    if money_mode:
        # Money uses a comma as a thousands separator. For a handful of rows
        # the old PDF text layer dropped a zero ("20,00¥"), so pad/trim the
        # fractional group to three digits instead of treating it as decimals.
        if "," in raw:
            whole, fraction = raw.split(",", 1)
            digits = "".join(char for char in fraction if char.isdigit())
            if len(digits) == 3:
                fraction = digits
            elif len(digits) == 2:
                fraction = digits + "0"
            elif len(digits) == 1:
                fraction = digits + "00"
            elif len(digits) > 3:
                fraction = digits[:3]
            raw = whole + fraction
        try:
            return float(raw) if raw else 1.0
        except ValueError:
            return None
    try:
        return float(raw.replace(",", "."))
    except ValueError:
        return None


def rating_range_for(name: str, rating_label: str | None):
    for source in (rating_label or "", name or ""):
        for match in re.finditer(r"(\d+)\s*[-–—]\s*(\d+)", source):
            low, high = int(match.group(1)), int(match.group(2))
            if 1 <= low <= high <= 24:
                return low, high
    return None


def availability_formula(text: str):
    compact = compact_formula(text)
    match = re.search(r"рейтинг(?:x([\d.,]+))?([лн])?$", compact)
    if not match:
        return None
    raw = match.group(1) or "1"
    try:
        per_level = int(float(raw.replace(",", ".")))
    except ValueError:
        per_level = 1
    suffix = (match.group(2) or "").upper()
    return per_level, suffix


def capacity_formula(text: str):
    compact = compact_formula(text)
    if "рейтинг" not in compact:
        return None
    match = re.search(r"рейтинг(?:x(\d+))?", compact)
    if not match:
        return None
    return int(match.group(1) or 1)


def build_augments() -> list[dict]:
    result = []
    for entry in aligned_rows("Chrome_Flesh_rus_v1_0", 259, 274, AUGMENT_FIRST_COLUMNS):
        section = entry["section"].upper().strip()
        if section not in AUGMENT_SECTIONS:
            continue
        kind, group = AUGMENT_SECTIONS[section]
        row = entry["row"]
        name = AUGMENT_NAME_FIXES.get(row["name"], row["name"])
        if not name or len(name) < 3 or re.match(r"^(?:Рейтинг|Рейтинг\s*\d)", name, re.I):
            continue
        essence_raw = row.get("essenceRaw") or row.get("Сущность") or row.get("essence")
        avail = row.get("avail") or row.get("Доступность") or "—"
        cost_raw = row.get("costRaw") or row.get("cost")
        # In the first Chrome Flesh print some trailing price cells repeat the
        # availability by mistake. Only trust a price that carries a currency
        # mark, except in the drug table where prices are plain numbers.
        if cost_raw and "¥" in cost_raw:
            cost = money(cost_raw)
            cost_label = format_money(cost) if cost is not None else cost_raw
        elif cost_raw and kind == "drug" and re.fullmatch(r"\d[\d\s,]*", cost_raw):
            cost = money(cost_raw)
            cost_label = format_money(cost)
        else:
            cost = None
            cost_label = "—"
        essence_raw = row.get("essenceRaw") or row.get("Сущность") or "—"
        essence = number(essence_raw)
        capacity = row.get("Ёмкость", "—")
        rating = row.get("rating") or row.get("Рейтинг")
        rating_range = rating_range_for(name, rating)
        rating_texts = [name, avail or "", cost_label or "", str(essence_raw or ""), capacity or "", str(rating or "")]
        is_rated = any("ейтинг" in str(value) for value in rating_texts) or bool(rating_range)
        rating_max = rating_range[1] if rating_range else (6 if is_rated else None)
        essence_per_level = rating_multiplier(str(essence_raw or ""), money_mode=False)
        cost_per_level = rating_multiplier(cost_label, money_mode=True)
        avail_formula = availability_formula(avail)
        cap_per_level = capacity_formula(capacity)
        stats = []
        if avail and avail != "—":
            stats.append({"label": "Доступность", "value": avail})
        if rating:
            stats.append({"label": "Рейтинг", "value": rating})
        if row.get("time") or row.get("Время проведения"):
            stats.append({"label": "Время", "value": row.get("time") or row.get("Время проведения")})
        item = {
            "id": f"cf-aug-{len(result)+1:03d}",
            "name": name,
            "kind": kind,
            "group": group,
            "essence": essence,
            "essenceLabel": str(essence_raw),
            "capacity": capacity,
            "avail": avail,
            "ratingLabel": rating,
            "isRated": is_rated,
            "ratingMin": 1 if is_rated else None,
            "ratingMax": rating_max,
            "essencePerLevel": essence_per_level,
            "costPerLevel": cost_per_level,
            "availMode": "perLevel" if avail_formula else "fixed",
            "availPerLevel": avail_formula[0] if avail_formula else None,
            "availSuffix": avail_formula[1] if avail_formula else "",
            "capacityMode": "perLevel" if cap_per_level is not None else "fixed",
            "capacityPerLevel": cap_per_level,
            "cost": cost,
            "costLabel": cost_label,
            "stats": stats,
            **source_info("cf", entry["page"]),
        }
        tiers = AUGMENT_RATING_TIERS.get(name)
        if tiers:
            item["ratingTiers"] = [dict(tier) for tier in tiers]
            item["isRated"] = True
            item["ratingMin"] = 1
            item["ratingMax"] = max(int(tier["rating"]) for tier in tiers)
        result.append(item)
    return result


# ---------------------------------------------------------------------------
# Vehicles (Rigger 5.0). Its table columns are separated by single spaces.
# ---------------------------------------------------------------------------

VEHICLE_SECTIONS = {
    "МОТОЦИКЛЫ": ("Наземный транспорт", "Мотоциклы"),
    "АВТОМОБИЛИ": ("Наземный транспорт", "Автомобили"),
    "ЛИМУЗИНЫ": ("Наземный транспорт", "Лимузины"),
    "ВНЕДОРОЖНИКИ": ("Наземный транспорт", "Внедорожники"),
    "ФУРГОНЫ": ("Наземный транспорт", "Фургоны"),
    "АВТОДОМА": ("Наземный транспорт", "Автодома"),
    "ТЯГАЧИ/ТРЕЙЛЕРЫ": ("Наземный транспорт", "Тягачи и трейлеры"),
    "АВТОБУСЫ": ("Наземный транспорт", "Автобусы"),
    "КОММЕРЧЕСКИЕ": ("Наземный транспорт", "Коммерческий транспорт"),
    "ХОВЕРЫ": ("Наземный транспорт", "Ховеры"),
    "ОХРАННЫЕ/ПОЛИЦЕЙСКИЕ/ВОЕННЫЕ": ("Наземный транспорт", "Охрана / полиция / армия"),
    "ВОДНЫЕ МАШИНЫ": ("Водный транспорт", "Водные машины"),
    "ВОЗДУШНЫЕ МАШИНЫ": ("Воздушный транспорт", "Воздушные машины"),
    "ДРОНЫ": ("Дроны", "Дроны"),
    "ДРОНЫ, ПРОДОЛЖЕНИЕ": ("Дроны", "Дроны"),
    "ДРОНЫ, ОКОНЧАНИЕ": ("Дроны", "Дроны"),
}


def build_vehicles() -> list[dict]:
    table_pages = layout("Shadowrun_Rigger_5_0_rus_v1_0", 201, 208)
    result = []
    section = ""
    for page_number in sorted(table_pages):
        for raw_line in table_pages[page_number].splitlines():
            line = raw_line.strip()
            if not line:
                continue
            upper = line.upper()
            if "¥" not in line:
                candidate = re.sub(r"\s*\(ПРОДОЛЖЕНИЕ\)\s*$", "", upper)
                if candidate in VEHICLE_SECTIONS:
                    section = candidate
                continue
            line = re.sub(r"(\d)\s+,", r"\1,", line)
            price_matches = list(re.finditer(r"([\d][\d\s,]*)\s*¥", line))
            if not price_matches:
                continue
            price_match = price_matches[-1]
            price_digits = re.sub(r"\D", "", price_match.group(1))
            if not price_digits:
                continue
            cost = int(price_digits)
            prefix = line[:price_match.start()].rstrip()
            tokens = prefix.split()
            if len(tokens) < 10 or section not in VEHICLE_SECTIONS:
                continue
            values = tokens[-9:]
            name = " ".join(tokens[:-9]).strip()
            if not name or len(name) < 2:
                continue
            handling, speed, accel, body, armor, pilot, sensor, seats, avail = values
            labels = [
                ("Управляемость", handling), ("Скорость", speed), ("Ускорение", accel),
                ("Тело", body), ("Броня", armor), ("Пилот", pilot), ("Сенсор", sensor),
                ("Места", seats), ("Доступность", avail),
            ]
            vehicle_class, subtype = VEHICLE_SECTIONS[section]
            item = {
                "id": f"r5-vehicle-{len(result)+1:03d}",
                "name": name,
                "kind": "drone" if vehicle_class == "Дроны" else "vehicle",
                "group": subtype,
                "vehicleClass": vehicle_class,
                "stats": [{"label": label, "value": value} for label, value in labels],
                "cost": cost,
                "costLabel": format_money(cost),
                "avail": avail,
                **source_info("r5", page_number),
            }
            result.append(item)
    return result


def main() -> None:
    data = {
        "sources": [{"id": key, **value} for key, value in SOURCES.items()],
        "metatypes": build_metatypes(),
        "skills": build_skills(),
        "skillGroups": build_skill_groups(),
        "weapons": build_weapons(),
        "weaponMods": build_weapon_mods(),
        "armor": build_armor(),
        "augments": build_augments(),
        "vehicles": build_vehicles(),
    }
    for key, values in data.items():
        if isinstance(values, list):
            print(f"{key}: {len(values)}")
            for sample in values[:2]:
                print("  ", sample)
    # Remaining catalogs are added by the following sections.
    from build_more import extend_catalog

    extend_catalog(data)
    target = ROOT / "data"
    target.mkdir(exist_ok=True)
    (target / "catalog.json").write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    (target / "catalog.js").write_text(
        "window.SR_DATA = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8",
    )
    print("catalog.json:", (target / "catalog.json").stat().st_size, "bytes")


if __name__ == "__main__":
    main()
