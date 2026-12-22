// Optional website summaries. The GitHub release bodies remain authoritative.
// v0.14.2 also draws from CHANGELOG.md at its verified release commit.
export const changelogEditorial = {
  'v0.18.1': {
    headline: 'GridLock v0.18.1 - Refactor Run & Targeted Bug Fixes',
    introduction:
      'GridLock v0.18.1 is a refactor-focused maintenance release paired with targeted stability and teardown fixes. It splits MainWindow.hpp across three phases (932 to 707 lines while preserving public API and MOC compatibility), modularizes the root Bazel build into bazel/*.bzl macros, hardens CompilerDiagnosticParser and ThemeManager icon recovery, and verifies full parity across Bazel, CMake, and Meson.',
    highlights: [
      'Bug Fixes: ManPageViewerWidget places -- before the man section argument (b9cb1ffb); ThemeManager::ensureIconSearchPath() re-syncs ACSS SVGs (sizegrip.svg, branch-open.svg, splitter-horizontal.svg, splitter-vertical.svg), updates the "icon:" search path, and clears QPixmapCache / refreshes QSS when isolated temp dirs are torn down (a8a6a7d7); MainWindow teardown disconnects child QObject signals targeting this, calls hide() while m_state is alive in ~MainWindow(), tightens MenuBarDragFilter with QPointer<MainWindow>, and null-guards m_state in isShuttingDown() and areMenuBarWindowControlsVisible() (5924ba2c); CompilerDiagnosticParser hardens ANSI stripping, flush(), linker matching, and O(1) deduplication; TestMainWindowUI adds an offscreen-only 3-string qInstallMessageHandler allow-list for CI reliability (a8a6a7d7).',
      'MainWindow.hpp Phased Split (932 to 707 lines, public API and MOC preserved): Phase A (6db0cd5c) introduces MainWindowTypes.hpp, drops the SearchEverywhereEngine.hpp include via forward declarations and a 2-arg openFindInFilesWithQuery overload, and deduplicates MainWindowFwd.hpp / MainWindowInternal.hpp; Phase B (5924ba2c) moves 233 private member fields into MainWindowState.hpp (ZenLayoutState, ChromeControls, DebugSessionState, DialogRegistry) behind std::unique_ptr<MainWindowState> m_state, dropping 5 domain includes and 4 Qt headers (<QDockWidget>, <QEventLoop>, <QMenu>, <QProcess>); Phase C (56ed27dd) extracts non-Q_OBJECT collaborators MainWindowLazyRegistry, MainWindowZenController, and MainWindowBuildLauncher registered across bazel/libs_ui.bzl, CMakeLists.txt, and meson.build.',
      'Bazel Build Modularization & Release Hygiene: Refactored root BUILD.bazel into modular bazel/*.bzl macros (936c9ebd), updated mkdocs.yml, synced CHANGELOG.md, and recorded exact release version file locations in the agent checklist.',
      'Verification & Test Parity: CMake ui_tests_part1..4 4/4 passed, Meson full compile 0 errors, Bazel //... (400 targets) and 5/5 MainWindow UI suites passed; test parity across 112 Bazel targets and 120 default CMake/Meson targets (121 with opt-in plugin_playground_tests).',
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
