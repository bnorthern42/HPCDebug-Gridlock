import * as React from 'react';
import * as Icons from 'lucide-react';
import {AnimatePresence, motion, MotionConfig} from 'motion/react';

import styles from './HeaderNav.module.css';

const CLOSE_DELAY_MS = 200;

const DOCS_DROPDOWN_ITEMS = [
  {
    title: 'Installation & Building',
    description: 'Prebuilt v0.18.0 AppImage/.deb releases, CMake/Bazel/Meson builds, and Nix.',
    href: '/docs/user/installation-and-building/',
  },
  {
    title: 'Quickstart & Workflows',
    description: 'Launch local MPI jobs, attach to processes, and step ranks.',
    href: '/docs/user/quickstart-and-workflows/',
  },
  {
    title: 'Runtimes & Language References',
    description: 'GDB, MPI, OpenMP, Pthreads, assembly, C/C++, and Fortran manuals.',
    href: '/docs/reference/',
  },
  {
    title: 'User Documentation',
    description: 'UI manual, MPI/OpenMP debugging, memory inspection, and profiling.',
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
    title: 'Documentation Overview',
    description: 'Browse User Guide, Developer Guide, and C++ Source Reference.',
    href: '/docs/',
  },
];

export default function HeaderNav({currentPath, repositoryUrl}) {
  const [openMenuId, setOpenMenuId] = React.useState(null);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const navRef = React.useRef(null);
  const mobileRef = React.useRef(null);
  const docsTriggerRef = React.useRef(null);
  const docsMenuRef = React.useRef(null);
  const closeTimerRef = React.useRef(null);
  const pointerOpenedAtRef = React.useRef(0);

  const docsOpen = openMenuId === 'docs';
  const onDocs = currentPath.startsWith('/docs');
  const onDownload = currentPath.startsWith('/download');
  const onGallery = currentPath.startsWith('/gallery');
  const onIssues = currentPath.startsWith('/issues');
  const onBlog = currentPath.startsWith('/blog');
  const onRoadmap = currentPath.startsWith('/roadmap');

  const cancelCloseTimer = React.useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const openMenu = React.useCallback((menuId, viaPointer = false) => {
    cancelCloseTimer();
    setOpenMenuId((current) => {
      if (viaPointer && current !== menuId) {
        pointerOpenedAtRef.current = performance.now();
      }
      return menuId;
    });
  }, [cancelCloseTimer]);

  const closeAllMenus = React.useCallback(() => {
    cancelCloseTimer();
    pointerOpenedAtRef.current = 0;
    setOpenMenuId(null);
  }, [cancelCloseTimer]);

  const scheduleClose = React.useCallback((menuId) => {
    cancelCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      pointerOpenedAtRef.current = 0;
      setOpenMenuId((current) => (current === menuId ? null : current));
    }, CLOSE_DELAY_MS);
  }, [cancelCloseTimer]);

  const toggleMenu = React.useCallback((menuId) => {
    cancelCloseTimer();
    setOpenMenuId((current) => {
      if (current === menuId) {
        if (performance.now() - pointerOpenedAtRef.current < 300) {
          pointerOpenedAtRef.current = 0;
          return menuId;
        }
        return null;
      }
      return menuId;
    });
  }, [cancelCloseTimer]);

  React.useEffect(() => () => cancelCloseTimer(), [cancelCloseTimer]);

  React.useEffect(() => {
    function handleOutsidePointer(event) {
      if (navRef.current && !navRef.current.contains(event.target)) {
        closeAllMenus();
      }
      if (mobileRef.current && !mobileRef.current.contains(event.target)) {
        setMobileOpen(false);
      }
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        if (openMenuId !== null) {
          closeAllMenus();
          docsTriggerRef.current?.focus();
        }
        setMobileOpen(false);
      }
    }
    document.addEventListener('pointerdown', handleOutsidePointer);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointer);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [closeAllMenus, openMenuId]);

  function focusMenuItem(index) {
    window.requestAnimationFrame(() => {
      const links = docsMenuRef.current?.querySelectorAll('a[href]');
      if (!links || links.length === 0) {
        return;
      }
      const bounded = ((index % links.length) + links.length) % links.length;
      links[bounded].focus();
    });
  }

  function handleTriggerKeyDown(event) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      openMenu('docs');
      focusMenuItem(0);
    } else if (event.key === 'ArrowUp' && docsOpen) {
      event.preventDefault();
      focusMenuItem(DOCS_DROPDOWN_ITEMS.length - 1);
    }
  }

  function handleMenuKeyDown(event) {
    const links = Array.from(
        docsMenuRef.current?.querySelectorAll('a[href]') || []);
    if (links.length === 0) {
      return;
    }
    const currentIndex = links.indexOf(document.activeElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      links[(currentIndex + 1) % links.length].focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      links[(currentIndex - 1 + links.length) % links.length].focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      links[0].focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      links[links.length - 1].focus();
    }
  }

  function handleDropdownBlur(event) {
    if (event.relatedTarget &&
        !event.currentTarget.contains(event.relatedTarget)) {
      closeAllMenus();
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <nav className={styles.nav} aria-label="Main navigation" ref={navRef}>
        <div
          className={styles.dropdownWrap}
          data-open={docsOpen ? 'true' : 'false'}
          onPointerEnter={(event) => {
            if (event.pointerType !== 'touch') {
              openMenu('docs', true);
            }
          }}
          onPointerLeave={(event) => {
            if (event.pointerType !== 'touch') {
              scheduleClose('docs');
            }
          }}
          onBlur={handleDropdownBlur}
        >
          <button
            ref={docsTriggerRef}
            type="button"
            className={styles.dropdownTrigger}
            aria-expanded={docsOpen}
            aria-haspopup="true"
            aria-controls="header-docs-menu"
            data-active={onDocs ? 'true' : undefined}
            onClick={() => toggleMenu('docs')}
            onKeyDown={handleTriggerKeyDown}
          >
            <span>Docs</span>
            <Icons.ChevronDown
              size={13}
              aria-hidden="true"
              className={docsOpen ? styles.chevronRotated : styles.chevron}
            />
          </button>
          <AnimatePresence>
            {docsOpen && (
              <motion.div
                id="header-docs-menu"
                ref={docsMenuRef}
                className={styles.dropdownBridge}
                initial={{opacity: 0, y: -6, scale: 0.98}}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  pointerEvents: 'auto',
                }}
                exit={{
                  opacity: 0,
                  y: -4,
                  scale: 0.98,
                  pointerEvents: 'none',
                }}
                transition={{duration: 0.16, ease: [0.22, 1, 0.36, 1]}}
                onPointerEnter={(event) => {
                  if (event.pointerType !== 'touch') {
                    cancelCloseTimer();
                  }
                }}
                onKeyDown={handleMenuKeyDown}
              >
                <div className={styles.dropdown}>
                  <div className={styles.dropdownGrid}>
                    {DOCS_DROPDOWN_ITEMS.map((item) => (
                      <a
                        key={item.href}
                        href={item.href}
                        className={styles.dropdownItem}
                        onClick={closeAllMenus}
                      >
                        <span className={styles.dropdownTitle}>
                          {item.title}
                        </span>
                        <span className={styles.dropdownDesc}>
                          {item.description}
                        </span>
                      </a>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <a
          className={styles.navLink}
          href="/download/"
          aria-current={onDownload ? 'page' : undefined}
          onPointerEnter={(event) => {
            if (event.pointerType !== 'touch' && openMenuId !== null) {
              scheduleClose(openMenuId);
            }
          }}
        >
          Downloads
        </a>
        <a
          className={styles.navLink}
          href="/gallery/"
          aria-current={onGallery ? 'page' : undefined}
        >
          Gallery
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

      <div className={styles.mobileControl} ref={mobileRef}>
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
                  href="/docs/user/installation-and-building/"
                  onClick={() => setMobileOpen(false)}
                >
                  Installation &amp; Building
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
                  href="/gallery/"
                  aria-current={onGallery ? 'page' : undefined}
                  onClick={() => setMobileOpen(false)}
                >
                  Gallery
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
