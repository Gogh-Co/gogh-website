import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createHeaderSignature } from '@/utils/headerSignature';

describe('header signature navigation', () => {
    let root: HTMLElement;
    let marker: HTMLElement;
    let themes: HTMLAnchorElement;
    let docs: HTMLAnchorElement;
    let dispose: () => void;
    let resize: () => void;
    let disconnect: ReturnType<typeof vi.fn>;
    let frames: Map<number, FrameRequestCallback>;

    function rect(left: number, top: number, width: number, height: number): DOMRect {
        return { left, top, width, height, right: left + width, bottom: top + height } as DOMRect;
    }

    function hover(element: Element, pointerType = 'mouse') {
        element.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType }));
    }

    beforeEach(() => {
        frames = new Map();
        let id = 0;
        vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { frames.set(++id, callback); return id; });
        vi.stubGlobal('cancelAnimationFrame', (frame: number) => frames.delete(frame));
        disconnect = vi.fn();
        vi.stubGlobal('ResizeObserver', class {
            constructor(callback: () => void) { resize = callback; }
            observe = vi.fn();
            disconnect = disconnect;
        });
        root = document.createElement('div');
        root.innerHTML = '<span class="gogh-header__signature"></span><div class="gogh-header__themes"><a href="/#themes" class="gogh-header__nav-link router-link-exact-active">Themes</a><button>Expand</button><div><a href="/previews/">Previews</a></div></div><div class="gogh-header__resources"><a href="/docs/" class="gogh-header__nav-link"><span>Docs</span></a></div>';
        document.body.append(root);
        marker = root.querySelector('.gogh-header__signature')!;
        [themes, docs] = [...root.querySelectorAll<HTMLAnchorElement>('.gogh-header__nav-link')];
        root.getBoundingClientRect = () => rect(100, 20, 500, 40);
        themes.getBoundingClientRect = () => rect(110, 20, 80, 40);
        docs.getBoundingClientRect = () => rect(400, 20, 70, 40);
        dispose = createHeaderSignature(root);
    });

    afterEach(() => {
        dispose();
        root.remove();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it('keeps one marker while moving between nested links, then returns to the active page', () => {
        expect(marker.style.getPropertyValue('--signature-x')).toBe('36px');
        expect(marker.style.getPropertyValue('--signature-y')).toBe('35px');
        hover(docs.querySelector('span')!);
        expect(root.querySelector('.gogh-header__signature')).toBe(marker);
        expect(marker.style.getPropertyValue('--signature-x')).toBe('321px');
        root.dispatchEvent(new PointerEvent('pointerleave'));
        expect(marker.style.getPropertyValue('--signature-x')).toBe('36px');
    });

    it('treats the Themes arrow and submenu as part of the Themes hover target', () => {
        hover(docs);
        hover(root.querySelector('button')!);
        expect(marker.style.getPropertyValue('--signature-x')).toBe('36px');
        hover(root.querySelector('a[href="/previews/"]')!);
        expect(marker.style.getPropertyValue('--signature-x')).toBe('36px');
    });

    it('moves for keyboard focus even when the mouse is parked over another link', () => {
        hover(docs);
        themes.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
        expect(marker.style.getPropertyValue('--signature-x')).toBe('36px');
        docs.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
        root.dispatchEvent(new PointerEvent('pointerleave'));
        expect(marker.style.getPropertyValue('--signature-x')).toBe('321px');
        docs.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: document.body }));
        expect(marker.style.getPropertyValue('--signature-x')).toBe('36px');
    });

    it('ignores touch hover and hides the signature if no page is active', async () => {
        hover(docs, 'touch');
        expect(marker.style.getPropertyValue('--signature-x')).toBe('36px');
        themes.classList.remove('router-link-exact-active');
        await vi.waitFor(() => expect(marker.style.getPropertyValue('--signature-opacity')).toBe('0'));
        hover(docs);
        expect(marker.style.getPropertyValue('--signature-opacity')).toBe('0.65');
    });

    it('remeasures the current target after layout changes, including vertical mobile links', () => {
        hover(docs);
        docs.getBoundingClientRect = () => rect(110, 220, 400, 64);
        resize();
        expect(marker.style.getPropertyValue('--signature-x')).toBe('196px');
        expect(marker.style.getPropertyValue('--signature-y')).toBe('259px');
    });

    it('enables interpolation after initial placement and removes pending work on unmount', () => {
        expect(marker.hasAttribute('data-ready')).toBe(false);
        [...frames.values()].forEach(callback => callback(16));
        frames.clear();
        expect(marker.hasAttribute('data-ready')).toBe(true);
        dispose();
        expect(disconnect).toHaveBeenCalled();
        hover(docs);
        resize();
        expect(marker.style.getPropertyValue('--signature-x')).toBe('36px');
        expect(frames.size).toBe(0);
    });
});
