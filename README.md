Come visit me here! 
https://www.alicehli.com/

## What a project here is

Every project on [/projects](https://www.alicehli.com/projects) passes five tests:

1. It's an object, not an app: a card, a wheel, a jar.
2. It's about someone.
3. The visitor joins in.
4. It's made from my lists.
5. It ships in a week.

## Nothing-to-do Jar

[/jar](https://www.alicehli.com/jar) shakes out one paper slip at a time. The slips are my Obsidian note plus `data/jar-more.md`. After changing either one, rebuild `data/jar.json` (needs Node 24.2 or later):

```
node scripts/sync-jar.mjs "<path to the NoThInG tO dO Ideas note>"
```

Everything in the note goes on the site, except indented bullets and any sentence with an Obsidian link. A new heading needs a label and a colour in `jar.categories` in `js/data.js`. The script never writes to the note.

The art is a stand-in. To swap in a drawing, replace its file in `images/jar/` and keep its `viewBox`:

- `jar.svg`: the glass, see-through in the middle, because the slips sit behind it (`0 0 240 350`)
- `lid.svg`: the lid on its own, so it can pop off (`0 0 144 34`)
- `label.svg`: the "nothing to do" label, with the words as paths, not text (`0 0 100 50`)
- `slip.svg`: one blank slip on white paper, which code tints and writes on (`0 0 420 260`)
