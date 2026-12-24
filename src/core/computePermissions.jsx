
function computePermissions(resource, profile, config = {}) {
  const {
    getOwnerId = (r) => r?.profileId,
    isOwner: customIsOwner = null,

    getAccessList = (r) => r?.roles || [],
    getAccessRole = (entry) => entry?.role,
    getAccessProfileId = (entry) => entry?.profileId,

    isPrivate = (r) => r?.isPrivate,
    isOpen = (r) => r?.isOpenCollaboration,

    canWriteRoles = [],
    canEditRoles = [],
  } = config;

  const denied = {
    canSee: false,
    canAdd: false,
    canEdit: false,
    role: null,
  };

  if (!resource || typeof resource !== "object") {
    return denied;
  }

  const profileId = profile?.id;

  const privateResource = Boolean(isPrivate(resource));
  const openResource = Boolean(isOpen(resource));

  // A private resource cannot be accessed anonymously.
  if (!profileId && privateResource) {
    return denied;
  }

  /*
   * OWNER
   */
  if (profileId) {
    const owner =
      typeof customIsOwner === "function"
        ? Boolean(customIsOwner(resource, profile))
        : String(getOwnerId(resource) ?? "") ===
          String(profileId);

    if (owner) {
      return {
        canSee: true,
        canAdd: true,
        canEdit: true,
        role: "owner",
      };
    }
  }

  /*
   * EXPLICIT ACCESS
   */
  if (profileId) {
    const accessList = getAccessList(resource);
    const entries = Array.isArray(accessList)
      ? accessList
      : [];

    const found = entries.find((entry) => {
      const entryProfileId = getAccessProfileId(entry);

      return (
        entryProfileId != null &&
        String(entryProfileId) === String(profileId)
      );
    });

    if (found) {
      const userRole = getAccessRole(found);

      return {
        canSee: true,
        canAdd:
          canWriteRoles.includes(userRole) ||
          openResource,
        canEdit: canEditRoles.includes(userRole),
        role: userRole ?? null,
      };
    }
  }

  /*
   * OPEN COLLABORATION
   */
  const canAdd = openResource;

  /*
   * PUBLIC VISIBILITY
   */
  const canSee = !privateResource;

  return {
    canSee,
    canAdd,
    canEdit: false,
    role: null,
  };
}

export default computePermissions;
