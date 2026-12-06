
import { useMemo, useState } from "react";

import styles from "../../styles/style";
import StoryCard from "./StoryCard";
import SectionHeader from "../pieces/SectionHeader";
import { useDialog } from "../../domain/usecases/useDialog";
import LoadingState from "../LoadingState";

const EMPTY_ARRAY = [];

const COLLECTION_TYPE_LABELS = {
  home: "Home",
  events: "Events",
  portfolio: "Portfolio",
  archive: "Archive",
  library: "Library",
  feedback: "Feedback",
  book: "Book",
};

/* -------------------------------------------------------
   Helpers
------------------------------------------------------- */

function getCollectionId(relationship) {
  return (
    relationship?.collectionId ||
    relationship?.collection?.id ||
    null
  );
}

function formatProfileCollectionType(type) {
  if (
    typeof type === "string" &&
    Object.prototype.hasOwnProperty.call(
      COLLECTION_TYPE_LABELS,
      type
    )
  ) {
    return COLLECTION_TYPE_LABELS[type];
  }

  return "Collection";
}

function matchesSearch(item, query) {
  if (!query) return true;
  if (!item) return false;

  const searchableText = [
    item.title,
    item.description,
    item.purpose,
    item.type,
    item.status,
  ]
    .filter(
      (value) =>
        typeof value === "string" ||
        typeof value === "number"
    )
    .join(" ")
    .toLowerCase();

  return searchableText.includes(query);
}

/* -------------------------------------------------------
   Dialog content
------------------------------------------------------- */

function AllItemsDialog({
  items = EMPTY_ARRAY,
  type,
  onSelect,
  onClose,
}) {
  const [search, setSearch] = useState("");

  const itemList = Array.isArray(items) ? items : EMPTY_ARRAY;

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();

    return itemList.filter(
      (item) => item && matchesSearch(item, query)
    );
  }, [itemList, search]);

  const isStories = type === "stories";

  return (
    <div className="bg-transparent">
      <div className="mb-5">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={`Search ${type}...`}
          aria-label={`Search ${type}`}
          className={styles.profile.mine.search}
        />
      </div>

      <div className="flex  flex-col gap-3  pb-4">
        {filteredItems.length > 0 ? (
          filteredItems.map((item, index) => (
            <div
              key={item.id || `${type}-${index}`}
            >
              {isStories ? (
                <StoryCard
                  story={item}
                  onSelect={(story) => {
                    onClose?.();
                    onSelect?.(story);
                  }}
                />
              ) : (
                <RoomCard
                  room={item}
                  onSelect={(room) => {
                    onClose?.();
                    onSelect?.(room);
                  }}
                />
              )}
            </div>
          ))
        ) : (
          <p className="py-8 text-center font-serif text-base text-soft/55 dark:text-cream/50">
            No {type} found.
          </p>
        )}
      </div>

      <p className="mt-3 border-t border-soft/10 pt-3 text-xs text-soft/45 dark:border-cream/10 dark:text-cream/40">
        {filteredItems.length}{" "}
        {filteredItems.length === 1 ? "result" : "results"}
      </p>
    </div>
  );
}

/* -------------------------------------------------------
   Profile collection pill
------------------------------------------------------- */

function ProfileCollectionPill({
  relationship,
  collection,
  onSelect,
}) {
  const collectionId = getCollectionId(relationship);

  if (!collectionId) return null;

  const title =
    relationship?.collection?.title ||
    collection?.title ||
    formatProfileCollectionType(relationship?.type);

  return (
    <button
      type="button"
      onClick={() =>
        onSelect?.({
          id: collectionId,
          title,
        })
      }
      className="
        inline-flex max-w-full items-center
        rounded-full bg-plumb-surface/70
        px-3.5 py-2 text-left text-xs
        font-medium text-plumb-muted
        transition-colors duration-200
        hover:bg-plumb-mint/15 hover:text-plumb-ink
        focus-visible:outline-none
        focus-visible:ring-2 focus-visible:ring-plumb-focus
        dark:bg-plumb-dark-surface
        dark:text-plumb-darkMuted
        dark:hover:bg-plumb-mintLight/10
        dark:hover:text-plumb-darkText
        motion-reduce:transition-none
      "
    >
      <span className="max-w-full truncate">{title}</span>
    </button>
  );
}

// function ProfileCollectionPill({
//   relationship,
//   collection,
//   onSelect,
// }) {
//   const collectionId = getCollectionId(relationship);

//   if (!collectionId) return null;

//   const title =
//     relationship?.collection?.title ||
//     collection?.title ||
//     formatProfileCollectionType(relationship?.type);

