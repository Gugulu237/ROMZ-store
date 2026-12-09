# ROMZ typeface system

| Role | Typeface | Tailwind utility |
| --- | --- | --- |
| Primary headlines | Proxima Nova Extra Condensed Extrabold, then Barlow Condensed ExtraBold | `font-headline` |
| Expressive accents | Pacifico Regular | `font-alternate` |
| Body copy, navigation, buttons and captions | DM Sans | `font-body` or `font-sans` |

The headline stack checks for the installed Proxima font by full name and PostScript name. The bundled Barlow Condensed face supplies the condensed headline style on devices without Proxima. A separately licensed Proxima webfont can be added to its existing declaration in `src/index.css`.

The storefront serves DM Sans, Pacifico and Barlow Condensed from `public/fonts/`. DM Sans retains its optical-size and weight axes. Pacifico is intended for occasional short accents. The application preloads DM Sans and loads the other faces when a page uses them.

DM Sans and Pacifico come from the ROMZ brand kit. Barlow Condensed ExtraBold comes from the [Google Fonts repository](https://github.com/google/fonts/tree/main/ofl/barlowcondensed). The license notice for each family is included beside its WOFF2 file.
