<template>
    <Header />

    <main id="main"
        class="gogh-content"
        :style="{ '--site-background': siteBackgroundColor, '--site-foreground': siteForegroundColor }"
    >
        <div class="container generator-page">
            <div class="row">
                <div class="col-md-12">
                    <h1 class="page-title">{{ t('generator.title') }}</h1>
                </div>
            </div>

            <div class="row terminal-row">
                <div class="col-md-12">
                    <GeneratorTerminal
                        :theme="previewTheme"
                        :flat="hasAdjustedSiteBackground"
                        @update-color="onTerminalColorUpdate"
                    />
                </div>
            </div>

            <div class="row terminal-actions-row">
                <div class="col-md-12">
                    <div
                        class="terminal-actions"
                        :style="{
                            '--generator-action-background': actionBackgroundColor,
                            '--generator-action-foreground': actionForegroundColor,
                        }"
                    >
                        <Button class="btn" type="button" @click="downloadTheme">
                            {{ t('generator.downloadYml') }}
                        </Button>
                        <Button class="btn" type="button" @click="resetTheme">
                            {{ t('generator.reset') }}
                        </Button>
                        <div class="site-background-control">
                            <label for="site-background">{{ t('generator.background') }}</label>
                            <span aria-hidden="true">{{ t('common.dark') }}</span>
                            <input
                                id="site-background"
                                v-model.number="siteBackgroundLightness"
                                type="range"
                                min="0"
                                max="255"
                                :aria-valuetext="siteBackgroundDescription"
                                :aria-label="t('generator.backgroundAria')"
                                @input="hasAdjustedSiteBackground = true"
                            >
                            <span aria-hidden="true">{{ t('common.light') }}</span>
                        </div>
                        <div class="theme-source-control" @focusout="onSourceFocusOut">
                            <label for="theme-source-search">{{ t('generator.from') }}</label>
                            <div class="theme-source-combobox">
                                <input
                                    id="theme-source-search"
                                    ref="sourceInput"
                                    v-model="sourceQuery"
                                    type="search"
                                    role="combobox"
                                    aria-autocomplete="list"
                                    aria-controls="theme-source-options"
                                    :aria-expanded="sourceMenuOpen"
                                    :aria-activedescendant="activeSourceOptionId"
                                    autocomplete="off"
                                    :placeholder="t('generator.searchThemes')"
                                    @focus="openSourceMenu"
                                    @input="onSourceInput"
                                    @keydown.down.prevent="moveSourceOption(1)"
                                    @keydown.up.prevent="moveSourceOption(-1)"
                                    @keydown.enter.prevent="selectActiveSource"
                                    @keydown.esc.prevent="closeSourceMenu"
                                >
                                <button
                                    type="button"
                                    class="theme-source-toggle"
                                    :aria-label="t('generator.toggleList')"
                                    :aria-expanded="sourceMenuOpen"
                                    @click="toggleSourceMenu"
                                >
                                    <span aria-hidden="true">⌄</span>
                                </button>
                                <div
                                    v-if="sourceMenuOpen"
                                    class="theme-source-options"
                                >
                                    <div id="theme-source-options" role="listbox" :aria-busy="sourceLoading">
                                        <button
                                            v-for="(theme, index) in filteredSourceThemes"
                                            :id="`theme-source-option-${index}`"
                                            :key="theme.name"
                                            type="button"
                                            role="option"
                                            :aria-selected="theme.name === selectedSourceName"
                                            tabindex="-1"
                                            :class="{ 'is-active': index === activeSourceIndex }"
                                            @mousedown.prevent
                                            @click="selectSourceTheme(theme)"
                                        >
                                            <span
                                                class="theme-source-swatch"
                                                :style="{ backgroundColor: sanitizeHex(theme.background) }"
                                                aria-hidden="true"
                                            ></span>
                                            {{ theme.name }}
                                        </button>
                                    </div>
                                    <p v-if="sourceLoading" class="theme-source-empty" role="status">
                                        {{ t('common.loadingThemes') }}
                                    </p>
                                    <template v-else-if="sourceError">
                                        <p class="theme-source-empty" role="alert">{{ t('common.fetchThemesError') }}</p>
                                        <button type="button" @click="retrySourceThemes">{{ t('stats.tryAgain') }}</button>
                                    </template>
                                    <p v-else-if="!filteredSourceThemes.length" class="theme-source-empty" role="status">
                                        {{ t('generator.noThemes') }}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                    <p v-if="showRequiredError" id="generator-required-note" class="required-note" role="alert">
                        {{ t('generator.requiredNote') }}
                    </p>
                    <p v-if="hexErrorKeys.length" id="generator-hex-error" class="required-note" role="alert">
                        {{ t('generator.invalidHex') }} ({{ hexErrorKeys.join(', ') }})
                    </p>
                </div>
            </div>

            <div class="row">
                <div class="col-md-6">
                    <div class="generator-card">
                        <h3>{{ t('generator.themeData') }}</h3>

                        <div class="theme-meta-rows">
                            <div class="field-wrap">
                                <label for="name">{{ t('generator.name') }}</label>
                                <input
                                    id="name"
                                    v-model="form.name"
                                    type="text"
                                    required
                                    :class="{ 'input-error': showRequiredError && isNameInvalid }"
                                    :aria-invalid="showRequiredError && isNameInvalid"
                                    :aria-describedby="showRequiredError && isNameInvalid ? 'generator-required-note' : undefined"
                                    @input="clearRequiredError"
                                >
                            </div>

                            <div class="field-wrap">
                                <label for="author">{{ t('generator.author') }}</label>
                                <input
                                    id="author"
                                    v-model="form.author"
                                    type="text"
                                    required
                                    :class="{ 'input-error': showRequiredError && isAuthorInvalid }"
                                    :aria-invalid="showRequiredError && isAuthorInvalid"
                                    :aria-describedby="showRequiredError && isAuthorInvalid ? 'generator-required-note' : undefined"
                                    @input="clearRequiredError"
                                >
                            </div>

                            <div class="field-wrap">
                                <label for="variant">{{ t('generator.variant') }}</label>
                                <select id="variant" v-model="form.variant">
                                    <option value="dark">dark</option>
                                    <option value="light">light</option>
                                </select>
                            </div>
                        </div>

                        <div class="colors-columns">
                            <div class="colors-grid">
                                <div class="field-wrap" v-for="key in colorKeysLeft" :key="key">
                                    <label :for="key">{{ key }}</label>
                                    <div class="color-input-wrap">
                                        <color-picker
                                            v-model="form[key]"
                                            :storage-key="`generator-${key}`"
                                            with-hex-input
                                            :with-colors-history="6"
                                            v-slot="{ show }"
                                        >
                                            <button
                                                class="picker-btn"
                                                type="button"
                                                :style="`background-color: ${sanitizeHex(form[key])}`"
                                                :aria-label="t('generator.pickColor', { key })"
                                                @click.stop.prevent="show($event)"
                                            ></button>
                                        </color-picker>
                                        <input
                                            :id="key"
                                            v-model="form[key]"
                                            type="text"
                                            placeholder="#RRGGBB"
                                            :class="{ 'input-error': hexError(key) }"
                                        :aria-invalid="hexError(key)"
                                        :aria-describedby="hexError(key) ? 'generator-hex-error' : undefined"
                                        @blur="normalizeColorField(key)"
                                        >
                                    </div>
                                </div>
                            </div>

                            <div class="colors-grid">
                                <div class="field-wrap" v-for="key in colorKeysRight" :key="key">
                                    <label :for="key">{{ key }}</label>
                                    <div class="color-input-wrap">
                                        <color-picker
                                            v-model="form[key]"
                                            :storage-key="`generator-${key}`"
                                            with-hex-input
                                            :with-colors-history="6"
                                            v-slot="{ show }"
                                        >
                                            <button
                                                class="picker-btn"
                                                type="button"
                                                :style="`background-color: ${sanitizeHex(form[key])}`"
                                                :aria-label="t('generator.pickColor', { key })"
                                                @click.stop.prevent="show($event)"
                                            ></button>
                                        </color-picker>
                                        <input
                                            :id="key"
                                            v-model="form[key]"
                                            type="text"
                                            placeholder="#RRGGBB"
                                            :class="{ 'input-error': hexError(key) }"
                                        :aria-invalid="hexError(key)"
                                        :aria-describedby="hexError(key) ? 'generator-hex-error' : undefined"
                                        @blur="normalizeColorField(key)"
                                        >
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="colors-grid colors-grid--meta">
                            <div class="field-wrap">
                                <label for="background">background</label>
                                <div class="color-input-wrap">
                                    <color-picker
                                        v-model="form.background"
                                        storage-key="generator-background"
                                        with-hex-input
                                        :with-colors-history="6"
                                        v-slot="{ show }"
                                    >
                                        <button
                                            class="picker-btn"
                                            type="button"
                                            :style="`background-color: ${sanitizeHex(form.background)}`"
                                            :aria-label="t('generator.pickBackground')"
                                            @click.stop.prevent="show($event)"
                                        ></button>
                                    </color-picker>
                                    <input
                                        id="background"
                                        v-model="form.background"
                                        type="text"
                                        placeholder="#RRGGBB"
                                        :class="{ 'input-error': hexError('background') }"
                                    :aria-invalid="hexError('background')"
                                    :aria-describedby="hexError('background') ? 'generator-hex-error' : undefined"
                                    @blur="normalizeColorField('background')"
                                    >
                                </div>
                            </div>

                            <div class="field-wrap">
                                <label for="foreground">foreground</label>
                                <div class="color-input-wrap">
                                    <color-picker
                                        v-model="form.foreground"
                                        storage-key="generator-foreground"
                                        with-hex-input
                                        :with-colors-history="6"
                                        v-slot="{ show }"
                                    >
                                        <button
                                            class="picker-btn"
                                            type="button"
                                            :style="`background-color: ${sanitizeHex(form.foreground)}`"
                                            :aria-label="t('generator.pickForeground')"
                                            @click.stop.prevent="show($event)"
                                        ></button>
                                    </color-picker>
                                    <input
                                        id="foreground"
                                        v-model="form.foreground"
                                        type="text"
                                        placeholder="#RRGGBB"
                                        :class="{ 'input-error': hexError('foreground') }"
                                    :aria-invalid="hexError('foreground')"
                                    :aria-describedby="hexError('foreground') ? 'generator-hex-error' : undefined"
                                    @blur="normalizeColorField('foreground')"
                                    >
                                </div>
                            </div>

                            <div class="field-wrap">
                                <label for="cursor">cursor</label>
                                <div class="color-input-wrap">
                                    <color-picker
                                        v-model="form.cursor"
                                        storage-key="generator-cursor"
                                        with-hex-input
                                        :with-colors-history="6"
                                        v-slot="{ show }"
                                    >
                                        <button
                                            class="picker-btn"
                                            type="button"
                                            :style="`background-color: ${sanitizeHex(form.cursor)}`"
                                            :aria-label="t('generator.pickCursor')"
                                            @click.stop.prevent="show($event)"
                                        ></button>
                                    </color-picker>
                                    <input
                                        id="cursor"
                                        v-model="form.cursor"
                                        type="text"
                                        placeholder="#RRGGBB"
                                        :class="{ 'input-error': hexError('cursor') }"
                                    :aria-invalid="hexError('cursor')"
                                    :aria-describedby="hexError('cursor') ? 'generator-hex-error' : undefined"
                                    @blur="normalizeColorField('cursor')"
                                    >
                                </div>
                            </div>
                        </div>

                        <div class="action-row">
                            <Button class="btn" to="/">{{ t('common.backToThemes') }}</Button>
                        </div>
                    </div>
                </div>

                <div class="col-md-6">
                    <div class="generator-card">
                        <h3>{{ t('generator.preview') }}</h3>
                        <pre tabindex="0"><code>{{ generatedTheme }}</code></pre>
                    </div>
                </div>
            </div>
        </div>
    </main>
