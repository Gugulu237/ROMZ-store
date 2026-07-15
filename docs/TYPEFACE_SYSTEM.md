# ROMZ typeface system

ROMZ uses a three-part type system:

- **Primary headlines:** Proxima Nova Extra Condensed.
- **Alternate expressive headlines:** Pacifico.
- **Body text, captions, buttons, and longer content:** DM Sans.

## Implementation notes

The app maps these brand roles through Tailwind font tokens:

- `font-headline` → Proxima Nova Extra Condensed, with condensed fallbacks.
- `font-alternate` → Pacifico.
- `font-sans` / `font-body` → DM Sans.

Pacifico and DM Sans are loaded from Google Fonts in `index.html`.

Proxima Nova Extra Condensed is a licensed commercial font. It is not bundled in this repository. If you have the licensed webfont, add it to `public/fonts/` and update `src/index.css` with a `url('/fonts/your-proxima-file.woff2')` source in the `@font-face` rule. Until then, browsers use the local installed Proxima font if available, then fall back to a condensed substitute.
