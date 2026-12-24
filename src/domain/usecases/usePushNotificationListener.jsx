
import { useCallback, useEffect } from "react";
import { useDispatch } from "react-redux";
import { useIonAlert } from "@ionic/react";

import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";
import { PushNotifications } from "@capacitor/push-notifications";
import { FCM } from "@capacitor-community/fcm";

import { addNotification } from "../../actions/ProfileActions";

const DEVICE_TOKEN_KEY = "deviceToken";
const RATIONALE_SHOWN_KEY = "pushPermissionRationaleShown";

export default function usePushNotificationListener() {
  const dispatch = useDispatch();
  const [presentAlert] = useIonAlert();

  const isNative = Capacitor.isNativePlatform();
  const platform = Capacitor.getPlatform();

  // --------------------------------------------------
  // Notification permission instructions
  // --------------------------------------------------

  const showSettingsInstructions = useCallback(async () => {
    const steps =
      platform === "ios"
        ? [
            "Open your device's Settings.",
            "Find Plumbum under Apps (or search for Plumbum).",
            "Tap Notifications.",
            "Turn on Allow Notifications.",
          ]
        : [
            "Open your device's Settings.",
            "Go to Apps and select Plumbum.",
            "Tap Notifications.",
            "Turn on Allow notifications.",
          ];

    await presentAlert({
      header: "Enable Plumbum Notifications",
      message:
        "Your device is currently preventing Plumbum from requesting notification permission. You can enable notifications anytime by following these steps:\n\n" +
        steps.map((step, index) => `${index + 1}. ${step}`).join("\n"),
      buttons: ["Got it"],
    });
  }, [platform, presentAlert]);

  // --------------------------------------------------
  // Request permission and register native push
  // --------------------------------------------------

  const requestPushPermission = useCallback(
    async ({ showInstructions = false } = {}) => {
      if (!isNative) return false;

      try {
        let permission = await PushNotifications.checkPermissions();

        if (
          permission.receive === "prompt" ||
          permission.receive === "prompt-with-rationale"
        ) {
          permission = await PushNotifications.requestPermissions();
        }

        if (permission.receive !== "granted") {
          console.warn(
            "[PUSH] Notification permission not granted:",
            permission.receive
          );

          if (showInstructions) {
            await showSettingsInstructions();
          }

          return false;
        }

        console.log("[PUSH] Notification permission granted");

        await PushNotifications.register();

        console.log("[PUSH] Native registration requested");

        return true;
      } catch (error) {
        console.error("[PUSH] Permission/registration error:", error);
        return false;
      }
    },
    [isNative, showSettingsInstructions]
  );

  // --------------------------------------------------
  // Onboarding permission explanation
  // --------------------------------------------------

  const showPermissionExplanation = useCallback(async () => {
    if (!isNative) return false;

    try {
      const { value: alreadyShown } = await Preferences.get({
        key: RATIONALE_SHOWN_KEY,
      });

      if (alreadyShown === "true") return false;

      const permission = await PushNotifications.checkPermissions();

      if (permission.receive === "granted") {
        return true;
      }

      await presentAlert({
        header: "Stay in the loop with Plumbum",
        message:
          "Notifications are used to keep you updated on your application status. If your application is approved, we'll also let you know when it's time to complete your profile.\n\nWould you like to enable notifications?",
        backdropDismiss: false,
        buttons: [
          {
            text: "Disagree",
            role: "cancel",
            handler: async () => {
              await Preferences.set({
                key: RATIONALE_SHOWN_KEY,
                value: "true",
              });
            },
          },
          {
            text: "Agree",
            handler: async () => {
              await Preferences.set({
                key: RATIONALE_SHOWN_KEY,
                value: "true",
              });

              await requestPushPermission({
                showInstructions: true,
              });
            },
          },
        ],
      });

      return true;
    } catch (error) {
      console.error("[PUSH] Permission explanation failed:", error);
      return false;
    }
  }, [isNative, presentAlert, requestPushPermission]);

  // --------------------------------------------------
  // Get FCM token before login
  //
  // Backend associates the token during /auth/session.
  // --------------------------------------------------

  const getDeviceTokenForLogin = useCallback(async () => {
    if (!isNative) {
      return {
        deviceToken: null,
        platform: null,
      };
    }

    try {
      const granted = await requestPushPermission();

      if (!granted) {
        return {
          deviceToken: null,
          platform,
        };
      }

      const result = await FCM.getToken();
      const deviceToken = result?.token;

      console.log("[PUSH] FCM token result:", {
        hasToken: Boolean(deviceToken),
        tokenLength: deviceToken?.length || 0,
        platform,
      });

      if (!deviceToken) {
        console.warn("[PUSH] FCM token unavailable");

        return {
          deviceToken: null,
          platform,
        };
      }

      await Preferences.set({
        key: DEVICE_TOKEN_KEY,
        value: deviceToken,
      });

      console.log("[PUSH] FCM token saved successfully");

      return {
        deviceToken,
        platform,
      };
    } catch (error) {
      console.error("[PUSH] Could not prepare device token:", error);

      return {
        deviceToken: null,
        platform,
      };
    }
  }, [isNative, platform, requestPushPermission]);

  // --------------------------------------------------
  // Install notification listeners
  //
  // Never request permission automatically on mount.
  // --------------------------------------------------

  useEffect(() => {
    if (!isNative) return undefined;

    let isActive = true;
    const listenerHandles = [];

    const addTrackedListener = async (plugin, event, callback) => {
      const handle = await plugin.addListener(event, callback);

      if (!isActive) {
        await handle.remove();
        return;
      }

      listenerHandles.push(handle);
    };

    const saveDeviceToken = async (token, source) => {
      if (!token || !isActive) return;

      try {
        await Preferences.set({
          key: DEVICE_TOKEN_KEY,
          value: token,
        });

        console.log(`[PUSH] Device token saved (${source})`);
      } catch (error) {
        console.error("[PUSH] Could not save device token:", error);
      }
    };

    const setupListeners = async () => {
      try {
        // --------------------------------------------
        // FCM token refresh (iOS)
        // --------------------------------------------

        if (platform === "ios") {
          await addTrackedListener(
            FCM,
            "tokenReceived",
            async (event) => {
              if (!isActive || !event?.token) return;

              console.log("[PUSH] FCM token refreshed");

              await saveDeviceToken(event.token, "FCM iOS");
            }
          );
        }

        // --------------------------------------------
        // Native push registration
        //
        // iOS: APNs token, NOT FCM token.
        // Android: FCM token.
        // --------------------------------------------

        await addTrackedListener(
          PushNotifications,
          "registration",
          async (event) => {
            if (!isActive) return;

            console.log("[PUSH] Native registration completed:", {
              platform,
              hasRegistrationToken: Boolean(event?.value),
            });

            if (platform === "android" && event?.value) {
              await saveDeviceToken(event.value, "FCM Android");
            }
          }
        );

        // --------------------------------------------
        // Native registration errors
        // --------------------------------------------

        await addTrackedListener(
          PushNotifications,
          "registrationError",
          (error) => {
            if (!isActive) return;

            console.error(
              "[PUSH] Native registration failed:",
              error
            );
          }
        );

        // --------------------------------------------
        // Foreground notification received
        // --------------------------------------------

        await addTrackedListener(
          PushNotifications,
          "pushNotificationReceived",
          (notification) => {
            if (!isActive || !notification) return;

            console.log("[PUSH] Foreground notification received:", {
              id: notification.id,
              title: notification.title,
              hasData: Boolean(notification.data),
            });

            dispatch(
              addNotification({
                id: notification.id,
                title: notification.title,
                body: notification.body,
                data: notification.data,
                createdAt: new Date().toISOString(),
              })
            );
          }
        );

        // --------------------------------------------
        // Notification tapped
        // --------------------------------------------

        await addTrackedListener(
          PushNotifications,
          "pushNotificationActionPerformed",
          (action) => {
            if (!isActive) return;

            const data = action?.notification?.data;

            console.log("[PUSH] Notification action performed:", {
              hasRoute: Boolean(data?.route),
            });

            if (data?.route) {
              window.location.href = data.route;
            }
          }
        );

        if (isActive) {
          console.log("[PUSH] Notification listeners installed");
        }
      } catch (error) {
        console.error(
          "[PUSH] Listener setup failed:",
          error
        );
      }
    };

    setupListeners();

    return () => {
      isActive = false;

      listenerHandles.forEach((handle) => {
        handle.remove().catch((error) => {
          console.error(
            "[PUSH] Listener cleanup failed:",
            error
          );
        });
      });
    };
  }, [dispatch, isNative, platform]);

  // --------------------------------------------------
  // Public hook interface
  // --------------------------------------------------

  return {
    requestPushPermission,
    showPermissionExplanation,
    getDeviceTokenForLogin,
  };
}
