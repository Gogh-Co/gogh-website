import { describe, it, expect, vi, afterEach } from 'vitest';
import { mountSuspended } from '@nuxt/test-utils/runtime';
import { defineComponent, h, ref, nextTick } from 'vue';

// The test DOM does no layout: report every element as rendered.
vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);

const Host = defineComponent({
    setup() {
        const open = ref(false);
        const dialog = ref<HTMLElement | null>(null);
        useFocusTrap(dialog);
        return () => h('div', [
            h('button', { id: 'opener', onClick: () => { open.value = true; } }, 'open'),
            open.value
                ? h('div', { ref: dialog, role: 'dialog', tabindex: -1 }, [
                    h('button', { id: 'first', onClick: () => { open.value = false; } }, 'close'),
                    h('a', { id: 'last', href: '#x' }, 'link'),
                ])
                : null,
        ]);
    },
});

function tab(shiftKey = false) {
    const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true });
    document.activeElement?.dispatchEvent(event);
    return event;
}

async function settle() {
    await nextTick();
    await nextTick();
}

afterEach(() => {
    document.body.innerHTML = '';
});

describe('useFocusTrap', () => {
    it('moves focus in, cycles Tab inside, and returns focus to the opener', async () => {
        const wrapper = await mountSuspended(Host, { attachTo: document.body });
        const opener = wrapper.find('#opener').element as HTMLElement;
        opener.focus();
        await wrapper.find('#opener').trigger('click');
        await settle();
        expect(document.activeElement?.id).toBe('first');

        (wrapper.find('#last').element as HTMLElement).focus();
        expect(tab().defaultPrevented).toBe(true);
        expect(document.activeElement?.id).toBe('first');

        expect(tab(true).defaultPrevented).toBe(true);
        expect(document.activeElement?.id).toBe('last');

        await wrapper.find('#first').trigger('click');
        await settle();
        expect(document.activeElement).toBe(opener);
        wrapper.unmount();
    });
});
