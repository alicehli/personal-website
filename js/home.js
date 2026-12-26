/**
 * Home page: hero with contact links, travel notes, photo pile and word slip.
 */

import data from './data.js';
import { icon } from './icons.js';
import { $, esc, linkAttrs, SWIPE_PX } from './dom.js';
import { sheets, bindSheet } from './sheets.js';

const CYCLE_OUT_MS = 220;   // how long the old word takes to slide out
const CYCLE_EVERY_MS = 2800;   // auto-rotation; a click moves on now and restarts the count
const SHEET_LEAVE_DELAY_MS = 150;   // so crossing a phrase on the way to an open sheet doesn't put it away
const FIRST_PHOTO_DELAY_MS = 1000;   // matches the hero text fading in

// Matches the CSS breakpoint where the photo pile turns into the deck
const narrow = matchMedia('(max-width: 900px)');

// Photos on the pile cover roughly the same area whatever their shape: a photo's
// width is sqrt(aspect ratio) times a square's, kept within these bounds so very
// tall or wide photos still fit the pile
const PILE_MIN_SCALE = 0.72;
const PILE_MAX_SCALE = 1.35;

export function renderHome() {
    if (!$('.hero')) return;
    renderHero();
    renderIntro();
    renderHeroNotes();
    renderWord();
}

// Swaps each {key} for the phrase that opens that sheet. A button, where photo
// triggers are spans, so that Enter and taps both click it
const sheetTrigger = key =>
    `<button type="button" class="note-trigger sheet-trigger" data-sheet="${key}"${narrow.matches ? ' aria-expanded="false"' : ''}>${data.hero.sheets[key]}</button>`;
const withSheets = text => text.replace(/\{(\w+)\}/g, (_, key) => sheetTrigger(key));

const accent = (text, color) => `<span class="accent-${color}">${text}</span>`;

const contactLink = link => {
    const href = link.email ? `mailto:${link.email}` : link.href;
    return `<a ${linkAttrs(href)} class="contact-link" title="${link.email || link.label}">${icon(link.icon)}</a>`;
};

function renderHero() {
    const { hero } = data;

    $('.hero-subtitle').textContent = hero.subtitle;
    $('.hero-title').innerHTML =
        `${hero.title.text} ${hero.title.accents.map(a => accent(a.text, a.color)).join(' / ')}`;

    renderDescription(hero.description);

    $('.hero-meta').innerHTML = `
        <span class="contact-links">${data.contactLinks.map(contactLink).join('')}</span>
    `;
}

/**
 * Stretchtext: a short sentence whose coloured phrases open up into the longer
 * version when clicked.
 */
function renderDescription({ text, expand }) {
    const description = $('.hero-description');
    description.innerHTML = text.replace(/\{(\w+)\}/g, (_, key) =>
        `<button class="stretch accent-${expand[key].color}" type="button" data-key="${key}">${expand[key].label}</button>`);

    description.addEventListener('click', e => {
        const button = e.target.closest('.stretch');
        if (!button) return;
        // The phrase keeps its colour; the words it opens up into are plain
        const { label, more, color } = expand[button.dataset.key];
        const grown = document.createElement('span');
        grown.className = 'stretched';
        grown.innerHTML = `${accent(label, color)}${withSheets(more.slice(label.length))}`;
        button.replaceWith(grown);
    });
}

/**
 * "I'm a ___ in NYC." The word slides out and the next one in every few seconds,
 * or on click. The button is as wide as the longest word, so the line never moves.
 */
