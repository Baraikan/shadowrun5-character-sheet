"""Second half of the catalog builder: qualities, spells, adept powers, etc."""

from __future__ import annotations

import re
from pathlib import Path

import build_data as base


EXTRACTED = Path(__file__).resolve().parent / "_extracted"

BOOK_FILE = {
    "sr5": "Shadowrun_5_rus_v1_8.fixed.txt",
    "rg": "Run_amp_Gun_rus_v1_0.fixed.txt",
    "r5": "Shadowrun_Rigger_5_0_rus_v1_0.fixed.txt",
    "sg": "Shadowrun_Street_Grimoire_rus_v_1_0.fixed.txt",
    "cf": "Chrome_Flesh_rus_v1_0.fixed.txt",
    "dt": "Shadowrun_Data_Trails_rus_v_1_0.fixed.txt",
    "rf": "Shadowrun_5_rus_Run_Faster_v_1_2.fixed.txt",
}


def plain_pages(book_id: str, start: int, end: int) -> dict[int, str]:
    text = (EXTRACTED / BOOK_FILE[book_id]).read_text(encoding="utf-8")
    parts = re.split(r"\n===== PDF PAGE (\d+) =====\n", text)
    pages = {int(parts[index]): parts[index + 1] for index in range(1, len(parts), 2)}
    return {number: pages.get(number, "") for number in range(start, end + 1)}


QUALITY_NAME_FIXES = {
    "Астральный Хамеле он": "Астральный Хамелеон",
    "Естественный Имм унитет": "Естественный Иммунитет",
    "Исключительный А трибут": "Исключительный Атрибут",
    "Магическое Сопро тивление": "Магическое Сопротивление",
    "Устойчивость к пат огенам/токсинам": "Устойчивость к патогенам/токсинам",
    "Нитама Спортер": "Нитама Спортер",
    "Concentration": "Сосредоточенная Концентрация",
    "Низкая Болевая Ус тойчивость": "Низкая Болевая Устойчивость",
    "Слабая Иммунная Си стема": "Слабая Иммунная Система",
    "Смахивающий На Орк а": "Смахивающий На Орка",
    "Утрата Увереннос ти": "Утрата Уверенности",
    "Чувствительная Си стема": "Чувствительная Система",
    "Стойкость": "Стойкость",
}


def tidy_quality_name(value: str) -> str:
    value = re.sub(r"\s+", " ", value).strip(" .,-–—:;")
    return QUALITY_NAME_FIXES.get(value, value)


def has_cyrillic(value: str) -> bool:
    return bool(re.search(r"[А-Яа-яЁё]", value))


def has_latin(value: str) -> bool:
    return bool(re.search(r"[A-Za-z]", value))


def russian_title_before(lines: list[str], index: int) -> str:
    """Picks the localized title above a price line, with English as fallback."""
    candidates = []
    for probe in range(index - 1, max(-1, index - 5), -1):
        line = lines[probe].strip()
        if not line:
            continue
        if line.lower() in {"положительные", "отрицательные", "качества", "новые качества"}:
            break
        if re.fullmatch(r"[\d\s,.-]+", line) or line in {"CHROME FLESH", "DATA TRAILS", ">DATA TRAILS <<"}:
            continue
        candidates.append(line)
        if has_cyrillic(line):
            latin = re.search(r"[A-Za-z]", line)
            if latin and has_cyrillic(line[:latin.start()]):
                line = line[:latin.start()]
            return tidy_quality_name(line)
        if len(candidates) >= 2:
            break
    return tidy_quality_name(candidates[0]) if candidates else ""


def prepare_quality_lines(page_text: str) -> list[str]:
    lines = [line.strip() for line in page_text.splitlines() if line.strip()]
    result = []
    index = 0
    while index < len(lines):
        line = lines[index]
        if re.fullmatch(r"(?:\(?\s*)?(?:Цена|Бонус|Стоимость)\s*:\s*", line, re.I) and index + 1 < len(lines):
            line = (line + " " + lines[index + 1]).strip()
            index += 1
        result.append(line)
        index += 1
    return result


KARMA_COST_RE = re.compile(r"^(?:\(?\s*)?(?:Новые\s+Варианты,\s*)?(Цена|Бонус|Стоимость)\s*:\s*(.+)$", re.I)


def parse_quality_pages(book_id: str, start: int, end: int, core: bool = False) -> list[dict]:
    result = []
    for page_number, page_text in plain_pages(book_id, start, end).items():
        lines = prepare_quality_lines(page_text)
        for index, line in enumerate(lines):
            match = KARMA_COST_RE.match(line)
            if not match:
                continue
            keyword, raw_cost = match.group(1).lower(), match.group(2).strip()
            if "карм" not in raw_cost.lower():
                continue
            if len(raw_cost) > 90:
                continue
            nums = [int(number) for number in re.findall(r"\d+", raw_cost)]
            if not nums:
                continue
            karma = nums[0]
            polarity = "negative" if keyword == "бонус" else "positive"
            if core and page_number >= 84:
                polarity = "negative"
            rating_max = None
            if re.search(r"за\s+рейтинг|за\s+уровень", raw_cost, re.I) and len(nums) > 1:
                rating_max = nums[-1]
            title = russian_title_before(lines, index)
            if not title or len(title) < 2 or len(title) > 70:
                continue
            if re.search(r"^(стр|цена|бонус|стоимость|карм|новые|положительные|отрицательные)", title, re.I):
                continue
            karma_label = re.sub(r"\s+", " ", raw_cost).strip().strip("()").rstrip(".")
            result.append({
                "id": f"{book_id}-quality-{len(result)+1:03d}",
                "name": title,
                "kind": "quality",
                "polarity": polarity,
                "karma": karma,
                "karmaLabel": karma_label,
                "ratingMax": rating_max,
                **base.source_info(book_id, page_number),
            })
    return result


def build_core_qualities() -> list[dict]:
    return parse_quality_pages("sr5", 78, 93, core=True)


def english_title_before(lines: list[str], index: int) -> str:
    for probe in range(index - 1, max(-1, index - 5), -1):
        line = lines[probe].strip()
        if not line or line.endswith(".") or len(line) > 75:
            continue
        if re.match(r"^(?:Требование|Цена|Бонус|Стоимость|>DATA)", line, re.I):
            continue
        if has_latin(line):
            return re.sub(r"\s+", " ", line).strip(" .,:;-–—")
    return russian_title_before(lines, index)


def build_dt_qualities() -> list[dict]:
    """Data Trails prints most Russian titles after the description, but the
    English title is always the line before the cost. Use the stable one."""
    result = []
    for page_number, page_text in plain_pages("dt", 56, 61).items():
        lines = prepare_quality_lines(page_text)
        for index, line in enumerate(lines):
            match = KARMA_COST_RE.match(line)
            if not match:
                continue
            keyword, raw_cost = match.group(1).lower(), match.group(2).strip()
            if "карм" not in raw_cost.lower():
                continue
            numbers = [int(number) for number in re.findall(r"\d+", raw_cost)]
            if not numbers:
                continue
            title = english_title_before(lines, index)
            if not title or len(title) < 2 or len(title) > 75:
                continue
            result.append({
                "id": f"dt-quality-{len(result)+1:03d}",
                "name": title,
                "kind": "quality",
                "polarity": "negative" if keyword == "бонус" else "positive",
                "karma": numbers[0],
                "karmaLabel": re.sub(r"\s+", " ", raw_cost).strip().strip("()").rstrip("."),
                "ratingMax": None,
                **base.source_info("dt", page_number),
            })
    return result


def build_rg_qualities() -> list[dict]:
    result = []
    for page_number, page_text in plain_pages("rg", 170, 171).items():
        lines = [line.strip() for line in page_text.splitlines() if line.strip()]
        for index, line in enumerate(lines):
            match = re.fullmatch(r"\(([+\-−])\s*(\d+)\s*Кармы\)", line, re.I)
            if not match:
                continue
            sign, amount = match.group(1), int(match.group(2))
            title = russian_title_before(lines, index)
            if not title:
                continue
            result.append({
                "id": f"rg-quality-{len(result)+1:03d}",
                "name": title,
                "kind": "quality",
                "polarity": "positive" if sign in "-−" else "negative",
                "karma": amount,
                "karmaLabel": f"{sign}{amount} Кармы",
                "ratingMax": None,
                **base.source_info("rg", page_number),
            })
    return result


