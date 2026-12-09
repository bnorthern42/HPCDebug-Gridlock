import * as React from 'react';
import {createPortal} from 'react-dom';
import * as Icons from 'lucide-react';
import {AnimatePresence, motion, MotionConfig} from 'motion/react';

import styles from './MermaidDiagram.module.css';

const MIN_SCALE = 0.25;
const MAX_SCALE = 6;
let renderCounter = 0;

function stripUnsafeDirectives(source) {
  // Prevent imported %%{init:...}%% directives from weakening strict security.
  return String(source || '').replace(/%%\{[\s\S]*?\}%%/g, '').trim();
}

function sanitizeSvgMarkup(rawSvg) {
  const doc = new DOMParser().parseFromString(rawSvg, 'image/svg+xml');
  const svg = doc.querySelector('svg');
  if (!svg || doc.querySelector('parsererror')) {
    return null;
  }
  for (const dangerous of svg.querySelectorAll('script, iframe, object, embed')) {
    dangerous.remove();
  }
  const all = [svg, ...svg.querySelectorAll('*')];
  for (const node of all) {
    for (const attr of [...node.attributes]) {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim().toLowerCase();
      if (name.startsWith('on') ||
          ((name === 'href' || name === 'xlink:href') &&
            val.startsWith('javascript:'))) {
        node.removeAttribute(attr.name);
      }
    }
  }
  return new XMLSerializer().serializeToString(svg);
}

function mermaidThemeConfig(theme) {
  const isDark = theme !== 'light';
  return {
    startOnLoad: false,
    securityLevel: 'strict',
    theme: 'base',
    flowchart: {
      htmlLabels: false,
      useMaxWidth: true,
      padding: 20,
      nodeSpacing: 44,
      rankSpacing: 52,
    },
    sequence: {
      useMaxWidth: true,
      wrap: true,
    },
    themeVariables: isDark ? {
      darkMode: true,
      background: '#0f1014',
      primaryColor: '#1b1d26',
      primaryTextColor: '#f7f8f8',
      primaryBorderColor: '#3a3f55',
      secondaryColor: '#161820',
      secondaryTextColor: '#d0d6e0',
      secondaryBorderColor: '#2d3142',
      tertiaryColor: '#13151c',
      lineColor: '#7b87a8',
      textColor: '#e6eaf2',
      mainBkg: '#1b1d26',
      nodeBorder: '#3a3f55',
      clusterBkg: '#12141b',
      clusterBorder: '#2a2e3e',
      edgeLabelBackground: '#13151c',
      actorBkg: '#1b1d26',
      actorBorder: '#4c5473',
      actorTextColor: '#f7f8f8',
      actorLineColor: '#5d6784',
      signalColor: '#9aa5c4',
      signalTextColor: '#e6eaf2',
      labelBoxBkgColor: '#161822',
      labelBoxBorderColor: '#3a3f55',
      labelTextColor: '#e6eaf2',
      noteBkgColor: '#1e2230',
      noteBorderColor: '#5e6ad2',
      noteTextColor: '#f7f8f8',
      fontFamily: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
      fontSize: '13px',
    } : {
      darkMode: false,
      background: '#ffffff',
      primaryColor: '#f4f5f8',
      primaryTextColor: '#111318',
      primaryBorderColor: '#c9cfdd',
      secondaryColor: '#eceff5',
      secondaryTextColor: '#1f232b',
      secondaryBorderColor: '#d4d9e5',
      tertiaryColor: '#f9fafc',
      lineColor: '#525b70',
      textColor: '#111318',
      mainBkg: '#f4f5f8',
      nodeBorder: '#c9cfdd',
      clusterBkg: '#f8f9fb',
      clusterBorder: '#d7dce6',
      edgeLabelBackground: '#ffffff',
      actorBkg: '#f4f5f8',
      actorBorder: '#9aa3b8',
      actorTextColor: '#111318',
      actorLineColor: '#697388',
      signalColor: '#3b4354',
      signalTextColor: '#111318',
      labelBoxBkgColor: '#f4f5f8',
      labelBoxBorderColor: '#c9cfdd',
      labelTextColor: '#111318',
      noteBkgColor: '#eef0fb',
      noteBorderColor: '#5e6ad2',
      noteTextColor: '#111318',
      fontFamily: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
      fontSize: '13px',
    },
  };
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback.
    }
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(ta);
  return ok;
}

