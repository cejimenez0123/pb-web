import useNavbarNavigation from "../../core/useNavbarNavigation";
import styles from "../../styles/style";
import SearchButton from "./SearchButton";
import SignInButton from "./SignInButton";
import MobileNavItem from "./MobileNavItem";
import SignOutButton from "../buttons/SignOutButton";
import AlertIcon from "../../images/alert";


export default function MobileNavbar({
  
  currentProfile,
showBack
}) {
const {
  handleHome,
  handleDiscover,
  handleWrite,
  handleEvents,
  handleProfile,
  handleAbout,
  handleSearch,
handleNotifications,
handleBack
} = useNavbarNavigation(currentProfile);
  const isLoggedIn = !!currentProfile?.id

  return (
    <div className=" w-[100%]">

      {/* Mobile top bar */}
      <header 
      className={styles.navbar.header}
   

      >
   
          
          <button
            type="button"
            onClick={()=> 
              isLoggedIn?!showBack?handleNotifications():handleBack():handleHome()
             }
           
                 className="text-plumb-surface font-open-sans text-base bg-transparent"
            aria-label="Go to Plumbum home"
          >

            {isLoggedIn?!showBack?<AlertIcon />:<h6>Back</h6>:<h6 className="my-auto  font-serif ">{"Plumbum"}</h6>}
      
          </button>

          
          
    
            <SearchButton onClick={handleSearch} />


          {isLoggedIn ? (
            <SignOutButton mobile />
          ) : (
            <SignInButton onClick={()=>{
              
            }} mobile />
          )}
        {/* </div> */}
      </header>

      {/* Mobile bottom navigation */}
      <nav
        className="
          fixed
          inset-x-0
          bottom-0
          z-[9999]
          w-[100%]
          box-border
          border-t
          border-border-default
          bg-plumb-surface
          dark:bg-plumb-dark-surface
          shadow-[0_-4px_16px_rgba(0,0,0,0.05)]
          dark:shadow-[0_-4px_16px_rgba(0,0,0,0.18)]
          pointer-events-auto
          pb-[env(safe-area-inset-bottom,0px)]
        "
        aria-label="Mobile navigation"
      >
        <div
          className="
            flex
            min-h-[76px]
            w-[100%]
            items-center
            justify-around
            gap-1
            px-2
            pt-1
            pb-2
            pointer-events-auto
          "
        >
          <MobileNavItem label="Home" onClick={handleHome} />

          <MobileNavItem
            label="Discover"
            onClick={handleDiscover}
          />

          {isLoggedIn && (
            <MobileNavItem
              label="Write"
              onClick={handleWrite}
              active={true}
            />
          )}

          <MobileNavItem
            label="Events"
            onClick={handleEvents}
          />
   
          {isLoggedIn ? (
            <MobileNavItem
              label="You"
              onClick={handleProfile}
            />
          ) : (
            <MobileNavItem
              label="About"
              onClick={handleAbout}
            />
          )}
        </div>
      </nav>
    </div>
  );
}
