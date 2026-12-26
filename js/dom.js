/**
 * Small DOM helpers shared by the renderers.
 */

export const $ = (selector, root = document) => root.querySelector(selector);

export const isExternal = href => /^https?:\/\//.test(href);

// Makes text safe inside markup and double-quoted attributes
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Attributes for a link, opening external URLs in a new tab
export const linkAttrs = href =>
    `href="${href}"${isExternal(href) ? ' target="_blank" rel="noopener noreferrer"' : ''}`;

// How far a pointer has to travel sideways to count as a swipe
export const SWIPE_PX = 40;