</template>

<script setup>
import Header from '@/components/Header/Header.vue';
import GeneratorTerminal from '@/components/Terminal/GeneratorTerminal.vue';
import themeTemplate from '../../theme-template.yml?raw';
import { saveBlob } from '@/utils/saveBlob';
import Button from '@/components/Buttons/Button.vue';

const { t } = useI18n();
const title = () => t('meta.generatorTitle');
const description = () => t('meta.generatorDescription');

useSeoMeta({
    title,
    description,
    ogTitle: title,
    ogDescription: description,
    ogUrl: canonicalUrl('/generator/'),
    twitterTitle: title,
    twitterDescription: description,
});
useHead({
    link: [{ rel: 'canonical', href: canonicalUrl('/generator/') }],
});

const DEFAULT_NAME = 'My Theme';
const DEFAULT_AUTHOR = 'Your Name (https://example.com)';

const DEFAULT_FORM = {
  name: DEFAULT_NAME,
  author: DEFAULT_AUTHOR,
  variant: 'dark',
  color_01: '#232323',
  color_02: '#FF000F',
  color_03: '#8CE10B',
  color_04: '#FFB900',
  color_05: '#008DF8',
  color_06: '#6D43A6',
  color_07: '#00D8EB',
  color_08: '#FFFFFF',
  color_09: '#444444',
  color_10: '#FF2740',
  color_11: '#ABE15B',
  color_12: '#FFD242',
  color_13: '#0092FF',
  color_14: '#9A5FEB',
  color_15: '#67FFF0',
  color_16: '#FFFFFF',
  background: '#0E1019',
  foreground: '#FFFAF4',
  cursor: '#FFFAF4',
};

