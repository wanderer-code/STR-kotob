import { parseSort, serializeSort } from "./books.js";

/**
 * Keeps the view state (search, shelf, sort, layout) in the URL so a
 * filtered view can be bookmarked or shared, and survives a reload.
 *
 *   ?q=مطهری&shelf=مجید&sort=-year&view=grid
 *
 * `sort` is one column, `-` marks descending; `sort=none` means
 * "no sorting" (sheet order).
 */

const NO_SORT = "none";

/**
 * @param {string} search  location.search
 * @param {{ owners: string[], views: readonly string[] }} allowed
 * @returns {{ q?: string, owner?: string, sort?: import("./books.js").Sort | null, view?: string }}
 */
export function readUrlState(search, { owners, views }) {
  const params = new URLSearchParams(search);
  const state = {};

  const q = params.get("q");
  if (q) state.q = q.slice(0, 100);

  const owner = params.get("shelf");
  if (owner && owners.includes(owner)) state.owner = owner;

  const sort = params.get("sort");
  if (sort === NO_SORT) state.sort = null;
  else if (sort) {
    const parsed = parseSort(sort);
    if (parsed) state.sort = parsed;
  }

  const view = params.get("view");
  if (view && views.includes(view)) state.view = view;

  return state;
}

/**
 * Builds a query string containing only values that differ from defaults.
 *
 * @param {{ q: string, owner: string, sort: import("./books.js").Sort | null, view: string }} state
 * @param {{ q: string, owner: string, sort: import("./books.js").Sort | null, view: string }} defaults
 * @returns {string} "" or "?..."
 */
export function buildUrlSearch(state, defaults) {
  const params = new URLSearchParams();

  const q = String(state.q ?? "").trim();
  if (q) params.set("q", q);

  if (state.owner && state.owner !== defaults.owner) params.set("shelf", state.owner);

  const sort = serializeSort(state.sort);
  if (sort !== serializeSort(defaults.sort)) params.set("sort", sort || NO_SORT);

  if (state.view && state.view !== defaults.view) params.set("view", state.view);

  const str = params.toString();
  return str ? `?${str}` : "";
}