def quality_title_index_before(lines: list[str], index: int, use_english: bool = False):
    """Returns (start_line, title) for the quality immediately before a cost line."""
    if use_english:
        for probe in range(index - 1, max(-1, index - 6), -1):
            line = lines[probe].strip()
            if not line or line.endswith(".") or len(line) > 80:
                continue
            if re.match(r"^(?:Требование|Цена|Бонус|Стоимость|>DATA)", line, re.I):
                continue
            if has_latin(line):
                return probe, re.sub(r"\s+", " ", line).strip(" .,:;-–—")

    latin_fallback = []
    for probe in range(index - 1, max(-1, index - 7), -1):
        line = lines[probe].strip()
        if not line:
            continue
        if line.lower() in {"положительные", "отрицательные", "качества", "новые качества"}:
            break
        if re.fullmatch(r"[\d\s,.-]+", line) or line in {"CHROME FLESH", "DATA TRAILS", ">DATA TRAILS <<"}:
            continue
        if has_cyrillic(line):
            latin = re.search(r"[A-Za-z]", line)
            title = line[:latin.start()] if latin and has_cyrillic(line[:latin.start()]) else line
            title = tidy_quality_name(title)
            if len(title) >= 2:
                return probe, title
        if has_latin(line) and len(line) < 80 and not line.endswith("."):
            latin_fallback.append((probe, tidy_quality_name(line)))
        if len(latin_fallback) > 3:
            break
    if latin_fallback:
        return latin_fallback[-1]
    return index, ""


def prepare_quality_lines_v2(page_text: str) -> list[str]:
    """Join lines split inside a cost expression, including long parentheticals."""
    lines = [line.strip() for line in page_text.splitlines() if line.strip()]
    result = []
    index = 0
    while index < len(lines):
        line = lines[index]
        if re.match(r"^\(?\s*(?:Цена|Бонус|Стоимость)\s*:", line, re.I):
            parts = [line]
            probe = index
            while probe + 1 < len(lines) and len(parts) < 5:
                joined = " ".join(parts)
                unbalanced = joined.count("(") > joined.count(")")
                no_number = not re.search(r"\d", joined)
                if not (unbalanced or no_number):
                    break
                probe += 1
                parts.append(lines[probe])
                if not re.match(r"^[\(\)\d\s,.а-яёА-ЯЁa-zA-Z:;–—-]+$", lines[probe]) and probe - index > 2:
                    break
            line = re.sub(r"\s+", " ", " ".join(parts)).strip()
            index = probe
        result.append(line)
        index += 1
    return result


def quality_summary(text: str, limit: int = 520) -> str:
    text = re.sub(r"\s+", " ", text).strip()
    if not text:
        return ""
    # Stop before running headers/footers if they happen to be inside the slice.
    text = re.sub(r"\s+(?:CHROME FLESH|DATA TRAILS|STREET GRIMOIRE)\b.*$", "", text, flags=re.I)
    ends = [m.end() for m in re.finditer(r"[.!?](?=\s+[А-ЯЁA-Z«\"“]|$)", text)]
    end = len(text)
    if ends:
        chosen = ends[0]
        for candidate in ends[1:]:
            if candidate <= 470:
                chosen = candidate
            else:
                break
        end = chosen
    end = min(end, limit)
    value = text[:end].strip()
    if len(value) < 12:
        return ""
    if not value.endswith((".", "!", "?", "…")):
        value = value.rsplit(" ", 1)[0].rstrip(" ,;:—–-") + "…"
    return value


def quality_levels(raw_cost: str) -> tuple[list[dict], int, str]:
    numbers = [int(number) for number in re.findall(r"\d+", raw_cost)]
    if not numbers:
        return [], 1, "fixed"
    low = raw_cost.lower()
    if re.search(r"за\s+(?:рейтинг|уровень)", low):
        per_level = numbers[0]
        maximum = numbers[-1] if len(numbers) > 1 else 1
        maximum = max(1, min(maximum, 20))
        levels = [
            {"value": level, "karma": level * per_level, "label": f"{level} ур. · {level * per_level} Кармы"}
            for level in range(1, maximum + 1)
        ]
        return levels, maximum, "perLevel"
    if " до " in low and len(numbers) >= 2:
        start, finish = min(numbers[0], numbers[1]), max(numbers[0], numbers[1])
        start, finish = max(0, start), min(finish, start + 30)
        levels = [
            {"value": position + 1, "karma": number, "label": f"{number} Кармы"}
            for position, number in enumerate(range(start, finish + 1))
        ]
        return levels, len(levels), "options"
    if (len(numbers) > 1 and (" или " in low or "," in raw_cost)):
        values = []
        for number in numbers:
            if number not in values:
                values.append(number)
        levels = [
            {"value": position + 1, "karma": number, "label": f"{number} Кармы"}
            for position, number in enumerate(values)
        ]
        return levels, len(levels), "options"
    return [], 1, "fixed"


def parse_quality_pages_v2(book_id: str, start: int, end: int, core: bool = False) -> list[dict]:
    result = []
    for page_number, page_text in plain_pages(book_id, start, end).items():
        lines = prepare_quality_lines_v2(page_text)
        records = []
        for index, line in enumerate(lines):
            if book_id == "rg":
                match = re.fullmatch(r"\(([+\-−])\s*(\d+)\s*Кармы\)", line, re.I)
                if not match:
                    continue
                sign, amount = match.group(1), int(match.group(2))
                keyword = "цена" if sign in "-−" else "бонус"
                raw_cost = f"{sign}{amount} Кармы"
            else:
                match = KARMA_COST_RE.match(line)
                if not match:
                    continue
                keyword, raw_cost = match.group(1).lower(), match.group(2).strip()
            if "карм" not in raw_cost.lower() or len(raw_cost) > 180:
                continue
            numbers = [int(number) for number in re.findall(r"\d+", raw_cost)]
            if not numbers:
                continue
            title_start, title = quality_title_index_before(lines, index, book_id == "dt")
            title = re.sub(r"\s+", " ", title).strip()
            if not title or len(title) < 2 or len(title) > 80:
                continue
            if re.match(r"^(?:стр\.|цена\b|бонус\b|стоимость\b|карм|новые\b|положительные\b|отрицательные\b)", title, re.I):
                continue
            polarity = "negative" if keyword == "бонус" else "positive"
            if core and page_number >= 84:
                polarity = "negative"
            levels, rating_max, cost_mode = quality_levels(raw_cost)
            karma_value = levels[0]["karma"] if levels else numbers[0]
            label = re.sub(r"\s+", " ", raw_cost).strip().strip("()").rstrip(".")
            label = re.sub(r"м\s*а\s*к\s*с\s*и\s*м\s*а\s*л\s*ь\s*н\s*ы\s*й", "максимальный", label, flags=re.I)
            if label.count("(") > label.count(")"):
                label += ")"
            records.append({
                "_title_start": title_start,
                "_cost_end": index,
                "name": title,
                "kind": "quality",
                "polarity": polarity,
                "karma": karma_value,
                "karmaLabel": label,
                "costMode": cost_mode,
                "levels": levels,
                "ratingMax": rating_max,
                **base.source_info(book_id, page_number),
            })
        for record_index, record in enumerate(records):
            next_title = records[record_index + 1]["_title_start"] if record_index + 1 < len(records) else len(lines)
            desc_lines = lines[record["_cost_end"] + 1:next_title]
            record["summary"] = quality_summary(" ".join(desc_lines))
            record.pop("_title_start", None)
            record.pop("_cost_end", None)
            result.append(record)
    return result


def dedupe(items: list[dict]) -> list[dict]:
    seen = set()
    result = []
    for item in items:
        key = (item.get("name", "").lower(), item.get("polarity") or item.get("kind"))
        if key in seen:
            continue
        seen.add(key)
        result.append(item)
    return result


def build_qualities() -> list[dict]:
    items = []
    items += parse_quality_pages_v2("sr5", 78, 93, core=True)
    items += parse_quality_pages_v2("rg", 170, 171)
    items += parse_quality_pages_v2("r5", 36, 37)
    items += parse_quality_pages_v2("cf", 58, 63)
    items += parse_quality_pages_v2("dt", 56, 61)
    items = dedupe(items)
    counters = {}
    for item in items:
        prefix = f"{item['book']}-quality"
        counters[prefix] = counters.get(prefix, 0) + 1
        item["id"] = f"{prefix}-{counters[prefix]:03d}"
    return items


