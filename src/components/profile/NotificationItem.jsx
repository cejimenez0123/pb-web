// import ProfileCircle from "./ProfileCircle";
// import Paths from "../../core/paths";
// import getTimePast from "../../core/getTimePassed";
// import Enviroment from "../../core/Enviroment";
// import { useIonRouter } from "@ionic/react";

// export default function NotificationItem({ item, lastNotified }) {
//   const router = useIonRouter();

//   if (item === Enviroment.blankPage) {
//     return (
//       <div className="w-full text-center py-2 y-2 dark:text-cream text-soft text-opacity-60 font-bold">
//         Older than today
//       </div>
//     );
//   }

//   const containerClasses =
//     "border-emerald-600 border-opacity-50 bg-plumb-canvas dark:bg-transparent border-2 rounded-2xl p-4  shadow-lg  flex flex-col justify-center w-full max-w-[40rem] mx-auto cursor-pointer transition duration-300 ease-in-out";

//   const renderHeader = (profile, rightText) => (
//     <div className="flex flex-row items-center justify-between gap-4 w-full">
//       <ProfileCircle profile={profile} color="emerald-700" />
//       <span className="text-right text-sm dark:text-cream text-soft truncate ml-2">
//         {rightText}
//       </span>
//     </div>
//   );

//   const renderTitle = (title) => (
//     <h5 className="open-sans-medium mt-2 text-[0.95rem] text-soft dark:text-cream truncate">
//       {title}
//     </h5>
//   );

//   switch (item.type) {
//     case "follower": {
//       const profile = item.item.follower;
//       return (
//         <div
//           onClick={() => router.push(Paths.profile.createRoute(profile.id))}
//           className={containerClasses}
//         >
//           {renderHeader(profile, getTimePast(item.item.created))}
//           {renderTitle(`New Follower: ${profile.username}`)}
//         </div>
//       );
//     }

//    case "collection": {
//   const collection = item.collection;
//   const latestCol = [...(collection.childCollections ?? [])].sort(
//     (a, b) => new Date(b.created) - new Date(a.created)
//   );
//   const latestStory = [...(collection.storyIdList ?? [])].sort(
//     (a, b) => new Date(b.created) - new Date(a.created)
//   );
//       // let latest = "New Collection";

//       // if (latestCol.length && latestStory.length && latestCol[0].created > latestStory[0].created) {
//       //   latest = "New Addition: " + latestCol[0].childCollection?.title;
//       // } else if (latestStory.length && !latestCol.length) {
//       //   latest = "New Story: " + latestStory[0].story?.title;
//       // } else if (!latestStory.length && latestCol.length) {
//       //   latest = "New Collection: " + latestCol[0].childCollection?.title;
//       // }
// let latest = "New Collection";
// const newestCol = latestCol[0];
// const newestStory = latestStory[0];

// if (newestCol && newestStory) {
//   latest = new Date(newestCol.created) > new Date(newestStory.created)
//     ? "New Addition: " + (newestCol.childCollection?.title ?? "")
//     : "New Story: " + (newestStory.story?.title ?? "");
// } else if (newestStory) {
//   latest = "New Story: " + (newestStory.story?.title ?? "");
// } else if (newestCol) {
//   latest = "New Addition: " + (newestCol.childCollection?.title ?? "");
// }
//       return (
//         <div
//           onClick={() => router.push(Paths.collection.createRoute(collection.id))}
//           className={containerClasses}
//         >
//           {renderHeader(collection.profile, `Published to ${collection?.title}`)}
//           {renderTitle(latest)}
//         </div>
//       );
//     }

//     case "story": {
//       const story = item.item;
//       return (
//         <div
//           onClick={() => router.push(Paths.page.createRoute(story.id))}
//           className={containerClasses}
//         >
//           {renderHeader(item.profile, getTimePast(story.created))}
//           {renderTitle(story?.title)}
//         </div>
//       );
//     }

// case "comment": {
//   const comment = item.item;
//   if (!comment?.story) return null;
//       return (
//         <div
//           onClick={() => router.push(Paths.page.createRoute(comment.story.id))}
//           className={containerClasses}
//         >
//           <div className="flex flex-row items-center justify-between gap-3 w-full">
//             <div className="flex items-center gap-2 truncate">
//               <ProfileCircle profile={comment.profile} color="emerald-700" />
//               <span className="text-soft dark:text-cream text-[0.75rem] open-sans-medium truncate">
//                 <span className="font-semibold truncate">{comment.story.title}</span>
//               </span>
//             </div>
//             <span className="text-right text-sm dark:text-cream text-soft truncate">
//               {getTimePast(comment.created)}
//             </span>
//           </div>
//           <div className="open-sans-medium mt-2 text-[0.93rem] dark:text-cream text-soft truncate overflow-hidden max-h-[4rem]">
//             {comment.content}
//           </div>
//         </div>
//       );
//     }

