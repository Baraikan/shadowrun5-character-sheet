"""Layout-preserving extracts for tables. Usage: extract_layout.py <book.pdf> <start-end> [...]"""

from pathlib import Path
import sys
import time

from pypdf import PdfReader


ROOT = Path(__file__).resolve().parent.parent
OUT = Path(__file__).resolve().parent / "_layout"
OUT.mkdir(exist_ok=True)
reader = PdfReader(str(ROOT / sys.argv[1]))
for spec in sys.argv[2:]:
    start, end = (int(value) for value in spec.split("-"))
    chunks = []
    began = time.time()
    for number in range(start, end + 1):
        try:
            text = reader.pages[number - 1].extract_text(extraction_mode="layout") or ""
        except Exception as error:
            text = f"[LAYOUT EXTRACTION ERROR: {error}]"
        chunks.append(f"\n===== PDF PAGE {number} =====\n{text}")
    target = OUT / f"{Path(sys.argv[1]).stem}__{start}-{end}.txt"
    target.write_text("".join(chunks), encoding="utf-8")
    print(f"{target.name}: {end-start+1} pages in {time.time()-began:.1f}s")
