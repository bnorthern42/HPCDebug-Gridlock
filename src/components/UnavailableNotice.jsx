import * as React from 'react';
import * as Icons from 'lucide-react';

import styles from './UnavailableNotice.module.css';

export default function UnavailableNotice({versionLabel}) {
  const [missingRoute, setMissingRoute] = React.useState(null);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const unavailable = params.get('unavailable');
    if (unavailable) {
      setMissingRoute(unavailable);
    }
  }, []);

  if (!missingRoute) {
    return null;
  }

  return (
    <div className={styles.notice} role="status">
      <Icons.AlertCircle className={styles.icon} size={18} aria-hidden="true" />
      <p className={styles.text}>
        The page <code>{missingRoute}</code> does not exist in{' '}
        <strong>{versionLabel}</strong>. Showing the {versionLabel}{' '}
        documentation index instead.
      </p>
      <button
        type="button"
        className={styles.dismiss}
        aria-label="Dismiss notice"
        onClick={() => setMissingRoute(null)}
      >
        <Icons.X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
