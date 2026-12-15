# Contributing to HPCDebug.com

Contributions to **HPCDebug.com** (`bnorthern42/HPCDebug-Gridlock`) are welcome.
For C++23/Qt6 contributions to the GridLock IDE itself, see [bnorthern42/GridLock](https://github.com/bnorthern42/GridLock/blob/master/CONTRIBUTING.md).

## Local Setup

```bash
pnpm install --frozen-lockfile
pnpm dev
```

## Verification Before Opening a PR

```bash
pnpm check        # ESLint (--max-warnings 0) + Vitest suites
pnpm build        # Docs generation, validation, Astro build, Pagefind index
pnpm test:e2e     # Playwright browser verification
pnpm site:size    # Confirm dist/ < 1 GB GitHub Pages limit
```

## Guidelines

- **Read-Only Upstream:** Never modify `../Gridlock`. Documentation and API references are ingested read-only from committed Git revisions.
- **Formatting & Style:** Follow the Google JavaScript Style Guide (`pnpm lint`) and Starlight Markdown conventions (`:::note`, `:::tip`, `:::caution`, `:::danger`).
- **Accessibility:** Maintain **WCAG 2.2 Level AA** conformance (`>= 4.5:1` text contrast, `>= 3.0:1` `--border-control` borders, single `<header>` landmark, keyboard focus management).
