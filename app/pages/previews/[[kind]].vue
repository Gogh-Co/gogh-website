<template>
    <Header />

    <main id="main" class="gogh-content previews-page" :style="pageContentStyle">
        <div class="previews-page__inner">
            <h1 class="page-title">{{ t('previewsPage.title') }}</h1>

            <nav ref="tabsEl" class="previews-page__tabs" :aria-label="t('previewsPage.sectionsAria')">
                <!-- Slides under whichever tab is active. -->
                <span class="previews-page__indicator" :style="indicatorStyle" aria-hidden="true"></span>
                <NuxtLink
                    v-for="item in KINDS"
                    :key="item.id"
                    :to="`/previews/${item.id}/`"
                    class="previews-page__tab"
                    :class="{ 'is-active': item.id === kind.id }"
                    :aria-current="item.id === kind.id ? 'page' : undefined"
                >
                    {{ t(item.label) }}
                </NuxtLink>
            </nav>

            <!-- Variants: one theme in every preview kind. -->
            <template v-if="isVariants">
                <div v-if="variantTheme" class="previews-page__variants-head">
                    <h2 class="previews-page__variants-name">{{ variantName }}</h2>
                    <NuxtLink class="previews-page__tab" :to="themePagePath(variantName)">{{ t('previewsPage.openTheme') }}</NuxtLink>
                </div>
                <p v-else-if="error" class="previews-page__status">{{ t('common.fetchThemesError') }}</p>
                <p v-else-if="data" class="previews-page__status">{{ t('generator.noThemes') }}</p>
            </template>

            <!-- Same toolbar as the home gallery, minus its Compact / Detailed view. -->
            <GalleryToolbar v-if="!isVariants" :filters="filters" @rewind="scrollToTabs" />

            <p v-if="data && !isVariants" class="previews-page__count" aria-live="polite">
                {{ t('common.themesCount', { count: filteredThemes.length }) }}
                <span v-if="filteredThemes.length !== themes.length">{{ t('gallery.ofTotal', { total: themes.length }) }}</span>
            </p>

            <template v-if="!isVariants">
                <p v-if="error" class="previews-page__status">{{ t('common.fetchThemesError') }}</p>
                <p v-else-if="data && filter && !filteredThemes.length" class="previews-page__status">{{ t('generator.noThemes') }}</p>
            </template>

            <!-- Switching tabs slides the old gallery out and the new one in,
                 from the side the new tab sits on. -->
            <Transition :name="`previews-slide-${direction}`" mode="out-in">
            <div :key="kind.id" class="previews-page__grid" :class="{ 'previews-page__grid--wide': kind.wide }">
                <div v-for="(item, index) in visibleItems" :key="itemKey(item)" class="shot" :style="{ '--i': index % BATCH }">
                    <!-- Picture only: the live preview can't be focused or clicked. -->
                    <div class="shot__stage" aria-hidden="true" inert>
                        <component :is="item.kind.component" :theme="item.theme" v-bind="item.kind.props" />
                    </div>
                    <!-- Shown on hover or keyboard focus; always on touch screens. -->
                    <div class="shot__overlay">
                        <!-- Covers the card: a click anywhere but the actions opens the lightbox. -->
                        <button
                            type="button"
                            class="shot__open"
                            :aria-label="`${t('previewsPage.fullscreen')}: ${itemLabel(item)}`"
                            @click="openLightbox(index, $event)"
                        ></button>
                        <span class="shot__name">{{ itemLabel(item) }}</span>
                        <div v-if="!isVariants" class="shot__actions">
                            <NuxtLink
                                class="shot__action"
                                :to="variantsPath(item.theme)"
                                :aria-label="`${t('previewsPage.variants')}: ${getThemeDisplayName(item.theme)}`"
                            >
                                <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 3h8v8H3zm2 2v4h4V5zm8-2h8v8h-8zm2 2v4h4V5zM3 13h8v8H3zm2 2v4h4v-4zm8-2h8v8h-8zm2 2v4h4v-4z" /></svg>
                                {{ t('previewsPage.variants') }}
                            </NuxtLink>
                            <NuxtLink
                                class="shot__action"
                                :to="themePagePath(getThemeDisplayName(item.theme))"
                                :aria-label="t('common.themePage', { name: getThemeDisplayName(item.theme) })"
                            >
                                <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14 3h7v7h-2V6.41l-9.29 9.3-1.42-1.42L17.59 5H14zM5 5h6v2H5v12h12v-6h2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2" /></svg>
                                {{ t('previewsPage.openTheme') }}
                            </NuxtLink>
                        </div>
                    </div>
                </div>
            </div>
            </Transition>

            <p v-if="!error && (!data || visibleCount < items.length)" ref="sentinel" class="previews-page__status">
                {{ t('gallery.loaderLoading') }}
            </p>
        </div>
    </main>

    <Teleport to="body">
        <Transition name="lightbox">
            <div
                v-if="lightboxTheme"
                ref="lightboxRoot"
                class="lightbox"
                role="dialog"
                aria-modal="true"
                :aria-label="lightboxName"
                @click.self="closeLightbox"
            >
                <header class="lightbox__bar">
                    <span class="lightbox__name">{{ itemLabel(lightboxItem) }}</span>
                    <span class="lightbox__count">{{ lightboxIndex + 1 }} / {{ items.length }}</span>
                    <NuxtLink v-if="!isVariants" class="lightbox__btn" :to="variantsPath(lightboxTheme)">
                        {{ t('previewsPage.variants') }}
                    </NuxtLink>
                    <NuxtLink class="lightbox__btn" :to="themePagePath(lightboxName)">
                        {{ t('previewsPage.openTheme') }}
                    </NuxtLink>
                    <button
                        ref="lightboxCloseButton"
                        type="button"
                        class="lightbox__btn lightbox__btn--icon"
                        :aria-label="t('previewsPage.close')"
                        @click="closeLightbox"
                    >
                        &times;
                    </button>
                </header>

                <button type="button" class="lightbox__arrow lightbox__arrow--prev" :aria-label="t('previewsPage.previous')" @click="stepLightbox(-1)">
                    &#8249;
                </button>

                <Transition :name="`lightbox-step-${lightboxDirection}`" mode="out-in">
                    <!-- data-lenis-prevent: a tall preview scrolls here, not the page. -->
                    <div
                        :key="itemKey(lightboxItem)"
                        class="lightbox__stage"
                        :class="{ 'lightbox__stage--wide': lightboxKind.wide }"
                        data-lenis-prevent
                        @click.self="closeLightbox"
                    >
                        <div class="lightbox__frame" inert>
                            <component :is="lightboxKind.component" :theme="lightboxTheme" v-bind="lightboxKind.props" />
                        </div>
                    </div>
                </Transition>

                <!-- Install command for the theme on screen; follows the arrows. -->
                <InstallCommand class="lightbox__install" tone="solid" :theme-name="lightboxName" place="previews-lightbox" />

                <button type="button" class="lightbox__arrow lightbox__arrow--next" :aria-label="t('previewsPage.next')" @click="stepLightbox(1)">
                    &#8250;
                </button>
            </div>
        </Transition>
    </Teleport>
