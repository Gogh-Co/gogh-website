import { describe, expect, it } from 'vitest';
import chroma from 'chroma-js';
import { docsThemeVars, isUsableDocsTheme, pickThemeColors, readableOn, themePalette } from '@/utils/docsTheme';

const palette = {
    color_01: '#000000', color_02: '#ff5555', color_03: '#50fa7b', color_04: '#f1fa8c',
    color_05: '#2222aa', color_06: '#ff79c6', color_07: '#8be9fd', color_08: '#bbbbbb',
    color_09: '#555555', color_10: '#ff6e6e', color_11: '#69ff94', color_12: '#ffffa5',
    color_13: '#4444dd', color_14: '#ff92df', color_15: '#a4ffff', color_16: '#ffffff',
};
const dark = { name: 'Test Dark', background: '#101010', foreground: '#eeeeee', cursor: '#eeeeee', ...palette };
// A washed-out light theme: its foreground and accents barely read on the background.
const faint = { name: 'Faint Light', background: '#fafafa', foreground: '#bbbbbb', cursor: '#bbbbbb', ...palette, color_05: '#e0e0ff', color_03: '#ddffdd' };

const TEXT_PAIRS: Array<[string, string, number]> = [
    ['--docs-ink', '--docs-paper', 7],
    ['--docs-muted', '--docs-paper', 4.5],
    ['--docs-strong', '--docs-paper', 4.5],
    ['--docs-warn', '--docs-paper', 5],
    ['--docs-accent-ink', '--docs-accent', 4.5],
    ['--docs-hero-ink', '--docs-hero-bg', 7],
    ['--docs-code-ink', '--docs-code-bg', 7],
    ['--docs-code-muted', '--docs-code-bar', 4.5],
    ['--docs-code-action', '--docs-code-bar', 4.5],
    ['--docs-hl-string', '--docs-code-bg', 4.5],
    ['--docs-hl-comment', '--docs-code-bg', 4.5],
];

describe('docsThemeVars', () => {
    it.each([dark, faint])('keeps every text colour readable on its surface ($name)', (theme) => {
        const vars = docsThemeVars(theme);
        for (const [text, surface, min] of TEXT_PAIRS) {
            expect(chroma.contrast(vars[text]!, vars[surface]!), `${text} on ${surface}`).toBeGreaterThanOrEqual(min);
        }
    });

    it('reads the page on the theme background and declares its colour scheme', () => {
        expect(docsThemeVars(dark)['--docs-paper']).toBe('#101010');
        expect(docsThemeVars(dark)['color-scheme']).toBe('dark');
        expect(docsThemeVars(faint)['color-scheme']).toBe('light');
    });

    it('prefers the first readable accent (blue, then green)', () => {
        // Blue #2222aa is unreadable on #101010, so green takes over.
        expect(docsThemeVars(dark)['--docs-strong']).toBe('#50fa7b');
    });
});

describe('docs theme helpers', () => {
    it('leaves readable colours untouched and fixes the rest', () => {
        expect(readableOn('#000000', '#ffffff')).toBe('#000000');
        expect(chroma.contrast(readableOn('#eeeeee', '#ffffff'), '#ffffff')).toBeGreaterThanOrEqual(4.5);
    });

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
