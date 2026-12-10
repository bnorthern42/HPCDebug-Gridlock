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
    alt: 'GridLock array plotter showing a purple-to-yellow two-dimensional heatmap.',
    caption: 'A two-dimensional numerical buffer in the Array Plotter.',
    variants: {
      dark: {
        width: 2032, height: 1352, widths: [480, 960, 2032],
      },
      light: {
        width: 2032, height: 1352, widths: [480, 960, 2032],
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
};

/** Returns the original PNG, or a lossless WebP preview at the given width. */
export function screenshotPath(id, theme, width) {
  const file = width ? `${id}-${theme}-${width}.webp` : `${id}-${theme}.png`;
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
