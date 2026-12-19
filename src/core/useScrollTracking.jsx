
import { useEffect, useRef } from "react";
import { sendGAEvent } from "./ga4";
import { useIonRouter } from "@ionic/react";

const DEFAULT_THRESHOLDS = [25, 50, 75, 100];

export default function useScrollTracking({
  contentType = "page",
  contentId = null,
  authorId = null,
  enableCompletion = false,
  completionEvent = null,
  thresholds = DEFAULT_THRESHOLDS,
} = {}) {
  const { routeInfo } = useIonRouter();
  const firedThresholds = useRef(new Set());
  const completionFired = useRef(false);

  useEffect(() => {
    firedThresholds.current.clear();
    completionFired.current = false;

    const handleScroll = () => {
      const docHeight = document.documentElement.scrollHeight;
      if (!docHeight) return;

      const percent = Math.round(
        ((window.scrollY + window.innerHeight) / docHeight) * 100
      );

      thresholds.forEach((threshold) => {
        if (percent >= threshold && !firedThresholds.current.has(threshold)) {
          firedThresholds.current.add(threshold);

          sendGAEvent("scroll_depth", {
            percent_scrolled: threshold,
            content_type: contentType,
            content_id: contentId,
            path: routeInfo.pathname,
          });
        }
      });

      if (
        enableCompletion &&
        completionEvent &&
        percent >= 100 &&
        !completionFired.current
      ) {
        completionFired.current = true;

        sendGAEvent(completionEvent, {
          content_type: contentType,
          content_id: contentId,
          author_id: authorId,
          path: routeInfo.pathname,
        });
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => window.removeEventListener("scroll", handleScroll);
  }, [
    contentType,
    contentId,
    authorId,
    enableCompletion,
    completionEvent,
    thresholds,
    routeInfo.pathname,
  ]);
}
