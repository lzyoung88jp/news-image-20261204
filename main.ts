// news-image-20261204 entry (Node 22, TypeScript, standard library only).
//
// Copies the entry.png that sits beside this file into the output directory, then checks the copy against the
// gate's limits and reports each one it breaks on stderr. Silent when the picture is within every limit.
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const GATE = { maxBytes: 1_048_576, maxWidth: 1024, maxHeight: 1024 } as const;

type Format = 'png' | 'jpeg';
interface Picture {
  format: Format | null;
  width: number | null;
  height: number | null;
}

const source = fileURLToPath(new URL('./entry.png', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const target = join(outDir, 'entry.png');

copyFileSync(source, target);

for (const problem of violations(readFileSync(target))) {
  process.stderr.write(`${problem}\n`);
}

/** One message per gate limit the bytes break; an empty list when they pass. */
function violations(data: Buffer): string[] {
  const out: string[] = [];
  if (data.length > GATE.maxBytes) {
    out.push(`entry.png: ${data.length} bytes exceeds the ${GATE.maxBytes}-byte limit`);
  }
  const pic = inspect(data);
  if (pic.format === null) {
    out.push('entry.png: not a PNG or JPEG (magic bytes not recognised)');
  } else if (pic.width === null || pic.height === null) {
    out.push(`entry.png: ${pic.format.toUpperCase()} header unreadable, pixel size unknown`);
  } else if (pic.width > GATE.maxWidth || pic.height > GATE.maxHeight) {
    out.push(`entry.png: ${pic.width}x${pic.height} pixels exceeds the ${GATE.maxWidth}x${GATE.maxHeight} limit`);
  } else if (pic.width < 1 || pic.height < 1) {
    out.push(`entry.png: ${pic.width}x${pic.height} pixels has an empty dimension`);
  }
  return out;
}

/** Detects PNG or JPEG by magic bytes and reads the pixel size from IHDR or the first SOF segment. */
function inspect(data: Buffer): Picture {
  const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (data.length >= 8 && data.subarray(0, 8).equals(PNG_MAGIC)) {
    // IHDR must be the first chunk: length(4) type(4) width(4) height(4) ...
    if (data.length >= 24 && data.toString('latin1', 12, 16) === 'IHDR') {
      return { format: 'png', width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
    }
    return { format: 'png', width: null, height: null };
  }

  if (data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) {
    const size = jpegFrameSize(data);
    return { format: 'jpeg', width: size?.width ?? null, height: size?.height ?? null };
  }

  return { format: null, width: null, height: null };
}

/** Walks JPEG marker segments from after SOI until a start-of-frame marker, returning its dimensions. */
function jpegFrameSize(data: Buffer): { width: number; height: number } | null {
  let pos = 2;
  while (pos + 1 < data.length) {
    if (data[pos] !== 0xff) return null;
    const marker = data[pos + 1]!;
    if (marker === 0xff) {
      pos += 1; // fill byte
      continue;
    }
    // Standalone markers carry no length field.
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
      pos += 2;
      continue;
    }
    // End of image or start of scan before any frame header: no size to read.
    if (marker === 0xd9 || marker === 0xda) return null;
    if (pos + 4 > data.length) return null;
    const segLen = data.readUInt16BE(pos + 2);
    // SOF0..SOF15, excluding DHT (C4), JPG (C8) and DAC (CC), which share the range.
    const isFrame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isFrame) {
      // segment: length(2) precision(1) height(2) width(2)
      if (pos + 9 > data.length) return null;
      return { height: data.readUInt16BE(pos + 5), width: data.readUInt16BE(pos + 7) };
    }
    if (segLen < 2) return null;
    pos += 2 + segLen;
  }
  return null;
}
