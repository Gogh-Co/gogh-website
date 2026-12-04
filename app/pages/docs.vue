<template>
    <Header />
    <main id="main" class="docs-page" :class="{ 'is-themed': docsTheme }" :lang="copy.language" :style="docsThemeStyle" @click="copyReferenceCode">
        <header class="docs-hero">
            <DocsBinaryField :palette="heroPalette" />
            <div class="docs-hero__inner">
                <h1>Gogh, documented.</h1>
                <a class="docs-hero__cta" href="#api">{{ copy.start }} <span aria-hidden="true">↘</span></a>
            </div>
        </header>
        <!-- Outside the hero (its overflow would clip it) so it sticks to the top all the way down. -->
        <div class="docs-hero__palette" aria-hidden="true"><span v-for="(color, index) in heroPalette" :key="index" :style="{ backgroundColor: color }"></span></div>

        <div class="docs-layout">
            <nav class="docs-toc" :aria-label="t('docsPage.title')">
                <span class="docs-eyebrow">Gogh / Docs</span>
                <DocsThemePicker :model-value="docsTheme" :themes="themeList" :loading="themesLoading" :failed="themesFailed" :copy="copy" @update:model-value="chooseTheme" @load="loadThemes" />
                <a href="#installation"><span>01</span>{{ copy.install }}</a>
                <a href="#api"><span>02</span>{{ copy.api }}</a>
                <a href="#reference"><span>03</span>{{ copy.reference }}</a>
                <div class="docs-toc__chapters">
                    <a v-for="chapter in chapters" :key="chapter.id" :href="`#${chapter.id}`">{{ chapter.title }}</a>
                </div>
            </nav>

            <div class="docs-article">
                <section id="installation" class="docs-section">
                    <span class="docs-eyebrow">{{ copy.eyebrowInstall }}</span>
                    <h2>{{ copy.install }}</h2>
                    <p>{{ copy.prerequisites }}</p>
                    <DocsCode label="Debian / Ubuntu" language="bash" code="sudo apt-get install dconf-cli uuid-runtime" :failure-message="copy.copyFailed" />
                    <DocsCode label="Arch Linux" language="bash" code="sudo pacman -S dconf util-linux" :failure-message="copy.copyFailed" />
                    <p>{{ t('docsPage.selectTheme') }}</p>
                    <DocsCode v-for="example in installExamples" :key="example.label" :label="example.label" language="bash" :code="example.code" :failure-message="copy.copyFailed" />
                    <h3>{{ t('docsPage.specific') }}</h3>
                    <DocsCode v-for="example in specificInstallExamples" :key="example.label" :label="example.label" language="bash" :code="example.code" :failure-message="copy.copyFailed" />
                </section>

                <section id="api" class="docs-section docs-api">
                    <span class="docs-eyebrow">{{ copy.eyebrowApi }}</span>
                    <h2>{{ copy.api }}</h2>
                    <p class="docs-lead">{{ copy.apiIntro }}</p>
                    <div class="docs-api__badges"><span>{{ copy.noKey }}</span><span>{{ copy.readOnly }}</span><span>{{ copy.formats }}</span></div>
                    <p>{{ copy.staticNote }}</p>
                    <div class="docs-api__base"><span>{{ copy.base }}</span><code dir="ltr">{{ rawBase }}</code></div>

                    <h3>{{ copy.endpoints }}</h3>
                    <div class="docs-endpoints" role="group" :aria-label="copy.endpoints">
                        <button v-for="endpoint in endpoints" :key="endpoint.file" type="button" :class="{ 'is-selected': selectedFile === endpoint.file }" :aria-pressed="selectedFile === endpoint.file" @click="selectedFile = endpoint.file">
                            <span class="docs-method">GET</span>
                            <code>{{ endpoint.file }}</code>
                            <span class="docs-endpoints__description">{{ endpoint.contrast ? copy.contrast : copy.themes }} · {{ copy[endpoint.description] }}</span>
                            <span class="docs-endpoints__arrow" aria-hidden="true">↗</span>
                        </button>
                    </div>

                    <div class="docs-api__example-heading">
                        <h3>{{ copy.request }}</h3>
                        <div class="docs-language-switch" role="group" :aria-label="copy.request">
                            <button v-for="language in ['cURL', 'JavaScript', 'Python']" :key="language" type="button" :aria-pressed="exampleLanguage === language" @click="exampleLanguage = language">{{ language }}</button>
                        </div>
                    </div>
                    <DocsCode :label="`${exampleLanguage} / ${selectedFile}`" :language="exampleLanguage" :code="requestCode" :failure-message="copy.copyFailed" />
                    <h3>{{ copy.response }}</h3>
                    <p class="docs-caption">{{ copy.exampleNote }}</p>
                    <DocsCode :label="`${isCsv ? 'CSV' : 'JSON'} / Dracula`" :language="isCsv ? 'plaintext' : 'json'" :code="responseCode" :failure-message="copy.copyFailed" />
                    <div v-if="!isContrast && !isCsv" class="docs-api__swatches" aria-label="Dracula">
                        <span v-for="color in palette" :key="color" :style="{ backgroundColor: color }" :title="color"></span>
                    </div>
                    <p v-if="isContrast" class="docs-callout">{{ copy.wcagNote }}</p>

                    <h3>{{ copy.schema }}</h3>
                    <div class="docs-table-wrap" role="region" :aria-label="copy.schema" tabindex="0">
                        <table class="docs-schema">
                            <thead><tr><th>{{ copy.field }}</th><th>{{ copy.type }}</th><th>{{ copy.meaning }}</th></tr></thead>
                            <tbody><tr v-for="field in schema" :key="field.name"><td><code>{{ field.name }}</code></td><td><span>{{ field.type }}</span></td><td>{{ field.description }}</td></tr></tbody>
                        </table>
                    </div>

                    <div class="docs-api__subsection">
                        <span class="docs-eyebrow">{{ copy.eyebrowGithub }}</span>
                        <h3>{{ copy.github }}</h3>
                        <p>{{ copy.githubIntro }}</p>
                        <DocsCode label="cURL / GitHub Contents API" language="bash" :code="githubCode" :failure-message="copy.copyFailed" />
                        <p class="docs-callout">{{ copy.rate }}</p>
                        <h4>{{ copy.token }}</h4>
                        <p>{{ copy.tokenNote }}</p>
                        <DocsCode label="cURL / Bearer token" language="bash" :code="tokenCode" :failure-message="copy.copyFailed" />
                        <h4>{{ copy.cache }}</h4>
                        <p>{{ copy.cacheNote }}</p>
                        <DocsCode label="cURL / ETag" language="bash" :code="cacheCode" :failure-message="copy.copyFailed" />
                        <h4>{{ copy.failures }}</h4>
                        <p>{{ copy.failuresText }}</p>
                    </div>
                </section>

                <section id="reference" class="docs-section docs-reference">
                    <span class="docs-eyebrow">{{ copy.eyebrowReference }}</span>
                    <h2>{{ copy.reference }}</h2>
                    <p>{{ copy.referenceIntro }}</p>
                    <section v-for="(chapter, index) in chapters" :id="chapter.id" :key="chapter.id" class="docs-chapter" :aria-labelledby="`${chapter.id}-title`">
                        <h3 :id="`${chapter.id}-title`" class="docs-chapter__heading"><span class="docs-chapter__number">{{ String(index + 1).padStart(2, '0') }}</span><span>{{ chapter.title }}</span></h3>
                        <nav v-if="chapter.outline.length" class="docs-chapter__toc" :aria-label="chapter.title">
                            <span class="docs-eyebrow">{{ copy.chapterContents }}</span>
                            <!-- Headings of the English reference below. -->
                            <div lang="en"><a v-for="item in chapter.outline" :key="item.id" :href="`#${item.id}`">{{ item.label }}</a></div>
                        </nav>
                        <!-- GitHub layout markup is normalized; only safe semantic HTML is rendered. -->
                        <div class="docs-reference__body" lang="en" v-html="chapter.html"></div>
                    </section>
                    <footer class="docs-source">{{ copy.snapshot }}</footer>
                </section>
            </div>
        </div>
    </main>
