#!/usr/bin/env python3
"""
Add two end-grain photos from de Palacios et al. (2020), Forests 11, 1147, CC BY 4.0:
Figure 2A (Pinus koraiensis) and Figure 8D (Dipteryx panamensis, now D. oleifera).

Usage: pdfimages -png -f 7 -l 7 forests-11-01147.pdf a ; pdfimages -png -f 15 -l 15 forests-11-01147.pdf b
       python -I tools/crop_depalacios2020.py a-000.png b-000.png
"""
import json, os, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "docs", "photos")
DOI = "https://doi.org/10.3390/f11111147"
# (taxon id, species, figure panel, crop box without the panel letter, caption)
PICKS = [
    ("pinus-koraiensis", "Pinus koraiensis", "2A", (17, 112, 586, 1077),
     "phone + 24x macro lens. Arrow: axial resin canal. A lens does not separate this species from other pines of section Strobus"),
    ("dipteryx-spp", "Dipteryx oleifera", "8D", (17, 851, 464, 1479),
     "phone + lens, given by the authors as 400x including digital zoom; no scale bar. Arrows: a white deposits in vessels, "
     "b lozenge-aliform and c confluent parenchyma. Published as D. panamensis"),
]


def main():
    mpath = os.path.join(OUT, "manifest.json")
    recs = [r for r in json.load(open(mpath, encoding="utf-8")) if not r.get("orig", "").startswith("dePalacios2020:")]
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    for (tid, species, fig, box, caption), src in zip(PICKS, sys.argv[1:]):
        im = Image.open(src).convert("RGB")
        if im.size != (1417, 2242):
            sys.exit(f"Unexpected image size {im.size} for figure {fig}")
        c = im.crop(box)
        base = species.lower().replace(" ", "-") + "-depalacios2020"
        d = os.path.join(OUT, tid)
        os.makedirs(d, exist_ok=True)
        c.save(os.path.join(d, base + ".jpg"), "JPEG", quality=92, optimize=True, progressive=True)
        t = c.copy()
        t.thumbnail((480, 360), Image.LANCZOS)
        thumb = Image.new("RGB", (480, 360), "white")
        thumb.paste(t, ((480 - t.width) // 2, (360 - t.height) // 2))
        thumb.save(os.path.join(d, base + "-thumb.jpg"), "JPEG", quality=85, optimize=True)
        recs.append({"taxon": tid, "species": species, "listed": True, "file": f"{tid}/{base}.jpg",
                     "thumb": f"{tid}/{base}-thumb.jpg", "w": c.width, "h": c.height, "orig": "dePalacios2020:" + fig,
                     "surface": "transverse (end grain)", "optics": caption,
                     "source": "de Palacios et al. 2020, Forests 11:1147, Figure " + fig,
                     "credit": "de Palacios P., Esteban L.G., Gasson P., Garcia-Fernandez F., de Marco A., Garcia-Iruela A., "
                               "Garcia-Esteban L., Gonzalez-de-Vega D. (2020), Forests 11(11):1147, Figure " + fig + ". Cropped",
                     "licence": "CC BY 4.0", "licence_url": "https://creativecommons.org/licenses/by/4.0/",
                     "source_url": DOI})
    json.dump(recs, open(mpath, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print("wrote", len(PICKS), "photos")


if __name__ == "__main__":
    main()
