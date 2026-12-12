import {ArrowDown, ArrowUpRight, Link2, Search} from 'lucide-react';
import {
  animate, AnimatePresence, motion, MotionConfig, usePresence, useReducedMotion,
} from 'motion/react';
import * as React from 'react';

import {classifications} from '../../integrations/google-apps-script/normalization.js';
import {knownStatuses, statusPresentation, statusTotals} from '../content/roadmap-status.js';
import ChapterNav from './ChapterNav.jsx';
import {useLiveRoadmap} from './roadmap-live.js';
import styles from './Roadmap.module.css';

const views = [
  {label: 'Existing capabilities', group: 'complete'},
  {label: 'Active development and validation', group: 'active'},
  {label: 'Planned and backlog', group: 'future'},
  {label: 'Exceptions and alternatives', group: 'exceptional'},
  {label: 'Unclassified', group: 'unclassified'},
];

const chapterTopics = [
  ['Implemented work includes', ({group}) => group === 'complete'],
  ['Development and validation include', ({group}) => group === 'active'],
  ['Planned work includes', ({label}) => label === 'Planned'],
  ['Backlog items include', ({label}) => label === 'Backlog'],
  ['Exceptions and alternatives include', ({group}) => group === 'exceptional'],
];

function Count({value}) {
  const reduced = useReducedMotion();
  const last = React.useRef(value);
  const [shown, setShown] = React.useState(value);
  React.useEffect(() => {
    if (reduced || last.current === value) {
      setShown(value);
      last.current = value;
      return;
    }
    const animation = animate(last.current, value, {
      duration: 0.35,
      onUpdate: (count) => {
        last.current = count;
        setShown(Math.round(count));
      },
    });
    return () => animation.stop();
  }, [value, reduced]);
  return <dd aria-label={String(value)}><span aria-hidden="true">{shown}</span></dd>;
}

function Breakdown({statuses, total, large = false}) {
  const reduced = useReducedMotion();
  const counts = statusTotals(statuses);
  const percent = total ? Math.round(counts.complete / total * 100) : 0;
  return (
    <div className={styles.breakdown}>
      {large && (
        <dl className={styles.metrics}>
          <div><dt>Completed</dt><Count value={counts.complete} /></div>
          <div><dt>Active development and validation</dt><Count value={counts.active} /></div>
          <div><dt>Tracked capabilities</dt><Count value={total} /></div>
        </dl>
      )}
      <p className={styles.completion}>{percent}% complete</p>
      <motion.div
        className={styles.track}
        aria-hidden="true"
        initial={false}
        whileInView={reduced ? undefined : {opacity: [0.5, 1], scaleX: [0.97, 1]}}
        viewport={{once: true}}
        transition={{duration: 0.55}}
      >
        {statuses.map(({label, count}) => (
          <motion.span
            key={label}
            data-tone={statusPresentation(label).tone}
            style={{flexGrow: count}}
            initial={false}
            animate={{flexGrow: count}}
            transition={{duration: reduced ? 0 : 0.35}}
          />
        ))}
      </motion.div>
      <dl className={styles.legend}>
        {statuses.map(({label, count}) => (
          <div key={label} data-tone={statusPresentation(label).tone}>
            <dt>
              <span className={styles.dot} aria-hidden="true" />{label}
              {statusPresentation(label).group === 'unclassified' && ' (unclassified)'}
            </dt>
            <Count value={count} />
          </div>
        ))}
      </dl>
    </div>
  );
}

