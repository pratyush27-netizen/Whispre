import { create } from "zustand";
import * as SecureStore from "expo-secure-store";
import * as LocalAuthentication from "expo-local-authentication";

import { authService, type UserInfo } from "../services/AuthService";
import { entryService } from "../services/EntryService";
import { useDiaryStore } from "./useDiaryStore";

const TOKEN_KEY = "mydiary_auth_token";
const USER_KEY = "mydiary_user_info";

type AuthState = {
  token: string | null;
  user: UserInfo | null;
  isLoading: boolean;
  isAuthReady: boolean;
  biometricAvailable: boolean;
};

type AuthActions = {
  restoreSession: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName?: string) => Promise<void>;
  logout: () => Promise<void>;
  biometricLogin: () => Promise<boolean>;
};

async function syncEntries() {
  try {
    const data = await entryService.listEntries();
    const mapped = data.entries.map((e) => ({
      id: e.id,
      date: e.entry_date,
      transcription: e.transcription || "",
      translation: e.translation || undefined,
      languageCode: e.language_code,
      languageName: e.language_name || undefined,
      AI_summary: e.ai_summary || "",
      mood: e.mood || "reflective",
      status: e.status as "processing" | "completed" | "failed",
      errorMessage: e.error_message || undefined,
    }));
    useDiaryStore.getState().setEntries(mapped);
  } catch {
    // silent — entries stay local
  }
}

export const useAuthStore = create<AuthState & AuthActions>((set, get) => ({
  token: null,
  user: null,
  isLoading: true,
  isAuthReady: false,
  biometricAvailable: false,

  restoreSession: async () => {
    try {
      const [token, userJson, biometry] = await Promise.all([
        SecureStore.getItemAsync(TOKEN_KEY),
        SecureStore.getItemAsync(USER_KEY),
        LocalAuthentication.hasHardwareAsync(),
      ]);

      const biometricAvailable = biometry && (await LocalAuthentication.isEnrolledAsync());

      if (token && userJson) {
        const user = JSON.parse(userJson) as UserInfo;
        try {
          const fresh = await authService.getMe(token);
          set({ token, user: fresh, isAuthReady: true, isLoading: false, biometricAvailable });
          syncEntries();
        } catch {
          await SecureStore.deleteItemAsync(TOKEN_KEY);
          await SecureStore.deleteItemAsync(USER_KEY);
          set({ token: null, user: null, isAuthReady: true, isLoading: false, biometricAvailable });
        }
      } else {
        set({ isAuthReady: true, isLoading: false, biometricAvailable });
      }
    } catch {
      set({ isAuthReady: true, isLoading: false });
    }
  },

  login: async (email: string, password: string) => {
    const res = await authService.login(email, password);
    await Promise.all([
      SecureStore.setItemAsync(TOKEN_KEY, res.access_token),
      SecureStore.setItemAsync(USER_KEY, JSON.stringify(res.user)),
    ]);
    set({ token: res.access_token, user: res.user });
    syncEntries();
  },

  register: async (email: string, password: string, displayName?: string) => {
    const res = await authService.register(email, password, displayName);
    await Promise.all([
      SecureStore.setItemAsync(TOKEN_KEY, res.access_token),
      SecureStore.setItemAsync(USER_KEY, JSON.stringify(res.user)),
    ]);
    set({ token: res.access_token, user: res.user });
    syncEntries();
  },

  logout: async () => {
    await Promise.all([
      SecureStore.deleteItemAsync(TOKEN_KEY),
      SecureStore.deleteItemAsync(USER_KEY),
    ]);
    set({ token: null, user: null });
  },

  biometricLogin: async () => {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: "Unlock MyDiary",
      fallbackLabel: "Enter passcode",
    });
    if (!result.success) return false;

    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    const userJson = await SecureStore.getItemAsync(USER_KEY);
    if (!token || !userJson) return false;

    try {
      const user = JSON.parse(userJson) as UserInfo;
      const fresh = await authService.getMe(token);
      set({ token, user: fresh });
      syncEntries();
      return true;
    } catch {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      await SecureStore.deleteItemAsync(USER_KEY);
      return false;
    }
  },
}));
