// Optional website summaries. The GitHub release bodies remain authoritative.
// v0.14.2 also draws from CHANGELOG.md at its verified release commit.
export const changelogEditorial = {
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
