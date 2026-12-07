import DashboardItem from "../page/DashboardItem";
import StoryPreview from "../page/StoryPreview";
import RoomPreview from "../room/RoomPreview";
import BookDashboardItem from "./BookDashboardItem";

function getFeedContent(item) {
  return item?.content ?? item;
}

function getFeedContentType(content) {
  if (!content || typeof content !== "object") return null;

  // Prisma Story
  if (
    "status" in content &&
    "data" in content &&
    "authorId" in content
  ) {
    return "story";
  }

  // Prisma Collection
  if (
    "purpose" in content &&
    ("storyIdList" in content || "childCollections" in content)
  ) {
    return "collection";
  }

  return null;
}

function FeedItem({
  item,
  index,
  forFeedback,
  shortenTo,
  isGrid,
  router,
}) {
  const content = getFeedContent(item);
  const contentType = getFeedContentType(content);
console.log(item)
  if (!content?.id) return null;

  if (contentType === "story") {
    return (
      <DashboardItem 
        item={item.content}
        page={item.content}
shortenTo={400}
  showPermissionRequest={true}
      
      
      />
  
    );
  }

  if (contentType === "collection") {
    return (
      <BookDashboardItem book={content} />
    );
  }

  return null;
}
export default FeedItem