
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useDispatch, useSelector } from "react-redux";


import { useAlert } from "../../core/useAlert.jsx";
import AlertType from "../../core/AlertType.js";

import ErrorBoundary from "../../ErrorBoundary";

import {
  addCollectionListToCollection,
  deleteCollectionFromCollection,
  fetchCollection,
  fetchCollectionProtected,
  fetchCollectionFeed,
} from "../../actions/CollectionActions";
import {
  deleteCollectionRole,
  postCollectionRole,
  fetchCollectionAccess,
} from "../../actions/RoleActions";

import CollectionAccessButton from "../../components/collection/CollectionAccessButton.jsx";
import {
  postCollectionHistory,
} from "../../actions/HistoryActions.js";

import {
  setPagesInView,
} from "../../actions/PageActions.jsx";

import {
  RoleType,
} from "../../core/constants";

import Paths from "../../core/paths.js";
import checkResult from "../../core/checkResult.js";
import computePermissions from "../../core/compusePermissions.jsx";
import useScrollTracking from "../../core/useScrollTracking.jsx";

import { useLocation } from "react-router-dom";
import {
  useIonRouter,
  useIonViewWillEnter,
  useIonViewWillLeave,
  IonContent,
} from "@ionic/react";

import RoomPreview from "../../components/room/RoomPreview.jsx";
import styles from "../../styles/style.js";
import TabBar from "../../components/TabBar.jsx";
import PlumbHead from "../head.jsx";
import PlumbButton from "../../components/profile/FollowButton.jsx";
import InsideRoom from "../../components/collection/InsideRoom.jsx";
import { Capacitor } from "@capacitor/core";
import grabId from "../../core/grabId.jsx";
import { useMediaQuery } from "react-responsive";
import CollectionFeed from "../../components/collection/CollectionFeed.jsx";
import MemberTab from "../../components/room/MemberTab.jsx";
import ExploreList from "../../components/collection/ExploreList.jsx";

// ---------------------------------------------------------
// Layout
// ---------------------------------------------------------
const TABS = {
  INSIDE: "inside",
  MEMBERS: "members",
  ABOUT: "about"
 
};
function getSortedCollectionPages(collection) {
  return [...(collection?.storyIdList ?? [])]
    .filter((item) => item?.story)
    .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
    .map((item) => item.story);
}

 const tabs = [
      { key: TABS.INSIDE, label: "inside" },
       { key: TABS.MEMBERS, label: "members" },
   { key: TABS.ABOUT, label: "about" },
   

 
   
  ];
const PAGE =""

const SECTION =""

const BUTTON = styles.button.base

const SECONDARY_BUTTON =
  `${styles.button.secondary} px-6 py-3 ${BUTTON}`;

const PRIMARY_BUTTON =
  `${styles.button.primary} px-6 py-3 ${BUTTON}`;





// ---------------------------------------------------------
// Main page
// ---------------------------------------------------------

