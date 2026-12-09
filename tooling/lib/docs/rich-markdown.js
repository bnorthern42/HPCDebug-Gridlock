/**
 * AST-based Markdown enhancements for GitHub Alerts, YouTube embeds/galleries,
 * and Mermaid diagram blocks. Runs on the post-sanitization HAST tree so
 * untrusted input cannot bypass rehype-sanitize.
 */

const ALERT_TYPES = {
  NOTE: {
    key: 'note',
    label: 'Note',
    iconPaths: [
      {tag: 'circle', props: {cx: '12', cy: '12', r: '10'}},
      {tag: 'path', props: {d: 'M12 16v-4'}},
      {tag: 'path', props: {d: 'M12 8h.01'}},
    ],
  },
  TIP: {
    key: 'tip',
    label: 'Tip',
    iconPaths: [
      {
        tag: 'path',
        props: {
          d: 'M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5',
        },
      },
      {tag: 'path', props: {d: 'M9 18h6'}},
      {tag: 'path', props: {d: 'M10 22h4'}},
    ],
  },
  IMPORTANT: {
    key: 'important',
    label: 'Important',
    iconPaths: [
      {
        tag: 'path',
        props: {
          d: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
        },
      },
      {tag: 'path', props: {d: 'M12 7v2'}},
      {tag: 'path', props: {d: 'M12 13h.01'}},
    ],
  },
  WARNING: {
    key: 'warning',
    label: 'Warning',
    iconPaths: [
      {
        tag: 'path',
        props: {
          d: 'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z',
        },
      },
      {tag: 'path', props: {d: 'M12 9v4'}},
      {tag: 'path', props: {d: 'M12 17h.01'}},
    ],
  },
  CAUTION: {
    key: 'caution',
    label: 'Caution',
    iconPaths: [
      {
        tag: 'polygon',
        props: {
          points: '7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2',
        },
      },
      {tag: 'line', props: {x1: '12', x2: '12', y1: '8', y2: '12'}},
      {tag: 'line', props: {x1: '12', x2: '12.01', y1: '16', y2: '16'}},
    ],
  },
};

/**
 * Verified YouTube mappings for upstream GDB tutorial search links.
 * Kept in this repository so ../Gridlock remains strictly read-only.
 */
export const CURATED_YOUTUBE_MAPPINGS = [
  {
    match: /youtube\.com\/results\?search_query=Greg\+Law/i,
    videoId: 'PorfLSr3DDI',
    title: 'Give me 15 minutes & I\'ll change your view of GDB',
    author: 'CppCon 2015 · Greg Law',
    url: 'https://www.youtube.com/watch?v=PorfLSr3DDI',
  },
  {
    match: /youtube\.com\/results\?search_query=Chris\+Kanich/i,
    videoId: 'EhmZvyNA-1A',
    title: 'What\'s in a heap? Simple malloc implementation internals explained',
    author: 'Chris Kanich (University of Illinois Chicago)',
    url: 'https://www.youtube.com/watch?v=EhmZvyNA-1A',
  },
  {
    match: /youtube\.com\/results\?search_query=Jacob\+Sorber/i,
    videoId: 'IGW8-yeYRgI',
    title: 'GDB Debugging with fork() and exec()',
    author: 'Jacob Sorber',
    url: 'https://www.youtube.com/watch?v=IGW8-yeYRgI',
  },
  {
    match: /youtube\.com\/results\?search_query=Low\+Level\+Learning/i,
    videoId: 'Dq8l1_-QgAc',
    title: 'GDB is REALLY easy! Find Bugs in Your Code with Only A Few Commands',
    author: 'Low Level',
    url: 'https://www.youtube.com/watch?v=Dq8l1_-QgAc',
  },
  {
    match: /youtube\.com\/results\?search_query=MPI\+debugging\+with\+GDB/i,
    videoId: 'SGo3Aqz_54o',
    title: 'Debugging MPI programs with Valgrind, GDB, and TMPI',
    author: 'BYUSupercomputing',
    url: 'https://www.youtube.com/watch?v=SGo3Aqz_54o',
  },
];

