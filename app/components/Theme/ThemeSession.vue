<template>
    <section ref="root" class="session" :style="themeVars" aria-labelledby="theme-session-title">
        <div class="session__inner">
            <header class="session__header">
                <p class="section-eyebrow session__eyebrow"><span>01</span> {{ t('session.eyebrow') }}</p>
                <h2 id="theme-session-title" class="section-title session__title">{{ t('session.title') }} <em>{{ t('session.titleAccent') }}</em></h2>
                <p class="session__lede">{{ mode === 'hacker' ? t('session.hackerLede', { name: themeName }) : t('session.lede', { name: themeName }) }}</p>
            </header>

            <!-- #live-session: the hero's theme name links here, and the page
                 centers the terminal itself rather than the section heading. -->
            <div id="live-session" class="session__stage" data-anchor="center">
                <!-- Two takes on the same window: an everyday session, and a
                     made-up break-in painted through terminal shaders. -->
                <div class="session__modes" role="group" :aria-label="t('session.modeAria')">
                    <button
                        v-for="item in modes"
                        :key="item.id"
                        type="button"
                        class="session__mode"
                        :class="[`session__mode--${item.id}`, { 'is-active': mode === item.id }]"
                        :aria-pressed="mode === item.id"
                        @click="setMode(item.id)"
                    >
                        <span class="session__mode-mark" aria-hidden="true"></span>{{ item.label }}
                    </button>
                </div>

                <div class="session__window" :class="{ 'is-hacker': mode === 'hacker', 'has-shader': shaderOn }">
                    <TerminalFrame :theme="theme" :title="state.title">
                        <canvas
                            v-if="mode === 'hacker'"
                            :key="`shader-${themeName}`"
                            ref="shaderCanvas"
                            class="session__shader"
                            aria-hidden="true"
                        ></canvas>
                        <div class="session__fit">
                            <div class="session__screen" role="img" :aria-label="screenLabel">
                                <div v-for="(row, rowIndex) in rows" :key="rowIndex" class="session__row" aria-hidden="true">
                                    <span
                                        v-for="(part, partIndex) in row"
                                        :key="part.cur ? `cursor-${state.keys}` : partIndex"
                                        :class="segmentClass(part)"
                                    >{{ part.t }}</span>
                                </div>
                            </div>
                        </div>
                    </TerminalFrame>
                </div>

                <div class="session__controls">
                    <button
                        type="button"
                        class="session__toggle"
                        :aria-label="playing ? t('session.pause') : t('session.play')"
                        @click="toggle"
                    >
                        <svg v-if="playing" viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="3" width="3" height="10" /><rect x="9.5" y="3" width="3" height="10" /></svg>
                        <svg v-else viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2.8v10.4L13 8z" /></svg>
                    </button>

                    <ol class="session__chapters">
                        <li
                            v-for="(chapter, index) in session.chapters"
                            :key="chapter.id"
                            class="session__chapter"
                            :style="{ flexGrow: chapter.end - chapter.start }"
                        >
                            <button
                                type="button"
                                class="session__jump"
                                :class="{ 'is-active': index === activeChapter }"
                                :aria-current="index === activeChapter ? 'step' : undefined"
                                :aria-label="t('session.jumpTo', { chapter: chapter.label })"
                                @click="jumpTo(chapter)"
                            >
                                <span class="session__track"><span class="session__fill"></span></span>
                                <span class="session__label">{{ chapter.label }}</span>
                            </button>
                        </li>
                    </ol>

                    <span ref="timeEl" class="session__time" aria-hidden="true">{{ formatClock(posterTime) }} / {{ formatClock(session.total) }}</span>

                    <!-- Download the loop as a file; a running export can be cancelled. -->
                    <div class="session__downloads" role="group" :aria-label="t('session.saveAria')">
                        <!-- Hacker mode plays music; this mutes it (remembered in this browser). -->
                        <button
                            v-if="mode === 'hacker'"
                            type="button"
                            class="session__download session__favorite session__sound"
                            :class="{ 'is-active': !musicMuted }"
                            :aria-pressed="!musicMuted"
                            :title="musicMuted ? t('session.musicUnmute') : t('session.musicMute')"
                            :aria-label="musicMuted ? t('session.musicUnmute') : t('session.musicMute')"
                            @click="toggleMusic"
                        >
                            <svg viewBox="0 0 16 16" aria-hidden="true">
                                <path d="M2 6h2.5L8 3v10L4.5 10H2z" />
                                <path v-if="!musicMuted" d="M10.2 5.2a4 4 0 0 1 0 5.6l-.9-.9a2.7 2.7 0 0 0 0-3.8zM12 3.4a6.5 6.5 0 0 1 0 9.2l-.9-.9a5.2 5.2 0 0 0 0-7.4z" />
                                <path v-else d="M10 5.6l.9-.9 1.6 1.6 1.6-1.6.9.9L13.4 7.2 15 8.8l-.9.9-1.6-1.6-1.6 1.6-.9-.9 1.6-1.6z" />
                            </svg>
                        </button>
                        <!-- Same favorites as the gallery's star (this browser, or the
                             GitHub account when signed in). -->
                        <button
                            type="button"
                            class="session__download session__favorite"
                            :class="{ 'is-active': favorite }"
                            :aria-pressed="favorite"
                            :title="favorite ? t('common.removeFavorite', { name: themeName }) : t('common.addFavorite', { name: themeName })"
                            :aria-label="favorite ? t('common.removeFavorite', { name: themeName }) : t('common.addFavorite', { name: themeName })"
                            @click="onToggleFavorite"
                        >
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path
                                    v-if="favorite"
                                    d="m12 17.27l4.15 2.51c.76.46 1.69-.22 1.49-1.08l-1.1-4.72l3.67-3.18c.67-.58.31-1.68-.57-1.75l-4.83-.41l-1.89-4.46c-.34-.81-1.5-.81-1.84 0L9.19 8.63l-4.83.41c-.88.07-1.24 1.17-.57 1.75l3.67 3.18l-1.1 4.72c-.2.86.73 1.54 1.49 1.08z"
                                />
                                <path
                                    v-else
                                    d="M12 15.4l-3.76 2.27l1-4.28l-3.32-2.88l4.38-.38L12 6.1l1.71 4.04l4.38.38l-3.32 2.88l1 4.28zm0-12.4L9.19 8.63l-4.83.41c-.88.07-1.24 1.17-.57 1.75l3.67 3.18l-1.1 4.72c-.2.86.73 1.54 1.49 1.08L12 17.27l4.15 2.51c.76.46 1.69-.22 1.49-1.08l-1.1-4.72l3.67-3.18c.67-.58.32-1.68-.56-1.75l-4.83-.41z"
                                />
                            </svg>
                        </button>
                        <button
                            v-for="format in downloadFormats"
                            :key="format.id"
                            type="button"
                            class="session__download"
                            :class="{ 'is-busy': exporting === format.id }"
                            :disabled="!!exporting && exporting !== format.id"
                            :title="exporting === format.id ? t('common.cancel') : format.title"
                            :aria-label="exporting === format.id ? t('session.cancelExport', { format: format.label }) : format.title"
                            @click="download(format.id)"
                        >
                            <span class="session__download-bar" :style="exporting === format.id ? { transform: `scaleX(${exportProgress})` } : null"></span>
                            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M7.25 2h1.5v7.19l2.47-2.47 1.06 1.06L8 12.06 3.72 7.78l1.06-1.06 2.47 2.47zM3 13h10v1.5H3z" /></svg>
                            <span>{{ exporting === format.id ? `${Math.round(exportProgress * 100)}%` : format.label }}</span>
                        </button>
                    </div>
                </div>
                <p v-if="mode === 'hacker' && musicTrack && !musicMuted" class="session__music">
                    <span aria-hidden="true">♪</span> {{ t('session.nowPlaying') }}: {{ musicTrack.title }} · {{ musicTrack.artist }} ·
                    <a :href="musicTrack.url" target="_blank" rel="noopener">{{ musicTrack.source }}</a>
                    <button
                        type="button"
                        class="session__next"
                        :title="t('session.nextSong')"
                        :aria-label="t('session.nextSong')"
                        @click="nextSong"
                    >
                        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 3.5 7.5 8 2 12.5zM8.5 3.5 14 8l-5.5 4.5z" /></svg>
                    </button>
                </p>
                <p class="session__status" role="status" aria-live="polite">{{ exportStatus }}</p>
            </div>
        </div>
    </section>
