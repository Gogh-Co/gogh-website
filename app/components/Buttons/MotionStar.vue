<template>
    <span class="motion-star wireframe-icon" :class="{ 'motion-star--off': off }" aria-hidden="true">
        <span class="motion-star__stage">
            <span class="motion-star__shape wireframe-icon__shape">
                <span class="motion-star__face motion-star__face--front"></span>
                <span class="motion-star__face motion-star__face--back"></span>
                <span v-for="side in 8" :key="side" class="motion-star__side" :class="`motion-star__side--${side}`"></span>
            </span>
        </span>
        <span v-if="off" class="motion-star__slash"></span>
    </span>
</template>

<script setup>
defineProps({
    off: Boolean,
});
</script>

<style lang="scss" scoped>
@use 'sass:list';
@use 'sass:math';

$star-radius: 12;
$star-diameter: $star-radius * 2;
// Clockwise from the top point. The outline and the extrusion share these vertices.
$star-points: ((0 (-$star-radius)), (3 -3), ($star-radius 0), (3 3), (0 $star-radius), (-3 3), ((-$star-radius) 0), (-3 -3));
$star-outline: ();
@each $x, $y in $star-points {
    $x-percent: 50% + math.percentage(math.div($x, $star-diameter));
    $y-percent: 50% + math.percentage(math.div($y, $star-diameter));
    $star-outline: list.append($star-outline, $x-percent $y-percent, comma);
}

.motion-star {
    --star-depth: 6px;
    position: relative;
    display: grid;
    width: var(--wireframe-icon-size);
    height: var(--wireframe-icon-size);
    flex: none;
    pointer-events: none;
}

.motion-star__stage {
    display: grid;
    place-items: center;
    perspective: var(--wireframe-icon-perspective);
}

.motion-star__shape {
    position: relative;
    width: $star-diameter * 1px;
    height: $star-diameter * 1px;
}

.motion-star__face {
    position: absolute;
    inset: 0;
    clip-path: polygon($star-outline);
    background: var(--wireframe-icon-edge);
    backface-visibility: hidden;

    &::before {
        content: '';
        position: absolute;
        inset: 3px;
        clip-path: inherit;
        background: var(--wireframe-icon-ink);
    }

    &--front { transform: translateZ(calc(var(--star-depth) / 2)); }
    &--back { transform: rotateY(180deg) translateZ(calc(var(--star-depth) / 2)); }
}

.motion-star__side {
    position: absolute;
    height: var(--star-depth);
    border-inline-start: 1px solid var(--wireframe-icon-edge);
    background: var(--wireframe-icon-ink);
    background-clip: padding-box;
    backface-visibility: hidden;

    @for $side from 1 through list.length($star-points) {
        $start: list.nth($star-points, $side);
        $end: list.nth($star-points, $side % list.length($star-points) + 1);
        $dx: list.nth($end, 1) - list.nth($start, 1);
        $dy: list.nth($end, 2) - list.nth($start, 2);
        $length: math.hypot($dx, $dy) * 1px;
        $angle: math.atan2($dy, $dx);
        $mid-x: ($star-radius + list.nth($start, 1) + $dx * 0.5) * 1px;
        $mid-y: ($star-radius + list.nth($start, 2) + $dy * 0.5) * 1px;

        &--#{$side} {
            left: $mid-x - $length * 0.5;
            top: calc($mid-y - var(--star-depth) / 2);
            width: $length;
            transform: rotateZ($angle) rotateX(90deg);
        }
    }
}

.motion-star--off .motion-star__stage {
    mask-image: linear-gradient(45deg, #000 calc(50% - 2px), transparent calc(50% - 2px) calc(50% + 2px), #000 calc(50% + 2px));
}

.motion-star__slash {
    position: absolute;
    inset: 0;
    width: var(--wireframe-icon-size);
    height: 1px;
    margin: auto;
    background: currentColor;
    transform: rotate(45deg);
}
</style>
