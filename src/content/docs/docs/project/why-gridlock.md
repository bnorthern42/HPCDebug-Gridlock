---
title: "Why GridLock: Scope, Features & FAQ"
description: "Positioning, supported scale, v0.18.1 refactor and bug-fix highlights, v0.18.0 workspace features, and optional LLNL Caliper profiling for GridLock."
sidebar:
  label: "Why GridLock & Scope"
  order: 0
---

<div data-pagefind-body>

<span hidden data-pagefind-filter="kind:project"></span>
<span hidden data-pagefind-meta="title:Why GridLock: Scope, Features & FAQ"></span>

## Overview & Scope

GridLock is an open-source, MIT-licensed native Linux IDE and parallel debugger built in **C++23** and **Qt 6 Widgets** (with no QML, no `QtWebEngine`, and no GPU rendering or `QRhiWidget` dependency). Today it is focused on HPC education, small research labs, and small-scale MPI and OpenMP development runs rather than acting as a full replacement for commercial enterprise debuggers, though its scope may expand in the future as the project matures.

## What's New in `v0.18.1`

- **Bazel Release Pipeline (`release.yml`):** Migrated release packaging from Meson to Bazel for both `x86_64` and `aarch64` Linux `.deb` and AppImage builds, restoring `clang` and `clangd` in the Debian 13 (`trixie`) container so all 112 headless Bazel test targets run in release verification.
- **Three-Phase `MainWindow.hpp` Refactor & Docs Parity:** Split window types, state (`MainWindowState.hpp` behind `std::unique_ptr`), and collaborators (`MainWindowLazyRegistry`, `MainWindowZenController`, `MainWindowBuildLauncher`), shrinking `MainWindow.hpp` from 932 to 707 lines while preserving source compatibility for `Q_OBJECT`, signals, slots, and `Q_INVOKABLE` methods; synchronized `mkdocs.yml` navigation and expanded `AGENTS.md` release checklists.
- **Debian 13 / Qt 6.8.2 Theme, MPI & LSP Fixes:** Restored `FindInFilesDockWidget` `solarized_light` contrast (`>= 4.5:1`) by applying explicit `QLineEdit` and `QTreeWidget` palettes after `setStyleSheet(qss)` and `unpolish`/`polish`; removed automatic `::geteuid() == 0` `OMPI_ALLOW_RUN_AS_ROOT*` / `PRTE_ALLOW_RUN_AS_ROOT*` injection from `GdbRankLaunch.cpp` and `MainWindowLaunch.cpp`; updated `ClangdLspClient::syncDocument()` to permit offline outbound test capture when `m_captureOutboundForTest` is enabled; and cleared stale `toolbarRankSpin` / `rankSpin` / `--bind-to core` launch state on 2-core runners.
- **CI & Layout-Invariant Test Hardening (`9b646c6c`..`33ae00b0`):** Fixed Debian 13 CMake `ui_tests_part1` (`executionLine`) and `ui_tests_part3` (`SOLVER_OUT_READY`) under 2-vCPU execution; replaced 85 hardcoded pixel caps and fixed geometry bounds across 24 UI test files with font-metric and layout invariants; gated the 20 ms 2,100-cursor batch-edit timing assertion on `__OPTIMIZE__` (`250 ms` unoptimized ceiling); switched `ci.yml` to `pull_request` and `workflow_dispatch` with concurrency cancellation and split `actions/cache@v6` restore/save; verified on Debian 13 (`Qt 6.8.2`, `GCC 14.2.0`) with Bazel (112/112 targets, `23m 17s`) and CMake (`ui_tests_part1..4` + smoke targets, `4m 15s`).

## What's New in `v0.18.0`

