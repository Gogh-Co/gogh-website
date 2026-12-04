<template>
    <header
        class="gogh-header"
        @focusin="hidden = false"
        :class="{
            'is-scrolled': scrolled || !overlay,
            'is-hidden': hidden && !mobileNavOpen && !themesMenuOpen,
            'is-menu-open': mobileNavOpen,
        }"
    >
        <div class="gogh-header__inner">
            <NuxtLink to="/" class="gogh-header__brand" :aria-label="t('header.home')" @click="onBrandClick">
                <span class="gogh-header__brand-text">Gogh</span>
                <span class="gogh-header__logo-bar" aria-hidden="true">
                    <span
                        v-for="(color, index) in logoBarColors"
                        :key="index"
                        class="gogh-header__logo-swatch"
                        :style="{ backgroundColor: color, '--i': index }"
                    ></span>
                </span>
            </NuxtLink>

            <nav id="gogh-header-nav" ref="navPanel" data-lenis-prevent class="gogh-header__nav" :class="{ 'is-open': mobileNavOpen }" :style="{ '--signature-gradient': logoSignatureGradient }" :aria-label="t('header.primaryNav')">
                <div ref="headerLinks" class="gogh-header__links">
                    <span class="gogh-header__signature" aria-hidden="true"></span>
                    <div
                        ref="themesMenu"
                        class="gogh-header__themes"
                        :class="{ 'is-open': themesMenuOpen }"
                        :style="{ '--nav-color': logoBarColors[11] }"
                        @pointerenter="onThemesPointerEnter"
                        @pointerleave="onThemesPointerLeave"
                        @focusout="onThemesFocusout"
                        @keydown.esc="closeThemesMenu"
                        @keydown.down.prevent="focusPreviews"
                    >
                        <div class="gogh-header__themes-heading">
                            <NuxtLink to="/#themes" class="gogh-header__nav-link gogh-header__nav-link--featured" :style="{ '--i': 0 }" @focus="themesMenuOpen = true" @click="onNavClick($event, { to: '/#themes' })">
                                <span class="gogh-header__nav-index" aria-hidden="true">01</span>
                                {{ t('header.nav.themes') }}
                            </NuxtLink>
                            <button
                                ref="themesToggle"
                                type="button"
                                class="gogh-header__submenu-toggle"
                                :aria-label="t('header.nav.previews')"
                                :aria-expanded="themesMenuOpen"
                                :aria-controls="themesSubmenuId"
                                @click="themesMenuOpen = !themesMenuOpen"
                            >
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
                            </button>
                        </div>
                        <Transition name="gogh-themes-menu" :duration="{ enter: 600, leave: 240 }">
                            <div v-if="themesMenuOpen" :id="themesSubmenuId" class="gogh-header__submenu">
                                <div class="gogh-header__submenu-surface">
                                    <NuxtLink to="/previews/" class="gogh-header__submenu-link" @click="closeMobileNav">
                                        {{ t('header.nav.previews') }}
                                        <span aria-hidden="true">↗</span>
                                    </NuxtLink>
                                </div>
                            </div>
                        </Transition>
                    </div>

                    <NuxtLink to="/history" class="gogh-header__nav-link" :style="{ '--i': 1, '--nav-color': logoBarColors[9] }" @click="onNavClick($event, { to: '/history' })">
                        <span class="gogh-header__nav-index" aria-hidden="true">02</span>
                        {{ t('header.nav.history') }}
                    </NuxtLink>

                    <div class="gogh-header__resources" role="group" :aria-label="t('header.nav.resources')">
                        <span class="gogh-header__resources-label">{{ t('header.nav.resources') }}</span>
                        <NuxtLink
                            v-for="(link, index) in RESOURCE_LINKS"
                            :key="link.to"
                            :to="link.to"
                            class="gogh-header__nav-link"
                            :style="{ '--i': index + 2, '--nav-color': logoBarColors[link.colorIndex] }"
                            @click="onNavClick($event, link)"
                        >
                            <span class="gogh-header__nav-index" aria-hidden="true">{{ String(index + 3).padStart(2, '0') }}</span>
                            {{ t(link.label) }}
                        </NuxtLink>
                    </div>

                    <NuxtLink to="/wallpapers" class="gogh-header__nav-link" :style="{ '--i': 6, '--nav-color': logoBarColors[3] }" @click="onNavClick($event, { to: '/wallpapers' })">
                        <span class="gogh-header__nav-index" aria-hidden="true">07</span>
                        {{ t('header.nav.wallpapers') }}
                    </NuxtLink>
                </div>

                <div class="gogh-header__tools">
                    <button
                        type="button"
                        class="gogh-header__theme-toggle gogh-header__wireframe-button gogh-header__random wireframe-icon-host random-dice-host"
                        :class="{ 'is-loading': randomLoading, 'is-pressed': randomKeyPressed }"
                        :aria-label="t('header.randomAria')"
                        aria-keyshortcuts="r"
                        :aria-busy="randomLoading"
                        :disabled="randomLoading"
                        @pointerenter="prefetchThemePaths"
                        @focus="prefetchThemePaths"
                        @click="openRandomTheme('button', closeMobileNav)"
                    >
                        <RandomDice variant="wireframe" />
                        <span class="gogh-header__theme-toggle-label">{{ t('header.random') }}</span>

                        <!-- Keyboard hint hanging under the button, like the
                             hero's scroll cue: a long hairline arrow from the
                             R keycap up to the die, with a light running up
                             it. The keycap presses in with R. -->
                        <span class="gogh-header__random-hint" aria-hidden="true">
                            <span class="gogh-header__random-arrow">
                                <svg class="gogh-header__random-arrowhead" xmlns="http://www.w3.org/2000/svg" width="9" height="5" viewBox="0 0 9 5"><path fill="none" stroke="currentColor" stroke-width="1" d="M.5 4.5l4-4l4 4"/></svg>
                                <span class="gogh-header__random-line"></span>
                            </span>
                            <kbd class="gogh-header__random-key">R</kbd>
                        </span>
                    </button>

                    <!-- Site-wide animations switch (useMotion.ts); applying it reloads the page. -->
                    <button
                        type="button"
                        class="gogh-header__theme-toggle gogh-header__wireframe-button wireframe-icon-host"
                        :aria-label="motionOff ? t('header.motionOn') : t('header.motionOff')"
                        :title="motionOff ? t('header.motionOn') : t('header.motionOff')"
                        @click="setMotionOff(!motionOff)"
                    >
                        <MotionStar :off="motionOff" />
                        <span class="gogh-header__theme-toggle-label">{{ motionOff ? t('header.motionOn') : t('header.motionOff') }}</span>
                    </button>

                    <LanguageSwitcher />

                    <AuthControl />
                </div>
            </nav>

            <button
                ref="navToggle"
                type="button"
                class="gogh-header__toggle"
                :class="{ 'is-open': mobileNavOpen }"
                :aria-expanded="mobileNavOpen"
                aria-controls="gogh-header-nav"
                :aria-label="mobileNavOpen ? t('header.closeMenu') : t('header.openMenu')"
                @click="mobileNavOpen = !mobileNavOpen"
            >
                <span></span>
                <span></span>
            </button>
        </div>
    </header>

    <!-- Pages without a full-bleed hero keep their content below the fixed bar. -->
    <div v-if="!overlay" class="gogh-header-spacer" aria-hidden="true"></div>
