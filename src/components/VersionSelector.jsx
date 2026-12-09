import * as React from 'react';
import * as Icons from 'lucide-react';

import styles from './VersionSelector.module.css';

export default function VersionSelector({
  currentVersion,
  versions,
  currentRoute = null,
}) {
  const id = React.useId();
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    setHydrated(true);
  }, []);

  function handleChange(event) {
    const selected = versions.find((v) => v.id === event.target.value);
    if (selected && selected.href) {
      window.location.assign(selected.href);
    }
  }

  return (
    <div className={styles.wrapper}>
      <label className={styles.label} htmlFor={id}>
        <Icons.GitBranch size={14} aria-hidden="true" />
        <span>Documentation version</span>
      </label>
      <div className={styles.selectWrap}>
        <select
          id={id}
          className={styles.select}
          value={currentVersion}
          data-hydrated={hydrated ? 'true' : undefined}
          onChange={handleChange}
          aria-label="Documentation version"
        >
          {versions.map((version) => {
            let suffix = '';
            if (!version.available) {
              suffix = ' (no docs)';
            } else if (currentRoute && !version.hasDocument) {
              suffix = ' (index only)';
            }
            return (
              <option key={version.id} value={version.id}>
                {version.label}{suffix}
              </option>
            );
          })}
        </select>
        <Icons.ChevronDown className={styles.chevron} size={14} aria-hidden="true" />
      </div>
    </div>
  );
}