LIFESTYLES = [
    {"name": "Уличный", "cost": 0, "note": "Сон на улице, отсутствие постоянного жилья и защиты.", "comfort": 0, "comfortMax": 1, "security": 0, "securityMax": 1, "neighborhood": 0, "neighborhoodMax": 1, "points": 2},
    {"name": "Сквоттер", "cost": 500, "note": "Заброшенное здание или подвал; минимум удобств.", "comfort": 1, "comfortMax": 2, "security": 1, "securityMax": 2, "neighborhood": 1, "neighborhoodMax": 2, "points": 2},
    {"name": "Низкий", "cost": 2000, "note": "Тесная квартира в дешёвом районе.", "comfort": 2, "comfortMax": 3, "security": 2, "securityMax": 3, "neighborhood": 2, "neighborhoodMax": 3, "points": 3},
    {"name": "Средний", "cost": 5000, "note": "Обычное жильё с базовыми удобствами.", "comfort": 3, "comfortMax": 4, "security": 3, "securityMax": 4, "neighborhood": 4, "neighborhoodMax": 5, "points": 4},
    {"name": "Высокий", "cost": 10000, "note": "Хорошая квартира или дом, охраняемый район.", "comfort": 4, "comfortMax": 6, "security": 4, "securityMax": 6, "neighborhood": 5, "neighborhoodMax": 6, "points": 6},
    {"name": "Роскошный", "cost": 100000, "note": "Элитное жильё, максимум комфорта и безопасности.", "comfort": 5, "comfortMax": 7, "security": 5, "securityMax": 8, "neighborhood": 5, "neighborhoodMax": 7, "points": 12},
    {"name": "Убежище", "cost": 1000, "note": "Изолированное убежище; дороже скваттера, но безопаснее. Включает опцию «Не-дом».", "comfort": 1, "comfortMax": 2, "security": 1, "securityMax": 4, "neighborhood": 1, "neighborhoodMax": 4, "points": 4, "book": "rf", "page": 277},
    {"name": "Путешествующий", "cost": 3000, "note": "Жизнь в движении: ежемесячно новое случайное место.", "comfort": 2, "comfortMax": 4, "security": 2, "securityMax": 4, "neighborhood": 2, "neighborhoodMax": 4, "points": "1к6 + 2", "book": "rf", "page": 278},
    {"name": "Коммерческий", "cost": 8000, "note": "Рабочее помещение с мастерской и разрешением на торговлю.", "comfort": 3, "comfortMax": 4, "security": 3, "securityMax": 7, "neighborhood": 4, "neighborhoodMax": 6, "points": 4, "book": "rf", "page": 278},
]


def build_lifestyles() -> list[dict]:
    return [
        {
            "id": f"sr5-lifestyle-{index+1}", "name": item["name"], "kind": "lifestyle",
            "cost": item["cost"], "costLabel": f"{item['cost']:,}".replace(",", " ") + " ¥/мес", "note": item["note"],
            "comfort": item["comfort"], "comfortMax": item["comfortMax"],
            "security": item["security"], "securityMax": item["securityMax"],
            "neighborhood": item["neighborhood"], "neighborhoodMax": item["neighborhoodMax"],
            "points": item["points"],
            **base.source_info(item.get("book", "sr5"), item.get("page", 405)),
        }
        for index, item in enumerate(LIFESTYLES)
    ]


LIFESTYLE_UPGRADES = [
    {"name": "Арсенал", "type": "Актив", "points": 2, "monthlyCost": 1000, "minLifestyle": "Высокий", "summary": "Оружейная с запасным оружием и боеприпасами; можно восстанавливать повреждения оружия."},
    {"name": "Бассейн", "type": "Актив", "points": 1, "monthlyCost": 100, "minLifestyle": "Средний", "summary": "Домашний бассейн для отдыха и физических упражнений."},
    {"name": "Блок обработки сои", "type": "Актив", "points": 1, "monthlyCost": 20, "minLifestyle": "Средний", "summary": "Пищевой принтер; уменьшает урон от усталости при пищевой аллергии на 1."},
    {"name": "Бункер", "type": "Актив", "points": 2, "monthlyCost": 1000, "minLifestyle": "Высокий", "summary": "Укреплённая комната с прочными стенами и замком повышенного рейтинга."},
    {"name": "Внутренний дендрарий", "type": "Актив", "points": 2, "monthlyCost": 500, "minLifestyle": "Высокий", "summary": "Комната живой растительности; уменьшает урон от усталости из-за аллергии на окружение на 1."},
    {"name": "Грид-подписка", "type": "Актив", "points": 1, "monthlyCost": 50, "minLifestyle": "Средний", "summary": "Личный медиасервис: музыка, фильмы и подписки без лишней рекламы."},
    {"name": "Двор", "type": "Актив", "points": 2, "monthlyCost": 50, "minLifestyle": "Низкий", "summary": "Небольшой участок под открытым небом рядом с жильём."},
    {"name": "Железнодорожный проездной", "type": "Услуга", "points": 1, "monthlyCost": 75, "minLifestyle": "Средний", "summary": "Месячный проездной на пригородные поезда и маглев."},
    {"name": "Завсегдатай местного бара", "type": "Внешние", "points": 1, "monthlyCost": 25, "minLifestyle": "Низкий", "summary": "В любимом баре персонажа знают; там можно перекусить и завести знакомства."},
    {"name": "Качалка", "type": "Актив", "points": 2, "monthlyCost": 300, "minLifestyle": "Средний", "summary": "Домашний тренажёрный зал для силовых тренировок."},
    {"name": "Комната для медитаций / бэт-пещера", "type": "Актив", "points": 2, "monthlyCost": 100, "minLifestyle": "Средний", "summary": "Личное помещение для медитаций, коллекции или уединения."},
    {"name": "Мастерская / фабрика", "type": "Актив", "points": 2, "monthlyCost": 2500, "minLifestyle": "Средний", "summary": "Рабочее место с электричеством и инструментами для ремонта снаряжения."},
    {"name": "Морозильное помещение", "type": "Актив", "points": 1, "monthlyCost": 1000, "minLifestyle": "Коммерческий", "summary": "Большая холодильная камера для хранения товаров."},
    {"name": "Общественный транспорт", "type": "Услуга", "points": 1, "monthlyCost": 50, "minLifestyle": "Низкий", "summary": "Месячный проездной на автобус, метро или другой местный транспорт."},
    {"name": "Спортплощадка", "type": "Актив", "points": 2, "monthlyCost": 300, "minLifestyle": "Высокий", "summary": "Небольшая частная спортивная площадка."},
    {"name": "Стрельбище", "type": "Актив", "points": 2, "monthlyCost": 500, "minLifestyle": "Высокий", "summary": "Домашний тир; ускоряет освоение огнестрельного оружия."},
    {"name": "Тайная комната", "type": "Актив", "points": 1, "monthlyCost": 20, "minLifestyle": "Сквоттер", "summary": "Скрытое помещение примерно два на два метра."},
    {"name": "Теплица", "type": "Актив", "points": 2, "monthlyCost": 500, "minLifestyle": "Высокий", "summary": "Небольшая теплица: можно выращивать овощи, травы и цветы."},
    {"name": "Торговля: ломбард / барахолка", "type": "Услуга", "points": 2, "monthlyCost": 10000, "minLifestyle": "Коммерческий", "summary": "Возможность перепродавать подержанные легальные товары."},
    {"name": "Торговля: поддержанные товары", "type": "Услуга", "points": 2, "monthlyCost": 10000, "minLifestyle": "Коммерческий", "summary": "Место для продажи одного выбранного типа подержанных товаров."},
    {"name": "Торговля: товары", "type": "Услуга", "points": 1, "monthlyCost": 10000, "minLifestyle": "Коммерческий", "summary": "Место для продажи одного выбранного типа легальных товаров."},
    {"name": "Чистильщик", "type": "Услуга", "points": 4, "monthlyCost": 10000, "minLifestyle": "Нет", "summary": "Служба, которая очищает место происшествия и убирает тела."},
]


def build_lifestyle_upgrades() -> list[dict]:
    result = []
    for index, item in enumerate(LIFESTYLE_UPGRADES):
        monthly = item["monthlyCost"]
        result.append({
            "id": f"rf-lifestyle-upgrade-{index+1:02d}",
            "name": item["name"],
            "kind": "lifestyleUpgrade",
            "type": item["type"],
            "points": item["points"],
            "monthlyCost": monthly,
            "monthlyLabel": f"{monthly:,}".replace(",", " ") + " ¥/мес",
            "minLifestyle": item["minLifestyle"],
            "summary": item["summary"],
            "book": "rf",
            "source": "Run Faster",
        })
    return result


