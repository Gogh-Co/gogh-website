import { describe, it, expect, vi, afterEach } from 'vitest';
import { probeSessionVideoFormat } from '../../app/utils/terminalSessionExport';

function stubEncoder(supported: string[]) {
    const isConfigSupported = vi.fn(async ({ codec }: { codec: string }) => {
        if (codec.startsWith('hvc1')) throw new TypeError('unknown codec');
        return { supported: supported.includes(codec) };
    });
    vi.stubGlobal('VideoEncoder', { isConfigSupported });
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('probeSessionVideoFormat', () => {
    it('says MP4 when an MP4 codec encodes', async () => {
        stubEncoder(['vp09.00.51.08']);
        expect(await probeSessionVideoFormat()).toBe('mp4');
    });

    it('says WebM when only VP8 encodes', async () => {
        stubEncoder(['vp8']);
        expect(await probeSessionVideoFormat()).toBe('webm');
    });

    it('offers no video when nothing encodes', async () => {
        stubEncoder([]);
        expect(await probeSessionVideoFormat()).toBeNull();
    });
});
