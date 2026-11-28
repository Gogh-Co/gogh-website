import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import python from 'highlight.js/lib/languages/python';
import yaml from 'highlight.js/lib/languages/yaml';

// Register only the grammars used by Docs, rather than loading every language.
const highlighter = hljs.newInstance();
for (const [name, grammar] of Object.entries({ bash, javascript, json, python, yaml })) {
    highlighter.registerLanguage(name, grammar);
}

export function docsCodeLanguage(language = ''): string {
    const aliases: Record<string, string> = {
        curl: 'bash', shell: 'bash', sh: 'bash', js: 'javascript', py: 'python', yml: 'yaml',
    };
    const name = language.trim().split(/\s+/)[0]!.toLowerCase();
    const normalized = aliases[name] ?? name;
    return highlighter.getLanguage(normalized) ? normalized : 'plaintext';
}

export function highlightDocsCode(code: string, language = ''): string {
    const normalized = docsCodeLanguage(language);
    if (normalized === 'plaintext') {
        return code.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
    }
    return highlighter.highlight(code, { language: normalized, ignoreIllegals: true }).value;
}
