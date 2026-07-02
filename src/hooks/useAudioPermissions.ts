import { useEffect, useState } from "react";
import { PermissionsAndroid, Platform } from "react-native";

export function useAudioPermissions() {
  const [granted, setGranted] = useState(false);

  useEffect(() => {
    async function requestPermission() {
      if (Platform.OS === "android") {
        const permission = PermissionsAndroid.PERMISSIONS.RECORD_AUDIO;
        const result = await PermissionsAndroid.request(permission);
        setGranted(result === PermissionsAndroid.RESULTS.GRANTED);
      } else {
        setGranted(true);
      }
    }

    requestPermission();
  }, []);

  return granted;
}
