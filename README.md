<div align="center">

<img src="docs/assets/icon-192.png" width="84" alt="">

# CITES Timber ID

**A field reference that helps customs, police, forestry and border officers screen timber against the CITES Appendices.**

[**Open the app**](https://glretief-ux.github.io/CITES-Timber-ID/docs/) · [Field procedure](guides/field-procedure.md) · [CITES documents](guides/cites-documents.md) · [Data verification](guides/data-verification.md) · [Changelog](CHANGELOG.md)

[![Rebuild](https://github.com/glretief-ux/CITES-Timber-ID/actions/workflows/build.yml/badge.svg)](https://github.com/glretief-ux/CITES-Timber-ID/actions/workflows/build.yml)
![Listing basis](https://img.shields.io/badge/Appendices-5%20March%202026-0f4a44)
![Code licence](https://img.shields.io/badge/code-MIT-0b5a8a)
![Data licence](https://img.shields.io/badge/data-CC%20BY%204.0-0b5a8a)

<img src=".github/screenshots/lookup.jpg" width="100%" alt="Lookup page: search by name and browse all CITES wood species genus by genus">

</div>

> [!IMPORTANT]
> **Screening aid, not evidence of species.** End-grain features seen with a 10x hand lens usually identify wood to genus or species group. Confirm with a qualified laboratory and the live listing on [Species+](https://speciesplus.net) before enforcement action. This is an independent open reference, not an official publication of the CITES Secretariat or of any government.

## At a glance

| Listed timber tree taxa | Identification entries | Photographs | All listed plants | All listed animals |
|:---:|:---:|:---:|:---:|:---:|
| **696** | **39** (35 with photos) | **150** | **34,363** taxa | **6,678** taxa |

| Species profile | Consignment check |
|---|---|
| <img src=".github/screenshots/profile.jpg" alt="Species profile showing which product forms are controlled"> | <img src=".github/screenshots/check.jpg" alt="Consignment check page"> |

**Install it:** tap **Get the app** at the top of any page. On iPad or iPhone: Safari, Share, Add to Home Screen. On Windows or Android: Install in Edge or Chrome. Then use **Save offline copy** to work without a connection.

## What an officer can do with it

| Page | Use it to |
|---|---|
| [Lookup](docs/index.html) | Type any scientific, trade or common name (English, Spanish, French) or an old synonym. Every one of the 696 CITES-listed tree taxa resolves to a profile with end-grain photographs, what the listing controls, required documents, 10x features, look-alikes and the complete list of listed species with native distribution. Non-listed look-alikes are flagged. The plants tab opens with all CITES wood species genus by genus, marking whole-genus, family and named-species listings. Two more tabs search every CITES-listed plant (34,363 taxa) and animal (6,678 taxa). |
| [Country map](docs/map.html) | Tap a country to list every CITES-listed timber, plant or animal that is native to it. |
| [Identify (10x key)](docs/key.html) | Tick what you see on the end grain; the listed timbers that fit are ranked. |
| [DELTA keys](docs/delta.html) | Direct links to the CITESwoodID (DELTA-Intkey) description, 10x photo and interactive key for every listed timber and its common look-alikes. |
| [Documents (consignment check)](docs/check.html) | Pick the timber and the product form (by HS heading) to see whether CITES documents are required and which ones. Includes the five checks, a permit checklist, source and purpose codes, the annotation matrix and worked examples. |
| [Lens trainer](docs/trainer.html) | Practise: name the timber from a real end-grain photograph. |
| [Field procedure](docs/field.html) | Red flags, kit, how to cut and read end grain, quick tests, sampling and chain of custody, what each laboratory method can answer, feature glossary. |
| [Photo ID trial](docs/identify/index.html) | Experimental photo recognition for African timbers. Demonstration model only; not for casework. |
| [Sources](docs/about.html) | Listing basis, changes since CoP20, photo credits and licences, limits. |

**Languages:** English, French and Spanish (globe button). The texts are in `tools/i18n/*.txt`, one line per text; run `python3 tools/i18n/build.py` after a change. **Night mode:** moon button. **Voice search:** microphone in the search box, where the browser supports it.

Each profile prints as a one-page sheet and has its own link to share.

## Training course

An interactive, bilingual (English and French) course for officers, built on this data and these photographs: [open the course](https://glretief-ux.github.io/CITES-Timber-ID/docs/course/). 16 lessons, 3 scenarios, a 24-question final assessment (pass mark 17) and a certificate. English only: `docs/course/en/`; French only: `docs/course/fr/`. Add `?t=trainer@example.org` to a link to copy results to a trainer.

## Listing basis

CITES Appendices in force from **5 March 2026** (amendments adopted at CoP20, Samarkand, 24 Nov to 5 Dec 2025), checked on 4 December 2026 against the official Appendices PDF and the Species+ export of 22 October 2026. What was and was not verified is set out in [Data verification](guides/data-verification.md).

Changes reflected:

- *Podocarpus parlatorei* transferred from Appendix I to Appendix II with a zero export quota for wild-taken specimens for commercial purposes.
- *Paubrasilia echinata* (pernambuco) stays in Appendix II with a revised annotation #10 and a zero quota for wild-harvested specimens in commercial trade.
- Proposals to remove Central African populations of *Afzelia bipindensis* and *Pterocarpus soyauxii* were rejected.
- *Pterocarpus erinaceus* and *P. tinctorius* are covered by the *Pterocarpus* spp. (African populations) listing with annotation #17.
- *Platymiscium pleiostachyum* is listed under the name *Platymiscium parviflorum*.

**Appendix I:** *Dalbergia nigra*, *Abies guatemalensis*, *Araucaria araucana*, *Fitzroya cupressoides*, *Pilgerodendron uviferum*

**Appendix II:** *Dalbergia* spp., *Guibourtia demeusei / pellegriniana / tessmannii*, *Pterocarpus* spp. (Africa) including *P. erinaceus* and *P. tinctorius*, *P. santalinus*, *Swietenia* (3 spp.), *Cedrela* spp. (Neotropics), *Khaya* spp. (Africa), *Afzelia* spp. (Africa), *Handroanthus*, *Tabebuia*, *Roseodendron*, *Dipteryx* spp., *Paubrasilia echinata*, *Gonystylus* spp., *Aquilaria* and *Gyrinops*, *Pericopsis elata*, *Platymiscium parviflorum*, *Caryocar costaricense*, *Diospyros* spp. (Madagascar), *Bulnesia sarmientoi*, *Guaiacum* spp., *Osyris lanceolata* (six East African populations), *Prunus africana*, *Aniba rosaeodora*, *Oreomunnea pterocarpa*, Asian *Taxus* (5 spp.), *Widdringtonia whytei*, *Podocarpus parlatorei*

**Appendix III:** *Pinus koraiensis*, *Quercus mongolica*, *Fraxinus mandshurica* (Russian Federation); *Podocarpus neriifolius*, *Tetracentron sinense*, *Magnolia liliifera* var. *obovata* (Nepal)

A further group of listed trees and woody plants that are not normally traded as timber (for example *Senna meridionalis*, *Adansonia grandidieri*, *Jubaea chilensis*, palms and Didiereaceae) is listed below the timber cards on the Lookup page, with listing details but no end-grain profile.

Species within a genus usually cannot be separated with a hand lens, so the 696 listed taxa are grouped into 39 identification entries.

## End-grain photographs

Photographs are stored in `docs/photos/` and come only from sources whose licence allows reuse:

- **GOIMAI DataSet Phase I** (Montes et al. 2024, [doi:10.5281/zenodo.11092208](https://doi.org/10.5281/zenodo.11092208), CC BY-SA 4.0): end-grain images of 37 CITES timber species taken with a phone and 24x macro lens. `tools/fetch_photos.py` downloads the archives, keeps the sharpest images per species and writes web-sized copies with credits to `docs/photos/manifest.json`.
- **Liu et al. 2024** ([doi:10.3389/fpls.2024.1368885](https://doi.org/10.3389/fpls.2024.1368885), CC BY 4.0): XyloTron end-grain photos of *Guibourtia* and *Pterocarpus* species, cut out of Figure 1 with `tools/crop_liu2024.py`.
- **USDA APHIS CITES Timber Species Manual** (2024), photos by Alex Wiedenhoeft (USDA Forest Service; U.S. Government work): *Oreomunnea pterocarpa* and *Podocarpus parlatorei*, extracted with `tools/crop_usda.py`.
- **de Palacios et al. 2020** ([doi:10.3390/f11111147](https://doi.org/10.3390/f11111147), CC BY 4.0): *Pinus koraiensis* and *Dipteryx oleifera*, cut out of Figures 2A and 8D with `tools/crop_depalacios2020.py`.
- **Your own reference specimens:** put the file in `photos/<taxon-id>/` and add a row to `photos/manifest.csv`. These appear first on the profile.

Copyright atlases (CITESwoodID, The Wood Database, InsideWood, Pl@ntWood) are linked from each profile, not copied. Timbers that still lack an open photograph show a schematic drawing and are listed on the [Sources](docs/about.html#credits) page.

## Repository layout

| Path | Contents |
|---|---|
| `tools/species_data.py` | **Single source** for the 39 entries: listing, annotation, features, look-alikes, annotation coverage table |
| `tools/build.py` | Builds `docs/data/timber.json`, CSVs, `species/*.md`, schematic drawings. Attaches the full species lists, synonyms and common names from the Species+ export |
| `tools/build_checklist.py`, `tools/build_names.py` | Rebuild the plant and animal checklist from a new Species+ export |
| `tools/build_map.js` | Builds the world map outlines and country-name lookup (`docs/assets/world.json`) |
| `tools/fetch_photos.py`, `.github/workflows/photos.yml` | Fetch open-licence photographs (run from the Actions tab) |
| `docs/` | The website (GitHub Pages) |
| `species/`, `data/` | Field-guide pages in Markdown and the database as CSV and JSON |
| `guides/` | Field procedure, CITES documents, data verification, glossary, photo protocol in Markdown |
| `wood-id/` | Training pipeline and imaging protocol for the photo ID trial |

## Keeping it current

1. Edit `tools/species_data.py` (on GitHub: pencil icon). The Action rebuilds everything.
2. After a CoP or an Appendix III change, download the *CITES listed species* CSV from Species+ and run `python tools/build_checklist.py <file.csv>`, then `python tools/build.py`. The build prints a warning wherever an entry disagrees with the export.
3. Offline on a laptop: download the repository, run `python -m http.server` in the folder and open `http://localhost:8000/docs/`.

## Licence

Code: MIT. Text and compiled data: CC BY 4.0. Photographs: the licence shown beside each one (GOIMAI: CC BY-SA 4.0). See [LICENSE](LICENSE).

## Key references

- CITES Appendices and Species+: https://cites.org/eng/app/appendices.php, https://speciesplus.net
- CITES timber identification repository: https://cites.org/eng/timber/timber-ID-repository
- *CITES and Timber: a guide to CITES-listed tree species* (Kew and CITES)
- UNODC (2016) *Best Practice Guide for Forensic Timber Identification*
- Richter, Gembruch and Koch, *CITESwoodID* (Thünen Institute)
- Ruffinatto and Crivellaro (2019) *Atlas of Macroscopic Wood Identification*, Springer
- Wiedenhoeft (2011) *Identification of Central American Woods*, USDA Forest Products Laboratory
