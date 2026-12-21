import {describe, expect, it} from 'vitest';

import {refactorInstallationPage} from '../../../tooling/lib/docs/install-page-refactor.js';

describe('refactorInstallationPage', () => {
  it('omits duplicate Quick Picker when upstream provides the single nav bar', () => {
    const body = [
      '**Bazel is GridLock’s canonical build system**.',
      '',
      '[Install from source](#install-from-source) · [Prebuilt packages](#prebuilt-packages)',
      '',
      '## Prebuilt packages',
      '',
      'To skip compilation, download **one** package from [GitHub Releases](https://github.com/bnorthern42/GridLock/releases):',
    ].join('\n');

    const result = refactorInstallationPage(body, 'v0.19.0');
    expect(result).not.toContain('## Quick Picker');
    expect(result).toContain('from the [HPCDebug Downloads page](/download/)');
    expect(result).toContain('https://github.com/bnorthern42/GridLock/releases/tag/v0.19.0');
    expect(result).toMatch(/metadata\):$/);
  });

  it('inserts release-aware Quick Picker on legacy layouts and matches period endings', () => {
    const body = [
      'Intro paragraph.',
      '',
      '---',
      '',
      'Download packages from [GitHub Releases](https://github.com/bnorthern42/GridLock/releases).',
    ].join('\n');

    const result = refactorInstallationPage(body, 'v0.18.0');
    expect(result).toContain('## Quick Picker');
    expect(result).toContain('Download `v0.18.0` packages & SHA-256 checksums');
    expect(result).not.toContain('49 headless test targets');
    expect(result).not.toContain('+ Ninja');
    expect(result).toContain('https://github.com/bnorthern42/GridLock/releases/tag/v0.18.0');
    expect(result).toMatch(/metadata\)\.$/);
  });
});
