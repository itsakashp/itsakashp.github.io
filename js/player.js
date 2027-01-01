// One shared player for the whole site, so music carries on while people look around.
// A song plays from its own audio file, or from its YouTube link.

import { clamp } from './dom.js';
import { createVideoSource, youtubeId } from './youtube.js';

/** Plays audio files. Both sources have the same methods: load, play, pause, seek and stop. */
function createFileSource(report) {
  const audio = new Audio();
  audio.preload = 'metadata';
  let address = null;
  let localCopy = null;

  const start = () =>
    audio.play().catch((error) => {
      // AbortError means another song was picked first, and missing files are handled by the error event.
      if (error.name === 'NotAllowedError') report({ status: 'paused' });
    });

  audio.addEventListener('playing', () => report({ status: 'playing' }));
  audio.addEventListener('pause', () => !audio.ended && report({ status: 'paused' }));
  audio.addEventListener('timeupdate', () => report({ time: audio.currentTime }));
  audio.addEventListener('durationchange', () => Number.isFinite(audio.duration) && report({ duration: audio.duration }));
  audio.addEventListener('ended', () => report({ status: 'ended' }));
  audio.addEventListener('error', () => {
    console.warn(`Couldn't play "${address}". Check the file name in content/music.js.`);
    report({ status: 'failed' });
  });

  function forgetCopy() {
    if (localCopy) URL.revokeObjectURL(localCopy);
    localCopy = null;
  }

  /** Shows the song in the system's media controls. YouTube does this for its own videos. */
  function tellSystem({ title, artist, album, cover }) {
    if (!('mediaSession' in navigator)) return;
    const artwork = cover ? [{ src: new URL(cover, document.baseURI).href }] : [];
    navigator.mediaSession.metadata = new MediaMetadata({ title, artist, album: album ?? '', artwork });
  }

  return {
    load(song) {
      forgetCopy();
      address = song.audio;
      audio.src = address;
      tellSystem(song);
      start();
    },
    play: start,
    pause: () => audio.pause(),

    async seek(seconds) {
      const { seekable } = audio;
      if (seekable.length && seekable.end(seekable.length - 1) >= seconds) {
        audio.currentTime = seconds;
        return;
      }

      // Simple servers, like the one Python comes with, can't send part of a file.
      // Fetch the whole song once, then jump around in that copy.
      const wanted = address;
      const wasPlaying = !audio.paused;
      try {
        const file = await (await fetch(wanted)).blob();
        if (address !== wanted) return;
        localCopy = URL.createObjectURL(file);
        audio.src = localCopy;
        await new Promise((ready) => audio.addEventListener('loadedmetadata', ready, { once: true }));
        audio.currentTime = seconds;
        if (wasPlaying) start();
      } catch (error) {
        console.warn(`Couldn't jump to that point in "${wanted}".`, error);
      }
    },

    stop() {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      address = null;
      forgetCopy();
    },
  };
}

/**
 * state.status is one of: stopped, loading, playing, paused, failed.
 * subscribe(listener) calls the listener after every change and returns a function that stops it.
 */
export function createPlayer(songs) {
  const playable = songs.filter((song) => song.audio || youtubeId(song.link));
  const state = { song: playable[0] ?? null, status: 'stopped', time: 0, duration: 0 };
  const listeners = new Set();
  let source = null; // Where the current song is playing from.

  function update(changes) {
    Object.assign(state, changes);
    listeners.forEach((listener) => listener(state));
  }

  /** Passes on news from one source, unless another has taken over since. */
  const newsFrom = (getSource) => (changes) => {
    if (source !== getSource()) return;
    if (changes.status !== 'ended') update(changes);
    else if (state.song === playable.at(-1)) stop();
    else step(1);
  };
  const files = createFileSource(newsFrom(() => files));
  const videos = createVideoSource(newsFrom(() => videos), stop);

  function play(song = state.song) {
    if (!playable.includes(song)) return;
    const wanted = song.audio ? files : videos;
    const isLoaded = source === wanted && song === state.song && state.status !== 'failed';
    if (source !== wanted) source?.stop();
    source = wanted;
    if (isLoaded) return void source.play();
    update({ song, status: 'loading', time: 0, duration: 0 });
    source.load(song);
  }

  function pause() {
    source?.pause();
    update({ status: 'paused' });
  }

  function stop() {
    source?.stop();
    source = null;
    update({ status: 'stopped', time: 0, duration: 0 });
  }

  const toggle = () => (['playing', 'loading'].includes(state.status) ? pause() : play());

  function step(direction) {
    if (!playable.length) return;
    const at = playable.indexOf(state.song);
    play(playable[(at + direction + playable.length) % playable.length]);
  }

  function seek(seconds) {
    if (!source || !state.duration) return;
    const target = clamp(seconds, 0, state.duration);
    update({ time: target });
    source.seek(target);
  }

  if ('mediaSession' in navigator) {
    navigator.mediaSession.setActionHandler('play', () => play());
    navigator.mediaSession.setActionHandler('pause', pause);
    navigator.mediaSession.setActionHandler('previoustrack', () => step(-1));
    navigator.mediaSession.setActionHandler('nexttrack', () => step(1));
  }

  return {
    state,
    playable,
    play,
    pause,
    stop,
    toggle,
    seek,
    next: () => step(1),
    previous: () => step(-1),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
