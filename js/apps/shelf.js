import { el, fill, link, scrollToChild } from '../dom.js';
import { drawCover, picture, random } from '../art.js';
import { siteName } from './shared.js';

const capitalise = (word) => word.charAt(0).toUpperCase() + word.slice(1);

/** A cover standing on the shelf. Drawn ones carry the title, since there's no artwork to show it. */
function cover(item, place) {
  return picture(item.cover, '', () =>
    el('span.drawn-cover', null, drawCover(item.title, place), el('span.drawn-title', { 'aria-hidden': 'true' }, item.title)),
  );
}

export const shelfApp = {
  id: 'shelf',
  title: 'Shelf',
  summary: 'books, movies and other favourites',
  size: { w: 920, h: 620 },
  hasContent: ({ shelf }) => shelf.length > 0,

  render({ body, content, setItem }) {
    const buttons = new Map();
    const everything = content.shelf.flatMap((row) => row.items);
    const hint = everything.some((item) => item.note) ? 'Pick something to see why I love it.' : 'Pick something to see more about it.';
    const card = el('div.shelf-card', { role: 'status' }, el('p.shelf-hint', null, hint));

    function pick(item) {
      buttons.forEach((button, id) => button.setAttribute('aria-pressed', id === item.id));
      fill(
        card,
        el('h4', null, item.title),
        (item.by || item.year) && el('p.shelf-by', null, [item.by, item.year].filter(Boolean).join(', ')),
        item.note && el('p', null, item.note),
        item.link && el('p', null, link(item.link, `See it on ${siteName(item.link)}`)),
      );
      setItem(item.id);
    }

    const rows = content.shelf.map(({ kind, id: rowId, items }) =>
      el(
        'section.shelf-row',
        { 'aria-labelledby': `shelf-${rowId}` },
        el('h3', { id: `shelf-${rowId}` }, capitalise(kind)),
        el(
          'ul.shelf-items',
          null,
          items.map((item) => {
            // Slightly different heights, like a real shelf.
            const height = `${Math.round(88 + random(item.id)() * 12)}%`;
            const button = el(
              'button.shelf-item',
              { type: 'button', 'aria-pressed': 'false', 'aria-label': item.title, style: { '--height': height }, onclick: () => pick(item) },
              cover(item, everything.indexOf(item)),
            );
            buttons.set(item.id, button);
            return el('li', null, button);
          }),
        ),
      ),
    );

    body.append(el('div.shelf', null, rows, card));

    return {
      show(id) {
        const item = everything.find((candidate) => candidate.id === id);
        if (!item) return;
        pick(item);
        scrollToChild(body, buttons.get(id).closest('.shelf-row'));
      },
    };
  },
};
