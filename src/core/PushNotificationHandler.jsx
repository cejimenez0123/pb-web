import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";
import { useIonRouter } from "@ionic/react";
import { useCallback, useEffect, useRef } from "react";

function PushNotificationHandler() {


  const isNative = Capacitor.isNativePlatform();
  const router = useIonRouter()

  const pendingRouteRef = useRef(null);
  const appReadyRef = useRef(false);
  const flushingRef = useRef(false);

  const flushRoute = useCallback(async () => {
    if (!isNative) return;
    if (flushingRef.current) return;
    if (!appReadyRef.current) return;
    if (!pendingRouteRef.current) return;

    flushingRef.current = true;

    try {
      const route = pendingRouteRef.current;

      const { value: token } = await Preferences.get({
        key: "token",
      });

      const hasValidToken =
        token &&
        token !== "undefined" &&
        token !== "null";

      if (!hasValidToken || !route) {
        return;
      }

      pendingRouteRef.current = null;

      router.push(route);
    } catch (error) {
      console.error(
        "Failed to navigate from a push notification:",
        error
      );
    } finally {
      flushingRef.current = false;
    }
  }, [isNative, router]);

  useEffect(() => {
    if (!isNative) return undefined;

    let active = true;
    let listenerHandle = null;

    const onAction = (action) => {
      const route =
        action?.notification?.data?.route?.trim() || null;

      if (!route) return;

      pendingRouteRef.current = route;
      flushRoute();
    };

    // ...rest stays the same
  }, [flushRoute, isNative]);

  return null;
}
export default PushNotificationHandler