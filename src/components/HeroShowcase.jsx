import * as Icons from 'lucide-react';
import {motion, MotionConfig} from 'motion/react';

import styles from './HeroShowcase.module.css';

const EASE = [0.22, 1, 0.36, 1];

export default function HeroShowcase({
  screenshotSrc,
  screenshotAlt,
  screenshotWidth,
  screenshotHeight,
}) {
  return (
    <MotionConfig reducedMotion="user">
      <section className={styles.hero}>
        <div className={styles.ambientGlow} aria-hidden="true" />
        <div className={styles.ambientGrid} aria-hidden="true" />

        <div className={`shell-wide ${styles.inner}`}>
          <div className={styles.copy}>
            <motion.h1
              className={styles.title}
              initial={{opacity: 0, y: 12}}
              animate={{opacity: 1, y: 0}}
              transition={{duration: 0.45, ease: EASE}}
            >
              Debug parallel programs.
            </motion.h1>

            <motion.p
              className={styles.lead}
              initial={{opacity: 0, y: 12}}
              animate={{opacity: 1, y: 0}}
              transition={{duration: 0.45, delay: 0.06, ease: EASE}}
            >
              GridLock is a native Linux IDE and debugger for C, C++, and
              Fortran. Step synchronized MPI ranks, inspect OpenMP thread
              teams, and move from source to disassembly and memory in one
              workspace.
            </motion.p>

            <motion.div
              className={styles.actions}
              initial={{opacity: 0, y: 10}}
              animate={{opacity: 1, y: 0}}
              transition={{duration: 0.45, delay: 0.12, ease: EASE}}
            >
              <a className="button primary" href="/download/">
                <Icons.Download size={15} aria-hidden="true" />
                Download GridLock
              </a>
              <a className="button" href="/docs/">
                Documentation
                <Icons.ArrowRight size={15} aria-hidden="true" />
              </a>
              <a className={styles.inlineLink} href="/docs/nightly/api/">
                C++ API Reference
                <Icons.ArrowUpRight size={13} aria-hidden="true" />
              </a>
            </motion.div>

            <motion.p
              className={styles.meta}
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              transition={{duration: 0.45, delay: 0.18, ease: EASE}}
            >
              <span>Linux x86_64</span>
              <span aria-hidden="true">·</span>
              <span>MPI &amp; OpenMP (OMPD)</span>
              <span aria-hidden="true">·</span>
              <span>MIT License</span>
            </motion.p>
          </div>

          <div className={styles.stagePerspective}>
            <motion.figure
              className={styles.windowFrame}
              initial={{opacity: 0, y: 24, rotateX: 5, scale: 0.985}}
              animate={{opacity: 1, y: 0, rotateX: 0, scale: 1}}
              transition={{
                type: 'spring',
                stiffness: 170,
                damping: 26,
                mass: 0.9,
                delay: 0.14,
              }}
            >
              <div className={styles.topEdgeLight} aria-hidden="true" />
              <div className={styles.windowChrome} aria-hidden="true">
                <div className={styles.chromeDots}>
                  <span />
                  <span />
                  <span />
                </div>
                <div className={styles.chromeTitle}>
                  gridlock · deadlock_ring.cpp · MPI np=8 · x86_64
                </div>
                <div className={styles.chromeStatus}>
                  <span className={styles.statusDot} />
                  Actual IDE capture
                </div>
              </div>
              <div className={styles.imageWrap}>
                <img
                  src={screenshotSrc}
                  alt={screenshotAlt}
                  width={screenshotWidth}
                  height={screenshotHeight}
                  loading="eager"
                  decoding="async"
                />
              </div>
              <figcaption className={styles.caption}>
                <span>
                  GridLock workspace — MPI source, x86_64 disassembly,
                  variables, and hex memory view
                </span>
                <a href="/docs/latest/gallery/">
                  View gallery
                  <Icons.ArrowRight size={12} aria-hidden="true" />
                </a>
              </figcaption>
            </motion.figure>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
