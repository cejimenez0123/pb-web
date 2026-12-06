
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  initKey,
  setPageData,
  setPaginationLoading,
  setCurrentPage,
  resetKey,
} from "../actions/PageActions";

const EMPTY_PAGES = {};

// Shared across hook instances so requests for the same resource can be deduplicated.
const inFlightRequests = new Map();
const activeRequestsByKey = new Map();
const requestGenerations = new Map();

function stableSerialize(value) {
  if (Array.isArray(value)) {
    return `[${value.map(stableSerialize).join(",")}]`;
  }

  if (value && typeof value === "object") {
    return `{${Object.keys(value)
      .sort()
      .map(
        (key) =>
          `${JSON.stringify(key)}:${stableSerialize(value[key])}`
      )
      .join(",")}}`;
  }

  return JSON.stringify(value);
}

export default function usePaginatedResource({
  cacheKey,
  fetcher,
  params = {},
  search = "",
  pageSize = 10,
  enabled = true,
  select,
  infinite = false,
}) {
  const dispatch = useDispatch();
  const [error, setError] = useState(null);

  const normalizedSearch = String(search ?? "").trim();
  const paramsSignature = stableSerialize(params ?? {});
  const stableParams = useMemo(
    () => params ?? {},
    [paramsSignature]
  );

  const key = useMemo(
    () =>
      [
        cacheKey,
        `size:${pageSize}`,
        paramsSignature !== "{}"
          ? `params:${paramsSignature}`
          : null,
        normalizedSearch
          ? `search:${normalizedSearch}`
          : null,
      ]
        .filter(Boolean)
        .join(":"),
    [cacheKey, pageSize, paramsSignature, normalizedSearch]
  );

  const previousKeyRef = useRef(key);
  const keyChanged = previousKeyRef.current !== key;

  if (keyChanged) {
    previousKeyRef.current = key;
  }

  const paginationState = useSelector(
    (state) => state.pagination?.byKey?.[key]
  );

  const cache = paginationState?.pages ?? EMPTY_PAGES;
  const cacheRef = useRef(cache);
  cacheRef.current = cache;

  const storedPage = paginationState?.currentPage ?? 1;
  const page = keyChanged ? 1 : storedPage;
  const totalCount = paginationState?.totalCount ?? 0;
  const isLoading = paginationState?.loading ?? false;
  const cachedPage = cache[page];

  useEffect(() => {
    dispatch(initKey({ key }));
  }, [key, dispatch]);

  useEffect(() => {
    if (!keyChanged || storedPage === 1) return;

    dispatch(setCurrentPage({ key, page: 1 }));
  }, [key, keyChanged, storedPage, dispatch]);

  const fetchPage = useCallback(
    async (requestedPage, force = false) => {
      if (
        !enabled ||
        typeof fetcher !== "function" ||
        !Number.isInteger(requestedPage) ||
        requestedPage < 1
      ) {
        return false;
      }

      if (
        !force &&
        cacheRef.current[requestedPage] !== undefined
      ) {
        return true;
      }

      // Capture the generation when this request starts.
      const generation = requestGenerations.get(key) ?? 0;

      const requestId =
        `${key}:generation:${generation}:page:${requestedPage}`;

      const existingRequest = inFlightRequests.get(requestId);

      if (existingRequest) {
        if (!force) return existingRequest;

        await existingRequest;

        // Another forced request may have started while we waited.
        const nextExistingRequest = inFlightRequests.get(requestId);

        if (nextExistingRequest) {
          return nextExistingRequest;
        }
      }

      const requestPromise = (async () => {
        const activeCount = activeRequestsByKey.get(key) ?? 0;

        activeRequestsByKey.set(key, activeCount + 1);
        dispatch(setPaginationLoading({ key, loading: true }));
        setError(null);

        try {
          const response = await dispatch(
            fetcher({
              skip: (requestedPage - 1) * pageSize,
              take: pageSize,
              ...stableParams,
              ...(normalizedSearch
                ? { search: normalizedSearch }
                : {}),
            })
          ).unwrap();

          // Ignore responses from before a refresh.
          if (
            (requestGenerations.get(key) ?? 0) !== generation
          ) {
            return false;
          }

          const selected = select
            ? select(response)
            : response;

          const parsed = {
            items:
              selected?.items ??
              selected?.pageList ??
              selected?.stories ??
              selected?.collections ??
              selected?.groups ??
              [],
            totalCount: Number(selected?.totalCount) || 0,
          };

          dispatch(
            setPageData({
              key,
              page: requestedPage,
              items: Array.isArray(parsed.items)
                ? parsed.items
                : [],
              totalCount: parsed.totalCount,
            })
          );

          return true;
        } catch (requestError) {
          // An obsolete request should not overwrite the current error.
          if (
            (requestGenerations.get(key) ?? 0) === generation
          ) {
            console.error(
              `[usePaginatedResource] Failed: ${key}, page ${requestedPage}`,
              requestError
            );

            setError(requestError);
          }

          return false;
        } finally {
          const remaining =
            (activeRequestsByKey.get(key) ?? 1) - 1;

          if (remaining <= 0) {
            activeRequestsByKey.delete(key);
            dispatch(
              setPaginationLoading({ key, loading: false })
            );
          } else {
            activeRequestsByKey.set(key, remaining);
          }
        }
      })();

      inFlightRequests.set(requestId, requestPromise);

      try {
        return await requestPromise;
      } finally {
        if (inFlightRequests.get(requestId) === requestPromise) {
          inFlightRequests.delete(requestId);
        }
      }
    },
    [
      enabled,
      fetcher,
      key,
      pageSize,
      stableParams,
      normalizedSearch,
      select,
      dispatch,
    ]
  );

  // Load the current page when it is not cached.
  useEffect(() => {
    if (!enabled || cachedPage !== undefined) return;

    fetchPage(page);
  }, [enabled, keyChanged, cachedPage, page, fetchPage]);

  // Clear the cache and load the first page again.
  const refresh = useCallback(async () => {
    if (!enabled || typeof fetcher !== "function") {
      return false;
    }

    // Invalidate every request started before this refresh.
    requestGenerations.set(
      key,
      (requestGenerations.get(key) ?? 0) + 1
    );

    setError(null);

    dispatch(resetKey({ key }));

    return fetchPage(1, true);
  }, [enabled, fetcher, key, dispatch, fetchPage]);

  const totalPages = Math.max(
    1,
    Math.ceil(totalCount / pageSize)
  );

  const setPage = useCallback(
    (nextPage) => {
      if (
        !Number.isInteger(nextPage) ||
        nextPage < 1 ||
        nextPage > totalPages ||
        nextPage === page
      ) {
        return;
      }

      dispatch(setCurrentPage({ key, page: nextPage }));
    },
    [dispatch, key, page, totalPages]
  );

  const currentPageItems = Array.isArray(cachedPage)
    ? cachedPage
    : [];

  const items = useMemo(() => {
    if (!infinite) return currentPageItems;

    return Object.keys(cache)
      .map(Number)
      .filter(
        (pageNumber) =>
          pageNumber >= 1 && pageNumber <= page
      )
      .sort((a, b) => a - b)
      .flatMap((pageNumber) =>
        Array.isArray(cache[pageNumber])
          ? cache[pageNumber]
          : []
      );
  }, [infinite, cache, page, currentPageItems]);

  const hasMore = page < totalPages;

  const retry = useCallback(async () => {
    setError(null);
    return fetchPage(page, true);
  }, [fetchPage, page]);

  return {
    key,
    page,
    setPage,
    items,
    totalCount,
    totalPages,
    loading: isLoading,
    hasMore,
    cache,
    retry,
    refresh,
    fetchPage,
    error,
  };
}


