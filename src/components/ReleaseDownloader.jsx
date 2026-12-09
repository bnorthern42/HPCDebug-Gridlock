import * as React from 'react';
import * as Icons from 'lucide-react';

import styles from './ReleaseDownloader.module.css';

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
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}

export default function ReleaseDownloader({
  releases = [],
  latestStableTag = null,
  availableDocVersions = [],
}) {
  const [selectedTag, setSelectedTag] = React.useState(
      latestStableTag || releases[0]?.tagName || '');
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    setHydrated(true);
  }, []);

  if (!releases.length) {
    return (
      <div className={styles.empty}>
        <p>No GitHub Releases are currently cached. Run <code>pnpm releases:sync</code> to fetch release metadata.</p>
      </div>
    );
  }

  const selected = releases.find((r) => r.tagName === selectedTag) ?? releases[0];
  const hasDocs = availableDocVersions.includes(selected.tagName);

  return (
    <div className={styles.container}>
      <div className={styles.controls}>
        <label className={styles.label} htmlFor="release-select">
          Select release
        </label>
        <select
          id="release-select"
          className={styles.select}
          value={selected.tagName}
          data-hydrated={hydrated ? 'true' : undefined}
          onChange={(event) => setSelectedTag(event.target.value)}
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

      <div className={styles.card}>
        <div className={styles.header}>
          <div>
            <h2 className={styles.title}>{selected.name}</h2>
            <p className={styles.meta}>
              Tag <code>{selected.tagName}</code> · Published {formatDate(selected.publishedAt)} ·{' '}
              {selected.prerelease ? 'Prerelease' : 'Stable release'}
            </p>
          </div>
          <div className={styles.headerLinks}>
            {hasDocs && (
              <a
                className="button compact"
                href={`/docs/${encodeURIComponent(selected.tagName)}/`}
              >
                <Icons.BookOpen size={15} aria-hidden="true" /> Release docs
              </a>
            )}
            <a className="button compact" href={selected.htmlUrl}>
              GitHub Release <Icons.ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </div>
        </div>

        <h3 className={styles.subheading}>Release assets</h3>
        {selected.assets.length > 0 ? (
          <ul className={styles.assetList}>
            {selected.assets.map((asset) => (
              <li key={asset.name} className={styles.assetRow}>
                <div className={styles.assetInfo}>
                  <code className={styles.assetName}>{asset.name}</code>
                  <span className={styles.assetMeta}>
                    {formatBytes(asset.size)}
                  </span>
                </div>
                <a
                  className="button compact primary"
                  href={asset.browserDownloadUrl}
                >
                  <Icons.Download size={15} aria-hidden="true" /> Download
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.noAssets}>
            No binary assets were attached to this GitHub Release.
          </p>
        )}

        {(selected.tarballUrl || selected.zipballUrl) && (
          <div className={styles.sourceSection}>
            <h3 className={styles.subheading}>Source archives</h3>
            <div className={styles.sourceLinks}>
              {selected.tarballUrl && (
                <a className="button compact" href={selected.tarballUrl}>
                  <Icons.FileArchive size={15} aria-hidden="true" /> Source (tar.gz)
                </a>
              )}
              {selected.zipballUrl && (
                <a className="button compact" href={selected.zipballUrl}>
                  <Icons.FileArchive size={15} aria-hidden="true" /> Source (zip)
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
