
import { forwardRef } from "react";

import { PageType } from "../../core/constants";
import PageDataElement from "./PageDataElement";
import StoryPreview from "./StoryPreview";

/*
|--------------------------------------------------------------------------
| STORY SHARE CARD SETTINGS
|--------------------------------------------------------------------------
| Change these values to adjust the exported image.
| Dimensions are in pixels.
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
  titleLineHeight: 1.10,
  titleMaxLines: 2,

  // Description
  descriptionMaxLength: 140,
  descriptionFontSize: 23,
  descriptionLineHeight: 1.45,
  descriptionTopGap: 12,

  // Story preview
  previewMaxLength: 700,
  previewFontSize: 28, //34
  previewLineHeight: 1.5,
  previewTopGap: 20,
  previewParagraphGap: 12,

  // Preview heading sizes
  previewH1FontSize: 43, //46
  previewH2FontSize: 37, //40

  // Footer
  footerTopGap: 14,
  footerPaddingTop: 10,

  // QR code
  qrSize: 148,
  qrLabelFontSize: 10,

  // Colors
  background: "#F4F0E7",
  text: "#303A34",
  muted: "#85877D",
  branding: "#53645A",
  author: "#46554B",
  border: "#B7B1A3",
  footerBorder: "#D8D2C5",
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
    sliced.slice(
      0,
      lastSpace > 0 ? lastSpace : maxLength
    ).trimEnd() + "…"
  );
}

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

  // Limit title and description independently.
  const title = capText(
    page.title || "Untitled",
    settings.titleMaxLength
  );

  const description = capText(
    page.description || "",
    settings.descriptionMaxLength
  );

  // Respect the supplied preview length, but enforce the card maximum.
  const requestedPreviewLength =
    Number.isFinite(Number(previewLength)) &&
    Number(previewLength) > 0
      ? Math.floor(Number(previewLength))
      : settings.previewMaxLength;

  const safePreviewLength = Math.min(
    requestedPreviewLength,
    settings.previewMaxLength
  );

const previewStyle = {
  fontSize: `${settings.previewFontSize}px`,
  lineHeight: settings.previewLineHeight,
};

const previewCss = `
  .story-share-preview,
  .story-share-preview * {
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
`;

  return (
    <article
      ref={ref}
      style={{
        width: `${settings.width}px`,
        height: `${settings.height}px`,
        boxSizing: "border-box",
        padding: `${settings.outerPadding}px`,
        backgroundColor: settings.background,
        color: settings.text,
        fontFamily: "inherit",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          width: "100%",
          height: "100%",
        //   boxSizing: "border-box",
        //   border: `2px dotted ${settings.border}`,
          padding: `${settings.innerPaddingTop}px ${settings.innerPaddingX}px ${settings.innerPaddingBottom}px`,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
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
          }}
        >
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
            }}
          >
            {title}
          </h1>

          {description && (
            <p
              style={{
                margin: `${settings.descriptionTopGap}px 0 0`,
                fontSize: `${settings.descriptionFontSize}px`,
                lineHeight: settings.descriptionLineHeight,
                color: settings.muted,
              }}
            >
              {description}
            </p>
          )}

          <div
            style={{
              flex: 1,
              minHeight: 0,
              marginTop: `${settings.previewTopGap}px`,
              overflow: "hidden",
              fontSize: `${settings.previewFontSize}px`,
              lineHeight: settings.previewLineHeight,
              color: settings.text,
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

          {qrCodeDataUrl && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "5px",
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

// import { forwardRef } from "react";

// import { PageType } from "../../core/constants";
// import PageDataElement from "./PageDataElement";
// import StoryPreview from "./StoryPreview";

// const DEFAULT_PREVIEW_LENGTH = 400;

// const StoryShareCard = forwardRef(function StoryShareCard(
//   {
//     page,
//     authorProfile,
//     previewLength = DEFAULT_PREVIEW_LENGTH,
//     qrCodeDataUrl,
//   },
//   ref
// ) {
//   if (!page) return null;

//   const authorName =
//     page.author?.username ||
//     authorProfile?.username ||
//     page.author?.name ||
//     "Writer";

//   const title = (page.title || "Untitled");

//   const safePreviewLength =
//     Number.isFinite(Number(previewLength)) &&
//     Number(previewLength) > 0
//       ? Math.floor(Number(previewLength))
//       : DEFAULT_PREVIEW_LENGTH;

//   return (
//     <article
//       ref={ref}
//       style={{
//         width: "1080px",
//         height: "1350px",
//         boxSizing: "border-box",
//         padding: "38px",
//         backgroundColor: "#F4F0E7",
//         color: "#303A34",
//         fontFamily: "inherit",
//         overflow: "hidden",
//       }}
//     >
//       <div
//         style={{
//           width: "100%",
//           height: "100%",
//           boxSizing: "border-box",
//           border: "2px dotted #B7B1A3",
//          padding: "28px 36px 24px",
//           display: "flex",
//           flexDirection: "column",
//           overflow: "hidden",
//         }}
//       >
//         {/* Branding */}
//         <header
//           style={{
//             display: "flex",
//             alignItems: "center",
//             justifyContent: "space-between",
//             flexShrink: 0,
//             marginBottom: "20px",
//           }}
//         >
//           <span
//             style={{
//               fontSize: "19px",
//               fontWeight: 600,
//               letterSpacing: "0.2em",
//               color: "#53645A",
//             }}
//           >
//             PLUMBUM
//           </span>