export default function CollectionContainer() {
const isNative = Capacitor.isNativePlatform()
const id = grabId(location.pathname)
const colId = id
  const dispatch = useDispatch();
const router = useIonRouter()
  const { showAlert } = useAlert();

  const currentProfile = useSelector(
    (state) => state.users.currentProfile
  );


  const collection = useSelector(
    (state) => state.books.collectionInView
  );
 
  const isCurrentCollection =
    Boolean(
      id &&
      collection?.id != null &&
      String(collection.id) === String(id)
    );
let works = []
let rooms = []
useEffect(() => {
  if (
    !activeRef.current ||
    !currentProfile?.id ||
    !isCurrentCollection ||
    !collection?.id
  ) {
    return;
  }

  const historyKey = `${currentProfile.id}:${collection.id}`;

  if (sentHistoryRef.current === historyKey) {
    return;
  }

  sentHistoryRef.current = historyKey;

  dispatch(
    postCollectionHistory({
      profile: currentProfile,
      collection,
    })
  );
}, [
  currentProfile?.id,
  collection?.id,
  id,
  isCurrentCollection,
  dispatch,
]);
useEffect(() => {
  if (
    !activeRef.current ||
    !collection?.id ||
    String(collection.id) !== String(id)
  ) {
    return;
  }

  dispatch(
    setPagesInView({
      pages: getSortedCollectionPages(collection),
    })
  );
}, [collection, id, dispatch]);
// useEffect(() => {
//   if (
//     !collection?.id ||
//     String(collection.id) !== String(id)
//   ) {
//     return;
//   }

//   const sortedPages = [
//     ...(collection?.storyIdList ?? []),
//   ]
//     .filter((item) => item?.story)
//     .sort(
//       (a, b) => (a.index ?? 0) - (b.index ?? 0)
//     )
//     .map((item) => item?.story);

//   dispatch(setPagesInView({ pages: sortedPages }));
// }, [collection, id, dispatch]);
const [loading, setLoading] = useState(true);
const [loadError, setLoadError] = useState(false);
const [accessData, setAccessData] = useState(null);
const [accessDenied, setAccessDenied] = useState(false);

const [tab, setTab] = useState(TABS.INSIDE);
const [bookmarkLoading, setBookmarkLoading] = useState(false);

  const actionLock = useRef(false);
  const sentHistoryRef = useRef(null);
const requestRef = useRef(0);
const activeRef = useRef(false);
  // -------------------------------------------------------
  // Verify that the Redux collection belongs to this route
  // -------------------------------------------------------


  // -------------------------------------------------------
  // Permissions
  // -------------------------------------------------------

  const {
    canSee,
    canAdd,
    canEdit,
    role,
  } = computePermissions(
    collection,
    currentProfile,
    {
      getAccessList: (c) => c?.roles ?? [],
      getAccessRole: (r) => r.role,
      isPrivate: (c) => c?.isPrivate,
      isOpen: (c) => c?.isOpenCollaboration,

      canWriteRoles: [
        RoleType.writer,
        RoleType.editor,
      ],

      canEditRoles: [
        RoleType.editor,
      ],
    }
  );

  // -------------------------------------------------------
  // Load collection
  // -------------------------------------------------------
useIonViewWillEnter(() => {
  activeRef.current = true;

  const requestId = ++requestRef.current;

  const isRequestCurrent = () =>
    activeRef.current &&
    requestRef.current === requestId;

  const loadCollection = async () => {
    if (!id) {
      setLoadError(true);
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(false);
    setAccessDenied(false);
    setAccessData(null);

    // Avoid displaying stories from a previously visited room.
    dispatch(setPagesInView({ pages: [] }));

    try {
      let payload;

      if (currentProfile?.id) {
        try {
          payload = await dispatch(
            fetchCollectionProtected({ id })
          ).unwrap();
        } catch (protectedError) {
          if (!isRequestCurrent()) return;

          // The full room may be private. Check access metadata.
          try {
            const metadata = await dispatch(
              fetchCollectionAccess({
                collectionId: id,
              })
            ).unwrap();

            if (!isRequestCurrent()) return;

            const accessCollection = metadata?.collection;
            const existingRole = metadata?.role;

            const canAccess =
              metadata?.isOwner === true ||
              existingRole?.approved === true;

            if (
              accessCollection?.id &&
              accessCollection.isPrivate === true &&
              !canAccess
            ) {
              setAccessData(metadata);
              setAccessDenied(true);
              setLoading(false);
              return;
            }
          } catch (accessError) {
            if (!isRequestCurrent()) return;

            console.error(
              "Unable to retrieve collection access:",
              accessError
            );
          }

          if (!isRequestCurrent()) return;

          console.error(
            "Protected collection load failed:",
            protectedError
          );

          throw protectedError;
        }
      } else {
        payload = await dispatch(
          fetchCollection({ id })
        ).unwrap();
      }

      if (!isRequestCurrent()) return;

      const col = payload?.collection;

      if (!col) {
        setLoadError(true);
        setLoading(false);
        return;
      }

      dispatch(
        setPagesInView({
          pages: getSortedCollectionPages(col),
        })
      );

      setLoadError(false);
      setLoading(false);
    } catch (error) {
      if (!isRequestCurrent()) return;

      console.error("Collection load failed:", error);

      setLoadError(true);
      setLoading(false);

      showAlert({
        message:
          error?.message ||
          "We couldn't load this room. Please try again.",
        type: AlertType.error,
      });
    }
  };

  loadCollection();
}, [id, dispatch, currentProfile?.id]);

useIonViewWillLeave(() => {
  activeRef.current = false;

  // Any outstanding request is now obsolete.
  requestRef.current += 1;
});
const handleAccessChange = async ({ status, role }) => {
  setAccessData((previous) => {
    if (!previous) return previous;

    return {
      ...previous,
      role: role ?? previous.role,
    };
  });

  if (status !== "approved" || !activeRef.current) return;

  const requestId = ++requestRef.current;

  const isRequestCurrent = () =>
    activeRef.current &&
    requestRef.current === requestId;

  setAccessDenied(false);
  setLoading(true);
  setLoadError(false);

  try {
    const payload = await dispatch(
      fetchCollectionProtected({ id })
    ).unwrap();

    if (!isRequestCurrent()) return;

    const col = payload?.collection;

    if (!col) {
      setLoadError(true);
      return;
    }

    dispatch(
      setPagesInView({
        pages: getSortedCollectionPages(col),
      })
    );

    setLoadError(false);
    setAccessDenied(false);
    setAccessData(null);
  } catch (error) {
    if (!isRequestCurrent()) return;

    console.error(
      "Unable to load approved collection:",
      error
    );

    setAccessDenied(true);
    setLoadError(false);

    showAlert({
      message:
        "Your access was approved, but the room couldn't be loaded yet.",
      type: AlertType.error,
    });
  } finally {
    if (isRequestCurrent()) {
      setLoading(false);
    }
  }
};
// const handleAccessChange = ({ status, role }) => {
//   setAccessData((previous) => {
//     if (!previous) return previous;

//     return {
//       ...previous,
//       role: role ?? previous.role,
//     };
//   });

//   if (status === "approved") {
//     setAccessDenied(false);
//     setLoading(true);

//     dispatch(fetchCollectionProtected({ id }))
//       .unwrap()
//       .then((payload) => {
//         const col = payload?.collection;

//         if (!col) {
//           setLoadError(true);
//           return;
//         }

//         const sortedPages = [...(col.storyIdList ?? [])]
//           .filter((item) => item?.story)
//           .sort(
//             (a, b) => (a.index ?? 0) - (b.index ?? 0)
//           )
//           .map((item) => item.story);

//         dispatch(setPagesInView({ pages: sortedPages }));
//         setLoadError(false);
//       })
//       .catch((error) => {
//         console.error(
//           "Unable to load approved collection:",
//           error
//         );

//         setAccessDenied(true);
//         setLoadError(false);

//         showAlert({
//           message:
//             "Your access was approved, but the room couldn't be loaded yet.",
//           type: AlertType.error,
//         });
//       })
//       .finally(() => {
//         setLoading(false);
//       });
//   }
// };


  const homeCol = useMemo(() => {
    const profileCollections =
      currentProfile?.profileToCollections;

    if (!profileCollections) return null;

    return (
      profileCollections.find(
        (item) => item.type === "home"
      )?.collection || null
    );
  }, [currentProfile?.profileToCollections]);

  const archiveCol = useMemo(() => {
    const profileCollections =
      currentProfile?.profileToCollections;

    if (!profileCollections) return null;

    return (
      profileCollections.find(
        (item) => item.type === "archive"
      )?.collection || null
    );
  }, [currentProfile?.profileToCollections]);
// -------------------------------------------------------
// Relationship state — derived from the Redux collection
// -------------------------------------------------------

const homeRelationship = useMemo(() => {
  if (!isCurrentCollection || !homeCol?.id) return null;

  return (
    collection.parentCollections?.find(
      (item) =>
        String(item.parentCollectionId) === String(homeCol.id)
    ) ?? null
  );
}, [collection, homeCol, isCurrentCollection]);

const archiveRelationship = useMemo(() => {
  if (!isCurrentCollection || !archiveCol?.id) return null;

  return (
    collection.parentCollections?.find(
      (item) =>
        String(item.parentCollectionId) === String(archiveCol.id)
    ) ?? null
  );
}, [collection, archiveCol, isCurrentCollection]);

const isBookmarked = Boolean(homeRelationship);
const isArchived = Boolean(archiveRelationship);
const following = Boolean(role);

const bookmarkLock = useRef(false);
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

    if (sentHistoryRef.current === historyKey) {
      return;
    }

    sentHistoryRef.current = historyKey;

    dispatch(
      postCollectionHistory({
        profile: currentProfile,
        collection,
      })
    );
  }, [
    currentProfile?.id,
    collection?.id,
    id,
    isCurrentCollection,
    dispatch,
  ]);

  // -------------------------------------------------------
  // Scroll tracking
  // -------------------------------------------------------

  useScrollTracking({
    contentType: "collection",
    contentId: isCurrentCollection
      ? collection?.id
      : undefined,
    authorId: isCurrentCollection
      ? collection?.profileId
      : undefined,
    enableCompletion: false,
  });

  // -------------------------------------------------------
  // Recommended rooms
  // -------------------------------------------------------

  // Keep the existing placeholder until the recommendation
  // fetcher is connected.
  const recommended = {
    items: [],
  };

  // -------------------------------------------------------
  // Follow
  // -------------------------------------------------------