GEAR_MISC = [
    {"name": "Аптечка", "group": "Медицина и химия", "cost": None, "costPerRating": 250, "isRated": True, "ratingMin": 1, "ratingMax": 6, "avail": "", "summary": "Бонус +Рейтинг к пределу Первой Помощи; хватает на несколько применений до пополнения."},
    {"name": "Расходники аптечки", "group": "Медицина и химия", "cost": 100, "avail": "", "summary": "Пополнение для аптечки после применения."},
    {"name": "Биомонитор", "group": "Медицина и химия", "cost": 300, "avail": "3", "summary": "Браслет, который следит за жизненными показателями и может вызвать помощь."},
    {"name": "Одноразовый шприц", "group": "Медицина и химия", "cost": 10, "avail": "3", "summary": "Пластиковый шприц для одной инъекции."},
    {"name": "Пластырь-противоядие", "group": "Медицина и химия", "cost": None, "costPerRating": 50, "isRated": True, "ratingMin": 1, "ratingMax": 6, "avail": "", "summary": "Добавляет рейтинг пластыря к проверкам сопротивления токсинам в течение 20 минут."},
    {"name": "Стим-пластырь", "group": "Медицина и химия", "cost": None, "costPerRating": 25, "isRated": True, "ratingMin": 1, "ratingMax": 6, "avail": "6", "summary": "Убирает рейтинг пластыря клеток оглушающего урона на (Рейтинг × 10) минут; затем возвращает урон."},
    {"name": "Травмо-пластырь", "group": "Медицина и химия", "cost": 500, "avail": "6", "summary": "Стабилизирует умирающего персонажа; проверка Тела вместо Первой Помощи."},
    {"name": "Хим-пластырь", "group": "Медицина и химия", "cost": 200, "avail": "6", "summary": "Пустой пластырь, в который можно ввести одну дозу химиката или токсина."},
    {"name": "Пластырь-транквилизатор", "group": "Медицина и химия", "cost": None, "costPerRating": 20, "isRated": True, "ratingMin": 1, "ratingMax": 6, "avail": "6", "summary": "Наносит рейтинг пластыря клеток оглушающего урона; сопротивление только Телом."},
    {"name": "Катализатор распада", "group": "Медицина и химия", "cost": 120, "avail": "8Н", "summary": "Ускоряет разложение органики."},
    {"name": "Обычный трос, 100 м", "group": "Страховка и тросы", "cost": 50, "avail": "", "summary": "Прочный обычный трос для спуска и страховки."},
    {"name": "Микротрос, 100 м", "group": "Страховка и тросы", "cost": 50, "avail": "4", "summary": "Тонкий лёгкий трос для скрытной работы."},
    {"name": "Миометрический трос, 10 м", "group": "Страховка и тросы", "cost": 200, "avail": "10", "summary": "Прочный управляемый трос для подъёма и спуска."},
    {"name": "Скрытый трос, 100 м", "group": "Страховка и тросы", "cost": 85, "avail": "8Н", "summary": "Трос, который трудно заметить без специального поиска."},
    {"name": "Набор выживальщика", "group": "Выживание", "cost": 4200, "avail": "", "summary": "Всё необходимое для длительного пребывания в дикой местности."},
]


def build_gear_misc() -> list[dict]:
    result = []
    for index, item in enumerate(GEAR_MISC):
        is_rated = bool(item.get("isRated"))
        cost_per_rating = item.get("costPerRating")
        entry = {
            "id": f"sr5-gear-misc-{index+1:03d}",
            "name": item["name"],
            "kind": "gearMisc",
            "group": item["group"],
            "cost": item["cost"],
            "costLabel": (
                f"Рейтинг × {cost_per_rating:,} ¥".replace(",", " ")
                if is_rated and cost_per_rating is not None
                else f"{item['cost']:,}".replace(",", " ") + " ¥"
            ),
            "avail": item["avail"],
            "summary": item["summary"],
            "isRated": is_rated,
            "ratingMin": item.get("ratingMin", 1),
            "ratingMax": item.get("ratingMax", 1),
            "costPerRating": cost_per_rating,
            "book": "sr5",
            "source": "ОКП SR5",
        }
        result.append(entry)
    return result


# ---------------------------------------------------------------------------
# Magic. Pages are rebuilt as two columns using the PDF text coordinates, not
# plain text order, because the books put spell entries side by side.
# ---------------------------------------------------------------------------

try:
    from pypdf import PdfReader
except ImportError:  # only needed while regenerating the catalog
    PdfReader = None


PDF_FILE = {
    "sr5": "Shadowrun_5_rus_v1_8.pdf",
    "rg": "Run_amp_Gun_rus_v1_0.pdf",
    "r5": "Shadowrun_Rigger_5_0_rus_v1_0.pdf",
    "sg": "Shadowrun_Street_Grimoire_rus_v_1_0.pdf",
    "cf": "Chrome_Flesh_rus_v1_0.pdf",
    "dt": "Shadowrun_Data_Trails_rus_v_1_0.pdf",
    "rf": "Shadowrun_5_rus_Run_Faster_v_1_2.pdf",
}


def pdf_columns(book_id: str, start: int, end: int) -> dict[int, list[list[str]]]:
    if PdfReader is None:
        raise RuntimeError("pypdf is required to rebuild spell catalogs")
    reader = PdfReader(str(base.ROOT / PDF_FILE[book_id]))
    output: dict[int, list[list[str]]] = {}
    for number in range(start, end + 1):
        page = reader.pages[number - 1]
        fragments: list[tuple[float, float, str]] = []

        def visitor(text, _cm, tm, _font_dict, _font_size):
            value = re.sub(r"\s+", " ", text.replace("\n", " ")).strip()
            if value:
                fragments.append((round(tm[5], 1), round(tm[4], 1), value))

        page.extract_text(visitor_text=visitor)
        fragments.sort(key=lambda entry: (-entry[0], entry[1]))
        groups: list[list] = []
        for y, x, text in fragments:
            if not groups or abs(groups[-1][0] - y) > 1.8:
                groups.append([y, []])
            groups[-1][1].append((x, text))
        split_x = float(page.mediabox.width) * 0.48
        columns = [[], []]
        for _y, pairs in groups:
            # Stable sort is important: colon fragments share the same x as the
            # label and must stay in stream order.
            pairs.sort(key=lambda pair: pair[0])
            sides = [
                " ".join(text for x, text in pairs if x < split_x).strip(),
                " ".join(text for x, text in pairs if x >= split_x).strip(),
            ]
            for index, value in enumerate(sides):
                if value:
                    columns[index].append(re.sub(r"\s+", " ", value))
        output[number] = columns
    return output


SKILL_SUMMARY_ALIASES = {
    "Академическое Знание": ["академическиезнания", "академическоезнание"],
    "Занимательное Знание": ["занимательныезнания", "занимательноезнание"],
    "Профессиональное Знание": ["профессиональныезнания", "профессиональноезнание"],
    "Уличное Знание": ["уличныезнания", "уличноезнание"],
}

SKILL_SUMMARY_FALLBACKS = {
    "Экзотическое Рукопашное Оружие (конкретное)": "Владение конкретным видом экзотического рукопашного оружия: кнутом, цепом, глефой или другим необычным оружием. Навык приобретается отдельно для каждого типа такого оружия.",
    "Академическое Знание": "Знания в академических дисциплинах: биология, медицина, теория магии, история, философия и другие науки. Связано с Логикой.",
    "Занимательное Знание": "Знания о хобби, популярной культуре, музыке, спорте и других увлечениях. Связано с Интуицией.",
    "Профессиональное Знание": "Знания в рамках профессии или ремесла: журналистика, бизнес, закон, военная служба и тому подобное. Связано с Логикой.",
    "Уличное Знание": "Знания о жизни улиц: бандах, слухах, местных маршрутах, скупщиках и том, как выживать в районе. Связано с Интуицией.",
    "Артефакторика": "Создание магических фоков. Навык также позволяет анализировать и распознавать характеристики и предназначение существующих фоков.",
}

SKILL_HEADING_ATTRIBUTES = [
    "ловкость", "тело", "реакция", "сила", "харизма",
    "интуиция", "логика", "силаволи", "магия", "резонанс",
]


def skill_cyr(value: str) -> str:
    return re.sub(r"[^А-Яа-яЁё]", "", value).lower().replace("ё", "е")


def skill_heading_matches(line: str, base: str) -> bool:
    normalized = skill_cyr(line)
    if not normalized.startswith(base):
        return False
    if "страниц" in normalized:
        return False
    rest = normalized[len(base):]
    if len(rest) <= 16:
        return True
    # The source sometimes repeats the skill name after its attribute
    # ("Запугивание (Харизма) Запугивание"). Such headings are longer.
    return len(rest) <= 38 and any(rest.startswith(attribute) for attribute in SKILL_HEADING_ATTRIBUTES)


def annotate_skill_summaries(skills: list[dict]) -> None:
    """Adds a short extracted description to each core active skill."""
    pages = pdf_columns("sr5", 138, 160)
    lines: list[str] = []
    for page in range(138, 161):
        for column in pages.get(page, []):
            for raw in column:
                line = re.sub(r"\s+", " ", raw).strip()
                if line:
                    lines.append(line)

    names = [skill["name"] for skill in skills]

    def base_forms(name: str) -> list[str]:
        base = re.sub(r"\s*\([^)]*\)\s*$", "", name)
        return [item for item in [skill_cyr(base), *SKILL_SUMMARY_ALIASES.get(name, [])] if item]

    found: dict[str, list[str]] = {}
    for index, line in enumerate(lines):
        if not re.sub(r"\s+", "", line.lower()).startswith("поумолчанию"):
            continue
        chosen = None
        for probe in range(index - 1, max(-1, index - 320), -1):
            previous = lines[probe]
            for name in names:
                if any(skill_heading_matches(previous, base) for base in base_forms(name)):
                    chosen = (probe, name)
                    break
            if chosen:
                break
        if not chosen:
            continue
        heading_index, name = chosen
        fragments = []
        for text in lines[heading_index + 1:index]:
            if not re.search(r"[А-Яа-яЁё]", text):
                continue
            if re.search(r"[A-Za-z]", text):
                continue
            if ">>" in text or "<<" in text or re.fullmatch(r"\d+", text):
                continue
            fragments.append(text)
        summary = quality_summary(" ".join(fragments), limit=520)
        if summary:
            found.setdefault(name, []).append(summary)

    for skill in skills:
        name = skill["name"]
        candidates = found.get(name, [])
        summary = max(candidates, key=len) if candidates else ""
        skill["summary"] = summary or SKILL_SUMMARY_FALLBACKS.get(name, "")


