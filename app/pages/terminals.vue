<template>
    <Header />

    <main id="main" class="gogh-content terminals-page">
        <div class="container-fluid terminals-container">
            <div class="row">
                <div class="col-12">
                    <h1 class="page-title">{{ t('terminalsPage.title') }}</h1>
                </div>
            </div>

            <div class="row terminals-grid">
                <div v-for="terminal in terminals" :key="terminal.name" class="col-12 col-md-6 col-lg-4">
                    <div class="terminal-card">
                        <div class="terminal-card__frame">
                            <img
                                v-if="terminal.image"
                                :src="`/terminals/${terminal.image}`"
                                :alt="t('terminalsPage.screenshotAlt', { name: terminal.name })"
                                loading="lazy"
                                class="terminal-card__image"
                            >
                            <div v-else class="terminal-card__placeholder" aria-hidden="true">
                                <span>{{ terminal.name }}</span>
                            </div>
                        </div>

                        <div class="terminal-card__footer">
                            <span class="terminal-card__name">{{ terminal.name }}</span>

                            <a
                                class="btn terminal-card__link"
                                :href="terminal.url"
                                target="_blank"
                                rel="noopener noreferrer"
                                :aria-label="t('terminalsPage.visitAria', { name: terminal.name })"
                            >
                                {{ t('terminalsPage.visit') }}
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </main>
</template>

<script setup>
import Header from '@/components/Header/Header.vue';

const { t } = useI18n();
const title = () => t('meta.terminalsTitle');
const description = () => t('meta.terminalsDescription');

useSeoMeta({
    title,
    description,
    ogTitle: title,
    ogDescription: description,
    ogUrl: canonicalUrl('/terminals/'),
    twitterTitle: title,
    twitterDescription: description,
});
useHead({
    link: [{ rel: 'canonical', href: canonicalUrl('/terminals/') }],
});

const terminals = [
    { name: 'Alacritty', url: 'https://github.com/alacritty/alacritty', image: 'alacritty.jpg' },
    { name: 'Black Box', url: 'https://gitlab.gnome.org/raggesilver/blackbox', image: 'black-box.jpg' },
    { name: 'Contour', url: 'https://contour-terminal.org/', image: 'contour.jpg' },
    { name: 'COSMIC Terminal', url: 'https://github.com/pop-os/cosmic-term', image: 'cosmic-terminal.jpg' },
    { name: 'Cygwin', url: 'https://www.cygwin.com/', image: 'cygwin.jpg' },
    { name: 'Foot', url: 'https://codeberg.org/dnkl/foot', image: 'foot.jpg' },
    { name: 'Ghostty', url: 'https://ghostty.org/', image: 'ghostty.jpg' },
    { name: 'Gnome Terminal', url: 'https://help.gnome.org/users/gnome-terminal/stable/', image: 'gnome-terminal.jpg' },
    { name: 'Guake', url: 'https://guake.github.io/', image: 'guake.jpg' },
    { name: 'iTerm2', url: 'https://iterm2.com/', image: 'iterm2.jpg' },
    { name: 'Kitty', url: 'https://sw.kovidgoyal.net/kitty/', image: 'kitty.jpg' },
    { name: 'Konsole', url: 'https://konsole.kde.org/', image: 'konsole.jpg' },
    { name: 'Mate Terminal', url: 'https://github.com/mate-desktop/mate-terminal', image: 'mate-terminal.jpg' },
    { name: 'Mintty', url: 'https://mintty.github.io/', image: 'mintty.jpg' },
    { name: 'Pantheon / Elementary', url: 'https://github.com/elementary/terminal', image: 'pantheon.jpg' },
    { name: 'st+', url: 'https://github.com/vishnu350/st', image: 'st-plus.jpg' },
    { name: 'Tilix', url: 'https://gnunn1.github.io/tilix-web/', image: 'tilix.jpg' },
    { name: 'VS Code', url: 'https://code.visualstudio.com/docs/terminal/basics', image: 'vscode.jpg' },
    { name: 'Wezterm', url: 'https://wezterm.org/', image: 'wezterm.jpg' },
    { name: 'Windows Terminal', url: 'https://learn.microsoft.com/windows/terminal/', image: 'windows-terminal.jpg' },
    { name: 'XFCE4 Terminal', url: 'https://docs.xfce.org/apps/terminal/start', image: 'xfce4-terminal.jpg' },
    { name: 'xterm', url: 'https://invisible-island.net/xterm/', image: 'xterm.jpg' },
    { name: 'Terminator', url: 'https://github.com/gnome-terminator/terminator', image: 'terminator.jpg' },
    { name: 'Zellij', url: 'https://zellij.dev/', image: 'zellij.jpg' },
];
</script>

<style lang="scss" scoped>
@use '@/pages/terminals.scss';
</style>
