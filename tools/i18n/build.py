#!/usr/bin/env python3
"""Build docs/assets/i18n/fr.json and es.json.

Sources: countries.json and every *.txt file here. In a .txt file each line is
    English text || French || Spanish
"¤" stands for a number and "{a}" for any words. Lines starting with "//" are notes.
"""
import glob, json, os
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "docs", "assets", "i18n")
c = json.load(open(os.path.join(HERE, "countries.json"), encoding="utf-8"))
fr, es = dict(c["fr"]), dict(c["es"])
for f in sorted(glob.glob(os.path.join(HERE, "*.txt"))):
    for n, line in enumerate(open(f, encoding="utf-8"), 1):
        line = line.rstrip("\n")
        if not line.strip() or line.startswith("//"): continue
        p = [x.strip() for x in line.split("||")]
        assert len(p) == 3 and all(p), f"{f}:{n}: {line[:80]}"
        for k in p[1:]:
            assert k.count("¤") <= p[0].count("¤"), f"{f}:{n}: numbers differ: {line[:80]}"
        fr[p[0]], es[p[0]] = p[1], p[2]
os.makedirs(OUT, exist_ok=True)
for l, d in (("fr", fr), ("es", es)):
    json.dump(d, open(os.path.join(OUT, l + ".json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0, sort_keys=True)
print(len(fr), "entries")
