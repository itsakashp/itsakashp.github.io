import { el, scrollToChild } from '../dom.js';
import { drawPhoto, picture } from '../art.js';

export const lifeApp = {
  id: 'life',
  title: 'Life',
  summary: 'my story, hobbies and photos',
  size: { w: 720, h: 600 },
  hasContent: ({ life }) => [life.now.items, life.story, life.hobbies, life.photos].some((list) => list?.length),

  render({ body, content }) {
    const { now, story, hobbies, photos } = content.life;
    const sections = new Map();
    const section = (id, title, entries, ...children) => {
      if (!entries?.length) return null;
      const node = el(`section.life-${id}`, { 'aria-labelledby': `life-${id}` }, el('h3', { id: `life-${id}` }, title), ...children);
      sections.set(id, node);
      return node;
    };

    body.append(
      el(
        'div.life',
        null,
        section(
          'now',
          'Now',
          now.items,
          el('ul', null, now.items?.map((item) => el('li', null, item))),
          now.updated && el('p.life-updated', null, `Updated ${now.updated}`),
        ),
        section(
          'story',
          'Story',
          story,
          el('ol.timeline', null, story?.map(({ when, text }) => el('li', null, el('span.timeline-when', null, when), el('p', null, text)))),
        ),
        section(
          'hobbies',
          'Hobbies',
          hobbies,
          el('ul.hobbies', null, hobbies?.map(({ name, note }) => el('li', null, el('strong', null, name), note && el('p', null, note)))),
        ),
        section(
          'photos',
          'Photos',
          photos,
          el(
            'ul.photos',
            null,
            photos?.map(({ src, caption }) =>
              el('li', null, el('figure', null, picture(src, '', () => drawPhoto(caption)), caption && el('figcaption', null, caption))),
            ),
          ),
        ),
      ),
    );

    return {
      show(id) {
        if (sections.has(id)) scrollToChild(body, sections.get(id));
      },
    };
  },
};
