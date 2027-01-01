// Drawn stand-ins for covers, portraits and photos that haven't been added yet.
// The same name always gets the same picture, and the colours follow the theme.

import { el, svg } from './dom.js';

/** A repeatable random number generator (mulberry32) seeded from text. */
export function random(text) {
  let seed = 2166136261;
  for (const char of String(text)) seed = Math.imul(seed ^ char.codePointAt(0), 16777619);
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let n = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n;
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

const art = (n) => `var(--art-${n})`;
const oneOf = (next, list) => list[Math.floor(next() * list.length)];
const repeat = (count, make) => Array.from({ length: count }, (_, i) => make(i)).join('');
const canvas = (width, height, shapes) =>
  svg(`<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${shapes}</svg>`);

// Each background with colours that stand out against it.
const PALETTES = [
  { back: art(1), main: art(3), extra: art(2) },
  { back: art(2), main: art(4), extra: art(1) },
  { back: art(5), main: art(4), extra: art(1) },
  { back: art(3), main: art(1), extra: art(2) },
  { back: art(4), main: art(2), extra: art(1) },
];

const COVERS = [
  // A low sun over water
  (next, { back, main, extra }) => `
    <rect width="100" height="100" fill="${back}"/>
    <circle cx="50" cy="${36 + next() * 10}" r="23" fill="${main}"/>
    ${repeat(6, (i) => `<rect y="${61 + i * 7}" width="100" height="${1.6 + i * 0.9}" fill="${i % 2 ? extra : main}"/>`)}`,

  // Ripples
  (next, { back, main, extra }) => {
    const x = 25 + next() * 50;
    const y = 25 + next() * 50;
    return `
      <rect width="100" height="100" fill="${back}"/>
      ${repeat(6, (i) => `<circle cx="${x}" cy="${y}" r="${62 - i * 11}" fill="${i % 2 ? back : i === 4 ? extra : main}"/>`)}`;
  },

  // Quarter-circle tiles
  (next, { back, main, extra }) => {
    const corners = ['M0 0h25a25 25 0 0 1-25 25z', 'M25 0v25a25 25 0 0 1-25-25z', 'M25 25H0a25 25 0 0 1 25-25z', 'M0 25V0a25 25 0 0 1 25 25z'];
    return `
      <rect width="100" height="100" fill="${back}"/>
      ${repeat(16, (i) => `<path transform="translate(${(i % 4) * 25} ${Math.floor(i / 4) * 25})" d="${oneOf(next, corners)}" fill="${next() > 0.3 ? main : extra}"/>`)}`;
  },

  // Sound levels
  (next, { back, main, extra }) => `
    <rect width="100" height="100" fill="${back}"/>
    ${repeat(9, (i) => {
      const height = 14 + next() * 58;
      return `<rect x="${10 + i * 9}" y="${50 - height / 2}" width="5.5" height="${height}" fill="${i === 4 ? extra : main}"/>`;
    })}`,

  // Halftone dots
  (next, { back, main, extra }) => {
    const flip = next() > 0.5;
    return `
      <rect width="100" height="100" fill="${back}"/>
      ${repeat(64, (i) => {
        const column = i % 8;
        const row = Math.floor(i / 8);
        const size = 0.8 + ((flip ? column : 7 - column) + row) * 0.38;
        return `<circle cx="${8 + column * 12}" cy="${8 + row * 12}" r="${size}" fill="${row === column ? extra : main}"/>`;
      })}`;
  },

  // Paper hills
  (next, { back, main, extra }) => {
    const a = 40 + next() * 20;
    const b = 30 + next() * 30;
    return `
      <rect width="100" height="100" fill="${back}"/>
      <circle cx="${20 + next() * 60}" cy="26" r="11" fill="${main}"/>
      <path d="M0 ${a}Q25 ${a - 22} 50 ${a + 4}T100 ${a - 4}V100H0z" fill="${main}"/>
      <path d="M0 ${b + 34}Q30 ${b + 12} 60 ${b + 38}T100 ${b + 28}V100H0z" fill="${extra}"/>`;
  },
];

/** An abstract square cover. "place" is its position in the list, so neighbours never look alike. */
export function drawCover(name, place = 0) {
  const cover = COVERS[place % COVERS.length];
  const palette = PALETTES[(place * 2 + Math.floor(place / COVERS.length)) % PALETTES.length];
  return canvas(100, 100, cover(random(name), palette));
}

/** A plain silhouette, for people without a photo. It doesn't guess what anyone looks like. */
export function drawPortrait(name) {
  const next = random(`portrait ${name}`);
  const [back, disc, figure] = oneOf(next, [
    [2, 3, 1],
    [5, 4, 1],
    [3, 2, 1],
    [1, 5, 4],
  ]).map(art);
  return canvas(100, 100, `
    <rect width="100" height="100" fill="${back}"/>
    <circle cx="${36 + next() * 28}" cy="42" r="35" fill="${disc}"/>
    <path d="M50 20c-11 0-18 8-18 20 0 10 4 18 10 22v7C24 72 13 81 11 100h78c-2-19-13-28-31-31v-7c6-4 10-12 10-22 0-12-7-20-18-20z" fill="${figure}"/>`);
}

/** A small landscape, for photos that haven't been added yet. */
export function drawPhoto(name) {
  const next = random(name);
  const [sky, sun, far, near] = oneOf(next, [
    [3, 4, 2, 1],
    [4, 3, 5, 1],
    [5, 4, 2, 1],
    [2, 3, 5, 1],
  ]).map(art);
  const y = 50 + next() * 10;
  return canvas(120, 90, `
    <rect width="120" height="90" fill="${sky}"/>
    <circle cx="${25 + next() * 70}" cy="${22 + next() * 14}" r="10" fill="${sun}"/>
    <path d="M0 ${y}l${18 + next() * 12}-18 14 12 ${16 + next() * 10}-24 22 26 16-12 34 20v50H0z" fill="${far}"/>
    <path d="M0 74q30-14 62-4t58-6v26H0z" fill="${near}"/>`);
}

/** Shows an image, or its drawing when there's no image or the file can't be found. */
export function picture(src, alt, drawing) {
  if (!src) return drawing();
  const image = el('img', { src, alt, loading: 'lazy', decoding: 'async' });
  image.addEventListener(
    'error',
    () => {
      console.warn(`Couldn't load the image "${src}". Check the file name in content/.`);
      image.replaceWith(drawing());
    },
    { once: true },
  );
  return image;
}