</template>

<script setup>
import TerminalFrame from '@/components/Terminal/TerminalFrame.vue';
import { HACKER_TRACKS, pickHackerTrack } from '@/utils/hackerMusic';
import { buildHackerSession } from '@/utils/hackerSession';
import { HackerScreen, canUseHackerShader, sessionEffects } from '@/utils/hackerShader';
import { SESSION_COLS, SESSION_ROWS, cursorVisible } from '@/utils/terminalSession';
import { exportHackerVideo } from '@/utils/terminalSessionExport';

const props = defineProps({
    theme: {
        type: Object,
        required: true,
    },
    themeName: {
        type: String,
        required: true,
    },
});

const { t } = useI18n();
const root = ref(null);
const timeEl = ref(null);
let gsapContext = null;

const themeVars = computed(() => themeCssVars(props.theme));
// 'daily' is the main session; 'hacker' swaps in the fictional break-in.
const mode = ref('daily');
const modes = computed(() => [
    { id: 'daily', label: t('session.modeDaily') },
    { id: 'hacker', label: t('session.modeHacker') },
]);
const session = computed(() => (mode.value === 'hacker'
    ? buildHackerSession(props.theme, props.themeName)
    : buildTerminalSession(props.theme, props.themeName)));
const posterTime = computed(() => session.value.times[session.value.posterIndex] ?? 0);

