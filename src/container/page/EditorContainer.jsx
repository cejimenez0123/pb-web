
import "../../styles/Editor.css";
import "../../App.css";
import { useHistory, useLocation } from "react-router-dom";
import {
  saveDraft,
  getDraft,
  markDraftSynced,
  moveDraft,
  deleteDraft

} from "../../utils/storyCache.jsx"
import { useDispatch, useSelector } from "react-redux";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { IonContent, useIonRouter, useIonViewWillEnter } from "@ionic/react";
import { Preferences } from "@capacitor/preferences";
import axios from "axios";

import Paths from "../../core/paths";
import { PageType } from "../../core/constants";

import {
  createStory,
  deleteStory,
  getStory,
  updateStory,
} from "../../actions/StoryActions";

import {
  removeFromPaginatedKey,

  setHtmlContent,
  setPageInView,
  setPageType,

} from "../../actions/PageActions.jsx";

import { useAlert } from "../../core/useAlert.jsx";
import AlertType from "../../core/AlertType.js";

import EditorContext from "./EditorContext";
import FeedbackDialog from "../../components/page/FeedbackDialog";
import { useDialog } from "../../domain/usecases/useDialog.jsx";
import EditorDiv from "../../components/page/EditorDiv.jsx";
import TopBarDropdown from "../../components/page/TopBarDropdown.jsx";
import EditorFooter from "../../components/page/EditorFooter.jsx";

import Enviroment from "../../core/Enviroment.js";
import { useMediaQuery } from "react-responsive";
import styles from "../../styles/style.js";
import PageTypeSelector from "../../components/PageTypeSelector.jsx";
import ErrorBoundary from "../../ErrorBoundary.jsx";
import grabId from "../../core/grabId.jsx";

const CONTAINER =
  "mx-auto w-full max-w-3xl rounded-lg bg-base-bg p-4 shadow-sm md:p-6";

const DRIVE_TOKEN_KEY = "googledrivetoken";

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "fragment", label: "Fragment" },
  { value: "workshop", label: "Workshop" },
  { value: "finished", label: "Published" },
];



function normalizeType(value) {
  if (value === "text") {
    return PageType.text;
  }

  return value || PageType.text;
}


/*
 * Only fields that are persisted as editable story content
 * participate in save comparisons.
 */
function getEditableSnapshot(parameters = {}) {
  return {
    data: parameters.data ?? "",
    title: parameters.title ?? "",
    description: parameters.description ?? "",
    status: parameters.status || "draft",
    isPrivate: parameters.isPrivate ?? true,
    commentable: parameters.commentable ?? true,
    needsFeedback: parameters.needsFeedback ?? false,
    type: normalizeType(parameters.type),
  };
}

function snapshotsMatch(first, second) {
  if (!first || !second) return false;

  return (
    JSON.stringify(first) ===
    JSON.stringify(second)
  );
}

/*
 * ---------------------------------------------------------
 * COMPONENT
 * ---------------------------------------------------------
 */
