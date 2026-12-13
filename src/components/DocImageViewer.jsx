import * as React from 'react';
import * as Icons from 'lucide-react';
import {AnimatePresence, motion, MotionConfig} from 'motion/react';

import styles from './DocImageViewer.module.css';

const MIN_SCREENSHOT_WIDTH = 260;
const MIN_SCREENSHOT_HEIGHT = 180;
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 5;

const EXPAND_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" ' +
  'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<polyline points="15 3 21 3 21 9"></polyline>' +
  '<polyline points="9 21 3 21 3 15"></polyline>' +
  '<line x1="21" x2="14" y1="3" y2="10"></line>' +
  '<line x1="3" x2="10" y1="21" y2="14"></line></svg>';

function clampZoom(value) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
}

function isImageLink(anchor, imgSrc) {
  if (!anchor) {
    return false;
  }
  const href = anchor.getAttribute('href') || '';
  if (!href) {
    return false;
  }
  if (href === imgSrc) {
    return true;
  }
  return /\.(png|jpe?g|webp|gif|avif|svg)(\?.*)?$/i.test(href);
}

function extractCaption(img) {
  const figure = img.closest('figure');
  if (figure) {
    const figcaption = figure.querySelector('figcaption');
    if (figcaption && figcaption.textContent?.trim()) {
      return figcaption.textContent.trim();
    }
  }
  return img.getAttribute('alt')?.trim() || '';
}