const form = reactive({ ...DEFAULT_FORM });
const sourceThemes = shallowRef([]);
const sourceInput = ref(null);
const sourceLoading = ref(false);
const sourceError = ref(false);
const sourceQuery = ref('Argonaut');
const selectedSourceName = ref('Argonaut');
const sourceMenuOpen = ref(false);
const activeSourceIndex = ref(-1);
const siteBackgroundLightness = ref(231);
const hasAdjustedSiteBackground = ref(false);

const siteBackgroundColor = computed(() => {
    const value = Math.max(0, Math.min(255, siteBackgroundLightness.value));
    return `rgb(${value}, ${value}, ${value})`;
});

const usesDarkBackground = computed(() => siteBackgroundLightness.value < 128);
// Page text follows the background slider: black or white, whichever reads
// better (at least 4.6:1 at every gray; a fixed color vanished mid-range).
const siteForegroundColor = computed(() => {
    const channel = Math.max(0, Math.min(255, siteBackgroundLightness.value)) / 255;
    const luminance = channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    return luminance > 0.179 ? '#000000' : '#ffffff';
});
const actionBackgroundColor = computed(() => usesDarkBackground.value ? '#ffffff' : '#0d1926');
const actionForegroundColor = computed(() => usesDarkBackground.value ? '#0d1926' : '#ffffff');
const siteBackgroundDescription = computed(() => {
    const percent = Math.round((siteBackgroundLightness.value / 255) * 100);
    return t('generator.backgroundValue', { percent });
});

