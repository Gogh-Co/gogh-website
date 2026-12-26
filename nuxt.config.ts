// https://nuxt.com/docs/api/configuration/nuxt-config
import { themePagePath } from './app/utils/themeSlug'
import { PREVIEW_ROUTES } from './app/utils/previewKinds'
import { getThemeDisplayName, normalizeThemes, THEME_CATALOGUE_PATH } from './app/utils/themeData'
import { localeBootScript } from './app/i18n/config'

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
  let names: string[]
  try {
    const response = await fetch(THEMES_RAW_URL, { signal: AbortSignal.timeout(20000) })
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }

    names = normalizeThemes(await response.json()).map(getThemeDisplayName).filter(Boolean)
  } catch (error) {
    console.warn(`[gogh] Could not list themes for prerendering: ${(error as Error).message}`)
    return []
  }

  // Two themes on one path would leave one of them unreachable: stop the
  // release instead (add the newcomer to SLUG_OVERRIDES in themeSlug.ts).
  const owners = new Map<string, string>()
  for (const name of names) {
    const path = themePagePath(name)
    const owner = owners.get(path)
    if (owner && owner !== name) {
      throw new Error(`[gogh] Themes "${owner}" and "${name}" both map to ${path}`)
    }
    owners.set(path, name)
  }
  return [...owners.keys()]
}

export default defineNuxtConfig({
  srcDir: 'app/',

  // Prefetch on intent to keep unrelated routes out of the initial requests.
  experimental: {
    defaults: {
      nuxtLink: { prefetchOn: 'interaction' },
    },
  },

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
        '/wcsg',
        THEME_CATALOGUE_PATH,
        // The header's only link to them sits in a v-if submenu, so the
        // crawler would never find them.
        ...PREVIEW_ROUTES,
        // Reached with ?theme=<slug>; kept out of PREVIEW_ROUTES (the sitemap).
        '/previews/variants/',
        ...(await themePageRoutes()),
      ]
    },
  },

  // /themes is only an alias: /previews/ stays the real page, and /wcsg is the
  // old, misspelled address of /wcag/. GitHub Pages can't send redirects, so
  // the prerender writes a meta-refresh page here.
  routeRules: {
    '/themes': { redirect: { to: '/previews/', statusCode: 301 } },
    '/wcsg': { redirect: { to: '/wcag/', statusCode: 301 } },
  },

  modules: [
    'nuxt-color-picker',
  ],

  devtools: {
    enabled: enableDevtools,
  },

  compatibilityDate: '2024-04-03',
})