const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const PLAYLIST_ID_RE = /^[A-Za-z0-9_-]{10,}$/;

/**
 * Extracts a YouTube video ID and/or playlist ID from watch, short, embed,
 * playlist, or curated search URLs.
 */
export function parseYouTubeUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return null;
  }

  for (const curated of CURATED_YOUTUBE_MAPPINGS) {
    if (curated.match.test(rawUrl)) {
      return {
        videoId: curated.videoId,
        playlistId: null,
        title: curated.title,
        author: curated.author,
        url: curated.url,
        curated: true,
      };
    }
  }

  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  let videoId = null;
  let playlistId = parsed.searchParams.get('list');
  if (playlistId && !PLAYLIST_ID_RE.test(playlistId)) {
    playlistId = null;
  }

  if (host === 'youtu.be') {
    const seg = parsed.pathname.split('/').filter(Boolean)[0];
    if (seg && VIDEO_ID_RE.test(seg)) {
      videoId = seg;
    }
  } else if (host === 'youtube.com' || host === 'm.youtube.com' ||
      host === 'youtube-nocookie.com') {
    if (parsed.pathname === '/watch') {
      const v = parsed.searchParams.get('v');
      if (v && VIDEO_ID_RE.test(v)) {
        videoId = v;
      }
    } else if (parsed.pathname.startsWith('/embed/')) {
      const seg = parsed.pathname.slice('/embed/'.length).split('/')[0];
      if (seg && VIDEO_ID_RE.test(seg)) {
        videoId = seg;
      }
    } else if (parsed.pathname === '/playlist' && playlistId) {
      videoId = null;
    }
  } else {
    return null;
  }

  if (!videoId && !playlistId) {
    return null;
  }

  const canonicalUrl = videoId ?
    `https://www.youtube.com/watch?v=${videoId}${playlistId ? `&list=${playlistId}` : ''}` :
    `https://www.youtube.com/playlist?list=${playlistId}`;

  return {
    videoId,
    playlistId,
    title: null,
    author: null,
    url: canonicalUrl,
    curated: false,
  };
}

function el(tagName, properties = {}, children = []) {
  return {type: 'element', tagName, properties, children};
}

function txt(value) {
  return {type: 'text', value};
}

function nodeText(node) {
  if (!node) {
    return '';
  }
  if (node.type === 'text') {
    return node.value || '';
  }
  return (node.children || []).map(nodeText).join('');
}

function createAlertIcon(meta) {
  return el(
      'svg',
      {
        className: ['gh-alert-icon'],
        viewBox: '0 0 24 24',
        width: '16',
        height: '16',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: '2',
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        ariaHidden: 'true',
      },
      meta.iconPaths.map((item) => el(item.tag, item.props)),
  );
}

function transformAlertBlockquote(node) {
  if (node.tagName !== 'blockquote' || !Array.isArray(node.children)) {
    return null;
  }
  const firstElIndex = node.children.findIndex(
      (child) => child.type === 'element' ||
        (child.type === 'text' && child.value.trim().length > 0));
  if (firstElIndex === -1) {
    return null;
  }
  const first = node.children[firstElIndex];
  if (first.type !== 'element' || first.tagName !== 'p' ||
      !Array.isArray(first.children) || first.children.length === 0) {
    return null;
  }
  const firstText = first.children[0];
  if (firstText.type !== 'text') {
    return null;
  }
  const match = firstText.value.match(
      /^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:[ \t]*\r?\n|[ \t]+|$)/i);
  if (!match) {
    return null;
  }

  const meta = ALERT_TYPES[match[1].toUpperCase()];
  const remaining = firstText.value.slice(match[0].length);
  const newFirstChildren = [...first.children];
  if (remaining.length > 0) {
    newFirstChildren[0] = txt(remaining);
  } else {
    newFirstChildren.shift();
    if (newFirstChildren[0]?.type === 'element' &&
        newFirstChildren[0].tagName === 'br') {
      newFirstChildren.shift();
    }
    if (newFirstChildren[0]?.type === 'text') {
      newFirstChildren[0] = txt(newFirstChildren[0].value.replace(/^\s+/, ''));
    }
  }

  const bodyChildren = [...node.children];
  const hasVisibleContent = newFirstChildren.some(
      (child) => child.type === 'element' ||
        (child.type === 'text' && child.value.trim().length > 0));
  if (hasVisibleContent) {
    bodyChildren[firstElIndex] = el('p', first.properties || {}, newFirstChildren);
  } else {
    bodyChildren.splice(firstElIndex, 1);
  }

  return el(
      'div',
      {
        className: ['gh-alert', `gh-alert-${meta.key}`],
        role: 'note',
        dataAlertType: meta.key,
      },
      [
        el('p', {className: ['gh-alert-title']}, [
          createAlertIcon(meta),
          el('span', {}, [txt(meta.label)]),
        ]),
        el('div', {className: ['gh-alert-body']}, bodyChildren),
      ],
  );
}

