
import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  IonContent,
  useIonRouter,
  useIonViewWillEnter,
} from "@ionic/react";
import { Capacitor } from "@capacitor/core";

import { useAlert } from "../../core/useAlert.jsx";
import AlertType from "../../core/AlertType.js";

import ErrorBoundary from "../../ErrorBoundary";

import {
  addCollectionListToCollection,
  deleteCollectionFromCollection,
  fetchCollection,
  fetchCollectionFeed,
  fetchCollectionProtected,
} from "../../actions/CollectionActions";

import {
  deleteCollectionRole,
  postCollectionRole,
} from "../../actions/RoleActions";

import { postCollectionHistory } from "../../actions/HistoryActions.js";

import { RoleType } from "../../core/constants";
import Paths from "../../core/paths.js";
import checkResult from "../../core/checkResult.js";
import computePermissions from "../../core/computePermissions.jsx";
import useScrollTracking from "../../core/useScrollTracking.jsx";
import grabId from "../../core/grabId.jsx";

import styles from "../../styles/style.js";

import TabBar from "../../components/TabBar.jsx";
import PlumbHead from "../head.jsx";
import PlumbButton from "../../components/profile/FollowButton.jsx";
import MemberTab from "../../components/room/MemberTab.jsx";
import RoomSectionHeading from "../../components/room/RoomSectionHeading.jsx";
import CollectionFeed from "../../components/collection/CollectionFeed.jsx";

// ---------------------------------------------------------
// Layout
// ---------------------------------------------------------

const TABS = {
  INSIDE: "inside",
  MEMBERS: "members",
  ABOUT: "about",
};

const tabs = [
  { key: TABS.INSIDE, label: "inside" },
  { key: TABS.MEMBERS, label: "members" },
  { key: TABS.ABOUT, label: "about" },
];

const BUTTON = styles.button.base;

const SECONDARY_BUTTON =
  `${styles.button.secondary} px-6 py-3 ${BUTTON}`;

const PRIMARY_BUTTON =
  `${styles.button.primary} px-6 py-3 ${BUTTON}`;

const COLLECTION_CONFIG = {
  getOwnerId: (collection) => collection.profileId,
  getAccessList: (collection) => collection.roles ?? [],
  getAccessRole: (entry) => entry.role,
  isPrivate: (collection) => collection.isPrivate,
  isOpen: (collection) => collection.isOpenCollaboration,

  canWriteRoles: [
    RoleType.writer,
    RoleType.editor,
  ],

  canEditRoles: [
    RoleType.editor,
  ],
};

// ---------------------------------------------------------
// Main page
// ---------------------------------------------------------

