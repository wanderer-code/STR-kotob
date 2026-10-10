const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Formats numbers/strings with Persian digits for display. */
export function toPersianDigits(value) {
  return String(value ?? "").replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

/** Converts Persian and Arabic-Indic digits to ASCII digits. */
export function toLatinDigits(value) {
  return String(value ?? "")
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));
}

/**
 * Cleans a cell for display: trims, collapses whitespace and replaces
 * Arabic code points that look identical to Persian ones (ي → ی, ك → ک).
 */
export function cleanText(value) {
  if (typeof value !== "string") return "";
  return value
    .replace(/ي/g, "ی")
    .replace(/ى/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Normalizes text for forgiving search matching:
 * - Arabic/Persian letter variants and digits are unified
 * - diacritics, tatweel and zero-width joiners are ignored
 * - case and repeated whitespace are ignored
 */
export function normalizeForSearch(value) {
  return toLatinDigits(cleanText(String(value ?? "")))
    .replace(/[ً-ٰٟـ]/g, "") // harakat, superscript alef, tatweel
    .replace(/\u200c|\u200d|\u200e|\u200f/g, " ") // ZWNJ/ZWJ and direction marks
    .replace(/[أإآ]/g, "ا")
    .replace(/ؤ/g, "و")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}\s]/gu, " ") // punctuation (incl. «»،؟:) acts as a separator
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** Small, stable string hash (FNV-1a, 32-bit). */
export function hashString(value) {
  let h = 0x811c9dc5;
  for (const ch of String(value)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
