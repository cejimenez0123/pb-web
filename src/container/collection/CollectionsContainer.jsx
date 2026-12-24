
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useDispatch, useSelector } from "react-redux";
import {
  IonContent,
  useIonRouter,
  useIonViewWillEnter,
} from "@ionic/react";

import { getMyCollections } from "../../actions/CollectionActions";

import { useDialog } from "../../domain/usecases/useDialog";
import CreateCollectionForm from "../../components/collection/CreateCollectionForm.jsx";
import RoomPreview from "../../components/room/RoomPreview.jsx";

import styles from "../../styles/style.js";

const PAGE = "mx-auto";
const SECTION = "mt-12 sm:mt-16";

const EYEBROW =
  "text-xs font-semibold uppercase tracking-[0.16em] text-text-secondary";

export default function CollectionsContainer() {
  const dispatch = useDispatch();
  const router = useIonRouter();

  const { openDialog } = useDialog();

  const currentProfile = useSelector(
    (state) => state.users.currentProfile
  );

  const [createdRooms, setCreatedRooms] = useState([]);
  const [memberRooms, setMemberRooms] = useState([]);

  const [loadingCreated, setLoadingCreated] = useState(true);
  const [loadingMember, setLoadingMember] = useState(true);

  const [error, setError] = useState(null);

  // Prevent the initial Ionic lifecycle event from
  // duplicating the initial React effect request.
  const hasEnteredRef = useRef(false);

  // ----------------------------------------------------------
  // Load Rooms
  // ----------------------------------------------------------

  const loadRooms = useCallback(async () => {
    if (!currentProfile?.id) {
      setCreatedRooms([]);
      setMemberRooms([]);
      setLoadingCreated(false);
      setLoadingMember(false);
      setError(null);
      return;
    }

    setError(null);
    setLoadingCreated(true);
    setLoadingMember(true);

    try {
      const [createdResult, memberResult] = await Promise.all([
        dispatch(
          getMyCollections({
            skip: 0,
            take: 100,
            scope: "created",
          })
        ).unwrap(),

        dispatch(
          getMyCollections({
            skip: 0,
            take: 100,
            scope: "member",
          })
        ).unwrap(),
      ]);

      setCreatedRooms(
        Array.isArray(createdResult?.collections)
          ? createdResult.collections
          : []
      );

      setMemberRooms(
        Array.isArray(memberResult?.collections)
          ? memberResult.collections
          : []
      );
    } catch (err) {
      console.error("Failed to load Rooms:", err);

      setError(
        typeof err === "string"
          ? err
          : err?.message ||
              err?.error?.message ||
              "We couldn't load your Rooms."
      );
    } finally {
      setLoadingCreated(false);
      setLoadingMember(false);
    }
  }, [currentProfile?.id, dispatch]);

  // Initial load and profile changes.
  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  // Reload when returning to this Ionic page.
  useIonViewWillEnter(() => {
    if (hasEnteredRef.current) {
      loadRooms();
    }

    hasEnteredRef.current = true;
  }, [loadRooms]);

  // ----------------------------------------------------------
  // System spaces
  // ----------------------------------------------------------

  const systemRooms = useMemo(() => {
    const profileCollections =
      currentProfile?.profileToCollections ?? [];

    const allCollections = [
      ...createdRooms,
      ...profileCollections
        .map((item) => item?.collection)
        .filter(Boolean),
    ];

    const findByType = (type) =>
      allCollections.find(
        (collection) => collection?.type === type
      ) || null;

    return {
      home: findByType("home"),
      archive: findByType("archive"),
    };
  }, [createdRooms, currentProfile?.profileToCollections]);

  // System spaces are shown separately, not duplicated
  // in the user's created Rooms list.
  const personalRooms = useMemo(() => {
    return createdRooms.filter(
      (room) =>
        room?.type !== "home" &&
        room?.type !== "archive"
    );
  }, [createdRooms]);

  // ----------------------------------------------------------
  // Creation
  // ----------------------------------------------------------

  const handleCreate = useCallback(() => {
    openDialog({
      text: <CreateCollectionForm />,
      title: "Make a room",
      scrollY: false,
      breakpoint: 1,
    });
  }, [openDialog]);

  // ----------------------------------------------------------
  // Navigation
  // ----------------------------------------------------------

  const handleOpenRoom = useCallback(
    (room) => {
      if (!room?.id) return;

      router.push(
        `/collection/${room.id}`,
        "forward"
      );
    },
    [router]
  );

  // ----------------------------------------------------------
  // Render
  // ----------------------------------------------------------

  return (
    <IonContent scrollY={true} fullscreen>
      <main
        className={`${styles.pageShell.base} ${styles.pageShell.padded} ${styles.pageShell.scroll}`}
      >
        <div className={`${PAGE} pb-24 pt-10 sm:pt-14`}>

          {/* Intro */}

          <header>
            <p className={EYEBROW}>
              Your Rooms
            </p>

            <h1 className="mt-3 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
              Places for your work to live.
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-7 text-text-secondary dark:text-gray-300 sm:text-lg">
              Keep the things you return to, make
              spaces for other people, and decide
              what belongs together.
            </p>
          </header>

          {/* Error */}

          {error && (
            <div
              className="
                mt-8 rounded-2xl border
                border-red-200 bg-red-50 p-5
                text-sm text-red-800
                dark:border-red-900 dark:bg-red-950/30
                dark:text-red-200
              "
              role="alert"
            >
              <p>{error}</p>

              <button
                type="button"
                onClick={loadRooms}
                className="
                  mt-3 rounded-full border
                  border-red-300 px-4 py-2
                  font-medium transition
                  hover:bg-red-100
                  dark:border-red-800
                  dark:hover:bg-red-950
                "
              >
                Try again
              </button>
            </div>
          )}

          {/* System spaces */}

          <section className={SECTION}>
            <div className="mb-5">
              <p className={EYEBROW}>
                Your spaces
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <SystemRoomCard
                title="Home"
                description="What I want to encounter when I open Plumbum."
                disabled={!systemRooms.home?.id}
                onClick={() =>
                  handleOpenRoom(systemRooms.home)
                }
              />

              <SystemRoomCard
                title="Archive"
                description="Kept, but not in the way."
                disabled={!systemRooms.archive?.id}
                onClick={() =>
                  handleOpenRoom(systemRooms.archive)
                }
              />
            </div>
          </section>

          {/* Created Rooms */}

          <section className={SECTION}>
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className={EYEBROW}>
                  Collections you keep
                </p>

                <h2 className="mt-2 font-serif text-2xl sm:text-3xl">
                  Rooms you've made
                </h2>

                <p className="mt-2 max-w-xl text-sm leading-6 text-text-secondary dark:text-gray-400">
                  A Room can start with a few Stories
                  and become something else over time.
                </p>
              </div>

              <button
                type="button"
                onClick={handleCreate}
                className="
                  hidden shrink-0 rounded-full
                  bg-button-primary-bg px-5 py-3
                  text-sm font-semibold text-white
                  transition hover:bg-button-primary-hover
                  sm:block
                "
              >
                + New Room
              </button>
            </div>

            <div className="mt-6">
              {loadingCreated ? (
                <RoomGridSkeleton count={3} />
              ) : personalRooms.length > 0 ? (
                <RoomGrid
                  rooms={personalRooms}
                  router={router}
                />
              ) : (
                <EmptyRooms
                  message="Your Rooms will live here. Start with a collection of Stories, ideas, or anything you want to bring together."
                  buttonLabel="Make your first Room"
                  onClick={handleCreate}
                />
              )}
            </div>

            {/* Mobile creation button */}

            <button
              type="button"
              onClick={handleCreate}
              className="
                mt-4 flex w-[100%] items-center
                justify-center rounded-full
                border border-base-soft
                bg-transparent px-5 py-3
                text-sm font-semibold text-text-brand
                transition hover:bg-base-soft/10
                sm:hidden
              "
            >
              + New Room
            </button>
          </section>

          {/* Member Rooms */}

          <section className={SECTION}>
            <div>
              <p className={EYEBROW}>
                Rooms you were invited into
              </p>

              <h2 className="mt-2 font-serif text-2xl sm:text-3xl">
                Rooms with other people
              </h2>

              <p className="mt-2 max-w-xl text-sm leading-6 text-text-secondary dark:text-gray-400">
                Rooms where someone has given you a role.
              </p>
            </div>

            <div className="mt-6">
              {loadingMember ? (
                <RoomGridSkeleton count={3} />
              ) : memberRooms.length > 0 ? (
                <RoomGrid
                  rooms={memberRooms}
                  router={router}
                />
              ) : (
                <EmptyRooms
                  message="No shared Rooms yet. Workshops and collections you're invited to will show up here."
                />
              )}
            </div>
          </section>
        </div>
      </main>
    </IonContent>
  );
}

