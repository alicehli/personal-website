/**
 * The rules for a book's vibe words, and which book is wrapped next. No imports, because
 * the blind date page, build-books.mjs and scripts/vibes.test.mjs all load this file.
 */

const FAVOURITE_RATING = 4;
const VIBES_PER_BOOK = 3;
const MAX_VIBE_LENGTH = 18;   // a longer one would run under the parcel's twine

// Three-letter title words too common to give a book away
const COMMON_WORDS = new Set([
    'the', 'and', 'for', 'but', 'not', 'you', 'are', 'how', 'who', 'why', 'its', 'was', 'our', 'all', 'one',
    'his', 'her', 'any', 'can', 'out', 'see', 'man', 'new', 'way', 'day',
]);

// Plain lowercase words, so "Moscow's" and "Moscow" match
export const words = text => text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(/[^\p{L}]+/u)
    .filter(Boolean)
    .map(word => (word.length >= 5 ? word.replace(/s$/, '') : word));

function giveawayWords({ title, author }) {
    const fromTitle = words(title).filter(word => word.length >= 4 || (word.length === 3 && !COMMON_WORDS.has(word)));
    const fromAuthor = words(author).filter(word => word.length >= 2);
    return new Set([...fromTitle, ...fromAuthor]);
}

const isFavourite = book => book.rating >= FAVOURITE_RATING;
const hasVibes = book => Boolean(book.vibes?.length);

// What stops a book being wrapped, one message per problem
export function vibeProblems(book) {
    const problems = [];
    if (!book.cover) problems.push('no cover');
    if (!hasVibes(book)) {
        problems.push('no vibes');
    } else {
        if (book.vibes.length !== VIBES_PER_BOOK) problems.push(`has ${book.vibes.length} vibes, needs ${VIBES_PER_BOOK}`);
        const giveaways = giveawayWords(book);
        book.vibes.forEach((vibe, i) => {
            if (!vibe.trim()) problems.push(`vibe ${i + 1} is empty`);
            if (vibe.length > MAX_VIBE_LENGTH) problems.push(`"${vibe}" is longer than ${MAX_VIBE_LENGTH} characters`);
            const giveaway = words(vibe).find(word => giveaways.has(word));
            if (giveaway) problems.push(`"${vibe}" gives away the title or author (${giveaway})`);
        });
    }
    return problems.map(problem => `${book.id} ${book.title}: ${problem}`);
}

export const needsVibes = books => books.filter(book => isFavourite(book) && !hasVibes(book));

export const isWrappable = book => isFavourite(book) && vibeProblems(book).length === 0;

// Picks a book not in `seen` (ids, oldest first). Once all are seen it starts over,
// leaving out only the last one shown. Returns the new `seen` along with the book.
export function nextDate(pool, seen) {
    const known = seen.filter(id => pool.some(book => book.id === id));
    const unseen = pool.filter(book => !known.includes(book.id));
    const startOver = unseen.length === 0;
    const others = pool.filter(book => book.id !== known.at(-1));
    const choices = startOver ? (others.length ? others : pool) : unseen;
    const book = choices[Math.floor(Math.random() * choices.length)];
    return { book, seen: startOver ? [book.id] : [...known, book.id] };
}