</template>

<script setup>
import { markRaw } from 'vue';
import Header from '@/components/Header/Header.vue';
import GalleryToolbar from '@/components/Gallery/GalleryToolbar.vue';
import InstallCommand from '@/components/Home/InstallCommand.vue';
import PreviewTerminal from '@/components/Terminal/PreviewTerminal.vue';
import HomePreviewTerminal from '@/components/Terminal/HomePreviewTerminal.vue';
import CodePreviewTerminal from '@/components/Terminal/CodePreviewTerminal.vue';
import BlogPreview from '@/components/Terminal/BlogPreview.vue';
import OmarchyPreview from '@/components/Terminal/OmarchyPreview.vue';
import QuickshellPreview from '@/components/Terminal/QuickshellPreview.vue';
import SessionPoster from '@/components/Terminal/SessionPoster.vue';

// Same previews as a theme page (ThemePreviews, ThemeSession), one per tab.
const KINDS = [
    { id: 'palette', label: 'previews.palette.title', component: markRaw(PreviewTerminal) },
    { id: 'home', label: 'previews.home.title', component: markRaw(HomePreviewTerminal) },
    { id: 'javascript', label: 'previews.javascript.title', component: markRaw(CodePreviewTerminal), props: { language: 'javascript' } },
    { id: 'python', label: 'previews.python.title', component: markRaw(CodePreviewTerminal), props: { language: 'python' } },
    { id: 'blog', label: 'previews.blog.title', component: markRaw(BlogPreview), wide: true },
    { id: 'omarchy', label: 'previews.omarchy.title', component: markRaw(OmarchyPreview), wide: true },
    { id: 'quickshell', label: 'previews.quickshell.title', component: markRaw(QuickshellPreview), wide: true },
    { id: 'session', label: 'previewsPage.session', component: markRaw(SessionPoster), wide: true },
];
// /previews/variants/?theme=<slug>: not a tab, one theme in every kind above.
const VARIANTS = { id: 'variants', label: 'previewsPage.variants', wide: true };
const BATCH = 24;

