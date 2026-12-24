////

import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useIonRouter } from "@ionic/react";
import { Preferences } from "@capacitor/preferences";
import { toCanvas } from "html-to-image";
import { Capacitor } from "@capacitor/core";
import { Media } from "@capacitor-community/media";
import StoryShareCard from "./StoryShareCard";

import {
  deleteStoryFromCollection,
  addStoryListToCollection,
} from "../../actions/CollectionActions";

import checkResult from "../../core/checkResult";
import Enviroment from "../../core/Enviroment";
import Paths from "../../core/paths";
import computePermissions from "../../core/computePermissions.jsx";
import { useDialog } from "../../domain/usecases/useDialog";
import { useAlert } from "../../core/useAlert.jsx";
import AlertType from "../../core/AlertType.js";

import ReportContentDialog from "../auth/ReportProfileDialog.jsx";
import { setPageInView } from "../../actions/PageActions.jsx";

const MENU_ITEM =
  "block w-[100%] min-w-0 border-b border-base-content/10 bg-cream py-3 text-left dark:bg-base-bgDark disabled:cursor-wait disabled:opacity-50";

const MENU_TEXT =
  "px-4 text-base text-soft dark:text-cream";

function getProfileCollections(profile) {
  const collections = profile?.profileToCollections;

  return Array.isArray(collections)
    ? collections.flat(Infinity).filter(Boolean)
    : [];
}
async function getPlumbumAlbumIdentifier() {
  const albumName = "Plumbum";

  const findAlbum = async () => {
    const [{ albums }, { path: albumsPath }] =
      await Promise.all([
        Media.getAlbums(),
        Media.getAlbumsPath(),
      ]);

    return albums.find(
      (album) =>
        album.name === albumName &&
        album.identifier.startsWith(albumsPath)
    );
  };

  let album = await findAlbum();

  if (!album) {
    await Media.createAlbum({ name: albumName });
    album = await findAlbum();
  }

  if (!album?.identifier) {
    throw new Error(
      "Couldn't find or create the Plumbum photo album."
    );
  }

  return album.identifier;
}
function getArchiveCollection(profile) {
  const archive = getProfileCollections(profile).find(
    (item) =>
      item?.type === "archive" &&
      (item.collectionId || item.collection?.id)
  );

  if (!archive) return null;

  return {
    id: archive.collectionId || archive.collection?.id,
    collection: archive.collection || null,
  };
}

function findArchiveBookmark(profile, storyId) {
  if (!storyId) return null;

  const archive = getArchiveCollection(profile);

  const storyLink = archive?.collection?.storyIdList?.find(
    (item) =>
      String(item?.storyId) === String(storyId)
  );

  if (!storyLink) return null;

  return {
    ...storyLink,
    stId:
      storyLink.stId ||
      storyLink.id ||
      storyLink._id ||
      null,
    collectionId: archive.id,
  };
}

function findStoryLinkInResponse(
  value,
  storyId,
  seen = new Set()
) {
  if (
    !value ||
    typeof value !== "object" ||
    seen.has(value)
  ) {
    return null;
  }

  seen.add(value);

  if (
    !Array.isArray(value) &&
    String(value.storyId) === String(storyId) &&
    (value.id || value._id || value.stId)
  ) {
    return {
      ...value,
      stId: value.stId || value.id || value._id,
    };
  }

  const values = Array.isArray(value)
    ? value
    : Object.values(value);

  for (const item of values) {
    const found = findStoryLinkInResponse(
      item,
      storyId,
      seen
    );

    if (found) return found;
  }

  return null;
}

function safeFilename(value) {
  return (
    String(value || "plumbum-story")
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .slice(0, 60)
      .toLowerCase() || "plumbum-story"
  );
}

