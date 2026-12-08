
import { IonSearchbar } from "@ionic/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSelector, useDispatch } from "react-redux";

import { fetchProfiles } from "../../actions/ProfileActions";
import { patchRoles } from "../../actions/RoleActions";
import {
  fetchCollection,
  patchCollectionRoles,
} from "../../actions/CollectionActions";
import { getStory } from "../../actions/StoryActions";

import Role from "../../domain/models/role";
import checkResult from "../../core/checkResult";
import { useAlert } from "../../core/useAlert";
import AlertType from "../../core/AlertType";
import ProfileCircle from "../profile/ProfileCircle";
import styles from "../../styles/style";

// Keep these role values aligned with your backend.
const ROLE_OPTIONS = [
  { value: "editor", label: "Editor" },
  { value: "writer", label: "Writer" },
  { value: "commenter", label: "Commenter" },
  { value: "reader", label: "Reader" },
  { value: "none", label: "No access" },
];

const ROLE_PRIORITY = {
  owner: 0,
  editor: 1,
  writer: 2,
  commenter: 3,
  reader: 4,
  none: 5,
};

const getProfileId = (role) =>
  role?.profile?.id || role?.profileId || null;

const getRoleSignature = (roles = []) =>
  roles
    .map((role) => ({
      id: role?.id || "",
      profileId: getProfileId(role) || "",
      role: role?.role || "none",
      created: role?.created || "",
    }))
    .sort((a, b) => a.profileId.localeCompare(b.profileId))
    .map((role) =>
      `${role.id}:${role.profileId}:${role.role}:${role.created}`
    )
    .join("|");

const getProfileSignature = (profiles = []) =>
  profiles
    .map((profile) => profile?.id)
    .filter(Boolean)
    .sort()
    .join("|");

function RoleForm({ item }) {
  const dispatch = useDispatch();
  const { showAlert } = useAlert();

  const profiles = useSelector(
    (state) => state.users.profilesInView
  ) || [];

  const currentProfile = useSelector(
    (state) => state.users.currentProfile
  );

  // Support direct Story props and the existing { page } / { col } wrappers.
  const target = item?.col || item?.page || item || null;
  const isCollection = Boolean(item?.col);

  const sourceRoles = target?.roles || target?.betaReaders || [];
  const itemId = target?.id || "";

  const [roles, setRoles] = useState([]);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);

  const savingRef = useRef(false);

  const profileSignature = useMemo(
    () => getProfileSignature(profiles),
    [profiles]
  );

  const roleSignature = useMemo(
    () => getRoleSignature(sourceRoles),
    [sourceRoles]
  );

  // Fetch profiles when they are not already available.
  useEffect(() => {
    if (!profiles.length) {
      dispatch(fetchProfiles());
    }
  }, [dispatch, profiles.length]);

  // Build the editable role list from the current profiles and saved roles.
  useEffect(() => {
    if (!target || !profiles.length) {
      setRoles([]);
      return;
    }

    const existingRoles = new Map(
      sourceRoles
        .filter((role) => getProfileId(role))
        .map((role) => [getProfileId(role), role])
    );

    const nextRoles = profiles
      .filter((profile) => profile?.id)
      .map((profile) => {
        const existing = existingRoles.get(profile.id);

        return new Role(
          existing?.id || null,
          profile,
          target,
          existing?.role || "none",
          existing?.created || null
        );
      });

    setRoles(nextRoles);
  }, [itemId, profileSignature, roleSignature]);

  const activeCount = roles.filter(
    (role) => role.role !== "none" && role.role !== "owner"
  ).length;

  const filteredProfiles = useMemo(() => {
    const query = search.trim().toLowerCase();

    return [...roles]
      .filter((role) => {
        const username = role.profile?.username || "";
        return !query || username.toLowerCase().includes(query);
      })
      .sort((a, b) => {
        const priority =
          (ROLE_PRIORITY[a.role] ?? 99) -
          (ROLE_PRIORITY[b.role] ?? 99);

        if (priority !== 0) return priority;

        return (a.profile?.username || "").localeCompare(
          b.profile?.username || ""
        );
      });
  }, [roles, search]);

  const handleUpdateRole = (profileId, nextRole) => {
    setRoles((current) =>
      current.map((role) => {
        if (role.profile?.id !== profileId) return role;

        // The owner role is immutable.
        if (role.role === "owner") return role;

        return new Role(
          role.id,
          role.profile,
          target,
          nextRole,
          role.created
        );
      })
    );
  };

  const handleResetAllRoles = () => {
    setRoles((current) =>
      current.map((role) => {
        if (role.role === "owner") return role;

        return new Role(
          role.id,
          role.profile,
          target,
          "none",
          role.created
        );
      })
    );
  };

