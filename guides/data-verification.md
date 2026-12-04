# Data verification

Last check: **4 December 2026**. Listing basis: CITES Appendices valid from 5 March 2026.

On this date the app's data was compared with the official PDF [*Appendices I, II and III, valid from 5 March 2026*](https://cites.org/sites/default/files/eng/app/2026/E-Appendices-2026-03-05.pdf) (SHA-256 `c91f23c9adc545c9e968e4dd4c0f629b0e41c695e56f07a0e10381dc2ce3c613`), using `tools/check_appendices.py`.

## Checked

| Item | Checked against | Result |
|---|---|---|
| Appendix and annotation of the 245 plant entries read from the PDF | Official Appendices against the Species+ export of 22 October 2026 | No Appendix or annotation conflicts. Name differences: subspecies written with or without "ssp.", and species or genera the export names separately |
| Appendix and annotation of all 696 listed timber tree taxa | Species+ export of 22 October 2026 | All match |
| Population limits and listing countries of the timber entries | Official Appendices, read against each entry | Match |
| Annotation wording | Official Appendices | Matches; only difference is "wood-chips" (export) for "woodchips" (PDF) in #7 |
| 10 kg rule under #15 | Definitions in the official Appendices | Wording corrected: the limit applies to each listed species separately |
| *Podocarpus parlatorei* to Appendix II with zero quota | Export; [Notification 2026/005](https://cites.org/sites/default/files/notifications/E-Notif-2026-005.pdf) and [US FWS bulletin](https://www.fws.gov/sites/default/files/documents/2026-01/ole-public-bulletin-cites-cop20-amendments-to-appendices-i-and-ii-pb-26-001-01_13_2026.pdf) (search extracts) | Confirmed |
| Revised annotation #10 for pernambuco | Export; US FWS and NAMM notices (search extracts) | Confirmed |
| *Afzelia bipindensis* and *Pterocarpus soyauxii* removal proposals rejected | [CoP20 Committee I record](https://cites.org/sites/default/files/documents/E-CoP20-Com-I-Rec-04.pdf) and [Government of Canada outcomes](https://www.canada.ca/en/environment-climate-change/services/convention-international-trade-endangered-species/conference-of-parties/20-species-proposal-outcomes.html) (search extracts) | Confirmed |
| Madagascar zero export quota for *Dalbergia* and *Diospyros* | Notification 2025/133 (title in search extracts) | Wording updated |
| *Pterocarpus erinaceus* trade suspensions | Notification 2026/093 and SC81 documents (search extracts) | Wording updated |

## Not verified

- **Changes after 22 October 2026.** A web search found no new timber listing, but that does not prove there is none.
- **Outcome of the 81st Standing Committee (November 2026)** on *Pterocarpus erinaceus* and other compliance cases.
- **Trade suspensions and export quotas** for other species. These change often: check the [CITES list of suspensions](https://cites.org/eng/resources/ref/suspend.php) and the export quota database.
- **"Listed since" years.** Not part of the export. *Caryocar costaricense* was corrected from 2002 to 1975; the other years have not all been checked.
- **Wood anatomy text, densities, look-alikes and field tests.** These were not re-reviewed by a wood anatomist.

## How to repeat the check

1. Download the current *CITES listed species* CSV from [Species+](https://speciesplus.net).
2. Run `python tools/build_checklist.py <file.csv>` and `python tools/build.py`. The build warns where an entry disagrees with the export.
3. Download the [current Appendices](https://cites.org/eng/app/appendices.php) PDF and run `python tools/check_appendices.py <file.pdf>`. Check the [Notifications](https://cites.org/eng/notif) for anything newer.
4. Update the check date in `tools/build.py` and in this file.
