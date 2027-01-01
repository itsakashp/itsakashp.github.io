// Switches between the colour themes in css/themes.css and remembers the choice.

import { el } from './dom.js';

export const THEMES = [
  { id: 'ember', name: 'Ember' },
  { id: 'midnight', name: 'Midnight' },
  { id: 'paper', name: 'Paper' },
];

const root = document.documentElement;
const listeners = new Set();

export const currentTheme = () => root.dataset.theme;

export function setTheme(id) {
  if (!THEMES.some((theme) => theme.id === id)) return false;
  root.dataset.theme = id;
  try {
    localStorage.setItem('theme', id);
  } catch {
    // Storage is blocked, so the choice lasts until the page is reloaded.
  }
  matchBrowserBar();
  listeners.forEach((listener) => listener(id));
  return true;
}

/** Colours the browser's own toolbar on phones to match the sky. */
export function matchBrowserBar() {
  const sky = getComputedStyle(root).getPropertyValue('--sky-top').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', sky);
}

/** The three round swatches. Used in the dock and on the phone home screen. */
export function themeSwitch(groupName) {
  const choices = THEMES.map(({ id, name }) => {
    const input = el('input', { type: 'radio', name: groupName, value: id, onchange: () => setTheme(id) });
    return { input, label: el('label.swatch', { title: `${name} theme`, 'data-swatch': id }, input, el('span.visually-hidden', null, name)) };
  });

  const sync = () => choices.forEach(({ input }) => (input.checked = input.value === currentTheme()));
  listeners.add(sync);
  sync();

  return el('fieldset.theme-switch', null, el('legend.visually-hidden', null, 'Theme'), choices.map(({ label }) => label));
}
