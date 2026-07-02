import Constants from "expo-constants";

const SERVER_PORT = 8000;

function getExpoHost() {
  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.manifest2?.extra?.expoClient?.hostUri ||
    Constants.manifest?.debuggerHost;

  return hostUri?.split(":")[0] || "localhost";
}

const serverHost = getExpoHost();

export const networkConfig = {
  websocketUrl: `ws://${serverHost}:${SERVER_PORT}`,
  restBaseUrl: `http://${serverHost}:${SERVER_PORT}`,
};
