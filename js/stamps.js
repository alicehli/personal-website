/**
 * Visitor passport: the home page's toys each earn a stamp, a corner badge counts
 * them, and the last one opens a postcard. This module only listens for the pokes;
 * the toys keep their own markup and handlers.
 */

import data from './data.js';
import { icon } from './icons.js';
import { $, contactLink, esc, narrow, showDialog } from './dom.js';
import { INKS, SHAPES } from './sheets.js';

const STORAGE_KEY = 'visitor-stamps';
const EARNED_NOTE_MS = 1500;
const POSTCARD_DELAY_MS = 1500;   // so the toy that earned the last stamp is seen first
const SCATTER_EVERY_MS = 70;
const POSTAGE_DELAY_MS = 450;   // once the card has turned over
const POSTAGE_EVERY_MS = 110;

const STAMP_BY_SHEET = { passport: 'globetrotter', playbills: 'curtain', words: 'wordsmith' };
const TRAVEL_PHRASES = '.note-trigger[data-group="travel"]';

// A hard refresh downloads the page again; a normal one gets a 304, which is smaller
// than the page it stands for. Browsers have no direct way to tell the two apart
function isHardRefresh() {
    const [visit] = performance.getEntriesByType('navigation');
    return visit?.type === 'reload' && visit.transferSize > visit.encodedBodySize;
}

// A hard refresh starts the passport over
function loadEarned() {
    try {
        if (isHardRefresh()) localStorage.removeItem(STORAGE_KEY);
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
        return new Set(data.visitorStamps.map(s => s.id).filter(id => saved.includes(id)));
    } catch {
        return new Set();
    }
}

function stampSpot({ label }, i, isEarned, delay = 0) {
    if (!isEarned) {
        return `<button type="button" class="stamp-missing" data-index="${i}" aria-label="Missing stamp: ${esc(label)}">?</button>`;
    }
    const longestWord = Math.max(...label.split(' ').map(word => word.length));
    const tilt = i * 37 % 13 - 6;
    return `<span class="stamp" style="--ink: ${INKS[i % INKS.length]}; --shape: ${SHAPES[i % SHAPES.length]}; --tilt: ${tilt}deg; --len: ${longestWord}; --delay: ${delay}ms">${esc(label)}</span>`;
}

// Where the loose polaroids land around the postcard, from the middle of the window
const SCATTER = [
    { x: -36, y: -27, r: -9 },
    { x: 35, y: -29, r: 7 },
    { x: -34, y: 27, r: 6 },
    { x: 36, y: 25, r: -6 },
    { x: 3, y: -38, r: 3 },
    { x: -4, y: 38, r: -4 },
];

function scatteredPolaroids() {
    const { travel, type2Fun } = data.hero;
    return [...travel.items, travel.home, ...type2Fun.items]
        .filter(({ photo }) => photo && photo !== data.postcard.photo)
        .slice(0, SCATTER.length)
        .map(({ photo, caption }, i) => {
            const { x, y, r } = SCATTER[i];
            return `
                <div class="scatter-polaroid" style="--x: ${x}vw; --y: ${y}vh; --r: ${r}deg; --delay: ${i * SCATTER_EVERY_MS}ms">
                    <img src="${photo}" alt="" />
                    <span class="polaroid-caption">${esc(caption)}</span>
                </div>`;
        }).join('');
}

function openPostcard(opener) {
    const { photo, place, greeting, turnOver, turnBack, text } = data.postcard;
    const postage = data.visitorStamps.map((s, i) => stampSpot(s, i, true, POSTAGE_DELAY_MS + i * POSTAGE_EVERY_MS));

    const dialog = document.createElement('dialog');
    dialog.className = 'postcard';
    dialog.setAttribute('aria-label', 'Postcard');
    dialog.innerHTML = `
        <div class="postcard-scatter" aria-hidden="true">${scatteredPolaroids()}</div>
        <div class="postcard-card">
            <button type="button" class="postcard-front" autofocus>
                <img src="${photo}" alt="${esc(place)}" />
                <span class="postcard-greeting">${esc(greeting)}</span>
                <span class="postcard-turn">${esc(turnOver)} ↻</span>
            </button>
            <div class="postcard-back" tabindex="-1" inert>
                <div class="postcard-note">
                    <p>${esc(text)}</p>
                    <button type="button" class="postcard-turn">↺ ${esc(turnBack)}</button>
                </div>
                <div class="postcard-address">
                    <div class="postcard-postage">${postage.join('')}</div>
                    <div class="contact-links">${data.contactLinks.map(contactLink).join('')}</div>
                </div>
            </div>
        </div>
        <button type="button" class="lightbox-close" aria-label="Close">&times;</button>`;

    const card = $('.postcard-card', dialog);
    const front = $('.postcard-front', card);
    const back = $('.postcard-back', card);
    // The side facing away is inert, so its links can't be tabbed to
    const turn = toBack => {
        card.classList.toggle('turned', toBack);
        front.inert = toBack;
        back.inert = !toBack;
        (toBack ? back : front).focus({ preventScroll: true });
    };
    front.addEventListener('click', () => turn(true));
    $('.postcard-turn', back).addEventListener('click', () => turn(false));

    $('.lightbox-close', dialog).addEventListener('click', () => dialog.close());
    // Selecting the text and letting go outside also ends in a click on the backdrop
    let pressedBackdrop = false;
    dialog.addEventListener('pointerdown', e => { pressedBackdrop = e.target === dialog; });
    dialog.addEventListener('click', e => {
        if (e.target === dialog && pressedBackdrop) dialog.close();
    });
    showDialog(dialog, opener);
}

