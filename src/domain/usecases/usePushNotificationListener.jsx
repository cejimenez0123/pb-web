
import { FirebaseMessaging } from "@capacitor-firebase/messaging";
import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";
import { useIonAlert } from "@ionic/react";
import { useCallback, useEffect } from "react";
import { useDispatch } from "react-redux";

import { addNotification } from "../../actions/ProfileActions";
import Environment from "../../core/Enviroment";

const DEVICE_TOKEN_KEY = "deviceToken";
const RATIONALE_SHOWN_KEY = "pushPermissionRationaleShown";

export default function usePushNotificationListener() {
  const dispatch = useDispatch();
  const [presentAlert] = useIonAlert();

  const isNative = Capacitor.isNativePlatform();
  const platform = Capacitor.getPlatform();

  const showSettingsInstructions = useCallback(async () => {
    const isIOS = platform === "ios";

    const steps = isIOS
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
    async ({ showInstructions = true } = {}) => {
      if (!isNative) return false;

      try {
        let permission = await FirebaseMessaging.checkPermissions();

        if (permission.receive === "granted") {
          await FirebaseMessaging.register();
          return true;
        }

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

  const showPermissionExplanation = useCallback(async () => {
    const { value: alreadyShown } = await Preferences.get({
      key: RATIONALE_SHOWN_KEY
    });

    if (alreadyShown === "true") return;

    // Double-check native permission before presenting.
    const permission = await FirebaseMessaging.checkPermissions();

    if (permission.receive === "granted") {
      await FirebaseMessaging.register();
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

            await requestPushPermission({
              showInstructions: true
            });
          }
        }
      ]
    });
  }, [presentAlert, requestPushPermission]);

  useEffect(() => {
    if (!isNative) return undefined;

    let isActive = true;
    let receivedListenerHandle = null;
    let tokenListenerHandle = null;
    let lastSavedToken = null;

    async function saveDeviceToken(token) {
      if (!token || !isActive || token === lastSavedToken) return;

      try {
        await Preferences.set({
          key: DEVICE_TOKEN_KEY,
          value: token
        });

        const { value: authToken } = await Preferences.get({
          key: "token"
        });

        const headers = {
          "Content-Type": "application/json"
        };

        if (
          authToken &&
          authToken !== "undefined" &&
          authToken !== "null"
        ) {
          headers.Authorization = `Bearer ${authToken}`;
        }

        const response = await fetch(
          `${Environment.url}/profile/device-token`,
          {
            method: "POST",
            headers,
            body: JSON.stringify({
              token,
              platform
            })
          }
        );

        if (!response.ok) {
          throw new Error(
            `Device token registration failed: ${response.status}`
          );
        }

        lastSavedToken = token;
      } catch (error) {
        console.error("Failed to save device token:", error);
      }
    }

    async function registerAndSaveToken() {
      await FirebaseMessaging.register();

      const { token } = await FirebaseMessaging.getToken();

      if (isActive) {
        await saveDeviceToken(token);
      }
    }

    async function setup() {
      try {
        tokenListenerHandle = await FirebaseMessaging.addListener(
          "tokenReceived",
          (event) => {
            if (isActive) {
              saveDeviceToken(event.token);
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

        // Already authorized: register and save token.
        // Never show the rationale in this branch.
        if (permission.receive === "granted") {
          await registerAndSaveToken();
          return;
        }

        // First launch: native permission prompt.
        if (
          permission.receive === "prompt" ||
          permission.receive === "prompt-with-rationale"
        ) {
          const granted = await requestPushPermission({
            showInstructions: false
          });

          if (!isActive) return;

          if (granted) {
            await registerAndSaveToken();
            return;
          }

          // Recheck before showing the explanation.
          const updatedPermission =
            await FirebaseMessaging.checkPermissions();

          if (!isActive) return;

          if (updatedPermission.receive === "granted") {
            await registerAndSaveToken();
            return;
          }

          await showPermissionExplanation();
          return;
        }

        // Previously denied: only show the explanation
        // if permission is still denied and rationale is unseen.
        await showPermissionExplanation();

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
    platform,
    requestPushPermission,
    showPermissionExplanation
  ]);

  return {
    requestPushPermission
  };
}
