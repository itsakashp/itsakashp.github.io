import { el } from '../dom.js';
import { renderMarkdown } from '../markdown.js';

export const aboutApp = {
  id: 'about',
  title: 'About',
  summary: 'the longer story',
  size: { w: 680, h: 600 },
  hasContent: ({ about }) => about.length > 0,

  render({ body, content }) {
    body.append(el('article.prose', null, renderMarkdown(content.about)));
  },
};