WEAPON_MOD_DESCRIPTIONS = {
    "Аккумуляторная обойма": "Съёмная батарея на 10 блоков питания; ставится в оружие, расходующее энергию, вместо обычной обоймы.",
    "Аккумуляторный подсумок": "Батарея на 20 блоков питания. Носится на ремне и подключается к оружию шнуром.",
    "Аккумуляторный ранец": "Батарея на 30 блоков питания. Носится за спиной и подключается к оружию шнуром.",
    "Амортизатор": "Гасит отдачу: снижает штраф отдачи при стрельбе на 1.",
    "Аэроподрыв": "Аксессуар для подрыва боеприпасов в воздухе; устанавливается на оружие, которое может стрелять такими боеприпасами.",
    "Быстро расстёгиваемая кобура": "Кобура с быстрым доступом: помогает быстрее выхватить пистолет.",
    "Газоотвод": "Снижает штраф от отдачи. Полезен оружию с очередным или автоматическим огнём; рейтинг — от 1 до 3.",
    "Гирокрепление": "Гироскопическая стабилизация оружия: помогает удерживать тяжёлый ствол и снижает штрафы при стрельбе.",
    "Глушитель/шумоподавитель": "Глушит звук выстрела и скрывает вспышку. Подходит для огнестрельного оружия.",
    "Запасная обойма": "Дополнительная обойма к оружию с магазинным питанием.",
    "Лазерный прицел": "Лазерный целеуказатель: подсвечивает цель и даёт +1 кубик к проверкам стрельбы.",
    "Маячок": "RFID-метка с функциями метки безопасности и скрытой метки. Помогает найти потерянное оружие.",
    "Модификация под экстремальную среду": "Уровень 1 защищает оружие от полярных и пустынных условий, уровень 2 — от всех экстремальных условий. Слот не занимает.",
    "Оптический прицел": "Оптический прицел для точной стрельбы на дальней дистанции.",
    "Оружейная камера": "Камера на оружии записывает всё, на что направлен ствол.",
    "Оружейная личность": "Биометрическая блокировка: пользоваться оружием может только человек с подходящими данными.",
    "Оружейный комлинк": "Встроенный комлинк для оружия: связь и координация без отдельного устройства.",
    "Передняя рукоять": "Передняя рукоять для длинного оружия: удобнее удерживать ствол и контролировать отдачу.",
    "Перископ": "Позволяет целиться из-за укрытия, не высовываясь.",
    "Подствольная бензопила": "Бензопила под стволом: используется в ближнем бою как оружие.",
    "Подствольный бола-метатель": "Запускает боло — верёвочную сеть, затягивающуюся на цели.",
    "Подствольный гранатомет": "Подствольный гранатомёт для стрельбы гранатами.",
    "Подствольный кошкомёт": "Подствольный кошкомёт для метания кошки с тросом.",
    "Подствольный огнемёт": "Компактный огнемёт под стволом.",
    "Продвинутая система безопасности": "Биометрическая и электронная защита от попыток воспользоваться чужим оружием.",
    "Иммобилайзер": "Наглухо блокирует оружие; для разблокировки нужен Набор оружейника и Длительная проверка Оружейника + Логика (12, 5 минут).",
    "Самоподрыв": "Аварийный подрыв оружия при несанкционированном доступе.",
    "Самоуничтожение": "В случае несанкционированного использования превращает оружие в бесполезный кусок металла.",
    "Электрошокер": "Встроенный электрошокер наносит урон тому, кто попытается использовать чужое оружие. Три разряда с перезарядкой.",
    "Ремень": "Оружейный ремень для переноски. Сам по себе бонуса к отдаче не даёт.",
    "Рукоятка Геккон": "Гекконовая рукоять для более надёжного хвата и удержания оружия.",
    "Система набедренного упора": "Переносит часть веса громоздкого оружия на бедро; помогает удобнее носить и удерживать его.",
    "Система распознавания цели": "Система «свой-чужой»: использует RFID-метки и профили изображений, чтобы не стрелять по союзникам. Базово хранит 10 профилей.",
    "Дополнительный набор RFID или GPS данных": "Добавляет 10 RFID-меток или GPS-профилей к системе распознавания цели.",
    "Профили изображений": "Добавляет 10 профилей изображений к системе распознавания цели.",
    "Расширенное распознавание изображений": "Улучшает распознавание силуэтов и изображений в системе «свой-чужой».",
    "Складной приклад": "Складной приклад для длинного оружия: улучшает устойчивость при стрельбе и уменьшает длину оружия в походном положении.",
    "Скользящее крепление": "Быстросъёмное крепление: позволяет снять или поставить аксессуар быстрее обычного.",
    "Скрытая быстро расстёгиваемая кобура": "Скрытая кобура с быстрым доступом: пистолет легче спрятать и быстрее выхватить.",
    "Скрытая кобура": "Скрытая кобура для пистолета: оружие труднее заметить.",
    "Скрытое оружейное крепление": "Скрытое крепление для оружия под одеждой или в снаряжении.",
    "Смартган, внешний": "Внешний смартган: связывает оружие с комлинком и сенсорами пользователя; прицел и сведения о цели приходят в дополненную реальность.",
    "Смартган, внутренний": "Встроенный смартган: то же, что внешний, но качество модификации на 2 выше; вдвое дороже оружия.",
    "Сошки": "Сошки для упора длинного оружия: помогают при стрельбе с устойчивой позиции.",
    "Тренога": "Тренога для устойчивой стрельбы из длинного или тяжёлого оружия с места.",
    "Улучшенный дальномер": "Лазерный дальномер: измеряет дистанцию и снабжает данными систему распознавания цели.",
    "Умная стрелковая платформа": "Платформа для автоматического наведения и стрельбы из установленного оружия.",
    "Ускоритель заряжания": "Ускоряет заряжание и перезарядку магазинного оружия.",
    "Утяжелитель ствола": "Утяжелитель стабилизирует ствол при стрельбе.",
    "Инфракрасный": "Инфракрасная подсветка: видна только через приборы ночного видения или ИК-оптику.",
    "Стандартный": "Обычный фонарь, закреплённый на оружии.",
    "Сумеречный": "Сумеречная подсветка для малозаметного освещения.",
    "Штык": "Штык для рукопашной атаки; устанавливается на длинное оружие.",
}

WEAPON_MOD_COMPATIBILITY = {
    "Маячок": "any", "Ремень": "any", "Скрытое оружейное крепление": "any",
    "Быстро расстёгиваемая кобура": "pistol",
    "Скрытая быстро расстёгиваемая кобура": "pistol",
    "Скрытая кобура": "pistol",
    "Передняя рукоять": "longgun", "Перископ": "longgun",
    "Подствольная бензопила": "longgun", "Подствольный бола-метатель": "longgun",
    "Подствольный гранатомет": "longgun", "Подствольный кошкомёт": "longgun",
    "Подствольный огнемёт": "longgun", "Складной приклад": "longgun",
    "Система набедренного упора": "longgun", "Сошки": "longgun",
    "Тренога": "longgun", "Штык": "longgun",
    "Умная стрелковая платформа": "longgun", "Гирокрепление": "longgun",
    "Газоотвод": "auto",
    "Глушитель/шумоподавитель": "firearm",
    "Оружейная личность": "firearm", "Оружейный комлинк": "firearm",
    "Оружейная камера": "firearm", "Продвинутая система безопасности": "firearm",
    "Иммобилайзер": "firearm", "Самоподрыв": "firearm",
    "Самоуничтожение": "firearm", "Электрошокер": "firearm",
    "Амортизатор": "firearm", "Смартган, внешний": "firearm",
    "Смартган, внутренний": "firearm",
    "Система распознавания цели": "firearm",
    "Дополнительный набор RFID или GPS данных": "firearm",
    "Профили изображений": "firearm", "Расширенное распознавание изображений": "firearm",
    "Улучшенный дальномер": "firearm", "Ускоритель заряжания": "firearm",
}

WEAPON_MOD_INCOMPATIBLE = {
    "Сошки": ["Передняя рукоять", "Гирокрепление", "Ремень", "Тренога", "Утяжелитель ствола"],
    "Складной приклад": ["Система набедренного упора", "Амортизатор", "Ремень"],
    "Передняя рукоять": ["Сошки", "Гирокрепление", "Тренога", "Утяжелитель ствола"],
    "Гирокрепление": ["Сошки", "Передняя рукоять", "Тренога", "Ремень", "Утяжелитель ствола"],
    "Система набедренного упора": ["Складной приклад", "Амортизатор", "Ремень"],
    "Амортизатор": ["Складной приклад", "Система набедренного упора", "Амортизатор", "Ремень"],
    "Ремень": ["Сошки", "Складной приклад", "Гирокрепление", "Система набедренного упора", "Тренога", "Утяжелитель ствола"],
    "Тренога": ["Сошки", "Передняя рукоять", "Гирокрепление", "Ремень", "Утяжелитель ствола"],
    "Утяжелитель ствола": ["Сошки", "Передняя рукоять", "Гирокрепление", "Ремень", "Тренога"],
}

