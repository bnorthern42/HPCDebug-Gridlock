import {motion, MotionConfig} from 'motion/react';

export default function MotionReveal({children, className = '', delay = 0}) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className={className}
        initial={{opacity: 0, y: 18}}
        whileInView={{opacity: 1, y: 0}}
        viewport={{once: true, amount: 0.12}}
        transition={{
          duration: 0.45,
          delay,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}
