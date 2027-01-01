// The terminal. createShell() understands commands and knows nothing about the page;
// terminalApp draws what it returns.

import { el, link, onPhone, prefersCalm, slugify } from './dom.js';
import { completePath, find } from './files.js';
import { singular } from './launcher.js';
import { THEMES, currentTheme, setTheme } from './theme.js';
import { siteName } from './apps/shared.js';

// A command returns a list of lines. A line is a list of parts, and each part is a plain
// string or one of these:
const tint = (kind) => (text) => ({ kind, text });
const strong = tint('strong');
const dim = tint('dim');
const bad = tint('bad');
const run = (text, command = text) => ({ text, command }); // Runs a command when clicked.
const visit = (text, address) => ({ text, address }); // A link to another site.
// Two whole lines have a shape of their own:
const pair = (term, ...parts) => ({ term, parts });
const BLANK = [];

const PEAKS = [
  '            /\\',
  '           /  \\',
  '          /\\/\\/\\       /\\',
  '         /      \\     /  \\',
  '        /   /\\   \\   /\\/\\/\\',
  '       /   /  \\   \\ /      \\',
  '      /   /    \\   X        \\',
  '     /   /      \\ / \\        \\',
  '    /___/________X___\\________\\',
];

/** Splits "play 'song one'" into ["play", "song one"]. */
const words = (line) => [...line.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map((match) => match[1] ?? match[2] ?? match[3]);

export function createShell({ content, files, apps, player, openApp, closeApp }) {
  const { site, music } = content;
  const history = [];
  let cwd = [];

  const appList = apps.filter((app) => app.id !== 'terminal');
  const tilde = (path) => ['~', ...path].join('/');
  const missing = (command, name, hint) => [[bad(`${command}: nothing here is called "${name}".`), ' Try ', run(hint), '.']];

  const packages = [
    [content.heroes, 'hero', 'heroes'],
    [music, 'song', 'songs'],
    ...content.shelf.map(({ kind, items }) => [items, singular(kind), kind]),
  ]
    .filter(([list]) => list.length)
    .map(([list, one, many]) => `${list.length} ${list.length === 1 ? one : many}`)
    .join(', ');

  function openWindow(app, item) {
    openApp(app, item);
    return [[dim(`Opened ${apps.find(({ id }) => id === app).title}.`)]];
  }

  function findSong(query) {
    const wanted = slugify(query.split('/').at(-1).replace(/\.(link|[a-z0-9]{3,4})$/i, ''));
    const tests = [
      (song) => song.id === wanted,
      (song) => song.id.startsWith(wanted),
      (song) => song.id.includes(wanted),
      (song) => slugify(song.artist).includes(wanted),
    ];
    return wanted ? tests.map((test) => music.find(test)).find(Boolean) : null;
  }

  const commands = new Map(
    Object.entries({
      help: () => [
        ['Click a command, or type it and press Enter.'],
        BLANK,
        pair(run('whoami'), 'the short version of me'),
        ...appList.map((app) => pair(run(app.id), app.summary)),
        BLANK,
        pair(run('ls'), 'list the files here'),
        pair('cd FOLDER', 'go into a folder, and ', run('cd ..'), ' to come back'),
        pair('cat FILE', 'read a file, like ', run('cat about.md')),
        pair('open NAME', 'open an app or a file'),
        ...(player.playable.length ? [pair(run('play'), 'play a song. Also ', run('pause'), ', ', run('next'), ' and ', run('prev'))] : []),
        pair(run('now'), "what I'm up to"),
        pair(run('theme'), 'change the colours'),
        pair(run('fetch'), 'my setup'),
        pair(run('clear'), 'start with a clean screen'),
      ],

      whoami: () => [
        [{ kind: 'name', text: site.name }],
        ...(site.title ? [[{ kind: 'title', text: site.title }]] : []),
        ...(site.intro ? [BLANK, [site.intro]] : []),
        ...(site.facts.length ? [BLANK, ...site.facts.map(([term, text]) => pair(term, text))] : []),
        BLANK,
        [dim('Look around: '), ...appList.flatMap((app, i) => (i ? [dim(', '), run(app.id)] : [run(app.id)]))],
        [dim('Or type '), run('help'), dim(' to see everything else.')],
      ],

      ls(args) {
        const targets = args.filter((arg) => !arg.startsWith('-'));
        const place = find(files, cwd, targets[0] ?? '.');
        if (!place) return missing('ls', targets[0], 'ls ~');
        const { node, path } = place;
        if (!node.children) return [[run(node.name, `open ${tilde(path)}`)]];
        return [
          {
            list: node.children.map((child) => {
              const address = tilde([...path, child.name]);
              return child.children
                ? { kind: 'folder', text: `${child.name}/`, command: `ls ${address}` }
                : { kind: 'file', text: child.name, command: `cat ${address}` };
            }),
          },
        ];
      },

      cd([target = '~']) {
        const place = find(files, cwd, target);
        if (!place) return missing('cd', target, 'ls');
        if (!place.node.children) return [[bad(`cd: ${place.node.name} is a file.`), ' Try ', run(`cat ${tilde(place.path)}`), '.']];
        if (target === '..' && !cwd.length) return [[dim("That's as far up as this site goes.")]];
        cwd = place.path;
        return [];
      },

      pwd: () => [[['/home', site.user, ...cwd].join('/')]],

      cat(args) {
        if (!args.length) return [['Which file? ', run('ls'), ' lists them.']];
        return args.flatMap((target) => {
          const place = find(files, cwd, target);
          if (!place) return missing('cat', target, 'ls');
          if (place.node.children) return [[bad(`cat: ${place.node.name} is a folder.`), ' Try ', run(`ls ${tilde(place.path)}`), '.']];
          return [...place.node.text.split('\n').map((text) => [text]), [dim('Open it in a window: '), run(`open ${tilde(place.path)}`)]];
        });
      },

      open(args) {
        const target = args.join(' ');
        if (!target) return [['Open what? For example, ', run('open music'), '.']];
        const place = find(files, cwd, target);
        if (place?.node.app) return openWindow(place.node.app, place.node.item);
        const app = apps.find(({ id, title }) => [id, title.toLowerCase()].includes(target.toLowerCase()));
        return app ? openWindow(app.id) : missing('open', target, 'ls');
      },

      play(args) {
        const query = args.join(' ');
        if (!query && !player.playable.length) return [['Which song? ', run('ls ~/music'), ' lists the ones I love.']];
        const song = query ? findSong(query) : player.state.song;
        if (!song) return missing('play', query, 'ls ~/music');
        if (!player.playable.includes(song)) {
          const elsewhere = song.link ? [' Listen on ', visit(siteName(song.link), song.link), '.'] : [];
          return [[`${song.title} can't play here.`, ...elsewhere]];
        }
        player.play(song);
        return [['Playing ', strong(song.title), ` by ${song.artist}. `, run('pause'), ' stops it.']];
      },

      pause() {
        if (player.state.status !== 'playing') return [[dim('Nothing is playing.')]];
        player.pause();
        return [[dim('Paused. '), run('play'), dim(' carries on.')]];
      },

      next: () => skip(player.next),
      prev: () => skip(player.previous),

      now() {
        const note = find(files, [], 'now.md');
        return note ? note.node.text.split('\n').map((text) => [text]) : [['Nothing to report right now.']];
      },

      theme([name]) {
        if (name && setTheme(name.toLowerCase())) return [[dim(`Switched to ${THEMES.find(({ id }) => id === currentTheme()).name}.`)]];
        const choices = THEMES.map(({ id }) => pair(run(id, `theme ${id}`), id === currentTheme() ? 'on now' : ''));
        return name ? [[bad(`theme: there's no theme called "${name}". These are the choices:`)], ...choices] : choices;
      },

      fetch: () => [
        {
          art: PEAKS.join('\n'),
          rows: [
            [strong(`${site.user}@${site.host}`)],
            ...site.fetch.map(([term, text]) => pair(term, text)),
            ...(packages ? [pair('Packages', packages)] : []),
            pair('Theme', THEMES.find(({ id }) => id === currentTheme()).name),
          ],
        },
        ...(site.quote ? [BLANK, [dim(site.quote)]] : []),
      ],

      history: () => history.map((line, i) => [dim(`${String(i + 1).padStart(3)}  `), run(line)]),
      echo: (args) => [[args.join(' ')]],
      date: () => [[new Date().toLocaleString()]],
      clear: () => 'clear',

      exit() {
        closeApp('terminal');
        return [];
      },

      // Not in "help". People who try these know what they're doing.
      sudo: () => [[`${site.user} is the only one with the password. This won't be reported, though.`]],
      rm: () => [["Nice try. It's all backed up."]],
      pacman: () => [[':: Synchronising package databases...'], ['There is nothing to do. Everything here is up to date.']],
      vim: () => [["You'd never find the way out. ", run('cat about.md'), ' is safer.']],
      btw: () => [['I use Arch.']],
      ...Object.fromEntries(appList.map((app) => [app.id, () => openWindow(app.id)])),
    }),
  );

  const aliases = { '?': 'help', man: 'help', dir: 'ls', less: 'cat', stop: 'pause', previous: 'prev', neofetch: 'fetch', fastfetch: 'fetch', cls: 'clear', quit: 'exit', nano: 'vim', nvim: 'vim', emacs: 'vim', yay: 'pacman', whois: 'whoami' };
  const hidden = ['sudo', 'rm', 'pacman', 'vim', 'btw'];
  const suggested = [...commands.keys()].filter((name) => !hidden.includes(name));

  function skip(move) {
    if (player.playable.length < 2) return [[dim("There's nothing to skip to.")]];
    move();
    return [['Playing ', strong(player.state.song.title), ` by ${player.state.song.artist}.`]];
  }

  /** Every full line the half-typed one could become. */
  function complete(line) {
    const [, before, partial] = /^(.*?)(\S*)$/s.exec(line);
    if (!before.trim()) return suggested.filter((name) => name.startsWith(partial.toLowerCase())).map((name) => before + name);

    const name = words(before)[0]?.toLowerCase();
    const command = aliases[name] ?? name;
    const from = (choices) => choices.filter((choice) => choice.startsWith(partial.toLowerCase()));
    const options =
      {
        theme: () => from(THEMES.map(({ id }) => id)),
        play: () => from(player.playable.map(({ id }) => id)),
        cd: () => completePath(files, cwd, partial, { foldersOnly: true }),
        ls: () => completePath(files, cwd, partial),
        cat: () => completePath(files, cwd, partial),
        open: () => [...from(apps.map(({ id }) => id)), ...completePath(files, cwd, partial)],
      }[command]?.() ?? [];
    return [...new Set(options)].map((option) => before + option);
  }

  return {
    history,
    complete,
    folder: () => tilde(cwd),

    /** Runs a line. Returns lines to print, or "clear" to empty the screen. */
    run(line) {
      const [typed, ...args] = words(line);
      if (!typed) return [];
      if (history.at(-1) !== line.trim()) history.push(line.trim());
      const name = typed.toLowerCase();
      const command = commands.get(Object.hasOwn(aliases, name) ? aliases[name] : name);
      return command ? command(args) : [[bad(`${typed}: command not found.`), ' Type ', run('help'), ' to see what works.']];
    },

    /** Greyed-out text to finish the line with: something typed before, or the first match. */
    suggest(line) {
      if (!line.trim()) return '';
      const match = history.findLast((past) => past.startsWith(line) && past !== line) ?? complete(line)[0] ?? '';
      return match.startsWith(line) ? match : '';
    },
  };
}

/** What several choices have in common at the start. */
function sharedStart(choices) {
  let shared = choices[0];
  for (const choice of choices) while (!choice.startsWith(shared)) shared = shared.slice(0, -1);
  return shared;
}

const pause = (ms) => new Promise((done) => setTimeout(done, ms));

export const terminalApp = {
  id: 'terminal',
  title: 'Terminal',
  summary: 'type your way around',
  size: { w: 840, h: 600 },
  stage: '.stage', // It starts in the open part of the wallpaper.
  hasContent: () => true,

  render(tools) {
    const { body, content, isFront } = tools;
    const { user, host } = content.site;
    const shell = createShell(tools);
    let recall = 0; // How far back in the history the arrow keys have gone.
    let focusWhenReady = false;

    const promptLabel = () =>
      el('span.term-prompt', null, el('span.t-user', null, `${user}@${host}`), ' ', el('span.t-folder', null, shell.folder()), '> ');

    const log = el('div.term-log', { role: 'log', 'aria-label': 'Terminal output' });
    const ghost = el('span.term-ghost', { 'aria-hidden': 'true' });
    const input = el('input.term-input', {
      type: 'text',
      'aria-label': 'Type a command',
      autocomplete: 'off',
      autocapitalize: 'none',
      spellcheck: 'false',
      enterkeyhint: 'go',
      oninput: showGhost,
      onkeydown: handleKey,
    });
    const field = el('span.term-field', null, ghost, input);
    const form = el(
      'form.term-line',
      {
        onsubmit(event) {
          event.preventDefault();
          const line = input.value;
          fill('');
          execute(line);
        },
      },
      promptLabel(),
      field,
    );

    body.append(
      el(
        'div.term',
        {
          // Clicking anywhere goes to the prompt, unless you're selecting text or using a link.
          onclick(event) {
            if (event.target.closest('button, a, input') || !getSelection().isCollapsed) return;
            input.focus({ preventScroll: true });
          },
        },
        log,
        form,
      ),
    );

    function fill(text) {
      input.value = text;
      showGhost();
    }

    function showGhost() {
      const typed = input.value;
      const rest = shell.suggest(typed).slice(typed.length);
      ghost.replaceChildren(...(rest ? [el('span.term-typed', null, typed), rest] : []));
    }

    function renderPart(part) {
      if (typeof part === 'string') return part;
      const { text, kind, command, address } = part;
      if (command) return el(`button.term-run${kind ? `.t-${kind}` : ''}`, { type: 'button', onclick: () => execute(command, true) }, text);
      if (address) return link(address, text);
      return el(`span.t-${kind}`, null, text);
    }

    function renderLine(line) {
      if (line.term) return el('div.term-pair', null, el('span.term-term', null, renderPart(line.term)), el('span', null, line.parts.map(renderPart)));
      if (line.list) return el('div.term-list', null, line.list.map(renderPart));
      if (line.art) return el('div.term-fetch', null, el('pre', { 'aria-hidden': 'true' }, line.art), el('div', null, line.rows.map(renderLine), el('div.term-swatches', { 'aria-hidden': 'true' }, Array.from({ length: 6 }, () => el('i')))));
      const isBlank = line.every((part) => part === '');
      return el('div.term-text', null, isBlank ? '\u00a0' : line.map(renderPart));
    }

    function execute(line, wasClicked = false) {
      const echo = el('div.term-echo', null, promptLabel(), line);
      const result = shell.run(line);
      recall = 0;

      if (result === 'clear') {
        log.replaceChildren();
      } else {
        const block = el('div.term-block', null, echo, result.map(renderLine));
        log.append(block);
        // Long answers start at the top, so there's no need to scroll back up to read them.
        body.scrollTop = body.scrollHeight;
        const above = block.getBoundingClientRect().top - body.getBoundingClientRect().top;
        if (above < 0) body.scrollTop += above - 12;
      }

      form.firstChild.replaceWith(promptLabel());
      if (wasClicked && isFront('terminal') && !onPhone()) input.focus({ preventScroll: true });
    }

    function handleKey(event) {
      const { key } = event;
      const atEnd = input.selectionStart === input.value.length;

      if (key === 'Tab' && !event.shiftKey && !event.ctrlKey && !event.altKey && input.value.trim()) {
        // With an empty prompt, Tab leaves the terminal as usual, so nobody gets stuck in here.
        event.preventDefault();
        finishWord();
      } else if ((key === 'ArrowRight' || key === 'End') && atEnd && ghost.childNodes.length) {
        event.preventDefault();
        fill(shell.suggest(input.value));
      } else if (key === 'ArrowUp' || key === 'ArrowDown') {
        event.preventDefault();
        recall = Math.min(Math.max(recall + (key === 'ArrowUp' ? 1 : -1), 0), shell.history.length);
        fill(recall ? shell.history.at(-recall) : '');
      } else if (key.toLowerCase() === 'l' && event.ctrlKey) {
        event.preventDefault();
        execute('clear');
      }
    }

    function finishWord() {
      const typed = input.value;
      const choices = shell.complete(typed);
      if (!choices.length) return;
      if (choices.length === 1) return fill(choices[0].endsWith('/') ? choices[0] : `${choices[0]} `);
      const shared = sharedStart(choices);
      if (shared.length > typed.length) return fill(shared);

      const options = choices.map((choice) => choice.slice(typed.length - /\S*$/.exec(typed)[0].length));
      log.append(el('div.term-block', null, el('div.term-echo', null, promptLabel(), typed), el('div.term-list', null, options.map((option) => el('span', null, option)))));
      body.scrollTop = body.scrollHeight;
    }

    /** Lets people just start typing when the terminal is in front. */
    function typeAnywhere(event) {
      if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
      if (!isFront('terminal') || form.hidden || document.querySelector('dialog[open]')) return;
      if (event.target.closest?.('input, textarea, button, a')) return;
      input.focus({ preventScroll: true });
    }
    document.addEventListener('keydown', typeAnywhere);

    /** Types "whoami" by itself, so the first thing you see is an introduction and how this works. */
    async function introduce() {
      const command = 'whoami';
      if (!prefersCalm()) {
        const typed = el('span');
        const line = el('div.term-echo', { 'aria-hidden': 'true' }, promptLabel(), typed);
        form.hidden = true;
        log.append(line);
        await pause(250);
        for (const letter of command) {
          typed.textContent += letter;
          await pause(45);
        }
        await pause(120);
        line.remove();
        form.hidden = false;
      }
      execute(command);
      body.scrollTop = 0;
      if (focusWhenReady) input.focus({ preventScroll: true });
    }
    introduce();

    return {
      focus() {
        if (onPhone()) return false; // Don't pop up the keyboard over the introduction.
        if (form.hidden) focusWhenReady = true;
        else input.focus({ preventScroll: true });
        return true;
      },
      close: () => document.removeEventListener('keydown', typeAnywhere),
    };
  },
};
