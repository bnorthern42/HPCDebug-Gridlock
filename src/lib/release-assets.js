/**
 * Intelligent classification and checksum association for GitHub release
 * assets. Derives package metadata purely from asset filenames without
 * hardcoding versions or release lists.
 */

const VERIFICATION_SUFFIXES = [
  {suffix: '.sha256sum', kind: 'sha256', label: 'SHA-256 checksum'},
  {suffix: '.sha256', kind: 'sha256', label: 'SHA-256 checksum'},
  {suffix: '.sha512sum', kind: 'sha512', label: 'SHA-512 checksum'},
  {suffix: '.sha512', kind: 'sha512', label: 'SHA-512 checksum'},
  {suffix: '.minisig', kind: 'sig', label: 'Minisign signature'},
  {suffix: '.sig', kind: 'sig', label: 'Signature'},
  {suffix: '.asc', kind: 'asc', label: 'PGP signature'},
  {suffix: '.md5', kind: 'md5', label: 'MD5 checksum'},
];

const PACKAGE_FORMATS = [
  {
    id: 'appimage',
    match: /\.appimage$/i,
    label: 'AppImage',
    description: 'Portable Linux application.',
    tutorialDescription: 'Portable application with tutorials.',
    ctaLabel: 'Download AppImage',
    defaultOs: 'Linux',
    priority: 10,
    installCommand: (name) => `chmod +x ${name} && ./${name}`,
  },
  {
    id: 'deb',
    match: /\.deb$/i,
    label: 'Debian / Ubuntu',
    description: 'Native Debian package.',
    tutorialDescription: 'Debian package with tutorials.',
    ctaLabel: 'Download .deb',
    defaultOs: 'Linux',
    priority: 20,
    installCommand: (name) => `sudo apt install ./${name}`,
  },
  {
    id: 'rpm',
    match: /\.rpm$/i,
    label: 'Fedora / RHEL (RPM)',
    description: 'Native RPM package.',
    tutorialDescription: 'RPM package with tutorials.',
    ctaLabel: 'Download .rpm',
    defaultOs: 'Linux',
    priority: 30,
    installCommand: (name) => `sudo dnf install ./${name}`,
  },
  {
    id: 'flatpak',
    match: /\.flatpak$/i,
    label: 'Flatpak Bundle',
    description: 'Sandboxed Linux desktop bundle.',
    tutorialDescription: 'Flatpak bundle with tutorials.',
    ctaLabel: 'Download Flatpak',
    defaultOs: 'Linux',
    priority: 40,
    installCommand: (name) => `flatpak install --user ./${name}`,
  },
  {
    id: 'tar',
    match: /\.(tar\.gz|tgz|tar\.xz|txz|tar\.zst|tar\.bz2)$/i,
    label: 'Tar Archive',
    description: 'Compressed Linux archive.',
    tutorialDescription: 'Compressed archive with tutorials.',
    ctaLabel: 'Download archive',
    defaultOs: 'Linux',
    priority: 50,
    installCommand: (name) => `tar -xf ${name}`,
  },
  {
    id: 'zip',
    match: /\.zip$/i,
    label: 'ZIP Archive',
    description: 'Compressed portable archive.',
    tutorialDescription: 'ZIP archive with tutorials.',
    ctaLabel: 'Download ZIP',
    defaultOs: null,
    priority: 60,
    installCommand: (name) => `unzip ${name}`,
  },
];

const ARCH_PATTERNS = [
  {regex: /(?:^|[-_.])(x86_64|x86-64|amd64|x64)(?:$|[-_.])/i, label: 'x86-64', priority: 10},
  {regex: /(?:^|[-_.])(aarch64|arm64)(?:$|[-_.])/i, label: 'ARM64', priority: 20},
  {regex: /(?:^|[-_.])(riscv64)(?:$|[-_.])/i, label: 'RISC-V 64', priority: 30},
  {regex: /(?:^|[-_.])(ppc64le)(?:$|[-_.])/i, label: 'PowerPC 64 LE', priority: 40},
  {regex: /(?:^|[-_.])(s390x)(?:$|[-_.])/i, label: 's390x', priority: 50},
  {regex: /(?:^|[-_.])(i686|i386)(?:$|[-_.])/i, label: 'x86 (32-bit)', priority: 60},
  {regex: /(?:^|[-_.])(noarch|universal)(?:$|[-_.])/i, label: 'Universal', priority: 70},
];

const OS_PATTERNS = [
  {regex: /(?:^|[-_.])(linux|ubuntu|debian|fedora|rhel|arch)(?:$|[-_.])/i, label: 'Linux'},
  {regex: /(?:^|[-_.])(macos|darwin|osx)(?:$|[-_.])/i, label: 'macOS'},
  {regex: /(?:^|[-_.])(windows|win64|win32)(?:$|[-_.])/i, label: 'Windows'},
];

const VARIANT_PATTERNS = [
  {regex: /(?:^|[-_.])tutorials?(?:$|[-_.])/i, label: 'Tutorials', priority: 10},
  {regex: /(?:^|[-_.])(debug|symbols|dbgsym)(?:$|[-_.])/i, label: 'Debug Symbols', priority: 20},
  {regex: /(?:^|[-_.])portable(?:$|[-_.])/i, label: 'Portable', priority: 15},
];

