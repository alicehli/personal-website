#!/usr/bin/env node
// Pulls my Goodreads "read" shelf from its RSS feed (the API is gone) and writes
// data/books.json for the homepage bookshelf. Covers are saved locally under
// images/book-covers/goodreads/ so the page doesn't depend on Goodreads' CDN,
// and so the browser can read their colours for the spines.
//
// Usage: node build-books.mjs                 (fetches the live feed)
//        node build-books.mjs feed1.xml ...   (uses feed pages saved earlier,
//                                              e.g. when Goodreads is down)
//        node build-books.mjs export.csv      (uses a Goodreads library export,
//                                              My Books > Import/Export; the RSS
//                                              feed has 404'd since Nov 2026)
//
// The export blanks or resets "Date Read" for rereads, so a book already on the
// shelf keeps the later of its old date and the export's.

import { mkdir, writeFile, readFile, access, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

const FEED = 'https://www.goodreads.com/review/list_rss/146347228';
const SINCE = '2023-01-01';         // first day shown on the shelf
const COVER_DIR = 'images/book-covers/goodreads';
const PER_PAGE = 200;               // the feed's maximum
const COVER_MAX = 300;              // px on the longest side; spines only need a few colours
// Goodreads answers 404 to Node's default User-Agent
const HEADERS = { 'User-Agent': 'Mozilla/5.0 (personal site book sync)' };

const field = (item, tag) => {
    const m = item.match(new RegExp(`<${tag}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`));
    return m ? m[1].trim() : '';
};

const decode = s => s
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>');

const isoDate = s => (s ? new Date(s).toISOString().slice(0, 10) : '');

async function fetchShelf(shelf) {
    const items = [];
    for (let page = 1; ; page++) {
        const res = await fetch(`${FEED}?shelf=${shelf}&per_page=${PER_PAGE}&page=${page}`, { headers: HEADERS });
        if (!res.ok) throw new Error(`Goodreads returned ${res.status} for page ${page}`);
        const pageItems = (await res.text()).match(/<item>[\s\S]*?<\/item>/g) || [];
        items.push(...pageItems);
        if (pageItems.length < PER_PAGE) return items;
    }
}

// Spine colour for a cover: shrink it to a few pixels with sips, average them,
// and lean toward the most saturated pixel so busy covers don't all turn brown
async function spineColor(path) {
    const tmp = `${path}.bmp`;
    execFileSync('sips', ['-z', '6', '4', '-s', 'format', 'bmp', path, '--out', tmp], { stdio: 'ignore' });
    const bmp = await readFile(tmp);
    await rm(tmp);
    const start = bmp.readUInt32LE(10);
    const bytesPerPixel = bmp.readUInt16LE(28) / 8;
    const pixels = [];
    for (let i = start; i + 2 < bmp.length; i += bytesPerPixel) {
        pixels.push([bmp[i + 2], bmp[i + 1], bmp[i]]);   // stored as BGR(A)
    }
    const avg = [0, 1, 2].map(c => pixels.reduce((s, p) => s + p[c], 0) / pixels.length);
    const sat = p => Math.max(...p) - Math.min(...p);
    const vivid = pixels.reduce((a, b) => (sat(b) > sat(a) ? b : a));
    const rgb = sat(vivid) > 90 ? avg.map((v, c) => v * 0.45 + vivid[c] * 0.55) : avg;
    const hex = '#' + rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
    const light = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2] > 150;
    return { color: hex, ink: light ? '#1a1a1a' : '#fafafa' };
}

const exists = path => access(path).then(() => true, () => false);

async function saveCover(id, getUrl) {
    const path = `${COVER_DIR}/${id}.jpg`;
    if (!(await exists(path))) {
        const url = await getUrl();
        if (!url || url.includes('nophoto')) return '';
        const res = await fetch(url, { headers: HEADERS });
        if (!res.ok) return '';
        await writeFile(path, Buffer.from(await res.arrayBuffer()));
        // Some covers come back full size; shrink them the same way build-photos.sh does (macOS sips)
        execFileSync('sips', ['-Z', String(COVER_MAX), path], { stdio: 'ignore' });
    }
    return `/${path}`;
}

