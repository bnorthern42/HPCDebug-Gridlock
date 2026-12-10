import {ArrowDown, ArrowUpRight, Link2, Search} from 'lucide-react';
import {motion, MotionConfig, useReducedMotion} from 'motion/react';
import * as React from 'react';

import styles from './Roadmap.module.css';

const views = [
  {label: 'Existing capabilities', statuses: ['done', 'completed']},
  {label: 'Active development', statuses: ['in progress']},
  {label: 'Planned and backlog', statuses: ['planned', 'backlog']},
];

const tones = new Map([
  ['done', 'done'], ['completed', 'done'], ['in progress', 'active'],
  ['planned', 'planned'], ['backlog', 'backlog'],
]);

const chapterTopics = [
  ['Implemented work includes', ['done', 'completed']],
  ['Current work includes', ['in progress']],
  ['Planned work includes', ['planned']],
  ['Backlog items include', ['backlog']],
];

function Breakdown({statuses, total, large = false}) {
  const reduced = useReducedMotion();
  return (
    <div className={styles.breakdown}>
      <motion.div
        className={styles.track}
        aria-hidden="true"
        initial={false}
        whileInView={reduced ? undefined : {opacity: [0.5, 1], scaleX: [0.97, 1]}}
        viewport={{once: true}}
        transition={{duration: 0.55}}
      >
        {statuses.map(({label, count}) => (
          <span
            key={label}
            data-tone={tones.get(label.toLowerCase())}
            style={{flexGrow: count}}
          />
        ))}
      </motion.div>
      <dl className={large ? styles.metrics : styles.legend}>
        {statuses.map(({label, count}) => (
          <div key={label} data-tone={tones.get(label.toLowerCase())}>
            <dt><span className={styles.dot} aria-hidden="true" />{label}</dt>
            <dd>{count}</dd>
          </div>
        ))}
        {large && <div><dt>Tracked capabilities</dt><dd>{total}</dd></div>}
      </dl>
    </div>
  );
}

function Feature({feature, references}) {
  const {id, name, description, execution, status, priority, notes} = feature;
  return (
    <li
      id={id}
      className={styles.feature}
      data-pagefind-index-attrs="data-capability-search"
      data-capability-search={[name, status, description, execution, priority, notes].join(' ')}
    >
      <details>
        <summary>
          <span className={styles.featureName}>{name}</span>
          <span className={styles.status} data-tone={tones.get(status.toLowerCase())}>
            <span className={styles.dot} aria-hidden="true" />{status}
          </span>
          <ArrowDown size={15} className={styles.chevron} aria-hidden="true" />
        </summary>
        <div className={styles.detail}>
          <p>{description}</p>
          {(execution || priority || notes) && (
            <dl>
              {execution && <div><dt>Execution model / target</dt><dd>{execution}</dd></div>}
              {priority && <div><dt>Priority</dt><dd>{priority}</dd></div>}
              {notes && <div><dt>Technical integration notes</dt><dd>{notes}</dd></div>}
              {references?.length > 0 && (
                <div>
                  <dt>C++ source reference</dt>
                  <dd className={styles.references}>
                    {references.map(({href, title}) => <a key={href} href={href}>{title}</a>)}
                  </dd>
                </div>
              )}
            </dl>
          )}
          <a href={`#${id}`} className={styles.permalink}>
            <Link2 size={15} aria-hidden="true" /> Link to this capability
          </a>
        </div>
      </details>
    </li>
  );
}

