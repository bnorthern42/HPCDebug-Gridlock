import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {FilesystemError} from '../tooling/lib/filesystem/errors.js';
import {
  containsPath,
  inspectPath,
  validatePath,
} from '../tooling/lib/filesystem/path-resolution.js';

const PROJECT_ROOT = fs.realpathSync(
    fileURLToPath(new URL('..', import.meta.url)));
const WORKSPACE = path.join(PROJECT_ROOT, '.work');
const configs = new WeakSet();
const OUTPUT_DEFAULTS = {
  generatedRoot: 'generated',
  assetRoot: 'assets',
  testRoot: 'tests',
  reportRoot: 'reports',
};

export const PROJECT_DEFAULTS = Object.freeze({
  name: 'HPCDebug.com',
  product: 'GridLock',
  productionDomain: 'https://hpcdebug.com',
  initialBranch: 'v0.15.0-stability-run',
  sourceRoot: '../Gridlock',
  workRoot: '.work',
});

function invalid(message, cause) {
  return new FilesystemError('INVALID_CONFIG', message, cause);
}

function overlaps(first, second) {
  return containsPath(first, second) || containsPath(second, first);
}

function readSetting(key, input, resolve) {
  try {
    validatePath(input);
    return resolve(input);
  } catch (error) {
    throw invalid(`Check ${key}: ${error.message}`, error);
  }
}

function outputDirectory(input) {
  const result = inspectPath(PROJECT_ROOT, input);
  if (result.stat && !result.stat.isDirectory()) {
    throw invalid('Managed directories must be directories.');
  }
  return result.path;
}

/**
 * Resolves overrides relative to the website root and validates named roots.
 * Accepts a previously validated configuration without expanding its authority.
 */
export function createProjectConfig(overrides = {}) {
  if (configs.has(overrides)) {
    return overrides;
  }
  if (!overrides || typeof overrides !== 'object' || Array.isArray(overrides)) {
    throw invalid('Project settings must be an object.');
  }
  for (const key of Object.keys(overrides)) {
    if (key !== 'sourceRoot' && key !== 'workRoot' &&
        !Object.hasOwn(OUTPUT_DEFAULTS, key)) {
      throw invalid(`Unknown project setting: ${key}.`);
    }
  }

  const settings = {...PROJECT_DEFAULTS, ...overrides};
  const sourceRoot = readSetting('sourceRoot', settings.sourceRoot, (value) => {
    const source = fs.realpathSync(path.resolve(PROJECT_ROOT, value));
    if (source === path.parse(source).root ||
        !fs.statSync(source).isDirectory()) {
      throw invalid('The source must be an existing non-root directory.');
    }
    return source;
  });
  const workRoot = readSetting('workRoot', settings.workRoot, outputDirectory);
  if (!containsPath(WORKSPACE, workRoot) || overlaps(workRoot, sourceRoot)) {
    throw invalid('workRoot must stay in .work and be disjoint from ' +
        'sourceRoot.');
  }

  const config = {
    ...PROJECT_DEFAULTS,
    projectRoot: PROJECT_ROOT,
    sourceRoot,
    workRoot,
  };
  const outputRoots = [];
  for (const [key, name] of Object.entries(OUTPUT_DEFAULTS)) {
    const value = Object.hasOwn(overrides, key) ?
      overrides[key] : path.join(workRoot, name);
    const directory = readSetting(key, value, outputDirectory);
    if (directory === workRoot || !containsPath(workRoot, directory) ||
        outputRoots.some((output) => overlaps(output, directory))) {
      throw invalid(`${key} must be a disjoint subdirectory of workRoot.`);
    }
    config[key] = directory;
    outputRoots.push(directory);
  }

  config.outputRoots = Object.freeze(outputRoots);
  configs.add(config);
  return Object.freeze(config);
}
