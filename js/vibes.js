/**
 * The rules for a book's vibe words and category, and which books are laid out next. No imports, because
 * the blind date page, build-books.mjs and scripts/vibes.test.mjs all load this file.
 */

// Each favourite's `category` in data/books.json, with the tag it shows under
export const CATEGORIES = { fiction: 'Fiction', memoir: 'Memoir', nonfiction: 'Nonfiction' };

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
    if (!book.category) problems.push('no category');
    else if (!Object.hasOwn(CATEGORIES, book.category)) problems.push(`unknown category "${book.category}"`);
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

// Favourites still missing a hand-written field
export const needsWords = books => books.filter(book => isFavourite(book) && !(hasVibes(book) && book.category));

export const isWrappable = book => isFavourite(book) && vibeProblems(book).length === 0;

const shuffled = list => list
    .map(item => ({ item, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item);

// Picks up to `count` books to lay out, given the ids already `seen` (laid out, oldest first)
// and `opened`. Passed-over books come back once the rest of the pool has been seen, and opened
// ones only when nothing else is left. Returns the new `seen` and `opened` along with the books.
export function dealBooks(pool, { seen, opened }, count) {
    const inPool = id => pool.some(book => book.id === id);
    if (pool.every(book => opened.includes(book.id))) opened = opened.filter(id => !inPool(id));
    const unopened = pool.filter(book => !opened.includes(book.id));
    let choices = unopened.filter(book => !seen.includes(book.id));
    if (!choices.length) {
        const justSeen = seen.filter(inPool).slice(-count);
        const others = unopened.filter(book => !justSeen.includes(book.id));
        choices = others.length >= count ? others : unopened;
        seen = seen.filter(id => !inPool(id));
    }
    const books = shuffled(choices).slice(0, count);
    return { books, seen: [...seen, ...books.map(book => book.id)], opened };
}
