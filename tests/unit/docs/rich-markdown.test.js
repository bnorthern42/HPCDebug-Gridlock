import {describe, expect, it} from 'vitest';

import {parseMarkdown, renderMarkdown} from '../../../tooling/lib/docs/markdown.js';
import {parseYouTubeUrl} from '../../../tooling/lib/docs/rich-markdown.js';

describe('Rich Markdown enhancements', () => {
  it('renders all five GitHub Markdown alert types and strips raw markers', () => {
    const md = [
      '> [!NOTE]',
      '> A note with `inline_code` and a [link](https://example.com).',
      '',
      '> [!TIP]',
      '> Useful tip text.',
      '',
      '> [!IMPORTANT]',
      '> Important architectural detail.',
      '',
      '> [!WARNING]',
      '> Watch out for race conditions.',
      '',
      '> [!CAUTION]',
      '> Destructive operation.',
    ].join('\n');

    const {tree} = parseMarkdown(md, 'Alerts');
    const html = renderMarkdown(tree);

    for (const type of ['note', 'tip', 'important', 'warning', 'caution']) {
      expect(html).toContain(`gh-alert-${type}`);
      expect(html).not.toContain(`[!${type.toUpperCase()}]`);
    }
    expect(html).toContain('<code>inline_code</code>');
    expect(html).toContain('href="https://example.com"');
  });

  it('parses YouTube watch, short, embed, playlist, and curated links', () => {
    expect(parseYouTubeUrl('https://www.youtube.com/watch?v=PorfLSr3DDI')?.videoId)
        .toBe('PorfLSr3DDI');
    expect(parseYouTubeUrl('https://youtu.be/Dq8l1_-QgAc')?.videoId)
        .toBe('Dq8l1_-QgAc');
    expect(parseYouTubeUrl('https://www.youtube.com/embed/m4agpY_w2y8')?.videoId)
        .toBe('m4agpY_w2y8');
    expect(parseYouTubeUrl(
        'https://www.youtube.com/playlist?list=PL9IEJIKnBJjEcPAz6fss-Hx0TLytCOMVC')
        ?.playlistId).toBe('PL9IEJIKnBJjEcPAz6fss-Hx0TLytCOMVC');
    expect(parseYouTubeUrl(
        'https://www.youtube.com/results?search_query=Greg+Law+Give+me+15+minutes+GDB+CppCon')
        ?.videoId).toBe('PorfLSr3DDI');
  });

  it('converts tutorial YouTube lists to galleries and standalone links to embeds while preserving inline links', () => {
    const md = [
      '* **CppCon / Greg Law:** [Watch on YouTube](https://www.youtube.com/results?search_query=Greg+Law+Give+me+15+minutes+GDB+CppCon) - Fast-paced tour.',
      '* **Low Level Learning:** [Watch on YouTube](https://www.youtube.com/results?search_query=Low+Level+Learning+GDB) - Binary walkthrough.',
      '',
      'https://youtu.be/m4agpY_w2y8',
      '',
      'Inline prose with [a YouTube link](https://www.youtube.com/watch?v=Dq8l1_-QgAc) stays inline.',
    ].join('\n');

    const {tree} = parseMarkdown(md, 'Videos');
    const html = renderMarkdown(tree);

    expect(html).toContain('class="yt-gallery"');
    expect(html).toContain('data-youtube-id="PorfLSr3DDI"');
    expect(html).toContain('data-youtube-id="Dq8l1_-QgAc"');
    expect(html).toContain('class="yt-standalone"');
    expect(html).toContain('data-youtube-id="m4agpY_w2y8"');
    expect(html).toContain('Inline prose with <a href="https://www.youtube.com/watch?v=Dq8l1_-QgAc">a YouTube link</a> stays inline.');
  });

  it('converts mermaid fenced blocks without corrupting arrows or syntax', () => {
    const md = [
      '```mermaid',
      'flowchart TD',
      '  A["Entry"] --> B["MainWindow"]',
      '  B -.-> C["DeadlockAnalyzer"]',
      '```',
    ].join('\n');

    const {tree} = parseMarkdown(md, 'Mermaid');
    const html = renderMarkdown(tree);

    expect(html).toContain('data-mermaid-diagram="true"');
    expect(html).toContain('A["Entry"] --> B["MainWindow"]');
    expect(html).toContain('B -.-> C["DeadlockAnalyzer"]');
    expect(html).not.toContain('→');
  });
});
