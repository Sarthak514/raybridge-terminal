# Security policy

## Reporting a vulnerability

Please **do not open a public issue**. Use GitHub's private reporting:
**Security tab -> "Report a vulnerability"** on this repository. Include steps to reproduce and the affected file(s).

## Scope notes

- The app is entirely client-side and makes no data/API requests; there is no server component or stored user data.
- Third-party runtime code is loaded from CDNs (Tailwind Play CDN, Chart.js). Replacing these with vendored,
  integrity-checked assets is on the roadmap (`docs/ARCHITECTURE.md`).
- Never commit credentials, API keys or tokens. `.env*` files are git-ignored.
