import * as React from 'react';
import * as Icons from 'lucide-react';
import {AnimatePresence, motion, MotionConfig} from 'motion/react';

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
  section = 'user',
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

  const basePrefix = versionId === 'latest' ?
    '/docs' :
    `/docs/${encodeURIComponent(versionId)}`;
  const sectionHref = `${basePrefix}/${section}/`;
  const cppHref = `${basePrefix}/cpp/`;
  const sectionLabel = section === 'developer' ?
    'Developer Guide' :
    'User Guide';

  return (
    <MotionConfig reducedMotion="user">
      <div className={styles.container}>
        <VersionSelector
          currentVersion={versionId}
          versions={versions}
          currentRoute={current}
        />
        <nav
          className={styles.nav}
          aria-label={`${sectionLabel} (${versionLabel})`}
        >
          <a
            className={styles.indexLink}
            href={sectionHref}
            aria-current={!current ? 'page' : undefined}
            onClick={onNavigate}
          >
            {section === 'developer' ?
              <Icons.Wrench size={15} aria-hidden="true" /> :
              <Icons.BookOpen size={15} aria-hidden="true" />}
            <span>{sectionLabel} overview</span>
          </a>
          {section === 'developer' && (
            <>
              <a
                className={styles.indexLink}
                href={cppHref}
                onClick={onNavigate}
              >
                <Icons.Code2 size={15} aria-hidden="true" />
                <span>src · C++ Reference</span>
              </a>
              {versionId === 'latest' && (
                <>
                  <a
                    className={styles.indexLink}
                    href={`${cppHref}testing/`}
                    onClick={onNavigate}
                  >
                    <Icons.FlaskConical size={15} aria-hidden="true" />
                    <span>testing · Test Harness</span>
                  </a>
                  <a
                    className={styles.indexLink}
                    href={`${cppHref}plugin/`}
                    onClick={onNavigate}
                  >
                    <Icons.Plug size={15} aria-hidden="true" />
                    <span>plugin · Public Headers</span>
                  </a>
                </>
              )}
            </>
          )}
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
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.ul
                      className={styles.list}
                      initial={{opacity: 0, height: 0}}
                      animate={{opacity: 1, height: 'auto'}}
                      exit={{opacity: 0, height: 0}}
                      transition={{duration: 0.16, ease: [0.22, 1, 0.36, 1]}}
                      style={{overflow: 'hidden'}}
                    >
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
                    </motion.ul>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </nav>
      </div>
    </MotionConfig>
  );
}

export default function DocsSidebar(props) {
  return <DocsNavContent {...props} />;
}
