/**
 * One book: its size on the shelf, its 3D object (spine and cover), and the
 * dialog it opens into with the rating, finish date and my full review.
 */

import { esc } from './dom.js';

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DEFAULT_PAGES = 300;   // for books Goodreads has no page count for
const DIALOG_SCALE = 1.4;    // how much bigger a book is in its dialog than on the shelf

const shortTitle = title => title.split(':')[0];
const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0);

export const spineWidth = book => Math.round(Math.min(40, Math.max(15, 10 + (book.pages || DEFAULT_PAGES) / 22)));
// Heights vary a little per book (the same on every visit) so the shelf looks hand-stacked
export const spineHeight = book => 140 + (hash(book.id) % 5) * 9 + Math.min(20, (book.pages || DEFAULT_PAGES) / 40);
export const coverWidth = book => Math.round(spineHeight(book) * 0.66);

const formatDate = iso => {
    const [y, m, d] = iso.split('-');
    return `${MONTHS[m - 1]} ${+d}, ${y}`;
};

// Goodreads allows half stars (3.5); draw the half as a star filled to 50%
const stars = rating => {
    const full = Math.floor(rating), half = rating % 1 ? 1 : 0;
    return `<span class="book-stars" role="img" aria-label="${rating} out of 5">${'★'.repeat(full)}${half ? '<span class="book-stars-half">★</span>' : ''}`
        + `<span class="book-stars-empty">${'★'.repeat(5 - full - half)}</span></span>`;
};

// The cover waits in data-src so the shelf doesn't load every cover up front
export const bookObject = book => `<span class="book-object"><span class="spine-face">${esc(shortTitle(book.title))}</span>`
    + `<img class="book-cover" data-src="${book.cover}" alt="" /></span>`;

export function loadCover(root) {
    const img = root.querySelector('.book-cover[data-src]');
    if (!img) return;
    if (img.dataset.src) img.src = img.dataset.src;
    img.removeAttribute('data-src');
}

// `opener` is the spine the book flies out of; it gets focus back on close
export function openBook(book, opener) {
    const dialog = document.createElement('dialog');
    dialog.className = 'book-dialog';
    dialog.setAttribute('aria-label', book.title);
    dialog.innerHTML = `
        <div class="book-dialog-panel">
            <button type="button" class="book-dialog-close" aria-label="Close" autofocus>&times;</button>
            <div class="book-dialog-stage" style="width: ${spineWidth(book) * DIALOG_SCALE}px; height: ${spineHeight(book) * DIALOG_SCALE}px;
                --cover-w: ${coverWidth(book) * DIALOG_SCALE}px; --spine: ${book.color}; --ink: ${book.ink}">${bookObject(book)}</div>
            <div class="book-dialog-text">
                <h3 class="book-dialog-title">${esc(book.title)}</h3>
                <div>${esc(book.author)}</div>
                <div class="book-dialog-meta">${book.rating ? stars(book.rating) : 'not rated yet'}</div>
                <div class="book-dialog-meta">finished ${formatDate(book.read)}</div>
                ${book.review ? `<blockquote class="book-dialog-review">${book.review.split('\n\n').map(p => `<p>${esc(p)}</p>`).join('')}</blockquote>` : ''}
                <a class="book-dialog-link" href="${book.url}" target="_blank" rel="noopener noreferrer">Goodreads ↗</a>
            </div>
        </div>`;
    loadCover(dialog);

    dialog.querySelector('.book-dialog-close').addEventListener('click', () => dialog.close());
    // Selecting review text and letting go outside also ends in a click on the
    // backdrop, so the press has to have started there too
    let pressedBackdrop = false;
    dialog.addEventListener('pointerdown', e => { pressedBackdrop = e.target === dialog; });
    dialog.addEventListener('click', e => {
        if (e.target === dialog && pressedBackdrop) dialog.close();
    });
    dialog.addEventListener('close', () => {
        dialog.remove();
        document.body.style.overflow = '';
        opener.focus({ preventScroll: true });
    });

    const from = opener.getBoundingClientRect();
    document.body.appendChild(dialog);
    document.body.style.overflow = 'hidden';
    dialog.showModal();

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const stage = dialog.querySelector('.book-dialog-stage');
    const to = stage.getBoundingClientRect();
    stage.animate([
        { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${1 / DIALOG_SCALE})` },
        { transform: 'none' },
    ], { duration: 300, easing: 'cubic-bezier(.2, .75, .25, 1)' });
}
