<template>
    <!-- Search stays beside the scrollable controls, including when sticky. -->
    <div ref="root" class="gallery__toolbar" :class="{ 'is-stuck': stuck, 'is-searching': searchExpanded }">
        <div class="filters">
            <div class="filters__row filters__row--filters">
                <div class="filters__controls">
                    <div class="filters__group" role="group" :aria-label="t('gallery.filterAria')">
                        <span class="filters__group-label">{{ t('gallery.filterLabel') }}</span>

                        <div class="filters__group-scroll">
                            <ButtonFilter
                                v-for="item in filterButtons"
                                :key="item.id"
                                extra-class="js-btn--filter"
                                :active="filter === item.id && !colorFilterField"
                                :aria-label="item.label"
                                :title="item.label"
                                @click="pickFilter(item.id)"
                            >
                                <svg class="toolbar-button__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="item.icon" /></svg>
                                <span class="toolbar-button__label">{{ item.label }}</span>
                            </ButtonFilter>

                            <ButtonFilter
                                :active="!!colorFilterField"
                                :aria-label="t('gallery.byColor')"
                                :title="t('gallery.byColor')"
                                aria-haspopup="dialog"
                                :aria-expanded="colorFilterFieldMenuOpen"
                                @click="openColorFilterFieldMenu"
                            >
                                <svg class="toolbar-button__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" /></svg>
                                <span class="toolbar-button__label">{{ t('gallery.byColor') }}</span>
                            </ButtonFilter>
                        </div>
                    </div>

                    <!-- Page-specific groups (the home gallery's Compact / Detailed). -->
                    <slot />

                    <div class="filters__group sort-toggle" role="group" :aria-label="t('gallery.sortAria')">
                        <span class="filters__group-label">{{ t('gallery.sortLabel') }}</span>

                        <div class="filters__group-scroll">
                            <ButtonFilter :active="sortMode === 'alphabetical'" @click="setSortMode('alphabetical')">
                                {{ sortMode === 'alphabetical' && sortDirection === 'desc' ? 'Z-A' : 'A-Z' }}
                            </ButtonFilter>

                            <ButtonFilter :active="sortMode === 'random'" :aria-label="t('gallery.shuffle')" :title="t('gallery.shuffle')" @click="shuffle">
                                <svg class="toolbar-button__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m17 3 4 4-4 4M3 7h3c5 0 7 10 12 10h3m-4-4 4 4-4 4M3 17h3c2 0 3-2 5-5m2-3c2-2 3-2 5-2h3" /></svg>
                                <span class="toolbar-button__label">{{ t('gallery.shuffle') }}</span>
                            </ButtonFilter>
                        </div>
                    </div>

                    <!-- Page background behind the cards. -->
                    <div class="filters__group background-toggle" role="group" :aria-label="t('gallery.backgroundAria')">
                        <span class="filters__group-label">{{ t('gallery.backgroundLabel') }}</span>

                        <div class="filters__group-scroll">
                            <ButtonFilter
                                extra-class="filter-btn--icon"
                                :active="pageTheme === 'light'"
                                :aria-pressed="pageTheme === 'light'"
                                :aria-label="t('header.lightBackground')"
                                :title="t('header.lightBackground')"
                                @click="setPageTheme('light')"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 7a5 5 0 1 0 0 10a5 5 0 0 0 0-10m0-5a1 1 0 0 1 1 1v1a1 1 0 1 1-2 0V3a1 1 0 0 1 1-1m0 18a1 1 0 0 1 1 1v1a1 1 0 1 1-2 0v-1a1 1 0 0 1 1-1M3 11a1 1 0 0 1 0 2H2a1 1 0 1 1 0-2zm19 0a1 1 0 0 1 0 2h-1a1 1 0 1 1 0-2zM4.929 4.929a1 1 0 0 1 1.414 0l.707.707A1 1 0 1 1 5.636 7.05l-.707-.707a1 1 0 0 1 0-1.414m12.02 12.02a1 1 0 0 1 1.415 0l.707.707a1 1 0 1 1-1.414 1.414l-.707-.707a1 1 0 0 1 0-1.414M19.071 4.929a1 1 0 0 1 0 1.414l-.707.707a1 1 0 1 1-1.414-1.414l.707-.707a1 1 0 0 1 1.414 0M7.05 16.95a1 1 0 0 1 0 1.414l-.707.707a1 1 0 0 1-1.414-1.414l.707-.707a1 1 0 0 1 1.414 0"/></svg>
                            </ButtonFilter>

                            <ButtonFilter
                                extra-class="filter-btn--icon"
                                :active="pageTheme === 'dark'"
                                :aria-pressed="pageTheme === 'dark'"
                                :aria-label="t('header.darkBackground')"
                                :title="t('header.darkBackground')"
                                @click="setPageTheme('dark')"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9.822 2.238a.75.75 0 0 1 .174.808a7.5 7.5 0 0 0 9.958 9.958a.75.75 0 0 1 .982.982A9.001 9.001 0 0 1 12 21a9 9 0 0 1-2.834-17.539a.75.75 0 0 1 .656.777"/></svg>
                            </ButtonFilter>
                        </div>
                    </div>
                </div>

                <div class="theme-search" :class="{ 'is-expanded': searchExpanded }" role="search" @focusout="onSearchFocusout" @keydown.esc.stop.prevent="closeSearch">
                    <Button
                        ref="searchButton"
                        extra-class="theme-search__toggle"
                        :aria-label="t('common.searchByName')"
                        :title="t('common.searchByName')"
                        :aria-expanded="searchExpanded"
                        :aria-controls="searchInputId"
                        @click="openSearch"
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></svg>
                    </Button>
                    <input
                        v-show="searchExpanded"
                        :id="searchInputId"
                        ref="searchInput"
                        v-model.trim="searchQuery"
                        class="theme-search__input"
                        type="search"
                        :placeholder="t('common.searchByName')"
                        :aria-label="t('common.searchByName')"
                        @focus="searchFocused = true"
                    >
                    <button
                        v-if="searchQuery"
                        type="button"
                        class="theme-search__clear"
                        :aria-label="t('common.clearSearch')"
                        @click="clearSearch"
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6" /></svg>
                    </button>
                </div>
            </div>
        </div>

    <!-- Out of the sticky toolbar: its stacking context and backdrop filter
         would trap these fixed dialogs. -->
    <Teleport to="body">
        <div
            v-if="colorFilterFieldMenuOpen"
            ref="colorFieldDialog"
            class="color-filter-lightbox"
            role="dialog"
            aria-modal="true"
            :aria-label="t('gallery.colorFilterAria')"
            tabindex="-1"
            data-lenis-prevent
            @click.self="closeColorFilterFieldMenu"
        >
            <button
                type="button"
                class="color-filter-lightbox__close"
                :aria-label="t('gallery.closeColorFilter')"
                @click="closeColorFilterFieldMenu"
            >
                ×
            </button>

            <div class="color-filter-lightbox__content">
                <div class="color-filter-grid" role="group" :aria-label="t('gallery.colorFilterAria')">
                    <button
                        type="button"
                        class="color-filter-cube color-filter-cube--background"
                        :class="{ active: colorFilterField === 'background' }"
                        :style="'background-color:' + colorFilterOptions.background.previewColor"
                        :aria-pressed="colorFilterField === 'background'"
                        :title="t(colorFilterOptions.background.label)"
                        :aria-label="t('gallery.filterByOption', { color: t(colorFilterOptions.background.label) })"
                        @click="selectColorFilterField('background')"
                    ></button>

                    <div class="color-filter-grid__ansi">
                        <div v-for="(row, rowIndex) in [colorFilterOptions.normal, colorFilterOptions.bright]" :key="rowIndex" class="color-filter-grid__row">
                            <button
                                v-for="option in row"
                                :key="option.key"
                                type="button"
                                class="color-filter-cube"
                                :class="{ active: colorFilterField === option.key }"
                                :style="'background-color:' + option.previewColor"
                                :aria-pressed="colorFilterField === option.key"
                                :title="t(option.label)"
                                :aria-label="t('gallery.filterByOption', { color: t(option.label) })"
                                @click="selectColorFilterField(option.key)"
                            ></button>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div
            v-if="colorFilterValueMenuOpen"
            ref="colorValueDialog"
            class="background-lightbox"
            role="dialog"
            aria-modal="true"
            aria-labelledby="gallery-color-filter-title"
            tabindex="-1"
            data-lenis-prevent
            @click.self="closeColorFilterValueMenu"
        >
            <button
                type="button"
                class="background-lightbox__close"
                :aria-label="t('gallery.closeColorFilter')"
                @click="closeColorFilterValueMenu"
            >
                ×
            </button>

            <div class="background-lightbox__content">
                <div class="background-lightbox__header">
                    <h3 id="gallery-color-filter-title" class="background-lightbox__title">{{ t('gallery.colorFilterTitle', colorFilterFieldLabel) }}</h3>

                    <div class="background-lightbox__sort" role="group" :aria-label="t('gallery.sortSwatches')">
                        <ButtonFilter :active="colorFilterValueSortMode === 'color'" @click="setColorFilterValueSortMode('color')">
                            {{ t('gallery.sortColor') }}
                        </ButtonFilter>

                        <ButtonFilter :active="colorFilterValueSortMode === 'count'" @click="setColorFilterValueSortMode('count')">
                            {{ colorFilterValueSortMode === 'count' && colorFilterValueSortDirection === 'asc' ? t('gallery.leastFirst') : t('gallery.mostFirst') }}
                        </ButtonFilter>
                    </div>
                </div>

                <div class="background-lightbox__grid">
                    <button
                        v-for="item in colorFilterFieldValues"
                        :key="item.hex"
                        type="button"
                        class="background-lightbox__swatch"
                        :class="{ active: colorFilterValue === item.hex.toLowerCase() }"
                        :style="'background-color:' + item.hex"
                        :title="t('common.themesCount', { count: item.count })"
                        @click="selectColorFilterValue(item.hex)"
                    >
                        <span class="background-lightbox__count" :style="{ color: item.textColor, textShadow: item.textShadow }">{{ item.count }}</span>
                        <span class="background-lightbox__hex">{{ item.hex.toLowerCase() }}</span>
                    </button>
                </div>
            </div>
        </div>
    </Teleport>
    </div>
</template>

<script setup>
import ButtonFilter from '@/components/Buttons/ButtonFilter.vue';
import Button from '@/components/Buttons/Button.vue';

const props = defineProps({
    // The page's useThemeFilters() result.
    filters: {
        type: Object,
        required: true,
    },
});

// popular: the Popular filter was picked (the home switches to compact cards).
// rewind: a shuffle from the stuck toolbar; the page scrolls back to the top
// of its list to show the new order.
const emit = defineEmits(['popular', 'rewind']);

const { t } = useI18n();
const { favorites } = useFavorites();
const { pageTheme, setPageTheme } = usePageTheme();

// Top-level refs, so the template unwraps them.
const {
    filter,
    searchQuery,
    sortMode,
    sortDirection,
    colorFilterField,
    colorFilterValue,
    colorFilterFieldMenuOpen,
    colorFilterValueMenuOpen,
    colorFilterValueSortMode,
    colorFilterValueSortDirection,
    colorFilterFieldValues,
    colorFilterFieldLabel,
    colorFilterOptions,
    setFilter,
    setSortMode,
    clearColorFilter,
    openColorFilterFieldMenu,
    closeColorFilterFieldMenu,
    selectColorFilterField,
    closeColorFilterValueMenu,
    selectColorFilterValue,
    setColorFilterValueSortMode,
} = props.filters;

const searchInputId = useId();
const searchInput = ref(null);
const searchButton = ref(null);
const searchFocused = ref(false);
const searchExpanded = computed(() => searchFocused.value || !!searchQuery.value);

async function openSearch() {
    searchFocused.value = true;
    await nextTick();
    searchInput.value?.focus();
}

function onSearchFocusout(event) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
        searchFocused.value = false;
    }
}

