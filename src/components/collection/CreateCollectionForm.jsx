
import { useState } from "react";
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
        className="block text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-soft"
      >
        {eyebrow}
      </label>

      <p
        id={`${htmlFor}-description`}
        className="mt-1 text-sm leading-5 text-gray-500 dark:text-gray-400"
      >
        {description}
      </p>
    </div>
  );
}

function ErrorMessage({ error }) {
  if (!error) return null;

  return (
    <div
      role="alert"
      className="
        rounded-2xl border border-red-300 bg-red-50
        px-4 py-3 text-sm leading-5 text-red-800
        dark:border-red-900 dark:bg-red-950/30 dark:text-red-200
      "
    >
      {typeof error === "string"
        ? error
        : error?.message || "Something went wrong while creating the Room."}
    </div>
  );
}

function SettingRow({ title, description, action }) {
  return (
    <div className="rounded-xl border border-plumb-mintLight p-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h3 className="text-sm font-medium text-text-primary dark:text-cream">
            {title}
          </h3>

          <p className="mt-1 text-sm leading-relaxed text-text-secondary">
            {description}
          </p>
        </div>

        <div className="shrink-0">{action}</div>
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

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));

    setError(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) return;

    const name = formData.name.trim();
    const purpose = formData.purpose.trim();

    if (!name) {
      setError("Give your Room a title before creating it.");
      return;
    }

    if (!currentProfile?.id) {
      setError("We couldn't determine your profile. Please try again.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      // 1. Create the Room.
      const result = await dispatch(
        createCollection({
          title: name,
          purpose,
          isPrivate: formData.isPrivate,
          profileId: currentProfile.id,
          isOpenCollaboration: formData.isOpenCollaboration,
        })
      );

      const collection = result?.payload?.collection;

      if (!collection?.id) {
        throw new Error(
          result?.payload?.error?.message || "Failed to create Room."
        );
      }

      // 2. Prepare the initial content.
      const storyList = initPages.filter(Boolean);

      const collectionIdList = initCollections
        .filter(Boolean)
        .map((item) =>
          typeof item === "string" ? item : item.id
        )
        .filter(Boolean);

      // 3. Add Stories and existing Rooms to the new Room.
      const additions = [];

      if (storyList.length > 0) {
        additions.push(
          dispatch(
            addStoryListToCollection({
              id: collection.id,
              list: storyList,
              profile: currentProfile,
            })
          ).then((result) =>
            resolveAction(
              result,
              "The Room was created, but the selected Stories could not be added."
            )
          )
        );
      }

      if (collectionIdList.length > 0) {
        additions.push(
          dispatch(
            addCollectionListToCollection({
              id: collection.id,
              list: collectionIdList,
              profile: currentProfile,
            })
          ).then((result) =>
            resolveAction(
              result,
              "The Room was created, but the selected Rooms could not be added."
            )
          )
        );
      }

      const payloads = await Promise.all(additions);

      // 4. Update the view state.
      const updatedCollection =
        payloads.find((payload) => payload?.collection)?.collection ||
        collection;

      dispatch(clearPagesInView());

      dispatch(
        setCollectionInView({
          collection: updatedCollection,
        })
      );

      if (storyList.length > 0) {
        const storyPayload = payloads.find(
          (payload) => payload?.stories
        );

        dispatch(
          setPagesInView({
            pages: storyPayload?.stories || storyList,
          })
        );
      }

      // 5. Close and navigate.
      setFormData(INITIAL_FORM);

      closeDialog();

      router.push(
        Paths.collection.createRoute(collection.id)
      );

    } catch (submitError) {
      console.error("Error creating collection:", submitError);

      setError(
        submitError?.message ||
          "Something went wrong while creating the Room."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const initialCount = initPages.length + initCollections.length;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-7">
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
          aria-describedby="collection-name-description"
          className="
            w-[100%] rounded-xl border border-plumb-mintLight
            bg-transparent px-4 py-4 text-lg text-gray-900
            shadow-sm outline-none transition
            placeholder:text-gray-400
            focus:border-blueSea focus:ring-2 focus:ring-blueSea/20
            dark:text-cream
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
          aria-describedby="collection-purpose-description"
          className="
            min-h-[7rem] w-[100%] resize-y rounded-xl
            border border-plumb-mintLight bg-transparent
            px-4 py-4 text-base leading-6 text-gray-900
            shadow-sm outline-none transition
            placeholder:text-gray-400
            focus:border-blueSea focus:ring-2 focus:ring-blueSea/20
            dark:text-plumb-darkText
          "
        />
      </div>

      {/* Visibility */}
      <fieldset>
        <legend className="
          mb-2 block text-[0.68rem] font-semibold
          uppercase tracking-[0.16em] text-soft
        ">
          Who can read it?
        </legend>

        <div className="overflow-hidden rounded-2xl border border-plumb-mintLight bg-transparent">
          <label className="
            flex cursor-pointer items-center gap-3
            border-b border-plumb-mintLight px-4 py-4
          ">
            <input
              type="radio"
              name="visibility"
              checked={formData.isPrivate}
              onChange={() =>
                setFormData((previous) => ({
                  ...previous,
                  isPrivate: true,
                }))
              }
              className="h-4 w-4 accent-blueSea"
            />

            <span className="min-w-0">
              <span className="block text-sm font-medium text-gray-900 dark:text-cream">
                Only me and people I give access to
              </span>

              <span className="mt-1 block text-xs leading-5 text-gray-500 dark:text-gray-400">
                Keep the Room private. You can add people
                through its roles later.
              </span>
            </span>
          </label>

          <label className="flex cursor-pointer items-center gap-3 px-4 py-4">
            <input
              type="radio"
              name="visibility"
              checked={!formData.isPrivate}
              onChange={() =>
                setFormData((previous) => ({
                  ...previous,
                  isPrivate: false,
                }))
              }
              className="h-4 w-4 accent-blueSea"
            />

            <span className="min-w-0">
              <span className="block text-sm font-medium text-gray-900 dark:text-cream">
                Anyone who can find it
              </span>

              <span className="mt-1 block text-xs leading-5 text-gray-500 dark:text-gray-400">
                The Room isn't private.
              </span>
            </span>
          </label>
        </div>
      </fieldset>

      {/* Collaboration */}
      <fieldset>
        <legend className="
          mb-3 block text-[0.68rem] font-semibold
          uppercase tracking-[0.16em] text-soft
        ">
          Collaboration
        </legend>

        <SettingRow
          title="Open collaboration"
          description="People who can find this Room can add to it when collaboration is open."
          action={
            <input
              id="open-collaboration"
              type="checkbox"
              name="isOpenCollaboration"
              checked={formData.isOpenCollaboration}
              onChange={handleChange}
              aria-label="Enable open collaboration"
              className="
                checkbox checkbox-md
                [--chkbg:theme(colors.green.700)]
                [--chkfg:white]
                checked:border-plumb-mint
                border-plumb-mintLight
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-plumb-focus
                focus-visible:ring-offset-2
                dark:checked:border-plumb-mintLight
              "
            />
          }
        />
      </fieldset>

      {/* Initial content */}
      {initialCount > 0 && (
        <section
          className="
            rounded-2xl border border-blueSea/20
            bg-softBlue/20 px-4 py-4
            dark:bg-plumb-surface
          "
          aria-labelledby="initial-content-title"
        >
          <p
            id="initial-content-title"
            className="
              text-[0.68rem] font-semibold uppercase
              tracking-[0.16em] text-blueSea
            "
          >
            Starting with your selections
          </p>

          <p className="mt-1 text-sm leading-5 text-gray-600 dark:text-gray-300">
            {[
              initPages.length > 0
                ? `${initPages.length} ${initPages.length === 1 ? "Story" : "Stories"}`
                : null,
              initCollections.length > 0
                ? `${initCollections.length} ${initCollections.length === 1 ? "Room" : "Rooms"}`
                : null,
            ]
              .filter(Boolean)
              .join(" and ")}{" "}
            will be added to this Room when you create it.
          </p>
        </section>
      )}

      <ErrorMessage error={error} />

      <button
        type="submit"
        disabled={submitting}
        className={
          styles.button.base +
          " " +
          styles.button.primary +
          " hover:bg-plumb-mintLight/40 dark:border-plumb-mintLight dark:border disabled:opacity-60"
        }
      >
        {submitting ? "Making your Room..." : "Make it"}
      </button>
    </form>
  );
}