// One page instance for every tab, so switching tabs keeps the filters and
// can animate between galleries instead of remounting the page.
definePageMeta({ key: 'previews' });

const route = useRoute();
const requested = computed(() => [...KINDS, VARIANTS].find((item) => item.id === (route.params.kind || 'palette')));
if (!requested.value) {
    throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: true });
}
const kind = computed(() => requested.value ?? KINDS[0]);
const isVariants = computed(() => kind.value === VARIANTS);

const { t } = useI18n();
// Browser only: the full ~1,200-theme list is too big for every page's payload.
const { data, error } = useLazyAsyncData('previews-themes', async () => (await fetchThemeList())
    .filter((theme) => getThemeDisplayName(theme))
    .sort((a, b) => getThemeDisplayName(a).localeCompare(getThemeDisplayName(b))), { server: false });
const themes = computed(() => classifyThemes(data.value ?? []));

// Filters, sort and search: shared with the home gallery (GalleryToolbar).
const filters = useThemeFilters(themes);
const { filter, searchQuery, sortMode, sortDirection, shuffleOrder, colorFilterValue, filteredThemes } = filters;

// The light/dark page background picked in the toolbar: the home gallery's
// colors, buttons included.
const { pageTheme } = usePageTheme();
const pageContentStyle = computed(() => (pageTheme.value === 'dark'
    ? {
        '--site-background': '#121F2A',
        '--site-foreground': '#e7e7e7',
        '--generator-action-background': '#e7e7e7',
        '--generator-action-foreground': '#0d1926',
    }
    : { '--site-background': '#EFEBE3', '--site-foreground': '#0d1926' }));

// What the grid shows: every filtered theme in the tab's kind, or on the
// variants page one theme in every kind.
const variantTheme = computed(() => {
    const slug = String(route.query.theme || '').toLowerCase();
    return isVariants.value && slug ? themes.value.find((theme) => themeSlug(getThemeDisplayName(theme)) === slug) ?? null : null;
});
const variantName = computed(() => getThemeDisplayName(variantTheme.value));
const items = computed(() => {
    if (isVariants.value) {
        return variantTheme.value ? KINDS.map((item) => ({ theme: variantTheme.value, kind: item })) : [];
    }
    return filteredThemes.value.map((theme) => ({ theme, kind: kind.value }));
});
// After variantName: the title names the theme on the variants page.
const title = () => t('meta.previewsTitle', {
    kind: isVariants.value ? [variantName.value, t(VARIANTS.label)].filter(Boolean).join(' · ') : t(kind.value.label),
});
const description = () => t('meta.previewsDescription');
const pageUrl = computed(() => canonicalUrl(`/previews/${kind.value.id}/`));

