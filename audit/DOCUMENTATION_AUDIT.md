# GridLock documentation audit

The development baseline at `75a4569e8fe387a7ff7e5007ae706e9c8600f0fe` contains **49 Markdown documents and 7,446 lines**. The primary corpus accounts for 39 documents and 5,943 lines under `docs/`. Ten root Markdown files account for the remaining 1,503 lines. All 49 working-tree copies matched the committed bytes. The root `LICENSE` is an extensionless MIT license and was reviewed as supporting material. Counts include blank lines and exclude non-Markdown assets.

The corpus has enough material for a useful initial versioned guide. The publishing work is chiefly selecting canonical pages, preserving Wiki-style links, pinning screenshots and validating release-sensitive instructions. The target branch is a development snapshot and should feed nightly once a publishing pipeline exists.

## Current hierarchy and audiences

| Location | Contents and audience |
| --- | --- |
| `README.md`, `CHANGELOG.md`, root policies | Entry point and version history for users, contribution and accessibility material for maintainers, upstream agent instructions |
| `docs/` | 34 mostly flat pages serving new users, debugger and IDE users, HPC practitioners, plugin authors and maintainers |
| `docs/plugins/` | Four compatibility entry points for the plugin hub and ABI/language guides |
| `docs/audits/` | One historical engineering audit for maintainers |
| `docs/screenshots/`, `docs/assets/` | Interface screenshots and the current MkDocs stylesheet |
| `mkdocs.yml` | Existing navigation groups for Getting Started, User Guide & Debugging, HPC & Parallel Analysis, Plugin System and Project & Reference |

See the [inventory](DOCUMENTATION_INVENTORY.json) for page headings, line counts, audiences, scope and proposed destinations. The categories are provisional.

| Category | Pages | Category | Pages |
| --- | ---: | --- | ---: |
| Plugin Development | 12 | User Guide | 5 |
| Internal Architecture | 4 | Getting Started | 3 |
| MPI | 3 | Contributing | 3 |
| Other | 3 | Roadmap | 2 |
| Technical Reference | 2 | OpenMP | 2 |
| Binary Analysis | 2 | Editor and IDE | 2 |
| Release Notes | 1 | Build Systems | 1 |
| Developer Guide | 1 | Debugging | 1 |
| Installation | 1 | Profiling | 1 |

## Quality, overlap and coverage

- The quickstart and tutorial walkthrough give new users concrete paths into debugging, including MPI examples. They overlap with README onboarding and the MPI diagnostics guide. Keep quickstart short and link to version-pinned worked examples.
- The UI manual, shortcuts, configuration and view-mode guides repeat keyboard and layout details. Give the shortcut reference ownership of the shortcut matrix and verify it against the pinned revision. The memory guide overlaps with the register and struct-layout pages. Keep their task-oriented entry points and share cross-links.
- The plugin material has clear specialist entry points for C99, C++23 and Lua. Several older authoring pages and the four nested plugin files route visitors to canonical pages. The former C99 reference includes migration guidance worth retaining. Keep the user-facing install and trust guide distinct from the internal lifecycle and ABI reference.
- `README.md` and the developer guide state 63 test suites, while `CONTRIBUTING.md` states 40. Confirm the applicable configuration and count before publishing. Revalidate package names, dependency floors, feature flags, shortcuts and screenshots per release. Treat the changelog's Unreleased section, development audits and exploratory roadmap items according to their stated status.
- Remote attach and cluster setup live mainly inside the quickstart. Its Slurm import section is explicitly experimental and untested. A dedicated remote/cluster guide and a verified scheduler and runtime support matrix are gaps.
- Troubleshooting is scattered across individual pages. A central entry point could index existing MPI stalls, plugin verification and setup guidance. MPI and OpenMP runtime prerequisites need a version-aware matrix. Scientific visualization, disassembly and profiling are covered within the memory guide and currently lack dedicated landing pages.
- The target contains a hand-written plugin reference and source comments. A generated first-party C++ reference and a measured documentation-coverage baseline are missing. See [MrDocs feasibility](MRDOCS_FEASIBILITY.md).

## Proposed navigation

- **Get Started** → installation, quickstart, tutorials, screenshot gallery
- **User Guide** → workstation, configuration, editor and Vim, build diagnostics
- **Parallel Debugging** → MPI, message queues, rank views, OpenMP, remote and cluster workflows
- **Analysis** → memory and profiling, scientific plots, disassembly, registers, struct and cache-line views
- **Plugins** → install and manage, authoring hub, C99 ABI, C++23, Lua
- **Reference** → shortcuts, GDB, docsets and package search, troubleshooting index, generated C++ API
- **Project** → release notes, roadmap, contributing and architecture links

Import approved source pages as pinned Markdown, with a source path and SHA in metadata. Use site-owned Markdown or MDX for landing pages, navigation and editorial context. Keep the development audits discoverable via contributor links and preserve upstream attribution and the applicable license. Build an explicit mapping before moving compatibility paths, especially the root and nested roadmap and the split plugin guides.

Developer decisions remain on historical publication thresholds, the scope of reference visibility for private/internal C++ symbols, whether to host or link policy and engineering records, and whether to expose separate remote and troubleshooting sections before more coverage is available. See [link audit](DOCUMENTATION_LINK_AUDIT.md) and [versioning audit](VERSIONING_AUDIT.md).
