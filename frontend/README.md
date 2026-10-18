# RayBridge Terminal Frontend

The client-side workstation for the RayBridge Institutional Terminal.

## Architecture & Layout

```text
frontend/
├── index.html        # Terminal chrome, 29 MDI module panes, command bar & modals
├── css/
│   ├── theme.css             # Typography, colour tokens, 4 workspace skins
│   ├── terminal.css          # Window chrome, tables, tabs, layouts
│   ├── statutory-viewer.css  # Statutory unit pill & viewer styles
│   └── v19-upgrade.css       # Sticky headers & compact v19 ribbon styles
└── js/
    ├── data/
    │   └── equity-master.js  # 2,605 NSE active listings & ISIN registry
    ├── core/
    │   ├── financial-engine.js           # Chart defaults & financial statements
    │   ├── market-pulse-search.js        # Market hours & universal autocomplete
    │   ├── institutional-upgrade-engine.js # Order books, stepping & API gateway
    │   ├── statutory-filings-tabs.js     # Statutory filings & Chrome-style tabs
    │   ├── statutory-ingestion-viewer.js # XBRL ingestion pipeline & doc viewer
    │   ├── statutory-unit-engine.js      # On-demand statutory unit fetcher
    │   ├── navigation-ux.js              # History, recent stocks, commodity strip
    │   ├── taskbar-deepdive-studio.js    # Function tree & deep-dive studio
    │   ├── event-handlers-init.js        # Event delegation & theme switcher
    │   └── v19-engine.js                 # Accordion nav & year selector
    └── modules/
        ├── f01-f08-renderers.js          # Core company dossier, financial & tech suites
        ├── f09-f12-splc-supply-chain.js  # SPLC supply chain, ANR/ERN, OMON, PORT
        ├── f13-f19-institutional-suite.js# Fixed income, derivatives, quant risk
        └── f20-f24-enterprise-suite.js   # Enterprise macro, forensic & valuation suites
```

## Important Load Order Contract

All frontend scripts run in a single shared global scope loaded sequentially via classic `<script>` tags.
Later files wrap or extend globals from earlier ones. This contract is locked by `scripts/load-order.lock.json`
and verified with `npm run verify`.
