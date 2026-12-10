# HPCDebug.com

HPCDebug.com is the independent website and documentation portal for GridLock, an IDE and HPC debugger. Documentation is organized into three audience-specific sections driven directly from the latest verified stable GitHub Release: User Documentation (`/docs/user/`), Developer Documentation (`/docs/developer/`), and C++ Source Reference (`/docs/cpp/`), with historical release archives preserved under `/docs/<version>/`.

## Setup

Use Node.js 24 LTS (pinned to **24.22.3** in `.node-version`, supported range `>=24.11.0 <25`) and **pnpm 10.33.0**. Direct development dependencies are Vitest 5.1.2, ESLint 10.16.0, @eslint/js 10.0.1, and globals 17.15.0. Version discovery uses semver 7.8.6. Use the [Google JavaScript Style Guide](https://google.github.io/styleguide/jsguide.html) for project JavaScript.

From the canonical website repository root, keep the store, cache, state and temporary files local. Ensure `.work` and `.cache` are ordinary directories in this checkout before setup.

```sh
mkdir -p .work/tmp .cache
TMPDIR="$PWD/.work/tmp" XDG_CACHE_HOME="$PWD/.cache" pnpm install --frozen-lockfile
```

| Command | Checks |
| --- | --- |
| `pnpm dev` | Start the local Astro development server |
| `pnpm build` | Generate the static site in `dist/` |
| `pnpm preview` | Serve the generated site locally |
| `pnpm test` | All Vitest projects, once |
| `pnpm test:watch` | Vitest watch mode |
| `pnpm test:unit` | Unit tests only |
| `pnpm test:integration` | Filesystem integration tests with synthetic sources |
| `pnpm lint` | Project JavaScript, with warnings treated as failures |
| `pnpm check` | Lint and the full non-interactive test suite |
| `pnpm versions:discover` | Discover local tags and write the validated version manifest |
| `pnpm versions:validate` | Validate the generated manifest without launching Git |
| `pnpm releases:sync` | Sync public GitHub Releases metadata and match verified tags |
| `pnpm roadmap:sync` | Refresh the validated Google Sheets engineering roadmap before starting Astro |
| `pnpm docs:generate` | Generate sanitized documentation HTML and content-addressed images |
| `pnpm docs:generate:all` | Incrementally generate documentation for the latest stable release and all eligible historical releases |
| `pnpm docs:validate` | Validate the generated routes and asset digests against the pinned manifest |
| `pnpm api:generate` | Export an isolated snapshot, configure Meson, and run MrDocs API extraction |
| `pnpm api:validate` | Validate generated API manifests and HTML route files |
| `pnpm site:size` | Measure `dist/` artifact size against 800 MB warn / 1 GB fail limits |
| `pnpm test:e2e` | Run Playwright browser tests against the built site |

## Deployment & custom domain (GitHub Pages + Squarespace DNS)

GitHub Actions workflows in `.github/workflows/ci.yml` (PRs and non-master branches) and `.github/workflows/deploy.yml` (`master` pushes, hourly schedule, and manual dispatch) run frozen dependency installation, isolated upstream acquisition (`.gridlock-source`), release synchronization, documentation generation, optional MrDocs extraction, `pnpm check`, `pnpm build` (Astro + Pagefind), `pnpm site:size`, and `pnpm test:e2e` before uploading and deploying the static `dist/` artifact to GitHub Pages.


Run `pnpm roadmap:sync` before `pnpm dev` or `pnpm build` on a fresh checkout.
The Google Sheets source is public and read-only to the site. The optional
`GRIDLOCK_ROADMAP_URL` environment variable accepts an anonymous HTTPS XLSX
export. Push, hourly, and manual deployments refresh the workbook without
Google credentials. See [roadmap synchronization](tooling/ROADMAP.md).

### HTTPS enforcement & rollback

Set `GRIDLOCK_READ_TOKEN` under **Settings → Secrets and variables → Actions**
in the website repository. The token needs read access to Discussions on
`bnorthern42/GridLock`. Push, scheduled, and manual deployments share the
same build job. If sync fails, that job uses its last valid snapshot or
fails before deploying when no valid snapshot can be restored.

1. In the GitHub repository **Settings → Pages**, set **Source** to **GitHub Actions** and **Custom domain** to `hpcdebug.com`.
2. Once DNS propagation completes and GitHub issues the TLS certificate, enable **Enforce HTTPS**.
3. **Rollback**: To roll back a production deployment, revert the commit on `master` (or re-run a prior passing **Deploy to GitHub Pages** workflow run from the Actions tab) so the static artifact is rebuilt and redeployed cleanly.

Homepage feature copy and guide links are based on GridLock v0.14.2.
The [screenshot inventory](src/content/screenshots.js) maps logical IDs to
theme variants, preview widths, pixel crop bounds, and editorial captions.
The original PNGs come from the [upstream screenshot revision](https://github.com/bnorthern42/GridLock/tree/dd47504d0783d25356a6819bb19d090c854676d2/docs/screenshots)
immediately after v0.14.2. The lossless WebP previews share the original image
or crop pixels at their largest width. Smaller widths are downsampled for
delivery. Clicking a preview opens the complete original PNG in the site
image viewer. The user, developer, and C++ reference placements target the
v0.14.2 documentation and API commit.

The upstream MIT license is included under `public/images/`.

## Repository layout

- `src/` contains Astro pages, typography and layout styles, and the React theme control.
- `audit/` contains the historical upstream audit.
- `config/project.js` defines project identity, canonical roots and managed directories.
- `tooling/lib/filesystem/` contains path inspection, boundary validation, source reads, output writes and structured errors.
- `tooling/lib/git/`, `tooling/lib/versions/` and `tooling/commands/` provide committed reads, version manifests and the discovery CLI.
- `tests/` contains the Vitest suites, reusable synthetic fixtures and Red–Green evidence.
- `.work/` holds ignored test workspaces, generated files, assets, reports and temporary files.

## Filesystem interfaces

| Interface | Contract |
| --- | --- |
| `createProjectConfig(overrides)` | Returns an immutable configuration. Optional `sourceRoot`, `workRoot`, `generatedRoot`, `assetRoot`, `testRoot` and `reportRoot` paths resolve relative to the website root. Managed directories are disjoint children of the work root under `.work/`. |
| `containsPath(root, candidate)`, `inspectPath(root, input)` | Check component containment for normalized absolute paths and inspect existing components beneath a canonical root. A missing destination has a null stat. |
| `createPathBoundary(config)` | Exposes `resolveOutput` for regular file destinations and `resolveDirectory` for directory destinations. Relative outputs resolve against the website root. |
| `createSourceReader(config)` | Exposes `resolve`, `readText`, `readBinary`, `stat`, and `list`. Relative paths resolve against upstream. Listings return sorted names. Reads return data without exposing handles. |
| `createOutputWriter(config)` | Exposes `makeDirectory`, `writeText` and `writeBinary` for managed destinations. Writes create missing parents and use an exclusive temporary sibling and atomic rename. |
| `FilesystemError` | Provides a stable `code`, actionable message, and optional underlying cause. Use sanitized diagnostics in public reports. |

## Read-only source and security limits

Keep the case-sensitive upstream checkout at `../Gridlock` strictly read-only, including its Git state, submodules and artifacts. CI passes an isolated object store via `GRIDLOCK_SOURCE_ROOT`. All publishable documentation and C++ API references are resolved from verified stable GitHub Release tags and their immutable commit SHAs.

The path checks reject parent traversal and symbolic links below canonical roots. Managed writes also reject non-regular and multiply linked destination files. Validation and replacement use separate system calls, so another process with write access can race intermediate path checks. Path checks alone cannot identify every bind mount alias. Keep managed directories access-controlled and use an OS-enforced read-only upstream mount wherever available. Atomic rename provides replacement visibility on the same filesystem. It does not provide crash durability or multi-file transactions. A failed write can leave newly created parent directories. See the [permanent project policy](agent.md).

## Committed Git source

Use a Git executable on a trusted `PATH` with `GIT_NO_LAZY_FETCH` support, such as Git 2.47 or later. Verification used Git 2.56.1. The input must be a standalone checkout with ordinary local metadata and object storage. Linked worktrees, alternate object stores, symlinked metadata and local config includes are rejected. The executable runs directly with separate arguments and a minimal environment. The runner disables system and global config, prompts, optional locks, replacement objects, fsmonitor, lazy fetches and transport protocols.

The fixed command allowlist is `rev-parse` for object format and exact refs or commit peeling, `for-each-ref` for tag identity, `ls-tree` for trees and sizes, and `cat-file` for object types and committed bytes. One separate `git config --file … --no-includes --null --name-only --list` preflight checks only local configuration key names. There is no public command or argument passthrough. Defaults cap each child at 10 seconds and 16 MiB per captured stream, and each returned blob at 8 MiB. Reader options can lower limits.

| Interface | Contract |
| --- | --- |
| `createRepositoryReader(config, limits)` | Binds reads to one authorized upstream repository. Returns revision and tag resolution, tree enumeration, and text/binary reads. |
| `resolveBranch(name)`, `resolveTag(name)`, `resolveCommit(id)`, `resolveRevision(input)` | Issue immutable identities for local branches, tags peeled to commits, or full lowercase SHA-1/SHA-256 commit IDs. The general resolver accepts fully qualified `refs/heads/…`, `refs/tags/…` or a full commit ID. Commit timestamps are descriptive Git metadata. |
| `listTags()`, `resolveListedTag(record)` | Preserve enumerated tag object IDs so a later move of the tag ref does not change the commit selected from that enumeration. |
| `listTree(revision, {prefix})` | Reads NUL-delimited committed tree entries, sorted by repository-relative POSIX path. Returns type, mode, object ID, size where available, and classification. Optional scope is literal. Symlinks and gitlinks are represented as entries without recursion. |
| `readFile(revision, repositoryPath)`, `readTextFile(revision, repositoryPath)` | Read a verified regular blob as exact bytes or strict UTF-8. Paths and revisions are validated. Reads use committed object IDs throughout. |
| `buildVersionManifest(reader, branch)`, `validateManifest(manifest)`, `serializeManifest(manifest)` | Build schema 1, validate allowed fields and invariants, and emit canonical JSON. |
| `selectLatest(versions)`, `selectVersion(manifest, route)` | Select the highest eligible stable route or look up a route with explicit unavailable and missing diagnostics. |

The Git reader preserves supported spaces, line breaks and Unicode in tree names. Invalid UTF-8, host drive syntax, backslashes and unsafe components fail explicitly. A valid repository-relative Git name may still require an additional portability check before future filesystem materialization. Object and metadata checks complement the read-only mount and still have time-of-check/time-of-use limits. The configured checkout and Git executable are trusted inputs. Subprocess caps bound captured output and wait time, while Git itself may perform pack decompression and object metadata lookups.

## Version manifest

`pnpm versions:discover` writes `.work/generated/versions.json` through the managed writer and records sanitized diagnostics and timing in `.work/reports/version-discovery.json`. Both files are ignored by Git. Schema 2 records project identity, ordered version candidates, and `latest` (no nightly channel). Entries record exact commit, ref provenance, channel, documentation facts, API status, publication status, original tag, normalized SemVer, route ID, and release verification status.

- **Ordering and routes** — Strict SemVer accepts a single optional lowercase `v`. Versions retain build metadata. Routes use lowercase `v` followed by SemVer without build metadata. Equal precedence uses original tag spelling as a deterministic tie-breaker. Duplicate route ownership, including build-only differences, fails discovery and keeps the previous manifest. Invalid version-like names, including uppercase `V`, appear in the diagnostics.
- **Documentation availability** — Counts regular `.md`, `.markdown`, `.mdown` and `.mdx` files under case-exact `docs/`, case-insensitively by extension. Availability means at least one Markdown blob has a positive byte size. Root README and the existence of the `docs/` tree are independent facts. These are inventory measurements, and publication readiness is recorded separately.
- **Stable releases only** — Local tags start unverified and unpublished, with API reference status `not-generated`. Running `pnpm releases:sync` verifies tags against published GitHub Releases and selects `latest` as the highest stable verified release with available documentation. Drafts and prereleases are excluded from `latest`.
- **Determinism** — The generator snapshots tag object identities, inventories each commit once per run, sorts by SemVer, and serializes with canonical key order, two-space indentation and a final newline. Execution time is stored in the operational report. The manifest is capped at 16 MiB.

## Nightly documentation

`/docs/` is the documentation hub landing page linking to User Documentation (`/docs/user/`), Developer Documentation (`/docs/developer/`), and C++ Source Reference (`/docs/cpp/`). Historical releases are served at `/docs/<version>/user/`, `/docs/<version>/developer/`, and `/docs/<version>/cpp/`. Legacy `/docs/api/*`, `/docs/latest/*`, `/docs/nightly/*`, and flat `/docs/<slug>/` paths redirect statically without duplicating search index entries. CI sets `GRIDLOCK_SOURCE_ROOT` to an isolated read-only clone.

The importer parses GitHub Flavored Markdown, sanitizes embedded HTML, preserves GitHub-style heading anchors, rewrites committed relative links, and copies referenced raster images by SHA-256. Non-image source references point to the same commit on GitHub. Mermaid fences remain readable diagram source. Upstream MDX and JavaScript are never executed.

## C++ API reference (MrDocs)

`pnpm api:generate` exports a committed snapshot into `.work/generated/api-work/snapshots/`, configures an isolated Meson build with Clang, and invokes MrDocs (`0.8.0` or compatible, overridable via `MRDOCS_BIN`) to emit embeddable HTML under `.work/generated/api/<version>/`. External C++ build dependencies required for full compilation database generation include:

- **Toolchain**: `mrdocs`, `meson` (>= 1.3.0), `ninja`, `clang` / `clang++`, `cmake`, `pkg-config`
- **Core & UI**: `Qt6` (`Core`, `Widgets`, `Gui`, `Network`, `Concurrent`, `Svg`, `Sql`, `Test`), `tomlplusplus`, `QtAdvancedStylesheets` (built into `.work/generated/api-work/deps/` from the upstream submodule when absent on the host)
- **Optional / HPC**: `qtermwidget6`, `libdw` (elfutils), `luajit` / `lua`, Open MPI (`ompi`), and optionally `capstone` (disabled in API extraction via `-Dcapstone=disabled` when absent) and `tree-sitter`

The HTML bundle lives at `.work/generated/documentation.json`, image bytes under `.work/assets/documentation/`, and any blocked or unresolved references in `.work/reports/documentation.json`. Unresolved local references are reported by source path and target. Astro emits the active bundle’s images as static files, so stale local cache entries are not published.

## Website Deployment Versioning

HPCDebug.com uses UTC calendar versioning (`vYYYY.MM.DD-HHmmss`, e.g. `v2026.12.09-063500`) independent of GridLock's SemVer application releases:

- The intended deployment version is generated in UTC before `pnpm build` (reusing an existing `v*` tag if the exact commit was already tagged) and embedded unobtrusively in the site footer as `SITE_VERSION`.
- After both `build` and `deploy` succeed in `.github/workflows/deploy.yml`, the `tag` job (`permissions: contents: write`) creates an annotated Git tag on the exact deployed commit (`github.sha`) recording the website version, UTC timestamp, website commit SHA, GridLock release version, and GridLock source commit SHA.
- Failed builds/deployments never create tags, existing tags are never overwritten or force-pushed, GitHub Releases are not created for website deployments, and tag pushes do not re-trigger CI or deployment workflows.
