<template>
    <div class="docs-code">
        <div class="docs-code__bar">
            <span>{{ label }}</span>
            <button type="button" :aria-label="copied ? t('common.copied') : t('common.copy')" @click="copy">
                {{ copied ? t('common.copied') : t('common.copy') }}
            </button>
        </div>
        <pre dir="ltr"><code :class="`language-${codeLanguage}`" v-html="highlightedCode"></code></pre>
        <span class="docs-code__status" role="status">{{ failed ? failureMessage : '' }}</span>
    </div>
</template>

<script setup>
import { docsCodeLanguage, highlightDocsCode } from '@/utils/docsHighlight';

const props = defineProps({
    label: { type: String, required: true },
    code: { type: String, required: true },
    language: { type: String, default: 'plaintext' },
    failureMessage: { type: String, required: true },
});
const { t } = useI18n();
const codeLanguage = computed(() => docsCodeLanguage(props.language));
const highlightedCode = computed(() => highlightDocsCode(props.code, props.language));
const copied = ref(false);
const failed = ref(false);
let timer;
async function copy() {
    try {
        await navigator.clipboard.writeText(props.code);
        copied.value = true;
        failed.value = false;
        clearTimeout(timer);
        timer = setTimeout(() => { copied.value = false; }, 1800);
    } catch {
        failed.value = true;
    }
}
onBeforeUnmount(() => clearTimeout(timer));
</script>

<!-- Shared with the code blocks rendered from the repository Markdown. -->
<style lang="scss">
@use './DocsCode.scss';
</style>
