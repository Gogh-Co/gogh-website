// Run after `npm run generate`: every URL in the sitemap must have a static
// file GitHub Pages can serve (it has no server to render a missing one, so
// a gap is a 404 for direct visits, reloads and shared links).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = '.output/public';
const sitemap = readFileSync(join(root, 'sitemap.xml'), 'utf8');
const paths = [...sitemap.matchAll(/<loc>https:\/\/gogh\.website(\/[^<]*)<\/loc>/g)].map((match) => match[1]);

// Fewer than this means the theme list failed to load during the build.
const MIN_URLS = 1000;
const missing = paths.filter((path) => !existsSync(join(root, path, 'index.html')));
const catalogue = JSON.parse(readFileSync(join(root, 'theme-catalogue.json'), 'utf8'));

console.log(`[check-output] ${paths.length} sitemap URLs, ${missing.length} without a page`);
console.log(`[check-output] ${catalogue.length} themes in the shared catalogue`);
if (missing.length) {
    console.error(missing.slice(0, 50).join('\n'));
}
if (paths.length < MIN_URLS || missing.length || !Array.isArray(catalogue) || catalogue.length < MIN_URLS) {
    process.exit(1);
}
