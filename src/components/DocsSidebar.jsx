import * as React from 'react';
import * as Icons from 'lucide-react';

import VersionSelector from './VersionSelector.jsx';
import styles from './DocsSidebar.module.css';

function initialOpenGroups(groups, current) {
  const open = new Set();
  for (const group of groups) {
    if (group.documents.some((doc) => doc.route === current)) {
      open.add(group.title);
    }
  }
  if (!open.size && groups.length > 0) {
    open.add(groups[0].title);
  }
  return open;
}

export function DocsNavContent({
  groups,
  current,
  versionId,
  versionLabel,
  versions,
  onNavigate,
}) {
  const [openGroups, setOpenGroups] = React.useState(
      () => initialOpenGroups(groups, current));

  function toggleGroup(title) {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(title)) {
        next.delete(title);
      } else {
        next.add(title);
      }
      return next;
    });
  }

  const indexHref = `/docs/${encodeURIComponent(versionId)}/`;
  const apiHref = `/docs/${encodeURIComponent(versionId)}/api/`;

  return (
    <div className={styles.container}>
      <VersionSelector
        currentVersion={versionId}
        versions={versions}
        currentRoute={current}
      />
      <nav className={styles.nav} aria-label={`${versionLabel} documentation`}>
        <a
          className={styles.indexLink}
          href={indexHref}
          aria-current={!current ? 'page' : undefined}
          onClick={onNavigate}
        >
          <Icons.BookOpen size={15} aria-hidden="true" />
          <span>{versionLabel} index</span>
        </a>
        <a
          className={styles.indexLink}
          href={apiHref}
          onClick={onNavigate}
        >
          <Icons.Code2 size={15} aria-hidden="true" />
          <span>C++ API Reference</span>
        </a>
        {groups.map(({title, documents}) => {
          const isOpen = openGroups.has(title);
          return (
            <div key={title} className={styles.group}>
              <button
                type="button"
                className={styles.groupToggle}
                aria-expanded={isOpen}
                onClick={() => toggleGroup(title)}
              >
                <span>{title}</span>
                {isOpen ?
                  <Icons.ChevronDown size={14} aria-hidden="true" /> :
                  <Icons.ChevronRight size={14} aria-hidden="true" />}
              </button>
              {isOpen && (
                <ul className={styles.list}>
                  {documents.map((doc) => (
                    <li key={doc.route}>
                      <a
                        className={styles.link}
                        href={doc.href}
                        aria-current={doc.route === current ? 'page' : undefined}
                        onClick={onNavigate}
                      >
                        {doc.title}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </nav>
    </div>
  );
}

export default function DocsSidebar(props) {
  return <DocsNavContent {...props} />;
}