//   return (
//     <button
//       type="button"
//       onClick={() =>
//         onSelect?.({
//           id: collectionId,
//           title,
//         })
//       }
//       className="
//         inline-flex
//         max-w-full
//         items-center
//         gap-2
//         rounded-full
//         border
//         border-soft/15
//         px-3
//         py-1.5
//         text-left
//         text-xs
//         text-soft/70
//         transition-colors
//         hover:bg-soft/5
//         dark:border-cream/10
//         dark:text-cream/65
//         dark:hover:bg-cream/5
//       "
//     >
//       <span className="truncate">{title}</span>
//     </button>
//   );
// }

/* -------------------------------------------------------
   Room card
------------------------------------------------------- */

function RoomCard({ room, onSelect }) {
  if (!room) return null;

  return (
    <button
      type="button"
      onClick={() => onSelect?.(room)}
      className="
        group
        flex
        w-[100%]
        min-w-0
        items-center
        gap-4
        rounded-2xl
        border
        border-soft/15
        bg-plumb-canvas
        p-5
        text-left
        transition-colors
        hover:bg-soft/5
        focus-visible:outline-none
        focus-visible:ring-2
        focus-visible:ring-plumb-mint
        dark:border-plumb-surface
        dark:bg-transparent
        dark:hover:border-plumb-mintLight
      "
    >
      <div
        className="
          flex
          h-12
          w-12
          shrink-0
          items-center
          justify-center
          rounded-xl
          bg-soft/10
          text-soft
          dark:bg-transparent
          dark:text-cream
        "
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="h-6 w-6"
          aria-hidden="true"
        >
          <path
            d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2h6.5A2.5 2.5 0 0 1 21 9.5v8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5v-10Z"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="truncate font-serif text-lg font-bold text-soft dark:text-cream">
          {room.title || "Untitled room"}
        </h3>

        <p className="mt-1 truncate text-sm text-soft/55 dark:text-cream/50">
          {room.purpose || "Writing space"}
        </p>
      </div>

      <span
        aria-hidden="true"
        className="
          shrink-0
          text-xl
          text-soft/40
          transition-transform
          group-hover:translate-x-1
          dark:text-cream/40
        "
      >
        →
      </span>
    </button>
  );
}

/* -------------------------------------------------------
   Loading state
------------------------------------------------------- */



/* -------------------------------------------------------
   Writer landing
------------------------------------------------------- */

