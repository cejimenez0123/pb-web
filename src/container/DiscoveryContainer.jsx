

import { useSelector, useDispatch } from 'react-redux';
import { useState, useEffect, useLayoutEffect} from 'react';
import { getPublicStories } from '../actions/PageActions.jsx';
import { getPublicCollections } from '../actions/CollectionActions.js';
import { getPublicLibraries } from '../actions/LibraryActions.jsx';
import checkResult from '../core/checkResult.js';
import { BookListItem } from '../components/collection/BookListItem.jsx';
import { initGA } from '../core/ga4.js';
import ScrollDownButton from '../components/ScrollDownButton.jsx';
import Paths from '../core/paths.js';
import useScrollTracking from '../core/useScrollTracking.jsx';
import sortItems from '../core/sortItems.js';
import { IonContent, useIonRouter } from '@ionic/react';
import HorizontalScroll from '../components/HorizontalScroll.jsx';
import { motion } from "framer-motion";
import PageList from '../components/page/PageList.jsx';
import SectionHeader from '../components/pieces/SectionHeader.jsx';
import styles from '../styles/style.js';
import RoomCard from '../components/collection/RoomCard.jsx';
import { Capacitor } from '@capacitor/core';


const SECTION_HEADER_ROW = "flex items-center mb-4 justify-between px-4 max-w-3xl mx-auto";
const H_SCROLL_WRAP = "pl-4 -mx-4 sm:mx-0";
const H_SCROLL_ROW = "flex flex-row gap-4";

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.98 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.3, ease: "easeOut" },
  },
};

function DiscoveryContainer() {

  const currentProfile = useSelector(state => state.users.currentProfile);
  const router = useIonRouter();
  const dispatch = useDispatch();

  const { collections: cols, books, libraries, pagesInView } = useSelector(state => ({
    collections: state.books.collections,
    books: state.books.books,
    libraries: state.books.libraries,
    pagesInView: state.pages.pagesInView,
  }));
const isNative = Capacitor.isNativePlatform()
  const [viewItems, setViewItems] = useState([]);

  useScrollTracking({ name: 'discovery' });

  useLayoutEffect(() => { initGA(); }, []);

 useEffect(() => {
  fetchContentItems();
  fetchLibraries();
}, []); 
  useEffect(() => {
    let finalList = sortItems(
      pagesInView,
      cols.filter(item => item && item.storyIdList && item.storyIdList.length > 0)
    );
    setViewItems(finalList);
  }, [pagesInView, cols]);

  const fetchContentItems = () => {
    dispatch(getPublicStories());
    dispatch(getPublicCollections());
  };

  const fetchLibraries = () => {
    dispatch(getPublicLibraries())
      .then(async result => await checkResult(result, () => {}, () => {}))
      .catch(() => {});
  };

  return (
    <IonContent className='page-content'>
      <div className={[styles.pageShell.base].join(" ")}>

        {/* Communities */}
        <div  className={""}>
          <div className={SECTION_HEADER_ROW}>
            <SectionHeader title="Communities" 
            description={"Creative networks built around shared interests, people, and collective experiences."}/>
          </div>
          <div className={H_SCROLL_WRAP}>
            <HorizontalScroll>
              <motion.div
                className={H_SCROLL_ROW}
                variants={containerVariants}
                initial="hidden"
                animate="show"
              >
                {libraries?.map((library) => (
                  <motion.div key={library.id} variants={itemVariants}>
                    <RoomCard room={library} onSelect={()=>{router.push(Paths.collection.createRoute(library.id))}} />
                  
                  </motion.div>
                ))}
              </motion.div>
            </HorizontalScroll>
          </div>
        </div>

        {/* Collections */}
  <div  className={[""].join(" ")}>
          <div className={SECTION_HEADER_ROW}>
            <SectionHeader title="Rooms"
            description={"Spaces to gather, exchange ideas, collaborate, and create around a shared purpose."} />
          </div>
          <div className={H_SCROLL_WRAP}>
            <HorizontalScroll>
              <motion.div
                className={H_SCROLL_ROW}
                variants={containerVariants}
                initial="hidden"
                animate="show"
              >
                {books?.map((book) => (
                  <motion.div key={book.id} variants={itemVariants}>
                       <RoomCard room={book} onSelect={()=>{router.push(Paths.collection.createRoute(book.id))}} />
                  
              
                  </motion.div>
                ))}
              </motion.div>
            </HorizontalScroll>
          </div>
        </div>

        {/* Pages */}
       <div  className={[styles.pageShell.body].join(" ")}>
          <div className={SECTION_HEADER_ROW}>
            <SectionHeader title="Pages" />
          </div>

             <PageList items={viewItems} shortenTo={200}/>

       

          {!currentProfile && !isNative && (
            <div className="px-4 max-w-[50em] mx-auto">
              <ScrollDownButton
                text="Join the community"
                onClick={() => router.push(Paths.onboard)}
              />
            </div>
          )}
        </div>

      </div>
    </IonContent>
  );
}

export default DiscoveryContainer;