//           <span
//             style={{
//               fontSize: "15px",
//               letterSpacing: "0.16em",
//               color: "#85877D",
//             }}
//           >
//             A STORY
//           </span>
//         </header>

//         {/* Story content */}
//         <main
//           style={{
//             flex: 1,
//             minHeight: 0,
//             display: "flex",
//             flexDirection: "column",
//             overflow: "hidden",
//           }}
//         >
//           <h1
//             style={{
//               margin: 0,
//               fontSize: "52px",
//               lineHeight: 1.12,
//               fontWeight: 600,
//               letterSpacing: "-0.025em",
//               color: "#303A34",
//               overflow: "hidden",
//               display: "-webkit-box",
//               WebkitLineClamp: 2,
//               WebkitBoxOrient: "vertical",
//             }}
//           >
//             {title}
//           </h1>

//           {page.description && (
//             <p
//               style={{
//                 margin: "12px 0 0",
//                 fontSize: "23px",
//                 lineHeight: 1.45,
//                 color: "#70766D",
//               }}
//             >
//               {page.description}
//             </p>
//           )}

//           <div
//             style={{
//               flex: 1,
//               minHeight: 0,
//               marginTop: "20px",
//               overflow: "hidden",
//               fontSize: "25px",
//               lineHeight: 1.55,
//               color: "#303A34",
//             }}
//           >
//             {page.type === PageType.text ? (
//               <StoryPreview
//                 page={page}
//                 shortenTo={safePreviewLength}
//                 className="
//                   !text-[38px] !leading-[1.56]
//                   [&_*]:!text-[38px]
//                   [&_*]:!leading-[1.55]
//                   [&_h1]:!text-[52px]
//                   [&_h1]:!leading-[1.3]
//                   [&_h2]:!text-[44px]
//                   [&_h2]:!leading-[1.26]
//               [&_p]:!mb-3
//                   [&_blockquote]:!text-[38px]
//                   [&_blockquote]:!leading-[1.5]
//                   [&_ul]:pl-12
//                   [&_ol]:pl-12
//                 "
//               />
//             ) : (
//               <div
//                 style={{
//                   width: "100%",
//                   height: "100%",
//                   maxHeight: "100%",
//                   overflow: "hidden",
//                 }}
//               >
//                 <PageDataElement
//                   page={page}
//                   compact={true}
//                   isGrid={false}
//                   truncateNumber={40}
//                 />
//               </div>
//             )}
//           </div>
//         </main>

//         {/* Author and QR code */}
//         <footer
//           style={{
//             flexShrink: 0,
//             display: "flex",
//             alignItems: "center",
//             justifyContent: "space-between",
//             borderTop: "1px solid #D8D2C5",
//             paddingTop: "10px",
// marginTop: "14px",
//           }}
//         >
//           <div>
//             <div
//               style={{
//                 fontSize: "13px",
//                 letterSpacing: "0.14em",
//                 color: "#85877D",
//                 marginBottom: "5px",
//               }}
//             >
//               WRITTEN BY
//             </div>

//             <div
//               style={{
//                 fontSize: "20px",
//                 fontWeight: 500,
//                 color: "#46554B",
//               }}
//             >
//               {authorName}
//             </div>
//           </div>

//           {qrCodeDataUrl && (
//             <div
//               style={{
//                 display: "flex",
//                 flexDirection: "column",
//                 alignItems: "center",
//                 gap: "5px",
//               }}
//             >
//               <img
//                 src={qrCodeDataUrl}
//                 alt="Scan to read this story"
//                 style={{
//                   display: "block",
//                   width: "128px",
//                   height: "128px",
//                   objectFit: "contain",
//                 }}
//               />

//               <span
//                 style={{
//                   fontSize: "10px",
//                   letterSpacing: "0.14em",
//                   color: "#85877D",
//                 }}
//               >
//                 READ STORY
//               </span>
//             </div>
//           )}
//         </footer>
//       </div>
//     </article>
//   );
// });

// export default StoryShareCard;
