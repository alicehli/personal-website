#!/usr/bin/env node
// Writes into each page's HTML what search engines and link previews read: the head
// (title, description, canonical, Open Graph, Twitter, JSON-LD) and the markup the
// scripts would otherwise only build in the browser (nav, hero, bookshelf, projects,
// trips). Also writes robots.txt and sitemap.xml.
//
// Usage: node build-pages.mjs   (run it after changing js/data.js or data/books.json,
// and commit what it writes; `node --test` fails while the pages are out of date)
//
// Each part goes between <!-- build:name --> and <!-- /build:name --> in the page.
// The scripts still render the same markup on load and bind it, so nothing changes
// for visitors.

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import data from './js/data.js';
import { navMarkup } from './js/nav.js';
import { heroMarkup } from './js/home.js';
import { shelfMarkup } from './js/shelf.js';
import { projectsMarkup } from './js/projects.js';
import { tripsMarkup } from './js/photography.js';
import { esc } from './js/dom.js';

export const SITE = 'https://www.alicehli.com';
const NAME = 'Alice Li';
const IMAGE = { path: '/images/og.jpg', width: 1200, height: 630, alt: 'Alice Li’s little corner of the internet' };
const ROOT = fileURLToPath(new URL('.', import.meta.url));

const linkedIn = data.contactLinks.find(l => l.label === 'LinkedIn').href;
const profiles = data.contactLinks.filter(l => l.href).map(l => l.href);

// Only what the home page itself says
const person = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: `${SITE}/`,
    mainEntity: {
        '@type': 'Person',
        name: NAME,
        url: `${SITE}/`,
        jobTitle: 'Software Engineer',
        homeLocation: { '@type': 'Place', name: 'New York, NY' },
        alumniOf: [
            { '@type': 'CollegeOrUniversity', name: 'University of British Columbia', sameAs: 'https://www.ubc.ca' },
            { '@type': 'CollegeOrUniversity', name: 'Sciences Po', sameAs: 'https://www.sciencespo.fr' },
        ],
        sameAs: [linkedIn, ...profiles.filter(href => href !== linkedIn)],
    },
};

// Every page the build writes: its file, path, head and the parts it fills
export const PAGES = [
    {
        file: 'index.html', path: '/',
        title: 'Alice Li | Software Engineer',
        description: 'Alice Li is a software engineer in NYC, originally from Vancouver. She studied Computer Science and International Business at UBC and Politics and Government at Sciences Po, and builds playful projects about books and goals.',
        jsonLd: person,
        parts: books => ({
            ...Object.fromEntries(Object.entries(heroMarkup()).map(([selector, html]) => [selector.slice(1), html])),
            bookshelf: shelfMarkup(books),
        }),
    },
    {
        file: 'projects/index.html', path: '/projects',
        title: 'Projects | Alice Li',
        description: `Little things Alice Li has made for fun: ${data.projects.map(p => p.title).join(', ')}.`,
        parts: () => ({ projects: projectsMarkup() }),
    },
    {
        file: 'photography/index.html', path: '/photography',
        title: 'Photography | Alice Li',
        description: `Photos from Alice Li’s trips: ${data.photoTrips.map(t => `${t.title} ${t.year}`).join(', ')}.`,
        parts: () => ({ trips: tripsMarkup() }),
    },
    {
        file: 'writing/index.html', path: '/writing',
        title: 'Writing | Alice Li',
        description: 'Thoughts, essays and more by Alice Li.',
    },
    {
        file: 'wat-do/index.html', path: '/wat-do',
        title: 'Wat-do Jar | Alice Li',
        description: 'Bored? Shake Alice Li’s jar and pull out a slip of something to do.',
    },
    {
        file: 'book-date/index.html', path: '/book-date',
        title: 'Blind Date with a Book | Alice Li',
        description: 'Unwrap one of Alice Li’s favourite books knowing only three words about it.',
    },
    // The gallery's title comes from its ?trip=, and the essay is noindex: nav only
    { file: 'gallery/index.html', path: '/gallery', noHead: true },
    { file: 'writing/design-of-everyday-germany/index.html', path: '/writing/design-of-everyday-germany', noHead: true },
];

function headMarkup(page, indent) {
    const url = `${SITE}${page.path}`;
    const tags = [
        `<title>${esc(page.title)}</title>`,
        `<meta name="description" content="${esc(page.description)}" />`,
        `<link rel="canonical" href="${url}" />`,
        `<meta property="og:type" content="${page.path === '/' ? 'profile' : 'website'}" />`,
        `<meta property="og:site_name" content="${NAME}" />`,
        `<meta property="og:title" content="${esc(page.title)}" />`,
        `<meta property="og:description" content="${esc(page.description)}" />`,
        `<meta property="og:url" content="${url}" />`,
        `<meta property="og:image" content="${SITE}${IMAGE.path}" />`,
        `<meta property="og:image:width" content="${IMAGE.width}" />`,
        `<meta property="og:image:height" content="${IMAGE.height}" />`,
        `<meta property="og:image:alt" content="${esc(IMAGE.alt)}" />`,
        `<meta name="twitter:card" content="summary_large_image" />`,
        `<meta name="twitter:title" content="${esc(page.title)}" />`,
        `<meta name="twitter:description" content="${esc(page.description)}" />`,
        `<meta name="twitter:image" content="${SITE}${IMAGE.path}" />`,
    ];
    if (page.jsonLd) tags.push(`<script type="application/ld+json">${JSON.stringify(page.jsonLd).replace(/</g, '\\u003c')}</script>`);
    return `\n${tags.map(t => indent + t).join('\n')}\n${indent}`;
}

// Puts `html` between the page's markers for `name`, which must be there exactly once
function fill(source, name, html, file) {
    const open = `<!-- build:${name} -->`, close = `<!-- /build:${name} -->`;
    const start = source.indexOf(open), end = source.indexOf(close);
    if (start < 0 || end < start || source.indexOf(open, start + 1) >= 0) throw new Error(`${file}: needs one ${open} … ${close}`);
    return source.slice(0, start + open.length) + html + source.slice(end);
}

// Every file the build writes, by path, with what it should hold
export async function render() {
    const books = JSON.parse(await readFile(`${ROOT}data/books.json`, 'utf8'));
    const out = {};
    for (const page of PAGES) {
        let html = await readFile(ROOT + page.file, 'utf8');
        html = fill(html, 'nav', navMarkup(page.path), page.file);
        if (!page.noHead) {
            const indent = html.match(/^( *)<!-- build:head -->/m)?.[1] ?? '';
            html = fill(html, 'head', headMarkup(page, indent), page.file);
        }
        for (const [name, markup] of Object.entries(page.parts?.(books) ?? {})) html = fill(html, name, markup, page.file);
        out[page.file] = html;
    }
    const indexed = PAGES.filter(p => !p.noHead);
    out['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${indexed.map(p => `  <url><loc>${SITE}${p.path}</loc></url>`).join('\n')}
</urlset>
`;
    out['robots.txt'] = `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`;
    return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    for (const [file, content] of Object.entries(await render())) await writeFile(ROOT + file, content);
    console.log('Wrote', PAGES.length, 'pages, sitemap.xml and robots.txt');
}
