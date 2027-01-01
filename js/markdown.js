// Turns the everyday parts of Markdown into page elements. HTML in the source is shown as text.

import { el, link, safeUrl } from './dom.js';

const INLINE = /!\[([^\]]*)\]\(([^)\s]+)\)|\[([^\]]+)\]\(([^)\s]+)\)|`([^`]+)`|\*\*(.+?)\*\*|\*([^*\s](?:[^*]*[^*\s])?)\*/g;

/** One line of Markdown, for short texts such as photo credits. */
export function renderInline(text) {
  const parts = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    const [whole, alt, src, label, address, code, bold, italic] = match;
    parts.push(text.slice(last, match.index));
    if (src) parts.push(safeUrl(src) ? el('img', { src, alt, loading: 'lazy' }) : alt);
    else if (address) parts.push(link(address, renderInline(label)));
    else if (code) parts.push(el('code', null, code));
    else if (bold) parts.push(el('strong', null, renderInline(bold)));
    else parts.push(el('em', null, renderInline(italic)));
    last = match.index + whole.length;
  }
  parts.push(text.slice(last));
  return parts;
}

const HEADING = /^(#{1,3})\s+(.+)$/;
const RULE = /^(?:-{3,}|\*{3,})\s*$/;
const QUOTE = /^>\s?/;
const BULLET = /^[-*]\s+/;
const NUMBER = /^\d+[.)]\s+/;
const FENCE = /^```/;
const startsBlock = (line) => [HEADING, RULE, QUOTE, BULLET, NUMBER, FENCE].some((pattern) => pattern.test(line));

export function renderMarkdown(source) {
  const page = document.createDocumentFragment();
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  let at = 0;

  /** Takes lines for as long as they match, with the marker removed. */
  const takeWhile = (pattern) => {
    const taken = [];
    while (at < lines.length && pattern.test(lines[at])) taken.push(lines[at++].replace(pattern, ''));
    return taken;
  };

  while (at < lines.length) {
    const line = lines[at];

    if (!line.trim()) {
      at += 1;
    } else if (FENCE.test(line)) {
      const end = lines.findIndex((other, i) => i > at && FENCE.test(other));
      const stop = end === -1 ? lines.length : end;
      page.append(el('pre', null, el('code', null, lines.slice(at + 1, stop).join('\n'))));
      at = stop + 1;
    } else if (HEADING.test(line)) {
      // The window title is already a level 2 heading, so the page starts at level 3.
      const [, marks, text] = line.match(HEADING);
      page.append(el(`h${marks.length + 2}`, null, renderInline(text)));
      at += 1;
    } else if (RULE.test(line)) {
      page.append(el('hr'));
      at += 1;
    } else if (QUOTE.test(line)) {
      page.append(el('blockquote', null, el('p', null, renderInline(takeWhile(QUOTE).join(' ')))));
    } else if (BULLET.test(line)) {
      page.append(el('ul', null, takeWhile(BULLET).map((item) => el('li', null, renderInline(item)))));
    } else if (NUMBER.test(line)) {
      page.append(el('ol', null, takeWhile(NUMBER).map((item) => el('li', null, renderInline(item)))));
    } else {
      const paragraph = [lines[at++]];
      while (at < lines.length && lines[at].trim() && !startsBlock(lines[at])) paragraph.push(lines[at++]);
      page.append(el('p', null, renderInline(paragraph.join(' '))));
    }
  }
  return page;
}
