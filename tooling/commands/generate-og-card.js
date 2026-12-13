import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ICON_PATH = path.join(ROOT, 'public/icon.png');
const OUT_PATH = path.join(ROOT, 'public/og-card.png');

const PILLS = [
  'C++23',
  'MPI',
  'OpenMP',
  'GDB / LLDB',
  'x86-64 / ARMv8',
];

function buildSvg(iconBase64) {
  let pillX = 160;
  const pillSvg = PILLS.map((label) => {
    const width = Math.round(label.length * 10.5 + 34);
    const x = pillX;
    pillX += width + 12;
    return [
      `<rect x="${x}" y="468" width="${width}" height="38" rx="7" fill="#121b28" stroke="#30445b" stroke-width="1"/>`,
      `<text x="${x + width / 2}" y="492" text-anchor="middle" fill="#e4ebf5" font-family="JetBrains Mono, DejaVu Sans Mono, monospace" font-size="16" font-weight="500">${label}</text>`,
    ].join('\n    ');
  }).join('\n    ');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="glow" cx="25%" cy="18%" r="65%">
      <stop offset="0%" stop-color="#00c8ff" stop-opacity="0.16"/>
      <stop offset="55%" stop-color="#3b82f6" stop-opacity="0.05"/>
      <stop offset="100%" stop-color="#06090f" stop-opacity="0"/>
    </radialGradient>
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1e2d3d" stroke-width="1" stroke-opacity="0.32"/>
    </pattern>
    <clipPath id="iconClip">
      <rect x="160" y="132" width="84" height="84" rx="16"/>
    </clipPath>
  </defs>

  <!-- True-dark Linear canvas + grid + subtle radial lighting -->
  <rect width="1200" height="630" fill="#06090f"/>
  <rect width="1200" height="630" fill="url(#grid)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>

  <!-- Centered 1000x500 safe-zone card -->
  <rect x="100" y="65" width="1000" height="500" rx="16" fill="#0c121c" fill-opacity="0.94" stroke="#30445b" stroke-width="1"/>
  <line x1="100" y1="256" x2="1100" y2="256" stroke="#1e2d3d" stroke-width="1"/>

  <!-- GridLock Emblem -->
  <rect x="158" y="130" width="88" height="88" rx="18" fill="#121b28" stroke="#30445b" stroke-width="1"/>
  <image href="data:image/png;base64,${iconBase64}" x="160" y="132" width="84" height="84" clip-path="url(#iconClip)"/>

  <!-- Title -->
  <text x="272" y="180" fill="#f4f7fc" font-family="Inter, DejaVu Sans, sans-serif" font-size="60" font-weight="700" letter-spacing="-1.5">GridLock</text>
  <text x="274" y="216" fill="#00c8ff" font-family="JetBrains Mono, DejaVu Sans Mono, monospace" font-size="18" font-weight="600" letter-spacing="0.8">OPEN-SOURCE HPC IDE &amp; DEBUGGER</text>

  <!-- HPCDebug.com Domain Badge -->
  <rect x="858" y="134" width="184" height="38" rx="19" fill="#121b28" stroke="#30445b" stroke-width="1"/>
  <circle cx="882" cy="153" r="5" fill="#00c8ff"/>
  <text x="898" y="159" fill="#f4f7fc" font-family="JetBrains Mono, DejaVu Sans Mono, monospace" font-size="16" font-weight="600">HPCDebug.com</text>

  <!-- Primary Subtitle & Description -->
  <text x="160" y="328" fill="#f4f7fc" font-family="Inter, DejaVu Sans, sans-serif" font-size="33" font-weight="600" letter-spacing="-0.6">Native HPC IDE for MPI, OpenMP &amp; GPU Debugging</text>
  <text x="160" y="374" fill="#9baabd" font-family="Inter, DejaVu Sans, sans-serif" font-size="22" font-weight="400">Edit, build, step MPI ranks together, inspect OpenMP thread teams,</text>
  <text x="160" y="408" fill="#9baabd" font-family="Inter, DejaVu Sans, sans-serif" font-size="22" font-weight="400">and analyze memory, registers &amp; assembly in one Linux IDE.</text>

  <!-- Capability Pills -->
  ${pillSvg}
</svg>
`;
}

function main() {
  const iconBase64 = fs.readFileSync(ICON_PATH).toString('base64');
  const svg = buildSvg(iconBase64);
  execFileSync('rsvg-convert', ['-w', '1200', '-h', '630', '-o', OUT_PATH], {
    input: svg,
    stdio: ['pipe', 'inherit', 'inherit'],
  });
  const stat = fs.statSync(OUT_PATH);
  console.log(`Generated ${OUT_PATH} (${stat.size} bytes, 1200x630).`);
}

main();
