import {MARKDOWN_EXTENSION} from '../git/tree-reader.js';

const ROOT_README = /^readme(?:\.(?:md|markdown|mdown|mdx|rst|txt))?$/i;

/** Measures committed documentation presence using Git tree metadata only. */
export function inventoryDocumentation(reader, revision) {
  let docsDirectoryExists = false;
  let markdownFileCount = 0;
  let nonemptyMarkdownFileCount = 0;
  let rootReadmeAvailable = false;
  for (const entry of reader.listTree(revision)) {
    if (entry.kind === 'directory' && entry.path === 'docs') {
      docsDirectoryExists = true;
    }
    if (entry.kind !== 'file' && entry.kind !== 'markdown') {
      continue;
    }
    if (ROOT_README.test(entry.path)) {
      rootReadmeAvailable = true;
    }
    if (entry.path.startsWith('docs/') && MARKDOWN_EXTENSION.test(entry.path)) {
      markdownFileCount++;
      if (entry.sizeBytes > 0) {
        nonemptyMarkdownFileCount++;
      }
    }
  }
  return {
    docsDirectoryExists,
    available: nonemptyMarkdownFileCount > 0,
    markdownFileCount,
    nonemptyMarkdownFileCount,
    rootReadmeAvailable,
  };
}
