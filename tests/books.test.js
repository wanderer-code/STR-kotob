import { test } from "node:test";
import assert from "node:assert/strict";
import {
  COVER_COLORS,
  buildBooks,
  cleanCoverUrl,
  cleanIsbn,
  countAuthors,
  countByOwner,
  cycleSort,
  filterBooks,
  parseSort,
  serializeSort,
  matchesQuery,
  sortBooks,
  totalCopies,
} from "../src/lib/books.js";

const rows = [
  { title: "آشنایی با قرآن ۱۰", author: "مرتضی مطهری", year: "1393", publisher: "صدرا", owner: "مجید" },
  { title: "آشنایی با قرآن ۹", author: "مرتضی مطهری", year: "1387", publisher: "صدرا", owner: "مجید" },
  { title: "گام به گام با انقلاب جلد 1", author: "اکبر خلیلی", year: "1389", publisher: "سروش", owner: "مجید" },
  { title: "گام به گام با انقلاب جلد 1", author: "اکبر خلیلی", year: "1389", publisher: "سروش", owner: "مجید" },
  { title: "سمفونی مردگان", author: "عباس معروفی", year: "", publisher: "", owner: "سعیدرضا" },
  { title: "طب اسلامی", author: "", year: "", publisher: "", owner: "مجید" },
  { title: "   ", author: "x", owner: "مجید" },
];

const books = buildBooks(rows);

test("buildBooks merges duplicates, drops untitled rows and keeps stable ids", () => {
  assert.equal(books.length, 5);
  const dup = books.find((b) => b.title.startsWith("گام"));
  assert.equal(dup.copies, 2);
  assert.deepEqual(
    buildBooks(rows).map((b) => b.id),
    books.map((b) => b.id),
  );
  assert.ok(books.every((b) => COVER_COLORS.includes(b.coverColor)));
});

test("buildBooks normalizes years to ASCII digits", () => {
  const [b] = buildBooks([{ title: "t", year: "۱۳۹۰", owner: "o" }]);
  assert.equal(b.year, "1390");
});

test("buildBooks keeps the new sheet fields, cleaned", () => {
  const [b] = buildBooks([
    {
      title: " ختم نبوت ",
      subtitle: "",
      author: "مرتضی مطهری",
      publisher: "انتشارات صدرا",
      series: "",
      print: "چاپ ۳۳",
      year: "۱۴۰۲",
      pages: "116",
      isbn: "978-964-5600-40-0",
      cover: "https://example.com/c.jpg",
      owner: "مجید",
    },
  ]);
  assert.equal(b.title, "ختم نبوت");
  assert.equal(b.print, "چاپ ۳۳");
  assert.equal(b.year, "1402");
  assert.equal(b.pages, "116");
  assert.equal(b.isbn, "9789645600400");
  assert.equal(b.coverUrl, "https://example.com/c.jpg");
});

test("same title with a different subtitle is a different book", () => {
  const two = buildBooks([
    { title: "حکمت‌ها و اندرزها", subtitle: "جلد اول", owner: "مجید" },
    { title: "حکمت‌ها و اندرزها", subtitle: "جلد دوم", owner: "مجید" },
  ]);
  assert.equal(two.length, 2);
});

test("search covers subtitle, series and ISBN", () => {
  const [b] = buildBooks([{ title: "t", subtitle: "پانزده گفتار", series: "جهان‌بینی", isbn: "9789645600400", owner: "o" }]);
  assert.ok(matchesQuery(b, "پانزده"));
  assert.ok(matchesQuery(b, "جهان بینی"));
  assert.ok(matchesQuery(b, "۹۷۸۹۶۴۵۶۰۰۴۰۰"));
});

test("cleanIsbn strips separators and keeps a final X", () => {
  assert.equal(cleanIsbn("978-964-5600-19-6"), "9789645600196");
  assert.equal(cleanIsbn("964-5600-19-X"), "964560019X");
  assert.equal(cleanIsbn(""), "");
});

