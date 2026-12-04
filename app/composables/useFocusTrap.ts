import type { Ref } from 'vue';

const FOCUSABLE = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(', ');

function focusables(root: HTMLElement): HTMLElement[] {
    return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => !el.closest('[inert]') && el.getClientRects().length > 0);
}

// Keyboard focus for an overlay (lightbox, dialog): while `root` is mounted,
// focus moves into it, Tab and Shift+Tab cycle inside it, and once it closes
// focus goes back to whatever opened it. Escape and arrows stay with each
// overlay, which already handles them.
export function useFocusTrap(root: Ref<HTMLElement | null | undefined>) {
    let opener: HTMLElement | null = null;

    function onKeydown(event: KeyboardEvent) {
        const el = root.value;
        if (event.key !== 'Tab' || !el) {
            return;
        }
        const items = focusables(el);
        if (!items.length) {
            event.preventDefault();
            el.focus();
            return;
        }
        const first = items[0]!;
        const last = items[items.length - 1]!;
        const active = document.activeElement;
        if (event.shiftKey && (active === first || !el.contains(active))) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && (active === last || !el.contains(active))) {
            event.preventDefault();
            first.focus();
        }
    }

    watch(root, (el, old) => {
        if (el && !old) {
            opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
            document.addEventListener('keydown', onKeydown);
            nextTick(() => {
                if (!el.contains(document.activeElement)) {
                    (focusables(el)[0] ?? el).focus();
                }
            });
        } else if (!el && old) {
            document.removeEventListener('keydown', onKeydown);
            // The opener may be gone (e.g. the list re-rendered); then leave focus be.
            if (opener?.isConnected) {
                opener.focus();
            }
            opener = null;
        }
    }, { flush: 'post' });

    onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown));
}
