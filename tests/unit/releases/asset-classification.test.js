import {describe, expect, it} from 'vitest';

import {
  classifyReleaseAssets,
  detectArchitecture,
  parseVerificationFile,
} from '../../../src/lib/release-assets.js';

function makeAsset(name, size = 1024) {
  return {
    name,
    size,
    browserDownloadUrl: `https://github.com/bnorthern42/GridLock/releases/download/v0.14.2/${name}`,
  };
}

describe('release asset classification', () => {
  it('classifies standard, tutorial, and debian packages and associates sha256 checksums', () => {
    const assets = [
      makeAsset('GridLock-0.14.2-Tutorials-x86_64.AppImage', 59000000),
      makeAsset('GridLock-0.14.2-Tutorials-x86_64.AppImage.sha256', 96),
      makeAsset('GridLock-0.14.2-x86_64.AppImage', 58900000),
      makeAsset('GridLock-0.14.2-x86_64.AppImage.sha256', 90),
      makeAsset('gridlock_0.14.2_amd64.deb', 6100000),
      makeAsset('gridlock_0.14.2_amd64.deb.sha256', 84),
    ];

    const result = classifyReleaseAssets(assets);
    expect(result.packages).toHaveLength(3);
    expect(result.unclassified).toHaveLength(0);
    expect(result.unmatchedVerifications).toHaveLength(0);

    // Standard AppImage sorts before Tutorials variant, followed by Debian/Ubuntu.
    expect(result.packages.map((p) => p.title)).toEqual([
      'AppImage',
      'AppImage + Tutorials',
      'Debian / Ubuntu',
    ]);

    expect(result.packages[0]).toMatchObject({
      formatId: 'appimage',
      os: 'Linux',
      arch: 'x86-64',
      variant: null,
      version: '0.14.2',
    });
    expect(result.packages[0].verifications).toHaveLength(1);
    expect(result.packages[0].verifications[0].label).toBe('SHA-256 checksum');
    expect(result.packages[0].verifications[0].asset.name).toBe(
        'GridLock-0.14.2-x86_64.AppImage.sha256');

    expect(result.packages[1]).toMatchObject({
      formatId: 'appimage',
      os: 'Linux',
      arch: 'x86-64',
      variant: 'Tutorials',
    });
    expect(result.packages[1].verifications[0].asset.name).toBe(
        'GridLock-0.14.2-Tutorials-x86_64.AppImage.sha256');

    expect(result.packages[2]).toMatchObject({
      formatId: 'deb',
      os: 'Linux',
      arch: 'x86-64',
      variant: null,
      version: '0.14.2',
    });
    expect(result.packages[2].verifications[0].asset.name).toBe(
        'gridlock_0.14.2_amd64.deb.sha256');
  });

  it('recognizes RPM, Flatpak, tar, zip, and normalized architectures', () => {
    const assets = [
      makeAsset('gridlock-1.0.0-aarch64.rpm'),
      makeAsset('gridlock-1.0.0-aarch64.rpm.sig'),
      makeAsset('gridlock-1.0.0-riscv64.flatpak'),
      makeAsset('gridlock-1.0.0-linux-arm64.tar.gz'),
      makeAsset('gridlock-1.0.0-linux-x64.zip'),
    ];

    const result = classifyReleaseAssets(assets);
    expect(result.packages.map((p) => [p.title, p.arch])).toEqual([
      ['Fedora / RHEL (RPM)', 'ARM64'],
      ['Flatpak Bundle', 'RISC-V 64'],
      ['Tar Archive', 'ARM64'],
      ['ZIP Archive', 'x86-64'],
    ]);
    expect(result.packages[0].verifications[0].label).toBe('Signature');
  });

  it('handles unfamiliar formats and standalone checksum files gracefully', () => {
    const assets = [
      makeAsset('GridLock.toolpak', 4200000),
      makeAsset('SHA256SUMS', 256),
      makeAsset('orphan.bin.sha512', 128),
    ];

    const result = classifyReleaseAssets(assets);
    expect(result.packages).toHaveLength(0);
    expect(result.unclassified).toHaveLength(1);
    expect(result.unclassified[0].asset.name).toBe('GridLock.toolpak');
    expect(result.unmatchedVerifications).toHaveLength(2);
  });

  it('normalizes equivalent architecture tokens and detects verification suffixes', () => {
    expect(detectArchitecture('gridlock_0.14.2_amd64.deb').label).toBe('x86-64');
    expect(detectArchitecture('GridLock-0.14.2-x86_64.AppImage').label).toBe('x86-64');
    expect(detectArchitecture('gridlock-arm64.tar.xz').label).toBe('ARM64');
    expect(detectArchitecture('gridlock-aarch64.AppImage').label).toBe('ARM64');
    expect(parseVerificationFile('foo.AppImage.sha512')).toMatchObject({
      kind: 'sha512',
      targetName: 'foo.AppImage',
    });
  });
});