// Until the section scrolls into view (and on the server) the screen shows a
// poster frame: fastfetch's output with the palette swatches.
const state = ref(sessionStateAt(session.value, session.value.posterIndex));
const rows = computed(() => renderTerminalSession(state.value));
const activeChapter = ref(chapterAt(posterTime.value));
const playing = ref(false);

const screenLabel = computed(() => (mode.value === 'hacker'
    ? t('session.hackerScreenLabel', { name: props.themeName })
    : t('session.screenLabel', { name: props.themeName, file: session.value.file })));

let stepIndex = session.value.posterIndex;
let clock = posterTime.value;
let started = false;
let visible = false;
let frameId = 0;
let lastFrame = 0;
let lastSecond = -1;
let observer = null;

function segmentClass(part) {
    return [
        part.c && `f-${part.c}`,
        part.bg && `b-${part.bg}`,
        part.b && 'is-bold',
        part.i && 'is-italic',
        part.cur && `is-cursor is-cursor--${part.cur}`,
    ];
}

function formatClock(ms) {
    const seconds = Math.floor(ms / 1000);
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function chapterAt(time) {
    const { chapters } = session.value;
    const index = chapters.findIndex((chapter) => time >= chapter.start && time < chapter.end);
    return index === -1 ? chapters.length - 1 : index;
}

// Progress bars and the clock change every frame, so they skip Vue and are
// written straight to the DOM.
function paint() {
    // Read from the DOM: switching modes swaps the chapter list, and a v-for
    // ref array can keep the old elements around.
    const fills = root.value?.querySelectorAll('.session__fill') ?? [];
    session.value.chapters.forEach((chapter, index) => {
        const fill = fills[index];
        if (fill) {
            const amount = Math.min(1, Math.max(0, (clock - chapter.start) / (chapter.end - chapter.start)));
            fill.style.transform = `scaleX(${amount})`;
        }
    });
    const second = Math.floor(clock / 1000);
    if (second !== lastSecond && timeEl.value) {
        lastSecond = second;
        timeEl.value.textContent = `${formatClock(clock)} / ${formatClock(session.value.total)}`;
    }
    const chapter = chapterAt(clock);
    if (chapter !== activeChapter.value) {
        activeChapter.value = chapter;
    }
}

function seek(index) {
    started = true;
    stepIndex = index;
    clock = session.value.times[index] ?? 0;
    state.value = sessionStateAt(session.value, index);
    paint();
    drawShader();
    loop();
}

function frame(now) {
    frameId = 0;
    if (!playing.value || !visible) {
        return;
    }
    const delta = lastFrame ? Math.min(now - lastFrame, 100) : 0;
    lastFrame = now;
    clock += delta;

    const { steps, times, total } = session.value;
    if (clock >= total) {
        // Back to the top: the last step already left the same screen.
        clock -= total;
        stepIndex = 0;
        state.value = session.value.initial();
    }
    while (stepIndex < steps.length && times[stepIndex] <= clock) {
        steps[stepIndex].run?.(state.value);
        stepIndex++;
    }

    paint();
    drawShader();
    frameId = requestAnimationFrame(frame);
}

function loop() {
    if (!frameId && playing.value && visible) {
        lastFrame = 0;
        frameId = requestAnimationFrame(frame);
    }
}

function halt() {
    if (frameId) {
        cancelAnimationFrame(frameId);
        frameId = 0;
    }
}

// Hacker mode's shader: the screen is drawn on a canvas over the DOM grid
// (which stays for layout, screen readers and the server render) and run
// through hackerShader.ts. Without WebGL the DOM grid shows with a CSS glow.
const shaderCanvas = ref(null);
const shaderOn = ref(false);
let shader = null;
let shaderObserver = null;
let shaderKeys = -1;
let shaderKeyTime = 0;

function measureShader() {
    const canvas = shaderCanvas.value;
    const body = canvas?.parentElement;
    const screen = body?.querySelector('.session__screen');
    if (!shader || !body || !screen) return;
    // Layout sizes, not bounding boxes: the entrance animation scales the window.
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const style = getComputedStyle(screen);
    const cellW = parseFloat(style.width) / SESSION_COLS;
    const cellH = parseFloat(style.height) / SESSION_ROWS;
    let x = 0;
    let y = 0;
    for (let node = screen; node && node !== body; node = node.offsetParent) {
        x += node.offsetLeft;
        y += node.offsetTop;
    }
    shader.setLayout({
        width: Math.max(1, Math.round(body.clientWidth * dpr)),
        height: Math.max(1, Math.round(body.clientHeight * dpr)),
        gridX: x * dpr,
        gridY: y * dpr,
        cellW: cellW * dpr,
        cellH: cellH * dpr,
        fontPx: parseFloat(style.fontSize) * dpr,
        dpr,
    });
    drawShader();
}

function drawShader() {
    if (!shader) return;
    const current = state.value;
    if (current.keys !== shaderKeys || clock < shaderKeyTime) {
        shaderKeys = current.keys;
        shaderKeyTime = clock;
    }
    shader.setRows(rows.value, !playing.value || cursorVisible(clock - shaderKeyTime));
    shader.render(clock, sessionEffects(current));
}

function stopShader() {
    shaderObserver?.disconnect();
    shaderObserver = null;
    shader?.destroy();
    shader = null;
    shaderOn.value = false;
}

async function startShader() {
    stopShader();
    if (mode.value !== 'hacker') return;
    await nextTick();
    const canvas = shaderCanvas.value;
    if (!canvas || !canUseHackerShader()) return;
    try {
        await document.fonts?.ready;
        if (mode.value !== 'hacker' || canvas !== shaderCanvas.value) return;
        shader = new HackerScreen(canvas, props.theme);
        shader.motion = !prefersReducedMotion();
        shaderOn.value = true;
        measureShader();
        shaderObserver = new ResizeObserver(() => measureShader());
        shaderObserver.observe(canvas.parentElement);
    } catch (error) {
        console.error(error);
        stopShader();
    }
}

// Hacker mode music: starts with the click that enters the mode (so the
// browser allows sound), a random track each time, and plays only while the
// session plays and is on screen. The mute choice is kept in this browser.
const MUSIC_MUTED_KEY = 'gogh:session-music-muted';
const musicMuted = ref(false);
const musicTrack = ref(null);
let music = null;
let musicIndex = -1;

function loadTrack() {
    musicIndex = pickHackerTrack(musicIndex);
    musicTrack.value = HACKER_TRACKS[musicIndex];
    music.src = musicTrack.value.src;
}

function syncMusic({ fresh = false } = {}) {
    if (mode.value !== 'hacker' || !playing.value || !visible || musicMuted.value) {
        music?.pause();
        return;
    }
    if (!music) {
        music = new Audio();
        music.preload = 'auto';
        music.volume = 0.45;
        music.addEventListener('ended', () => {
            loadTrack();
            syncMusic();
        });
    }
    if (fresh || !musicTrack.value) loadTrack();
    // Blocked without a click (autoplay rules): it starts on the next one.
    music.play().catch(() => {});
}

function toggleMusic() {
    musicMuted.value = !musicMuted.value;
    try {
        localStorage.setItem(MUSIC_MUTED_KEY, musicMuted.value ? '1' : '0');
    } catch {
        // Storage can be blocked; the choice then lasts for this page only.
    }
    trackEvent('Session', { action: musicMuted.value ? 'music-mute' : 'music-unmute' });
    syncMusic();
}

// Skips to another random track (never the one playing).
function nextSong() {
    if (!music) return;
    loadTrack();
    trackEvent('Session', { action: 'music-next', track: musicTrack.value.title });
    syncMusic();
}

function stopMusic() {
    if (!music) return;
    music.pause();
    music.removeAttribute('src');
    music.load();
    music = null;
}

function setMode(id) {
    if (mode.value === id) return;
    mode.value = id;
    trackEvent('Session', { action: 'mode', mode: id });
    // Entering hacker mode is the click that lets the music start, so the
    // loop plays too (unless the visitor asked for less motion: then the
    // play button starts both).
    if (id === 'hacker' && !playing.value && !prefersReducedMotion()) {
        playing.value = true;
    }
    syncMusic({ fresh: true });
}

watch([mode, () => props.theme], startShader);

// Downloads: the GIF works everywhere; the video needs WebCodecs, so its
// button appears once the browser says it can encode.
const videoFormat = ref(null);
const videoSupported = computed(() => !!videoFormat.value);
const videoOption = computed(() => ({
    id: 'video',
    label: videoFormat.value === 'webm' ? 'WebM' : 'MP4',
    title: t('session.downloadVideo', { name: props.themeName, format: videoFormat.value === 'webm' ? 'WebM' : 'MP4' }),
}));
const exporting = ref('');
const exportProgress = ref(0);
const exportStatus = ref('');
let exportAbort = null;
let statusTimer = 0;

// Hacker mode moves on every frame, so it only saves as video, and only
// where the shader runs.
const downloadFormats = computed(() => (mode.value === 'hacker'
    ? (videoSupported.value && shaderOn.value ? [videoOption.value] : [])
    : [
        { id: 'gif', label: 'GIF', title: t('session.downloadGif', { name: props.themeName }) },
        ...(videoSupported.value ? [videoOption.value] : []),
    ]));

const { user } = useAuth();
const { isFavorite, toggleFavorite } = useFavorites();
const favorite = computed(() => isFavorite(props.themeName));

// The gallery's sign-in banner would sit under the install dock here, so
// the hint goes in the session's own status line instead.
function onToggleFavorite() {
    toggleFavorite(props.themeName, user.value?.id ?? null);
    const added = favorite.value;
    trackEvent('Favorite', { action: added ? 'add' : 'remove', theme: props.themeName, place: 'session' });
    if (!added) {
        announce(t('session.removed', { name: props.themeName }));
    } else if (user.value) {
        announce(t('session.addedAccount', { name: props.themeName }));
    } else {
        announce(t('session.addedLocal', { name: props.themeName }));
    }
}

function announce(message) {
    exportStatus.value = message;
    window.clearTimeout(statusTimer);
    statusTimer = window.setTimeout(() => {
        exportStatus.value = '';
    }, 5000);
}

async function download(format) {
    if (exporting.value) {
        if (exporting.value === format) exportAbort?.abort();
        return;
    }
    exporting.value = format;
    exportProgress.value = 0;
    exportAbort = new AbortController();
    announce(t(format === 'gif' ? 'session.renderingGif' : 'session.renderingVideo'));
    trackEvent('Session', { action: 'export-start', format: formatName(format) });
    try {
        const hacker = mode.value === 'hacker';
        const exporter = format === 'gif' ? exportSessionGif : hacker ? exportHackerVideo : exportSessionVideo;
        const result = await exporter(props.theme, props.themeName, {
            signal: exportAbort.signal,
            onProgress: (fraction) => {
                exportProgress.value = fraction;
            },
        });
        saveBlob(result);
        trackEvent('Download', { kind: format === 'gif' ? 'session-gif' : `session-${hacker ? 'hacker-' : ''}${formatName(format)}`, theme: props.themeName });
        announce(t('session.saved', { file: result.filename, size: Math.round(result.blob.size / 104857.6) / 10 }));
    } catch (error) {
        announce(t(error?.name === 'AbortError' ? 'session.cancelled' : 'session.failed'));
        trackEvent('Session', { action: error?.name === 'AbortError' ? 'export-cancel' : 'export-error', format: formatName(format) });
        if (error?.name !== 'AbortError') console.error(error);
    } finally {
        exporting.value = '';
        exportAbort = null;
    }
}

function formatName(format) {
    return format === 'gif' ? 'gif' : videoFormat.value || 'video';
}

// Only the visitor's own clicks are tracked: seek() also runs on its own
// when the loop restarts.
function jumpTo(chapter) {
    seek(chapter.stepIndex);
    trackEvent('Session', { action: 'chapter', chapter: chapter.label });
}

function toggle() {
    playing.value = !playing.value;
    trackEvent('Session', { action: playing.value ? 'play' : 'pause' });
    if (playing.value) {
        if (!started) {
            seek(0);
        }
        loop();
    } else {
        halt();
    }
    syncMusic();
}

watch(session, () => {
    halt();
    started = false;
    stepIndex = session.value.posterIndex;
    clock = posterTime.value;
    state.value = sessionStateAt(session.value, stepIndex);
    lastSecond = -1;
    // After the chapter list re-renders for the new session.
    nextTick(paint);
    drawShader();
    if (playing.value && visible) {
        seek(0);
    }
});

onMounted(() => {
    // Moving content that lasts this long needs a way to stop it: the toggle.
    // Visitors who ask for less motion get the poster and can press play.
    playing.value = !prefersReducedMotion();
    probeSessionVideoFormat().then((format) => {
        videoFormat.value = format;
    });
    try {
        musicMuted.value = localStorage.getItem(MUSIC_MUTED_KEY) === '1';
    } catch {
        musicMuted.value = false;
    }
    paint();

    observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        // The music follows the window: it stops when it scrolls away.
        syncMusic();
        if (!visible) {
            halt();
            return;
        }
        if (playing.value && !started) {
            seek(0);
        }
        loop();
    }, { threshold: 0.2 });
    observer.observe(root.value.querySelector('.session__window'));

    if (prefersReducedMotion()) {
        return;
    }
    const { gsap } = useGsap();
    gsapContext = gsap.context(() => {
        gsap.from('.session__header > *', {
            y: 50,
            opacity: 0,
            duration: 1.2,
            stagger: 0.08,
            ease: 'expo.out',
            scrollTrigger: {
                trigger: '.session__header',
                start: 'top 80%',
                onEnter: () => binaryDecode(root.value?.querySelector('.session__eyebrow'), { delay: 120, duration: 700 }),
            },
        });
        gsap.from('.session__window', {
            y: 90,
            rotateX: 14,
            scale: 0.95,
            opacity: 0,
            transformPerspective: 1400,
            transformOrigin: '50% 100%',
            duration: 1.5,
            ease: 'expo.out',
            scrollTrigger: { trigger: '.session__stage', start: 'top 80%' },
        });
    }, root.value);
});