function clearSearch() {
    searchQuery.value = '';
    openSearch();
}

async function closeSearch() {
    searchQuery.value = '';
    searchFocused.value = false;
    await nextTick();
    searchButton.value?.$el.focus();
}

const filterButtons = computed(() => [
    { id: 'all', label: t('common.all'), icon: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z' },
    { id: 'light', label: t('common.lightThemes'), icon: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5' },
    { id: 'dark', label: t('common.darkThemes'), icon: 'M20 14a8 8 0 0 1-10-10 9 9 0 1 0 10 10Z' },
    { id: 'popular', label: t('gallery.popular'), icon: 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z' },
    { id: 'favorites', label: favorites.value.length ? t('gallery.favoritesCount', { count: favorites.value.length }) : t('gallery.favorites'), icon: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z' },
]);

function pickFilter(id) {
    if (id === 'popular') {
        pickPopular();
        return;
    }
    setFilter(id);
    clearColorFilter();
}

function pickPopular() {
    setFilter('popular');
    clearColorFilter();
    setSortMode('random');
    emit('popular');
}

function shuffle() {
    const wasStuck = stuck.value;
    setSortMode('random');

    if (wasStuck) {
        nextTick(() => emit('rewind'));
    }
}

const root = ref(null);
const stuck = ref(false);
let ticking = false;

// The toolbar is "stuck" once its top reaches the sticky offset set in CSS.
function updateStuck() {
    ticking = false;
    const element = root.value;
    if (!element) {
        return;
    }
    const stickyTop = parseFloat(getComputedStyle(element).top) || 0;
    const rect = element.getBoundingClientRect();
    const isStuck = rect.top <= stickyTop + 1 && window.scrollY > 0;
    if (isStuck === stuck.value) {
        return;
    }
    // Freeze the toolbar's height while stuck: the filters condense to one
    // row, but the page below mustn't jump (or the stuck state would flicker).
    element.style.height = isStuck ? `${element.offsetHeight}px` : '';
    stuck.value = isStuck;
}

function onScroll() {
    if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateStuck);
    }
}

const colorFieldDialog = ref(null);
const colorValueDialog = ref(null);
useFocusTrap(colorFieldDialog);
useFocusTrap(colorValueDialog);

function onKeydown(event) {
    if (event.key !== 'Escape') {
        return;
    }

    if (colorFilterValueMenuOpen.value) {
        closeColorFilterValueMenu();
    } else if (colorFilterFieldMenuOpen.value) {
        closeColorFilterFieldMenu();
    }
}

// Overlays pause the smooth scroll so the page doesn't move behind them.
watch(
    () => colorFilterFieldMenuOpen.value || colorFilterValueMenuOpen.value,
    (open) => setPageScrollLocked(open),
);

onMounted(() => {
    window.addEventListener('keydown', onKeydown);
    window.addEventListener('scroll', onScroll, { passive: true });
    updateStuck();
});

onUnmounted(() => {
    setPageScrollLocked(false);
    window.removeEventListener('keydown', onKeydown);
    window.removeEventListener('scroll', onScroll);
});
</script>

<style lang="scss" scoped>
@use './GalleryToolbar.scss';
</style>
