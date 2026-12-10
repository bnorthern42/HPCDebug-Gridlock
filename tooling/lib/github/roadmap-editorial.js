import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import {unified} from 'unified';

const parser = unified().use(remarkParse).use(remarkGfm);

function text(node) {
  return node.value ?? (node.children ?? []).map(text).join('');
}

function headingStatus(title) {
  if (/\b(completed|shipped|released)\b/i.test(title)) {
    return 'Completed';
  }
  if (/\b(in progress|actively developing|under development)\b/i.test(title)) {
    return 'In progress';
  }
  if (/\b(long[- ]term|future direction)\b/i.test(title)) {
    return 'Long-term direction';
  }
  if (/\bplanned\b/i.test(title) && /\bexploratory\b/i.test(title)) {
    return 'Planned & exploratory';
  }
  if (/\bplanned\b/i.test(title)) {
    return 'Planned';
  }
  if (/\bexploratory\b/i.test(title)) {
    return 'Exploratory';
  }
  return null;
}

/** Derives editable sections, item states, and details from upstream Markdown. */
export function structureRoadmap(markdown) {
  const tree = parser.parse(markdown);
  const raw = ({position}) => markdown.slice(
      position.start.offset, position.end.offset);
  const sections = [];
  const introduction = [];
  const levels = [];
  let active;

  for (const node of tree.children) {
    if (node.type === 'heading') {
      if (node.depth === 1 && !active) {
        continue;
      }
      while (levels.length && levels.at(-1).depth >= node.depth) {
        levels.pop();
      }
      const title = text(node);
      const status = headingStatus(title) ?? levels.at(-1)?.status ?? null;
      const ownRelease = /\bcompleted in\s+`?(v\d+\.\d+\.\d+)\b/i
          .exec(title)?.[1] ?? null;
      active = {
        title, depth: node.depth, status,
        release: status === 'Completed' ?
          ownRelease ?? levels.at(-1)?.release ?? null : null,
        introduction: [], items: [],
      };
      levels.push(active);
      sections.push(active);
    } else if (node.type !== 'thematicBreak') {
      if (!active || node.type !== 'list') {
        (active?.introduction ?? introduction).push(raw(node));
        continue;
      }
      for (const item of node.children) {
        const paragraph = item.children.find(({type}) => type === 'paragraph');
        const strong = paragraph?.children.find(({type}) => type === 'strong');
        const title = text(strong ?? paragraph ?? item).trim().replace(/:$/, '');
        const status = item.checked === true ? 'Completed' :
          item.checked === false ? (active.status && active.status !== 'Completed' ?
            active.status : 'Open') : active.status;
        const inline = strong && paragraph.children.slice(
            paragraph.children.indexOf(strong) + 1).map(text).join('').trim();
        const nested = item.children.find(({type}) => type === 'list');
        const detail = inline?.replace(/^\s*(?:\([^)]*\))?\s*:\s*/, '') ||
          (nested ? text(nested.children[0]) : '');
        const summary = detail.length > 235 ?
          `${detail.slice(0, 235).replace(/\s+\S*$/, '')}…` : detail;
        const related = [];
        for (const inline of paragraph?.children ?? []) {
          if (inline.type === 'link') {
            related.push(raw(inline));
          } else if (inline.type === 'text') {
            for (const match of inline.value.matchAll(/(?:^|\s)#(\d+)\b/g)) {
              related.push(`[Issue #${match[1]}](https://github.com/bnorthern42/GridLock/issues/${match[1]})`);
            }
          }
        }
        active.items.push({
          title, status, summary, related: [...new Set(related)],
          markdown: raw(item),
        });
      }
    }
  }
  return {introduction, sections};
}