export default function WriteLanding({
  stories = EMPTY_ARRAY,
  rooms = EMPTY_ARRAY,
  profileCollections = EMPTY_ARRAY,
  storiesLoading = false,
  roomsLoading = false,
  search = "",
  onSearch,
  onBegin,
  onSelectStory,
  onSelectRoom,
}) {
  const { openDialog, closeDialog } = useDialog();

  /* -----------------------------------------------------
     Normalize inputs
  ----------------------------------------------------- */

  const storyList = Array.isArray(stories)
    ? stories
    : EMPTY_ARRAY;

  const allRooms = Array.isArray(rooms)
    ? rooms
    : EMPTY_ARRAY;

  const relationships = Array.isArray(profileCollections)
    ? profileCollections
    : EMPTY_ARRAY;

  const searchValue =
    typeof search === "string" ? search : "";

  const normalizedSearch = searchValue.trim().toLowerCase();

  const hasSearch = normalizedSearch.length > 0;

  /* -----------------------------------------------------
     Index profile collections
  ----------------------------------------------------- */

  const profileCollectionIds = useMemo(
    () =>
      new Set(
        relationships
          .map(getCollectionId)
          .filter(Boolean)
          .map(String)
      ),
    [relationships]
  );

  /* -----------------------------------------------------
     Index rooms by ID
  ----------------------------------------------------- */

  const roomsById = useMemo(
    () =>
      new Map(
        allRooms
          .filter((room) => room?.id)
          .map((room) => [String(room.id), room])
      ),
    [allRooms]
  );

  /* -----------------------------------------------------
     Exclude profile collections from regular rooms
  ----------------------------------------------------- */

  const roomList = useMemo(
    () =>
      allRooms.filter(
        (room) =>
          room?.id &&
          !profileCollectionIds.has(String(room.id))
      ),
    [allRooms, profileCollectionIds]
  );

  /* -----------------------------------------------------
     Resolve profile collection details
  ----------------------------------------------------- */

  const visibleProfileCollections = useMemo(
    () =>
      relationships
        .filter((relationship) => getCollectionId(relationship))
        .map((relationship) => {
          const collectionId = String(
            getCollectionId(relationship)
          );

          return {
            relationship,
            collection:
              relationship?.collection ||
              roomsById.get(collectionId) ||
              null,
          };
        }),
    [relationships, roomsById]
  );

  /* -----------------------------------------------------
     Main page filtering
  ----------------------------------------------------- */

  const visibleStories = useMemo(
    () =>
      storyList.filter(
        (story) => story && matchesSearch(story, normalizedSearch)
      ),
    [storyList, normalizedSearch]
  )

  const visibleRooms = useMemo(
    () =>
      roomList.filter(
        (room) => matchesSearch(room, normalizedSearch)
      ),
    [roomList, normalizedSearch]
  );

  const visibleCollections = useMemo(
    () =>
      visibleProfileCollections.filter(
        ({ relationship, collection }) =>
          matchesSearch(
            {
              title:
                relationship?.collection?.title ||
                collection?.title ||
                formatProfileCollectionType(relationship?.type),
              type: relationship?.type,
            },
            normalizedSearch
          )
      ),
    [visibleProfileCollections, normalizedSearch]
  );

  /* -----------------------------------------------------
     Preview limits
  ----------------------------------------------------- */

  const previewStories = visibleStories.slice(0, 4);
  const previewRooms = visibleRooms.slice(0, 4);

  const hasResults =
    visibleStories.length > 0 ||
    visibleRooms.length > 0 ||
    visibleCollections.length > 0;

  /* -----------------------------------------------------
     Dialog actions
  ----------------------------------------------------- */

  const handleShowAllStories = () => {
    openDialog({
      title: "All your stories",
         
      text: (
        <AllItemsDialog
          items={visibleStories}
          type="stories"
          onSelect={onSelectStory}
          onClose={closeDialog}
        />
      ),
      disagreeText: "Close",
    });
  };

  const handleShowAllRooms = () => {
    openDialog({
      title: "All your rooms",

      text: (
        <AllItemsDialog
          items={visibleRooms}
          type="rooms"
          onSelect={onSelectRoom}
          onClose={closeDialog}
        />
      ),
      disagreeText: "Close",
    });
  };

  /* -----------------------------------------------------
     Render
  ----------------------------------------------------- */

  return (
    <div className="w-[100%]">
      <div
        className="
          mx-auto
          w-[100%]
          max-w-5xl
          px-6
          py-16
          sm:px-10
          sm:py-20
          lg:px-12
          lg:py-24
        "
      >
        {/* Introduction */}

        <header className="max-w-3xl">
          <p className="text-sm uppercase tracking-[0.12em] text-soft/75 dark:text-cream/65">
            Write
          </p>

          <h1 className="mt-5 max-w-2xl font-serif text-[2.75rem] font-bold leading-[1.02] tracking-tight sm:text-[4rem] lg:text-[4.5rem]">
            What are you working on?
          </h1>

          <p className="mt-6 max-w-xl font-serif text-lg leading-relaxed text-soft/65 dark:text-cream/65 sm:text-xl">
            Start something new, or return to something already taking shape.
          </p>
        </header>

        {/* New writing */}

<div className="mt-9">
  <button
    type="button"
    onClick={onBegin}
    className="
      inline-flex min-h-12 items-center justify-center
      rounded-full border border-plumb-mint
      bg-plumb-mint px-6 py-3
      text-sm font-medium text-white
      shadow-sm
      transition-all duration-200
      hover:-translate-y-0.5 hover:shadow-md
      focus-visible:outline-none
      focus-visible:ring-2 focus-visible:ring-plumb-focus
      focus-visible:ring-offset-2
      dark:border-plumb-mintLight
      dark:bg-plumb-mintLight
      dark:text-plumb-dark-paper
      dark:focus-visible:ring-offset-plumb-dark-surface
      motion-reduce:transform-none
      motion-reduce:transition-none
    "
  >
    Begin something new
    <span aria-hidden="true" className="ml-3">→</span>
  </button>
</div>

        {/* <div className="mt-8 ">
          <div
            type="button"
            onClick={onBegin}
            className={[
              styles.button.base,
              styles.button.primary,"  border-1 border w-0 dark:border-plumb-mintLigh "
            ].join(" ")}
          >
            Begin something new
          </div>
        </div> */}

        {/* Workspace */}

      <section className={[styles.pageShell.body, "mt-16 sm:mt-24"].join(" ")}>
     <div className="flex flex-col gap-6 pb-2">
            <SectionHeader
              eyebrow="Your workspace"
              title="Pick up where you left off"
            />

            <label className="block w-[100%] sm:max-w-md">
              <span className="sr-only">
                Search rooms and writing
              </span>

              <input
                id="story-search"
                type="search"
                value={searchValue}
                onChange={(event) =>
                  onSearch?.(event.target.value)
                }
                placeholder="Search rooms and writing..."
                className={styles.profile.mine.search}
              />
            </label>
          </div>
<div className="mt-12 flex flex-col gap-14 sm:gap-16">

            {/* Profile collections */}

            {visibleCollections.length > 0 && (
              <section className={styles.pageShell.body}>
                <div className="mb-4">
                  <SectionHeader
                    eyebrow="Your profile"
                    title=""
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {visibleCollections.map(
                    ({ relationship, collection }, index) => (
                      <ProfileCollectionPill
                        key={
                          relationship.id ||
                          `${getCollectionId(relationship)}-${index}`
                        }
                        relationship={relationship}
                        collection={collection}
                        onSelect={onSelectRoom}
                      />
                    )
                  )}
                </div>
              </section>
            )}

            {/* Rooms */}

         
            {/* Stories */}

            <section>
              <div className="mb-5">
                <SectionHeader
                  eyebrow="Your writing"
                  title="Stories and drafts"
                />
              </div>

              {storiesLoading && storyList.length === 0 ? (
                <LoadingState />
              ) : previewStories.length > 0 ? (
                <div className="flex w-[100%] flex-col gap-3">
                  {previewStories.map((story, index) => (
                    <StoryCard
                      key={story.id || `story-${index}`}
                      story={story}
                      onSelect={onSelectStory}
                    />
                  ))}
                </div>
              ) : (
                <div className="py-4">
                  <p className="font-serif text-base text-soft/55 dark:text-cream/50">
                    {hasSearch
                      ? "No writing matches your search."
                      : "Your writing will appear here."}
                  </p>

                  {!hasSearch && (
                    <button
                      type="button"
                      onClick={onBegin}
                      className="mt-4 text-sm text-soft underline underline-offset-4 dark:text-cream"
                    >
                      Start a new piece
                    </button>
                  )}
                </div>
              )}

              {visibleStories.length > 4 && (
                <div className="mt-6 flex justify-center">
                  <button
                    type="button"
                    onClick={handleShowAllStories}
                    className="
                      inline-flex
                      items-center
                      gap-2
                      rounded-full
                      border
                      border-soft/15
                      px-5
                      py-3
                      text-sm
                      font-medium
                      text-soft
                      transition-colors
                      hover:bg-soft/5
                      dark:border-cream/15
                      dark:text-cream
                      dark:hover:bg-cream/5
                    "
                  >
                    See all stories

                    <span className="text-soft/50 dark:text-cream/50">
                      ({visibleStories.length})
                    </span>

                    <span aria-hidden="true">→</span>
                  </button>
                </div>
              )}
            </section>
               <section>
              <div className="mb-5">
                <SectionHeader
                  eyebrow="Your spaces"
                  title="Rooms"
                />
              </div>

              {roomsLoading && roomList.length === 0 ? (
                <LoadingState />
              ) : previewRooms.length > 0 ? (
               <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {previewRooms.map((room, index) => (
                    <RoomCard
                      key={room.id || `room-${index}`}
                      room={room}
                      onSelect={onSelectRoom}
                    />
                  ))}
                </div>
              ) : (
                <p className="py-4 font-serif text-base text-soft/55 dark:text-cream/50">
                  {hasSearch
                    ? "No rooms match your search."
                    : "Your rooms will appear here."}
                </p>
              )}

              {visibleRooms.length > 4 && (
                <div className="mt-6 flex justify-center">
                  <button
                    type="button"
                    onClick={handleShowAllRooms}
                    className="
                      inline-flex
                      items-center
                      gap-2
                      rounded-full
                      border
                      border-soft/15
                      px-5
                      py-3
                      text-sm
                      font-medium
                      text-soft
                      transition-colors
                      hover:bg-soft/5
                      dark:border-cream/15
                      dark:text-cream
                      dark:hover:bg-cream/5
                    "
                  >
                    See all rooms

                    <span className="text-soft/50 dark:text-cream/50">
                      ({visibleRooms.length})
                    </span>

                    <span aria-hidden="true">→</span>
                  </button>
                </div>
              )}
            </section>

          </div>

          {/* Global empty search state */}

          {!hasResults &&
            !storiesLoading &&
            !roomsLoading &&
            hasSearch && (
             <div className="mt-10 pt-2">
                <p className="font-serif text-lg text-soft/65 dark:text-cream/65">
                  Nothing found for “{searchValue}”.
                </p>

                <button
                  type="button"
                  onClick={() => onSearch?.("")}
                  className="mt-4 text-sm text-soft underline underline-offset-4 dark:text-cream"
                >
                  Clear search
                </button>
              </div>
            )}
        </section>
      </div>
    </div>
  );
}