// ============================================================
// System Room Card
// ============================================================

function SystemRoomCard({
  title,
  description,
  onClick,
  disabled = false,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-disabled={disabled}
      className={`
        group w-[100%] text-left
        ${disabled ? "cursor-default" : "cursor-pointer"}
      `}
    >
      <article
        className={`
          min-h-[8.5rem] rounded-2xl
          border p-5 transition
          ${
            disabled
              ? "border-card-border bg-card-background/60 dark:border-gray-800 dark:bg-plumb-dark-surface/60"
              : "border-card-border bg-card-background hover:-translate-y-0.5 hover:border-base-soft hover:shadow-md dark:border-gray-700 dark:bg-plumb-dark-surface"
          }
        `}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-text-secondary">
            Space
          </span>

          {!disabled && (
            <span
              className="
                text-sm text-text-secondary
                opacity-0 transition
                group-hover:translate-x-1
                group-hover:opacity-100
              "
              aria-hidden="true"
            >
              →
            </span>
          )}
        </div>

        <h3 className="mt-4 font-serif text-xl text-text-primary dark:text-cream">
          {title}
        </h3>

        <p className="mt-1 max-w-sm text-sm leading-5 text-text-secondary dark:text-gray-400">
          {description}
        </p>
      </article>
    </button>
  );
}

