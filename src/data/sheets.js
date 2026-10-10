import {
  CACHE_KEY,
  CACHE_MAX_AGE_MS,
  COLUMNS,
  FETCH_TIMEOUT_MS,
  SHEET_ID,
  SHELVES,
} from "../config.js";
import { mapRow } from "../lib/columns.js";
import { parseCSV, rowsToObjects } from "../lib/csv.js";
import { readJSON, writeJSON } from "../lib/storage.js";

/**
 * @typedef {import("../lib/books.js").RawRow} RawRow
 * @typedef {{ rows: RawRow[], failedOwners: string[], fetchedAt: number }} Snapshot
 */

function shelfUrl(gid) {
  const params = new URLSearchParams({ format: "csv", gid });
  return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(SHEET_ID)}/export?${params}`;
}

async function fetchWithTimeout(url, { signal, timeout = FETCH_TIMEOUT_MS } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new DOMException("Timeout", "TimeoutError")), timeout);
  const onAbort = () => controller.abort(signal.reason);
  signal?.addEventListener("abort", onAbort, { once: true });

  try {
    const res = await fetch(url, { signal: controller.signal, credentials: "omit" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}

/** @returns {Promise<RawRow[]>} */
async function fetchShelf(shelf, signal) {
  const text = await fetchWithTimeout(shelfUrl(shelf.gid), { signal });

  // A private sheet answers with an HTML sign-in page instead of CSV.
  if (/^\s*</.test(text)) throw new Error("Sheet is not public");

  return rowsToObjects(parseCSV(text)).map((row) => ({ ...mapRow(row, COLUMNS), owner: shelf.owner }));
}

/**
 * Fetches every shelf in parallel. One failing shelf doesn't fail the rest;
 * it is reported in `failedOwners`. Throws only if every shelf failed.
 *
 * @param {AbortSignal} [signal]
 * @returns {Promise<Snapshot>}
 */
export async function fetchLibrary(signal) {
  const results = await Promise.allSettled(SHELVES.map((s) => fetchShelf(s, signal)));

  const rows = [];
  const failedOwners = [];
  results.forEach((result, i) => {
    if (result.status === "fulfilled") rows.push(...result.value);
    else {
      failedOwners.push(SHELVES[i].owner);
      console.warn(`[STR Kotob] Could not load shelf "${SHELVES[i].owner}":`, result.reason);
    }
  });

  if (failedOwners.length === SHELVES.length) {
    throw new Error("No shelf could be loaded");
  }

  /** @type {Snapshot} */
  const snapshot = { rows, failedOwners, fetchedAt: Date.now() };
  // Only cache complete snapshots so a partial failure can't hide books later.
  if (failedOwners.length === 0) writeJSON(CACHE_KEY, snapshot);
  return snapshot;
}

/** @returns {Snapshot | null} */
export function readCachedLibrary() {
  const cached = readJSON(CACHE_KEY);
  if (
    !cached ||
    !Array.isArray(cached.rows) ||
    typeof cached.fetchedAt !== "number" ||
    Date.now() - cached.fetchedAt > CACHE_MAX_AGE_MS
  ) {
    return null;
  }
  return { rows: cached.rows, failedOwners: [], fetchedAt: cached.fetchedAt };
}
