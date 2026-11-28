# Johnson Legal Team: React port

A React version of the 12 public pages of johnsonlegalteam.org that renders **exactly the same content** as
the static pages in the bucket: same markup, text, attributes, inline styles, `<head>`, stylesheets and scripts.

Published only to GitHub Pages staging at <https://mtecfix.github.io/johnson-legal-team/react/>
(by `.github/workflows/deploy-pages.yml`). `react-app/` is excluded from the S3 build (`deploy/exclude.txt`),
so nothing here reaches the bucket.

Ported pages: index, about, contact, blog, practice-areas, personal-injury, expungements, misdemeanors,
probate-estate-planning, traffic-tickets, privacy-policy, terms-of-service (`scripts/pages.config.mjs`).
Everything else (portal and admin pages, A/B/C/D variants, images, CSS, JS, `content/`) is served unchanged
next to them.

## How it works

The pages are **generated** from the source HTML at the repo root (the same files deployed to S3):

```
npm run convert
```

`scripts/convert.mjs` writes, for each page:

| File | Contents |
|---|---|
| `src/pages/<Name>Page.jsx` | The page `<body>` as JSX. Scripts and HTML comments are left out. |
| `src/components/shared/*.jsx` | Top-level body elements that are byte-identical on 2+ pages (headers, footer). |
| `src/entries/<slug>.jsx` | Browser entry: mounts the page once (`src/lib/mountPage.jsx`). |
| `<slug>.html` | Vite shell: the original document with placeholders for `<head>` and body scripts. |
| `legacy/<slug>.head.html` | The original `<head>`, byte for byte. Injected into the built page. |
| `legacy/<slug>.scripts.html` | The original body `<script>` tags, in order, with `defer`. |
| `legacy/inline/<slug>-<n>.js` | Inline scripts, byte for byte, loaded as files so they can be deferred. |

Do not edit generated files. Change the source page at the repo root and run `npm run convert`.

Design decisions:

- **Multi-page, no client router.** Every page stays at its own URL (`about.html` etc.), so all existing links,
  canonical URLs and relative asset paths work unchanged.
- **Original scripts keep running.** Bootstrap, `chat-widget.js`, `footer-script.js`, `search.js`,
  `contact-form.js`, `blog.js` and the inline scripts load after React's module script with `defer`, so they run
  after the markup exists and before `DOMContentLoaded`, as on the static page. They change the DOM directly,
  so React renders each page once (`flushSync`) and never re-renders.
- **Inline styles are set from the original text** (`src/lib/styleAttr.js`). React style objects go through
  the CSSOM, which rewrites colors to `rgb()`, can drop shorthands like `border: none`, and drops `!important`.
- **Whitespace.** Whitespace-only text between elements becomes a single space (dropped inside
  table/tr/select, where browsers never render it). No page or stylesheet uses `white-space: pre`, and the
  parity check fails if one starts to.
- **Public directory** (`.legacy-site/`, git-ignored) is built by `scripts/prepare-public.mjs` with
  `deploy/build_site.py`, the same build deployed to S3, minus the 12 ported pages.

## Checks

```
npm install
npm run check     # generated files up to date + content parity
npm run build     # vite build + build output check
npm run dev       # local dev server
```

- `scripts/check-parity.mjs` renders every page in jsdom through the browser path (createRoot, refs) and
  compares it with the source `<body>` node by node: every element, attribute value (style text included,
  byte for byte) and text node. Any React warning also fails.
- `scripts/check-dist.mjs` checks the built pages: the `<head>` is the source text plus only Vite's own
  tags, every original script is present in the original order with the same attributes, inline script code
  is byte-identical, every local reference resolves, and all static files are carried over unchanged.

Both run in CI (`react-preview.yml` on pull requests, `deploy-pages.yml` before publishing).

## Known differences

- The React bundle (about 46 kB gzipped, shared by all pages) is added to each page's `<head>`.
- Body scripts are loaded with `defer` at the end of the body. Inline scripts that ran mid-parse on the
  static page now run once the whole page is in the DOM. None of them depend on running earlier.
- On Pages staging, every page is marked `noindex, nofollow` (`deploy/pages_noindex.py`), as for the rest
  of the staging copy. Links to `/` point at the github.io root there, as on the static staging copy.
