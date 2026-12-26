/**
 * The word of the day, on a slip of paper. It opens on the day's word, the same for
 * everyone, and each click tears to another until all of them have been shown.
 */

import data from './data.js';
import { $, esc } from './dom.js';

const LANGUAGES = { en: 'English', fr: 'français' };

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let deck = [];
let index = 0;

function page() {
    const { word, gloss, lang } = deck[index];
    const { today, more } = data.hero.wordLabel;
    return `
        <span class="word-slip-label">${index ? more : today}</span>
        <span class="word-slip-word" lang="${lang}">${esc(word)}</span>
        <span class="word-slip-gloss">${esc(gloss)}</span>
        <span class="word-slip-lang">${LANGUAGES[lang]}</span>`;
}

function shuffled(list) {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
}

export function wordSlip() {
    // Counts the visitor's own calendar days, so the word changes at their midnight
    const now = new Date();
    const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
    const today = data.words[day % data.words.length];
    deck = [today, ...shuffled(data.words.filter(w => w !== today))];
    index = 0;
    return `<button type="button" class="word-slip" title="Click for another"><span class="word-slip-page" aria-live="polite">${page()}</span></button>`;
}

export function nextWord(slip) {
    const current = $('.word-slip-page', slip);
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
    current.innerHTML = page();
}
