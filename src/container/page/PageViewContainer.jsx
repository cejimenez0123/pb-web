
import { useDispatch, useSelector } from "react-redux";
import {

  useEffect,
  useMemo,

} from "react";
import { IonContent, useIonRouter, useIonViewWillEnter } from "@ionic/react";
import { useLocation } from "react-router-dom";

import PageViewItem from "../../components/page/PageViewItem";
import CommentThread from "../../components/comment/CommentThread";
import { getStory } from "../../actions/StoryActions";
import { fetchCommentsOfPage } from "../../actions/PageActions.jsx";
import ErrorBoundary from "../../ErrorBoundary";
import Paths from "../../core/paths.js";
import useScrollTracking from "../../core/useScrollTracking.jsx";
import computePermissions from "../../core/compusePermissions.jsx";
import styles from "../../styles/style.js";
import grabId from "../../core/grabId.jsx";
import useFetchResource from "../../core/useFetchResource.jsx";

const EMPTY_COMMENTS = [];

const STORY_CONFIG = {
  getOwnerId: (r) => r.authorId,
  getAccessList: (r) => r.betaReaders ?? [],
  getAccessRole: (entry) => entry.role,
  isPrivate: (r) => r.isPrivate,
  isOpen: () => false,
  canWriteRoles: [],
  canEditRoles: [],
};

const WRAP = "";
const SECTION = "";
const HEADING = "";
const CENTER = "text-center mx-auto";

