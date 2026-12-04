# Data verification

Last check: **4 December 2026**. Listing basis: CITES Appendices valid from 5 March 2026.

The cites.org pages could not be opened by the automated tool used for this check, so there was **no line-by-line comparison with the official Appendices PDF**. The sources below were used instead.

## Checked

| Item | Checked against | Result |
|---|---|---|
| Appendix and annotation of all 696 listed timber tree taxa | Species+ CITES listed species export of 22 October 2026 | All match |
| Annotation wording | Taken directly from the same export | Generated, not retyped |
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
3. Compare the [current Appendices](https://cites.org/eng/app/appendices.php) and [Notifications](https://cites.org/eng/notif) for anything newer.
4. Update the check date in `tools/build.py` and in this file.
