import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cleanText,
  hashString,
  normalizeForSearch,
  toLatinDigits,
  toPersianDigits,
} from "../src/lib/text.js";

test("digit conversion both ways", () => {
  assert.equal(toPersianDigits(1393), "۱۳۹۳");
  assert.equal(toPersianDigits("جلد 1"), "جلد ۱");
  assert.equal(toLatinDigits("۱۳۹۳ و ١٤"), "1393 و 14");
  assert.equal(toPersianDigits(null), "");
});

test("cleanText unifies Arabic letters and whitespace", () => {
  assert.equal(cleanText("  كتاب   علي "), "کتاب علی");
  assert.equal(cleanText(undefined), "");
});

test("normalizeForSearch ignores letter variants, ZWNJ, diacritics, punctuation and digit scripts", () => {
  assert.equal(normalizeForSearch("کتاب‌های"), normalizeForSearch("كتاب هاي"));
  assert.equal(normalizeForSearch("أحمد"), "احمد");
  assert.equal(normalizeForSearch("قرآن ۱۰"), "قران 10");
  assert.equal(normalizeForSearch("مُطَهَّری"), "مطهری");
  assert.equal(normalizeForSearch("ابوعلی کجاست؟"), "ابوعلی کجاست");
  assert.equal(normalizeForSearch("Kafka  ON the"), "kafka on the");
});

test("hashString is stable and unsigned", () => {
  assert.equal(hashString("abc"), hashString("abc"));
  assert.notEqual(hashString("abc"), hashString("abd"));
  assert.ok(hashString("سلام") >= 0);
});
