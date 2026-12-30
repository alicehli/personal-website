Come visit me here! 
https://www.alicehli.com/

## What a project here is

Every project on [/projects](https://www.alicehli.com/projects) passes five tests:

1. It's an object, not an app: a card, a wheel, a jar.
2. It's about someone.
3. The visitor joins in.
4. It's made from my lists.
5. It ships in a week.

## What search engines see

The scripts build the nav, hero, bookshelf, projects and trips in the browser, so `node build-pages.mjs` writes the same markup into the HTML, along with each page's title, description, canonical, Open Graph and JSON-LD tags, `robots.txt` and `sitemap.xml`. Run it after changing `js/data.js` or `data/books.json` and commit what it writes; `node --test` fails while a page is out of date. Titles and descriptions live in `PAGES` in `build-pages.mjs`. The link preview image is `images/og.jpg` (1200x630), a screenshot of the home page.

## Wat-do Jar

[/wat-do](https://www.alicehli.com/wat-do) shakes out one paper slip at a time. The slips are my Obsidian note plus `data/jar-more.md`. After changing either one, rebuild `data/jar.json` (needs Node 24.2 or later):

```
node scripts/sync-jar.mjs "<path to the NoThInG tO dO Ideas note>"
```

Everything in the note goes on the site, except indented bullets and any sentence with an Obsidian link. A new heading needs a label and a colour in `jar.categories` in `js/data.js`. The script never writes to the note.

The art is a stand-in. To swap in a drawing, replace its file in `images/jar/` and keep its `viewBox`:

- `jar.svg`: the glass, see-through in the middle, because the slips sit behind it (`0 0 240 350`)
- `lid.svg`: the lid on its own, so it can pop off (`0 0 144 34`)
- `label.svg`: the "wat do?" label, with the words as paths, not text (`0 0 100 50`)
- `slip.svg`: one blank slip on white paper, which code tints and writes on (`0 0 420 260`)

## Jar on your phone

[/api/jar-wallpaper](https://www.alicehli.com/api/jar-wallpaper) draws a random slip above the jar as a 1080x2340 phone wallpaper, with the top third clear for the clock. Every fetch is a new draw. New slips show up after the usual sync and push. `node --test` draws one too, so run `npm install` first.

iPhone, in the Shortcuts app:

1. Make a Shortcut called "Next slip" with two actions: "Get Contents of URL" with `https://www.alicehli.com/api/jar-wallpaper`, then "Set Wallpaper" for the Lock Screen, with the preview off.
2. Add it to the Home Screen, to tap for the next slip.
3. In Automation, add a Time of Day automation at 6:00 that runs "Next slip" without asking.

"Set Wallpaper" sometimes fails on iOS 18 and later. Running it again often works.

Android, in [KLWP](https://play.google.com/store/apps/details?id=org.kustom.wallpaper):

1. Add a text global called `bmp` that holds `https://www.alicehli.com/api/jar-wallpaper`.
2. Add a full-screen Image whose Bitmap is the formula `$gv(bmp)$`.
3. In Flows, add a flow with a Manual trigger, a formula action `https://www.alicehli.com/api/jar-wallpaper?n=$df(S)$`, and an action that stores the result in `bmp`.
4. On the Image's Touch tab, add a "Trigger flow" action that picks the flow. Each tap then draws a new slip.

## Blind Date with a Book

[/book-date](https://www.alicehli.com/book-date) lays out four of my four- and five-star books in brown paper, each with three vibe terms on it. Pick one, pull the twine and rip the paper to see which book it is. The tags sort the parcels by kind, and "Four more" lays out new ones.

The terms are each book's `vibes` in `data/books.json`. I edit them there by hand: three per book, 18 characters at most, and none that share a word with the title or author. They're moods and feelings, not places, plots or subjects, so the book stays a surprise. Each book's `category` is `fiction`, `memoir` or `nonfiction`; poetry counts as fiction. A book missing either is never wrapped.

- `node build-books.mjs export.csv` keeps both and lists any new favourites that need them.
- `node --test` names every book with a missing category, or with vibes that are missing or give it away.

The art is a stand-in. To swap in a drawing, replace its file in `images/blind-date/` and keep its `viewBox` (`0 0 260 360` for both):

- `parcel.svg`: the wrapped book, with the lower left clear, because code writes the words there
- `twine.svg`: the twine on its own, so it can slide off. It crosses at the top right and is see-through everywhere else