onBeforeUnmount(() => {
    exportAbort?.abort();
    window.clearTimeout(statusTimer);
    halt();
    observer?.disconnect();
    stopShader();
    stopMusic();
    gsapContext?.revert();
});
</script>

<style lang="scss" scoped>
@use '@/assets/sass/base' as *;

$slots: '01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '16';

.session {
    padding: 110px 20px 120px;
    background: var(--ink);
    color: var(--cream);

    @include m768 {
        padding: 160px 48px 170px;
    }
}

.session__inner {
    max-width: 1400px;
    margin: 0 auto;
}

.session__header {
    display: grid;
    gap: 0 60px;
    margin: 0 0 70px;

    @include m992 {
        grid-template-columns: minmax(0, 6fr) minmax(0, 6fr);
        align-items: end;

        .session__eyebrow {
            grid-column: 1 / -1;
        }
    }
}

.session__lede {
    max-width: 560px;
    margin: 28px 0 0;
    color: var(--muted);
    font-size: 1.6rem;
    line-height: 1.55;
}

// Wide enough for the 88-column grid at its largest font size, no wider.
.session__stage {
    max-width: 920px;
    margin: 0 auto;
    perspective: 1400px;
}

.session__window {
    filter: drop-shadow(0 40px 60px rgba(0, 0, 0, 0.45));

    :deep(.terminal-frame) {
        margin: 0;
    }

    :deep(.terminal-frame__body) {
        overflow: hidden;
    }
}

