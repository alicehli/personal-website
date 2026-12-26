/**
 * Sheets: bigger things that drop onto the photo pile among the polaroids. Each
 * returns its markup from the data; home.js decides where it goes.
 */

import data from './data.js';
import { icon } from './icons.js';
import { $, esc } from './dom.js';
import { shuffled, wordMarkup } from './words.js';

const INKS = ['#7a1f3d', '#1f5f8b', '#2f6b3a', '#9c4a1a', '#4a3a8c', '#b0306a'];
const SHAPES = ['50%', '12%', '50% 50% 12% 12%', '3%'];
const STAMP_EVERY_MS = 25;

function stamp({ name, trip, lived }, i) {
    const tilt = (name.length * 37 + i * 11) % 17 - 8;
    const longestWord = Math.max(...name.split(' ').map(word => word.length));
    const style = `--ink: ${INKS[i % INKS.length]}; --shape: ${SHAPES[i % SHAPES.length]}; --tilt: ${tilt}deg; --len: ${longestWord}; --delay: ${i * STAMP_EVERY_MS}ms`;
    const marks = [
        lived && `<span role="img" aria-label="I've lived here" title="I've lived here">${icon('home', 12)}</span>`,
        trip && `<span>${icon('camera', 12)}</span>`,
    ].filter(Boolean).join('');
    const inner = `${esc(name)}${marks && `<span class="stamp-marks">${marks}</span>`}`;
    return trip
        ? `<a class="stamp" href="/gallery?trip=${trip}" title="See the photos" style="${style}">${inner}</a>`
        : `<span class="stamp" style="${style}">${inner}</span>`;
}

const passport = () => `
    <div class="passport">
        <div class="passport-pages">${data.countries.map(stamp).join('')}</div>
    </div>`;

const KINDS = { all: 'everything', musical: 'musicals', play: 'plays', opera: 'opera' };

const playbill = ({ title, seen, kind, cover }) => `
    <div class="playbill" data-kind="${kind}" data-caption="${esc(seen > 1 ? `${title} · seen ${seen} times` : title)}">
        <span class="playbill-band">PLAYBILL</span>
        ${cover
            ? `<img src="/images/playbills/${cover}" alt="${esc(title)}" />`
            : `<span class="playbill-title">${esc(title)}</span>`}
        ${seen > 1 ? `<span class="playbill-count">×${seen}</span>` : ''}
    </div>`;

const playbills = () => `
    <div class="playbills">
        <div class="playbill-chips">
            ${Object.entries(KINDS).map(([kind, label]) =>
                `<button type="button" class="playbill-chip" data-kind="${kind}" aria-pressed="${kind === 'all'}">${label}</button>`).join('')}
        </div>
        <div class="playbill-grid">${data.shows.map(playbill).join('')}</div>
        <p class="playbill-caption">${data.shows.length} shows and counting</p>
    </div>`;

const HANDFUL = 6;
const SLIP_EVERY_MS = 50;
const between = (min, max) => (min + Math.random() * (max - min)).toFixed(1);
let deck = [];

// A new handful every time, with no word twice until the deck runs out
function words() {
    if (deck.length < HANDFUL) deck = shuffled(data.words);
    const slips = deck.splice(0, HANDFUL).map((word, i) => `
        <div class="word-slip-page" style="--tilt: ${between(-7, 7)}deg; --dx: ${between(-2.5, 2.5)}cqw; --dy: ${between(-3, 3)}cqw; --delay: ${i * SLIP_EVERY_MS}ms">${wordMarkup(word)}</div>`);
    return `<div class="word-scatter">${slips.join('')}</div>`;
}

export const sheets = { passport, playbills, words };

// Chips filter the covers; hovering or tapping a cover names it in the caption
export function bindSheet(sheet) {
    const nameCover = e => {
        const cover = e.target.closest('.playbill');
        if (cover) $('.playbill-caption', sheet).textContent = cover.dataset.caption;
    };
    sheet.addEventListener('pointerover', nameCover);
    sheet.addEventListener('click', e => {
        nameCover(e);
        const chip = e.target.closest('.playbill-chip');
        if (!chip) return;
        const { kind } = chip.dataset;
        sheet.querySelectorAll('.playbill-chip').forEach(c => c.setAttribute('aria-pressed', c === chip));
        sheet.querySelectorAll('.playbill').forEach(p => { p.hidden = kind !== 'all' && p.dataset.kind !== kind; });
    });
}
