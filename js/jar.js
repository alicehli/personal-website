/**
 * Nothing-to-do Jar: shaking it pops the lid and unfolds a paper slip with something to do.
 * The slips come from data/jar.json (written by scripts/sync-jar.mjs).
 */

import data from './data.js';
import { $, esc } from './dom.js';

// The slip comes out near the end of the 0.6s wobble; the lid goes back once it's out
const SLIP_OUT_MS = 450;
const SHAKE_MS = 800;

// Past this many characters the writing gets smaller, so it stays on the paper
const LONG_SLIP = 110;

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const { categories } = data.jar;

// Scattered by index rather than at random, so the jar looks the same on every page
function folded() {
    const colors = Object.values(categories).map(c => c.color);
    return Array.from({ length: 22 }, (_, i) => {
        const x = 34 + (i * 37) % 144;
        const y = 214 + (i * 53) % 100;
        const turn = (i * 47) % 60 - 30;
        return `<rect x="${x}" y="${y}" width="30" height="12" rx="1" fill="${colors[i % colors.length]}" stroke="#00000030" transform="rotate(${turn} ${x + 15} ${y + 6})" />`;
    }).join('');
}

// The jar as a picture, shared with the projects page
export const jarPieces = () => `
    <span class="jar">
        <svg class="jar-slips" viewBox="0 0 240 350" aria-hidden="true">${folded()}</svg>
        <img class="jar-glass" src="/images/jar/jar.svg" alt="" />
        <img class="jar-label" src="/images/jar/label.svg" alt="" />
        <img class="jar-lid" src="/images/jar/lid.svg" alt="" />
    </span>
`;

function slipMarkup({ category, text }) {
    const { label, color } = categories[category];
    return `
        <div class="jar-slip" style="--paper: ${color}">
            <span class="jar-slip-category">${esc(label)}</span>
            <span class="jar-slip-text${text.length > LONG_SLIP ? ' long' : ''}">${esc(text)}</span>
        </div>`;
}

export async function renderJar() {
    const page = $('.jar-page');
    if (!page) return;

    let slips;
    try {
        const res = await fetch('/data/jar.json');
        if (!res.ok) throw new Error(`jar.json: ${res.status}`);
        slips = await res.json();
    } catch {
        page.innerHTML = '<p class="placeholder">Couldn\'t open the jar</p>';
        return;
    }

    page.innerHTML = `
        <button type="button" class="jar-shaker" aria-label="Shake the jar">${jarPieces()}</button>
        <div class="jar-out">
            <div class="jar-slip-space" aria-live="polite"></div>
            <button type="button" class="jar-button">Shake the jar</button>
        </div>`;

    const jar = $('.jar-shaker', page);
    const space = $('.jar-slip-space', page);
    let last;
    let shaking = false;

    function takeSlip() {
        const others = slips.filter(slip => slip !== last);
        last = others[Math.floor(Math.random() * others.length)];
        space.innerHTML = slipMarkup(last);
    }

    function shake() {
        if (shaking) return;
        if (reducedMotion.matches) {
            takeSlip();
            return;
        }
        shaking = true;
        jar.classList.add('shaking');
        setTimeout(takeSlip, SLIP_OUT_MS);
        setTimeout(() => {
            jar.classList.remove('shaking');
            shaking = false;
        }, SHAKE_MS);
    }

    jar.addEventListener('click', shake);
    $('.jar-button', page).addEventListener('click', shake);
}
