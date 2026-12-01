
import { useCallback, useEffect, useMemo, useRef } from "react";
import { useDispatch } from "react-redux";
import { IonContent } from "@ionic/react";

import {
  fetchNotifcations,
  markNotificationsRead,
} from "../../actions/ProfileActions";

import NotificationItem from "../../components/profile/NotificationItem";
import SectionHeader from "../../components/pieces/SectionHeader";
import styles from "../../styles/style";
import usePaginatedResource from "../../core/usePaginatedResource";
import { resetKey } from "../../actions/PageActions";

const SECTION = styles.pageShell.body;

export default function NotificationContainer({ currentProfile }) {
  const dispatch = useDispatch();
  const markedReadForProfile = useRef(null);
const key = `notifications:${currentProfile?.id}`
  const {
    items = [],
    loading,
    hasMore,
    page,
    setPage,
    totalCount = 0,
    error,
    retry,
    fetchPage,
  } = usePaginatedResource({
    cacheKey: key,
    fetcher: fetchNotifcations,
    pageSize: 10,
    enabled: Boolean(currentProfile?.id),
    infinite: true,
  });

  // Reset the read marker when the active profile changes.
  useEffect(() => {
    markedReadForProfile.current = null;
  }, [currentProfile?.id]);

  // Mark activity as read after the first page has loaded.
  // Pending access requests remain unresolved and should still show as pending.
  useEffect(() => {
    if (
      !currentProfile?.id ||
      loading ||
      totalCount === 0 ||
      markedReadForProfile.current === currentProfile.id
    ) {
      return;
    }

    markedReadForProfile.current = currentProfile.id;

    dispatch(markNotificationsRead()).catch(() => {
      // The notifications can still be viewed if marking read fails.
      markedReadForProfile.current = null;
    });
  }, [currentProfile?.id, dispatch, loading, totalCount]);

  const { requests, activity } = useMemo(() => {
    const validItems = items.filter(Boolean);

    return {
      requests: validItems.filter(
        (item) => item.type === "accessRequest"
      ),
      activity: validItems.filter(
        (item) => item.type !== "accessRequest"
      ),
    };
  }, [items]);

  const { todayItems, olderItems } = useMemo(() => {
    const today = new Date();

    const todayItems = [];
    const olderItems = [];

    activity.forEach((item) => {
      const date = new Date(
        item.date || item.item?.created || item.created || 0
      );

      if (
        !Number.isNaN(date.getTime()) &&
        date.toDateString() === today.toDateString()
      ) {
        todayItems.push(item);
      } else {
        olderItems.push(item);
      }
    });

    return { todayItems, olderItems };
  }, [activity]);

  // After a request is approved or declined, refresh the first page.
  // This also resets the visible pagination so stale cached pages
  // aren't displayed alongside the updated request list.
const handleRequestHandled = useCallback(async () => {
  dispatch(resetKey({ key }));
  setPage(1);

  await fetchPage(1, true);
}, [dispatch, key, setPage, fetchPage]);
  const getItemKey = (item, index) =>
    item.itemId ||
    item.request?.id ||
    item.item?.id ||
    item.collection?.id ||
    `${item.type || "notification"}-${index}`;

  const cardList = "flex flex-col gap-3";

  const hasError = Boolean(error);

  return (
    <IonContent fullscreen={true} scrollY={true}>
      <main
        className={[
          styles.pageShell.base,
          styles.pageShell.scroll,
          styles.pageShell.native,
        ].join(" ")}
      >
        <div className={`${SECTION} ${styles.pageShell.padded}`}>
          {requests.length > 0 && (
            <section className="mb-8">
              <SectionHeader title="Requests" />

              <div className={cardList}>
                {requests.map((item, index) => (
                  <NotificationItem
                    key={getItemKey(item, index)}
                    item={item}
                    onRequestHandled={handleRequestHandled}
                  />
                ))}
              </div>
            </section>
          )}

          {activity.length > 0 && (
            <section className="mb-8">
              <SectionHeader title="Activity" />

              {todayItems.length > 0 && (
                <div className="mb-6">
                  <h3 className={`${styles.pageShell.sectionLabel} mb-3`}>
                    Today
                  </h3>

                  <div className={cardList}>
                    {todayItems.map((item, index) => (
                      <NotificationItem
                        key={getItemKey(item, index)}
                        item={item}
                      />
                    ))}
                  </div>
                </div>
              )}

              {olderItems.length > 0 && (
                <div>
                  <h3 className={`${styles.pageShell.sectionLabel} mb-3`}>
                    Earlier
                  </h3>

                  <div className={cardList}>
                    {olderItems.map((item, index) => (
                      <NotificationItem
                        key={getItemKey(item, index)}
                        item={item}
                      />
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {hasMore && (
            <div className="flex justify-center py-6">
              <button
                type="button"
                onClick={() => setPage(page + 1)}
                disabled={loading}
                className="rounded-full border border-plumb-border dark:border-plumb-darkBorder px-5 py-2 text-sm font-semibold text-plumb-ink dark:text-plumb-darkText disabled:opacity-50"
              >
                {loading ? "Loading..." : "Load more"}
              </button>
            </div>
          )}

          {!loading && hasError && (
            <div
              role="alert"
              className={`${styles.pageShell.elevated} mt-6 text-center`}
            >
              <p className="text-plumb-ink dark:text-plumb-darkText">
                Unable to load notifications.
              </p>

              <button
                type="button"
                onClick={retry}
                className="mt-3 rounded-full border border-plumb-border dark:border-plumb-darkBorder px-4 py-2 text-sm font-semibold text-plumb-ink dark:text-plumb-darkText focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-plumb-mint"
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !hasError && totalCount === 0 && (
            <div className="mx-auto mt-12 max-w-md px-4 text-center">
              <h3 className="text-lg font-semibold text-plumb-ink dark:text-plumb-darkText">
                You're all caught up
              </h3>

              <p className="mt-2 text-sm text-plumb-muted dark:text-plumb-darkMuted">
                No requests or activity to show right now.
              </p>
            </div>
          )}
        </div>
      </main>
    </IonContent>
  );
}
