import { Marked, Parser, TextRenderer, type Tokens } from 'marked';
import { docsCodeLanguage, highlightDocsCode } from './docsHighlight';

const sections: Record<string, string> = {
    'README.md': 'readme',
    'NON_INTERACTIVE.md': 'non-interactive',
    'TROUBLESHOOTING.md': 'troubleshooting',
    'CONTRIBUTING.md': 'contributing',
    'COLOR_HASH.md': 'color-hash',
    'ISSUE_POLICY.md': 'issue-policy',
    'CREDITS.md': 'credits',
    'MENTIONS.md': 'mentions',
};

// Only repository-owned illustrations are rendered, from local copies. The
// animated GIFs ship as videos (a third of the size) that play only when the
// visitor presses play, with a still poster meanwhile (WCAG 2.2.2).
const illustrations: Record<string, { file: string; width: number; height: number; video?: boolean }> = {
    '.images/gogh/gogh--tiles.png': { file: 'gogh-tiles.png', width: 560, height: 94 },
    '.images/intro.gif': { file: 'intro', width: 800, height: 500, video: true },
    '.images/demos/gogh-themes-showcase.gif': { file: 'themes-showcase', width: 760, height: 461, video: true },
    '.images/demos/gogh-demo-profile.gif': { file: 'install-demo', width: 1143, height: 650, video: true },
    '.images/gogh/colors.png': { file: 'colors.png', width: 645, height: 383 },
};

function escapeHtml(text: string): string {
    return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function decodeFragment(text: string): string {
    try { return decodeURIComponent(text); } catch { return text; }
}

export function docsHeadingSlug(text: string): string {
    return text.toLowerCase()
        .replace(/:heart:|[♥❤]\uFE0F?/g, 'heart')
        .replace(/<[^>]+>/g, '')
        .replace(/[^\p{L}\p{N}\s-]/gu, '')
        .trim().replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '');
}

export function docsLink(href: string, section: string): string | null {
    let url: URL;
    try {
        url = new URL(href, `https://github.com/Gogh-Co/Gogh/blob/master/${section === 'readme' ? 'README.md' : 'docs/REFERENCE.md'}`);
    } catch {
        return null;
    }
    if (href.startsWith('#')) {
        return `#${section}-${docsHeadingSlug(decodeFragment(href.slice(1)))}`;
    }
    const file = /^\/Gogh-Co\/Gogh\/?$/.test(url.pathname) ? 'README.md' : url.pathname.split('/').at(-1) ?? '';
    if (url.hostname === 'github.com' && /^\/Gogh-Co\/Gogh(?:\/|$)/.test(url.pathname) && sections[file]) {
        const target = sections[file];
        const slug = docsHeadingSlug(decodeFragment(url.hash.slice(1)));
        if (target === 'readme' && slug === 'heart-credits') return '#credits';
        return url.hash ? `#${target}-${slug}` : `#${target}`;
    }
    return null;
}