// ============================================================
// Room Grid
// ============================================================

function RoomGrid({ rooms, router }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {rooms.map((room) => (
        <RoomPreview
          key={room.id}
          room={room}
          router={router}
        />
      ))}
    </div>
  );
}

// ============================================================
// Empty State
// ============================================================

function EmptyRooms({
  message,
  buttonLabel,
  onClick,
}) {
  return (
    <div
      className="
        rounded-2xl border border-dashed
        border-card-border py-10
        text-center dark:border-white/10
      "
    >
      <p className="mx-auto max-w-lg px-5 text-sm leading-6 text-text-secondary dark:text-gray-300">
        {message}
      </p>

      {buttonLabel && onClick && (
        <button
          type="button"
          onClick={onClick}
          className="
            mt-5 rounded-full
            border border-base-soft
            px-5 py-2.5 text-sm
            font-semibold text-text-brand
            transition hover:bg-base-soft/10
          "
        >
          {buttonLabel}
        </button>
      )}
    </div>
  );
}

// ============================================================
// Loading
// ============================================================

function RoomGridSkeleton({ count = 3 }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="
            min-h-[12rem] animate-pulse
            rounded-2xl border border-card-border
            bg-card-background p-5
            dark:border-gray-700
            dark:bg-plumb-dark-surface
          "
        >
          <div className="h-6 w-20 rounded-full bg-gray-200 dark:bg-gray-700" />

          <div className="mt-6 h-6 w-3/4 rounded bg-gray-200 dark:bg-gray-700" />

          <div className="mt-3 h-4 w-full rounded bg-gray-200 dark:bg-gray-700" />

          <div className="mt-2 h-4 w-2/3 rounded bg-gray-200 dark:bg-gray-700" />

          <div className="mt-8 h-3 w-24 rounded bg-gray-200 dark:bg-gray-700" />
        </div>
      ))}
    </div>
  );
}
