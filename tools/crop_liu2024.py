#!/usr/bin/env python3
"""
Cut single end-grain photos out of Figure 1 of
Liu S. et al. (2024), Frontiers in Plant Science 15:1368885, doi:10.3389/fpls.2024.1368885 (CC BY 4.0).
Verified xylarium specimens imaged with a XyloTron. The figure shows each species as a round
crop; the paper does not state the width of wood shown in a circle.

Usage: python -I tools/crop_liu2024.py path/to/fpls-15-1368885-g001.webp
"""
import json, os, sys
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "docs", "photos")
FIGURE_SIZE = (2500, 2453)
PICKS = [  # (taxon id, species as printed under the circle, x, y, width, height)
    ("guibourtia-bubinga", "Guibourtia demeusei", 1538, 258, 241, 243),
    ("guibourtia-bubinga", "Guibourtia tessmannii", 1864, 250, 242, 242),
    ("pterocarpus-erinaceus", "Pterocarpus erinaceus", 1534, 938, 244, 244),
    ("pterocarpus-africa", "Pterocarpus angolensis", 1864, 940, 239, 239),
    ("pterocarpus-tinctorius", "Pterocarpus tinctorius", 1537, 1652, 235, 234),
    ("pterocarpus-santalinus", "Pterocarpus santalinus", 1882, 1652, 235, 235),
]
CREDIT = ("Liu S., Zheng C., Wang J., Lu Y., Yao J., Zou Z., Yin Y., He T. (2024), Frontiers in Plant Science "
          "15:1368885, doi:10.3389/fpls.2024.1368885. Cut out of Figure 1")


def round_crop(im, x, y, w, h, size):
    c = im.crop((x, y, x + w, y + h)).resize((size, size), Image.LANCZOS)
    mask = Image.new("L", (size * 4, size * 4), 0)
    ImageDraw.Draw(mask).ellipse((10, 10, size * 4 - 11, size * 4 - 11), fill=255)
    out = Image.new("RGB", c.size, "white")
    out.paste(c, (0, 0), mask.resize(c.size, Image.LANCZOS))
    return out


def main():
    im = Image.open(sys.argv[1]).convert("RGB")
    if im.size != FIGURE_SIZE:
        sys.exit(f"Unexpected figure size {im.size}: the circle positions would be wrong.")
    mpath = os.path.join(OUT, "manifest.json")
    recs = [r for r in json.load(open(mpath, encoding="utf-8")) if not r.get("orig", "").startswith("Liu2024:")]
    for tid, species, x, y, w, h in PICKS:
        base = species.lower().replace(" ", "-") + "-liu2024"
        d = os.path.join(OUT, tid)
        os.makedirs(d, exist_ok=True)
        round_crop(im, x, y, w, h, 720).save(os.path.join(d, base + ".jpg"), "JPEG", quality=88, optimize=True, progressive=True)
        thumb = Image.new("RGB", (480, 360), "white")
        thumb.paste(round_crop(im, x, y, w, h, 360), (60, 0))
        thumb.save(os.path.join(d, base + "-thumb.jpg"), "JPEG", quality=82, optimize=True)
        recs.append({"taxon": tid, "species": species, "listed": True, "file": f"{tid}/{base}.jpg",
                     "thumb": f"{tid}/{base}-thumb.jpg", "w": 720, "h": 720, "orig": f"Liu2024:fig1:{species}",
                     "orig_px": [w, h], "surface": "transverse (end grain)",
                     "optics": "hand-lens scale photo (XyloTron), exact width not stated",
                     "source": "Liu et al. 2024", "credit": CREDIT, "licence": "CC BY 4.0",
                     "licence_url": "https://creativecommons.org/licenses/by/4.0/",
                     "source_url": "https://doi.org/10.3389/fpls.2024.1368885"})
    json.dump(recs, open(mpath, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print("wrote", len(PICKS), "photos")


if __name__ == "__main__":
    main()
