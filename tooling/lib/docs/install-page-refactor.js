/**
 * Enhances the exported Starlight Installation-and-Building guide with a
 * Quick Picker and direct link to /download/ while preserving the authoritative
 * upstream v0.18.0 CMake/Bazel/Meson/Nix sections and screenshots verbatim.
 */

const QUICK_PICKER = [
  '## Quick Picker',
  '',
  '| Goal | Recommended Path | Notes |',
  '| :--- | :--- | :--- |',
  '| **Just want to run GridLock?** | Prebuilt AppImage or `.deb` (`x86_64` and `aarch64`) | [Download `v0.18.0` packages & SHA-256 checksums](/download/) (including fixed ARM64 AppImage metadata) |',
  '| **Canonical source build, CI & dev runner?** | **Bazel** (Bzlmod) | Primary build & incremental test runner (`bazel build //... && QT_QPA_PLATFORM=offscreen bazel test //...`) with 49 headless test targets |',
  '| **CMake / IDE or interactive TUI build?** | **CMake + Ninja** (first-class) or `./scripts/install.sh --interactive` | Supports `Workstation Full`, `HPC Cluster`, and `Light (Headless / Minimal)` install profiles |',
  '| **Meson packaging or NixOS?** | **Meson + Ninja** (supported) or **Nix Flake** | Expand the collapsible sections below for Meson, Nix (`0.18.x`), Spack, and optional Caliper |',
].join('\n');

/**
 * Prepends the Quick Picker to the rewritten Installation-and-Building body
 * and links the website Downloads page alongside GitHub Releases.
 */
export function refactorInstallationPage(body) {
  const text = String(body || '').trim();
  const withDownloadsLink = text.replace(
      /from \[GitHub Releases\]\(https:\/\/github\.com\/bnorthern42\/GridLock\/releases\):/,
      'from the [HPCDebug Downloads page](/download/) or [GitHub Releases](https://github.com/bnorthern42/GridLock/releases/tag/v0.18.0) (with paired `.sha256` checksums and embedded ARM64 AppImage metadata):',
  );

  const firstRule = withDownloadsLink.indexOf('\n---\n');
  if (firstRule >= 0) {
    const intro = withDownloadsLink.slice(0, firstRule).trim();
    const rest = withDownloadsLink.slice(firstRule + 5).trim();
    return `${intro}\n\n${QUICK_PICKER}\n\n---\n\n${rest}`;
  }

  return `${QUICK_PICKER}\n\n${withDownloadsLink}`;
}
