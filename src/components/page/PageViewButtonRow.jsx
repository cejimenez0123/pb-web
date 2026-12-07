
import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import { useDialog } from "../../domain/usecases/useDialog";
import ShareList from "./ShareList";

import {
  addStoryListToCollection,
  deleteStoryFromCollection,
} from "../../actions/CollectionActions";

import checkResult from "../../core/checkResult";
import AlertType from "../../core/AlertType";
import { useAlert } from "../../core/useAlert";
import styles from "../../styles/style";

const fullBookmark = (
  <svg
    viewBox="0 0 24 24"
    width="28"
    height="28"
    className="text-plumb-mint dark:text-plumb-mintLight"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M5,21V5Q5,4.17 5.59,3.59T7,3h6q0,0.57 0,1q0,0.42 1,1H7V17.95l5-2.15l5,2.15V11q0.57 0 1,0t1,0V21l-7-3L5,21ZM7,5h6H12H7ZM17,9V7H15V5h2V3h2V5h2V7H19V9H17Z" />
  </svg>
);

const unfillBookmark = (
  <svg
    viewBox="0 0 24 24"
    width="24"
    height="24"
    className="text-plumb-mint dark:text-plumb-mintLight"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M5,21V5Q5,4.17 5.59,3.59T7,3H17q0.82 0 1.41,0.59T19,5V21l-7-3L5,21Z" />
  </svg>
);

function getProfileCollections(profile) {
  const collections = profile?.profileToCollections;

  return Array.isArray(collections)
    ? collections.flat(Infinity).filter(Boolean)
    : [];
}

function getHomeCollection(profile) {
  const home = getProfileCollections(profile).find(
    (item) => item?.type === "home"
  );

  if (!home) return null;

  const collection = home.collection || null;
  const collectionId =
    collection?.id ||
    home.collectionId ||
    null;

  if (!collectionId) return null;

  return {
    ...(collection || {}),
    id: collectionId,
    storyIdList: Array.isArray(collection?.storyIdList)
      ? collection.storyIdList
      : [],
  };
}

function getRelationshipId(relation) {
  return (
    relation?.stId ||
    relation?.id ||
    relation?._id ||
    null
  );
}

function findUpdatedCollection(value, seen = new Set()) {
  if (!value || typeof value !== "object" || seen.has(value)) {
    return null;
  }

  seen.add(value);

  if (
    !Array.isArray(value) &&
    Array.isArray(value.storyIdList)
  ) {
    return value;
  }

  const values = Array.isArray(value)
    ? value
    : Object.values(value);

  for (const item of values) {
    const found = findUpdatedCollection(item, seen);

    if (found) return found;
  }

  return null;
}

