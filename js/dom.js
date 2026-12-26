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
