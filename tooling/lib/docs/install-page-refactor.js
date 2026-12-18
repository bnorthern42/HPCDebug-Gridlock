/**
 * Refactors the exported Starlight Installation-and-Building guide so first-time
 * users see a quick picker, prebuilt downloads, Meson quick build, and verify
 * steps upfront, while preserving all distro dependencies, CMake/Bazel builds,
 * optional integrations, CLI flags, and troubleshooting inside collapsible
 * <details> sections.
 */

function extractAssetByAlt(markdown, altPrefix) {
  const escaped = altPrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(
      `<span class="doc-theme-variant" data-doc-theme="dark">` +
      `<img[^>]*alt="${escaped}[^"]*"[^>]*/></span>` +
      `<span class="doc-theme-variant" data-doc-theme="light">` +
      `<img[^>]*alt="${escaped}[^"]*"[^>]*/></span>`,
      'i',
  );
  const match = markdown.match(pattern);
  if (match) {
    return match[0];
  }
  const singlePattern = new RegExp(
      `!\\[${escaped}[^\\]]*\\]\\([^)]+\\)`,
      'i',
  );
  const singleMatch = markdown.match(singlePattern);
  return singleMatch ? singleMatch[0] : '';
}

/**
 * Transforms the rewritten Installation-and-Building Markdown body into a
 * scannable quick-start layout with collapsible reference sections.
 */
