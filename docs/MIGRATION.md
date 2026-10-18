# Migration record: single file -> modular repository

The project began as one 1.4 MB file,
`raybridge_institutional_terminal_v19_0_official_nse_bse_mca_rbi_statutory_filings_nifty_sensex_market_pulse_24_module_workstation.html`
(18,789 lines: 3 inline `<style>` blocks, 4 inline `<script>` blocks, ~3,600 lines of markup).
It was split mechanically, along the original `PART` banners, with no edits to any line of code or CSS.

## Method

- Each inline `<style>` / `<script>` block was cut at statement boundaries and written to its own file.
- The `<link>` / `<script src>` tags replacing them sit **at the exact positions** of the original blocks, so
  execution order, DOM availability and CSS cascade order are unchanged.
- Code was deliberately not reformatted, renamed or "cleaned up" (that would make the migration unverifiable).

## Verification performed

| Check | Result |
| --- | --- |
| Re-inline all files in order and compare with the original (SHA-256, modulo tag indentation + trailing newline) | identical (`bbd3d06b83d04889...`) |
| Each JS file parses on its own (`node --check`) | 15/15 |
| AST analysis: no load-time reference to a function/var hoisted in a *later* file (positive control: reversed order flags 29) | none |
| Headless Chromium, frozen virtual clock + seeded RNG: original vs modular (http, file://) vs single-file build | identical globals (168), initial DOM text, computed styles, chart counts, 29 module outputs, JS errors |
| Pixel diff of rendered screen, original vs modular | identical |
| Control run (original vs itself) | identical, confirms the comparison is deterministic |

The only behavioural oddities found (F26 and F27 throwing) exist identically in the original; see
[KNOWN_ISSUES.md](KNOWN_ISSUES.md).

## Original line ranges -> files

| File | Original lines |
| --- | --- |
| `css/theme.css` | 10-133 |
| `css/terminal.css` | 134-952 |
| `js/data/equity-master.js` | 4,338-4,339 |
| `js/core/financial-engine.js` | 4,340-5,036 |
| `js/modules/f01-f08-renderers.js` | 5,037-6,845 |
| `js/modules/f09-f12-splc-supply-chain.js` | 6,846-8,337 |
| `js/core/event-handlers-init.js` | 8,338-8,570 |
| `js/modules/f13-f19-institutional-suite.js` | 8,571-9,817 |
| `js/modules/f20-f24-enterprise-suite.js` | 9,818-10,693 |
| `js/core/market-pulse-search.js` | 10,694-12,121 |
| `js/core/institutional-upgrade-engine.js` | 12,122-13,491 |
| `js/core/statutory-filings-tabs.js` | 13,492-14,273 |
| `js/core/navigation-ux.js` | 14,274-15,095 |
| `js/core/taskbar-deepdive-studio.js` | 15,227-16,575 |
| `js/core/statutory-ingestion-viewer.js` | 16,576-17,299 |
| `css/statutory-viewer.css` | 17,390-17,428 |
| `js/core/statutory-unit-engine.js` | 17,432-17,938 |
| `css/v19-upgrade.css` | 17,953-18,107 |
| `js/core/v19-engine.js` | 18,111-18,785 |

(Everything else, i.e. the markup, is `frontend/index.html`.)