const handlePatchRoles = async () => {
  if (!target?.id || !currentProfile?.id || savingRef.current) {
    return;
  }

  savingRef.current = true;
  setSaving(true);

  try {
    const action = isCollection
      ? patchCollectionRoles({
          roles,
          profile: currentProfile,
          collection: target,
        })
      : patchRoles({
          roles,
          profileId: currentProfile.id,
          storyId: target.id,
        });

    const result = await dispatch(action);

    let succeeded = false;

   await checkResult(
      result,
      () => {
        succeeded = true;
      },
      (error) => {
        console.error("Role update failed:", error);
      }
    );

    if (!succeeded) {
      showAlert({
        message: "There was a problem saving access.",
        type: AlertType.error,
      });
      return;
    }

    // The save succeeded. Refresh the target without treating a
    // refresh failure as a failed save.
    try {
      if (isCollection) {
        await dispatch(fetchCollection({ id: target.id }));
      } else {
        await dispatch(getStory({ id: target.id }));
      }
    } catch (refreshError) {
      console.error("Could not refresh updated roles:", refreshError);
    }

    showAlert({
      message: "Access updated",
      type: AlertType.success,
    });
  } catch (error) {
    console.error("Error updating roles:", error);

    showAlert({
      message: "There was a problem saving access.",
      type: AlertType.error,
    });
  } finally {
    savingRef.current = false;
    setSaving(false);
  }
};



  if (!target?.id) {
    return null;
  }

  return (
    <div className="flex w-[100%] flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-plumb-ink dark:text-plumb-darkText">
            Manage access
          </h2>

          <p className="mt-1 text-sm text-plumb-muted dark:text-plumb-darkMuted">
            {target.title || target.name || "Manage contributors"}
          </p>
        </div>

        <span className="text-sm text-plumb-muted dark:text-plumb-darkMuted">
          {activeCount} active
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <IonSearchbar
            value={search}
            onIonInput={(event) =>
              setSearch(event.detail.value || "")
            }
            placeholder="Find people"
            debounce={150}
            className="p-0"
            style={{
              "--background": "transparent",
              "--box-shadow": "none",
              "--border-radius": "999px",
              "--color": "var(--ion-text-color)",
              "--placeholder-color": "var(--ion-color-medium)",
              "--icon-color": "var(--ion-color-medium)",
              "--clear-button-color": "var(--ion-color-medium)",
            }}
          />
        </div>

        <button
          type="button"
          onClick={handleResetAllRoles}
          disabled={saving || !roles.length}
          className="
            shrink-0 rounded-full px-4 py-2 text-sm
            font-medium text-plumb-muted transition
            hover:bg-plumb-surface
            disabled:cursor-not-allowed disabled:opacity-50
            dark:text-plumb-darkMuted dark:hover:bg-plumb-dark-surface
          "
        >
          Reset access
        </button>
      </div>

      <div className="flex flex-col gap-2">
        {filteredProfiles.length > 0 ? (
          filteredProfiles.map((role) => {
            const profile = role.profile;
            const isOwner = role.role === "owner";

            return (
              <div
                key={profile.id}
                className="
                  flex items-center gap-3 rounded-xl
                  px-2 py-3 transition-colors
                  hover:bg-plumb-surface/70
                  dark:hover:bg-plumb-dark-surface
                "
              >
                <div className="shrink-0">
               <ProfileCircle
  profile={profile}
  size="medium"
  includeUsername={false}
/>
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-plumb-ink dark:text-plumb-darkText">
                    {profile.username || "Member"}
                  </p>

                  {isOwner && (
                    <p className="mt-0.5 text-xs text-plumb-muted dark:text-plumb-darkMuted">
                      Owner
                    </p>
                  )}
                </div>

                <select
                  value={role.role || "none"}
                  disabled={saving || isOwner}
                  onChange={(event) =>
                    handleUpdateRole(profile.id, event.target.value)
                  }
                  aria-label={`Access for ${profile.username || "member"}`}
                  className="
                    max-w-[130px] rounded-full
                    border border-plumb-border bg-plumb-paper
                    px-3 py-2 text-sm text-plumb-ink
                    outline-none transition
                    focus:border-plumb-mint focus:ring-2
                    focus:ring-plumb-focus/30
                    disabled:cursor-not-allowed disabled:opacity-60
                    dark:border-white/10 dark:bg-plumb-dark-surface
                    dark:text-plumb-darkText
                  "
                >
                  {isOwner && (
                    <option value="owner">Owner</option>
                  )}

                  {ROLE_OPTIONS.map((option) => (
                    <option
                      key={option.value}
                      value={option.value}
                    >
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            );
          })
        ) : (
          <p className="py-8 text-center text-sm text-plumb-muted dark:text-plumb-darkMuted">
            {search.trim()
              ? "No people found."
              : "No profiles available."}
          </p>
        )}
      </div>

      <div className="flex justify-end border-t border-plumb-border/50 pt-4 dark:border-white/10">
        <button
          type="button"
          onClick={handlePatchRoles}
          disabled={saving || !currentProfile?.id || !roles.length}
          aria-busy={saving}
          className={`
            ${styles.button.base}
            ${styles.button.primary}
            min-w-32 justify-center
            disabled:cursor-not-allowed disabled:opacity-50
          `}
        >
          {saving ? "Saving..." : "Save changes"}
        </button>
      </div>
    </div>
  );
}

export default RoleForm;
