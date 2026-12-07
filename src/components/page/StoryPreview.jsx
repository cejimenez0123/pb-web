
// import { useMemo } from "react";
import { useMemo } from "react";
import truncate from "html-truncate";
import styles from "../../styles/style";

const DEFAULT_PREVIEW_LENGTH = 300;

function StoryPreview({
  html,
  page,
  shortenTo = DEFAULT_PREVIEW_LENGTH,
  previewCss,
  className = "",
  style,
}) {
  const previewHtml = useMemo(() => {
    const source = html ?? page?.data ?? "";

    if (typeof source !== "string") return "";

    const limit = Number(shortenTo);

    if (!Number.isFinite(limit) || limit <= 0) {
      return source;
    }

    return truncate(source, Math.floor(limit), {
      ellipsis: "…",
    });
  }, [html, page?.data, shortenTo]);

  if (!previewHtml.trim()) return null;

  return (
    <>
    <style>{previewCss}</style>
    <article
      className={styles.page.contentContainer}
      style={style}
    >
      
      <div
        className={`${styles.page.content} ${className}`}
        dangerouslySetInnerHTML={{ __html: previewHtml }}
      />
    </article>
    </>
  );
}

export default StoryPreview;

// import truncate from "html-truncate";
// import styles from "../../styles/style";

// const DEFAULT_PREVIEW_LENGTH = 300;

// function StoryPreview({
//   html,
//   page,
//   shortenTo = DEFAULT_PREVIEW_LENGTH,
//   className = "",
// }) {
//   const previewHtml = useMemo(() => {
//     const source = html ?? page?.data ?? "";

//     if (typeof source !== "string") return "";

//     const limit = Number(shortenTo);

//     if (!Number.isFinite(limit) || limit <= 0) {
//       return source;
//     }

//     return truncate(source, Math.floor(limit), {
//       ellipsis: "…",
//     });
//   }, [html, page?.data, shortenTo]);

//   if (!previewHtml.trim()) return null;

//   return (
//     <article className={styles.page.content}>
//       <div
//         className={`${styles.page.content} ${className}`}
//         dangerouslySetInnerHTML={{ __html: previewHtml }}
//       />
//     </article>
//   );
// }

// export default StoryPreview;