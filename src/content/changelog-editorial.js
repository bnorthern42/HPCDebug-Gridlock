// Optional website summaries. The GitHub release bodies remain authoritative.
// v0.14.2 also draws from CHANGELOG.md at its verified release commit.
export const changelogEditorial = {
  'v0.18.1': {
    headline: 'GridLock v0.18.1 - Bazel Release Packaging, MainWindow Refactor & Debian 13 / Qt 6.8.2 Fixes',
    introduction:
      'Release packaging for GridLock v0.18.1 migrates from Meson to Bazel for both x86_64 and aarch64 Linux builds (.deb and AppImage), lands a three-phase MainWindow.hpp refactor (932 to 707 lines), fixes Debian 13 / Qt 6.8.2 theme, LSP, and MPI launch regressions, and includes layout-invariant UI test and CI cache hardening through 33ae00b0.',
    highlights: [
      'Bazel Release Pipeline (release.yml): Migrated .github/workflows/release.yml from Meson to Bazel across x86_64 and aarch64, restoring clang and clangd in the Debian 13 (trixie) build container so all 112 headless Bazel test targets run in release verification.',
      'MainWindow.hpp Three-Phase Refactor & Docs Parity: Split window types, state (MainWindowState.hpp behind std::unique_ptr), and collaborators (MainWindowLazyRegistry, MainWindowZenController, MainWindowBuildLauncher), shrinking MainWindow.hpp from 932 to 707 lines while keeping source compatibility for Q_OBJECT, signals, slots, and Q_INVOKABLE methods; synced mkdocs.yml navigation and expanded AGENTS.md checklists.',
      'Debian 13 / Qt 6.8.2 Fixes: Restored FindInFilesDockWidget solarized_light contrast (>= 4.5:1) by assigning QLineEdit and QTreeWidget palettes after setStyleSheet(qss) and unpolish/polish; removed automatic ::geteuid() == 0 OMPI/PRTE root-bypass injection in GdbRankLaunch.cpp and MainWindowLaunch.cpp; enabled offline outbound capture in ClangdLspClient::syncDocument() when m_captureOutboundForTest is set; resolved stale toolbarRankSpin, rankSpin, and --bind-to core launch state on 2-core runners.',
      'CI & Test Suite Hardening (9b646c6c..33ae00b0): Fixed Debian 13 CMake ui_tests_part1 (executionLine) and ui_tests_part3 (SOLVER_OUT_READY) under 2-vCPU runs; replaced 85 hardcoded pixel caps and fixed geometry bounds across 24 UI test files with font-metric and layout invariants; gated the 20 ms 2,100-cursor batch-edit timing check on __OPTIMIZE__ (250 ms unoptimized ceiling); switched ci.yml to pull_request/workflow_dispatch with concurrency cancellation and split actions/cache@v6 restore/save so the Bazel disk cache survives test failures.',
      'Verification: Release builds (release.yml) passed for Bazel x86_64 and aarch64; ci.yml run 51153803905 on 33ae00b0 passed Bazel (112/112 targets, 23m 17s) and CMake (ui_tests_part1..4 + smoke targets, 4m 15s) on Debian 13 (Qt 6.8.2, GCC 14.2.0).',
    ],
  },
  'v0.18.0': {
    headline: 'Multi-language refactoring, unified detachable panes, templates, and Git workbench',
    introduction:
      'GridLock v0.18.0 adds a multi-language refactoring and code generation suite across C, C++, Fortran, and dialect-aware Assembly, migrates 35 tool and dock panes onto a unified detachable pane host with a top-level Window menu (with Zen Mode) and Lua gl.layout.* bindings, introduces Assembly and global TOML/Lua project templates, unifies Git repository detection across Preferences and menus, and adopts Bazel as the canonical CI/dev runner alongside first-class CMake and supported Meson builds.',
    highlights: [
      'Multi-language Refactoring & Code Generation Suite (Extract Function/Method, Constructor, Rule of 5 Special Members, Comparison Operators ==/!=/C++20 <=>, Header/Source Mover, themed dialogs, Refactor menu, and atomic WorkspaceEditTransaction undo).',
      'Unified Detachable Panes (DetachablePaneHost / IDetachablePane / PaneLayoutController) across 35 panes with a single left-side Pop Out / Redock control, right-click Move To menu, resizable floating windows, top-level Window menu with last-focused pane tracking and Zen Mode, Help -> Documentation link, and Lua gl.layout.* scripting.',
      'Assembly & Global TOML/Lua Project Templates (x86-64 and ARM64 starter templates plus custom templates loaded from <config-dir>/templates/) and Preferences & Git Workbench with unified GitRepoLocator detection and .git/info/exclude local ignore management.',
      'Wayland LSP completion anchoring and dismissal fixes, formatted Doxygen previews (Always vs Hover Only), Call Stack narrow-width clipping fix, clean optional-library UI gating in minimal/cluster/lite builds, lag-free Project Explorer file tree, and ref:gdb link resolution.',
      'Bazel canonical build/CI/dev test runner (49 headless test targets) with CMake first-class and Meson supported, Cluster & Light install profiles, fixed ARM64 AppImage metadata builds, updated Nix packaging and SECURITY.md for 0.18.x, and split Lua documentation guides.',
    ],
  },
  'v0.14.2': {
    headline: 'Timepoints survive a restart',
    introduction: 'After v0.14.0 brought event-point management into the Execution Control Center, this maintenance release makes timepoints reusable across runs. Their definitions are saved with the workspace and both endpoints are re-armed on launch or attach.',
    highlights: [
      'The floating Execution Control Center and its Event Points table can be resized.',
      'Removing a breakpoint or watchpoint updates the source gutter immediately.',
    ],
  },
  'v0.14.1': {
    headline: 'Inspect register lanes and MPI message queues',
    introduction: 'Following v0.14.0’s MPI diagnostics work, this release adds a portable MPIR / mqs_ adapter for OpenMPI and MPICH. The rank-by-rank communication matrix lets you filter queue entries by source and destination.',
    highlights: [
      'Register discovery through GDB/MI covers x86-64, AArch64, and RISC-V.',
      'Expandable SIMD trees show typed lanes and highlight values that changed after a step.',
    ],
  },
  'v0.14.0': {
    headline: 'A new editor engine and unified execution controls',
    introduction: 'GridLock moves source editing onto a native PieceTable buffer. Split views share the same buffer and edit history while retaining independent cursors and scroll positions. The Execution Control Center brings rank selection, stepping, and event points together.',
  },
  'v0.13.0': {
    headline: 'A Lua host for GridLock plugins',
    introduction: 'The Lua and LuaJIT APIs extend the native plugin model introduced in v0.9.0. Scripted plugins can contribute to the workspace through documented UI surfaces.',
  },
  'v0.12.0': {
    headline: 'Recover unsaved edits and follow stopped ranks',
    introduction: 'A recovery journal records unsaved buffers, while configuration fallbacks address corrupt settings. In parallel sessions, an optional auto-focus setting moves to the next stopped rank.',
  },
  'v0.11.0': {
    headline: 'Source editing and project search',
    introduction: 'The editor adds context-aware indentation, delimiter completion, and interactive breadcrumbs. Find and Replace and project-wide Find in Files gain search options for narrowing results.',
  },
  'v0.10.0': {
    headline: 'Stability across debugger sessions',
    introduction: 'This release focuses on lifecycle and concurrency across GDB/MI, LLDB-DAP, and clangd. It addresses backend switching, attached-process detach, and request routing through the debugger and editor integrations.',
  },
  'v0.9.1': {
    headline: 'A fallback terminal and experimental Slurm attachment',
    introduction: 'The Qt terminal fallback lets builds omit qtermwidget6. The LocalSlurmBackend adds batch submission and a per-rank gdbserver attachment workflow.',
  },
  'v0.9.0': {
    headline: 'A native ABI and installer for plugins',
    introduction: 'The C99 plugin ABI and C++23 wrappers add a documented extension surface. A multi-forge installer records SHA-256 checksums in lockfiles and supports live reload.',
  },
  'v0.8.8': {
    headline: 'A more configurable workspace',
    introduction: 'Search Everywhere and a configurable toolbar extend editor navigation. Pointer and struct graphs gain a layered layout, while the Array Plotter expands scientific inspection.',
  },
  'v0.8.5': {
    headline: 'Live MPI rank control and memory comparisons',
    introduction: 'Live GDB/MI3 orchestration adds multi-rank launching and stepping. Per-rank process IDs make it possible to attach to rank processes and compare their memory from the debugger.',
  },
  'V0.6.1': {
    headline: 'Flatpak packaging and AppImage fixes',
  },
};