export default function PageViewButtonRow({
  page,
  authorProfile,
  profile,
  setCommenting,
  previewLength = 300,
}) {
  const dispatch = useDispatch();
  const { openDialog } = useDialog();
  const { showAlert } = useAlert();

  const reduxProfile = useSelector(
    (state) => state?.users?.currentProfile
  );

  const activeProfile = profile || reduxProfile || null;

  const bookmarkLock = useRef(false);

  const [homeCol, setHomeCol] = useState(null);
  const [savingBookmark, setSavingBookmark] = useState(false);

  /*
   * Resolve Home once.
   *
   * Supports:
   * profileToCollections[].collection
   * profileToCollections[].collectionId
   */
  useEffect(() => {
    setHomeCol(getHomeCollection(activeProfile));
  }, [activeProfile]);

  /*
   * Bookmark state.
   */
  const existingRelation = homeCol?.storyIdList?.find(
    (item) =>
      String(item?.storyId) === String(page?.id)
  );

  const homeBookmarked = Boolean(existingRelation);

  /*
   * Share.
   */
  const onClickShare = () => {
    if (!page?.id) return;

    openDialog({
      title: "Doing more",
      scrollY: false,
      text: (
        <ShareList
          page={page}
          profile={activeProfile}
          authorProfile={authorProfile || page?.author}
          previewLength={previewLength}
        />
      ),
    });
  };

  /*
   * Home bookmark.
   */
  const handleBookmark = async () => {
    if (bookmarkLock.current || !page?.id) return;

    if (!activeProfile?.id) {
      showAlert({
        message: "Please sign in to save stories.",
        type: AlertType.error,
      });
      return;
    }

    if (!homeCol?.id) {
      showAlert({
        message: "Your Home collection isn't available yet.",
        type: AlertType.error,
      });
      return;
    }

    bookmarkLock.current = true;
    setSavingBookmark(true);

    try {
      if (existingRelation) {
        const stId = getRelationshipId(existingRelation);

        if (!stId) {
          throw new Error(
            "The bookmark relationship ID is missing. Please refresh and try again."
          );
        }

        const result = await dispatch(
          deleteStoryFromCollection({ stId })
        );

        checkResult(
          result,
          () => {
            setHomeCol((current) => ({
              ...current,
              storyIdList: (
                current?.storyIdList || []
              ).filter(
                (item) =>
                  String(item?.storyId) !== String(page.id)
              ),
            }));

            showAlert({
              message: "Removed from Home.",
              type: AlertType.success,
            });
          },
          (error) => {
            showAlert({
              message:
                error?.message ||
                "Couldn't remove this story from Home.",
              type: AlertType.error,
            });
          }
        );

        return;
      }

      const result = await dispatch(
        addStoryListToCollection({
          id: homeCol.id,
          list: [page.id],
          profile: activeProfile,
        })
      );

      checkResult(
        result,
        (payload) => {
          const updatedCollection =
            findUpdatedCollection(payload);

          if (updatedCollection) {
            setHomeCol(updatedCollection);
          } else {
            // Optimistic local update if the action doesn't
            // return the updated collection.
            setHomeCol((current) => ({
              ...current,
              storyIdList: [
                ...(current?.storyIdList || []),
                {
                  storyId: page.id,
                  story: page,
                },
              ],
            }));
          }

          showAlert({
            message: "Saved to Home.",
            type: AlertType.success,
          });
        },
        (error) => {
          showAlert({
            message:
              error?.message ||
              "Couldn't save this story.",
            type: AlertType.error,
          });
        }
      );
    } catch (error) {
      console.error("Home bookmark error:", error);

      showAlert({
        message:
          error?.message ||
          "Something went wrong. Please try again.",
        type: AlertType.error,
      });
    } finally {
      bookmarkLock.current = false;
      setSavingBookmark(false);
    }
  };

  if (!page) return null;

  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3">
      <button
        type="button"
        onClick={setCommenting}
        className={`${styles.button.base} ${styles.button.primary}`}
      >
        Comment
      </button>

      <div className="flex items-center gap-2">
        {/* Share */}
        <button
          type="button"
          onClick={onClickShare}
          aria-label="More sharing options"
          className="text-plumb-mint dark:text-plumb-mintLight"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-[26px] w-[26px]"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 16V3" />
            <path d="m7 8 5-5 5 5" />
            <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
          </svg>
        </button>

        {/* Home bookmark */}
        <button
          type="button"
          onClick={handleBookmark}
          disabled={savingBookmark || !activeProfile?.id}
          aria-label={
            savingBookmark
              ? "Updating Home"
              : homeBookmarked
                ? "Remove from Home"
                : "Save to Home"
          }
          aria-pressed={homeBookmarked}
          className={`${styles.button.iconUtility} ${
            homeBookmarked ? styles.button.utilityActive : ""
          } disabled:cursor-wait disabled:opacity-70`}
        >
          {savingBookmark ? (
            <span className="loading loading-spinner loading-sm" />
          ) : homeBookmarked ? (
            unfillBookmark
          ) : (
            fullBookmark
          )}
        </button>
      </div>
    </div>
  );
}


// import { useEffect, useRef, useState } from "react";
// import { useDispatch } from "react-redux";

// import { useDialog } from "../../domain/usecases/useDialog";
// import ShareList from "./ShareList";

// import {
//   addStoryListToCollection,
//   deleteStoryFromCollection,
// } from "../../actions/CollectionActions";

// import checkResult from "../../core/checkResult";
// import { useAlert } from "../../core/useAlert";
// import styles from "../../styles/style";

// const fullBookmark = (
//   <svg
//     viewBox="0 0 24 24"
//     width="28"
//     height="28"
//     className="text-plumb-mint dark:text-plumb-mintLight"
//     fill="currentColor"
//     aria-hidden="true"
//   >
//     <path d="M5,21V5Q5,4.17 5.59,3.59T7,3h6q0,0.57 0,1q0,0.42 0,1H7V17.95l5-2.15l5,2.15V11q0.57 0 1,0t1,0V21l-7-3L5,21ZM7,5h6H12H7ZM17,9V7H15V5h2V3h2V5h2V7H19V9H17Z" />
//   </svg>
// );

// const unfillBookmark = (
//   <svg
//     viewBox="0 0 24 24"
//     width="24"
//     height="24"
//     className="text-plumb-mint dark:text-plumb-mintLight"
//     fill="currentColor"
//     aria-hidden="true"
//   >
//     <path d="M5,21V5Q5,4.17 5.59,3.59T7,3H17q0.82,0 1.41,0.59T19,5V21l-7-3L5,21Z" />
//   </svg>
// );

// export default function PageViewButtonRow({
//   page,
//   authorProfile,
//   profile,
//   setCommenting,
// }) {
//   const dispatch = useDispatch();
//   const { openDialog } = useDialog();
//   const { showAlert } = useAlert();

//   const bookmarkLock = useRef(false);

//   const [homeCol, setHomeCol] = useState(null);
//   const [archiveCol, setArchiveCol] = useState(null);

//   const [archiveBookmarked, setArchiveBookmarked] = useState(false);
//   const [savingBookmark, setSavingBookmark] = useState(false);

//   // Resolve Home and Archive collections from the loaded profile.
//   useEffect(() => {
//     const collections = profile?.profileToCollections ?? [];