</template>

<script setup>
import Header from '@/components/Header/Header.vue';
import DocsCode from '@/components/Docs/DocsCode.vue';
import DocsThemePicker from '@/components/Docs/DocsThemePicker.vue';
import DocsBinaryField from '@/components/Docs/DocsBinaryField.vue';
import { DOCS_THEME_STORAGE_KEY, docsThemeVars, isUsableDocsTheme, pickThemeColors, themePalette } from '@/utils/docsTheme';
import { fetchThemeList } from '@/utils/themeData';
import { renderDocsChapter } from '@/utils/docsMarkdown';
import { docsCopy } from '@/content/docs/copy';
import apiExample from '@/content/docs/api-example.json';
import readme from '@/content/docs/README.md?raw';
import nonInteractive from '@/content/docs/NON_INTERACTIVE.md?raw';
import troubleshooting from '@/content/docs/TROUBLESHOOTING.md?raw';
import contributing from '@/content/docs/CONTRIBUTING.md?raw';
import colorHash from '@/content/docs/COLOR_HASH.md?raw';
import issuePolicy from '@/content/docs/ISSUE_POLICY.md?raw';
import credits from '@/content/docs/CREDITS.md?raw';
import mentions from '@/content/docs/MENTIONS.md?raw';

const { t, locale } = useI18n();
const copy = computed(() => docsCopy[locale.value === 'es' ? 'es' : 'en']);
const rawBase = 'https://raw.githubusercontent.com/Gogh-Co/Gogh/master/data/';
const selectedFile = ref('themes-min.json');
const exampleLanguage = ref('cURL');
const endpoints = [
    { file: 'themes-min.json', description: 'minified', contrast: false },
    { file: 'themes.json', description: 'pretty', contrast: false },
    { file: 'themes.csv', description: 'csv', contrast: false },
    { file: 'wcag-min.json', description: 'minified', contrast: true },
    { file: 'wcag.json', description: 'pretty', contrast: true },
];
const isCsv = computed(() => selectedFile.value.endsWith('.csv'));
const isContrast = computed(() => selectedFile.value.startsWith('wcag'));
const url = computed(() => rawBase + selectedFile.value);
const palette = Array.from({ length: 16 }, (_, index) => apiExample.theme[`color_${String(index + 1).padStart(2, '0')}`]);
const requestCode = computed(() => {
    if (exampleLanguage.value === 'JavaScript') {
        return `const response = await fetch(\n  "${url.value}"\n);\nif (!response.ok) throw new Error(\`HTTP \${response.status}\`);\n\n${isCsv.value ? 'const csv = await response.text();\nconsole.log(csv);' : `const data = await response.json();\nconst dracula = data.find(item => item.${isContrast.value ? 'theme' : 'name'} === "Dracula");\nconsole.log(dracula);`}`;
    }
    if (exampleLanguage.value === 'Python') {
        return `from urllib.request import urlopen\n${isCsv.value ? 'import csv\nimport io' : 'import json'}\n\nurl = "${url.value}"\nwith urlopen(url, timeout=20) as response:\n    ${isCsv.value ? 'rows = list(csv.DictReader(io.StringIO(response.read().decode("utf-8"))))' : 'data = json.load(response)'}\n\n${isCsv.value ? 'dracula = next(row for row in rows if row["name"] == "Dracula")' : `dracula = next(item for item in data if item["${isContrast.value ? 'theme' : 'name'}"] == "Dracula")`}\nprint(dracula)`;
    }
    return `curl --fail --location \\\n  "${url.value}"`;
});
const responseCode = computed(() => {
    if (isCsv.value) {
        const values = Object.values(apiExample.theme).map(value => `"${String(value).replaceAll('"', '""')}"`);
        return Object.keys(apiExample.theme).join(',') + '\n' + values.join(',');
    }
    return JSON.stringify([isContrast.value ? apiExample.contrast : apiExample.theme], null, 2);
});
const githubUrl = computed(() => `https://api.github.com/repos/Gogh-Co/Gogh/contents/data/${selectedFile.value}`);
const githubCode = computed(() => `curl --fail --location \\\n  -H "Accept: application/vnd.github.raw+json" \\\n  "${githubUrl.value}"`);
const tokenCode = computed(() => `curl --fail --location \\\n  -H "Accept: application/vnd.github.raw+json" \\\n  -H "Authorization: Bearer $GITHUB_TOKEN" \\\n  "${githubUrl.value}"`);
const cacheCode = computed(() => `# 1. Save the response headers and body\ncurl --fail --dump-header response.headers \\\n  -H "Accept: application/vnd.github.raw+json" \\\n  "${githubUrl.value}" -o ${selectedFile.value}\n\n# 2. Copy the ETag value from response.headers into $ETAG\n#    Preserve its quotes; inspect the HTTP status before replacing your cache.\ncurl --include \\\n  -H "Accept: application/vnd.github.raw+json" \\\n  -H "If-None-Match: $ETAG" \\\n  "${githubUrl.value}"`);
const linuxInstall = 'bash -c "$(wget -qO- https://gogh.website/gogh)"';
const macInstall = 'bash -c "$(curl -fsSL https://gogh.website/gogh)"';
const installExamples = [
    { label: 'Linux · wget', code: linuxInstall },
    { label: 'macOS · curl', code: macInstall },
    { label: 'Fish / NuShell', code: `bash -c '${linuxInstall}'` },
];
const specificInstallExamples = [
    { label: 'Linux · wget / Aci', code: `${linuxInstall} -- "Aci"` },
    { label: 'macOS · curl / Aci', code: `${macInstall} -- "Aci"` },
    { label: 'Fish / NuShell / Aci', code: `bash -c '${linuxInstall} -- "Aci"'` },
];

