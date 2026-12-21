import fs from 'node:fs';
import path from 'node:path';

import {repositoryUrl} from '../../../src/content/gridlock.js';
import {CURATED_YOUTUBE_MAPPINGS} from './rich-markdown.js';
import {refactorInstallationPage} from './install-page-refactor.js';
import {CANONICAL_ORDER} from './sections.js';

const GITHUB_ALERT_MAP = {
  NOTE: 'note',
  TIP: 'tip',
  IMPORTANT: 'note[Important]',
  WARNING: 'caution',
  CAUTION: 'danger',
};

const MKDOCS_ADMONITION_MAP = {
  note: 'note',
  info: 'note',
  abstract: 'note',
  tip: 'tip',
  hint: 'tip',
  important: 'note[Important]',
  warning: 'caution',
  caution: 'caution',
  attention: 'caution',
  danger: 'danger',
  error: 'danger',
  failure: 'danger',
};

/**
 * Converts GitHub blockquote alerts (> [!TIP]) and MkDocs admonitions
 * (!!! tip + 4-space indented block) into Starlight ::: directives.
 */
export function convertAdmonitionsToStarlight(markdown) {
  const lines = String(markdown || '').replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let inFence = false;
  let fenceChar = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      if (!inFence) {
        inFence = true;
        fenceChar = fenceMatch[1][0];
      } else if (fenceMatch[1][0] === fenceChar) {
        inFence = false;
      }
      out.push(line);
      continue;
    }
    if (inFence) {
      out.push(line);
      continue;
    }

    // 1. GitHub Markdown alert: > [!NOTE|TIP|IMPORTANT|WARNING|CAUTION]
    const ghMatch = line.match(
        /^>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(.*)$/i);
    if (ghMatch) {
      const directive = GITHUB_ALERT_MAP[ghMatch[1].toUpperCase()] || 'note';
      const bodyLines = [];
      if (ghMatch[2] && ghMatch[2].trim()) {
        bodyLines.push(ghMatch[2].trim());
      }
      while (i + 1 < lines.length && /^>/.test(lines[i + 1])) {
        i++;
        bodyLines.push(lines[i].replace(/^>\s?/, ''));
      }
      out.push(`:::${directive}`);
      out.push(...bodyLines);
      out.push(':::');
      continue;
    }

    // 2. MkDocs admonition: !!! note "Optional Title"
    const mkMatch = line.match(/^!!!\s+([a-zA-Z]+)(?:\s+"([^"]*)")?\s*$/);
    if (mkMatch) {
      const key = mkMatch[1].toLowerCase();
      const baseDirective = MKDOCS_ADMONITION_MAP[key] || 'note';
      const baseType = baseDirective.split('[')[0];
      const title = mkMatch[2] ? `[${mkMatch[2]}]` :
        (baseDirective.includes('[') ? baseDirective.slice(baseType.length) : '');
      const bodyLines = [];
      while (i + 1 < lines.length &&
        (lines[i + 1].startsWith('    ') || lines[i + 1].trim() === '')) {
        i++;
        bodyLines.push(lines[i].startsWith('    ') ? lines[i].slice(4) : '');
      }
      while (bodyLines.length > 0 && bodyLines[bodyLines.length - 1] === '') {
        bodyLines.pop();
      }
      out.push(`:::${baseType}${title}`);
      out.push(...bodyLines);
      out.push(':::');
      continue;
    }

    out.push(line);
  }

  return out.join('\n');
}

function escapeHtml(value) {
  return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
}