ARMOR_MODS = [
    {"name": "Химзащита", "capacity": 6, "ratingBased": True, "ratingMax": 6, "costPerRating": 250,
     "summary": "Водостойкие материалы и нейтрализующие агенты защищают от токсинов с контактным переносом. Добавляйте рейтинг модификации к проверкам сопротивления таким токсинам."},
    {"name": "Химпрокладка", "capacity": 6, "ratingBased": False, "cost": 3000,
     "summary": "Герметичная система контроля среды для полной брони со шлемом. Активируется Сложным действием; защищает от химических и токсических агентов в окружающей среде."},
    {"name": "Сопротивление Огню", "capacity": 6, "ratingBased": True, "ratingMax": 6, "costPerRating": 250,
     "summary": "Огнестойкие негорючие материалы. Добавляйте рейтинг модификации к значению Брони при сопротивлении огненным атакам и возгоранию."},
    {"name": "Утеплитель", "capacity": 6, "ratingBased": True, "ratingMax": 6, "costPerRating": 250,
     "summary": "Термальные волокна защищают от холода. Добавляйте рейтинг модификации к значению Брони при сопротивлении Холодному урону."},
    {"name": "Непроводящая", "capacity": 6, "ratingBased": True, "ratingMax": 6, "costPerRating": 250,
     "summary": "Диэлектрические материалы защищают от электричества. Добавляйте рейтинг модификации к значению Брони при сопротивлении Электрическому урону."},
    {"name": "Шоковые Примочки", "capacity": 2, "ratingBased": False, "cost": 250,
     "summary": "Полоски меха с 10 зарядами. При активации наносят Электрический урон всем, кто коснётся брони; для атаки используется Безоружный Бой."},
    {"name": "Гаситель Температуры", "capacity": 6, "ratingBased": True, "ratingMax": 6, "costPerRating": 500,
     "summary": "Внутренние слои задерживают тепло. Добавляйте рейтинг к пределу проверок Скрытности против термографического зрения и термальных сенсоров."},
]

COMMLINK_MODELS = [
    ("Мета Линк", 1, "2", 100),
    ("Сони Император", 2, "4", 700),
    ("Ренраку Сенсей", 3, "6", 1000),
    ("Эрика Элит", 4, "8", 2500),
    ("Гермес Икона", 5, "10", 3000),
    ("Трансис Авалон", 6, "12", 5000),
    ("Фаерлайт Калибан", 7, "14", 8000),
]

CYBERDECKS = [
    ("Эрика МЦД-1", 1, 4, 3, 2, 1, 1, "3Л", 49500),
    ("Микродек Саммит", 1, 4, 3, 3, 1, 1, "3Л", 58000),
    ("Микротроника Ацтек 200", 2, 5, 4, 3, 2, 2, "6Л", 110250),
    ("Гермес Колесница", 2, 5, 4, 4, 2, 2, "6Л", 123000),
    ("Новатех Навигатор", 3, 6, 5, 4, 3, 3, "9Л", 205750),
    ("Ренраку Цуруги", 3, 6, 5, 5, 3, 3, "9Л", 214125),
    ("Сони СИЯЙ-720", 4, 7, 6, 5, 4, 4, "12Л", 345000),
    ("Сиавасэ Кибер-5", 5, 8, 7, 6, 5, 5, "15Л", 549375),
    ("Фаерлайт Экскалибур", 6, 9, 8, 7, 6, 6, "18Л", 823250),
]

STREET_GEAR_SKIP = {
    "Беспроводной", "Агенты и киберпрограммы", "Автософт", "Датасофт", "Картософт",
    "Шопсофт", "Тьюторсофт", "Актисофт", "Заниесофт", "Лингвософт",
    "Кредитный счёт", "Хорошая новость",
}

STREET_GEAR_PRICE_ALIASES = {
    "Метка безопасности": "безопасности",
    "Сенсорная метка": "сенсорная",
    "Скрытая метка": "скрытая",
    "Перчатки гекк она": "перчатки геккона",
    "Оптические прицелы": "оптический прицел",
}

STREET_GEAR_GROUPS = {
    484: "Электроника и связь", 485: "Электроника и связь", 486: "Метки и безопасность",
    487: "Безопасность и связь", 488: "Документы и софт", 489: "Документы и софт",
    490: "Оптика", 491: "Аудио и оптика", 492: "Сенсоры", 493: "Сенсоры и замки",
    494: "Взлом и инструменты", 495: "Инструменты и выживание",
    496: "Выживание", 497: "Медицина и химия", 498: "Медицина и химия",
}

STREET_GEAR_SUMMARY_OVERRIDES = {
    "Ушной вкладыш": "Маленькие наушники-вкладыши, которые труднее обнаружить, чем обычную гарнитуру. Имеют ёмкость 1–3 под аудиоусиления.",
}

STREET_GEAR_NAME_FIXES = {
    "Перчатки гекк она": "Перчатки геккона",
    "Микропористая перчатка-имитат ор": "Микропористая перчатка-имитатор",
    "Копир ключ-кар т": "Копир ключ-карт",
    "Трид проектор": "Трид-проектор",
}


def _street_cyr(value: str) -> str:
    return re.sub(r"[^А-Яа-яЁё]", "", value).lower().replace("ё", "е")


def _street_price(priced_lines: list[str], name: str) -> tuple[int | None, str]:
    needle = _street_cyr(STREET_GEAR_PRICE_ALIASES.get(name, name))
    candidates = [line for line in priced_lines if _street_cyr(line).startswith(needle)]
    if not candidates:
        candidates = [line for line in priced_lines if needle in _street_cyr(line) and len(_street_cyr(line)) < 110]
    candidates.sort(key=len)
    for line in candidates:
        match = re.search(
            r"(?:Рейтинг|Ёмкость|Уровень)\s*[xх×]\s*[0-9][0-9,.]*¥|[0-9][0-9,.]*¥",
            line,
            re.I,
        )
        if not match:
            continue
        raw = re.sub(r"\s+", " ", match.group(0)).strip().replace("x", "×")
        if re.search(r"Рейтинг|Ёмкость|Уровень", raw, re.I):
            return None, raw
        digits = re.sub(r"\D", "", raw)
        if digits:
            value = int(digits)
            return value, f"{value:,}".replace(",", " ") + " ¥"
    return None, ""


def build_street_gear_extra() -> list[dict]:
    pages = pdf_columns("sr5", 484, 498)
    entry_re = re.compile(r"^([А-ЯЁ][^:]{2,70}?)\s*:\s*(.+)$")
    priced_lines = [
        re.sub(r"\s+", " ", line).strip()
        for page in range(484, 499)
        for column in pages.get(page, [])
        for line in column
        if "¥" in line
    ]
    existing = {_street_cyr(re.sub(r"\s*\([^)]*\)\s*$", "", item["name"])) for item in GEAR_MISC}
    result: list[dict] = []
    seen: set[str] = set()
    for page in range(484, 499):
        for column in pages.get(page, []):
            index = 0
            while index < len(column):
                match = entry_re.match(column[index].strip())
                if not match:
                    index += 1
                    continue
                name = match.group(1).strip()
                fragments = [match.group(2).strip()]
                probe = index + 1
                while probe < len(column):
                    text = column[probe].strip()
                    if entry_re.match(text) or ">>" in text or re.search(r"(Доступность|Цена)$", text) or "¥" in text:
                        break
                    fragments.append(text)
                    probe += 1
                index = probe
                key = _street_cyr(name)
                if name in STREET_GEAR_SKIP or key in existing or key in seen:
                    continue
                summary = quality_summary(" ".join(fragments), limit=360)
                if not summary:
                    continue
                summary = STREET_GEAR_SUMMARY_OVERRIDES.get(name, summary)
                name = STREET_GEAR_NAME_FIXES.get(name, name)
                cost, cost_label = _street_price(priced_lines, name)
                group = STREET_GEAR_GROUPS.get(page, "Уличное снаряжение")
                if "трос" in name.lower():
                    group = "Страховка и тросы"
                seen.add(key)
                result.append({
                    "id": f"sr5-street-{len(result)+1:03d}",
                    "name": name, "kind": "gearMisc", "group": group,
                    "cost": cost, "costLabel": cost_label or "Цена не указана",
                    "avail": "", "summary": summary, "book": "sr5", "source": "ОКП SR5", "page": page,
                })
    for index, (name, rating, avail, cost) in enumerate(COMMLINK_MODELS):
        result.append({
            "id": f"sr5-commlink-{index+1:02d}",
            "name": name, "kind": "gearMisc", "group": "Комлинки",
            "cost": cost, "costLabel": f"{cost:,}".replace(",", " ") + " ¥",
            "avail": avail, "summary": f"Комлинк с рейтингом устройства {rating}; поддерживает обычные функции связи, ДР и работу с Матрицей.",
            "book": "sr5", "source": "ОКП SR5", "page": 485,
        })
    return result