//     setHomeCol(
//       collections.find(({ type }) => type === "home")?.collection ?? null
//     );

//     setArchiveCol(
//       collections.find(({ type }) => type === "archive")?.collection ?? null
//     );
//   }, [profile]);

//   // Archive state is owned by ShareList, not the Home bookmark button.
//   useEffect(() => {
//     const isSaved = archiveCol?.storyIdList?.some(
//       ({ storyId }) => storyId === page?.id
//     );

//     setArchiveBookmarked(Boolean(isSaved));
//   }, [archiveCol, page?.id]);

//   // The button-row bookmark always reflects Home.
//   const homeBookmarked = Boolean(
//     homeCol?.storyIdList?.some(({ storyId }) => storyId === page?.id)
//   );

//   const handleBookmark = async () => {
//     if (bookmarkLock.current || !page?.id || !profile) return;

//     if (!homeCol?.id) {
//       showAlert({
//         message: "Your Home collection isn't available yet. Please try again.",
//         type: "error",
//       });
//       return;
//     }

//     bookmarkLock.current = true;
//     setSavingBookmark(true);

//     const existingRelation = homeCol.storyIdList?.find(
//       ({ storyId }) => storyId === page.id
//     );

//     try {
//       const result = existingRelation
//         ? await dispatch(
//             deleteStoryFromCollection({
//               stId: existingRelation.id,
//             })
//           )
//         : await dispatch(
//             addStoryListToCollection({
//               id: homeCol.id,
//               list: [page.id],
//               profile,
//             })
//           );

//       checkResult(
//         result,
//         () => {
//           if (existingRelation) {
//             setHomeCol((current) => ({
//               ...current,
//               storyIdList: (current?.storyIdList ?? []).filter(
//                 ({ id }) => id !== existingRelation.id
//               ),
//             }));
//           } else {
//             // Use the updated collection returned by the add action.
//             const updatedCollection =
//               result.payload?.collection ?? result.payload;

//             if (updatedCollection?.storyIdList) {
//               setHomeCol(updatedCollection);
//             }
//           }

//           showAlert({
//             message: existingRelation
//               ? "Removed from Home."
//               : "Saved to Home.",
//             type: "success",
//           });
//         },
//         (error) => {
//           console.error("Home bookmark error:", error);

//           showAlert({
//             message: existingRelation
//               ? "Couldn't remove this story from Home."
//               : "Couldn't save this story. Please try again.",
//             type: "error",
//           });
//         }
//       );
//     } catch (error) {
//       console.error("Home bookmark error:", error);

//       showAlert({
//         message: "Something went wrong. Please try again.",
//         type: "error",
//       });
//     } finally {
//       bookmarkLock.current = false;
//       setSavingBookmark(false);
//     }
//   };

//   const onClickShare = () => {
//     openDialog({
//       title: "Doing more",
//       text: (
//         <ShareList

//   profile={currentProfile}
//   authorProfile={page.author}
//   previewLength={previewLength}
//           page={page}      
//           archive={archiveCol}
//           bookmark={archiveBookmarked}
//           setArchive={setArchiveCol}
//           setBookmarked={setArchiveBookmarked}
//         />
//       ),
//     });
//   };

//   if (!page || !profile) return null;

//   return (
//     <div className="flex items-center justify-between gap-3 px-4 py-3">
//       <button
//         type="button"
//         onClick={setCommenting}
//         className={`${styles.button.base} ${styles.button.primary}`}
//       >
//         Comment
//       </button>

//       <div className="flex items-center gap-2">
//         {/* Share / Archive actions */}
//         <button
//           type="button"
//           onClick={onClickShare}
//           aria-label="More sharing options"
//           className="text-plumb-mint dark:text-plumb-mintLight"
//         >
//           <svg
//             viewBox="0 0 24 24"
//             className="h-[26px] w-[26px]"
//             fill="none"
//             stroke="currentColor"
//             strokeWidth="1.7"
//             strokeLinecap="round"
//             strokeLinejoin="round"
//             aria-hidden="true"
//           >
//             <path d="M12 16V3" />
//             <path d="m7 8 5-5 5 5" />
//             <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
//           </svg>
//         </button>

//         {/* Home bookmark */}
//         <button
//           type="button"
//           onClick={handleBookmark}
//           disabled={savingBookmark}
//           aria-label={
//             savingBookmark
//               ? "Updating Home"
//               : homeBookmarked
//                 ? "Remove from Home"
//                 : "Save to Home"
//           }
//           aria-pressed={homeBookmarked}
//           className={`${styles.button.iconUtility} ${
//             homeBookmarked ? styles.button.utilityActive : ""
//           } disabled:cursor-wait disabled:opacity-70`}
//         >
//           {savingBookmark ? (
//             <span className="loading loading-spinner loading-sm" />
//           ) : !homeBookmarked ? (
//             fullBookmark
//           ) : (
//             unfillBookmark
//           )}
//         </button>
//       </div>
//     </div>
//   );
// }
