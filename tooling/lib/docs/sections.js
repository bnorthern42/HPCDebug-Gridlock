/**
 * Authoritative audience classification for GridLock Markdown documentation.
 * Separates user-facing documentation (/docs/user/) from contributor and
 * plugin/internal developer documentation (/docs/developer/) without
 * duplicating content.
 */

export const USER_CATEGORIES = [
  'Getting Started',
  'Installation',
  'IDE and Editor',
  'Project and Build Workflows',
  'Debugging',
  'MPI and Parallel Debugging',
  'OpenMP',
  'Profiling and Binary Analysis',
  'Scientific Visualization',
  'Runtimes, Assembly & Language References',
  'Configuration',
  'Troubleshooting',
];

export const DEVELOPER_CATEGORIES = [
  'Building from Source',
  'Development Environment',
  'Architecture',
  'Internal Components',
  'Debugger Infrastructure',
  'Parallel Computing Internals',
  'Plugin Development',
  'Lua Scripting and Plugin Interfaces',
  'Testing',
  'Contributing',
];

const EXPLICIT_CLASSIFICATION = new Map([
  // User Documentation
  ['README.md', {section: 'user', category: 'Getting Started'}],
  ['docs/Quickstart-and-Workflows.md', {section: 'user', category: 'Getting Started'}],
  ['docs/Tutorials-Walkthrough.md', {section: 'user', category: 'Getting Started'}],
  ['docs/Gallery.md', {section: 'user', category: 'Getting Started'}],
  ['docs/Installation-and-Building.md', {section: 'user', category: 'Installation'}],
  ['docs/User-Manual-UI-and-Debugging.md', {section: 'user', category: 'IDE and Editor'}],
  ['docs/View-Modes-and-Layout.md', {section: 'user', category: 'IDE and Editor'}],
  ['docs/Vim-Modal-Editing.md', {section: 'user', category: 'IDE and Editor'}],
  ['docs/Keyboard-Shortcuts-and-Reference.md', {section: 'user', category: 'IDE and Editor'}],
  ['docs/snippets.md', {section: 'user', category: 'IDE and Editor'}],
  ['ACCESSIBILITY.md', {section: 'user', category: 'IDE and Editor'}],
  ['docs/Build-and-Find-in-Files.md', {section: 'user', category: 'Project and Build Workflows'}],
  ['docs/CLI-and-Automation.md', {section: 'user', category: 'Project and Build Workflows'}],
  ['docs/Reference-Manual-and-Package-Search.md', {section: 'user', category: 'Project and Build Workflows'}],
  ['docs/GDB-Reference.md', {section: 'user', category: 'Debugging'}],
  ['docs/reference/README.md', {section: 'user', category: 'Runtimes, Assembly & Language References'}],
  ['docs/reference/gdb.md', {section: 'user', category: 'Runtimes, Assembly & Language References'}],
  ['docs/reference/mpi.md', {section: 'user', category: 'Runtimes, Assembly & Language References'}],
  ['docs/reference/openmp.md', {section: 'user', category: 'Runtimes, Assembly & Language References'}],
  ['docs/reference/pthreads.md', {section: 'user', category: 'Runtimes, Assembly & Language References'}],
  ['docs/reference/asm-x86_64.md', {section: 'user', category: 'Runtimes, Assembly & Language References'}],
  ['docs/reference/asm-armv8.md', {section: 'user', category: 'Runtimes, Assembly & Language References'}],
  ['docs/reference/cpp.md', {section: 'user', category: 'Runtimes, Assembly & Language References'}],
  ['docs/reference/c.md', {section: 'user', category: 'Runtimes, Assembly & Language References'}],
  ['docs/reference/fortran.md', {section: 'user', category: 'Runtimes, Assembly & Language References'}],
  ['docs/MPI-Diagnostics-and-HPC-Analysis.md', {section: 'user', category: 'MPI and Parallel Debugging'}],
  ['docs/MPI-Message-Queue-Inspector.md', {section: 'user', category: 'MPI and Parallel Debugging'}],
  ['docs/MPI-RMA-and-Deterministic-Replay.md', {section: 'user', category: 'MPI and Parallel Debugging'}],
  ['docs/Server-Rack-View.md', {section: 'user', category: 'MPI and Parallel Debugging'}],
  ['docs/OpenMP-OMPD-Inspector.md', {section: 'user', category: 'OpenMP'}],
  ['docs/Hybrid-MPI-OpenMP-Debugging.md', {section: 'user', category: 'OpenMP'}],
  ['docs/Tutorial-Fortran-OpenMP.md', {section: 'user', category: 'OpenMP'}],
  ['docs/Memory-Reverse-Engineering-and-Profiling.md', {section: 'user', category: 'Profiling and Binary Analysis'}],
  ['docs/Registers-and-SIMD-Inspection.md', {section: 'user', category: 'Profiling and Binary Analysis'}],
  ['docs/Struct-Layout-and-Cache-Line-Inspector.md', {section: 'user', category: 'Profiling and Binary Analysis'}],
  ['docs/caliper-integration.md', {section: 'user', category: 'Profiling and Binary Analysis'}],
  ['docs/caliper-matmul-example.md', {section: 'user', category: 'Profiling and Binary Analysis'}],
  ['docs/Configuration-and-Customization.md', {section: 'user', category: 'Configuration'}],
  ['docs/Plugins.md', {section: 'user', category: 'Configuration'}],
  ['CHANGELOG.md', {section: 'user', category: 'Configuration'}],

  // Developer Documentation
  ['docs/Developer-Architecture-and-Testing.md', {section: 'developer', category: 'Architecture'}],
  ['docs/Cpp23-and-Qt6-Developer-Reference.md', {section: 'developer', category: 'Architecture'}],
  ['ROADMAP.md', {section: 'developer', category: 'Architecture'}],
  ['docs/ROADMAP.md', {section: 'developer', category: 'Architecture'}],
  ['docs/Roadmap.md', {section: 'developer', category: 'Architecture'}],
  ['docs/Plugin-API-Hub.md', {section: 'developer', category: 'Plugin Development'}],
  ['docs/Plugin-Architecture-and-Lifecycle.md', {section: 'developer', category: 'Plugin Development'}],
  ['docs/Plugin-Authoring.md', {section: 'developer', category: 'Plugin Development'}],
  ['docs/Plugin-Authoring-and-UI-Surfaces.md', {section: 'developer', category: 'Plugin Development'}],
  ['docs/Plugin-C99-ABI.md', {section: 'developer', category: 'Plugin Development'}],
  ['docs/Plugin-C99-ABI-Reference.md', {section: 'developer', category: 'Plugin Development'}],
  ['docs/Plugin-CPP23-API.md', {section: 'developer', category: 'Plugin Development'}],
  ['docs/plugins/README.md', {section: 'developer', category: 'Plugin Development'}],
  ['docs/plugins/c99-api.md', {section: 'developer', category: 'Plugin Development'}],
  ['docs/plugins/cpp23-api.md', {section: 'developer', category: 'Plugin Development'}],
  ['docs/Lua-API.md', {section: 'developer', category: 'Lua Scripting and Plugin Interfaces'}],
  ['docs/Plugin-Lua-API.md', {section: 'developer', category: 'Lua Scripting and Plugin Interfaces'}],
  ['docs/plugins/lua-api.md', {section: 'developer', category: 'Lua Scripting and Plugin Interfaces'}],
  ['docs/Stability-Audit.md', {section: 'developer', category: 'Testing'}],
  ['docs/audits/Stability-Audit-v0.10.0.md', {section: 'developer', category: 'Testing'}],
  ['CONTRIBUTING.md', {section: 'developer', category: 'Contributing'}],
  ['CODE_OF_CONDUCT.md', {section: 'developer', category: 'Contributing'}],
  ['SECURITY.md', {section: 'developer', category: 'Contributing'}],
  ['AGENTS.md', {section: 'developer', category: 'Contributing'}],
  ['GEMINI.md', {section: 'developer', category: 'Contributing'}],
  ['agent.md', {section: 'developer', category: 'Contributing'}],
]);