def build_cyberdecks() -> list[dict]:
    result = []
    for index, (name, rating, attack, sleaze, processing, firewall, programs, avail, cost) in enumerate(CYBERDECKS):
        result.append({
            "id": f"sr5-cyberdeck-{index+1:02d}", "name": name, "kind": "cyberdeck",
            "group": "Кибердека", "deviceRating": rating, "attack": attack, "sleaze": sleaze,
            "dataProcessing": processing, "firewall": firewall, "programs": programs,
            "cost": cost, "costLabel": f"{cost:,}".replace(",", " ") + " ¥", "avail": avail,
            "summary": f"Кибердека с рейтингом устройства {rating}: Атака {attack}, Скрытность {sleaze}, Обработка данных {processing}, Фаервол {firewall}, слотов программ {programs}. Штатно комплектуется модулем хот-сим.",
            "book": "sr5", "source": "ОКП SR5", "page": 485,
        })
    return result


def build_armor_mods() -> list[dict]:
    result = []
    for index, item in enumerate(ARMOR_MODS):
        result.append({
            "id": f"sr5-armor-mod-{index+1:02d}", "name": item["name"], "kind": "armormod",
            "group": "Модификации брони", "capacity": item["capacity"],
            "ratingBased": item.get("ratingBased", False), "ratingMax": item.get("ratingMax", 1),
            "cost": item.get("cost"), "costPerRating": item.get("costPerRating"),
            "summary": item["summary"], "book": "sr5", "source": "ОКП SR5", "page": 484,
        })
    return result


def _weapon_mod_base(name: str) -> str:
    return re.sub(r"\s*\([^)]*\)\s*$", "", name).strip()


def annotate_weapon_mods(mods: list[dict]) -> None:
    for mod in mods:
        base = _weapon_mod_base(mod["name"])
        mod["summary"] = WEAPON_MOD_DESCRIPTIONS.get(base, "")
        mod["compat"] = WEAPON_MOD_COMPATIBILITY.get(base, "ranged")
        mod["incompatible"] = WEAPON_MOD_INCOMPATIBLE.get(base, [])
        if base in {"Инфракрасный", "Стандартный", "Сумеречный"}:
            mod["group"] = "Освещение"
        elif base == "Штык":
            mod["group"] = "Аксессуары и модификации"


def annotate_augment_summaries(augments: list[dict]) -> None:
    cf_lines = (base.ROOT / "tools/_extracted/Chrome_Flesh_rus_v1_0.fixed.txt").read_text(encoding="utf-8").splitlines()
    core_lines = (base.ROOT / "tools/_extracted/Shadowrun_5_rus_v1_8.fixed.txt").read_text(encoding="utf-8").splitlines()
    known_bases = {re.sub(r"\s*\([^)]*\)\s*$", "", item["name"]).lower() for item in augments}

    def tablelike(value: str) -> bool:
        value = value.strip()
        return "¥" in value or "стр." in value or "ОКП SR5" in value or "=====" in value or value.startswith(">>") or bool(re.fullmatch(r"[\d\s.,–—-]+", value))

    def other_heading(value: str) -> bool:
        low = value.strip().lower()
        return any(low == other or low.startswith(other + " (") for other in known_bases)

    def garbage_summary(text: str) -> bool:
        # The PDF has a glossary with the same headings as some implants. A
        # heading match from that glossary yields a list of translated terms,
        # not a description. Conversely a stat block full of bracketed
        # weapon/gear entries is also not an augment description.
        letters = [char for char in text if char.isalpha()]
        if not letters:
            return True
        latin = sum(1 for char in letters if ("a" <= char.lower() <= "z"))
        if latin / len(letters) > 0.15:
            return True
        if text.count("[") >= 4 and text.count("]") >= 4:
            return True
        if re.search(r"\b(?:Точн|ЗУ|БР|СЗ|ОЧ|ПА)\b", text):
            return True
        return False

    def describe(name: str, lines: list[str]) -> str:
        base_name = re.sub(r"\s*\([^)]*\)\s*$", "", name).strip().lower()
        if not base_name:
            return ""
        for index, raw in enumerate(lines):
            low = raw.strip().lower()
            if not (low == base_name or low.startswith(base_name + " (")) or tablelike(raw):
                continue
            fragments = []
            for following in lines[index + 1:index + 18]:
                text = following.strip()
                if not text:
                    continue
                if "=====" in text or "PDF PAGE" in text or other_heading(text) or text.startswith(">>"):
                    break
                if tablelike(text):
                    continue
                if not re.search(r"[А-Яа-яЁё]", text):
                    continue
                fragments.append(text)
                if len(" ".join(fragments)) > 700:
                    break
            if fragments:
                summary = quality_summary(" ".join(fragments), limit=520)
                if len(summary) >= 35 and not garbage_summary(summary):
                    return summary
        for index, raw in enumerate(lines):
            if tablelike(raw):
                continue
            if re.search(r"(?i)(?<![\w-])" + re.escape(base_name) + r"(?:\s*\([^)]*\))?\s*[:\-—–]\s*(.+)", raw):
                pieces = [raw.strip()]
                for following in lines[index + 1:index + 4]:
                    text = following.strip()
                    if not text or tablelike(text) or text.startswith(">>") or "=====" in text:
                        break
                    pieces.append(text)
                summary = quality_summary(" ".join(pieces), limit=520)
                if len(summary) >= 30 and not garbage_summary(summary):
                    return summary
        return ""

    fallback = {
        "cyberware": "Кибернетический имплант из раздела «{group}». Полные правила установки и использования — в Chrome Flesh.",
        "bioware": "Биологический имплант или биотехнологическое улучшение из раздела «{group}». Полные правила — в Chrome Flesh.",
        "drug": "Препарат из раздела «{group}». Действие, длительность и привыкание — по правилам Chrome Flesh.",
        "geneware": "Генная модификация из раздела «{group}». Полные правила — в Chrome Flesh.",
        "nanoware": "Нанотехнологическое улучшение из раздела «{group}». Полные правила — в Chrome Flesh.",
    }
    for item in augments:
        summary = describe(item["name"], cf_lines) or describe(item["name"], core_lines)
        if not summary:
            template = fallback.get(item.get("kind"), "Имплант из раздела «{group}». Полные правила — в Chrome Flesh.")
            summary = template.format(group=item.get("group") or "киберимпланты")
        item["summary"] = summary


def annotate_gear_rating(items: list[dict]) -> None:
    for item in items:
        if item.get("isRated"):
            continue
        match = re.search(r"Рейтинг\s*[xх×]\s*([0-9][0-9\s,.]*)", item.get("costLabel", ""), re.I)
        if not match:
            continue
        raw = re.sub(r"[,\s]", "", match.group(1))
        if not raw.isdigit():
            continue
        per_rating = int(raw)
        item["isRated"] = True
        item["ratingMin"] = 1
        item["ratingMax"] = 6
        item["costPerRating"] = per_rating
        item["cost"] = None
        item["costLabel"] = f"Рейтинг × {per_rating:,} ¥".replace(",", " ")


def annotate_spell_summaries(spells: list[dict]) -> None:
    for spell in spells:
        spell_type = spell.get("spellType") or "Мановое"
        group = spell.get("group") or "Заклинание"
        parts = [
            f"{spell_type} заклинание категории «{group}».",
            f"Дальность: {spell.get('range') or '—'}.",
            f"Урон: {spell.get('damage') or '—'}.",
            f"Длительность: {spell.get('duration') or '—'}.",
            f"Истощение: {spell.get('drain') or '—'}.",
        ]
        spell["summary"] = " ".join(parts)


def annotate_power_summaries(powers: list[dict]) -> None:
    for power in powers:
        cost = power.get("costLabel") or "—"
        maximum = power.get("ratingMax")
        maximum_text = f" Максимальный уровень: {int(maximum)}." if maximum and int(maximum) > 1 else ""
        power["summary"] = f"Сила адепта. Стоимость: {cost}.{maximum_text} Полное описание — в книге {power.get('source') or 'Shadowrun 5'}."


SPELL_CATEGORY_RE = re.compile(
    r"(Боевые\s+[Зз]аклинания|Детектирующие\s+заклинания|"
    r"Заклинания\s+[Зз]доровья|Заклинания\s+[Ии]ллюзи\w*|"
    r"Манипулирующие\s+заклинания)\s*$"
)


