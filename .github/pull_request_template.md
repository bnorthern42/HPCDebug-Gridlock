## Summary

<!-- Describe what this PR changes and why. -->

## Verification Checklist

- [ ] `pnpm check` passes (`eslint . --max-warnings 0` and all Vitest unit/integration suites)
- [ ] `pnpm build` succeeds with zero broken links or Starlight schema errors
- [ ] `pnpm test:e2e` passes all Playwright browser tests
- [ ] `pnpm site:size` confirms `dist/` remains safely under the `1 GB` GitHub Pages limit
- [ ] `../Gridlock` was not modified (read-only ingestion preserved)
- [ ] Changes comply with **WCAG 2.2 Level AA** (`--border-control >= 3.0:1`, text `>= 4.5:1`, single `<header>` landmark, keyboard focus management)