// -------------------------------------------------------
// Follow / unfollow
// -------------------------------------------------------

const handleFollow = async () => {
  if (actionLock.current) return;

  if (!currentProfile || !isCurrentCollection) {
    showAlert({
      message: "Please sign in",
      type: AlertType.error,
    });
    return;
  }

  actionLock.current = true;

  try {
    let followRole =
      collection.followersAre ?? RoleType.commenter;

    if (currentProfile.id === collection.profileId) {
      followRole = RoleType.editor;
    }

    const result = await dispatch(
      postCollectionRole({
        type: followRole,
        profileId: currentProfile.id,
        collectionId: collection.id,
      })
    );

 await checkResult(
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
        error?.message || "Unable to follow this room.",
      type: AlertType.error,
    });
  } finally {
    actionLock.current = false;
  }
};

const handleUnfollow = async () => {
  if (actionLock.current) return;

  if (currentProfile?.id === collection?.profileId) {
    showAlert({
      message: "This is yours — you cannot unfollow your own room.",
      type: AlertType.error,
    });
    return;
  }

  if (!currentProfile || !role) {
    showAlert({
      message: "Please sign in",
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

    await checkResult(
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
        error?.message || "Unable to unfollow this room.",
      type: AlertType.error,
    });
  } finally {
    actionLock.current = false;
  }
};



  // -------------------------------------------------------
  // Save / unsave Archive
  // -------------------------------------------------------
// -------------------------------------------------------
// Save / remove from Home or Archive
// -------------------------------------------------------
 const isDesktop = useMediaQuery({
    query: "(min-width: 1200px)",
  });
const updateCollectionLocation = async (destination) => {
  if (bookmarkLock.current || bookmarkLoading) return;

  if (!currentProfile) {
    showAlert({
      message: "Please sign in",
      type: AlertType.error,
    });
    return;
  }

  if (!isCurrentCollection) return;

  const isHome = destination === "home";
  const targetCollection = isHome ? homeCol : archiveCol;
  const relationship = isHome
    ? homeRelationship
    : archiveRelationship;

  if (!targetCollection?.id) return;

  bookmarkLock.current = true;
  setBookmarkLoading(true);

  try {
    let result;

    if (relationship?.id) {
      result = await dispatch(
        deleteCollectionFromCollection({
          tcId: relationship.id,
        })
      );
    } else {
      result = await dispatch(
        addCollectionListToCollection({
          id: targetCollection.id,
          list: [collection.id],
          profile: currentProfile,
        })
      );
    }

   await checkResult(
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
            `Unable to update ${isHome ? "Home" : "Archive"}.`,
          type: AlertType.error,
        });
      }
    );
  } catch (error) {
    showAlert({
      message:
        error?.message ||
        `Unable to update ${isHome ? "Home" : "Archive"}.`,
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
  // Loading
  // -------------------------------------------------------

  // Do not render the previous room while a new route is loading.
// -------------------------------------------------------
// Access denied
// -------------------------------------------------------

if (
  accessDenied &&
  accessData?.collection?.id &&
  String(accessData.collection.id) === String(id)
) {
  const initialAccessStatus = accessData.isOwner
    ? "approved"
    : accessData.role?.approved
    ? "approved"
    : accessData.role
    ? "pending"
    : "none";

  return (
    <IonContent scrollY={true} fullscreen>
      <ErrorBoundary>
        <main
          className={
            styles.pageShell.base +
            " " +
            styles.pageShell.padded
          }
        >
          <div className="mx-auto max-w-xl">
            <div className="text-center">
              <p className="mb-4 text-xs uppercase tracking-[0.18em] text-text-secondary">
                Room
              </p>

              <h1 className="mb-4 font-serif text-3xl sm:text-4xl text-text-primary dark:text-cream">
                This room is private.
              </h1>

              <p className="mb-8 text-text-secondary dark:text-gray-300">
                You do not have permission to view what is inside
                this room. You can request access from its owner.
              </p>

              <div className="flex flex-wrap justify-center items-center gap-3">
                <CollectionAccessButton
                  collection={accessData.collection}
                  initialStatus={initialAccessStatus}
                  onAccessChange={handleAccessChange}
                />

                {!isNative && !isDesktop && (
                  <button
                    type="button"
                    onClick={() => router.goBack()}
                    className={SECONDARY_BUTTON}
                  >
                    Back to Rooms
                  </button>
                )}
              </div>
            </div>
          </div>
        </main>
      </ErrorBoundary>
    </IonContent>
  );
}


  // -------------------------------------------------------
  // Unavailable / failed load
  // -------------------------------------------------------
if (loading) {
  return (
    <IonContent fullscreen>
      <CollectionLoading />
    </IonContent>
  );
}
if (loadError || !isCurrentCollection) {
  return (
    <IonContent
      scrollY={true}
      className="page-content"
      fullscreen
    >
      <ErrorBoundary>
        <main
          className={
            styles.pageShell.base +
            " " +
            styles.pageShell.padded +
            " " +
            styles.pageShell.scroll
          }
        >
          <div className="mx-auto max-w-xl text-center">
            <p className="mb-4 text-xs uppercase tracking-[0.18em] text-text-secondary">
              Room
            </p>

            <h1 className="mb-4 font-serif text-3xl sm:text-4xl text-text-primary dark:text-cream">
              This room isn't available.
            </h1>

            <p className="mb-8 text-text-secondary dark:text-gray-300">
              We couldn't load this room. You can return to Rooms and try again.
            </p>

            {!isNative && !isDesktop && (
              <button
                type="button"
                onClick={() => router.goBack()}
                className={PRIMARY_BUTTON}
              >
                Back to Rooms
              </button>
            )}
          </div>
        </main>
      </ErrorBoundary>
    </IonContent>
  );
}

  // -------------------------------------------------------
  // Main
  // -------------------------------------------------------

  return (
    <IonContent>
    <ErrorBoundary>
<main className={styles.pageShell.base+" "+styles.pageShell.scroll}>
 

        
        <PlumbHead
        onClick={()=>router.goBack()}
title={collection.title}
backText="Room"
yesBackText={!isNative}
profile={collection.profile}
isPrivate={collection.isPrivate}
type={collection.type}

        />


        <section className="border-b border-card-border dark:border-white/10">
          <div className={``}>
            <div className="flex max-w-2xl p-2 mt-4 mx-auto flex-wrap items-center gap-2">
              
<PlumbButton
  currentProfile={currentProfile}
  isSelf={false}
  label={following?"Following":"Follow"}
  following={following}
  onClick={() =>
    following
      ? handleUnfollow()
      : handleFollow()
  }
/>



              {currentProfile &&  (homeCol?.id !=id) && (<>
                <PlumbButton 
                
                onClick={handleBookmark}
                following={isBookmarked}
                label={isBookmarked
                    ? "Saved to Home"
                    : "Save to Home"}
                />
        
                </>
              )}

              {currentProfile && (archiveCol?.id!=id) && (
                <>
                <PlumbButton
                 currentProfile={currentProfile}
                isSelf={false}
                following={isArchived}
                 
                  onClick={handleArchive}
                  label= {isArchived
                    ? "In Archive"
                    : "Save to Archive"}
                  />
        </>
              )}

              {canEdit && (
                <div
                  type="button"
                  onClick={() =>
                    router.push(
                      Paths.editCollection.createRoute( colId
                      )
                    )
                  }
               className={styles.button.base+ " "+styles.button.secondary }
                >
                  Edit room
                </div>
              )}
{canAdd && (
  <button
    type="button"
    onClick={() =>
      router.push(
        Paths.addToCollection.createRoute(colId)
      )
    }
    className={
      styles.button.base + " " +
      styles.button.primary
    }
  >
    Add to Room
  </button>
)}

{currentProfile && (
  <button
    type="button"
    onClick={() =>
      router.push(
        Paths.addItemToCollection.createRoute(colId)
      )
    }
    className={
      styles.button.base + " " +
      styles.button.secondary
    }
  >
    Add Room to...
  </button>
)}
              {/* {canAdd && (
                <div
                  type="button"
                  onClick={() =>
                    router.push(
                      Paths.addToCollection.createRoute(
                      colId
                      )
                    )
                  }
                  className={styles.button.base+" "+styles.button.primary}
                >
                  Add to Room
                </div>
              )} */}
            </div>
          </div>
        </section>

        {/* --------------------------------------------- */}
        {/* Room tabs and content */}
        {/* --------------------------------------------- */}

        <section className={""}>
      
    
   
           
                      <div             className={styles.tabs.pill.container+" "}>
       
           
              <TabBar
           
                tabs={tabs}
                active={tab}
                onChange={setTab}
              />
      
 </div>  
<div className="px-2 pb-36">
  {tab === TABS.INSIDE && isCurrentCollection && (
<CollectionFeed
  key={collection.id}
  collection={collection}
  fetcher={fetchCollectionFeed}
  pageSize={12}
  router={router}
  emptyState={
    <EmptyRoomContent
      message="Nothing in this room yet."
    />
  
  }
/>
)}


  {tab === TABS.MEMBERS && (
    <MemberTab
      collection={collection}
      router={router}
    />
  )}

  {tab === TABS.ABOUT && (
    <AboutTab
      collection={collection}
    />
  )}
</div>
        
     
        </section>

        {recommended.items?.length > 0 && (
          <section
            className="
              border-t
              border-card-border
              dark:border-white/10
            "
          >
            <div className={`${PAGE} ${SECTION}`}>
              <div className="mb-6">
                <p className="mb-2 text-xs uppercase tracking-[0.18em] text-text-secondary">
                  Keep exploring
                </p>

                <h2 className="font-serif text-2xl text-text-primary dark:text-cream sm:text-3xl">
                  Other rooms
                </h2>
              </div>

              <RecommendedRooms
                rooms={rooms}
                router={router}
           
              />
            </div>
          </section>
        )}

      </main>
    </ErrorBoundary>
    </IonContent>
  );
}




function AboutTab({
  collection,
}) {
  const isNative = Capacitor.isNativePlatform()
  return (
 <section className={["pt-8", styles.pageShell.body].filter(Boolean).join(" ")}>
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

            <p
              className="
                text-base
                leading-relaxed
                text-text-primary
                dark:text-cream
              "
            >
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


function RecommendedRooms({
  rooms,
  router
}) {
  return (
    <div
      className="
        grid
        grid-cols-1
        gap-4
        sm:grid-cols-2
        lg:grid-cols-3
      "
    >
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

// =========================================================
// SECTION HEADING
// =========================================================

function RoomSectionHeading({
  eyebrow,
  title,
  description,
}) {
  return (
    <div>
      {eyebrow && (
        <p className="mb-2 text-xs uppercase tracking-[0.18em] text-text-secondary">
          {eyebrow}
        </p>
      )}

      <h2 className="font-serif text-2xl text-text-primary dark:text-cream sm:text-3xl">
        {title}
      </h2>

      {description && (
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-text-secondary dark:text-gray-300">
          {description}
        </p>
      )}
    </div>
  );
}

// =========================================================
// EMPTY STATE
// =========================================================

function EmptyRoomContent({
  message,
  canAdd = false,
  buttonLabel,
  onClick,
}) {
  return (
    <div
      className="
        rounded-2xl
        border
        border-dashed
        border-card-border

        py-10
        text-center
        dark:border-white/10
      "
    >
      <p className="text-sm text-text-secondary dark:text-gray-300">
        {message}
      </p>

      {canAdd &&
        buttonLabel &&
        onClick && (
          <button
            type="button"
            onClick={onClick}
            className={`${SECONDARY_BUTTON} mt-5`}
          >
            {buttonLabel}
          </button>
        )}
    </div>
  );
}

// =========================================================
// LOADING
// =========================================================

function CollectionLoading() {
  const isNative = Capacitor.isNativePlatform()
  return (
    <main
      role="status"
      aria-label="Loading room content"
      className={styles.pageShell.base+" "+styles.pageShell.padded+" "+styles.pageShell.scroll}
        >
      <div className={`${PAGE} pt-10 sm:pt-14`}>
        <div className="mb-10 h-4 w-16 animate-pulse rounded bg-gray-200 dark:bg-white/10" />

        <div className="mb-5 h-4 w-24 animate-pulse rounded bg-gray-200 dark:bg-white/10" />

        <div className="h-12 w-3/4 max-w-2xl animate-pulse rounded bg-gray-200 dark:bg-white/10 sm:h-16" />

        <div className="mt-5 max-w-xl space-y-2">
          <div className="h-4 w-full animate-pulse rounded bg-gray-200 dark:bg-white/10" />
          <div className="h-4 w-4/5 animate-pulse rounded bg-gray-200 dark:bg-white/10" />
        </div>

        <div className="mt-8 h-8 w-40 animate-pulse rounded bg-gray-200 dark:bg-white/10" />
      </div>

      <div className="mt-10 border-y border-card-border dark:border-white/10">
        <div className={`${PAGE} py-4`}>
          <div className="h-5 w-32 animate-pulse rounded bg-gray-200 dark:bg-white/10" />
        </div>
      </div>

      <div className={`${PAGE} space-y-5 py-10`}>
        <div className="h-7 w-40 animate-pulse rounded bg-gray-200 dark:bg-white/10" />

        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="
                h-40
                animate-pulse
                rounded-2xl
                bg-gray-200
                dark:bg-white/10
              "
            />
          ))}
        </div>
      </div>
    </main>
  );
}

// =========================================================
// Helpers
// =========================================================

function formatRoomType(type) {
  if (!type) return "";

  const labels = {
    book: "Book",
    library: "Library",
    feedback: "Feedback",
    home: "Home",
    archive: "Archive",
  };

  return (
    labels[type] ||
    String(type)
      .replace(/[-_]/g, " ")
      .replace(/\b\w/g, (char) =>
        char.toUpperCase()
      )
  );
}
// import {
//   useCallback,
//   useEffect,
//   useMemo,
//   useState,
// } from "react";

// import {
//   useDispatch,
//   useSelector,
// } from "react-redux";

// import { useHistory } from "react-router-dom";

// import {
//   getMyCollections,
// } from "../../actions/CollectionActions.js";

// import Paths from "../../core/paths.js";
// import { IonContent, useIonRouter } from "@ionic/react";
// import styles from "../../styles/style.js";



// const PAGE =
//   "mx-auto  ";

// const SECTION =
//   "mt-12 sm:mt-16";

// const EYEBROW =
//   "text-xs font-semibold uppercase tracking-[0.16em] text-text-secondary";


// export default function CollectionsContainer() {
//   const dispatch = useDispatch();
//   const history = useHistory();
// const router = useIonRouter()
//   const currentProfile = useSelector(
//     (state) => state.users.currentProfile
//   );

//   const [createdRooms, setCreatedRooms] =
//     useState([]);

//   const [memberRooms, setMemberRooms] =
//     useState([]);

//   const [loadingCreated, setLoadingCreated] =
//     useState(true);

//   const [loadingMember, setLoadingMember] =
//     useState(true);

//   const [error, setError] =
//     useState(null);


//   // ----------------------------------------------------------
//   // Load Rooms
//   // ----------------------------------------------------------

//   const loadRooms = useCallback(async () => {
//     if (!currentProfile?.id) {
//       setCreatedRooms([]);
//       setMemberRooms([]);
//       setLoadingCreated(false);
//       setLoadingMember(false);
//       return;
//     }

//     setError(null);
//     setLoadingCreated(true);
//     setLoadingMember(true);

//     try {
//       const [
//         createdResult,
//         memberResult,
//       ] = await Promise.all([
//         dispatch(
//           getMyCollections({
//             skip: 0,
//             take: 100,
//             scope: "created",
//           })
//         ).unwrap(),

//         dispatch(
//           getMyCollections({
//             skip: 0,
//             take: 100,
//             scope: "member",
//           })
//         ).unwrap(),
//       ]);

//       setCreatedRooms(
//         createdResult?.collections ?? []
//       );

//       setMemberRooms(
//         memberResult?.collections ?? []
//       );
//     } catch (err) {
//       console.error(
//         "Failed to load Rooms:",
//         err
//       );

//       setError(
//         err?.message ||
//           err?.error ||
//           "We couldn't load your Rooms."
//       );
//     } finally {
//       setLoadingCreated(false);
//       setLoadingMember(false);
//     }
//   }, [
//     currentProfile?.id,
//     dispatch,
//   ]);


//   useEffect(() => {
//     loadRooms();
//   }, [loadRooms]);


//   // ----------------------------------------------------------
//   // System spaces
//   // ----------------------------------------------------------

//   const systemRooms = useMemo(() => {
//     const profileCollections =
//       currentProfile?.profileToCollections ?? [];

//     const allCollections = [
//       ...createdRooms,
//       ...profileCollections
//         .map(
//           (item) => item?.collection
//         )
//         .filter(Boolean),
//     ];

//     const byId = new Map();

//     allCollections.forEach((collection) => {
//       if (collection?.id) {
//         byId.set(
//           collection.id,
//           collection
//         );
//       }
//     });

//     const findByType = (type) =>
//       [...byId.values()].find(
//         (collection) =>
//           collection?.type === type
//       ) || null;

//     return {
//       archive: findByType("archive"),
//       home: findByType("home"),
//       events: null,
//       portfolio: null,
//     };
//   }, [
//     createdRooms,
//     currentProfile,
//   ]);


//   // ----------------------------------------------------------
//   // Navigation
//   // ----------------------------------------------------------

//   const handleCreate = () => {
    
//   };


//   const handleOpenRoom = (room) => {
//     if (!room?.id) return;
// router.push(
//       Paths.collection.createRoute(
//         room.id
//       ),
    
//     );

//   };


//   const handleOpenSystemRoom = (room) => {
//     if (room?.id) {
//       handleOpenRoom(room);
//     }
//   };


//   return (
//     <IonContent
//       scrollY={true}
//       // className="page-content"
//       fullscreen
//     >
//       <main
//       className={styles.pageShell.base+ " "+styles.pageShell.padded+" "+styles.pageShell.scroll}
 
//       >

//       <div
//         className={`${PAGE} pb-24 pt-10 sm:pt-14`}
//       >

//         {/* Intro */}

//         <header>
//           <p className={EYEBROW}>
//             Your Rooms
//           </p>

//           <h1 className="mt-3 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
//             Places for your work to live.
//           </h1>

//           <p className="mt-4 max-w-2xl text-base leading-7 text-text-secondary dark:text-gray-300 sm:text-lg">
//             Keep the things you return to, make
//             spaces for other people, and decide
//             what belongs together.
//           </p>
//         </header>


//         {/* Error */}

//         {error && (
//           <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">
//             <p>{error}</p>

//             <button
//               type="button"
//               onClick={loadRooms}
//               className="mt-3 rounded-full border border-red-300 px-4 py-2 font-medium transition hover:bg-red-100 dark:border-red-800 dark:hover:bg-red-950"
//             >
//               Try again
//             </button>
//           </div>
//         )}


//         {/* Four spaces */}

//         <section className={SECTION}>
//           <div className="mb-5">
//             <p className={EYEBROW}>
//               Your four spaces
//             </p>
//           </div>

//           <div className="grid gap-3 sm:grid-cols-2">

//             <SystemRoomCard
//               title="Archive"
//               description="Kept, but not in the way."
//               room={systemRooms.archive}
//               onClick={() =>
//                 handleOpenSystemRoom(
//                   systemRooms.archive
//                 )
//               }
//               disabled={
//                 !systemRooms.archive
//               }
//             />

//             <SystemRoomCard
//               title="Events"
//               description="Rooms I have been in, and rooms I am going to."
//               onClick={() => {
//                 if (Paths?.calendar) {
//                   alert("THIS NEEDS TO BE THE PERSONAL")
//                   // router.push(Paths.calendar())
              
//                 }
//               }}
//             />

//             <SystemRoomCard
//               title="Home"
//               description="What I want to encounter when I open Plumbum."
//               room={systemRooms.home}
//               onClick={() =>
//                 handleOpenSystemRoom(
//                   systemRooms.home
//                 )
//               }
//               disabled={!systemRooms.home}
//             />

//             <SystemRoomCard
//               title="Portfolio"
//               description="What I want other people to read first."
//               onClick={() => {
//                 if (Paths?.write?.path) {
           
//                   history.push(
//                     Paths.write.path
//                   );
//                 }
//               }}
//             />

//           </div>
//         </section>


//         {/* Created Rooms */}

//         <section className={SECTION}>

//           <div className="flex items-end justify-between gap-4">

//             <div>
//               <p className={EYEBROW}>
//                 Collections you keep
//               </p>

//               <h2 className="mt-2 font-serif text-2xl sm:text-3xl">
//                 Rooms you've made
//               </h2>

//               <p className="mt-2 max-w-xl text-sm leading-6 text-text-secondary dark:text-gray-400">
//                 A Room can start with a few Stories
//                 and become something else over time.
//               </p>
//             </div>

//             <button
//               type="button"
//               onClick={handleCreate}
//               className="
//                 hidden
//                 shrink-0
//                 rounded-full
//                 bg-button-primary-bg
//                 px-5
//                 py-3
//                 text-sm
//                 font-semibold
//                 text-white
//                 transition
//                 hover:bg-button-primary-hover
//                 sm:block
//               "
//             >
//               + New Room
//             </button>

//           </div>


//           <div className="mt-6">

 

//           </div>


//           {/* <button
//             type="button"
//             onClick={handleCreate}
//             className="
//               mt-4
//               flex
//               w-full
//               items-center
//               justify-center
//               rounded-full
//               border
//               border-base-soft
//               bg-transparent
//               px-5
//               py-3
//               text-sm
//               font-semibold
//               text-text-brand
//               transition
//               hover:bg-base-soft/10
//               sm:hidden
//             "
//           >
//             + New Room
//           </button> */}

//         </section>


//         {/* Member Rooms */}

//         <section className={SECTION}>

//           <div>
//             <p className={EYEBROW}>
//               Rooms you were invited into
//             </p>

//             <h2 className="mt-2 font-serif text-2xl sm:text-3xl">
//               Rooms with other people
//             </h2>

//             <p className="mt-2 max-w-xl text-sm leading-6 text-text-secondary dark:text-gray-400">
//               Someone gave you a role here.
//             </p>
//           </div>


//           <div className="mt-6">

//             {loadingMember ? (
//               <RoomGridSkeleton count={3} />
//             ) : memberRooms.length > 0 ? (
//               <RoomGrid
//                 rooms={memberRooms}
//                 onOpen={handleOpenRoom}
//                 showRole
//                 currentProfileId={
//                   currentProfile?.id
//                 }
//               />
//             ) : (
//               <EmptyRooms
//                 message="No invitations yet. Workshops and shared collections you're added to will show up here."
//               />
//             )}

//           </div>

//         </section>

//       </div>
//   </main>
//     </IonContent>
//   );
// }



// // ============================================================
// // System Room Card
// // ============================================================

// function SystemRoomCard({
//   title,
//   collecitonId,
//   description,
//   onClick,
//   disabled = false,
// }) {
//   return (
//     <button
//       type="button"
//       onClick={onClick}
//       disabled={disabled}
//       className={`group w-full text-left ${
//         disabled
//           ? "cursor-default"
//           : "cursor-pointer"
//       }`}
//     >
//       <article
//         className={`
//           min-h-[8.5rem]
//           rounded-2xl
//           border
//           p-5
//           transition
//           ${
//             disabled
//               ? "border-card-border bg-card-background/60 dark:border-gray-800 dark:bg-plumb-surface Dark/60"
//               : "border-card-border bg-card-background hover:-translate-y-0.5 hover:border-base-soft hover:shadow-md dark:border-gray-700 dark:bg-plumb-surface Dark"
//           }
//         `}
//       >

//         <div className="flex items-center justify-between">

//           <span className="text-xs font-semibold uppercase tracking-[0.16em] text-text-secondary">
//             Space
//           </span>

//           {!disabled && (
//             <span className="text-sm text-text-secondary opacity-0 transition group-hover:translate-x-1 group-hover:opacity-100">
//               →
//             </span>
//           )}

//         </div>


//         <h3 className="mt-4 font-serif text-xl text-text-primary dark:text-cream">
//           {title}
//         </h3>


//         <p className="mt-1 max-w-sm text-sm leading-5 text-text-secondary dark:text-gray-400">
//           {description}
//         </p>

//       </article>
//     </button>
//   );
// }


// // ============================================================
// // Empty
// // ============================================================

// function EmptyRooms({
//   message,
//   actionLabel,
//   onAction,
// }) {
//   return (
//     <div className="rounded-2xl border border-dashed border-card-border bg-base-bg/40 px-2 py-10 text-center dark:border-gray-700 dark:bg-plumb-surface Dark/40">

//       <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-plumb-surface  text-xl dark:bg-base-bgDark">
//         +
//       </div>

//       <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-text-secondary dark:text-gray-400">
//         {message}
//       </p>

//       {actionLabel && onAction && (
//         <button
//           type="button"
//           onClick={onAction}
//           className="mt-5 rounded-full bg-button-primary-bg px-6 py-3 text-sm font-semibold text-white transition hover:bg-button-primary-hover"
//         >
//           {actionLabel}
//         </button>
//       )}

//     </div>
//   );
// }


// // ============================================================
// // Skeleton
// // ============================================================

// function RoomGridSkeleton({
//   count = 4,
// }) {
//   return (
//     <div className="grid gap-4 sm:grid-cols-2">

//       {Array.from({
//         length: count,
//       }).map((_, index) => (
//         <div
//           key={index}
//           className="
//             min-h-[12rem]
//             animate-pulse
//             rounded-2xl
//             border
//             border-card-border
//             bg-card-background
//             p-5
//             dark:border-gray-700
//             dark:bg-plumb-surface Dark
//           "
//         >
//           <div className="h-6 w-20 rounded-full bg-gray-200 dark:bg-gray-700" />

//           <div className="mt-6 h-6 w-3/4 rounded bg-gray-200 dark:bg-gray-700" />

//           <div className="mt-3 h-4 w-full rounded bg-gray-200 dark:bg-gray-700" />

//           <div className="mt-2 h-4 w-2/3 rounded bg-gray-200 dark:bg-gray-700" />

//           <div className="mt-8 h-3 w-24 rounded bg-gray-200 dark:bg-gray-700" />
//         </div>
//       ))}

//     </div>
//   );
// }


// // ============================================================
// // Helpers
// // ============================================================

// function getRoomTypeLabel(type) {
//   switch (type) {
//     case "library":
//       return "Library";

//     case "book":
//       return "Collection";

//     case "feedback":
//       return "Feedback";

//     case "home":
//       return "Home";

//     case "archive":
//       return "Archive";

//     default:
//       return "Room";
//   }
// }