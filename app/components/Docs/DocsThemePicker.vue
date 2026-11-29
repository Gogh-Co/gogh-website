<template>
    <!-- Picks the Gogh theme the Docs page is read in. The list opens in the
         flow (the sidebar scrolls), so it is never clipped. Keyboard: the
         search field owns the arrows, Enter picks, Escape closes. -->
    <div ref="root" class="docs-theme-picker" :class="{ 'is-open': open }" @focusout="onFocusOut">
        <span :id="`${id}-label`" class="docs-theme-picker__label">{{ copy.themeLabel }}</span>
        <div class="docs-theme-picker__row">
            <button
                ref="toggle"
                type="button"
                class="docs-theme-picker__face"
                aria-haspopup="listbox"
                :aria-expanded="open"
                :aria-controls="`${id}-panel`"
                :aria-labelledby="`${id}-label ${id}-current`"
                @click="open ? close({ focus: true }) : show()"
                @keydown.down.prevent="show"
            >
                <span class="docs-theme-picker__swatch" :style="swatchStyle(modelValue)" aria-hidden="true"></span>
                <span :id="`${id}-current`" class="docs-theme-picker__name">{{ modelValue?.name || copy.themeOriginal }}</span>
                <svg class="docs-theme-picker__caret" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m12 15.4l-6-6L7.4 8l4.6 4.6L16.6 8L18 9.4z" /></svg>
            </button>
            <!-- Same die as the floating dock's random button: flat, 3D on hover,
                 rolling while the theme list loads. -->
            <button
                type="button"
                class="docs-theme-picker__random random-dice-host"
                :class="{ 'is-loading': randomPending }"
                :aria-label="copy.themeRandom"
                :title="copy.themeRandom"
                :aria-busy="randomPending"
                @pointerenter="$emit('load')"
                @focus="$emit('load')"
                @click="pickRandom"
            >
                <RandomDice />
            </button>
        </div>

        <div v-show="open" :id="`${id}-panel`" class="docs-theme-picker__panel">
            <input
                ref="search"
                v-model="query"
                class="docs-theme-picker__search"
                type="search"
                role="combobox"
                autocomplete="off"
                spellcheck="false"
                aria-autocomplete="list"
                :aria-expanded="open"
                :aria-controls="`${id}-list`"
                :aria-activedescendant="options[activeIndex] ? optionId(activeIndex) : undefined"
                :aria-label="copy.themeSearch"
                :placeholder="copy.themeSearch"
                @keydown="onKeydown"
            >
            <!-- tabindex="-1": a click on an option moves focus to the list, which
                 stays inside the picker, so focusout doesn't close it before the
                 click lands. Options are picked with a mousedown that keeps the
                 search field focused. -->
            <ul :id="`${id}-list`" ref="list" class="docs-theme-picker__list" role="listbox" tabindex="-1" :aria-label="copy.themeLabel" data-lenis-prevent>
                <li
                    v-for="(option, index) in options"
                    :id="optionId(index)"
                    :key="option?.name ?? ''"
                    class="docs-theme-picker__option"
                    :class="{ 'is-active': index === activeIndex }"
                    role="option"
                    :aria-selected="isSelected(option)"
                    @mousedown.prevent
                    @click="pick(option)"
                    @pointermove="activeIndex = index"
                >
                    <span class="docs-theme-picker__swatch" :style="swatchStyle(option)" aria-hidden="true"></span>
                    <span class="docs-theme-picker__option-name">{{ option?.name || copy.themeOriginal }}</span>
                    <svg v-if="isSelected(option)" class="docs-theme-picker__check" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m9.55 18l-5.7-5.7l1.425-1.425L9.55 15.15l9.175-9.175L20.15 7.4z" /></svg>
                </li>
            </ul>
            <p class="docs-theme-picker__status" :class="{ 'is-empty': !loading && !failed && !themes }" role="status">
                <template v-if="loading">{{ copy.themeLoading }}</template>
                <template v-else-if="failed">
                    {{ copy.themeError }}
                    <button type="button" @click="$emit('load')">{{ copy.themeRetry }}</button>
                </template>
                <template v-else-if="themes && query.trim() && options.length === 1">{{ copy.themeEmpty }}</template>
                <template v-else-if="themes">{{ copy.themeCount.replace('{count}', String(options.length - 1)) }}</template>
            </p>
        </div>
    </div>
</template>

