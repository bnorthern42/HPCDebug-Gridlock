// Captures from the documentation commit immediately after v0.14.2.
// https://github.com/bnorthern42/GridLock/tree/dd47504d0783d25356a6819bb19d090c854676d2/docs/screenshots
export const screenshotRelease = '85430b7bdf852b4254cb39ecbae4efcd1a8bb275';

export const screenshots = {
  'workspace': {
    source: 'workspace_overview',
    feature: 'IDE and docking',
    alt: 'GridLock workspace with source and disassembly side by side, variables on the right, and a hex dump below.',
    caption: 'The GridLock workspace with synchronized source, disassembly, variables, and memory.',
    variants: {
      dark: {
        width: 3360, height: 2040, widths: [480, 960, 1600, 1920, 3360],
      },
      light: {
        width: 3360, height: 2040, widths: [480, 960, 1600, 1920, 3360],
      },
    },
  },
  'mpi-ranks': {
    source: 'server_rack_view_overview',
    feature: 'MPI debugging',
    alt: 'Server Rack panel with colored rank cards and rank controls.',
    caption: 'Server Rack view of MPI ranks and their execution states.',
    variants: {
      dark: {
        width: 638, height: 585, widths: [480, 638],
        crop: [2722, 1163, 638, 585],
      },
      light: {
        width: 638, height: 585, widths: [480, 638],
        crop: [2722, 1163, 638, 585],
      },
    },
  },
  'mpi-deadlock': {
    source: 'tutorial_deadlock_analyzer',
    feature: 'MPI deadlock analysis',
    alt: 'MPI Diagnostics with Deadlock Analyzer selected and blocked ranks listed by wait location.',
    caption: 'The Deadlock Analyzer lists blocked ranks, their MPI calls, and wait locations.',
    variants: {
      dark: {
        width: 2310, height: 576, widths: [480, 960, 2310],
        crop: [48, 1206, 2310, 576],
      },
      light: {
        width: 2314, height: 572, widths: [480, 960, 2314],
        crop: [48, 1198, 2314, 572],
      },
    },
  },
  'rank-variables': {
    source: 'tutorial_differential_grid',
    feature: 'MPI variable comparison',
    alt: 'Differential Grid with one variable value per rank.',
    caption: 'The Differential Grid compares variable values across ranks.',
    variants: {
      dark: {
        width: 672, height: 380, widths: [480, 672],
        crop: [2688, 204, 672, 380],
      },
      light: {
        width: 672, height: 380, widths: [480, 672],
        crop: [2688, 204, 672, 380],
      },
    },
  },
  'hex-memory': {
    source: 'tool_rail_debug_tabs',
    feature: 'Memory inspection',
    alt: 'Memory View with addresses, hexadecimal bytes, and decoded text.',
    caption: 'The bottom dock\u2019s Memory View shows the hex dump and decoded bytes.',
    variants: {
      dark: {
        width: 2352, height: 632, widths: [480, 960, 2352],
        crop: [403, 1387, 2352, 632],
      },
      light: {
        width: 2352, height: 632, widths: [480, 960, 2352],
        crop: [403, 1387, 2352, 632],
      },
    },
  },
  'array-plotter': {
    source: 'v087_array_plotter_1d_2d',
    feature: 'Scientific visualization',
    alt: 'GridLock Array Plotter showing a 1D multi-rank line plot of domain.data()[0:8] across MPI ranks 0 through 3.',
    caption: 'Multi-rank 1D line plot of a numerical array across MPI ranks 0\u20133 in the Array Plotter.',
    variants: {
      dark: {
        width: 2192, height: 1352, widths: [480, 960, 2192],
      },
      light: {
        width: 2192, height: 1352, widths: [480, 960, 2192],
      },
    },
  },
  'source-editor': {
    source: 'source_editor_workspace',
    feature: 'Editor and docking',
    alt: 'GridLock project tree and two open source editor panes.',
    caption: 'The source workspace with the project tree and split editor panes.',
    variants: {
      dark: {
        width: 3360, height: 1448, widths: [480, 960, 3360],
        crop: [0, 0, 3360, 1448],
      },
      light: {
        width: 3360, height: 1448, widths: [480, 960, 3360],
        crop: [0, 0, 3360, 1448],
      },
    },
  },
  'binary-analysis': {
    source: 'cfg_decompiler_split',
    feature: 'Binary analysis',
    alt: 'Control flow graph beside the decompiled listing in GridLock.',
    caption: 'Control flow and decompiled code in the split binary analysis view.',
    variants: {
      dark: {
        width: 2318, height: 1285, widths: [480, 960, 2318],
        crop: [437, 163, 2318, 1285],
      },
      light: {
        width: 2318, height: 1285, widths: [480, 960, 2318],
        crop: [437, 163, 2318, 1285],
      },
    },
  },
  'openmp': {
    source: 'openmp_ompd_inspector',
    feature: 'OpenMP debugging',
    alt: 'OpenMP Inspector showing ranks, threads, and synchronization details.',
    caption: 'The OMPD-backed OpenMP Inspector shows thread and synchronization state.',
    variants: {
      dark: {
        width: 2285, height: 551, widths: [480, 960, 2285],
        crop: [470, 1469, 2285, 551],
      },
      light: {
        width: 2285, height: 551, widths: [480, 960, 2285],
        crop: [470, 1469, 2285, 551],
      },
    },
  },
  'execution-control': {
    source: 'execution_control_center',
    feature: 'Execution control',
    alt: 'Execution Control Center with the Event Points list and condition details.',
    caption: 'Event point details in the Execution Control Center.',
    variants: {
      dark: {
        width: 2083, height: 1591, widths: [480, 960, 2083],
        crop: [638, 224, 2083, 1591],
      },
      light: {
        width: 2083, height: 1591, widths: [480, 960, 2083],
        crop: [638, 224, 2083, 1591],
      },
    },
  },
  'remote-attach': {
    source: 'attach_remote',
    feature: 'Remote attach',
    alt: 'Remote target connection settings.',
    caption: 'Remote target connection settings.',
    originalFormat: 'webp',
    variants: {
      dark: {
        width: 1800, height: 1120, widths: [480, 960, 1600],
        crop: [1800, 1120, 794, 461],
      },
      light: {
        width: 1800, height: 1120, widths: [480, 960, 1600],
        crop: [1800, 1120, 794, 461],
      },
    },
  },
  'breakpoint-conditions': {
    source: 'breakpoint_popover',
    feature: 'Breakpoint conditions',
    alt: 'A source breakpoint with an editable condition.',
    caption: 'A source breakpoint with an editable condition.',
    originalFormat: 'webp',
    variants: {
      dark: {
        width: 1802, height: 1416, widths: [480, 960, 1600],
      },
      light: {
        width: 1802, height: 1416, widths: [480, 960, 1600],
      },
    },
  },
  'build-diagnostics': {
    source: 'build_diagnostics_splitter',
    feature: 'Build diagnostics',
    alt: 'Compiler diagnostics and build output in a split dock.',
    caption: 'Compiler diagnostics and build output in a split dock.',
    originalFormat: 'webp',
    variants: {
      dark: {
        width: 2350, height: 550, widths: [480, 960, 1600],
        crop: [2350, 550, 458, 1460],
      },
      light: {
        width: 2350, height: 550, widths: [480, 960, 1600],
        crop: [2350, 550, 458, 1460],
      },
    },
  },
  'struct-layout': {
    source: 'dwarf_struct_layout_inspector',
    feature: 'Struct layout',
    alt: 'DWARF field offsets, padding, and cache-line boundaries.',
    caption: 'DWARF field offsets, padding, and cache-line boundaries.',
    originalFormat: 'webp',
    variants: {
      dark: {
        width: 2072, height: 1352, widths: [480, 960, 1600],
      },
      light: {
        width: 2072, height: 1352, widths: [480, 960, 1600],
      },
    },
  },
  'package-search': {
    source: 'hpc_package_manager_search',
    feature: 'HPC package search',
    alt: 'Package Manager results for the active backend.',
    caption: 'Package Manager results for the active backend.',
    originalFormat: 'webp',
    variants: {
      dark: {
        width: 2300, height: 600, widths: [480, 960, 1600],
        crop: [2300, 600, 32, 452],
      },
      light: {
        width: 2300, height: 600, widths: [480, 960, 1600],
        crop: [2300, 600, 32, 452],
      },
    },
  },
  'editor-completion': {
    source: 'lsp_autocomplete_popup',
    feature: 'Code completion',
    alt: 'The source editor offers MPI symbols at the cursor.',
    caption: 'The source editor offers MPI symbols at the cursor.',
    originalFormat: 'webp',
    variants: {
      dark: {
        width: 1802, height: 860, widths: [480, 960, 1600],
      },
      light: {
        width: 1802, height: 860, widths: [480, 960, 1600],
      },
    },
  },
  'memory-profiler': {
    source: 'memory_profiler',
    feature: 'Memory profiler',
    alt: 'A memory map with a region treemap and associated entries.',
    caption: 'A memory map with a region treemap and associated entries.',
    originalFormat: 'webp',
    variants: {
      dark: {
        width: 2672, height: 1712, widths: [480, 960, 1600],
      },
      light: {
        width: 2672, height: 1712, widths: [480, 960, 1600],
      },
    },
  },
  'parallel-stack': {
    source: 'merged_parallel_stack_tree',
    feature: 'Merged parallel stack',
    alt: 'The merged call-stack tree for parallel execution.',
    caption: 'The merged call-stack tree for parallel execution.',
    originalFormat: 'webp',
    variants: {
      dark: {
        width: 960, height: 840, widths: [480, 960],
        crop: [960, 840, 2400, 1170],
      },
      light: {
        width: 960, height: 840, widths: [480, 960],
        crop: [960, 840, 2400, 1170],
      },
    },
  },
  'collective-queue': {
    source: 'mpi_collective_queue_inspector',
    feature: 'MPI collectives',
    alt: 'Collective calls and their rank participation in MPI Diagnostics.',
    caption: 'Collective calls and their rank participation in MPI Diagnostics.',
    originalFormat: 'webp',
    variants: {
      dark: {
        width: 2350, height: 600, widths: [480, 960, 1600],
        crop: [2350, 600, 455, 1418],
      },
      light: {
        width: 2350, height: 600, widths: [480, 960, 1600],
        crop: [2350, 600, 455, 1418],
      },
    },
  },
  'message-queue': {
    source: 'mpi_message_queue_inspector',
    feature: 'MPI message queues',
    alt: 'Pending point-to-point operations in MPI Diagnostics.',
    caption: 'Pending point-to-point operations in MPI Diagnostics.',
    originalFormat: 'webp',
    variants: {
      dark: {
        width: 2350, height: 600, widths: [480, 960, 1600],
        crop: [2350, 600, 455, 1418],
      },
      light: {
        width: 2350, height: 600, widths: [480, 960, 1600],
        crop: [2350, 600, 455, 1418],
      },
    },
  },
  'slurm-preferences': {
    source: 'preferences_slurm_autodetect',
    feature: 'Slurm preferences',
    alt: 'Slurm auto-detection and cluster settings.',
    caption: 'Slurm auto-detection and cluster settings.',
    originalFormat: 'webp',
    variants: {
      dark: {
        width: 2230, height: 1450, widths: [480, 960, 1600],
        crop: [2230, 1450, 570, 310],
      },
      light: {
        width: 2230, height: 1450, widths: [480, 960, 1600],
        crop: [2230, 1450, 570, 310],
      },
    },
  },
  'workspace-search': {
    source: 'search_everywhere',
    feature: 'Workspace search',
    alt: 'Search Everywhere shows workspace results and a source preview.',
    caption: 'Search Everywhere shows workspace results and a source preview.',
    originalFormat: 'webp',
    variants: {
      dark: {
        width: 2240, height: 1360, widths: [480, 960, 1600],
      },
      light: {
        width: 2240, height: 1360, widths: [480, 960, 1600],
      },
    },
  },
};

/** Returns the original WebP capture, or a resized WebP preview at the given width. */
export function screenshotPath(id, theme, width) {
  const format = screenshots[id].originalFormat ?? 'webp';
  const file = width ? `${id}-${theme}-${width}.webp` :
    `${id}-${theme}.${format}`;
  return `/images/gridlock/${file}`;
}

/** Product context for selected release-specific C++ reference routes. */
export const cppScreenshots = {
  'gridlock/core/DeadlockAnalyzer': 'mpi-deadlock',
  'gridlock/GdbRankCoordinator': 'mpi-ranks',
  'gridlock/ui/ArrayPlotDialog': 'array-plotter',
  'gridlock/ui/DisassemblyView': 'binary-analysis',
  'gridlock/ui/EditorTabManager': 'source-editor',
  'gridlock/ui/ExecutionControlDock': 'execution-control',
  'gridlock/ui/MainWindow': 'workspace',
};