function convertMermaidBlocks(markdown) {
  const lines = String(markdown || '').split('\n');
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const startMatch = lines[i].match(/^\s*(`{3,}|~{3,})\s*mermaid\s*$/i);
    if (!startMatch) {
      out.push(lines[i]);
      continue;
    }
    const fenceChar = startMatch[1][0];
    const body = [];
    while (i + 1 < lines.length) {
      i++;
      if (new RegExp(`^\\s*${fenceChar}{3,}\\s*$`).test(lines[i])) {
        break;
      }
      body.push(lines[i]);
    }
    const source = escapeHtml(body.join('\n').trim());
    out.push(
        '<figure class="mermaid-block" data-mermaid-diagram="true">',
        '  <div class="mermaid-stage" data-mermaid-stage="true"></div>',
        `  <pre class="mermaid-source-pre" hidden><code class="mermaid-source-code">${source}</code></pre>`,
        '</figure>',
    );
  }
  return out.join('\n');
}

function parseDirectYouTubeUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^(www|m)\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      if (/^[A-Za-z0-9_-]{11}$/.test(id)) {
        return {videoId: id, playlistId: null, url: rawUrl};
      }
    }
    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      const v = parsed.searchParams.get('v');
      const list = parsed.searchParams.get('list');
      if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) {
        return {
          videoId: v,
          playlistId: list && /^[A-Za-z0-9_-]{10,}$/.test(list) ? list : null,
          url: rawUrl,
        };
      }
      if (list && /^[A-Za-z0-9_-]{10,}$/.test(list)) {
        return {videoId: null, playlistId: list, url: rawUrl};
      }
    }
  } catch {
    return null;
  }
  return null;
}

function matchCuratedYouTubeItem(line) {
  const match = line.match(/^\s*[-*]\s+(.+)$/);
  if (!match) {
    return null;
  }
  const linkMatch = match[1].match(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/);
  if (!linkMatch) {
    return null;
  }
  const linkText = linkMatch[1].replace(/\*\*([^*]+)\*\*/g, '$1').trim();
  const rawUrl = linkMatch[2];
  let mapping = CURATED_YOUTUBE_MAPPINGS.find((entry) => entry.match.test(rawUrl));
  if (!mapping) {
    const direct = parseDirectYouTubeUrl(rawUrl);
    if (!direct) {
      return null;
    }
    mapping = {
      videoId: direct.videoId,
      playlistId: direct.playlistId,
      title: linkText,
      author: 'YouTube Video Tutorial',
      url: direct.url,
    };
  }
  const plainDesc = match[1]
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/^[^—–:-]+[—–:-]\s*/, '')
      .trim();
  return {mapping, description: plainDesc};
}

function convertCuratedYouTubeLists(markdown) {
  const lines = String(markdown || '').split('\n');
  const out = [];
  let inFence = false;
  let fenceChar = '';
  for (let i = 0; i < lines.length; i++) {
    const fenceMatch = lines[i].match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      if (!inFence) {
        inFence = true;
        fenceChar = fenceMatch[1][0];
      } else if (fenceMatch[1][0] === fenceChar) {
        inFence = false;
      }
      out.push(lines[i]);
      continue;
    }
    if (inFence) {
      out.push(lines[i]);
      continue;
    }
    const first = matchCuratedYouTubeItem(lines[i]);
    if (!first) {
      out.push(lines[i]);
      continue;
    }
    const items = [first];
    while (i + 1 < lines.length) {
      const next = matchCuratedYouTubeItem(lines[i + 1]);
      if (!next) {
        break;
      }
      items.push(next);
      i++;
    }
    out.push('<div class="yt-gallery">');
    for (const {mapping, description} of items) {
      out.push(
          `<article class="yt-card" data-youtube-embed="true" ` +
          `${mapping.videoId ? `data-youtube-id="${escapeHtml(mapping.videoId)}" ` : ''}` +
          `${mapping.playlistId ? `data-youtube-playlist="${escapeHtml(mapping.playlistId)}" ` : ''}` +
          `data-youtube-title="${escapeHtml(mapping.title)}" ` +
          `data-youtube-author="${escapeHtml(mapping.author)}" ` +
          `data-youtube-url="${escapeHtml(mapping.url)}">`,
          '  <div class="yt-stage" data-youtube-stage="true"></div>',
          '  <div class="yt-meta">',
          `    <p class="yt-author">${escapeHtml(mapping.author)}</p>`,
          `    <h3 class="yt-title">${escapeHtml(mapping.title)}</h3>`,
          ...(description ? [`    <p class="yt-description">${escapeHtml(description)}</p>`] : []),
          `    <a class="yt-fallback" href="${escapeHtml(mapping.url)}" target="_blank" rel="noopener noreferrer">Watch on YouTube</a>`,
          '  </div>',
          '</article>',
      );
    }
    out.push('</div>');
  }
  return out.join('\n');
}

const FENCE_LANG_ALIASES = {
  fortran: 'fortran-free-form',
  f90: 'fortran-free-form',
  f95: 'fortran-free-form',
  sshconfig: 'ssh-config',
  meson: 'python',
  ld: 'c',
  gitignore: 'txt',
  gdb: 'txt',
  nasm: 'asm',
  gas: 'asm',
  aarch64: 'asm',
  arm: 'asm',
  armasm: 'asm',
  x86asm: 'asm',
};

function starlightDocTarget(doc) {
  if (doc.sourcePath && doc.sourcePath.startsWith('docs/reference/')) {
    const base = path.posix.basename(doc.sourcePath, '.md').toLowerCase();
    if (base === 'readme') {
      return {
        outRel: 'reference/index.md',
        href: '/docs/reference/',
      };
    }
    const slug = base.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return {
      outRel: `reference/${slug}.md`,
      href: `/docs/reference/${slug}/`,
    };
  }
  return {
    outRel: `${doc.route}.md`,
    href: doc.href,
  };
}

function normalizeFenceLanguages(markdown) {
  return String(markdown || '').replace(
      /^(\s*`{3,}|~{3,})([a-zA-Z0-9_-]+)(\s*)$/gm,
      (full, fence, lang, trail) => {
        const mapped = FENCE_LANG_ALIASES[lang.toLowerCase()];
        return mapped ? `${fence}${mapped}${trail}` : full;
      },
  );
}

