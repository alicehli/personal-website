// The HTML on disk must be what build-pages.mjs writes, or search engines and link
// previews see stale text
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { render } from '../build-pages.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

test('pages, sitemap.xml and robots.txt are up to date (run node build-pages.mjs)', async () => {
    for (const [file, content] of Object.entries(await render())) {
        assert.equal(await readFile(ROOT + file, 'utf8'), content, `${file} is out of date`);
    }
});
