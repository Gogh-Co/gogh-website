<template>
    <!-- Background of the Docs hero: a field of 0/1 digits. Now and then one
         digit flips and glows in a palette colour, then fades back. -->
    <canvas ref="canvas" class="docs-binary-field" aria-hidden="true"></canvas>
</template>

<script setup>
const props = defineProps({
    // The hero palette (sixteen colours); the coloured ones light the flips.
    palette: { type: Array, default: () => [] },
});

const CELL_W = 16;
const CELL_H = 22;
const FONT_SIZE = 13;
const BASE_ALPHA = 0.2;
const PEAK_ALPHA = 0.85;
const FLIP_MS = 2200;
// On average one new flip every SPAWN_MS, never more than MAX_ACTIVE at once.
const SPAWN_MS = 260;
const MAX_ACTIVE = 10;
// Black and white slots (01, 08, 09, 16) barely show on the hero.
const ACCENT_INDEXES = [1, 2, 3, 4, 5, 6, 9, 10, 11, 12, 13, 14];

const canvas = ref(null);
let ctx = null;
let cols = 0;
let rows = 0;
let digits = new Uint8Array(0);
let baseColor = '#8cae95';
let font = '';
let active = new Map();
let frame = 0;
let lastSpawn = 0;
let visible = true;
let reducedMotion = false;
let resizeObserver = null;
let intersectionObserver = null;
let motionQuery = null;

function accents() {
    const colors = ACCENT_INDEXES.map((index) => props.palette[index]).filter((color) => color && color !== 'transparent');
    return colors.length ? colors : [baseColor];
}

function readStyles() {
    const style = getComputedStyle(canvas.value);
    baseColor = style.getPropertyValue('--docs-hero-grid').trim() || baseColor;
    font = `${FONT_SIZE}px ${style.fontFamily}`;
}

function drawCell(index, overlay = null, alpha = 0) {
    const x = (index % cols) * CELL_W;
    const y = Math.floor(index / cols) * CELL_H;
    const glyph = digits[index] ? '1' : '0';
    ctx.clearRect(x, y, CELL_W, CELL_H);
    ctx.globalAlpha = BASE_ALPHA;
    ctx.fillStyle = baseColor;
    ctx.fillText(glyph, x + CELL_W / 2, y + CELL_H / 2);
    if (overlay && alpha > 0) {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = overlay;
        ctx.fillText(glyph, x + CELL_W / 2, y + CELL_H / 2);
    }
}

function setup() {
    const element = canvas.value;
    if (!element) return;
    const { width, height } = element.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    element.width = Math.ceil(width * ratio);
    element.height = Math.ceil(height * ratio);
    ctx = element.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const nextCols = Math.ceil(width / CELL_W);
    const nextRows = Math.ceil(height / CELL_H);
    // Keep the digits already there when only the size changes.
    if (nextCols !== cols || nextRows !== rows) {
        cols = nextCols;
        rows = nextRows;
        digits = Uint8Array.from({ length: cols * rows }, () => (Math.random() < 0.5 ? 1 : 0));
        active = new Map();
    }
    redrawAll();
}

function redrawAll() {
    if (!ctx) return;
    readStyles();
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let index = 0; index < digits.length; index++) drawCell(index);
}

function spawn(now) {
    if (active.size >= MAX_ACTIVE || !digits.length) return;
    const index = Math.floor(Math.random() * digits.length);
    if (active.has(index)) return;
    digits[index] ^= 1;
    const colors = accents();
    active.set(index, { start: now, color: colors[Math.floor(Math.random() * colors.length)] });
}

function tick(now) {
    frame = requestAnimationFrame(tick);
    if (!ctx) return;
    if (now - lastSpawn > SPAWN_MS * (0.5 + Math.random())) {
        lastSpawn = now;
        spawn(now);
    }
    for (const [index, flip] of active) {
        const progress = (now - flip.start) / FLIP_MS;
        if (progress >= 1) {
            active.delete(index);
            drawCell(index);
            continue;
        }
        // Quick glow in, slow fade out.
        const glow = progress < 0.12 ? progress / 0.12 : (1 - (progress - 0.12) / 0.88) ** 2;
        drawCell(index, flip.color, glow * PEAK_ALPHA);
    }
}

function start() {
    if (frame || reducedMotion || !visible || document.hidden) return;
    frame = requestAnimationFrame(tick);
}

function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    // Leave every digit at rest, so a paused field isn't caught mid-glow.
    for (const index of active.keys()) drawCell(index);
    active.clear();
}

function onVisibility() {
    if (document.hidden) stop();
    else start();
}

function onMotionChange() {
    reducedMotion = prefersReducedMotion();
    if (reducedMotion) stop();
    else start();
}

// A new theme repaints the field in its colours.
watch(() => props.palette, () => nextTick(() => {
    const colors = accents();
    for (const flip of active.values()) flip.color = colors[Math.floor(Math.random() * colors.length)];
    redrawAll();
}));

onMounted(() => {
    motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotion = prefersReducedMotion();
    motionQuery.addEventListener('change', onMotionChange);
    document.addEventListener('visibilitychange', onVisibility);

    resizeObserver = new ResizeObserver(() => setup());
    resizeObserver.observe(canvas.value);
    intersectionObserver = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) start();
        else stop();
    });
    intersectionObserver.observe(canvas.value);

    // Webfonts can land after mount; draw again once they have.
    document.fonts?.ready.then(() => redrawAll());
    setup();
    start();
});

onBeforeUnmount(() => {
    cancelAnimationFrame(frame);
    resizeObserver?.disconnect();
    intersectionObserver?.disconnect();
    motionQuery?.removeEventListener('change', onMotionChange);
    document.removeEventListener('visibilitychange', onVisibility);
});
</script>

<style lang="scss" scoped>
@use '@/assets/sass/base' as *;

.docs-binary-field {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    font-family: $font_mono;
    pointer-events: none;
    // Fades out towards the heading, like the grid it replaces.
    mask-image: linear-gradient(100deg, transparent 10%, #000 70%);
}
</style>
