/**
 * Regenerates every favicon, app icon and the social share image in public/.
 * Icons come from public/favicon.svg; the share image is scripts/brand/og.html
 * captured with headless Chrome (override the binary with CHROME_PATH).
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../../', import.meta.url));
const out = (name) => join(root, 'public', name);
const BG = '#0c1202';

const svg = readFileSync(out('favicon.svg'), 'utf8');
const mark = svg.replace(/^[\s\S]*?<rect[^>]*\/>/, '').replace(/<\/svg>\s*$/, '');

/** Full-bleed square for platforms that apply their own mask. */
const bleed = (scale) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${BG}"/>` +
  `<g transform="translate(32 32) scale(${scale}) translate(-32 -32)">${mark}</g></svg>`;

const png = (source, size, opaque = false) => {
  let img = sharp(Buffer.from(source), { density: 1200 }).resize(size, size);
  if (opaque) img = img.flatten({ background: BG });
  return img.png({ compressionLevel: 9 }).toBuffer();
};

function ico(frames) {
  const header = Buffer.alloc(6 + frames.length * 16);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(frames.length, 4);
  let offset = header.length;
  frames.forEach(({ size, data }, i) => {
    const at = 6 + i * 16;
    header.writeUInt8(size, at);
    header.writeUInt8(size, at + 1);
    header.writeUInt16LE(1, at + 4);
    header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(data.length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...frames.map((f) => f.data)]);
}

const frames = await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(svg, size) })));
writeFileSync(out('favicon.ico'), ico(frames));
writeFileSync(out('favicon-96.png'), await png(svg, 96));
writeFileSync(out('icon-192.png'), await png(svg, 192));
writeFileSync(out('icon-512.png'), await png(svg, 512));
writeFileSync(out('apple-touch-icon.png'), await png(bleed(0.92), 180, true));
// Maskable icons must keep the artwork inside the central 80% circle.
writeFileSync(out('icon-maskable-512.png'), await png(bleed(0.78), 512, true));

const chrome = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const shot = join(tmpdir(), `playbae-og-${process.pid}.png`);
execFileSync(chrome, [
  '--headless=new',
  '--disable-gpu',
  '--hide-scrollbars',
  '--force-device-scale-factor=1',
  '--allow-file-access-from-files',
  '--virtual-time-budget=3000',
  '--window-size=1200,630',
  `--screenshot=${shot}`,
  pathToFileURL(join(root, 'scripts/brand/og.html')).href,
], { stdio: 'ignore' });
const og = await sharp(shot).resize(1200, 630).flatten({ background: BG }).png({ compressionLevel: 9, palette: true, quality: 92 }).toBuffer();
rmSync(shot);
writeFileSync(out('og-playbae.png'), og);
// Keep the old URL working for links that were already shared.
writeFileSync(out('og-default.png'), og);
console.log('Brand images written to public/');