useSeoMeta({
    title,
    description,
    ogTitle: title,
    ogDescription: description,
    ogUrl: pageUrl,
    twitterTitle: title,
    twitterDescription: description,
    // One page per theme behind a query string: the theme page is the one to index.
    robots: () => (isVariants.value ? 'noindex' : undefined),
});
useHead({
    link: [{ rel: 'canonical', href: pageUrl }],
});

const itemLabel = (item) => (isVariants.value ? t(item.kind.label) : getThemeDisplayName(item.theme));
const itemKey = (item) => `${item.kind.id}:${getThemeDisplayName(item.theme)}`;
const variantsPath = (theme) => ({ path: '/previews/variants/', query: { theme: themeSlug(getThemeDisplayName(theme)) } });

// Infinite scroll: one batch more each time the status line nears the viewport.
const visibleCount = ref(BATCH);
const visibleItems = computed(() => items.value.slice(0, visibleCount.value));
const sentinel = ref(null);
let observer = null;
let inView = false;
let timer = null;

function loadMore() {
    if (timer || visibleCount.value >= items.value.length) {
        return;
    }
    visibleCount.value += BATCH;
    // Let the new batch lay out first; keep going while the line is still in view.
    timer = setTimeout(() => {
        timer = null;
        if (inView) {
            loadMore();
        }
    }, 200);
}

// Slide direction: forward when the new tab sits to the right of the old one.
const direction = ref('next');
watch(() => kind.value.id, (id, oldId) => {
    direction.value = KINDS.findIndex((item) => item.id === id) > KINDS.findIndex((item) => item.id === oldId) ? 'next' : 'prev';
    visibleCount.value = BATCH;
    nextTick(moveIndicator);
    // Deep in a gallery, bring the tabs back into view for the new one.
    if (tabsEl.value && tabsEl.value.getBoundingClientRect().top < 0) {
        scrollToTabs();
    }
});

function scrollToTabs() {
    scrollToTarget(tabsEl.value, -100);
}

watch([filter, searchQuery, colorFilterValue, sortMode, sortDirection, shuffleOrder], () => {
    visibleCount.value = BATCH;
});

const tabsEl = ref(null);
const indicatorStyle = ref({ opacity: 0 });
let tabsObserver = null;

function moveIndicator() {
    const active = tabsEl.value?.querySelector('.is-active');
    if (!active) {
        // The variants page has no tab of its own.
        indicatorStyle.value = { ...indicatorStyle.value, opacity: 0 };
    } else {
        indicatorStyle.value = {
            width: `${active.offsetWidth}px`,
            height: `${active.offsetHeight}px`,
            transform: `translate(${active.offsetLeft}px, ${active.offsetTop}px)`,
        };
    }
}

onMounted(() => {
    moveIndicator();
    // Tabs wrap and change width with the language and the viewport.
    if (typeof ResizeObserver !== 'undefined') {
        tabsObserver = new ResizeObserver(moveIndicator);
        tabsObserver.observe(tabsEl.value);
    }
});

watch(sentinel, (element) => {
    observer?.disconnect();
    if (element && typeof IntersectionObserver !== 'undefined') {
        observer = new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting;
            if (inView) {
                loadMore();
            }
        }, { rootMargin: '800px 0px' });
        observer.observe(element);
    }
});

