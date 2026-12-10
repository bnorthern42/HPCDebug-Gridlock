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

function resolveGitHubRelative(rawTarget, repository, isImage, ref) {
  if (!rawTarget || rawTarget.startsWith('#')) {
    return rawTarget;
  }
  if (/^[a-z][a-z\d+.-]*:/i.test(rawTarget) || rawTarget.startsWith('//')) {
    return isSafeExternalUrl(rawTarget) ? rawTarget : null;
  }
  const clean = rawTarget.replace(/^\.?\//, '');
  if (isImage) {
    return `https://raw.githubusercontent.com/${repository}/${ref}/${clean}`;
  }
  return `https://github.com/${repository}/blob/${ref}/${clean}`;
}

/**
 * Renders untrusted GitHub issue/discussion Markdown into sanitized HTML,
 * resolving relative links/images against the upstream GitHub repository.
 */
export function renderGitHubMarkdown(markdown, {
  repository = DEFAULT_REPO,
  fallbackTitle = '',
  ref = 'HEAD',
  anchorPrefix = '',
  linkIssues = true,
  resolveRelative,
} = {}) {
  const source = typeof markdown === 'string' ? markdown : '';
  if (!source.trim()) {
    return {html: '', headings: [], excerpt: ''};
  }

  // Convert standalone #123 references into links to the upstream issue/PR.
  const linkedSource = linkIssues ? source.replace(
      /(^|[\s(])#(\d+)\b/g,
      `$1[#$2](https://github.com/${repository}/issues/$2)`,
  ) : source;

  const parsed = parseMarkdown(linkedSource, fallbackTitle);
  const resolve = (target, image) => {
    const resolved = resolveGitHubRelative(target, repository, image, ref);
    if (!resolved || !resolveRelative || target.startsWith('#') ||
        /^[a-z][a-z\d+.-]*:/i.test(target) || target.startsWith('//')) {
      return resolved;
    }
    return resolveRelative(target, image) ?? resolved;
  };
  visitElements(parsed.tree, (node) => {
    if (anchorPrefix && node.properties?.id) {
      node.properties.id = `${anchorPrefix}${node.properties.id}`;
    }

    if (node.tagName === 'a' && typeof node.properties?.href === 'string') {
      const resolved = resolve(node.properties.href, false);
      if (resolved) {
        const anchor = resolved.slice(1);
        node.properties.href = resolved.startsWith('#') &&
          parsed.anchors.has(anchor) ? `#${anchorPrefix}${anchor}` : resolved;
        if (!resolved.startsWith('#')) {
          node.properties.rel = 'noopener noreferrer';
        }
      } else {
        delete node.properties.href;
      }
    }
    if (node.tagName === 'img' && typeof node.properties?.src === 'string') {
      const resolved = resolve(node.properties.src, true);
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
    headings: parsed.headings.map((heading) => ({
      ...heading, id: `${anchorPrefix}${heading.id}`,
    })),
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