export function initStamps() {
    if (!$('.hero')) return;

    const { visitorStamps, passportCopy } = data;
    const total = visitorStamps.length;
    const earned = loadEarned();
    const allEarned = () => earned.size === total;

    const badge = document.createElement('button');
    badge.type = 'button';
    badge.className = 'visitor-passport';

    const panel = document.createElement('div');
    panel.className = 'visitor-panel';
    panel.id = 'visitor-panel';
    panel.hidden = true;

    const note = document.createElement('div');
    note.className = 'visitor-note';
    note.setAttribute('aria-live', 'polite');

    document.body.append(badge, panel, note);

    function draw() {
        const count = `${earned.size} / ${total}`;
        badge.innerHTML = `${icon('passport', 22)}<span>${count}</span>`;
        badge.setAttribute('aria-label', `${passportCopy.title}: ${count}`);
        panel.innerHTML = `
            <h2 class="visitor-panel-title">${esc(passportCopy.title)} · ${earned.size} of ${total}</h2>
            <div class="visitor-stamps">${visitorStamps.map((s, i) => stampSpot(s, i, earned.has(s.id))).join('')}</div>
            <p class="visitor-hint" aria-live="polite">${esc(passportCopy.pickHint)}</p>`;
    }

    function setPanelOpen(open) {
        panel.hidden = !open;
        if (allEarned()) {
            // The badge opens the postcard from here on, not the panel
            badge.removeAttribute('aria-expanded');
            badge.removeAttribute('aria-controls');
        } else {
            badge.setAttribute('aria-expanded', open);
            badge.setAttribute('aria-controls', panel.id);
        }
    }

    let noteTimer;
    function showNote(text, { stay = false } = {}) {
        clearTimeout(noteTimer);
        note.textContent = text;
        note.classList.add('showing');
        if (!stay) noteTimer = setTimeout(() => note.classList.remove('showing'), EARNED_NOTE_MS);
    }

    let postcardTimer;
    function earn(id) {
        if (earned.has(id)) return;
        earned.add(id);
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...earned])); } catch {}
        const panelHadFocus = panel.contains(document.activeElement);
        draw();
        if (panelHadFocus) badge.focus({ preventScroll: true });

        badge.classList.remove('thunk');
        void badge.offsetWidth;   // restarts the animation when two stamps land close together
        badge.classList.add('thunk');

        if (!allEarned()) {
            const { label } = visitorStamps.find(s => s.id === id);
            showNote(passportCopy.earned.replace('{label}', label));
            return;
        }
        setPanelOpen(false);
        showNote(passportCopy.allFound, { stay: true });
        // Not over a book the visitor has opened meanwhile; the badge still opens it
        postcardTimer = setTimeout(() => { if (!$('dialog[open]')) showPostcard(); }, POSTCARD_DELAY_MS);
    }

    function showPostcard() {
        clearTimeout(postcardTimer);
        note.classList.remove('showing');
        const focused = document.activeElement;
        openPostcard(focused === document.body ? badge : focused);
    }

    const travelSeen = new Set();
    function see(phrase) {
        const { group, shot, sheet, video } = phrase.dataset;
        if (sheet) earn(STAMP_BY_SHEET[sheet]);
        if (video !== undefined) earn('type2');
        if (group === 'travel') {
            travelSeen.add(shot);
            if (travelSeen.size === document.querySelectorAll(TRAVEL_PHRASES).length) earn('wanderer');
        }
    }

    const PHRASES = '.note-trigger[data-shot], .note-trigger[data-sheet]';
    function pokePhrase(e) {
        const phrase = e.target.closest(PHRASES);
        if (phrase) see(phrase);
    }

    // The deck has already moved on by the time the event gets here, and marks the
    // phrase of the photo now on top
    function pokeDeck(e) {
        const deck = e.target.closest('.photo-deck');
        if (!deck) return;
        const { group } = deck.dataset;
        if (group === 'travel') see($(TRAVEL_PHRASES));   // the photo the deck opens on
        see($(`.note-trigger.current[data-group="${group}"]`));
    }

    // A scroll on a touch screen can count as hovering, so narrow screens only follow taps
    const hoverPhrase = e => { if (!narrow.matches) pokePhrase(e); };
    document.addEventListener('pointerover', hoverPhrase);
    document.addEventListener('focusin', hoverPhrase);
    document.addEventListener('pointerup', pokeDeck);
    document.addEventListener('click', e => {
        pokePhrase(e);
        pokeDeck(e);
        if (!panel.hidden && !e.target.closest('.visitor-panel, .visitor-passport')) setPanelOpen(false);
    });
    document.addEventListener('keydown', e => {
        if (e.key !== 'Escape' || panel.hidden) return;
        if (panel.contains(document.activeElement)) badge.focus();
        setPanelOpen(false);
    });

    badge.addEventListener('click', () => {
        if (allEarned()) showPostcard();
        else setPanelOpen(panel.hidden);
    });

    const showHint = e => {
        const spot = e.target.closest('.stamp-missing');
        if (spot) $('.visitor-hint', panel).textContent = visitorStamps[spot.dataset.index].hint;
    };
    ['pointerover', 'focusin', 'click'].forEach(type => panel.addEventListener(type, showHint));

    draw();
    setPanelOpen(false);

    // The middle of the window, not its bottom edge: on a big screen the shelf shows before any scrolling
    if (!earned.has('bookworm')) {
        const observer = new IntersectionObserver(entries => {
            if (!entries.some(entry => entry.isIntersecting)) return;
            observer.disconnect();
            earn('bookworm');
        }, { rootMargin: '0px 0px -50% 0px' });
        observer.observe($('.bookshelf'));
    }
}
