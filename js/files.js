// The files you see in the terminal. They're built from content/, so they always match the apps.

import { youtubeId } from './youtube.js';

/** Joins the parts that exist. An empty string gives a blank line. */
const lines = (...parts) => parts.filter((part) => part != null && part !== false).join('\n');

const file = (name, text, app, item = null) => ({ name, text, app, item });
const folder = (name, app, children) => ({ name, app, item: null, children });

const extension = (path) => /\.([a-z0-9]+)(?:[?#]|$)/i.exec(path)?.[1].toLowerCase() ?? 'mp3';

function songFile(song) {
  const name = song.audio ? `${song.id}.${extension(song.audio)}` : `${song.id}.link`;
  return file(
    name,
    lines(
      song.title,
      [song.artist, song.album].filter(Boolean).join(', '),
      song.why && lines('', song.why),
      '',
      song.audio || youtubeId(song.link) ? `Type "play ${song.id}" to hear it.` : null,
      song.link ? `Link: ${song.link}` : null,
    ).trimEnd(),
    'music',
    song.id,
  );
}

const projectFile = (project) =>
  file(
    `${project.id}.md`,
    lines(
      project.year ? `${project.name} (${project.year})` : project.name,
      project.role,
      '',
      project.summary,
      project.stack?.length ? lines('', `Made with: ${project.stack.join(', ')}`) : null,
      ...(project.links ?? []).map(({ label, url }) => `${label}: ${url}`),
    ),
    'projects',
    project.id,
  );

const heroFile = (hero) =>
  file(
    `${hero.id}.md`,
    lines(hero.name, hero.known, hero.why && lines('', hero.why), hero.quote && lines('', `"${hero.quote}"`), hero.link && lines('', hero.link)),
    'heroes',
    hero.id,
  );

const shelfFile = (item) =>
  file(
    `${item.id}.md`,
    lines(item.title, [item.by, item.year].filter(Boolean).join(', ') || null, item.note && lines('', item.note), item.link && lines('', item.link)),
    'shelf',
    item.id,
  );

export function buildFiles({ site, projects, music, heroes, shelf, life, about }) {
  const { now, story, hobbies } = life;

  const children = [
    about && file('about.md', about, 'about'),
    site.contact.length > 0 &&
      file('contact.txt', lines(...site.contact.map(({ label, text, link }) => `${label}: ${text ?? link}`)), 'contact'),
    now.items?.length > 0 &&
      file('now.md', lines(...now.items.map((item) => `- ${item}`), now.updated && lines('', `Updated ${now.updated}`)), 'life', 'now'),

    folder('heroes', 'heroes', heroes.map(heroFile)),
    folder('life', 'life', [
      ...(hobbies?.length ? [file('hobbies.md', lines(...hobbies.map(({ name, note }) => (note ? `${name}: ${note}` : name))), 'life', 'hobbies')] : []),
      ...(story?.length ? [file('story.md', lines(...story.map(({ when, text }) => `${when}: ${text}`)), 'life', 'story')] : []),
    ]),
    folder('music', 'music', music.map(songFile)),
    folder('projects', 'projects', projects.map(projectFile)),
    folder('shelf', 'shelf', shelf.map(({ id, items }) => folder(id, 'shelf', items.map(shelfFile)))),
  ];

  return folder('~', null, children.filter((entry) => entry && (!entry.children || entry.children.length > 0)));
}

const nodeAt = (root, path) => path.reduce((node, name) => node?.children?.find((child) => child.name === name), root);

/** Finds a child by name. It forgives capitals and a missing extension, so "cat About" works. */
function childNamed(node, name) {
  const children = node?.children ?? [];
  const wanted = name.toLowerCase();
  return (
    children.find((child) => child.name === name) ??
    children.find((child) => child.name.toLowerCase() === wanted) ??
    children.find((child) => !child.children && child.name.toLowerCase().replace(/\.[^.]+$/, '') === wanted)
  );
}

/**
 * Follows a path like "music", "../heroes" or "~/shelf/books" from the current folder.
 * Folders are lists of names, and [] is the home folder. Returns { node, path }, or null if it isn't there.
 */
export function find(root, folderPath, address) {
  const fromHome = /^[~/]/.test(address);
  const steps = address.replace(/^~/, '').replace(/^\/home\/[^/]+/, '').split('/');
  let path = fromHome ? [] : [...folderPath];

  for (const step of steps) {
    if (!step || step === '.') continue;
    if (step === '..') {
      path = path.slice(0, -1);
      continue;
    }
    const child = childNamed(nodeAt(root, path), step);
    if (!child) return null;
    path = [...path, child.name];
  }
  return { node: nodeAt(root, path), path };
}

/** Everything a half-typed path could become. */
export function completePath(root, folderPath, partial, { foldersOnly = false } = {}) {
  const cut = partial.lastIndexOf('/') + 1;
  const base = partial.slice(0, cut);
  const start = partial.slice(cut).toLowerCase();
  const place = find(root, folderPath, base || '.');
  return (place?.node.children ?? [])
    .filter((child) => child.name.toLowerCase().startsWith(start) && (child.children || !foldersOnly))
    .map((child) => `${base}${child.name}${child.children ? '/' : ''}`);
}