const colorKeys = Array.from({ length: 16 }, (_, i) =>
  `color_${String(i + 1).padStart(2, '0')}`
);
const persistedColorKeys = [...colorKeys, 'background', 'foreground', 'cursor'];
const filteredSourceThemes = computed(() => {
    const query = sourceQuery.value.trim().toLocaleLowerCase();
    if (!query || query === selectedSourceName.value.toLocaleLowerCase()) {
        return sourceThemes.value;
    }

    return sourceThemes.value.filter((theme) =>
        String(theme.name || '').toLocaleLowerCase().includes(query)
    );
});
const activeSourceOptionId = computed(() =>
    sourceMenuOpen.value && activeSourceIndex.value >= 0
        ? `theme-source-option-${activeSourceIndex.value}`
        : undefined
);

const colorKeysLeft = computed(() => colorKeys.slice(0, 8));
const colorKeysRight = computed(() => colorKeys.slice(8));

const HEX = /^#?[0-9a-fA-F]{6}$/;
// Fields left with a value that is not a color: shown as errors (once the
// visitor leaves the field or tries to download) instead of turning black.
const touchedHex = reactive(new Set());

function hexError(key) {
  return touchedHex.has(key) && !HEX.test(String(form[key] ?? '').trim());
}

const hexErrorKeys = computed(() => [...touchedHex].filter((key) => hexError(key)));

