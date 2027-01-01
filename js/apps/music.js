// The Music window, and the small record player on the wallpaper. Both show the same shared player.

import { el, fill, link } from '../dom.js';
import { drawCover, picture } from '../art.js';
import { symbol } from '../icons.js';
import { formatTime, siteName } from './shared.js';

const isOn = ({ status }) => status === 'playing' || status === 'loading';
const credits = (song) => [song.artist, song.album].filter(Boolean).join(', ');

/** A play button that turns into a pause button while music is on. */
function playButton(player) {
  const button = el('button.play-button', { type: 'button', onclick: player.toggle });
  let shown = null;
  return {
    button,
    sync(state) {
      const on = isOn(state);
      if (on === shown) return;
      shown = on;
      button.setAttribute('aria-label', on ? 'Pause' : 'Play');
      button.title = on ? 'Pause' : 'Play';
      button.replaceChildren(symbol(on ? 'pause' : 'play'));
    },
  };
}

const stepButton = (name, label, onclick) =>
  el('button.step-button', { type: 'button', 'aria-label': label, title: label, onclick }, symbol(name));

/** A sleeve with its record, which slides out and spins while the song plays. */
function sleeve(cover) {
  return el('div.sleeve', { 'aria-hidden': 'true' }, el('div.record'), el('div.sleeve-cover', null, cover));
}

/** The bar along the bottom of the window: what's playing, and where it is in the song. */
function transport(player) {
  const play = playButton(player);
  const title = el('p.transport-title');
  const message = el('p.transport-message', { role: 'status' });
  const time = el('span.transport-time');
  let dragging = false;

  const seekbar = el('input.seekbar', {
    type: 'range',
    min: '0',
    step: '0.1',
    value: '0',
    'aria-label': 'Position in the song',
    oninput() {
      dragging = true;
      paint(Number(seekbar.value), player.state.duration);
    },
    onchange() {
      dragging = false;
      player.seek(Number(seekbar.value));
    },
  });

  function paint(at, duration) {
    seekbar.style.setProperty('--played', `${duration ? (at / duration) * 100 : 0}%`);
    seekbar.setAttribute('aria-valuetext', `${formatTime(at)} of ${formatTime(duration)}`);
    time.textContent = duration ? `${formatTime(at)} / ${formatTime(duration)}` : '';
  }

  return {
    node: el(
      'div.transport',
      { role: 'group', 'aria-label': 'Player' },
      el('div.transport-buttons', null, stepButton('previous', 'Previous song', player.previous), play.button, stepButton('next', 'Next song', player.next)),
      el('div.transport-song', null, title, message),
      seekbar,
      time,
    ),
    sync(state) {
      play.sync(state);
      title.textContent = state.song.title;
      const problem = state.status === 'failed' ? "This song wouldn't play here." : '';
      if (message.textContent !== problem) message.textContent = problem;
      seekbar.disabled = !state.duration;
      seekbar.max = String(state.duration || 1);
      if (dragging) return;
      seekbar.value = String(state.time);
      paint(state.time, state.duration);
    },
  };
}

export const musicApp = {
  id: 'music',
  title: 'Music',
  summary: 'songs I love',
  size: { w: 880, h: 600 },
  hasContent: ({ music }) => music.length > 0,

  render({ body, content, player, setItem }) {
    const songs = content.music;
    const coverOf = (song) => picture(song.cover, '', () => drawCover(song.title, songs.indexOf(song)));
    let picked = null;
    let lastPlayed = player.state.song;

    const details = el('section.song', { 'aria-label': 'About this song' });
    const tiles = new Map(
      songs.map((song) => [
        song,
        el(
          'button.tile',
          { type: 'button', 'aria-pressed': 'false', onclick: () => choose(song) },
          el('span.tile-cover', null, coverOf(song), el('span.tile-mark', { 'aria-hidden': 'true' }, !player.playable.includes(song) && symbol('outside'))),
          el('span.tile-title', null, song.title),
          el('span.tile-artist', null, song.artist),
        ),
      ]),
    );
    const bar = player.playable.length > 0 && transport(player);

    body.append(
      el(
        'div.music',
        null,
        details,
        el('ul.crate', { 'aria-label': 'Songs' }, [...tiles.values()].map((tile) => el('li', null, tile))),
        bar && bar.node,
      ),
    );

    function pick(song) {
      picked = song;
      tiles.forEach((tile, key) => tile.setAttribute('aria-pressed', key === song));
      fill(
        details,
        sleeve(coverOf(song)),
        el(
          'div.song-words',
          null,
          el('h3', null, song.title),
          el('p.song-credits', null, credits(song)),
          song.why && el('p.song-why', null, song.why),
          song.link && el('p', null, link(song.link, `Listen on ${siteName(song.link)}`)),
        ),
      );
      sync(player.state);
    }

    /** Clicking a song plays it if it can play here, and pauses it if it's already on. */
    function choose(song) {
      const wasPicked = song === picked;
      if (!wasPicked) pick(song);
      setItem(song.id);
      if (!player.playable.includes(song)) return;
      if (song === player.state.song && player.state.status !== 'stopped') {
        if (wasPicked || !isOn(player.state)) player.toggle();
      } else {
        player.play(song);
      }
    }

    function sync(state) {
      // When the player moves on by itself, the details follow, unless you were reading about another song.
      if (state.song !== lastPlayed) {
        const wasFollowing = picked === lastPlayed;
        lastPlayed = state.song;
        if (wasFollowing) {
          pick(state.song);
          setItem(state.song.id);
          return;
        }
      }
      tiles.forEach((tile, song) => tile.toggleAttribute('data-playing', song === state.song && isOn(state)));
      details.querySelector('.sleeve')?.toggleAttribute('data-playing', picked === state.song && isOn(state));
      if (bar) bar.sync(state);
    }

    const stopListening = player.subscribe(sync);

    return {
      show(id) {
        const linked = songs.find((song) => song.id === id);
        pick(linked ?? player.state.song ?? songs[0]);
        setItem(linked?.id ?? null);
      },
      close: stopListening,
    };
  },
};

/** The record player on the wallpaper. If no song can play here, it shows a favourite and opens the Music window. */
export function wallpaperPlayer({ content, player, openApp }) {
  const { state } = player;
  const song = () => state.song ?? content.music[0];
  const play = playButton(player);
  const title = el('button.deck-title', { type: 'button', onclick: () => openApp('music', song().id) });
  const artist = el('p.deck-artist');
  const record = el('div.record', { 'aria-hidden': 'true' });
  const node = el(
    'section.deck',
    { 'aria-label': 'Music player' },
    record,
    el('div.deck-words', null, title, artist),
    state.song
      ? el('div.deck-buttons', null, play.button, player.playable.length > 1 && stepButton('next', 'Next song', player.next))
      : el('button.deck-all', { type: 'button', onclick: () => openApp('music') }, `All ${content.music.length} songs`),
  );

  function sync() {
    title.textContent = song().title;
    artist.textContent = state.status === 'failed' ? "This song wouldn't play here" : song().artist;
    record.toggleAttribute('data-playing', isOn(state));
    play.sync(state);
  }

  player.subscribe(sync);
  sync();
  return node;
}
