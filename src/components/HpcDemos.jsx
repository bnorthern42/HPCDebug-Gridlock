import * as React from 'react';
import * as Icons from 'lucide-react';
import {
  AnimatePresence,
  motion,
  MotionConfig,
  useInView,
} from 'motion/react';

import styles from './HpcDemos.module.css';

const EASE = [0.22, 1, 0.36, 1];

const MPI_STEPS = [
  {
    label: 'Initialized',
    line: 20,
    call: 'MPI_Comm_rank(MPI_COMM_WORLD, &rank)',
    ranks: [
      {id: 0, state: 'READY', pc: '0x401128', waitOn: null},
      {id: 1, state: 'READY', pc: '0x401128', waitOn: null},
      {id: 2, state: 'READY', pc: '0x401128', waitOn: null},
      {id: 3, state: 'READY', pc: '0x401128', waitOn: null},
      {id: 4, state: 'READY', pc: '0x401128', waitOn: null},
      {id: 5, state: 'READY', pc: '0x401128', waitOn: null},
      {id: 6, state: 'READY', pc: '0x401128', waitOn: null},
      {id: 7, state: 'READY', pc: '0x401128', waitOn: null},
    ],
    deadlock: false,
  },
  {
    label: 'Buffer Allocation',
    line: 29,
    call: 'std::vector<int> send_buf(16384, rank * 10 + 1)',
    ranks: [
      {id: 0, state: 'STEPPED', pc: '0x401164', waitOn: null},
      {id: 1, state: 'STEPPED', pc: '0x401164', waitOn: null},
      {id: 2, state: 'STEPPED', pc: '0x401164', waitOn: null},
      {id: 3, state: 'STEPPED', pc: '0x401164', waitOn: null},
      {id: 4, state: 'STEPPED', pc: '0x401164', waitOn: null},
      {id: 5, state: 'STEPPED', pc: '0x401164', waitOn: null},
      {id: 6, state: 'STEPPED', pc: '0x401164', waitOn: null},
      {id: 7, state: 'STEPPED', pc: '0x401164', waitOn: null},
    ],
    deadlock: false,
  },
  {
    label: 'Blocking Send',
    line: 34,
    call: 'MPI_Send(send_buf.data(), 16384, MPI_INT, next_rank, 100)',
    ranks: [
      {id: 0, state: 'BLOCKED', pc: '0x4011b0', waitOn: 1},
      {id: 1, state: 'BLOCKED', pc: '0x4011b0', waitOn: 2},
      {id: 2, state: 'BLOCKED', pc: '0x4011b0', waitOn: 3},
      {id: 3, state: 'BLOCKED', pc: '0x4011b0', waitOn: 4},
      {id: 4, state: 'BLOCKED', pc: '0x4011b0', waitOn: 5},
      {id: 5, state: 'BLOCKED', pc: '0x4011b0', waitOn: 6},
      {id: 6, state: 'BLOCKED', pc: '0x4011b0', waitOn: 7},
      {id: 7, state: 'BLOCKED', pc: '0x4011b0', waitOn: 0},
    ],
    deadlock: false,
  },
  {
    label: 'Circular Wait Detected',
    line: 34,
    call: 'Cycle: R0 → R1 → R2 → R3 → R4 → R5 → R6 → R7 → R0',
    ranks: [
      {id: 0, state: 'DEADLOCK', pc: '0x4011b0', waitOn: 1},
      {id: 1, state: 'DEADLOCK', pc: '0x4011b0', waitOn: 2},
      {id: 2, state: 'DEADLOCK', pc: '0x4011b0', waitOn: 3},
      {id: 3, state: 'DEADLOCK', pc: '0x4011b0', waitOn: 4},
      {id: 4, state: 'DEADLOCK', pc: '0x4011b0', waitOn: 5},
      {id: 5, state: 'DEADLOCK', pc: '0x4011b0', waitOn: 6},
      {id: 6, state: 'DEADLOCK', pc: '0x4011b0', waitOn: 7},
      {id: 7, state: 'DEADLOCK', pc: '0x4011b0', waitOn: 0},
    ],
    deadlock: true,
  },
];