// import {
//   useCallback,
//   useEffect,
//   useMemo,
//   useRef,
//   useState,
// } from "react";

// import { useDispatch, useSelector } from "react-redux";

// import {
//   initKey,
//   setPageData,
//   setPaginationLoading,
//   setCurrentPage,
//   resetKey,
// } from "../actions/PageActions";

// const EMPTY_PAGES = {};

// const inFlightRequests = new Map();
// const activeRequestsByKey = new Map();

// function stableSerialize(value) {
//   if (Array.isArray(value)) {
//     return `[${value.map(stableSerialize).join(",")}]`;
//   }

//   if (value && typeof value === "object") {
//     return `{${Object.keys(value)
//       .sort()
//       .map(
//         (key) =>
//           `${JSON.stringify(key)}:${stableSerialize(value[key])}`
//       )
//       .join(",")}}`;
//   }

//   return JSON.stringify(value);
// }

// export default function usePaginatedResource({
//   cacheKey,
//   fetcher,
//   params = {},
//   search = "",
//   pageSize = 10,
//   enabled = true,
//   select,
//   infinite = false,
// }) {
//   const dispatch = useDispatch();

//   const [error, setError] = useState(null);

//   const normalizedSearch = String(search ?? "").trim();
//   const paramsSignature = stableSerialize(params ?? {});

