
import { Preferences } from "@capacitor/preferences";

async function getAuthHeaders() {
  const { value } = await Preferences.get({
    key: "token",
  });

  if (!value) {
    throw new Error(
      "Authentication token is missing. Please log in again."
    );
  }

  const token = value
    .replace(/^Bearer\s+/i, "")
    .trim();

  if (!token || token.split(".").length !== 3) {
    throw new Error(
      "Authentication token is invalid. Please log in again."
    );
  }

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

export default getAuthHeaders;