export function refactorInstallationPage(body) {
  const arm64Shot = extractAssetByAlt(
      body, 'GridLock running natively on Orange Pi 4 Pro');
  const tuiShot = extractAssetByAlt(
      body, 'GridLock interactive TUI source installer');
  const doctorShot = extractAssetByAlt(
      body, 'GridLock Environment Doctor output');

  const sections = [
    `GridLock runs on **\`x86_64\`** and native **\`aarch64\` (ARM64)** Linux systems under both native Wayland compositors (Niri, Sway, Hyprland, KDE Plasma, GNOME) and X11/XWayland servers.`,

    `## Quick Picker

| Goal | Recommended Path | Notes |
| :--- | :--- | :--- |
| **Just want to run GridLock?** | Prebuilt AppImage or \`.deb\` (\`x86_64\` and \`aarch64\`) | Fastest setup on Ubuntu, Debian, Fedora, Arch, and HPC workstations |
| **Building from source?** | Meson + Ninja (default) | Canonical build system with \`./scripts/install.sh\` or manual commands |
| **Other builds / optional tools?** | CMake, Bazel, Nix, or optional LLNL Caliper | Expand the collapsible sections below for full commands |`,

    `## 1. Prebuilt Releases (Recommended)

Download the latest \`v0.17.5\` artifacts from [GitHub Releases](https://github.com/bnorthern42/GridLock/releases) (or the [Downloads page](/download/)):

* **\`GridLock-<ver>-x86_64.AppImage\` / \`GridLock-<ver>-aarch64.AppImage\` (Lite Edition):** Bundles \`gridlock\`, Qt6 Wayland/XCB/offscreen platform plugins, \`libqtadvancedcss\`, \`qtermwidget6\` color schemes and keyboard layouts, and SQLite3 docset drivers without tutorial binaries.
* **\`GridLock-<ver>-Tutorials-x86_64.AppImage\` / \`GridLock-<ver>-Tutorials-aarch64.AppImage\` (Tutorials Edition):** Includes everything in Lite plus pre-compiled native debug binaries under \`usr/share/gridlock/tutorial/\` (including \`x86_64_asm_demo\` on \`x86_64\` and \`armv8_asm_demo\` on \`aarch64\`).
* **\`gridlock_<ver>_amd64.deb\` / \`gridlock_<ver>_arm64.deb\` (Ubuntu 24.04+ / Debian):** Installable via \`sudo apt install ./gridlock_<ver>_<arch>.deb\` (bundles \`libgridlock_pmpi.so\` and \`libgridlock_lua.so\`).

\`\`\`bash
chmod +x GridLock-0.17.5-Tutorials-x86_64.AppImage
./GridLock-0.17.5-Tutorials-x86_64.AppImage
\`\`\`

On containers or minimal hosts without \`libfuse2\`, extract and run on the fly:

\`\`\`bash
./GridLock-0.17.5-x86_64.AppImage --appimage-extract-and-run
# or export APPIMAGE_EXTRACT_AND_RUN=1
\`\`\``,

    `## 2. Quick Build from Source (Meson)

Clone with submodules, build the bundled \`Qt-Advanced-Stylesheets\` library once, then configure and compile \`builddir\` as your normal user (do not run \`meson setup\` or \`ninja -C builddir\` with \`sudo\`):

\`\`\`bash
git clone --recurse-submodules https://github.com/bnorthern42/GridLock.git
cd GridLock

cmake -S external/Qt-Advanced-Stylesheets \\
      -B external/Qt-Advanced-Stylesheets/build \\
      -GNinja -DQT_VERSION_MAJOR=6 -DCMAKE_BUILD_TYPE=Release
ninja -C external/Qt-Advanced-Stylesheets/build

meson setup builddir
ninja -C builddir
./builddir/gridlock
\`\`\`

This builds \`builddir/gridlock\` (configured with \`build_rpath\` pointing to \`external/Qt-Advanced-Stylesheets/build/lib\`) and \`builddir/mpi_mm\`. For an interactive TUI wizard that checks dependencies and installs into \`~/.local\`, run \`./scripts/install.sh --interactive\`.`,

    `## 3. Verify Your Install

Confirm the binary launches cleanly and run the headless Meson test suite:

\`\`\`bash
# Print version cleanly (works headlessly)
QT_QPA_PLATFORM=offscreen ./builddir/gridlock --version

# Check host toolchain, Qt6 modules, MPI, GDB/LLDB, and ptrace_scope
./scripts/install.sh --doctor

# Run all offscreen Meson unit and UI tests
QT_QPA_PLATFORM=offscreen meson test -C builddir
\`\`\`

For AppImage smoke testing:

\`\`\`bash
QT_QPA_PLATFORM=offscreen ./GridLock-0.17.5-x86_64.AppImage --appimage-extract-and-run --version
\`\`\``,

    `## Reference & Advanced Configuration

<details>
<summary>System Dependencies by Distro (Ubuntu/Debian, Fedora/RHEL, Arch Linux)</summary>

GridLock requires a C++23 compiler (\`GCC 13+\`, \`Clang 17+\`, or Intel oneAPI \`icpx 2024+\`), \`Meson >= 1.3.0\`, \`Ninja\`, \`CMake\` (for \`Qt-Advanced-Stylesheets\`), \`Qt6\` (\`Core\`, \`Gui\`, \`Widgets\`, \`Network\`, \`Sql\`, \`Concurrent\`, \`Svg\`, \`OpenGLWidgets\`, \`Qml\`, \`Test\`), \`tomlplusplus\` (auto-fetched via \`external/tomlplusplus.wrap\` if absent), and an MPI implementation (\`OpenMPI\` or \`MPICH\`). \`qtermwidget6\` is optional (\`-Dqtermwidget=auto\`).

### Ubuntu 24.04+ / Debian Bookworm & Trixie (\`x86_64\` & \`aarch64\` \`apt\`)

\`\`\`bash
sudo apt update
sudo apt install -y \\
  build-essential g++ gfortran clang clangd cmake meson ninja-build pkg-config git \\
  qt6-base-dev qt6-base-dev-tools qt6-declarative-dev qt6-svg-dev qt6-tools-dev qt6-tools-dev-tools \\
  qt6-wayland qt6-wayland-dev libgl1-mesa-dev \\
  libqt6sql6-sqlite libqtermwidget6-dev libsqlite3-dev libluajit-5.1-dev \\
  openmpi-bin libopenmpi-dev gdb gdb-multiarch lldb llvm binutils elfutils \\
  libcapstone-dev libdw-dev libelf-dev libhwloc-dev \\
  libxcb-cursor0 libxcb-cursor-dev dpkg-dev fakeroot patchelf libfuse2 zsync xvfb man-db
\`\`\`

### Fedora 40+ / Ultramarine / RHEL (\`dnf\`)

\`\`\`bash
sudo dnf install -y \\
  gcc-c++ clang clang-tools-extra cmake meson ninja-build pkgconf-pkg-config git \\
  qt6-qtbase-devel qt6-qtdeclarative-devel qt6-qtsvg-devel qt6-qttools-devel qt6-qtwayland-devel \\
  qtermwidget-qt6-devel tomlplusplus-devel sqlite-devel luajit-devel elfutils-devel \\
  openmpi openmpi-devel gdb lldb binutils elfutils man-db zeal patchelf xcb-util-cursor
\`\`\`

### Arch Linux (\`pacman\`)

\`\`\`bash
sudo pacman -S --needed \\
  base-devel gcc clang meson ninja cmake pkgconf git \\
  qt6-base qt6-declarative qt6-svg qt6-tools qt6-wayland \\
  qtermwidget tomlplusplus sqlite luajit \\
  openmpi gdb lldb binutils elfutils man-db zeal patchelf xcb-util-cursor
\`\`\`

</details>

<details>
<summary>Alternative Build System: CMake + CTest (Local / IDE Workflow)</summary>

**Meson (\`meson.build\`) remains the canonical build, packaging, and CI/release system.** The root \`CMakeLists.txt\` mirrors \`meson.build\` (all layered static libraries, \`libgridlock_pmpi.so\`, optional \`libgridlock_lua.so\`, \`gridlock\`, and all offscreen CTest suites) for IDE integration (CLion, VS Code CMake Tools, Qt Creator) and targeted test runs.

\`\`\`bash
# Configure and build with Ninja
cmake -B build-cmake -G Ninja -DCMAKE_BUILD_TYPE=RelWithDebInfo
cmake --build build-cmake

# Run all offscreen CTest suites in parallel
QT_QPA_PLATFORM=offscreen ctest --test-dir build-cmake --output-on-failure -j"$(nproc)"

# Run a single targeted test suite (e.g. headless Qt-free editor core)
ctest --test-dir build-cmake -R test_editor_core --output-on-failure
\`\`\`

Optional CMake cache toggles mirror \`meson_options.txt\`: \`-DGRIDLOCK_BUILD_TESTS=ON|OFF\`, \`-DGRIDLOCK_ENABLE_LUA=AUTO|ON|OFF\`, \`-DGRIDLOCK_ENABLE_QTERMWIDGET=AUTO|ON|OFF\`, \`-DGRIDLOCK_ENABLE_CAPSTONE=AUTO|ON|OFF\`, \`-DGRIDLOCK_ENABLE_ELFUTILS=AUTO|ON|OFF\`, \`-DGRIDLOCK_ENABLE_TREESITTER=AUTO|ON|OFF\`, and \`-DGRIDLOCK_PLUGIN_PLAYGROUND=ON|OFF\`.

</details>

<details>
<summary>Alternative Build System: Bazel (Bzlmod Target Graph)</summary>

**Meson (\`meson.build\`) remains the canonical build and release system.** Root \`MODULE.bazel\`, \`BUILD.bazel\`, and \`.bazelrc\` provide a complete Bzlmod target graph for building \`gridlock\`, shared plugins, libraries, and tests.

\`\`\`bash
# Build the main gridlock executable (supply system Qt6/ACSS include & lib flags if not in default compiler search paths)
bazel build //:gridlock \\
  --copt=-I/usr/include/qt6 \\
  --copt=-I/usr/include/qt6/QtCore \\
  --copt=-I/usr/include/qt6/QtGui \\
  --copt=-I/usr/include/qt6/QtWidgets \\
  --copt=-I/usr/include/qt6/QtNetwork \\
  --copt=-I/usr/include/qt6/QtConcurrent \\
  --copt=-I/usr/include/qt6/QtSvg \\
  --copt=-I/usr/include/qt6/QtSql \\
  --copt=-Iexternal/Qt-Advanced-Stylesheets/src \\
  --linkopt=-Lexternal/Qt-Advanced-Stylesheets/build/lib

# Build all libraries, plugins, executables, and test targets
bazel build //...

# Run all configured Bazel test targets (or a single suite such as //:test_editor_core)
bazel test //...
bazel test //:test_editor_core
\`\`\`

</details>

<details>
<summary>Optional Integrations (LLNL Caliper, MPI/OpenMP, clangd &amp; Meson Options)</summary>

* **LLNL Caliper (Optional External Runtime Integration):** \`libcaliper\` is **not bundled** and **not required at build time**. Only target binaries you choose to instrument need \`libcaliper\`, and \`cali-query\` is invoked at runtime when opening \`.cali\` reports or running presets from **Execution Center -> PROFILING -> Caliper Profiler**. See the [LLNL Caliper Integration Guide](/docs/user/caliper-integration/).
* **Host Debuggers, MPI/OpenMP &amp; \`clangd\`:** GridLock invokes host tools on \`PATH\` at runtime when available: \`gdb\` (or \`gdb-multiarch\`, \`lldb-dap\`, \`cuda-gdb\`, \`rocgdb\`), \`mpirun\` / \`mpiexec\`, \`mpicxx\` / \`mpicc\` / \`mpifort\` / \`g++\`, \`objdump\` (\`binutils\`), \`clangd\` / \`fortls\`, and \`man\`.

### Meson Build Options (\`meson_options.txt\`)

| Option | Type / Default | Purpose |
| :--- | :--- | :--- |
| \`-Dqtermwidget\` | \`feature\` (\`auto\`) | External \`qtermwidget6\` embedded terminal (falls back to built-in Qt6 terminal when unavailable). |
| \`-Dsvg\` | \`feature\` (\`auto\`) | Optional \`Qt6::Svg\` vector export support. |
| \`-Dsql\` | \`feature\` (\`auto\`) | Optional \`Qt6::Sql\` support for offline Dash/Zeal docset indexing. |
| \`-Dcapstone\` | \`feature\` (\`auto\`) | Optional Capstone multi-architecture disassembly decoder (\`x86_64\`, \`aarch64\`). |
| \`-Dlibdw\` | \`feature\` (\`auto\`) | Optional \`elfutils\` \`libdw\` in-process DWARF 4/5 reader. |
| \`-Dtreesitter\` | \`feature\` (\`auto\`) | Incremental Tree-sitter AST parsing, syntax highlighting, symbol outline, and sticky scope headers. |
| \`-Dlua\` | \`feature\` (\`auto\`) | Optional Tier-2 LuaJIT / Lua 5.4 scripting host plugin (\`plugins/gridlock_lua/libgridlock_lua.so\`). |
| \`-Dplugin_playground\` | \`boolean\` (\`false\`) | Opt-in live **Plugin Playground** sidebar tab for zero-install Lua &amp; C99 prototyping. |

</details>

<details>
<summary>System-Wide Install, Tutorial Files &amp; Packaging Scripts</summary>

* **User-Owned Prefix (\`~/.local\`):** Use \`./scripts/install.sh --yes --preset workstation --prefix ~/.local\` to install cleanly without root permissions. Pass \`--prefix /usr/local\` only when you want a system-wide install (\`sudo\` is used only for the final install step, never inside \`builddir\`).
* **Local System Install &amp; Uninstall Scripts:** \`scripts/build_local.sh\` configures \`build/\`, compiles with Ninja, and runs \`sudo meson install -C build\` (installing \`gridlock\`, \`data/gridlock.desktop\`, and hicolor icons \`16x16\` through \`512x512\`). \`scripts/uninstall_local.sh\` runs \`sudo ninja -C build uninstall\`.
* **Tutorial Share Path &amp; Manual Tutorial Builds:** Pre-compiled tutorial binaries in the Tutorials AppImage live under \`usr/share/gridlock/tutorial/\`. From a source checkout, GridLock compiles any selected \`tutorial/*\` target on demand when you click **Run** or **Build** (\`Ctrl+B\`), or you can build all 15 bundled tutorials manually:

\`\`\`bash
# C++ MPI tutorials (11 targets)
for prog in inspection_demo deadlock_ring collective_mismatch ghost_cell_drift \\
            heap_imbalance tag_mismatch_stall simd_struct_watch catchpoint_exceptions \\
            register_demo memview_demo memview_diff_demo; do
  mpicxx -g -O0 "tutorial/\${prog}.cpp" -o "tutorial/\${prog}"
done

# C MPI tutorials (2 targets)
mpicc -g -O0 tutorial/deadlock_demo.c -o tutorial/deadlock_demo
mpicc -g -O0 tutorial/mpi_mm.c        -o tutorial/mpi_mm

# Fortran MPI + OpenMP tutorial (1 target)
mpifort -g -O0 -fopenmp tutorial/stencil_omp.f90 -o tutorial/stencil_omp

# x86-64 Assembly tutorial (1 target, x86_64 hosts)
gcc -g -no-pie tutorial/x86_64_asm_demo.s -o tutorial/x86_64_asm_demo
\`\`\`

* **Build Local AppImages &amp; Debian \`.deb\` Packages:**

\`\`\`bash
# Build both Lite and Tutorials AppImages into /tmp
OUTPUT_DIR=/tmp bash scripts/build_appimage.sh
bash scripts/build_appimage.sh --lite --output-dir /tmp
bash scripts/build_appimage.sh --with-tutorials --output-dir /tmp
bash scripts/build_appimage.sh --appdir-only

# Build Debian .deb package (.deb + .sha256)
meson setup builddir --prefix=/usr --buildtype=release -Dlua=auto -Dplugin_playground=false
ninja -C builddir
./scripts/build_deb.sh --build-dir builddir --out-dir dist
\`\`\`

See [Tutorials Walkthrough](/docs/user/tutorials-walkthrough/) for line-by-line instructions on reproducing and inspecting each bug.

</details>

<details>
<summary>Interactive TUI Installer, Spack Clusters &amp; Nix Flake</summary>

GridLock ships \`scripts/install.sh\` (with an interactive TUI wizard and \`--doctor\` check) and \`scripts/update.sh\`, plus a self-contained root \`flake.nix\` for \`x86_64-linux\` and \`aarch64-linux\`:

\`\`\`bash
# Interactive TUI wizard or non-interactive workstation/cluster installs
./scripts/install.sh --interactive
./scripts/install.sh --yes --preset workstation --prefix ~/.local
./scripts/install.sh --yes --build-system cmake --mode lite --without-playground --prefix ~/.local

# HPC cluster using Spack
./scripts/spack_env.sh --discover
./scripts/install.sh --yes --preset hpc --spack --prefix /opt/gridlock

# Upgrade or uninstall
./scripts/install.sh --upgrade
./scripts/install.sh --uninstall --prefix ~/.local
./scripts/update.sh --test
\`\`\`

${tuiShot}

${doctorShot}

### Nix Flake (NixOS &amp; Linux)

\`\`\`bash
# One-shot execution (Full or Lite)
nix run github:bnorthern42/GridLock
nix run github:bnorthern42/GridLock#lite

# Imperative profile install
nix profile install github:bnorthern42/GridLock
nix profile install github:bnorthern42/GridLock#lite

# Contributor development shell
git clone https://github.com/bnorthern42/GridLock.git && cd GridLock && nix develop
\`\`\`

</details>

<details>
<summary>Native ARM64 Builds, Verified Hardware Testbenches &amp; RISC-V Policy</summary>

On an \`aarch64\` Linux host with 6 GB RAM (such as Orange Pi 4 Pro or Raspberry Pi 5), pass \`-j 2\` or \`-j 3\` to stay comfortably within physical memory:

\`\`\`bash
meson compile -C builddir -j 2
./scripts/build_deb.sh --build-dir builddir --out-dir dist
BUILD_JOBS=2 ./scripts/build_appimage.sh --output-dir dist
QT_QPA_PLATFORM=offscreen ./dist/GridLock-*-aarch64.AppImage --appimage-extract-and-run --version
\`\`\`

* **\`x86_64\` Workstation Testbench (Brad Northern / \`@bnorthern42\`):** AMD Ryzen 9 5900XT CPU and AMD Radeon RX 7700 XT GPU.
* **\`aarch64\` Single-Board Computer (Brad Northern / \`@bnorthern42\`):** Orange Pi 4 Pro / [Orange Pi 4 LTS](http://www.orangepi.org/html/hardWare/computerAndMicrocontrollers/details/orange-pi-4-LTS.html) (6 GB RAM) running Debian Bookworm (\`aarch64\`) on Linux \`5.15.147-sun60iw2\`.
* **RISC-V (\`riscv64\`) Policy:** \`riscv64\` is not currently on the official release roadmap; open an issue specifying the package artifact type you need if you would like community support considered.

${arm64Shot}

</details>

<details>
<summary>CLI Flags &amp; Environment Variables Reference</summary>

### CLI Flags (\`src/main.cpp\`, \`src/core/utils/CliParser.cpp\`)

| Option | Description |
| :--- | :--- |
| \`-v\`, \`--version\` | Prints \`gridlock 0.17.5\` to \`stdout\` and exits \`0\`. |
| \`--config-dir <path>\` | Isolates \`config.toml\`, \`plugins/\`, and \`init.lua\` to \`<path>\` without touching \`~/.config/gridlock\`. |
| \`-h\`, \`--help\`, \`--help-all\` | Prints GridLock usage options (or GridLock + Qt6 flags). |
| \`[target] [-- <args...>]\` | Loads \`[target]\` (ELF binary, source file, or workspace directory) with scoped \`<args...>\`. |
| \`--ranks <N>\` / \`-np <N>\` | Sets the initial MPI rank count (\`1..256\`) at startup. |
| \`--attach <pid>\` | Attaches directly to local process \`<pid>\` at startup. |
| \`--remote <host:port>\` | Connects to a \`gdbserver\` or \`qemu-user -g\` remote stub at startup. |
| \`--core <file>\` | Loads a core dump \`<file>\` for post-mortem inspection. |
| \`--session <name>\` | Restores \`.gridlock/sessions/<name>.toml\` on startup. |
| \`--export-mi-trace <file>\` | Captures and exports a sanitized GDB/MI3 session transcript. |
| \`--verify-plugin <path>\` | Runs headless \`PluginVerifier::verifyBinary(<path>)\` and exits \`0\` or \`1\`. |
| \`--test-mode [file]\` | Runs \`GridLockAutomationRunner\`. |
| \`--verbose\`, \`--headless\`, \`--snapshot <file>\` | Enables debug logs, runs offscreen, or saves an offscreen PNG snapshot. |

### Environment Variables

| Variable | Effect |
| :--- | :--- |
| \`WAYLAND_DISPLAY\` / \`DISPLAY\` | Selects Wayland vs. X11/XCB, or falls back to \`offscreen\` in headless containers. |
| \`QT_QPA_PLATFORM\` | Overrides Qt platform plugin (\`wayland\`, \`xcb\`, \`wayland;xcb\`, \`offscreen\`). |
| \`GRIDLOCK_LIVE_WAYLAND\` | Keeps native Wayland active even when \`--headless\` or \`--snapshot\` is passed. |
| \`GRIDLOCK_CONFIG_DIR\` | Overrides the config directory (overridden by \`--config-dir\`). |
| \`GRIDLOCK_TEST_CONFIG_DIR\` | Redirects \`ConfigManager\` global config for isolated unit tests. |
| \`GRIDLOCK_MEMTRACK_SO\` | Path to the compiled heap-caller interposition shared library for \`MemoryProfilerWidget\`. |
| \`SHELL\` | Default login shell executed inside \`TerminalDockWidget\` (falls back to \`/bin/bash\`). |

</details>

## Troubleshooting & Common Build Errors

<details>
<summary>Missing Qt6 dev packages or older Meson on Debian Bookworm / Ubuntu</summary>

On **Debian Bookworm (\`aarch64\`)**, \`qt6-svg-dev\` may be provided as \`libqt6svg6-dev\`, and Meson \`>= 1.3.0\` can be installed in a Python virtualenv if the distro package is \`1.0.x\`. Verify all required Qt6 dev headers with \`./scripts/install.sh --doctor\`.

</details>

<details>
<summary>Root-owned builddir permission errors</summary>

Never run \`meson setup builddir\` or \`ninja -C builddir\` with \`sudo\`. If \`builddir\` became root-owned from an earlier \`sudo\` command, remove it cleanly and reconfigure as your regular user:

\`\`\`bash
sudo rm -rf builddir
meson setup builddir
ninja -C builddir
\`\`\`

</details>

<details>
<summary>Headless tests or containers without libfuse2 / display</summary>

Pass \`QT_QPA_PLATFORM=offscreen\` for headless builds/tests, and \`--appimage-extract-and-run\` (or \`APPIMAGE_EXTRACT_AND_RUN=1\`) when running AppImages on hosts without \`libfuse2\`:

\`\`\`bash
QT_QPA_PLATFORM=offscreen meson test -C builddir
QT_QPA_PLATFORM=offscreen ./GridLock-0.17.5-x86_64.AppImage --appimage-extract-and-run --version
\`\`\`

</details>

<details>
<summary>Missing qtermwidget6 (qterm6 fallback or source build)</summary>

\`qtermwidget6\` is optional (\`-Dqtermwidget=auto\`). When unavailable (for example on HPC clusters), GridLock falls back automatically to its built-in Qt6 terminal widget. On older Debian/Ubuntu systems where \`libqtermwidget6-dev\` is absent, you can build \`lxqt-build-tools\` (\`2.0.0\`) and \`qtermwidget\` (\`2.0.1\`) from source with \`-DCMAKE_INSTALL_PREFIX=/usr\`.

</details>

<details>
<summary>Wayland vs. X11 selection or Fedora OpenMPI PATH</summary>

When both \`WAYLAND_DISPLAY\` and \`DISPLAY\` are active and \`QT_QPA_PLATFORM\` is unset, \`AppRun\` exports \`QT_QPA_PLATFORM="wayland;xcb"\`. Set \`QT_QPA_PLATFORM=xcb\` to force X11/XWayland.

On Fedora, if \`mpicxx\` and \`mpirun\` are not on your default \`PATH\`, export the OpenMPI module path:

\`\`\`bash
export PATH="/usr/lib64/openmpi/bin:\${PATH}"
\`\`\`

</details>`,
  ];

  return sections.join('\n\n');
}
