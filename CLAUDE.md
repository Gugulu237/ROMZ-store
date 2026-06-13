# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

ROMZ is a marketing + ordering web app for an artisan ice cream / gelato / dessert / fast-food brand with two physical branches in Bamenda, Cameroon (S-Bend Mile 3 and Sonac Street). It's a single-page React app: marketing pages, a cart, a delivery/takeaway flow that hands off to WhatsApp for order placement, Google Maps integration for branch locations and delivery ETA, and a passcode-gated admin dashboard. Note: `package.json` still calls it `"highlife-os"` and `index.html`/`Helmet` defaults reference "Romz OS" — this is the same app, not a separate project.

## Commands

```
npm run dev       # Vite dev server — locked to port 2017 (strictPort: true, opens browser, host: true)
npm run build     # tsc -b && vite build
npm run lint      # eslint .
npm run preview   # preview a production build
```

There is no test runner configured in this repo.

The dev server **must** run on port 2017 — `vite.config.ts` sets `strictPort: true`, so it fails rather than falling back to another port if 2017 is taken.

## Environment

Google Maps requires `VITE_GOOGLE_MAPS_API_KEY` in `c:\Romz\.env` (gitignored — never commit it):
```
VITE_GOOGLE_MAPS_API_KEY=<key>
```
APIs enabled on that key: Maps JavaScript API, Places API, Geocoding API, Street View Static API, Distance Matrix API, Directions API.

## Architecture

### Everything lives in `App.tsx`

Almost the entire app — routes, every page component (`Home`, `IceCreamsPage`, `GelatosPage`, `DessertsPage`, `Experience`, `Contact`, `AdminShell` and its sub-panels), modals (`BranchPickerModal`, `DeliveryAddressModal`, `ComboSheet`-style sheets), and the three Google Maps surfaces (`BranchMap`, branch picker map, `ContactBlock`) — is defined as functions inside `c:\Romz\src\App.tsx` (~2000 lines). When asked to change a page or modal, search for its function name in that file rather than looking for a separate file. `SiteChrome.tsx` is the one major piece broken out (header/nav/footer/cart-bar layout wrapper).

`src/components/ComboSheet.tsx`, `src/components/DreamyChat.tsx` (`RomzyChat`), and `src/pages/MenuPage.tsx` exist but are **not wired into `App.tsx`** — they're orphaned/in-progress and not part of the live routing tree. Don't assume changes there affect the running app.

### Routing

`App.tsx` defines routes directly with React Router v7 (`BrowserRouter`/`Routes`/`Route`): `/`, `/ice-creams`, `/gelatos`, `/quickbites`, `/experience`, `/contact`, `/admin/*`, with a catch-all redirect to `/`. Every public page is wrapped in the local `PageShell` → `SiteChrome` (header, nav, sticky bottom cart bar, footer).

### State (Zustand)

- **`store/cart.ts`** (`useCart`) — cart lines, `orderMode` (`'delivery' | 'venue'`), `prefilledAddress` (set by the delivery-address modal's geocoding), `selectedBranchPhone` (set when a branch pin is tapped — pre-selects the WhatsApp recipient). In-memory only, no persistence; `addCustom` builds a deterministic combo ID from server/flavors/toppings so identical custom builds stack. `formatXaf`/`cartTotalXaf` are the money helpers (XAF, `fr-FR` locale).
- **`store/admin.ts`** (`useAdmin`) — persisted via `zustand/middleware` `persist` to localStorage key `romz-admin`. Holds `menu`, `events`, `vipInbox`, gated by a hardcoded passcode (`'2023'`) in `login`. Seed data in `seed()` is the source of truth for default menu/events.

### Ordering flow

Orders are **not** placed in-app — `lib/whatsapp.ts`'s `buildWhatsAppLink({ phoneE164, message })` builds a `wa.me` deep link, and checkout hands the cart contents off to WhatsApp. `selectedBranchPhone` (from the map) and `prefilledAddress` (from geocoding) feed into that message.

### Google Maps integration (`lib/gmaps.ts` + three surfaces in `App.tsx`)

- `loadGoogleMaps()` is a singleton script-loader that injects the Maps JS API (`libraries=places`) once and returns a cached promise; `GMAPS_KEY` reads `VITE_GOOGLE_MAPS_API_KEY`.
- **Critical constraint:** anything that subclasses `google.maps.*` (e.g. the custom `RomzPinOverlay extends google.maps.OverlayView` used for the branded red ROMZ pin markers) must be defined **inside** the `loadGoogleMaps().then()` callback, not at module scope — `google` doesn't exist until the script has loaded, so a module-level class definition throws `ReferenceError: google is not defined`.
- `ROMZ_BRANCHES` (top of `App.tsx`) is the single source of truth for branch name, area label, WhatsApp phone, and `lat`/`lng` — both currently pinned to verified real-world coordinates (S-Bend Mile 3: `5.9732822, 10.1757678`; Sonac Street: `5.9613, 10.1528`). All three map surfaces (`BranchMap` on the home takeaway picker, `BranchPickerModal`, `ContactBlock` on `/contact`) and `getDeliveryEta` (Distance Matrix) read from this array.
- `BranchMap` auto-fits both pins on open via `LatLngBounds`/`fitBounds` rather than a hardcoded center/zoom.
- `DeliveryAddressModal` does reverse-geocoding on "Use my location" (with `enableHighAccuracy: false, timeout: 12000, maximumAge: 60000` to work around flaky geolocation) and shows a Distance-Matrix-based ETA chip.
- Street View Static imagery was removed from the branch picker — Google has no street-level imagery for these Bamenda locations, so the image block was deleted rather than left to show a blank "no imagery" placeholder.
- MapLibre GL has been fully removed from this project (package, CSS, imports) — don't reintroduce it; Google Maps JS API is the only map stack now.

### Styling

Tailwind CSS 3 with brand tokens in `tailwind.config.js` (`romz-red` `#BE112C`, `romz-red-dark`, etc.) and component classes (`.card`, `.chip`, `.btn`, `.btn-blue`, `.btn-ghost`, `.btn-outline-blue`) defined in `@layer components` in `src/index.css`. Fonts: DM Sans (sans/body), "Proxima Nova Extra Condensed"/Oswald/Montserrat (headline), Pacifico (alternate/script), IBM Plex Mono (mono/labels).

### Deployment

This is a static SPA deployed to Hostinger via Apache (`.htaccess` handles SPA routing/`mod_rewrite`). `copy-deploy.js`/`create-deployment-zip.py` package a production build for upload — see `DEPLOYMENT_README.md` for the manual steps. `dist/` and the deployment zip are build artifacts, not source.
