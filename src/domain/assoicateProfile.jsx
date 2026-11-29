import { Preferences } from "@capacitor/preferences";
import { Capacitor } from "@capacitor/core";
import Environment from "../core/Enviroment";

export async function associateCurrentDevice() {
  if (!Capacitor.isNativePlatform()) return;

  try {
    const { value: deviceToken } = await Preferences.get({
      key: "deviceToken",
    });

    const { value: authToken } = await Preferences.get({
      key: "token",
    });

    if (!deviceToken || !authToken) return;

    const response = await fetch(
      `${Environment.url}/profile/device-token/associate`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          token: deviceToken,
        }),
      }
    );

    if (!response.ok) {
      throw new Error(
        `Device association failed: ${response.status}`
      );
    }

    return true;
  } catch (error) {
    // Device association should never prevent login.
    console.error("DEVICE_ASSOCIATION_ERROR:", error);
    return false;
  }
}