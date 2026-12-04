// https://nuxt.com/docs/api/configuration/nuxt-config
import { themePagePath } from './app/utils/themeSlug'
import { getThemeDisplayName, normalizeThemes } from './app/utils/themeData'
import { LOCALE_PENDING_STYLE, localeBootScript } from './app/i18n/config'

const devPort = Number(
  import.meta.env.NUXT_PORT ||
  import.meta.env.PORT ||
  3000
)

const enableDevtools = import.meta.env.NUXT_DEVTOOLS === 'true'

const THEMES_RAW_URL = 'https://raw.githubusercontent.com/Gogh-Co/Gogh/master/data/themes-min.json'

// One prerendered page per theme (gogh.website/<slug>/). The gallery only
// server-renders its first 60 cards, so the crawler alone would miss most
// of them. If GitHub is unreachable the build still succeeds, and the
// crawler picks up whatever theme pages the gallery and prev/next links reach.
async function themePageRoutes(): Promise<string[]> {
  try {
    const response = await fetch(THEMES_RAW_URL, { signal: AbortSignal.timeout(20000) })
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }

    return [...new Set(
      normalizeThemes(await response.json())
        .map(getThemeDisplayName)
        .filter(Boolean)
        .map(themePagePath),
    )]
  } catch (error) {
    console.warn(`[gogh] Could not list themes for prerendering: ${(error as Error).message}`)
    return []
  }
}

export default defineNuxtConfig({
  srcDir: 'app/',

  devServer: {
    host: 'localhost',
    port: devPort,
  },

  app: {
    baseURL: '/',

    head: {
      charset: 'utf-8',

      viewport: 'width=device-width, initial-scale=1',

      // Fallback for pages that don't set their own (e.g. the generated
      // 404.html); real pages override these via useSeoMeta.
      title: 'Gogh - Terminal Color Schemes',

      meta: [
        {
          name: 'description',
          content: 'Terminal color schemes for Linux, macOS and Windows: GNOME Terminal, Konsole, Alacritty, Kitty, Ghostty, WezTerm, iTerm2, Tilix, Mintty and more.',
        },
        {
          name: 'author',
          content: 'Miguel D. Quintero',
        },
      ],

      link: [
        {
          rel: 'icon',
          href: '/favicons/favicon.ico',
          sizes: 'any',
        },
      ],

      style: [
        // Hides a non-English page until its translation is applied (see
        // app/i18n/config.ts); shown anyway after a moment.
        { innerHTML: LOCALE_PENDING_STYLE },
      ],

      script: [
        // Must run before the first paint: picks the visitor's language
        // (?lang=, cookie, browser) and sets <html lang/dir>.
        { innerHTML: localeBootScript() },

        {
          src: 'https://analytics.arcano.site/js/pa-Fw7nMNFtqNmPh7jU-bDaj.js',
          async: true,
        },

        {
          innerHTML: `
            window.plausible = window.plausible || function () {
              (plausible.q = plausible.q || []).push(arguments)
            }

            plausible.init = plausible.init || function (i) {
              plausible.o = i || {}
            }

            plausible.init()
          `,
        },
      ],
    },
  },

  vite: {
    build: {
      // Never base64 fonts into the CSS: each subset (math, symbols, greek...)
      // is only fetched when a page shows its characters.
      assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined),
      modulePreload: {
        polyfill: false,
      },
    },

    optimizeDeps: {
      include: [
        'chroma-js',
      ],
    },

    server: {
      ws: {
        host: 'localhost',
        clientPort: devPort,
        protocol: 'ws',
      },
    },

    css: {
      preprocessorOptions: {
        scss: {
          // 'import': Bootstrap 5's Sass sources only work through @import (see _bootstrap.scss).
          silenceDeprecations: ['legacy-js-api', 'import'],
          quietDeps: true,
        },
      },
    },
  },

  hooks: {
    async 'nitro:config'(nitroConfig) {
      if (nitroConfig.dev) {
        return
      }

      nitroConfig.prerender ??= {}
      nitroConfig.prerender.routes = [
        ...(nitroConfig.prerender.routes ?? []),
        '/sitemap.xml',
        '/themes',
        // Its only link sits in the header's v-if submenu, so the crawler
        // never finds it; its own tabs then lead to every /previews/<kind>/.
        '/previews/',
        ...(await themePageRoutes()),
      ]
    },
  },

  // /themes is only an alias: /previews/ stays the real page. GitHub Pages
  // can't send redirects, so the prerender writes a meta-refresh page here.
  routeRules: {
    '/themes': { redirect: { to: '/previews/', statusCode: 301 } },
  },

  modules: [
    'nuxt-color-picker',
  ],

  devtools: {
    enabled: enableDevtools,
  },

  compatibilityDate: '2024-04-03',
})