export default function PageViewContainer() {
  const dispatch = useDispatch();
  const router = useIonRouter();
  const location = useLocation();

    const id = grabId(router.routeInfo.pathname);
    console.log(id)
const {pageInView:page}=useSelector(state=>state.pages)
  const currentProfile = useSelector(
    (state) => state.users.currentProfile
  );



  useIonViewWillEnter(()=>{
dispatch(getStory({id}))
  },[id])

  const commentsRaw = useSelector(
    (state) => state.comments.byStory?.[page?.id]
  );
  const comments = commentsRaw ?? EMPTY_COMMENTS;



  const { canSee, canEdit } = useMemo(
    () => computePermissions(page, currentProfile, STORY_CONFIG),
    [page, currentProfile]
  );



  // ── Ionic lifecycle: run every time this page becomes active ──


  // ── Fetch comments when story becomes available ───────────────

   const ready =
 
    page &&
    String(page.id) === String(id);

  const isOwner =
    page?.authorId === currentProfile?.id;

  const canDisplay = ready && (canSee || isOwner);
useEffect(() => {
  if (!ready || !page?.id) return;

  dispatch(
    fetchCommentsOfPage({
      id: page.id,
      isPublic: !currentProfile,
    })
  );
}, [ready, page?.id, currentProfile?.id, dispatch]);
  // ── Derive root comments ──────────────────────────────────────
  const rootComments = useMemo(
    () => comments.filter((c) => c && !c.parentId),
    [comments]
  );

  // ── Scroll tracking ───────────────────────────────────────────
  useScrollTracking({
    contentType: "story",
    contentId: page?.id,
    authorId: page?.authorId,
    enableCompletion: canSee,
    completionEvent: "story_read_complete",
  });

  // ── Unlock text selection inside Ionic shadow DOM ─────────────
  useEffect(() => {
    const unlock = () => {
      document.querySelectorAll("ion-content").forEach((host) => {
        host.style.webkitUserSelect = "text";
        host.style.userSelect = "text";

        try {
          const inner = host.shadowRoot?.querySelector(".inner-scroll");

          if (inner) {
            inner.style.webkitUserSelect = "text";
            inner.style.userSelect = "text";
          }
        } catch (_) {}

        host.getScrollElement?.()
          .then((el) => {
            if (el) {
              el.style.webkitUserSelect = "text";
              el.style.userSelect = "text";
            }
          })
          .catch(() => {});
      });
    };

    const t = setTimeout(unlock, 200);

    return () => clearTimeout(t);
  }, []);

  // ── Navigation ────────────────────────────────────────────────
  const handleBack = () => {
    window.history.length > 1
      ? router.goBack()
      : router.push(Paths.discovery, "back");
  };

  // Only show content belonging to the requested URL.
 

  return (
    <ErrorBoundary>
      <IonContent fullscreen={true} scrollY={true}>
        <main
          className={[
            styles.pageShell.base,
            styles.pageShell.scroll,
          ].join(" ")}
        >
          <section className={styles.pageShell.body}>

            {/* Loading state */}
            {!page && <PageViewSkeleton />}
{canDisplay && (
  <div>
    <PageViewItem
      page={page}
      canEdit={canEdit}
      currentProfile={currentProfile}
    />

    <CommentThread
      page={page}
      comments={rootComments}
      rawComments={comments}
    />
  </div>
)}
            

            {/* Not found */}
            {!page && (
              <div className={`${CENTER} ${SECTION}`}>
                <h1 className="text-emerald-800 dark:text-emerald-300 font-bold text-lg">
                  📖 Story not found
                </h1>

                <p className="text-sm mt-2 text-slate-500 dark:text-slate-400">
                  It may have been deleted or never existed.
                </p>

                <button
                  onClick={handleBack}
                  className="mt-4 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg"
                >
                  Go back
                </button>
              </div>
            )}

            {/* Permission denied */}
            {!page && !canDisplay === 403 && (
              <div className={`${CENTER} ${SECTION}`}>
                <h1 className="text-emerald-800 dark:text-emerald-300 font-bold">
                  🚫 You don't have permission to view this story.
                </h1>

                <button
                  onClick={handleBack}
                  className="mt-4 px-4 py-2 bg-emerald-700 text-white rounded-lg"
                >
                  Go back
                </button>
              </div>
            )}

            {/* Other fetch errors */}
            {!page && (
                <div className={`${CENTER} ${SECTION} py-12`}>
                  <h1 className="text-emerald-800 dark:text-emerald-300 font-bold">
                    Unable to load this story
                  </h1>

                  {/* <p className="text-sm mt-2 text-slate-500 dark:text-slate-400">
                    {errorMessage}
                  </p> */}
{/* 
       <button
  onClick={refresh}
  disabled={pending}
  className="btn btn-sm btn-ghost"
>
  {pending ? "Refreshing..." : "Refresh"}
</button> */}
                </div>
              )}

            {/* Story loaded, but access is denied */}
            {
            
              page &&
              String(page.id) === String(id) &&
              !canSee &&
              !isOwner && (
                <div className={`${CENTER} ${SECTION}`}>
                  <h1 className="text-emerald-800 dark:text-emerald-300 font-bold">
                    🚫 You can't view this story.
                  </h1>

                  <button
                    onClick={handleBack}
                    className="mt-4 px-4 py-2 bg-emerald-700 text-white rounded-lg"
                  >
                    Go back
                  </button>
                </div>
              )}

          </section>
        </main>
      </IonContent>
    </ErrorBoundary>
  );
}

function PageViewSkeleton() {
  return (
    <div className={`${WRAP} animate-pulse pt-6 px-4`}>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/30" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-1/3 rounded bg-emerald-100 dark:bg-emerald-900/30" />
          <div className="h-3 w-1/2 rounded bg-emerald-100 dark:bg-emerald-900/30" />
        </div>
      </div>

      <div className="h-8 w-3/4 rounded bg-emerald-100 dark:bg-emerald-900/30 mb-6" />

      <div className="space-y-3">
        <div className="h-4 w-full rounded bg-emerald-100 dark:bg-emerald-900/30" />
        <div className="h-4 w-full rounded bg-emerald-100 dark:bg-emerald-900/30" />
        <div className="h-4 w-5/6 rounded bg-emerald-100 dark:bg-emerald-900/30" />
        <div className="h-4 w-full rounded bg-emerald-100 dark:bg-emerald-900/30" />
        <div className="h-4 w-4/5 rounded bg-emerald-100 dark:bg-emerald-900/30" />
      </div>

      <div className="mt-8 space-y-3">
        <div className="h-48 w-full rounded-xl bg-emerald-100/60 dark:bg-emerald-900/20" />
      </div>
    </div>
  );
}