export const CANONICAL_ORDER = new Map(
    [...EXPLICIT_CLASSIFICATION.keys()].map((sourcePath, index) =>
      [sourcePath, index]));

/**
 * Explicit mapping of upstream compatibility/redirect-only stubs to their
 * canonical documentation source paths. Only applied per version when both
 * files exist in that release and the source file is a stub.
 */
export const COMPATIBILITY_REDIRECT_MAP = new Map([
  ['ROADMAP.md', 'docs/ROADMAP.md'],
  ['docs/Plugin-Lua-API.md', 'docs/Lua-API.md'],
  ['docs/plugins/lua-api.md', 'docs/Lua-API.md'],
  ['docs/plugins/README.md', 'docs/Plugin-API-Hub.md'],
  ['docs/plugins/c99-api.md', 'docs/Plugin-C99-ABI.md'],
  ['docs/plugins/cpp23-api.md', 'docs/Plugin-CPP23-API.md'],
]);

/** Concise sidebar/navigation labels that preserve full article headings. */
export const SIDEBAR_LABELS = new Map([
  ['docs/Lua-API.md', 'Lua API Reference'],
  ['docs/snippets.md', 'Snippets & Live Templates'],
  ['docs/caliper-integration.md', 'LLNL Caliper Integration'],
  ['docs/caliper-matmul-example.md', 'Caliper Example: Matrix Multiplication'],
  ['ROADMAP.md', 'Project Roadmap (Root)'],
  ['docs/CLI-and-Automation.md', 'CLI Batch Mode & MCP Server'],
  ['docs/Hybrid-MPI-OpenMP-Debugging.md', 'Hybrid MPI + OpenMP Debugging'],
  ['docs/MPI-RMA-and-Deterministic-Replay.md', 'MPI RMA Audits & Replay'],
  ['docs/Cpp23-and-Qt6-Developer-Reference.md', 'C++23 & Qt6 Developer Reference'],
  ['docs/reference/README.md', 'Reference Manuals Index'],
  ['docs/reference/gdb.md', 'GDB Reference & Cheat Sheet'],
  ['docs/reference/mpi.md', 'MPI Reference'],
  ['docs/reference/openmp.md', 'OpenMP Reference'],
  ['docs/reference/pthreads.md', 'POSIX Threads (Pthreads) Reference'],
  ['docs/reference/asm-x86_64.md', 'x86-64 Assembly Reference'],
  ['docs/reference/asm-armv8.md', 'ARMv8-A (AArch64) Assembly Reference'],
  ['docs/reference/cpp.md', 'C++ (C++17/20/23) Reference'],
  ['docs/reference/c.md', 'C (C11/17/23) Reference'],
  ['docs/reference/fortran.md', 'Fortran (90–2018) Reference'],
]);

