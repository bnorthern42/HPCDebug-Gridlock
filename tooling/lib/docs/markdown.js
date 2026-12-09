import GithubSlugger from 'github-slugger';
import rehypeHighlight from 'rehype-highlight';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize, {defaultSchema} from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import {unified} from 'unified';

import {enhanceRichMarkdownTree} from './rich-markdown.js';

const parser = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, {allowDangerousHtml: true, clobberPrefix: ''})
    .use(rehypeRaw);
const sanitizer = unified().use(rehypeSanitize, {
  ...defaultSchema,
  strip: [...defaultSchema.strip, 'iframe', 'style', 'svg', 'math', 'object'],
});
const renderer = unified().use(rehypeHighlight, {
  detect: false,
  plainText: ['mermaid', 'text', 'plaintext'],
}).use(rehypeStringify);

export function visitElements(node, visit) {
  if (node.type === 'element') {
    visit(node);
  }
  for (const child of node.children ?? []) {
    visitElements(child, visit);
  }
}

function textContent(node) {
  if (node.type === 'text') {
    return node.value;
  }
  if (node.tagName === 'img') {
    return node.properties.alt ?? '';
  }
  return (node.children ?? []).map(textContent).join('');
}

/** Parses untrusted Markdown and collects headings after HTML sanitization. */
export function parseMarkdown(markdown, fallback, transform = () => {}) {
  const raw = parser.runSync(parser.parse(markdown));
  transform(raw);
  const tree = sanitizer.runSync(raw);
  enhanceRichMarkdownTree(tree);
  const headings = [];
  const anchors = new Set();
  const slugger = new GithubSlugger();
  visitElements(tree, (node) => {
    if (node.properties.id) {
      anchors.add(node.properties.id);
    }
  });
  visitElements(tree, (node) => {
    if (!/^h[1-6]$/.test(node.tagName)) {
      return;
    }
    const level = Number(node.tagName[1]);
    const title = textContent(node).trim();
    let id = slugger.slug(title || 'section');
    while (anchors.has(id) || id === 'main') {
      id = slugger.slug(title || 'section');
    }
    node.properties.id = id;
    anchors.add(id);
    headings.push({title, level, id});
  });
  const heading = headings.find(({level}) => level === 1);
  return {tree, headings, anchors, title: heading?.title || fallback,
    showTitle: !heading};
}

export function renderMarkdown(tree) {
  return renderer.stringify(renderer.runSync(tree));
}
