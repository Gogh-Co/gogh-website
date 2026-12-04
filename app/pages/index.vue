<template>
    <Header overlay />

    <main id="main" class="home">
        <HeroSection :themes="editorialThemes.featured" @browse="scrollToGallery" />
        <ThemeMarquee :rows="editorialThemes.marqueeRows" />
        <ManifestoText />
        <ThemeShowcase :themes="editorialThemes.featured" />
        <FeatureBento />
        <TerminalsStrip />
        <InstallSteps />

        <div id="themes" class="gogh-content gallery" :style="pageContentStyle">
            <div class="container-fluid">
                <div ref="galleryHeader" class="gallery__header">
                    <p class="section-eyebrow gallery__eyebrow"><span>06</span> {{ t('gallery.eyebrow') }}</p>
                    <div class="gallery__heading">
                        <!-- Hidden for the 100ms setFilter() blanks the filter, so it never flashes "0". -->
                        <p class="gallery__count" aria-live="polite" :style="{ visibility: filter === '' || !resultsReady ? 'hidden' : 'visible' }">
                            <I18nT keypath="gallery.count" tag="" :params="{ count: resultCount }">
                                <template #count><strong ref="galleryCount">{{ n(resultCount) }}</strong></template>
                            </I18nT>
                            <span v-if="resultCount !== totalThemes">{{ t('gallery.ofTotal', { total: totalThemes }) }}</span>
                        </p>
                    </div>
                </div>

                <PersistenceBanner />
            </div>

            <GalleryToolbar class="container-fluid" :filters="filters" @focusin="loadCatalogue" @pointerdown="loadCatalogue" @popular="setViewMode('compact')" @rewind="scrollToGallery">
                <div class="filters__group view-toggle" role="group" :aria-label="t('gallery.viewAria')">
                    <span class="filters__group-label">{{ t('gallery.viewLabel') }}</span>

                    <div class="filters__group-scroll">
                        <ButtonFilter :active="viewMode === 'compact'" :aria-label="t('gallery.compact')" :title="t('gallery.compact')" @click="pickViewMode('compact')">
                            <svg class="toolbar-button__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z" /></svg>
                            <span class="toolbar-button__label">{{ t('gallery.compact') }}</span>
                        </ButtonFilter>

                        <ButtonFilter :active="viewMode === 'detailed'" :aria-label="t('gallery.detailed')" :title="t('gallery.detailed')" @click="pickViewMode('detailed')">
                            <svg class="toolbar-button__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 3h18v7H3zM3 14h18v7H3zM6 6h5M6 17h5" /></svg>
                            <span class="toolbar-button__label">{{ t('gallery.detailed') }}</span>
                        </ButtonFilter>
                    </div>
                </div>

                <!-- Infinite scroll on/off; off shows a "Load more" button so the footer stays reachable. -->
                <div class="filters__group load-toggle" role="group" :aria-label="t('gallery.loadingAria')">
                    <span class="filters__group-label">{{ t('gallery.loadingLabel') }}</span>

                    <div class="filters__group-scroll">
                        <ButtonFilter extra-class="filter-btn--highlight" :active="autoLoad" :aria-pressed="autoLoad" :title="t('gallery.infinite')" @click="toggleAutoLoad">
                            <svg class="toolbar-button__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M18.2 8.4c-2.2 0-3.8 1.8-6.2 3.6s-4 3.6-6.2 3.6a3.6 3.6 0 0 1 0-7.2c2.2 0 3.8 1.8 6.2 3.6s4 3.6 6.2 3.6a3.6 3.6 0 0 0 0-7.2Z" /></svg>
                            <span class="toolbar-button__label">{{ t('gallery.infinite') }}</span>
                        </ButtonFilter>
                    </div>
                </div>
            </GalleryToolbar>


            <br>

            <div v-if="catalogueLoading && !resultsReady" class="container-fluid themes-status" role="status">
                {{ t('common.loadingThemes') }}
            </div>
            <div v-if="themesError" class="container-fluid">
                <div class="row">
                    <div class="col-12">
                        <div class="themes-status themes-status--error">
                            <p role="alert">{{ t('common.fetchThemesError') }}</p>
                            <Button type="button" @click="loadCatalogue">{{ t('stats.tryAgain') }}</Button>
                        </div>
                    </div>
                </div>
            </div>

            <div class="container-fluid">
                <div ref="galleryGrid" class="row gallery-grid" :class="{ 'is-animated': galleryReveal.enabled.value }">
                    <template v-for="theme in visibleThemes" :key="getThemeName(theme) || theme.background + theme.foreground">
                        <div
                            class="gallery-card"
                            :class="viewMode === 'compact' ? 'col-6 col-md-4 col-lg-3 col-xl-2' : 'col-12 col-md-6  col-xl-4'"
                            :style="{ '--card-bg': theme.background, '--card-fg': theme.foreground }"
                        >
                            <div
                                class="terminal-preview"
                                :class="{ 'terminal-preview--detailed': viewMode === 'detailed' }"
                            >
                                <!-- The whole card opens the theme page: a real link
                                     stretched over it, under the favorite and page buttons. -->
                                <NuxtLink
                                    class="terminal-preview__link"
                                    :to="themePagePath(getThemeName(theme))"
                                    :aria-label="t('common.themePage', { name: getThemeName(theme) })"
                                />
                                <FavoriteButton
                                    :active="isFavorite(getThemeName(theme))"
                                    :theme-name="getThemeName(theme)"
                                    @toggle="onToggleFavorite(theme)"
                                />
                                <ThemePageLink :theme-name="getThemeName(theme)" />
                                <CompactThemeCard v-if="viewMode === 'compact'" :theme="theme" />
                                <PreviewTerminal v-else :theme="theme" />
                            </div>
                        </div>
                    </template>
                </div>

                <GalleryLoader
                    v-if="visibleThemes.length && !themesError"
                    :loaded="visibleThemes.length"
                    :total="resultCount"
                    :loading="loadingMore || catalogueLoading"
                    :manual="!autoLoad"
                />

                <div v-if="!autoLoad && nextBatch" class="gallery-more">
                    <Button extra-class="gallery-more__btn" :disabled="loadingMore || catalogueLoading" @click="loadMore">
                        {{ t('gallery.loadMore', { count: nextBatch }) }}
                    </Button>
                </div>

                <div ref="loadMoreSentinel" class="load-more-sentinel" aria-hidden="true"></div>
            </div>

        </div>
    </main>

    <div id=master-dev style="display:none">
        4d 69 67 75 65 6c 20 44 2e 20 51 75 69 6e 74 65 72 6f 20 2d 20 6d 69 67 75 65 6c 64 61 76 69 64 71 40 67 6d 61 69 6c 2e 63 6f 6d
    </div>

    <FavoritesSignInBanner :visible="showFavoritesBanner" @close="dismissFavoritesBanner" />

    <ClientOnly>
        <ShareSite />
    </ClientOnly>
