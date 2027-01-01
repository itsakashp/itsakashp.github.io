import { el, link } from '../dom.js';
import { drawPortrait, picture } from '../art.js';
import { renderInline } from '../markdown.js';
import { symbol } from '../icons.js';
import { polaroid, siteName } from './shared.js';

export const heroesApp = {
  id: 'heroes',
  title: 'Heroes',
  summary: 'people I look up to',
  size: { w: 780, h: 580 },
  hasContent: ({ heroes }) => heroes.length > 0,

  render({ body, content, setItem }) {
    const { heroes } = content;

    /** Swaps the whole view. The old buttons are gone, so focus moves to something in the new one. */
    function swap(view, focusOn) {
      const hadFocus = body.contains(document.activeElement);
      body.replaceChildren(view);
      body.scrollTop = 0;
      if (hadFocus) focusOn?.focus({ preventScroll: true });
    }

    function showAll(cameFrom) {
      const frames = heroes.map((hero) => polaroid(hero, () => showOne(hero)));
      swap(el('div.hero-wall', null, frames), frames[heroes.indexOf(cameFrom)] ?? frames[0]);
      setItem(null);
    }

    function showOne(hero) {
      const at = heroes.indexOf(hero);
      const neighbour = (step) => heroes[(at + step + heroes.length) % heroes.length];
      const back = el('button.button', { type: 'button', onclick: () => showAll(hero) }, symbol('back'), 'All heroes');
      const turn = (step, label, name) =>
        el('button.button.is-square', { type: 'button', 'aria-label': label, title: label, onclick: () => showOne(neighbour(step)) }, symbol(name));

      swap(
        el(
          'article.hero',
          null,
          el('div.hero-nav', null, back, heroes.length > 1 && [turn(-1, 'Previous hero', 'back'), turn(1, 'Next hero', 'forward')]),
          el(
            'figure.hero-photo',
            null,
            el('div.hero-frame', null, picture(hero.photo, `Photo of ${hero.name}`, () => drawPortrait(hero.name))),
            hero.credit && el('figcaption', null, renderInline(hero.credit)),
          ),
          el(
            'div.hero-words',
            null,
            el('h3', null, hero.name),
            hero.known && el('p.hero-known', null, hero.known),
            hero.why && el('p', null, hero.why),
            hero.quote && el('blockquote', null, el('p', null, hero.quote)),
            hero.link && el('p', null, link(hero.link, `Read more on ${siteName(hero.link)}`)),
          ),
        ),
        back,
      );
      setItem(hero.id);
    }

    return {
      show(id) {
        const hero = heroes.find((candidate) => candidate.id === id);
        if (hero) showOne(hero);
        else showAll();
      },
    };
  },
};
