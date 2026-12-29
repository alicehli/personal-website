/**
 * The jar's heap of folded slips and the face of an open one. No DOM, so Node can load it.
 */

import data from './data.js';

/** @typedef {{ x: number, y: number, turn: number, color: string }} FoldedSlip  centre in jar.svg units, turn in degrees */
/** @typedef {{ label: string, color: string, long: boolean }} SlipFace */

// Past this many characters the writing gets smaller, so it stays on the paper
const LONG_SLIP = 110;

const { categories } = data.jar;
const colors = Object.values(categories).map(c => c.color);

/** A mulberry32 random number generator: the same seed always gives the same numbers in [0, 1). */
export function seeded(seed) {
    let state = seed;
    return () => {
        state = (state + 0x6D2B79F5) | 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const between = (random, min, max) => min + (max - min) * random();

/** @returns {FoldedSlip[]} */
export function pileSlips(random, count) {
    return Array.from({ length: count }, (_, i) => {
        // The power makes the heap thickest at the bottom
        const y = 324 - 66 * random() ** 1.6;
        // The jar's bottom corners are round, so the lowest slips keep further in
        const x = y > 300 ? between(random, 60, 180) : between(random, 44, 196);
        return { x, y, turn: between(random, -80, 80), color: colors[i % colors.length] };
    });
}

/** @returns {FoldedSlip[]} */
export function tossSlips(random, pile) {
    // Above 130 the glass narrows towards the neck
    return pile.map(slip => ({ ...slip, y: Math.max(130, slip.y - between(random, 30, 130)) }));
}

/** @returns {SlipFace} */
export function slipFace({ category, text }) {
    const { label, color } = categories[category];
    return { label, color, long: text.length > LONG_SLIP };
}
