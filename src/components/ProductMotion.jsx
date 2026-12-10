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
