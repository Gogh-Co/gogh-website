// The /previews/<kind>/ pages. The page (pages/previews/[[kind]].vue) maps each
// id to its component; the prerender list and the sitemap read this list, so
// every kind gets a static file GitHub Pages can serve.
export const PREVIEW_KINDS = ['palette', 'home', 'javascript', 'python', 'blog', 'omarchy', 'quickshell', 'session'] as const;

export const PREVIEW_ROUTES = ['/previews/', ...PREVIEW_KINDS.map((kind) => `/previews/${kind}/`)];
