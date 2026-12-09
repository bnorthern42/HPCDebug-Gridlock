import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {afterEach} from 'vitest';

export const PROJECT_ROOT = fs.realpathSync(
    fileURLToPath(new URL('../..', import.meta.url)));
const FIXTURE = new URL('../fixtures/upstream/', import.meta.url);
const workspaces = [];

export function fixture() {
  let parent = PROJECT_ROOT;
  for (const name of ['.work', 'tests']) {
    parent = path.join(parent, name);
    try {
      fs.mkdirSync(parent, {mode: 0o700});
    } catch (error) {
      if (error.code !== 'EEXIST') {
        throw error;
      }
    }
    if (!fs.lstatSync(parent).isDirectory()) {
      throw new Error('Test workspace must be a real directory.');
    }
  }
  const root = fs.mkdtempSync(path.join(parent, 'isolation-'));
  workspaces.push(root);
  const sourceRoot = path.join(root, 'upstream');
  fs.cpSync(fileURLToPath(FIXTURE), sourceRoot, {recursive: true});
  fs.mkdirSync(path.join(sourceRoot, '.git'));
  fs.writeFileSync(
      path.join(sourceRoot, '.git', 'HEAD'), 'ref: refs/heads/test\n');
  fs.writeFileSync(
      path.join(sourceRoot, '.git', 'index'), 'synthetic metadata');
  const overrides = {
    sourceRoot,
    workRoot: path.join(root, 'site'),
  };
  return {
    root,
    sourceRoot,
    output: path.join(overrides.workRoot, 'generated'),
    overrides,
  };
}

afterEach(() => {
  for (const root of workspaces.splice(0)) {
    if (fs.realpathSync(root) !== root) {
      throw new Error('Test workspace moved outside its original path.');
    }
    fs.rmSync(root, {recursive: true});
  }
});

export function snapshot(root) {
  const entries = {};
  function visit(directory) {
    for (const name of fs.readdirSync(directory).sort()) {
      const filename = path.join(directory, name);
      const meta = fs.lstatSync(filename);
      const entry = {mode: meta.mode, inode: meta.ino, mtime: meta.mtimeMs};
      entries[path.relative(root, filename)] = entry;
      if (meta.isSymbolicLink()) {
        entry.target = fs.readlinkSync(filename);
      } else if (meta.isDirectory()) {
        visit(filename);
      } else {
        entry.hash = createHash('sha256').update(
            fs.readFileSync(filename)).digest('hex');
      }
    }
  }
  visit(root);
  return entries;
}
