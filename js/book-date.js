/**
 * Blind Date with a Book: a few parcels, each with three vibe words on it. Picking one brings
 * it forward; dragging the twine up pulls it off, and dragging sideways rips the paper to show
 * which of my favourites is inside. The books, their categories and their vibes come from
 * data/books.json; js/vibes.js decides which can be wrapped and which are laid out next.
 */

import { stars } from './book.js';
import { $, esc, linkAttrs, reducedMotion } from './dom.js';
import { CATEGORIES, dealBooks, isWrappable } from './vibes.js';

const STORAGE_KEY = 'book-date';
const PARCELS_SHOWN = 4;
const EVERYTHING = 'everything';   // the tag that mixes all the categories

const TWINE_OFF_PX = 60;
const RIP_OPEN_PX = 90;
const TAP_PX = 8;         // a press that moves less than this is a tap
const CARD_SHOWS_PX = 2;

// These match the transitions and animations in styles.css
const TWINE_MS = 400;
const FALL_MS = 600;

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

const pickMarkup = ({ id, title, vibes, cover }, isOpened) => `
    <button type="button" class="date-pick" data-id="${id}" aria-label="${esc(isOpened ? `${title}, opened` : vibes.join(', '))}">
        ${isOpened ? `<img class="date-pick-cover" src="${cover}" alt="" />` : parcelPieces(vibes)}
    </button>`;

// Storage can be blocked; then a reload just forgets which books were laid out and opened
function loadVisit() {
    try {
        const { seen, opened } = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
        return { seen, opened };
    } catch {
        return { seen: [], opened: [] };
    }
}

function saveVisit(visit) {
    try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(visit));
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
        <div class="book-date-shelf">
            <div class="date-tags" role="group" aria-label="Kind of book">
                ${Object.entries({ [EVERYTHING]: 'Surprise me', ...CATEGORIES })
                    .map(([id, label]) => `<button type="button" class="date-tag" data-category="${id}">${label}</button>`).join('')}
            </div>
            <div class="date-picks"></div>
            <button type="button" class="book-date-button date-more">Four more</button>
        </div>
        <div class="book-date-parcel" hidden>
            <div class="book-date-stage"></div>
            <button type="button" class="book-date-button date-step"></button>
            <button type="button" class="date-put-back">Put it back</button>
        </div>
        <p class="book-date-live" aria-live="polite"></p>`;

    const stage = $('.book-date-stage', page);
    const button = $('.date-step', page);
    const putBack = $('.date-put-back', page);
    const shelfView = $('.book-date-shelf', page);
    const parcelView = $('.book-date-parcel', page);
    const picks = $('.date-picks', page);
    const live = $('.book-date-live', page);
    const visit = loadVisit();
    const laidOut = {};   // the books on show under each tag, so switching back finds the same ones
    let category = EVERYTHING;
    let book;
    let state;            // 'wrapped' (twine on), 'loose' (twine off) or 'open'
    let busy = false;     // an animation is running, so presses are ignored
    let drag = null;
    let isTap = false;

    const halves = () => [...stage.querySelectorAll('.parcel-half')];

    function drawPicks() {
        picks.innerHTML = laidOut[category].map(b => pickMarkup(b, visit.opened.includes(b.id))).join('');
    }

    function layOutMore() {
        const pool = category === EVERYTHING ? books : books.filter(b => b.category === category);
        const { books: dealt, ...next } = dealBooks(pool, visit, PARCELS_SHOWN);
        Object.assign(visit, next);
        saveVisit(visit);
        laidOut[category] = dealt;
        drawPicks();
        if (!reducedMotion.matches) picks.querySelectorAll('.parcel').forEach(parcel => parcel.classList.add('arriving'));
    }

    function chooseCategory(id) {
        category = id;
        for (const tag of page.querySelectorAll('.date-tag')) tag.setAttribute('aria-pressed', tag.dataset.category === id);
        if (laidOut[id]) drawPicks();
        else layOutMore();
    }

    function bringForward(id) {
        book = laidOut[category].find(b => b.id === id);
        shelfView.hidden = true;
        parcelView.hidden = false;
        if (visit.opened.includes(id)) {
            openAtOnce();
        } else {
            state = 'wrapped';
            putBack.hidden = false;
            stage.classList.add('wrapped');
            stage.innerHTML = parcelPieces(book.vibes);
            if (!reducedMotion.matches) $('.parcel', stage).classList.add('arriving');
            button.textContent = 'Pull the twine';
        }
        button.focus();
    }

    function backToShelf() {
        if (busy) return;
        drag = null;
        live.textContent = '';
        parcelView.hidden = true;
        shelfView.hidden = false;
        drawPicks();
        $(`[data-id="${book.id}"]`, picks).focus();
    }

    function loosen() {
        state = 'loose';
        stage.innerHTML = cardMarkup(book) + halvesMarkup(book);
        button.textContent = 'Tear it open';
    }

    function open() {
        state = 'open';
        stage.classList.remove('wrapped');
        putBack.hidden = true;
        button.textContent = 'Back to the parcels';
        if (!visit.opened.includes(book.id)) visit.opened.push(book.id);
        saveVisit(visit);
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

    function nextStep() {
        if (busy) return;
        drag = null;   // another finger may still be holding the parcel
        if (state === 'open') backToShelf();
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
    putBack.addEventListener('click', backToShelf);

    $('.date-tags', page).addEventListener('click', e => {
        const tag = e.target.closest('.date-tag');
        if (tag) chooseCategory(tag.dataset.category);
    });
    $('.date-more', page).addEventListener('click', () => {
        layOutMore();
        live.textContent = `New parcels: ${laidOut[category].map(b => b.vibes.join(', ')).join('; ')}`;
    });
    picks.addEventListener('click', e => {
        const pick = e.target.closest('.date-pick');
        if (pick) bringForward(pick.dataset.id);
    });

    chooseCategory(EVERYTHING);
}
