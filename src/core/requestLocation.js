
import { Geolocation } from "@capacitor/geolocation";

const requestLocation = async () => {
  try {
    const permStatus = await Geolocation.checkPermissions();

    if (permStatus.location === "denied") {
      console.log(
        "request location",
        "Location permission denied. Please enable location permissions in your device settings."
      );
      return;
    }

    if (permStatus.location === "prompt") {
      const requestResult = await Geolocation.requestPermissions();

      if (requestResult.location !== "granted") {
        console.log(
          "request location",
          "Location permission denied."
        );
        return;
      }
    } else if (permStatus.location !== "granted") {
      console.log(
        "request location",
        "Unable to determine location permission state."
      );
      return;
    }

    const position = await Geolocation.getCurrentPosition();

    const coordinates = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
    };

    setLocation(coordinates);

    if (currentProfile?.id) {
      await registerUser(currentProfile.id, coordinates);
    }

    console.log("request location", coordinates);

  } catch (err) {
    console.error(
      "Error requesting location or getting position:",
      err
    );

    console.log(
      "request location",
      "Could not get location. Please try again."
    );
  }
};

export default requestLocation;
