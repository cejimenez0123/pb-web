
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useIonRouter } from "@ionic/react";

import { postCollectionRole } from "../../actions/RoleActions";
import { useAlert } from "../../core/useAlert";
import AlertType from "../../core/AlertType";
import Paths from "../../core/paths";
import styles from "../../styles/style";

export default function CollectionAccessButton({
  collection,
  requestedRole = "reader",
  initialStatus,
  className = "",
  onAccessChange,
}) {
  const dispatch = useDispatch();
  const router = useIonRouter();

  const currentProfile = useSelector(
    (state) => state.users.currentProfile
  );

  const { showAlert, showPrompt } = useAlert();

  const collectionId = collection?.id;
  const profileId = currentProfile?.id;

  const existingRole = collection?.roles?.find(
    (entry) =>
      entry.profileId === profileId ||
      entry.profile?.id === profileId
  );

  const getInitialStatus = () => {
    if (initialStatus) return initialStatus;

    if (existingRole) {
      return existingRole.approved
        ? "approved"
        : "pending";
    }

    return "none";
  };

  const [accessStatus, setAccessStatus] = useState(
    getInitialStatus
  );

  const [pending, setPending] = useState(false);

  useEffect(() => {
    setAccessStatus(getInitialStatus());
  }, [
    collectionId,
    profileId,
    existingRole?.id,
    existingRole?.approved,
    initialStatus,
  ]);

  // No request is necessary for public collections.
  if (!collectionId || collection?.isPrivate === false) {
    return null;
  }

  // The owner already has access.
  if (collection?.profileId === profileId) {
    return null;
  }

  const handleRequestAccess = async (event) => {
    event?.preventDefault();
    event?.stopPropagation();

    if (pending || accessStatus === "pending" ||
        accessStatus === "approved") {
      return;
    }

    if (!profileId) {
      showPrompt({
        message: "Join Plumbum to request access to this room.",
        agreeText: "Join Plumbum",
        agree: () => router.push(Paths.onboard),
        disagreeText: "Later",
      });

      return;
    }

    setPending(true);

    try {
      const result = await dispatch(
        postCollectionRole({
          type: requestedRole,
          profileId,
          collectionId,
        })
      ).unwrap();

      const newStatus = result?.role?.approved
        ? "approved"
        : "pending";

      setAccessStatus(newStatus);

      onAccessChange?.({
        status: newStatus,
        role: result?.role,
        collection: result?.collection,
      });

      showAlert({
        message:
          newStatus === "approved"
            ? "You have access to this room."
            : "Your request for access has been sent.",
        type: AlertType.success,
      });
    } catch (error) {
      console.error("Collection access request failed:", error);

      showAlert({
        message:
          error?.message ||
          error ||
          "Unable to request access. Please try again.",
        type: AlertType.error,
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleRequestAccess}
      disabled={
        pending ||
        accessStatus === "pending" ||
        accessStatus === "approved"
      }
      className={`
        ${styles.dashboardItem.permissionButton}
        ${className}
        disabled:cursor-not-allowed
        disabled:opacity-60
      `}
      aria-label={
        accessStatus === "pending"
          ? "Access request pending"
          : accessStatus === "approved"
          ? "Access granted"
          : "Request access to this collection"
      }
    >
      {pending
        ? "Sending request..."
        : accessStatus === "pending"
        ? "Request pending"
        : accessStatus === "approved"
        ? "Access granted"
        : "Request access"}
    </button>
  );
}
