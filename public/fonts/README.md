# Font assets

Place licensed ROMZ font files here.

Expected future file:

- Proxima Nova Extra Condensed webfont, preferably `.woff2`.

After adding the file, update the `@font-face` rule in `src/index.css` so it includes:

```css
url('/fonts/YOUR-FONT-FILE.woff2') format('woff2')
```

Do not add unlicensed commercial font files to the repository.