export default function DocImageViewer() {
  const [active, setActive] = React.useState(null);
  const [zoom, setZoom] = React.useState(1);
  const [mode, setMode] = React.useState('fit');
  const [offset, setOffset] = React.useState({x: 0, y: 0});
  const [dragging, setDragging] = React.useState(false);
  const [isFullscreen, setIsFullscreen] = React.useState(false);

  const dialogRef = React.useRef(null);
  const stageRef = React.useRef(null);
  const imgRef = React.useRef(null);
  const closeBtnRef = React.useRef(null);
  const triggerRef = React.useRef(null);

  const pointersRef = React.useRef(new Map());
  const dragOriginRef = React.useRef(null);
  const pinchOriginRef = React.useRef(null);

  const openViewer = React.useCallback((img, triggerEl, original) => {
    triggerRef.current = triggerEl || img;
    setActive({
      src: original || img.currentSrc || img.src,
      alt: img.getAttribute('alt') || 'Documentation screenshot',
      caption: extractCaption(img),
      naturalWidth: original ? 0 : img.naturalWidth || img.width || 0,
      naturalHeight: original ? 0 : img.naturalHeight || img.height || 0,
    });
    setZoom(1);
    setMode('fit');
    setOffset({x: 0, y: 0});
  }, []);

  const closeViewer = React.useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    setActive(null);
    window.requestAnimationFrame(() => {
      triggerRef.current?.focus();
    });
  }, []);

  const computeActualScale = React.useCallback(() => {
    const stage = stageRef.current;
    const imgEl = imgRef.current;
    if (!stage || !imgEl || !imgEl.naturalWidth) {
      return 1;
    }
    const baseWidth = imgEl.clientWidth || imgEl.naturalWidth;
    if (!baseWidth) {
      return 1;
    }
    return clampZoom(imgEl.naturalWidth / baseWidth);
  }, []);

  const setFitMode = React.useCallback(() => {
    setMode('fit');
    setZoom(1);
    setOffset({x: 0, y: 0});
  }, []);

  const setActualMode = React.useCallback(() => {
    const scale = computeActualScale();
    setMode('actual');
    setZoom(scale);
    setOffset({x: 0, y: 0});
  }, [computeActualScale]);

  const zoomBy = React.useCallback((delta) => {
    setMode('custom');
    setZoom((prev) => {
      const next = clampZoom(Number((prev + delta).toFixed(2)));
      if (next <= 1) {
        setOffset({x: 0, y: 0});
      }
      return next;
    });
  }, []);

  const toggleFullscreen = React.useCallback(() => {
    if (!dialogRef.current) {
      return;
    }
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (dialogRef.current.requestFullscreen) {
      dialogRef.current.requestFullscreen().catch(() => {});
    }
  }, []);

  React.useEffect(() => {
    function inspectScreenshot(event) {
      if (event.defaultPrevented || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const link = event.target.closest('a[data-screenshot-original]');
      const img = link?.querySelector('img');
      if (img) {
        event.preventDefault();
        openViewer(img, link, link.href);
      }
    }
    document.addEventListener('click', inspectScreenshot);
    return () => document.removeEventListener('click', inspectScreenshot);
  }, [openViewer]);

  // Progressively enhance documentation screenshots in .docs-article or Starlight
  React.useEffect(() => {
    const article = document.querySelector('.docs-article, .sl-markdown-content');
    if (!article) {
      return undefined;
    }
    const cleanups = [];

    function enhanceImage(img) {
      if (
        img.dataset.viewerEnhanced === 'true' ||
        img.dataset.noLightbox === 'true'
      ) {
        return;
      }
      if (
        img.naturalWidth < MIN_SCREENSHOT_WIDTH &&
        img.naturalHeight < MIN_SCREENSHOT_HEIGHT
      ) {
        return;
      }
      const parentAnchor = img.closest('a');
      if (parentAnchor && !isImageLink(parentAnchor, img.getAttribute('src'))) {
        return;
      }

      img.dataset.viewerEnhanced = 'true';

      const host = document.createElement('span');
      host.className = 'doc-screenshot-host';

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'doc-screenshot-expand';
      const label = img.getAttribute('alt')?.trim() || 'screenshot';
      button.setAttribute('aria-label', `Inspect full resolution: ${label}`);
      button.innerHTML = `${EXPAND_SVG}<span>Inspect</span>`;

      const targetNode = parentAnchor || img;
      const parent = targetNode.parentNode;
      if (!parent) {
        return;
      }
      parent.insertBefore(host, targetNode);
      host.appendChild(targetNode);
      host.appendChild(button);

      function handleActivate(event) {
        event.preventDefault();
        openViewer(img, button);
      }

      img.addEventListener('click', handleActivate);
      button.addEventListener('click', handleActivate);
      if (parentAnchor) {
        parentAnchor.addEventListener('click', handleActivate);
      }

      cleanups.push(() => {
        img.removeEventListener('click', handleActivate);
        button.removeEventListener('click', handleActivate);
        if (parentAnchor) {
          parentAnchor.removeEventListener('click', handleActivate);
        }
      });
    }

    const images = Array.from(article.querySelectorAll('img'));
    for (const img of images) {
      if (img.complete && img.naturalWidth > 0) {
        enhanceImage(img);
      } else {
        const onLoad = () => enhanceImage(img);
        img.addEventListener('load', onLoad, {once: true});
        cleanups.push(() => img.removeEventListener('load', onLoad));
      }
    }

    return () => {
      for (const cleanup of cleanups) {
        cleanup();
      }
    };
  }, [openViewer]);

  // Body scroll lock, focus, keyboard shortcuts, and fullscreen state
  React.useEffect(() => {
    if (!active) {
      return undefined;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    window.requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeViewer();
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        zoomBy(0.35);
      } else if (event.key === '-' || event.key === '_') {
        event.preventDefault();
        zoomBy(-0.35);
      } else if (event.key === '0') {
        event.preventDefault();
        setFitMode();
      } else if (event.key === '1') {
        event.preventDefault();
        setActualMode();
      } else if (event.key === 'f' || event.key === 'F') {
        event.preventDefault();
        toggleFullscreen();
      }
    }

    function handleFullscreenChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [active, closeViewer, setActualMode, setFitMode, toggleFullscreen, zoomBy]);

  // Non-passive wheel zoom on the stage
  React.useEffect(() => {
    const stage = stageRef.current;
    if (!active || !stage) {
      return undefined;
    }
    function handleWheel(event) {
      event.preventDefault();
      const delta = event.deltaY < 0 ? 0.25 : -0.25;
      zoomBy(delta);
    }
    stage.addEventListener('wheel', handleWheel, {passive: false});
    return () => stage.removeEventListener('wheel', handleWheel);
  }, [active, zoomBy]);

  function handlePointerDown(event) {
    if (event.button !== 0 && event.pointerType === 'mouse') {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    if (pointersRef.current.size === 1) {
      dragOriginRef.current = {
        startX: event.clientX,
        startY: event.clientY,
        offsetX: offset.x,
        offsetY: offset.y,
      };
      setDragging(true);
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchOriginRef.current = {dist, startZoom: zoom};
      dragOriginRef.current = null;
      setDragging(false);
    }
  }

  function handlePointerMove(event) {
    if (!pointersRef.current.has(event.pointerId)) {
      return;
    }
    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    if (pointersRef.current.size === 2 && pinchOriginRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (pinchOriginRef.current.dist > 0) {
        const ratio = dist / pinchOriginRef.current.dist;
        setMode('custom');
        setZoom(clampZoom(pinchOriginRef.current.startZoom * ratio));
      }
      return;
    }

    if (pointersRef.current.size === 1 && dragOriginRef.current && zoom > 1) {
      const dx = event.clientX - dragOriginRef.current.startX;
      const dy = event.clientY - dragOriginRef.current.startY;
      setOffset({
        x: dragOriginRef.current.offsetX + dx,
        y: dragOriginRef.current.offsetY + dy,
      });
    }
  }

  function handlePointerUp(event) {
    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size < 2) {
      pinchOriginRef.current = null;
    }
    if (pointersRef.current.size === 0) {
      dragOriginRef.current = null;
      setDragging(false);
    }
  }

  function handleDoubleClick() {
    if (zoom > 1.05) {
      setFitMode();
    } else {
      const actualScale = computeActualScale();
      setMode('actual');
      setZoom(actualScale > 1.15 ? actualScale : 2);
      setOffset({x: 0, y: 0});
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {active && (
          <motion.div
            ref={dialogRef}
            className={styles.backdrop}
            role="dialog"
            aria-modal="true"
            aria-label={`Image viewer: ${active.alt}`}
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.16, ease: [0.22, 1, 0.36, 1]}}
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                closeViewer();
              }
            }}
          >
            <div className={styles.toolbar}>
              <div className={styles.toolbarGroup}>
                <button
                  type="button"
                  className={`${styles.toolBtn} ${
                    mode === 'fit' ? styles.toolBtnActive : ''
                  }`}
                  onClick={setFitMode}
                >
                  Fit
                </button>
                <button
                  type="button"
                  className={`${styles.toolBtn} ${
                    mode === 'actual' ? styles.toolBtnActive : ''
                  }`}
                  onClick={setActualMode}
                  title="Original 1:1 pixel size (1)"
                >
                  1:1
                </button>
                <span className={styles.divider} aria-hidden="true" />
                <button
                  type="button"
                  className={styles.iconBtn}
                  onClick={() => zoomBy(-0.35)}
                  aria-label="Zoom out"
                  title="Zoom out (-)"
                >
                  <Icons.ZoomOut size={16} aria-hidden="true" />
                </button>
                <span className={styles.zoomReadout} aria-live="polite">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  className={styles.iconBtn}
                  onClick={() => zoomBy(0.35)}
                  aria-label="Zoom in"
                  title="Zoom in (+)"
                >
                  <Icons.ZoomIn size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={styles.iconBtn}
                  onClick={setFitMode}
                  aria-label="Reset zoom"
                  title="Reset zoom (0)"
                >
                  <Icons.RotateCcw size={15} aria-hidden="true" />
                </button>
              </div>

              <div className={styles.toolbarGroup}>
                <button
                  type="button"
                  className={styles.iconBtn}
                  onClick={toggleFullscreen}
                  aria-label={
                    isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'
                  }
                  title="Toggle fullscreen (F)"
                >
                  {isFullscreen ?
                    <Icons.Minimize2 size={15} aria-hidden="true" /> :
                    <Icons.Maximize2 size={15} aria-hidden="true" />}
                </button>
                <a
                  className={styles.toolBtn}
                  href={active.src}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Original
                  <Icons.ExternalLink size={13} aria-hidden="true" />
                </a>
                <button
                  ref={closeBtnRef}
                  type="button"
                  className={styles.closeBtn}
                  onClick={closeViewer}
                  aria-label="Close image viewer"
                  title="Close (Esc)"
                >
                  <Icons.X size={17} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div
              ref={stageRef}
              className={`${styles.stage} ${
                zoom > 1 ?
                  dragging ?
                    styles.stageGrabbing :
                    styles.stageGrab :
                  styles.stageZoomIn
              }`}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onDoubleClick={handleDoubleClick}
              onClick={(event) => {
                if (event.target === event.currentTarget) {
                  closeViewer();
                }
              }}
            >
              <motion.img
                ref={imgRef}
                src={active.src}
                alt={active.alt}
                className={styles.image}
                draggable={false}
                initial={{opacity: 0, scale: 0.96}}
                animate={{opacity: 1, scale: 1}}
                exit={{opacity: 0, scale: 0.97}}
                transition={{duration: 0.18, ease: [0.22, 1, 0.36, 1]}}
                style={{
                  transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${zoom})`,
                }}
              />
            </div>

            <div className={styles.footer}>
              <span className={styles.caption}>
                {active.caption || active.alt}
              </span>
              <span className={styles.meta}>
                {active.naturalWidth > 0 && active.naturalHeight > 0 && (
                  <span>
                    {active.naturalWidth} × {active.naturalHeight} px
                  </span>
                )}
                <span className={styles.hint}>
                  Wheel to zoom · Drag to pan · Double-click 1:1 · Esc to close
                </span>
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
