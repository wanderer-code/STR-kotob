import { parseCSV } from "./utils.js";

// Spreadsheet ID from your link
const SHEET_ID = "12A8npCQRnLuI2DPDFYe6ld5RXkpRAQVaOdCkfM_XUyQ";

// Define which tabs (gid + owner name) you want to pull
const TAB_GIDS = [
  { owner: "سعیدرضا", gid: "0" },
  { owner: "احمدرضا", gid: "1016162242" },
  { owner: "محمدمهدی", gid: "1646005731" },
  { owner: "صدرا", gid: "641864856" },
  { owner: "مجید", gid: "327516789" },
  { owner: "محمد", gid: "687745994" },
];

export async function loadAllTabs() {
  const results = await Promise.all(
    TAB_GIDS.map((t) =>
      fetch(
        `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${t.gid}`
      )
        .then((r) => r.text())
        .then((txt) => {
          const rows = parseCSV(txt);
          return rows.map((row) => {
            row.Title = row["نام کتاب"];
            row.Author = row["نویسنده"];
            row.Year = row["سال چاپ"];
            row.Publication = row["انتشارات"];
            delete row["نام کتاب"];
            delete row["نویسنده"];
            delete row["سال چاپ"];
            delete row["انتشارات"];
            return { ...row, Owner: t.owner };
          });
        })
        .catch((e) => {
          console.log(e);
        })
    )
  );
  const books = results.flat();
  const owners = TAB_GIDS.map((t) => t.owner);
  return { books, owners };
}
