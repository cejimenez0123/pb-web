

import isValidUrl from "../../core/isValidUrl";
import Paths from "../../core/paths";
import Enviroment from "../../core/Enviroment";
import { sendGAEvent } from "../../core/ga4";
import { useIonRouter } from "@ionic/react";
import shortName from "../../core/shortName";

const SIZES = {
  small: {
    width: 24,
    height: 24,
    text: "text-xs",
    gap: "gap-1.5",
  },
  medium: {
    width: 32,
    height: 32,
    text: "text-sm",
    gap: "gap-2",
  },
  large: {
    width: 48,
    height: 48,
    text: "text-sm",
    gap: "gap-2.5",
  },
};

const getProfilePictureUrl = (profile) => {
  if (profile?.profilePictureId) {
    return `${Enviroment.url}/api/photos/${profile.profilePictureId}`;
  }

  if (profile?.profilePic && isValidUrl(profile.profilePic)) {
    return profile.profilePic;
  }

  return Enviroment.blankProfile;
};

function ProfileCircle({
  profile,
  className = "",
  fontSize = "",
  includeUsername = true,
  size = "small",
}) {
  const router = useIonRouter();

  const config = SIZES[size] || SIZES.small;
  const pictureUrl = getProfilePictureUrl(profile);

  const avatarStyle = {
    width: config.width,
    height: config.height,
    minWidth: config.width,
    minHeight: config.height,
    maxWidth: config.width,
    maxHeight: config.height,
  };

  const handleNavigate = () => {
    if (!profile?.id) return;

    sendGAEvent(
      "Navigate",
      `Navigate to profile:${profile.id}`,
      profile.username,
      0,
      false
    );

    router.push(Paths.profile.createRoute(profile.id));
  };

  const wrapperClass = [
    "inline-flex shrink-0 items-center",
    className,
  ].filter(Boolean).join(" ");

  if (!profile) {
    return (
      <span className={wrapperClass} aria-hidden="true">
        <span
          style={avatarStyle}
          className="
            block shrink-0 overflow-hidden rounded-full
            bg-base-soft/30 ring-1 ring-border-soft
          "
        />
      </span>
    );
  }

  const username = profile.username || "Writer";
  const accessibleLabel = `View ${username}'s profile`;

  const buttonClass = `
    relative m-0 block shrink-0 overflow-hidden rounded-full
    border-0 bg-base-soft p-0 ring-1 ring-border-soft
    focus:outline-none focus-visible:ring-2
    focus-visible:ring-border-focus focus-visible:ring-offset-1
    hover:ring-2 hover:ring-base-soft/50
    disabled:cursor-default motion-reduce:transition-none
  `;

  return (
    <div
      className={[
        "inline-flex min-w-0 max-w-full shrink-0 items-center",
        config.gap,
        className,
      ].filter(Boolean).join(" ")}
    >
      <button
        type="button"
        onClick={handleNavigate}
        disabled={!profile.id}
        aria-label={accessibleLabel}
        style={avatarStyle}
        className={buttonClass}
      >
        <img
          src={pictureUrl}
          alt=""
          aria-hidden="true"
          width={config.width}
          height={config.height}
          loading="lazy"
          className="absolute inset-0 m-0 block h-full w-full object-cover"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = Enviroment.blankProfile;
          }}
        />
      </button>

      {includeUsername && (
        <button
          type="button"
          onClick={handleNavigate}
          disabled={!profile.id}
          aria-label={accessibleLabel}
          className={[
            "min-w-0 max-w-full truncate",
            "bg-transparent p-0 text-left text-text-primary",
            fontSize || config.text,
            "hover:text-text-brand",
            "focus:outline-none focus-visible:underline",
            "focus-visible:underline-offset-2",
            "disabled:cursor-default motion-reduce:transition-none",
          ].join(" ")}
        >
          {shortName(username, 20)}
        </button>
      )}
    </div>
  );
}

export default ProfileCircle;
