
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
        if (!key) return;

        state.byKey[key] = createPaginationEntry();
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

        updateItemsInPages(entry.pages, (items) => {
          const filtered = items.filter((item) => {
            if (item.id === id) {
              removed = true;
              return false;
            }

            return true;
          });

          return filtered;
        });

        if (removed && entry.totalCount > 0) {
          entry.totalCount -= 1;
        }
      });
  },
});

export default paginationSlice;


// import { createSlice } from "@reduxjs/toolkit";
// import { setPaginationLoading, initKey, setPageData,removeFromPaginatedKey, resetKey, setCurrentPage, updatePaginatedItem } from "../actions/PageActions";

// const initialState = {
//     byKey: {},
// };

// const ensureKey = (state, key) => {
//     if (!key) return;
//     if (!state.byKey[key]) {
//         state.byKey[key] = {
//             pages: {},
//             totalCount: 0,
//             loading: false,
//             error: null,
//         };
//     }
// };

// const paginationSlice = createSlice({
//     name: "pagination",
//     initialState,
//     extraReducers(builder) {
//         builder
//         .addCase(resetKey, (state, action) => {
//     const { key } = action.payload;
//     state.byKey[key] = {
//         pages: {},
//         totalCount: 0,
//         loading: false,
//         error: null,
//     };
// }).addCase(setCurrentPage.type, (state, action) => {
//     const { key, page } = action.payload;
//     ensureKey(state, key);
//     state.byKey[key].currentPage = page;
// })
//         .addCase(initKey.type, (state, action) => {
//             const { key } = action.payload;
//             ensureKey(state, key);
//         }).addCase(updatePaginatedItem.type, (state, action) => {
//   const { key, item } = action.payload;
//   const existing = state.byKey[key];
//   if (!existing) return;
//   const pages = existing.pages;
//   for (const p in pages) {
//     if (!Array.isArray(pages[p])) continue;
//     pages[p] = pages[p].map(i => i.id === item.id ? { ...i, ...item } : i);
//   }
// })

//         .addCase(setPageData.type, (state, action) => {
//             const { key, page, items, totalCount } = action.payload;
//             ensureKey(state, key);
//             state.byKey[key].pages[page] = items;
//             if (typeof totalCount === "number") {
//                 state.byKey[key].totalCount = totalCount;
//             }
//         })
//         .addCase(setPaginationLoading, (state, action) => {
//             const { key, loading } = action.payload;
//             ensureKey(state, key);
//             state.byKey[key].loading = loading;
//         })
//         .addCase(removeFromPaginatedKey, (state, action) => {
//   const { key, id } = action.payload;

//   if (!state.byKey[key]) return;

//   const pages = state.byKey[key].pages;
//   let removed = false;

//   for (const p in pages) {
//     if (!Array.isArray(pages[p])) continue;

//     const previousLength = pages[p].length;

//     pages[p] = pages[p].filter(
//       (item) => item.id !== id
//     );

//     if (pages[p].length < previousLength) {
//       removed = true;
//     }
//   }

//   if (
//     removed &&
//     typeof state.byKey[key].totalCount === "number"
//   ) {
//     state.byKey[key].totalCount -= 1;
//   }
// })

// }})

// export default paginationSlice;