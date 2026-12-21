import path from 'node:path';

function cleanDocBlock(rawBlock) {
  return String(rawBlock || '')
      .replace(/^\/\*\*?/, '')
      .replace(/\*\/$/, '')
      .split('\n')
      .map((line) => line.replace(/^\s*\*\s?/, '').replace(/^\s*\/\/\/?\s?/, '').trimEnd())
      .join('\n')
      .trim();
}

function extractLeadingComment(text, ext) {
  const normalized = String(text || '').replace(/\r\n/g, '\n');
  if (ext === '.py') {
    const pyDoc = normalized.match(/^(?:#![^\n]*\n)?(?:#[^\n]*\n)*\s*(?:"""([\s\S]*?)"""|'''([\s\S]*?)''')/);
    if (pyDoc) {
      return (pyDoc[1] || pyDoc[2] || '').trim();
    }
    return '';
  }

  // Strip optional shebang line before checking for /** ... */ or /// ...
  const body = normalized.replace(/^#![^\n]*\n/, '');
  const blockMatch = body.match(/^\s*(\/\*\*[\s\S]*?\*\/)/);
  if (blockMatch) {
    const cleaned = cleanDocBlock(blockMatch[1]);
    const briefMatch = cleaned.match(/@brief\s+([\s\S]*?)(?=\n\s*(?:@\w+|Usage:|$))/i);
    if (briefMatch) {
      return briefMatch[1].replace(/\s+/g, ' ').trim();
    }
    const firstPara = cleaned.split(/\n\s*\n/)[0]
        .replace(/@file\s+\S+\s*/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    return firstPara;
  }

  const slashLines = [];
  for (const line of body.split('\n')) {
    if (/^\s*\/\/\/?/.test(line)) {
      slashLines.push(line.replace(/^\s*\/\/\/?\s?/, '').trim());
    } else if (slashLines.length > 0 || line.trim() !== '') {
      break;
    }
  }
  return slashLines.join(' ').replace(/@brief\s+/i, '').trim();
}

function extractCppTestDetails(text) {
  const suites = [];
  const cases = [];
  const includes = [];
  const seenCases = new Set();

  for (const m of text.matchAll(/\bclass\s+([A-Za-z_]\w*)\s*:\s*public\s+(?:QObject|::testing::Test|testing::Test)\b/g)) {
    suites.push(m[1]);
  }
  // QTest slots: void testFoo() or void foo_data()
  for (const m of text.matchAll(/\bvoid\s+(test[A-Za-z0-9_]+)\s*\(\s*\)/g)) {
    if (!seenCases.has(m[1])) {
      seenCases.add(m[1]);
      cases.push({name: m[1], kind: 'case'});
    }
  }
  // GoogleTest / Catch2 style macros if present
  for (const m of text.matchAll(/\bTEST(?:_F|_P)?\s*\(\s*([A-Za-z_]\w*)\s*,\s*([A-Za-z_]\w*)\s*\)/g)) {
    const label = `${m[1]}.${m[2]}`;
    if (!seenCases.has(label)) {
      seenCases.add(label);
      cases.push({name: label, kind: 'case'});
    }
  }
  // Free helper / harness entrypoints when no QTest slots found (e.g. mpi_chaos_target.cpp)
  if (cases.length === 0) {
    for (const m of text.matchAll(/^(?:static\s+)?(?:int|void|bool|GridLockStatus)\s+([a-zA-Z_]\w*)\s*\([^)]*\)\s*\{/gm)) {
      if (m[1] !== 'main' && !seenCases.has(m[1])) {
        seenCases.add(m[1]);
        cases.push({name: m[1], kind: 'helper'});
      }
    }
  }

  for (const m of text.matchAll(/^#include\s+"([^"]+)"/gm)) {
    if (!includes.includes(m[1])) {
      includes.push(m[1]);
    }
  }

  return {suites, cases, includes: includes.slice(0, 12)};
}

function extractJsTestDetails(text) {
  const cases = [];
  const exportsList = [];
  const cliFlags = [];
  const envVars = [];
  const seenCases = new Set();
  const seenFlags = new Set();
  const seenEnv = new Set();

  // E2E register('case-name', timeoutMs, ...)
  for (const m of text.matchAll(/\bregister\s*\(\s*['"]([^'"]+)['"]\s*,\s*(\d+)/g)) {
    if (!seenCases.has(m[1])) {
      seenCases.add(m[1]);
      cases.push({name: m[1], timeoutMs: Number(m[2]), kind: 'e2e'});
    }
  }

  // Exported functions with optional JSDoc
  const exportRegex = /(?:(\/\*\*[\s\S]*?\*\/)\s*)?export\s+(?:async\s+)?function\s+([A-Za-z_$]\w*)\s*\(([^)]*)\)/g;
  for (const m of text.matchAll(exportRegex)) {
    const doc = m[1] ? cleanDocBlock(m[1]) : '';
    const summary = doc.split('\n')
        .filter((l) => !l.trim().startsWith('@'))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
    exportsList.push({
      name: m[2],
      params: m[3].replace(/\s+/g, ' ').trim(),
      summary,
    });
  }

  // CLI flags (--flag)
  for (const m of text.matchAll(/(?:['"`]|\s)(--[a-z][a-z0-9-]{1,30})(?:[\s'"`,=]|$)/g)) {
    if (!seenFlags.has(m[1])) {
      seenFlags.add(m[1]);
      cliFlags.push(m[1]);
    }
  }

  // Environment variables (process.env.FOO or env.FOO)
  for (const m of text.matchAll(/\bprocess\.env\.([A-Z][A-Z0-9_]{2,})\b/g)) {
    if (!seenEnv.has(m[1])) {
      seenEnv.add(m[1]);
      envVars.push(m[1]);
    }
  }

  return {
    cases,
    exports: exportsList,
    cliFlags: cliFlags.slice(0, 16),
    envVars: envVars.sort(),
  };
}

function extractPythonTestDetails(text) {
  const cases = [];
  const cliFlags = [];
  const seenCases = new Set();
  const seenFlags = new Set();
  for (const m of text.matchAll(/^\s*def\s+(test_[A-Za-z0-9_]+)\s*\(/gm)) {
    if (!seenCases.has(m[1])) {
      seenCases.add(m[1]);
      cases.push({name: m[1], kind: 'case'});
    }
  }
  if (cases.length === 0) {
    for (const m of text.matchAll(/^\s*def\s+([a-z][A-Za-z0-9_]+)\s*\(/gm)) {
      if (m[1] !== 'main' && !m[1].startsWith('_') && !seenCases.has(m[1])) {
        seenCases.add(m[1]);
        cases.push({name: m[1], kind: 'helper'});
      }
    }
  }
  for (const m of text.matchAll(/(?:['"`])(--[a-z][a-z0-9-]{1,30})(?:['"`])/g)) {
    if (!seenFlags.has(m[1])) {
      seenFlags.add(m[1]);
      cliFlags.push(m[1]);
    }
  }
  return {cases, cliFlags: cliFlags.slice(0, 16)};
}

function slugForTestFile(filePath) {
  const ext = path.posix.extname(filePath).toLowerCase();
  const stem = filePath.replace(/\.[^.]+$/, '');
  const suffix = (ext === '.hpp' || ext === '.h') ? `-${ext.slice(1)}` : '';
  return `${stem}${suffix}`
      .replace(/[^a-zA-Z0-9/_-]+/g, '-')
      .toLowerCase();
}

const SCRIPT_TESTING_ALLOWLIST = new Set([
  'scripts/run_coverage.sh',
  'scripts/stress_soak.sh',
  'scripts/capture_ui.sh',
  'scripts/lsan_qt.supp',
  'scripts/tsan_qt.supp',
]);

function classifyTestFile(filePath) {
  if (filePath.includes('__pycache__') || filePath.endsWith('.pyc') ||
      filePath.endsWith('README.md')) {
    return null;
  }
  const ext = path.posix.extname(filePath).toLowerCase();
  if ((filePath.startsWith('scripts/') && /e2e/i.test(filePath) &&
      ['.js', '.mjs', '.cjs', '.ts'].includes(ext)) ||
      ((filePath.startsWith('tests/') || filePath.startsWith('testing/')) &&
      ['.js', '.mjs', '.cjs', '.ts'].includes(ext))) {
    return {
      categoryId: 'e2e-js',
      categoryLabel: 'E2E JS Test Scripts',
      language: 'javascript',
      embedSource: true,
    };
  }
  if (SCRIPT_TESTING_ALLOWLIST.has(filePath) ||
      filePath.startsWith('tests/stress/') ||
      filePath.startsWith('tests/e2e/') ||
      filePath.includes('/fixtures/') ||
      filePath.startsWith('tests/scripts/')) {
    return {
      categoryId: 'harnesses-fixtures',
      categoryLabel: 'Test Harnesses & Fixtures',
      language: ext === '.py' ? 'python' :
        ext === '.sh' ? 'bash' :
        ext === '.supp' ? 'suppression' :
        ext === '.mi' ? 'gdb-mi' : 'cpp',
      embedSource: ['.sh', '.supp', '.py', '.mi'].includes(ext) ||
        filePath.startsWith('tests/e2e/'),
    };
  }
  if ((filePath.startsWith('tests/') || filePath.startsWith('testing/')) &&
      ['.cpp', '.cc', '.cxx', '.c', '.hpp', '.h'].includes(ext)) {
    return {
      categoryId: 'cpp-suites',
      categoryLabel: 'C++ Unit & Integration Suites',
      language: ext === '.c' ? 'c' : 'cpp',
      embedSource: false,
    };
  }
  return null;
}

/**
 * Extracts structured testing reference metadata (C++ test suites, harnesses/
 * fixtures, and E2E JS test scripts) from a committed GridLock revision.
 */
export function ingestTestingReference(reader, revision, releaseTag) {
  const tree = reader.listTree(revision);
  const items = [];

  for (const entry of tree) {
    if (entry.type !== 'blob') {
      continue;
    }
    const cls = classifyTestFile(entry.path);
    if (!cls) {
      continue;
    }
    const ext = path.posix.extname(entry.path).toLowerCase();
    const content = reader.readTextFile(revision, entry.path);
    const lines = content.split('\n').length;
    const slug = slugForTestFile(entry.path);
    const baseName = path.posix.basename(entry.path);
    const dirName = path.posix.dirname(entry.path);
    const description = extractLeadingComment(content, ext);

    let details = {
      suites: [],
      cases: [],
      exports: [],
      cliFlags: [],
      envVars: [],
      includes: [],
    };

    if (cls.language === 'javascript') {
      details = {...details, ...extractJsTestDetails(content)};
    } else if (cls.language === 'python') {
      details = {...details, ...extractPythonTestDetails(content)};
    } else if (cls.language === 'cpp' || cls.language === 'c') {
      details = {...details, ...extractCppTestDetails(content)};
    }

    items.push({
      slug,
      path: entry.path,
      name: baseName,
      dir: dirName,
      href: `/docs/cpp/testing/${slug}/`,
      categoryId: cls.categoryId,
      categoryLabel: cls.categoryLabel,
      language: cls.language,
      lines,
      description,
      ...(cls.embedSource ? {sourceText: content} : {}),
      ...details,
    });
  }

  items.sort((a, b) => a.path.localeCompare(b.path));

  const counts = {
    totalFiles: items.length,
    cppSuites: items.filter((i) => i.categoryId === 'cpp-suites').length,
    harnessesAndFixtures: items.filter(
        (i) => i.categoryId === 'harnesses-fixtures').length,
    e2eJsScripts: items.filter((i) => i.categoryId === 'e2e-js').length,
    totalCases: items.reduce(
        (sum, i) => sum + i.cases.length + i.exports.length, 0),
  };

  return {
    schemaVersion: 1,
    releaseTag,
    commitSha: revision.commitSha,
    generatedAt: new Date().toISOString(),
    counts,
    items,
  };
}
