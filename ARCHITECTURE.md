# HPCDebug.com preliminary architecture

## Established decisions

HPCDebug.com is the official independent website and documentation portal for GridLock. It will provide onboarding, task-oriented guides, actual release history and a C++ reference across the entire first-party codebase. The website lives in `bnorthern42/HPCDebug-Gridlock` and will deploy as a fully static GitHub Pages site at `https://hpcdebug.com`. Maximum hosting spend is USD $5 per month.

| Layer | Decision |
| --- | --- |
| Application | AstroJS static generation and routing, ReactJS interactive islands, custom UI without Starlight |
| Tooling | JavaScript ESM and JSX, Node.js LTS and pnpm |
| Styles | Native CSS and CSS Modules |
| Code quality | ESLint, Google JavaScript style, optional JSDoc |
| Content and API | Markdown/MDX and MrDocs-generated first-party C++ reference |
| Search | Pagefind |
| Testing | Vitest for consequential logic and integration boundaries, browser tests for critical workflows |
| Documentation ownership | Hybrid |
| Version scope | Verified published releases, with the latest stable GitHub Release driving `/docs/user/`, `/docs/developer/`, and `/docs/cpp/` |

The website repository is the only writable workspace. The external GridLock checkout at `../Gridlock` is read-only, including its Git and associated content. Stage any future source snapshots, extraction inputs, caches and intermediate outputs inside the site repository. Resolve filesystem paths before writes and use read-only sandboxing or mounts where available. The [execution policy](agent.md) applies to all future work.

## Static website

Astro owns routing and emits HTML and assets for GitHub Pages at `https://hpcdebug.com`. React hydrates interactive components (navigation, search, theme toggle, image viewer, release downloader, and landing demonstrations) as islands. Native CSS defines global tokens and layouts, and CSS Modules scope styles for React components. The project uses JavaScript ESM and JSX without TypeScript, Next.js, React Router or a production runtime server. Documentation and C++ API references are imported from the latest verified stable GitHub Release's immutable commit SHA and prerendered from sanitized HTML and verified image bytes. Content is staged under the managed workspace before Astro builds.

## JavaScript tooling foundation

`config/project.js` resolves paths relative to the canonical website root and separates the source checkout from named output directories under `.work/`. Filesystem tooling validates components, exposes read-only source operations and replaces managed files atomically with exclusive same-directory temporary files. The interfaces and operational limits are documented in the [README](README.md).

Filesystem validation supplements the managed execution sandbox. Path checks and filesystem calls remain subject to time-of-check/time-of-use races. Operate in an access-controlled workspace and keep upstream on an operating-system-enforced read-only mount wherever available. Source-reader results represent working-tree contents. Publication requires committed revision inputs and provenance.

## Immutable source and version discovery

The Git reader binds to the authorized checkout in project configuration. A fixed, bounded Git command set resolves local branch and tag refs to immutable commits and enumerates or reads committed objects without using the worktree. The reader handles binary blobs and strict UTF-8, reports unsupported paths, and preserves symlinks and gitlinks as non-publishable tree metadata. Read-only mount protection remains the filesystem boundary.

The version CLI generates an ignored schema-2 manifest at `.work/generated/versions.json`, with diagnostics in `.work/reports/version-discovery.json`. There is no nightly or development documentation channel. Release candidates use exact local tag identities and per-commit Markdown availability, matched against published GitHub Releases via `pnpm releases:sync`. The manifest leaves `latest` unresolved until a verified stable release with available documentation is matched. Route IDs use SemVer without build metadata, and normalization collisions block replacement. Commands, supported Git versions, resource caps and schema details are in the [README](README.md).

Future ingestion should resolve committed inputs through this reader and use the manifest's pinned identities and publication state for routing. Checkout-based snapshots, GitHub Release verification, link normalization, MrDocs extraction and documentation ingestion remain separate work.

## Implementation proposals requiring developer approval

**Ownership and ingestion.** Import selected upstream guides, reference material and assets from committed objects with source path, revision and licensing metadata. Own landing pages, navigation, editorial context and version-selection UI in the site repository. Keep generated API material tied to its inputs and regenerate it for corrections. The Wiki-based upstream MkDocs pipeline has independent inputs and remains outside the site's source authority.

**Information architecture.** Use Get Started, User Guide, Parallel Debugging, Analysis, Plugins, Reference and Project. Use release-specific menus drawn from available pages. Keep a release picker accessible from every documentation page. Consolidate the user path through overlapping pages by choosing canonical routes and retaining compatibility aliases. Keep contributor audits connected to their source version. The [documentation audit](audit/DOCUMENTATION_AUDIT.md) maps the source corpus to this proposal.

**Static deployment and versioning.** Generate and publish a static Pages artifact with the custom domain configured. Serve `/docs/` as the documentation hub landing page, `/docs/user/` as User Documentation, `/docs/developer/` as Developer Documentation, and `/docs/cpp/` as the MrDocs C++ Source Reference. Place historical release docs at `/docs/<release-version>/user/`, `/docs/<release-version>/developer/`, and `/docs/<release-version>/cpp/`. Static redirect pages map legacy `/docs/api/*`, `/docs/latest/*`, `/docs/nightly/*`, and flat `/docs/<slug>/` URLs to their canonical destinations without duplicating search index entries. Measure artifact size and indexing/runtime costs as releases accumulate. See the [versioning audit](audit/VERSIONING_AUDIT.md).

**API extraction.** Build the MrDocs pipeline from isolated committed snapshots and real compilation commands. Track optional configuration, generated Qt inputs, compiler versions and first-party coverage explicitly. Publish only validated profiles and keep diagnostics available to maintainers. See the [feasibility audit](audit/MRDOCS_FEASIBILITY.md).

**Search.** Run Pagefind after static output assembly. Index canonical documentation and generated C++ API pages with version and content-type metadata. Keep redirect pages outside the index and avoid duplicate alias entries. Track Pagefind index size as the archive grows.

**Testing.** Use Vitest for manifest validation, release selection, normalization and provenance. Use Playwright to exercise navigation, version switching, deep links, anchors, assets, callouts, diagrams, keyboard use and version-filtered search in generated pages. Add a static broken-link and asset check. Preserve established assertions under the testing policy. Add regression coverage for fixes and consequential logic. Static or visual changes do not require artificial Red tests.

## Risks and first milestone

Risks include Wiki routes and case collisions, historical content gaps, unstable anchors, outdated dependencies or screenshots, unverified release status, cross-version search confusion, and incomplete C++ coverage from Qt generation and optional/platform-specific code. Verify ownership and attribution for any bundled assets before publishing them.

The next proposed milestone is an ingestion proof of concept with regression and integration coverage for a small pinned corpus. Approve the release manifest and select one independently verified stable release alongside the nightly SHA. Exercise a source link, screenshot, extensionless link with a fragment, callout and Mermaid diagram. Run a separately isolated MrDocs feasibility spike against representative Qt-free, Qt-heavy and SDK inputs once authorized. Use the results to settle route, rendering, provenance and coverage contracts before broad import or deployment.

## Engineering roadmap

The Google Sheets workbook is the source of the public `/roadmap/` capability
inventory. A build-time JavaScript job validates the complete XLSX export and
derives normalized JSON and Markdown from the same capability records. Astro
prerenders the React explorer and Markdown download. Pagefind indexes the
prerendered capability inventory. The roadmap data and cache have no release
or upstream Git dependency. See [roadmap synchronization](tooling/ROADMAP.md).
