
import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";
import { PushNotifications } from "@capacitor/push-notifications";
import { useIonRouter } from "@ionic/react";
import { useCallback, useEffect, useRef } from "react";

const PENDING_ROUTE_KEY = "pendingPushNotificationRoute";

function PushNotificationHandler({ isAppReady = false }) {
  const isNative = Capacitor.isNativePlatform();
  const router = useIonRouter();

  const routerRef = useRef(router);
  const pendingRouteRef = useRef(null);
  const appReadyRef = useRef(isAppReady);
  const flushingRef = useRef(false);

  routerRef.current = router;

  const flushRoute = useCallback(async () => {
    if (!isNative) return;
    if (!appReadyRef.current) return;
    if (flushingRef.current) return;
    if (!pendingRouteRef.current) return;

    flushingRef.current = true;

    try {
      const { value: token } = await Preferences.get({
        key: "token",
      });

      const hasValidToken =
        token &&
        token !== "undefined" &&
        token !== "null";

      if (!hasValidToken || !appReadyRef.current) return;

      const route = pendingRouteRef.current;

      if (
        !route ||
        !route.startsWith("/") ||
        route.startsWith("//")
      ) {
        console.warn("[PUSH] Invalid pending route:", route);
        pendingRouteRef.current = null;
        return;
      }

      console.log("[PUSH] Navigating to:", route);

      routerRef.current.push(route);

      pendingRouteRef.current = null;

      await Preferences.remove({
        key: PENDING_ROUTE_KEY,
      });
    } catch (error) {
      console.error("[PUSH] Navigation failed:", error);
    } finally {
      flushingRef.current = false;
    }
  }, [isNative]);

  // Restore a notification route after a cold start.
  useEffect(() => {
    if (!isNative) return undefined;

    let active = true;

    const restorePendingRoute = async () => {
      try {
        const { value } = await Preferences.get({
          key: PENDING_ROUTE_KEY,
        });

        if (!active || !value || pendingRouteRef.current) return;

        pendingRouteRef.current = value;

        console.log("[PUSH] Restored pending route:", value);

        flushRoute();
      } catch (error) {
        console.error("[PUSH] Could not restore route:", error);
      }
    };

    restorePendingRoute();

    return () => {
      active = false;
    };
  }, [isNative, flushRoute]);

  // Wait for authentication and profile initialization.
  useEffect(() => {
    appReadyRef.current = Boolean(isAppReady);

    if (isAppReady) {
      flushRoute();
    }
  }, [isAppReady, flushRoute]);

  // Receive notifications and handle notification taps.
  useEffect(() => {
    if (!isNative) return undefined;

    let active = true;
    let receivedListener;
    let actionListener;

    const setupListeners = async () => {
      receivedListener = await PushNotifications.addListener(
        "pushNotificationReceived",
        (notification) => {
          if (!active) return;

          console.log("[PUSH] Notification received:", {
            title: notification.title,
            body: notification.body,
            data: notification.data,
          });

          // iOS foreground banner presentation is controlled
          // by PushNotifications.presentationOptions in capacitor.config.
        }
      );

      actionListener = await PushNotifications.addListener(
        "pushNotificationActionPerformed",
        async (action) => {
          if (!active) return;

          const route = action?.notification?.data?.route;

          if (
            !route ||
            !route.startsWith("/") ||
            route.startsWith("//")
          ) {
            console.warn("[PUSH] Invalid notification route:", route);
            return;
          }

          console.log("[PUSH] Notification tapped:", route);

          pendingRouteRef.current = route;

          await Preferences.set({
            key: PENDING_ROUTE_KEY,
            value: route,
          });

          if (active) {
            flushRoute();
          }
        }
      );

      if (!active) {
        await receivedListener?.remove();
        await actionListener?.remove();
        return;
      }

      console.log("[PUSH] Receive listener installed");
      console.log("[PUSH] Tap listener installed");
    };

    setupListeners().catch((error) => {
      console.error("[PUSH] Listener setup failed:", error);
    });

    return () => {
      active = false;
      receivedListener?.remove();
      actionListener?.remove();
    };
  }, [isNative, flushRoute]);

  return null;
}

export default PushNotificationHandler;
