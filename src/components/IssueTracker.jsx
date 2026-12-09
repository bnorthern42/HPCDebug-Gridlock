import * as React from 'react';
import * as Icons from 'lucide-react';
import {motion, MotionConfig} from 'motion/react';

import styles from './IssueTracker.module.css';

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

function formatTimestamp(iso) {
  if (!iso) {
    return 'Unavailable';
  }
  try {
    return new Date(iso).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short',
    });
  } catch {
    return iso;
  }
}

export default function IssueTracker({
  issues = [],
  available = false,
  syncedAt = null,
  repository = 'bnorthern42/GridLock',
}) {
  const [statusTab, setStatusTab] = React.useState('open');
  const [query, setQuery] = React.useState('');
  const [labelFilter, setLabelFilter] = React.useState('all');
  const [milestoneFilter, setMilestoneFilter] = React.useState('all');
  const [assigneeFilter, setAssigneeFilter] = React.useState('all');
  const [sortBy, setSortBy] = React.useState('updated');

  const openCount = issues.filter((i) => i.state === 'open').length;
  const closedCount = issues.length - openCount;

  const labels = React.useMemo(() => {
    const set = new Set();
    for (const issue of issues) {
      for (const l of issue.labels ?? []) {
        set.add(l.name);
      }
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [issues]);

  const milestones = React.useMemo(() => {
    const set = new Set();
    for (const issue of issues) {
      if (issue.milestone?.title) {
        set.add(issue.milestone.title);
      }
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [issues]);

  const assignees = React.useMemo(() => {
    const set = new Set();
    for (const issue of issues) {
      for (const a of issue.assignees ?? []) {
        set.add(a.login);
      }
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [issues]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^#/, '');
    const list = issues.filter((issue) => {
      if (statusTab !== 'all' && issue.state !== statusTab) {
        return false;
      }
      if (labelFilter !== 'all' &&
          !(issue.labels ?? []).some((l) => l.name === labelFilter)) {
        return false;
      }
      if (milestoneFilter !== 'all' &&
          issue.milestone?.title !== milestoneFilter) {
        return false;
      }
      if (assigneeFilter !== 'all' &&
          !(issue.assignees ?? []).some((a) => a.login === assigneeFilter)) {
        return false;
      }
      if (q) {
        const hay = `${issue.number} ${issue.title} ${issue.excerpt || ''}`
            .toLowerCase();
        if (!hay.includes(q)) {
          return false;
        }
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'comments') {
        return (b.commentCount ?? 0) - (a.commentCount ?? 0) ||
          b.number - a.number;
      }
      if (sortBy === 'created') {
        return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
      }
      return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
    });
    return list;
  }, [issues, statusTab, query, labelFilter, milestoneFilter, assigneeFilter, sortBy]);

  if (!available) {
    return (
      <div className={styles.emptyBox}>
        <Icons.AlertCircle size={18} aria-hidden="true" />
        <div>
          <strong>Issue snapshot unavailable</strong>
          <p>
            No cached GitHub issue snapshot was found for{' '}
            <code>{repository}</code>. Run <code>pnpm issues:sync</code> or
            browse directly on{' '}
            <a href={`https://github.com/${repository}/issues`}>GitHub Issues</a>.
          </p>
        </div>
      </div>
    );
  }

  const tabs = [
    {id: 'open', label: 'Open', count: openCount},
    {id: 'closed', label: 'Closed', count: closedCount},
    {id: 'all', label: 'All', count: issues.length},
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div className={styles.panel}>
        <div className={styles.toolbar}>
          <div className={styles.tabs} role="tablist" aria-label="Issue status">
            {tabs.map((tab) => {
              const active = statusTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`${styles.tab} ${active ? styles.tabActive : ''}`}
                  onClick={() => setStatusTab(tab.id)}
                >
                  <span>{tab.label}</span>
                  <span className={styles.countPill}>{tab.count}</span>
                  {active && (
                    <motion.span
                      layoutId="issue-tab-indicator"
                      className={styles.tabIndicator}
                      transition={{type: 'spring', stiffness: 420, damping: 34}}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className={styles.controls}>
            <div className={styles.searchWrap}>
              <Icons.Search size={14} className={styles.searchIcon} aria-hidden="true" />
              <input
                type="search"
                className={styles.searchInput}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter by #number, title, or text..."
                aria-label="Search issues"
              />
            </div>

            {labels.length > 0 && (
              <select
                className={styles.select}
                value={labelFilter}
                onChange={(e) => setLabelFilter(e.target.value)}
                aria-label="Filter by label"
              >
                <option value="all">All labels</option>
                {labels.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            )}

            {milestones.length > 0 && (
              <select
                className={styles.select}
                value={milestoneFilter}
                onChange={(e) => setMilestoneFilter(e.target.value)}
                aria-label="Filter by milestone"
              >
                <option value="all">All milestones</option>
                {milestones.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            )}

            {assignees.length > 0 && (
              <select
                className={styles.select}
                value={assigneeFilter}
                onChange={(e) => setAssigneeFilter(e.target.value)}
                aria-label="Filter by assignee"
              >
                <option value="all">All assignees</option>
                {assignees.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            )}

            <select
              className={styles.select}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort issues"
            >
              <option value="updated">Sort: Recently updated</option>
              <option value="created">Sort: Newly created</option>
              <option value="comments">Sort: Most commented</option>
            </select>
          </div>
        </div>

        {filtered.length > 0 ? (
          <ul className={styles.list}>
            {filtered.map((issue) => (
              <li key={issue.number} className={styles.row}>
                <a className={styles.rowLink} href={`/issues/${issue.number}/`}>
                  <span
                    className={
                      issue.state === 'open' ?
                        styles.stateOpen :
                        styles.stateClosed
                    }
                    title={issue.state === 'open' ? 'Open issue' : 'Closed issue'}
                  >
                    {issue.state === 'open' ?
                      <Icons.CircleDot size={15} aria-hidden="true" /> :
                      <Icons.CheckCircle2 size={15} aria-hidden="true" />}
                  </span>

                  <span className={styles.issueNum}>#{issue.number}</span>

                  <div className={styles.issueMain}>
                    <span className={styles.issueTitle}>{issue.title}</span>
                    {issue.labels?.length > 0 && (
                      <span className={styles.labelRow}>
                        {issue.labels.map((label) => (
                          <span
                            key={label.name}
                            className={styles.labelChip}
                            style={{borderColor: `${label.color}66`}}
                          >
                            <span
                              className={styles.labelDot}
                              style={{backgroundColor: label.color}}
                              aria-hidden="true"
                            />
                            {label.name}
                          </span>
                        ))}
                      </span>
                    )}
                  </div>

                  <div className={styles.rowMeta}>
                    {issue.milestone && (
                      <span className={styles.milestoneTag}>
                        <Icons.Milestone size={12} aria-hidden="true" />
                        {issue.milestone.title}
                      </span>
                    )}
                    <span className={styles.authorTag}>
                      {issue.author?.login || 'ghost'}
                    </span>
                    <span className={styles.commentTag} title="Comments">
                      <Icons.MessageSquare size={12} aria-hidden="true" />
                      {issue.commentCount ?? 0}
                    </span>
                    <span className={styles.dateTag}>
                      {formatDate(issue.updatedAt || issue.createdAt)}
                    </span>
                  </div>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <div className={styles.noResults}>
            {issues.length === 0 ?
              'No public issues are currently recorded in this snapshot.' :
              'No issues match the current filters.'}
          </div>
        )}

        <div className={styles.footer}>
          <span className={styles.mirrorNote}>
            Read-only mirror of <code>{repository}</code> · Participate on GitHub
          </span>
          <span className={styles.syncStamp}>
            Last synchronized: {formatTimestamp(syncedAt)}
          </span>
        </div>
      </div>
    </MotionConfig>
  );
}
