import fs from 'node:fs';
import path from 'node:path';

const TESTING_FILE = path.resolve(process.cwd(), '.work/generated/testing.json');

let cached = null;

/** Loads the generated testing reference manifest (C++ suites + E2E JS scripts). */
export function loadTestingManifest() {
  if (cached) {
    return cached;
  }
  if (!fs.existsSync(TESTING_FILE)) {
    return null;
  }
  try {
    cached = JSON.parse(fs.readFileSync(TESTING_FILE, 'utf8'));
    return cached;
  } catch {
    return null;
  }
}
