import formatStatus from "../core/formatStatus";
import styles from "../styles/style";
import FeaturedEventCard from "./events/FeaturedEventCard";
import EmptyState from "./general/EmptyState";
import SectionHeader from "./pieces/SectionHeader";

function OpenWorkSection({
  stories = [],
  hasRecentOpenStory,
  suggestedEvent,
  onWrite,
  onSelectStory,
  onSelectEvent,
}) {
  const hasStories = stories.length > 0;

  return (
    <section className={styles.work.section}>
      <SectionHeader
        title="Open Work"
        eyebrow="Still open"
        description="Drafts and fragments you're still finding your way through."
        onAction={onWrite}
      />

      {hasRecentOpenStory && hasStories ? (
        <WorkList
          stories={stories}
          onSelectStory={onSelectStory}
        />
      ) : suggestedEvent ? (
        <div className="mt-7">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-plumb-mintHover dark:text-plumb-mintLight">
            A little nudge
          </p>

          <p className="mb-5 max-w-xl text-sm leading-relaxed text-plumb-muted dark:text-plumb-darkMuted">
            Take yourself somewhere. There's always something out there;
            you don't need to wait for others.
          </p>

          <FeaturedEventCard
            event={suggestedEvent}
            onClick={() => onSelectEvent?.(suggestedEvent)}
          />
        </div>
      ) : hasStories ? (
        <WorkList
          stories={stories.slice(0, 3)}
          onSelectStory={onSelectStory}
        />
      ) : (
        <div className="mt-6">
          <EmptyState
            title="Nothing in progress just yet."
            description="Start with a line, a fragment, or whatever is on your mind."
            action="Start writing"
            onAction={onWrite}
          />
        </div>
      )}
    </section>
  );
}

function WorkList({ stories, onSelectStory }) {
  return (
    <div className={styles.work.list}>
      {stories.map((story) => (
        <WorkRow
          key={story.id}
          story={story}
          onClick={() => onSelectStory?.(story)}
        />
      ))}
    </div>
  );
}

function WorkRow({ story, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Open ${story?.title || "untitled story"}`}
      className={styles.work.row}
    >
      <span className="min-w-0">
        <span className={styles.work.title}>
          {story?.title || "Untitled"}
        </span>

        {story?.status && (
          <span className={`block ${styles.work.metadata}`}>
            {formatStatus(story.status)}
          </span>
        )}
      </span>

      <span aria-hidden="true" className={styles.work.arrow}>
        →
      </span>
    </button>
  );
}

export default OpenWorkSection;
