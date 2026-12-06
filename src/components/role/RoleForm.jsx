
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

    checkResult(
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

  // const handlePatchRoles = async () => {
  //   if (!target?.id || !currentProfile?.id || savingRef.current) {
  //     return;
  //   }

  //   savingRef.current = true;
  //   setSaving(true);

  //   try {
  //     const action = isCollection
  //       ? patchCollectionRoles({
  //           roles,
  //           profile: currentProfile,
  //           collection: target,
  //         })
  //       : patchRoles({
  //           roles,
  //           profileId: currentProfile.id,
  //           storyId: target.id,
  //         });

  //     const result = await dispatch(action);

  //     // Preserve the existing checkResult contract.
  //     const succeeded = await new Promise((resolve) => {
  //       let settled = false;

  //       const finish = (value) => {
  //         if (settled) return;
  //         settled = true;
  //         resolve(value);
  //       };

  //       checkResult(
  //         result,
  //         () => finish(true),
  //         () => finish(false)
  //       );
  //     });

  //     if (!succeeded) {
  //       showAlert({
  //         message: "There was a problem saving access.",
  //         type: AlertType.error,
  //       });
  //       return;
  //     }

  //     // Refresh the saved target. A refresh failure should not undo
  //     // the successful save or clear the user's current selections.
  //     try {
  //       if (isCollection) {
  //         await dispatch(fetchCollection({ id: target.id }));
  //       } else {
  //         await dispatch(getStory({ id: target.id }));
  //       }
  //     } catch (refreshError) {
  //       console.error("Could not refresh updated roles:", refreshError);
  //     }

  //     showAlert({
  //       message: "Access updated",
  //       type: AlertType.success,
  //     });
  //   } catch (error) {
  //     console.error("Error updating roles:", error);

  //     showAlert({
  //       message: "There was a problem saving access.",
  //       type: AlertType.error,
  //     });
  //   } finally {
  //     savingRef.current = false;
  //     setSaving(false);
  //   }
  // };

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

// import { IonSearchbar } from "@ionic/react";
// import { useEffect, useMemo, useState } from "react";
// import { useSelector, useDispatch } from "react-redux";

// import { fetchProfiles } from "../../actions/ProfileActions";
// import { patchRoles } from "../../actions/RoleActions";
// import {
//   fetchCollection,
//   patchCollectionRoles,
// } from "../../actions/CollectionActions";
// import Role from "../../domain/models/role";
// import checkResult from "../../core/checkResult";
// import ProfileCircle from "../profile/ProfileCircle";
// import { getStory } from "../../actions/StoryActions";
// import Enviroment from "../../core/Enviroment";
// import Pill from "../Pill";
// import { useAlert } from "../../core/useAlert";
// import AlertType from "../../core/AlertType";
// import InfoTooltip from "../InfoTooltip";
// import styles from "../../styles/style";

// const ROLE_OPTIONS = [
//   {
//     value: "editor",
//     label: "Editor",
//     description: "Can edit and help shape this piece.",
//   },
//   {
//     value: "writer",
//     label: "Writer",
//     description: "Can write and contribute to this piece.",
//   },
//   {
//     value: "commenter",
//     label: "Commenter",
//     description: "Can read and leave feedback.",
//   },
//   {
//     value: "reader",
//     label: "Reader",
//     description: "Can privately read this piece.",
//   },
//   {
//     value: "none",
//     label: "No access",
//     description: "Cannot open new content.",
//   },
// ];

// const ROLE_PRIORITY = {
//   owner: 0,
//   editor: 1,
//   writer: 2,
//   commenter: 3,
//   reader: 4,
//   none: 5,
// };

// const getRoleDescription = (role) => {
//   if (role === "owner") {
//     return "Owns and manages this piece.";
//   }

//   return (
//     ROLE_OPTIONS.find((option) => option.value === role)
//       ?.description || ""
//   );
// };

// export default function RoleForm({ item }) {
//   const {col,page}=item
//   const dispatch = useDispatch();

//   const profiles = useSelector(
//     (state) => state.users.profilesInView
//   );

//   const currentProfile = useSelector(
//     (state) => state.users.currentProfile
//   );

//   const { showAlert } = useAlert();

//   const [roles, setRoles] = useState([]);
//   const [search, setSearch] = useState("");
//   const [saving, setSaving] = useState(false);

//   const isCollection = !!col?.id

//   /*
//    * ------------------------------------------------------------
//    * STABLE SYNC KEYS
//    * ------------------------------------------------------------
//    *
//    * Do not use `item` or `profiles` directly as dependencies
//    * for the role-building effect.
//    *
//    * Redux/parent components can provide new object/array
//    * references even when the actual data has not changed.
//    *
//    * Using primitive signatures prevents:
//    *
//    * render
//    * -> effect
//    * -> setRoles
//    * -> render
//    * -> effect
//    * -> ...
//    */

//   const itemId = item?.id || "";

//   const profileSignature = useMemo(() => {
//     if (!profiles?.length) return "";

//     return profiles
//       .map((profile) => profile?.id)
//       .filter(Boolean)
//       .sort()
//       .join("|");
//   }, [profiles]);

//   const sourceRoles = item?.roles || item?.betaReaders || [];

//   const roleSignature = useMemo(() => {
//     if (!sourceRoles?.length) return "";

//     return sourceRoles
//       .filter((role) => role?.profile?.id)
//       .map(
//         (role) =>
//           `${role.profile.id}:${role.role || "none"}:${role.id || ""}`
//       )
//       .sort()
//       .join("|");
//   }, [sourceRoles]);

//   /*
//    * ------------------------------------------------------------
//    * LOAD PROFILES
//    * ------------------------------------------------------------
//    */

//   useEffect(() => {
//     dispatch(fetchProfiles());
//   }, [dispatch]);

//   /*
//    * ------------------------------------------------------------
//    * BUILD ROLE STATE
//    * ------------------------------------------------------------
//    *
//    * "none" is a frontend-only state.
//    *
//    * When saved:
//    *
//    * existing role + none = backend deletes relationship
//    * no role + actual role = backend creates relationship
//    * existing role + actual role = backend updates relationship
//    */

//   useEffect(() => {
//     if (!itemId || !profiles?.length) {
//       return;
//     }

//     const roleMap = new Map(
//       sourceRoles
//         .filter((role) => role?.profile?.id)
//         .map((role) => [role.profile.id, role])
//     );

//     const nextRoles = profiles.map((profile) => {
//       const existing = roleMap.get(profile.id);

//       return new Role(
//         existing?.id || null,
//         profile,
//         item,
//         existing?.role || "none",
//         existing?.created || null
//       );
//     });

//     setRoles(nextRoles);
//   }, [
//     itemId,
//     profileSignature,
//     roleSignature,
//   ]);

//   /*
//    * ------------------------------------------------------------
//    * ROLE MAP
//    * ------------------------------------------------------------
//    */

//   const roleMap = useMemo(() => {
//     return new Map(
//       roles
//         .filter((role) => role?.profile?.id)
//         .map((role) => [
//           role.profile.id,
//           role.role || "none",
//         ])
//     );
//   }, [roles]);

//   /*
//    * ------------------------------------------------------------
//    * ACTIVE COUNT
//    * ------------------------------------------------------------
//    */

//   const activeCount = useMemo(() => {
//     return roles.filter(
//       (role) =>
//         role.role &&
//         role.role !== "none" &&
//         role.role !== "owner"
//     ).length;
//   }, [roles]);

//   /*
//    * ------------------------------------------------------------
//    * UPDATE ROLE
//    * ------------------------------------------------------------
//    */

//   const handleUpdateRole = (profile, nextRole) => {
//     setRoles((previousRoles) =>
//       previousRoles.map((existingRole) => {
//         if (existingRole.profile.id !== profile.id) {
//           return existingRole;
//         }

//         /*
//          * Owner cannot be changed from this form.
//          */
//         if (existingRole.role === "owner") {
//           return existingRole;
//         }

//         return new Role(
//           existingRole.id,
//           profile,
//           item,
//           nextRole,
//           existingRole.created
//         );
//       })
//     );
//   };

//   /*
//    * ------------------------------------------------------------
//    * RESET ACCESS
//    * ------------------------------------------------------------
//    *
//    * Owner is preserved.
//    *
//    * Everyone else becomes frontend state "none".
//    * The story PUT endpoint turns existing "none" roles into
//    * DELETE operations.
//    */

//   const handleResetAllRoles = () => {
//     setRoles((previousRoles) =>
//       previousRoles.map((role) => {
//         if (role.role === "owner") {
//           return role;
//         }

//         return new Role(
//           role.id,
//           role.profile,
//           item,
//           "none",
//           role.created
//         );
//       })
//     );
//   };

//   /*
//    * ------------------------------------------------------------
//    * SEARCH + SORT
//    * ------------------------------------------------------------
//    */

//   const filteredProfiles = useMemo(() => {
//     if (!profiles?.length) return [];

//     const normalizedSearch = search.trim().toLowerCase();

//     const filtered = profiles.filter((profile) => {
//       if (!normalizedSearch) return true;

//       return profile.username
//         ?.toLowerCase()
//         .includes(normalizedSearch);
//     });

//     return [...filtered].sort((a, b) => {
//       const roleA = roleMap.get(a.id) || "none";
//       const roleB = roleMap.get(b.id) || "none";

//       const priorityA = ROLE_PRIORITY[roleA] ?? 99;
//       const priorityB = ROLE_PRIORITY[roleB] ?? 99;

//       if (priorityA !== priorityB) {
//         return priorityA - priorityB;
//       }

//       return (a.username || "").localeCompare(
//         b.username || ""
//       );
//     });
//   }, [profiles, search, roleMap]);

//   /*
//    * ------------------------------------------------------------
//    * SAVE
//    * ------------------------------------------------------------
//    */

//   const handlePatchRoles = () => {
//     if (!currentProfile || !item || saving) return;

//     setSaving(true);

//     const action = isCollection
//       ? patchCollectionRoles({
//           roles,
//           profile: currentProfile,
//           collection: item,
//         })
//       : patchRoles({
//           roles,
//           profileId: currentProfile.id,
//           storyId: item.id,
//         });

//     dispatch(action).then((res) =>
//       checkResult(
//         res,
//         () => {
//           if (isCollection) {
//             dispatch(
//               fetchCollection({
//                 id: item.id,
//               })
//             );
//           } else {
//             dispatch(
//               getStory({
//                 id: item.id,
//               })
//             );
//           }

//           setSaving(false);

//           showAlert({
//             message: "Access updated",
//             type: AlertType.success,
//           });
//         },
//         () => {
//           setSaving(false);

//           showAlert({
//             message: "There was a problem saving access.",
//             type: AlertType.error,
//           });
//         }
//       )
//     );
//   };

//   /*
//    * ------------------------------------------------------------
//    * EMPTY ITEM
//    * ------------------------------------------------------------
//    */

//   if (!item) {
//     return null;
//   }

//   /*
//    * ------------------------------------------------------------
//    * RENDER
//    * ------------------------------------------------------------
//    */

//   return (
//     <div
//       className="
//         flex
//         w-full
//         min-w-0
//         flex-col
     
 
//       "
//     >
//       {/* HEADER */}

//       <div className="shrink-0 px-1     
     
     
//         dark:text-plumb-darkText pb-4">
//         <div className="flex items-start  
     
     
//         dark:text-plumb-darkText justify-between gap-3">
//           <div className="min-w-0    
     

//         dark:text-plumb-darkText">
//             <p
//               className="
//                 mb-1
//                 text-[11px]
//                 font-bold
//                 uppercase
//                 tracking-[0.12em]
//                 text-text-brand
//               "
//             >
//               {isCollection
//                 ? "Collection access"
//                 : "Story access"}
//             </p>

//             <h2
//               // className="
//               //   truncate
//               //   font-serif
//               //   text-xl
//               //   leading-tight
//               //   text-text-primary
//               //   dark:text-base-surface
//               //   sm:text-2xl
//               // "
//             >
//               {item.title || item.name || "Untitled"}
//             </h2>
//           </div>

//           <div
//             className="
//               shrink-0
//               rounded-full
   
//               px-3
//               py-1.5
//               text-xs
//               text-plumb-muted
//               font-semibold
//              dark:text-plumb-surface
        
//             "
//           >
//             {activeCount}{" "}
//             {activeCount === 1 ? "person" : "people"}
//           </div>
//         </div>

//         <p
//           className="
//             mt-2
//             max-w-lg
//             text-sm
//             leading-relaxed
//             text-text-secondary
//           "
//         >
//           Choose what each person can do. Reader access
//           includes private stories and rooms.
//         </p>
//       </div>

//       {/* SEARCH */}

//       <div className="shrink-0    dark:text-plumb-darkText pb-3">
//         <IonSearchbar
//           value={search}
//           onIonInput={(event) =>
//             setSearch(event.target.value || "")
//           }
//           placeholder="Search people"
//           style={{
//             "--background":
//               Enviroment.palette.base.surface,
//             "--border-radius": "999px",
//             "--box-shadow": "none",
//             "--placeholder-color":
//               Enviroment.palette.text.secondary,
//             "--color":
//               Enviroment.palette.text.primary,
//           }}
//           className=""
//         />
//       </div>

//       {/* ROLE EXPLANATION */}

//       <div
//         className="
     
     
  
//         dark:text-plumb-darkText
//           mb-3
//           shrink-0
          
//           rounded-2xl
    
//           px-3
//           py-2.5
        
//         "
//       >

//         <div className="flex flex-wrap gap-x-3 gap-y-1.5">
//           {(!search?.trim().length>0) && ROLE_OPTIONS.map((option) => (
//             <div
//               key={option.value}
//               className="
//                 flex
//                 items-center
//                 gap-1
//                 text-[11px]
//                 bg
//                 leading-tight
//               "
//             >
//               <span
//                 className="
//                   font-semibold
//                   text-text-brand
//                 "
//               >
//                 {option.label}
//               </span>

//               <span className="text-text-secondary">
//                 {option.description.replace(/\.$/, "")}
//               </span>
//             </div>
//           ))}
//         </div>
//             <div
//           className="
//           mt-8
//             flex
//             items-center
//             justify-between
//             gap-2
//           "
//         >
//           <div      onClick={handleResetAllRoles} className={[styles.button.base,styles.button.accent].join(" ")}>
//   <h5 className="mx-auto my-auto text-base">Reset access</h5>
// </div>
     
// <div  onClick={handlePatchRoles} className={[styles.button.base,styles.button.primary].join(" ")}>
//   <h5 className="mx-auto my-auto text-base">{saving ? "Saving..." : "Save changes"}</h5>
// </div>
    
//         </div>
//       </div>

//       {/* PEOPLE */}

//       <div
//         className="
//           min-h-0
//              dark:text-plumb-darkText
           
//           flex-1
//           overflow-y-auto
//           overscroll-contain
//           pr-0.5
//         "
//       >
//         {filteredProfiles.length > 0 ? (
//           <div className="space-y-2">
//             {filteredProfiles.map((profile) => {
//               const role =
//                 roleMap.get(profile.id) || "none";

//               const isOwner = role === "owner";
//               const hasAccess = role !== "none";

//               return (
//                 <div
//                   key={profile.id}
//                   className={`
//                     flex
//                     min-h-[60px]
//                     items-center
//                     justify-between
//                     gap-3
//                     rounded-2xl
//                     border
//                     px-3
//                     py-2
//                     transition-colors
//                     duration-150
//                     ${
//                       hasAccess
//                         ? "border-border-focus "
//                         : "border-border-soft/60"
//                     }
//                   `}
//                 >
//                   {/* PERSON */}

//                   <div
//                     className="
//                       min-w-0
//                       flex-1
//                     "
//                   >
//                     <ProfileCircle
//                       profile={profile}
//                       includeUsername={true}
//                     />
//                   </div>

//                   {/* ROLE */}

//                   <div
//                     className="
//                       flex
//                       shrink-0
//                          dark:text-plumb-darkText
//                    flex-row gap-2 w-fit
//                       items-end

//                     "
//                   >
                      
//                     <div className="relative ">
//                       <select
//                         value={role}
//                         disabled={isOwner}
//                         onChange={(event) =>
//                           handleUpdateRole(
//                             profile,
//                             event.target.value
//                           )
//                         }
//                         aria-label={`Access for ${profile.username}`}
//                         className={`
//                           bg-plumb-canvas
//                           dark:bg-transparent
//                           appearance-none
//                           rounded-full
//                           border
//                           py-2
//                           pl-3
//                           pr-8
//                           text-sm
//                           border-2 
//                           font-semibold
//                           outline-none
//                           transition-all
//                           focus:ring-2
//                           focus:ring-button-primary/30
//                                   text-plumb-ink
                                  
//                           ${
//                             isOwner
//                               ? `
//                                 cursor-default
//                                 border-button-primary/30                           
//                               `
//                               : hasAccess
//                               ? `
//                               border-plumb-accent-blue/70
//                                 cursor-pointer
//                                 border-button-primary
//                                 hover:border-button-primary
//                               `
//                               : `
//                           border-plumb-accent-blue/30
//                                 cursor-pointer
//                                 border-border-soft      
                             
//                                 hover:border-button-primary
//                                 hover:text-text-brand
//                               `
//                           }
//                         `}
//                       >
//                         {isOwner ? (
//                           <option value="owner" className="text-plumb-ink">
//                             Owner
//                           </option>
//                         ) : (
//                           ROLE_OPTIONS.map((option) => (
//                             <option
//                               key={option.value}
//                               value={option.value}
//                               className="text-plumb-ink"
                              
//                             >
//                               {option.label}
//                             </option>
//                           ))
//                         )}
//                       </select>

//                       {!isOwner && (
//                         <span
//                           aria-hidden="true"
//                           className="
//                             pointer-events-none
//                             absolute
//                             right-3
//                             top-1/2
//                             -translate-y-1/2
//                             text-[10px]
//                             text-text-secondary
//                           "
//                         >
//                           ▼
//                         </span>
//                       )}
//                     </div>
                
                 
//                   </div>
//                 </div>
//               );
//             })}
//           </div>
//         ) : (
//           <div
//             className="
//               flex
//               min-h-[160px]
//               flex-col
//               items-center
//               justify-center
//               rounded-2xl
//               border
//               border-dashed
//               border-border-soft
//               px-6
//               text-center
//             "
//           >
//             <p
//               className="
//                 font-serif
//                 text-lg
//                 text-text-primary
        
//               "
//             >
//               {search
//                 ? "No one found"
//                 : "No people available"}
//             </p>

//             <p
//               className="
//                 mt-1
//                 text-sm
//                 text-text-secondary
//               "
//             >
//               {search
//                 ? `Nothing matched "${search}".`
//                 : "There aren't any profiles to manage yet."}
//             </p>

//             {search && (
//               <button
//                 type="button"
//                 onClick={() => setSearch("")}
//                 className="
//                   mt-3
//                   text-sm
//                   font-semibold
//                   text-text-brand
//                   underline-offset-2
//                   hover:underline
//                 "
//               >
//                 Clear search
//               </button>
//             )}
//           </div>
//         )}
//       </div>

//       {/* ACTIONS */}

//       <div
//         className="
//           shrink-0
//              dark:text-plumb-darkText
//           border-t
//           border-border-soft
 
//           pt-3
  
//         "
//       >
    
//       </div>
//     </div>
//   );
// }