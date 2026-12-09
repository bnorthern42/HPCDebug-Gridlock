import * as React from 'react';
import * as Icons from 'lucide-react';
import {motion, MotionConfig} from 'motion/react';

import styles from './BlogExplorer.module.css';

function formatDate(iso) {
  if (!iso) {
    return '—';
  }
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}

export default function BlogExplorer({
  articles = [],
  categories = [],
  discussionsAvailable = false,
  syncedAt = null,
  repository = 'bnorthern42/GridLock',
}) {
  const [selectedCategory, setSelectedCategory] = React.useState('all');
  const [query, setQuery] = React.useState('');

  const allCategories = React.useMemo(() => {
    const set = new Set(categories);
    for (const a of articles) {
      if (a.category) {
        set.add(a.category);
      }
    }
    return [...set];
  }, [articles, categories]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((article) => {
      if (selectedCategory !== 'all' && article.category !== selectedCategory) {
        return false;
      }
      if (q) {
        const hay = `${article.title} ${article.excerpt} ${article.author}`
            .toLowerCase();
        if (!hay.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [articles, selectedCategory, query]);

  const featured = filtered.filter((a) => a.isPinned || a.isAnnouncement);
  const regular = filtered.filter((a) => !a.isPinned && !a.isAnnouncement);

  return (
    <MotionConfig reducedMotion="user">
      <div className={styles.wrap}>
        {!discussionsAvailable && (
          <div className={styles.notice} role="note">
            <Icons.Info size={16} aria-hidden="true" />
            <span>
              GitHub Discussions snapshot is not currently synchronized for{' '}
              <code>{repository}</code>. Configure{' '}
              <code>GRIDLOCK_READ_TOKEN</code> and run{' '}
              <code>pnpm discussions:sync</code> to publish eligible discussion
              categories.
            </span>
          </div>
        )}

        <div className={styles.controls}>
          <div className={styles.catList} role="group" aria-label="Blog categories">
            <button
              type="button"
              className={`${styles.catBtn} ${
                selectedCategory === 'all' ? styles.catBtnActive : ''
              }`}
              onClick={() => setSelectedCategory('all')}
            >
              All ({articles.length})
            </button>
            {allCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`${styles.catBtn} ${
                  selectedCategory === cat ? styles.catBtnActive : ''
                }`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className={styles.searchWrap}>
            <Icons.Search size={14} className={styles.searchIcon} aria-hidden="true" />
            <input
              type="search"
              className={styles.searchInput}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search articles..."
              aria-label="Search blog articles"
            />
          </div>
        </div>

        {featured.length > 0 && (
          <div className={styles.sectionBlock}>
            <h2 className={styles.sectionHeading}>
              <Icons.Pin size={15} aria-hidden="true" />
              Featured &amp; Announcements
            </h2>
            <div className={styles.featuredGrid}>
              {featured.map((article) => (
                <motion.a
                  key={article.slug}
                  href={`/blog/${article.slug}/`}
                  className={styles.featuredCard}
                  initial={{opacity: 0, y: 10}}
                  animate={{opacity: 1, y: 0}}
                  transition={{duration: 0.25, ease: [0.22, 1, 0.36, 1]}}
                >
                  <div className={styles.cardMeta}>
                    <span className={styles.catChip}>{article.category}</span>
                    <span>{formatDate(article.publishedAt)}</span>
                  </div>
                  <h3>{article.title}</h3>
                  <p>{article.excerpt}</p>
                  <div className={styles.cardFooter}>
                    <span>By {article.author}</span>
                    {article.source === 'discussion' && (
                      <span className={styles.statsRow}>
                        <Icons.MessageSquare size={12} aria-hidden="true" />
                        {article.commentCount ?? 0}
                      </span>
                    )}
                  </div>
                </motion.a>
              ))}
            </div>
          </div>
        )}

        {regular.length > 0 ? (
          <div className={styles.articleGrid}>
            {regular.map((article) => (
              <a
                key={article.slug}
                href={`/blog/${article.slug}/`}
                className={styles.articleCard}
              >
                <div className={styles.cardMeta}>
                  <span className={styles.catChip}>{article.category}</span>
                  <span>{formatDate(article.publishedAt)}</span>
                </div>
                <h3>{article.title}</h3>
                <p>{article.excerpt}</p>
                <div className={styles.cardFooter}>
                  <span>By {article.author}</span>
                  <span className={styles.readMore}>
                    Read <Icons.ArrowRight size={13} aria-hidden="true" />
                  </span>
                </div>
              </a>
            ))}
          </div>
        ) : featured.length === 0 ? (
          <div className={styles.empty}>
            No blog articles match your current filter.
          </div>
        ) : null}

        <div className={styles.syncFooter}>
          <span>
            Read-only mirror of eligible GitHub Discussions from{' '}
            <code>{repository}</code>
          </span>
          <span>
            {syncedAt ? `Last synchronized: ${formatDate(syncedAt)}` : 'Awaiting sync'}
          </span>
        </div>
      </div>
    </MotionConfig>
  );
}
