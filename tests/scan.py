"""Generate or check a synthetic scan for tests/e2e.mjs. Requires PyMuPDF."""
import sys
from pathlib import Path

import pymupdf as pdf

private = "The silver heron returns at sunrise."
visible = "Five boats crossed the river."
second = "A blue train arrives at noon."


def fixture(directory):
    with pdf.open() as source, pdf.open() as scan:
        for lines in [[private, visible], [second]]:
            page = source.new_page(width=612, height=792)
            for i, line in enumerate(lines):
                page.insert_text((48, 218 + i * 280), line, fontsize=24)
            image = page.get_pixmap(matrix=pdf.Matrix(2, 2), alpha=False)
            output = scan.new_page(width=612, height=792)
            output.insert_image(output.rect, stream=image.tobytes("png"))
        scan.save(directory / "scan.pdf")


def check(directory):
    with pdf.open(directory / "scan.pdf") as scan, pdf.open(directory / "ocr.pdf") as ocr, \
            pdf.open(directory / "redacted.pdf") as mask, pdf.open(directory / "rechecked.pdf") as reread:
        for item in [scan, ocr, mask, reread]:
            assert len(item) == 2
            assert all(page.rect == pdf.Rect(0, 0, 612, 792) for page in item)
        assert not any(page.get_text().strip() for page in scan)
        assert "silver heron" in ocr[0].get_text().lower()
        assert "boats crossed" in ocr[0].get_text().lower()
        assert not ocr[1].get_text().strip()
        assert not any(page.get_text().strip() for page in mask)
        assert all(len(page.get_images()) == 1 for page in mask)
        assert mask.xref_length() == 9
        original = scan[0].get_pixmap()
        output = mask[0].get_pixmap()
        assert original.pixel(40, 180) == (255, 255, 255)
        marked = pdf.Rect(26, 160, 586, 275)
        assert not any(mask[0].get_pixmap(clip=marked).samples)
        assert "silver" not in reread[0].get_text().lower()
        assert "heron" not in reread[0].get_text().lower()
        assert "boats crossed" in reread[0].get_text().lower()
        assert "train arrives" in reread[1].get_text().lower()
        output.save(directory / "redacted.png")
        original.save(directory / "source.png")
    print("PASS selected OCR, untouched second page, opaque redaction, no old text or images, repeat OCR")


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Enable assertions for verification.")
    action, folder = sys.argv[1:]
    {"fixture": fixture, "check": check}[action](Path(folder))
