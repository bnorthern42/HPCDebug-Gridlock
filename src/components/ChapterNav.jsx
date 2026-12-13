import * as React from 'react';

import '../styles/chapters.css';

export default function ChapterNav({label, chapters, children, active, onActive}) {
  const row = React.useRef(null);

  React.useEffect(() => {
    if (!onActive) {
      return;
    }
    const sections = chapters.map(([, href]) => document.getElementById(href.slice(1)));
    const scrollMargin = parseFloat(getComputedStyle(sections[0]).scrollMarginTop) || 0;
    const scrollPadding =
      parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const boundary = scrollMargin + scrollPadding + 12;
    function track() {
      const current = sections.findLast((section) =>
        section.getBoundingClientRect().top <= boundary);
      onActive((current || sections[0]).id);
    }
    let observer;
    function observe() {
      observer?.disconnect();
      // Watch the strip above the reading line, including the sticky headers.
      observer = new IntersectionObserver(track, {
        rootMargin: `0px 0px ${boundary - window.innerHeight}px 0px`,
      });
      for (const section of sections) {
        observer.observe(section);
      }
      track();
    }
    observe();
    window.addEventListener('resize', observe);
    // Fast jumps can skip a short heading between observer callbacks.
    window.addEventListener('scrollend', track);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', observe);
      window.removeEventListener('scrollend', track);
    };
  }, [chapters, onActive]);

  React.useLayoutEffect(() => {
    if (!active) {
      return;
    }
    const bar = row.current;
    const link = bar.querySelector('[aria-current]');
    if (!link) {
      return;
    }
    function reveal() {
      bar.style.setProperty('--left', `${link.offsetLeft}px`);
      bar.style.setProperty('--width', `${link.offsetWidth}px`);
      const left = link.offsetLeft - bar.scrollLeft;
      if (left < 18 || left + link.offsetWidth > bar.clientWidth - 18) {
        bar.scrollTo({left: link.offsetLeft + (link.offsetWidth - bar.clientWidth) / 2});
      }
    }
    const observer = new ResizeObserver(reveal);
    observer.observe(bar);
    observer.observe(link);
    reveal();
    return () => observer.disconnect();
  }, [chapters, active]);

  return (
    <nav className="chapter-nav" aria-label={label} data-pagefind-ignore="">
      <div className="editorial-shell" ref={row}>
        {chapters.map(([title, href]) => (
          <a key={href} href={href} title={title}
            aria-current={href === `#${active}` ? 'location' : undefined}>
            {onActive ? title.split(' & ')[0] : title}
          </a>
        ))}
      </div>
      {children}
    </nav>
  );
}