// Lightbox: the same preview, full size, stepping through the filtered list.
const lightboxIndex = ref(null);
const lightboxDirection = ref('next');
const lightboxCloseButton = ref(null);
const lightboxRoot = ref(null);
useFocusTrap(lightboxRoot);
const lightboxItem = computed(() => (lightboxIndex.value === null ? null : items.value[lightboxIndex.value] ?? null));
const lightboxTheme = computed(() => lightboxItem.value?.theme ?? null);
const lightboxKind = computed(() => lightboxItem.value?.kind ?? kind.value);
const lightboxName = computed(() => getThemeDisplayName(lightboxTheme.value));
let lightboxOpener = null;

function lockScroll(locked) {
    document.documentElement.style.overflow = locked ? 'hidden' : '';
    setPageScrollLocked(locked);
}

function openLightbox(index, event) {
    lightboxOpener = event?.currentTarget ?? null;
    lightboxIndex.value = index;
    lockScroll(true);
    nextTick(() => lightboxCloseButton.value?.focus());
}

function closeLightbox() {
    if (lightboxIndex.value === null) {
        return;
    }
    lightboxIndex.value = null;
    lockScroll(false);
    lightboxOpener?.focus();
    lightboxOpener = null;
}

function stepLightbox(step) {
    const total = items.value.length;
    if (lightboxIndex.value === null || !total) {
        return;
    }
    lightboxDirection.value = step > 0 ? 'next' : 'prev';
    lightboxIndex.value = (lightboxIndex.value + step + total) % total;
}

function onLightboxKeydown(event) {
    if (lightboxIndex.value === null) {
        return;
    }
    if (event.key === 'Escape') {
        closeLightbox();
    } else if (event.key === 'ArrowLeft') {
        stepLightbox(-1);
    } else if (event.key === 'ArrowRight') {
        stepLightbox(1);
    }
}

// Following a link out of the lightbox (or a filter change emptying it)
// must not leave the page locked.
watch(lightboxTheme, (theme) => {
    if (!theme && lightboxIndex.value !== null) {
        closeLightbox();
    }
});
// The lightbox's Variants link stays on this page instance: close it there.
watch(() => route.fullPath, closeLightbox);

onMounted(() => window.addEventListener('keydown', onLightboxKeydown));

onBeforeUnmount(() => {
    window.removeEventListener('keydown', onLightboxKeydown);
    if (lightboxIndex.value !== null) {
        lockScroll(false);
    }
    observer?.disconnect();
    tabsObserver?.disconnect();
    clearTimeout(timer);
});
</script>

<style lang="scss" scoped>
@use '@/assets/sass/base' as *;

$ease-out: cubic-bezier(0.16, 1, 0.3, 1);

.previews-page__inner {
    overflow-x: clip;
    max-width: 1600px;
    margin: 0 auto;
    padding: 0 16px 60px;
}

.previews-page__tabs {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0 0 32px;
}

.previews-page__tab {
    position: relative;
    padding: 6px 12px;
    border: 1px solid color-mix(in srgb, currentColor 25%, transparent);
    color: inherit;
    font-family: $font_mono;
    font-size: 1.2rem;
    letter-spacing: 0.04em;
    text-decoration: none;
    text-transform: uppercase;
    transition: border-color 0.4s $ease-out, opacity 0.4s $ease-out;

    &:not(.is-active) {
        opacity: 0.7;
    }

    &:hover {
        border-color: currentColor;
        opacity: 1;
    }
}

// Positioned from the active tab's box (see moveIndicator); the tabs paint over it.
.previews-page__indicator {
    position: absolute;
    top: 0;
    left: 0;
    border: 1px solid currentColor;
    background: color-mix(in srgb, currentColor 12%, transparent);
    pointer-events: none;
    transition: transform 0.6s $ease-out, width 0.6s $ease-out, height 0.6s $ease-out, opacity 0.3s ease;

    @media (prefers-reduced-motion: reduce) {
        transition: none;
    }
}

// Doubled up to beat the site-wide `.gogh-content p` margins.
.previews-page .previews-page__count {
    margin: 0 0 16px;
    font-family: $font_mono;
    font-size: 1.2rem;
    text-align: end;
    opacity: 0.75;
}

