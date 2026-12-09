import {
  parseMarkdown,
  renderMarkdown,
  visitElements,
} from '../docs/markdown.js';

const DEFAULT_REPO = 'bnorthern42/GridLock';

function isSafeExternalUrl(value) {
  if (typeof value !== 'string' || !value) {
    return false;
  }
  if (value.startsWith('#')) {
    return true;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}

function resolveGitHubRelative(rawTarget, repository, isImage) {
  if (!rawTarget || rawTarget.startsWith('#')) {
    return rawTarget;
  }
  if (/^[a-z][a-z\d+.-]*:/i.test(rawTarget) || rawTarget.startsWith('//')) {
    return isSafeExternalUrl(rawTarget) ? rawTarget : null;
  }
  const clean = rawTarget.replace(/^\.?\//, '');
  if (isImage) {
    return `https://raw.githubusercontent.com/${repository}/HEAD/${clean}`;
  }
  return `https://github.com/${repository}/blob/HEAD/${clean}`;
}

/**
 * Renders untrusted GitHub issue/discussion Markdown into sanitized HTML,
 * resolving relative links/images against the upstream GitHub repository.
 */
export function renderGitHubMarkdown(markdown, {
  repository = DEFAULT_REPO,
  fallbackTitle = '',
} = {}) {
  const source = typeof markdown === 'string' ? markdown : '';
  if (!source.trim()) {
    return {html: '', headings: [], excerpt: ''};
  }

  // Convert standalone #123 references into links to the upstream issue/PR.
  const linkedSource = source.replace(
      /(^|[\s(])#(\d+)\b/g,
      `$1[#$2](https://github.com/${repository}/issues/$2)`,
  );

  const parsed = parseMarkdown(linkedSource, fallbackTitle);
  visitElements(parsed.tree, (node) => {
    if (node.tagName === 'a' && typeof node.properties?.href === 'string') {
      const resolved = resolveGitHubRelative(
          node.properties.href, repository, false);
      if (resolved) {
        node.properties.href = resolved;
        if (!resolved.startsWith('#')) {
          node.properties.rel = 'noopener noreferrer';
        }
      } else {
        delete node.properties.href;
      }
    }
    if (node.tagName === 'img' && typeof node.properties?.src === 'string') {
      const resolved = resolveGitHubRelative(
          node.properties.src, repository, true);
      if (resolved) {
        node.properties.src = resolved;
        node.properties.loading = 'lazy';
        node.properties.decoding = 'async';
      } else {
        node.tagName = 'span';
        node.children = [{type: 'text', value: node.properties.alt || 'Image'}];
        delete node.properties.src;
      }
    }
  });

  const html = renderMarkdown(parsed.tree);
  const plain = source
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/^#+\s+/gm, '')
      .replace(/[*_~>]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  const excerpt = plain.length > 220 ? `${plain.slice(0, 217).trim()}...` : plain;

  return {
    html,
    headings: parsed.headings,
    excerpt,
  };
}

/** Creates a URL-safe slug from a title string. */
export function slugifyTitle(title) {
  const base = String(title || '')
      .normalize('NFKD')
      .toLowerCase()
      .replace(/\p{Mark}/gu, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 72)
      .replace(/-+$/g, '');
  return base || 'post';
}
