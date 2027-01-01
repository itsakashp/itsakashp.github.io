// Ctrl+Space (or Ctrl+K) search across every app, song, hero, project, shelf item and theme.

import { el } from './dom.js';
import { THEMES, setTheme } from './theme.js';

/** "books" becomes "book", but "tv series" stays as it is. */
export const singular = (word) => (/series$/i.test(word) ? word : word.replace(/s$/, ''));

/** Everything that can be found, as { name, kind, more, open }. */
export function launcherItems({ content, apps, openApp }) {
  const { projects, music, heroes, shelf } = content;
  return [
    ...apps.map((app) => ({ name: app.title, kind: 'app', more: app.summary, open: () => openApp(app.id) })),
    ...projects.map((project) => ({ name: project.name, kind: 'project', more: project.stack?.join(' '), open: () => openApp('projects', project.id) })),
    ...music.map((song) => ({ name: song.title, kind: 'song', more: `${song.artist} ${song.album ?? ''}`, open: () => openApp('music', song.id) })),
    ...heroes.map((hero) => ({ name: hero.name, kind: 'hero', more: hero.known, open: () => openApp('heroes', hero.id) })),
    ...shelf.flatMap(({ kind, items }) =>
      items.map((item) => ({ name: item.title, kind: singular(kind), more: item.by, open: () => openApp('shelf', item.id) })),
    ),
    ...THEMES.map(({ id, name }) => ({ name, kind: 'theme', more: 'colours', open: () => setTheme(id) })),
  ];
}

/** Best matches first: the start of the name, then the start of a word, then anywhere. */
export function search(items, text) {
  const query = text.trim().toLowerCase();
  if (!query) return items.filter(({ kind }) => kind === 'app' || kind === 'theme');

  const score = ({ name, kind, more }) => {
    const title = name.toLowerCase();
    if (title.startsWith(query)) return 4;
    if (title.split(/\s+/).some((word) => word.startsWith(query))) return 3;
    if (title.includes(query)) return 2;
    return `${kind} ${more ?? ''}`.toLowerCase().includes(query) ? 1 : 0;
  };
  return items
    .map((item) => ({ item, points: score(item) }))
    .filter(({ points }) => points > 0)
    .sort((a, b) => b.points - a.points)
    .map(({ item }) => item);
}

export function createLauncher(items) {
  let results = [];
  let at = 0;

  const input = el('input.launcher-input', {
    type: 'text',
    role: 'combobox',
    'aria-label': 'Search this site',
    'aria-controls': 'launcher-results',
    'aria-expanded': 'true',
    'aria-autocomplete': 'list',
    placeholder: 'Search apps, songs, heroes, projects',
    autocomplete: 'off',
    autocapitalize: 'none',
    spellcheck: 'false',
    enterkeyhint: 'go',
    oninput: refresh,
    onkeydown: handleKey,
  });
  const list = el('ul.launcher-results', { id: 'launcher-results', role: 'listbox', 'aria-label': 'Results' });
  const nothing = el('p.launcher-nothing', { role: 'status' });
  const dialog = el(
    'dialog.launcher',
    {
      'aria-label': 'Search',
      onclick: (event) => event.target === dialog && dialog.close(), // A click outside the box
    },
    el('div.launcher-box', null, input, list, nothing),
  );
  document.body.append(dialog);

  function refresh() {
    results = search(items, input.value);
    at = 0;
    list.replaceChildren(
      ...results.map((item, i) =>
        el(
          'li',
          { id: `result-${i}`, role: 'option', onclick: () => choose(item), onpointermove: () => i !== at && highlight(i, false) },
          el('span.result-name', null, item.name),
          el('span.result-kind', null, item.kind),
        ),
      ),
    );
    nothing.textContent = results.length ? '' : `Nothing here matches "${input.value.trim()}".`;
    highlight(0);
  }

  function highlight(index, scroll = true) {
    at = index;
    [...list.children].forEach((option, i) => option.setAttribute('aria-selected', i === at));
    if (!results.length) return input.removeAttribute('aria-activedescendant');
    input.setAttribute('aria-activedescendant', `result-${at}`);
    if (scroll) list.children[at].scrollIntoView({ block: 'nearest' });
  }

  function choose(item) {
    dialog.close();
    item.open();
  }

  function handleKey(event) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (results.length) highlight((at + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length);
    } else if (event.key === 'Enter' && !event.isComposing && results[at]) {
      event.preventDefault();
      choose(results[at]);
    }
  }

  function open() {
    if (dialog.open) return dialog.close();
    input.value = '';
    dialog.showModal();
    refresh();
    input.focus();
  }

  document.addEventListener('keydown', (event) => {
    const command = event.ctrlKey || event.metaKey;
    if ((event.ctrlKey && event.code === 'Space') || (command && event.key.toLowerCase() === 'k')) {
      event.preventDefault();
      open();
    }
  });

  return { open };
}