// Daily / Hacker mode, above the window.
.session__modes {
    display: flex;
    gap: 6px;
    justify-content: flex-end;
    margin: 0 0 18px;
}

.session__mode {
    display: inline-flex;
    gap: 8px;
    align-items: center;
    height: 30px;
    padding: 0 12px;
    border: 1px solid var(--ink-line);
    border-radius: 0;
    background: transparent;
    color: var(--muted);
    font-family: $font_mono;
    font-size: 1.1rem;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    cursor: pointer;
    transition: color 0.2s ease, border-color 0.2s ease, background-color 0.2s ease;

    &:hover {
        border-color: color-mix(in srgb, var(--cream) 45%, transparent);
        color: var(--cream);
    }

    &.is-active {
        border-color: color-mix(in srgb, var(--cream) 60%, transparent);
        background: color-mix(in srgb, var(--cream) 8%, transparent);
        color: var(--cream);
    }

    &:focus-visible {
        outline: 2px solid var(--cream);
        outline-offset: 2px;
    }
}

.session__mode-mark {
    width: 7px;
    height: 7px;
    border: 1px solid currentColor;
}

.session__mode.is-active .session__mode-mark {
    border-color: var(--c03);
    background: var(--c03);
}

// The hacker mark glows in the theme's bright green and blinks like a cursor.
.session__mode--hacker.is-active .session__mode-mark {
    border-color: var(--c11);
    background: var(--c11);
    box-shadow: 0 0 8px var(--c11);
    animation: session-blink-mark 1.06s step-end infinite;
}

