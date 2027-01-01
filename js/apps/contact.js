import { el, link } from '../dom.js';
import { symbol } from '../icons.js';

function copyButton(text, label) {
  // Browsers only allow copying on secure pages (https, or localhost while you're building).
  if (!navigator.clipboard) return null;

  const message = el('span', { role: 'status' });
  const button = el(
    'button.button',
    {
      type: 'button',
      'aria-label': `Copy ${label}`,
      async onclick() {
        try {
          await navigator.clipboard.writeText(text);
          message.textContent = 'Copied';
        } catch {
          message.textContent = "Couldn't copy";
        }
        setTimeout(() => (message.textContent = ''), 2000);
      },
    },
    symbol('copy'),
    'Copy',
  );
  return el('span.contact-copy', null, message, button);
}

export const contactApp = {
  id: 'contact',
  title: 'Contact',
  summary: 'how to reach me',
  size: { w: 520, h: 340 },
  hasContent: ({ site }) => site.contact.length > 0,

  render({ body, content }) {
    body.append(
      el(
        'ul.contacts',
        null,
        content.site.contact.map(({ label, text, link: address, copy }) =>
          el(
            'li',
            null,
            el('span.contact-label', null, label),
            link(address, text ?? address),
            copy && copyButton(text ?? address, label.toLowerCase()),
          ),
        ),
      ),
    );
  },
};
