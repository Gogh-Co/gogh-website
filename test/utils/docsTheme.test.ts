import { describe, expect, it } from 'vitest';
import chroma from 'chroma-js';
import { docsThemeVars, isUsableDocsTheme, pickThemeColors, themePalette } from '@/utils/docsTheme';

const palette = {
    color_01: '#000000', color_02: '#ff5555', color_03: '#50fa7b', color_04: '#f1fa8c',
    color_05: '#2222aa', color_06: '#ff79c6', color_07: '#8be9fd', color_08: '#bbbbbb',
    color_09: '#555555', color_10: '#ff6e6e', color_11: '#69ff94', color_12: '#ffffa5',
    color_13: '#4444dd', color_14: '#ff92df', color_15: '#a4ffff', color_16: '#ffffff',
};
const dark = { name: 'Test Dark', background: '#101010', foreground: '#eeeeee', cursor: '#eeeeee', ...palette };
// Y2K Chrome: a light theme whose Blue slot is an orange that barely reads (2.6:1).
const y2k = {
    name: 'Y2K Chrome', background: '#F1F5F9', foreground: '#0F172A', cursor: '#0F172A',
    color_01: '#383F4F', color_02: '#DC2626', color_03: '#15803D', color_04: '#0891B2',
    color_05: '#F97316', color_06: '#7C3AED', color_07: '#2563EB', color_08: '#475569',
    color_09: '#A3B1C4', color_10: '#B01E1E', color_11: '#116631', color_12: '#077792',
    color_13: '#C75C12', color_14: '#632EBE', color_15: '#1E4FBC', color_16: '#0F172A',
};

describe('docsThemeVars', () => {
    it('uses the theme background and foreground as they are, like its theme page', () => {
        const vars = docsThemeVars(y2k);
        expect(vars['--docs-paper']).toBe('#f1f5f9');
        expect(vars['--docs-ink']).toBe('#0f172a');
        expect(vars['--docs-hero-bg']).toBe('#f1f5f9');
        expect(vars['--docs-code-bg']).toBe('#f1f5f9');
        expect(vars['color-scheme']).toBe('light');
        expect(docsThemeVars(dark)['color-scheme']).toBe('dark');
    });

    it('paints code tokens with the raw ANSI slots, never adjusted', () => {
        const vars = docsThemeVars(y2k);
        expect(vars['--docs-hl-string']).toBe('#15803d');
        expect(vars['--docs-hl-attr']).toBe('#f97316');
        expect(vars['--docs-hl-comment']).toBe('#a3b1c4');
        expect(vars['--docs-code-error']).toBe('#dc2626');
    });

    it('always takes Blue (color_05) as the accent, even when it barely reads', () => {
        expect(docsThemeVars(y2k)['--docs-strong']).toBe('#f97316');
        expect(docsThemeVars(dark)['--docs-accent']).toBe('#2222aa');
    });

    it('keeps the label on the accent button readable', () => {
        for (const theme of [dark, y2k]) {
            const vars = docsThemeVars(theme);
            expect(chroma.contrast(vars['--docs-accent-ink']!, vars['--docs-accent']!)).toBeGreaterThanOrEqual(3);
        }
    });
});

describe('docs theme helpers', () => {
    it('stores only valid colour fields and validates saved entries', () => {
        const colors = pickThemeColors({ ...dark, author: 'x', cursor: 'not a colour' });
        expect(colors).not.toHaveProperty('author');
        expect(colors).not.toHaveProperty('cursor');
        expect(isUsableDocsTheme(colors)).toBe(true);
        expect(isUsableDocsTheme({ name: 'x', background: 'nope', foreground: '#fff' })).toBe(false);
        expect(isUsableDocsTheme(null)).toBe(false);
        expect(themePalette(dark)).toHaveLength(16);
    });
});
