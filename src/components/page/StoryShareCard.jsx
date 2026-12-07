
import { forwardRef } from "react";

import { PageType } from "../../core/constants";
import PageDataElement from "./PageDataElement";
import StoryPreview from "./StoryPreview";

/*
|--------------------------------------------------------------------------
| STORY SHARE CARD SETTINGS
|--------------------------------------------------------------------------
| All dimensions are in pixels.
| The exported image is ALWAYS dark, regardless of device appearance.
*/

const CARD_SETTINGS = {
  // Image dimensions
  width: 1080,
  height: 1350,

  // Outer card spacing
  outerPadding: 38,
  innerPaddingTop: 20,
  innerPaddingX: 20,
  innerPaddingBottom: 23,

  // Branding
  headerBottomGap: 20,

  // Title
  titleMaxLength: 65,
  titleFontSize: 46,
  titleLineHeight: 1.1,
  titleMaxLines: 2,

  // Description
  descriptionMaxLength: 140,
  descriptionFontSize: 23,
  descriptionLineHeight: 1.45,
  descriptionTopGap: 12,

  // Story preview
  previewMaxLength: 700,
  previewFontSize: 28,
  previewLineHeight: 1.5,
  previewTopGap: 20,
  previewParagraphGap: 12,

  // Preview heading sizes
  previewH1FontSize: 43,
  previewH2FontSize: 37,

  // Footer
  footerTopGap: 14,
  footerPaddingTop: 10,

  // QR code
  qrSize: 148,
  qrLabelFontSize: 10,

  // Dark theme colors
  background: "#202923",
  text: "#F4F0E7",
  muted: "#C0C9C0",
  branding: "#D5E2D5",
  author: "#E5EAE2",
  border: "#849286",
  footerBorder: "#566458",
};

const DEFAULT_PREVIEW_LENGTH = CARD_SETTINGS.previewMaxLength;

/*
|--------------------------------------------------------------------------
| TEXT HELPERS
|--------------------------------------------------------------------------
*/

function capText(value, maxLength) {
  if (typeof value !== "string") return "";

  const text = value.trim();

  if (text.length <= maxLength) return text;

  const sliced = text.slice(0, maxLength);
  const lastSpace = sliced.lastIndexOf(" ");

  return (
    sliced
      .slice(0, lastSpace > 0 ? lastSpace : maxLength)
      .trimEnd() + "…"
  );
}

/*
|--------------------------------------------------------------------------
| STORY SHARE CARD
|--------------------------------------------------------------------------
*/

