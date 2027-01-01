// The window manager: open, focus, move, resize, minimise, maximise and close.
// On phones the same windows fill the screen, and css/desktop.css hides all but the front one.

import { el, clamp, onPhone } from './dom.js';
import { appIcon, symbol } from './icons.js';

const BAR = 38; // Title bar height, also set in css/desktop.css.
const KEEP = 110; // How much of a window always stays on screen.
const STEP = 24; // How far the arrow keys move or resize a window.
const SMALLEST = { w: 320, h: 220 };
const EDGES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/**
 * apps:         every app, as { id, title, size, stage?, render(tools) }
 * tools:        passed to each app's render(), along with its window body
 * onChange:     called with the front window ({ id, item } or null) after anything changes
 * requestClose: called when someone presses a window's close or back button
 */
export function createWindows({ layer, apps, tools, onChange, requestClose }) {
  const running = new Map();
  let front = null;
  let depth = 0;
  let cascade = 0;

  /** The space windows can use: everything above the dock. */
  function screen() {
    const dock = document.getElementById('dock').getBoundingClientRect();
    return { w: window.innerWidth, h: (dock.height ? dock.top : window.innerHeight) - 8 };
  }

  function startingRect(app) {
    const area = screen();
    const stage = app.stage && document.querySelector(app.stage)?.getBoundingClientRect();
    if (stage?.width) {
      const w = Math.min(stage.width, app.size.w);
      const h = Math.min(stage.height, app.size.h);
      return { x: stage.left + (stage.width - w) / 2, y: stage.top + (stage.height - h) / 2, w, h };
    }

    const w = Math.min(app.size.w, area.w - 48);
    const h = Math.min(app.size.h, area.h - 40);
    const shift = (cascade++ % 5) * 28;
    return { x: (area.w - w) / 2 - 56 + shift, y: Math.max(16, (area.h - h) / 2 - 56) + shift, w, h };
  }

  /** Puts a window somewhere it can always be grabbed again. */
  function place(win, { x, y, w, h }) {
    const area = screen();
    win.rect = {
      w: Math.round(w),
      h: Math.round(h),
      x: Math.round(clamp(x, KEEP - w, area.w - KEEP)),
      y: Math.round(clamp(y, 0, Math.max(0, area.h - BAR))),
    };
    for (const [side, key] of [['left', 'x'], ['top', 'y'], ['width', 'w'], ['height', 'h']]) {
      win.node.style[side] = `${win.rect[key]}px`;
    }
  }

  /** Shrinks and moves a window so all of it is on screen. */
  function fit(win) {
    const area = screen();
    const w = clamp(win.rect.w, Math.min(SMALLEST.w, area.w), area.w);
    const h = clamp(win.rect.h, Math.min(SMALLEST.h, area.h), area.h);
    place(win, { w, h, x: clamp(win.rect.x, 0, area.w - w), y: clamp(win.rect.y, 0, area.h - h) });
  }

  function resized(start, edge, dx, dy) {
    const area = screen();
    let left = start.x;
    let top = start.y;
    let right = start.x + start.w;
    let bottom = start.y + start.h;
    if (edge.includes('w')) left = clamp(left + dx, Math.min(0, start.x), right - SMALLEST.w);
    if (edge.includes('e')) right = clamp(right + dx, left + SMALLEST.w, Math.max(area.w, right));
    if (edge.includes('n')) top = clamp(top + dy, 0, bottom - SMALLEST.h);
    if (edge.includes('s')) bottom = clamp(bottom + dy, top + SMALLEST.h, Math.max(area.h, bottom));
    return { x: left, y: top, w: right - left, h: bottom - top };
  }

  /** Follows the pointer until it's released, passing on how far it has moved. */
  function track(event, win, onMove) {
    const handle = event.currentTarget;
    const { clientX, clientY, pointerId } = event;
    const move = (e) => onMove(e.clientX - clientX, e.clientY - clientY, e);
    const stop = () => {
      win.node.classList.remove('is-moving');
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', stop);
      handle.removeEventListener('pointercancel', stop);
    };
    handle.setPointerCapture(pointerId);
    win.node.classList.add('is-moving');
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', stop);
    handle.addEventListener('pointercancel', stop);
  }

  function startMoving(event, win) {
    if (event.button !== 0 || onPhone() || event.target.closest('button')) return;
    let start = { ...win.rect };
    track(event, win, (dx, dy, e) => {
      if (win.maximised) {
        if (Math.hypot(dx, dy) < 8) return;
        // Dragging a maximised window lets go of it under the pointer.
        const across = event.clientX / window.innerWidth;
        setMaximised(win, false);
        start = { ...win.rect, x: event.clientX - win.rect.w * across, y: 0 };
      }
      place(win, { ...start, x: start.x + dx, y: start.y + dy });
      e.preventDefault();
    });
  }

  function startResizing(event, win, edge) {
    if (event.button !== 0 || onPhone() || win.maximised) return;
    const start = { ...win.rect };
    track(event, win, (dx, dy) => place(win, resized(start, edge, dx, dy)));
    event.preventDefault();
  }

  function moveWithKeys(event, win) {
    const arrow = ARROWS[event.key];
    if (!arrow || event.target !== event.currentTarget || win.maximised || onPhone()) return;
    event.preventDefault();
    const [dx, dy] = arrow.map((direction) => direction * STEP);
    place(win, event.shiftKey ? resized(win.rect, 'se', dx, dy) : { ...win.rect, x: win.rect.x + dx, y: win.rect.y + dy });
  }

  function setMaximised(win, maximised) {
    win.maximised = maximised;
    win.node.toggleAttribute('data-maximised', maximised);
    win.maximiseButton.replaceChildren(symbol(maximised ? 'restore' : 'maximise'));
    win.maximiseButton.setAttribute('aria-label', maximised ? 'Restore' : 'Maximise');
    win.maximiseButton.title = maximised ? 'Restore' : 'Maximise';
  }

  function create(app) {
    const win = { app, item: null, maximised: false };
    const barButton = (name, label, onclick) =>
      el(`button.bar-button.is-${name}`, { type: 'button', 'aria-label': label, title: label, onclick }, symbol(name));

    win.maximiseButton = barButton('maximise', 'Maximise', () => setMaximised(win, !win.maximised));
    // The body can take focus, so the arrow and Page keys scroll it.
    win.body = el('div.window-body', { tabindex: '0', role: 'group', 'aria-label': `${app.title} content` });
    win.bar = el(
      'header.window-bar',
      {
        tabindex: '0',
        role: 'group',
        'aria-label': `Move ${app.title}. Arrow keys move the window, Shift and arrow keys resize it.`,
        onpointerdown: (event) => startMoving(event, win),
        onkeydown: (event) => moveWithKeys(event, win),
        ondblclick: (event) => {
          if (!onPhone() && !event.target.closest('button')) setMaximised(win, !win.maximised);
        },
      },
      barButton('back', 'Back', () => requestClose(app.id)),
      el('span.window-icon', null, appIcon(app.id)),
      el('h2.window-title', { id: `title-${app.id}` }, app.title),
      barButton('minimise', 'Minimise', () => minimise(app.id)),
      win.maximiseButton,
      barButton('close', 'Close', () => requestClose(app.id)),
    );

    win.node = el(
      'section.window',
      {
        'aria-labelledby': `title-${app.id}`,
        'data-app': app.id,
        onpointerdown: () => raise(win),
        onfocusin: () => raise(win),
        onkeydown(event) {
          // Escape is easy to press by accident while typing, so it leaves the terminal open.
          if (event.key === 'Escape' && app.id !== 'terminal') requestClose(app.id);
        },
      },
      win.bar,
      win.body,
      EDGES.map((edge) => el(`div.window-edge.edge-${edge}`, { onpointerdown: (event) => startResizing(event, win, edge) })),
    );

    layer.append(win.node);
    place(win, startingRect(app));
    win.view =
      app.render({
        ...tools,
        body: win.body,
        // Lets an app say what it's showing, so the address bar can link to it.
        setItem(item) {
          win.item = item;
          if (front === win) announce();
        },
      }) ?? {};
    return win;
  }

  const announce = () => onChange(front && { id: front.app.id, item: front.item });

  /** Brings a window to the front without moving keyboard focus. */
  function raise(win) {
    if (front === win || win.node.hidden) return;
    front?.node.removeAttribute('data-front');
    front = win;
    win.node.setAttribute('data-front', '');
    win.node.style.zIndex = ++depth;
    announce();
  }

  function moveFocusTo(win) {
    if (win.view.focus?.() !== true) win.body.focus({ preventScroll: true });
  }

  function open(id, item = null, { quiet = false } = {}) {
    const app = apps.find((candidate) => candidate.id === id);
    if (!app) return false;

    let win = running.get(id);
    const isNew = !win;
    if (isNew) {
      win = create(app);
      running.set(id, win);
    }
    win.node.hidden = false;
    win.node.classList.toggle('is-instant', quiet);
    raise(win);
    if (isNew || item != null) win.view.show?.(item);
    if (!quiet) moveFocusTo(win);
    announce();
    return true;
  }

  /** After a window goes away, the next one down takes over. */
  function handOver(from) {
    from.node.removeAttribute('data-front');
    if (front === from) front = null;
    const next = [...running.values()]
      .filter((win) => win !== from && !win.node.hidden)
      .sort((a, b) => b.node.style.zIndex - a.node.style.zIndex)[0];
    if (next) raise(next);
    else announce();
    return next;
  }

  function minimise(id) {
    const win = running.get(id);
    if (!win || win.node.hidden) return;
    const hadFocus = win.node.contains(document.activeElement);
    win.node.hidden = true;
    handOver(win);
    if (hadFocus) focusLauncherFor(id);
  }

  function close(id) {
    const win = running.get(id);
    if (!win) return;
    const hadFocus = win.node.contains(document.activeElement);
    running.delete(id);
    win.view.close?.();
    const next = handOver(win);
    win.node.remove();
    if (!hadFocus) return;
    if (next) moveFocusTo(next);
    else focusLauncherFor(id);
  }

  /** Sends focus back to the button that opens this app: in the dock, or on the phone home screen. */
  function focusLauncherFor(id) {
    [...document.querySelectorAll(`[data-opens="${id}"]`)].find((button) => button.checkVisibility())?.focus();
  }

  window.addEventListener('resize', () => {
    if (!onPhone()) running.forEach(fit);
    announce();
  });

  return {
    open,
    close,
    minimise,
    /** What a dock button does: open, bring forward, or tuck away. */
    toggle(id) {
      const win = running.get(id);
      if (win && win === front && !win.node.hidden) minimise(id);
      else open(id);
    },
    closeAllExcept(id) {
      [...running.keys()].filter((key) => key !== id).forEach(close);
    },
    isRunning: (id) => running.has(id),
    isFront: (id) => front?.app.id === id,
  };
}
