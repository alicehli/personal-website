/**
 * Light/dark theme toggle, remembered in localStorage.
 */

import { icon } from './icons.js';
import { $ } from './dom.js';

export function initTheme() {
    const nav = $('nav');
    if (!nav) return;

    const btn = document.createElement('button');
    btn.className = 'theme-toggle';
    btn.setAttribute('aria-label', 'Toggle theme');
    nav.appendChild(btn);

    const apply = theme => {
        document.documentElement.dataset.theme = theme;
        btn.innerHTML = icon(theme === 'dark' ? 'sun' : 'moon');
    };

    // Already set by the inline script in each page's <head>, before first paint
    apply(document.documentElement.dataset.theme);

    btn.addEventListener('click', () => {
        const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        apply(next);
        try { localStorage.setItem('theme', next); } catch {}
    });
}