const RING_COORDS = [
  {x: 110, y: 24},
  {x: 171, y: 49},
  {x: 196, y: 110},
  {x: 171, y: 171},
  {x: 110, y: 196},
  {x: 49, y: 171},
  {x: 24, y: 110},
  {x: 49, y: 49},
];

export function MpiDeadlockDemo() {
  const containerRef = React.useRef(null);
  const inView = useInView(containerRef, {amount: 0.2});
  const [stepIndex, setStepIndex] = React.useState(0);
  const [selectedRank, setSelectedRank] = React.useState(0);
  const [playing, setPlaying] = React.useState(true);

  React.useEffect(() => {
    if (!inView || !playing) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      setStepIndex((prev) => (prev + 1) % MPI_STEPS.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [inView, playing]);

  const current = MPI_STEPS[stepIndex];
  const activeRank = current.ranks[selectedRank];

  function handleStep() {
    setPlaying(false);
    setStepIndex((prev) => (prev + 1) % MPI_STEPS.length);
  }

  function handleDeadlock() {
    setPlaying(false);
    setStepIndex(MPI_STEPS.length - 1);
  }

  function handleReset() {
    setPlaying(false);
    setStepIndex(0);
  }

  return (
    <MotionConfig reducedMotion="user">
      <div ref={containerRef} className={styles.demoPanel}>
        <div className={styles.demoHeader}>
          <div className={styles.demoTitleGroup}>
            <span className={styles.demoTag}>
              Interactive simulation · Illustrative model
            </span>
            <span className={styles.demoFilename}>
              deadlock_ring.cpp · line {current.line}
            </span>
          </div>
          <div className={styles.demoControls}>
            <button
              type="button"
              className={styles.ctrlBtn}
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? 'Pause simulation' : 'Play simulation'}
            >
              {playing ?
                <Icons.Pause size={13} aria-hidden="true" /> :
                <Icons.Play size={13} aria-hidden="true" />}
              {playing ? 'Pause' : 'Auto'}
            </button>
            <button
              type="button"
              className={styles.ctrlBtn}
              onClick={handleStep}
            >
              <Icons.StepForward size={13} aria-hidden="true" />
              Step All
            </button>
            <button
              type="button"
              className={styles.ctrlBtn}
              onClick={handleDeadlock}
            >
              Deadlock
            </button>
            <button
              type="button"
              className={styles.ctrlBtn}
              onClick={handleReset}
              aria-label="Reset simulation"
            >
              <Icons.RotateCcw size={13} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className={styles.mpiBody}>
          <div className={styles.rankGrid} role="list" aria-label="MPI ranks">
            {current.ranks.map((rank) => {
              const isSelected = rank.id === selectedRank;
              return (
                <button
                  key={rank.id}
                  type="button"
                  role="listitem"
                  className={`${styles.rankTile} ${
                    isSelected ? styles.rankTileSelected : ''
                  } ${
                    rank.state === 'DEADLOCK' ? styles.rankTileDeadlock : ''
                  } ${
                    rank.state === 'BLOCKED' ? styles.rankTileBlocked : ''
                  }`}
                  onClick={() => setSelectedRank(rank.id)}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="active-rank-outline"
                      className={styles.rankActiveRing}
                      transition={{type: 'spring', stiffness: 360, damping: 32}}
                    />
                  )}
                  <div className={styles.rankRow}>
                    <span className={styles.rankId}>Rank {rank.id}</span>
                    <span className={styles.rankState}>{rank.state}</span>
                  </div>
                  <div className={styles.rankMeta}>
                    <span>{rank.pc}</span>
                    <span>
                      {rank.waitOn !== null ? `→ R${rank.waitOn}` : 'local'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className={styles.ringGraphWrap}>
            <svg
              viewBox="0 0 220 220"
              className={styles.ringSvg}
              role="img"
              aria-label="MPI rank wait dependency ring"
            >
              <circle
                cx="110"
                cy="110"
                r="86"
                fill="none"
                stroke="var(--border)"
                strokeDasharray="3 4"
              />
              {current.ranks.map((rank) => {
                if (rank.waitOn === null) {
                  return null;
                }
                const from = RING_COORDS[rank.id];
                const to = RING_COORDS[rank.waitOn];
                return (
                  <motion.line
                    key={`edge-${rank.id}`}
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke={
                      current.deadlock ? 'var(--rose)' : 'var(--amber)'
                    }
                    strokeWidth={rank.id === selectedRank ? 2.4 : 1.5}
                    initial={{pathLength: 0, opacity: 0}}
                    animate={{pathLength: 1, opacity: 0.9}}
                    transition={{duration: 0.35, ease: EASE}}
                  />
                );
              })}
              {RING_COORDS.map((pt, idx) => {
                const isSelected = idx === selectedRank;
                const isDeadlock = current.deadlock;
                return (
                  <g
                    key={`node-${idx}`}
                    className={styles.svgNode}
                    onClick={() => setSelectedRank(idx)}
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 15 : 12}
                      fill="var(--surface-elevated)"
                      stroke={
                        isDeadlock ?
                          'var(--rose)' :
                          isSelected ?
                            'var(--accent)' :
                            'var(--border-strong)'
                      }
                      strokeWidth={isSelected ? 2 : 1.25}
                    />
                    <text
                      x={pt.x}
                      y={pt.y + 3.5}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontFamily="var(--mono)"
                      fill="var(--ink)"
                    >
                      R{idx}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <div className={styles.demoFooter}>
          <div className={styles.statusLine}>
            <span
              className={`${styles.stateBadge} ${
                current.deadlock ? styles.stateBadgeError : ''
              }`}
            >
              {current.label}
            </span>
            <code className={styles.callCode}>{current.call}</code>
          </div>
          <span className={styles.inspectorHint}>
            Selected: Rank {activeRank.id} · PC {activeRank.pc}
          </span>
        </div>
      </div>
    </MotionConfig>
  );
}

const RANK_DIFF_DATA = {
  rank3: {
    label: 'Rank 3',
    divergenceCount: 2,
    note: 'Ghost halo drift at row 0, col 4–5',
    cells: [
      [18, 22, 31, 44, 96, 98],
      [20, 34, 48, 56, 61, 42],
      [19, 41, 68, 72, 58, 35],
      [16, 36, 62, 65, 49, 28],
    ],
    anomalies: new Set(['0-4', '0-5']),
    hexRows: [
      {addr: '0x00400540', base: '00 00 90 41 00 00 b0 41', cmp: '00 00 90 41 00 00 b0 41', diff: false},
      {addr: '0x00400548', base: '00 00 f8 41 00 00 30 42', cmp: '00 00 c0 42 00 00 c4 42', diff: true},
      {addr: '0x00400550', base: '00 00 a0 41 00 00 08 42', cmp: '00 00 a0 41 00 00 08 42', diff: false},
    ],
  },
  rank5: {
    label: 'Rank 5',
    divergenceCount: 3,
    note: 'Unnormalized boundary at row 3, col 1–3',
    cells: [
      [18, 22, 31, 44, 38, 26],
      [20, 34, 48, 56, 52, 34],
      [19, 41, 68, 72, 58, 35],
      [16, 94, 99, 92, 49, 28],
    ],
    anomalies: new Set(['3-1', '3-2', '3-3']),
    hexRows: [
      {addr: '0x00400540', base: '00 00 90 41 00 00 b0 41', cmp: '00 00 90 41 00 00 b0 41', diff: false},
      {addr: '0x00400548', base: '00 00 f8 41 00 00 30 42', cmp: '00 00 f8 41 00 00 30 42', diff: false},
      {addr: '0x00400550', base: '00 00 10 42 00 00 78 42', cmp: '00 00 bc 42 00 00 c6 42', diff: true},
    ],
  },
  rank7: {
    label: 'Rank 7',
    divergenceCount: 1,
    note: 'Single NaN injection at row 1, col 2',
    cells: [
      [18, 22, 31, 44, 38, 26],
      [20, 34, -1, 56, 52, 34],
      [19, 41, 68, 72, 58, 35],
      [16, 36, 62, 65, 49, 28],
    ],
    anomalies: new Set(['1-2']),
    hexRows: [
      {addr: '0x00400540', base: '00 00 90 41 00 00 b0 41', cmp: '00 00 90 41 00 00 b0 41', diff: false},
      {addr: '0x00400548', base: '00 00 40 42 00 00 60 42', cmp: '00 00 c0 7f 00 00 60 42', diff: true},
      {addr: '0x00400550', base: '00 00 a0 41 00 00 08 42', cmp: '00 00 a0 41 00 00 08 42', diff: false},
    ],
  },
};

export function ArrayMemoryDiffDemo() {
  const [target, setTarget] = React.useState('rank3');
  const data = RANK_DIFF_DATA[target];

  return (
    <MotionConfig reducedMotion="user">
      <div className={styles.demoPanel}>
        <div className={styles.demoHeader}>
          <div className={styles.demoTitleGroup}>
            <span className={styles.demoTag}>
              Interactive simulation · Illustrative model
            </span>
            <span className={styles.demoFilename}>
              heat_grid[4][6] · Rank 0 vs {data.label}
            </span>
          </div>
          <div className={styles.segmented} role="tablist" aria-label="Compare rank">
            {Object.entries(RANK_DIFF_DATA).map(([key, item]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={target === key}
                className={`${styles.segBtn} ${
                  target === key ? styles.segBtnActive : ''
                }`}
                onClick={() => setTarget(key)}
              >
                {target === key && (
                  <motion.span
                    layoutId="rank-diff-pill"
                    className={styles.segPill}
                    transition={{type: 'spring', stiffness: 400, damping: 34}}
                  />
                )}
                <span className={styles.segLabel}>{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className={styles.arrayBody}>
          <div className={styles.heatmapGrid} aria-label="2D scientific array heatmap">
            {data.cells.map((row, rIdx) =>
              row.map((val, cIdx) => {
                const key = `${rIdx}-${cIdx}`;
                const isAnomaly = data.anomalies.has(key);
                const intensity = val < 0 ? 1 : Math.min(1, val / 100);
                return (
                  <motion.div
                    key={key}
                    className={`${styles.heatCell} ${
                      isAnomaly ? styles.heatCellAnomaly : ''
                    }`}
                    animate={{
                      opacity: 0.45 + intensity * 0.55,
                      scale: isAnomaly ? 1.03 : 1,
                    }}
                    transition={{duration: 0.25, ease: EASE}}
                  >
                    {val < 0 ? 'NaN' : val.toFixed(0)}
                  </motion.div>
                );
              }),
            )}
          </div>

          <div className={styles.hexTable}>
            <div className={styles.hexHead}>
              <span>Address</span>
              <span>Rank 0 (Ref)</span>
              <span>{data.label} (Diff)</span>
            </div>
            {data.hexRows.map((row) => (
              <div
                key={row.addr}
                className={`${styles.hexRow} ${
                  row.diff ? styles.hexRowDiff : ''
                }`}
              >
                <span className={styles.hexAddr}>{row.addr}</span>
                <span>{row.base}</span>
                <span>{row.cmp}</span>
              </div>
            ))}
          </div>
        </div>

        <div className={styles.demoFooter}>
          <span className={styles.stateBadge}>
            {data.divergenceCount} divergent {data.divergenceCount === 1 ? 'cell' : 'cells'}
          </span>
          <span className={styles.inspectorHint}>{data.note}</span>
        </div>
      </div>
    </MotionConfig>
  );
}

const WORKBENCH_TABS = [
  {
    id: 'workspace',
    label: 'Source & Disassembly',
    title: 'Synchronized source, x86_64 assembly, and memory',
    description:
      'Step C, C++, and Fortran targets with live register state, variable inspection, and side-by-side disassembly in a single native Qt workspace.',
    href: '/docs/latest/user-manual-ui-and-debugging/',
    linkLabel: 'User manual',
    image: '/images/gridlock-workspace.webp',
    alt: 'GridLock main workspace showing source code, x86_64 disassembly, variable tree, and hex memory dump.',
    kind: 'screenshot',
  },
  {
    id: 'ranks',
    label: 'MPI Server Rack',
    title: 'Inspect every MPI rank without switching windows',
    description:
      'Monitor running, stopped, and blocked ranks from a unified Server Rack panel, attach to live mpirun or SLURM jobs, and diagnose circular waits.',
    href: '/docs/latest/server-rack-view/',
    linkLabel: 'Server Rack guide',
    image: '/images/gridlock-ranks.webp',
    alt: 'GridLock Server Rack and multi-rank MPI debugging view.',
    kind: 'screenshot',
  },
  {
    id: 'arrays',
    label: 'Scientific Arrays',
    title: 'Visualize multi-dimensional numerical buffers directly',
    description:
      'Render raw C, C++, and Fortran numerical arrays as interactive heatmaps, inspect struct cache-line layouts, and spot NaN anomalies immediately.',
    href: '/docs/latest/memory-reverse-engineering-and-profiling/',
    linkLabel: 'Memory & array guide',
    image: '/images/gridlock-arrays.webp',
    alt: 'GridLock scientific array visualization and memory inspection view.',
    kind: 'screenshot',
  },
  {
    id: 'plugins',
    label: 'Plugin Architecture',
    title: 'Extend the debugger in C99, C++23, or LuaJIT',
    description:
      'Write custom visualizers, analysis panels, and workflow automations against GridLock’s versioned C99 ABI, C++23 wrapper headers, or live LuaJIT playground.',
    href: '/docs/latest/plugin-api-hub/',
    linkLabel: 'Plugin API hub',
    kind: 'diagram',
  },
];

export function FeatureWorkbench() {
  const [activeId, setActiveId] = React.useState('workspace');
  const active = WORKBENCH_TABS.find((t) => t.id === activeId) ||
    WORKBENCH_TABS[0];

  return (
    <MotionConfig reducedMotion="user">
      <div className={styles.workbench}>
        <div className={styles.workbenchTabs} role="tablist" aria-label="GridLock capabilities">
          {WORKBENCH_TABS.map((tab) => {
            const isActive = tab.id === active.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`${styles.wbTab} ${isActive ? styles.wbTabActive : ''}`}
                onClick={() => setActiveId(tab.id)}
              >
                <span>{tab.label}</span>
                {isActive && (
                  <motion.span
                    layoutId="workbench-tab-underline"
                    className={styles.wbUnderline}
                    transition={{type: 'spring', stiffness: 380, damping: 32}}
                  />
                )}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={active.id}
            className={styles.wbStage}
            initial={{opacity: 0, y: 8}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -6}}
            transition={{duration: 0.22, ease: EASE}}
          >
            <div className={styles.wbInfo}>
              <h3>{active.title}</h3>
              <p>{active.description}</p>
              <a className={styles.wbLink} href={active.href}>
                {active.linkLabel}
                <Icons.ArrowRight size={14} aria-hidden="true" />
              </a>
            </div>

            <div className={styles.wbMedia}>
              {active.kind === 'screenshot' ? (
                <div className={styles.wbImageFrame}>
                  <img
                    src={active.image}
                    alt={active.alt}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              ) : (
                <div className={styles.pluginDiagram}>
                  <div className={styles.pluginTag}>
                    Illustrative architecture diagram · Verified GridLock plugin host
                  </div>
                  <div className={styles.pluginLayers}>
                    <div className={styles.pluginNode}>
                      <span className={styles.pluginBadge}>C99 ABI</span>
                      <strong>Stable binary plugin boundary</strong>
                      <code>gridlock_plugin_abi.h</code>
                    </div>
                    <div className={styles.pluginNode}>
                      <span className={styles.pluginBadge}>C++23 SDK</span>
                      <strong>Type-safe native extensions</strong>
                      <code>gridlock::plugin::HostContext</code>
                    </div>
                    <div className={styles.pluginNode}>
                      <span className={styles.pluginBadge}>Lua / LuaJIT</span>
                      <strong>Live scripting &amp; 2D canvas panels</strong>
                      <code>on_rank_stop(ctx, rank)</code>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