function downloadSvg(svgMarkup, filename = 'diagram.svg') {
  const blob = new Blob([svgMarkup], {type: 'image/svg+xml;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function DiagramModal({svgMarkup, source, onClose}) {
  const dialogRef = React.useRef(null);
  const [scale, setScale] = React.useState(1);
  const [offset, setOffset] = React.useState({x: 0, y: 0});
  const [dragging, setDragging] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const dragStartRef = React.useRef({x: 0, y: 0, ox: 0, oy: 0});
  const pinchRef = React.useRef(null);

  React.useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function onKeyDown(event) {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === '+' || event.key === '=') {
        setScale((s) => Math.min(MAX_SCALE, Number((s * 1.25).toFixed(2))));
      } else if (event.key === '-') {
        setScale((s) => Math.max(MIN_SCALE, Number((s / 1.25).toFixed(2))));
      } else if (event.key === '0') {
        setScale(1);
        setOffset({x: 0, y: 0});
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  function handleWheel(event) {
    event.preventDefault();
    const factor = event.deltaY < 0 ? 1.15 : 1 / 1.15;
    setScale((s) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, Number((s * factor).toFixed(2)))));
  }

  function handlePointerDown(event) {
    if (event.button !== 0) {
      return;
    }
    setDragging(true);
    dragStartRef.current = {
      x: event.clientX,
      y: event.clientY,
      ox: offset.x,
      oy: offset.y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event) {
    if (!dragging) {
      return;
    }
    setOffset({
      x: dragStartRef.current.ox + (event.clientX - dragStartRef.current.x),
      y: dragStartRef.current.oy + (event.clientY - dragStartRef.current.y),
    });
  }

  function handlePointerUp(event) {
    if (!dragging) {
      return;
    }
    setDragging(false);
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore if pointer capture already ended.
    }
  }

  function handleTouchMove(event) {
    if (event.touches.length === 2) {
      const dx = event.touches[0].clientX - event.touches[1].clientX;
      const dy = event.touches[0].clientY - event.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      if (pinchRef.current) {
        const ratio = dist / pinchRef.current.dist;
        setScale(Math.min(MAX_SCALE, Math.max(MIN_SCALE, Number((pinchRef.current.scale * ratio).toFixed(2)))));
      } else {
        pinchRef.current = {dist, scale};
      }
    }
  }

  function handleTouchEnd() {
    pinchRef.current = null;
  }

  async function toggleFullscreen() {
    if (!dialogRef.current) {
      return;
    }
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
    } else {
      await dialogRef.current.requestFullscreen?.().catch(() => {});
    }
  }

  async function handleCopy() {
    const ok = await copyText(source);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <motion.div
      ref={dialogRef}
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-label="Interactive Mermaid diagram viewer"
      initial={{opacity: 0}}
      animate={{opacity: 1}}
      exit={{opacity: 0}}
      transition={{duration: 0.16}}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className={styles.modalToolbar}>
        <span className={styles.zoomReadout}>{Math.round(scale * 100)}%</span>
        <button
          type="button"
          className={styles.toolBtn}
          aria-label="Zoom out"
          onClick={() => setScale((s) => Math.max(MIN_SCALE, Number((s / 1.25).toFixed(2))))}
        >
          <Icons.ZoomOut size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.toolBtn}
          aria-label="Zoom in"
          onClick={() => setScale((s) => Math.min(MAX_SCALE, Number((s * 1.25).toFixed(2))))}
        >
          <Icons.ZoomIn size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.toolBtn}
          aria-label="Fit to viewport"
          onClick={() => {
            setScale(1);
            setOffset({x: 0, y: 0});
          }}
        >
          <Icons.Maximize2 size={15} aria-hidden="true" />
          <span>Fit</span>
        </button>
        <button
          type="button"
          className={styles.toolBtn}
          aria-label="Toggle fullscreen"
          onClick={toggleFullscreen}
        >
          <Icons.Expand size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.toolBtn}
          aria-label="Copy Mermaid source"
          onClick={handleCopy}
        >
          {copied ? <Icons.Check size={15} aria-hidden="true" /> : <Icons.Copy size={15} aria-hidden="true" />}
          <span>{copied ? 'Copied' : 'Source'}</span>
        </button>
        <button
          type="button"
          className={styles.toolBtn}
          aria-label="Download rendered SVG"
          onClick={() => downloadSvg(svgMarkup, 'gridlock-diagram.svg')}
        >
          <Icons.Download size={15} aria-hidden="true" />
          <span>SVG</span>
        </button>
        <button
          type="button"
          className={styles.toolBtn}
          aria-label="Close diagram viewer"
          onClick={onClose}
        >
          <Icons.X size={16} aria-hidden="true" />
        </button>
      </div>

      <div
        className={styles.canvas}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onDoubleClick={() => {
          setScale((s) => (s === 1 ? 2 : 1));
          setOffset({x: 0, y: 0});
        }}
        data-dragging={dragging ? 'true' : 'false'}
      >
        <div
          className={styles.canvasInner}
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
          }}
          dangerouslySetInnerHTML={{__html: svgMarkup}}
        />
      </div>
    </motion.div>
  );
}

