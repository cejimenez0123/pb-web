
import { useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useIonRouter } from "@ionic/react";

import {
  addStoryListToCollection,
  addCollectionListToCollection,
  createCollection,
  setCollectionInView,
} from "../../actions/CollectionActions";

import {
  clearPagesInView,
  setPagesInView,
} from "../../actions/PageActions";

import Paths from "../../core/paths";
import checkResult from "../../core/checkResult";
import { useDialog } from "../../domain/usecases/useDialog";
import styles from "../../styles/style";
import "../../App.css";

const INITIAL_FORM = {
  name: "",
  purpose: "",
  isPrivate: true,
  isOpenCollaboration: false,
};

function FieldLabel({ htmlFor, eyebrow, description }) {
  return (
    <div className="mb-2">
      <label
        htmlFor={htmlFor}
        className="
          block text-xs font-semibold uppercase
          tracking-[0.12em] text-plumb-muted
          dark:text-plumb-darkMuted
        "
      >
        {eyebrow}
      </label>

      {description && (
        <p
          id={`${htmlFor}-description`}
          className="
            mt-1 text-sm leading-relaxed
            text-plumb-muted dark:text-plumb-darkMuted
          "
        >
          {description}
        </p>
      )}
    </div>
  );
}

function SettingRow({ id, title, description, action }) {
  return (
    <div className="
      flex flex-col gap-3 py-2
      sm:flex-row sm:items-center sm:justify-between
    ">
      <div className="min-w-0">
        <label
          htmlFor={id}
          className="
            block text-sm font-medium
            text-plumb-ink dark:text-plumb-darkText
          "
        >
          {title}
        </label>

        {description && (
          <p
            id={`${id}-description`}
            className="
              mt-1 max-w-lg text-sm leading-relaxed
              text-plumb-muted dark:text-plumb-darkMuted
            "
          >
            {description}
          </p>
        )}
      </div>

      <div className="shrink-0 self-start sm:self-center">
        {action}
      </div>
    </div>
  );
}

function resolveAction(result, message) {
  return new Promise((resolve, reject) => {
    checkResult(
      result,
      resolve,
      (error) => reject(error || new Error(message))
    );
  });
}

function getErrorMessage(error, fallback) {
  if (typeof error === "string") return error;

  return (
    error?.message ||
    error?.error?.message ||
    fallback
  );
}

