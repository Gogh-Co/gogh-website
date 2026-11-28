<template>
    <!-- The still poster frame of ThemeSession's daily session (fastfetch and
         the palette swatches), for galleries: no playback, no controls. -->
    <div class="session-poster" :style="themeCssVars(theme)">
        <TerminalFrame :theme="theme" :title="state.title">
            <div class="session-poster__fit">
                <div class="session-poster__screen">
                    <div v-for="(row, rowIndex) in rows" :key="rowIndex" class="session-poster__row">
                        <span
                            v-for="(part, partIndex) in row"
                            :key="partIndex"
                            :class="[part.c && `f-${part.c}`, part.bg && `b-${part.bg}`, part.b && 'is-bold', part.i && 'is-italic']"
                        >{{ part.t }}</span>
                    </div>
                </div>
            </div>
        </TerminalFrame>
    </div>
</template>

<script setup>
import TerminalFrame from './TerminalFrame.vue';

const props = defineProps({
    theme: {
        type: Object,
        required: true,
    },
});

const state = computed(() => {
    const session = buildTerminalSession(props.theme, getThemeDisplayName(props.theme));
    return sessionStateAt(session, session.posterIndex);
});
const rows = computed(() => renderTerminalSession(state.value));
</script>

<style lang="scss" scoped>
@use '@/assets/sass/base' as *;

$slots: '01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16';

// Same 88 x 24 grid as ThemeSession; keep the two in sync.
.session-poster :deep(.terminal-frame) {
    margin: 0;
}

.session-poster :deep(.terminal-frame__body) {
    overflow: hidden;
}

.session-poster__fit {
    container-type: inline-size;
}

.session-poster__screen {
    width: 88ch;
    height: #{24 * 1.5}em;
    margin: 0 auto;
    overflow: hidden;
    font-family: $font_mono;
    font-size: clamp(5.5px, calc(100cqw / 53.6), 16px);
    line-height: 1.5;
    font-variant-ligatures: none;
}

.session-poster__row {
    height: 1.5em;
    overflow: hidden;
    white-space: pre;

    span {
        display: inline-block;
        height: 100%;
        vertical-align: top;
    }
}

@each $slot in $slots {
    .f-#{$slot} {
        color: var(--c#{$slot});
    }

    .b-#{$slot} {
        background: var(--c#{$slot});
    }
}

.f-fg {
    color: var(--fg);
}

.f-bg {
    color: var(--bg);
}

.b-cursor {
    background: var(--cursor);
}

.is-bold {
    font-weight: 700;
}

.is-italic {
    font-style: italic;
}
</style>