// Tab change: the gallery leaves toward one side and the next one arrives
// from the other, with a blur that settles as it lands.
.previews-slide-next-enter-active,
.previews-slide-prev-enter-active {
    transition: transform 0.8s $ease-out, opacity 0.6s ease, filter 0.8s $ease-out;
}

.previews-slide-next-leave-active,
.previews-slide-prev-leave-active {
    transition: transform 0.35s cubic-bezier(0.7, 0, 0.84, 0), opacity 0.35s ease, filter 0.35s ease;
}

.previews-slide-next-enter-from,
.previews-slide-prev-leave-to {
    opacity: 0;
    filter: blur(8px);
    transform: translateX(12vw);
}

.previews-slide-next-leave-to,
.previews-slide-prev-enter-from {
    opacity: 0;
    filter: blur(8px);
    transform: translateX(-12vw);
}

@media (prefers-reduced-motion: reduce) {
    .previews-slide-next-enter-active,
    .previews-slide-prev-enter-active,
    .previews-slide-next-leave-active,
    .previews-slide-prev-leave-active {
        transition: opacity 0.2s ease;
    }

    .previews-slide-next-enter-from,
    .previews-slide-prev-leave-to,
    .previews-slide-next-leave-to,
    .previews-slide-prev-enter-from {
        filter: none;
        transform: none;
    }
}

