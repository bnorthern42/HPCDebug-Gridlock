---
title: "Contributing to HPCDebug.com"
description: "Local development setup, GridLock documentation sync workflow, Linear design tokens, WCAG 2.2 AA standards, and pull request checklist."
editUrl: "https://github.com/bnorthern42/HPCDebug-Gridlock/blob/master/CONTRIBUTING.md"
sidebar:
  label: "Contributing"
  order: 1
---

<div data-pagefind-body>

<span hidden data-pagefind-filter="kind:project"></span>
<span hidden data-pagefind-meta="title:Contributing to HPCDebug.com"></span>

Contributions to **HPCDebug.com** (`bnorthern42/HPCDebug-Gridlock`) and **GridLock** (`bnorthern42/GridLock`) are welcome.

For contributing C++23/Qt6 code to the GridLock IDE itself, see the [GridLock Upstream Contributing Guide](/docs/developer/project/contributing/).

## Local Website Development

HPCDebug.com is a static Astro + Starlight + React site powered by `pnpm` and Node.js 24:

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Before opening a pull request, run the full local verification suite:

```bash
pnpm check        # ESLint (--max-warnings 0) + Vitest unit/integration tests
pnpm build        # Docs generation, validation, Astro build, and Pagefind indexing
pnpm test:e2e     # Playwright browser verification
pnpm site:size    # Verify dist/ stays well under the 1 GB GitHub Pages limit
```

## Documentation Sync & Source Isolation

- **Never modify `../Gridlock` from the website repository.** Documentation, screenshots, and MrDocs C++ references are ingested read-only from committed Git revisions.
- **Starlight Markdown:** Guides synced into `src/content/docs/docs/` use Starlight directives (`:::note`, `:::tip`, `:::caution`, `:::danger`), GFM tables, and Expressive Code blocks.
- **Website-Owned Content:** Governance pages (`src/content/docs/project/`), blog posts (`src/content/blog/`), and landing/legal pages live inside this repository.

## Design System & Accessibility (WCAG 2.2 AA)

All UI and documentation changes must preserve our Linear-inspired design tokens and **WCAG 2.2 Level AA** conformance:

- **Contrast:** Normal text `>= 4.5:1`; interactive control borders (`--border-control`) `>= 3.0:1`.
- **Keyboard & Focus:** Visible `:focus-visible` outlines, logical `Tab` order, `Escape` dismissal on overlays, and keyboard-scrollable tables (`tabindex="0"` + `scope="col"`).
- **Landmarks & Motion:** Single top-level `<header>` banner landmark per page and `prefers-reduced-motion` support.

## Pull Request Workflow

1. Fork or branch from `master`.
2. Keep changes focused and follow the Google JavaScript Style Guide (`pnpm lint`).
3. Verify `pnpm check`, `pnpm build`, `pnpm test:e2e`, and `pnpm site:size` pass cleanly.
4. Open a pull request against `bnorthern42/HPCDebug-Gridlock` using the PR checklist.

</div>
