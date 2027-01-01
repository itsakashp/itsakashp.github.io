// Checks the parts of the site that are easy to break, then looks for mistakes in content/.
// Open /tests/ in a browser to run it.

import { loadContent } from '../js/content.js';
import { el, safeUrl, slugify } from '../js/dom.js';
import { buildFiles, completePath, find } from '../js/files.js';
import { launcherItems, search, singular } from '../js/launcher.js';
import { renderMarkdown } from '../js/markdown.js';
import { createPlayer } from '../js/player.js';
import { createShell } from '../js/terminal.js';
import { youtubeId } from '../js/youtube.js';

const groups = [];

function group(title) {
  groups.push({ title, results: [] });
}

async function test(name, check) {
  const { results } = groups.at(-1);
  try {
    const note = await check();
    results.push({ name, state: typeof note === 'string' ? 'note' : 'passed', message: note });
  } catch (error) {
    results.push({ name, state: 'failed', message: error.message });
  }
}

function equal(actual, expected) {
  const [got, wanted] = [actual, expected].map((value) => JSON.stringify(value));
  if (got !== wanted) throw new Error(`Got      ${got}\nExpected ${wanted}`);
}

function ok(value, message) {
  if (!value) throw new Error(message);
}

// Made-up content, so these checks give the same answer whatever you put in content/.
const content = {
  site: { name: 'Ada', user: 'ada', host: 'arch', title: 'Engineer', intro: 'Hello.', facts: [['making', 'engines']], contact: [{ label: 'Email', text: 'a@b.c' }], fetch: [['OS', 'Arch']], quote: 'Onwards.' },
  projects: [{ id: 'engine', name: 'Engine', summary: 'It computes.', stack: ['brass'], links: [{ label: 'Code', url: 'https://example.com' }] }],
  music: [
    { id: 'first-song', title: 'First Song', artist: 'The Band', audio: 'a/first.mp3' },
    { id: 'second-song', title: 'Second Song', artist: 'The Band', audio: 'a/second.ogg' },
    { id: 'far-away', title: 'Far Away', artist: 'Someone', audio: null, link: 'https://open.spotify.com/track/1' },
  ],
  heroes: [{ id: 'grace', name: 'Grace', why: 'Compilers.', known: 'COBOL' }],
  shelf: [{ kind: 'books', id: 'books', items: [{ id: 'a-book', kind: 'books', title: 'A Book', by: 'An Author', note: 'Good.' }] }],
  life: { now: { items: ['Testing'], updated: 'today' }, story: [{ when: '1815', text: 'Born.' }], hobbies: [], photos: [] },
  about: '# Hi\n\nSome text.',
};
const app = (id) => ({ id, title: id[0].toUpperCase() + id.slice(1), summary: `about ${id}` });
const apps = ['terminal', 'about', 'projects', 'music', 'heroes', 'shelf', 'life', 'contact'].map(app);
const files = buildFiles(content);

function makeShell(changes = {}) {
  const calls = [];
  const playable = content.music.filter((song) => song.audio);
  const player = {
    playable,
    state: { song: playable[0], status: 'stopped' },
    play: (song) => calls.push(['play', song.id]),
    pause: () => calls.push(['pause']),
    next: () => calls.push(['next']),
    previous: () => calls.push(['previous']),
  };
  const tools = { content, files, apps, player, openApp: (id, item) => calls.push(['open', id, item ?? null]), closeApp: (id) => calls.push(['close', id]), ...changes };
  return { ...createShell(tools), calls };
}

/** Flattens whatever a command returns into plain text. */
function textOf(result) {
  const part = (value) => (typeof value === 'string' ? value : (value?.text ?? ''));
  return result
    .map((line) => {
      if (Array.isArray(line)) return line.map(part).join('');
      if (line.list) return line.list.map(part).join(' ');
      if (line.term) return `${part(line.term)} ${line.parts.map(part).join('')}`;
      return textOf(line.rows);
    })
    .join('\n');
}

