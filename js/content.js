// Loads everything in content/ and fills the gaps, so the rest of the site can rely on it.
// A mistake in one file is reported on the page and doesn't stop the others from working.

import { slugify } from './dom.js';

const BLANK = {
  site: { name: 'Portfolio', user: 'guest', host: 'home', title: '', intro: '', facts: [], contact: [], fetch: [], quote: '' },
  projects: [],
  music: [],
  heroes: [],
  shelf: {},
  life: { now: { items: [] }, story: [], hobbies: [], photos: [] },
};

/** Gives every entry a short id made from its name, for links and file names. */
function withIds(entries, nameOf) {
  const used = new Set();
  return entries.map((entry, index) => {
    const base = slugify(nameOf(entry)) || `item-${index + 1}`;
    let id = base;
    for (let n = 2; used.has(id); n += 1) id = `${base}-${n}`;
    used.add(id);
    return { ...entry, id };
  });
}

/**
 * Asks the server for the latest version of a file. Browsers may otherwise reuse a saved copy,
 * and an edit in content/ wouldn't show up after a reload.
 */
async function getLatest(file) {
  const address = new URL(`../${file}`, import.meta.url).href;
  const response = await fetch(address, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`The server answered ${response.status}.`);
  return { address, text: await response.text() };
}

/**
 * Finds the line a typing mistake is on. import() doesn't say, but the browser does
 * when it meets the same mistake in an ordinary script tag.
 */
function findMistake(address) {
  return new Promise((resolve) => {
    const script = Object.assign(document.createElement('script'), { type: 'module', src: address });
    const finish = (line) => {
      removeEventListener('error', listen);
      script.remove();
      resolve(line);
    };
    const listen = (event) => {
      if (event.filename !== address) return;
      event.preventDefault();
      finish(event.lineno);
    };
    addEventListener('error', listen);
    setTimeout(finish, 1500, null);
    document.head.append(script);
  });
}

export async function loadContent() {
  const problems = [];

  async function load(name) {
    const file = `content/${name}.js`;
    const blank = BLANK[name];
    try {
      const { address } = await getLatest(file);
      const { default: value } = await import(address);
      if (value == null || typeof value !== 'object' || Array.isArray(value) !== Array.isArray(blank)) {
        throw new Error(`It should start with "export default ${Array.isArray(blank) ? '[' : '{'}".`);
      }
      return Array.isArray(blank) ? value : { ...blank, ...value };
    } catch (error) {
      console.error(`Couldn't read ${file}:`, error);
      const line = error instanceof SyntaxError ? await findMistake(new URL(`../${file}`, import.meta.url).href) : null;
      problems.push({ file, message: line ? `${error.message} on line ${line}.` : error.message });
      return blank;
    }
  }

  async function loadText(file) {
    try {
      const { text } = await getLatest(file);
      // Notes to yourself in <!-- --> stay out of the page.
      return text.replace(/<!--[\s\S]*?-->/g, '').trim();
    } catch (error) {
      console.error(`Couldn't read ${file}:`, error);
      problems.push({ file, message: error.message });
      return '';
    }
  }

  const [site, projects, music, heroes, shelf, life, about] = await Promise.all([
    load('site'),
    load('projects'),
    load('music'),
    load('heroes'),
    load('shelf'),
    load('life'),
    loadText('content/about.md'),
  ]);

  // Ids are unique across all shelves, so "#/shelf/some-title" always means one thing.
  const items = withIds(
    Object.entries(shelf).flatMap(([kind, list]) => list.map((item) => ({ ...item, kind }))),
    (item) => item.title,
  );

  return {
    site,
    projects: withIds(projects, (project) => project.name),
    music: withIds(music, (song) => song.title),
    heroes: withIds(heroes, (hero) => hero.name),
    shelf: Object.keys(shelf)
      .map((kind) => ({ kind, id: slugify(kind), items: items.filter((item) => item.kind === kind) }))
      .filter((row) => row.items.length > 0),
    life,
    about,
    problems,
  };
}