</template>

<script setup>

const { t, n } = useI18n();
const title = () => t('meta.homeTitle');
const description = () => t('meta.siteDescription');

useSeoMeta({
    title,
    description,
    ogTitle: title,
    ogDescription: description,
    ogUrl: canonicalUrl('/'),
    twitterTitle: title,
    twitterDescription: description,
});
useHead({
    link: [{ rel: 'canonical', href: canonicalUrl('/') }],
});

import PreviewTerminal from '@/components/Terminal/PreviewTerminal.vue';
import CompactThemeCard from '@/components/Terminal/CompactThemeCard.vue';
import FavoriteButton from '@/components/Terminal/FavoriteButton.vue';
import ThemePageLink from '@/components/Terminal/ThemePageLink.vue';
import FavoritesSignInBanner from '@/components/Terminal/FavoritesSignInBanner.vue';
import PersistenceBanner from '@/components/Banner/PersistenceBanner.vue';
import Header from '@/components/Header/Header.vue';
import ButtonFilter from '@/components/Buttons/ButtonFilter.vue';
import Button from '@/components/Buttons/Button.vue';
import GalleryToolbar from '@/components/Gallery/GalleryToolbar.vue';
import ShareSite from '@/components/Buttons/ShareSite.vue';
import HeroSection from '@/components/Home/HeroSection.vue';
import ThemeMarquee from '@/components/Home/ThemeMarquee.vue';
import ManifestoText from '@/components/Home/ManifestoText.vue';
import ThemeShowcase from '@/components/Home/ThemeShowcase.vue';
import FeatureBento from '@/components/Home/FeatureBento.vue';
import TerminalsStrip from '@/components/Home/TerminalsStrip.vue';
import InstallSteps from '@/components/Home/InstallSteps.vue';
import GalleryLoader from '@/components/Home/GalleryLoader.vue';
import I18nT from '@/components/I18nT';
import { HOME_GALLERY_PAGE_SIZE as THEMES_PAGE_SIZE, homeThemeSnapshot } from '@/utils/homeThemes';
import { loadThemeCatalogue } from '@/utils/themeData';