const StoryShareCard = forwardRef(function StoryShareCard(
  {
    page,
    authorProfile,
    previewLength = DEFAULT_PREVIEW_LENGTH,
    qrCodeDataUrl,
  },
  ref
) {
  if (!page) return null;

  const settings = CARD_SETTINGS;

  const authorName =
    page.author?.username ||
    authorProfile?.username ||
    page.author?.name ||
    "Writer";

  // Title and description limits
  const title = capText(
    page.title || "Untitled",
    settings.titleMaxLength
  );

  const description = capText(
    page.description || "",
    settings.descriptionMaxLength
  );

  // Preview length
  const requestedPreviewLength =
    Number.isFinite(Number(previewLength)) &&
    Number(previewLength) > 0
      ? Math.floor(Number(previewLength))
      : settings.previewMaxLength;

  const safePreviewLength = Math.min(
    requestedPreviewLength,
    settings.previewMaxLength
  );

  /*
  |--------------------------------------------------------------------------
  | STORY PREVIEW STYLING
  |--------------------------------------------------------------------------
  */

  const previewStyle = {
    fontSize: `${settings.previewFontSize}px`,
    lineHeight: settings.previewLineHeight,
    backgroundColor: settings.background,
    color: settings.text,
    colorScheme: "dark",
  };

  const previewCss = `
    .story-share-preview,
    .story-share-preview * {
      color: ${settings.text} !important;
      font-size: ${settings.previewFontSize}px !important;
      line-height: ${settings.previewLineHeight} !important;
    }

    .story-share-preview h1 {
      font-size: ${settings.previewH1FontSize}px !important;
    }

    .story-share-preview h2 {
      font-size: ${settings.previewH2FontSize}px !important;
    }

    .story-share-preview p {
      margin-bottom: ${settings.previewParagraphGap}px !important;
    }

    .story-share-preview a {
      color: ${settings.branding} !important;
      text-decoration: underline !important;
    }

    .story-share-preview blockquote {
      border-left: 4px solid ${settings.border} !important;
      padding-left: 20px !important;
    }

    .story-share-preview ul,
    .story-share-preview ol {
      padding-left: 1.5em !important;
    }
  `;

  /*
  |--------------------------------------------------------------------------
  | SHARED DARK BACKGROUND
  |--------------------------------------------------------------------------
  */

  const darkSurfaceStyle = {
    backgroundColor: settings.background,
    color: settings.text,
    colorScheme: "dark",
  };

  return (
    <article
      ref={ref}
      className="story-share-card"
      style={{
        width: `${settings.width}px`,
        height: `${settings.height}px`,
        boxSizing: "border-box",
        padding: `${settings.outerPadding}px`,
        ...darkSurfaceStyle,
        fontFamily: "Arial, sans-serif",
        overflow: "hidden",
      }}
    >
      {/* Entire inner card */}
      <div
        style={{
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          padding: `${settings.innerPaddingTop}px ${settings.innerPaddingX}px ${settings.innerPaddingBottom}px`,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          ...darkSurfaceStyle,
        }}
      >
        {/* Branding */}
        <header
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexShrink: 0,
            marginBottom: `${settings.headerBottomGap}px`,
            ...darkSurfaceStyle,
          }}
        >
          <span
            style={{
              fontSize: "19px",
              fontWeight: 600,
              letterSpacing: "0.2em",
              color: settings.branding,
            }}
          >
            PLUMBUM
          </span>

          <span
            style={{
              fontSize: "15px",
              letterSpacing: "0.16em",
              color: settings.muted,
            }}
          >
            A STORY
          </span>
        </header>

        {/* Story content */}
        <main
          style={{
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            ...darkSurfaceStyle,
          }}
        >
          {/* Title */}
          <h1
            style={{
              margin: 0,
              fontSize: `${settings.titleFontSize}px`,
              lineHeight: settings.titleLineHeight,
              fontWeight: 600,
              letterSpacing: "-0.025em",
              color: settings.text,
              overflow: "hidden",
              display: "-webkit-box",
              WebkitLineClamp: settings.titleMaxLines,
              WebkitBoxOrient: "vertical",
              ...darkSurfaceStyle,
            }}
          >
            {title}
          </h1>

          {/* Description */}
          {description && (
            <p
              style={{
                margin: `${settings.descriptionTopGap}px 0 0`,
                fontSize: `${settings.descriptionFontSize}px`,
                lineHeight: settings.descriptionLineHeight,
                color: settings.muted,
                ...darkSurfaceStyle,
              }}
            >
              {description}
            </p>
          )}

          {/* Story preview */}
          <div
            style={{
              flex: 1,
              minHeight: 0,
              marginTop: `${settings.previewTopGap}px`,
              overflow: "hidden",
              ...darkSurfaceStyle,
              fontSize: `${settings.previewFontSize}px`,
              lineHeight: settings.previewLineHeight,
            }}
          >
            {page.type === PageType.text ? (
              <StoryPreview
                page={page}
                previewCss={previewCss}
                shortenTo={safePreviewLength}
                className="story-share-preview"
                style={previewStyle}
              />
            ) : (
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  maxHeight: "100%",
                  overflow: "hidden",
                  ...darkSurfaceStyle,
                }}
              >
                <PageDataElement
                  page={page}
                  compact={true}
                  isGrid={false}
                  truncateNumber={40}
                />
              </div>
            )}
          </div>
        </main>

        {/* Author and QR code */}
        <footer
          style={{
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: `1px solid ${settings.footerBorder}`,
            paddingTop: `${settings.footerPaddingTop}px`,
            marginTop: `${settings.footerTopGap}px`,
            ...darkSurfaceStyle,
          }}
        >
          <div>
            <div
              style={{
                fontSize: "13px",
                letterSpacing: "0.14em",
                color: settings.muted,
                marginBottom: "5px",
              }}
            >
              WRITTEN BY
            </div>

            <div
              style={{
                fontSize: "20px",
                fontWeight: 500,
                color: settings.author,
              }}
            >
              {authorName}
            </div>
          </div>

          {/* QR code */}
          {qrCodeDataUrl && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "5px",
                ...darkSurfaceStyle,
              }}
            >
              <img
                src={qrCodeDataUrl}
                alt="Scan to read this story"
                style={{
                  display: "block",
                  width: `${settings.qrSize}px`,
                  height: `${settings.qrSize}px`,
                  objectFit: "contain",
                }}
              />

              <span
                style={{
                  fontSize: `${settings.qrLabelFontSize}px`,
                  letterSpacing: "0.14em",
                  color: settings.muted,
                }}
              >
                READ STORY
              </span>
            </div>
          )}
        </footer>
      </div>
    </article>
  );
});

export default StoryShareCard;
