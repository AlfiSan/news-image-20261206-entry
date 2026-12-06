// news-image-20261206 — "The World Today": one picture summing up Sunday 6 December 2026.
// Node 22, standard library only. Draws the whole front page vectorially into a
// framebuffer (no network, no fonts on disk: text comes from a small 5x7 bitmap
// font defined below) and writes a deterministic PNG to /output/entry.png.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Stories, checked against the day's reporting before this file was written:
//  * Doha Forum 2026 (5-6 Dec, Sheraton Grand Doha, theme "Redefining Global
//    Trust", 6,750 participants from 126 countries) closes on 6 Dec with the
//    US-Iran war at the centre. Iran's foreign minister Abbas Araghchi warns
//    the war "can spiral out of control at any moment"; Trump defends the war,
//    saying Tehran "wanted to hold the world hostage". A US F-16 went down
//    near the Strait of Hormuz on Friday; the pilot was rescued.
//  * Fort Hood: the US Army executes former major Nidal Hasan by firing squad
//    in Texas — the first US military execution since 1961. Hasan killed 13
//    people at Fort Hood in 2009. (Reported 5 Dec 19:24 GMT, i.e. 6 Dec in
//    Asia-Pacific time zones.)
//  * Gaza: winter floods swamp displaced families' tent camps, as the
//    International Stabilization Force prepares to deploy up to 500 troops
//    within 60 days.
//  * Markets: the crypto market slumps below $2 trillion; Bitcoin slides and
//    Nvidia suffers a brutal week as technology shares fall.
//  * Also: the UN warns of famine in the Horn of Africa and seeks $2.8bn in
//    aid; Trump names Mike Waltz press secretary; ex-adviser John Bolton is
//    jailed for six months.

import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join } from 'node:path';

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------------------
// 5x7 bitmap font. Every glyph is 7 rows of 5 bits, '1' = filled pixel.
// Only capitals are drawn (drawText uppercases its input), plus digits and
// the punctuation the copy uses.
// ---------------------------------------------------------------------------
const FONT: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '00100', '01000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  ';': ['00000', '01100', '01100', '00000', '01100', '00100', '01000'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00010', '00100', '00000', '00100'],
  '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
  '"': ['01010', '01010', '00000', '00000', '00000', '00000', '00000'],
  $: ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
  '•': ['00000', '00000', '01100', '01100', '00000', '00000', '00000'],
  '→': ['00000', '00100', '00010', '11111', '00010', '00100', '00000'],
};

// ---------------------------------------------------------------------------
// Framebuffer + drawing primitives
// ---------------------------------------------------------------------------
type RGB = [number, number, number];

const PAPER: RGB = [246, 241, 231];
const NAVY: RGB = [22, 35, 63];
const RED: RGB = [178, 34, 34];
const AMBER: RGB = [232, 164, 32];
const INK: RGB = [24, 24, 24];
const WHITE: RGB = [255, 255, 255];
const CARD: RGB = [255, 255, 255];
const SKY: RGB = [188, 216, 232];
const SEA: RGB = [42, 127, 143];
const TEAL_DARK: RGB = [24, 92, 104];
const TAN: RGB = [198, 164, 110];
const TAN_DARK: RGB = [160, 124, 74];
const GREY: RGB = [120, 124, 130];
const LIGHT_GREY: RGB = [214, 214, 210];

const px = new Uint8Array(W * H * 3);

function put(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w);
  const y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const i = (yy * W + xx) * 3;
      px[i] = c[0];
      px[i + 1] = c[1];
      px[i + 2] = c[2];
    }
  }
}

function strokeRect(x: number, y: number, w: number, h: number, c: RGB, t = 2): void {
  fillRect(x, y, w, t, c);
  fillRect(x, y + h - t, w, t, c);
  fillRect(x, y, t, h, c);
  fillRect(x + w - t, y, t, h, c);
}

function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r - y * y));
    for (let x = -half; x <= half; x++) put(cx + x, cy + y, c);
  }
}

function line(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1): void {
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let x = x0;
  let y = y0;
  for (;;) {
    for (let a = 0; a < t; a++) for (let b = 0; b < t; b++) put(x + a, y + b, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x += sx;
    }
    if (e2 < dx) {
      err += dx;
      y += sy;
    }
  }
}

