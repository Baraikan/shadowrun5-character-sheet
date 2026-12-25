"""Repairs CP1251-as-Latin-1 mojibake in the book extracts.

Run Faster and Data Trails were translated with legacy text encoding.
Most pages decode into Latin-1 mojibake; real Cyrillic in mixed pages is kept.
"""

from pathlib import Path
import re


folder = Path(__file__).resolve().parent / "_extracted"
for path in sorted(folder.glob("*.txt")):
    text = path.read_text(encoding="utf-8")
    parts = re.split(r"(\n===== PDF PAGE \d+ =====\n)", text)
    repaired = []
    changed_pages = 0
    for part in parts:
        if part.startswith("\n===== PDF PAGE"):
            repaired.append(part)
            continue
        high_latin = sum(0x80 <= ord(char) <= 0xFF for char in part)
        cyrillic = sum(0x400 <= ord(char) <= 0x4FF for char in part)
        if high_latin > 30 and high_latin > cyrillic:
            changed = []
            for char in part:
                if 0x80 <= ord(char) <= 0xFF:
                    try:
                        changed.append(char.encode("latin-1").decode("cp1251"))
                    except UnicodeError:
                        changed.append(char)
                else:
                    changed.append(char)
            repaired.append("".join(changed))
            changed_pages += 1
        else:
            repaired.append(part)
    out = folder / f"{path.stem}.fixed.txt"
    out.write_text("".join(repaired), encoding="utf-8")
    print(f"{path.name} → {out.name}: {changed_pages} pages repaired")
