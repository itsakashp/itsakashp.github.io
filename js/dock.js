// The floating dock: search, apps, theme swatches and the time.

import { el } from './dom.js';
import { appIcon, symbol } from './icons.js';
import { themeSwitch } from './theme.js';

/** The visitor's own time, updated on the minute. */
export function clock() {
  const time = el('time.clock');
  const show = (options) => new Intl.DateTimeFormat(undefined, options).format(new Date());

  function tick() {
    const now = new Date();
    time.dateTime = now.toISOString();
    time.replaceChildren(
      el('span.clock-time', null, show({ hour: '2-digit', minute: '2-digit' })),
      el('span.clock-date', null, show({ weekday: 'short', day: 'numeric', month: 'short' })),
    );
    setTimeout(tick, 60_000 - (now.getSeconds() * 1000 + now.getMilliseconds()));
  }
  tick();
  return time;
}

export function createDock({ host, apps, windows, openLauncher }) {
  const buttons = new Map(
    apps.map((app) => [
      app.id,
      el(
        'button.dock-button',
        { type: 'button', 'data-opens': app.id, 'aria-label': app.title, onclick: () => windows.toggle(app.id) },
        appIcon(app.id),
        el('span.dock-label', { 'aria-hidden': 'true' }, app.title),
      ),
    ]),
  );

  host.append(
    el(
      'button.dock-button.dock-search',
      { type: 'button', 'aria-label': 'Search', 'aria-keyshortcuts': 'Control+Space Control+K', onclick: openLauncher },
      symbol('search'),
      el('span.dock-label', { 'aria-hidden': 'true' }, 'Search', el('kbd', null, 'Ctrl Space')),
    ),
    el('div.dock-apps', null, [...buttons.values()]),
    themeSwitch('dock-theme'),
    clock(),
  );

  return {
    /** Marks which apps are open and which one is in front. */
    refresh() {
      buttons.forEach((button, id) => {
        button.toggleAttribute('data-running', windows.isRunning(id));
        button.toggleAttribute('data-front', windows.isFront(id));
      });
    },
  };
}