// Filled triangle by scanline.
function fillTri(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, c: RGB): void {
  const minY = Math.min(ay, by, cy);
  const maxY = Math.max(ay, by, cy);
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    const edges: Array<[number, number, number, number]> = [
      [ax, ay, bx, by],
      [bx, by, cx, cy],
      [cx, cy, ax, ay],
    ];
    for (const [x1, y1, x2, y2] of edges) {
      if ((y1 <= y && y < y2) || (y2 <= y && y < y1)) {
        xs.push(Math.round(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1)));
      }
    }
    if (xs.length >= 2) {
      const lo = Math.min(...xs);
      const hi = Math.max(...xs);
      for (let x = lo; x <= hi; x++) put(x, y, c);
    }
  }
}

// ---------------------------------------------------------------------------
// Text: measure, wrap, draw
// ---------------------------------------------------------------------------
function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}

function drawText(x: number, y: number, s: string, scale: number, c: RGB): number {
  const up = s.toUpperCase();
  let cx = x;
  for (const ch of up) {
    const g = FONT[ch] ?? FONT[' '];
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r]![col] === '1') fillRect(cx + col * scale, y + r * scale, scale, scale, c);
      }
    }
    cx += 6 * scale;
  }
  return cx;
}

function wrapText(s: string, scale: number, maxW: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const trial = cur ? `${cur} ${w}` : w;
    if (textWidth(trial, scale) <= maxW) {
      cur = trial;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawPara(x: number, y: number, s: string, scale: number, maxW: number, lh: number, c: RGB): number {
  const lines = wrapText(s, scale, maxW);
  let yy = y;
  for (const ln of lines) {
    drawText(x, yy, ln, scale, c);
    yy += lh;
  }
  return yy;
}

// ---------------------------------------------------------------------------
// Illustrations (flat vector scenes, drawn with the primitives above)
// ---------------------------------------------------------------------------

// Lead art: Doha skyline over the Gulf — sun, towers, sea, a ship and a jet.
function drawLeadArt(x0: number, y0: number, w: number, h: number): void {
  fillRect(x0, y0, w, h, SKY);
  fillCircle(x0 + w - 52, y0 + 48, 32, AMBER);
  // clouds
  fillCircle(x0 + 70, y0 + 52, 22, WHITE);
  fillCircle(x0 + 96, y0 + 44, 26, WHITE);
  fillCircle(x0 + 122, y0 + 56, 20, WHITE);
  fillCircle(x0 + 210, y0 + 86, 18, WHITE);
  fillCircle(x0 + 232, y0 + 80, 22, WHITE);
  // Doha towers on the horizon: narrow, spaced, varied heights
  const base = y0 + h - 96;
  const towers: Array<[number, number, number]> = [
    [8, 34, 58],
    [56, 28, 88],
    [98, 36, 48],
    [148, 30, 74],
    [192, 34, 52],
    [240, 28, 84],
    [282, 32, 44],
  ];
  for (const [tx, tw, th] of towers) {
    fillRect(x0 + tx, base - th, tw, th, NAVY);
  }
  // sea
  fillRect(x0, base, w, h - (base - y0), SEA);
  // waves
  for (let i = 0; i < 4; i++) {
    const wy = base + 26 + i * 22;
    for (let xx = 0; xx < w; xx += 34) {
      line(x0 + xx, wy, x0 + xx + 18, wy, WHITE, 2);
    }
  }
  // ship: hull + containers
  fillRect(x0 + 26, base + 58, 150, 16, NAVY);
  fillTri(x0 + 176, base + 58, x0 + 196, base + 58, x0 + 176, base + 74, NAVY);
  fillRect(x0 + 40, base + 34, 30, 24, RED);
  fillRect(x0 + 74, base + 34, 30, 24, AMBER);
  fillRect(x0 + 108, base + 34, 30, 24, WHITE);
  // jet silhouette crossing the sky, above the towers
  const jx = x0 + 130;
  const jy = y0 + 62;
  fillTri(jx, jy, jx + 66, jy + 10, jx + 66, jy + 2, INK);
  fillTri(jx + 18, jy + 2, jx + 34, jy - 12, jx + 40, jy + 2, INK);
  fillTri(jx + 18, jy + 8, jx + 30, jy + 20, jx + 36, jy + 8, INK);
  line(jx + 66, jy + 6, jx + 96, jy + 6, INK, 2);
  // warning beacon: red outline triangle with exclamation, top-left
  fillTri(x0 + 14, y0 + 14, x0 + 54, y0 + 14, x0 + 34, y0 + 52, RED);
  fillTri(x0 + 19, y0 + 18, x0 + 49, y0 + 18, x0 + 34, y0 + 48, SKY);
  drawText(x0 + 29, y0 + 22, '!', 2, RED);
}

// Fort Hood art: a US flag above a 1961 -> 2026 timeline.
function drawFlagArt(x0: number, y0: number, w: number, h: number): void {
  const flagH = h - 26;
  const stripeH = Math.floor(flagH / 7);
  for (let i = 0; i < 7; i++) {
    fillRect(x0, y0 + i * stripeH, w, stripeH, i % 2 === 0 ? RED : WHITE);
  }
  strokeRect(x0, y0, w, flagH, NAVY, 2);
  const cantonW = Math.floor(w * 0.42);
  const cantonH = stripeH * 4;
  fillRect(x0, y0, cantonW, cantonH, NAVY);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 6; c++) {
      fillRect(x0 + 8 + c * 14, y0 + 6 + r * 11, 4, 4, WHITE);
    }
  }
  drawText(x0 + Math.floor((w - textWidth('1961 → 2026', 2)) / 2), y0 + flagH + 6, '1961 → 2026', 2, NAVY);
}

