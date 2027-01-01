// Pieces that more than one app uses.

import { el } from '../dom.js';
import { drawPortrait, picture, random } from '../art.js';

/** A framed photo of a hero, hung at a slight angle that never changes for the same person. */
export function polaroid(hero, onclick) {
  const next = random(`tilt ${hero.id}`);
  const style = {
    '--tilt': `${(next() * 7 - 3.5).toFixed(1)}deg`,
    '--nudge': `${Math.round(next() * 14 - 7)}px`,
  };
  return el(
    'button.polaroid',
    { type: 'button', onclick, style },
    el('span.polaroid-photo', null, picture(hero.photo, '', () => drawPortrait(hero.name))),
    el('span.polaroid-name', null, hero.name),
  );
}

const SITES = {
  'techlegends.onrender.com': 'Tech Legends',
  'open.spotify.com': 'Spotify',
  'music.apple.com': 'Apple Music',
  'soundcloud.com': 'SoundCloud',
  'youtube.com': 'YouTube',
  'youtu.be': 'YouTube',
  'music.youtube.com': 'YouTube Music',
  'bandcamp.com': 'Bandcamp',
  'wikipedia.org': 'Wikipedia',
  'letterboxd.com': 'Letterboxd',
  'goodreads.com': 'Goodreads',
  'store.steampowered.com': 'Steam',
  'github.com': 'GitHub',
};

/** "https://open.spotify.com/track/1" becomes "Spotify". Unknown sites keep their address. */
export function siteName(address) {
  try {
    const host = new URL(address).hostname.replace(/^www\./, '');
    const known = Object.keys(SITES).find((site) => host === site || host.endsWith(`.${site}`));
    return SITES[known] ?? host;
  } catch {
    return 'another site';
  }
}

export function formatTime(seconds) {
  const whole = Math.floor(seconds || 0);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}