function renderIntro() {
    const { prefix, words, suffix } = data.hero.intro;
    const intro = $('.hero-intro');
    const sizers = words.map(w => `<span class="cycle-sizer" aria-hidden="true">${w}</span>`).join('');
    intro.innerHTML = `${prefix}<button class="cycle-word" type="button" title="Click for another">${sizers}<span class="cycle-current" aria-live="polite">${words[0]}</span></button>${suffix}`;

    const button = $('.cycle-word', intro);
    const word = $('.cycle-current', button);
    let index = 0;
    let timer;

    // Rotates on its own (unless the visitor prefers less motion); a click
    // moves on straight away and restarts the countdown
    const autoRotate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const restartTimer = () => {
        clearInterval(timer);
        if (autoRotate) timer = setInterval(next, CYCLE_EVERY_MS);
    };

    function next() {
        if (button.classList.contains('leaving')) return;
        button.classList.add('leaving');
        setTimeout(() => {
            index = (index + 1) % words.length;
            word.textContent = words[index];
            button.classList.toggle('pink', index % 2 === 1);   // alternate green and pink
            button.classList.replace('leaving', 'entering');
            // Two frames so the browser paints the entering position before sliding in
            requestAnimationFrame(() => requestAnimationFrame(() => button.classList.remove('entering')));
        }, CYCLE_OUT_MS);
    }

    button.addEventListener('click', () => {
        next();
        restartTimer();
    });
    restartTimer();
}

// Resolves once the photo is decoded (or the video has its first frame), so a
// polaroid can go on the pile at its final size rather than growing as it loads
function whenReady(media) {
    if (media.tagName !== 'VIDEO') return media.decode().catch(() => {});
    if (media.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) return Promise.resolve();
    return new Promise(resolve => {
        media.addEventListener('loadeddata', resolve, { once: true });
        media.addEventListener('error', resolve, { once: true });
    });
}

// Sets --k on `card`: its width relative to a square photo (CSS turns that into
// pixels from the pile's current width)
function sizeByArea(card, media) {
    const [w, h] = media.tagName === 'VIDEO'
        ? [media.videoWidth, media.videoHeight]
        : [media.naturalWidth, media.naturalHeight];
    if (!w || !h) return;
    const scale = Math.sqrt(w / h);
    card.style.setProperty('--k', Math.min(PILE_MAX_SCALE, Math.max(PILE_MIN_SCALE, scale)).toFixed(3));
}

/**
 * Travel and type 2 fun lists, with a photo pile in the hero's right-hand column.
 * Hovering (or focusing, or tapping) an underlined phrase drops its polaroid on
 * top of the pile, where it develops; one already on the pile comes back to the top.
 * The passport and playbills are sheets on the same pile (see sheets.js), but they
 * nearly cover it, so one steps aside as soon as anything else is asked for.
 */
const PILE_TILT = [
    { r: -4, x: -10, y: 6 },
    { r: 3, x: 12, y: -4 },
    { r: -1.5, x: -4, y: 10 },
    { r: 5, x: 8, y: 0 },
    { r: -3, x: 6, y: -8 },
    { r: 2, x: -12, y: 4 },
];