</template>

<script setup>
import AuthControl from '@/components/Auth/AuthControl.vue';
import LanguageSwitcher from '@/components/I18n/LanguageSwitcher.vue';
import MotionStar from '@/components/Buttons/MotionStar.vue';
import RandomDice from '@/components/Buttons/RandomDice.vue';
import { createHeaderSignature } from '@/utils/headerSignature';

defineProps({
    // The home page lets its hero run under a transparent bar; everywhere
    // else the bar is solid from the start and reserves its own height.
    overlay: {
        type: Boolean,
        default: false,
    },
});

// Labels are message keys.
const RESOURCE_LINKS = [
    { to: '/generator', label: 'header.nav.generator', colorIndex: 10 },
    { to: '/wcsg', label: 'header.nav.wcag', colorIndex: 12 },
    { to: '/docs/', label: 'header.nav.docs', colorIndex: 13 },
    { to: '/terminals', label: 'header.nav.terminals', colorIndex: 14 },
];

const { t } = useI18n();
const mobileNavOpen = ref(false);
const themesMenuOpen = ref(false);
const themesMenu = ref(null);
const themesToggle = ref(null);
const themesSubmenuId = useId();
const headerLinks = ref(null);
const navPanel = ref(null);
const navToggle = ref(null);
let disposeSignature = () => {};

