"""Dumps text of the reference PDFs for offline data curation (not shipped)."""

from pathlib import Path
import sys
import time

from pypdf import PdfReader


BOOKS_DIR = Path(__file__).resolve().parent.parent
OUT_DIR = Path(__file__).resolve().parent / "_extracted"


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    requested = set(sys.argv[1:])
    for pdf_path in sorted(BOOKS_DIR.glob("*.pdf")):
        if requested and pdf_path.name not in requested:
            continue
        out_path = OUT_DIR / f"{pdf_path.stem}.txt"
        started = time.time()
        reader = PdfReader(str(pdf_path))
        chunks = []
        for number, page in enumerate(reader.pages, 1):
            try:
                text = page.extract_text() or ""
            except Exception as error:  # a broken page should not lose the rest
                text = f"[EXTRACTION ERROR: {error}]"
            chunks.append(f"\n\n===== PDF PAGE {number} =====\n{text}")
        out_path.write_text("".join(chunks), encoding="utf-8")
        print(f"{pdf_path.name}: {len(reader.pages)} pages, {out_path.stat().st_size} bytes, {time.time()-started:.1f}s")


if __name__ == "__main__":
    main()
