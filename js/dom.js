// Small helpers used everywhere else.

/**
 * Makes an element: el('button.primary', { onclick: play }, 'Play').
 * Strings always become plain text, so nothing in content/ or typed by a visitor can turn into HTML.
 */
export function el(spec, props, ...children) {
  const [tag, ...classes] = spec.split('.');
  const node = document.createElement(tag);
  if (classes.length) node.className = classes.join(' ');

  for (const [key, value] of Object.entries(props ?? {})) {
    const isAria = key.startsWith('aria-');
    if (value == null || (value === false && !isAria)) continue;

    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'style') Object.entries(value).forEach(([name, setting]) => node.style.setProperty(name, setting));
    else node.setAttribute(key, value === true && !isAria ? '' : value);
  }

  return fill(node, ...children);
}

/** Replaces what's inside an element. Empty values are skipped, where the browser would print "null". */
export function fill(node, ...children) {
  node.replaceChildren(...children.flat(Infinity).filter((child) => child != null && child !== false && child !== ''));
  return node;
}

/** Turns the site's own SVG markup into an element. Never pass text from content/ to this. */
export function svg(markup) {
  const holder = document.createElement('template');
  holder.innerHTML = markup.trim();
  return holder.content.firstElementChild;
}

export const clamp = (number, low, high) => Math.min(Math.max(number, low), high);

/** "Don't Stop!" becomes "dont-stop". Keeps letters from every script. */
export function slugify(text) {
  return String(text ?? '')
    .toLowerCase()
    .normalize('NFC')
    .replace(/['’]/g, '')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
}

/** Returns the address if it's an ordinary web, mail or phone link, otherwise null. */
export function safeUrl(address) {
  const value = String(address ?? '').trim();
  if (!value) return null;
  try {
    const { protocol } = new URL(value, document.baseURI);
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(protocol) ? value : null;
  } catch {
    return null;
  }
}

/** A link. Other websites open in a new tab. */
export function link(address, ...children) {
  const href = safeUrl(address);
  if (!href) return el('span', null, ...children);
  const elsewhere = /^https?:/i.test(href);
  return el('a', { href, target: elsewhere && '_blank', rel: elsewhere && 'noopener' }, ...children);
}

/** Scrolls a window's body to something inside it, without moving the page itself. */
export function scrollToChild(body, child, gap = 16) {
  body.scrollTop += child.getBoundingClientRect().top - body.getBoundingClientRect().top - gap;
}

const phone = matchMedia('(max-width: 767px)');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export const onPhone = () => phone.matches;
export const prefersCalm = () => calm.matches;
