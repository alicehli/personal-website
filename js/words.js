/**
 * The words I've collected, as slips of paper: the word of the day under the contact
 * icons (home.js) and the handful scattered on the photo pile (sheets.js).
 */

import { esc } from './dom.js';

const LANGUAGES = { en: 'English', fr: 'français' };

export const wordMarkup = ({ word, gloss, lang }) => `
    <span class="word-slip-lang">${LANGUAGES[lang]}</span>
    <span class="word-slip-text"><span class="word-slip-word" lang="${lang}">${esc(word)}</span><span class="word-slip-dot"> · </span>${esc(gloss)}</span>`;

export function shuffled(list) {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
}
