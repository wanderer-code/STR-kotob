import { loadAllTabs } from "./data-loader.js";

document.addEventListener("alpine:init", () => {
  Alpine.data("libraryApp", () => ({
    loading: true,
    tabs: ["نمایش همه"],
    activeTab: "نمایش همه",
    search: "",
    sortKey: "Title",
    sortAsc: true,
    currentPage: 1,
    rowsPerPage: 10,
    books: [],
    get filteredBooks() {
      let result = this.books.filter((b) => {
        const matchesTab =
          this.activeTab === "نمایش همه" || b.Owner === this.activeTab;
        const query = this.search.toLowerCase();
        const matchesSearch = Object.values(b).some((val) =>
          String(val).toLowerCase().includes(query)
        );
        return matchesTab && matchesSearch;
      });

      result.sort((a, b) => {
        let valA = a[this.sortKey] || "";
        let valB = b[this.sortKey] || "";
        valA = String(valA).toLowerCase();
        valB = String(valB).toLowerCase();
        if (valA < valB) return this.sortAsc ? -1 : 1;
        if (valA > valB) return this.sortAsc ? 1 : -1;
        return 0;
      });

      return result;
    },

    get paginatedBooks() {
      const start = (this.currentPage - 1) * this.rowsPerPage;
      return this.filteredBooks.slice(start, start + this.rowsPerPage);
    },

    get totalPages() {
      return Math.ceil(this.filteredBooks.length / this.rowsPerPage) || 1;
    },

    changeSort(key) {
      if (this.sortKey === key) {
        this.sortAsc = !this.sortAsc;
      } else {
        this.sortKey = key;
        this.sortAsc = true;
      }
    },

    resetFilters() {
      this.activeTab = "نمایش همه";
      this.search = "";
      this.currentPage = 1;
    },

    async init() {
      try {
        const { books, owners } = await loadAllTabs();
        this.books = books;
        this.tabs = ["نمایش همه", ...owners];
      } catch (e) {
        console.error(e);
      } finally {
        this.loading = false;
      }
    },
  }));
});
