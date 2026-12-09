import * as React from 'react';

import styles from './TableOfContents.module.css';

export default function TableOfContents({headings}) {
  const [activeId, setActiveId] = React.useState(headings[0]?.id ?? '');

  React.useEffect(() => {
    if (!headings.length) {
      return;
    }

    const elements = headings
        .map(({id}) => document.getElementById(id))
        .filter(Boolean);
    if (!elements.length) {
      return;
    }

    const visible = new Set();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          visible.add(entry.target.id);
        } else {
          visible.delete(entry.target.id);
        }
      }
      const firstVisible = headings.find(({id}) => visible.has(id));
      if (firstVisible) {
        setActiveId(firstVisible.id);
      }
    }, {
      rootMargin: '-12% 0px -70% 0px',
      threshold: [0, 1],
    });

    for (const element of elements) {
      observer.observe(element);
    }

    function onHashChange() {
      const hash = decodeURIComponent(window.location.hash.replace(/^#/, ''));
      if (hash && headings.some(({id}) => id === hash)) {
        setActiveId(hash);
      }
    }
    window.addEventListener('hashchange', onHashChange);

    return () => {
      observer.disconnect();
      window.removeEventListener('hashchange', onHashChange);
    };
  }, [headings]);

  if (!headings.length) {
    return null;
  }

  return (
    <nav className={styles.toc} aria-label="On this page">
      <p className={styles.heading}>On this page</p>
      <ul className={styles.list}>
        {headings.map(({id, title, level}) => {
          const isActive = id === activeId;
          return (
            <li key={id} className={styles.item} data-level={level}>
              <a
                href={`#${encodeURIComponent(id)}`}
                className={styles.link}
                aria-current={isActive ? 'location' : undefined}
                onClick={() => setActiveId(id)}
              >
                {title}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