function normalizeColorField(key) {
  const value = String(form[key] ?? '').trim();
  touchedHex.add(key);
  if (HEX.test(value)) {
    form[key] = sanitizeHex(value);
  }
}

function sanitizeHex(value) {
  if (!value) {
    return '#000000';
  }

  const hex = value.startsWith('#') ? value : `#${value}`;

  if (/^#[0-9a-fA-F]{6}$/.test(hex)) {
    return hex.toUpperCase();
  }

  return '#000000';
}

function yamlEscape(value) {
  return String(value).replaceAll("'", "''");
}

const generatedTheme = computed(() => {
  const map = {
    NAME: yamlEscape(form.name),
    AUTHOR: yamlEscape(form.author),
    VARIANT: yamlEscape(form.variant),
    BACKGROUND: sanitizeHex(form.background),
    FOREGROUND: sanitizeHex(form.foreground),
    CURSOR: sanitizeHex(form.cursor),
  };

  colorKeys.forEach((key, index) => {
    map[`COLOR_${String(index + 1).padStart(2, '0')}`] = sanitizeHex(form[key]);
  });

  // One pass with a function: user text is inserted literally (no "$&"
  // patterns) and is never scanned again for tokens.
  return themeTemplate.replace(/__([A-Z0-9_]+)__/g, (token, key) => (Object.hasOwn(map, key) ? map[key] : token));
});

const previewTheme = computed(() => ({
  ...form,
  background: sanitizeHex(form.background),
  foreground: sanitizeHex(form.foreground),
  cursor: sanitizeHex(form.cursor),
  ...Object.fromEntries(
    colorKeys.map((key) => [key, sanitizeHex(form[key])])
  ),
}));

const downloadFileName = computed(() => {
  const slug = form.name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return `${slug || 'my-theme'}.yml`;
});

const canDownload = computed(() => {
  const name = form.name?.trim() || '';
  const author = form.author?.trim() || '';

  return (
    Boolean(name) &&
    Boolean(author) &&
    name !== DEFAULT_NAME &&
    author !== DEFAULT_AUTHOR
  );
});

const showRequiredError = ref(false);

const isNameInvalid = computed(() => {
  const name = form.name?.trim() || '';
  return !name || name === DEFAULT_NAME;
});

const isAuthorInvalid = computed(() => {
  const author = form.author?.trim() || '';
  return !author || author === DEFAULT_AUTHOR;
});

function clearRequiredError() {
  showRequiredError.value = false;
}

