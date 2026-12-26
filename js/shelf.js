/**
 * Bookshelf: one shelf per year, one spine per book. A spine takes its colour
 * from the cover, its thickness from the page count, and five-star books get a
 * pink ribbon. Hovering a spine shows the cover, with a line from my review on the
 * ones marked ✎; clicking opens it on Goodreads. The latest book lies flat.
 * Data comes from data/books.json, written by build-books.mjs.
 */

import data from './data.js';
import { $, esc } from './dom.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DEFAULT_PAGES = 300;   // for books Goodreads has no page count for

const shortTitle = title => title.split(':')[0];
const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0);

const spineWidth = book => Math.round(Math.min(40, Math.max(15, 10 + (book.pages || DEFAULT_PAGES) / 22)));
// Heights vary a little per book (the same on every visit) so the shelf looks hand-stacked
const spineHeight = book => 140 + (hash(book.id) % 5) * 9 + Math.min(20, (book.pages || DEFAULT_PAGES) / 40);

const formatDate = iso => {
    const [y, m, d] = iso.split('-');
    return `${MONTHS[m - 1]} ${+d}, ${y}`;
};

// Goodreads allows half stars (3.5); draw the half as a star filled to 50%
const stars = rating => {
    if (!rating) return '';
    const full = Math.floor(rating), half = rating % 1 ? 1 : 0;
    return `<span aria-label="${rating} out of 5">${'★'.repeat(full)}${half ? '<span class="book-card-star-half">★</span>' : ''}`
        + `<span class="book-card-stars-empty">${'★'.repeat(5 - full - half)}</span></span>`;
};

const groupBy = (list, key) => list.reduce((groups, item) => {
    const k = key(item);
    (groups.get(k) || groups.set(k, []).get(k)).push(item);
    return groups;
}, new Map());

function spine(book, latest) {
    const classes = ['spine'];
    if (book.rating === 5) classes.push('five-star');
    if (data.reviewNotes[book.id]) classes.push('noted');
    let width = spineWidth(book), height = spineHeight(book);
    if (book === latest) {
        classes.push('latest');
        [width, height] = [height, width];   // lying on its side
    }
    return `<a class="${classes.join(' ')}" href="${book.url}" target="_blank" rel="noopener noreferrer"
        data-id="${book.id}" aria-label="${esc(book.title)} by ${esc(book.author)}"
        style="width: ${width}px; height: ${height}px; --spine: ${book.color}; --ink: ${book.ink}"><span class="spine-face">${esc(shortTitle(book.title))}</span></a>`;
}

function shelfRow(year, books, latest) {
    const months = groupBy(books, b => +b.read.slice(5, 7));
    return `
        <div class="shelf-year">
            <div class="shelf-label"><span class="shelf-label-year">${year}</span>${books.length} books</div>
            <div class="shelf-scroll">
                <div class="shelf">
                    <span class="bookend"></span>
                    ${[...months].map(([month, list]) => `
                        <div class="shelf-month">
                            ${list.map(b => spine(b, latest)).join('')}
                            <span class="shelf-month-label">${MONTHS[month - 1]}</span>
                        </div>`).join('')}
                    <span class="bookend bookend-right"></span>
                </div>
            </div>
        </div>`;
}

export async function renderShelf() {
    const shelf = $('.bookshelf');
    if (!shelf) return;

    let books;
    try {
        const res = await fetch('/data/books.json');
        if (!res.ok) throw new Error(`books.json: ${res.status}`);
        books = await res.json();
    } catch {
        shelf.innerHTML = '<p class="placeholder">Couldn\'t load the shelf</p>';
        return;
    }

    const byId = new Map(books.map(b => [b.id, b]));
    const years = [...groupBy(books, b => b.read.slice(0, 4))].sort(([a], [b]) => b.localeCompare(a));
    const latest = books.at(-1);   // books.json runs oldest to newest
    shelf.innerHTML = years.map(([year, list]) => shelfRow(year, list, latest)).join('');

    initBookCard(shelf, byId);
}

/**
 * Card with the cover, title, author, rating and date, shown above the hovered
 * or focused spine. Covers load only when their spine is hovered.
 */
function initBookCard(shelf, byId) {
    const card = document.createElement('div');
    card.className = 'book-card';
    card.hidden = true;
    document.body.appendChild(card);
    let active = null;
    let frame = 0;

    function show(el) {
        if (active === el) return;
        hide();
        active = el;
        el.classList.add('active');
        const book = byId.get(el.dataset.id);
        const note = data.reviewNotes[book.id];
        card.innerHTML = `
            ${book.cover ? `<img src="${book.cover}" alt="" />` : ''}
            <div class="book-card-text">
                <div class="book-card-title">${esc(book.title)}</div>
                <div class="book-card-meta">${esc(book.author)}</div>
                <div class="book-card-stars">${stars(book.rating)}</div>
                <div class="book-card-meta">finished ${formatDate(book.read)}</div>
                ${note ? `<div class="book-card-note">“${esc(note)}”</div>` : ''}
            </div>`;
        card.hidden = false;

        // Above the spine, kept inside the window; below it if there's no room
        const r = el.getBoundingClientRect();
        const { offsetWidth: w, offsetHeight: h } = card;
        const x = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), innerWidth - w - 12);
        const y = r.top - h - 12 >= 12 ? r.top - h - 12 : r.bottom + 12;
        card.style.left = `${x}px`;
        card.style.top = `${y}px`;
        frame = requestAnimationFrame(watch);
    }

    function hide() {
        cancelAnimationFrame(frame);
        active?.classList.remove('active');
        active = null;
        card.hidden = true;
    }

    // While the card is up, check every frame that its spine is still hovered or
    // keyboard-focused. Pointer events alone can be missed (a fast flick, the
    // pointer leaving the window, the page moving under a still pointer).
    function watch() {
        if (active.matches(':hover, :focus-visible')) frame = requestAnimationFrame(watch);
        else hide();
    }

    shelf.addEventListener('pointerover', e => {
        const el = e.target.closest('.spine');
        if (el) show(el);
    });
    document.documentElement.addEventListener('pointerleave', hide);
    // Keyboard focus only: a clicked spine keeps focus, and refocusing it when
    // you come back from Goodreads shouldn't bring the card back
    shelf.addEventListener('focusin', e => {
        const el = e.target.closest('.spine');
        if (el?.matches(':focus-visible')) show(el);
    });
    shelf.addEventListener('focusout', hide);
    addEventListener('blur', hide);
    addEventListener('scroll', hide, { passive: true });
    shelf.addEventListener('scroll', hide, { capture: true, passive: true });
}
