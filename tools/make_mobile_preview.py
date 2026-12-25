"""Build the mobile redesign contact sheet from the captured 390×844 screenshots."""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / "docs" / "screenshots"
OUT = SHOTS / "mobile-redesign-preview.png"

FONT_DISPLAY = Path(r"C:\Windows\Fonts\bahnschrift.ttf")
FONT_BODY = Path(r"C:\Windows\Fonts\segoeui.ttf")
FONT_MONO = Path(r"C:\Windows\Fonts\consola.ttf")


def font(path: Path, size: int) -> ImageFont.FreeTypeFont:
    try:
        return ImageFont.truetype(str(path), size)
    except OSError:
        return ImageFont.load_default()


WIDTH, HEIGHT = 1220, 1520
MARGIN, GAP, CARD_W, CARD_H = 52, 20, 265, 610
IMAGE_W, IMAGE_H = 250, 541

sheet = Image.new("RGB", (WIDTH, HEIGHT), "#0b1014")
draw = ImageDraw.Draw(sheet)

# A quiet top rule and header in the same graphite/brass language as the app.
draw.rectangle((MARGIN, 46, MARGIN + 40, 49), fill="#e8bc77")
draw.text((MARGIN, 62), "ТЕНЕВОЙ ЛИСТ", font=font(FONT_DISPLAY, 16), fill="#e8bc77")
draw.text((MARGIN, 84), "Телефон: два характера одного листа", font=font(FONT_DISPLAY, 45), fill="#f4f0e6")
draw.text((MARGIN, 142), "390 × 844 · тёмная «Ночной формуляр» и светлая «Полевой архив»", font=font(FONT_BODY, 17), fill="#bcc2bb")
draw.text((WIDTH - MARGIN - 150, 66), "РЕДИЗАЙН 3.0", font=font(FONT_MONO, 14), fill="#98a39e")

rows = [
    (
        "#151c21",
        "#e8bc77",
        "#f4f0e6",
        "#3a444a",
        [
            ("Тёмная · Обзор", "60-mobile-dark-overview.png"),
            ("Тёмная · Меню", "61-mobile-dark-menu.png"),
            ("Тёмная · Навыки", "64-mobile-dark-skills.png"),
            ("Покупка за Очки", "66-mobile-dark-pointbuy.png"),
        ],
    ),
    (
        "#fbf7ed",
        "#8a472b",
        "#20251e",
        "#e1d7c5",
        [
            ("Светлая · Обзор", "68-mobile-light-overview.png"),
            ("Светлая · Меню", "62-mobile-light-menu.png"),
            ("Светлая · Навыки", "63-mobile-light-skills.png"),
            ("Покупка за Очки", "67-mobile-light-pointbuy.png"),
        ],
    ),
]

for row_index, (card_bg, accent, text_color, border_color, cards) in enumerate(rows):
    top = 194 + row_index * (CARD_H + GAP)
    for index, (label, filename) in enumerate(cards):
        left = MARGIN + index * (CARD_W + GAP)
        draw.rounded_rectangle((left, top, left + CARD_W, top + CARD_H), radius=18, fill=card_bg, outline=border_color, width=1)
        draw.text((left + 14, top + 13), f"0{index + 1}", font=font(FONT_MONO, 13), fill=accent)
        draw.text((left + 40, top + 10), label, font=font(FONT_DISPLAY, 19), fill=text_color)

        image = Image.open(SHOTS / filename).convert("RGB")
        image = image.resize((IMAGE_W, IMAGE_H), Image.Resampling.LANCZOS)
        mask = Image.new("L", image.size, 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, IMAGE_W - 1, IMAGE_H - 1), radius=14, fill=255)
        sheet.paste(image, (left + (CARD_W - IMAGE_W) // 2, top + 48), mask)
        draw.rounded_rectangle(
            (left + (CARD_W - IMAGE_W) // 2, top + 48, left + (CARD_W + IMAGE_W) // 2 - 1, top + 48 + IMAGE_H - 1),
            radius=14,
            outline=border_color,
            width=1,
        )

draw.text((MARGIN, HEIGHT - 45), "Одна система токенов · две темы · цели 44 px · ввод 16 px", font=font(FONT_BODY, 15), fill="#98a39e")
draw.text((WIDTH - MARGIN - 188, HEIGHT - 45), "shadowrun5-character-sheet", font=font(FONT_MONO, 13), fill="#98a39e")
sheet.save(OUT, optimize=True)
print(OUT)
