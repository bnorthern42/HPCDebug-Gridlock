import * as React from 'react';
import * as Icons from 'lucide-react';

import {DocsNavContent} from './DocsSidebar.jsx';
import styles from './DocsSidebar.module.css';

export default function DocsMobileNav(props) {
  const [open, setOpen] = React.useState(false);

  return (
    <div>
      <div className={styles.mobileBar}>
        <button
          type="button"
          className={styles.mobileTrigger}
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
        >
          {open ?
            <Icons.X size={16} aria-hidden="true" /> :
            <Icons.Menu size={16} aria-hidden="true" />}
          <span>Documentation menu</span>
        </button>
      </div>
      {open && (
        <div className={styles.mobileDrawer}>
          <DocsNavContent {...props} onNavigate={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}