//     default:
//       return null;
//   }
// }

import { useState } from "react";
import { useDispatch } from "react-redux";
import { useIonRouter } from "@ionic/react";

import ProfileCircle from "./ProfileCircle";
import Paths from "../../core/paths";
import getTimePast from "../../core/getTimePassed";



import {
  postStoryRole,
  postCollectionRole,
  deleteStoryRole,
  deleteCollectionRole,
} from "../../actions/RoleActions";

import styles from "../../styles/style";
import { approveFollow, deleteFollow } from "../../actions/FollowAction";

const cardClasses = [
  styles.pageShell.elevated,
  "w-[100%] mx-auto",
  "flex flex-col gap-3",
  "transition-colors duration-200",
].join(" ");

const primaryText =
  "text-plumb-ink dark:text-plumb-darkText";

const secondaryText =
  "text-plumb-muted dark:text-plumb-darkMuted";

const outlineButton = [
  "rounded-full border px-4 py-2",
  "text-sm font-semibold",
  "border-plumb-border dark:border-plumb-darkBorder",
  "text-plumb-ink dark:text-plumb-darkText",
  "hover:bg-plumb-paper dark:hover:bg-plumb-dark-surface",
  "focus-visible:outline-none focus-visible:ring-2",
  "focus-visible:ring-plumb-mint",
  "disabled:opacity-50 disabled:cursor-not-allowed",
].join(" ");

const approveButton = [
  "rounded-full px-4 py-2",
  "text-sm font-semibold",
  "bg-plumb-mint text-white",
  "hover:opacity-90",
  "focus-visible:outline-none focus-visible:ring-2",
  "focus-visible:ring-plumb-mint focus-visible:ring-offset-2",
  "disabled:opacity-50 disabled:cursor-not-allowed",
].join(" ");

const getRequestDescription = (request) => {
  switch (request.type) {
    case "follow":
      return "wants to follow your profile";

    case "story":
      return `requested ${request.requestedRole || "reader"} access to your story`;

    case "collection":
      return `requested ${request.requestedRole || "reader"} access to your collection`;

    default:
      return "requested access";
  }
};

