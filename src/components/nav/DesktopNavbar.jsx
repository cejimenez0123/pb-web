import { useSelector } from "react-redux";
import useNavbarNavigation from "../../core/useNavbarNavigation";
import styles from "../../styles/style";
import SignOutButton from "../buttons/SignOutButton";
import SearchButton from "./SearchButton";
import SignInButton from "./SignInButton";
import AlertIcon from "../../images/alert";


function DesktopNavbar({
  currentProfile,

}) {
  const hasNotifications = useSelector((state) =>
  state.users.notifications.some(
    (item) =>
      item?.type === "accessRequest" ||
      (item && item.isRead === false)
  )
);
const {
  handleHome,
  handleDiscover,
  handleWrite,
  handleEvents,
  handleProfile,
  handleAbout,
  handleSearch,

  handleNotifications
} = useNavbarNavigation(currentProfile);

  const isLoggedIn = !!currentProfile;

  return (
    <header

  
    >
      <div
     className={styles.navbar.desktop}
      >

        {/* Wordmark */}
        <button
   
          type="button"
          onClick={handleHome}
          className={styles.navbar.wordmark}
     
          aria-label="Go to Plumbum home"
        >
          Plumbum
        </button>


        {/* Main navigation */}
        <nav
        className={styles.navbar.desktopNav}
     
          aria-label="Main navigation"
        >
      

          <DesktopNavItem onClick={handleDiscover}>
            Discover
          </DesktopNavItem>

          {isLoggedIn && (
            <DesktopNavItem
              onClick={handleWrite}
              
            >
              Write
            </DesktopNavItem>
          )}
    {isLoggedIn && (
            <DesktopNavItem
              onClick={handleHome}
              
            >
              Home
            </DesktopNavItem>
          )}
          <DesktopNavItem onClick={handleEvents}>
            Events
          </DesktopNavItem>
 
          {isLoggedIn && (
            <DesktopNavItem onClick={handleProfile}>
              You
            </DesktopNavItem>
          )}
  {isLoggedIn && (
  <DesktopNavItem onClick={handleNotifications}>
    <AlertIcon />
  </DesktopNavItem>
)}
          {!currentProfile && <DesktopNavItem onClick={handleAbout}>
            About
          </DesktopNavItem>}
              {/* {showSearch && ( */}
            <SearchButton
              onClick={handleSearch}
            />
          {/* )} */}
        </nav>


        {/* Utility actions */}
        <div
          className="
            ml-auto
            flex
            items-center
            gap-5
            flex-col
          "
        >
      
<div className='mr-4'>
          {isLoggedIn ? (
            <SignOutButton />
          ) : (
            <SignInButton />
          )}
        </div>
</div>
      </div>
    </header>
  );
}




function DesktopNavItem({
  children,
  onClick,
  active = false,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`
        text-[1.2em]
        leading-none
        bg-transparent
        tracking-[-0.02em]
        transition-colors duration-150
        ${
          active
            ? "text-white font-semibold"
            : "text-white/70 hover:text-white"
        }
      `}
    >
      {children}
    </button>
  );
}


export default DesktopNavbar