export default function CreateCollectionForm({
  initPages = [],
  initCollections = [],
}) {
  const dispatch = useDispatch();
  const router = useIonRouter();
  const { closeDialog } = useDialog();

  const currentProfile = useSelector(
    (state) => state.users.currentProfile
  );

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [createdPending, setCreatedPending] = useState(false);

  // Prevent rapid duplicate submissions before React updates state.
  const submittingRef = useRef(false);

  // Preserve the created Room and track which additions succeeded.
  // This prevents creating another Room if an initial addition fails.
  const pendingRoomRef = useRef(null);

  const pages = Array.isArray(initPages)
    ? initPages.filter(Boolean)
    : [];

  const collections = Array.isArray(initCollections)
    ? initCollections.filter(Boolean)
    : [];

  const initialCount = pages.length + collections.length;

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));

    setError(null);
  };

  const handleVisibilityChange = (isPrivate) => {
    setFormData((previous) => ({
      ...previous,
      isPrivate,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submittingRef.current) return;

    const name = formData.name.trim();
    const purpose = formData.purpose.trim();

    // A previously created Room must be completed, not recreated.
    if (!pendingRoomRef.current) {
      if (!name) {
        setError("Give your Room a title before creating it.");
        return;
      }

      if (!currentProfile?.id) {
        setError(
          "We couldn't determine your profile. Please try again."
        );
        return;
      }
    }

    submittingRef.current = true;
    setSubmitting(true);
    setError(null);

    try {
      let pending = pendingRoomRef.current;

      // 1. Create the Room only once.
      if (!pending) {
        const result = await dispatch(
          createCollection({
            title: name,
            purpose,
            isPrivate: formData.isPrivate,
            profileId: currentProfile.id,
            isOpenCollaboration: formData.isOpenCollaboration,
          })
        );

        const payload = await resolveAction(
          result,
          "Failed to create Room."
        );

        const collection = payload?.collection;

        if (!collection?.id) {
          throw new Error("The Room was created without a valid ID.");
        }

        pending = {
          collection,
          storyList: pages,
          collectionIdList: collections
            .map((item) =>
              typeof item === "string" ? item : item?.id
            )
            .filter(Boolean),
          storyAdded: pages.length === 0,
          collectionsAdded: collections.length === 0,
          storyPayload: null,
          collectionPayload: null,
        };

        pendingRoomRef.current = pending;
        setCreatedPending(true);
      }

      const additions = [];

      // 2. Add initial Stories, if not already successfully added.
      if (!pending.storyAdded) {
        additions.push({
          key: "stories",
          promise: dispatch(
            addStoryListToCollection({
              id: pending.collection.id,
              list: pending.storyList,
              profile: currentProfile,
            })
          ).then((result) =>
            resolveAction(
              result,
              "The Room was created, but its selected Stories could not be added."
            )
          ),
        });
      }

      // 3. Add existing Rooms, if not already successfully added.
      if (!pending.collectionsAdded) {
        additions.push({
          key: "collections",
          promise: dispatch(
            addCollectionListToCollection({
              id: pending.collection.id,
              list: pending.collectionIdList,
              profile: currentProfile,
            })
          ).then((result) =>
            resolveAction(
              result,
              "The Room was created, but its selected Rooms could not be added."
            )
          ),
        });
      }

      // Run independent additions concurrently, but record each result
      // separately so a retry only repeats failed operations.
      const results = await Promise.allSettled(
        additions.map((addition) => addition.promise)
      );

      const failures = [];

      results.forEach((result, index) => {
        const key = additions[index].key;

        if (result.status === "fulfilled") {
          if (key === "stories") {
            pending.storyAdded = true;
            pending.storyPayload = result.value;
          } else {
            pending.collectionsAdded = true;
            pending.collectionPayload = result.value;
          }
        } else {
          failures.push(result.reason);
        }
      });

      if (failures.length) {
        throw new Error(
          getErrorMessage(
            failures[0],
            "The Room was created, but some initial content could not be added. You can retry."
          )
        );
      }

      // 4. Update the view state.
      const updatedCollection =
        pending.collectionPayload?.collection ||
        pending.storyPayload?.collection ||
        pending.collection;

      dispatch(clearPagesInView());

      dispatch(
        setCollectionInView({
          collection: updatedCollection,
        })
      );

      if (pending.storyList.length > 0) {
        dispatch(
          setPagesInView({
            pages:
              pending.storyPayload?.stories ||
              pending.storyList,
          })
        );
      }

      // 5. Clear the pending state before closing and navigating.
      const collectionId = pending.collection.id;

      pendingRoomRef.current = null;
      setCreatedPending(false);
      setFormData(INITIAL_FORM);

      closeDialog();

      router.push(
        Paths.collection.createRoute(collectionId)
      );
    } catch (submitError) {
      console.error("Error creating collection:", submitError);

      const fallback = pendingRoomRef.current
        ? "Your Room was created, but some initial content could not be added. Try again to complete it."
        : "Something went wrong while creating the Room.";

      setError(getErrorMessage(submitError, fallback));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const disabled = submitting || createdPending;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-busy={submitting}
      className="flex w-[100%] flex-col gap-7"
    >
      {/* Title */}
      <div>
        <FieldLabel
          htmlFor="collection-name"
          eyebrow="Title"
          description="Give this Room a name you'll recognize later."
        />

        <input
          id="collection-name"
          name="name"
          type="text"
          value={formData.name}
          onChange={handleChange}
          placeholder="Winter pieces"
          autoComplete="off"
          autoFocus
          required
          maxLength={100}
          readOnly={disabled}
          aria-invalid={Boolean(error && !formData.name.trim())}
          aria-describedby="collection-name-description"
          className="
            w-[100%] rounded-xl border border-plumb-border
            bg-plumb-paper px-4 py-4 text-base
            text-plumb-ink shadow-sm outline-none transition
            placeholder:text-plumb-subtle
            focus:border-plumb-mint focus:ring-2
            focus:ring-plumb-focus/30
            read-only:opacity-70
            dark:border-white/15 dark:bg-plumb-dark-surface
            dark:text-plumb-darkText
            dark:placeholder:text-plumb-darkMuted
          "
        />
      </div>

      {/* Purpose */}
      <div>
        <FieldLabel
          htmlFor="collection-purpose"
          eyebrow="What is it for?"
          description="You can change your mind later."
        />

        <textarea
          id="collection-purpose"
          name="purpose"
          value={formData.purpose}
          onChange={handleChange}
          placeholder="What do you want to gather here?"
          rows={4}
          maxLength={1000}
          readOnly={disabled}
          aria-describedby="collection-purpose-description"
          className="
            min-h-28 w-[100%] resize-y rounded-xl
            border border-plumb-border bg-plumb-paper
            px-4 py-3 text-base leading-relaxed
            text-plumb-ink shadow-sm outline-none transition
            placeholder:text-plumb-subtle
            focus:border-plumb-mint focus:ring-2
            focus:ring-plumb-focus/30
            read-only:opacity-70
            dark:border-white/15 dark:bg-plumb-dark-surface
            dark:text-plumb-darkText
            dark:placeholder:text-plumb-darkMuted
          "
        />
      </div>

      {/* Visibility */}
      <fieldset disabled={disabled}>
        <legend className="
          mb-3 text-xs font-semibold uppercase
          tracking-[0.12em] text-plumb-muted
          dark:text-plumb-darkMuted
        ">
          Who can read it?
        </legend>

        <div className="flex flex-col gap-2">
          <label
            className={`
              flex cursor-pointer items-start gap-3
              rounded-xl px-3 py-3 transition-colors
              ${
                formData.isPrivate
                  ? "bg-plumb-surface dark:bg-plumb-dark-surface"
                  : "hover:bg-plumb-surface/60 dark:hover:bg-plumb-dark-surface/60"
              }
            `}
          >
            <input
              type="radio"
              name="visibility"
              value="private"
              checked={formData.isPrivate}
              onChange={() => handleVisibilityChange(true)}
              className="
                mt-1 h-4 w-4 shrink-0 accent-plumb-mint
                focus-visible:outline-none
                focus-visible:ring-2 focus-visible:ring-plumb-focus
                focus-visible:ring-offset-2
                dark:focus-visible:ring-offset-plumb-dark-surface
              "
            />

            <span className="min-w-0">
              <span className="
                block text-sm font-medium
                text-plumb-ink dark:text-plumb-darkText
              ">
                Only me and people I give access to
              </span>

              <span className="
                mt-1 block text-sm leading-relaxed
                text-plumb-muted dark:text-plumb-darkMuted
              ">
                Keep the Room private. You can give people access through its roles later.
              </span>
            </span>
          </label>

          <label
            className={`
              flex cursor-pointer items-start gap-3
              rounded-xl px-3 py-3 transition-colors
              ${
                !formData.isPrivate
                  ? "bg-plumb-surface dark:bg-plumb-dark-surface"
                  : "hover:bg-plumb-surface/60 dark:hover:bg-plumb-dark-surface/60"
              }
            `}
          >
            <input
              type="radio"
              name="visibility"
              value="public"
              checked={!formData.isPrivate}
              onChange={() => handleVisibilityChange(false)}
              className="
                mt-1 h-4 w-4 shrink-0 accent-plumb-mint
                focus-visible:outline-none
                focus-visible:ring-2 focus-visible:ring-plumb-focus
                focus-visible:ring-offset-2
                dark:focus-visible:ring-offset-plumb-dark-surface
              "
            />

            <span className="min-w-0">
              <span className="
                block text-sm font-medium
                text-plumb-ink dark:text-plumb-darkText
              ">
                Anyone who can find it
              </span>

              <span className="
                mt-1 block text-sm leading-relaxed
                text-plumb-muted dark:text-plumb-darkMuted
              ">
                The Room isn't private.
              </span>
            </span>
          </label>
        </div>
      </fieldset>

      {/* Collaboration */}
      <fieldset disabled={disabled}>
        <legend className="
          mb-2 text-xs font-semibold uppercase
          tracking-[0.12em] text-plumb-muted
          dark:text-plumb-darkMuted
        ">
          Collaboration
        </legend>

        <SettingRow
          id="open-collaboration"
          title="Open collaboration"
          description="People who can find this Room can add to it when collaboration is open."
          action={
            <input
              id="open-collaboration"
              type="checkbox"
              name="isOpenCollaboration"
              checked={formData.isOpenCollaboration}
              onChange={handleChange}
              aria-describedby="open-collaboration-description"
              className="
                h-5 w-5 cursor-pointer rounded
                accent-plumb-mint
                focus-visible:outline-none
                focus-visible:ring-2 focus-visible:ring-plumb-focus
                focus-visible:ring-offset-2
                dark:focus-visible:ring-offset-plumb-dark-surface
              "
            />
          }
        />
      </fieldset>

      {/* Initial content */}
      {initialCount > 0 && (
        <section
          className="
            rounded-xl bg-plumb-surface px-4 py-4
            dark:bg-plumb-dark-surface
          "
          aria-labelledby="initial-content-title"
        >
          <p
            id="initial-content-title"
            className="
              text-xs font-semibold uppercase tracking-[0.12em]
              text-plumb-muted dark:text-plumb-darkMuted
            "
          >
            Starting with your selections
          </p>

          <p className="
            mt-2 text-sm leading-relaxed
            text-plumb-ink dark:text-plumb-darkText
          ">
            {[
              pages.length > 0
                ? `${pages.length} ${pages.length === 1 ? "Story" : "Stories"}`
                : null,
              collections.length > 0
                ? `${collections.length} ${collections.length === 1 ? "Room" : "Rooms"}`
                : null,
            ]
              .filter(Boolean)
              .join(" and ")}{" "}
            will be added to this Room when you create it.
          </p>
        </section>
      )}

      {/* Retry explanation */}
      {createdPending && (
        <p
          className="
            rounded-xl bg-plumb-surface px-4 py-3
            text-sm leading-relaxed text-plumb-ink
            dark:bg-plumb-dark-surface dark:text-plumb-darkText
          "
          role="status"
        >
          Your Room has been created. Retry to finish adding the selected content.
        </p>
      )}

      {/* Error */}
      {error && (
        <p
          id="collection-form-error"
          role="alert"
          aria-live="assertive"
          className="
            rounded-xl bg-red-50 px-4 py-3
            text-sm leading-relaxed text-red-800
            dark:bg-red-950/30 dark:text-red-200
          "
        >
          {error}
        </p>
      )}

      {/* Submit */}
      <button
        type="submit"
        disabled={submitting}
        aria-busy={submitting}
        className={`
          ${styles.button.base}
          ${styles.button.primary}
          w-[100%] justify-center
          disabled:cursor-not-allowed disabled:opacity-60
        `}
      >
        {submitting
          ? "Making your Room..."
          : createdPending
            ? "Retry adding content"
            : "Make it"}
      </button>
    </form>
  );
}

// import { useState } from "react";
// import { useDispatch, useSelector } from "react-redux";
// import { useIonRouter } from "@ionic/react";

// import {
//   addStoryListToCollection,
//   addCollectionListToCollection,
//   createCollection,
//   setCollectionInView,
// } from "../../actions/CollectionActions";

// import {
//   clearPagesInView,
//   setPagesInView,
// } from "../../actions/PageActions";

// import Paths from "../../core/paths";
// import checkResult from "../../core/checkResult";
// import { useDialog } from "../../domain/usecases/useDialog";
// import styles from "../../styles/style";
// import "../../App.css";
// import ErrorMessage from "../ErrorMessage";

// const INITIAL_FORM = {
//   name: "",
//   purpose: "",
//   isPrivate: true,
//   isOpenCollaboration: false,
// };

// function FieldLabel({ htmlFor, eyebrow, description }) {
//   return (
//     <div className="mb-2">
//       <label
//         htmlFor={htmlFor}
//         className="block text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-soft"
//       >
//         {eyebrow}
//       </label>

//       <p
//         id={`${htmlFor}-description`}
//         className="mt-1 text-sm leading-5 text-gray-500 dark:text-gray-400"
//       >
//         {description}
//       </p>
//     </div>
//   );
// }




// function SettingRow({ title, description, action }) {
//   return (
//     <div className="
//       flex flex-col gap-4 py-2
//       sm:flex-row sm:items-center sm:justify-between
//     ">
//       <div className="min-w-0">
//         <h3 className="
//           text-sm font-medium text-plumb-ink
//           dark:text-plumb-darkText
//         ">
//           {title}
//         </h3>

//         <p className="
//           mt-1 max-w-lg text-sm leading-relaxed
//           text-plumb-muted dark:text-plumb-darkMuted
//         ">
//           {description}
//         </p>
//       </div>

//       <div className="shrink-0 self-start sm:self-center">
//         {action}
//       </div>
//     </div>
//   );
// }


// function resolveAction(result, message) {
//   return new Promise((resolve, reject) => {
//     checkResult(
//       result,
//       resolve,
//       (error) => reject(error || new Error(message))
//     );
//   });
// }

// export default function CreateCollectionForm({
//   initPages = [],
//   initCollections = [],
// }) {
//   const dispatch = useDispatch();
//   const router = useIonRouter();
//   const { closeDialog } = useDialog();

//   const currentProfile = useSelector(
//     (state) => state.users.currentProfile
//   );

//   const [formData, setFormData] = useState(INITIAL_FORM);
//   const [submitting, setSubmitting] = useState(false);
//   const [error, setError] = useState(null);

//   const handleChange = (event) => {
//     const { name, value, type, checked } = event.target;

//     setFormData((previous) => ({
//       ...previous,
//       [name]: type === "checkbox" ? checked : value,
//     }));

//     setError(null);
//   };

//   const handleSubmit = async (event) => {
//     event.preventDefault();

//     if (submitting) return;

//     const name = formData.name.trim();
//     const purpose = formData.purpose.trim();

//     if (!name) {
//       setError("Give your Room a title before creating it.");
//       return;
//     }

//     if (!currentProfile?.id) {
//       setError("We couldn't determine your profile. Please try again.");
//       return;
//     }

//     setSubmitting(true);
//     setError(null);

//     try {
//       // 1. Create the Room.
//       const result = await dispatch(
//         createCollection({
//           title: name,
//           purpose,
//           isPrivate: formData.isPrivate,
//           profileId: currentProfile.id,
//           isOpenCollaboration: formData.isOpenCollaboration,
//         })
//       );

//       const collection = result?.payload?.collection;

//       if (!collection?.id) {
//         throw new Error(
//           result?.payload?.error?.message || "Failed to create Room."
//         );
//       }

//       // 2. Prepare the initial content.
//       const storyList = initPages.filter(Boolean);

//       const collectionIdList = initCollections
//         .filter(Boolean)
//         .map((item) =>
//           typeof item === "string" ? item : item.id
//         )
//         .filter(Boolean);

//       // 3. Add Stories and existing Rooms to the new Room.
//       const additions = [];

//       if (storyList.length > 0) {
//         additions.push(
//           dispatch(
//             addStoryListToCollection({
//               id: collection.id,
//               list: storyList,
//               profile: currentProfile,
//             })
//           ).then((result) =>
//             resolveAction(
//               result,
//               "The Room was created, but the selected Stories could not be added."
//             )
//           )
//         );
//       }

//       if (collectionIdList.length > 0) {
//         additions.push(
//           dispatch(
//             addCollectionListToCollection({
//               id: collection.id,
//               list: collectionIdList,
//               profile: currentProfile,
//             })
//           ).then((result) =>
//             resolveAction(
//               result,
//               "The Room was created, but the selected Rooms could not be added."
//             )
//           )
//         );
//       }

//       const payloads = await Promise.all(additions);

//       // 4. Update the view state.
//       const updatedCollection =
//         payloads.find((payload) => payload?.collection)?.collection ||
//         collection;

//       dispatch(clearPagesInView());

//       dispatch(
//         setCollectionInView({
//           collection: updatedCollection,
//         })
//       );

//       if (storyList.length > 0) {
//         const storyPayload = payloads.find(
//           (payload) => payload?.stories
//         );

//         dispatch(
//           setPagesInView({
//             pages: storyPayload?.stories || storyList,
//           })
//         );
//       }

//       // 5. Close and navigate.
//       setFormData(INITIAL_FORM);

//       closeDialog();

//       router.push(
//         Paths.collection.createRoute(collection.id)
//       );

//     } catch (submitError) {
//       console.error("Error creating collection:", submitError);

//       setError(
//         submitError?.message ||
//           "Something went wrong while creating the Room."
//       );
//     } finally {
//       setSubmitting(false);
//     }
//   };

//   const initialCount = initPages.length + initCollections.length;

//   return (
//     <form onSubmit={handleSubmit} noValidate className="space-y-7">
//       {/* Title */}
//       <div>
//         <FieldLabel
//           htmlFor="collection-name"
//           eyebrow="Title"
//           description="Give this Room a name you'll recognize later."
//         />

//         <input
//           id="collection-name"
//           name="name"
//           type="text"
//           value={formData.name}
//           onChange={handleChange}
//           placeholder="Winter pieces"
//           autoComplete="off"
//           autoFocus
//           aria-describedby="collection-name-description"
//           className="
//             w-[100%] rounded-xl border border-plumb-mintLight
//             bg-transparent px-4 py-4 text-lg text-gray-900
//             shadow-sm outline-none transition
//             placeholder:text-gray-400
//             focus:border-blueSea focus:ring-2 focus:ring-blueSea/20
//             dark:text-cream
//           "
//         />
//       </div>

//       {/* Purpose */}
//       <div>
//         <FieldLabel
//           htmlFor="collection-purpose"
//           eyebrow="What is it for?"
//           description="You can change your mind later."
//         />

//         <textarea
//           id="collection-purpose"
//           name="purpose"
//           value={formData.purpose}
//           onChange={handleChange}
//           placeholder="What do you want to gather here?"
//           rows={4}
//           aria-describedby="collection-purpose-description"
//           className="
//             min-h-[7rem] w-[100%] resize-y rounded-xl
//             border border-plumb-mintLight bg-transparent
//             px-4 py-4 text-base leading-6 text-gray-900
//             shadow-sm outline-none transition
//             placeholder:text-gray-400
//             focus:border-blueSea focus:ring-2 focus:ring-blueSea/20
//             dark:text-plumb-darkText
//           "
//         />
//       </div>

//       {/* Visibility */}
  
// <fieldset>
//   <legend className="
//     mb-3 text-xs font-semibold uppercase
//     tracking-[0.12em] text-plumb-muted
//     dark:text-plumb-darkMuted
//   ">
//     Who can read it?
//   </legend>

//   <div className="space-y-3">
//     <label className={`
//       flex cursor-pointer items-start gap-3
//       rounded-xl px-3 py-3 transition-colors
//       ${formData.isPrivate
//         ? "bg-plumb-surface dark:bg-plumb-dark-surface"
//         : "hover:bg-plumb-surface/60 dark:hover:bg-plumb-dark-surface/60"}
//     `}>
//       <input
//         type="radio"
//         name="visibility"
//         value="private"
//         checked={formData.isPrivate}
//         onChange={() =>
//           setFormData((previous) => ({
//             ...previous,
//             isPrivate: true,
//           }))
//         }
//         className="
//           mt-1 h-4 w-4 shrink-0 accent-plumb-mint
//           focus-visible:outline-none
//           focus-visible:ring-2 focus-visible:ring-plumb-focus
//         "
//       />

//       <span className="min-w-0">
//         <span className="
//           block text-sm font-medium text-plumb-ink
//           dark:text-plumb-darkText
//         ">
//           Only me and people I give access to
//         </span>

//         <span className="
//           mt-1 block text-sm leading-relaxed
//           text-plumb-muted dark:text-plumb-darkMuted
//         ">
//           Keep the Room private. You can add people through its roles later.
//         </span>
//       </span>
//     </label>

//     <label className={`
//       flex cursor-pointer items-start gap-3
//       rounded-xl px-3 py-3 transition-colors
//       ${!formData.isPrivate
//         ? "bg-plumb-surface dark:bg-plumb-dark-surface"
//         : "hover:bg-plumb-surface/60 dark:hover:bg-plumb-dark-surface/60"}
//     `}>
//       <input
//         type="radio"
//         name="visibility"
//         value="public"
//         checked={!formData.isPrivate}
//         onChange={() =>
//           setFormData((previous) => ({
//             ...previous,
//             isPrivate: false,
//           }))
//         }
//         className="
//           mt-1 h-4 w-4 shrink-0 accent-plumb-mint
//           focus-visible:outline-none
//           focus-visible:ring-2 focus-visible:ring-plumb-focus
//         "
//       />

//       <span className="min-w-0">
//         <span className="
//           block text-sm font-medium text-plumb-ink
//           dark:text-plumb-darkText
//         ">
//           Anyone who can find it
//         </span>

//         <span className="
//           mt-1 block text-sm leading-relaxed
//           text-plumb-muted dark:text-plumb-darkMuted
//         ">
//           The Room isn't private.
//         </span>
//       </span>
//     </label>
//   </div>
// </fieldset>


//       {/* Collaboration */}
//       <fieldset>
//         <legend className="
//           mb-3 block text-[0.68rem] font-semibold
//           uppercase tracking-[0.16em] text-soft
//         ">
//           Collaboration
//         </legend>

//         <SettingRow
//           title="Open collaboration"
//           description="People who can find this Room can add to it when collaboration is open."
//           action={
//             <input
//               id="open-collaboration"
//               type="checkbox"
//               name="isOpenCollaboration"
//               checked={formData.isOpenCollaboration}
//               onChange={handleChange}
//               aria-label="Enable open collaboration"
//               className="
//                 checkbox checkbox-md
//                 [--chkbg:theme(colors.green.700)]
//                 [--chkfg:white]
//                 checked:border-plumb-mint
//                 border-plumb-mintLight
//                 focus-visible:outline-none
//                 focus-visible:ring-2
//                 focus-visible:ring-plumb-focus
//                 focus-visible:ring-offset-2
//                 dark:checked:border-plumb-mintLight
//               "
//             />
//           }
//         />
//       </fieldset>

//       {/* Initial content */}
//       {initialCount > 0 && (
//         <section
//           className="
//             rounded-2xl border border-blueSea/20
//             bg-softBlue/20 px-4 py-4
//             dark:bg-plumb-surface
//           "
//           aria-labelledby="initial-content-title"
//         >
//           <p
//             id="initial-content-title"
//             className="
//               text-[0.68rem] font-semibold uppercase
//               tracking-[0.16em] text-blueSea
//             "
//           >
//             Starting with your selections
//           </p>

//           <p className="mt-1 text-sm leading-5 text-gray-600 dark:text-gray-300">
//             {[
//               initPages.length > 0
//                 ? `${initPages.length} ${initPages.length === 1 ? "Story" : "Stories"}`
//                 : null,
//               initCollections.length > 0
//                 ? `${initCollections.length} ${initCollections.length === 1 ? "Room" : "Rooms"}`
//                 : null,
//             ]
//               .filter(Boolean)
//               .join(" and ")}{" "}
//             will be added to this Room when you create it.
//           </p>
//         </section>
//       )}

//       <ErrorMessage error={error} />

//       <button
//         type="submit"
//         disabled={submitting}
//     className={`
//   ${styles.button.base}
//   ${styles.button.primary}
//   w-[100%] justify-center
//   disabled:cursor-not-allowed disabled:opacity-60
// `}
//       >
//         {submitting ? "Making your Room..." : "Make it"}
//       </button>
//     </form>
//   );
// }
