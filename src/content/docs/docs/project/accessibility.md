---
title: "Accessibility Statement"
description: "WCAG 2.2 Level AA conformance target, implemented accessibility controls on HPCDebug.com, known limitations, and how to report barriers."
editUrl: "https://github.com/bnorthern42/HPCDebug-Gridlock/blob/master/ACCESSIBILITY.md"
sidebar:
  label: "Accessibility"
  order: 3
---

<div data-pagefind-body>

<span hidden data-pagefind-filter="kind:project"></span>
<span hidden data-pagefind-meta="title:Accessibility Statement"></span>

## Conformance Target

**HPCDebug.com** targets **WCAG 2.2 Level AA** conformance across the marketing site, Starlight documentation, C++ Source Reference, downloads, issue tracker mirror, and legal/project pages.

For desktop Qt6 / AT-SPI2 accessibility inside the native GridLock IDE application, see the [GridLock Application Accessibility Statement](/docs/user/project/accessibility/).

## Implemented Accessibility Features

- **Color Contrast (Dark & Light Themes):** Body text, headings, muted metadata, and syntax-highlighted code meet WCAG AA (`>= 4.5:1`), and interactive form control borders (`--border-control`) meet non-text contrast (`>= 3.0:1`) in both Dark and Light themes.
- **Keyboard Navigation & Focus Management:** Every interactive element supports full `Tab` / `Shift+Tab` traversal with visible `:focus-visible` outlines, a `Skip to content` link, `Escape` dismissal for dropdowns, image viewers, and search dialogs, and a strict focus trap inside the `Ctrl+K` / `Cmd+K` Pagefind search modal.
- **Landmarks & Semantics:** Pages emit a single top-level `<header>` banner landmark, labeled `<nav>` regions, sequential heading levels, `aria-expanded` / `aria-current="page"` tree states, and `aria-hidden="true"` on decorative icons.
- **Accessible Reference Tables:** Wide C++ / Plugin / Testing reference tables expose keyboard-focusable scroll containers (`tabindex="0"`, `role="region"`) and `scope="col"` column headers.
- **Reduced Motion:** Animations respect `prefers-reduced-motion: reduce` across Motion for React components, CSS transitions, and smooth chapter jumps.

## Known Limitations

- **Interactive SVG / Canvas Diagrams:** Embedded Mermaid diagrams and architectural figures provide interactive zoom/pan viewers and textual context, though complex multi-node SVG graphs may not expose granular per-edge screen-reader navigation.
- **Historical Documentation Archives:** Older imported release snapshots (`< v0.16.0`) preserve upstream Markdown verbatim and may contain legacy headings or table layouts.

## Reporting Accessibility Barriers

If you encounter a keyboard trap, low-contrast control, missing label, or screen-reader barrier on HPCDebug.com, please open an [Accessibility Issue (WCAG 2.2 AA)](https://github.com/bnorthern42/HPCDebug-Gridlock/issues/new?template=a11y-bug.yml).

</div>
