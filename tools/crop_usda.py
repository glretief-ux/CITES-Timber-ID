#!/usr/bin/env python3
"""
Add end-grain photos from the USDA APHIS "CITES I-II-III Timber Species Manual" (new edition 2024),
Appendix E. Photographs by Alex Wiedenhoeft, USDA Forest Service, Forest Products Laboratory.

Usage: pdfimages -png -f 287 -l 287 cites.pdf a ; pdfimages -png -f 291 -l 291 cites.pdf b
       python -I tools/crop_usda.py a-000.png b-000.png
"""
import json, os, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "docs", "photos")
URL = "https://www.aphis.usda.gov/sites/default/files/cites.pdf"
# (taxon id, species, figure, expected image size, crop box without the printed legend, note)
PICKS = [
    ("oreomunnea-pterocarpa", "Oreomunnea pterocarpa", "E-13", (540, 469), (90, 0, 540, 354),
     "BAP = banded apotracheal parenchyma, V = vessels"),
    ("podocarpus-parlatorei", "Podocarpus parlatorei", "E-17", (432, 468), (8, 6, 424, 422), ""),
]


def main():
    mpath = os.path.join(OUT, "manifest.json")
    recs = [r for r in json.load(open(mpath, encoding="utf-8")) if not r.get("orig", "").startswith("USDA:")]
    for (tid, species, fig, size, box, note), src in zip(PICKS, sys.argv[1:]):
        im = Image.open(src).convert("RGB")
        if im.size != size:
            sys.exit(f"Unexpected image size {im.size} for figure {fig}")
        c = im.crop(box)
        base = species.lower().replace(" ", "-") + "-usda"
        d = os.path.join(OUT, tid)
        os.makedirs(d, exist_ok=True)
        c.save(os.path.join(d, base + ".jpg"), "JPEG", quality=92, optimize=True, progressive=True)
        t = c.copy()
        t.thumbnail((480, 360), Image.LANCZOS)
        thumb = Image.new("RGB", (480, 360), "white")
        thumb.paste(t, ((480 - t.width) // 2, (360 - t.height) // 2))
        thumb.save(os.path.join(d, base + "-thumb.jpg"), "JPEG", quality=85, optimize=True)
        recs.append({"taxon": tid, "species": species, "listed": True, "file": f"{tid}/{base}.jpg",
                     "thumb": f"{tid}/{base}-thumb.jpg", "w": c.width, "h": c.height, "orig": "USDA:" + fig,
                     "surface": "transverse (end grain)",
                     "optics": "magnification not stated" + (". " + note if note else ""),
                     "source": "USDA APHIS CITES Timber Species Manual, Figure " + fig,
                     "credit": "Photo by Alex Wiedenhoeft, USDA Forest Service, Forest Products Laboratory. "
                               "USDA APHIS, CITES I-II-III Timber Species Manual (2024), Figure " + fig + ". Cropped",
                     "licence": "U.S. Government work", "licence_url": "https://www.usa.gov/government-works",
                     "source_url": URL})
    json.dump(recs, open(mpath, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print("wrote", len(PICKS), "photos")


if __name__ == "__main__":
    main()