// Gaza art: tents in the rain above flood water.
function drawGazaArt(x0: number, y0: number, w: number, h: number): void {
  fillRect(x0, y0, w, h, [223, 233, 238]);
  // rain
  for (let i = 0; i < 14; i++) {
    const rx = x0 + 12 + ((i * 23) % (w - 24));
    const ry = y0 + 8 + ((i * 17) % 26);
    line(rx, ry, rx - 6, ry + 12, [70, 120, 160], 2);
  }
  // tents
  const tents: Array<[number, number]> = [
    [14, 96],
    [104, 78],
    [186, 96],
  ];
  for (const [tx, tw] of tents) {
    fillTri(x0 + tx, y0 + h - 30, x0 + tx + Math.floor(tw / 2), y0 + h - 30 - 44, x0 + tx + tw, y0 + h - 30, TAN);
    fillRect(x0 + tx + Math.floor(tw / 2) - 7, y0 + h - 52, 14, 22, TAN_DARK);
  }
  // flood water
  fillRect(x0, y0 + h - 30, w, 30, SEA);
  for (let xx = 0; xx < w; xx += 30) {
    line(x0 + xx, y0 + h - 18, x0 + xx + 16, y0 + h - 18, WHITE, 2);
  }
}

// Markets art: a falling chart line with a red arrow.
function drawChartArt(x0: number, y0: number, w: number, h: number): void {
  fillRect(x0, y0, w, h, WHITE);
  strokeRect(x0, y0, w, h, LIGHT_GREY, 1);
  for (let i = 1; i < 4; i++) {
    line(x0, y0 + Math.floor((h * i) / 4), x0 + w, y0 + Math.floor((h * i) / 4), LIGHT_GREY, 1);
  }
  const pts: Array<[number, number]> = [
    [10, 18],
    [48, 30],
    [86, 24],
    [124, 48],
    [162, 44],
    [200, 70],
    [238, 66],
    [268, 92],
  ];
  for (let i = 0; i < pts.length - 1; i++) {
    line(x0 + pts[i]![0], y0 + pts[i]![1], x0 + pts[i + 1]![0], y0 + pts[i + 1]![1], RED, 4);
  }
  const [ex, ey] = pts[pts.length - 1]!;
  fillTri(x0 + ex - 4, y0 + ey - 12, x0 + ex + 16, y0 + ey + 2, x0 + ex - 2, y0 + ey + 12, RED);
  drawText(x0 + w - 78, y0 + 10, '$2 TN', 2, NAVY);
}

// ---------------------------------------------------------------------------
// Minimal PNG encoder: RGB8, filter 0, zlib level 9. Deterministic output.
// ---------------------------------------------------------------------------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}

