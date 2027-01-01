import { el, link, scrollToChild } from '../dom.js';
import { picture } from '../art.js';

/** The screenshot, which opens the project's first link. If the file is missing, nothing is shown. */
function screenshot({ name, image, links }) {
  if (!image) return null;
  const shot = picture(image, `Screenshot of ${name}`, () => el('span'));
  return el('p.project-shot', null, links?.length ? link(links[0].url, shot) : shot);
}

export const projectsApp = {
  id: 'projects',
  title: 'Projects',
  summary: "things I've made",
  size: { w: 780, h: 660 },
  hasContent: ({ projects }) => projects.length > 0,

  render({ body, content }) {
    const cards = new Map(
      content.projects.map((project) => [
        project.id,
        el(
          'article.project',
          null,
          el('header.project-head', null, el('h3', null, project.name), project.year && el('span.project-year', null, project.year)),
          project.role && el('p.project-role', null, project.role),
          el('p', null, project.summary),
          project.stack?.length > 0 && el('ul.tags', { 'aria-label': 'Made with' }, project.stack.map((tool) => el('li', null, tool))),
          project.links?.length > 0 && el('p.project-links', null, project.links.map(({ label, url }) => link(url, label))),
          screenshot(project),
        ),
      ]),
    );
    body.append(el('div.projects', null, [...cards.values()]));

    return {
      show(id) {
        cards.forEach((card, key) => card.toggleAttribute('data-picked', key === id));
        if (cards.has(id)) scrollToChild(body, cards.get(id));
      },
    };
  },
};