function renderHeroNotes() {
    const { travel, type2Fun } = data.hero;

    // Everything that can go on the pile, in the order it appears in the text
    const shots = [];
    const trigger = (text, shot) => {
        shots.push(shot);
        return `<span class="note-trigger" tabindex="0" data-shot="${shots.length - 1}">${text}</span>`;
    };
    const placeLine = p =>
        `${p.before}${trigger(p.link, { photo: p.photo, alt: p.place, caption: p.caption, group: 'travel' })}${p.after}`;
    const funLine = item => item.video || item.photo
        ? trigger(item.text, { ...item, alt: item.caption, group: 'fun' })
        : item.text;

    const notes = $('.hero-notes');
    notes.innerHTML = `
        <div class="hero-notes-text">
            <p class="travel-intro">${withSheets(travel.intro)}</p>
            <ul>${travel.items.map(p => `<li>${placeLine(p)}</li>`).join('')}</ul>
            <p>${placeLine(travel.home)}</p>
            <p class="fun-intro">${type2Fun.intro}</p>
            <ul>${type2Fun.items.map(item => `<li>${funLine(item)}</li>`).join('')}</ul>
        </div>
    `;

    // The pile sits beside the whole hero, not just these lists (see .hero-content)
    const pile = document.createElement('div');
    pile.className = 'photo-pile';
    notes.after(pile);
    // Narrow screens: a deck under each list's intro instead
    const decks = ['travel', 'fun'].map(group => renderDeck(
        notes,
        shots.map((shot, i) => [i, shot]).filter(([, shot]) => shot.group === group),
        $(`.${group}-intro`, notes),
    ));
    const cards = new Map();   // shot index or sheet key -> card, including ones still loading
    let top = 0;
    let active = null;

    // The card's place in the stack is set when it's asked for, so a slow photo
    // that finishes loading later lands under anything hovered since
    function addToPile(i) {
        let card = cards.get(i);
        if (!card) {
            const shot = shots[i];
            const tilt = PILE_TILT[cards.size % PILE_TILT.length];
            card = document.createElement('div');
            card.className = 'pile-polaroid dropping';
            card.dataset.shot = i;
            card.style.cssText = `--r: ${tilt.r}deg; --x: ${tilt.x}px; --y: ${tilt.y}px`;
            card.innerHTML = `${shot.video
                ? `<video src="${shot.video}" muted loop playsinline autoplay aria-label="${shot.alt}"></video>`
                : `<img src="${shot.photo}" alt="${shot.alt}" />`}
                <span class="polaroid-caption">${shot.caption}</span>`;
            cards.set(i, card);
            const media = $('img, video', card);
            whenReady(media).then(() => {
                sizeByArea(card, media);
                pile.appendChild(card);
                // autoplay doesn't start a video that loaded off the page
                if (shot.video) media.play().catch(() => {});
            });
        }
        card.style.zIndex = ++top;
    }

    function buildSheet(key, className) {
        const sheet = document.createElement('div');
        sheet.className = `sheet ${className}`;
        sheet.innerHTML = sheets[key]();
        bindSheet(sheet);
        return sheet;
    }

    let openSheet = null;   // key of the sheet on the pile, if one is showing
    let pending;

    function putSheetAway() {
        if (openSheet) cards.get(openSheet).classList.add('away');
        openSheet = null;
    }

    // Unlike a photo, a sheet has nothing to wait for or size, so it drops straight away
    function addSheet(key) {
        let card = cards.get(key);
        if (!card) {
            card = buildSheet(key, 'pile-sheet dropping');
            cards.set(key, card);
            pile.appendChild(card);
        }
        card.classList.remove('away');
        card.style.zIndex = ++top;
        openSheet = key;
    }

    // Narrow screens have no pile, so the sheet opens under the trigger's paragraph
    const inlineSheets = new Map();
    function toggleInlineSheet(el) {
        const key = el.dataset.sheet;
        const open = !inlineSheets.has(key);
        if (open) {
            const sheet = buildSheet(key, 'sheet-inline');
            inlineSheets.set(key, sheet);
            el.closest('p, .hero-description').after(sheet);
        } else {
            inlineSheets.get(key).remove();
            inlineSheets.delete(key);
        }
        el.setAttribute('aria-expanded', open);
    }

    function activate(el, { hover = false } = {}) {
        // Narrow screens use the deck, which follows taps instead (a scroll
        // on a touch screen can count as hovering whatever is under the finger)
        if (narrow.matches || active === el) return;
        deactivate();
        active = el;
        el.classList.add('active');
        const { sheet, shot } = el.dataset;
        const show = () => {
            if (openSheet !== sheet) putSheetAway();
            if (sheet) addSheet(sheet);
            else addToPile(+shot);
        };
        if (hover && openSheet && openSheet !== sheet) pending = setTimeout(show, SHEET_LEAVE_DELAY_MS);
        else show();
    }

    function deactivate() {
        clearTimeout(pending);
        active?.classList.remove('active');
        active = null;
    }

    // On the whole hero, because the playbills trigger is in the description
    const hero = $('.hero-content');
    hero.addEventListener('pointerover', e => {
        const el = e.target.closest('.note-trigger');
        if (el) activate(el, { hover: true });
    });
    hero.addEventListener('pointerout', e => {
        if (e.pointerType === 'mouse' && e.target.closest('.note-trigger')) deactivate();
    });
    hero.addEventListener('focusin', e => {
        const el = e.target.closest('.note-trigger');
        if (el) activate(el);
    });
    hero.addEventListener('focusout', deactivate);
    hero.addEventListener('click', e => {
        const el = e.target.closest('.note-trigger');
        if (!el) return;
        if (!narrow.matches) {
            activate(el);
            // Enter steps into the sheet: tabbing there would cross the photo phrases and put it away
            if (el.dataset.sheet && e.detail === 0) $('a, button', cards.get(el.dataset.sheet)).focus();
        }
        else if (el.dataset.sheet) toggleInlineSheet(el);
        else decks.forEach(deck => deck.showShot(+el.dataset.shot));
    });

    // Only narrow screens expand a sheet in place; on wide ones it drops on the pile
    narrow.addEventListener('change', () => {
        hero.querySelectorAll('.sheet-trigger').forEach(el => {
            if (narrow.matches) el.setAttribute('aria-expanded', inlineSheets.has(el.dataset.sheet));
            else el.removeAttribute('aria-expanded');
        });
    });

    // Drop and develop the first place once the text has faded in, so the column
    // isn't empty (unless a hover has already put something there)
    setTimeout(() => {
        if (!cards.size) addToPile(0);
    }, FIRST_PHOTO_DELAY_MS);

    // Fetch the other photos in the background so hovering one shows it straight away
    addEventListener('load', () => {
        shots.forEach(shot => { if (shot.photo) new Image().src = shot.photo; });
    }, { once: true });
}

