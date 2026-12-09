# HPCDebug.com

HPCDebug.com is the independent website and documentation portal for GridLock, an IDE and HPC debugger. This repository currently contains the upstream documentation audit and the JavaScript tooling foundation. The static Astro site, browser testing, documentation ingestion, release manifest, and API generation are deferred.

## Setup

Use Node.js 24 LTS (pinned to **24.22.3** in `.node-version`, supported range `>=24.11.0 <25`) and **pnpm 10.33.0**. The only direct dependencies are Vitest 5.1.2, ESLint 10.16.0, @eslint/js 10.0.1, and globals 17.15.0. Use the [Google JavaScript Style Guide](https://google.github.io/styleguide/jsguide.html) for project JavaScript.

From the canonical website repository root, keep the store, cache, state and temporary files local. Ensure `.work` and `.cache` are ordinary directories in this checkout before setup.

```sh
mkdir -p .work/tmp .cache
TMPDIR="$PWD/.work/tmp" XDG_CACHE_HOME="$PWD/.cache" pnpm install --frozen-lockfile
```

| Command | Checks |
| --- | --- |
| `pnpm test` | All Vitest projects, once |
| `pnpm test:watch` | Vitest watch mode |
| `pnpm test:unit` | Unit tests only |
| `pnpm test:integration` | Filesystem integration tests with synthetic sources |
| `pnpm lint` | Project JavaScript, with warnings treated as failures |
| `pnpm check` | Lint and the full non-interactive test suite |

## Repository layout

- `audit/` contains the historical upstream audit.
- `config/project.js` defines project identity, canonical roots and managed directories.
- `tooling/lib/filesystem/` contains path inspection, boundary validation, source reads, output writes and structured errors.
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

Keep the case-sensitive upstream checkout at `../Gridlock` strictly read-only, including its Git state, submodules and artifacts. CI can pass an alternate `sourceRoot` to the configuration factory. The initial branch is `v0.15.0-stability-run`. The reader operates on the working tree for tooling and inspection. Publishable documentation must come from verified committed revisions in the future ingestion pipeline.

The path checks reject parent traversal and symbolic links below canonical roots. Managed writes also reject non-regular and multiply linked destination files. Validation and replacement use separate system calls, so another process with write access can race intermediate path checks. Path checks alone cannot identify every bind mount alias. Keep managed directories access-controlled and use an OS-enforced read-only upstream mount wherever available. Atomic rename provides replacement visibility on the same filesystem. It does not provide crash durability or multi-file transactions. A failed write can leave newly created parent directories. See the [permanent project policy](agent.md).