export default function EditorContainer() {
const history = useHistory()
    const dispatch = useDispatch();
  const router = useIonRouter();
  const routeId = grabId(router.routeInfo.pathname);

  const {
    pageInView,
    pageType: sliceType,
  } = useSelector((state) => state.pages);

  const currentProfile = useSelector(
    (state) => state.users.currentProfile
  );



  const isNewStory = !routeId;
  const isIdValid =
    typeof routeId === "string" &&
    /^[a-f\d]{24}$/i.test(routeId);

  const [parameters, setParameters] = useState(() =>
    createEmptyParameters({
      routeId,
      type: sliceType,
      currentProfile,
    })
  );


const persistLatestRef = useRef()

 
  const { showAlert } = useAlert();

  const isPhone = useMediaQuery({
    query: "(max-width: 750px)",
  });

  const {
    openDialog,
    closeDialog,
    resetDialog,
  } = useDialog();

  


  /*
   * ---------------------------------------------------------
   * STATE
   * ---------------------------------------------------------
   */

 

  const [files, setFiles] = useState([]);
  const [accessToken, setAccessToken] = useState(null);
  const [isSaved, setIsSaved] = useState(true);
  const [saveError, setSaveError] = useState(false);
  const [openHashtag, setOpenHashtag] = useState(false);
const parametersRef = useRef(parameters);
const saveTimeoutRef = useRef(null);
const savePromiseRef = useRef(null);
const saveRequestedRef = useRef(false);
const lastSavedRef = useRef(null);
const isDeletedRef = useRef(false);
const isSavingRef = useRef(false);
const hasLoadedRef = useRef(false);
const routeIdentityRef = useRef(routeId || "new");
  // const type = normalizeType(
  //   parameters.type || initialType

  const showError = useCallback(
    (error) => {
      showAlert({
        message:
          error?.message ||
          "Something went wrong.",
        type: AlertType.error,
      });
    },
    [showAlert]
  );
const persistLatest = useCallback(async () => {
  if (!currentProfile?.id || isDeletedRef.current) return null;

  if (isSavingRef.current) {
    saveRequestedRef.current = true;
    return null;
  }

  const current = parametersRef.current;
  const userId = currentProfile.id;

  const resolvedId = current.id || routeId || null;
  const isCreating = !resolvedId;
  const storyId = resolvedId || "new";

  const snapshot = getEditableSnapshot(current);

  if (
    !isCreating &&
    snapshotsMatch(snapshot, lastSavedRef.current)
  ) {
    setIsSaved(true);
    setSaveError(false);
    return pageInView;
  }

  isSavingRef.current = true;

  try {
    // 1. Guarantee the submitted version is cached before
    // attempting the server save.
    await saveDraft({
      userId,
      storyId,
      draft: snapshot,
      baseSnapshot: lastSavedRef.current,
      baseUpdated: current.page?.updated ?? null,
    });

    if (isDeletedRef.current) return null;

    // 2. Persist to the server.
    const payload = {
      ...current,
      ...snapshot,
      id: resolvedId || undefined,
      authorId: userId,
      profileId: userId,
      profile: currentProfile,
    };

    const response = await dispatch(
      isCreating ? createStory(payload) : updateStory(payload)
    ).unwrap();

    if (isDeletedRef.current) return null;

    const savedStory = response?.story ?? response;
    const savedId = savedStory?.id || resolvedId;

    if (!savedId) {
      throw new Error("No story ID was returned.");
    }

    // 3. Give a new story its permanent cache identity.
    if (isCreating) {
      await moveDraft({
        userId,
        fromStoryId: "new",
        toStoryId: savedId,
      });

      // Prevent the route-change effect from resetting the editor.
      routeIdentityRef.current = savedId;
    }

    // 4. Confirm the submitted snapshot was saved.
    await markDraftSynced({
      userId,
      storyId: savedId,
      snapshot,
      serverUpdated: savedStory.updated ?? null,
    });

    lastSavedRef.current = snapshot;

    // 5. Preserve any edits made while the request was in flight.
    const latest = parametersRef.current;

    const next = {
      ...latest,
      id: savedId,
      page: savedStory,
    };

    parametersRef.current = next;
    setParameters(next);

    dispatch(setPageInView({ page: savedStory }));

    // 6. Replace the temporary route only for a new story.
    if (isCreating) {
      router.push(
        Paths.editor.createRoute(savedId),
        "none",
        "replace"
      );
    }

    // 7. The editor is saved only if no newer edits exist.
    setIsSaved(
      snapshotsMatch(
        getEditableSnapshot(parametersRef.current),
        lastSavedRef.current
      )
    );

    setSaveError(false);

    return savedStory;
  } catch (error) {
    setIsSaved(false);
    setSaveError(true);
    showError(error);
    return null;
  } finally {
    isSavingRef.current = false;

    if (saveRequestedRef.current && !isDeletedRef.current) {
      saveRequestedRef.current = false;

      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }

      saveTimeoutRef.current = setTimeout(() => {
        persistLatestRef.current?.();
      }, 0);
    }
  }
}, [
  currentProfile,
  dispatch,
  routeId,
  router,
  pageInView,
  showError,
]);

