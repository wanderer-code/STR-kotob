import {
  CACHE_FRESH_MS,
  CONTACT_URL,
  DEFAULT_SORT,
  DEFAULT_VIEW,
  PAGE_SIZE,
  SHELVES,
  VIEW_PREF_KEY,
} from "./config.js";
import { fetchLibrary, readCachedLibrary } from "./data/sheets.js";
import {
  buildBooks,
  countAuthors,
  countByOwner,
  cycleSort,
  filterBooks,
  sortBooks,
  totalCopies,
} from "./lib/books.js";
import { readJSON, writeJSON } from "./lib/storage.js";
import { toPersianDigits as fa } from "./lib/text.js";
import { buildUrlSearch, readUrlState } from "./lib/url-state.js";

const VIEWS = ["list", "grid"];
const OWNERS = SHELVES.map((s) => s.owner);

/** Table columns, in display order. Every column is sortable. */
const COLUMNS = [
  { key: "title", label: "عنوان", width: "w-[36%]" },
  { key: "author", label: "نویسنده", width: "w-[20%]" },
  { key: "year", label: "سال", width: "w-24" },
  { key: "publisher", label: "ناشر", width: "w-[18%]" },
  { key: "owner", label: "قفسه", width: "w-36" },
];
const DIR_LABELS = { asc: "صعودی", desc: "نزولی" };

/** Owner avatar colors (white text, AA contrast). */
const OWNER_TONES = ["#2F4A7A", "#6B2E45", "#6A531C", "#8A4630", "#1E5B4A", "#4A2F5E"];

const isSafeUrl = (url) => {
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
};