const smoothScroll = useSmoothScroll();
const galleryHeader = ref(null);
const galleryGrid = ref(null);
const galleryCount = ref(null);
const galleryReveal = useGalleryReveal(galleryGrid);
const loadingMore = ref(false);
let galleryMotion = null;

function scrollToGallery() {
    loadCatalogue();
    scrollToTarget('#themes', 0);
}

const { favorites, isFavorite, toggleFavorite } = useFavorites();
const { user } = useAuth();

// Nudges anonymous visitors, once, toward signing in so favorites persist
// beyond this browser. Dismissing it is remembered in localStorage so it
// never comes back for that visitor, even across sessions.
const FAVORITES_BANNER_DISMISSED_KEY = 'gogh-favorites-banner-dismissed';
const showFavoritesBanner = ref(false);

function isFavoritesBannerDismissed() {
    try {
        return localStorage.getItem(FAVORITES_BANNER_DISMISSED_KEY) === '1';
    } catch {
        return false;
    }
}

function dismissFavoritesBanner() {
    showFavoritesBanner.value = false;
    try {
        localStorage.setItem(FAVORITES_BANNER_DISMISSED_KEY, '1');
    } catch {
        // Ignore storage failures (private browsing, disabled storage, quota, etc.).
    }
}

function onToggleFavorite(theme) {
    const name = getThemeName(theme);
    toggleFavorite(name, user.value?.id ?? null);
    trackEvent('Favorite', { action: isFavorite(name) ? 'add' : 'remove', theme: name, place: 'gallery' });
    if (!user.value && !isFavoritesBannerDismissed()) {
        showFavoritesBanner.value = true;
    }
}

// The banner is only ever relevant while signed out - if a sign-in completes
// elsewhere (e.g. via the header) while it's open, close it too.
watch(user, (value) => {
    if (value) showFavoritesBanner.value = false;
});

const VIEW_MODE_STORAGE_KEY = 'gogh-gallery-view-mode';

const PAGE_THEME_DARK_STYLE = {
    '--site-background': '#121F2A',
    '--site-foreground': '#e7e7e7',
    '--generator-action-background': '#e7e7e7',
    '--generator-action-foreground': '#0d1926',
    '--code-block-background': '#0d1926',
    '--code-block-foreground': '#e7e7e7',
};

const { data: snapshot } = await useAsyncData('home-theme-snapshot', async () => {
    const catalogue = await loadThemeCatalogue();
    return homeThemeSnapshot(classifyThemes(catalogue));
}, { default: () => homeThemeSnapshot([]) });

const catalogue = shallowRef(null);
let catalogueRequest = null;
const catalogueLoading = ref(false);
const themesError = ref(false);
const themes = computed(() => catalogue.value ?? snapshot.value.gallery);
const editorialThemes = computed(() => snapshot.value.total || !catalogue.value
    ? snapshot.value
    : homeThemeSnapshot(catalogue.value));
