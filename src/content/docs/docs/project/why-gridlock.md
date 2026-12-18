---
title: "Why GridLock: Scope, Features & FAQ"
description: "Positioning, supported scale, optional LLNL Caliper profiling, and v0.17.5 highlights for GridLock."
sidebar:
  label: "Why GridLock & Scope"
  order: 0
---

<div data-pagefind-body>

<span hidden data-pagefind-filter="kind:project"></span>
<span hidden data-pagefind-meta="title:Why GridLock: Scope, Features & FAQ"></span>

## Overview & Scope

GridLock is an open-source, MIT-licensed native Linux IDE and parallel debugger built in **C++23** and **Qt 6 Widgets** (with no QML, no `QtWebEngine`, and no GPU rendering or `QRhiWidget` dependency). Today it is focused on HPC education, small research labs, and small-scale MPI and OpenMP development runs rather than acting as a full replacement for commercial enterprise debuggers, though its scope may expand in the future as the project matures.

## Optional LLNL Caliper Integration (`v0.17.5`)

GridLock provides an optional runtime integration with [LLNL Caliper](https://github.com/LLNL/Caliper) without bundling `libcaliper` or requiring it at build time:

- **Execution Center (`PROFILING -> Caliper Profiler`):** Select `CALI_CONFIG` presets (`Off`, `runtime-report`, `runtime-profile`, `openmp-report` with `CALI_USE_OMPT=1`, `mpi-report (LD_PRELOAD)`, `callpath-sample-report (LD_PRELOAD)`, or `Custom`) before launching local or MPI targets.
- **Caliper Report Dock:** Async `cali-query` parsing populates a sortable **Caliper Report** table alongside pure-`QPainter` **Timeline** (`event-trace`), **Flamegraph**, **Icicle**, and **Multi-Run Compare** delta views.
- **File Explorer `.cali` Actions:** Right-click any `.cali` output file to open it in the report dock, compare runs, or plot timings.
- **Walkthroughs:** See the [LLNL Caliper Integration Guide](/docs/user/caliper-integration/) and [Caliper Matrix Multiplication Walkthrough](/docs/user/caliper-matmul-example/) for serial, MPI, and OpenMP examples.

## Key `v0.17.5` Editor & IDE Features

- **Array & Timing Plotter:** Pure-`QPainter` dialog for plotting numerical arrays, Timepoints, and Caliper region timings with `PNG`, `SVG`, and `CSV` export.
- **Relative Line Numbers:** Configurable in Preferences and toggled live via Vim Ex commands (`:set rnu`, `:set nornu`, `:set rnu!`, `:set rnu?`).
- **Mouse-Resizable Dynamic Gutter:** Drag the editor gutter divider to adjust width for line numbers, rank pills, breakpoints, and Git diff indicators.
- **Editable Layout Profiles:** Switch between `Source`, `Debug`, and `Binary` perspectives or save custom TOML layout profiles.
- **Native `QTextBrowser` Docset & Man Page Viewers:** Built-in offline documentation and `man` page viewers rendered with Qt Widgets `QTextBrowser` (no `QtWebEngine`, QML, or GPU requirement).
- **Calm `clangd` / LSP Defaults & Vim Command Popup Fixes:** Reduced diagnostic noise out of the box and cleaner Vim Ex command popup behavior.

## Frequently Asked Questions

### Does GridLock require a commercial license or floating license server?

No. GridLock is MIT-licensed open-source software. Students, instructors, and labs can install the AppImage or `.deb` package or build from source without license keys.

### Can I use GridLock on a headless or non-GPU Linux workstation?

Yes. The UI is built exclusively with Qt 6 Widgets and pure `QPainter` canvases (`Array & Timing Plotter`, `Caliper Flamegraph / Timeline`, `Memory Profiler`). It does not require QML, `QtWebEngine`, or GPU acceleration.

### Do I need `libcaliper` installed to build or run GridLock?

No. `libcaliper` is only needed by target binaries you choose to instrument, and `cali-query` is only invoked at runtime when you use the optional Caliper Profiler or open `.cali` files.

</div>