/** Returns the concise navigation label for a document. */
export function sidebarLabel(sourcePath, fallbackTitle) {
  return SIDEBAR_LABELS.get(sourcePath) || fallbackTitle;
}

/** Classifies any upstream Markdown path into user or developer section. */
export function classifyDocument(sourcePath) {
  if (EXPLICIT_CLASSIFICATION.has(sourcePath)) {
    return EXPLICIT_CLASSIFICATION.get(sourcePath);
  }
  const lower = sourcePath.toLowerCase();
  if (lower.startsWith('docs/reference/')) {
    return {section: 'user', category: 'Runtimes, Assembly & Language References'};
  }
  if (/^docs\/plugins\/|plugin-c99|plugin-cpp|plugin-author|plugin-arch|plugin-api/.test(lower)) {
    return {section: 'developer', category: 'Plugin Development'};
  }
  if (/lua/.test(lower)) {
    return {section: 'developer', category: 'Lua Scripting and Plugin Interfaces'};
  }
  if (/audit|test|stability/.test(lower)) {
    return {section: 'developer', category: 'Testing'};
  }
  if (/architect|developer|roadmap|internal|design/.test(lower)) {
    return {section: 'developer', category: 'Architecture'};
  }
  if (/contribut|code_of_conduct|security|agent|gemini|issue_template/.test(lower)) {
    return {section: 'developer', category: 'Contributing'};
  }
  if (/openmp|ompd/.test(lower)) {
    return {section: 'user', category: 'OpenMP'};
  }
  if (/mpi|rack|hpc/.test(lower)) {
    return {section: 'user', category: 'MPI and Parallel Debugging'};
  }
  if (/memory|profil|register|struct|disassembl/.test(lower)) {
    return {section: 'user', category: 'Profiling and Binary Analysis'};
  }
  if (/install/.test(lower)) {
    return {section: 'user', category: 'Installation'};
  }
  if (/quickstart|tutorial|getting|gallery|readme/.test(lower)) {
    return {section: 'user', category: 'Getting Started'};
  }
  if (/gdb|debug/.test(lower)) {
    return {section: 'user', category: 'Debugging'};
  }
  if (/config|setting|theme/.test(lower)) {
    return {section: 'user', category: 'Configuration'};
  }
  return {section: 'user', category: 'IDE and Editor'};
}
