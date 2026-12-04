import { describe, expect, it } from 'vitest';
import { homeThemeSnapshot } from '../../app/utils/homeThemes';

describe('home theme snapshot', () => {
    it('keeps the first gallery page and the editorial palettes without carrying the full catalogue', () => {
        const themes = Array.from({ length: 80 }, (_, i) => ({
            name: `Theme ${String(i).padStart(2, '0')}`,
            background: '#111111',
            popular: i === 79,
        })).reverse();
        const dracula = { name: 'Dracula', background: '#282A36', popular: true };
        const gogh = { name: 'Gogh', background: '#0D1926', popular: false };

        const snapshot = homeThemeSnapshot([...themes, dracula, gogh]);

        expect(snapshot.total).toBe(82);
        expect(snapshot.gallery).toHaveLength(60);
        expect(snapshot.gallery.slice(0, 3).map(({ name }) => name)).toEqual(['Dracula', 'Gogh', 'Theme 00']);
        expect(snapshot.gallery.at(-1)?.name).toBe('Theme 57');
        expect(snapshot.featured).toEqual([dracula, gogh]);
        expect(snapshot.marqueeRows.map((row) => row.length)).toEqual([14, 14]);
        expect(snapshot.marqueeRows[0]?.[0]?.name).toBe('Theme 79');
        expect(snapshot.marqueeRows[1]?.[0]).toBe(dracula);
    });
});
