import { cleanText, hashString, normalizeForSearch, toLatinDigits } from "./text.js";

/** Muted cover colors; all pass WCAG AA (4.5:1) against white text. */
export const COVER_COLORS = [
  "#1E5B4A",
  "#7A3B2E",
  "#2F4A7A",
  "#5E4A1C",
  "#4A2F5E",
  "#245E6B",
  "#6B2E45",
  "#39472A",
  "#3A3F4A",
  "#8A4630",
];

/** Fields a list can be sorted by (one table column each). */
export const SORT_FIELDS = /** @type {const} */ (["title", "author", "year", "publisher", "owner"]);

/** @typedef {{ key: (typeof SORT_FIELDS)[number], dir: "asc" | "desc" }} Sort  one column at a time; null = sheet order */

const collator = new Intl.Collator("fa", { numeric: true, sensitivity: "base" });

/**
 * @typedef {object} Book
 * @property {string} id         stable id derived from title + subtitle + author + owner
 * @property {string} title
 * @property {string} subtitle   "" when missing (same for every text field below)
 * @property {string} author
 * @property {string} publisher
 * @property {string} series
 * @property {string} print      edition as written in the sheet, e.g. «چاپ ۳۳»
 * @property {string} year       Solar Hijri year, ASCII digits
 * @property {string} pages      ASCII digits
 * @property {string} isbn       digits (and a final X), no dashes
 * @property {string} owner
 * @property {number} copies     identical rows on one shelf are merged
 * @property {string} coverUrl   https image URL, "" when there is none
 * @property {string} coverColor fallback cover color
 * @property {string} searchText normalized haystack for search
 */

/** @typedef {Partial<Record<"title"|"subtitle"|"author"|"publisher"|"series"|"print"|"year"|"pages"|"isbn"|"cover", string>> & { owner: string }} RawRow */

const digitsOnly = (value) => toLatinDigits(cleanText(value)).replace(/[^0-9]/g, "");

/** ISBN-10/13: keep digits and a trailing X (978-964-… → 978964…). */
export function cleanIsbn(value) {
  const raw = toLatinDigits(cleanText(value)).toUpperCase().replace(/[^0-9X]/g, "");
  return /^(\d{9}[\dX]|\d{13})$/.test(raw) ? raw : raw.replace(/X/g, "");
}

/**
 * Accepts an https image link for a cover. Google Drive share links
 * (…/file/d/<id>/view, …/open?id=<id>) are turned into a direct thumbnail URL;
 * the file must be shared as "Anyone with the link".
 * Anything else (plain text, http://, javascript:, …) is rejected.
 */
export function cleanCoverUrl(value) {
  const text = cleanText(value);
  if (!text) return "";
  let url;
  try {
    url = new URL(text);
  } catch {
    return "";
  }
  if (url.protocol !== "https:") return "";

  if (url.hostname === "drive.google.com") {
    const id = url.pathname.match(/\/file\/d\/([\w-]+)/)?.[1] ?? url.searchParams.get("id");
    return id ? `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w600` : "";
  }
  return url.href;
}

/**
 * Converts raw sheet rows into Book records, merging duplicate rows
 * (same title, subtitle, author and owner) into one record with a copy count.
 *
 * @param {RawRow[]} rows
 * @returns {Book[]}
 */
export function buildBooks(rows) {
  const byKey = new Map();

  for (const row of rows) {
    const title = cleanText(row.title);
    if (!title) continue;

    const book = {
      title,
      subtitle: cleanText(row.subtitle),
      author: cleanText(row.author),
      publisher: cleanText(row.publisher),
      series: cleanText(row.series),
      print: cleanText(row.print),
      year: digitsOnly(row.year),
      pages: digitsOnly(row.pages),
      isbn: cleanIsbn(row.isbn),
      owner: cleanText(row.owner),
      coverUrl: cleanCoverUrl(row.cover),
    };

    const key = normalizeForSearch(`${book.title}|${book.subtitle}|${book.author}|${book.owner}`);
    const existing = byKey.get(key);
    if (existing) {
      existing.copies += 1;
      existing.coverUrl ||= book.coverUrl;
      continue;
    }

    byKey.set(key, {
      id: hashString(key).toString(36),
      ...book,
      copies: 1,
      coverColor: COVER_COLORS[hashString(title) % COVER_COLORS.length],
      searchText: normalizeForSearch(
        [book.title, book.subtitle, book.author, book.publisher, book.series, book.year, book.isbn, book.owner].join(
          " ",
        ),
      ),
    });
  }

  return [...byKey.values()];
}

/**
 * Every word of the query must appear somewhere in the book's fields,
 * in any order ("مطهری قرآن" finds «آشنایی با قرآن» by مرتضی مطهری).
 */
export function matchesQuery(book, query) {
  const terms = normalizeForSearch(query).split(" ").filter(Boolean);
  return terms.every((term) => book.searchText.includes(term));
}

/**
 * @param {Book[]} books
 * @param {{ owner?: string, query?: string }} filters  owner "" = all shelves
 */
export function filterBooks(books, { owner = "", query = "" } = {}) {
  return books.filter((b) => (!owner || b.owner === owner) && matchesQuery(b, query));
}

/** Ascending comparison of two present (non-empty) values of one field. */
function compareField(key, a, b) {
  return key === "year" ? Number(a) - Number(b) : collator.compare(a, b);
}

/**
 * Returns a sorted copy by one column. Missing values always sort last,
 * whatever the direction, so blanks never crowd the top; ties fall back to
 * the title (A→Z). With no sort the original (sheet) order is kept.
 *
 * @param {Book[]} books
 * @param {Sort | null} sort
 */
export function sortBooks(books, sort = null) {
  if (!sort || !SORT_FIELDS.includes(sort.key)) return [...books];
  const { key, dir } = sort;

  return [...books].sort((a, b) => {
    const va = a[key];
    const vb = b[key];
    if (!va || !vb) {
      if (va !== vb) return va ? -1 : 1;
    } else {
      const diff = compareField(key, va, vb);
      if (diff) return dir === "desc" ? -diff : diff;
    }
    return key === "title" ? 0 : collator.compare(a.title, b.title);
  });
}

/**
 * Clicking a column header: a new column starts ascending; the same column
 * cycles ascending → descending → off.
 *
 * @param {Sort | null} sort
 * @param {string} key
 * @returns {Sort | null}
 */
export function cycleSort(sort, key) {
  if (sort?.key !== key) return { key, dir: "asc" };
  return sort.dir === "asc" ? { key, dir: "desc" } : null;
}

/** "year" = ascending, "-year" = descending, "" = no sort. */
export function serializeSort(sort) {
  if (!sort) return "";
  return sort.dir === "desc" ? `-${sort.key}` : sort.key;
}

/** @returns {Sort | null} */
export function parseSort(value) {
  const str = String(value ?? "");
  const desc = str.startsWith("-");
  const key = desc ? str.slice(1) : str;
  return SORT_FIELDS.includes(key) ? { key, dir: desc ? "desc" : "asc" } : null;
}

/** Number of physical copies on each shelf (including empty shelves). */
export function countByOwner(books, owners) {
  const counts = Object.fromEntries(owners.map((o) => [o, 0]));
  for (const b of books) counts[b.owner] = (counts[b.owner] ?? 0) + b.copies;
  return counts;
}

export function totalCopies(books) {
  return books.reduce((n, b) => n + b.copies, 0);
}

export function countAuthors(books) {
  return new Set(books.map((b) => b.author).filter(Boolean)).size;
}
