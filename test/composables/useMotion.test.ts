import { afterEach, describe, expect, it } from 'vitest';
import { MOTION_STORAGE_KEY, motionOffByUser, prefersReducedMotion } from '@/composables/useMotion';
import { binaryDecode } from '@/utils/binaryDecode';

describe('site-wide animations toggle', () => {
    afterEach(() => localStorage.removeItem(MOTION_STORAGE_KEY));

    it('is on unless the visitor turned it off', () => {
        expect(motionOffByUser()).toBe(false);
        localStorage.setItem(MOTION_STORAGE_KEY, 'off');
        expect(motionOffByUser()).toBe(true);
        expect(prefersReducedMotion()).toBe(true);
    });

    it('leaves text alone instead of decoding it when off', () => {
        localStorage.setItem(MOTION_STORAGE_KEY, 'off');
        const element = document.createElement('p');
        element.textContent = 'Dracula';
        binaryDecode(element, { duration: 600 });
        expect(element.textContent).toBe('Dracula');
    });
});
