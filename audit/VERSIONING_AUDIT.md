# Historical documentation versioning audit

The local repository contains **38 version-like tags**. The table uses peeled commit SHAs and counts committed Markdown under `docs/`. README and changelog columns track root supporting material. The inventory uses local Git objects only. GitHub Release publication, draft/prerelease flags, dates and asset availability were outside this inspection.

| Local tag | Commit SHA | Tag type | Docs | Root README | Root changelog | Layout |
| --- | --- | --- | ---: | --- | --- | --- |
| `v0.1.0-alpha` | `b62f60dde123c9df803096c9178ab584d03fb175` | lightweight | 0 | Yes | — | — |
| `v0.2.0-beta` | `dc77dca3c1ef0343da4934a0d8dfd41541582fbd` | annotated | 1 | Yes | — | flat |
| `v0.2.1-beta` | `08fd3573cabd695183d216af41ef73b3a356487d` | lightweight | 5 | Yes | — | flat, hpc_integration, user_guide |
| `v0.3.0-beta` | `0752f924bb9d1d152d4e964bccb13780263f881c` | annotated | 6 | Yes | — | flat, architecture, hpc_integration, user_guide |
| `v0.4.0-alpha` | `e096483c5d49d279cbbc42a5d506d857250f1456` | annotated | 6 | Yes | — | flat, architecture, hpc_integration, user_guide |
| `v0.4.1` | `9701861f9d14a1ee76c82959f68ad242fd708344` | annotated | 6 | Yes | — | flat, architecture, hpc_integration, user_guide |
| `v0.4.2` | `f5a0440e2ddcdc0551e41752eb897b66e36c293d` | annotated | 6 | Yes | — | flat, architecture, hpc_integration, user_guide |
| `v0.4.3` | `ba03e7a1732c561b1b732830227e59b7c15cc85c` | annotated | 6 | Yes | — | flat, architecture, hpc_integration, user_guide |
| `v0.4.4` | `c5264e106aea920c2a1c885fce586dfaed170273` | annotated | 6 | Yes | — | flat, architecture, hpc_integration, user_guide |
| `v0.4.5` | `b897e864b5532183fa5b645ce2e7e104e4b72c55` | annotated | 6 | Yes | — | flat, architecture, hpc_integration, user_guide |
| `v0.4.6` | `b95ca06676fc6396a8ee2147c8584021718993d6` | lightweight | 7 | Yes | — | flat, architecture, hpc_integration, user_guide |
| `v0.4.7` | `3e1cf2ce9587539ee1d75e47276b5843b5652f03` | lightweight | 7 | Yes | — | flat, architecture, hpc_integration, user_guide |
| `v0.4.8` | `bc9af396cfd4963794f5fd6de078737e54f78237` | lightweight | 14 | Yes | — | developer, user |
| `v0.5.0` | `e51dda59f913f501eff03afbb6e81a9aa73e71f9` | annotated | 14 | Yes | Yes | developer, user |
| `v0.5.1` | `3ea8af1a448a93277721dc90240f2029dde5147d` | lightweight | 14 | Yes | Yes | developer, user |
| `v0.5.2` | `b843c3bf2663d27ab602c4d5876abde7d4be66b7` | annotated | 14 | Yes | Yes | developer, user |
| `v0.5.3` | `99ba489b0936cb5669658d8048035c48d7cf2a16` | annotated | 14 | Yes | Yes | developer, user |
| `v0.6.0` | `a51b498c48de93ad5e04cedc3bfe89f38531c670` | annotated | 14 | Yes | Yes | developer, user |
| `V0.6.1` | `3cbf4fd2c2f6e66f0e1a24718147e03c0121cc6a` | lightweight | 14 | Yes | Yes | developer, user |
| `v0.6.2` | `9e01a1b7a7a7272882294caf16d2238bba0d1d38` | lightweight | 14 | Yes | Yes | developer, user |
| `v0.7.0` | `7a2e314fe4f2dbf1ede5888d2f161587136ff61c` | annotated | 17 | Yes | Yes | flat, developer, user |
| `v0.8.0` | `71be7636629fa84bea17878f7478e6486476d25c` | annotated | 19 | Yes | Yes | flat, developer, user |
| `v0.8.5` | `0309f3cc6ac181f9d02c40f54f376d24969390e4` | annotated | 19 | Yes | Yes | flat, developer, user |
| `v0.8.6` | `3ac48d4945851284684dfddc5abe9f42e6e3e18e` | annotated | 19 | Yes | Yes | flat, developer, user |
| `v0.8.7` | `a5962f09cf385cc1c856048c6f917e0e34ca00dd` | annotated | 10 | Yes | Yes | flat |
| `v0.8.8` | `0ccd4e9a582d067ce2e59c1f6405fb53230aa340` | annotated | 10 | Yes | Yes | flat |
| `v0.8.65` | `8c387e6cfd74805939b774fc53523934141a6480` | annotated | 19 | Yes | Yes | flat, developer, user |
| `v0.8.66` | `f79a04dfc3e80df77fafd0a1ad88504af256e89f` | annotated | 19 | Yes | Yes | flat, developer, user |
| `v0.8.81` | `3d8df325ac893227c12c9a3e8b9c8cb130e0e011` | annotated | 10 | Yes | Yes | flat |
| `v0.9.0` | `1eb67fc75c3824ee4e49c7657f7d35ec83147126` | annotated | 14 | Yes | Yes | flat |
| `v0.9.1` | `d55f0283ad49a61866a33359bb150cb56f663019` | annotated | 14 | Yes | Yes | flat |
| `v0.10.0` | `63789c41c3b8e15686951d5499deebe8bbec62c0` | annotated | 18 | Yes | Yes | flat |
| `v0.11.0` | `358e0225a522eeacae0431bc5c6712fca1b82ec9` | annotated | 23 | Yes | Yes | flat, audits |
| `v0.12.0` | `126e6dc0391bce2c987ec09a230e1c19094f261a` | annotated | 24 | Yes | Yes | flat, audits |
| `v0.13.0` | `11d2ce04f0b4a3776bf9cbf78a76e716fd891c8b` | annotated | 29 | Yes | Yes | flat, audits, plugins |
| `v0.14.0` | `6c22b3df0bccade6671408fbc379cf5949792e42` | annotated | 36 | Yes | Yes | flat, audits, plugins |
| `v0.14.1` | `9f83d0353cc427614aa0295f20aa56d62475707e` | annotated | 38 | Yes | Yes | flat, audits, plugins |
| `v0.14.2` | `85430b7bdf852b4254cb39ecbae4efcd1a8bb275` | annotated | 38 | Yes | Yes | flat, audits, plugins |