export default function CollectionContainer() {
  const dispatch = useDispatch();
  const router = useIonRouter();
  const { showAlert } = useAlert();

  const pathname = router.routeInfo?.pathname ?? "";
  const id = grabId(pathname);

  const isNative = Capacitor.isNativePlatform();

  const currentProfile = useSelector(
    (state) => state.users.currentProfile
  );

  const collection = useSelector(
    (state) => state.books.collectionInView
  );

  const [tab, setTab] = useState(TABS.INSIDE);
  const [bookmarkLoading, setBookmarkLoading] = useState(false);

  const actionLock = useRef(false);
  const bookmarkLock = useRef(false);
  const sentHistoryRef = useRef(null);
const collectionFeedRefreshRef = useRef(null);
  // -------------------------------------------------------
  // Current collection
  // -------------------------------------------------------

  // Never display a previously viewed room as the current room.
  // If Redux already has this room, render it immediately.
  const isCurrentCollection = Boolean(
    id &&
    collection?.id != null &&
    String(collection.id) === String(id)
  );

  // -------------------------------------------------------
  // Fetch fresh data whenever this view is entered.
  //
  // This does not control rendering or clear existing Redux data.
  // Cached matching data remains visible while the request runs.
  // -------------------------------------------------------

// useIonViewWillEnter(() => {
//   if (!id) return;

//   dispatch(
//     currentProfile?.id
//       ? fetchCollectionProtected({ id })
//       : fetchCollection({ id })
//   );
// }, [id, currentProfile?.id, dispatch]);
useIonViewWillEnter(() => {
  if (!id) return;

  dispatch(
    currentProfile?.id
      ? fetchCollectionProtected({ id })
      : fetchCollection({ id })
  );

  // Refresh the feed when returning to this room.
  collectionFeedRefreshRef.current?.();
}, [id, currentProfile?.id, dispatch]);
  // -------------------------------------------------------
  // Permissions
  // -------------------------------------------------------

  const permissions = isCurrentCollection
    ? computePermissions(
        collection,
        currentProfile,
        COLLECTION_CONFIG
      )
    : {};

  const canSee = Boolean(permissions.canSee);
  const canAdd = Boolean(permissions.canAdd);
  const canEdit = Boolean(permissions.canEdit);
  const role = permissions.role;

  const following = Boolean(role);

  // -------------------------------------------------------
  // Home / Archive system collections
  // -------------------------------------------------------

  const profileCollections =
    currentProfile?.profileToCollections ?? [];

  const homeCol =
    profileCollections.find(
      (item) => item.type === "home"
    )?.collection ?? null;

  const archiveCol =
    profileCollections.find(
      (item) => item.type === "archive"
    )?.collection ?? null;

  const homeRelationship = isCurrentCollection && homeCol?.id
    ? collection.parentCollections?.find(
        (item) =>
          String(item.parentCollectionId) ===
          String(homeCol.id)
      )
    : null;

  const archiveRelationship = isCurrentCollection && archiveCol?.id
    ? collection.parentCollections?.find(
        (item) =>
          String(item.parentCollectionId) ===
          String(archiveCol.id)
      )
    : null;

  const isBookmarked = Boolean(homeRelationship);
  const isArchived = Boolean(archiveRelationship);

  // -------------------------------------------------------
  // Collection history
  // -------------------------------------------------------

  useEffect(() => {
    if (
      !currentProfile?.id ||
      !isCurrentCollection ||
      !collection?.id
    ) {
      return;
    }

    const historyKey =
      `${currentProfile.id}:${collection.id}`;

    if (sentHistoryRef.current === historyKey) return;

    sentHistoryRef.current = historyKey;

    dispatch(
      postCollectionHistory({
        profile: currentProfile,
        collection,
      })
    );
  }, [
    currentProfile?.id,
    collection,
    isCurrentCollection,
    dispatch,
  ]);

  // -------------------------------------------------------
  // Scroll tracking
  // -------------------------------------------------------

  useScrollTracking({
    contentType: "collection",
    contentId: isCurrentCollection
      ? collection.id
      : undefined,
    authorId: isCurrentCollection
      ? collection.profileId
      : undefined,
    enableCompletion: false,
  });

  // -------------------------------------------------------
  // Follow / unfollow
  // -------------------------------------------------------

  const handleFollow = async () => {
    if (actionLock.current) return;

    if (!currentProfile || !isCurrentCollection) {
      showAlert({
        message: "Please sign in.",
        type: AlertType.error,
      });
      return;
    }

    actionLock.current = true;

    try {
      let followRole =
        collection.followersAre ?? RoleType.commenter;

      if (
        String(currentProfile.id) ===
        String(collection.profileId)
      ) {
        followRole = RoleType.editor;
      }

      const result = await dispatch(
        postCollectionRole({
          type: followRole,
          profileId: currentProfile.id,
          collectionId: collection.id,
        })
      );

      checkResult(
        result,
        () => {
          showAlert({
            message: "You are now following this room.",
            type: AlertType.success,
          });
        },
        (error) => {
          showAlert({
            message:
              error?.message ||
              error ||
              "Unable to follow this room.",
            type: AlertType.error,
          });
        }
      );
    } catch (error) {
      showAlert({
        message:
          error?.message ||
          "Unable to follow this room.",
        type: AlertType.error,
      });
    } finally {
      actionLock.current = false;
    }
  };

  const handleUnfollow = async () => {
    if (actionLock.current) return;

    if (
      String(currentProfile?.id) ===
      String(collection?.profileId)
    ) {
      showAlert({
        message: "You cannot unfollow your own room.",
        type: AlertType.error,
      });
      return;
    }

    if (!currentProfile || !role || !isCurrentCollection) {
      showAlert({
        message: "Please sign in.",
        type: AlertType.error,
      });
      return;
    }

    actionLock.current = true;

    try {
      const result = await dispatch(
        deleteCollectionRole({
          id: collection.id,
          role,
        })
      );

      checkResult(
        result,
        () => {
          showAlert({
            message: "Unfollowed room.",
            type: AlertType.success,
          });
        },
        (error) => {
          showAlert({
            message:
              error?.message ||
              error ||
              "Unable to unfollow this room.",
            type: AlertType.error,
          });
        }
      );
    } catch (error) {
      showAlert({
        message:
          error?.message ||
          "Unable to unfollow this room.",
        type: AlertType.error,
      });
    } finally {
      actionLock.current = false;
    }
  };

  // -------------------------------------------------------
  // Save to Home / Archive
  // -------------------------------------------------------

  const updateCollectionLocation = async (destination) => {
    if (bookmarkLock.current || !isCurrentCollection) return;

    if (!currentProfile) {
      showAlert({
        message: "Please sign in.",
        type: AlertType.error,
      });
      return;
    }

    const isHome = destination === "home";

    const targetCollection = isHome
      ? homeCol
      : archiveCol;

    const relationship = isHome
      ? homeRelationship
      : archiveRelationship;

    if (!targetCollection?.id) {
      showAlert({
        message: `Your ${isHome ? "Home" : "Archive"} collection is unavailable.`,
        type: AlertType.error,
      });
      return;
    }

    bookmarkLock.current = true;
    setBookmarkLoading(true);

    try {
      const result = relationship?.id
        ? await dispatch(
            deleteCollectionFromCollection({
              tcId: relationship.id,
            })
          )
        : await dispatch(
            addCollectionListToCollection({
              id: targetCollection.id,
              list: [collection.id],
              profile: currentProfile,
            })
          );

      checkResult(
        result,
        () => {
          showAlert({
            message: relationship
              ? `Removed from ${isHome ? "Home" : "Archive"}.`
              : `Saved to ${isHome ? "Home" : "Archive"}.`,
            type: AlertType.success,
          });
        },
        (error) => {
          showAlert({
            message:
              error?.message ||
              error ||
              "Unable to update this collection.",
            type: AlertType.error,
          });
        }
      );
    } catch (error) {
      showAlert({
        message:
          error?.message ||
          "Unable to update this collection.",
        type: AlertType.error,
      });
    } finally {
      bookmarkLock.current = false;
      setBookmarkLoading(false);
    }
  };

  const handleBookmark = () =>
    updateCollectionLocation("home");

  const handleArchive = () =>
    updateCollectionLocation("archive");

  // -------------------------------------------------------
  // No matching collection in Redux yet
  // -------------------------------------------------------

  if (!isCurrentCollection) {
    return (
      <IonContent fullscreen>
        <main
          className={[
            styles.pageShell.base,
            styles.pageShell.padded,
            styles.pageShell.scroll,
          ].join(" ")}
        >
          <div className="mx-auto max-w-xl py-16 text-center">
            <h1 className="font-serif text-3xl text-text-primary dark:text-cream">
              Room unavailable
            </h1>

            <p className="mt-4 text-sm text-text-secondary dark:text-gray-300">
              {id
                ? "This room is loading or is no longer available."
                : "No room was selected."}
            </p>

            <button
              type="button"
              onClick={() => router.goBack()}
              className={`${SECONDARY_BUTTON} mt-8`}
            >
              Back to Rooms
            </button>
          </div>
        </main>
      </IonContent>
    );
  }

  // -------------------------------------------------------
  // Permission denied
  // -------------------------------------------------------

  if (!canSee) {
    return (
      <IonContent fullscreen>
        <main
          className={[
            styles.pageShell.base,
            styles.pageShell.padded,
          ].join(" ")}
        >
          <div className="mx-auto max-w-xl py-16 text-center">
            <p className="mb-4 text-xs uppercase tracking-[0.18em] text-text-secondary">
              Room
            </p>

            <h1 className="font-serif text-3xl text-text-primary dark:text-cream sm:text-4xl">
              This room is private.
            </h1>

            <p className="mt-4 text-sm text-text-secondary dark:text-gray-300">
              You do not have permission to view what is inside
              this room. You can request access from its owner.
            </p>

            <button
              type="button"
              onClick={() => router.goBack()}
              className={`${SECONDARY_BUTTON} mt-8`}
            >
              Back to Rooms
            </button>
          </div>
        </main>
      </IonContent>
    );
  }

  // -------------------------------------------------------
  // Main
  // -------------------------------------------------------

  return (
    <IonContent fullscreen>
      <ErrorBoundary>
        <main
          className={[
            styles.pageShell.base,
            styles.pageShell.scroll,
          ].join(" ")}
        >
          <PlumbHead
          
            onClick={() => router.goBack()}
            title={collection.title}
            details={collection.purpose}
            // description={collection.d}
            backText="Room"
            yesBackText={!isNative}
            profile={collection.profile}
            isPrivate={collection.isPrivate}
            type={collection.type}
          />

          {/* Room actions */}

          <section className="border-b pb-4 border-card-border dark:border-white/10">
            <div className="mx-auto mt-4 flex max-w-2xl flex-wrap items-center gap-2 p-2">
              <PlumbButton
                currentProfile={currentProfile}
                isSelf={false}
                label={following ? "Following" : "Follow"}
                following={following}
                onClick={() =>
                  following
                    ? handleUnfollow()
                    : handleFollow()
                }
              />

              {currentProfile && (
                <>
                  {String(homeCol?.id) !== String(id) && (
                    <PlumbButton
                      currentProfile={currentProfile}
                      onClick={handleBookmark}
                      following={isBookmarked}
                      label={
                        isBookmarked
                          ? "Saved to Home"
                          : "Save to Home"
                      }
                      disabled={bookmarkLoading}
                    />
                  )}

                  {String(archiveCol?.id) !== String(id) && (
                    <PlumbButton
                      currentProfile={currentProfile}
                      isSelf={false}
                      following={isArchived}
                      onClick={handleArchive}
                      label={
                        isArchived
                          ? "In Archive"
                          : "Save to Archive"
                      }
                      disabled={bookmarkLoading}
                    />
                  )}
                </>
              )}

              {canEdit && (
                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      Paths.editCollection.createRoute(id)
                    )
                  }
                  className={`${BUTTON} ${styles.button.secondary}`}
                >
                  Edit room
                </button>
              )}

              {canAdd && (
                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      Paths.addToCollection.createRoute(id)
                    )
                  }
                  className={`${BUTTON} ${styles.button.primary}`}
                >
                  Add to Room
                </button>
              )}

              {currentProfile && (
                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      Paths.addItemToCollection.createRoute(id)
                    )
                  }
                  className={`${BUTTON} ${styles.button.secondary}`}
                >
                  Add Room to...
                </button>
              )}
            </div>
          </section>

          {/* Room tabs */}

          <section>
            <div className={[styles.tabs.pill.container," mt-4  "].join(" ")}>
              <TabBar
                tabs={tabs}
                active={tab}
                onChange={setTab}
              />
            </div>

            <div className="px-2 pb-36">
              {tab === TABS.INSIDE && (
                <CollectionFeed
    key={collection.id}
    collection={collection}
    fetcher={fetchCollectionFeed}
    pageSize={12}
    router={router}
    refreshRef={collectionFeedRefreshRef}
    emptyState={
      <EmptyRoomContent
        message="Nothing in this room yet."
      />
    }
  />
                // <CollectionFeed
                //   key={collection.id}
                //   collection={collection}
                //   fetcher={fetchCollectionFeed}
                //   pageSize={12}
                //   router={router}
                //   emptyState={
                //     <EmptyRoomContent
                //       message="Nothing in this room yet."
                //     />
                //   }
                // />
              )}

              {tab === TABS.MEMBERS && (
                <MemberTab collection={collection} />
              )}

              {tab === TABS.ABOUT && (
                <AboutTab collection={collection} />
              )}
            </div>
          </section>
        </main>
      </ErrorBoundary>
    </IonContent>
  );
}