async function loadSourceThemes() {
    if (sourceThemes.value.length || sourceLoading.value) return;

    sourceLoading.value = true;
    sourceError.value = false;
    try {
        sourceThemes.value = await loadThemeCatalogue();
        if (sourceMenuOpen.value) {
            const matches = filteredSourceThemes.value;
            if (sourceQuery.value.trim().toLowerCase() === selectedSourceName.value.toLowerCase()) {
                activeSourceIndex.value = matches.findIndex((theme) => theme.name === selectedSourceName.value);
            } else {
                activeSourceIndex.value = matches.length ? 0 : -1;
            }
        }
    } catch {
        sourceError.value = true;
    } finally {
        sourceLoading.value = false;
    }
}

function retrySourceThemes() {
    sourceInput.value?.focus();
    loadSourceThemes();
}

function openSourceMenu() {
    sourceMenuOpen.value = true;
    loadSourceThemes();
    activeSourceIndex.value = filteredSourceThemes.value.findIndex(
        (theme) => theme.name === selectedSourceName.value
    );
}

function closeSourceMenu() {
    sourceMenuOpen.value = false;
    activeSourceIndex.value = -1;
}

function toggleSourceMenu() {
    if (sourceMenuOpen.value) {
        closeSourceMenu();
        return;
    }

    openSourceMenu();
}

function onSourceInput() {
    sourceMenuOpen.value = true;
    if (!sourceError.value) loadSourceThemes();
    activeSourceIndex.value = filteredSourceThemes.value.length ? 0 : -1;
}

function moveSourceOption(direction) {
    if (!sourceMenuOpen.value) {
        openSourceMenu();
    }

    const count = filteredSourceThemes.value.length;
    if (!count) {
        activeSourceIndex.value = -1;
        return;
    }

    activeSourceIndex.value = (activeSourceIndex.value + direction + count) % count;
}

// Arrow keys move through a long list: keep the active option on screen.
watch(activeSourceIndex, (index) => {
    if (index >= 0) {
        nextTick(() => document.getElementById(`theme-source-option-${index}`)?.scrollIntoView({ block: 'nearest' }));
    }
});

function selectActiveSource() {
    const theme = filteredSourceThemes.value[activeSourceIndex.value];
    if (theme) {
        selectSourceTheme(theme);
    }
}

function selectSourceTheme(theme) {
    persistedColorKeys.forEach((key) => {
        form[key] = sanitizeHex(theme[key]);
    });
    form.variant = theme.variant === 'light' ? 'light' : 'dark';
    selectedSourceName.value = theme.name;
    sourceQuery.value = theme.name;
    showRequiredError.value = false;
    closeSourceMenu();
}

function onSourceFocusOut(event) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
        closeSourceMenu();
        sourceQuery.value = selectedSourceName.value;
    }
}

function resetTheme() {
    Object.assign(form, DEFAULT_FORM);
    selectedSourceName.value = 'Argonaut';
    sourceQuery.value = 'Argonaut';
    closeSourceMenu();
    showRequiredError.value = false;
}

function downloadTheme() {
  [...colorKeys, 'background', 'foreground', 'cursor'].forEach((key) => normalizeColorField(key));
  showRequiredError.value = !canDownload.value;

  // Focus the first field to fix, in page order.
  const firstInvalid = [
    isNameInvalid.value && 'name',
    isAuthorInvalid.value && 'author',
    ...hexErrorKeys.value,
  ].find(Boolean);
  if (!canDownload.value || hexErrorKeys.value.length) {
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
    }
    return;
  }

  saveBlob({ blob: new Blob([generatedTheme.value], { type: 'text/yaml;charset=utf-8' }), filename: downloadFileName.value });
  trackEvent('Download', { kind: 'generator' });
}

function onTerminalColorUpdate({ key, value }) {
  if (!key || !(key in form)) {
    return;
  }

  form[key] = sanitizeHex(value);
}

onMounted(() => {
    localStorage.removeItem('gogh-generator-form-v1');
    localStorage.removeItem('gogh-generator-form-v2');
});
</script>

<style lang="scss" scoped>
@use '@/pages/generator.scss';
</style>
