
import { FirebaseMessaging } from "@capacitor-firebase/messaging";
import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";
import { useIonAlert } from "@ionic/react";
import { useCallback, useEffect, useRef } from "react";
import { useDispatch } from "react-redux";

import { addNotification } from "../../actions/ProfileActions";
import authRepo from "../../data/authRepo";

const DEVICE_TOKEN_KEY = "deviceToken";
const RATIONALE_SHOWN_KEY = "pushPermissionRationaleShown";

export default function usePushNotificationListener() {
  const dispatch = useDispatch();
  const [presentAlert] = useIonAlert();

  const isNative = Capacitor.isNativePlatform();
  const platform = Capacitor.getPlatform();

  const lastAssociatedToken = useRef(null);
  const associationPromise = useRef(null);

  const showSettingsInstructions = useCallback(async () => {
    const steps = platform === "ios"
      ? [
          "Open your device's Settings.",
          "Find Plumbum under Apps (or search for Plumbum).",
          "Tap Notifications.",
          "Turn on Allow Notifications."
        ]
      : [
          "Open your device's Settings.",
          "Go to Apps and select Plumbum.",
          "Tap Notifications.",
          "Turn on Allow notifications."
        ];

    await presentAlert({
      header: "Enable Plumbum Notifications",
      message:
        "Your device is currently preventing Plumbum from requesting notification permission. You can enable notifications anytime by following these steps:\n\n" +
        steps.map((step, index) => `${index + 1}. ${step}`).join("\n"),
      buttons: ["Got it"]
    });
  }, [platform, presentAlert]);

  const requestPushPermission = useCallback(
    async ({ showInstructions = false } = {}) => {
      if (!isNative) return false;

      try {
        let permission = await FirebaseMessaging.checkPermissions();

        if (
          permission.receive === "prompt" ||
          permission.receive === "prompt-with-rationale"
        ) {
          permission = await FirebaseMessaging.requestPermissions();
        }

        if (permission.receive !== "granted") {
          if (showInstructions) {
            await showSettingsInstructions();
          }

          return false;
        }

        await FirebaseMessaging.register();
        return true;
      } catch (error) {
        console.error("Failed to request push permission:", error);
        return false;
      }
    },
    [isNative, showSettingsInstructions]
  );

  // Associate the current Firebase token with the authenticated profile.
  // force=true is used after login, even when the token hasn't changed.
  const associateCurrentDevice = useCallback(
    async ({ force = true } = {}) => {
      if (!isNative) return false;

      if (associationPromise.current) {
        return associationPromise.current;
      }

      const operation = (async () => {
        try {
          const permission = await FirebaseMessaging.checkPermissions();

          if (permission.receive !== "granted") return false;

          await FirebaseMessaging.register();

          const result = await FirebaseMessaging.getToken();
          const token = result?.token;

          if (!token) return false;

          await Preferences.set({
            key: DEVICE_TOKEN_KEY,
            value: token
          });

          if (!force && lastAssociatedToken.current === token) {
            return true;
          }

          await authRepo.associateDeviceToken({ token });

          lastAssociatedToken.current = token;

          return true;
        } catch (error) {
          console.error(
            "Failed to associate device token:",
            error
          );

          return false;
        } finally {
          associationPromise.current = null;
        }
      })();

      associationPromise.current = operation;

      return operation;
    },
    [isNative]
  );

  const showPermissionExplanation = useCallback(async () => {
    const { value: alreadyShown } = await Preferences.get({
      key: RATIONALE_SHOWN_KEY
    });

    if (alreadyShown === "true") return;

    const permission = await FirebaseMessaging.checkPermissions();

    if (permission.receive === "granted") {
      await associateCurrentDevice();
      return;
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
              value: "true"
            });
          }
        },
        {
          text: "Agree",
          handler: async () => {
            await Preferences.set({
              key: RATIONALE_SHOWN_KEY,
              value: "true"
            });

            const granted = await requestPushPermission({
              // showInstructions: true
            });

            if (granted) {
              await associateCurrentDevice();
            }
          }
        }
      ]
    });
  }, [
    associateCurrentDevice,
    presentAlert,
    requestPushPermission
  ]);

  useEffect(() => {
    if (!isNative) return undefined;

    let isActive = true;
    let receivedListenerHandle = null;
    let tokenListenerHandle = null;

    async function setup() {
      try {
        tokenListenerHandle = await FirebaseMessaging.addListener(
          "tokenReceived",
          async (event) => {
            if (!isActive || !event?.token) return;

            await Preferences.set({
              key: DEVICE_TOKEN_KEY,
              value: event.token
            });

            // A new token must be associated with the current account.
            try {
              await authRepo.associateDeviceToken({
                token: event.token
              });

              lastAssociatedToken.current = event.token;
            } catch (error) {
              // Login will retry association if authentication
              // was not available when this event occurred.
              console.error(
                "Token refresh association failed:",
                error
              );
            }
          }
        );

        receivedListenerHandle = await FirebaseMessaging.addListener(
          "notificationReceived",
          (event) => {
            if (!isActive) return;

            const notification = event.notification;

            dispatch(
              addNotification({
                id: notification.id,
                title: notification.title,
                body: notification.body,
                data: notification.data,
                createdAt: new Date().toISOString()
              })
            );
          }
        );

        const permission = await FirebaseMessaging.checkPermissions();

        if (!isActive) return;

        if (permission.receive === "granted") {
          await associateCurrentDevice();
          return;
        }

        if (
          permission.receive === "prompt" ||
          permission.receive === "prompt-with-rationale"
        ) {
          const granted = await requestPushPermission({
            // showInstructions: false
          });

          if (!isActive) return;

          if (granted) {
            await associateCurrentDevice();
            return;
          }
        }

        if (isActive) {
          await showPermissionExplanation();
        }
      } catch (error) {
        console.error("Push notification setup failed:", error);
      }
    }

    setup();

    return () => {
      isActive = false;

      receivedListenerHandle?.remove();
      tokenListenerHandle?.remove();
    };
  }, [
    dispatch,
    isNative,
    associateCurrentDevice,
    requestPushPermission,
    showPermissionExplanation
  ]);

  return {
    requestPushPermission,
    associateCurrentDevice
  };
}
