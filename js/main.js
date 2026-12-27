/**
 * Entry point. Every page loads this module; each renderer is a no-op
 * when its container isn't on the current page.
 */

import { initTheme } from './theme.js';
import { renderNav } from './nav.js';
import { renderHome } from './home.js';
import { initStamps } from './stamps.js';
import { renderShelf } from './shelf.js';
import { renderProjects } from './projects.js';
import { renderJar } from './jar.js';
import { renderBookDate } from './book-date.js';
import { renderTrips, renderGallery } from './photography.js';

initTheme();
renderNav();
renderHome();
initStamps();
renderShelf();
renderProjects();
renderJar();
renderBookDate();
renderTrips();
renderGallery();