@keyframes session-blink-mark {
    50% {
        opacity: 0.2;
    }
}

.session__window.is-hacker {
    filter: drop-shadow(0 40px 60px rgba(0, 0, 0, 0.45)) drop-shadow(0 0 34px color-mix(in srgb, var(--c11) 24%, transparent));

    :deep(.terminal-frame__body) {
        position: relative;
    }
}

.session__shader {
    position: absolute;
    inset: 0;
    display: block;
    width: 100%;
    height: 100%;
    pointer-events: none;
}

// With the shader running the DOM grid stays for layout and screen readers.
.session__window.has-shader .session__fit {
    opacity: 0;
}

// No WebGL: a CSS take on the same look, glow and scanlines.
.session__window.is-hacker:not(.has-shader) .session__fit {
    position: relative;

    .session__screen {
        text-shadow: 0 0 6px currentColor;
    }

    &::after {
        position: absolute;
        inset: 0;
        background: repeating-linear-gradient(to bottom, rgba(0, 0, 0, 0.18) 0 1px, transparent 1px 3px);
        content: '';
        pointer-events: none;
    }
}

// The screen is a fixed 88 x 24 grid; its font scales with the window so the
// grid always fits, like a terminal that keeps its size in columns.
.session__fit {
    container-type: inline-size;
}

