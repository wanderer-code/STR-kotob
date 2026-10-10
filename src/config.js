/**
 * App configuration — the only file you need to edit to add a shelf.
 *
 * Each shelf is one tab of the Google Sheet. The sheet must be shared as
 * "Anyone with the link can view" so its CSV export is public.
 */

export const SHEET_ID = "12A8npCQRnLuI2DPDFYe6ld5RXkpRAQVaOdCkfM_XUyQ";

/**
 * @typedef {object} Shelf
 * @property {string} owner    name shown in the UI
 * @property {string} gid      the tab's gid (from the sheet URL: …#gid=123)
 * @property {string} [contact] optional https link (e.g. https://t.me/username).
 *   When set, the book panel shows a "request to borrow" button for this shelf.
 */

/** @type {Shelf[]} */
export const SHELVES = [
  { owner: "سعیدرضا", gid: "0" },
  { owner: "احمدرضا", gid: "1016162242" },
  { owner: "محمدمهدی", gid: "1646005731" },
  { owner: "صدرا", gid: "641864856" },
  { owner: "مجید", gid: "327516789" },
  { owner: "محمد", gid: "687745994" },
];

/**
 * Book field → sheet header (case and extra spaces are ignored).
 *
 * "Cover URL" holds a link to the cover image: a Google Drive link
 * (…/thumbnail?id=…, …/file/d/<id>/view) or any other https image URL.
 * Pictures inserted into cells can't be used — the sheet's CSV export leaves them out.
 */
export const COLUMNS = {
  title: "Title",
  subtitle: "Subtitle",
  author: "Author",
  publisher: "Publisher",
  series: "Series",
  print: "Print",
  year: "Year (Solar Hijri)",
  pages: "Pages",
  isbn: "ISBN",
  cover: "Cover URL",
};

/** Optional https link shown in the footer for people who want to add books. */
export const CONTACT_URL = "";

export const PAGE_SIZE = 24;
export const DEFAULT_VIEW = "list"; // "list" | "grid"
/**
 * Initial sort: one column (title, author, year, publisher, owner) and a
 * direction, or null to keep the sheet's own order.
 * @type {import("./lib/books.js").Sort | null}
 */
export const DEFAULT_SORT = { key: "title", dir: "asc" };

export const FETCH_TIMEOUT_MS = 12_000;
/** Cached data is shown instantly; it's refreshed in the background if older than this. */
export const CACHE_FRESH_MS = 10 * 60 * 1000;
/** Cached data older than this is never shown. */
export const CACHE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
export const CACHE_KEY = "str-kotob:library:v4";
export const VIEW_PREF_KEY = "str-kotob:view";
