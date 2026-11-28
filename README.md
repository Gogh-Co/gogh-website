# Gogh Website (Nuxt)

<div align="center">
<img src="https://raw.githubusercontent.com/Gogh-Co/Gogh/master/.images/gogh/Gogh-logo-dark.png" alt="Gogh" width="100%">
</div>

<div align="center">
:small_blue_diamond: <a href="https://gogh.website"> Visit the Website </a> :small_blue_diamond:
</div>


Nuxt-based website for browsing and previewing Gogh terminal color schemes.

## Overview

- Framework: Nuxt 4 + Vue 3
- Styles: SCSS + Bootstrap
- Hosting: static files on GitHub Pages at `https://gogh.website/` (base URL `/`)
- Theme source: `data/themes-min.json` in `Gogh-Co/Gogh`

## Requirements

- Node.js 20+ (CI uses 22)
- npm (the lockfile is `package-lock.json`)

## Run in development

```bash
npm install
npm run dev
```

Default local URL: http://localhost:3000/ (set `NUXT_PORT` or `PORT` to change it).

## Build and preview

```bash
npm run build      # production build
npm run preview    # serve the production build locally
npm run generate   # static output in .output/public (what CI deploys)
```

## Project structure

This repository uses Nuxt's `app/` source directory layout.

- `app/pages/index.vue`: main catalog and terminal previews
- `app/pages/[slug].vue`: one page per theme
- `app/components/Terminal/`: terminal preview component
- `app/components/Header/`: top header/logo component
- `app/assets/sass/`: shared styles, mixins, and base partials
- `app/utils/themeData.ts`: loads the theme list (browser and build)
- `server/api/themes.get.ts`, `server/routes/sitemap.xml.ts`: build-time only routes

## Data source

Themes come from https://raw.githubusercontent.com/Gogh-Co/Gogh/master/data/themes-min.json.

- In the browser, `app/utils/themeData.ts` reads that raw file (it allows any
  origin and has no per-IP quota), falling back to the GitHub contents API.
- At build time, `/api/themes` (Nitro) fetches the list for prerendering and the
  sitemap. The site is static, so `/api/*` does not exist in production:
  Cloudflare routes it to the Worker.

## Languages

The site is translated into English (the source and fallback), Spanish, Simplified Chinese, Arabic (right to left), Portuguese, Indonesian, French, Japanese, Russian and German. URLs never change with the language; it is picked, most specific first, from:

1. `?lang=xx` on any URL (e.g. `/dracula/?lang=es`): opens that page in a language without changing the saved choice.
2. The `gogh_lang` cookie, written when the visitor picks a language in the header or footer switcher.
3. The browser's languages (`navigator.languages`).
4. English.

Pages are prerendered in English; an inline script in `<head>` applies `<html lang/dir>` and hides the page until the translation loads right after hydration, so nothing flashes.

- `app/i18n/config.ts`: the language list and the selection rules.
- `app/i18n/messages/*.ts`: one file per language (`en.ts` is the source). Placeholders are `{name}`; `{ one, other, … }` objects are plurals chosen by `{count}`.
- `useI18n()` gives `t()`, `locale` and `setLocale()`; `<I18nT>` renders a message with markup (links, `<strong>`) inside.

To add a language, add it to `LOCALES`, create its message file with the same keys as `en.ts` and register it in `composables/useI18n.ts`; `test/i18n/messages.test.ts` checks every file has all the keys and placeholders. Terminal output and the desktop mockups in the theme previews stay in English on purpose.

## Authentication & favorite synchronization

Visitors can favorite themes without an account (star icon on each theme
card); this is purely local (`localStorage`, key `gogh-favorites`, holding
Gogh's stable theme identifier - `theme.name` - not a display label).
Signing in with GitHub (top-right of the header) additionally synchronizes
favorites through a public GitHub Gist the user owns, via a private
Cloudflare Worker backend (`Gogh-Co/gogh-website-worker`, a separate
repository - this repo contains **no** backend/OAuth implementation, only
the browser-side integration). All backend calls go to
`https://gogh.website/auth/*` and `/api/*`, same-origin, intercepted by
Cloudflare in front of GitHub Pages - see that repository's
`docs/DEPLOYMENT.md` for the routing details and `docs/API.md` for the full
contract these composables talk to.

Key pieces, all under `app/composables/`:

- **`useAuth.ts`** - GitHub sign-in. Opens `/auth/login` in a popup;
  strictly validates every `postMessage` (exact origin + an explicit
  `{ source: 'gogh-auth', type }` shape) before trusting it - no token or
  session content ever travels through `postMessage`, only a bare
  success/error signal; the parent then calls `GET /auth/me` to learn who
  signed in. Falls back to a top-level `/auth/login?mode=redirect`
  navigation if the popup is blocked. `logout()` clears the local session
  only - it does not touch the user's Gist or GitHub favorites, which
  resume on the next sign-in.
- **`useFavorites.ts`** - anonymous persistence, the optimistic
  toggle-then-debounced-sync flow (~700ms, `syncState`:
  `idle | syncing | synced | error`), the first-login merge (local ∪
  remote, additions only - see the Worker's `docs/API.md`), and the
  Gist-id `localStorage` cache (`gogh-gist-id-<numeric GitHub id>` -
  namespaced per account so a shared browser can't mix up two users'
  associations; always re-validated server-side, never trusted on its own).
- **`useAdmin.ts`** - thin client for the `/api/admin/*` endpoints, used
  only by `app/pages/admin/index.vue`. Carries no privileged logic itself -
  every authorization decision is made server-side, independently, per
  request (see the Worker's `docs/SECURITY.md`); this page has no client-side
  gate that would matter if bypassed.

`app/components/Auth/AuthControl.vue` (header sign-in/avatar control) and
`app/components/Terminal/FavoriteButton.vue` (the per-card star toggle) are
the two new UI pieces; everything else (theme cards, filters, layout) is
unchanged.

### Admin panel

`/admin/` (`app/pages/admin/index.vue`) reuses the normal GitHub session -
there is no separate admin login. It always calls `GET /api/admin/status`
and renders based on the **actual HTTP outcome** (401/403/200), never on a
client-side `isAdmin` flag alone (that flag only ever affects whether the
"Admin panel" link is shown in the header). Shows: admin identity, Worker
health, config-readiness booleans (never secret values), session
issued/expiry, the admin's own Gist (id, link, current `gogh.yaml`, last
sync time), a "Force synchronization" action, a "Recover / recreate Gist"
action, and a small locally-kept (this-browser-only) recent-sync-error log.

## Testing

```bash
npm test         # vitest run, in the Nuxt test environment (@nuxt/test-utils)
npm run test:watch
```

All `/auth/*` and `/api/*` calls in tests go through
`registerEndpoint()` (from `@nuxt/test-utils/runtime`) against a local test
Nitro server - no real network calls, no dependency on the actual Worker
being deployed. Covers: anonymous favorite persistence, optimistic
toggling + debounce, first-login merge semantics, `postMessage` origin/shape
validation (including malformed-payload and wrong-origin rejection),
popup-blocked fallback, and the admin page's three authorization-driven
render states (signed-out, forbidden, authorized).

