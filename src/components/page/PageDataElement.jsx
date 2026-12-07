
import { PageType } from "../../core/constants";
import styles from "../../styles/style";
import LinkPreview from "../LinkPreview";
import PictureElement from "./PictureElement";
import truncate from "html-truncate";

export default function PageDataElement({
  page,
  isGrid,
  compact,
  truncateNumber = 700,
  className = "",
  style = {},
  previewCss,
}) {
  if (!page) return null;

  switch (page.type) {
    case PageType.text: {
      const source = page.data || "";
      const limit = Number(truncateNumber);

      const truncated =
        !Number.isFinite(limit) || limit <= 0
          ? source
          : truncate(source, Math.floor(limit), {
              ellipsis: "…",
            });

      if (!truncated.trim()) return null;

      return (
        <article
          className="w-[100%] h-[100%] overflow-hidden"
          style={{
            backgroundColor: "inherit",
            color: "inherit",
            colorScheme: "inherit",
          }}
        >
          {previewCss && <style>{previewCss}</style>}

          <div
            className={`
              ${styles.page.content}
              w-[100%] h-[100%] px-4 py-2
              overflow-hidden
              ${className}
            `}
            style={{
              backgroundColor: "inherit",
              color: "inherit",
              ...style,
            }}
            dangerouslySetInnerHTML={{
              __html: truncated,
            }}
          />
        </article>
      );
    }

    case PageType.picture:
      return (
        <div className="w-[100%] h-[100%]">
          <PictureElement page={page} />
        </div>
      );

    case PageType.link:
      if (!page.data) return null;

      return (
        <div className="w-[100%] h-[100%] text-plumb-ink dark:text-plumb-surface overflow-hidden">
          <LinkPreview
            isGrid={isGrid}
            url={page.data}
            compact={compact}
          />
        </div>
      );

    default:
      return null;
  }
}
