// What sits on the wallpaper: your name, pinned heroes, the "now" note and the record player.
// On phones the same things become a scrolling home screen with a grid of apps.

import { el } from './dom.js';
import { clock } from './dock.js';
import { appIcon, symbol } from './icons.js';
import { themeSwitch } from './theme.js';
import { polaroid } from './apps/shared.js';
import { wallpaperPlayer } from './apps/music.js';

const PINNED_LIMIT = 4;
const NOTE_LIMIT = 3;

function nowNote({ items }, openApp) {
  if (!items?.length) return null;
  return el(
    'section.note',
    { 'aria-labelledby': 'note-title' },
    el('h2', { id: 'note-title' }, 'Now'),
    el('ul.note-items', null, items.slice(0, NOTE_LIMIT).map((item) => el('li', null, item))),
    el('button.note-more', { type: 'button', onclick: () => openApp('life', 'now') }, 'More about my life'),
  );
}

export function buildHome({ host, content, apps, player, openApp, openLauncher }) {
  const { site, heroes, life, music } = content;
  const pinned = heroes.filter((hero) => hero.pinned).slice(0, PINNED_LIMIT);

  const appTile = (app) =>
    el(
      'button.app-tile',
      { type: 'button', 'data-opens': app.id, onclick: () => openApp(app.id) },
      appIcon(app.id),
      el('span', null, app.title),
    );

  host.append(
    el(
      'div.phone-bar',
      null,
      clock(),
      themeSwitch('phone-theme'),
      el('button.phone-search', { type: 'button', 'aria-label': 'Search', onclick: openLauncher }, symbol('search')),
    ),
    el(
      'div.stage',
      null,
      el(
        'div.intro',
        null,
        el('h1', { style: { '--letters': Math.max(...site.name.split(/\s+/).map((word) => word.length)) } }, site.name),
        site.title && el('p.intro-title', null, site.title),
        site.intro && el('p.intro-words', null, site.intro),
      ),
    ),
    el('nav.app-grid', { 'aria-label': 'Apps' }, apps.map(appTile)),
    el(
      'div.wall',
      null,
      pinned.length > 0 && el('div.pinned', null, pinned.map((hero) => polaroid(hero, () => openApp('heroes', hero.id)))),
      nowNote(life.now, openApp),
      music.length > 0 && wallpaperPlayer({ content, player, openApp }),
    ),
  );
}
