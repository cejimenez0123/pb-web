
import { useSelector } from "react-redux";
// import BellIcon from "./BellIcon";

export default function AlertIcon() {
  const notifications = useSelector(
    (state) => state.users.notifications || []
  );

  const hasNewNotifications = notifications.some(
    (item) =>
      item?.type === "accessRequest" ||
      item?.isRead === false
  );

  return (
    <span
      className="
        relative
        inline-flex
        h-10
        w-10
        shrink-0
        items-center
        justify-center
     
      text-plumb-surface
      
      "
      role="img"
      aria-label={
        hasNewNotifications
          ? "Notifications, new activity"
          : "Notifications"
      }
    >
        <BellIcon
      size={25}
      strokeWidth={1.2}
      className=" text-plumb-surface "
    />

      {hasNewNotifications && (
        <span
          className="
          translate-x-[2px]
          -translate-y-[2px]
            absolute
            right-[7px]
            top-[6px]
            h-[6px]
            w-[6px]
            rounded-full
            bg-plumb-mint
            ring-2
            ring-plumb-canvas
            dark:ring-plumb-darkCanvas
          "
          aria-hidden="true"
        />
      )}
    </span>
  );
}


function BellIcon({
  size = 24,
  className = "",
  strokeWidth = 1.7,
}) {
  return (
    <svg
    className={className}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      // className={className}
      aria-hidden="true"
    >
      {/* Crown and shoulder */}
      <path d="
        M13 6.5
        C13 5.1 14.2 4 16 4
        C17.8 4 19 5.1 19 6.5
        L19 8
      " />

      {/* Traditional flared bell body */}
      <path d="
        M13 8
        C12.2 9.1 11.5 10.1 11.1 11.8
        C10.4 14.9 10.1 18.2 8.2 21
        C7.6 21.9 7.1 22.8 6.7 24
        C6.5 24.6 7 25 7.7 25
        L24.3 25
        C25 25 25.5 24.6 25.3 24
        C24.9 22.8 24.4 21.9 23.8 21
        C21.9 18.2 21.6 14.9 20.9 11.8
        C20.5 10.1 19.8 9.1 19 8
        Z
      " />

      {/* Bell lip */}
      <path d="M6.7 24 C8.4 25.1 11.6 25.7 16 25.7 C20.4 25.7 23.6 25.1 25.3 24" />

      {/* Clapper */}
      <path d="M16 25.7 L16 27" />
      <path d="M14.6 28.1 C14.6 27.4 15.2 27 16 27 C16.8 27 17.4 27.4 17.4 28.1 C17.4 28.8 16.8 29.2 16 29.2 C15.2 29.2 14.6 28.8 14.6 28.1 Z" />
    </svg>
  );
}
