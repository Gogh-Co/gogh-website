// URL slug for a theme's own page (gogh.website/<slug>/). Theme pages share
// the site root with static pages, public files and the Worker's routes, so
// a name that would land on one of those gets a "-theme" suffix instead
// ("Gogh" -> /gogh-theme/, since /gogh is the install script).
export const RESERVED_THEME_SLUGS = new Set([
    'admin',
    'api',
    'auth',
    'docs',
    'favicons',
    'generator',
    'history',
    'gogh',
    'previews',
    'stats',
    'terminals',
    'themes',
    'wallpapers',
    'wcag',
    'wcsg',
]);

// Names whose normal slug collides with another theme's. The other theme
// keeps the path it already had; these get a fixed one of their own.
// (Dark Plus and Dark+ both slug to dark-plus.) The build fails on any new
// collision (see nuxt.config.ts).
const SLUG_OVERRIDES: Record<string, string> = {
    'Dark+': 'darkplus',
};

export function themeSlug(name: unknown): string {
    const override = SLUG_OVERRIDES[String(name ?? '')];
    if (override) {
        return override;
    }

    const slug = String(name ?? '')
        .normalize('NFKD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        // "Dark+" and "Dark" must not collide.
        .replace(/\+/g, ' plus ')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

    if (!slug) {
        return 'theme';
    }

    return RESERVED_THEME_SLUGS.has(slug) ? `${slug}-theme` : slug;
}

export function themePagePath(name: unknown): string {
    return `/${themeSlug(name)}/`;
}