function pngEncode(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = deflateSync(raw, { level: 9 });
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

// ---------------------------------------------------------------------------
// Layout: a newspaper front page, 1024 x 1024
// ---------------------------------------------------------------------------
function drawPage(): void {
  fillRect(0, 0, W, H, PAPER);

  // Masthead
  fillRect(0, 0, W, 140, NAVY);
  const title = 'THE WORLD TODAY';
  drawText(Math.floor((W - textWidth(title, 7)) / 2), 26, title, 7, WHITE);
  const date = 'SUNDAY, 6 DECEMBER 2026';
  drawText(Math.floor((W - textWidth(date, 3)) / 2), 92, date, 3, AMBER);
  fillRect(0, 140, W, 8, RED);

  // ---- Lead story: the war with Iran / Doha Forum ----
  const lx = 16;
  const ly = 164;
  const lw = 992;
  const lh = 332;
  fillRect(lx, ly, lw, lh, CARD);
  strokeRect(lx, ly, lw, lh, NAVY, 2);
  drawText(lx + 20, ly + 18, 'THE WAR WITH IRAN • DOHA', 2, RED);
  drawPara(lx + 20, ly + 46, 'DOHA FORUM ENDS AS IRAN WAR LOOMS', 4, 560, 36, INK);
  let by = ly + 132;
  by = drawPara(lx + 20, by, "Iran's foreign minister warns the war 'can spiral out of control at any moment' as world leaders close the Doha Forum in Qatar.", 2, 560, 22, INK);
  by += 10;
  by = drawPara(lx + 20, by, "President Trump defends the war, saying Tehran 'wanted to hold the world hostage'. A US F-16 went down near the Strait of Hormuz; its pilot was rescued.", 2, 560, 22, INK);
  drawLeadArt(lx + 632, ly + 18, 340, lh - 36);

  // ---- Three stories below ----
  const py = 512;
  const ph = 384;
  const pw = 320;
  const pxs = [16, 352, 688];

  // Fort Hood
  {
    const x = pxs[0]!;
    fillRect(x, py, pw, ph, CARD);
    strokeRect(x, py, pw, ph, NAVY, 2);
    drawText(x + 16, py + 16, 'UNITED STATES', 2, RED);
    let yy = drawPara(x + 16, py + 42, 'FIRST U.S. MILITARY EXECUTION IN 65 YEARS', 3, pw - 32, 26, INK);
    yy += 8;
    drawPara(x + 16, yy, 'Nidal Hasan, who killed 13 people at Fort Hood in 2009, is executed by firing squad in Texas.', 2, pw - 32, 20, INK);
    drawFlagArt(x + 16, py + 258, pw - 32, 106);
  }

  // Gaza
  {
    const x = pxs[1]!;
    fillRect(x, py, pw, ph, CARD);
    strokeRect(x, py, pw, ph, NAVY, 2);
    drawText(x + 16, py + 16, 'GAZA', 2, RED);
    let yy = drawPara(x + 16, py + 42, "WINTER FLOODS SWAMP GAZA'S TENT CAMPS", 3, pw - 32, 26, INK);
    yy += 8;
    drawPara(x + 16, yy, 'Displaced families wade through flooded camps as 500 international troops prepare to deploy within 60 days.', 2, pw - 32, 20, INK);
    drawGazaArt(x + 16, py + 258, pw - 32, 106);
  }

  // Markets
  {
    const x = pxs[2]!;
    fillRect(x, py, pw, ph, CARD);
    strokeRect(x, py, pw, ph, NAVY, 2);
    drawText(x + 16, py + 16, 'MARKETS', 2, RED);
    let yy = drawPara(x + 16, py + 42, 'CRYPTO SLUMPS BELOW $2 TRILLION', 3, pw - 32, 26, INK);
    yy += 8;
    drawPara(x + 16, yy, 'Bitcoin slides and Nvidia suffers a brutal week as technology shares fall.', 2, pw - 32, 20, INK);
    drawChartArt(x + 16, py + 258, pw - 32, 106);
  }

  // ---- Also today + footer ----
  const sy = 912;
  drawText(16, sy, 'ALSO TODAY:', 2, RED);
  drawPara(
    16,
    sy + 24,
    'UN warns of famine in the Horn of Africa and seeks $2.8bn in aid • Trump names Mike Waltz press secretary • Ex-adviser John Bolton is jailed for six months',
    2,
    992,
    20,
    INK,
  );
  const foot = "DRAWN FROM THE DAY'S REPORTS • SUNDAY 6 DECEMBER 2026";
  drawText(Math.floor((W - textWidth(foot, 2)) / 2), 984, foot, 2, GREY);
}

function main(): void {
  drawPage();
  const png = pngEncode();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  mkdirSync(outDir, { recursive: true });
  const out = join(outDir, 'entry.png');
  writeFileSync(out, png);
  console.log(`wrote ${out} (${png.length} bytes, ${W}x${H})`);
}

main();