export function MermaidDiagram({source, theme, onExpand}) {
  const [svgMarkup, setSvgMarkup] = React.useState(null);
  const [error, setError] = React.useState(null);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    async function render() {
      try {
        const {default: mermaid} = await import('mermaid');
        mermaid.initialize(mermaidThemeConfig(theme));
        const cleanSource = stripUnsafeDirectives(source);
        const id = `gridlock-mmd-${++renderCounter}`;
        const {svg} = await mermaid.render(id, cleanSource);
        const sanitized = sanitizeSvgMarkup(svg);
        if (!sanitized) {
          throw new Error('Generated SVG failed sanitization.');
        }
        if (!cancelled) {
          setSvgMarkup(sanitized);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setSvgMarkup(null);
          setError(err instanceof Error ? err.message : String(err));
        }
      }
    }
    render();
    return () => {
      cancelled = true;
    };
  }, [source, theme]);

  async function handleCopy() {
    const ok = await copyText(source);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  }

  if (error) {
    return (
      <div className={styles.errorBox} role="alert">
        <Icons.AlertTriangle size={16} aria-hidden="true" />
        <span>Mermaid diagram could not be rendered: {error}</span>
      </div>
    );
  }

  if (!svgMarkup) {
    return (
      <div className={styles.loading}>
        <span>Rendering diagram...</span>
      </div>
    );
  }

  return (
    <div className={styles.diagramShell} data-mermaid-rendered="true">
      <div className={styles.inlineToolbar}>
        <button
          type="button"
          className={styles.inlineBtn}
          aria-label="Expand diagram"
          onClick={() => onExpand({svgMarkup, source})}
        >
          <Icons.Maximize2 size={14} aria-hidden="true" />
          <span>Expand</span>
        </button>
        <button
          type="button"
          className={styles.inlineBtn}
          aria-label="Copy Mermaid source"
          onClick={handleCopy}
        >
          {copied ? <Icons.Check size={14} aria-hidden="true" /> : <Icons.Copy size={14} aria-hidden="true" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
        <button
          type="button"
          className={styles.inlineBtn}
          aria-label="Download rendered SVG"
          onClick={() => downloadSvg(svgMarkup, 'gridlock-diagram.svg')}
        >
          <Icons.Download size={14} aria-hidden="true" />
          <span>SVG</span>
        </button>
      </div>
      <div
        className={styles.svgFrame}
        role="button"
        tabIndex={0}
        aria-label="Click to expand Mermaid diagram"
        onClick={() => onExpand({svgMarkup, source})}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onExpand({svgMarkup, source});
          }
        }}
        dangerouslySetInnerHTML={{__html: svgMarkup}}
      />
    </div>
  );
}

/**
 * Progressively enhances all [data-mermaid-diagram="true"] blocks on the page.
 * Lazy-loads mermaid only when at least one diagram block is present.
 */
export default function MermaidEnhancer() {
  const [blocks, setBlocks] = React.useState([]);
  const [theme, setTheme] = React.useState('dark');
  const [activeModal, setActiveModal] = React.useState(null);

  React.useEffect(() => {
    const currentTheme = document.documentElement.dataset.theme || 'dark';
    setTheme(currentTheme);

    const nodes = [...document.querySelectorAll('[data-mermaid-diagram="true"]')];
    if (nodes.length === 0) {
      return undefined;
    }

    const found = [];
    for (const block of nodes) {
      const stage = block.querySelector('[data-mermaid-stage="true"]');
      const code = block.querySelector('.mermaid-source-code');
      const source = code?.textContent?.trim() || '';
      if (!stage || !source) {
        continue;
      }
      stage.innerHTML = '';
      found.push({stage, source});
    }
    setBlocks(found);

    const observer = new MutationObserver(() => {
      const next = document.documentElement.dataset.theme || 'dark';
      setTheme(next);
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  if (blocks.length === 0) {
    return null;
  }

  return (
    <MotionConfig reducedMotion="user">
      {blocks.map((block, index) => createPortal(
          <MermaidDiagram
            source={block.source}
            theme={theme}
            onExpand={setActiveModal}
          />,
          block.stage,
          `mermaid-${index}`,
      ))}
      <AnimatePresence>
        {activeModal && (
          <DiagramModal
            svgMarkup={activeModal.svgMarkup}
            source={activeModal.source}
            onClose={() => setActiveModal(null)}
          />
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