// The Gogh theme the page is read in (colour fields only), or null for the
// original palette. The choice is saved with its colours, so a returning
// reader gets it back without waiting for the theme list.
const docsTheme = ref(null);
const docsThemeStyle = computed(() => (docsTheme.value ? docsThemeVars(docsTheme.value) : null));
const heroPalette = computed(() => (docsTheme.value ? themePalette(docsTheme.value) : palette));
const themeList = ref(null);
const themesLoading = ref(false);
const themesFailed = ref(false);

async function loadThemes() {
    if (themeList.value || themesLoading.value) return;
    themesLoading.value = true;
    themesFailed.value = false;
    try {
        const seen = new Set();
        themeList.value = (await fetchThemeList())
            .map(pickThemeColors)
            .filter(theme => isUsableDocsTheme(theme) && !seen.has(theme.name) && seen.add(theme.name))
            .sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
    } catch {
        themesFailed.value = true;
    } finally {
        themesLoading.value = false;
    }
}

function chooseTheme(theme) {
    if ((theme?.name ?? null) === (docsTheme.value?.name ?? null)) return;
    docsTheme.value = theme;
    try {
        if (theme) localStorage.setItem(DOCS_THEME_STORAGE_KEY, JSON.stringify(theme));
        else localStorage.removeItem(DOCS_THEME_STORAGE_KEY);
    } catch {
        // Storage can be unavailable (private browsing); the choice lasts this visit.
    }
    trackEvent('Docs theme', { theme: theme?.name || 'original' });
}

