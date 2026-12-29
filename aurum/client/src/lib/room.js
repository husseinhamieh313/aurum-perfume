/* Reads the colour of a bottle's photograph and turns it into a "room":
   a deep ground the page can sit on and a brighter glow for the smoke. */

import KNOWN from './rooms.json';

export const HOUSE_ROOM = { deep: 'oklch(23% 0.055 60)', glow: 'oklch(62% 0.1 75)', deepRgb: [0.184, 0.085, 0.01], glowRgb: [0.6, 0.45, 0.2], hue: 80, luma: 0.2 };

const toLinear = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = c => Math.min(1, Math.max(0, c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));

function rgbToOklab(r, g, b) {
  const [R, G, B] = [toLinear(r), toLinear(g), toLinear(b)];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function oklchToRgb(L, C, h) {
  const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map(toGamma);
}

/* Colours already read are kept between visits, so a returning visitor does not download every photograph again
   just to learn its colour. A changed photograph has a new address and is read afresh. */
const KEPT = 'aurum_rooms_1';
const cache = new Map();
try { for (const [src, room] of Object.entries(JSON.parse(localStorage.getItem(KEPT) || '{}'))) cache.set(src, Promise.resolve(room)); } catch { /* read them again */ }

/* Reads a list of photographs and remembers exactly those. */
export async function readRooms(list) {
  const rooms = await Promise.all(list.map(readRoom));
  const keep = Object.fromEntries(list.map((src, i) => [src, rooms[i]]).filter(([src, room]) => room !== HOUSE_ROOM && !knownRoom(src) && !src.startsWith('data:')));
  try { localStorage.setItem(KEPT, JSON.stringify(keep)); } catch { /* storage is full or off */ }
  return rooms;
}

/* The first perfumes' colours come with the site, listed by the last part of the photo's address, so the hero does not
   have to download every photograph before it can choose. Photos added later are read in the browser. */
export const knownRoom = src => KNOWN[/\/images\/([0-9a-f]{12})$/.exec(src)?.[1]];

export function readRoom(src) {
  if (!src) return Promise.resolve(HOUSE_ROOM);
  if (knownRoom(src)) return Promise.resolve(knownRoom(src));
  if (!cache.has(src)) cache.set(src, sample(src).catch(() => HOUSE_ROOM));
  return cache.get(src);
}

async function sample(src) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = src;
  await img.decode();
  const N = 32;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, N, N);
  const px = ctx.getImageData(0, 0, N, N).data;

  // Weigh hues by how colourful each pixel is, then keep the strongest family.
  const bins = Array.from({ length: 24 }, () => [0, 0, 0]);
  let luma = 0;
  for (let i = 0; i < px.length; i += 4) {
    const [L, a, b] = rgbToOklab(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255);
    luma += L;
    const C = Math.hypot(a, b);
    if (C < 0.02) continue;
    // The bottle stands near the middle, so the middle counts for more than the scenery.
    const x = ((i / 4) % N) / N - 0.5, y = Math.floor(i / 4 / N) / N - 0.55;
    const weight = C * (0.15 + Math.exp(-(x * x * 45 + y * y * 14)));
    const bin = bins[Math.floor((((Math.atan2(b, a) * 180) / Math.PI + 360) % 360) / 15) % 24];
    bin[0] += weight; bin[1] += a * weight; bin[2] += b * weight;
  }
  luma /= N * N;
  const at = i => bins[(i + 24) % 24];
  let best = 0, bestW = 0;
  bins.forEach((_, i) => { const w = at(i - 1)[0] / 2 + at(i)[0] + at(i + 1)[0] / 2; if (w > bestW) { bestW = w; best = i; } });
  if (bestW < 1.5) return { ...HOUSE_ROOM, luma };
  const [w, a, b] = [0, 1, 2].map(k => at(best - 1)[k] + at(best)[k] + at(best + 1)[k]);
  const hue = ((Math.atan2(b / w, a / w) * 180) / Math.PI + 360) % 360;
  const chroma = Math.hypot(a, b) / w;
  const dC = Math.min(0.095, Math.max(0.04, chroma * 0.95)), gC = Math.min(0.15, Math.max(0.05, chroma * 1.1));
  // Dark yellow reads as olive, so yellows get an amber ground.
  const ground = hue > 66 && hue < 128 ? 66 : hue;
  const n = v => v.toFixed(3);
  return {
    deep: `oklch(27% ${n(dC)} ${n(ground)})`,
    glow: `oklch(66% ${n(gC)} ${n(hue)})`,
    deepRgb: oklchToRgb(0.27, dC, ground),
    glowRgb: oklchToRgb(0.66, gC, hue),
    hue, luma,
  };
}

/* The page wears one room at a time; CSS eases between them. */
export function wearRoom(room) {
  const s = document.documentElement.style;
  s.setProperty('--room', (room || HOUSE_ROOM).deep);
  s.setProperty('--glow', (room || HOUSE_ROOM).glow);
}