// =========================================================
// ABOUT TAB
// =========================================================

function AboutTab({ collection }) {
  return (
    <section
      className={[
        "pt-8",
        styles.pageShell.body,
      ].filter(Boolean).join(" ")}
    >
      <RoomSectionHeading
        eyebrow="About"
        title="About this room"
      />

      <div className="mt-6 max-w-2xl space-y-8">
        {collection?.purpose && (
          <div>
            <p className="mb-3 text-xs uppercase tracking-[0.16em] text-text-secondary">
              Purpose
            </p>

            <p className="text-base leading-relaxed text-text-primary dark:text-cream">
              {collection.purpose}
            </p>
          </div>
        )}

        {collection?.location?.city && (
          <div>
            <p className="mb-3 text-xs uppercase tracking-[0.16em] text-text-secondary">
              Location
            </p>

            <p className="text-sm text-text-primary dark:text-cream">
              {collection.location.city}
            </p>
          </div>
        )}

        <div>
          <p className="mb-3 text-xs uppercase tracking-[0.16em] text-text-secondary">
            Access
          </p>

          <p className="text-sm leading-relaxed text-text-secondary dark:text-gray-300">
            {collection.isPrivate
              ? "Private room"
              : collection.isOpenCollaboration
                ? "Open collaboration"
                : "Public room"}
          </p>
        </div>
      </div>
    </section>
  );
}

// =========================================================
// EMPTY STATE
// =========================================================

function EmptyRoomContent({ message }) {
  return (
    <div
      className="
        rounded-2xl border border-dashed
        border-card-border py-10 text-center
        dark:border-white/10
      "
    >
      <p className="text-sm text-text-secondary dark:text-gray-300">
        {message}
      </p>
    </div>
  );
}