group('Files');
await test('The home folder lists every section', () => {
  equal(files.children.map((child) => child.name), ['about.md', 'contact.txt', 'now.md', 'heroes', 'life', 'music', 'projects', 'shelf']);
});
await test('Paths can use .., ~, /home and a trailing slash', () => {
  equal(find(files, ['music'], '..').path, []);
  equal(find(files, ['music'], '../heroes').path, ['heroes']);
  equal(find(files, ['music'], '~/shelf/books/').path, ['shelf', 'books']);
  equal(find(files, ['music'], '/home/ada/life').path, ['life']);
  equal(find(files, [], '../../..').path, []);
});
await test('Capitals and missing extensions are forgiven', () => {
  equal(find(files, [], 'ABOUT').path, ['about.md']);
  equal(find(files, [], 'Heroes/Grace').path, ['heroes', 'grace.md']);
});
await test('Missing files are missing, even through a real file', () => {
  equal(find(files, [], 'nope'), null);
  equal(find(files, [], 'about.md/nope'), null);
});
await test('Half-typed paths are completed', () => {
  equal(completePath(files, [], 'mu'), ['music/']);
  equal(completePath(files, [], 'music/f'), ['music/first-song.mp3', 'music/far-away.link']);
  equal(completePath(files, [], '', { foldersOnly: true }), ['heroes/', 'life/', 'music/', 'projects/', 'shelf/']);
});
await test('Shelves can have any name, even with spaces', () => {
  const shelf = [{ kind: 'TV series', id: 'tv-series', items: [{ id: 'a-show', title: 'A Show' }] }];
  equal(find(buildFiles({ ...content, shelf }), [], 'shelf/tv-series/a-show').path, ['shelf', 'tv-series', 'a-show.md']);
  equal(['books', 'TV series', 'anime'].map(singular), ['book', 'TV series', 'anime']);
});
await test('Empty sections are left out', () => {
  const bare = buildFiles({ ...content, heroes: [], shelf: [], about: '', life: { now: {}, story: [], hobbies: [] } });
  equal(bare.children.map((child) => child.name), ['contact.txt', 'music', 'projects']);
});

group('Markdown');
const html = (source) => el('div', null, renderMarkdown(source)).innerHTML;
await test('Headings, paragraphs and lists', () => {
  equal(html('# One\n\nTwo\nthree\n\n- a\n- b\n\n1. c'), '<h3>One</h3><p>Two three</p><ul><li>a</li><li>b</li></ul><ol><li>c</li></ol>');
});
await test('Bold, italic, code and links, also inside each other', () => {
  equal(html('**b** *i* `c` [**x**](#/music)'), '<p><strong>b</strong> <em>i</em> <code>c</code> <a href="#/music"><strong>x</strong></a></p>');
});
await test('Quotes, rules and code blocks', () => {
  equal(html('> q\n\n---\n\n```\n*raw*\n```'), '<blockquote><p>q</p></blockquote><hr><pre><code>*raw*</code></pre>');
});
await test('Stars and underscores in ordinary text are left alone', () => {
  equal(html('2 * 3 * 4 and snake_case_name'), '<p>2 * 3 * 4 and snake_case_name</p>');
});
await test('HTML is shown as text', () => {
  const page = el('div', null, renderMarkdown('<img src=x onerror=alert(1)> <script>alert(1)</script>'));
  equal(page.querySelectorAll('img, script').length, 0);
  ok(page.textContent.includes('<script>'), 'The text should still be visible');
});
await test('Links that run code are refused', () => {
  equal(html('[x](javascript:alert(1))').includes('href'), false);
  equal(['javascript:alert(1)', ' JaVaScRiPt:x', 'data:text/html,x', ''].map(safeUrl), [null, null, null, null]);
  equal(safeUrl('mailto:a@b.c'), 'mailto:a@b.c');
});
await test('An unfinished code block still renders', () => {
  equal(html('```\nabc'), '<pre><code>abc</code></pre>');
});