test("cleanCoverUrl accepts https, converts Drive links, rejects the rest", () => {
  assert.equal(cleanCoverUrl("https://example.com/a.jpg"), "https://example.com/a.jpg");
  assert.equal(
    cleanCoverUrl("https://drive.google.com/file/d/1AbC-d_E/view?usp=sharing"),
    "https://drive.google.com/thumbnail?id=1AbC-d_E&sz=w600",
  );
  assert.equal(
    cleanCoverUrl("https://drive.google.com/open?id=XYZ"),
    "https://drive.google.com/thumbnail?id=XYZ&sz=w600",
  );
  assert.equal(
    cleanCoverUrl("https://drive.google.com/thumbnail?id=1XPqTjwzg8isTznO4Z1h77ym8_AwoI6Gg&sz=w600"),
    "https://drive.google.com/thumbnail?id=1XPqTjwzg8isTznO4Z1h77ym8_AwoI6Gg&sz=w600",
  );
  assert.equal(cleanCoverUrl("http://example.com/a.jpg"), "");
  assert.equal(cleanCoverUrl("javascript:alert(1)"), "");
  assert.equal(cleanCoverUrl("جلد"), "");
  assert.equal(cleanCoverUrl(""), "");
});

test("search matches all words in any order across fields", () => {
  const quran10 = books.find((b) => b.title.endsWith("۱۰"));
  assert.ok(matchesQuery(quran10, "مطهری قرآن"));
  assert.ok(matchesQuery(quran10, "قران 10"));
  assert.ok(matchesQuery(quran10, "1393"));
  assert.ok(!matchesQuery(quran10, "مطهری سروش"));
  assert.ok(matchesQuery(quran10, ""));
});

test("filterBooks by shelf and query", () => {
  assert.equal(filterBooks(books, { owner: "سعیدرضا" }).length, 1);
  assert.equal(filterBooks(books, { query: "مطهری" }).length, 2);
  assert.equal(filterBooks(books, { owner: "سعیدرضا", query: "مطهری" }).length, 0);
  assert.equal(filterBooks(books).length, books.length);
});

const asc = (key) => ({ key, dir: "asc" });
const desc = (key) => ({ key, dir: "desc" });

test("title sort is natural (۹ before ۱۰)", () => {
  const titles = sortBooks(filterBooks(books, { query: "قرآن" }), asc("title")).map((b) => b.title);
  assert.deepEqual(titles, ["آشنایی با قرآن ۹", "آشنایی با قرآن ۱۰"]);
});

test("year sorts numerically both ways, unknown years always last", () => {
  assert.deepEqual(
    sortBooks(books, desc("year")).map((b) => b.year),
    ["1393", "1389", "1387", "", ""],
  );
  assert.deepEqual(
    sortBooks(books, asc("year")).map((b) => b.year),
    ["1387", "1389", "1393", "", ""],
  );
});

test("unknown authors sort last even when descending", () => {
  assert.equal(sortBooks(books, asc("author")).at(-1).author, "");
  assert.equal(sortBooks(books, desc("author")).at(-1).author, "");
});

test("ties fall back to title A→Z", () => {
  const motahari = sortBooks(books, desc("author")).filter((b) => b.author === "مرتضی مطهری");
  assert.deepEqual(
    motahari.map((b) => b.title),
    ["آشنایی با قرآن ۹", "آشنایی با قرآن ۱۰"],
  );
});

test("no sort keeps sheet order; input is never mutated; unknown keys are ignored", () => {
  const copy = [...books];
  assert.deepEqual(sortBooks(books, null), books);
  assert.deepEqual(sortBooks(books, asc("nonsense")), books);
  sortBooks(books, desc("title"));
  assert.deepEqual(books, copy);
});

test("cycleSort: one column at a time, off → asc → desc → off", () => {
  let sort = null;
  sort = cycleSort(sort, "author");
  assert.deepEqual(sort, asc("author"));
  sort = cycleSort(sort, "author");
  assert.deepEqual(sort, desc("author"));
  sort = cycleSort(sort, "year"); // another column replaces it
  assert.deepEqual(sort, asc("year"));
  sort = cycleSort(cycleSort(sort, "year"), "year");
  assert.equal(sort, null);
});

test("serializeSort / parseSort round-trip and validate", () => {
  assert.equal(serializeSort(desc("year")), "-year");
  assert.equal(serializeSort(null), "");
  assert.deepEqual(parseSort("-year"), desc("year"));
  assert.deepEqual(parseSort("author"), asc("author"));
  assert.equal(parseSort("-bogus"), null);
  assert.equal(parseSort("author,-year"), null);
});

test("counts", () => {
  assert.deepEqual(countByOwner(books, ["مجید", "سعیدرضا", "محمد"]), { مجید: 5, سعیدرضا: 1, محمد: 0 });
  assert.equal(totalCopies(books), 6);
  assert.equal(countAuthors(books), 3);
});