## Coverage by era

- `v0.1.0-alpha` has a root README and no Markdown under `docs/`. `v0.2.0-beta` adds a keybindings page. The guide material at `v0.2.1-beta` and the following early tags uses `hpc_integration/`, `user_guide/` and later `architecture/`. These tags support archival or partial editions, with gaps exposed to readers.
- By `v0.4.8` the tree has 14 pages in `developer/` and `user/`, including nested core, UI and testing material. Earlier paths require version-specific navigation. The root changelog appears by `v0.5.0`. The `v0.7.0` and several `v0.8.x` tags combine nested and flat pages, then the `v0.8.7` family returns to ten flat guides.
- `v0.9.x` and `v0.10.0` have broader standalone guides. Audits appear under `docs/audits/` by `v0.11.0`. MkDocs configuration and nested plugin compatibility pages are present at `v0.13.0`. The `v0.14.x` tags are the strongest initial candidates by breadth and structure, subject to content checks and release confirmation.
- Meson is present at every inspected tag. CMake and Bazel build definitions are present at the local `v0.14.x` tags, making older extraction a separate build-profile exercise. Documentation counts alone cannot establish API extraction coverage, rendering fidelity or procedural accuracy.
- The target branch contains 39 `docs/` pages and labels new work Unreleased. There is no local `v0.15.0` tag. The README and changelog identify `0.14.2` as a release and a corresponding local tag exists. Published GitHub Release status was not verified.

## Manifest and URL proposal

Preserve the exact Git tag for provenance. `V0.6.1` uses uppercase `V`; the five alpha/beta suffixes are apparent prerelease signals. Verify publication status independently. Preserve unusual versions such as `v0.8.65`, `v0.8.66` and `v0.8.81` literally. A numeric sort can differ from release sequence, so approve stable alias selection using release metadata and an explicit manifest pointer.

Each manifest row should include normalized route version, raw tag/ref, peeled commit SHA, release verification status and evidence, publication date when verified, prerelease flag, document coverage status, route-map revision, asset set and API coverage/build profile status. Permit an approved archive landing page for a confirmed release with sparse material and indicate the missing sections. Require distinct slugs after normalization.

| URL | Proposed behavior |
| --- | --- |
| `/docs/` | Static entry to stable docs, version selector and archive |
| `/docs/latest/` | Static alias for the explicitly selected verified stable release; pass deep links to the matching route when available |
| `/docs/nightly/` | Independently pinned development snapshot with SHA, date and visible development status |
| `/docs/<release-version>/` | Version-pinned docs or explicit archive/coverage landing page |
| `/docs/<release-version>/api/` | Generated reference for the same commit and recorded configuration; show extraction status until available |

This architecture accommodates major layout changes through per-revision navigation and aliases. Preserve version pins on internal links. When a page does not exist in a destination version, route users to that version's index with a clear coverage notice. Avoid presenting current guides as historical evidence.