// GitHub layout HTML is converted to Markdown before parsing, not passed
// through as HTML. Fenced source examples are kept byte-for-byte intact.
export function normalizeDocsMarkdown(source: string): string {
    function normalizeProse(prose: string): string {
        const inlineCode: string[] = [];
        const protectedProse = prose.replace(/(`+)([\s\S]*?)\1(?!`)/g, (code) => {
            inlineCode.push(code);
            return `\u0000DOCS_INLINE_${inlineCode.length - 1}\u0000`;
        });
        return protectedProse
            // The site's chapter index replaces this README layout table.
            .replace(/<b\b[^>]*>\s*Index:\s*<\/b>\s*<table>[\s\S]*?<\/table>/gi, '\n\n')
            .replace(/<h([1-6])\b[^>]*>\s*([\s\S]*?)\s*<\/h\1>/gi, (_, level, text) => `\n\n${'#'.repeat(Number(level))} ${text.trim()}\n\n`)
            .replace(/<\/?div\b[^>]*>/gi, '\n\n')
            .replace(/<img\b[^>]*>/gi, (tag) => {
                const attr = (name: string) => {
                    const match = tag.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
                    return match?.[1] ?? match?.[2] ?? match?.[3] ?? '';
                };
                const alt = attr('alt').replace(/[\\[\]]/g, '\\$&');
                return `![${alt}](${attr('src')})`;
            })
            .replace(/<\/?a\b[^>]*>/gi, '')
            .replace(/^\s*(?:<br\s*\/?\s*>\s*)+$/gim, '\n')
            .replace(/<br\s*\/?\s*>/gi, '  \n')
            .replace(/:heart:/g, '♥')
            .replace(/\u0000DOCS_INLINE_(\d+)\u0000/g, (_, index) => inlineCode[Number(index)]!);
    }
    const result: string[] = [];
    let prose: string[] = [];
    let fence: { character: string; length: number } | null = null;
    for (const line of source.replace(/\r\n/g, '\n').split('\n')) {
        const marker = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
        if (!fence && marker) {
            result.push(normalizeProse(prose.join('\n')));
            prose = [];
            fence = { character: marker[1]![0]!, length: marker[1]!.length };
            result.push(line);
        } else if (fence) {
            result.push(line);
            if (marker && marker[1]![0] === fence.character && marker[1]!.length >= fence.length && !marker[2]!.trim()) fence = null;
        } else {
            prose.push(line);
        }
    }
    if (prose.length) result.push(normalizeProse(prose.join('\n')));
    return result.join('\n');
}

export interface DocsOutlineItem { id: string; label: string }

