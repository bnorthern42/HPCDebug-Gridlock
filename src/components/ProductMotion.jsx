import {motion, useReducedMotion, useScroll, useTransform} from 'motion/react';
import {useRef} from 'react';

const easing = [0.22, 1, 0.36, 1];

export function HeroFigure({children}) {
  const target = useRef(null);
  const reduced = useReducedMotion();
  const {scrollYProgress} = useScroll({
    target,
    offset: ['start start', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [0, 42]);
  const rotateX = useTransform(scrollYProgress, [0, 1], [0, 5]);

  return (
    <div className="hero-perspective" ref={target}>
      <motion.div style={reduced ? undefined : {y, rotateX}}>
        {children}
      </motion.div>
    </div>
  );
}

export function ProductReveal({children}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={false}
      whileInView={reduced ? undefined : {y: [16, 0], opacity: [0.72, 1]}}
      viewport={{once: true, amount: 0.2}}
      transition={{duration: 0.55, ease: easing}}
    >
      {children}
    </motion.div>
  );
}

export function ChapterProgress() {
  const reduced = useReducedMotion();
  const {scrollYProgress} = useScroll();
  return (
    <motion.span
      className="chapter-progress"
      aria-hidden="true"
      style={reduced ? undefined : {scaleX: scrollYProgress}}
    />
  );
}

export function ChapterImage({children}) {
  const target = useRef(null);
  const reduced = useReducedMotion();
  const {scrollYProgress} = useScroll({
    target,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 0.55, 1], [26, 0, -18]);
  const scale = useTransform(scrollYProgress, [0, 0.55, 1], [0.96, 1, 0.985]);
  const clipPath = useTransform(scrollYProgress, [0, 0.46], [
    'inset(14% 0 0 0)', 'inset(0% 0 0 0)',
  ]);
  return (
    <div ref={target} className="chapter-motion">
      <motion.div style={reduced ? undefined : {y, scale, clipPath}}>
        {children}
      </motion.div>
    </div>
  );
}

export function ArchitectureDiagram() {
  const reduced = useReducedMotion();
  const routes = ['M260 82 V130 H111 V171', 'M260 82 V171',
    'M260 130 H409 V171'];
  const nodes = [
    {x: 111, label: 'GDB/MI3'},
    {x: 260, label: 'LLDB-DAP'},
    {x: 409, label: 'Plugin host'},
  ];
  return (
    <svg viewBox="0 0 520 256" className="architecture-diagram" role="img"
      aria-label="GridLock’s Qt 6 workspace connects to GDB/MI3, LLDB-DAP, and the plugin host">
      <rect x="154" y="24" width="212" height="58" rx="3" />
      <text x="260" y="54">Qt 6 workspace</text>
      {routes.map((route, index) => (
        <motion.path key={route} d={route} initial={false}
          whileInView={reduced ? undefined : {pathLength: [0, 1]}}
          viewport={{once: true}}
          transition={{duration: 0.76, delay: index * 0.08, ease: easing}} />
      ))}
      {nodes.map(({x, label}) => (
        <g key={label}>
          <rect x={x - 63} y="171" width="126" height="52" rx="3" />
          <text x={x} y="198">{label}</text>
        </g>
      ))}
    </svg>
  );
}
