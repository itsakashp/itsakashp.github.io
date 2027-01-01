// Draws the mountains. The shapes are always the same; css/themes.css decides the time of day.

import { svg } from './dom.js';
import { random } from './art.js';

const WIDTH = 1600;
const HEIGHT = 900;

/** Roughens a hand-placed outline by repeatedly nudging the middle of each segment. */
function roughen(points, roughness, seed, passes) {
  const next = random(seed);
  let line = points;
  for (let pass = 0; pass < passes; pass += 1) {
    const current = line;
    line = current.flatMap(([x, y], i) => {
      const after = current[i + 1];
      if (!after) return [[x, y]];
      const nudge = (next() - 0.5) * (after[0] - x) * roughness;
      return [[x, y], [(x + after[0]) / 2, (y + after[1]) / 2 + nudge]];
    });
  }
  return line;
}

const toPath = (points) => points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');
const ground = (points) => `M0 ${HEIGHT}L${toPath(points)}L${WIDTH} ${HEIGHT}z`;

/** The height of the ground at x, so trees stand on it. */
function heightAt(points, x) {
  const i = Math.max(1, points.findIndex((point) => point[0] >= x));
  const [x1, y1] = points[i - 1];
  const [x2, y2] = points[i];
  return y1 + ((y2 - y1) * (x - x1)) / (x2 - x1);
}

function pine(x, y, h) {
  const w = h * 0.42;
  const at = (across, up) => `${(x + w * across).toFixed(1)} ${(y - h * up).toFixed(1)}`;
  const right = [[0.2, 0.68], [0.09, 0.68], [0.34, 0.38], [0.16, 0.38], [0.5, 0.04], [0.05, 0.04], [0.05, -0.08]];
  const left = right.map(([across, up]) => [-across, up]).reverse();
  return `M${at(0, 1)}L${[...right, ...left].map(([across, up]) => at(across, up)).join('L')}z`;
}

function forest(points, { seed, gap, tall, thin = 0 }) {
  const next = random(seed);
  let path = '';
  for (let x = 4; x < WIDTH; x += gap * (0.5 + next())) {
    // "thin" leaves the middle of the view open, so the trees frame it.
    const edge = Math.abs(x / WIDTH - 0.5) * 2;
    if (next() < thin * (1 - edge)) continue;
    const h = tall * (0.45 + next() * 0.55) * (thin ? 0.5 + edge * 0.6 : 1);
    path += pine(x, heightAt(points, x) + 3, h);
  }
  return path;
}

/** Shades the face of a peak that's turned away from the sun, from its summit back to the valley on its left. */
function shadow([x, y], [valleyX, valleyY]) {
  const crest = [[0, 0], [-9, 46], [12, 92], [-6, 150], [18, 214], [4, 300], [22, 460]];
  const foot = [[-64, 460], [-40, 250], [-46, 170], [-18, 118], [-22, 62], [0, 0], [0, -400]];
  const path = [...crest.map(([dx, dy]) => [x + dx, y + dy]), ...foot.map(([dx, dy]) => [valleyX + dx, valleyY + dy])];
  return `M${x} 0L${toPath(path)}z`;
}

function snowcap([x, y], size) {
  const edge = [[1, 0.55], [0.6, 0.62], [0.42, 0.95], [0.2, 0.68], [0.02, 1.1], [-0.18, 0.72], [-0.38, 1], [-0.6, 0.6], [-1, 0.58]];
  return `M${x - size} 0H${x + size}L${toPath(edge.map(([across, down]) => [x + across * size, y + down * size]))}z`;
}

export function drawWallpaper(host) {
  const far = roughen([[0, 505], [200, 452], [410, 505], [570, 445], [790, 512], [960, 462], [1150, 505], [1330, 430], [1490, 482], [1600, 446]], 0.3, 'far', 5);
  const range = roughen(
    [[0, 530], [150, 452], [235, 500], [345, 392], [440, 488], [530, 420], [600, 330], [690, 226], [770, 338], [850, 436], [945, 492], [1050, 430], [1185, 330], [1290, 446], [1385, 400], [1480, 478], [1600, 424]],
    0.42, 'range', 5,
  );
  const hills = roughen([[0, 622], [190, 570], [390, 646], [610, 592], [830, 660], [1050, 604], [1260, 652], [1450, 588], [1600, 630]], 0.16, 'hills', 5);
  const slope = roughen([[0, 716], [250, 676], [520, 742], [770, 700], [1000, 752], [1240, 690], [1600, 734]], 0.1, 'slope', 5);
  const near = roughen([[0, 792], [210, 776], [470, 836], [800, 858], [1130, 832], [1390, 780], [1600, 790]], 0.06, 'near', 5);

  const sky = random('stars');
  const stars = Array.from({ length: 130 }, () => {
    const y = sky() ** 1.4 * 440;
    return `<circle cx="${(sky() * WIDTH).toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.4 + sky() ** 3 * 1.3).toFixed(2)}" opacity="${(0.35 + sky() * 0.65).toFixed(2)}"/>`;
  }).join('');

  host.append(svg(`
    <svg viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop class="sky-top" offset="0"/>
          <stop class="sky-mid" offset="0.38"/>
          <stop class="sky-low" offset="0.6"/>
        </linearGradient>
        <radialGradient id="glow">
          <stop class="glow" offset="0" stop-opacity="0.75"/>
          <stop class="glow" offset="0.3" stop-opacity="0.28"/>
          <stop class="glow" offset="1" stop-opacity="0"/>
        </radialGradient>
        <clipPath id="range"><path d="${ground(range)}"/></clipPath>
      </defs>
      <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#sky)"/>
      <g class="stars">${stars}</g>
      <g class="disc">
        <circle cx="948" r="330" fill="url(#glow)"/>
        <circle class="disc-face" cx="948" r="44"/>
      </g>
      <path class="ridge-1" d="${ground(far)}"/>
      <path class="ridge-2" d="${ground(range)}"/>
      <g clip-path="url(#range)">
        <path class="shade" d="${shadow([345, 392], [235, 500])}${shadow([690, 226], [440, 488])}${shadow([1185, 330], [945, 492])}${shadow([1385, 400], [1290, 446])}"/>
        <path class="snow" d="${snowcap([345, 392], 42)}${snowcap([690, 226], 84)}${snowcap([1185, 330], 58)}${snowcap([1385, 400], 34)}"/>
      </g>
      <path class="ridge-3" d="${ground(hills)}"/>
      <path class="ridge-4" d="${ground(slope)}${forest(slope, { seed: 'slope', gap: 15, tall: 30 })}"/>
      <path class="ridge-5" d="${ground(near)}${forest(near, { seed: 'near', gap: 22, tall: 112, thin: 0.9 })}"/>
    </svg>`));
}