function stripLeadingH1(markdown) {
  return markdown.replace(/^\s*#\s+[^\n]+\n+/, '');
}

function yamlString(value) {
  return JSON.stringify(String(value ?? ''));
}

function extractDescription(markdown, fallbackTitle) {
  const plain = String(markdown || '')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/^#+\s+.*$/gm, ' ')
      .replace(/^>\s*\[![A-Z]+\]/gim, ' ')
      .replace(/[*_`>#~]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  if (!plain) {
    return fallbackTitle;
  }
  return plain.length > 160 ? `${plain.slice(0, 157).trim()}...` : plain;
}

function resolveDocTarget(rawTarget, sourcePath, {
  assetBySource,
  hrefBySource,
  hrefByBasename,
  commitSha,
}) {
  if (!rawTarget || rawTarget.startsWith('#') ||
      rawTarget.startsWith('/') ||
      /^[a-z][a-z\d+.-]*:/i.test(rawTarget)) {
    return rawTarget;
  }
  const [withoutHash, hash = ''] = rawTarget.split('#');
  const [cleanPath, query = ''] = withoutHash.split('?');
  const suffix = `${query ? `?${query}` : ''}${hash ? `#${hash}` : ''}`;

  const dir = path.posix.dirname(sourcePath);
  const resolved = path.posix.normalize(
      dir === '.' ? cleanPath : path.posix.join(dir, cleanPath));

  if (assetBySource.has(resolved)) {
    return `/docs/assets/${assetBySource.get(resolved)}${suffix}`;
  }
  if (hrefBySource.has(resolved)) {
    return `${hrefBySource.get(resolved)}${suffix}`;
  }
  if (hrefBySource.has(`${resolved}.md`)) {
    return `${hrefBySource.get(`${resolved}.md`)}${suffix}`;
  }
  const baseLower = path.posix.basename(resolved).replace(/\.md$/i, '').toLowerCase();
  if (hrefByBasename.has(baseLower)) {
    return `${hrefByBasename.get(baseLower)}${suffix}`;
  }
  return `${repositoryUrl}/blob/${commitSha}/${resolved.split('/').map(encodeURIComponent).join('/')}${suffix}`;
}

function rewriteMarkdownReferences(markdown, sourcePath, lookup) {
  // Rewrite HTML <img src="..."> and <source srcset="..."> outside code fences.
  const lines = markdown.split('\n');
  let inFence = false;
  let fenceChar = '';
  const rewritten = lines.map((line) => {
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      if (!inFence) {
        inFence = true;
        fenceChar = fenceMatch[1][0];
      } else if (fenceMatch[1][0] === fenceChar) {
        inFence = false;
      }
      return line;
    }
    if (inFence) {
      return line;
    }

    let next = line.replace(
        /(!?\[[^\]]*\])\(([^)\s]+)(\s+"[^"]*")?\)/g,
        (full, label, target, titlePart = '') => {
          const mapped = resolveDocTarget(target, sourcePath, lookup);
          return `${label}(${mapped}${titlePart})`;
        },
    );
    next = next.replace(
        /(<(?:img|source)\b[^>]*?\s(?:src|srcset)=")([^"]+)(")/gi,
        (_full, pre, target, post) => {
          const mapped = resolveDocTarget(target.trim(), sourcePath, lookup);
          return `${pre}${mapped}${post}`;
        },
    );
    return next;
  });
  return rewritten.join('\n');
}

function convertThemePictures(markdown) {
  const parts = String(markdown || '').split(/(```[\s\S]*?```|~~~[\s\S]*?~~~)/g);
  return parts.map((segment, index) => {
    if (index % 2 === 1) {
      return segment;
    }
    return segment.replace(/<picture\b[^>]*>([\s\S]*?)<\/picture>/gi, (full, inner) => {
      const darkMatch = inner.match(
          /<source\b[^>]*prefers-color-scheme:\s*dark[^>]*\bsrcset="([^"]+)"/i) ||
        inner.match(
            /<source\b[^>]*\bsrcset="([^"]+)"[^>]*prefers-color-scheme:\s*dark/i);
      const lightMatch = inner.match(
          /<source\b[^>]*prefers-color-scheme:\s*light[^>]*\bsrcset="([^"]+)"/i) ||
        inner.match(
            /<source\b[^>]*\bsrcset="([^"]+)"[^>]*prefers-color-scheme:\s*light/i);
      const imgMatch = inner.match(/<img\b([^>]*)>/i);
      if (!darkMatch || !lightMatch || !imgMatch) {
        return full;
      }
      const darkSrc = darkMatch[1].trim().split(/\s+/)[0];
      const lightSrc = lightMatch[1].trim().split(/\s+/)[0];
      const baseAttrs = imgMatch[1]
          .replace(/\s*\/\s*$/, '')
          .replace(/\bsrc="[^"]*"/i, '')
          .replace(/\bloading="[^"]*"/i, '')
          .replace(/\bdecoding="[^"]*"/i, '')
          .trim();
      const extra = baseAttrs ? `${baseAttrs} ` : '';
      return `<span class="doc-theme-variant" data-doc-theme="dark">` +
        `<img ${extra}src="${escapeHtml(darkSrc)}" loading="lazy" decoding="async" />` +
        `</span>` +
        `<span class="doc-theme-variant" data-doc-theme="light">` +
        `<img ${extra}src="${escapeHtml(lightSrc)}" loading="lazy" decoding="async" />` +
        `</span>`;
    });
  }).join('');
}

/**
 * Exports canonical latest stable GridLock Markdown guides into Starlight's
 * src/content/docs/docs/ directory so Starlight renders /docs/user/<slug>/
 * and /docs/developer/<slug>/ natively.
 */
export function exportStarlightDocs(config, reader, revision, bundle) {
  const defaultWorkRoot = path.resolve(config.projectRoot, '.work');
  const isDefaultWorkspace =
    path.resolve(config.workRoot || defaultWorkRoot) === defaultWorkRoot;
  const starlightRoot = isDefaultWorkspace ?
    path.resolve(config.projectRoot, 'src/content/docs/docs') :
    path.resolve(config.workRoot, 'starlight-docs/docs');
  fs.mkdirSync(starlightRoot, {recursive: true});
  for (const generatedDir of ['user', 'developer', 'reference']) {
    fs.rmSync(path.join(starlightRoot, generatedDir), {
      recursive: true,
      force: true,
    });
  }

  const assetBySource = new Map();
  for (const asset of bundle.assets || []) {
    for (const srcPath of asset.sourcePaths || []) {
      assetBySource.set(srcPath, asset.name);
    }
  }

  const hrefBySource = new Map();
  const hrefByBasename = new Map();
  for (const doc of bundle.documents || []) {
    const {href} = starlightDocTarget(doc);
    hrefBySource.set(doc.sourcePath, href);
    const base = path.posix.basename(doc.sourcePath).replace(/\.md$/i, '').toLowerCase();
    if (base !== 'readme' && !hrefByBasename.has(base)) {
      hrefByBasename.set(base, href);
    }
  }
  for (const redir of bundle.redirects || []) {
    hrefBySource.set(redir.sourcePath, redir.to);
    const base = path.posix.basename(redir.sourcePath).replace(/\.md$/i, '').toLowerCase();
    if (!hrefByBasename.has(base)) {
      hrefByBasename.set(base, redir.to);
    }
  }

  const lookup = {
    assetBySource,
    hrefBySource,
    hrefByBasename,
    commitSha: revision.commitSha,
  };

  let written = 0;
  for (const doc of bundle.documents || []) {
    const rawMarkdown = reader.readTextFile(revision, doc.sourcePath);
    const withoutH1 = stripLeadingH1(rawMarkdown);
    const withDirectives = convertAdmonitionsToStarlight(withoutH1);
    const withMermaid = convertMermaidBlocks(withDirectives);
    const withVideos = convertCuratedYouTubeLists(withMermaid);
    const withLangs = normalizeFenceLanguages(withVideos);
    const withLinks = rewriteMarkdownReferences(withLangs, doc.sourcePath, lookup);
    const convertedBody = convertThemePictures(withLinks);
    const body = doc.sourcePath === 'docs/Installation-and-Building.md' ?
      refactorInstallationPage(convertedBody, bundle.releaseTag) : convertedBody;
    const description = extractDescription(withoutH1, doc.title);
    const order = CANONICAL_ORDER.get(doc.sourcePath);
    const label = doc.navTitle || doc.title;
    const editUrl = `${repositoryUrl}/blob/${revision.commitSha}/${doc.sourcePath.split('/').map(encodeURIComponent).join('/')}`;

    const frontmatterLines = [
      '---',
      `title: ${yamlString(doc.title)}`,
      `description: ${yamlString(description)}`,
      `editUrl: ${yamlString(editUrl)}`,
      'sidebar:',
      `  label: ${yamlString(label)}`,
      ...(order !== undefined ? [`  order: ${order + 1}`] : []),
      '---',
      '',
      '<div data-pagefind-body>',
      '',
      `<span hidden data-pagefind-filter="version:${escapeHtml(bundle.releaseTag || '')}"></span>`,
      `<span hidden data-pagefind-filter="kind:${escapeHtml(doc.section)}"></span>`,
      `<span hidden data-pagefind-meta="title:${escapeHtml(doc.title)}"></span>`,
      '',
    ];

    const {outRel} = starlightDocTarget(doc);
    const outFile = path.join(starlightRoot, outRel);
    fs.mkdirSync(path.dirname(outFile), {recursive: true});
    fs.writeFileSync(
        outFile,
        `${frontmatterLines.join('\n')}${body.trim()}\n\n</div>\n`,
        'utf8',
    );
    written++;
  }

  return {written, starlightRoot};
}