/**
 * Narrow screens: the pile becomes two decks, one under each list's intro. One
 * polaroid on top at its own shape, the next two fanned out behind it; the arrows,
 * the dots, a swipe, a tap on the top photo or on an underlined phrase move
 * through it. CSS shows either the pile or the decks, never both.
 */
const DECK_POSES = [
    { r: -2, x: 0, y: 0 },
    { r: 5, x: 16, y: 8 },
    { r: -6, x: -16, y: 12 },
];

// Every photo in a deck covers about the same area as a full-width 3:2 one, so a
// tall photo comes out narrower instead of towering over the wide ones
const DECK_AREA = 2 / 3;   // of a square as wide as the deck

function sizeForDeck(media) {
    const apply = () => {
        const [w, h] = media.tagName === 'VIDEO'
            ? [media.videoWidth, media.videoHeight]
            : [media.naturalWidth, media.naturalHeight];
        if (w && h) media.style.setProperty('--k', Math.min(1, Math.sqrt(DECK_AREA * w / h)).toFixed(3));
    };
    if (media.tagName === 'VIDEO' && media.readyState < HTMLMediaElement.HAVE_METADATA) {
        media.addEventListener('loadedmetadata', apply, { once: true });
    } else if (media.tagName !== 'VIDEO' && !media.complete) {
        media.addEventListener('load', apply, { once: true });
    } else {
        apply();
    }
}

