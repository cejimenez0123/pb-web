
import {
  IonInfiniteScroll,
  IonInfiniteScrollContent,
} from "@ionic/react";

import usePaginatedResource from "../../core/usePaginatedResource";

import FeedItem from "./FeedItem";
import { useEffect } from "react";

// Keep the selector stable between renders.
const selectFeedResponse = (response) => ({
  items: response?.items ?? [],
  totalCount: response?.totalCount ?? 0,
});

// ─── Feed item ───────────────────────────────────────────────────────────────


// ─── Collection Feed ────────────────────────────────────────────────────────

/**
 * CollectionFeed
 *
 * Displays the chronological contents of a Home collection.
 *
 * Props:
 *   collection       - Home collection object
 *   fetcher          - Unified paginated feed thunk
 *   emptyState       - Existing EmptyState component
 *   forFeedback      - Passed to DashboardItem
 *   shortenTo        - Passed to DashboardItem
 *   isGrid            - Passed to DashboardItem
 *   pageSize          - Items per page (default 12)
 */
function CollectionFeed({
  collection,
  fetcher,
  emptyState,
  forFeedback,
  shortenTo,
  isGrid = false,
  pageSize = 12,
  refreshRef,
}) {

  // const loadingMoreRef = useRef(false);

  const collectionId = collection?.id;
const {
  page,
  setPage,
  items,
  loading: isLoading,
  hasMore,
  retry,
  refresh,
  error,
} = usePaginatedResource({
  cacheKey: `collection-feed:${collectionId}`,
  fetcher,
  params: {
    id: collectionId,
  },
  pageSize,
  enabled: Boolean(collectionId && fetcher),
  infinite: true,
  select: selectFeedResponse,
});
useEffect(() => {
  if (!refreshRef) return;

  refreshRef.current = refresh;

  return () => {
    if (refreshRef.current === refresh) {
      refreshRef.current = null;
    }
  };
}, [refreshRef, refresh]);
  // const {
  //   page,
  //   setPage,
  //   items,
  //   isLoading,
  //   hasMore,
  //   retry,
  //   error,
  // } = usePaginatedResource({
  //   cacheKey: `collection-feed:${collectionId}`,
  //   fetcher,
  //   params: {
  //     id: collectionId,
  //   },
  //   pageSize,
  //   enabled: Boolean(collectionId && fetcher),
  //   infinite: true,
  //   select: selectFeedResponse,
  // });

  // ─── Loading ──────────────────────────────────────────────────────────────

  if (isLoading && items.length === 0) {
    return (
      <div className="flex justify-center py-12 text-sm text-plumb-muted dark:text-plumb-dark-muted">
        Loading your room...
      </div>
    );
  }

  // ─── Error ────────────────────────────────────────────────────────────────

if (error && items.length === 0) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <button
        type="button"
        onClick={retry}
        className="text-sm font-medium text-plumb-mint hover:underline"
      >
        Couldn't load the room. Try again.
      </button>
    </div>
  );
}

  // ─── Empty State ──────────────────────────────────────────────────────────

  if (!items.length) {
    return emptyState ?? null;
  }

  // ─── Infinite Scroll ─────────────────────────────────────────────────────

const handleLoadMore = (event) => {
  if (!hasMore || isLoading) {
    event.target.complete();
    return;
  }

  setPage(page + 1);
  event.target.complete();
};

  // ─── Render ──────────────────────────────────────────────────────────────

  return (
    <div className="w-[100%] max-w-2xl mx-auto">
      <div className="flex flex-col gap-4">
        {items.map((item, index) => (
          <FeedItem
            key={`${item.kind}-${item.content?.id}`}
            item={item}
            index={index}
            forFeedback={forFeedback}
            shortenTo={shortenTo}
            isGrid={isGrid}
          />
        ))}
      </div>

      {error && items.length > 0 && (
        <div className="flex justify-center py-4">
          <button
            type="button"
            onClick={retry}
            className="text-sm text-plumb-mint hover:underline"
          >
            Couldn't load more. Try again.
          </button>
        </div>
      )}

      <IonInfiniteScroll
        threshold="200px"
        disabled={!hasMore || isLoading || Boolean(error)}
        onIonInfinite={handleLoadMore}
      >
        <IonInfiniteScrollContent
          loadingSpinner="bubbles"
          loadingText="Loading more..."
        />
      </IonInfiniteScroll>
    </div>
  );
}

export default CollectionFeed;