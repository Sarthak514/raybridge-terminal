# Contributing

## Workflow

1. Branch from `main`: `feat/<topic>`, `fix/<topic>`, `docs/<topic>`, `chore/<topic>`.
2. Make focused changes; keep unrelated reformatting out of the diff.
3. Run `npm test` locally (see below). CI runs the same checks.
4. Open a pull request using the template. Squash-merge into `main`.

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/):
`feat(f20): ...`, `fix(swpm): ...`, `docs: ...`, `chore(ci): ...`, `test: ...`.

## Local setup

```bash
npm install
npx playwright install chromium   # once, for e2e tests
npm start                          # http://127.0.0.1:5173
npm test                           # verify + e2e
```

## Ground rules for this codebase

- **Load order is a contract.** Later scripts wrap/override earlier ones. Adding a script means choosing its
  position deliberately in `frontend/index.html`, then running `npm run verify -- --update-lock` and committing
  the updated `scripts/load-order.lock.json` with an explanation in the PR.
- Keep scripts as classic scripts (no `type="module"`) - inline `onclick` handlers rely on globals.
- New module panes: add the `#tab-<id>` markup, the tab button, and a renderer; extend `docs/MODULES.md`.
- Don't introduce `fetch`/XHR/WebSocket calls or embed credentials in frontend code without a design discussion.
- Fixing a known issue? Remove it from `KNOWN_ISSUES` in `tests/e2e/smoke.test.mjs` and `docs/KNOWN_ISSUES.md`.
- Update `CHANGELOG.md` under `[Unreleased]` for user-visible changes.
