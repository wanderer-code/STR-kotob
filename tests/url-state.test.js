import { test } from "node:test";
import assert from "node:assert/strict";
import { buildUrlSearch, readUrlState } from "../src/lib/url-state.js";

const allowed = { owners: ["مجید", "صدرا"], views: ["list", "grid"] };
const defaults = { q: "", owner: "", sort: { key: "title", dir: "asc" }, view: "list" };

test("round-trips non-default values", () => {
  const state = { q: "مطهری", owner: "مجید", sort: { key: "year", dir: "desc" }, view: "grid" };
  const search = buildUrlSearch(state, defaults);
  assert.equal(new URLSearchParams(search).get("sort"), "-year");
  assert.deepEqual(readUrlState(search, allowed), state);
});

test("omits defaults and blank search", () => {
  assert.equal(buildUrlSearch({ ...defaults, q: "   " }, defaults), "");
});

test("no sort is kept as sort=none", () => {
  const search = buildUrlSearch({ ...defaults, sort: null }, defaults);
  assert.equal(search, "?sort=none");
  assert.deepEqual(readUrlState(search, allowed), { sort: null });
});

test("ignores unknown or invalid values", () => {
  const state = readUrlState("?shelf=hacker&sort=drop&view=3d&q=ok", allowed);
  assert.deepEqual(state, { q: "ok" });
});

test("caps query length", () => {
  assert.equal(readUrlState(`?q=${"a".repeat(500)}`, allowed).q.length, 100);
});
