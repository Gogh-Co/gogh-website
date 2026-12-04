// Copies text and says whether it worked, so callers never report a copy
// that did not happen. The textarea fallback (older browsers, insecure
// contexts) briefly takes focus, so focus goes back where it was.
export async function copyText(text: string): Promise<boolean> {
    if (!text) {
        return false;
    }

    try {
        if (globalThis.navigator?.clipboard?.writeText) {
            await globalThis.navigator.clipboard.writeText(text);
            return true;
        }
    } catch {
        // Continue to the fallback below.
    }

    const previousFocus = document.activeElement as HTMLElement | null;
    const textarea = document.createElement('textarea');
    try {
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        return document.execCommand('copy');
    } catch {
        return false;
    } finally {
        textarea.remove();
        previousFocus?.focus?.({ preventScroll: true });
    }
}
