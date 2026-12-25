
import { useCallback, useEffect, useState } from "react";

import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router";
import { IonContent, useIonRouter } from "@ionic/react";

import ErrorBoundary from "../../ErrorBoundary";

import checkResult from "../../core/checkResult";
import grabId from "../../core/grabId";
import shortName from "../../core/shortName";
import styles from "../../styles/style";
import usePaginatedResource from "../../core/usePaginatedResource";

import {
  getStory,
} from "../../actions/StoryActions";

import {
  fetchCollectionProtected,
  getMyCollections,
} from "../../actions/CollectionActions";

import { useDialog } from "../../domain/usecases/useDialog";

import CreateCollectionForm from "../../components/collection/CreateCollectionForm";
import AddToItem from "../../components/collection/AddToItem";
import PaginatedList from "../../components/page/PaginatedList";
import EmptyState from "../../components/general/EmptyState";
import LoadingState from "../../components/LoadingState";
import Pill from "../../components/Pill";
import Paths from "../../core/paths";

const PAGE_SIZE = 8;

// --------------------------------------------------
// Helpers
// --------------------------------------------------

function getPlainText(value) {
  if (!value) return "";

  return String(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function isForbiddenError(error) {
  return (
    error?.status === 403 ||
    error?.statusCode === 403 ||
    error?.response?.status === 403
  );
}

// --------------------------------------------------
// Selected Item Preview
// --------------------------------------------------

function ItemPreview({ item, isStory }) {
  const title = shortName(item?.title, 60) || "Untitled";

  const description = getPlainText(item?.description);

  const shortDescription =
    description.length > 140
      ? `${description.slice(0, 140).trimEnd()}…`
      : description;

  return (
    <section
      aria-label="Selected item"
      className={`
        ${styles.addToCollection.card}
        ${styles.addToCollection.itemCard}
      `}
    >
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <p className={styles.addToCollection.itemType}>
            {isStory ? "Story" : "Room"}
          </p>

          <h2 className={styles.addToCollection.itemTitle}>
            {title}
          </h2>

          {shortDescription && (
            <p className={styles.addToCollection.itemDescription}>
              {shortDescription}
            </p>
          )}

          {isStory && item?.status && (
            <p className={styles.addToCollection.itemStatus}>
              {item.status}
            </p>
          )}
        </div>

        <span className={styles.addToCollection.itemBadge}>
          {isStory ? "Writing" : "Room"}
        </span>
      </div>
    </section>
  );
}

// --------------------------------------------------
// Section Header
// --------------------------------------------------

function CollectionHeader() {
  return (
    <div className="mb-3">
      <p className={styles.addToCollection.eyebrow}>
        Your Rooms
      </p>

      <h2 className={styles.addToCollection.sectionTitle}>
        Where should this go?
      </h2>

      <p className={styles.addToCollection.body}>
        Add it to one or more Rooms.
      </p>
    </div>
  );
}

// --------------------------------------------------
// Error States
// --------------------------------------------------

function NotFoundState({ isStory }) {
  const router = useIonRouter();

  return (
    <main className={styles.addToCollection.content}>
      <div className={styles.addToCollection.state}>
        <p className={styles.addToCollection.eyebrow}>
          {isStory ? "Story" : "Room"}
        </p>

        <h1 className={styles.addToCollection.stateHeading}>
          We couldn't find this {isStory ? "story" : "room"}
        </h1>

        <p className={styles.addToCollection.stateBody}>
          It may have been removed, or you may no longer
          have access to it.
        </p>

        <div className={styles.addToCollection.stateAction}>
          <Pill
            label="Go Back"
            onClick={() => router.goBack()}
          />
        </div>
      </div>
    </main>
  );
}

function NoPermissionUI() {
  const router = useIonRouter();

  return (
    <main className={styles.addToCollection.content}>
      <div className={styles.addToCollection.state}>
        <div className={styles.addToCollection.stateIcon}>
          <span aria-hidden="true" className="text-xl">
            ↗
          </span>
        </div>

        <p className={styles.addToCollection.eyebrow}>
          Rooms
        </p>

        <h1 className={styles.addToCollection.stateHeading}>
          You can't add this item
        </h1>

        <p className={styles.addToCollection.stateBody}>
          You don't currently have access to add this
          item to your Rooms.
        </p>

        <div className={styles.addToCollection.stateAction}>
          <Pill
            label="Go Back"
            onClick={() => router.goBack()}
          />
        </div>
      </div>
    </main>
  );
}

// --------------------------------------------------
// Main Component
// --------------------------------------------------

export default function AddItemToCollectionContainer() {
  const router = useIonRouter();
  const dispatch = useDispatch();

  const { id: routeId, type } = useParams();

  // Keep grabId as a fallback for existing navigation
  // paths that may not populate the route parameter.
  const id = routeId || grabId(location.pathname);

  const itemType = type || "story";
  const isStory = itemType === "story";
  const isCollection = itemType === "collection";
  const isSupported = isStory || isCollection;

  const pageInView = useSelector(
    (state) => state.pages.pageInView
  );

  const initialItem =
    isStory && String(pageInView?.id) === String(id)
      ? pageInView
      : null;

  const [item, setItem] = useState(initialItem);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");

  const { openDialog } = useDialog();

  // ------------------------------------------------
  // Destination Rooms
  // ------------------------------------------------

  const resource = usePaginatedResource({
    cacheKey: `add-item-${itemType}-${id}-collections`,
    fetcher: getMyCollections,
    search,
    enabled: Boolean(id && isSupported),
    infinite: true,
    pageSize: PAGE_SIZE,
  });

  // ------------------------------------------------
  // Load Source Item
  // ------------------------------------------------

  useEffect(() => {
    let cancelled = false;

    if (!id) {
      setItem(null);
      setError(new Error("Missing item id."));
      setLoading(false);

      return () => {
        cancelled = true;
      };
    }

    if (!isSupported) {
      setItem(null);
      setError(new Error(`Unsupported item type: ${itemType}`));
      setLoading(false);

      return () => {
        cancelled = true;
      };
    }

    const loadItem = async () => {
      setLoading(true);
      setError(null);

      try {
        const result = isStory
          ? await dispatch(getStory({ id }))
          : await dispatch(fetchCollectionProtected({ id }));

        if (cancelled) return;

        if (!result) {
          throw new Error(`Unable to load ${itemType}.`);
        }

         await checkResult(
          result,
          (payload) => {
            if (cancelled) return;

            const loadedItem = isStory
              ? payload?.story
              : payload?.collection || payload;

            if (!loadedItem?.id) {
              setItem(null);
              setError(new Error(`${isStory ? "Story" : "Room"} not found.`));
              return;
            }

            setItem(loadedItem);
          },
          (requestError) => {
            if (cancelled) return;

            setItem(null);
            setError(requestError);
          }
        );
      } catch (requestError) {
        if (cancelled) return;

        setItem(null);
        setError(requestError);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadItem();

    return () => {
      cancelled = true;
    };
  }, [dispatch, id, itemType, isStory, isSupported]);

  // ------------------------------------------------
  // Create a New Room
  // ------------------------------------------------

  const openCreateCollection = useCallback(() => {
    if (!item) return;

    openDialog({
      text: (
        <CreateCollectionForm
          initPages={isStory ? [item] : []}
          initCollections={isCollection ? [item] : []}
        />
      ),
    });
  }, [openDialog, item, isStory, isCollection]);

  // ------------------------------------------------
  // Render Destination Rooms
  // ------------------------------------------------

  const renderCollection = useCallback(
    (collection) => {
      if (!collection?.id || !item?.id) return null;

      // A Room cannot be added to itself.
      if (
        isCollection &&
        String(collection.id) === String(item.id)
      ) {
        return null;
      }

      return (
        <AddToItem
          key={collection.id}
          col={collection}
          item={item}
          itemType={itemType}
        />
      );
    },
    [item, itemType, isCollection]
  );

  // ------------------------------------------------
  // Loading
  // ------------------------------------------------

  if (loading) {
    return (
      <IonContent className={styles.pageShell.base}>
        <LoadingState />
      </IonContent>
    );
  }

  // ------------------------------------------------
  // Errors
  // ------------------------------------------------

  if (!item || error) {
    return (
      <IonContent className={styles.pageShell.base}>
        {isForbiddenError(error) ? (
          <NoPermissionUI />
        ) : (
          <NotFoundState isStory={isStory} />
        )}
      </IonContent>
    );
  }

  // ------------------------------------------------
  // Main View
  // ------------------------------------------------

  return (
    <IonContent fullscreen={true} scrollY={true}>
      <main className={[styles.pageShell.base,"pb-12 pt-2"].join(" ")}>
        <ErrorBoundary>
          {/* Header and Selected Item */}

          <div className={styles.pageShell.head}>
            <button
              type="button"
              onClick={() => router.goBack()}
              className={`${styles.addToCollection.backButton} mb-4`}
            >
              Back
            </button>

            <header className={styles.pageShell.head}>
              <div className="flex items-start justify-between gap-4 px-2">
                <div className="min-w-0">
                  <p className={styles.addToCollection.eyebrow}>
                    {isStory ? "Add Story to Rooms" : "Add Room to Rooms"}
                  </p>

                  <h1 className={styles.addToCollection.heading}>
                    Choose where this belongs
                  </h1>

                  <p className={`${styles.addToCollection.body} mb-4`}>
                    Add this {isStory ? "story" : "Room"} to
                    as many Rooms as you want.
                  </p>
                </div>
              </div>
            </header>

            <div className={styles.addToCollection.section}>
              <ItemPreview
                item={item}
                isStory={isStory}
              />
            </div>

            {/* Create Room */}

            <section
              aria-labelledby="create-room-heading"
              className={styles.addToCollection.section}
            >
              <div
                className={`
                  ${styles.pageShell.elevated}
                  ${styles.addToCollection.createRow}
                `}
              >
                <div className="min-w-0">
                  <h2
                    id="create-room-heading"
                    className={styles.addToCollection.createTitle}
                  >
                    Need somewhere new?
                  </h2>

                  <p className={styles.addToCollection.createDescription}>
                    Create a Room for this and other work.
                  </p>
                </div>
  <div className=" flex flex-row pl-2">
                <Pill
                  label="New Room"
                  onClick={openCreateCollection}
                  baseClass="mt-4  text-plumb-surface bg-plumb-mint rounded-full"
                />
                <div className="w-2"></div>
                      <Pill
                  label="View Room"
                  onClick={()=>{router.push(Paths.collection.createRoute(routeId))}}
                  baseClass="mt-4 text-plumb-surface bg-plumb-mint rounded-full"
                />
              </div>
          
                </div>
            </section>
          </div>

          {/* Existing Rooms */}

          <div className={styles.pageShell.body}>
            <section
              aria-labelledby="existing-rooms-heading"
              className={styles.pageShell.body}
            >
              <div id="existing-rooms-heading">
                <CollectionHeader />
              </div>

              {/* Search */}

              <label
                htmlFor="room-search"
                className="sr-only"
              >
                Search Rooms
              </label>

              <div className={styles.input.search.searchWrap}>
                <span
                  aria-hidden="true"
                  className={styles.input.search.searchLabel}
                >
                  Search
                </span>

                <input
                  id="room-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Room title..."
                  className={styles.input.search.input}
                />
              </div>

              {/* Room List */}

              <div className={`${styles.pageShell.base} mt-4`}>
                <PaginatedList
                  renderItem={renderCollection}
                  resource={resource}
                  className=""
                  emptyState={
                    <EmptyState
                      text={
                        search
                          ? "No matching Rooms."
                          : "No Rooms available yet."
                      }
                    />
                  }
                />
              </div>
            </section>
          </div>
        </ErrorBoundary>
      </main>
    </IonContent>
  );
}