persistLatestRef.current = persistLatest;
function createEmptyParameters({
  routeId,
  type,
  currentProfile,
}) {
  const hasValidId =
    typeof routeId === "string" &&
    /^[a-f\d]{24}$/i.test(routeId);

  return {
    id: hasValidId ? routeId : null,
    data: "",
    title: "",
    description: "",
    status: "draft",
    isPrivate: true,
    commentable: true,
    needsFeedback: false,
    type: normalizeType(type),
    authorId: currentProfile?.id ?? null,
    profileId: currentProfile?.id ?? "",
    profile: currentProfile ?? null,
    page: null,
  };
}


  /*
   * ---------------------------------------------------------
   * PARAMETER UPDATES
   * ---------------------------------------------------------
   *
   * All changes update the ref immediately and then React
   * state. This keeps asynchronous save operations reading
   * the latest editor values.
   */
const updateParameters = useCallback(
  (updates) => {
    const next =
      typeof updates === "function"
        ? updates(parametersRef.current)
        : { ...parametersRef.current, ...updates };

    parametersRef.current = next;
    setParameters(next);
setIsSaved(false);
setSaveError(false);
    const userId = currentProfile?.id;
    const storyId = next.id || "new";

    if (userId && !isDeletedRef.current) {
      const snapshot = getEditableSnapshot(next);

      saveDraft({
        userId,
        storyId,
        draft: snapshot,
        baseSnapshot: lastSavedRef.current,
      }).catch((error) => {
        console.error("[Editor] Draft cache failed:", error);
      });
    }

    return next;
  },
  [currentProfile?.id]
);


  const handleChange = useCallback(
    (key, value) => {
      updateParameters((previous) => ({
        ...previous,
        [key]: value,
      }));
    },
    [updateParameters]
  );

  /*
   * ---------------------------------------------------------
   * SAVE TIMER
   * ---------------------------------------------------------
   */



useEffect(() => {
  if (!currentProfile?.id || isDeletedRef.current) return;

  const current = parameters;

  if (!current) return;

  const hasContent =
    Boolean(current.title?.trim()) ||
    Boolean(current.data?.trim());

  if (!hasContent) return;

  if (saveTimeoutRef.current) {
    clearTimeout(saveTimeoutRef.current);
  }

  saveTimeoutRef.current = setTimeout(() => {
    persistLatest().catch((error) => {
      console.error("[Editor] Autosave failed:", error);
    });
  }, 1000);

  return () => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
  };
}, [parameters, currentProfile?.id, persistLatest]);



  
  /*
   * ---------------------------------------------------------
   * SAVE IMMEDIATELY
   * ---------------------------------------------------------
   *
   * Used by explicit actions such as publishing,
   * requesting feedback, and editor-driven creation.
   */
const saveChangesNow = async (changes = {}) => {
  if (Object.keys(changes).length) {
    updateParameters(changes);
  }

  if (saveTimeoutRef.current) {
    clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = null;
  }

  return await persistLatest();
};
  /*
   * ---------------------------------------------------------
   * INITIALIZE LOADED STORY
   * ---------------------------------------------------------
   */
const setStory = useCallback((story, serverStory = story) => {
  if (!story?.id) return;

  const storyType = normalizeType(story.type || sliceType);

  const loadedParameters = {
    ...createEmptyParameters(storyType),
    ...getEditableSnapshot(story),
    id: story.id,
    authorId: story.authorId ?? currentProfile?.id ?? null,
    profileId: story.profileId ?? currentProfile?.id ?? "",
    profile: currentProfile ?? null,
    page: serverStory,
  };

  hasLoadedRef.current = true;

  // The server version is the baseline, not the cached draft.
  lastSavedRef.current = getEditableSnapshot(serverStory);

  parametersRef.current = loadedParameters;
  setParameters(loadedParameters);

  dispatch(setPageInView({ page: serverStory }));
  dispatch(setPageType({ type: storyType }));
  dispatch(setHtmlContent(loadedParameters.data));

  setIsSaved(
    snapshotsMatch(
      getEditableSnapshot(loadedParameters),
      lastSavedRef.current
    )
  );

  setSaveError(false);
}, [currentProfile, dispatch, sliceType]);
  /*
   * ---------------------------------------------------------
   * ROUTE CHANGES
   * ---------------------------------------------------------
   *
   * Reset editor state when moving to another story.
   */

