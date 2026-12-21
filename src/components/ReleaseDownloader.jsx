import * as React from 'react';
import * as Icons from 'lucide-react';
import {AnimatePresence, motion, MotionConfig} from 'motion/react';

import {copyText} from '../lib/copy-text.js';
import {classifyReleaseAssets} from '../lib/release-assets.js';
import styles from './ReleaseDownloader.module.css';

function InstallCommand({command}) {
  const [feedback, setFeedback] = React.useState('');
  const timer = React.useRef(null);
  React.useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copyCommand() {
    window.clearTimeout(timer.current);
    try {
      await copyText(command);
      setFeedback('Copied');
    } catch {
      setFeedback('Copy failed');
    }
    timer.current = window.setTimeout(() => setFeedback(''), 2200);
  }

  return (
    <div className={styles.installPanel}>
      <div className={styles.installHeader}>
        <span>Install command</span>
        <button
          className={styles.copyCommand}
          type="button"
          aria-label="Copy install command"
          data-copied={feedback === 'Copied'}
          onClick={copyCommand}
        >
          {feedback === 'Copied' ?
            <Icons.Check size={15} aria-hidden /> :
            <Icons.Copy size={15} aria-hidden />}
          <span aria-live="polite">{feedback || 'Copy'}</span>
        </button>
      </div>
      <pre className={styles.installCmd}><code>{command}</code></pre>
    </div>
  );
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '—';
  }
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  if (bytes >= 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${bytes} B`;
}

function formatDate(iso) {
  if (!iso) {
    return 'Date unavailable';
  }
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}

function PackageIcon({pkg}) {
  if (pkg.variant === 'Tutorials') {
    return <Icons.BookOpen size={22} strokeWidth={1.75} aria-hidden="true" />;
  }
  switch (pkg.formatId) {
    case 'appimage':
      return <Icons.Box size={22} strokeWidth={1.75} aria-hidden="true" />;
    case 'deb':
    case 'rpm':
      return (
        <Icons.SquareTerminal size={22} strokeWidth={1.75} aria-hidden="true" />
      );
    case 'flatpak':
      return <Icons.Layers size={22} strokeWidth={1.75} aria-hidden="true" />;
    case 'tar':
    case 'zip':
      return (
        <Icons.FileArchive size={22} strokeWidth={1.75} aria-hidden="true" />
      );
    default:
      return <Icons.Package size={22} strokeWidth={1.75} aria-hidden="true" />;
  }
}

function summarizePlatforms(packages) {
  const osSet = new Set();
  const archSet = new Set();
  for (const pkg of packages) {
    if (pkg.os) {
      osSet.add(pkg.os);
    }
    if (pkg.arch) {
      archSet.add(pkg.arch);
    }
  }
  const parts = [];
  if (osSet.size) {
    parts.push([...osSet].join(' / '));
  }
  if (archSet.size) {
    parts.push([...archSet].join(', '));
  }
  return parts;
}

function groupPackagesByArch(packages) {
  const byArch = new Map();
  for (const pkg of packages) {
    const key = pkg.arch || 'Other';
    if (!byArch.has(key)) {
      byArch.set(key, {
        key,
        label: key === 'ARM64' ? 'ARM64 (aarch64)' :
          key === 'x86-64' ? 'x86-64 (amd64)' : key,
        priority: pkg.archPriority ?? 99,
        packages: [],
      });
    }
    byArch.get(key).packages.push(pkg);
  }
  return Array.from(byArch.values()).sort((a, b) => a.priority - b.priority);
}

export default function ReleaseDownloader({
  releases = [],
  latestStableTag = null,
  availableDocVersions = [],
  installHref = '/docs/user/installation-and-building/',
}) {
  const [selectedTag, setSelectedTag] = React.useState(
      latestStableTag || releases[0]?.tagName || '');
  const [selectedArch, setSelectedArch] = React.useState('all');
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    setHydrated(true);
  }, []);

  if (!releases.length) {
    return (
      <div className={styles.empty}>
        <p>
          No GitHub Releases are currently cached. Run{' '}
          <code>pnpm releases:sync</code> to fetch release metadata.
        </p>
      </div>
    );
  }

  const selected = releases.find((r) => r.tagName === selectedTag) ?? releases[0];
  const hasDocs = availableDocVersions.includes(selected.tagName);
  const classified = classifyReleaseAssets(selected.assets);
  const displayPackages = classified.packages.length > 0 ?
    classified.packages :
    classified.unclassified;
  const archGroups = groupPackagesByArch(displayPackages);
  const activeArch = archGroups.some((g) => g.key === selectedArch) ?
    selectedArch : 'all';
  const visibleGroups = activeArch === 'all' ?
    archGroups :
    archGroups.filter((g) => g.key === activeArch);
  const platformSummary = summarizePlatforms(displayPackages);
  const statusLabel = selected.prerelease ? 'Prerelease' : 'Stable';

  return (
    <MotionConfig reducedMotion="user">
      <div className={styles.panel}>
        <div className={styles.panelHeader}>
          <div className={styles.headerMain}>
            <div className={styles.titleRow}>
              <h2 className={styles.releaseTitle}>{selected.name}</h2>
              <span
                className={`${styles.statusBadge} ${
                  selected.prerelease ? styles.statusPrerelease : styles.statusStable
                }`}
              >
                {selected.tagName} · {statusLabel}
              </span>
            </div>
            <p className={styles.metaRow}>
              {platformSummary.map((part) => (
                <React.Fragment key={part}>
                  <span>{part}</span>
                  <span aria-hidden="true">·</span>
                </React.Fragment>
              ))}
              <span>Released {formatDate(selected.publishedAt)}</span>
            </p>
          </div>

          <div className={styles.headerControls}>
            <div className={styles.selectorWrap}>
              <label className={styles.srOnly} htmlFor="release-select">
                Select release
              </label>
              <select
                id="release-select"
                className={styles.select}
                value={selected.tagName}
                data-hydrated={hydrated ? 'true' : undefined}
                onChange={(event) => {
                  setSelectedTag(event.target.value);
                  setSelectedArch('all');
                }}
                aria-label="Select release"
              >
                {releases.map((release) => {
                  const tags = [];
                  if (release.tagName === latestStableTag) {
                    tags.push('Latest stable');
                  }
                  if (release.prerelease) {
                    tags.push('Prerelease');
                  }
                  const suffix = tags.length ? ` (${tags.join(', ')})` : '';
                  return (
                    <option key={release.tagName} value={release.tagName}>
                      {release.tagName}{suffix}
                    </option>
                  );
                })}
              </select>
            </div>

            {hasDocs && (
              <a
                className="button compact"
                href={`/docs/${encodeURIComponent(selected.tagName)}/`}
              >
                <Icons.BookOpen size={14} aria-hidden="true" />
                Release docs
              </a>
            )}
            <a className="button compact" href={selected.htmlUrl}>
              GitHub Release
              <Icons.ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={selected.tagName}
            initial={{opacity: 0, y: 6}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -4}}
            transition={{duration: 0.18, ease: [0.22, 1, 0.36, 1]}}
          >
            {displayPackages.length > 0 ? (
              <div className={styles.packagesBody}>
                {archGroups.length > 1 && (
                  <div
                    className={styles.archBar}
                    role="group"
                    aria-label="Filter downloads by CPU architecture"
                  >
                    <span className={styles.archBarLabel}>
                      <Icons.Cpu size={14} aria-hidden="true" />
                      Architecture
                    </span>
                    <div className={styles.archButtons}>
                      <button
                        type="button"
                        className={styles.archBtn}
                        aria-pressed={activeArch === 'all'}
                        data-active={activeArch === 'all' ? 'true' : undefined}
                        onClick={() => setSelectedArch('all')}
                      >
                        All ({displayPackages.length})
                      </button>
                      {archGroups.map((group) => (
                        <button
                          key={group.key}
                          type="button"
                          className={styles.archBtn}
                          aria-pressed={activeArch === group.key}
                          data-active={activeArch === group.key ? 'true' : undefined}
                          onClick={() => setSelectedArch(group.key)}
                        >
                          {group.label} ({group.packages.length})
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {visibleGroups.map((group) => (
                  <section
                    key={group.key}
                    className={styles.archSection}
                    aria-label={archGroups.length > 1 ?
                      `Linux ${group.label} packages` : undefined}
                  >
                    {archGroups.length > 1 && (
                      <div className={styles.archSectionHeader}>
                        <h3 className={styles.archSectionTitle}>
                          Linux · {group.label}
                        </h3>
                        <span className={styles.archSectionCount}>
                          {group.packages.length} package{group.packages.length === 1 ? '' : 's'}
                        </span>
                      </div>
                    )}
                    <div className={styles.packageGrid}>
                      {group.packages.map((pkg) => {
                        const specs = [
                          pkg.os,
                          pkg.arch,
                          formatBytes(pkg.asset.size),
                        ].filter(Boolean);

                        return (
                          <article key={pkg.asset.name} className={styles.packageCard}>
                            <div className={styles.cardTop}>
                              <span className={styles.packageIcon}>
                                <PackageIcon pkg={pkg} />
                              </span>
                              <div className={styles.cardBadges}>
                                {pkg.arch && (
                                  <span className={styles.archTag}>
                                    {pkg.arch}
                                  </span>
                                )}
                                {pkg.variant && (
                                  <span className={styles.variantTag}>
                                    {pkg.variant}
                                  </span>
                                )}
                              </div>
                            </div>

                            <h3 className={styles.packageTitle}>{pkg.title}</h3>
                            <p className={styles.packageDesc}>{pkg.description}</p>

                            <p className={styles.packageSpecs}>
                              {specs.join(' · ')}
                            </p>

                            <div className={styles.cardActions}>
                              <a
                                className={`button primary ${styles.downloadBtn}`}
                                href={pkg.asset.browserDownloadUrl}
                              >
                                <Icons.Download size={15} aria-hidden="true" />
                                {pkg.ctaLabel}
                              </a>

                              {pkg.verifications.length > 0 && (
                                <div className={styles.verificationList}>
                                  {pkg.verifications.map((ver) => (
                                    <a
                                      key={ver.asset.name}
                                      className={styles.verificationLink}
                                      href={ver.asset.browserDownloadUrl}
                                      title={ver.asset.name}
                                    >
                                      <Icons.ShieldCheck size={13} aria-hidden="true" />
                                      {ver.label}
                                    </a>
                                  ))}
                                </div>
                              )}
                            </div>

                            {pkg.installCommand && (
                              <InstallCommand command={pkg.installCommand} />
                            )}

                            <span className={styles.rawFilename}>
                              {pkg.asset.name}
                            </span>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            ) : (
              <div className={styles.emptyAssets}>
                <p>
                  No prebuilt binary packages were attached to{' '}
                  <code>{selected.tagName}</code>. Use the source archives below
                  to build GridLock from source.
                </p>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {(selected.tarballUrl || selected.zipballUrl) && (
          <div className={styles.sourceBar}>
            <div className={styles.sourceTitle}>
              <Icons.Code2 size={17} aria-hidden="true" />
              <strong>Build from source</strong>
              <span className={styles.sourceSub}>
                CMake (first-class), Meson, Bazel &amp; Nix source archives
              </span>
            </div>
            <div className={styles.sourceLinks}>
              {selected.tarballUrl && (
                <a className={styles.sourceLink} href={selected.tarballUrl}>
                  tar.gz
                </a>
              )}
              {selected.zipballUrl && (
                <a className={styles.sourceLink} href={selected.zipballUrl}>
                  ZIP
                </a>
              )}
              <a className={styles.sourceLinkAccent} href={installHref}>
                Build guide
                <Icons.ArrowRight size={13} aria-hidden="true" />
              </a>
            </div>
          </div>
        )}

        {classified.allAssets.length > 0 && (
          <details className={styles.rawDisclosure}>
            <summary className={styles.rawSummary}>
              <span>All release assets ({classified.allAssets.length})</span>
              <span className={styles.rawSummaryHint}>
                Original filenames and verification files
              </span>
            </summary>
            <ul className={styles.rawList}>
              {classified.allAssets.map((asset) => (
                <li key={asset.name} className={styles.rawRow}>
                  <code className={styles.rawRowName}>{asset.name}</code>
                  <div className={styles.rawRowMeta}>
                    <span>{formatBytes(asset.size)}</span>
                    <a
                      className={styles.rawDownloadLink}
                      href={asset.browserDownloadUrl}
                    >
                      Download
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </MotionConfig>
  );
}
