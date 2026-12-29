/**
 * Small DOM helpers shared by the renderers.
 */

import { icon } from './icons.js';

export const $ = (selector, root = document) => root.querySelector(selector);

export const isExternal = href => /^https?:\/\//.test(href);

// Makes text safe inside markup and double-quoted attributes
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Attributes for a link, opening external URLs in a new tab
export const linkAttrs = href =>
    `href="${href}"${isExternal(href) ? ' target="_blank" rel="noopener noreferrer"' : ''}`;

export const contactLink = link => {
    const href = link.email ? `mailto:${link.email}` : link.href;
    return `<a ${linkAttrs(href)} class="contact-link" title="${link.email || link.label}">${icon(link.icon)}</a>`;
};

// build-pages.mjs imports these modules in Node, where there is no screen: there
// no query matches
const media = query => globalThis.matchMedia?.(query) ?? { matches: false, addEventListener() {} };

// Matches the CSS breakpoint where the photo pile turns into the deck
export const narrow = media('(max-width: 900px)');

export const reducedMotion = media('(prefers-reduced-motion: reduce)');

// Opens a modal <dialog> that is removed on close. `opener` gets focus back; it's
// passed in because Safari doesn't focus a clicked button, so document.activeElement
// can't be relied on.
export function showDialog(dialog, opener) {
    dialog.addEventListener('close', () => {
        dialog.remove();
        document.body.style.overflow = '';
        opener.focus({ preventScroll: true });
    });
    document.body.appendChild(dialog);
    document.body.style.overflow = 'hidden';
    dialog.showModal();
}

// How far a pointer has to travel sideways to count as a swipe
export const SWIPE_PX = 40;
