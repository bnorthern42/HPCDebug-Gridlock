// Verified against GridLock v0.14.2 (85430b7bdf852b4254cb39ecbae4efcd1a8bb275).
// Groups describe areas of the application, while each entry names its wiring.
export const workspace = {
  name: 'Application & workspace',
  components: ['gridlock/ui/MainWindow', 'gridlock/core/managers/SessionManager'],
  description: 'MainWindow assembles the workspace, connects docks to the active debugger, and saves or restores session state through SessionManager.',
};

export const architecture = [
  {
    name: 'Build & edit',
    nodes: [
      {
        name: 'Native editor',
        components: ['gridlock/ui/EditorTabManager',
          'gridlock/core/editor/BufferEngine', 'gridlock/core/editor/PieceTable'],
        description: 'EditorTabManager opens split views over a shared BufferEngine. The engine uses PieceTable for text storage and shares edit history across views.',
      },
      {
        name: 'Language tooling',
        components: ['gridlock/services/editor/TreeSitterService',
          'gridlock/core/ClangdLspClient'],
        description: 'TreeSitterService parses editor buffers for syntax and structure. ClangdLspClient independently supplies C and C++ language-server features.',
      },
      {
        name: 'Projects & builds',
        components: ['gridlock/ui/ProjectExplorerWidget',
          'gridlock/core/BuildProfileManager'],
        description: 'ProjectExplorerWidget exposes the workspace tree. MainWindow uses BuildProfileManager to detect build systems and construct build or clean commands.',
      },
    ],
  },
  {
    name: 'Control execution',
    tone: 'cyan',
    nodes: [
      {
        name: 'GDB/MI3 & LLDB-DAP',
        components: ['IBackendCoordinator', 'gridlock/GdbRankCoordinator',
          'DapCoordinator'],
        description: 'MainWindow selects a coordinator behind IBackendCoordinator. GdbRankCoordinator speaks GDB/MI3, while DapCoordinator exchanges DAP messages with lldb-dap.',
      },
      {
        name: 'MPI ranks & diagnostics',
        components: ['gridlock/GdbRankCoordinator',
          'gridlock/core/DeadlockAnalyzer', 'gridlock/ui/MpiDiagnosticsWidget'],
        description: 'GdbRankCoordinator tracks rank execution. DeadlockAnalyzer consumes debugger state and reports findings to MpiDiagnosticsWidget.',
      },
      {
        name: 'OpenMP inspection',
        components: ['gridlock/core/hpc/OmpdInspector',
          'gridlock/ui/OpenMpInspectorWidget'],
        description: 'OmpdInspector models runtime inspection data. OpenMpInspectorWidget presents OpenMP threads, regions, and synchronization details.',
      },
      {
        name: 'Event points & actions',
        components: ['gridlock/ui/ExecutionControlDock',
          'gridlock/core/execution/EventPointRegistry',
          'gridlock/core/execution/ActionPipeline'],
        description: 'ExecutionControlDock presents event points managed by EventPointRegistry. ActionPipeline represents the actions dispatched on a matching hit.',
      },
    ],
  },
  {
    name: 'Inspect & extend',
    tone: 'violet',
    nodes: [
      {
        name: 'Binary analysis',
        components: ['gridlock/ui/DisassemblyView',
          'gridlock/core/ElfBinaryInspector'],
        description: 'DisassemblyView presents instructions. ElfBinaryInspector reads ELF metadata and helps associate instructions with symbols and source locations.',
      },
      {
        name: 'Memory & arrays',
        components: ['gridlock/ui/MemView', 'gridlock/ui/ArrayPlotDialog'],
        description: 'MemView presents debugger memory as addresses and bytes. ArrayPlotDialog interprets numeric buffers for one- or two-dimensional visualization.',
      },
      {
        name: 'Plugin host',
        components: ['gridlock/core/plugins/PluginManager',
          'gridlock/core/plugins/PluginHostBridge'],
        description: 'PluginManager handles the plugin lifecycle. PluginHostBridge exposes GridLock services through the native plugin ABI, which the optional Lua host can use.',
      },
    ],
  },
];
