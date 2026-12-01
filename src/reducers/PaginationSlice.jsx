
import { createSlice } from "@reduxjs/toolkit";
import {
  setPaginationLoading,
  initKey,
  setPageData,
  removeFromPaginatedKey,
  resetKey,
  setCurrentPage,
  updatePaginatedItem,
} from "../actions/PageActions";

const initialState = {
  byKey: {},
};

const createPaginationEntry = () => ({
  pages: {},
  totalCount: 0,
  currentPage: 1,
  loading: false,
  error: null,
});

const ensureKey = (state, key) => {
  if (!key) return null;

  if (!state.byKey[key]) {
    state.byKey[key] = createPaginationEntry();
  }

  return state.byKey[key];
};

const updateItemsInPages = (pages, callback) => {
  for (const page in pages) {
    if (Array.isArray(pages[page])) {
      pages[page] = callback(pages[page]);
    }
  }
};

const paginationSlice = createSlice({
  name: "pagination",
  initialState,

  extraReducers(builder) {
    builder
      .addCase(initKey, (state, action) => {
        ensureKey(state, action.payload.key);
      })

      .addCase(resetKey, (state, action) => {
        const { key } = action.payload;
        const entry = state.byKey[key];

        if (!entry) return;

        entry.pages = {};
        entry.currentPage = 1;
        entry.totalCount = 0;
        entry.loading = false;
        entry.error = null;
      })

      .addCase(setCurrentPage, (state, action) => {
        const { key, page } = action.payload;
        const entry = ensureKey(state, key);

        if (entry) {
          entry.currentPage = page;
        }
      })

      .addCase(setPageData, (state, action) => {
        const { key, page, items, totalCount } = action.payload;
        const entry = ensureKey(state, key);

        if (!entry) return;

        entry.pages[page] = items;

        if (typeof totalCount === "number") {
          entry.totalCount = totalCount;
        }
      })

      .addCase(setPaginationLoading, (state, action) => {
        const { key, loading } = action.payload;
        const entry = ensureKey(state, key);

        if (entry) {
          entry.loading = loading;
        }
      })

      .addCase(updatePaginatedItem, (state, action) => {
        const { key, item } = action.payload;
        const entry = state.byKey[key];

        if (!entry || !item?.id) return;

        updateItemsInPages(entry.pages, (items) =>
          items.map((existing) =>
            existing.id === item.id
              ? { ...existing, ...item }
              : existing
          )
        );
      })

      .addCase(removeFromPaginatedKey, (state, action) => {
        const { key, id } = action.payload;
        const entry = state.byKey[key];

        if (!entry) return;

        let removed = false;

        updateItemsInPages(entry.pages, (items) =>
          items.filter((item) => {
            const itemId =
              item.id ||
              item.itemId ||
              item.request?.id;

            if (itemId === id) {
              removed = true;
              return false;
            }

            return true;
          })
        );

        if (removed && entry.totalCount > 0) {
          entry.totalCount -= 1;
        }
      });
  },
});

export default paginationSlice;