function onThemesPointerEnter(event) {
    if (event.pointerType === 'mouse') {
        themesMenuOpen.value = true;
    }
}

function onThemesPointerLeave(event) {
    if (event.pointerType === 'mouse' && !themesMenu.value?.contains(document.activeElement)) {
        themesMenuOpen.value = false;
    }
}

function onThemesFocusout(event) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
        themesMenuOpen.value = false;
    }
}

// Escape closes the submenu first; with it already closed, the key goes on
// to close the mobile menu.
function closeThemesMenu(event) {
    if (!themesMenuOpen.value) {
        return;
    }
    event.stopPropagation();
    event.preventDefault();
    themesMenuOpen.value = false;
    themesToggle.value?.focus();
}

async function focusPreviews() {
    themesMenuOpen.value = true;
    await nextTick();
    themesMenu.value?.querySelector('.gogh-header__submenu-link')?.focus();
}

function onHeaderPointerdown(event) {
    if (!themesMenu.value?.contains(event.target)) {
        themesMenuOpen.value = false;
    }
}
const scrolled = ref(false);
const hidden = ref(false);
// The light/dark toggle lives in the gallery's filters now; the header still
// applies the saved choice on every page.
const { initPageTheme } = usePageTheme();
const { user, authChecked, checkAuth } = useAuth();
const { initFavorites, mergeAfterLogin, mergedThisSession } = useFavorites();

const logoBarColors = GOGH_LOGO_COLORS;
const signatureColors = logoBarColors.slice(8);
const logoSignatureGradient = `linear-gradient(90deg, ${signatureColors.map((color, index) => `${color} ${index * 100 / signatureColors.length}% ${(index + 1) * 100 / signatureColors.length}%`).join(', ')})`;

const route = useRoute();
const { randomLoading, prefetchThemePaths, openRandomTheme } = useRandomTheme();
const randomKeyPressed = ref(false);
let randomKeyTimer = 0;
// Read after mount: the saved choice lives in localStorage.
const motionOff = ref(false);

// Already on the home page the link would be a no-op, so it scrolls back to
// the top instead (after the mobile menu has released the page scroll).
async function onBrandClick(event) {
    closeMobileNav();
    if (route.path !== '/') {
        return;
    }
    event.preventDefault();
    await nextTick();
    scrollToTarget(0, 0);
}

// A link to a section of the page already open (Themes on the home page)
// glides there like the hero's "Browse the collection" instead of jumping,
// and puts the anchor in the address bar. Other links navigate as usual.
async function onNavClick(event, link) {
    closeMobileNav();
    const [path, hash] = link.to.split('#');
    if (!hash || route.path !== (path || '/')) {
        return;
    }
    event.preventDefault();
    await nextTick();
    history.replaceState(history.state, '', `#${hash}`);
    scrollToTarget(`#${hash}`, 0);
}

// The R key does what the dice button does, unless the key belongs to
// something else: a text field, an open dialog or filter, or a shortcut with
// modifiers (Ctrl+R / Cmd+R still reload the page).
const RANDOM_KEY_OWNERS = 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="listbox"]';