onMounted(() => {
    try {
        const saved = JSON.parse(localStorage.getItem(DOCS_THEME_STORAGE_KEY) || 'null');
        if (isUsableDocsTheme(saved)) docsTheme.value = pickThemeColors(saved);
    } catch {
        // A missing or corrupt entry leaves the original palette.
    }
});

const schema = computed(() => isContrast.value ? [
    { name: 'theme / background', type: 'string', description: copy.value.resultTheme },
    { name: 'results[]', type: 'array<object>', description: copy.value.results },
    { name: 'scoreCounts', type: 'object', description: copy.value.counts },
] : [
    { name: 'name / author / author_name / author_url', type: 'string', description: copy.value.identity },
    { name: 'variant', type: 'string', description: copy.value.variant },
    { name: 'color_01 … color_16', type: 'string', description: copy.value.ansi },
    { name: 'background / foreground / cursor', type: 'string', description: copy.value.colors },
    { name: 'hash / hash_bg', type: 'string', description: copy.value.hashes },
]);
const referenceChapters = [
    { id: 'readme', title: 'readme', source: readme },
    { id: 'non-interactive', title: 'nonInteractive', source: nonInteractive },
    { id: 'troubleshooting', title: 'troubleshooting', source: troubleshooting },
    { id: 'contributing', title: 'contributing', source: contributing },
    { id: 'color-hash', title: 'hashesTitle', source: colorHash },
    { id: 'issue-policy', title: 'policy', source: issuePolicy },
    { id: 'credits', title: 'credits', source: credits },
    { id: 'mentions', title: 'mentions', source: mentions },
];
const chapters = computed(() => referenceChapters.map(chapter => ({
    ...chapter,
    ...renderDocsChapter(chapter.source, chapter.id, t('common.copy')),
    title: chapter.title in copy.value ? copy.value[chapter.title] : t(`docsPage.${chapter.title}`),
})));

// Markdown chapters use the same blocks as the Vue examples. Delegate their
// copy actions here and copy textContent so syntax markup never reaches the clipboard.
const referenceCopyTimers = new Map();
async function copyReferenceCode(event) {
    const button = event.target.closest('[data-docs-copy]');
    if (!button) return;
    const block = button.closest('.docs-code');
    const code = block?.querySelector('pre code');
    if (!code) return;
    const status = block.querySelector('[role="status"]');
    try {
        await navigator.clipboard.writeText(code.textContent);
        if (status) status.textContent = '';
        button.textContent = t('common.copied');
        button.setAttribute('aria-label', t('common.copied'));
        clearTimeout(referenceCopyTimers.get(button));
        referenceCopyTimers.set(button, setTimeout(() => {
            button.textContent = t('common.copy');
            button.setAttribute('aria-label', t('common.copy'));
            referenceCopyTimers.delete(button);
        }, 1800));
    } catch {
        if (status) status.textContent = copy.value.copyFailed;
    }
}
onBeforeUnmount(() => {
    for (const timer of referenceCopyTimers.values()) clearTimeout(timer);
});

const title = 'Gogh, documented.';
const description = () => t('docsPage.intro');
useSeoMeta({ title, description, ogTitle: title, ogDescription: description, ogUrl: canonicalUrl('/docs/'), twitterTitle: title, twitterDescription: description });
useHead({ link: [{ rel: 'canonical', href: canonicalUrl('/docs/') }] });
</script>

<style lang="scss" scoped>
@use '@/pages/docs.scss';
</style>