export function renderDocsChapter(source: string, section: string, copyLabel = 'Copy'): { html: string; outline: DocsOutlineItem[] } {
    const markdown = new Marked({ gfm: true, breaks: false });
    const tokens = markdown.lexer(normalizeDocsMarkdown(source));
    const headings: Tokens.Heading[] = [];
    markdown.walkTokens(tokens, token => { if (token.type === 'heading') headings.push(token as Tokens.Heading); });
    const firstHeading = headings[0];
    const contentHeadings = headings.filter(token => token !== firstHeading || token.depth !== 1);
    const depths = [...new Set(contentHeadings.map(token => token.depth))].sort((a, b) => a - b);
    const textParser = new Parser();
    const textRenderer = new TextRenderer();
    const counts = new Map<string, number>();
    const headingInfo = new Map<Tokens.Heading, { id: string; label: string; level: number; hidden: boolean }>();
    const outline: DocsOutlineItem[] = [];
    for (const token of headings) {
        const label = textParser.parseInline(token.tokens, textRenderer).replace(/<[^>]*>/g, '').replace(/&amp;/g, '&');
        const slug = docsHeadingSlug(label);
        const count = counts.get(slug) ?? 0;
        counts.set(slug, count + 1);
        const id = `${section}-${slug}${count ? `-${count}` : ''}`;
        const hidden = token === firstHeading && token.depth === 1;
        const level = Math.min(4 + depths.indexOf(token.depth), 6);
        headingInfo.set(token, { id, label, hidden, level });
        if (!hidden && token.depth === depths[0]) outline.push({ id, label });
    }
    let tableLabel = section;
    markdown.use({
        renderer: {
            code({ text, lang }: Tokens.Code) {
                const language = docsCodeLanguage(lang);
                const labels: Record<string, string> = { bash: 'Bash', javascript: 'JavaScript', json: 'JSON', python: 'Python', yaml: 'YAML', plaintext: 'Code' };
                return `<div class="docs-code"><div class="docs-code__bar"><span>${labels[language]}</span><button type="button" data-docs-copy aria-label="${escapeHtml(copyLabel)}">${escapeHtml(copyLabel)}</button></div><pre dir="ltr" tabindex="0"><code class="language-${language}">${highlightDocsCode(text, language)}</code></pre><span class="docs-code__status" role="status"></span></div>\n`;
            },
            html() { return ''; },
            heading(token: Tokens.Heading) {
                const info = headingInfo.get(token)!;
                tableLabel = info.label;
                if (info.hidden) return `<span id="${escapeHtml(info.id)}" class="docs-reference__anchor" aria-hidden="true"></span>\n`;
                return `<h${info.level} id="${escapeHtml(info.id)}">${this.parser.parseInline(token.tokens)}</h${info.level}>\n`;
            },
            paragraph({ tokens }: Tokens.Paragraph) {
                const text = this.parser.parseInline(tokens).trim();
                if (!text.replace(/<[^>]*>/g, '').trim() && !/<(img|video)\b/.test(text)) return '';
                if (/^(<img\b[^>]+>|<video\b[^>]+><\/video>)$/.test(text)) {
                    return `<figure class="docs-reference__figure">${text}</figure>\n`;
                }
                return `<p>${text}</p>\n`;
            },
            table({ header, rows }: Tokens.Table) {
                const cell = (cell: Tokens.TableCell, tag: 'th' | 'td') => {
                    const alignment = cell.align === 'center' || cell.align === 'right' ? ` class="docs-reference__cell--${cell.align}"` : '';
                    return `<${tag}${tag === 'th' ? ' scope="col"' : ''}${alignment}>${this.parser.parseInline(cell.tokens)}</${tag}>`;
                };
                return `<div class="docs-reference__table-wrap" role="region" aria-label="${escapeHtml(tableLabel)}" tabindex="0"><table><thead><tr>${header.map(item => cell(item, 'th')).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(item => cell(item, 'td')).join('')}</tr>`).join('')}</tbody></table></div>\n`;
            },
            blockquote({ tokens }: Tokens.Blockquote) {
                let body = this.parser.parse(tokens);
                const alert = body.match(/^<p>\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(?:<br>\s*)?/);
                if (alert) {
                    body = body.replace(alert[0], '<p>');
                    return `<aside class="docs-reference__notice docs-reference__notice--${alert[1]!.toLowerCase()}"><span class="docs-reference__notice-label">${alert[1]}</span>${body}</aside>\n`;
                }
                return `<blockquote>${body}</blockquote>\n`;
            },
            link({ href, tokens }: Tokens.Link) {
                const text = this.parser.parseInline(tokens);
                if (!text.trim()) return '';
                const target = docsLink(href, section);
                return target ? `<a href="${escapeHtml(target)}">${text}</a>` : `<span class="docs-reference__citation">${text}</span>`;
            },
            image({ href, text }: Tokens.Image) {
                const path = href.replace(/^https:\/\/raw\.githubusercontent\.com\/Gogh-Co\/Gogh\/master\//, '').replace(/^\.\//, '');
                const image = illustrations[path];
                if (image?.video) {
                    return `<video src="/docs/${image.file}.mp4" poster="/docs/${image.file}-poster.jpg" class="docs-reference__illustration" aria-label="${escapeHtml(text)}" controls muted loop playsinline preload="none" width="${image.width}" height="${image.height}"></video>`;
                }
                if (image) {
                    return `<img src="/docs/${image.file}" class="${image.file === 'gogh-tiles.png' ? 'docs-reference__wordmark' : 'docs-reference__illustration'}" alt="${escapeHtml(text)}" loading="lazy" decoding="async" width="${image.width}" height="${image.height}">`;
                }
                // Render badge labels as readable text instead of empty links.
                return text ? `<span class="docs-reference__media-label">${escapeHtml(text)}</span>` : '';
            },
        },
    });
    return { html: markdown.parser(tokens), outline };
}

export function renderDocsMarkdown(source: string, section: string, copyLabel = 'Copy'): string {
    return renderDocsChapter(source, section, copyLabel).html;
}
