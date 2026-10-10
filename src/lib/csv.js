/**
 * Minimal RFC 4180 CSV parser.
 *
 * Handles quoted fields, escaped quotes (""), commas and line breaks inside
 * quotes, CRLF/LF line endings and a leading UTF-8 BOM — the shapes Google
 * Sheets' CSV export produces.
 *
 * @param {string} text
 * @returns {string[][]} rows of raw cell strings
 */
export function parseCSV(text) {
  if (typeof text !== "string" || text.length === 0) return [];

  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];

    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  // Last row (files usually don't end with a newline).
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  // Drop rows that are entirely empty.
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

/**
 * Turns parsed CSV rows into objects keyed by the (trimmed) header row.
 *
 * @param {string[][]} rows
 * @returns {Record<string, string>[]}
 */
export function rowsToObjects(rows) {
  if (!Array.isArray(rows) || rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1).map((cells) => {
    const obj = {};
    headers.forEach((header, i) => {
      if (header) obj[header] = cells[i] ?? "";
    });
    return obj;
  });
}
