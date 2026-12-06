
// function RoomCard({ room, onSelect }) {
//   return (
//     <div
//       type="button"
//       onClick={() => onSelect?.(room)}
//       className="
//         group
//         flex
//         w-[100%]
//         max-w-2xl 
// dark:bg-transparent
//         hover:border
//         min-w-0
//         items-center
//         gap-4
//         min-w-[22em]
//         h-[10rem]
        
//         rounded-2xl
//         border
//         border-soft/15
//               bg-plumb-canvas
//         p-5
//         text-left
//         transition-colors
//         hover:bg-soft/5
//         dark:border-cream/10
//         dark:hover:text-plumb-mintLight
//             dark:hover:border-plumb-mintLight
//         dark:hover:bg-cream/5
//       "
//     >
//       <div
//         className="
//           flex
//           h-16
//           w-12
//           shrink-0
//           items-center
//           justify-center
//           rounded-xl
//           bg-soft/10
//           text-soft
//           dark:bg-cream/10
//           dark:text-cream
//         "
//       >
//         <svg
//           viewBox="0 0 24 24"
//           fill="none"
//           stroke="currentColor"
//           strokeWidth="1.5"
//           className="h-6 w-6"
//           aria-hidden="true"
//         >
//           <path
//             d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2h6.5A2.5 2.5 0 0 1 21 9.5v8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5v-10Z"
//             strokeLinecap="round"
//             strokeLinejoin="round"
//           />
//         </svg>
//       </div>

//       <div className="min-w-0 flex-1">
//         <div className="flex-row flex flex-col">
//              <p className="truncate text-sm font-bold text-soft dark:text-cream">{room?.profile?.username||" "}</p>
//         <h3 className="truncate font-serif    dark:hover:text-plumb-mintLight
//             dark:hover:border-plumb-mintLight text-lg font-bold text-soft dark:text-cream">
//           {room.title || "Untitled room"}
//         </h3>
     
// </div>
//            <p className="
//           mt-1
//           text-sm
//           text-soft/55
//           dark:text-cream/50
//           line-clamp-2
//         ">
//           {room.purpose || "Writing space"}
//         </p>
//       </div>

//       <span
//         aria-hidden="true"
//         className="
//           shrink-0
//           text-xl
//           text-soft/40
//              dark:hover:text-plumb-mintLight
//             dark:hover:border-plumb-mintLight
//           transition-transform
//           group-hover:translate-x-1
//           dark:text-cream/40
//         "
//       >
//         →
//       </span>
//     </div>
//   );
// }

// export default RoomCard

function RoomCard({ room, onSelect }) {
  return (
    <div
      type="button"
      onClick={() => onSelect?.(room)}
      className="
        group
        flex
        w-[100%]
        max-w-2xl 
dark:bg-transparent
        hover:border
        min-w-0
        items-center
        gap-4
        min-w-[22em]
        h-[10rem]
        
        rounded-2xl
        border
        border-soft/15
              bg-plumb-canvas
        p-5
        text-left
        transition-colors
        hover:bg-soft/5
        dark:border-cream/10
        dark:hover:text-plumb-mintLight
            dark:hover:border-plumb-mintLight
        dark:hover:bg-cream/5
      "
    >
      <div
        className="
          flex
          h-16
          w-12
          shrink-0
          items-center
          justify-center
          rounded-xl
          bg-soft/10
          text-soft
          dark:bg-cream/10
          dark:text-cream
        "
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="h-6 w-6"
          aria-hidden="true"
        >
          <path
            d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2h6.5A2.5 2.5 0 0 1 21 9.5v8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5v-10Z"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex-row flex flex-col">
             <p className="truncate text-sm font-bold text-soft dark:text-cream">{room?.profile?.username||" "}</p>
        <h3 className="truncate font-serif    dark:hover:text-plumb-mintLight
            dark:hover:border-plumb-mintLight text-lg font-bold text-soft dark:text-cream">
          {room.title || "Untitled room"}
        </h3>
     
</div>
           <p className="
          mt-1
          text-sm
          text-soft/55
          dark:text-cream/50
          line-clamp-2
        ">
          {room.purpose || "Writing space"}
        </p>
      </div>

      <span
        aria-hidden="true"
        className="
          shrink-0
          text-xl
          text-soft/40
             dark:hover:text-plumb-mintLight
            dark:hover:border-plumb-mintLight
          transition-transform
          group-hover:translate-x-1
          dark:text-cream/40
        "
      >
        →
      </span>
    </div>
  );
}

export default RoomCard