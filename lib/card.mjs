// 공유 미리보기 그림(1200×630). 화면과 같은 객실 그림을 쓴다.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { cabin } from '../src/seat.js';

// resvg는 woff를 못 읽어서 압축만 풀어 ttf로 바꾼다.
function woffToTtf(b) {
  const n = b.readUInt16BE(12), head = Buffer.alloc(12 + n * 16), parts = [];
  head.writeUInt32BE(b.readUInt32BE(4), 0); head.writeUInt16BE(n, 4);
  const e = Math.floor(Math.log2(n)); head.writeUInt16BE(2 ** e * 16, 6); head.writeUInt16BE(e, 8); head.writeUInt16BE(n * 16 - 2 ** e * 16, 10);
  let at = head.length;
  for (let i = 0; i < n; i++) {
    const o = 44 + i * 20, off = b.readUInt32BE(o + 4), comp = b.readUInt32BE(o + 8), len = b.readUInt32BE(o + 12);
    const raw = b.subarray(off, off + comp), data = comp < len ? inflateSync(raw) : raw, pad = Buffer.alloc((4 - (len % 4)) % 4);
    b.copy(head, 12 + i * 16, o, o + 4); head.writeUInt32BE(b.readUInt32BE(o + 16), 16 + i * 16); head.writeUInt32BE(at, 20 + i * 16); head.writeUInt32BE(len, 24 + i * 16);
    parts.push(data, pad); at += len + pad.length;
  }
  return Buffer.concat([head, ...parts]);
}
const dir = mkdtempSync(join(tmpdir(), 'seat-font-'));
const fontFiles = ['do-hyeon-korean', 'do-hyeon-latin'].map(f => {
  const to = join(dir, `${f}.ttf`);
  writeFileSync(to, woffToTtf(readFileSync(new URL(`../node_modules/@fontsource/do-hyeon/files/${f}-400-normal.woff`, import.meta.url)))); return to;
});
const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

export async function card({ plane, people, title, line }) {
  const k = 2.72, size = Math.min(66, 1080 / [...title].length * 1.04);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" font-family="Do Hyeon">
<g transform="translate(${600 - 80 * k} ${630 - 131 * k}) scale(${k})">${cabin({ plane, people, rows: 5 })}</g>
<rect width="1200" height="206" fill="#93d2fb"/>
<text x="56" y="92" font-size="${size}" fill="#0f1f3d">${esc(title)}</text><text x="56" y="164" font-size="44" fill="#0f1f3d">${esc(line)}</text></svg>`;
  return new Resvg(svg, { font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'Do Hyeon' } }).render().asPng();
}