<script setup>
import RandomDice from '@/components/Buttons/RandomDice.vue';
import { themePalette } from '@/utils/docsTheme';

const props = defineProps({
    // The chosen theme's colours, or null for the original Docs palette.
    modelValue: { type: Object, default: null },
    // Every theme (colour fields only), or null until it has been loaded.
    themes: { type: Array, default: null },
    loading: { type: Boolean, default: false },
    failed: { type: Boolean, default: false },
    copy: { type: Object, required: true },
});
const emit = defineEmits(['update:modelValue', 'load']);

const id = useId();
const root = ref(null);
const toggle = ref(null);
const search = ref(null);
const list = ref(null);
const open = ref(false);
const query = ref('');
const activeIndex = ref(0);

// null stands for the original palette and always comes first.
const options = computed(() => {
    const needle = query.value.trim().toLocaleLowerCase();
    const themes = props.themes ?? [];
    return [null, ...(needle ? themes.filter((theme) => theme.name.toLocaleLowerCase().includes(needle)) : themes)];
});

watch(query, () => {
    activeIndex.value = 0;
    list.value?.scrollTo({ top: 0 });
});

const swatchCache = new WeakMap();
function swatchStyle(theme) {
    if (!theme) return null;
    if (!swatchCache.has(theme)) {
        // Background with a strip of the eight normal colours along the bottom.
        const colors = themePalette(theme).slice(0, 8);
        const stops = colors.map((color, index) => `${color} ${index * 12.5}% ${(index + 1) * 12.5}%`).join(', ');
        swatchCache.set(theme, {
            backgroundColor: theme.background,
            backgroundImage: `linear-gradient(90deg, ${stops})`,
        });
    }
    return swatchCache.get(theme);
}

function optionId(index) {
    return `${id}-option-${index}`;
}

function isSelected(option) {
    return (option?.name ?? null) === (props.modelValue?.name ?? null);
}

async function show() {
    emit('load');
    open.value = true;
    query.value = '';
    await nextTick();
    const selected = options.value.findIndex(isSelected);
    activeIndex.value = Math.max(0, selected);
    scrollActiveIntoView();
    search.value?.focus({ preventScroll: true });
}

function close({ focus = false } = {}) {
    open.value = false;
    if (focus) toggle.value?.focus({ preventScroll: true });
}

function pick(option) {
    emit('update:modelValue', option);
    close({ focus: true });
}

// A click before the list has arrived waits for it (the die rolls), then picks.
const randomPending = ref(false);
function pickRandom() {
    if (!props.themes?.length) {
        randomPending.value = true;
        emit('load');
        return;
    }
    randomPending.value = false;
    const candidates = props.themes.filter((theme) => theme.name !== props.modelValue?.name);
    emit('update:modelValue', candidates[Math.floor(Math.random() * candidates.length)] ?? props.themes[0]);
}
watch(() => [props.themes, props.failed], ([themes, failed]) => {
    if (!randomPending.value) return;
    if (themes?.length) pickRandom();
    else if (failed) {
        // Show why nothing happened, with the retry button.
        randomPending.value = false;
        show();
    }
});

function scrollActiveIntoView() {
    list.value?.querySelector(`#${CSS.escape(optionId(activeIndex.value))}`)?.scrollIntoView({ block: 'nearest' });
}

function move(index) {
    const count = options.value.length;
    activeIndex.value = (index + count) % count;
    scrollActiveIntoView();
}

function onKeydown(event) {
    switch (event.key) {
        case 'ArrowDown':
            event.preventDefault();
            move(activeIndex.value + 1);
            break;
        case 'ArrowUp':
            event.preventDefault();
            move(activeIndex.value - 1);
            break;
        case 'PageDown':
            event.preventDefault();
            move(Math.min(activeIndex.value + 10, options.value.length - 1));
            break;
        case 'PageUp':
            event.preventDefault();
            move(Math.max(activeIndex.value - 10, 0));
            break;
        case 'Enter':
            event.preventDefault();
            if (options.value[activeIndex.value] !== undefined) pick(options.value[activeIndex.value]);
            break;
        case 'Escape':
            event.preventDefault();
            event.stopPropagation();
            close({ focus: true });
            break;
        default:
            break;
    }
}

// Focus left the picker (Tab away, a click elsewhere): close the list.
function onFocusOut(event) {
    if (open.value && !root.value?.contains(event.relatedTarget)) close();
}