// RFC 4180 CSV: quoted fields can hold commas, doubled quotes and newlines
function parseCsv(text) {
    const rows = [];
    let row = [], field = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (quoted) {
            if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
            else if (c === '"') quoted = false;
            else field += c;
        } else if (c === '"') quoted = true;
        else if (c === ',') { row.push(field); field = ''; }
        else if (c === '\n' || c === '\r') {
            if (c === '\r' && text[i + 1] === '\n') i++;
            row.push(field); rows.push(row); row = []; field = '';
        } else field += c;
    }
    if (field || row.length) { row.push(field); rows.push(row); }
    const [header, ...body] = rows;
    return body.filter(r => r.length > 1).map(r => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ''])));
}

// The export has no cover URLs. Try the book page's og:image (Goodreads often answers
// scripts with a 202 bot challenge instead), then Open Library by ISBN.
async function coverUrl(id, isbns) {
    const res = await fetch(`https://www.goodreads.com/book/show/${id}`, { headers: HEADERS });
    const m = res.ok && (await res.text()).match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/);
    if (m) return m[1];
    for (const isbn of isbns) {
        const url = `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`;
        if ((await fetch(url, { method: 'HEAD' })).ok) return url;
    }
    return '';
}

const isbn = s => s.replace(/[="]/g, '');   // the export writes ISBNs as ="978..." 

// Normalise both sources to the same shape
async function rowsFromFeeds(files) {
    const xmls = files.length
        ? await Promise.all(files.map(f => readFile(f, 'utf8')))
        : null;
    const items = xmls ? xmls.flatMap(xml => xml.match(/<item>[\s\S]*?<\/item>/g) || []) : await fetchShelf('read');
    return items.map(item => ({
        id: field(item, 'book_id'),
        title: decode(field(item, 'title')),
        author: decode(field(item, 'author_name')),
        rating: parseFloat(field(item, 'user_rating')) || 0,
        read: isoDate(field(item, 'user_read_at')),
        pages: parseInt(field(item, 'num_pages'), 10),
        coverUrl: () => field(item, 'book_large_image_url'),
    }));
}

async function rowsFromCsv(file) {
    return parseCsv(await readFile(file, 'utf8'))
        .filter(r => r['Exclusive Shelf'] === 'read')
        .map(r => ({
            id: r['Book Id'],
            title: r.Title,
            author: r.Author,
            rating: parseFloat(r['My Rating']) || 0,
            read: r['Date Read'].replaceAll('/', '-'),
            pages: parseInt(r['Number of Pages'], 10),
            coverUrl: () => coverUrl(r['Book Id'], [isbn(r.ISBN13), isbn(r.ISBN)].filter(Boolean)),
        }));
}

const args = process.argv.slice(2);
const csv = args.find(f => f.endsWith('.csv'));
const rows = csv ? await rowsFromCsv(csv) : await rowsFromFeeds(args);
const previous = new Map(
    JSON.parse(await readFile('data/books.json', 'utf8').catch(() => '[]')).map(b => [b.id, b]),
);
await mkdir(COVER_DIR, { recursive: true });
await mkdir('data', { recursive: true });

let undated = 0;
const books = [];
for (const row of rows) {
    const old = previous.get(row.id)?.read || '';
    const read = row.read > old ? row.read : old;
    if (!read) { undated++; continue; }
    if (read < SINCE) continue;

    const { id, pages } = row;
    const cover = await saveCover(id, row.coverUrl);
    books.push({
        id,
        title: row.title.replace(/\s*\([^)]*#[^)]*\)$/, ''),   // drop "(Series, #2)"
        author: row.author.replace(/\s+/g, ' '),
        rating: row.rating,
        read,
        pages: Number.isFinite(pages) ? pages : null,
        cover,
        ...(cover ? await spineColor(cover.slice(1)) : { color: '#8a8a8a', ink: '#fafafa' }),
        url: `https://www.goodreads.com/book/show/${id}`,
    });
}

books.sort((a, b) => a.read.localeCompare(b.read));
await writeFile('data/books.json', JSON.stringify(books, null, 2) + '\n');

const perYear = Object.entries(Object.groupBy(books, b => b.read.slice(0, 4)))
    .map(([year, list]) => `${year}: ${list.length}`).join(', ');
console.log(`Wrote ${books.length} books (${perYear}).`);
if (undated) console.log(`Skipped ${undated} books with no "date read" on Goodreads.`);
