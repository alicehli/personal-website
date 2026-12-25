/**
 * Full-screen photo viewer: arrow keys, buttons or a swipe to navigate; Esc or a
 * backdrop click to close. `photos` is a list of { src, alt }.
 */

import { SWIPE_PX } from './dom.js';

// `opener` gets focus back on close. It's passed in because Safari doesn't focus
// a clicked button, so document.activeElement can't be relied on.
export function openLightbox(photos, startIndex, opener) {
    let current;

    const dialog = document.createElement('dialog');
    dialog.className = 'lightbox-overlay';
    dialog.setAttribute('aria-label', 'Photo viewer');
    dialog.innerHTML = `
        <button type="button" class="lightbox-close" aria-label="Close" autofocus>&times;</button>
        <button type="button" class="lightbox-arrow lightbox-prev" aria-label="Previous">&lsaquo;</button>
        <img class="lightbox-img" draggable="false" />
        <button type="button" class="lightbox-arrow lightbox-next" aria-label="Next">&rsaquo;</button>
    `;

    const img = dialog.querySelector('.lightbox-img');
    const wrap = i => (i + photos.length) % photos.length;
    function show(i) {
        current = wrap(i);
        img.src = photos[current].src;
        img.alt = photos[current].alt;
        [current - 1, current + 1].forEach(n => { new Image().src = photos[wrap(n)].src; });
    }
    const step = delta => show(current + delta);

    dialog.querySelector('.lightbox-close').addEventListener('click', () => dialog.close());
    dialog.querySelector('.lightbox-prev').addEventListener('click', () => step(-1));
    dialog.querySelector('.lightbox-next').addEventListener('click', () => step(1));
    dialog.addEventListener('keydown', e => {
        if (e.key === 'ArrowRight') step(1);
        if (e.key === 'ArrowLeft') step(-1);
    });

    let startX = null;
    let swiped = false;
    dialog.addEventListener('pointerdown', e => {
        startX = e.clientX;
        swiped = false;
    });
    dialog.addEventListener('pointerup', e => {
        const dx = e.clientX - (startX ?? e.clientX);
        startX = null;
        // A drag across a pinch-zoomed photo isn't a swipe
        const zoomed = (window.visualViewport?.scale ?? 1) > 1;
        swiped = !zoomed && Math.abs(dx) > SWIPE_PX;
        if (swiped) step(dx < 0 ? 1 : -1);
    });
    dialog.addEventListener('pointercancel', () => { startX = null; });

    // A mouse swipe that ends on the backdrop is followed by a click there
    dialog.addEventListener('click', e => {
        if (e.target === dialog && !swiped) dialog.close();
    });
    dialog.addEventListener('close', () => {
        dialog.remove();
        document.body.style.overflow = '';
        opener.focus({ preventScroll: true });
    });

    show(startIndex);
    document.body.appendChild(dialog);
    document.body.style.overflow = 'hidden';
    dialog.showModal();
}
