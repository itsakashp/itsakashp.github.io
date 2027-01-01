// App icons and button symbols, drawn for this site. Colours come from the theme.

import { svg } from './dom.js';

const APP_ICONS = {
  terminal: `
    <rect x="3" y="5" width="26" height="22" rx="2" fill="var(--art-1)" stroke="var(--muted)" stroke-width="1.5"/>
    <path d="M8.5 11.5l4.5 4.5-4.5 4.5" fill="none" stroke="var(--art-3)" stroke-width="2.6"/>
    <path d="M16.5 21h7" stroke="var(--art-4)" stroke-width="2.6"/>`,
  about: `
    <rect x="3" y="6" width="26" height="20" rx="2" fill="var(--art-4)"/>
    <path d="M3 8a2 2 0 0 1 2-2h22a2 2 0 0 1 2 2v2H3z" fill="var(--art-2)"/>
    <circle cx="10.5" cy="15.5" r="2.8" fill="var(--art-1)"/>
    <path d="M5.5 23c.5-3 2.4-4.4 5-4.4s4.5 1.4 5 4.4z" fill="var(--art-1)"/>
    <path d="M18.5 15h7M18.5 19h5" stroke="var(--art-1)" stroke-width="2"/>`,
  projects: `
    <path d="M16 3l12 6v14l-12 6L4 23V9z" fill="var(--art-3)"/>
    <path d="M16 15l12-6v14l-12 6z" fill="var(--art-2)"/>
    <path d="M9.5 6.2l12 6v5.6l-3 1.5v-5.6l-12-6z" fill="var(--art-4)"/>`,
  music: `
    <circle cx="16" cy="16" r="13" fill="var(--art-1)" stroke="var(--muted)" stroke-width="1.5"/>
    <path d="M16 6.5a9.5 9.5 0 0 1 9.5 9.5M16 25.5A9.5 9.5 0 0 1 6.5 16" fill="none" stroke="var(--muted)" stroke-width="1.4"/>
    <circle cx="16" cy="16" r="5" fill="var(--art-3)"/>
    <circle cx="16" cy="16" r="1.4" fill="var(--art-1)"/>`,
  heroes: `
    <g transform="rotate(-7 16 16)">
      <rect x="6" y="3.5" width="20" height="25" rx="1" fill="var(--art-4)"/>
      <rect x="8.5" y="6" width="15" height="15" fill="var(--art-5)"/>
      <path d="M16 8.3l1.7 3.5 3.8.5-2.8 2.7.7 3.8-3.4-1.8-3.4 1.8.7-3.8-2.8-2.7 3.8-.5z" fill="var(--art-4)"/>
    </g>`,
  shelf: `
    <rect x="4.5" y="8" width="6" height="17" fill="var(--art-3)"/>
    <rect x="11.5" y="4" width="5" height="21" fill="var(--art-4)"/>
    <path d="M18.2 8.6l4.9-1.3 4.7 17.3-1.6.4h-3.5z" fill="var(--art-5)"/>
    <rect x="2.5" y="25" width="27" height="3" fill="var(--art-2)"/>`,
  life: `
    <path d="M16 20v-9" stroke="var(--art-5)" stroke-width="2.4"/>
    <path d="M16 13.5C16 8 19.5 4.5 26 4.5c0 6-4 9-10 9z" fill="var(--art-5)"/>
    <path d="M16 17c0-4.5-3-7-8.5-7 0 4.8 3.3 7 8.5 7z" fill="var(--art-3)"/>
    <path d="M8 20h16l-1.8 8.5H9.8z" fill="var(--art-2)"/>`,
  contact: `
    <path d="M2.5 15L29.5 4 23 27.5l-8-6z" fill="var(--art-4)"/>
    <path d="M29.5 4L12 18.5V28l4-5.7z" fill="var(--art-3)"/>
    <path d="M29.5 4L12 18.5l-9.5-3.5z" fill="var(--art-4)"/>`,
};

const SYMBOLS = {
  search: '<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/>',
  minimise: '<path d="M3.5 11.5h9"/>',
  maximise: '<path d="M3.5 3.5h9v9h-9z"/>',
  restore: '<path d="M5.5 5.5v-3h8v8h-3M2.5 5.5h8v8h-8z"/>',
  close: '<path d="M4 4l8 8M12 4l-8 8"/>',
  back: '<path d="M10 3L5 8l5 5"/>',
  forward: '<path d="M6 3l5 5-5 5"/>',
  copy: '<path d="M5.5 5.5h8v8h-8zM10.5 5.5v-3h-8v8h3"/>',
  outside: '<path d="M6.5 3.5h-3v9h9v-3M9 2.5h4.5V7M13 3L7.5 8.5"/>',
};

const SOLID_SYMBOLS = {
  play: '<path d="M4 2.5v11l9.5-5.5z"/>',
  pause: '<path d="M3.5 2.5h3.2v11H3.5zM9.3 2.5h3.2v11H9.3z"/>',
  previous: '<path d="M13 3v10L6 8zM3 3h2v10H3z"/>',
  next: '<path d="M3 3v10l7-5zM11 3h2v10h-2z"/>',
};

export const appIcon = (id) => svg(`<svg viewBox="0 0 32 32" aria-hidden="true">${APP_ICONS[id]}</svg>`);

export function symbol(name) {
  return name in SOLID_SYMBOLS
    ? svg(`<svg viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">${SOLID_SYMBOLS[name]}</svg>`)
    : svg(`<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6">${SYMBOLS[name]}</svg>`);
}