function buildYouTubeCardNode({
  videoId,
  playlistId,
  title,
  author,
  description,
  url,
  standalone = false,
}) {
  const thumbUrl = videoId ?
    `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : '';
  const heading = title || 'Watch video on YouTube';
  const props = {
    className: [standalone ? 'yt-standalone-card' : 'yt-card'],
    dataYoutubeEmbed: 'true',
    dataYoutubeUrl: url,
    dataYoutubeTitle: heading,
  };
  if (videoId) {
    props.dataYoutubeId = videoId;
  }
  if (playlistId) {
    props.dataYoutubePlaylist = playlistId;
  }
  if (author) {
    props.dataYoutubeAuthor = author;
  }

  const metaChildren = [];
  if (author) {
    metaChildren.push(el('span', {className: ['yt-card-author']}, [txt(author)]));
  }
  metaChildren.push(el('p', {className: ['yt-card-title']}, [txt(heading)]));
  if (description) {
    metaChildren.push(el('p', {className: ['yt-card-desc']}, [txt(description)]));
  }
  metaChildren.push(
      el('a', {
        className: ['yt-card-fallback'],
        href: url,
        target: '_blank',
        rel: 'noopener noreferrer',
      }, [txt('Watch on YouTube ↗')]),
  );

  const stageChildren = [];
  if (thumbUrl) {
    stageChildren.push(el('img', {
      className: ['yt-card-thumb'],
      src: thumbUrl,
      alt: heading,
      loading: 'lazy',
      decoding: 'async',
    }));
  }
  stageChildren.push(
      el('a', {
        className: ['yt-card-play-fallback'],
        href: url,
        target: '_blank',
        rel: 'noopener noreferrer',
        ariaLabel: `Play ${heading} on YouTube`,
      }, [txt('▶ Play video')]),
  );

  return el('article', props, [
    el('div', {className: ['yt-card-stage'], dataYoutubeStage: 'true'}, stageChildren),
    el('div', {className: ['yt-card-body']}, metaChildren),
  ]);
}

function extractVideoFromListItem(li) {
  if (li.type !== 'element' || li.tagName !== 'li') {
    return null;
  }
  let videoLink = null;
  let strongText = '';
  const findNodes = (node) => {
    if (node.type !== 'element') {
      return;
    }
    if (node.tagName === 'strong' && !strongText) {
      strongText = nodeText(node).replace(/:\s*$/, '').trim();
    }
    if (node.tagName === 'a' && typeof node.properties?.href === 'string' &&
        !videoLink) {
      const parsed = parseYouTubeUrl(node.properties.href);
      if (parsed) {
        videoLink = {parsed, linkText: nodeText(node).trim()};
      }
    }
    for (const child of node.children || []) {
      findNodes(child);
    }
  };
  findNodes(li);
  if (!videoLink) {
    return null;
  }

  const fullText = nodeText(li).replace(/\s+/g, ' ').trim();
  const dashIdx = fullText.indexOf(' - ');
  const description = dashIdx !== -1 ? fullText.slice(dashIdx + 3).trim() : '';

  return {
    videoId: videoLink.parsed.videoId,
    playlistId: videoLink.parsed.playlistId,
    title: videoLink.parsed.title || strongText || videoLink.linkText,
    author: videoLink.parsed.author || (strongText || null),
    description,
    url: videoLink.parsed.url,
  };
}

function transformYouTubeList(node) {
  if (node.tagName !== 'ul' || !Array.isArray(node.children)) {
    return null;
  }
  const listItems = node.children.filter(
      (child) => child.type === 'element' && child.tagName === 'li');
  if (listItems.length < 2) {
    return null;
  }
  const videos = listItems.map(extractVideoFromListItem);
  if (videos.some((v) => !v)) {
    return null;
  }
  return el(
      'div',
      {className: ['yt-gallery'], dataYoutubeGallery: 'true'},
      videos.map((v) => buildYouTubeCardNode(v)),
  );
}

function transformStandaloneYouTubeParagraph(node) {
  if (node.tagName !== 'p' || !Array.isArray(node.children)) {
    return null;
  }
  const meaningful = node.children.filter(
      (child) => child.type === 'element' ||
        (child.type === 'text' && child.value.trim().length > 0));
  if (meaningful.length !== 1) {
    return null;
  }
  const only = meaningful[0];
  if (only.type !== 'element' || only.tagName !== 'a' ||
      typeof only.properties?.href !== 'string') {
    return null;
  }
  const parsed = parseYouTubeUrl(only.properties.href);
  if (!parsed) {
    return null;
  }
  const label = nodeText(only).trim();
  const title = parsed.title ||
    (label && !/^https?:\/\//i.test(label) ? label : 'YouTube Video');
  return el('div', {className: ['yt-standalone']}, [
    buildYouTubeCardNode({
      videoId: parsed.videoId,
      playlistId: parsed.playlistId,
      title,
      author: parsed.author,
      description: '',
      url: parsed.url,
      standalone: true,
    }),
  ]);
}

function transformMermaidPre(node) {
  if (node.tagName !== 'pre' || !Array.isArray(node.children)) {
    return null;
  }
  const codeNode = node.children.find(
      (child) => child.type === 'element' && child.tagName === 'code');
  if (!codeNode) {
    return null;
  }
  const classList = Array.isArray(codeNode.properties?.className) ?
    codeNode.properties.className : [];
  if (!classList.includes('language-mermaid')) {
    return null;
  }
  const source = nodeText(codeNode).replace(/\r\n/g, '\n').trim();
  if (!source) {
    return null;
  }

  return el(
      'div',
      {
        className: ['mermaid-block'],
        dataMermaidDiagram: 'true',
      },
      [
        el('div', {className: ['mermaid-stage'], dataMermaidStage: 'true'}, [
          el('span', {className: ['mermaid-status']}, [txt('Rendering diagram...')]),
        ]),
        el('details', {className: ['mermaid-fallback']}, [
          el('summary', {}, [txt('Mermaid diagram source')]),
          el('pre', {className: ['mermaid-source-pre']}, [
            el('code', {className: ['mermaid-source-code']}, [txt(source)]),
          ]),
        ]),
      ],
  );
}

/**
 * Recursively enhances a sanitized HAST tree with GitHub Alerts, YouTube
 * video galleries/standalone embeds, and Mermaid diagram blocks.
 */
export function enhanceRichMarkdownTree(node) {
  if (!node || !Array.isArray(node.children)) {
    return;
  }

  for (let i = 0; i < node.children.length; i++) {
    const child = node.children[i];
    if (child.type !== 'element') {
      continue;
    }

    const mermaidNode = transformMermaidPre(child);
    if (mermaidNode) {
      node.children[i] = mermaidNode;
      continue;
    }

    const ytGallery = transformYouTubeList(child);
    if (ytGallery) {
      node.children[i] = ytGallery;
      continue;
    }

    const ytStandalone = transformStandaloneYouTubeParagraph(child);
    if (ytStandalone) {
      node.children[i] = ytStandalone;
      continue;
    }

    const alertNode = transformAlertBlockquote(child);
    if (alertNode) {
      node.children[i] = alertNode;
      enhanceRichMarkdownTree(alertNode);
      continue;
    }

    enhanceRichMarkdownTree(child);
  }
}
