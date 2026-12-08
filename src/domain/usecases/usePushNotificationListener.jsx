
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

  // Show instructions for enabling notifications in device settings.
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

  // Request permission only when explicitly called.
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
          if (showInstructions) {
            await showSettingsInstructions();
          }

          return false;
        }

        // Register for native push notifications.
        // The registration event on iOS returns APNs, not FCM.
        await PushNotifications.register();

        return true;
      } catch (error) {
        console.error("[PUSH PERMISSION] Error:", error);
        return false;
      }
    },
    [isNative, showSettingsInstructions]
  );

  // Onboarding explanation. Does not associate a device with a user.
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

              await requestPushPermission();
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

  // Prepare the Firebase token before login.
  // The backend associates it during /auth/session.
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

      console.log("[PUSH] FCM token ready for login");

      return {
        deviceToken,
        platform,
      };
    } catch (error) {
      console.error("[PUSH] Could not prepare device token:", error);

      // Push setup must never prevent login.
      return {
        deviceToken: null,
        platform,
      };
    }
  }, [isNative, platform, requestPushPermission]);

  // Install listeners only. Never request permission on mount.
  useEffect(() => {
    if (!isNative) return undefined;

    let isActive = true;
    const listenerHandles = [];

    const setupListeners = async () => {
      try {
        // FCM token refresh listener (iOS).
        const fcmTokenListener = await FCM.addListener(
          "tokenReceived",
          async (event) => {
            if (!isActive || !event?.token) return;

            await Preferences.set({
              key: DEVICE_TOKEN_KEY,
              value: event.token,
            });

            console.log("[PUSH] FCM token refreshed");
          }
        );

        if (!isActive) {
          await fcmTokenListener.remove();
          return;
        }

        listenerHandles.push(fcmTokenListener);

        // Native registration listener.
        // Do not save this value as the iOS FCM token.
        const registrationListener =
          await PushNotifications.addListener(
            "registration",
            (event) => {
              if (!isActive) return;

              console.log("[PUSH] Native registration completed", {
                platform,
             hasRegistrationToken: Boolean(event?.token),
              });
            }
          );

        if (!isActive) {
          await registrationListener.remove();
          return;
        }

        listenerHandles.push(registrationListener);

        const registrationErrorListener =
          await PushNotifications.addListener(
            "registrationError",
            (error) => {
              if (!isActive) return;

              console.error("[PUSH] Native registration failed:", error);
            }
          );

        if (!isActive) {
          await registrationErrorListener.remove();
          return;
        }

        listenerHandles.push(registrationErrorListener);

        // Foreground notification listener.
        const receivedListener =
          await PushNotifications.addListener(
            "pushNotificationReceived",
            (notification) => {
              if (!isActive || !notification) return;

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

        if (!isActive) {
          await receivedListener.remove();
          return;
        }

        listenerHandles.push(receivedListener);

        // Notification tap listener.
        const actionListener =
          await PushNotifications.addListener(
            "pushNotificationActionPerformed",
            (action) => {
              if (!isActive) return;

              const data = action?.notification?.data;

              if (data?.route) {
                window.location.href = data.route;
              }
            }
          );

        if (!isActive) {
          await actionListener.remove();
          return;
        }

        listenerHandles.push(actionListener);

        console.log("[PUSH] Notification listeners installed");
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
        handle.remove();
      });
    };
  }, [dispatch, isNative, platform]);

  return {
    requestPushPermission,
    showPermissionExplanation,
    getDeviceTokenForLogin,
  };
}
