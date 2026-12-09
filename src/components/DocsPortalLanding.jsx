import * as React from 'react';
import * as Icons from 'lucide-react';
import {motion, MotionConfig} from 'motion/react';

import styles from './DocsPortalLanding.module.css';

const ICON_MAP = {
  rocket: Icons.Rocket,
  download: Icons.Download,
  terminal: Icons.Terminal,
  network: Icons.Network,
  code: Icons.Code2,
  wrench: Icons.Wrench,
  book: Icons.BookOpen,
  cpu: Icons.Cpu,
  layers: Icons.Layers,
  plug: Icons.Plug,
  settings: Icons.Settings,
  shield: Icons.ShieldCheck,
  activity: Icons.Activity,
  fileCode: Icons.FileCode2,
  gitBranch: Icons.GitBranch,
  bug: Icons.Bug,
  folder: Icons.FolderTree,
  box: Icons.Box,
};

function resolveIcon(name) {
  return ICON_MAP[name] || Icons.BookOpen;
}

function categoryIconName(title) {
  const lower = String(title || '').toLowerCase();
  if (lower.includes('getting started') || lower.includes('quickstart')) {
    return 'rocket';
  }
  if (lower.includes('install') || lower.includes('building')) {
    return 'download';
  }
  if (lower.includes('ide') || lower.includes('editor')) {
    return 'code';
  }
  if (lower.includes('build') || lower.includes('workflow')) {
    return 'wrench';
  }
  if (lower.includes('mpi') || lower.includes('parallel')) {
    return 'network';
  }
  if (lower.includes('openmp')) {
    return 'cpu';
  }
  if (lower.includes('debug')) {
    return 'bug';
  }
  if (lower.includes('profil') || lower.includes('binary') ||
      lower.includes('analysis')) {
    return 'activity';
  }
  if (lower.includes('plugin') || lower.includes('lua')) {
    return 'plug';
  }
  if (lower.includes('architect') || lower.includes('internal')) {
    return 'layers';
  }
  if (lower.includes('config')) {
    return 'settings';
  }
  if (lower.includes('test') || lower.includes('audit') ||
      lower.includes('security')) {
    return 'shield';
  }
  if (lower.includes('contribut') || lower.includes('project') ||
      lower.includes('roadmap')) {
    return 'gitBranch';
  }
  return 'folder';
}