//   const stableParams = useMemo(
//     () => params ?? {},
//     [paramsSignature]
//   );

//   const key = useMemo(
//     () =>
//       [
//         cacheKey,
//         `size:${pageSize}`,
//         paramsSignature !== "{}"
//           ? `params:${paramsSignature}`
//           : null,
//         normalizedSearch
//           ? `search:${normalizedSearch}`
//           : null,
//       ]
//         .filter(Boolean)
//         .join(":"),
//     [cacheKey, pageSize, paramsSignature, normalizedSearch]
//   );

//   const previousKeyRef = useRef(key);
//   const keyChanged = previousKeyRef.current !== key;

//   if (keyChanged) {
//     previousKeyRef.current = key;
//   }

//   const paginationState = useSelector(
//     (state) => state.pagination?.byKey?.[key]
//   );

//   const cache = paginationState?.pages ?? EMPTY_PAGES;

//   const cacheRef = useRef(cache);
//   cacheRef.current = cache;

//   const storedPage = paginationState?.currentPage ?? 1;
//   const page = keyChanged ? 1 : storedPage;

//   const totalCount = paginationState?.totalCount ?? 0;
//   const isLoading = paginationState?.loading ?? false;

//   const cachedPage = cache[page];

// const refresh = useCallback(async () => {
//   if (!enabled) return false;

//   setError(null);

//   // Clear cached pages and reset pagination.
//   dispatch(resetKey({ key }));

//   // Immediately fetch fresh page one.
//   return fetchPage(1, true);
// }, [enabled, dispatch, key, fetchPage]);

//   useEffect(() => {
//     dispatch(initKey({ key }));
//   }, [key, dispatch]);

//   useEffect(() => {
//     if (!keyChanged || storedPage === 1) return;

//     dispatch(
//       setCurrentPage({
//         key,
//         page: 1,
//       })
//     );
//   }, [key, keyChanged, storedPage, dispatch]);

//   const fetchPage = useCallback(
//     async (requestedPage, force = false) => {
//       if (
//         !enabled ||
//         typeof fetcher !== "function" ||
//         !Number.isInteger(requestedPage) ||
//         requestedPage < 1
//       ) {
//         return false;
//       }

//       if (
//         !force &&
//         cacheRef.current[requestedPage] !== undefined
//       ) {
//         return true;
//       }

//       const requestId = `${key}:page:${requestedPage}`;

//       const existingRequest = inFlightRequests.get(requestId);

//       if (existingRequest) {
//         if (!force) {
//           return existingRequest;
//         }

//         // Wait for the existing request before forcing a fresh one.
//         await existingRequest;
//       }

//       const requestPromise = (async () => {
//         const activeCount = activeRequestsByKey.get(key) ?? 0;