.previews-page__grid {
    display: grid;
    gap: 32px;
    align-items: start;

    @include m992 {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    @include m1800 {
        grid-template-columns: repeat(3, minmax(0, 1fr));
    }
}

// Blog, desktops and the session need the room: one to a row until the
// screen is wide enough for two.
.previews-page__grid--wide {
    @include m992 {
        grid-template-columns: minmax(0, 1fr);
    }

    @include m1800 {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}

.shot {
    position: relative;
    overflow: hidden;
    box-shadow: 0 10px 24px rgba(5, 10, 15, 0.12);
    transition: transform 0.6s $ease-out, box-shadow 0.6s $ease-out;
    // Each batch fades up in reading order as it arrives (and again on a tab change).
    animation: shot-in 0.9s $ease-out backwards;
    animation-delay: calc(var(--i, 0) * 45ms);

    &:hover {
        transform: translateY(-6px);
        box-shadow: 0 24px 48px rgba(5, 10, 15, 0.24);
    }

    @media (prefers-reduced-motion: reduce) {
        animation: none;
        transition: none;
    }
}

@keyframes shot-in {
    from {
        opacity: 0;
        transform: translateY(32px) scale(0.98);
    }
}

// Zoomed out: the preview lays out wider than the card, so it is a
// thumbnail of the full-size preview instead of a squeezed one.
.shot__stage {
    zoom: 0.62;

    @include m992 {
        zoom: 0.72;
    }

    pointer-events: none;

    // Previews keep a bottom margin for the theme page; here it would show
    // as an empty strip under the card.
    > :deep(*),
    :deep(.terminal-frame),
    :deep(.terminal) {
        margin: 0;
    }
}

// Hover layer: a scrim with the theme name and the two actions.
.shot__overlay {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    padding: 16px;
    background: linear-gradient(180deg, rgba(8, 14, 20, 0.35), rgba(8, 14, 20, 0.72));
    backdrop-filter: blur(2px);
    color: #fff;
    opacity: 0;
    transition: opacity 0.45s $ease-out;

    .shot:hover &,
    .shot:focus-within & {
        opacity: 1;
    }

    // No hover on touch screens: keep a light version visible at the bottom.
    @media (hover: none) {
        justify-content: flex-end;
        opacity: 1;
        background: linear-gradient(180deg, transparent 50%, rgba(8, 14, 20, 0.7));
        backdrop-filter: none;
    }
}

// The card's click target, under the name and the actions.
.shot__open {
    position: absolute;
    inset: 0;
    padding: 0;
    border: 0;
    background: transparent;
    cursor: pointer;

    &:focus-visible {
        outline: 2px solid #fff;
        outline-offset: -4px;
    }
}

.shot__actions {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    justify-content: center;
}

.shot__name {
    position: relative;
    pointer-events: none;
    font-family: $font_mono;
    font-size: 1.5rem;
    letter-spacing: 0.04em;
    text-align: center;
    text-shadow: 0 1px 8px rgba(0, 0, 0, 0.5);
    transform: translateY(10px);
    transition: transform 0.5s $ease-out;

    @media (hover: none) {
        transform: none;
    }
}

.shot__action {
    display: inline-flex;
    gap: 8px;
    align-items: center;
    padding: 10px 16px;
    border: 1px solid rgba(255, 255, 255, 0.55);
    border-radius: 0;
    background: rgba(255, 255, 255, 0.1);
    color: #fff;
    font-family: $font_mono;
    font-size: 1.2rem;
    letter-spacing: 0.06em;
    text-decoration: none;
    text-transform: uppercase;
    transform: translateY(14px);
    transition: transform 0.5s $ease-out, background-color 0.25s ease, color 0.25s ease, border-color 0.25s ease;

    &:nth-child(2) {
        transition-delay: 0.05s, 0s, 0s, 0s;
    }

    svg {
        width: 16px;
        height: 16px;
    }

    &:hover,
    &:focus-visible {
        border-color: #fff;
        background: #fff;
        color: #0d1926;
        outline: none;
    }
}

.previews-page__variants-head {
    display: flex;
    flex-wrap: wrap;
    gap: 12px 20px;
    align-items: center;
    justify-content: space-between;
    margin: 0 0 24px;
}

// Doubled up to beat the site-wide heading margins.
.previews-page .previews-page__variants-name {
    margin: 0;
    font-family: $font_mono;
    font-size: 2.4rem;
}

.shot:hover,
.shot:focus-within {
    .shot__name,
    .shot__action {
        transform: none;
    }
}

@media (hover: none) {
    .shot__action {
        transform: none;
    }
}

.previews-page__status {
    margin: 32px 0 0;
    text-align: center;
    font-family: $font_mono;
    font-size: 1.3rem;
}

// Lightbox ------------------------------------------------------------------
.lightbox {
    position: fixed;
    z-index: 2000;
    inset: 0;
    display: flex;
    // Bar on top, preview below it, install command last; the stage shrinks
    // to fit the screen. Too short a screen (landscape phones) scrolls the
    // dialog while the bar, with Close, stays pinned.
    flex-direction: column;
    gap: 16px;
    align-items: center;
    padding: 0 16px 24px;
    overflow-y: auto;
    overscroll-behavior: contain;
    background: rgba(6, 10, 14, 0.9);
    backdrop-filter: blur(10px);
    color: #fff;

    @include m768 {
        padding: 0 88px 32px;
    }
}

.lightbox__bar {
    position: sticky;
    top: 0;
    z-index: 2;
    flex: 0 0 auto;
    align-self: stretch;
    display: flex;
    // Two links and Close: on a phone the buttons drop under the name.
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
    margin: 0 -16px;
    padding: 14px 16px;
    background: rgba(6, 10, 14, 0.85);

    @include m768 {
        margin: 0 -88px;
        padding: 18px 28px;
    }
}

.lightbox__name {
    overflow: hidden;
    font-family: $font_mono;
    font-size: 1.6rem;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.lightbox__count {
    margin-right: auto;
    font-family: $font_mono;
    font-size: 1.2rem;
    opacity: 0.6;
}

.lightbox__btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 40px;
    padding: 0 14px;
    border: 1px solid rgba(255, 255, 255, 0.4);
    background: transparent;
    color: #fff;
    font-family: $font_mono;
    font-size: 1.2rem;
    letter-spacing: 0.06em;
    text-decoration: none;
    text-transform: uppercase;
    white-space: nowrap;
    cursor: pointer;
    transition: background-color 0.25s ease, color 0.25s ease, border-color 0.25s ease;

    &:hover,
    &:focus-visible {
        border-color: #fff;
        background: #fff;
        color: #0d1926;
        outline: none;
    }
}

.lightbox__btn--icon {
    width: 40px;
    padding: 0;
    font-size: 2.4rem;
    line-height: 1;
}

.lightbox__arrow {
    position: absolute;
    z-index: 1;
    top: 50%;
    width: 48px;
    height: 72px;
    border: none;
    background: rgba(255, 255, 255, 0.08);
    color: #fff;
    font-size: 4rem;
    line-height: 1;
    cursor: pointer;
    transform: translateY(-50%);
    transition: background-color 0.25s ease;

    &:hover,
    &:focus-visible {
        background: rgba(255, 255, 255, 0.22);
        outline: none;
    }

    &--prev {
        left: 8px;
    }

    &--next {
        right: 8px;
    }

    @include m768 {
        &--prev {
            left: 20px;
        }

        &--next {
            right: 20px;
        }
    }
}

.lightbox__stage {
    width: min(1100px, 100%);
    // Centered in the room left under the bar (auto margins collapse to 0
    // when the dialog has to scroll).
    margin-top: auto;
    max-height: 100%;
    min-height: 0;
    overflow: auto;
    overscroll-behavior: contain;
}

// Desktops are 1100 x 620 mockups: as wide as the screen allows while the
// whole picture still fits in the height.
.lightbox__stage--wide {
    // 120px for the bar and padding, 120px more for the install command;
    // never narrower than 480px (short screens scroll instead).
    width: min(1500px, 100%, max(480px, calc((100vh - 240px) * 1.75)));
}

// Its own width, not the preview's (which shrinks with the screen height),
// with the Linux / macOS tabs centered over the command.
.lightbox .lightbox__install {
    flex: 0 0 auto;
    width: min(1100px, 100%);
    max-width: none;
    margin-bottom: auto;

    :deep(.install-cmd__tabs) {
        display: grid;
        width: fit-content;
        margin: 0 auto 10px;
    }
}

.lightbox__frame {
    filter: drop-shadow(0 30px 60px rgba(0, 0, 0, 0.5));

    > :deep(*),
    :deep(.terminal-frame),
    :deep(.terminal) {
        margin: 0;
    }
}

// Open / close: the backdrop fades while the preview grows into place.
.lightbox-enter-active,
.lightbox-leave-active {
    transition: opacity 0.4s $ease-out;

    .lightbox__stage {
        transition: transform 0.55s $ease-out;
    }
}

.lightbox-enter-from,
.lightbox-leave-to {
    opacity: 0;

    .lightbox__stage {
        transform: scale(0.92) translateY(20px);
    }
}

// Previous / next: a short slide in the direction of travel.
.lightbox-step-next-enter-active,
.lightbox-step-prev-enter-active {
    transition: transform 0.5s $ease-out, opacity 0.35s ease;
}

.lightbox-step-next-leave-active,
.lightbox-step-prev-leave-active {
    transition: transform 0.2s ease-in, opacity 0.2s ease-in;
}

.lightbox-step-next-enter-from,
.lightbox-step-prev-leave-to {
    opacity: 0;
    transform: translateX(60px);
}

.lightbox-step-next-leave-to,
.lightbox-step-prev-enter-from {
    opacity: 0;
    transform: translateX(-60px);
}

@media (prefers-reduced-motion: reduce) {
    .lightbox-enter-active .lightbox__stage,
    .lightbox-leave-active .lightbox__stage,
    .lightbox-step-next-enter-active,
    .lightbox-step-prev-enter-active,
    .lightbox-step-next-leave-active,
    .lightbox-step-prev-leave-active {
        transition: opacity 0.15s ease;
        transform: none;
    }
}
</style>
