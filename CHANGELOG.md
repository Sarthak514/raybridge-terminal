# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com/);
versioning: [SemVer](https://semver.org/).

## [Unreleased]

## [19.0.0] - 2026-10-18

### Changed

- Restructured the single 18,789-line `raybridge_institutional_terminal_v19_0_...html` file into a modular repository:
  `frontend/` with 4 CSS files and 15 JavaScript files split along the original PART boundaries.
  **No functional changes**: script/style order and positions are preserved; the re-inlined output is
  byte-identical to the original (SHA-256 `bbd3d06b83d04889c801e695f0a9ec8eb9944bb38628ca28906097bb7dff0c43`
  after normalising tag indentation and the trailing newline).

### Added

- Dev tooling: static dev server, single-file production build, structure verifier with load-order lockfile.
- Playwright e2e smoke tests and a GitHub Actions CI workflow.
- Documentation (architecture, module catalog, known issues), contributing and security policies, issue/PR templates.

### Known issues

- F26 SWPM and F27 WIRP throw when opened (pre-existing). See `docs/KNOWN_ISSUES.md`.
