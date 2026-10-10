import { test } from "node:test";
import assert from "node:assert/strict";
import { mapRow } from "../src/lib/columns.js";
import { COLUMNS } from "../src/config.js";

test("maps the new English headers", () => {
  const row = {
    Title: "ختم نبوت",
    Subtitle: "",
    Author: "مرتضی مطهری",
    Publisher: "انتشارات صدرا",
    Series: "",
    Print: "چاپ ۳۳",
    "Year (Solar Hijri)": "1402",
    Pages: "116",
    ISBN: "9789645600400",
    "Cover URL": "",
  };
  assert.deepEqual(mapRow(row, COLUMNS), {
    title: "ختم نبوت",
    subtitle: "",
    author: "مرتضی مطهری",
    publisher: "انتشارات صدرا",
    series: "",
    print: "چاپ ۳۳",
    year: "1402",
    pages: "116",
    isbn: "9789645600400",
    cover: "",
  });
});

test("header matching ignores case and extra spaces", () => {
  const m = mapRow({ " title ": "a", "year  (solar hijri)": "1400", "cover url": "https://x/y.jpg" }, COLUMNS);
  assert.equal(m.title, "a");
  assert.equal(m.year, "1400");
  assert.equal(m.cover, "https://x/y.jpg");
});
