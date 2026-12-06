
import PaginatedList from "../page/PaginatedList";
import Paths from "../../core/paths";
import shortName from "../../core/shortName";
import EmptyState from "../general/EmptyState";
import styles from "../../styles/style";

export default function EventsSection({
  id,
  router,
  searchInput,
  setSearchInput,
  setSearch,
  resource,
  debouncedSearch,
}) {
  const collectionId = id;

  return (
    <section aria-labelledby="events-heading">
      <div className={styles.profile.mine.sectionHeader}>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2
              id="events-heading"
              className={styles.profile.mine.sectionTitle}
            >
              Events
            </h2>

            {collectionId && (
              <button
                type="button"
                onClick={() =>
                  router.push(
                    Paths.collection.createRoute(collectionId)
                  )
                }
                aria-label="View Events collection"
                className="
                  text-plumb-ink/50
                  hover:text-plumb-mint
                  dark:text-plumb-darkText/50
                  dark:hover:text-plumb-mint
                  transition-colors
                "
              >
                <span aria-hidden="true">↗</span>
              </button>
            )}
          </div>

          <p className={styles.profile.mine.sectionDescription}>
            Where you meet the world
          </p>
        </div>

        <label className="w-full sm:max-w-[18rem]">
          <span className="sr-only">
            Search events
          </span>

          <input
            type="search"
            value={searchInput}
            onChange={(e) => {
              const value = e.target.value;
              setSearchInput(value);
              setSearch(value);
            }}
            placeholder="Search events"
            className={styles.profile.mine.search}
          />
        </label>
      </div>

      <div className="mt-8">
        <PaginatedList
          resource={resource}
          emptyState={
            <EmptyState
              text={
                debouncedSearch
                  ? "No matching events."
                  : "No events yet."
              }
            />
          }
          renderItem={(item) => (
            <EventListItem
              key={item.id}
              item={item}
              router={router}
            />
          )}
        />
      </div>
    </section>
  );
}

function EventListItem({ item, router }) {
  const collection = item?.collection;

  if (!collection) return null;

  const stories = Array.isArray(collection.storyIdList)
    ? collection.storyIdList
    : [];

  return (
    <article
      className="
        w-[100%]
        border-b border-plumb-border
        py-6 first:pt-0
        dark:border-plumb-darkBorder
      "
    >
      {stories.length > 0 ? (
        <div className="space-y-2">
          {stories.map((entry) => {
            const story = entry?.story;

            if (!story?.id) return null;

            const title =
              story.title?.trim() || "Untitled";

            return (
              <button
                key={story.id}
                type="button"
                onClick={() =>
                  router.push(
                    Paths.page.createRoute(story.id)
                  )
                }
                className="
                  group
                  flex
                  w-[100%]
                  items-start
                  justify-between
                  gap-4
                  border-b
                  border-plumb-border/70
                  py-3
                  text-left
                  last:border-b-0
                  dark:border-plumb-darkBorder
                  focus-visible:outline
                  focus-visible:outline-2
                  focus-visible:outline-plumb-focus
                  focus-visible:outline-offset-2
                  rounded-sm
                "
              >
                <div className="min-w-0">
                  <p
                    className="
                      font-serif
                      text-base
                      leading-snug
                      text-plumb-ink
                      transition-colors
                      group-hover:text-emerald-800
                      dark:text-plumb-darkText
                      dark:group-hover:text-plumb-mint
                    "
                  >
                    {title}
                  </p>

                  {story.description?.trim() && (
                    <p
                      className="
                        mt-1
                        text-sm
                        leading-relaxed
                        text-plumb-muted
                        dark:text-plumb-darkMuted
                      "
                    >
                      {shortName(story.description, 80)}
                    </p>
                  )}
                </div>

                <span
                  aria-hidden="true"
                  className="
                    shrink-0
                    pt-0.5
                    text-base
                    text-plumb-subtle
                    transition-all
                    group-hover:translate-x-1
                    group-hover:text-plumb-mint
                  "
                >
                  →
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <p
          className="
            ml-4 mt-4
            text-sm italic
            text-plumb-muted
            dark:text-plumb-darkMuted
            sm:ml-5
          "
        >
          No stories in this event yet.
        </p>
      )}
    </article>
  );
}

