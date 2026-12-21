/**
 * Enhances the exported Starlight Installation-and-Building guide with a
 * release-aware Quick Picker and direct link to /download/ while preserving the
 * authoritative upstream CMake/Bazel/Meson/Nix sections and screenshots verbatim.
 */

function buildQuickPicker(releaseTag) {
  const tag = String(releaseTag || '').trim();
  const downloadLabel = tag ? `Download \`${tag}\` packages & SHA-256 checksums` : 'Download latest packages & SHA-256 checksums';
  const nixLabel = tag ? `Nix (\`${tag}\`)` : 'Nix';
  return [
    '## Quick Picker',
    '',
    '| Goal | Recommended Path | Notes |',
    '| :--- | :--- | :--- |',
    `| **Just want to run GridLock?** | Prebuilt AppImage or \`.deb\` (\`x86_64\` and \`aarch64\`) | [${downloadLabel}](/download/) (including fixed ARM64 AppImage metadata) |`,
    '| **Canonical source build, CI & dev runner?** | **Bazel** (Bzlmod) | Primary build & incremental test runner (`bazel build //... && QT_QPA_PLATFORM=offscreen bazel test //...`) |',
    '| **CMake / IDE or interactive TUI build?** | **CMake** (first-class) or `./scripts/install.sh --interactive` | Supports `Workstation Full`, `HPC Cluster`, and `Light (Headless / Minimal)` install profiles |',
    `| **Meson packaging or NixOS?** | **Meson** (supported) or **Nix Flake** | Expand the collapsible sections below for Meson, ${nixLabel}, Spack, and optional Caliper |`,
  ].join('\n');
}

/**
 * Links the website Downloads page alongside GitHub Releases and omits the
 * duplicate Quick Picker when upstream Installation-and-Building.md already
 * provides its own single picker/navigation bar.
 */
export function refactorInstallationPage(body, releaseTag = '') {
  const text = String(body || '').trim();
  const tag = String(releaseTag || '').trim();
  const releasesUrl = tag ?
    `https://github.com/bnorthern42/GridLock/releases/tag/${encodeURIComponent(tag)}` :
    'https://github.com/bnorthern42/GridLock/releases/latest';
  const withDownloadsLink = text.replace(
      /from \[GitHub Releases\]\(https:\/\/github\.com\/bnorthern42\/GridLock\/releases\)([:.])/,
      `from the [HPCDebug Downloads page](/download/) or [GitHub Releases](${releasesUrl}) (with paired \`.sha256\` checksums and embedded ARM64 AppImage metadata)$1`,
  );

  if (/^\[Install from source\]\(#install-from-source\)/m.test(withDownloadsLink)) {
    return withDownloadsLink;
  }

  const quickPicker = buildQuickPicker(tag);
  const firstRule = withDownloadsLink.indexOf('\n---\n');
  if (firstRule >= 0) {
    const intro = withDownloadsLink.slice(0, firstRule).trim();
    const rest = withDownloadsLink.slice(firstRule + 5).trim();
    return `${intro}\n\n${quickPicker}\n\n---\n\n${rest}`;
  }

  return `${quickPicker}\n\n${withDownloadsLink}`;
}
