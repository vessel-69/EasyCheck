import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Dependency-free PWA icon generator.
 * Draws an emerald rounded square with a white check mark, anti-aliased.
 */

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "public", "icons");
mkdirSync(outDir, { recursive: true });

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuffer = Buffer.from(type, "ascii");
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function encodePng(width, height, pixels) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0; // filter: none
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const clamp01 = (value) => Math.min(1, Math.max(0, value));

function roundedRectCoverage(x, y, size, radius) {
  const half = size / 2;
  const cx = x - half + 0.5;
  const cy = y - half + 0.5;
  const qx = Math.abs(cx) - (half - radius);
  const qy = Math.abs(cy) - (half - radius);
  const outside =
    Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
  return clamp01(0.5 - outside);
}

function segmentDistance(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSq = dx * dx + dy * dy;
  const t = lengthSq === 0 ? 0 : clamp01(((px - ax) * dx + (py - ay) * dy) / lengthSq);
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function render(size, { maskable = false } = {}) {
  const pixels = Buffer.alloc(size * size * 4);
  const radius = maskable ? 0 : size * 0.225;
  const scale = maskable ? 0.74 : 1;
  const points = [
    [0.265, 0.525],
    [0.435, 0.695],
    [0.745, 0.335],
  ].map(([px, py]) => [
    size / 2 + (px * size - size / 2) * scale,
    size / 2 + (py * size - size / 2) * scale,
  ]);
  const stroke = size * 0.083 * scale;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const t = (x + y) / (2 * size);
      let r = 4 + (13 - 4) * t;
      let g = 120 + (148 - 120) * t;
      let b = 87 + (136 - 87) * t;

      const d1 = segmentDistance(x, y, points[0][0], points[0][1], points[1][0], points[1][1]);
      const d2 = segmentDistance(x, y, points[1][0], points[1][1], points[2][0], points[2][1]);
      const checkCoverage = clamp01(stroke / 2 + 0.75 - Math.min(d1, d2));

      r = r + (255 - r) * checkCoverage;
      g = g + (255 - g) * checkCoverage;
      b = b + (255 - b) * checkCoverage;

      const alpha = maskable ? 255 : Math.round(roundedRectCoverage(x, y, size, radius) * 255);

      const offset = (y * size + x) * 4;
      pixels[offset] = Math.round(r);
      pixels[offset + 1] = Math.round(g);
      pixels[offset + 2] = Math.round(b);
      pixels[offset + 3] = alpha;
    }
  }

  return encodePng(size, size, pixels);
}

const outputs = [
  ["icon-192.png", render(192)],
  ["icon-512.png", render(512)],
  ["icon-512-maskable.png", render(512, { maskable: true })],
  ["apple-touch-icon.png", render(180)],
  ["favicon-32.png", render(32)],
];

for (const [name, data] of outputs) {
  writeFileSync(join(outDir, name), data);
  console.log(`wrote public/icons/${name} (${data.length} bytes)`);
}
