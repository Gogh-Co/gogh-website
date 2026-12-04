import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { docsLink, normalizeDocsMarkdown, renderDocsChapter, renderDocsMarkdown } from '@/utils/docsMarkdown';

const chapters = {
    'README.md': 'readme',
    'NON_INTERACTIVE.md': 'non-interactive',
    'TROUBLESHOOTING.md': 'troubleshooting',
    'CONTRIBUTING.md': 'contributing',
    'COLOR_HASH.md': 'color-hash',
    'ISSUE_POLICY.md': 'issue-policy',
    'CREDITS.md': 'credits',
    'MENTIONS.md': 'mentions',
};

describe('embedded repository documentation', () => {
    it('keeps cross-chapter navigation and GitHub heading anchors on the Docs page', () => {
        expect(docsLink('../README.md#-terminal-support', 'contributing')).toBe('#readme-terminal-support');
        expect(docsLink('docs/NON_INTERACTIVE.md', 'readme')).toBe('#non-interactive');
        expect(docsLink('#fish--nushell', 'troubleshooting')).toBe('#troubleshooting-fish-nushell');
        expect(docsLink('https://github.com/Gogh-Co/Gogh?tab=readme-ov-file#-api', 'readme')).toBe('#readme-api');
        expect(docsLink('https://example.com', 'readme')).toBeNull();
    });

    it('removes raw HTML, untrusted images and external navigation while escaping code', () => {
        const html = renderDocsMarkdown([
            '<script>alert(1)</script>', '',
            '[unsafe](javascript:alert%281%29)', '',
            '[external](https://example.com)', '',
            '![remote](https://example.com/track.png)', '',
            '```html', '<img src=x onerror=alert(1)>', '```',
        ].join('\n'), 'readme');
        expect(html).not.toContain('<script');
        expect(html).not.toContain('<img');
        expect(html).not.toContain('href=');
        expect(html).toContain('&lt;img');
        expect(html).toContain('external');
    });

    it('recovers GitHub layout content and uses one continuous heading hierarchy', () => {
        const { html, outline } = renderDocsChapter([
            '<h1 align="center">Document title</h1>', '',
            '<div align="center">', 'A **preserved** paragraph.<br>Second line.', '</div>', '',
            '## :heart: Contributors', '', 'Thank you.', '',
            '##### Details', '', 'More context.',
        ].join('\n'), 'readme');
        const root = document.createElement('div');
        root.innerHTML = html;
        expect(root.querySelector('strong')?.textContent).toBe('preserved');
        expect(root.querySelector('br')).not.toBeNull();
        expect(root.textContent).toContain('Second line.');
        expect(root.querySelector('[align]')).toBeNull();
        expect(root.querySelector('h1, h2, h3')).toBeNull();
        expect(root.querySelector('h4')?.textContent).toBe('♥ Contributors');
        expect(root.querySelector('h5')?.textContent).toBe('Details');
        expect(root.querySelector('#readme-document-title')).not.toBeNull();
        expect(outline).toEqual([{ id: 'readme-heart-contributors', label: '♥ Contributors' }]);
    });

    it('preserves literal GitHub markup inside source examples', () => {
        const source = [
            'Keep `<br> :heart:` literal.', '',
            '```html', '<div align="center">:heart:<br></div>', '```',
        ].join('\n');
        expect(normalizeDocsMarkdown(source)).toContain('`<br> :heart:`');
        const root = document.createElement('div');
        root.innerHTML = renderDocsMarkdown(source, 'readme');
        const examples = [...root.querySelectorAll('code')].map(code => code.textContent);
        expect(examples).toEqual(['<br> :heart:', '<div align="center">:heart:<br></div>']);
    });

    it('renders scrollable semantic tables, local figures and GitHub notices', () => {
        const source = [
            '# Reference', '', '## Fields', '',
            '| Field | Description |', '| --- | --- |', '| name | Theme name |', '',
            '> [!NOTE]', '> Keep **this** information.', '',
            '![Colors](https://raw.githubusercontent.com/Gogh-Co/Gogh/master/.images/gogh/colors.png)',
        ].join('\n');
        const root = document.createElement('div');
        root.innerHTML = renderDocsMarkdown(source, 'readme');
        const table = root.querySelector('.docs-reference__table-wrap');
        expect(table?.getAttribute('role')).toBe('region');
        expect(table?.getAttribute('tabindex')).toBe('0');
        expect(table?.getAttribute('aria-label')).toBe('Fields');
        expect(table?.querySelectorAll('th[scope="col"]')).toHaveLength(2);
        expect(root.querySelector('.docs-reference__notice--note strong')?.textContent).toBe('this');
        expect(root.textContent).not.toContain('[!NOTE]');
        expect(root.querySelector('figure img')?.getAttribute('src')).toBe('/docs/colors.png');
    });

    it('renders animated demos as user-started videos with a poster', () => {
        const root = document.createElement('div');
        root.innerHTML = renderDocsMarkdown('![Showcase](.images/demos/gogh-themes-showcase.gif)', 'readme');
        const video = root.querySelector('figure video');
        expect(video?.getAttribute('src')).toBe('/docs/themes-showcase.mp4');
        expect(video?.getAttribute('poster')).toBe('/docs/themes-showcase-poster.jpg');
        expect(video?.hasAttribute('controls')).toBe(true);
        expect(video?.hasAttribute('autoplay')).toBe(false);
        expect(video?.getAttribute('aria-label')).toBe('Showcase');
    });

    it('resolves every bundled chapter link to a unique anchor without leaving the page', () => {
        const html = Object.entries(chapters).map(([file, id]) => {
            const source = readFileSync(`app/content/docs/${file}`, 'utf8');
            return `<section id="${id}">${renderDocsMarkdown(source, id)}</section>`;
        }).join('');
        const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
        const targets = [...html.matchAll(/href="#([^"]+)"/g)].map(match => match[1]);
        expect(new Set(ids).size).toBe(ids.length);
        expect(targets.length).toBeGreaterThan(20);
        expect(targets.filter(target => !ids.includes(target))).toEqual([]);
        expect(html).not.toMatch(/href="(?!#)/);
    });
});
