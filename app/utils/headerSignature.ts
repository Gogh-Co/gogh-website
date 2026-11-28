// One marker moves between all links, including links nested in Resources.
// Keeping its DOM node alive lets CSS interpolate between the old and new positions.
export function createHeaderSignature(root: HTMLElement): () => void {
    const marker = root.querySelector<HTMLElement>('.gogh-header__signature');
    if (!marker) return () => {};

    let hovered: HTMLElement | null = null;
    let disposed = false;

    function resolveLink(target: EventTarget | null): HTMLElement | null {
        if (!(target instanceof Element) || !root.contains(target)) return null;
        return target.closest<HTMLElement>('.gogh-header__nav-link')
            ?? target.closest('.gogh-header__themes')?.querySelector<HTMLElement>('.gogh-header__nav-link')
            ?? null;
    }

    let focused = resolveLink(document.activeElement);

    function update() {
        if (disposed) return;
        const link = hovered ?? focused ?? root.querySelector<HTMLElement>('.gogh-header__nav-link.router-link-exact-active');
        if (!link) {
            marker!.style.setProperty('--signature-opacity', '0');
            return;
        }
        const box = link.getBoundingClientRect();
        const parent = root.getBoundingClientRect();
        marker!.style.setProperty('--signature-x', `${box.left - parent.left + box.width / 2 - 14}px`);
        marker!.style.setProperty('--signature-y', `${box.bottom - parent.top - 5}px`);
        marker!.style.setProperty('--signature-opacity', box.width && box.height ? '0.65' : '0');
    }

    function onPointerOver(event: PointerEvent) {
        if (event.pointerType === 'touch') return;
        const link = resolveLink(event.target);
        if (!link) return;
        hovered = link;
        update();
    }

    function onPointerLeave() {
        hovered = null;
        update();
    }

    function onFocusIn(event: FocusEvent) {
        hovered = null;
        focused = resolveLink(event.target);
        update();
    }

    function onFocusOut(event: FocusEvent) {
        focused = resolveLink(event.relatedTarget);
        update();
    }

    root.addEventListener('pointerover', onPointerOver);
    root.addEventListener('pointerleave', onPointerLeave);
    root.addEventListener('focusin', onFocusIn);
    root.addEventListener('focusout', onFocusOut);
    root.addEventListener('transitionend', update);

    const resize = new ResizeObserver(update);
    resize.observe(root);
    root.querySelectorAll('.gogh-header__nav-link').forEach(link => resize.observe(link));
    const activeRoute = new MutationObserver(update);
    activeRoute.observe(root, { subtree: true, attributes: true, attributeFilter: ['class'] });
    document.fonts?.ready.then(update);
    update();
    const readyFrame = requestAnimationFrame(() => { marker!.dataset.ready = ''; });

    return () => {
        disposed = true;
        cancelAnimationFrame(readyFrame);
        resize.disconnect();
        activeRoute.disconnect();
        root.removeEventListener('pointerover', onPointerOver);
        root.removeEventListener('pointerleave', onPointerLeave);
        root.removeEventListener('focusin', onFocusIn);
        root.removeEventListener('focusout', onFocusOut);
        root.removeEventListener('transitionend', update);
    };
}