async function waitForImages(node) {
  const images = Array.from(
    node.querySelectorAll("img")
  );

  await Promise.all(
    images.map(async (image) => {
      if (image.complete) {
        if (image.decode) {
          await image.decode().catch(() => {});
        }
        return;
      }

      await new Promise((resolve) => {
        image.addEventListener("load", resolve, {
          once: true,
        });

        image.addEventListener("error", resolve, {
          once: true,
        });
      });
    })
  );
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob || blob.type !== mimeType) {
          reject(
            new Error(
              `The browser could not create ${mimeType}.`
            )
          );
          return;
        }

        resolve(blob);
      },
      mimeType,
      quality
    );
  });
}
import QRCode from "qrcode";
export default function ShareList({
  page,
  profile,
  authorProfile,
  previewLength = 300,
}) {
  const dispatch = useDispatch();
  const router = useIonRouter();

  const reduxProfile = useSelector(
    (state) => state?.users?.currentProfile
  );

  // Explicit prop takes precedence; Redux supports older callers.
  const currentProfile = profile || reduxProfile || null;

  const targetAuthorProfile =
    authorProfile || page?.author || null;

  const { closeDialog } = useDialog();
  const { showAlert } = useAlert();
const [qrCodeDataUrl, setQrCodeDataUrl] = useState("");
const [qrCodeError, setQrCodeError] = useState(false);
  const shareCardRef = useRef(null);

  const [bookmarkPending, setBookmarkPending] =
    useState(false);

  const [imageExportPending, setImageExportPending] =
    useState(false);

  const [savedOverride, setSavedOverride] =
    useState(null);

  const [isReportDialogOpen, setReportDialogOpen] =
    useState(false);

  const [isBlockDialogOpen, setBlockDialogOpen] =
    useState(false);

  /*
   * Reset local bookmark feedback when the story
   * or active profile changes.
   */
 useEffect(() => {
  setSavedOverride(null);
}, [page?.id, currentProfile?.id]);

  /*
   * Archive bookmark state.
   */
  const archiveBookmark = findArchiveBookmark(
    currentProfile,
    page?.id
  );

  const activeBookmark =
    savedOverride !== null
      ? savedOverride
      : archiveBookmark;

  const isSaved = Boolean(activeBookmark);

  /*
   * Permissions.
   */
  const { canEdit } = computePermissions(
    page,
    currentProfile,
    {
      isOwner: (story, activeProfile) => {
        const profileId = activeProfile?.id;

        if (!profileId) return false;

        return [
          story?.author?.id,
          story?.authorId,
          story?.profileId,
        ].some(
          (id) =>
            id != null &&
            String(id) === String(profileId)
        );
      },

      getAccessList: (story) =>
        story?.betaReaders ?? [],

      getAccessRole: (entry) =>
        entry?.permission,

      getAccessProfileId: (entry) =>
        entry?.profileId,

      isPrivate: (story) =>
        story?.isPrivate,

      isOpen: () => false,

      canWriteRoles: ["commenter", "editor"],
      canEditRoles: ["editor"],
    }
  );

  /*
   * Close menu before navigation.
   */
  const closeAndNavigate = (path) => {
    if (!path) return;

    closeDialog();
    router.push(path, "forward");
  };

  /*
   * Save / remove from Archive.
   */
  const handleBookmark = async () => {
    if (bookmarkPending || !page?.id) return;

    if (!currentProfile?.id) {
      showAlert({
        message: "Please sign in to save stories.",
        type: AlertType.error,
      });
      return;
    }

    setBookmarkPending(true);

    const previousBookmark = activeBookmark;

    try {
      if (previousBookmark) {
        const stId =
          previousBookmark.stId ||
          previousBookmark.id ||
          previousBookmark._id;

        if (!stId) {
          throw new Error(
            "The Archive bookmark relationship could not be found. Please refresh and try again."
          );
        }

        const result = await dispatch(
          deleteStoryFromCollection({ stId })
        );

       await checkResult(
          result,
          () => {
            setSavedOverride(false);

            showAlert({
              message: "Removed from Archive.",
              type: AlertType.success,
            });
          },
          (error) => {
            setSavedOverride(previousBookmark);

            showAlert({
              message:
                error?.message ||
                "Couldn't remove this story.",
              type: AlertType.error,
            });
          }
        );
      } else {
        const archive =
          getArchiveCollection(currentProfile);

        if (!archive?.id) {
          throw new Error(
            "Your Archive collection isn't available."
          );
        }

        const result = await dispatch(
          addStoryListToCollection({
            id: archive.id,
            list: [page.id],
            profile: currentProfile,
          })
        );

     await checkResult(
          result,
          (payload) => {
            const addedLink = findStoryLinkInResponse(
              payload,
              page.id
            );

            if (addedLink) {
              setSavedOverride({
                ...addedLink,
                storyId: page.id,
                collectionId: archive.id,
              });
            } else {
              // The story was saved, but the response did not
              // include the relationship ID needed for removal.
              // Keep the local saved state until profile refresh.
              setSavedOverride({
                storyId: page.id,
                collectionId: archive.id,
              });
            }

            showAlert({
              message: "Saved to Archive.",
              type: AlertType.success,
            });
          },
          (error) => {
            setSavedOverride(previousBookmark);

            showAlert({
              message:
                error?.message ||
                "Couldn't save this story.",
              type: AlertType.error,
            });
          }
        );
      }
    } catch (error) {
      setSavedOverride(previousBookmark);

      showAlert({
        message:
          error?.message ||
          "Something went wrong. Please try again.",
        type: AlertType.error,
      });
    } finally {
      setBookmarkPending(false);
    }
  };
useEffect(() => {
  let cancelled = false;

  const generateQRCode = async () => {
    if (!page?.id) {
      setQrCodeDataUrl("");
      return;
    }

    setQrCodeDataUrl("");
    setQrCodeError(false);

    const shareUrl =
      Enviroment.domain +
      Paths.page.createRoute(page.id);

    try {
      const dataUrl = await QRCode.toDataURL(shareUrl, {
        width: 256,
        margin: 3,
        errorCorrectionLevel: "Q",
        color: {
          dark: "#303A34",
          light: "#F4F0E7",
        },
      });

      if (!cancelled) {
        setQrCodeDataUrl(dataUrl);
      }
    } catch (error) {
      console.error("QR code generation failed:", error);

      if (!cancelled) {
        setQrCodeError(true);
      }
    }
  };

  generateQRCode();

  return () => {
    cancelled = true;
  };
}, [page?.id]);
  /*
   * Download story preview as PNG or JPG.
   */

const handleDownloadStoryImage = async (format = "png") => {
  const node = shareCardRef.current;

  if (!page?.id || !node || imageExportPending) {
    return;
  }

  if (!["png", "jpg"].includes(format)) {
    return;
  }

  setImageExportPending(true);

  try {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }

    await waitForImages(node);

    const canvas = await toCanvas(node, {
      width: 1080,
      height: 1350,
      pixelRatio: 1,
      cacheBust: true,
  backgroundColor: "#202923",
    });

    const mimeType =
      format === "jpg"
        ? "image/jpeg"
        : "image/png";

    const filename = safeFilename(page.title);
    const isNative = Capacitor.isNativePlatform();
    const platform = Capacitor.getPlatform();

    if (isNative && ["ios", "android"].includes(platform)) {
      // Native image export: save directly to the photo library.
      const dataUrl = canvas.toDataURL(
        mimeType,
        format === "jpg" ? 0.94 : undefined
      );

      const saveOptions = {
        path: dataUrl,
      };

      if (platform === "android") {
        saveOptions.albumIdentifier =
          await getPlumbumAlbumIdentifier();

        // Android's Media plugin expects the filename without extension.
        saveOptions.fileName = filename;
      }

      await Media.savePhoto(saveOptions);

      closeDialog();

      showAlert({
        message:
          platform === "ios"
            ? "Image saved to Photos."
            : "Image saved to your Plumbum album.",
        type: AlertType.success,
      });

      return;
    }

    // Browser fallback.
    const blob = await canvasToBlob(
      canvas,
      mimeType,
      format === "jpg" ? 0.94 : undefined
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `${filename}.${format}`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 2000);

    closeDialog();

    showAlert({
      message: `${format.toUpperCase()} image downloaded.`,
      type: AlertType.success,
    });
  } catch (error) {
    console.error("Story image export failed:", error);

    showAlert({
      message:
        error?.message ||
        "Couldn't save the image. Please try again.",
      type: AlertType.error,
    });
  } finally {
    setImageExportPending(false);
  }
};


  /*
   * Copy share link.
   */
  const copyShareLink = async () => {
    if (!page?.id) return;

    const url =
      Enviroment.domain +
      Paths.page.createRoute(page.id);

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard unavailable.");
      }

      await navigator.clipboard.writeText(url);

      closeDialog();

      showAlert({
        message: "Link copied.",
        type: AlertType.success,
      });
    } catch (error) {
      console.error("Copy share link failed:", error);

      showAlert({
        message: "Couldn't copy the link.",
        type: AlertType.error,
      });
    }
  };

  /*
   * Add story to another collection.
   */
  const handleAddToCollection = async () => {
    if (!page?.id) return;

    if (!currentProfile?.id) {
      showAlert({
        message: "Please sign in.",
        type: AlertType.error,
      });
      return;
    }

    try {
      const token = await Preferences.get({
        key: "token",
      });

      if (!token?.value) {
        showAlert({
          message: "Please sign in.",
          type: AlertType.error,
        });
        return;
      }

      closeAndNavigate(
        Paths.addItemToCollection.story(page.id)
      );
    } catch (error) {
      console.error("Session check failed:", error);

      showAlert({
        message: "Unable to verify your session.",
        type: AlertType.error,
      });
    }
  };

  if (!page) return null;

  return (
    <>
      <div className="flex w-[100%] min-w-[240px] flex-col overflow-hidden bg-cream dark:bg-base-bgDark">
        {/* Add to Collection */}
        <button
          type="button"
          className={MENU_ITEM}
          onClick={handleAddToCollection}
        >
          <h5 className={MENU_TEXT}>
            Add to Collection
          </h5>
        </button>

        {/* Edit */}
        {canEdit && (
          <button
            type="button"
            className={MENU_ITEM}
            onClick={() => {
              dispatch(setPageInView({ page }));
              closeAndNavigate(
                Paths.editor.createRoute(page.id)
              );
            }}
          >
            <h5 className={MENU_TEXT}>Edit</h5>
          </button>
        )}

        {/* Copy Link */}
        <button
          type="button"
          className={MENU_ITEM}
          onClick={copyShareLink}
        >
          <h5 className={MENU_TEXT}>
            Copy Share Link
          </h5>
        </button>

        {/* Download PNG */}
<button
  type="button"
  disabled={imageExportPending || !qrCodeDataUrl}
  className={MENU_ITEM}
  onClick={() => handleDownloadStoryImage("png")}
>
  <h5 className={MENU_TEXT}>
    {imageExportPending
      ? "Preparing image..."
      : qrCodeError
        ? "QR code unavailable"
        : !qrCodeDataUrl
          ? "Preparing preview..."
          : "Download Preview"}
  </h5>
</button>
        {/* Download JPG */}
    

        {/* Save to Archive */}
        {currentProfile?.id && (
          <button
            type="button"
            disabled={bookmarkPending}
            onClick={handleBookmark}
            className={MENU_ITEM}
          >
            <div className="flex w-[100%] items-center justify-between px-4">
              <h5 className="text-base text-soft dark:text-cream">
                {bookmarkPending
                  ? "Saving..."
                  : isSaved
                    ? "Remove from Archive"
                    : "Save to Archive"}
              </h5>

              <span
                className="my-auto text-soft dark:text-cream"
                aria-hidden="true"
              >
                {isSaved ? "✓" : "+"}
              </span>
            </div>
          </button>
        )}

        {/* Report and Block */}
        {!canEdit && (
          <>
            <button
              type="button"
              className={MENU_ITEM}
              onClick={() => {
                if (!currentProfile?.id) {
                  showAlert({
                    message: "Please sign in.",
                    type: AlertType.error,
                  });
                  return;
                }

                setReportDialogOpen(true);
              }}
            >
              <h5 className={MENU_TEXT}>Report</h5>
            </button>

            <button
              type="button"
              className={MENU_ITEM}
              onClick={() => {
                if (!currentProfile?.id) {
                  showAlert({
                    message: "Please sign in.",
                    type: AlertType.error,
                  });
                  return;
                }

                setBlockDialogOpen(true);
              }}
            >
              <h5 className={`${MENU_TEXT} text-red-600`}>
                Block user
              </h5>
            </button>
          </>
        )}
      </div>

      {/* Off-screen export card. It must remain mounted. */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          top: 0,
          left: "-12000px",
          width: "1080px",
          height: "1350px",
          pointerEvents: "none",
          zIndex: -1,
        }}
      >
      <StoryShareCard
  ref={shareCardRef}
  page={page}
  authorProfile={targetAuthorProfile}

  qrCodeDataUrl={qrCodeDataUrl}
/>
      </div>

      {/* Report */}
      {targetAuthorProfile?.id && (
        <ReportContentDialog
          contentType="profile"
          contentId={targetAuthorProfile.id}
          reportedProfileId={targetAuthorProfile.id}
          mode="report"
          isOpen={isReportDialogOpen}
          onClose={() => setReportDialogOpen(false)}
          onSuccess={() => {
            setReportDialogOpen(false);

            showAlert({
              message: "Report submitted.",
              type: AlertType.success,
            });
          }}
        />
      )}

      {/* Block */}
      {targetAuthorProfile?.id && (
        <ReportContentDialog
          contentType="profile"
          contentId={targetAuthorProfile.id}
          reportedProfileId={targetAuthorProfile.id}
          mode="block"
          isOpen={isBlockDialogOpen}
          onClose={() => setBlockDialogOpen(false)}
          onSuccess={() => {
            setBlockDialogOpen(false);

            showAlert({
              message: "User blocked.",
              type: AlertType.success,
            });
          }}
        />
      )}
    </>
  );
}


