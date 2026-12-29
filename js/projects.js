/**
 * Projects: each one is a thing left on the page that moves a little when you hover, with
 * its name and blurb underneath.
 */

import data from './data.js';
import { $, linkAttrs } from './dom.js';
import { jarPieces } from './jar.js';
import { parcelPieces } from './book-date.js';

// What each project looks like, by its `thing` in data.projects
const THINGS = {
    wrappedBook: () => `
        <span class="thing thing-book" aria-hidden="true">
            <span class="wrapped-page"><i></i><i></i><i></i><i></i></span>
            <span class="wrapped-cover">
                <span class="wrapped-title">Alice's<br />2026</span>
                <small>BOOKSHELF WRAPPED</small>
                <span class="wrapped-pile"><i></i><i></i><i></i></span>
            </span>
        </span>
    `,
    // The pen line through the middle row is drawn on hover
    bingoCard: () => `
        <span class="thing thing-card">
            <img src="/images/projects/bingo.jpg" alt="" />
            <svg class="card-pen" viewBox="0 0 816 1056" aria-hidden="true">
                <path pathLength="1" d="M34 566 C 170 548 290 574 420 556 S 660 570 786 548" />
            </svg>
        </span>
    `,
    coverWheel: ({ covers }) => `
        <span class="thing thing-wheel">
            <span class="wheel-pointer"></span>
            <span class="wheel" style="--count: ${covers.length}">
                ${covers.map((id, i) => `<img src="/images/book-covers/goodreads/${id}.jpg" alt="" style="--i: ${i}" />`).join('')}
                <span class="wheel-hub"></span>
            </span>
        </span>
    `,
    galaxyPolaroid: ({ caption }) => `
        <span class="thing thing-polaroid">
            <span class="polaroid-window"><img src="/images/projects/galaxy.jpg" alt="" /></span>
            <span class="polaroid-caption">${caption}</span>
        </span>
    `,
    jar: () => `<span class="thing thing-jar">${jarPieces()}</span>`,
    parcel: () => `<span class="thing thing-parcel">${parcelPieces(['a book', 'I loved', 'for you'])}</span>`,
};

export function renderProjects() {
    const list = $('.projects');
    if (!list) return;

    list.innerHTML = projectsMarkup();
}

export function projectsMarkup() {
    return data.projects.map(project => `
        <a ${linkAttrs(project.href)} class="project">
            <span class="project-stage">${THINGS[project.thing](project)}</span>
            <h3 class="project-title">${project.title} <span class="project-arrow" aria-hidden="true">&rarr;</span></h3>
            <p class="project-blurb">${project.blurb}</p>
        </a>
    `).join('');
}
