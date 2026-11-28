import chroma from 'chroma-js';
import type { Ref } from 'vue';

// The collection's filters (All / Light / Dark / Popular / Favorites / by
// Color), sort (A-Z / Shuffle) and name search, shared by the home gallery and
// the previews gallery. GalleryToolbar renders the controls; each page renders
// `filteredThemes` its own way.

type Theme = Record<string, any>;

// The 48 most popular terminal color schemes, used by the "Popular" filter.
// One single research pass (web search, Sept 2026), ranking every candidate
// on the same two signals:
//   1. GitHub stars on the scheme's own origin repo (api.github.com/repos/<owner>/<repo>).
//   2. VS Code Marketplace install counts for the closest matching editor theme.
// ...corroborated with "best terminal/iTerm2/VS Code theme" roundup articles
// and r/unixporn / r/neovim mentions where no repo/install number applied.
// Each entry is matched to its exact Gogh filename (Gogh/themes/<Name>.yml)
// -- re-verify spelling/casing against Gogh/themes/ before reusing this list,
// scheme names there aren't normalized (e.g. "Github Light" vs "GitHub Dark").
const POPULAR_THEME_NAMES = new Set([
    'GitHub Dark',
    'Dracula',
    'One Dark Pro',
    'Catppuccin Mocha',
    'Monokai',
    'TokyoNight Storm',
    'Solarized Dark',
    'Gruvbox Dark',
    'Tomorrow Night',
    'Material Theme',
    'Nord',
    'Kanagawa Wave',
    'Synthwave 84',
    'Everforest Dark',
    'Nightfox',
    'Aura',
    'Rose Pine',
    'Night Owl',
    'Papercolor Dark',
    'Andromeda',
    'Iceberg Dark',
    'Sonokai',
    'Seoul256',
    'Snazzy',
    'Hybrid',
    'Doom One',
    'Doom Vibrant',
    'Zenburn',
    'Ayu Dark',
    'Cobalt2',
    'Vesper',
    'Palenight',
    'Horizon',
    'Panda',
    'Oceanic Next',
    'One Half Dark',
    'Spacegray',
    'IR Black',
    'Ubuntu',
    'Gruvbox Light',
    'Catppuccin Macchiato',
    'Catppuccin Frappe',
    'TokyoNight Moon',
    'Kanagawa Dragon',
    'Rose Pine Moon',
    'Ayu Mirage',
    'Github Light',
    'Everforest Light',
]);

const SORT_MODE_STORAGE_KEY = 'gogh-gallery-sort-mode';
const SORT_DIRECTION_STORAGE_KEY = 'gogh-gallery-sort-direction';

// Labels/preview swatches for the "filter by color" submenu, in theme-template.yml
// order (color_01..color_16: 8 base ANSI colors, then their 8 bright variants).
// Preview colors are lifted verbatim from the "Gogh" theme itself
// (themes/Gogh.yml on master) rather than generic ANSI primaries, so the
// filter cubes read as the project's own palette.
const COLOR_FILTER_SLOT_COLORS = [
    '#243342', '#C54133', '#27AE60', '#EDB20A', '#2479D0', '#7D3EA0', '#1D8579', '#C9CCCD',
    '#34495E', '#E74C3C', '#2ECC71', '#F1C40F', '#3498DB', '#9B59B6', '#2AA198', '#ECF0F1',
];

// Labels are message keys (colors.*).
const COLOR_FILTER_OPTIONS = [
    { key: 'background', label: 'colors.background', previewColor: '#0D1926' },
    ...COLOR_FILTER_SLOT_COLORS.map((previewColor, index) => {
        const key = `color_${String(index + 1).padStart(2, '0')}`;
        return { key, label: `colors.${key}`, previewColor };
    }),
];

const COLOR_FILTER_KEYS = new Set(COLOR_FILTER_OPTIONS.map((option) => option.key));

function getThemeName(theme: Theme | null | undefined): string {
    return (theme?.name || theme?.theme || '').toString();
}

function lightOrDark(color: string): 'light' | 'dark' {
    let r: number;
    let g: number;
    let b: number;
    const rgb = color.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*(\d+(?:\.\d+)?))?\)$/);
    if (rgb) {
        r = Number(rgb[1]);
        g = Number(rgb[2]);
        b = Number(rgb[3]);
    } else {
        // Hex, short or long: http://gist.github.com/983661
        const value = +('0x' + color.slice(1).replace(color.length < 5 ? /./g : /$^/, '$&$&'));
        r = value >> 16;
        g = (value >> 8) & 255;
        b = value & 255;
    }
    // HSP (Highly Sensitive Poo) equation from http://alienryderflex.com/hsp.html
    const hsp = Math.sqrt(0.299 * (r * r) + 0.587 * (g * g) + 0.114 * (b * b));
    return hsp > 127.5 ? 'light' : 'dark';
}

