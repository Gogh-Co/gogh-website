import { getThemeDisplayName } from './themeData';

type Theme = Record<string, any>;

export const HOME_GALLERY_PAGE_SIZE = 60;

// The hero copy is light, so its rotation uses dark themes.
export const HOME_HERO_THEMES = ['Gogh', 'Dracula', 'TokyoNight Storm', 'Catppuccin Mocha', 'Gruvbox Dark', 'Nord', 'Rose Pine', 'Synthwave 84', 'Kanagawa Wave'];
export const HOME_SHOWCASE_THEMES = ['Dracula', 'Nord', 'Gruvbox Dark', 'Catppuccin Mocha', 'Github Light', 'Rose Pine', 'TokyoNight Storm', 'Kanagawa Wave'];

const featuredNames = new Set([...HOME_HERO_THEMES, ...HOME_SHOWCASE_THEMES]);

export function homeThemeSnapshot(themes: Theme[]) {
    const rows = 2;
    const perRow = 14;
    const valid = themes.filter((theme) => theme.name && theme.background);
    const popular = valid.filter((theme) => theme.popular);
    const rest = valid.filter((theme) => !theme.popular);
    const stride = Math.max(1, Math.floor(rest.length / (rows * perRow)));
    const marquee = [...popular, ...rest.filter((_, index) => index % stride === 0)].slice(0, rows * perRow);

    return {
        total: themes.length,
        gallery: [...themes].sort((a, b) => getThemeDisplayName(a).localeCompare(getThemeDisplayName(b))).slice(0, HOME_GALLERY_PAGE_SIZE),
        featured: themes.filter((theme) => featuredNames.has(getThemeDisplayName(theme))),
        marqueeRows: Array.from({ length: rows }, (_, row) => marquee.filter((_, index) => index % rows === row)).filter((row) => row.length),
    };
}
