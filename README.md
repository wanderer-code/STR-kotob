# هم‌کتاب · STR Kotob

A shared catalogue of friends' bookshelves. Each friend keeps their books in one tab of a
Google Sheet; the site reads every tab, merges them, and lets anyone search, filter by shelf,
sort, and see who owns a book.

Live: https://wanderer-code.github.io/STR-kotob/

## Stack

- **Vite** for dev server and production build
- **Tailwind CSS v4** (compiled, no CDN) with the design tokens in `src/styles.css`
- **Alpine.js** for the UI state; logic lives in plain, tested ES modules
- Self-hosted fonts (Vazirmatn, Noto Naskh Arabic) via Fontsource, no third-party font CDN
- Tests with Node's built-in test runner (no extra dependency)

## Getting started

Requires Node 20.19+.

```bash
npm install
npm run dev       # http://localhost:5173/STR-kotob/
```

| Script            | What it does                                |
| ----------------- | ------------------------------------------- |
| `npm run dev`     | Dev server with hot reload                  |
| `npm run build`   | Production build into `dist/`               |
| `npm run preview` | Serve the production build locally          |
| `npm test`        | Unit tests (`tests/*.test.js`)              |
| `npm run lint`    | ESLint                                      |
| `npm run format`  | Prettier (also sorts Tailwind classes)      |
| `npm run check`   | Lint + test + build (what CI runs)          |

## Adding or changing a shelf

Everything lives in [`src/config.js`](src/config.js):

```js
export const SHELVES = [
  { owner: "مجید", gid: "327516789" },
  // `gid` is the number after #gid= in the sheet tab's URL.
  // Optional: a contact link turns on the "request to borrow" button for that shelf.
  { owner: "صدرا", gid: "641864856", contact: "https://t.me/username" },
];
```

The sheet must be shared as **Anyone with the link → Viewer**. Each tab's first row holds the headers:

`Title, Subtitle, Author, Publisher, Series, Print, Year (Solar Hijri), Pages, ISBN, Cover URL`

Only `Title` is required; empty cells are fine. Header names are configurable in `COLUMNS`.

**Covers:** `Cover URL` holds a link to the cover image. The covers live in the shared Drive folder
`library_covers`; each cell uses `https://drive.google.com/thumbnail?id=<file id>&sz=w600` (the
folder must stay shared as "Anyone with the link → Viewer"). Any other https image link works too.
Pictures *inserted into* cells don't work: the sheet's CSV export leaves them out. Books without a
link get a generated colored cover.

To add a cover: upload the image to the Drive folder, copy its file id from the share link
(`https://drive.google.com/file/d/<file id>/view`) and put the thumbnail link above in the book's
`Cover URL` cell. Pasting the plain share link also works; the site converts it.

## How it works

```
src/
  main.js          entry: fonts, styles, registers the Alpine component
  app.js           Alpine component: state, derived lists, actions
  config.js        sheet id, shelves, page size, cache timings
  styles.css       Tailwind theme tokens + a few component styles
  data/sheets.js   fetches each tab's CSV (parallel, with timeout) + localStorage cache
  lib/csv.js       RFC 4180 CSV parser (quotes, commas and newlines in cells)
  lib/text.js      Persian digits, search normalization (ی/ي، ک/ك، ZWNJ، اعراب)
  lib/columns.js   sheet headers → book fields
  lib/books.js     clean fields, merge duplicates, filter, sort, counts
  lib/url-state.js search/shelf/sort/view <-> URL query string
tests/             unit tests for everything in lib/
```

- **Fast loads:** the last good copy is cached in `localStorage` and shown immediately; fresh data
  is fetched in the background when the cache is older than 10 minutes.
- **Resilient:** one failing tab doesn't break the page. Its last cached books are still shown,
  with a notice.
- **Shareable views:** search, shelf, sort and layout are kept in the URL
  (`?q=مطهری&shelf=مجید&sort=-year`; click a column header to cycle ascending → descending → off).
- **Accessible:** real buttons and labels, `aria-pressed` toggles, a native `<dialog>` for book
  details (focus trap, Esc to close, focus returns), live result count, visible focus rings,
  reduced-motion support.

## Deployment

`.github/workflows/deploy.yml` lints, tests, builds and deploys to GitHub Pages on every push to
`master` (pull requests are only checked).

One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

Commit `package-lock.json` after your first `npm install` so CI installs the exact same versions.