def normalize_spell_category(value: str) -> str:
    low = value.lower()
    if low.startswith("боевые"):
        return "Боевые"
    if low.startswith("детект"):
        return "Обнаружение"
    if "здоров" in low:
        return "Здоровье"
    if "иллюз" in low:
        return "Иллюзии"
    return "Манипуляции"


def cyrillic_part(value: str) -> str:
    cleaned = re.sub(r"[A-Za-z][A-Za-z0-9'’\-–— ]*", " ", value)
    cleaned = re.sub(r"\s+", " ", cleaned).strip(" .,:;-–—")
    return cleaned


def extract_spell_title(column: list[str], type_index: int) -> str:
    cursor = type_index - 1
    while cursor >= 0:
        text = column[cursor].strip()
        if not text or re.match(r"^(?:Длительность|Истощение|Урон|Тип|Дальность)\b", text):
            cursor -= 1
            continue
        break
    if cursor >= 0 and column[cursor].strip().startswith("(") and column[cursor].strip().endswith(")"):
        cursor -= 1
    block: list[str] = []
    while cursor >= 0 and len(block) < 4:
        text = column[cursor].strip()
        cursor -= 1
        if not text:
            continue
        if re.match(r"^(?:Тип|Дальность|Длительность|Истощение|Урон)\b", text):
            break
        if text.endswith((".", "!", "?", "»")) or len(text) > 90:
            break
        block.append(text)
    block.reverse()
    localized = [cyrillic_part(item) for item in block if has_cyrillic(item)]
    localized = [item for item in localized if len(item) >= 2]
    if localized:
        title = " ".join(localized)
    else:
        title = " ".join(block)
    title = re.sub(r"\s+", " ", title).strip(" .,:;-–—")
    return title


def parse_spell_characteristics(text: str) -> dict:
    text = re.sub(r"\s*:\s*", ": ", text)
    text = re.sub(r"\s+", " ", text)
    labels = list(re.finditer(r"(Тип|Дальность|Длительность|Истощение|Урон)\s*:\s*", text))
    values: dict[str, str] = {}
    for index, label in enumerate(labels):
        end = labels[index + 1].start() if index + 1 < len(labels) else len(text)
        values[label.group(1)] = text[label.end():end].strip(" .;")
    spell_type = values.get("Тип", "")
    if not (spell_type.startswith("Ф") or spell_type.startswith("М")):
        return {}
    output = {
        "spellType": "Физическое" if spell_type.startswith("Ф") else "Мановое",
        "stats": [],
    }
    for label, key in [("Дальность", "range"), ("Урон", "damage"), ("Длительность", "duration"), ("Истощение", "drain")]:
        if values.get(label):
            value = values[label].strip()
            output[key] = value
            output["stats"].append({"label": label, "value": value})
    return output


SPELL_NAME_FIXES = {
    "Продолжительные эффекты, гораздо разрушительнее, жертва Разрушитель Преград": "Разрушитель Преград",
    "терапевтическом консультировании с участием направ ленных сновидений Эйфория": "Эйфория",
    "Обнаружить Индиви да": "Обнаружить Индивида",
    "Обнаружить [Объе кт] [ ]": "Обнаружить [Объект]",
    "Обнаружить Врагов , Расширенное": "Обнаружить Врагов, Расширенное",
}


def tidy_spell_name(value: str) -> str:
    # Round-bracket groups in these books are spell classifications, not part
    # of the name. Variable parts are written in square brackets.
    value = re.sub(r"\s*\([^)]*\)", "", value)
    value = re.sub(r"\s+([,;])", r"\1", value)
    value = re.sub(r"\s+", " ", value).strip(" .,:;-–—")
    return SPELL_NAME_FIXES.get(value, value)


def build_spells() -> list[dict]:
    result = []
    for book_id, start, end in [("sr5", 310, 323), ("sg", 105, 124)]:
        pages = pdf_columns(book_id, start, end)
        category = "Боевые"
        for page_number in range(start, end + 1):
            for column in pages[page_number]:
                for index, line in enumerate(column):
                    category_match = SPELL_CATEGORY_RE.search(line)
                    if category_match and len(line) < 100:
                        category = normalize_spell_category(category_match.group(1))
                    if not re.match(r"^Тип\s*:", line):
                        continue
                    title = tidy_spell_name(extract_spell_title(column, index))
                    if not title or len(title) < 2 or len(title) > 80:
                        continue
                    if re.match(r"^(?:тип|дальность|длительность|истощение|урон|стр|это|эти|данн|также|если|при|когда|после|таким|может|либо|однако|кроме|только|такие|такой|такая|такое)\b", title, re.I):
                        continue
                    if re.fullmatch(r"\[[A-Za-z /]+\]", title):
                        continue
                    stats_text = line
                    probe = index + 1
                    while probe < len(column) and probe <= index + 2 and re.search(
                        r"(?:Длительность|Истощение|Урон|Дальность|Тип)\s*:", column[probe]
                    ) and not re.match(r"^Тип\s*:", column[probe]):
                        stats_text += " " + column[probe]
                        probe += 1
                    characteristics = parse_spell_characteristics(stats_text)
                    if not characteristics:
                        continue
                    result.append({
                        "id": f"{book_id}-spell-{len(result)+1:03d}",
                        "name": title,
                        "kind": "spell",
                        "group": category,
                        **characteristics,
                        **base.source_info(book_id, page_number),
                    })
    return dedupe(result)


POWER_COST_RE = re.compile(
    r"Цена\s*:\s*([0-9]+(?:[.,][0-9]+)?)\s*(?:ОС|очк[а-яё]*\s+силы)(?P<tail>[^\n]*)",
    re.I,
)


def power_title_before(lines: list[str], index: int) -> str:
    block = []
    for probe in range(index - 1, max(-1, index - 4), -1):
        line = lines[probe].strip()
        if not line:
            continue
        if re.match(r"^(?:Активация|Требование|Стоимость|Цена)\b", line, re.I):
            continue
        if has_cyrillic(line):
            latin = re.search(r"[A-Za-z]", line)
            if latin and has_cyrillic(line[:latin.start()]):
                line = line[:latin.start()]
            line = re.sub(r"\s+", " ", line).strip(" .,:;-–—")
            # Some SG power titles wrap over two lines ("Устойчивость к" /
            # "температурам"). Join the wrapped continuation.
            if line and line[0].islower() and probe > 0:
                previous = lines[probe - 1].strip()
                if has_cyrillic(previous) and len(previous) < 60:
                    line = previous + " " + line
            return line
        block.append(line)
    return re.sub(r"\s+", " ", block[0]).strip() if block else ""


def build_powers() -> list[dict]:
    result = []
    for book_id, start, end in [("sr5", 339, 347), ("sg", 174, 182)]:
        for page_number, page_text in plain_pages(book_id, start, end).items():
            lines = [line.strip() for line in page_text.splitlines() if line.strip()]
            for index, line in enumerate(lines):
                match = POWER_COST_RE.search(line)
                if not match:
                    continue
                cost = float(match.group(1).replace(",", "."))
                tail = match.group("tail") or ""
                maximum_match = re.search(r"макс\.?\s*(\d+)", tail, re.I)
                explicit_maximum = int(maximum_match.group(1)) if maximum_match else None
                per_level = bool(re.search(r"(?:за|на)\s+уров", tail, re.I))
                maximum = explicit_maximum if explicit_maximum is not None else (6 if per_level else 1)
                title = power_title_before(lines, index)
                if not title or len(title) < 2 or len(title) > 65:
                    continue
                if re.match(r"^(?:цена|стоимость|максим|сила|эта сила|каждый)\b", title, re.I):
                    continue
                if "которое также" in title or title.lower().startswith("их в ") or title.lower() == "силы)":
                    continue
                result.append({
                    "id": f"{book_id}-power-{len(result)+1:03d}",
                    "name": title,
                    "kind": "power",
                    "powerCost": cost,
                    "perLevel": per_level,
                    "costLabel": (
                        f"{match.group(1).replace(',', '.')} ОС"
                        + (" / уровень" if per_level else "")
                        + (f" · макс. {explicit_maximum}" if explicit_maximum is not None else "")
                    ),
                    "ratingMax": maximum,
                    **base.source_info(book_id, page_number),
                })
    return dedupe(result)


def extend_catalog(data: dict) -> None:
    annotate_skill_summaries(data["skills"])
    annotate_weapon_mods(data["weaponMods"])
    annotate_augment_summaries(data["augments"])
    data["qualities"] = build_qualities()
    data["lifestyles"] = build_lifestyles()
    data["lifestyleUpgrades"] = build_lifestyle_upgrades()
    data["gearMisc"] = build_gear_misc() + build_street_gear_extra()
    annotate_gear_rating(data["gearMisc"])
    data["cyberdecks"] = build_cyberdecks()
    data["armorMods"] = build_armor_mods()
    data["spells"] = build_spells()
    data["powers"] = build_powers()
    annotate_spell_summaries(data["spells"])
    annotate_power_summaries(data["powers"])
