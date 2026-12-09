# GridLock source baseline

| Field | Observed value |
| --- | --- |
| Audit date | 2026-12-08 |
| Requested relative path | `../GridLock` |
| Observed relative path | `../Gridlock` on the case-sensitive audit filesystem |
| Canonical repository path | `<redacted>/Gridlock`; canonical directory and Git top level matched |
| Repository and target availability | Present locally after resolving the case difference |
| Checked-out branch | `v0.15.0-stability-run` |
| Current HEAD and target commit | `75a4569e8fe387a7ff7e5007ae706e9c8600f0fe` |
| Remote configuration | One remote named `origin` using SSH to GitHub with a fetch mapping; raw configuration and endpoint omitted |
| Worktree status | Clean under porcelain status including untracked entries and submodule checks |
| Working-tree Markdown | 49 audited files matched target blob contents |

The exact requested spelling did not exist. The sibling spelled `Gridlock` contained the required local branch. The audit used its resolved Git top level and the exact target commit.

## Scope and limitations

Reviewed all committed Markdown under `docs/`, all root Markdown, the root MIT license, local asset and source link targets, documentation tooling, tagged trees and source/build configuration. Commit objects were the source of publishable evidence. The worktree comparison was independent. The existing upstream graph report identified a different commit and served only as orientation. No Wiki clone, hosted documentation, external URLs, package assets or GitHub Release records were inspected. Source-level examples and build prerequisites were assessed statically.

## Read-only integrity verification

The managed execution sandbox presented the upstream path on a read-only mount while the website workspace was writable. Upstream inspection used Git object reads, disabled optional Git locks and lazy fetch, disabled configured filesystem monitoring, and avoided upstream Git state changes, builds and generators.

Repeated the same baseline procedure before and after the audit. HEAD, branch, target SHA, all visible ref values, remote configuration digest, worktree porcelain output, submodule status, 49 Markdown SHA-256 hashes and observable Git metadata matched. The metadata comparison included file hashes, modes, inode IDs, sizes and modification/change times for applicable HEAD, index, repository configuration, packed refs and HEAD reflog files. Private endpoint and absolute-path details are omitted. Git status, hashes and metadata are point-in-time observations. The read-only mount enforced isolation for audit commands, and the observations cannot prove the absence of transient activity from outside the sandbox.
