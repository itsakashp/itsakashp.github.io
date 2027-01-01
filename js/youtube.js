// Plays songs from their YouTube links, in a small player that floats above the windows.
//
// YouTube's rules ask for the video to stay visible and uncovered while it plays, so it sits on top
// of everything, and closing it stops the song. Nothing is loaded from YouTube until someone presses play.

import { clamp, el, onPhone } from './dom.js';
import { appIcon, symbol } from './icons.js';

const PLAYING = 1;
const PAUSED = 2;
const ENDED = 0;

/** The video's id from any kind of YouTube address, or null for links to other places. */
export function youtubeId(address) {
  let url;
  try {
    url = new URL(address);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, '');
  let id = null;
  if (host === 'youtu.be') id = url.pathname.slice(1);
  if (host === 'youtube.com') id = url.searchParams.get('v') ?? /^\/(?:embed|shorts|live)\/([^/]+)/.exec(url.pathname)?.[1];
  return /^[\w-]{11}$/.test(id ?? '') ? id : null;
}

let script = null;

/** Loads YouTube's own player script, once. */
function loadYouTube() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  script ??= new Promise((resolve, reject) => {
    const giveUp = () => {
      script = null; // So pressing play again can try once more.
      reject(new Error("YouTube couldn't be reached"));
    };
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);
    document.head.append(el('script', { src: 'https://www.youtube.com/iframe_api', onerror: giveUp }));
    setTimeout(giveUp, 10_000);
  });
  return script;
}

/** report() is told about every change, and onClose() runs when someone closes the player. */
export function createVideoSource(report, onClose) {
  let card = null;
  let title = null;
  let slot = null; // YouTube swaps this element for the video.
  let video = null; // YouTube's player. It can't take orders until "ready".
  let ready = false;
  let wanted = null; // The id that should be showing.
  let loaded = null; // The id that is.
  let shouldPlay = true;
  let ticker = null;
  let patience = null;

  function openCard() {
    title = el('h2.window-title');
    slot = el('div');
    card = el(
      'section.video-player',
      { 'aria-label': 'Video player' },
      el(
        'header.window-bar',
        { onpointerdown: startDragging },
        el('span.window-icon', null, appIcon('music')),
        title,
        el('button.bar-button.is-stop', { type: 'button', 'aria-label': 'Stop and close', title: 'Stop and close', onclick: onClose }, symbol('close')),
      ),
      el('div.video-frame', null, slot),
    );
    document.getElementById('windows').after(card);
  }

  function startDragging(event) {
    if (event.button !== 0 || onPhone() || event.target.closest('button')) return;
    const bar = event.currentTarget;
    const box = card.getBoundingClientRect();
    const grip = { x: event.clientX - box.left, y: event.clientY - box.top };
    const move = ({ clientX, clientY }) => {
      const left = clamp(clientX - grip.x, 0, window.innerWidth - box.width);
      const top = clamp(clientY - grip.y, 0, window.innerHeight - box.height);
      Object.assign(card.style, { left: `${left}px`, top: `${top}px`, right: 'auto', bottom: 'auto' });
    };
    bar.setPointerCapture(event.pointerId);
    bar.addEventListener('pointermove', move);
    bar.addEventListener('lostpointercapture', () => bar.removeEventListener('pointermove', move), { once: true });
  }

  // Back to its corner, so it can't end up outside a smaller window.
  window.addEventListener('resize', () => card?.removeAttribute('style'));

  function follow(playerState) {
    clearInterval(ticker);
    if (playerState === PLAYING) {
      clearTimeout(patience);
      const tell = () => report({ status: 'playing', time: video.getCurrentTime(), duration: video.getDuration() });
      tell();
      ticker = setInterval(tell, 250);
    }
    if (playerState === PAUSED) report({ status: 'paused' });
    if (playerState === ENDED) report({ status: 'ended' });
  }

  function show(id) {
    loaded = id;
    video.loadVideoById(id);
  }

  return {
    async load(song) {
      wanted = youtubeId(song.link);
      shouldPlay = true;
      if (!card) openCard();
      title.textContent = `${song.title}, ${song.artist}`;

      // Some phones only start a video when it's tapped. Show the play button again if nothing happens.
      clearTimeout(patience);
      patience = setTimeout(() => report({ status: 'paused' }), 6000);

      if (video) {
        if (ready) show(wanted);
        return;
      }
      const thisCard = card;
      try {
        await loadYouTube();
      } catch (error) {
        console.warn(error.message);
        clearTimeout(patience);
        if (card === thisCard) report({ status: 'failed' });
        return;
      }
      if (card !== thisCard || video) return; // It was closed meanwhile, or another song got here first.

      loaded = wanted;
      video = new window.YT.Player(slot, {
        host: 'https://www.youtube-nocookie.com', // YouTube's privacy-friendlier address
        width: '100%',
        height: '100%',
        videoId: wanted,
        playerVars: { autoplay: 1, playsinline: 1, rel: 0, origin: location.origin },
        events: {
          onReady() {
            ready = true;
            if (loaded !== wanted) show(wanted);
            else if (shouldPlay) video.playVideo();
            else video.pauseVideo();
          },
          onStateChange: ({ data }) => follow(data),
          onError() {
            clearTimeout(patience);
            console.warn(`YouTube couldn't play "${song.link}". Check the link in content/music.js.`);
            report({ status: 'failed' });
          },
        },
      });
    },

    play() {
      shouldPlay = true;
      if (ready) video.playVideo();
    },
    pause() {
      shouldPlay = false;
      if (ready) video.pauseVideo();
    },
    seek(seconds) {
      if (ready) video.seekTo(seconds, true);
    },
    stop() {
      clearInterval(ticker);
      clearTimeout(patience);
      video?.destroy();
      card?.remove();
      card = video = wanted = loaded = null;
      ready = false;
    },
  };
}
