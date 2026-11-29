import chroma from 'chroma-js';
import { isLightColor, mixColors, safeHex } from './themeColors';

// The Docs page reads every colour from --docs-* custom properties (see
// pages/docs.scss and components/Docs/DocsCode.scss, which hold the original
// paper-and-green values as defaults). Picking a Gogh theme replaces those
// properties with values computed from the theme's sixteen colours, so the
// whole section — prose, tables, code blocks — is read in that palette.

export const DOCS_THEME_STORAGE_KEY = 'gogh-docs-theme';

const COLOR_KEYS = ['background', 'foreground', 'cursor',
    ...Array.from({ length: 16 }, (_, index) => `color_${String(index + 1).padStart(2, '0')}`)];

// Preferred accent slots, in order: blue, green, magenta, cyan, then brights.
const ACCENT_PREFERENCE = ['color_05', 'color_03', 'color_06', 'color_07', 'color_13', 'color_11', 'color_14', 'color_15'];

// The colour pushed towards black or white (whichever the background
// contrasts with more) until it reaches `min` against `background`.
export function readableOn(color: unknown, background: unknown, min = 4.5): string {
    const bg = safeHex(background) ?? '#000000';
    const hex = safeHex(color) ?? (isLightColor(bg) ? '#000000' : '#ffffff');
    if (chroma.contrast(hex, bg) >= min) return hex;

    const target = chroma.contrast(bg, '#000000') >= chroma.contrast(bg, '#ffffff') ? '#000000' : '#ffffff';
    for (let amount = 0.1; amount < 1; amount += 0.1) {
        const candidate = chroma.mix(hex, target, amount, 'rgb').hex();
        if (chroma.contrast(candidate, bg) >= min) return candidate;
    }
    return target;
}

// The first preferred accent that is readable as text on the background;
// failing that, the most readable one (adjusted later by readableOn).
function pickAccent(theme: Record<string, any>, background: string): string {
    const accents = ACCENT_PREFERENCE.map((key) => safeHex(theme?.[key])).filter((hex): hex is string => Boolean(hex));
    if (!accents.length) return safeHex(theme?.foreground) ?? '#808080';
    return accents.find((hex) => chroma.contrast(hex, background) >= 4.5)
        ?? [...accents].sort((a, b) => chroma.contrast(b, background) - chroma.contrast(a, background))[0]!;
}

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
    const light = isLightColor(paper);
    const ink = readableOn(theme?.foreground, paper, 7);
    const accentFill = pickAccent(theme, paper);
    const strong = readableOn(accentFill, paper, 4.5);
    const warn = readableOn(theme?.color_04 ?? theme?.color_02, paper, 5);

    const surface = mixColors(paper, ink, light ? 0.025 : 0.03);
    const heroBg = mixColors(paper, strong, light ? 0.1 : 0.08);
    const codeBg = mixColors(paper, ink, light ? 0.05 : 0.04);
    const codeBar = mixColors(paper, ink, light ? 0.1 : 0.09);
    const codeInk = readableOn(theme?.foreground, codeBg, 7);
    const token = (key: string, min = 4.5) => readableOn(theme?.[key], codeBg, min);

    return {
        '--docs-paper': paper,
        '--docs-ink': ink,
        '--docs-muted': readableOn(mixColors(ink, paper, 0.3), paper, 4.5),
        '--docs-line': mixColors(paper, ink, 0.18),
        '--docs-surface': surface,
        '--docs-figure': surface,
        '--docs-strong': strong,
        '--docs-soft': mixColors(strong, paper, 0.3),
        '--docs-warn': warn,
        '--docs-accent': accentFill,
        '--docs-accent-ink': readableOn(paper, accentFill, 4.5),
        '--docs-hero-bg': heroBg,
        '--docs-hero-ink': readableOn(theme?.foreground, heroBg, 7),
        '--docs-hero-grid': strong,
        '--docs-code-bg': codeBg,
        '--docs-code-bar': codeBar,
        '--docs-code-line': mixColors(paper, ink, 0.2),
        '--docs-code-ink': codeInk,
        '--docs-code-muted': readableOn(mixColors(codeInk, codeBar, 0.25), codeBar, 4.5),
        '--docs-code-action': readableOn(accentFill, codeBar, 4.5),
        '--docs-code-error': readableOn(theme?.color_02, codeBg, 4.5),
        '--docs-hl-comment': token('color_09'),
        '--docs-hl-keyword': token('color_06'),
        '--docs-hl-string': token('color_03'),
        '--docs-hl-number': token('color_04'),
        '--docs-hl-title': token('color_07'),
        '--docs-hl-attr': token('color_05'),
        '--docs-hl-meta': token('color_15'),
        'color-scheme': light ? 'light' : 'dark',
    };
}
