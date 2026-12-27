#!/usr/bin/env node
// Turns a Goodreads library export (My Books > Import/Export) into two files:
//   data/library.json  every book on every shelf; the book galaxy reads it from alicehli.com
//   data/books.json    the homepage bookshelf, cut from the same list
// Covers are saved locally under images/book-covers/goodreads/ so the page doesn't
// depend on Goodreads' CDN, and so the browser can read their colours for the spines.
//
// Usage: node build-books.mjs export.csv
//
// The export blanks or resets "Date Read" for rereads, so a book already on the
// shelf keeps the later of its old date and the export's. Vibes and categories are
// written by hand in data/books.json, so each book keeps its own.

import { mkdir, writeFile, readFile, access, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { needsWords } from './js/vibes.js';

const SINCE = '2023-01-01';         // first day shown on the shelf
const COVER_DIR = 'images/book-covers/goodreads';
const COVER_MAX = 300;              // px on the longest side; spines only need a few colours
// Goodreads answers 404 to Node's default User-Agent
const HEADERS = { 'User-Agent': 'Mozilla/5.0 (personal site book sync)' };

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

// Match only real tags: a review can contain a bare "<" ("<10 early employees")
const plain = html => html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?blockquote[^>]*>/gi, '\n\n')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/[^\S\n]*\n[^\S\n]*/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

const isbn = s => s.replace(/[="]/g, '');   // the export writes ISBNs as ="978..." 

const [csv] = process.argv.slice(2);
if (!csv) {
    console.error('Usage: node build-books.mjs export.csv');
    process.exit(1);
}
const previous = new Map(
    JSON.parse(await readFile('data/books.json', 'utf8').catch(() => '[]')).map(b => [b.id, b]),
);

// In export order: the shelf's sort is stable, so same-day books keep this order
const rows = parseCsv(await readFile(csv, 'utf8')).map(r => {
    const id = r['Book Id'];
    const date = r['Date Read'].replaceAll('/', '-');
    const old = previous.get(id)?.read || '';
    const pages = parseInt(r['Number of Pages'], 10);
    return {
        isbn10: isbn(r.ISBN),
        book: {
            id,
            title: r.Title,
            author: r.Author.replace(/\s+/g, ' '),
            rating: parseFloat(r['My Rating']) || 0,
            read: date > old ? date : old,
            shelves: r.Bookshelves.split(',').map(s => s.trim()).filter(Boolean),
            exclusiveShelf: r['Exclusive Shelf'],
            pages: Number.isFinite(pages) ? pages : null,
            isbn13: isbn(r.ISBN13),
            review: r['My Review'].trim(),
        },
    };
});
await mkdir(COVER_DIR, { recursive: true });

let undated = 0;
const books = [];
for (const { book, isbn10 } of rows) {
    if (book.exclusiveShelf !== 'read') continue;
    if (!book.read) { undated++; continue; }
    if (book.read < SINCE) continue;
    const { category, vibes } = previous.get(book.id) ?? {};
    const cover = await saveCover(book.id, () => coverUrl(book.id, [book.isbn13, isbn10].filter(Boolean)));
    books.push({
        id: book.id,
        title: book.title.replace(/\s*\([^)]*#[^)]*\)$/, ''),   // drop "(Series, #2)"
        author: book.author,
        rating: book.rating,
        read: book.read,
        pages: book.pages,
        cover,
        ...(cover ? await spineColor(cover.slice(1)) : { color: '#8a8a8a', ink: '#fafafa' }),
        url: `https://www.goodreads.com/book/show/${book.id}`,
        ...(category && { category }),
        ...(vibes && { vibes }),
        ...(book.review && { review: plain(book.review) }),
    });
}
books.sort((a, b) => a.read.localeCompare(b.read));
const library = rows.map(r => r.book).sort((a, b) => a.id - b.id);
await writeFile('data/library.json', JSON.stringify(library, null, 2) + '\n');
await writeFile('data/books.json', JSON.stringify(books, null, 2) + '\n');

const perYear = Object.entries(Object.groupBy(books, b => b.read.slice(0, 4)))
    .map(([year, list]) => `${year}: ${list.length}`).join(', ');
console.log(`Wrote ${library.length} books to data/library.json.`);
console.log(`Wrote ${books.length} books to data/books.json (${perYear}).`);
if (undated) console.log(`Skipped ${undated} books with no "date read" on Goodreads.`);
console.log("Next: commit and push these files, then press Sync in the book galaxy (npm run dev in ~/dev/bookgraph).");

const unwritten = needsWords(books);
if (unwritten.length) {
    console.log(`${unwritten.length} four- or five-star ${unwritten.length === 1 ? 'book needs' : 'books need'} a category and vibes in data/books.json:`);
    for (const { id, title, author } of unwritten) console.log(`  ${id}  ${title} — ${author}`);
}