useEffect(() => {
  const nextIdentity = routeId || "new";

  if (routeIdentityRef.current === nextIdentity) {
    return;
  }

  routeIdentityRef.current = nextIdentity;

  if (saveTimeoutRef.current) {
    clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = null;
  }

  hasLoadedRef.current = false;
  isDeletedRef.current = false;
  lastSavedRef.current = null;

  const nextParameters = createEmptyParameters({
    routeId,
    type: sliceType,
    currentProfile,
  });

  parametersRef.current = nextParameters;
  setParameters(nextParameters);

  dispatch(setPageInView({ page: null }));
  dispatch(setHtmlContent(""));

  setIsSaved(true);
  setSaveError(false);
}, [routeId, currentProfile, sliceType, dispatch]);
  /*
   * ---------------------------------------------------------
   * LOAD EXISTING STORY
   * ---------------------------------------------------------
   */
const loadStory = useCallback(async () => {
  if (!routeId || !isIdValid) return;

  try {
    // 1. Fetch the server-backed story.
    const response = await dispatch(
      getStory({ id: routeId })
    ).unwrap();

    if (!response?.story) {
      throw new Error("The requested story could not be loaded.");
    }

    const serverStory = response.story;

    // 2. Make sure we're still on the same route.
    if (grabId(router.routeInfo.pathname) !== routeId) {
      return;
    }

    // 3. Look for a locally cached draft.
    let storyToLoad = serverStory;

    if (currentProfile?.id) {
      const cached = await getDraft(
        currentProfile.id,
        serverStory.id
      );

      // 4. Prefer the cache only when it contains unsynced work.
      const hasUnsyncedDraft =
        cached &&
        cached.revision > cached.syncedRevision;

        
      if (hasUnsyncedDraft) {
       storyToLoad = hasUnsyncedDraft
  ? {
      ...serverStory,
      ...cached.draft,
      id: serverStory.id,
      authorId: serverStory.authorId,
      profileId: serverStory.profileId,
    }
  : serverStory;

      }
    }

    // 5. Check the route again after the cache read.
    if (grabId(router.routeInfo.pathname) !== routeId) {
      return;
    }

    // 6. Initialize the editor with the correct version.
    setStory(storyToLoad);

  } catch (error) {
    showError(error);
  }
}, [
  routeId,
  isIdValid,
  currentProfile?.id,
  dispatch,
  router,
  setStory,
  showError,
]);