group('Terminal');
await test('Every command shown in help works', () => {
  const shell = makeShell();
  const names = shell.run('help').flatMap((line) => (Array.isArray(line) ? line : [line.term, ...line.parts])).filter((part) => part.command);
  ok(names.length > 15, 'help should list the commands');
  names.forEach(({ command }) => {
    const result = shell.run(command);
    if (result !== 'clear') ok(!textOf(result).includes('not found'), `"${command}" is in help but doesn't exist`);
  });
});
await test('Unknown commands get a helpful answer', () => {
  equal(textOf(makeShell().run('nope')), 'nope: command not found. Type help to see what works.');
});
await test("JavaScript's own names aren't commands", () => {
  for (const name of ['constructor', '__proto__', 'toString', 'hasOwnProperty']) {
    ok(textOf(makeShell().run(name)).includes('command not found'), name);
  }
});
await test('Blank lines do nothing', () => {
  equal(makeShell().run('   '), []);
});
await test('Typed HTML stays text', () => {
  equal(makeShell().run('echo <b>hi</b>'), [['<b>hi</b>']]);
});
await test('Moving around: cd, pwd and ls', () => {
  const shell = makeShell();
  shell.run('cd shelf/books');
  equal(textOf(shell.run('pwd')), '/home/ada/shelf/books');
  equal(textOf(shell.run('ls')), 'a-book.md');
  shell.run('cd ..');
  equal(shell.folder(), '~/shelf');
  shell.run('cd');
  equal(shell.folder(), '~');
  equal(textOf(shell.run('ls -la music')), 'first-song.mp3 second-song.ogg far-away.link');
});
await test('Mixing up files and folders is explained', () => {
  ok(textOf(makeShell().run('cat music')).startsWith('cat: music is a folder.'), 'cat on a folder');
  ok(textOf(makeShell().run('cd about.md')).startsWith('cd: about.md is a file.'), 'cd to a file');
  ok(textOf(makeShell().run('cat nope')).startsWith('cat: nothing here is called "nope".'), 'cat on nothing');
});
await test('cat keeps the blank lines in a file', () => {
  equal(makeShell().run('cat about.md').slice(0, 3), [['# Hi'], [''], ['Some text.']]);
});
await test('open finds apps, folders and files', () => {
  const shell = makeShell();
  ['open music', 'open heroes/grace', 'open Terminal', 'open shelf/books/a-book.md', 'heroes'].forEach(shell.run);
  equal(shell.calls, [['open', 'music', null], ['open', 'heroes', 'grace'], ['open', 'terminal', null], ['open', 'shelf', 'a-book'], ['open', 'heroes', null]]);
});
await test('fetch counts the heroes, songs and shelves', () => {
  ok(textOf(makeShell().run('fetch')).includes('Packages 1 hero, 3 songs, 1 book'), 'The Packages line is wrong');
});
await test('play finds a song by part of its name, its file or its artist', () => {
  const shell = makeShell();
  ['play second', 'play "second song"', 'play music/first-song.mp3', 'play the band', 'play'].forEach(shell.run);
  equal(shell.calls.map(([, id]) => id), ['second-song', 'second-song', 'first-song', 'first-song', 'first-song']);
});
await test("Songs that can't play here link out instead", () => {
  const shell = makeShell();
  equal(textOf(shell.run('play far away')), "Far Away can't play here. Listen on Spotify.");
  equal(shell.calls, []);
});
await test('play still helps when no song can play here', () => {
  const shell = makeShell({ player: { playable: [], state: { song: null, status: 'stopped' } } });
  equal(textOf(shell.run('play far away')), "Far Away can't play here. Listen on Spotify.");
  equal(textOf(shell.run('play')), 'Which song? ls ~/music lists the ones I love.');
});
await test('Tab completes commands, songs, themes and paths', () => {
  const shell = makeShell();
  equal(shell.complete('who'), ['whoami']);
  equal(shell.complete('play s'), ['play second-song']);
  equal(shell.complete('theme p'), ['theme paper']);
  equal(shell.complete('cat ab'), ['cat about.md']);
  equal(shell.complete('cd '), ['cd heroes/', 'cd life/', 'cd music/', 'cd projects/', 'cd shelf/']);
  equal(shell.complete('echo x'), []);
});
await test('Suggestions prefer what was typed before', () => {
  const shell = makeShell();
  equal(shell.suggest('ca'), 'cat');
  shell.run('cat now.md');
  equal(shell.suggest('ca'), 'cat now.md');
  equal(shell.suggest(''), '');
});