function Chapter({domain, position, features, references}) {
  const reduced = useReducedMotion();
  const visible = new Set(features.map(({id}) => id));
  const topics = chapterTopics.flatMap(([label, statuses]) => {
    const feature = domain.features.find(({id, status}) =>
      visible.has(id) && statuses.includes(status.toLowerCase()));
    return feature ? [{label, feature}] : [];
  });
  return (
    <section className={styles.chapter} id={domain.id} aria-labelledby={`${domain.id}-title`}>
      <motion.header
        initial={false}
        whileInView={reduced ? undefined : {opacity: [0.75, 1], y: [8, 0]}}
        transition={{duration: 0.35, delay: (position % 3) * 0.04}}
        viewport={{once: true}}
      >
        <div className={styles.chapterIndex}>
          <a href={`#${domain.id}`} aria-label={`Link to ${domain.title}`}>
            {String(position + 1).padStart(2, '0')} <Link2 size={16} aria-hidden="true" />
          </a>
          {domain.category && <span>{domain.category}</span>}
        </div>
        <h2 id={`${domain.id}-title`}>{domain.title}</h2>
        {domain.description && <p>{domain.description}</p>}
        <Breakdown {...domain.summary} />
        {!!topics.length && (
          <ul className={styles.topics} data-pagefind-ignore>
            {topics.map(({label, feature}) => (
              <li key={label}>{label} <a href={`#${feature.id}`}>{feature.name}</a>.</li>
            ))}
          </ul>
        )}
      </motion.header>
      <div className={styles.inventory}>
        {features.length ? (
          <ul>
            {features.map((feature) => (
              <Feature key={feature.id} feature={feature} references={references[feature.id]} />
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>No matching capabilities in this domain.</p>
        )}
      </div>
    </section>
  );
}

export default function Roadmap({content, references = {}}) {
  const {domains, summary} = content;
  const [query, setQuery] = React.useState('');
  const [stage, setStage] = React.useState('');
  const [priority, setPriority] = React.useState('');
  const [ready, setReady] = React.useState(false);
  const [activeDomain, setActiveDomain] = React.useState('');
  const [anchor, setAnchor] = React.useState(null);
  const reduced = useReducedMotion();

  React.useEffect(() => {
    function followLink() {
      const id = window.location.hash.slice(1);
      const domain = domains.find((entry) =>
        entry.id === id || entry.features.some((feature) => feature.id === id));
      setActiveDomain(domain?.id || '');
      if (!domain) {
        return;
      }
      const hiddenByFilters = !document.getElementById(id);
      if (hiddenByFilters) {
        setQuery('');
        setStage('');
        setPriority('');
      }
      setAnchor({id, hiddenByFilters});
    }
    setReady(true);
    followLink();
    window.addEventListener('hashchange', followLink);
    return () => window.removeEventListener('hashchange', followLink);
  }, [domains]);

  React.useEffect(() => {
    if (!anchor) {
      return;
    }
    const target = document.getElementById(anchor.id);
    const details = target?.querySelector(':scope > details');
    if (details) {
      details.open = true;
    }
    if (anchor.hiddenByFilters) {
      target?.scrollIntoView();
    }
  }, [anchor]);

  const terms = query.toLowerCase().trim().split(/\s+/);
  const chapters = domains.map((domain, position) => ({
    domain, position,
    features: domain.features.filter((feature) => {
      const status = feature.status.toLowerCase();
      const matches = stage.startsWith('view:') ?
        views[Number(stage.slice(5))].statuses.includes(status) :
        !stage || stage === status;
      const searchable = [domain.title, ...Object.values(feature)].join(' ').toLowerCase();
      return matches && (!priority || feature.priority === priority) &&
        terms.every((term) => searchable.includes(term));
    }),
  }));
  const results = chapters.reduce((total, chapter) => total + chapter.features.length, 0);

  return (
    <MotionConfig reducedMotion="user">
      <section aria-labelledby="tracked-heading" className={styles.overview}>
        <div>
          <h2 id="tracked-heading">Development at a glance</h2>
          <p>{domains.length} engineering domains. These counts describe currently tracked
            capabilities. The scope can grow as new items are recorded. See the{' '}
            <a href="/changelog/">changelog</a> for release availability.</p>
        </div>
        <Breakdown {...summary} large />
      </section>

      <div className={styles.explorer}>
        <aside className={styles.sidebar} data-pagefind-ignore>
          <nav aria-label="Engineering domains">
            <h2>Engineering chapters</h2>
            {chapters.map(({domain, position, features}) => (
              <a
                key={domain.id}
                href={`#${domain.id}`}
                aria-current={activeDomain === domain.id ? 'location' : undefined}
              >
                <span>{String(position + 1).padStart(2, '0')}</span>
                {domain.title}
                <span className={styles.navCount}>{features.length}</span>
              </a>
            ))}
          </nav>
          <a className={styles.changelog} href="/changelog/">
            Release history <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </aside>
        <div className={styles.main}>
          {ready && (
            <div className={styles.controls} data-pagefind-ignore>
              <label className={styles.search}>
                <span>Find a capability</span>
                <span>
                  <Search size={16} aria-hidden="true" />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </span>
              </label>
              <label>
                <span id="roadmap-status-label">Status</span>
                <select
                  aria-labelledby="roadmap-status-label"
                  value={stage}
                  onChange={(event) => setStage(event.target.value)}
                >
                  <option value="">All capabilities</option>
                  {views.map(({label, statuses}, index) => summary.statuses.some(
                      (entry) => statuses.includes(entry.label.toLowerCase())) &&
                    <option key={label} value={`view:${index}`}>{label}</option>)}
                  {summary.statuses.map(({label}) => (
                    <option key={label} value={label.toLowerCase()}>{label}</option>
                  ))}
                </select>
              </label>
              {!!summary.priorities.length && (
                <label>
                  <span id="roadmap-priority-label">Priority</span>
                  <select
                    aria-labelledby="roadmap-priority-label"
                    value={priority}
                    onChange={(event) => setPriority(event.target.value)}
                  >
                    <option value="">All priorities</option>
                    {summary.priorities.map(({label}) => <option key={label}>{label}</option>)}
                  </select>
                </label>
              )}
              <p role="status" className={styles.results}>
                {results ? `${results} of ${summary.total} capabilities` :
                  'No capabilities match. Try a different search or clear the filters.'}
              </p>
            </div>
          )}
          <motion.div
            key={`${stage}|${priority}`}
            initial={false}
            animate={reduced ? undefined : {opacity: [0.65, 1]}}
            transition={{duration: 0.2}}
          >
            {chapters.map((chapter) => (
              <Chapter key={chapter.domain.id} {...chapter} references={references} />
            ))}
          </motion.div>
        </div>
      </div>
    </MotionConfig>
  );
}
