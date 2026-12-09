import { existsSync, readFileSync } from 'node:fs';

const publicDir = new URL('../public/', import.meta.url);
const cache = new Map();

function readDimensions(file) {
  const data = readFileSync(file);
  if (data.toString('ascii', 0, 4) !== 'RIFF' || data.toString('ascii', 8, 12) !== 'WEBP') return;

  for (let offset = 12; offset + 8 <= data.length;) {
    const type = data.toString('ascii', offset, offset + 4);
    const size = data.readUInt32LE(offset + 4);
    const start = offset + 8;
    if (start + size > data.length) return;

    if (type === 'VP8X' && size >= 10) {
      return { width: data.readUIntLE(start + 4, 3) + 1, height: data.readUIntLE(start + 7, 3) + 1 };
    }
    if (type === 'VP8L' && size >= 5 && data[start] === 0x2f) {
      const bits = data.readUInt32LE(start + 1);
      return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
    }
    if (type === 'VP8 ' && size >= 10 && data.readUIntLE(start + 3, 3) === 0x2a019d) {
      return { width: data.readUInt16LE(start + 6) & 0x3fff, height: data.readUInt16LE(start + 8) & 0x3fff };
    }
    offset = start + size + (size % 2);
  }
}

export function artworkImageInfo(src) {
  if (!/^\/artworks\/[\w-]+\.webp$/.test(src)) return;
  if (cache.has(src)) return cache.get(src);
  const dimensions = readDimensions(new URL('.' + src, publicDir));
  if (!dimensions?.width || !dimensions.height) throw new Error('Invalid WebP dimensions: ' + src);

  const candidates = [];
  for (const width of [480, 960]) {
    const variant = src.replace(/\.webp$/, '-' + width + '.webp');
    if (width < dimensions.width && existsSync(new URL('.' + variant, publicDir))) {
      candidates.push(variant + ' ' + width + 'w');
    }
  }
  candidates.push(src + ' ' + dimensions.width + 'w');
  const info = { ...dimensions, srcset: candidates.join(', ') };
  cache.set(src, info);
  return info;
}