//         activeRequestsByKey.set(key, activeCount + 1);

//         if (activeCount === 0) {
//           dispatch(
//             setPaginationLoading({
//               key,
//               loading: true,
//             })
//           );
//         }

//         setError(null);

//         try {
//           const response = await dispatch(
//             fetcher({
//               skip: (requestedPage - 1) * pageSize,
//               take: pageSize,
//               ...stableParams,
//               ...(normalizedSearch
//                 ? { search: normalizedSearch }
//                 : {}),
//             })
//           ).unwrap();

//           const selected = select
//             ? select(response)
//             : response;

//           const parsed = {
//             items:
//               selected?.items ??
//               selected?.pageList ??
//               selected?.stories ??
//               selected?.collections ??
//               selected?.groups ??
//               [],
//             totalCount:
//               Number(selected?.totalCount) || 0,
//           };

//           dispatch(
//             setPageData({
//               key,
//               page: requestedPage,
//               items: Array.isArray(parsed.items)
//                 ? parsed.items
//                 : [],
//               totalCount: parsed.totalCount,
//             })
//           );

//           return true;
//         } catch (requestError) {
//           console.error(
//             `[usePaginatedResource] Failed: ${key}, page ${requestedPage}`,
//             requestError
//           );

//           setError(requestError);

//           return false;
//         } finally {
//           const remaining =
//             (activeRequestsByKey.get(key) ?? 1) - 1;

//           if (remaining <= 0) {
//             activeRequestsByKey.delete(key);

//             dispatch(
//               setPaginationLoading({
//                 key,
//                 loading: false,
//               })
//             );
//           } else {
//             activeRequestsByKey.set(key, remaining);
//           }
//         }
//       })();

//       inFlightRequests.set(requestId, requestPromise);

//       try {
//         return await requestPromise;
//       } finally {
//         if (inFlightRequests.get(requestId) === requestPromise) {
//           inFlightRequests.delete(requestId);
//         }
//       }
//     },
//     [
//       enabled,
//       fetcher,
//       key,
//       pageSize,
//       stableParams,
//       normalizedSearch,
//       select,
//       dispatch,
//     ]
//   );

//   useEffect(() => {
//     if (!enabled || cachedPage !== undefined) {
//       return;
//     }

//     fetchPage(page);
//   }, [
//     enabled,
//     keyChanged,
//     cachedPage,
//     page,
//     fetchPage,
//   ]);

//   const totalPages = Math.max(
//     1,
//     Math.ceil(totalCount / pageSize)
//   );

//   const setPage = useCallback(
//     (nextPage) => {
//       if (
//         !Number.isInteger(nextPage) ||
//         nextPage < 1 ||
//         nextPage > totalPages ||
//         nextPage === page
//       ) {
//         return;
//       }

//       dispatch(
//         setCurrentPage({
//           key,
//           page: nextPage,
//         })
//       );
//     },
//     [dispatch, key, page, totalPages]
//   );

//   const currentPageItems = Array.isArray(cachedPage)
//     ? cachedPage
//     : [];

//   const items = useMemo(() => {
//     if (!infinite) {
//       return currentPageItems;
//     }

//     return Object.keys(cache)
//       .map(Number)
//       .filter(
//         (pageNumber) =>
//           pageNumber >= 1 && pageNumber <= page
//       )
//       .sort((a, b) => a - b)
//       .flatMap((pageNumber) =>
//         Array.isArray(cache[pageNumber])
//           ? cache[pageNumber]
//           : []
//       );
//   }, [infinite, cache, page, currentPageItems]);

//   const hasMore = page < totalPages;

//   const retry = useCallback(async () => {
//     setError(null);
//     return fetchPage(page, true);
//   }, [fetchPage, page]);

// return {
//   key,
//   page,
//   setPage,
//   items,
//   totalCount,
//   totalPages,
//   loading: isLoading,
//   hasMore,
//   cache,
//   retry,
//   refresh,
//   fetchPage,
//   error,
// };
// }
