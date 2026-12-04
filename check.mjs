#!/usr/bin/env node
// Standalone pre-submit check for entry.png (Node, standard library only).
// Usage: node check.mjs      -> prints OK and exits 0, or prints each failure and exits 1.

import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const MAX_BYTES = 1048576;
const MAX_SIDE = 1024;
const file = fileURLToPath(new URL('./entry.png', import.meta.url));

function fail(messages) {
  for (const m of messages) console.error(`FAIL: ${m}`);
  process.exit(1);
}

if (!existsSync(file) || !statSync(file).isFile()) fail([`entry.png not found at ${file}`]);

const data = readFileSync(file);
const problems = [];

if (data.length > MAX_BYTES) problems.push(`entry.png is ${data.length} bytes (max ${MAX_BYTES})`);

const dims = readDimensions(data);
if (dims === null) {
  problems.push('entry.png is not a PNG or JPEG with a readable size header (IHDR / SOF)');
} else if (dims.width > MAX_SIDE || dims.height > MAX_SIDE) {
  problems.push(`entry.png is ${dims.width}x${dims.height} pixels (max ${MAX_SIDE}x${MAX_SIDE})`);
} else if (dims.width < 1 || dims.height < 1) {
  problems.push(`entry.png is ${dims.width}x${dims.height} pixels (must be at least 1x1)`);
}

if (problems.length > 0) fail(problems);
console.log(`OK: entry.png ${dims.format}, ${data.length} bytes, ${dims.width}x${dims.height} pixels`);

/** Returns { format, width, height } from a PNG IHDR or JPEG SOF header, or null. */
function readDimensions(buf) {
  const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (buf.length >= 24 && pngSig.every((v, i) => buf[i] === v)) {
    if (buf.toString('latin1', 12, 16) !== 'IHDR') return null;
    return { format: 'PNG', width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    let i = 2;
    while (i + 4 <= buf.length) {
      if (buf[i] !== 0xff) return null;
      const marker = buf[i + 1];
      if (marker === 0xff) { i += 1; continue; }                                   // fill byte
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) { i += 2; continue; } // no length
      if (marker === 0xd9 || marker === 0xda) return null;                         // EOI / SOS before SOF
      const len = buf.readUInt16BE(i + 2);
      const isSof = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
      if (isSof) {
        if (i + 9 > buf.length) return null;
        return { format: 'JPEG', height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
      }
      if (len < 2) return null;
      i += 2 + len;
    }
  }
  return null;
}