// Adds what the filters read: light/dark `category` and the `popular` flag.
export function classifyThemes(list: Theme[]): Theme[] {
    return list.map((theme) => ({
        ...theme,
        category: lightOrDark(String(theme.background || '#000000')),
        popular: POPULAR_THEME_NAMES.has(getThemeName(theme)),
    }));
}

function normalizeHexColor(value: unknown): string {
    if (typeof value !== 'string') {
        return '';
    }

    const trimmed = value.trim();
    const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;

    if (/^#[0-9a-fA-F]{3}$/.test(withHash)) {
        const [r, g, b] = withHash.slice(1);
        return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
    }

    if (/^#[0-9a-fA-F]{6}$/.test(withHash)) {
        return withHash.toUpperCase();
    }

    return '';
}

// Cached per hex value (many themes/slots share the exact same hex), so sorting
// by color doesn't re-run chroma's LCH conversion on every pairwise comparison.
const colorSortTupleCache = new Map<string, number[]>();

// Below this LCH chroma, a color's hue is just noise -- HSL saturation was
// tried first, but it blows up near the lightness extremes (an off-white like
// #FDF0ED reads as 80% "saturated" in HSL despite being barely tinted), which
// scattered near-white colors across the whole hue spectrum instead of
// grouping them. LCH chroma measures actual colorfulness without that
// distortion, so it stays low for true near-black/near-white colors regardless
// of how light or dark they are. Those go in their own achromatic bucket (-2,
// sorted black-to-white by lightness) ahead of the true hue-sorted rainbow.
const ACHROMATIC_CHROMA_THRESHOLD = 15;

function getColorSortTuple(hex: string): number[] {
    if (typeof hex !== 'string' || !hex) {
        return [-2, 0, 0];
    }

    const cacheKey = hex.toLowerCase();
    const cached = colorSortTupleCache.get(cacheKey);
    if (cached) {
        return cached;
    }

    let tuple: number[];
    try {
        const [l, c, h] = chroma(hex).lch();
        const hue = Number.isNaN(h) ? null : h;
        const isAchromatic = hue === null || c < ACHROMATIC_CHROMA_THRESHOLD;
        // Within a hue, sort light-to-dark (a shade gradient) before chroma.
        tuple = isAchromatic ? [-2, l, c] : [hue, l, c];
    } catch {
        tuple = [-2, 0, 0];
    }

    colorSortTupleCache.set(cacheKey, tuple);
    return tuple;
}

function compareHexRainbow(hexA: string, hexB: string): number {
    const tupleA = getColorSortTuple(hexA);
    const tupleB = getColorSortTuple(hexB);

    for (let i = 0; i < tupleA.length; i++) {
        if (tupleA[i] !== tupleB[i]) {
            return tupleA[i]! - tupleB[i]!;
        }
    }

    return 0;
}

function themeSortKey(theme: Theme): string {
    return getThemeName(theme) || `${theme.background}-${theme.foreground}`;
}

