/**
 * Wat-do Jar: shaking it pops the lid and unfolds a paper slip with something to do.
 * The slips come from data/jar.json (written by scripts/sync-jar.mjs).
 */

import { $, esc, reducedMotion } from './dom.js';
import { pileSlips, seeded, slipFace, tossSlips } from './jar-model.js';

// The folded slips fly up for 0.25s, then fall for 0.55s, each starting up to FALL_STAGGER_MS late.
// The open slip comes out near the end of the 0.6s wobble; the lid goes back once the heap has settled
const FALL_MS = 300;
const FALL_STAGGER_MS = 120;
const SLIP_OUT_MS = 450;
const SHAKE_MS = 1000;

const FOLDED = 22;
const firstPile = () => pileSlips(seeded(1), FOLDED);

const spot = ({ x, y, turn }) => `translate(${x}px, ${y}px) rotate(${turn}deg)`;

// Each rect is centred on 0,0, so its transform puts its centre on the spot
const slipRects = pile => pile.map(slip =>
    `<rect class="jar-paper" x="-15" y="-6" width="30" height="12" rx="1" fill="${slip.color}" stroke="#00000030" style="transform: ${spot(slip)}" />`
).join('');

export const jarPieces = () => `
    <span class="jar">
        <svg class="jar-slips" viewBox="0 0 240 350" aria-hidden="true">${slipRects(firstPile())}</svg>
        <img class="jar-glass" src="/images/jar/jar.svg" alt="" />
        <img class="jar-label" src="/images/jar/label.svg" alt="" />
        <img class="jar-lid" src="/images/jar/lid.svg" alt="" />
    </span>
`;

function slipMarkup(slip) {
    const { label, color, long } = slipFace(slip);
    return `
        <div class="jar-slip" style="--paper: ${color}">
            <span class="jar-slip-category">${esc(label)}</span>
            <span class="jar-slip-text${long ? ' long' : ''}">${esc(slip.text)}</span>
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
    const heap = $('.jar-slips', jar);
    const papers = [...heap.children];
    let pile = firstPile();
    let last;
    let shaking = false;

    function takeSlip() {
        const others = slips.filter(slip => slip !== last);
        last = others[Math.floor(Math.random() * others.length)];
        space.innerHTML = slipMarkup(last);
    }

    function moveTo(spots) {
        papers.forEach((paper, i) => { paper.style.transform = spot(spots[i]); });
    }

    function restack() {
        const order = papers.map(paper => ({ paper, at: Math.random() })).sort((a, b) => a.at - b.at);
        heap.append(...order.map(({ paper }) => paper));
        // Without this reflow, re-appending cancels the fall and the slips jump to their new spots
        heap.getBoundingClientRect();
        pile = pileSlips(Math.random, FOLDED);
        moveTo(pile);
    }

    function fall() {
        heap.classList.add('falling');
        for (const paper of papers) paper.style.transitionDelay = `${Math.random() * FALL_STAGGER_MS}ms`;
        restack();
    }

    function shake() {
        if (shaking) return;
        if (reducedMotion.matches) {
            restack();
            takeSlip();
            return;
        }
        shaking = true;
        jar.classList.add('shaking');
        for (const paper of papers) paper.style.transitionDelay = '';
        moveTo(tossSlips(Math.random, pile));
        setTimeout(fall, FALL_MS);
        setTimeout(takeSlip, SLIP_OUT_MS);
        setTimeout(() => {
            jar.classList.remove('shaking');
            heap.classList.remove('falling');
            shaking = false;
        }, SHAKE_MS);
    }

    jar.addEventListener('click', shake);
    $('.jar-button', page).addEventListener('click', shake);
}
