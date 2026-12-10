import {parseMarkdown} from '../docs/markdown.js';

const categories = {
  features: 'Features',
  architecture: 'Engineering',
  fixes: 'Fixes & stability',
  other: 'Other changes',
};

function text(node) {
  return node.value ?? (node.children ?? []).map(text).join('');
}

function clip(value, limit) {
  return value.length <= limit ? value :
    `${value.slice(0, limit + 1).replace(/\s+\S*$/, '')}…`;
}

function category(label) {
  if (/\b(fix\w*|hotfix|stability|security|regressions?)\b/i.test(label)) {
    return 'fixes';
  }
  if (/\b(architectur\w*|refactor\w*|performance|changed|internals?)\b/i
      .test(label)) {
    return 'architecture';
  }
  if (/\b(added|features?|enhancements?|highlights)\b/i.test(label)) {
    return 'features';
  }
  return 'other';
}

function entryText(node) {
  const lead = node.children?.find(({type}) => type === 'element');
  if (lead?.tagName === 'strong') {
    return text(lead).replace(/\s+\([^()]*\):?$/, '').replace(/:$/, '');
  }
  if (lead?.tagName === 'p') {
    return entryText(lead);
  }
  return text({
    children: (node.children ?? []).filter(({tagName}) =>
      tagName !== 'ul' && tagName !== 'ol'),
  }).trim();
}

function isBoilerplate(value) {
  return /^(?:full changelog|compare changes|new contributors)\b/i.test(value);
}

function cleanTitle(value, tagName) {
  const version = tagName.replace(/^v/i, '');
  const prefix = value.replace(/^\p{Extended_Pictographic}+\s*/u, '')
      .replace(/^gridlock\s*/i, '');
  const cleaned = prefix.toLowerCase().startsWith(tagName.toLowerCase()) ?
    prefix.slice(tagName.length) : prefix.startsWith(version) ?
      prefix.slice(version.length) : prefix;
  return cleaned.trim().replace(/^[-–—:(\s]+|[)\s]+$/g, '')
      .replace(/^alpha\s*\(|^beta\s*\(/i, '');
}

/**
 * Extracts a small, plain-text overview from the Markdown structure.
 * The unabridged notes are rendered independently.
 */
export function summarizeRelease({tagName, name, body = ''}) {
  const {tree} = parseMarkdown(body ?? '', tagName);
  const groups = new Map();
  let headline = cleanTitle(name ?? '', tagName);
  let introduction = '';
  let group = 'other';
  let headingSeen = false;

  function add(value, target) {
    const normalized = value.replace(/\s+/g, ' ').trim();
    if (!normalized || isBoilerplate(normalized)) {
      return;
    }
    const entries = groups.get(target) ?? new Set();
    entries.add(clip(normalized, 165));
    groups.set(target, entries);
  }

  for (const node of tree.children) {
    const value = text(node).replace(/\s+/g, ' ').trim();
    if (/^h[1-6]$/.test(node.tagName)) {
      const headingTag = value.match(/^\[?v?(\d+\.\d+\.\d+)/i);
      if (headingTag && !tagName.includes(headingTag[1])) {
        break;
      }
      if (isBoilerplate(value) || /^changelog$/i.test(value)) {
        continue;
      }
      group = category(value);
      const candidate = cleanTitle(value, tagName);
      if (!candidate || /^(?:release notes|what.s (?:new|changed)|added|changed|fixed|removed|highlights|a note from)\b/i
          .test(candidate)) {
        continue;
      }
      if (candidate !== value && !headline) {
        headline = candidate;
      } else if (candidate === value && candidate.split(' ').length >= 4) {
        add(candidate.replace(/\s*\(\[.*$/, ''), group);
      }
      headingSeen = true;
    } else if (node.tagName === 'ul' || node.tagName === 'ol') {
      for (const item of node.children.filter(({tagName}) => tagName === 'li')) {
        add(entryText(item), group);
      }
      headingSeen = true;
    } else if (node.tagName === 'p' && !headingSeen && !introduction &&
        value.length >= 30 && !isBoilerplate(value) &&
        !/^(?:all notable|the format is based|https?:)/i.test(value)) {
      introduction = clip(value, 340);
    }
  }

  if (/^(?:release notes|alpha|beta|hotfix(?: \(\d{4}-.*)?)$/i.test(headline)) {
    headline = '';
  }
  if (!headline) {
    const first = groups.get('features') ?? groups.get('fixes') ??
      groups.values().next().value;
    headline = first?.values().next().value ?? '';
  }

  return {
    headline: clip(headline, 105) || (isBoilerplate((body ?? '').trim()) ?
      'Release comparison' : `GridLock ${tagName}`),
    introduction,
    groups: [...groups].map(([key, entries]) => ({
      label: categories[key],
      entries: [...entries].slice(0, 2),
    })),
  };
}
