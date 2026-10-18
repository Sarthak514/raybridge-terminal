# Module catalog

The terminal exposes **29 modules**, each one a `.tab-pane` (`#tab-<id>`) in `frontend/index.html`
and opened with `switchMdiTab('<id>')`. Modules are grouped into desks (`data-deck-grp`).

| Tab id | Desk | Label |
| --- | --- | --- |
| `market` | HOME | [HOME] Nifty / Sensex Pulse |
| `dossier` | EQUITY | [F1] DES Dossier & Depth |
| `financials` | EQUITY | [F2] FA Financials (10Y/8Q) |
| `ratios` | EQUITY | [F3] CRPR Ratios & DuPont |
| `shareholding` | EQUITY | [F4] OWN Ownership & CACS |
| `peers` | EQUITY | [F5] EQRV Relative Valuation |
| `screener` | EQUITY | [F6] EQS Screener (2,605) |
| `dcf` | EQUITY | [F7] DCF Valuation |
| `upstox` | EQUITY | [F8] CORP Structure & Debt |
| `splc` | EQUITY | [F9] SPLC Supply Chain (10x10) |
| `anr` | QUANT | [F10] ANR Consensus & ERN |
| `omon` | QUANT | [F11] OMON Listed Options |
| `port` | QUANT | [F12] PORT Risk & VaR |
| `ectr` | QUANT | [F13] ECTR Filings & Concall |
| `backtest` | QUANT | [F14] BACKTEST 10Y Alpha |
| `redflag` | QUANT | [F15] REDFLAG Forensics |
| `comp` | QUANT | [F16] COMP 4-Stock Matrix |
| `rdcf` | QUANT | [F17] RDCF Expectations |
| `macro` | QUANT | [F18] MACRO Shock Matrix |
| `memo` | QUANT | [F19] MEMO 2-Page IC Pack |
| `gmm` | BLP | [F20] GMM Multi-Asset Streams |
| `fi` | BLP | [F21] FI / YAS Fixed Income |
| `gprsi` | BLP | [F22] GP / RSI Candlesticks |
| `ovml` | BLP | [F23] OVML OTC Derivatives |
| `ipo` | BLP | [F24] IPO & ECM Desk |
| `fxip` | BLP | [F25] FXIP FX Forwards & CIP |
| `swpm` | BLP | [F26] SWPM OIS / IRS Swap Pricer |
| `wirp` | BLP | [F27] WIRP RBI/Fed Rate Prob |
| `ccrv` | BLP | [F28] CCRV Credit Spread Curves |

> Modules F26 (`swpm`) and F27 (`wirp`) currently throw when opened. This predates the repository migration;
> see [KNOWN_ISSUES.md](KNOWN_ISSUES.md).