group('Music');
await test('Every kind of YouTube link is recognised', () => {
  const links = ['https://www.youtube.com/watch?v=kXYiU_JCYtU&t=9', 'https://youtu.be/kXYiU_JCYtU?si=x', 'https://music.youtube.com/watch?v=kXYiU_JCYtU', 'https://m.youtube.com/shorts/kXYiU_JCYtU', 'https://youtube.com/embed/kXYiU_JCYtU'];
  equal(links.map(youtubeId), links.map(() => 'kXYiU_JCYtU'));
});
await test('Other links are not mistaken for videos', () => {
  const links = ['https://open.spotify.com/track/1', 'https://www.youtube.com/', 'https://youtube.com.example.com/watch?v=kXYiU_JCYtU', 'https://youtu.be/"><script>', 'not a link', null];
  equal(links.map(youtubeId), links.map(() => null));
});
await test('Songs play from a file or a YouTube link, and nothing else', () => {
  const songs = [{ audio: 'a.mp3' }, { link: 'https://youtu.be/kXYiU_JCYtU' }, { link: 'https://open.spotify.com/track/1' }, {}];
  equal(createPlayer(songs).playable, songs.slice(0, 2));
  equal(createPlayer([]).state.song, null);
});

group('Search');
const items = launcherItems({ content, apps, openApp() {} });
await test('An empty search shows the apps and themes', () => {
  equal(search(items, ' ').length, apps.length + 3);
});
await test('The closest name comes first', () => {
  equal(search(items, 'song')[0].name, 'First Song');
  equal(search(items, 'far')[0].name, 'Far Away');
  equal(search(items, 'GRACE')[0].kind, 'hero');
});
await test('Artists, authors and kinds can be searched too', () => {
  equal(search(items, 'someone').map(({ name }) => name), ['Far Away']);
  equal(search(items, 'book')[0].name, 'A Book');
  equal(search(items, 'zzz'), []);
});

group('Names');
await test('Names in any script become ids', () => {
  equal(['My Song!', "Don't Stop", 'ஆரோமலே', '夜に駆ける', '???'].map(slugify), ['my-song', 'dont-stop', 'ஆரோமலே', '夜に駆ける', '']);
});

group('Your content');
const mine = await loadContent();
await test('Every file in content/ can be read', () => {
  ok(!mine.problems.length, mine.problems.map(({ file, message }) => `${file}: ${message}`).join('\n'));
});
await test('Nothing is missing its name or title', () => {
  const missing = [
    ...mine.projects.filter((project) => !project.name || !project.summary).map((_, i) => `a project needs a name and a summary (${i + 1})`),
    ...mine.music.filter((song) => !song.title || !song.artist).map((song) => `a song needs a title and an artist: ${song.title ?? song.artist ?? '?'}`),
    ...mine.heroes.filter((hero) => !hero.name).map(() => 'a hero needs a name'),
    ...mine.shelf.flatMap(({ items: list }) => list).filter((item) => !item.title).map(() => 'something on the shelf has no title'),
  ];
  ok(!missing.length, missing.join('\n'));
});
await test('Every image and audio file exists', async () => {
  const paths = [
    ...mine.music.flatMap((song) => [song.audio, song.cover]),
    ...mine.heroes.map((hero) => hero.photo),
    ...mine.projects.map((project) => project.image),
    ...mine.shelf.flatMap(({ items: list }) => list.map((item) => item.cover)),
    ...(mine.life.photos ?? []).map((photo) => photo.src),
  ].filter(Boolean);
  const checked = await Promise.all(
    paths.map(async (path) => ({ path, found: await fetch(new URL(path, new URL('../', document.baseURI)), { method: 'HEAD' }).then((response) => response.ok, () => false) })),
  );
  const lost = checked.filter(({ found }) => !found).map(({ path }) => path);
  ok(!lost.length, `Not found:\n${lost.join('\n')}`);
});
await test('No sample text is left', () => {
  const left = JSON.stringify(mine).match(/SAMPLE/g)?.length ?? 0;
  return left ? `${left} places still say SAMPLE` : undefined;
});

const all = groups.flatMap(({ results }) => results);
const failed = all.filter(({ state }) => state === 'failed').length;
const summary = failed ? `${failed} of ${all.length} checks failed` : `All ${all.length} checks passed`;
document.title = summary;
document.getElementById('summary').textContent = summary;
document.getElementById('results').append(
  ...groups.map(({ title, results }) =>
    el(
      'section',
      null,
      el('h2', null, title),
      el('ul.results', null, results.map(({ name, state, message }) =>
        el(`li.${state}`, null, state === 'note' ? `${name}: ${message}` : name, state === 'failed' && el('small', null, message)))),
    ),
  ),
);