// `themes` must already be classified (see classifyThemes).
export function useThemeFilters(themes: Ref<Theme[]>) {
    const { t } = useI18n();
    const { isFavorite } = useFavorites();

    const filter = ref('all');
    const searchQuery = ref('');
    const sortMode = ref('alphabetical');
    const sortDirection = ref('asc');
    const shuffleOrder = ref(new Map<string, number>());
    const colorFilterField = ref('');
    const colorFilterValue = ref('');
    const colorFilterFieldMenuOpen = ref(false);
    const colorFilterValueMenuOpen = ref(false);
    const colorFilterValueSortMode = ref('color');
    const colorFilterValueSortDirection = ref('desc');

    function setFilter(value: string) {
        trackEvent('Gallery Filter', { filter: value });
        // Cleared for a beat first, so the gallery replays its reveal.
        filter.value = '';
        setTimeout(() => {
            filter.value = value;
        }, 100);
    }

    function generateShuffleOrder() {
        const map = new Map<string, number>();
        themes.value.forEach((theme) => {
            map.set(themeSortKey(theme), Math.random());
        });
        shuffleOrder.value = map;
    }

    function setSortMode(mode: string) {
        if (mode === 'alphabetical' && sortMode.value === 'alphabetical') {
            sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc';
        } else if (mode === 'alphabetical') {
            sortDirection.value = 'asc';
        }

        sortMode.value = mode;

        if (mode === 'random') {
            generateShuffleOrder();
        }

        try {
            localStorage.setItem(SORT_MODE_STORAGE_KEY, mode);
            localStorage.setItem(SORT_DIRECTION_STORAGE_KEY, sortDirection.value);
        } catch {
            // Ignore storage failures (private browsing, disabled storage, etc.).
        }
    }

    function clearColorFilter() {
        colorFilterField.value = '';
        colorFilterValue.value = '';
        colorFilterFieldMenuOpen.value = false;
        colorFilterValueMenuOpen.value = false;
    }

    function openColorFilterFieldMenu() {
        colorFilterFieldMenuOpen.value = true;
    }

    function closeColorFilterFieldMenu() {
        colorFilterFieldMenuOpen.value = false;
    }

    function selectColorFilterField(fieldKey: string) {
        if (!COLOR_FILTER_KEYS.has(fieldKey)) {
            return;
        }

        colorFilterField.value = fieldKey;
        colorFilterValue.value = '';
        colorFilterValueSortMode.value = 'color';
        colorFilterFieldMenuOpen.value = false;
        colorFilterValueMenuOpen.value = true;
    }

    function closeColorFilterValueMenu() {
        colorFilterValueMenuOpen.value = false;
    }

    function selectColorFilterValue(hex: string) {
        colorFilterValue.value = hex.toLowerCase();
        trackEvent('Gallery Filter', { filter: 'color', field: colorFilterField.value });
        colorFilterValueMenuOpen.value = false;
    }

    function setColorFilterValueSortMode(mode: string) {
        if (mode === 'count' && colorFilterValueSortMode.value === 'count') {
            colorFilterValueSortDirection.value = colorFilterValueSortDirection.value === 'desc' ? 'asc' : 'desc';
        } else if (mode === 'count') {
            colorFilterValueSortDirection.value = 'desc';
        }

        colorFilterValueSortMode.value = mode;
    }

    // Unique, rainbow-ordered values for whichever field the 2-step "by Color"
    // filter has picked (an ANSI slot or "background"). Neutrals are grouped
    // black-to-white first, then hue-sorted, so a hue like blue always shows as
    // one contiguous run instead of being scattered by sort noise -- same
    // ordering as the field-picker cubes themselves.
    const colorFilterFieldValues = computed(() => {
        if (!colorFilterField.value || !themes.value.length) {
            return [];
        }

        const counts = new Map<string, number>();
        themes.value.forEach((theme) => {
            const value = theme[colorFilterField.value];
            if (typeof value !== 'string' || !value) {
                return;
            }

            const hex = chroma(value.toLowerCase()).hex();
            counts.set(hex, (counts.get(hex) || 0) + 1);
        });

        return [...counts.entries()]
            .map(([hex, count]) => {
                // Adaptive contrast (the same light/dark check as the category
                // filter) so the count reads on any swatch, without a box.
                const isLight = lightOrDark(hex) === 'light';
                return {
                    hex,
                    count,
                    textColor: isLight ? '#0d1926' : '#ffffff',
                    textShadow: isLight ? '0 0 3px rgba(255, 255, 255, 0.75)' : '0 0 3px rgba(0, 0, 0, 0.75)',
                };
            })
            .sort((a, b) => {
                if (colorFilterValueSortMode.value === 'count' && a.count !== b.count) {
                    const direction = colorFilterValueSortDirection.value === 'asc' ? 1 : -1;
                    return direction * (a.count - b.count);
                }

                // Rainbow order: the default sort, and the tie-breaker when
                // sorting by count (so same-count swatches still read as a
                // contiguous run instead of a shuffled pile).
                return compareHexRainbow(a.hex, b.hex);
            });
    });

    // Params for the dialog title: the label as listed and in lower case.
    const colorFilterFieldLabel = computed(() => {
        const option = COLOR_FILTER_OPTIONS.find((opt) => opt.key === colorFilterField.value);
        const color = option ? t(option.label) : t('gallery.sortColor');
        return { color, colorLower: color.toLocaleLowerCase() };
    });

    function matchesThemeSearch(theme: Theme): boolean {
        const rawSearch = searchQuery.value.trim();
        const normalizedSearch = rawSearch.toLowerCase();

        if (!normalizedSearch) {
            return true;
        }

        // A hex query matches themes that use exactly that color anywhere.
        const searchHex = normalizeHexColor(rawSearch);
        if (searchHex) {
            return Object.values(theme).some((value) => normalizeHexColor(value) === searchHex);
        }

        return getThemeName(theme).toLowerCase().includes(normalizedSearch);
    }

    function themeMatchesFilter(theme: Theme): boolean {
        if (colorFilterField.value && colorFilterValue.value) {
            const themeValue = (theme[colorFilterField.value] || '').toLowerCase();
            return themeValue === colorFilterValue.value && matchesThemeSearch(theme);
        }

        if (filter.value === 'favorites') {
            return isFavorite(getThemeName(theme)) && matchesThemeSearch(theme);
        }

        return (filter.value === theme.category || filter.value === 'all' || (filter.value === 'popular' && theme.popular)) && matchesThemeSearch(theme);
    }

    const filteredThemes = computed(() => {
        const matched = themes.value.filter(themeMatchesFilter);

        if (sortMode.value === 'random') {
            return [...matched].sort((a, b) => {
                const keyA = shuffleOrder.value.get(themeSortKey(a)) ?? 0;
                const keyB = shuffleOrder.value.get(themeSortKey(b)) ?? 0;
                return keyA - keyB;
            });
        }

        const direction = sortDirection.value === 'desc' ? -1 : 1;
        return [...matched].sort((a, b) => direction * getThemeName(a).localeCompare(getThemeName(b)));
    });

    // One "Search" event once the visitor stops typing, not one per keystroke.
    // "results: 0" is the interesting part: themes people expect and don't find.
    const SEARCH_TRACK_DELAY_MS = 2000;
    let searchTrackTimer: ReturnType<typeof setTimeout> | undefined;
    let lastTrackedSearch = '';

    watch(searchQuery, (value) => {
        clearTimeout(searchTrackTimer);
        const query = String(value || '').trim().toLowerCase().slice(0, 60);
        if (query.length < 2) {
            return;
        }
        searchTrackTimer = setTimeout(() => {
            if (query === lastTrackedSearch) {
                return;
            }
            lastTrackedSearch = query;
            const count = filteredThemes.value.length;
            trackEvent('Search', { query, results: count === 0 ? '0' : count <= 5 ? '1-5' : '6+' });
        }, SEARCH_TRACK_DELAY_MS);
    });

    // A list that arrives (or changes) while shuffled gets its own order.
    watch(themes, () => {
        if (sortMode.value === 'random') {
            generateShuffleOrder();
        }
    });

    onMounted(() => {
        try {
            const savedSortMode = localStorage.getItem(SORT_MODE_STORAGE_KEY);
            if (savedSortMode === 'alphabetical' || savedSortMode === 'random') {
                sortMode.value = savedSortMode;
            }

            const savedSortDirection = localStorage.getItem(SORT_DIRECTION_STORAGE_KEY);
            if (savedSortDirection === 'asc' || savedSortDirection === 'desc') {
                sortDirection.value = savedSortDirection;
            }
        } catch {
            // Ignore storage failures (private browsing, disabled storage, etc.).
        }

        if (sortMode.value === 'random' && themes.value.length) {
            generateShuffleOrder();
        }
    });

    onUnmounted(() => clearTimeout(searchTrackTimer));

    return {
        filter,
        searchQuery,
        sortMode,
        sortDirection,
        shuffleOrder,
        colorFilterField,
        colorFilterValue,
        colorFilterFieldMenuOpen,
        colorFilterValueMenuOpen,
        colorFilterValueSortMode,
        colorFilterValueSortDirection,
        colorFilterFieldValues,
        colorFilterFieldLabel,
        colorFilterOptions: {
            background: COLOR_FILTER_OPTIONS[0]!,
            normal: COLOR_FILTER_OPTIONS.slice(1, 9),
            bright: COLOR_FILTER_OPTIONS.slice(9, 17),
        },
        filteredThemes,
        setFilter,
        setSortMode,
        clearColorFilter,
        openColorFilterFieldMenu,
        closeColorFilterFieldMenu,
        selectColorFilterField,
        closeColorFilterValueMenu,
        selectColorFilterValue,
        setColorFilterValueSortMode,
    };
}

export type ThemeFilters = ReturnType<typeof useThemeFilters>;