.session__screen {
    width: 88ch;
    height: #{24 * 1.5}em;
    margin: 0 auto;
    overflow: hidden;
    font-family: $font_mono;
    font-size: clamp(5.5px, calc(100cqw / 53.6), 16px);
    line-height: 1.5;
    font-variant-ligatures: none;
}

.session__row {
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

// Solid for half a second after each keystroke (the span is re-keyed), then blinks.
.is-cursor {
    animation: 1.06s step-end 0.53s infinite;
}

.is-cursor--block {
    animation-name: session-blink-block;
}

.is-cursor--bar {
    box-shadow: inset 0.14em 0 0 var(--cursor);
    animation-name: session-blink-bar;
}

@keyframes session-blink-block {
    50% {
        background: transparent;
        color: var(--fg);
    }
}

@keyframes session-blink-bar {
    50% {
        box-shadow: none;
    }
}

// Controls: play/pause, one segment per chapter (as wide as it lasts) and the clock.
.session__controls {
    display: flex;
    gap: 18px;
    align-items: flex-start;
    margin: 26px 0 0;

    // Phones: the buttons left the chapters a few pixels (none at 320px);
    // they get a row of their own, under the buttons.
    @media (max-width: 767px) {
        flex-wrap: wrap;
        row-gap: 14px;
    }
}

.session__toggle {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    margin-top: -6px;
    padding: 0;
    border: 1px solid var(--ink-line);
    border-radius: 0;
    background: transparent;
    color: var(--cream);
    cursor: pointer;
    transition: border-color 0.2s ease, background-color 0.2s ease;

    svg {
        width: 14px;
        height: 14px;
        fill: currentColor;
    }

    &:hover {
        border-color: color-mix(in srgb, var(--cream) 45%, transparent);
        background: color-mix(in srgb, var(--cream) 6%, transparent);
    }

    &:focus-visible {
        outline: 2px solid var(--cream);
        outline-offset: 2px;
    }
}

.session__chapters {
    display: flex;
    flex: 1 1 auto;
    gap: 6px;
    min-width: 0;
    margin: 0;
    padding: 0;
    list-style: none;

    @media (max-width: 767px) {
        flex-basis: 100%;
        order: 1;
    }
}

.session__chapter {
    flex-basis: 0;
    min-width: 0;
    margin: 0;

    // 18px plus the 6px gap: even the shortest chapter's tap target is 24px
    // from the next one (WCAG 2.5.8 spacing).
    @media (max-width: 767px) {
        min-width: 18px;
    }
}

.session__jump {
    display: flex;
    flex-direction: column;
    gap: 10px;
    width: 100%;
    // The 2px track sits on top; the rest is tap area (labels hide on phones).
    min-height: 24px;
    padding: 0 0 4px;
    border: 0;
    background: none;
    color: var(--muted);
    text-align: start;
    cursor: pointer;

    &:hover,
    &.is-active {
        color: var(--cream);
    }

    &:focus-visible {
        outline: 2px solid var(--cream);
        outline-offset: 4px;
    }
}

.session__track {
    position: relative;
    display: block;
    width: 100%;
    height: 2px;
    overflow: hidden;
    background: var(--ink-line);
}

.session__fill {
    position: absolute;
    inset: 0;
    background: currentColor;
    transform: scaleX(0);
    transform-origin: 0 50%;
}

.session__label {
    overflow: hidden;
    font-family: $font_mono;
    font-size: 1.1rem;
    letter-spacing: 0.04em;
    white-space: nowrap;
    text-overflow: ellipsis;

    // The short chapters only fit their label on wide screens.
    @media (max-width: 767px) {
        display: none;
    }
}

.session__time {
    flex: 0 0 auto;
    margin-top: -3px;
    color: var(--muted);
    font-family: $font_mono;
    font-size: 1.15rem;
    font-variant-numeric: tabular-nums;

    @media (max-width: 479px) {
        display: none;
    }
}

.session__downloads {
    display: flex;
    flex: 0 0 auto;
    gap: 6px;
    margin-top: -9px;
}

// Small outlined buttons; while rendering, a fill grows behind the percentage.
.session__download {
    position: relative;
    display: inline-flex;
    gap: 6px;
    align-items: center;
    min-width: 66px;
    height: 30px;
    padding: 0 10px;
    overflow: hidden;
    border: 1px solid var(--ink-line);
    border-radius: 0;
    background: transparent;
    color: var(--muted);
    font-family: $font_mono;
    font-size: 1.1rem;
    letter-spacing: 0.06em;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
    transition: color 0.2s ease, border-color 0.2s ease, background-color 0.2s ease, opacity 0.2s ease;

    svg {
        position: relative;
        width: 12px;
        height: 12px;
        fill: currentColor;
    }

    span:not(.session__download-bar) {
        position: relative;
    }

    &:hover:not(:disabled),
    &.is-busy {
        border-color: color-mix(in srgb, var(--cream) 45%, transparent);
        color: var(--cream);
    }

    &:disabled {
        opacity: 0.35;
        cursor: default;
    }

    &:focus-visible {
        outline: 2px solid var(--cream);
        outline-offset: 2px;
    }
}

// Square, icon only; the star fills and turns amber like the gallery's.
.session__favorite {
    justify-content: center;
    min-width: 30px;
    width: 30px;
    padding: 0;

    svg {
        width: 15px;
        height: 15px;
    }

    &.is-active {
        border-color: color-mix(in srgb, var(--color-warning, #fd971f) 55%, transparent);
        color: var(--color-warning, #fd971f);
    }
}

// Sound on: lit in the theme's bright green, like the hacker mode mark.
.session__sound.is-active {
    border-color: color-mix(in srgb, var(--c11) 55%, transparent);
    color: var(--c11);
}

// Now playing, with the credit and a link to where the track comes from.
.session__music {
    margin: 14px 0 0;
    color: var(--muted);
    font-family: $font_mono;
    font-size: 1.1rem;
    text-align: end;

    a {
        color: var(--cream);
        text-decoration: underline;
        text-decoration-color: var(--ink-line);
        text-underline-offset: 3px;

        &:hover {
            text-decoration-color: currentColor;
        }
    }
}

// Next song: a small ▸▸ after the credit.
.session__next {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 20px;
    margin-inline-start: 8px;
    padding: 0;
    border: 1px solid var(--ink-line);
    border-radius: 0;
    background: transparent;
    color: var(--muted);
    vertical-align: middle;
    cursor: pointer;
    transition: color 0.2s ease, border-color 0.2s ease;

    svg {
        width: 10px;
        height: 10px;
        fill: currentColor;
    }

    &:hover {
        border-color: color-mix(in srgb, var(--c11) 55%, transparent);
        color: var(--c11);
    }

    &:focus-visible {
        outline: 2px solid var(--cream);
        outline-offset: 2px;
    }
}

.session__download-bar {
    position: absolute;
    inset: 0;
    background: color-mix(in srgb, var(--cream) 14%, transparent);
    transform: scaleX(0);
    transform-origin: 0 50%;
    transition: transform 0.2s linear;
}

.session__status {
    min-height: 1.6em;
    margin: 14px 0 0;
    color: var(--muted);
    font-family: $font_mono;
    font-size: 1.1rem;
    text-align: end;
}
</style>
