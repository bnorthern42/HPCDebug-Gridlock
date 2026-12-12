import {motion, useReducedMotion, useScroll, useTransform} from 'motion/react';
import {useRef} from 'react';

export function HeroFigure({children}) {
  const target = useRef(null);
  const reduced = useReducedMotion();
  const {scrollYProgress} = useScroll({
    target,
    offset: ['start start', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [0, 16]);
  const rotateX = useTransform(scrollYProgress, [0, 1], [0, 1.2]);

  return (
    <div className="hero-perspective" ref={target}>
      <motion.div style={reduced ? undefined : {y, rotateX}}>
        {children}
      </motion.div>
    </div>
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