useIonViewWillEnter(() => {
  loadStory();
}, [loadStory]);
  useEffect(() => {
    if (!currentProfile?.id) return;

    const current =
      parametersRef.current;

    if (
      current.authorId === currentProfile.id &&
      current.profileId === currentProfile.id &&
      current.profile === currentProfile
    ) {
      return;
    }

    updateParameters((previous) => ({
      ...previous,
      authorId: currentProfile.id,
      profileId: currentProfile.id,
      profile: currentProfile,
    }));
  }, [
    currentProfile,
    updateParameters,
  ]);

  /*
   * ---------------------------------------------------------
   * CLEANUP
   * ---------------------------------------------------------
   */
  const saveTimerRef = useRef()
  const clearSaveTimer = useCallback(() => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
  }, []);
  useEffect(() => {
    return () => {
      clearSaveTimer();
    };
  }, [clearSaveTimer]);

  /*
   * ---------------------------------------------------------
   * EDITOR-DRIVEN CREATION
   * ---------------------------------------------------------
   */
    const createPageAction = useCallback(
    async (data) => {
      console.log("bast")
      if (isDeletedRef.current) return null;

      if (data !== undefined) {
        updateParameters((previous) => ({
          ...previous,
          data,
        }));
      }

      clearSaveTimer();

      return persistLatestRef.current?.() ?? null;
    },
    [clearSaveTimer, updateParameters]
  );

  /*
   * ---------------------------------------------------------
   * GOOGLE DRIVE
   * ---------------------------------------------------------
   */

  const fetchFiles = useCallback(async () => {
    try {
      const { value: token } =
        await Preferences.get({
          key: DRIVE_TOKEN_KEY,
        });

      if (!token) {
        setFiles([]);
        setAccessToken(null);
        return;
      }

      const response = await fetch(
        'https://www.googleapis.com/drive/v3/files?q=mimeType="application/vnd.google-apps.document"&fields=files(id,name,mimeType,iconLink)',
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );

      if (response.status === 401) {
        throw new Error(
          "Your Google Drive session has expired."
        );
      }

      if (!response.ok) {
        throw new Error(
          "Unable to load Google Drive documents."
        );
      }

      const data = await response.json();

      setFiles(data.files || []);
      setAccessToken(token);
    } catch (error) {
      console.error(
        "Google Drive API error:",
        error
      );

      setFiles([]);
      setAccessToken(null);
    }
  }, []);

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  const onFilePicked = useCallback(
    async (file) => {
      try {
        if (!file?.id || !accessToken) return;

        const url =
          "https://www.googleapis.com/drive/v3/files/" +
          `${file.id}/export?mimeType=text/html`;

        const response = await axios.get(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          responseType: "text",
        });

        updateParameters((previous) => ({
          ...previous,
          data: response.data || "",
          status: "draft",
          needsFeedback: true,
          type: PageType.text,
        }));

        resetDialog();
      } catch (error) {
        console.error(
          "Error importing Google document:",
          error
        );

        showError(error);
      }
    },
    [
      accessToken,
      resetDialog,
      showError,
      updateParameters,
    ]
  );

  const openGoogleDrive = useCallback(() => {
    if (!accessToken) {
      showAlert({
        message:
          "No Google Drive access token was found.",
        type: AlertType.error,
      });

      return;
    }

    openDialog({
      title: null,
      text: (
        <div
          style={{
            "--background":
              Enviroment.palette.base.surface,
          }}
          className="rounded-xl bg-cream p-3"
        >
          <div
            className={
              isPhone
                ? "grid grid-cols-2 gap-3 overflow-y-auto"
                : "grid grid-cols-3 gap-4 overflow-y-auto"
            }
            style={{
              maxHeight: "70vh",
              padding: "0.5rem",
            }}
          >
            {files.length === 0 ? (
              <p className="col-span-full p-4 text-center text-sm text-slate-500">
                No Google Docs were found.
              </p>
            ) : (
              files.map((file) => (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => onFilePicked(file)}
                  className="
                    flex flex-col items-center justify-center
                    rounded-xl border border-blueSea
                    border-opacity-20 bg-base-bg px-3 py-3
                    shadow-md transition-all duration-150
                    hover:border-blueSea hover:shadow-lg
                    focus:outline-none focus:ring-2
                    focus:ring-emerald-300
                  "
                >
                  <img
                    src={file.iconLink}
                    alt=""
                    className="mb-2 h-10 w-10 rounded"
                  />

                  <span className="w-full break-words text-center text-sm dark:text-plumb-darkText text-plumb-ink">
                    {file.name}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      ),
    });
  }, [
    accessToken,
    files,
    isPhone,
    onFilePicked,
    openDialog,
    showAlert,
  ]);

  /*
   * ---------------------------------------------------------
   * NAVIGATION
   * ---------------------------------------------------------
   */
const handleView = ()=>{
     if (!routeId|| routeId === "new") {
      return;
    }
      router.push(
      Paths.page.createRoute(routeId),
      "forward"
    );
}
 

  /*
   * ---------------------------------------------------------
   * PUBLISH
   * ---------------------------------------------------------
   */

  const handlePostPublic = useCallback(
    async (description) => {


      const story = await saveChangesNow({
        description,
        isPrivate: false,
        status: "finished",
        needsFeedback: true,
      });

      if (!story) return;

      resetDialog();

      router.push(
        Paths.page.createRoute(routeId),
        "forward"
      );
    },
    [

      resetDialog,
      router,
      saveChangesNow,
    ]
  );

  /*
   * ---------------------------------------------------------
   * FEEDBACK / WORKSHOP
   * ---------------------------------------------------------
   */

  const handleFeedback = useCallback(
    async (description) => {
      if (
        !routeId ||
        routeId === "new"
      ) {
        return;
      }

      const story = await saveChangesNow({
        description,
        status: "workshop",
        needsFeedback: true,
      });

      if (!story) return;

      resetDialog();

      router.push(
        Paths.workshop.createRoute(routeId),
        "forward"
      );
    },
    [
      routeId,
      resetDialog,
      router,
      saveChangesNow,
    ]
  );

  const openFeedback = useCallback(
    (isFeedback) => {
      openDialog({
        disagree: closeDialog,
        disagreeText: "Close",
        scrollY: false,
        text: (
<FeedbackDialog
  page={pageInView}
  description={parameters.description}
  isFeedback={isFeedback}
  handleChange={(value) =>
    handleChange("description", value)
  }
  handleFeedback={handleFeedback}
  handlePostPublic={handlePostPublic}
  handleClose={closeDialog}
/>
        ),
      });
    },
    [
      closeDialog,
   
      handleChange,
      handleFeedback,
      handlePostPublic,
      openDialog,
    ]
  );

  /*
   * ---------------------------------------------------------
   * DELETE
   * ---------------------------------------------------------
   */
const handleDelete = useCallback(async () => {
  const current = parametersRef.current;
  const storyId = current?.id || routeId;

  if (!storyId) return;

  const userId = currentProfile?.id;

  try {
    isDeletedRef.current = true;

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }

    // Finish an existing save before deleting the server record.
    if (savePromiseRef.current) {
      await savePromiseRef.current;
    }

    await dispatch(
      deleteStory({
        page: {
          ...parametersRef.current,
          id: storyId,
        },
      })
    ).unwrap();

    if (userId) {
      await deleteDraft(userId, storyId);
    }

    dispatch(
      removeFromPaginatedKey({
        key: "profile:stories",
        id: storyId,
      })
    );

    dispatch(
      removeFromPaginatedKey({
        key: "recommended",
        id: storyId,
      })
    );

    // Clear the single Redux source of truth.
    dispatch(setPageInView({ page: null }));
    dispatch(setHtmlContent(""));

    const emptyParameters = createEmptyParameters({
      routeId: null,
      type: sliceType,
      currentProfile,
    });

    parametersRef.current = emptyParameters;
    setParameters(emptyParameters);

    lastSavedRef.current = null;
    hasLoadedRef.current = false;

    closeDialog();
    router.push(Paths.write);
  } catch (error) {
    isDeletedRef.current = false;
    console.error("[Editor] Delete failed:", error);
    showError(error);
  }
}, [
  routeId,
  currentProfile,
  sliceType,
  dispatch,
  closeDialog,
  router,
  showError,
]);




  const openConfirmDeleteDialog = useCallback(() => {
    openDialog({
      title:
        "Are you sure you want to delete this page?",
      text:
        parametersRef.current.title || "Untitled",
      disagreeText: "Close",
      disagree: closeDialog,
      agreeText: "Delete",
      agree: handleDelete,
    });
  }, [
    closeDialog,
    handleDelete,
    openDialog,
  ]);

  


// RENDER
  return (
    <EditorContext.Provider
      value={{
        page: pageInView,
        parameters,
        setParameters: updateParameters,
      }}
    >
      <IonContent
        fullscreen
        className="page-content"
      >
        <ErrorBoundary>
          <main
            className={[
              styles.pageShell.base,"min-h-[100%]"
            ].join(" ")}
          >
            <header
              className={styles.pageShell.head}
            >
              <span>
                <div
                  className="
                    mx-auto flex flex-col gap-1
                    rounded-lg border-2
                    border-plumb-blueSea/50
                    p-2 dark:border-base-borderDark
                  "
                >
                  <div className="flex flex-row gap-2">
                    <input
                      type="text"
                      value={parameters.title}
                      onChange={(event) =>
                        handleChange(
                          "title",
                          event.target.value
                        )
                      }
                      placeholder="Untitled"
                      aria-label="Story title"
                      className="
                        flex-grow rounded-md border
                   border-plumb-mintLight
                      dark:bg-plumb-ink
                        text-[1rem] font-bold
                      bg-plumb-canvas
                        outline-none
                        px-4
                        focus:ring-2
                        focus:ring-emerald-500
                       
                      "
                    />

     <TopBarDropdown
  router={router}
  id={routeId}
  handleView={handleView}
  page={pageInView}
  handleChange={handleChange}
  openFeedback={openFeedback}
  parameters={parameters}
  openGoogleDrive={openGoogleDrive}
  setOpenHashtag={setOpenHashtag}
  openHashtag={openHashtag}
  openConfirmDeleteDialog={openConfirmDeleteDialog}
/>
                  </div>

                  <div className="flex flex-row gap-2 py-1">
                    {isSaved ? (
                      <h6 className="my-auto flex translate-y-[0.5pt] items-center gap-1 text-sm font-semibold">
                        ✅ Saved
                      </h6>
                    ) : saveError ? (
                      <h6 className="my-auto flex items-center gap-1 text-sm font-semibold text-red-600">
                        ⚠️ Not saved
                      </h6>
                    ) : (
                      <h6 className="my-auto flex items-center gap-1 text-sm font-semibold">
                        💾 Saving...
                      </h6>
                    )}

                    <VisibilityBadge
                      isPrivate={parameters.isPrivate}
                      toggle={() =>
                        handleChange(
                          "isPrivate",
                          !parameters.isPrivate
                        )
                      }
                    />

                    {
                      parameters?.id && (
                        <button
                          type="button"
                          onClick={handleView}
                          className="
                            inline-flex items-center gap-1
                            rounded-full border
                            border-plumb-blueSea/50
                            px-6 py-[3px] text-xs
                            font-medium transition-colors
                            hover:bg-emerald-50
                            dark:border-plumb-mintLight
                            dark:hover:bg-emerald-900/30
                          "
                        >
                          <svg
                            width="12"
                            height="12"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle
                              cx="12"
                              cy="12"
                              r="3"
                            />
                          </svg>

                          Preview
                        </button>
                      )}
                  </div>
                </div>
              </span>
            </header>

            <section>
              <div className="mx-auto w-full max-w-3xl">


              <div className={CONTAINER}>
                {!isIdValid && (<>
                  <PageTypeSelector
                    value={parameters.type}
                    onChange={(nextType) => {
                      handleChange(
                        "type",
                        nextType
                      );
                      dispatch(setPageType({type:nextType}))
                  
                      
                    }}
                  />
</>)}
                     <>    <div
                    className="
                      mx-auto mb-4 mt-4
                      flex w-fit flex-row
                      items-center justify-center gap-1
                      rounded-full
                    "
                  >
                    {STATUS_OPTIONS.map((option) => {
                      const isActive =
                        parameters.status ===
                        option.value;

                      return (
                        <div
                          key={option.value}
                          type="button"
                          aria-pressed={isActive}
                          onClick={() =>
                            handleChange(
                              "status",
                              option.value
                            )
                          }
                          className={`
                            ${styles.button.base}
                            ${styles.button.small}
                            text-plumb-ink dark:text-plumb-surface
                            border-plumb-blueSea/70 min-w-20
                         bg-plumb-blueSea/5
                            ${
                              isActive
                                ? "ring-2 ring-plumb-mint/40"
                                : "opacity-75"
                            }
                          `}
                        >
                          {option.label}
                        </div>
                      );
                    })}
                  </div>
               </> 
                  <div className="editor-toolbar-wrapper">
                    <EditorDiv
                      page={pageInView}
                      isSaved={isSaved}
                      setIsSaved={setIsSaved}
                      handleChange={handleChange}
                      parameters={parameters}
                      type={parameters.type}
                      createPageAction={createPageAction}
                    />
                  </div>
                </div>



                <div
                  className={styles.pageShell.padded}
                >
                  <EditorFooter
                    pageInView={pageInView}
                   
                    openConfirmDeleteDialog={
                      openConfirmDeleteDialog
                    }
                  />
                </div>
              </div>
            </section>
          </main>
        </ErrorBoundary>
      </IonContent>
    </EditorContext.Provider>
  );
}

/*
 * ---------------------------------------------------------
 * VISIBILITY BADGE
 * ---------------------------------------------------------
 */

function VisibilityBadge({
  isPrivate,
  toggle,
}) {
  const base =
    "max-w-min flex flex-row gap-2 rounded-full px-6 py-1 text-sm";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Change visibility"
      aria-pressed={!isPrivate}
      className={
        isPrivate
          ? `${base} border border-plumb-blueSea hover:bg-gray-200 dark:text-plumb-blueSea`
          : `${base} border border-plumb-mintLight hover:bg-emerald-200 dark:text-plumb-mintLight`
      }
    >
      <span aria-hidden="true">
        {isPrivate ? "🔒" : "🌍"}
      </span>

      {isPrivate ? "Private" : "Public"}
    </button>
  );
}