const viewMode = ref('compact');
const { pageTheme } = usePageTheme();
const filters = useThemeFilters(themes);
const { filter, searchQuery, sortMode, sortDirection, shuffleOrder, colorFilterValue, filteredThemes } = filters;
const visibleCount = ref(THEMES_PAGE_SIZE);
const loadMoreSentinel = ref(null);
let loadMoreObserver = null;
let catalogueObserver = null;

function loadCatalogue() {
    if (catalogue.value) return;
    if (catalogueRequest) return catalogueRequest;

    catalogueLoading.value = true;
    themesError.value = false;
    catalogueRequest = loadThemeCatalogue()
        .then((list) => {
            catalogue.value = classifyThemes(list);
        })
        .catch(() => {
            themesError.value = true;
        })
        .finally(() => {
            catalogueRequest = null;
            catalogueLoading.value = false;
        });
    return catalogueRequest;
}

const unfiltered = computed(() => filter.value === 'all' && !searchQuery.value && !colorFilterValue.value);
const resultsReady = computed(() => !!catalogue.value || (
    !!snapshot.value.total && unfiltered.value && sortMode.value === 'alphabetical' && sortDirection.value === 'asc'
));
const totalThemes = computed(() => catalogue.value?.length ?? snapshot.value.total);
const resultCount = computed(() => unfiltered.value ? totalThemes.value : filteredThemes.value.length);

function loadCatalogueNearGallery() {
    if (!snapshot.value.total || useRoute().hash === '#themes' || typeof IntersectionObserver === 'undefined') {
        loadCatalogue();
        return;
    }

    catalogueObserver = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        catalogueObserver.disconnect();
        loadCatalogue();
    }, { rootMargin: '0px 0px 500px 0px' });
    if (galleryHeader.value) catalogueObserver.observe(galleryHeader.value);
}

// The view buttons themselves (setViewMode also runs for the Popular filter).
function pickViewMode(mode) {
    setViewMode(mode);
    trackEvent('Gallery View', { view: mode });
}

function setViewMode(mode) {
    viewMode.value = mode;

    try {
        localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
    } catch {
        // Ignore storage failures (private browsing, disabled storage, etc.).
    }
}

// Light mode on the redesigned home: warm "paper" instead of flat grey.
const PAGE_THEME_LIGHT_STYLE = {
    '--site-background': '#EFEBE3',
    '--site-foreground': '#0d1926',
};

const pageContentStyle = computed(() => (pageTheme.value === 'dark' ? PAGE_THEME_DARK_STYLE : PAGE_THEME_LIGHT_STYLE));

function getThemeName(theme) {
    return (theme?.name || theme?.theme || '').toString();
}

const visibleThemes = computed(() => resultsReady.value ? filteredThemes.value.slice(0, visibleCount.value) : []);
const nextBatch = computed(() => Math.min(THEMES_PAGE_SIZE, resultCount.value - visibleThemes.value.length));

// Infinite scroll can be switched off from the toolbar (remembered per browser).
const AUTO_LOAD_STORAGE_KEY = 'gogh-gallery-autoload';
const autoLoad = ref(true);

function toggleAutoLoad() {
    autoLoad.value = !autoLoad.value;
    try {
        localStorage.setItem(AUTO_LOAD_STORAGE_KEY, autoLoad.value ? 'on' : 'off');
    } catch {
        // Ignore storage failures (private browsing, disabled storage, etc.).
    }
    trackEvent('Gallery Load', { mode: autoLoad.value ? 'infinite' : 'button' });
    if (autoLoad.value && sentinelInView) {
        loadMore();
    }
}

// Infinite scroll. With animations on, each batch "decodes" for a beat (the
// loader's bit stream races) before the cards arrive and wave in.
const LOAD_DECODE_MS = 450;
let sentinelInView = false;
let loadMoreTimer = null;