export default function NotificationItem({
  item,
  onRequestHandled,
}) {
  const router = useIonRouter();
  const dispatch = useDispatch();

  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  if (!item) return null;

  const navigate = (path) => {
    if (path) router.push(path);
  };

  const renderHeader = (profile, rightText) => (
    <div className="flex w-full items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {profile && <ProfileCircle profile={profile} />}

        {profile?.username && (
          <span className={`truncate text-sm font-semibold ${primaryText}`}>
            {profile.username}
          </span>
        )}
      </div>

      {rightText && (
        <span className={`shrink-0 text-right text-xs ${secondaryText}`}>
          {rightText}
        </span>
      )}
    </div>
  );

  const renderTitle = (title) => (
    <h3 className={`mt-1 text-sm font-semibold ${primaryText}`}>
      {title}
    </h3>
  );

  // --------------------------------------------------
  // ACCESS REQUESTS
  // --------------------------------------------------

  if (item.type === "accessRequest") {
    const request = item.request;
    const requester = request?.requester;
    const resource = request?.resource;

    if (!request?.id || !requester?.id) return null;

    const handleRequestAction = async (action) => {
      if (busy) return;

      setBusy(true);
      setActionError("");

      try {
        if (request.type === "follow") {
          if (action === "approve") {
            await dispatch(
              approveFollow({
                follow: { id: request.id },
              })
            ).unwrap();
          } else {
            await dispatch(
              deleteFollow({
                follow: { id: request.id },
              })
            ).unwrap();
          }
        }

        if (request.type === "story") {
          if (action === "approve") {
            await dispatch(
              postStoryRole({
                type: request.requestedRole || "reader",
                profileId: requester.id,
                storyId: resource.id,
              })
            ).unwrap();
          } else {
            await dispatch(
              deleteStoryRole({
                id: request.id,
              })
            ).unwrap();
          }
        }

        if (request.type === "collection") {
          if (action === "approve") {
            await dispatch(
              postCollectionRole({
                type: request.requestedRole || "reader",
                profileId: requester.id,
                collectionId: resource.id,
              })
            ).unwrap();
          } else {
            await dispatch(
              deleteCollectionRole({
                id: resource.id,
                role: { id: request.id },
              })
            ).unwrap();
          }
        }

        onRequestHandled?.();
      } catch (error) {
        setActionError(
          typeof error === "string"
            ? error
            : "Unable to update this request. Please try again."
        );
      } finally {
        setBusy(false);
      }
    };

    const resourceTitle =
      request.type === "follow"
        ? "Your profile"
        : resource?.title || "your content";

    return (
      <article className={cardClasses}>
        {renderHeader(
          requester,
          request.created ? getTimePast(request.created) : ""
        )}

        <div>
          {renderTitle(
            `${requester.username || "Someone"} ${getRequestDescription(request)}`
          )}

          <p className={`mt-1 text-sm ${secondaryText}`}>
            {resourceTitle}
          </p>
        </div>

        {request.requestedRole && (
          <div className="flex items-center gap-2">
            <span className={`text-xs ${secondaryText}`}>
              Requested role
            </span>

            <span
              className={[
                "rounded-full border px-3 py-1",
                "border-plumb-border dark:border-plumb-darkBorder",
                "text-xs font-semibold capitalize",
                primaryText,
              ].join(" ")}
            >
              {request.requestedRole}
            </span>
          </div>
        )}

        {actionError && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {actionError}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={() => handleRequestAction("decline")}
            className={outlineButton}
          >
            Decline
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => handleRequestAction("approve")}
            className={approveButton}
          >
            {busy ? "Updating..." : "Approve"}
          </button>
        </div>
      </article>
    );
  }

  // --------------------------------------------------
  // FOLLOWER ACTIVITY
  // --------------------------------------------------

  if (item.type === "follower") {
    const profile = item.item?.follower;

    if (!profile) return null;

    return (
      <button
        type="button"
        onClick={() => navigate(Paths.profile.createRoute(profile.id))}
        className={`${cardClasses} text-left cursor-pointer`}
      >
        {renderHeader(
          profile,
          item.date ? getTimePast(item.date) : ""
        )}

        {renderTitle(`New follower: ${profile.username}`)}
      </button>
    );
  }

  // --------------------------------------------------
  // COLLECTION ACTIVITY
  // --------------------------------------------------

  if (item.type === "collection") {
    const collection = item.collection;

    if (!collection) return null;

    const latestCollections = [
      ...(collection.childCollections || []),
    ].sort(
      (a, b) =>
        new Date(b.created || 0) - new Date(a.created || 0)
    );

    const latestStories = [
      ...(collection.storyIdList || []),
    ].sort(
      (a, b) =>
        new Date(b.created || b.story?.updated || 0) -
        new Date(a.created || a.story?.updated || 0)
    );

    const newestCollection = latestCollections[0];
    const newestStory = latestStories[0];

    let latest = "Collection updated";

    if (newestCollection && newestStory) {
      latest =
        new Date(newestCollection.created || 0) >
        new Date(newestStory.created || newestStory.story?.updated || 0)
          ? `New addition: ${newestCollection.childCollection?.title || ""}`
          : `New story: ${newestStory.story?.title || ""}`;
    } else if (newestStory) {
      latest = `New story: ${newestStory.story?.title || ""}`;
    } else if (newestCollection) {
      latest = `New addition: ${newestCollection.childCollection?.title || ""}`;
    }

    return (
      <button
        type="button"
        onClick={() =>
          navigate(Paths.collection.createRoute(collection.id))
        }
        className={`${cardClasses} text-left cursor-pointer`}
      >
        {renderHeader(
          collection.profile,
          `Published to ${collection.title || "collection"}`
        )}

        {renderTitle(latest)}
      </button>
    );
  }

  // --------------------------------------------------
  // STORY ACTIVITY
  // --------------------------------------------------

  if (item.type === "story") {
    const story = item.item;

    if (!story) return null;

    return (
      <button
        type="button"
        onClick={() => navigate(Paths.page.createRoute(story.id))}
        className={`${cardClasses} text-left cursor-pointer`}
      >
        {renderHeader(
          item.profile,
          item.date ? getTimePast(item.date) : ""
        )}

        {renderTitle(story.title)}
      </button>
    );
  }

  // --------------------------------------------------
  // COMMENT ACTIVITY
  // --------------------------------------------------

  if (item.type === "comment") {
    const comment = item.item;

    if (!comment?.story) return null;

    return (
      <button
        type="button"
        onClick={() =>
          navigate(Paths.page.createRoute(comment.story.id))
        }
        className={`${cardClasses} text-left cursor-pointer`}
      >
        {renderHeader(
          comment.profile,
          item.date ? getTimePast(item.date) : ""
        )}

        {renderTitle(comment.story.title)}

        {comment.content && (
          <p className={`line-clamp-3 text-sm ${secondaryText}`}>
            {comment.content}
          </p>
        )}
      </button>
    );
  }

  return null;
}
