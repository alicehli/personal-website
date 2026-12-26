/**
 * Bookshelf: one shelf per year, one 3D book per entry. A spine takes its colour
 * from the cover, its thickness from the page count, and five-star books get a
 * pink ribbon. Hovering a book turns its cover out, with a handwritten line from my
 * review above the ones marked ✎; clicking pulls it out into a dialog (book.js).
 * The latest book lies flat, and lifts instead of turning.
 * Data comes from data/books.json, written by build-books.mjs.
 */

import data from './data.js';
import { $, esc } from './dom.js';
import { MONTHS, bookObject, coverWidth, loadCover, openBook, spineHeight, spineWidth } from './book.js';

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
    return `<button type="button" class="${classes.join(' ')}"
        data-id="${book.id}" aria-label="${esc(book.title)} by ${esc(book.author)}"
        style="width: ${width}px; height: ${height}px; --cover-w: ${coverWidth(book)}px; --spine: ${book.color}; --ink: ${book.ink}">${bookObject(book)}</button>`;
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

    const onSpine = handle => e => {
        const el = e.target.closest('.spine');
        if (el) handle(el);
    };
    shelf.addEventListener('pointerover', onSpine(loadCover));
    shelf.addEventListener('focusin', onSpine(loadCover));
    shelf.addEventListener('click', onSpine(el => openBook(byId.get(el.dataset.id), el)));
    initShelfNote(shelf);
}

/**
 * The line from my review, handwritten above the hovered or focused book. It sits
 * outside the shelf because .shelf-scroll would clip it.
 */
function initShelfNote(shelf) {
    const note = document.createElement('div');
    note.className = 'shelf-note';
    note.hidden = true;
    document.body.appendChild(note);
    let active = null;
    let frame = 0;

    function show(el) {
        if (active === el) return;
        hide();
        const text = data.reviewNotes[el.dataset.id];
        if (!text) return;
        active = el;
        note.textContent = `“${text}”`;
        note.hidden = false;

        // Above the turned book, kept inside the window; below it if there's no room
        const r = el.getBoundingClientRect();
        const { offsetWidth: w, offsetHeight: h } = note;
        const x = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), innerWidth - w - 12);
        const y = r.top - h - 24 >= 12 ? r.top - h - 24 : r.bottom + 12;
        note.style.left = `${x}px`;
        note.style.top = `${y}px`;
        frame = requestAnimationFrame(watch);
    }

    function hide() {
        cancelAnimationFrame(frame);
        active = null;
        note.hidden = true;
    }

    // While the note is up, check every frame that its spine is still hovered or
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
    // Keyboard focus only: closing a dialog with the mouse refocuses its spine,
    // which shouldn't bring the note back
    shelf.addEventListener('focusin', e => {
        const el = e.target.closest('.spine');
        if (el?.matches(':focus-visible')) show(el);
    });
    shelf.addEventListener('focusout', hide);
    shelf.addEventListener('click', hide);
    addEventListener('blur', hide);
    addEventListener('scroll', hide, { passive: true });
    shelf.addEventListener('scroll', hide, { capture: true, passive: true });
}
