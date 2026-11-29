import { inkOnFill, isLightColor, mixColors, safeHex } from './themeColors';

// The Docs page reads every colour from --docs-* custom properties (see
// pages/docs.scss and components/Docs/DocsCode.scss, which hold the original
// paper-and-green values as defaults). Picking a Gogh theme replaces those
// properties with the theme's own colours, exactly as its theme page shows
// them: the raw background, foreground and ANSI slots are never adjusted.
// Only surfaces and hairlines are mixed, from the background and foreground,
// the same way themeCssVars() does for the previews.

export const DOCS_THEME_STORAGE_KEY = 'gogh-docs-theme';

const COLOR_KEYS = ['background', 'foreground', 'cursor',
    ...Array.from({ length: 16 }, (_, index) => `color_${String(index + 1).padStart(2, '0')}`)];

// Only the colour fields, so the saved choice stays small and can be
// applied before the full theme list has been downloaded.
export function pickThemeColors(theme: Record<string, any>): Record<string, string> {
    const colors: Record<string, string> = { name: (theme?.name || theme?.theme || '').toString() };
    for (const key of COLOR_KEYS) {
        const hex = safeHex(theme?.[key]);
        if (hex) colors[key] = hex;
    }
    return colors;
}

export function isUsableDocsTheme(theme: unknown): theme is Record<string, string> {
    const value = theme as Record<string, unknown> | null;
    return Boolean(value && typeof value.name === 'string' && value.name && safeHex(value.background) && safeHex(value.foreground));
}

// Sixteen ANSI colours, for the hero strip and the picker swatches.
export function themePalette(theme: Record<string, any>): string[] {
    return COLOR_KEYS.slice(3).map((key) => safeHex(theme?.[key]) ?? 'transparent');
}

export function docsThemeVars(theme: Record<string, any>): Record<string, string> {
    const paper = safeHex(theme?.background) ?? '#000000';
    const ink = safeHex(theme?.foreground) ?? (isLightColor(paper) ? '#000000' : '#ffffff');
    const raw = (key: string, fallback = ink) => safeHex(theme?.[key]) ?? fallback;
    // Always Blue, readable or not: the docs show whether the theme works as is.
    const accent = raw('color_05');
    const bar = mixColors(paper, ink, 0.08);

    return {
        '--docs-paper': paper,
        '--docs-ink': ink,
        '--docs-muted': mixColors(ink, paper, 0.38),
        '--docs-line': mixColors(paper, ink, 0.18),
        '--docs-surface': mixColors(paper, ink, 0.04),
        '--docs-figure': mixColors(paper, ink, 0.04),
        '--docs-strong': accent,
        '--docs-soft': mixColors(accent, paper, 0.3),
        '--docs-warn': raw('color_04', accent),
        '--docs-warn-ink': ink,
        '--docs-accent': accent,
        '--docs-accent-ink': inkOnFill(accent, paper),
        '--docs-hero-bg': paper,
        '--docs-hero-ink': ink,
        '--docs-hero-grid': ink,
        // Code blocks are the terminal itself: its background, its text and
        // the ANSI slots a shell or `bat` would paint each token with.
        '--docs-code-bg': paper,
        '--docs-code-bar': bar,
        '--docs-code-line': mixColors(paper, ink, 0.18),
        '--docs-code-ink': ink,
        '--docs-code-muted': mixColors(ink, bar, 0.3),
        '--docs-code-action': accent,
        '--docs-code-error': raw('color_02'),
        '--docs-hl-comment': raw('color_09'),
        '--docs-hl-keyword': raw('color_06'),
        '--docs-hl-string': raw('color_03'),
        '--docs-hl-number': raw('color_04'),
        '--docs-hl-title': raw('color_07'),
        '--docs-hl-attr': raw('color_05'),
        '--docs-hl-meta': raw('color_15'),
        'color-scheme': isLightColor(paper) ? 'light' : 'dark',
    };
}
