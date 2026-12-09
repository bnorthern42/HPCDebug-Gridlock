import * as React from 'react';
import * as Icons from 'lucide-react';
import {AnimatePresence, motion, MotionConfig} from 'motion/react';

import styles from './HeaderNav.module.css';

const DOCS_DROPDOWN_ITEMS = [
  {
    title: 'User Documentation',
    description: 'Installation, quickstart, MPI/OpenMP debugging, and profiling.',
    href: '/docs/user/',
  },
  {
    title: 'Developer Documentation',
    description: 'Architecture, plugin C99/C++23/Lua interfaces, and contributing.',
    href: '/docs/developer/',
  },
  {
    title: 'C++ Source Reference',
    description: 'MrDocs-generated namespaces, classes, functions, and source links.',
    href: '/docs/cpp/',
  },
  {
    title: 'Quickstart & Workflows',
    description: 'Launch local MPI jobs, attach to processes, and step ranks.',
    href: '/docs/user/quickstart-and-workflows/',
  },
  {
    title: 'MPI Diagnostics & Deadlocks',
    description: 'Inspect Server Rack, message queues, and rank divergence.',
    href: '/docs/user/mpi-diagnostics-and-hpc-analysis/',
  },
  {
    title: 'Changelog & Releases',
    description: 'Release history and upstream commit provenance.',
    href: '/changelog/',
  },
];

export default function HeaderNav({currentPath, repositoryUrl}) {
  const [dropdownOpen, setDropdownOpen] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const dropdownRef = React.useRef(null);

  const onDocs = currentPath.startsWith('/docs');
  const onDownload = currentPath.startsWith('/download');
  const onIssues = currentPath.startsWith('/issues');
  const onBlog = currentPath.startsWith('/blog');
  const onRoadmap = currentPath.startsWith('/roadmap');

  React.useEffect(() => {
    function handleOutsideClick(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setDropdownOpen(false);
        setMobileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <nav className={styles.nav} aria-label="Main navigation">
        <div
          className={styles.dropdownWrap}
          ref={dropdownRef}
          onMouseEnter={() => setDropdownOpen(true)}
          onMouseLeave={() => setDropdownOpen(false)}
        >
          <div className={styles.splitLink}>
            <a
              className={styles.navLink}
              href="/docs/"
              aria-current={onDocs ? 'page' : undefined}
            >
              Docs
            </a>
            <button
              type="button"
              className={styles.chevronButton}
              aria-label="Toggle documentation menu"
              aria-expanded={dropdownOpen}
              onClick={() => setDropdownOpen((open) => !open)}
            >
              <Icons.ChevronDown
                size={13}
                aria-hidden="true"
                className={dropdownOpen ? styles.chevronRotated : styles.chevron}
              />
            </button>
          </div>
          <AnimatePresence>
            {dropdownOpen && (
              <motion.div
                className={styles.dropdown}
                initial={{opacity: 0, y: -6, scale: 0.98}}
                animate={{opacity: 1, y: 0, scale: 1}}
                exit={{opacity: 0, y: -4, scale: 0.98}}
                transition={{duration: 0.16, ease: [0.22, 1, 0.36, 1]}}
              >
                <div className={styles.dropdownGrid}>
                  {DOCS_DROPDOWN_ITEMS.map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      className={styles.dropdownItem}
                      onClick={() => setDropdownOpen(false)}
                    >
                      <span className={styles.dropdownTitle}>{item.title}</span>
                      <span className={styles.dropdownDesc}>
                        {item.description}
                      </span>
                    </a>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <a
          className={styles.navLink}
          href="/download/"
          aria-current={onDownload ? 'page' : undefined}
        >
          Downloads
        </a>
        <a
          className={styles.navLink}
          href="/issues/"
          aria-current={onIssues ? 'page' : undefined}
        >
          Issues
        </a>
        <a
          className={styles.navLink}
          href="/blog/"
          aria-current={onBlog ? 'page' : undefined}
        >
          Blog
        </a>
        <a
          className={styles.navLink}
          href="/roadmap/"
          aria-current={onRoadmap ? 'page' : undefined}
        >
          Roadmap
        </a>
        <a className={styles.navLink} href={repositoryUrl}>
          GitHub
          <Icons.ArrowUpRight size={13} aria-hidden="true" />
        </a>
      </nav>

      <div className={styles.mobileControl}>
        <button
          type="button"
          className={styles.mobileTrigger}
          aria-label="Toggle site menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((open) => !open)}
        >
          {mobileOpen ?
            <Icons.X size={16} aria-hidden="true" /> :
            <Icons.Menu size={16} aria-hidden="true" />}
        </button>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              className={styles.mobileMenu}
              initial={{opacity: 0, y: -8}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -6}}
              transition={{duration: 0.18, ease: [0.22, 1, 0.36, 1]}}
            >
              <nav
                className={styles.mobileNav}
                aria-label="Mobile site navigation"
              >
                <a
                  href="/docs/"
                  aria-current={onDocs ? 'page' : undefined}
                  onClick={() => setMobileOpen(false)}
                >
                  Docs
                </a>
                <a
                  href="/docs/user/"
                  onClick={() => setMobileOpen(false)}
                >
                  User Guide
                </a>
                <a
                  href="/docs/developer/"
                  onClick={() => setMobileOpen(false)}
                >
                  Developer Guide
                </a>
                <a
                  href="/docs/cpp/"
                  onClick={() => setMobileOpen(false)}
                >
                  C++ Source Reference
                </a>
                <a
                  href="/download/"
                  aria-current={onDownload ? 'page' : undefined}
                  onClick={() => setMobileOpen(false)}
                >
                  Downloads
                </a>
                <a
                  href="/issues/"
                  aria-current={onIssues ? 'page' : undefined}
                  onClick={() => setMobileOpen(false)}
                >
                  Issues
                </a>
                <a
                  href="/blog/"
                  aria-current={onBlog ? 'page' : undefined}
                  onClick={() => setMobileOpen(false)}
                >
                  Blog
                </a>
                <a
                  href="/roadmap/"
                  aria-current={onRoadmap ? 'page' : undefined}
                  onClick={() => setMobileOpen(false)}
                >
                  Roadmap
                </a>
                <a
                  href={repositoryUrl}
                  onClick={() => setMobileOpen(false)}
                >
                  GitHub
                  <Icons.ArrowUpRight size={13} aria-hidden="true" />
                </a>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