async function loadMore() {
    if (loadingMore.value || !nextBatch.value || themesError.value) {
        return;
    }
    if (!catalogue.value) {
        const countBeforeLoading = visibleCount.value;
        await loadCatalogue();
        if (!catalogue.value || loadingMore.value || visibleCount.value !== countBeforeLoading || !nextBatch.value) return;
    }
    const grow = () => {
        visibleCount.value = Math.min(visibleCount.value + THEMES_PAGE_SIZE, filteredThemes.value.length);
        loadingMore.value = false;
        // Tall screens: keep loading while the end of the list is still visible.
        nextTick(() => {
            if (sentinelInView && autoLoad.value) {
                loadMore();
            }
        });
    };
    if (!galleryReveal.enabled.value) {
        grow();
        return;
    }
    loadingMore.value = true;
    loadMoreTimer = setTimeout(grow, LOAD_DECODE_MS);
}

// New cards (another batch, or a different filter's results) join the reveal.
watch(visibleThemes, () => nextTick(galleryReveal.observeNew));

// A different filter, sort or view replays the whole wave.
watch([filter, colorFilterValue, sortMode, sortDirection, viewMode, shuffleOrder], () => {
    nextTick(galleryReveal.replay);
});

// The theme count decodes from binary whenever the result set changes.
watch(resultCount, () => {
    nextTick(() => binaryDecode(galleryCount.value, { duration: 520 }));
});

watch([filter, searchQuery, colorFilterValue, sortMode, sortDirection, shuffleOrder], () => {
    visibleCount.value = THEMES_PAGE_SIZE;
});

onMounted(() => {
    smoothScroll.start();

    const { gsap, ScrollTrigger } = useGsap();
    // Fonts and lazy images change section heights after first layout.
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });

    // Opening /#themes directly (a shared link): the browser jumps to the
    // anchor before the animated sections above reach their final height, so
    // go there again once the page has loaded and ScrollTrigger refreshed.
    if (useRoute().hash === '#themes' && document.readyState !== 'complete') {
        window.addEventListener('load', () => {
            requestAnimationFrame(() => scrollToTarget('#themes', 0));
        }, { once: true });
    }

    if (!prefersReducedMotion() && galleryHeader.value) {
        galleryMotion = gsap.context(() => {
            gsap.from('.gallery__header > *, .gallery__heading > *', {
                y: 40,
                opacity: 0,
                duration: 1.2,
                stagger: 0.08,
                ease: 'expo.out',
                scrollTrigger: {
                    trigger: galleryHeader.value,
                    start: 'top 85%',
                    // The label and the count decode from binary as they arrive.
                    onEnter: () => {
                        binaryDecode(galleryHeader.value?.querySelector('.gallery__eyebrow'), { delay: 150, duration: 700 });
                        binaryDecode(galleryCount.value, { delay: 300, duration: 800 });
                    },
                },
            });
        }, galleryHeader.value);
    }

    try {
        const savedViewMode = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
        if (savedViewMode === 'compact' || savedViewMode === 'detailed') {
            viewMode.value = savedViewMode;
        }
        autoLoad.value = localStorage.getItem(AUTO_LOAD_STORAGE_KEY) !== 'off';
    } catch {
        // Ignore storage failures (private browsing, disabled storage, etc.).
    }

    loadCatalogueNearGallery();

    if (loadMoreSentinel.value && typeof IntersectionObserver !== 'undefined') {
        loadMoreObserver = new IntersectionObserver((entries) => {
            sentinelInView = entries.some((entry) => entry.isIntersecting);
            if (sentinelInView && autoLoad.value) {
                loadMore();
            }
        }, { rootMargin: '0px 0px 120px 0px' });
        loadMoreObserver.observe(loadMoreSentinel.value);
    }
});

onUnmounted(() => {
    clearTimeout(loadMoreTimer);
    galleryMotion?.revert();
    setPageScrollLocked(false);
    smoothScroll.stop();
    loadMoreObserver?.disconnect();
    catalogueObserver?.disconnect();
});
</script>



<style lang="scss" scoped>
@use '@/pages/index.scss';
</style>
