

import { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useIonRouter } from "@ionic/react";

import Paths from "../../core/paths";
import {
  deleteStoryFromCollection,
  deleteCollectionFromCollection,
  addCollectionListToCollection,
  addStoryListToCollection,
} from "../../actions/CollectionActions";
import checkResult from "../../core/checkResult";
import Pill from "../Pill";
import shortName from "../../core/shortName";
import { useAlert } from "../../core/useAlert";
import AlertType from "../../core/AlertType";
import styles from "../../styles/style";

export default function AddToItem({
  col,
  item,
  itemType = "story",
  onSuccess,
}) {
  const router = useIonRouter();
  const dispatch = useDispatch();
  const { showAlert } = useAlert();

  const currentProfile = useSelector(
    (state) => state.users.currentProfile
  );

  const [pending, setPending] = useState(false);
  const [found, setFound] = useState(null);

  const isStory = itemType === "story";
  const isCollection = itemType === "collection";
  const isSupported = isStory || isCollection;

  useEffect(() => {
    if (!item?.id || !col?.id || !isSupported) {
      setFound(null);
      return;
    }

    if (isStory) {
      const existingLink = item.collections?.find(
        (storyCollection) =>
          storyCollection?.collectionId === col.id
      );

      setFound(existingLink || null);
      return;
    }

    const existingLink = item.parentCollections?.find(
      (parentCollection) =>
        parentCollection?.parentCollectionId === col.id
    );

    setFound(existingLink || null);
  }, [item, col?.id, isStory, isCollection, isSupported]);

const handleAdd = async () => {
  if (!item?.id || !col?.id || pending || !isSupported) {
    return;
  }

  setPending(true);

  const handleError = (error) => {
    showAlert({
      message: error?.message || "Something went wrong.",
      type: AlertType.error,
    });
  };

  try {
    if (isCollection) {
      const result = await dispatch(
        addCollectionListToCollection({
          id: col.id,
          list: [item.id],
          profile: currentProfile,
        })
      );

   await   checkResult(
        result,
        (payload) => {
          // The API returns the child collection.
          // Its parentCollections contain the relationship.
          // const newLink = payload?.collection?.parentCollections?.find(
          //   (parent) => parent?.parentCollectionId === col.id
          // );
const newLink = payload?.collection?.parentCollections?.find(
  (parent) => parent?.parentCollectionId === col.id
);

setFound(newLink || null);
          if (!newLink?.id) {
            handleError(
              new Error("Unable to confirm the collection was added.")
            );
            return;
          }

          setFound(newLink);

          showAlert({
            message: "Added",
            type: AlertType.success,
          });

          onSuccess?.();
        },
        handleError
      );

      return;
    }

    const result = await dispatch(
      addStoryListToCollection({
        id: col.id,
        list: [item],
        profile: currentProfile,
      })
    );

      await   checkResult(
      result,
      (payload) => {
        // Find the StoryToCollection relationship,
        // not the Story itself.
      const newLink = payload?.stories
  ?.find((story) => story?.id === item.id)
  ?.collections?.find(
    (relationship) => relationship?.collectionId === col.id
  );

setFound(newLink || null);

        if (!newLink?.id) {
          handleError(
            new Error("Unable to confirm the story was added.")
          );
          return;
        }

        setFound(newLink);

        showAlert({
          message: "Added",
          type: AlertType.success,
        });

        onSuccess?.();
      },
      handleError
    );
  } catch (error) {
    handleError(error);
  } finally {
    setPending(false);
  }
};

 const handleRemove = async () => {
  if (!found?.id || pending) return;

  setPending(true);

  const handleError = (error) => {
    showAlert({
      message: error?.message || "Something went wrong.",
      type: AlertType.error,
    });
  };

  try {
    const result = isCollection
      ? await dispatch(
          deleteCollectionFromCollection({
            tcId: found.id,
          })
        )
      : await dispatch(
          deleteStoryFromCollection({
            stId: found.id,
          })
        );

   await checkResult(
      result,
      () => {
        setFound(null);

        showAlert({
          message: "Removed",
          type: AlertType.success,
        });

        onSuccess?.();
      },
      handleError
    );
  } catch (error) {
    handleError(error);
  } finally {
    setPending(false);
  }
};

  if (!col) {
    return (
      <div
        className={styles.addToCollection.skeleton}
        aria-hidden="true"
      />
    );
  }

  const collectionTitle =
    shortName(col.title, 25) || "Untitled";

  const canRemove = Boolean(found?.id);

  return (
    <div className={styles.pageShell.row.outer+" border border-1 border-plumb-mint/70  dark:border-plumb-surface"} >
      <button
        type="button"
    onClick={() =>
          router.push(Paths.collection.createRoute(col.id))
        }
      > 
        <span className={styles.addToCollection.rowTitle+" text-plumb-ink dark:text-plumb-surface text-lg truncate"}>
          {collectionTitle}
        </span>
      </button>

      {pending ? (
        <div
          className={styles.addToCollection.pending}
          role="status"
          aria-live="polite"
        >
          <span
            className={styles.addToCollection.spinner}
            aria-hidden="true"
          />
          <span>Loading</span>
        </div>
      ) : found ? (
        <Pill
          label="Added ✓"
          onClick={canRemove ? handleRemove : undefined}
       baseClass={styles.pill.interactive}
      
          
        />
      ) : (
        <Pill
          label="Add"
          onClick={handleAdd}
   baseClass={styles.pill.interactive}
      
        />
      )}
    </div>
  );
}