// `entries` are [shot index, shot] pairs; the deck works in positions within them
function renderDeck(notes, entries, anchor) {
    const deck = document.createElement('div');
    deck.className = 'photo-deck';
    deck.innerHTML = `
        <div class="deck-stack">
            ${entries.map(([, shot], k) => `
                <div class="deck-polaroid" data-pos="${k}">
                    ${shot.video
                        ? `<video src="${shot.video}" muted loop playsinline preload="metadata" aria-label="${shot.alt}"></video>`
                        : `<img src="${shot.photo}" alt="${shot.alt}" />`}
                    <span class="polaroid-caption">${shot.caption}</span>
                </div>`).join('')}
        </div>
        <div class="deck-controls">
            <button type="button" class="deck-arrow" data-step="-1" aria-label="Previous photo">${icon('chevronLeft')}</button>
            <div class="deck-dots">
                ${entries.map(([, shot], k) => `<button type="button" class="deck-dot" data-pos="${k}" aria-label="Show ${shot.caption}"><span></span></button>`).join('')}
            </div>
            <button type="button" class="deck-arrow" data-step="1" aria-label="Next photo">${icon('chevronRight')}</button>
        </div>
    `;
    anchor.after(deck);

    const cards = [...deck.querySelectorAll('.deck-polaroid')];
    const dots = [...deck.querySelectorAll('.deck-dot')];
    cards.forEach(card => sizeForDeck($('img, video', card)));
    const shotIds = entries.map(([i]) => i);
    const triggers = [...notes.querySelectorAll('.note-trigger')]
        .filter(el => shotIds.includes(+el.dataset.shot));
    const n = entries.length;
    let current = 0;

    function show(pos, { scroll = false } = {}) {
        current = (pos + n) % n;
        cards.forEach((card, k) => {
            const depth = (k - current + n) % n;
            const pose = DECK_POSES[Math.min(depth, DECK_POSES.length - 1)];
            card.style.cssText = `--r: ${pose.r}deg; --x: ${pose.x}px; --y: ${pose.y}px; z-index: ${n - depth}`;
            card.classList.toggle('top', depth === 0);
            card.classList.toggle('hidden', depth >= DECK_POSES.length);
            const video = $('video', card);
            if (video) depth === 0 && narrow.matches ? video.play().catch(() => {}) : video.pause();
        });
        dots.forEach((dot, k) => dot.classList.toggle('current', k === current));
        triggers.forEach(el => el.classList.toggle('current', +el.dataset.shot === shotIds[current]));
        if (scroll && narrow.matches) deck.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    deck.addEventListener('click', e => {
        const arrow = e.target.closest('.deck-arrow');
        const dot = e.target.closest('.deck-dot');
        if (arrow) show(current + +arrow.dataset.step);
        else if (dot) show(+dot.dataset.pos);
        else if (e.target.closest('.deck-polaroid')) show(current + 1);
    });

    let startX = null;
    const stack = $('.deck-stack', deck);
    stack.addEventListener('pointerdown', e => { startX = e.clientX; });
    stack.addEventListener('pointerup', e => {
        const dx = e.clientX - (startX ?? e.clientX);
        startX = null;
        if (Math.abs(dx) > SWIPE_PX) show(current + (dx < 0 ? 1 : -1));
    });

    show(0);
    return {
        // A tapped phrase: show its photo if it's in this deck
        showShot(i) {
            const pos = shotIds.indexOf(i);
            if (pos !== -1) show(pos, { scroll: true });
        },
    };
}

/**
 * A slip of paper with a word on it. It opens on the word of the day, the same for
 * everyone, and each click tears to another until all of them have been shown.
 */
const LANGUAGES = { en: 'English', fr: 'français' };

async function renderWord() {
    let words;
    try {
        const res = await fetch('/data/words.json');
        if (!res.ok) throw new Error(`words.json: ${res.status}`);
        words = await res.json();
    } catch {
        return;   // the page is fine without it
    }

    // Counts the visitor's own calendar days, so the word changes at their midnight
    const now = new Date();
    const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
    const [today] = words.splice(day % words.length, 1);
    for (let i = words.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [words[i], words[j]] = [words[j], words[i]];
    }
    const deck = [today, ...words];

    const page = ({ word, gloss, lang }) => `
        <span class="word-slip-lang">${LANGUAGES[lang]}</span>
        <span class="word-slip-text"><span class="word-slip-word" lang="${lang}">${esc(word)}</span> · ${esc(gloss)}</span>`;

    $('.hero-extras').innerHTML =
        `<button type="button" class="word-slip" title="Click for another"><span class="word-slip-page" aria-live="polite">${page(today)}</span></button>`;
    const slip = $('.word-slip');
    const current = $('.word-slip-page', slip);
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let index = 0;

    slip.addEventListener('click', () => {
        if (!reducedMotion.matches) {
            // The old page tears off over the new one
            const torn = current.cloneNode(true);
            torn.classList.add('torn');
            torn.removeAttribute('aria-live');
            torn.setAttribute('aria-hidden', 'true');
            torn.addEventListener('animationend', () => torn.remove());
            slip.appendChild(torn);
        }
        index = (index + 1) % deck.length;
        current.innerHTML = page(deck[index]);
    });
}
