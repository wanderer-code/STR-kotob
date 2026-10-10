/**
 * Maps a sheet row (keyed by header text) to book fields.
 *
 * A field names one header, or a list tried in order (the first non-empty
 * cell wins). Headers are matched case-insensitively, ignoring extra spaces.
 *
 * @param {Record<string, string>} row        one CSV row keyed by its header
 * @param {Record<string, string | string[]>} columns  field → header name(s)
 * @returns {Record<string, string>}          field → cell value ("" when absent)
 */
export function mapRow(row, columns) {
  const byHeader = new Map(Object.entries(row).map(([header, value]) => [normalizeHeader(header), value]));
  const out = {};
  for (const [field, names] of Object.entries(columns)) {
    const header = [names]
      .flat()
      .map(normalizeHeader)
      .find((h) => byHeader.has(h) && byHeader.get(h) !== "");
    out[field] = header ? byHeader.get(header) : "";
  }
  return out;
}

function normalizeHeader(header) {
  return String(header).replace(/\s+/g, " ").trim().toLowerCase();
}
