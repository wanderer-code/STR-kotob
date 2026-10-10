import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCSV, rowsToObjects } from "../src/lib/csv.js";

test("parses simple rows", () => {
  assert.deepEqual(parseCSV("a,b\n1,2"), [
    ["a", "b"],
    ["1", "2"],
  ]);
});

test("handles quotes, escaped quotes, commas and newlines inside quotes", () => {
  const csv = 'title,note\n"کتاب، جلد ۱","خط اول\nخط دوم"\n"he said ""hi""",x';
  assert.deepEqual(parseCSV(csv), [
    ["title", "note"],
    ["کتاب، جلد ۱", "خط اول\nخط دوم"],
    ['he said "hi"', "x"],
  ]);
});

test("handles CRLF, BOM, trailing newline and blank rows", () => {
  const csv = "﻿a,b\r\n1,2\r\n,\r\n\r\n3,4\r\n";
  assert.deepEqual(parseCSV(csv), [
    ["a", "b"],
    ["1", "2"],
    ["3", "4"],
  ]);
});

test("returns [] for empty or non-string input", () => {
  assert.deepEqual(parseCSV(""), []);
  assert.deepEqual(parseCSV(undefined), []);
});

test("rowsToObjects keys by trimmed headers and fills missing cells", () => {
  const rows = [[" نام کتاب ", "نویسنده", ""], ["سمفونی مردگان"]];
  assert.deepEqual(rowsToObjects(rows), [{ "نام کتاب": "سمفونی مردگان", نویسنده: "" }]);
});
