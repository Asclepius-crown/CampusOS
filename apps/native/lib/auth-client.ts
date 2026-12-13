import { expoClient } from "@better-auth/expo/client";
import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import { ENV } from "../src/env";

// ponytail: Android development uses adb reverse; set a device-reachable URL without that tunnel.
export const API_URL = ENV.EXPO_PUBLIC_SERVER_URL.replace(/\/$/, "");
const configuredScheme = Constants.expoConfig?.scheme;
const scheme = Array.isArray(configuredScheme)
  ? (configuredScheme[0] ?? "CampusOS")
  : (configuredScheme ?? "CampusOS");

export const authClient = createAuthClient({
  baseURL: API_URL,
  plugins: [
    ...(Platform.OS !== "web"
      ? [
          expoClient({
            scheme,
            storagePrefix: scheme,
            storage: SecureStore,
          }),
        ]
      : []),
    inferAdditionalFields({
      user: {
        rollNo: { type: "string", required: true },
        branch: { type: "string", required: false },
      },
    }),
  ],
});
