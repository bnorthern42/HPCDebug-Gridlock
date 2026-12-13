import * as React from 'react';
import * as Icons from 'lucide-react';

import styles from './ThemeToggle.module.css';

const STORAGE_KEY = 'hpcdebug-theme';
const STARLIGHT_STORAGE_KEY = 'starlight-theme';

export default function ThemeToggle() {
  const [light, setLight] = React.useState(false);
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    const sync = () => {
      setLight(document.documentElement.dataset.theme === 'light');
    };
    sync();
    setHydrated(true);
    document.addEventListener('astro:after-swap', sync);
    return () => document.removeEventListener('astro:after-swap', sync);
  }, []);

  function toggle() {
    const next = !light;
    const theme = next ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    setLight(next);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
      localStorage.setItem(STARLIGHT_STORAGE_KEY, theme);
    } catch {
      // The selected theme still applies for this page.
    }
  }

  const label = light ? 'Switch to dark theme' : 'Switch to light theme';
  return <button className={styles.button} type="button" aria-label={label}
      data-hydrated={hydrated ? 'true' : undefined}
      title={label} onClick={toggle}>
    {light ? <Icons.Moon size={18} aria-hidden="true" /> :
      <Icons.Sun size={18} aria-hidden="true" />}
  </button>;
}
