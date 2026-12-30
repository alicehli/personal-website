/**
 * GET /api/jar-wallpaper: one random slip from the Wat-do Jar, drawn as a phone wallpaper.
 */

import { readFileSync } from 'node:fs';
import { ImageResponse } from '@vercel/og';
import { pileSlips, seeded, slipFace } from '../js/jar-model.js';

const WIDTH = 1080;
const HEIGHT = 2340;
const FOLDED = 22;

// The phone's clock covers the top 780px, so nothing is drawn there
const CARD = { left: 90, top: 830, width: 900, height: 440 };
const JAR = { left: 240, top: 1290, width: 600, height: 875 };

const read = (path, encoding) => readFileSync(new URL(`../${path}`, import.meta.url), encoding);
const svgUrl = svg => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

const box = (style, children) => ({ type: 'div', props: { style: { display: 'flex', ...style }, children } });

const picture = (svg, { left, top, width, height }, transform) => ({
    type: 'img',
    props: { src: svgUrl(svg), width, height, style: { position: 'absolute', left, top, width, height, ...(transform && { transform }) } },
});

function heapSvg() {
    const rects = pileSlips(seeded(1), FOLDED).map(({ x, y, turn, color }) =>
        `<rect x="-15" y="-6" width="30" height="12" rx="1" fill="${color}" stroke="#000" stroke-opacity=".19" transform="translate(${x} ${y}) rotate(${turn})"/>`
    ).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 350">${rects}</svg>`;
}

// The same places as .jar-label and .jar-lid in styles.css; the heights come from each file's viewBox
const LABEL = { left: JAR.left + JAR.width * 0.29, top: JAR.top + JAR.height * 0.44, width: JAR.width * 0.42, height: JAR.width * 0.42 * 50 / 100 };
const LID = { left: JAR.left + JAR.width * 0.2, top: JAR.top + JAR.height * 0.01, width: JAR.width * 0.6, height: JAR.width * 0.6 * 34 / 144 };

function card(slip) {
    const { label, color, long } = slipFace(slip);
    return box({
        position: 'absolute',
        ...CARD,
        boxSizing: 'border-box',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '30px 48px',
        borderRadius: 10,
        background: color,
        color: '#2a2420',
        boxShadow: '0 20px 40px rgba(0,0,0,.35)',
        transform: 'rotate(-2deg)',
    }, [
        box({ marginBottom: 14, fontFamily: 'Inter', fontWeight: 600, fontSize: 34, lineHeight: 1.2, opacity: 0.75 }, label),
        box({ fontFamily: 'Caveat', fontWeight: 500, fontSize: long ? 54 : 68, lineHeight: 1.1 }, slip.text),
    ]);
}

export async function GET() {
    try {
        const slips = JSON.parse(read('data/jar.json', 'utf8'));
        const slip = slips[Math.floor(Math.random() * slips.length)];
        const tree = box({ position: 'relative', width: '100%', height: '100%', background: '#1f1a24' }, [
            picture(heapSvg(), JAR),
            picture(read('images/jar/jar.svg'), JAR),
            picture(read('images/jar/label.svg'), LABEL, 'rotate(-3deg)'),
            picture(read('images/jar/lid.svg'), LID),
            card(slip),
        ]);
        const image = new ImageResponse(tree, {
            width: WIDTH,
            height: HEIGHT,
            fonts: [
                { name: 'Inter', data: read('fonts/Inter-SemiBold.ttf'), weight: 600, style: 'normal' },
                { name: 'Caveat', data: read('fonts/Caveat-Medium.ttf'), weight: 500, style: 'normal' },
            ],
        });
        // ImageResponse adds no-store to its own year-long cache header, so the bytes go out in a new Response
        const png = await image.arrayBuffer();
        return new Response(png, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' } });
    } catch (error) {
        console.error(error);
        return new Response('Couldn\'t open the jar', { status: 500, headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' } });
    }
}