function onRandomKeydown(event) {
    if (event.key !== 'r' && event.key !== 'R') {
        return;
    }
    if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey) {
        return;
    }
    if (event.target instanceof Element && event.target.closest(RANDOM_KEY_OWNERS)) {
        return;
    }
    // Any open overlay owns the keyboard (lightboxes, the color filter, menus).
    if (document.querySelector('[aria-modal="true"], [role="dialog"], dialog[open], .color-filter-lightbox')) {
        return;
    }
    event.preventDefault();
    // Press the R keycap in the hint for a beat.
    randomKeyPressed.value = true;
    clearTimeout(randomKeyTimer);
    randomKeyTimer = setTimeout(() => {
        randomKeyPressed.value = false;
    }, 220);
    openRandomTheme('key', closeMobileNav);
}

function closeMobileNav() {
    mobileNavOpen.value = false;
    themesMenuOpen.value = false;
}

let lastScrollY = 0;
let ticking = false;

// Glass background once the page moves; hides while scrolling down and comes
// back as soon as the visitor scrolls up (or reaches the top).
function onScroll() {
    if (ticking) {
        return;
    }
    ticking = true;
    requestAnimationFrame(() => {
        const y = window.scrollY;
        scrolled.value = y > 24;
        if (y < 160) {
            hidden.value = false;
        } else if (Math.abs(y - lastScrollY) > 6) {
            hidden.value = y > lastScrollY;
        }
        lastScrollY = y;
        ticking = false;
    });
}

// The full-screen mobile menu shouldn't let the page scroll behind it.
watch(mobileNavOpen, (open) => {
    if (!open) {
        themesMenuOpen.value = false;
    }
    if (typeof document === 'undefined') {
        return;
    }
    document.documentElement.classList.toggle('gogh-menu-open', open);
    setPageScrollLocked(open);
    // The panel covers the page: start keyboard focus inside it.
    if (open) {
        nextTick(() => navPanel.value?.querySelector('a[href], button:not([disabled])')?.focus());
    }
});

// Escape closes the open menu and hands focus back to its toggle.
function onMenuKeydown(event) {
    if (event.key === 'Escape' && mobileNavOpen.value) {
        mobileNavOpen.value = false;
        navToggle.value?.focus();
    }
}

// The panel only exists below 992px, and never outlives a navigation.
watch(() => route.fullPath, () => {
    mobileNavOpen.value = false;
});
let desktopQuery = null;
function onDesktopChange(event) {
    if (event.matches) {
        mobileNavOpen.value = false;
    }
}

onMounted(async () => {
    if (headerLinks.value) disposeSignature = createHeaderSignature(headerLinks.value);
    initPageTheme();
    initFavorites();
    motionOff.value = motionOffByUser();

    lastScrollY = window.scrollY;
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onRandomKeydown);
    window.addEventListener('keydown', onMenuKeydown);
    window.addEventListener('pointerdown', onHeaderPointerdown);
    desktopQuery = window.matchMedia('(min-width: 992px)');
    desktopQuery.addEventListener('change', onDesktopChange);

    // Every page mounts its own header: ask the Worker once per visit, not on
    // every navigation (sign-in and sign-out update the state themselves).
    if (!authChecked.value) {
        await checkAuth();
    }

    // Covers sessions that never went through AuthControl's own
    // login()-then-mergeAfterLogin() call: the popup-blocked fallback is a
    // full top-level redirect (see useAuth.ts's login()), which reloads the
    // page and lands here already authenticated, as does simply reloading
    // an existing session. Runs once per session (see mergedThisSession).
    if (user.value && !mergedThisSession.value) {
        mergeAfterLogin(user.value.id);
    }
});

onBeforeUnmount(() => {
    disposeSignature();
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('keydown', onRandomKeydown);
    window.removeEventListener('keydown', onMenuKeydown);
    window.removeEventListener('pointerdown', onHeaderPointerdown);
    desktopQuery?.removeEventListener('change', onDesktopChange);
    clearTimeout(randomKeyTimer);
    document.documentElement.classList.remove('gogh-menu-open');
    if (mobileNavOpen.value) {
        setPageScrollLocked(false);
    }
});
</script>

<style lang="scss" scoped>
@use './Header.scss';
</style>