- **Multi-Language Refactoring & Code Generation Suite:** Composition-based providers for C, C++, Fortran, and dialect-aware Assembly plus an async `LspRefactorAdapter`; Extract Function/Method, Constructor Generator, Special Members (Rule of 5), Comparison Operator Generator (`==`, `!=`, C++20+ `<=>`), and synced `.hpp` <-> `.cpp` Header/Source Mover with themed dialogs (`ExtractDialog`, `FieldMethodPickerDialog`, `RefactorPreviewDialog`), a top-level **Refactor** menu, right-click submenu, Command Palette integration, and atomic undo via `WorkspaceEditTransaction`.
- **Unified Detachable Panes & `Window` Menu:** 35 tool and dock panes migrated onto `DetachablePaneHost`, `IDetachablePane`, and `PaneLayoutController` with a simplified single left-side **Pop Out / Redock** header control, right-click **Move To** context menu, resizable floating windows, a top-level **Window** menu, and Lua `gl.layout.*` scripting bindings.
- **Preferences, Project Templates & Git Workbench:** Dedicated **Git** preferences page (with `.git/info/exclude` local ignore management and unified `GitRepoLocator` detection), **Refactor** preferences page, built-in **x86-64 / ARM64 Assembly** and global **TOML/Lua** custom project templates, asynchronous Git workbench, multi-lane commit graph, and top-level **VCS** menu.
- **LSP, Editor, UI & Performance Fixes:** Wayland completion popup cursor anchoring and premature-dismissal fixes, formatted Doxygen previews (**Always** vs **Hover Only**), narrow-width Call Stack clipping fixes, clean optional-library UI gating in minimal/cluster/lite builds, lag-free Project Explorer file-tree expansion, and offline `ref:gdb` / `ref:*` link resolution.
- **Build System, Packaging & Docs:** **Bazel** canonical build/CI/dev test runner (49 headless test targets) with **CMake** first-class and **Meson** supported, **HPC Cluster** and **Light** install profiles, fixed ARM64 AppImage metadata builds, updated Nix packaging and `SECURITY.md` for `0.18.x`, and focused split Lua API guides.

## Optional LLNL Caliper Integration

GridLock provides an optional runtime integration with [LLNL Caliper](https://github.com/LLNL/Caliper) without bundling `libcaliper` or requiring it at build time:

- **Execution Center (`PROFILING -> Caliper Profiler`):** Select `CALI_CONFIG` presets (`Off`, `runtime-report`, `runtime-profile`, `openmp-report` with `CALI_USE_OMPT=1`, `mpi-report (LD_PRELOAD)`, `callpath-sample-report (LD_PRELOAD)`, or `Custom`) before launching local or MPI targets.
- **Caliper Report Dock:** Async `cali-query` parsing populates a sortable **Caliper Report** table alongside pure-`QPainter` **Timeline** (`event-trace`), **Flamegraph**, **Icicle**, and **Multi-Run Compare** delta views.
- **File Explorer `.cali` Actions:** Right-click any `.cali` output file to open it in the report dock, compare runs, or plot timings.
- **Walkthroughs:** See the [LLNL Caliper Integration Guide](/docs/user/caliper-integration/) and [Caliper Matrix Multiplication Walkthrough](/docs/user/caliper-matmul-example/) for serial, MPI, and OpenMP examples.

## Frequently Asked Questions

### Does GridLock require a commercial license or floating license server?

No. GridLock is MIT-licensed open-source software. Students, instructors, and labs can install the AppImage or `.deb` package or build from source without license keys.

### Can I use GridLock on a headless or non-GPU Linux workstation?

Yes. The UI is built exclusively with Qt 6 Widgets and pure `QPainter` canvases (`Array & Timing Plotter`, `Caliper Flamegraph / Timeline`, `Memory Profiler`). It does not require QML, `QtWebEngine`, or GPU acceleration.

### Do I need `libcaliper` installed to build or run GridLock?

No. `libcaliper` is only needed by target binaries you choose to instrument, and `cali-query` is only invoked at runtime when you use the optional Caliper Profiler or open `.cali` files.

</div>