export default function DocsPortalLanding({
  kicker,
  title,
  description,
  versionTag = null,
  commitSha = null,
  sourceTreeUrl = null,
  searchKind = 'all',
  searchPlaceholder = 'Search the documentation...',
  featured = [],
  categories = [],
  exploreHeading = 'Explore the documentation',
  relatedBanner = null,
  stats = [],
}) {
  function openSearch() {
    window.dispatchEvent(new CustomEvent('hpcdebug:open-search', {
      detail: {kind: searchKind},
    }));
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className={styles.portal}>
        <motion.header
          className={styles.hero}
          initial={{opacity: 0, y: 8}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.24, ease: [0.22, 1, 0.36, 1]}}
        >
          <div className={styles.topMeta}>
            <span className={styles.kicker}>{kicker}</span>
            {(versionTag || sourceTreeUrl) && (
              <div className={styles.versionMeta}>
                {versionTag && (
                  <span className={styles.versionPill}>
                    <Icons.Tag size={12} aria-hidden="true" />
                    {versionTag}
                  </span>
                )}
                {commitSha && sourceTreeUrl && (
                  <a
                    className={styles.sourceLink}
                    href={sourceTreeUrl}
                    rel="noopener noreferrer"
                  >
                    <code>{commitSha.slice(0, 10)}</code>
                    <Icons.ArrowUpRight size={12} aria-hidden="true" />
                  </a>
                )}
              </div>
            )}
          </div>

          <h1 className={styles.title}>{title}</h1>
          <p className={styles.description}>{description}</p>

          <button
            type="button"
            className={styles.searchBar}
            onClick={openSearch}
          >
            <span className={styles.searchLeft}>
              <Icons.Search size={15} aria-hidden="true" />
              <span>{searchPlaceholder}</span>
            </span>
            <kbd className={styles.kbd}>Ctrl K</kbd>
          </button>
        </motion.header>

        {stats.length > 0 && (
          <motion.div
            className={styles.statsStrip}
            initial={{opacity: 0, y: 8}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.24, delay: 0.04, ease: [0.22, 1, 0.36, 1]}}
          >
            {stats.map((stat) => (
              <div key={stat.label} className={styles.statItem}>
                <span className={styles.statLabel}>{stat.label}</span>
                <strong className={styles.statValue}>{stat.value}</strong>
              </div>
            ))}
          </motion.div>
        )}

        {featured.length > 0 && (
          <motion.section
            className={styles.featuredSection}
            aria-label="Featured entry points"
            initial={{opacity: 0, y: 10}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.26, delay: 0.05, ease: [0.22, 1, 0.36, 1]}}
          >
            <div
              className={styles.featuredGrid}
              data-count={featured.length === 3 ? '3' : '4'}
            >
              {featured.map((item) => {
                const Icon = resolveIcon(item.icon);
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    className={styles.featuredCard}
                  >
                    <div className={styles.featuredHead}>
                      <span className={styles.featuredIcon}>
                        <Icon size={17} aria-hidden="true" />
                      </span>
                      {item.badge ? (
                        <span className={styles.featuredBadge}>
                          {item.badge}
                        </span>
                      ) : (
                        <Icons.ArrowUpRight
                          size={15}
                          aria-hidden="true"
                          className={styles.featuredArrow}
                        />
                      )}
                    </div>
                    <h2 className={styles.featuredTitle}>{item.title}</h2>
                    <p className={styles.featuredDesc}>{item.description}</p>
                    {item.cta && (
                      <span className={styles.featuredCta}>
                        {item.cta}
                        <Icons.ArrowRight size={13} aria-hidden="true" />
                      </span>
                    )}
                  </a>
                );
              })}
            </div>
          </motion.section>
        )}

        {categories.length > 0 && (
          <motion.section
            className={styles.exploreSection}
            aria-labelledby="explore-docs-heading"
            initial={{opacity: 0, y: 10}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.28, delay: 0.09, ease: [0.22, 1, 0.36, 1]}}
          >
            <h2 id="explore-docs-heading" className={styles.exploreHeading}>
              {exploreHeading}
            </h2>
            <div className={styles.categoryGrid}>
              {categories.map((group) => {
                const Icon = resolveIcon(
                    group.icon || categoryIconName(group.title));
                return (
                  <div key={group.title} className={styles.categoryColumn}>
                    <h3 className={styles.categoryTitle}>
                      <Icon size={15} aria-hidden="true" />
                      <span>{group.title}</span>
                    </h3>
                    <div className={styles.linkList}>
                      {group.items.map((doc) => (
                        <a
                          key={doc.href}
                          href={doc.href}
                          className={styles.docRow}
                        >
                          <span className={styles.docRowText}>
                            <span className={styles.docRowTitle}>
                              {doc.title}
                            </span>
                            {doc.meta && (
                              <span className={styles.docRowMeta}>
                                {doc.meta}
                              </span>
                            )}
                          </span>
                          <Icons.ChevronRight
                            size={14}
                            aria-hidden="true"
                            className={styles.docRowChevron}
                          />
                        </a>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.section>
        )}

        {relatedBanner && (
          <motion.div
            className={styles.relatedWrap}
            initial={{opacity: 0, y: 8}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.26, delay: 0.12, ease: [0.22, 1, 0.36, 1]}}
          >
            <a href={relatedBanner.href} className={styles.relatedBanner}>
              <span className={styles.relatedIcon}>
                {React.createElement(resolveIcon(relatedBanner.icon || 'wrench'), {
                  size: 18,
                  'aria-hidden': true,
                })}
              </span>
              <span className={styles.relatedText}>
                <strong className={styles.relatedTitle}>
                  {relatedBanner.title}
                </strong>
                <span className={styles.relatedDesc}>
                  {relatedBanner.description}
                </span>
              </span>
              <Icons.ArrowRight
                size={16}
                aria-hidden="true"
                className={styles.relatedArrow}
              />
            </a>
          </motion.div>
        )}
      </div>
    </MotionConfig>
  );
}
