# Known issues

These defects exist in the original single-file release (v19.0) and were **intentionally not changed** during the
repository migration, so the migration stays a provable no-behaviour-change refactor. They are the first
candidates for follow-up fixes. The e2e suite tolerates exactly these two modules (see `KNOWN_ISSUES` in
`tests/e2e/smoke.test.mjs`); remove them from that set once fixed.

## 1. F26 `swpm` (OIS / IRS Swap Pricer) throws when opened

`renderSwpmTab()` in `frontend/js/core/statutory-filings-tabs.js` writes to elements that do not exist in
`frontend/index.html`:

- `#swpm-npv-badge`
- `#tbody-swpm-summary`

Symptom: `TypeError: Cannot set properties of null (setting 'textContent')` and an incomplete module.
Fix: add the missing elements to the `#tab-swpm` pane (or null-guard the writes).

## 2. F27 `wirp` (RBI/Fed Rate Probability) throws when opened

`renderWirpTab()` in the same file writes to `#wirp-kpi-strip`, which does not exist in the `#tab-wirp` pane.

Symptom: `TypeError: Cannot set properties of null (setting 'innerHTML')`.
Fix: add the element, or null-guard the write.

## Technical debt (not bugs)

See "Technical debt & roadmap" in [ARCHITECTURE.md](ARCHITECTURE.md).
