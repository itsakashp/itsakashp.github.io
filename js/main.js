// Starts the site and connects its parts.

import { loadContent } from './content.js';
import { el, onPhone } from './dom.js';
import { buildFiles } from './files.js';
import { createDock } from './dock.js';
import { buildHome } from './home.js';
import { createLauncher, launcherItems } from './launcher.js';
import { createPlayer } from './player.js';
import { matchBrowserBar } from './theme.js';
import { drawWallpaper } from './wallpaper.js';
import { createWindows } from './windows.js';
import { terminalApp } from './terminal.js';
import { aboutApp } from './apps/about.js';
import { projectsApp } from './apps/projects.js';
import { musicApp } from './apps/music.js';
import { heroesApp } from './apps/heroes.js';
import { shelfApp } from './apps/shelf.js';
import { lifeApp } from './apps/life.js';
import { contactApp } from './apps/contact.js';

const home = document.getElementById('home');

drawWallpaper(document.getElementById('wallpaper'));
matchBrowserBar();

const content = await loadContent();
const player = createPlayer(content.music);

// Apps appear in the dock in this order. One with nothing in it stays hidden.
const apps = [terminalApp, aboutApp, projectsApp, musicApp, heroesApp, shelfApp, lifeApp, contactApp].filter((app) =>
  app.hasContent(content),
);

const windows = createWindows({
  layer: document.getElementById('windows'),
  apps,
  tools: { content, player, apps, files: buildFiles(content), openApp, closeApp, isFront: (id) => windows.isFront(id) },
  onChange: syncPage,
  requestClose: closeApp,
});
const launcher = createLauncher(launcherItems({ content, apps, openApp }));
const dock = createDock({ host: document.getElementById('dock'), apps, windows, openLauncher: launcher.open });
buildHome({ host: home, content, apps, player, openApp, openLauncher: launcher.open });

// The address bar follows the front window, so any view can be shared: #/music or #/heroes/some-name.

function readAddress(hash) {
  const [id, item] = hash.startsWith('#/') ? hash.slice(2).split('/') : [];
  if (!apps.some((app) => app.id === id)) return null;
  try {
    return { id, item: item ? decodeURIComponent(item) : null };
  } catch {
    return { id, item: null }; // The link was cut off in the middle of a letter.
  }
}

const toAddress = ({ id, item }) => `#/${id}${item ? `/${encodeURIComponent(item)}` : ''}`;

/** Updates the address without adding a step to the Back button. An empty hash gives the plain address. */
function showAddress(hash) {
  if (hash === location.hash) return;
  history.replaceState(history.state, '', hash || location.pathname + location.search);
}

function openApp(id, item = null) {
  // On phones each app is a page of its own, so the Back button should return from it.
  const address = toAddress({ id, item });
  if (onPhone() && location.hash !== address) history.pushState({ insideSite: true }, '', address);
  windows.open(id, item);
}

function closeApp(id) {
  if (onPhone() && history.state?.insideSite) return history.back();
  windows.close(id);
  if (onPhone()) showAddress('');
}

/** Runs whenever a window opens, closes or comes to the front. */
function syncPage(front) {
  dock.refresh();
  home.inert = onPhone() && front != null;
  const app = front && apps.find(({ id }) => id === front.id);
  document.title = app && app !== terminalApp ? `${app.title} · ${content.site.name}` : content.site.name;
  if (onPhone()) {
    if (front && location.hash.startsWith(`#/${front.id}`)) showAddress(toAddress(front));
  } else {
    // The terminal is the front page, so it keeps the plain address.
    showAddress(app && app !== terminalApp ? toAddress(front) : '');
  }
}

// Links like #/music inside your text open a window, just as its button does.
document.addEventListener('click', (event) => {
  const anchor = event.target.closest('a[href^="#/"]');
  const address = anchor && readAddress(anchor.getAttribute('href'));
  if (!address || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  openApp(address.id, address.item);
});

document.querySelector('.skip').addEventListener('click', (event) => {
  event.preventDefault();
  [...document.querySelectorAll('[data-opens]')].find((button) => button.checkVisibility())?.focus();
});

addEventListener('popstate', () => {
  const address = readAddress(location.hash);
  if (address) windows.open(address.id, address.item);
  if (onPhone()) windows.closeAllExcept(address?.id);
});

const address = readAddress(location.hash);
if (!onPhone()) windows.open('terminal', null, { quiet: true });
if (address) windows.open(address.id, address.item);

if (content.problems.length) {
  document.body.append(
    el(
      'div.problems',
      { role: 'alert' },
      content.problems.map(({ file, message }) => el('p', null, "Couldn't read ", el('code', null, file), `: ${message}`)),
      el('p', null, 'A missing comma or quote on the line above is the usual cause.'),
    ),
  );
}