function onDocumentPointerDown(event) {
    if (open.value && !root.value?.contains(event.target)) close();
}
onMounted(() => document.addEventListener('pointerdown', onDocumentPointerDown));
onBeforeUnmount(() => document.removeEventListener('pointerdown', onDocumentPointerDown));
</script>

<style lang="scss" scoped>
@use '@/assets/sass/base' as *;

.docs-theme-picker {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 18px;
    padding-bottom: 18px;
    border-bottom: 1px solid var(--docs-line);
}
.docs-theme-picker__label {
    color: var(--docs-muted);
    font: 500 1rem/1.5 $font_mono;
    letter-spacing: 0.12em;
    text-transform: uppercase;
}
.docs-theme-picker__row { display: flex; gap: 6px; }
.docs-theme-picker__face,
.docs-theme-picker__random {
    display: flex;
    align-items: center;
    min-height: 44px;
    border: 1px solid var(--docs-line);
    background: var(--docs-surface);
    color: inherit;
    cursor: pointer;
    &:hover { border-color: var(--docs-strong); }
}
.docs-theme-picker__face {
    flex: 1;
    min-width: 0;
    gap: 10px;
    padding: 6px 10px;
    font-size: 1.25rem;
    font-weight: 600;
    text-align: start;
}
.docs-theme-picker__random {
    flex: 0 0 44px;
    justify-content: center;
    padding: 0;
    // Like the floating dock: an ink square with the die in paper colour.
    border-color: var(--docs-ink);
    background: var(--docs-ink);
    color: var(--docs-paper);
    transition: background-color 0.3s ease;
    &:hover { border-color: var(--docs-ink); background: color-mix(in srgb, var(--docs-ink) 86%, var(--docs-paper)); }
    &.is-loading { cursor: progress; }
    // The 3D faces are painted to match the button, whatever the theme.
    :deep(.random-dice__face) { background-color: var(--docs-ink); }
    &:hover :deep(.random-dice__face) { background-color: color-mix(in srgb, var(--docs-ink) 86%, var(--docs-paper)); }
    @media (prefers-reduced-motion: reduce) { transition: none; }
}
.docs-theme-picker__name,
.docs-theme-picker__option-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.docs-theme-picker__caret {
    flex: 0 0 auto;
    width: 16px;
    height: 16px;
    transition: transform 0.2s;
    .is-open & { transform: rotate(180deg); }
    @media (prefers-reduced-motion: reduce) { transition: none; }
}

// The original palette's swatch is drawn from the page's own defaults.
.docs-theme-picker__swatch {
    flex: 0 0 auto;
    width: 26px;
    height: 20px;
    border: 1px solid var(--docs-line);
    background:
        linear-gradient(90deg, #15251f 0 50%, #c8edaa 50% 100%) bottom / 100% 6px no-repeat,
        #f0eee7;
}

.docs-theme-picker__panel {
    border: 1px solid var(--docs-line);
    background: var(--docs-surface);
}
.docs-theme-picker__search {
    width: 100%;
    min-height: 42px;
    padding: 8px 12px;
    border: 0;
    border-bottom: 1px solid var(--docs-line);
    background: var(--docs-paper);
    color: inherit;
    font: 1.2rem $font_mono;
    &::placeholder { color: var(--docs-muted); opacity: 1; }
    &:focus-visible { outline: 2px solid var(--docs-strong); outline-offset: -2px; }
}
.docs-theme-picker__list {
    max-height: 300px;
    margin: 0;
    padding: 4px 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    list-style: none;
    &:focus { outline: none; }
}
.docs-theme-picker__option {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 38px;
    padding: 6px 10px;
    font-size: 1.2rem;
    cursor: pointer;
    &.is-active { background: color-mix(in srgb, var(--docs-strong) 14%, var(--docs-surface)); box-shadow: inset 3px 0 var(--docs-strong); }
    &[aria-selected='true'] { font-weight: 650; }
}
.docs-theme-picker__check { flex: 0 0 auto; width: 16px; height: 16px; color: var(--docs-strong); }
.docs-theme-picker__status {
    margin: 0 !important;
    padding: 8px 12px;
    border-top: 1px solid var(--docs-line);
    color: var(--docs-muted);
    font: 1rem/1.5 $font_mono;
    &.is-empty { display: none; }
    button {
        margin-inline-start: 6px;
        padding: 0;
        border: 0;
        background: none;
        color: var(--docs-strong);
        font: inherit;
        text-decoration: underline;
        cursor: pointer;
    }
}
</style>
