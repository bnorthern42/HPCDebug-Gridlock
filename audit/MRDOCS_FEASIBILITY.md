# Preliminary MrDocs feasibility

Static inspection of `75a4569e8fe387a7ff7e5007ae706e9c8600f0fe` identifies a plausible compilation database path and several coverage risks. MrDocs compatibility and extraction completeness remain untested.

## Source architecture and build inputs

| Evidence | Implication |
| --- | --- |
| `meson.build`, `meson_options.txt`, `CMakeLists.txt`, `BUILD.bazel`, `MODULE.bazel`, `flake.nix` | Meson/Ninja is the documented primary build. CMake and Bazel provide alternate definitions, and Nix provides packaging. CMake requires 3.25, enables C++23 and compilation database export, and disables C++ compiler extensions. Meson uses `cpp_std=c++23` and conditionally adds compiler-supported warnings. |
| `src/` and `include/gridlock/` | Application entry point and Qt application class, plus core, automation, services and UI. The installed plugin SDK exposes modular C headers under `include/gridlock/`. Meson adds `src` and `include` to search paths, so many first-party C++ headers live beside their implementation. |
| `plugins/`, `examples/`, `tutorial/`, `tests/` | Separate first-party support targets and examples. Coverage needs an ownership map including optional targets and C++ tests or training code, with navigation separating them from the production reference. Keep companion C, Lua and Fortran material distinguishable from the C++ goal. |
| `meson.build`, `CMakeLists.txt`, `meson_options.txt` | Qt6 Core, Widgets, Gui, Network and Concurrent are required. Qt Svg, Sql and Test and dependencies such as qtermwidget6, Capstone, elfutils libdw, Tree-sitter and Lua/LuaJIT vary by configuration. toml++ is a dependency and the build supports Qt Advanced Stylesheets integration. |
| `src/core/VersionConfig.hpp.in`, Qt build declarations | Meson and CMake configure `VersionConfig.hpp` in the build directory. Meson calls `qt6.compile_moc` and compiles resources; CMake enables AUTOMOC and AUTORCC. Configured headers and real include paths must be available when parsing. Exclude generated MOC and RCC symbols from published reference coverage. |
| `src/core/hpc/pmpi/gridlock_pmpi.c`, tutorial build rules | The optional PMPI sidecar uses an MPI C dependency with Open MPI/MPICH fallbacks. MPI tutorials also use optional compiler wrappers. Custom build commands may require separate extraction inputs if absent from the compile database. |
| `src/core/hpc/openmp/OmpdInspector.cpp`, `tutorial/stencil_omp.f90` | The inspector dynamically loads `libompd.so` and has a debugger-symbol fallback. The MPI Fortran tutorial explicitly uses `-fopenmp`. Establish which compilation entries require OpenMP flags rather than applying them globally. |
| `NativeMemoryReader.cpp`, `PluginVerifier.cpp`, `PluginManager.cpp`, `MappedFileLoader.cpp`, `plugin_core_api.h` | Linux memory calls, Unix/macOS branches, Windows visibility and loader branches appear in the code. A single host configuration covers only active preprocessor branches. Platform guards alone establish no support guarantee. |
| `external/`, `subprojects/`, `.gitmodules` | Bundled toml++ source, a Qt Advanced Stylesheets gitlink, cached archives and Capstone/toml++ wraps appear. Preserve dependencies as parse inputs while excluding their symbols, generated outputs and vendored headers from the output. |
| `sonar-project.properties`, `.gitignore`, CMake configuration | Sonar settings reference `builddir/compile_commands.json` and Git ignores compilation databases. Use compilation commands produced in an isolated build for the pinned revision. No committed compilation database or MrDocs/Doxygen generator configuration was identified. |

Relevant feature definitions include `HAVE_QTERMWIDGET6`, `GRIDLOCK_HAS_TREESITTER` and `GRIDLOCK_HAS_LUA`. Retain configuration-specific definitions from actual commands. Compiler-specific flags and GNU/POSIX APIs warrant an explicit Clang parse check. Verify frontend and standard library support for C++23 constructs such as `std::expected`, plus Qt macro expansion for `Q_OBJECT`, signals, slots and properties.

## Comment coverage and extraction scope

A heuristic Git search for Doxygen-style markers reported 440 matching paths under `src/`, `include/` and `plugins/`. That count includes non-C++ paths and can include incidental markers. It does not measure symbol-level coverage. `include/gridlock/plugin_api.h`, `src/core/lsp/ClangdLspClient.hpp` and `src/core/hpc/openmp/OmpdInspector.hpp` provide concrete examples. Material under `docs/` describes plugin authoring but does not replace API extraction. Report symbols with declarations and thin or missing comments, including private helpers where the approved scope requires them.

Start from a manifest of first-party translation units and headers grouped by target and ownership. Measure SDK, production internals, first-party plug-ins, and supporting C++ targets against that manifest. Track non-built headers, inactive platform branches, private symbols, anonymous namespaces, optional features and unsupported language cases explicitly. Dedupe declarations seen through several targets and preserve separate configuration coverage when symbols differ.

## Proposed isolated extraction

1. Export immutable committed inputs into a directory inside this website repository using Git object reads. Verify path containment and gitlink identities before obtaining approved dependency inputs separately. Keep source snapshots, generated headers, caches, compiler outputs and logs inside the site workspace.
2. Pin the compiler, MrDocs and dependency inputs per build profile. Configure a separate local build directory and obtain the database plus generated-header prerequisites there. Prefer Meson/Ninja for the current and older Meson-only tags, with CMake as a cross-check where present. Capture toolchain, source SHA and configuration with results.
3. Run a narrow extraction on one Qt-free C++ unit, one Qt/MOC-heavy unit and the plugin SDK. Add MPI and optional feature profiles only once parse diagnostics are understood. Match header coverage to the manifest and keep diagnostics and exclusions reproducible.
4. Publish approved generated output at the matching version's API route and regenerate from the inputs when fixes are required. Keep API output separate from editorial content.

The proof of concept must establish whether MrDocs accepts the actual command lines and C++23 standard library, whether generated inputs can be produced without a full application build, whether wrappers and custom targets expose usable compilation commands, and whether internal and private symbols and alternate configurations can be indexed without duplicated or third-party entries. Older tags may require different toolchains, headers and build options. No build, compiler, package installer or generator was run.
