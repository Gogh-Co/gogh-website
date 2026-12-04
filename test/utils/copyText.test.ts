import { describe, it, expect, vi, afterEach } from 'vitest';
import { copyText } from '../../app/utils/copyText';

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

describe('copyText', () => {
    it('reports success from the Clipboard API', async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        vi.stubGlobal('navigator', { clipboard: { writeText } });
        expect(await copyText('gogh')).toBe(true);
        expect(writeText).toHaveBeenCalledWith('gogh');
    });

    it('reports failure when the clipboard and the fallback both fail, and keeps focus', async () => {
        vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
        document.execCommand = vi.fn().mockReturnValue(false);
        const button = document.createElement('button');
        document.body.appendChild(button);
        button.focus();

        expect(await copyText('gogh')).toBe(false);
        expect(document.activeElement).toBe(button);
        expect(document.querySelector('textarea')).toBeNull();
        button.remove();
    });

    it('copies nothing for empty text', async () => {
        expect(await copyText('')).toBe(false);
    });
});