function DeliveryMix({classifications: counts, total}) {
  const reduced = useReducedMotion();
  return (
    <section className={styles.deliveryMix} aria-labelledby="delivery-mix-heading">
      <h3 id="delivery-mix-heading">Feature Classification</h3>
      <p>Share of all tracked capabilities</p>
      <dl className={styles.deliveryBars}>
        {classifications.map((label) => {
          const count = counts.find((entry) => entry.label === label)?.count ?? 0;
          const share = total ? 100 * count / total : 0;
          const percentage = Math.round(share);
          return (
            <div key={label} data-classification={label}>
              <dt>{label}</dt>
              <dd>
                <strong>{percentage}%</strong>{' '}
                <span>{count} {count === 1 ? 'capability' : 'capabilities'}</span>
                <span className={styles.deliveryTrack} aria-hidden="true">
                  <motion.span
                    style={{width: `${share}%`}}
                    initial={false}
                    whileInView={reduced ? undefined : {scaleX: [0, 1]}}
                    viewport={{once: true}}
                    transition={{duration: reduced ? 0 : 0.65, ease: 'easeOut'}}
                  />
                </span>
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

const Feature = React.forwardRef(function Feature({
  feature, references, openDetails, onToggle,
}, ref) {
  const reduced = useReducedMotion();
  const [present, remove] = usePresence();
  const {id, name, description, execution, status, classification, notes} = feature;
  React.useEffect(() => {
    if (present) {
      return;
    }
    const element = document.getElementById(id);
    if (reduced || !element) {
      remove?.();
      return;
    }
    const animation = animate(1, 0, {
      duration: 0.2,
      onUpdate: (opacity) => {element.style.opacity = opacity;},
      onComplete: remove,
    });
    return () => animation.stop();
  }, [id, present, reduced, remove]);
  return (
    <motion.li
      ref={ref}
      layout={reduced ? false : 'position'}
      initial={reduced ? false : {opacity: 0}}
      animate={{opacity: 1}}
      transition={{duration: reduced ? 0 : 0.2}}
      id={id}
      data-roadmap-entry={present ? '' : undefined}
      className={styles.feature}
      data-pagefind-index-attrs="data-capability-search"
      data-capability-search={[name, status, description, execution, classification, notes].join(' ')}
    >
      <details open={openDetails} onToggle={(event) => onToggle(id, event.currentTarget.open)}>
        <summary>
          <span className={styles.featureName}>
            {name}
            {classification && (
              <span className={styles.featureClassification}>
                <span className="roadmap-classification">{classification}</span>
              </span>
            )}
          </span>
          <motion.span
            key={status}
            className={styles.status}
            data-tone={statusPresentation(status).tone}
            initial={reduced ? false : {opacity: 0}}
            animate={{opacity: 1}}
            transition={{duration: reduced ? 0 : 0.2}}
          >
            <span className={styles.dot} aria-hidden="true" />{status}
          </motion.span>
          <ArrowDown size={15} className={styles.chevron} aria-hidden="true" />
        </summary>
        <div className={styles.detail}>
          <p>{description}</p>
          <dl>
            <div>
              <dt>Status</dt>
              <dd>{status}{statusPresentation(status).group === 'unclassified' && ' (unclassified)'}</dd>
            </div>
            {execution && <div><dt>Execution model / target</dt><dd>{execution}</dd></div>}
            {classification && <div><dt>Feature Classification</dt><dd>{classification}</dd></div>}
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
          <a href={`#${id}`} className={styles.permalink}>
            <Link2 size={15} aria-hidden="true" /> Link to this capability
          </a>
        </div>
      </details>
    </motion.li>
  );
});

function Chapter({domain, position, features, references, expanded, onToggle}) {
  const reduced = useReducedMotion();
  const visible = new Set(features.map(({id}) => id));
  const topics = chapterTopics.flatMap(([label, matchesStatus]) => {
    const feature = domain.features.find(({id, status}) =>
      visible.has(id) && matchesStatus(statusPresentation(status)));
    return feature ? [{label, feature}] : [];
  });
  return (
    <motion.section
      layout={reduced ? false : 'position'}
      transition={{duration: reduced ? 0 : 0.25}}
      className={styles.chapter}
      id={domain.id}
      data-roadmap-entry
      aria-labelledby={`${domain.id}-title`}
    >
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
        {!!domain.summary.classifications.length && (
          <dl className={styles.classificationCounts} aria-label="Feature Classification counts">
            {domain.summary.classifications.map(({label, count}) => (
              <div key={label}>
                <dt className="roadmap-classification">{label}</dt><Count value={count} />
              </div>
            ))}
          </dl>
        )}
        {!!topics.length && (
          <ul className={styles.topics} data-pagefind-ignore>
            {topics.map(({label, feature}) => (
              <li key={label}>{label} <a href={`#${feature.id}`}>{feature.name}</a>.</li>
            ))}
          </ul>
        )}
      </motion.header>
      <div className={styles.inventory}>
        <ul>
          <AnimatePresence initial={false} mode="popLayout">
            {features.map((feature) => (
              <Feature
                key={feature.id}
                feature={feature}
                references={references[feature.id]}
                openDetails={expanded.has(feature.id)}
                onToggle={onToggle}
              />
            ))}
          </AnimatePresence>
        </ul>
        {!features.length && (
          <p className={styles.empty}>No matching capabilities in this domain.</p>
        )}
      </div>
    </motion.section>
  );
}

// Layout offsets ignore temporary transforms during chapter animations.
function layoutTop(element) {
  let top = 0;
  for (let node = element; node; node = node.offsetParent) {
    top += node.offsetTop;
  }
  return top;
}

export default function Roadmap({
  children, content, hash, retrievedAt, liveEndpoint = '', references = {},
}) {
  const scrollAnchor = React.useRef(null);
  const beforeChange = React.useCallback(() => {
    scrollAnchor.current = [...document.querySelectorAll('[data-roadmap-entry]')]
        .map((element) => ({id: element.id, top: element.getBoundingClientRect().top}))
        .filter(({top}) => top >= 100 && top < window.innerHeight);
  }, []);
  const {snapshot, state, refresh} = useLiveRoadmap(
      liveEndpoint, {content, hash, retrievedAt}, beforeChange);
  const {domains, summary} = snapshot.content;
  const sections = React.useMemo(() => [
    ['Priorities', '#direction-heading'],
    ['Overview', '#tracked-heading'],
    ...domains.map(({title, id}) => [title, `#${id}`]),
  ], [domains]);
  const domainsRef = React.useRef(domains);
  const [expanded, setExpanded] = React.useState(new Set());
  const onToggle = React.useCallback((id, open) => {
    setExpanded((previous) => {
      if (previous.has(id) === open) {
        return previous;
      }
      const next = new Set(previous);
      if (open) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  }, []);
  const [query, setQuery] = React.useState('');
  const [stage, setStage] = React.useState('');
  const [classification, setClassification] = React.useState('');
  const [ready, setReady] = React.useState(false);
  const [activeSection, setActiveSection] = React.useState('');
  const [anchor, setAnchor] = React.useState(null);
  const reduced = useReducedMotion();

  React.useLayoutEffect(() => {
    domainsRef.current = domains;
    const anchors = scrollAnchor.current;
    scrollAnchor.current = null;
    for (const {id, top} of anchors ?? []) {
      const target = document.getElementById(id);
      if (target?.hasAttribute('data-roadmap-entry')) {
        window.scrollTo({top: layoutTop(target) - top, behavior: 'instant'});
        break;
      }
    }
  }, [domains]);

  React.useEffect(() => {
    function followLink(event) {
      const id = window.location.hash.slice(1);
      const domain = domainsRef.current.find((entry) =>
        entry.id === id || entry.features.some((feature) => feature.id === id));
      if (!domain) {
        return;
      }
      const hiddenByFilters = !document.getElementById(id);
      if (hiddenByFilters) {
        setQuery('');
        setStage('');
        setClassification('');
      }
      setAnchor({id, hiddenByFilters, initial: !event});
    }
    setReady(true);
    followLink();
    window.addEventListener('hashchange', followLink);
    return () => window.removeEventListener('hashchange', followLink);
  }, []);

  React.useEffect(() => {
    if (!anchor) {
      return;
    }
    const target = document.getElementById(anchor.id);
    const details = target?.querySelector(':scope > details');
    if (details) {
      details.open = true;
    }
    if (anchor.initial && target) {
      // Controls and web fonts change the height above deep links on first load.
      let cancelled = false;
      document.fonts.ready.then(() => {
        if (!cancelled && window.location.hash === '#' + anchor.id) {
          const margin = parseFloat(getComputedStyle(target).scrollMarginTop);
          window.scrollTo({top: layoutTop(target) - margin, behavior: 'instant'});
        }
      });
      return () => {
        cancelled = true;
      };
    } else if (anchor.hiddenByFilters) {
      target?.scrollIntoView();
    }
  }, [anchor]);

  const terms = query.toLowerCase().trim().split(/\s+/);
  const observed = summary.statuses.map(({label}) => label);
  const offered = [
    ...knownStatuses,
    ...(content.configuredStatuses ?? []),
    ...(snapshot.content.configuredStatuses ?? []),
    ...observed,
  ];
  const statusOptions = new Map(offered.map((label) => [label.toLowerCase(), label]));
  const activeView = views.find((_, index) => stage === `View:${index}`);
  const chapters = domains.map((domain, position) => ({
    domain, position,
    features: domain.features.filter((feature) => {
      const matches = activeView ?
        activeView.group === statusPresentation(feature.status).group :
        !stage || stage === feature.status.toLowerCase();
      const searchable = [domain.title, ...Object.values(feature)].join(' ').toLowerCase();
      return matches && (!classification || feature.classification === classification) &&
        terms.every((term) => searchable.includes(term));
    }),
  }));
  const originalFeatures = React.useMemo(() => new Map(content.domains.flatMap(
      (domain) => domain.features.map((feature) => [feature.id, feature]))), [content]);
  const verifiedReferences = Object.fromEntries(domains.flatMap(({features}) =>
    features.filter(({id, notes, status}) => references[id] &&
      originalFeatures.get(id)?.notes === notes &&
      originalFeatures.get(id)?.status === status)
        .map(({id}) => [id, references[id]])));
  const results = chapters.reduce((total, chapter) => total + chapter.features.length, 0);

  return (
    <MotionConfig reducedMotion="user">
      <ChapterNav label="Roadmap sections" chapters={sections}
        active={activeSection} onActive={setActiveSection} />
      {children}
      <section aria-labelledby="tracked-heading" className={styles.overview}>
        <div>
          <h2 id="tracked-heading">Development at a glance</h2>
          <p>{domains.length} engineering domains. Completion counts capabilities marked Done.
            Active work includes development, review, and QA pending. See the{' '}
            <a href="/changelog/">changelog</a> for release availability.</p>
          <DeliveryMix {...summary} />
        </div>
        <div>
          <Breakdown {...summary} large />
          <div className={styles.sync} data-pagefind-ignore>
            <span aria-live="polite" data-sync-state={state}>{state}</span>
            {snapshot.retrievedAt && (
              <span>Last successful refresh{' '}
                <time dateTime={snapshot.retrievedAt}>{snapshot.retrievedAt.slice(0, 10)}{' '}
                  {snapshot.retrievedAt.slice(11, 16)} UTC</time>
              </span>
            )}
            {liveEndpoint && ready && (
              <button type="button" onClick={refresh}
                disabled={state === 'Synchronizing' || state === 'Temporarily offline'}>
                Refresh
              </button>
            )}
          </div>
        </div>
      </section>

      <div className={styles.explorer}>
        <aside className={styles.sidebar} data-pagefind-ignore>
          <nav aria-label="Engineering domains">
            <h2>Engineering chapters</h2>
            {chapters.map(({domain, position, features}) => (
              <a
                key={domain.id}
                href={`#${domain.id}`}
                aria-current={activeSection === domain.id ? 'location' : undefined}
              >
                <span>{String(position + 1).padStart(2, '0')}</span>
                <span className={styles.navTitle}>{domain.title}</span>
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
                  {views.map(({label, group}, index) => summary.statuses.some(
                      (entry) => statusPresentation(entry.label).group === group) ||
                      stage === `View:${index}` ?
                    <option key={label} value={`View:${index}`}>{label}</option>
                    : null)}
                  {stage && !activeView && !statusOptions.has(stage) &&
                    <option value={stage}>{stage}</option>}
                  {Array.from(statusOptions, ([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>Feature Classification</span>
                <select value={classification}
                  onChange={(event) => setClassification(event.target.value)}>
                  <option value="">All classifications</option>
                  {classifications.map((label) => <option key={label}>{label}</option>)}
                </select>
              </label>
              <p role="status" className={styles.results}>
                {results ? `${results} of ${summary.total} capabilities` :
                  'No capabilities match. Try a different search or clear the filters.'}
              </p>
            </div>
          )}
          <motion.div
            key={`${stage}|${classification}`}
            initial={false}
            animate={reduced ? undefined : {opacity: [0.65, 1]}}
            transition={{duration: 0.2}}
          >
            {chapters.map((chapter) => (
              <Chapter
                key={chapter.domain.id}
                {...chapter}
                references={verifiedReferences}
                expanded={expanded}
                onToggle={onToggle}
              />
            ))}
          </motion.div>
        </div>
      </div>
    </MotionConfig>
  );
}
