/**
 * Blind Date with a Book: a parcel with three vibe words on it. Dragging the twine up pulls
 * it off, and dragging sideways rips the paper to show which of my favourites is inside.
 * The books and their vibes come from data/books.json; js/vibes.js decides which can be wrapped.
 */

import { stars } from './book.js';
import { $, esc, linkAttrs, reducedMotion } from './dom.js';
import { isWrappable, nextDate } from './vibes.js';

const SEEN_KEY = 'book-date-seen';

const TWINE_OFF_PX = 60;
const RIP_OPEN_PX = 90;
const TAP_PX = 8;         // a press that moves less than this is a tap
const CARD_SHOWS_PX = 2;

// These match the transitions and animations in styles.css
const TWINE_MS = 400;
const FALL_MS = 600;
const LEAVE_MS = 450;

const paperPieces = words => `
    <img src="/images/blind-date/parcel.svg" alt="" />
    <span class="parcel-words">${words.map(word => `<span>${esc(word)}</span>`).join('')}</span>
`;

export const parcelPieces = words => `
    <span class="parcel">
        ${paperPieces(words)}
        <img class="parcel-twine" src="/images/blind-date/twine.svg" alt="" />
    </span>
`;

// A jagged line down the middle, as polygon points, seeded by the book's id so a book always
// tears the same way. It runs past the paper at both ends to leave room for the shadow
function tearLine(id) {
    let seed = Number(id) % 9973;
    const points = [];
    for (let y = 0; y < 100; y += 8) {
        seed = (seed * 7919 + 13) % 9973;
        points.push(`${46 + (seed % 9)}% ${y}%`);
    }
    return ['50% -20%', ...points, '50% 120%'].join(', ');
}

function halvesMarkup({ id, vibes }) {
    const line = tearLine(id);
    return `
        <div class="parcel parcel-half" style="clip-path: polygon(-20% -20%, ${line}, -20% 120%)">${paperPieces(vibes)}</div>
        <div class="parcel parcel-half" style="clip-path: polygon(120% -20%, ${line}, 120% 120%)" aria-hidden="true">${paperPieces(vibes)}</div>`;
}

const cardMarkup = ({ title, author, rating, cover, color, url }) => `
    <div class="date-card" style="--book-color: ${color}">
        <img src="${cover}" alt="${esc(title)}" />
        <div class="date-card-title">${esc(title)}</div>
        <div>by ${esc(author)}</div>
        <div>${stars(rating)}</div>
        <div><a ${linkAttrs(url)}>See it on Goodreads &rarr;</a></div>
    </div>`;

// Storage can be blocked; then a reload just forgets which books were shown
function loadSeen() {
    try {
        return JSON.parse(sessionStorage.getItem(SEEN_KEY)) ?? [];
    } catch {
        return [];
    }
}

function saveSeen(seen) {
    try {
        sessionStorage.setItem(SEEN_KEY, JSON.stringify(seen));
    } catch {}
}