const STANDALONE_CHECKSUM_REGEX = /^(sha256sums|sha512sums|checksums)(\.txt)?$/i;

/** Detects whether a filename is a checksum or signature verification file. */
export function parseVerificationFile(filename) {
  const lower = filename.toLowerCase();
  for (const entry of VERIFICATION_SUFFIXES) {
    if (lower.endsWith(entry.suffix)) {
      return {
        isVerification: true,
        kind: entry.kind,
        label: entry.label,
        targetName: filename.slice(0, -entry.suffix.length),
      };
    }
  }
  if (STANDALONE_CHECKSUM_REGEX.test(filename)) {
    return {
      isVerification: true,
      kind: 'checksums',
      label: 'Checksums',
      targetName: null,
    };
  }
  return null;
}

/** Extracts normalized CPU architecture from a filename, if identifiable. */
export function detectArchitecture(filename) {
  for (const entry of ARCH_PATTERNS) {
    if (entry.regex.test(filename)) {
      return {label: entry.label, priority: entry.priority};
    }
  }
  return {label: null, priority: 99};
}

/** Extracts operating system from filename or package format default. */
export function detectOs(filename, defaultOs) {
  for (const entry of OS_PATTERNS) {
    if (entry.regex.test(filename)) {
      return entry.label;
    }
  }
  return defaultOs || null;
}

/** Extracts package variant (e.g. Tutorials) from filename, if present. */
export function detectVariant(filename) {
  for (const entry of VARIANT_PATTERNS) {
    if (entry.regex.test(filename)) {
      return {label: entry.label, priority: entry.priority};
    }
  }
  return {label: null, priority: 0};
}

/** Extracts a semantic version string from a filename, if present. */
export function detectVersion(filename) {
  const match = filename.match(/(?:^|[-_v])(\d+\.\d+(?:\.\d+)?(?:-[0-9a-z.]+)?)(?=$|[-_.])/i);
  if (!match) {
    return null;
  }
  // Avoid mistaking trailing architecture tokens like -x86_64 as prerelease tags.
  return match[1].replace(/-(x86|amd64|arm64|aarch64|riscv64|tutorials?)$/i, '');
}

/** Classifies a single downloadable release asset filename. */
export function classifyDownloadableAsset(asset) {
  const name = asset.name;
  const format = PACKAGE_FORMATS.find((entry) => entry.match.test(name)) || null;
  const arch = detectArchitecture(name);
  const os = detectOs(name, format?.defaultOs ?? null);
  const variant = detectVariant(name);
  const version = detectVersion(name);

  if (!format) {
    return {
      asset,
      classified: false,
      formatId: 'unknown',
      title: name,
      description: 'Release asset',
      ctaLabel: 'Download',
      os,
      arch: arch.label,
      archPriority: arch.priority,
      variant: variant.label,
      variantPriority: variant.priority,
      formatPriority: 999,
      version,
      installCommand: null,
      verifications: [],
    };
  }

  const title = variant.label ?
    `${format.label} + ${variant.label}` :
    format.label;
  const description = variant.label === 'Tutorials' ?
    format.tutorialDescription :
    format.description;

  return {
    asset,
    classified: true,
    formatId: format.id,
    title,
    description,
    ctaLabel: format.ctaLabel,
    os,
    arch: arch.label,
    archPriority: arch.priority,
    variant: variant.label,
    variantPriority: variant.priority,
    formatPriority: format.priority,
    version,
    installCommand: format.installCommand ? format.installCommand(name) : null,
    verifications: [],
  };
}

/**
 * Classifies all assets in a GitHub Release, associates checksum/signature
 * files with their corresponding binaries, and sorts packages logically.
 */
export function classifyReleaseAssets(assets = []) {
  const packagesByKey = new Map();
  const verificationEntries = [];
  const unclassified = [];

  for (const asset of assets) {
    const verification = parseVerificationFile(asset.name);
    if (verification) {
      verificationEntries.push({asset, verification});
      continue;
    }

    const classified = classifyDownloadableAsset(asset);
    packagesByKey.set(asset.name.toLowerCase(), classified);
    if (!classified.classified) {
      unclassified.push(classified);
    }
  }

  const unmatchedVerifications = [];
  for (const {asset, verification} of verificationEntries) {
    const targetKey = verification.targetName?.toLowerCase();
    const match = targetKey ? packagesByKey.get(targetKey) : null;
    if (match) {
      match.verifications.push({
        kind: verification.kind,
        label: verification.label,
        asset,
      });
    } else {
      unmatchedVerifications.push({
        kind: verification.kind,
        label: verification.label,
        asset,
      });
    }
  }

  const packages = Array.from(packagesByKey.values())
      .filter((item) => item.classified)
      .sort((a, b) => {
        const osA = a.os || 'zzz';
        const osB = b.os || 'zzz';
        if (osA !== osB) {
          return osA.localeCompare(osB);
        }
        if (a.formatPriority !== b.formatPriority) {
          return a.formatPriority - b.formatPriority;
        }
        if (a.variantPriority !== b.variantPriority) {
          return a.variantPriority - b.variantPriority;
        }
        if (a.archPriority !== b.archPriority) {
          return a.archPriority - b.archPriority;
        }
        return a.asset.name.localeCompare(b.asset.name);
      });

  return {
    packages,
    unclassified,
    unmatchedVerifications,
    allAssets: assets,
  };
}
