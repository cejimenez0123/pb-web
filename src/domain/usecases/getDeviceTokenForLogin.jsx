import { PushNotifications } from "@capacitor/push-notifications";
import { FCM } from "@capacitor-community/fcm";
import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";

const DEVICE_TOKEN_KEY = "deviceToken";

export async function getDeviceTokenForLogin() {
  if (!Capacitor.isNativePlatform()) {
    return {
      deviceToken: null,
      platform: null,
    };
  }

  const platform = Capacitor.getPlatform();

  try {
    let permission = await PushNotifications.checkPermissions();

    if (permission.receive === "prompt") {
      permission = await PushNotifications.requestPermissions();
    }

    if (permission.receive !== "granted") {
      return {
        deviceToken: null,
        platform,
      };
    }

    await PushNotifications.register();

    // Retrieve the Firebase token, NOT the raw APNs token.
    const result = await FCM.getToken();
    const deviceToken = result?.token;

    if (!deviceToken) {
      throw new Error("FCM token unavailable");
    }

    await Preferences.set({
      key: DEVICE_TOKEN_KEY,
      value: deviceToken,
    });

    return {
      deviceToken,
      platform,
    };
  } catch (error) {
    console.error("[PUSH] Token retrieval failed:", error);

    return {
      deviceToken: null,
      platform,
    };
  }
}