export async function renderBookDate() {
    const page = $('.book-date-page');
    if (!page) return;

    let books;
    try {
        const res = await fetch('/data/books.json');
        if (!res.ok) throw new Error(`books.json: ${res.status}`);
        books = (await res.json()).filter(isWrappable);
    } catch {
        page.innerHTML = '<p class="placeholder">Couldn\'t find a date</p>';
        return;
    }
    if (!books.length) {
        page.innerHTML = '<p class="placeholder">No dates yet</p>';
        return;
    }

    page.innerHTML = `
        <div class="book-date-stage"></div>
        <button type="button" class="book-date-button"></button>
        <p class="book-date-live" aria-live="polite"></p>`;

    const stage = $('.book-date-stage', page);
    const button = $('.book-date-button', page);
    const live = $('.book-date-live', page);
    let seen = loadSeen();
    let book;
    let state;            // 'wrapped' (twine on), 'loose' (twine off) or 'open'
    let busy = false;     // an animation is running, so presses are ignored
    let drag = null;
    let isTap = false;

    const halves = () => [...stage.querySelectorAll('.parcel-half')];

    function wrap() {
        ({ book, seen } = nextDate(books, seen));
        saveSeen(seen);
        state = 'wrapped';
        stage.classList.add('wrapped');
        stage.innerHTML = parcelPieces(book.vibes);
        button.textContent = 'Pull the twine';
        live.textContent = '';
    }

    function loosen() {
        state = 'loose';
        stage.innerHTML = cardMarkup(book) + halvesMarkup(book);
        button.textContent = 'Tear it open';
    }

    function open() {
        state = 'open';
        stage.classList.remove('wrapped');
        button.textContent = 'Another date';
        live.textContent = `It's ${book.title} by ${book.author}`;
    }

    function openAtOnce() {
        stage.innerHTML = cardMarkup(book);
        $('.date-card', stage).classList.add('showing');
        open();
    }

    function animate(ms, then) {
        busy = true;
        setTimeout(() => {
            busy = false;
            then();
        }, ms);
    }

    function dragTwine(up) {
        $('.parcel-twine', stage).style.transform = `translate(${up * 0.15}px, ${-up}px) rotate(${up / 10}deg)`;
    }

    function pullTwineOff() {
        const twine = $('.parcel-twine', stage);
        twine.classList.remove('easing');
        twine.classList.add('pulling');
        twine.style.transform = '';
        animate(TWINE_MS, loosen);
    }

    function partHalves(sideways) {
        const distance = Math.abs(sideways);
        const turn = Math.min(6, distance / 15);
        const [left, right] = halves();
        left.style.transform = `translateX(${-distance / 2}px) rotate(${-turn}deg)`;
        right.style.transform = `translateX(${distance / 2}px) rotate(${turn}deg)`;
        $('.date-card', stage).classList.toggle('showing', distance > CARD_SHOWS_PX);
    }

    function tearOpen() {
        const [left, right] = halves();
        for (const half of [left, right]) {
            half.classList.remove('easing');
            half.classList.add('falling');
        }
        left.style.transform = 'translate(-30%, 10%) rotate(-14deg)';
        right.style.transform = 'translate(30%, 12%) rotate(14deg)';
        $('.date-card', stage).classList.add('showing');
        animate(FALL_MS, () => {
            halves().forEach(half => half.remove());
            open();
        });
    }

    function wrapAnother() {
        wrap();
        live.textContent = `A new date: ${book.vibes.join(', ')}`;
    }

    function anotherDate() {
        if (reducedMotion.matches) {
            wrapAnother();
            return;
        }
        $('.date-card', stage).classList.add('leaving');
        animate(LEAVE_MS, () => {
            wrapAnother();
            $('.parcel', stage).classList.add('arriving');
        });
    }

    function nextStep() {
        if (busy) return;
        drag = null;   // another finger may still be holding the parcel
        if (state === 'open') anotherDate();
        else if (reducedMotion.matches) openAtOnce();
        else if (state === 'wrapped') pullTwineOff();
        else tearOpen();
    }

    const draggedPieces = () => (state === 'wrapped' ? [$('.parcel-twine', stage)] : halves());

    function letGo() {
        if (!drag) return;
        drag = null;
        draggedPieces().forEach(piece => piece.classList.add('easing'));
        if (state === 'wrapped') dragTwine(0);
        else partHalves(0);
    }

    // The browser's own drag of an image or selection would cancel the pointer mid-rip
    stage.addEventListener('dragstart', e => {
        if (state !== 'open') e.preventDefault();
    });

    stage.addEventListener('pointerdown', e => {
        if (drag) return;
        isTap = !busy && state !== 'open' && e.button === 0;
        if (!isTap) return;
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
        stage.setPointerCapture(e.pointerId);
        draggedPieces().forEach(piece => piece.classList.remove('easing'));
    });

    stage.addEventListener('pointermove', e => {
        if (e.pointerId !== drag?.id) return;
        const sideways = e.clientX - drag.x;
        const up = Math.max(0, drag.y - e.clientY);
        if (Math.hypot(sideways, e.clientY - drag.y) >= TAP_PX) isTap = false;

        if (reducedMotion.matches) {
            if (isTap) return;
            drag = null;
            openAtOnce();
        } else if (state === 'wrapped') {
            dragTwine(up);
            if (up < TWINE_OFF_PX) return;
            drag = null;
            pullTwineOff();
        } else {
            partHalves(sideways);
            if (Math.abs(sideways) < RIP_OPEN_PX) return;
            drag = null;
            tearOpen();
        }
    });

    for (const type of ['pointerup', 'pointercancel']) {
        stage.addEventListener(type, e => {
            if (e.pointerId === drag?.id) letGo();
        });
    }

    // Taps act on click, the last event of a press, so the same press can't also land on the card's link
    stage.addEventListener('click', () => {
        if (!isTap) return;
        isTap = false;
        nextStep();
    });
    button.addEventListener('click', nextStep);

    wrap();
}