export function libraryApp() {
  const preferredView = readJSON(VIEW_PREF_KEY);
  const defaults = {
    q: "",
    owner: "",
    sort: DEFAULT_SORT,
    view: VIEWS.includes(preferredView) ? preferredView : DEFAULT_VIEW,
  };

  return {
    // ── state ──────────────────────────────────────────────
    /** "loading" | "ready" | "error" */
    status: "loading",
    refreshing: false,
    books: [],
    failedOwners: [],

    q: defaults.q,
    owner: defaults.owner,
    sort: defaults.sort,
    view: defaults.view,
    limit: PAGE_SIZE,
    selectedId: null,

    columns: COLUMNS,
    contactUrl: isSafeUrl(CONTACT_URL) ? CONTACT_URL : "",
    fa,
    pageSize: PAGE_SIZE,

    // ── lifecycle ──────────────────────────────────────────
    init() {
      Object.assign(
        this,
        readUrlState(window.location.search, { owners: OWNERS, views: VIEWS }),
      );

      for (const key of ["q", "owner", "sort"]) {
        this.$watch(key, () => {
          this.limit = PAGE_SIZE;
          this.syncUrl();
        });
      }
      this.$watch("view", (view) => {
        writeJSON(VIEW_PREF_KEY, view);
        this.syncUrl();
      });

      const cached = readCachedLibrary();
      if (cached) this.applySnapshot(cached);
      if (!cached || Date.now() - cached.fetchedAt > CACHE_FRESH_MS) this.refresh();
    },

    async refresh() {
      if (this.refreshing) return;
      this.refreshing = true;
      try {
        const snapshot = await fetchLibrary();
        // Fill shelves that failed this time from the last good copy.
        const cached = snapshot.failedOwners.length ? readCachedLibrary() : null;
        if (cached) {
          const missing = new Set(snapshot.failedOwners);
          snapshot.rows.push(...cached.rows.filter((r) => missing.has(r.owner)));
        }
        this.applySnapshot(snapshot);
      } catch (error) {
        console.error("[STR Kotob] Loading failed:", error);
        if (this.status !== "ready") this.status = "error";
      } finally {
        this.refreshing = false;
      }
    },

    applySnapshot({ rows, failedOwners }) {
      this.books = Object.freeze(buildBooks(rows));
      this.failedOwners = failedOwners;
      this.status = "ready";
    },

    syncUrl() {
      const search = buildUrlSearch(
        { q: this.q, owner: this.owner, sort: this.sort, view: this.view },
        { ...defaults, view: DEFAULT_VIEW },
      );
      const url = `${window.location.pathname}${search}${window.location.hash}`;
      window.history.replaceState(null, "", url);
    },

    // ── derived data ───────────────────────────────────────
    get results() {
      return sortBooks(filterBooks(this.books, { owner: this.owner, query: this.q }), this.sort);
    },

    get visibleBooks() {
      return this.results.slice(0, this.limit);
    },

    get remaining() {
      return Math.max(0, this.results.length - this.limit);
    },

    get counts() {
      return countByOwner(this.books, OWNERS);
    },

    get shelves() {
      const counts = this.counts;
      return [
        { key: "", label: "همه", initial: "∗", tone: "#142420", count: totalCopies(this.books) },
        ...SHELVES.map((s, i) => ({
          key: s.owner,
          label: s.owner,
          initial: s.owner.charAt(0),
          tone: OWNER_TONES[i % OWNER_TONES.length],
          count: counts[s.owner] ?? 0,
        })),
      ];
    },

    get stats() {
      const shelvesWithBooks = Object.values(this.counts).filter((n) => n > 0).length;
      return `${fa(totalCopies(this.books))} کتاب · ${fa(shelvesWithBooks)} قفسه · ${fa(countAuthors(this.books))} نویسنده`;
    },

    get resultTitle() {
      const where = this.owner ? `قفسهٔ ${this.owner}` : "همهٔ کتاب‌ها";
      if (!this.q.trim()) return where;
      const scope = this.owner ? ` در ${where}` : "";
      return `${fa(this.results.length)} نتیجه برای «${this.q.trim()}»${scope}`;
    },

    get progressText() {
      if (!this.results.length) return "";
      return `نمایش ${fa(this.visibleBooks.length)} از ${fa(this.results.length)}`;
    },

    get emptyState() {
      if (this.results.length) return null;
      if (!this.q.trim() && this.owner) {
        return {
          title: `قفسهٔ ${this.owner} هنوز خالی است`,
          text: `وقتی ${this.owner} کتاب‌هایش را اضافه کند، اینجا می‌بینی‌شان.`,
        };
      }
      return {
        title: "کتابی پیدا نشد",
        text: "املای عبارت را بررسی کن یا با بخشی از عنوان یا نام نویسنده جستجو کن.",
      };
    },

    get selected() {
      return this.books.find((b) => b.id === this.selectedId) ?? null;
    },

    // ── sorting ────────────────────────────────────────────
    /** @returns {"asc" | "desc" | null} */
    sortDir(key) {
      return this.sort?.key === key ? this.sort.dir : null;
    },

    ariaSort(key) {
      const dir = this.sortDir(key);
      return dir === "desc" ? "descending" : dir === "asc" ? "ascending" : "none";
    },

    sortLabel(column) {
      const dir = this.sortDir(column.key);
      return dir ? `${column.label}: ${DIR_LABELS[dir]}` : `مرتب‌سازی بر اساس ${column.label}`;
    },

    toggleSort(key) {
      this.sort = cycleSort(this.sort, key);
    },

    // ── view helpers ───────────────────────────────────────
    toneOf(owner) {
      const i = OWNERS.indexOf(owner);
      return OWNER_TONES[(i < 0 ? 0 : i) % OWNER_TONES.length];
    },

    /** Rows for the details panel; empty fields are left out. */
    details(book) {
      const print = /^[0-9۰-۹]+$/.test(book.print) ? `چاپ ${fa(book.print)}` : fa(book.print);
      return [
        { label: "مجموعه", value: book.series },
        { label: "نوبت چاپ", value: print },
        { label: "سال انتشار", value: book.year && fa(book.year) },
        { label: "ناشر", value: book.publisher },
        { label: "تعداد صفحات", value: book.pages && `${fa(book.pages)} صفحه` },
        { label: "شابک", value: book.isbn && fa(book.isbn), ltr: true },
        { label: "در قفسهٔ", value: book.owner },
        { label: "تعداد نسخه", value: book.copies > 1 && `${fa(book.copies)} نسخه` },
      ].filter((item) => item.value);
    },

    metaLine(book) {
      return [book.year && fa(book.year), book.publisher].filter(Boolean).join(" · ") || "مشخصات چاپ ثبت نشده";
    },

    borrowUrl(book) {
      const url = SHELVES.find((s) => s.owner === book?.owner)?.contact;
      return url && isSafeUrl(url) ? url : "";
    },

    // ── actions ────────────────────────────────────────────
    setOwner(owner) {
      this.owner = owner;
    },

    clearSearch() {
      this.q = "";
      this.$refs.search.focus();
    },

    resetFilters() {
      this.q = "";
      this.owner = "";
    },

    loadMore() {
      const firstNew = this.limit;
      this.limit += PAGE_SIZE;
      // Move focus to the first newly shown book so keyboard users keep their place.
      this.$nextTick(() => this.$root.querySelector(`[data-index="${firstNew}"]`)?.focus());
    },

    open(book) {
      this.selectedId = book.id;
      this.$nextTick(() => this.$refs.dialog.showModal());
    },

    close() {
      this.$refs.dialog.close();
    },

    onDialogClosed() {
      this.selectedId = null;
    },

    searchAuthor(author) {
      this.close();
      this.owner = "";
      this.q = author;
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
  };
}
