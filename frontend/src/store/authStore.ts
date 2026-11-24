import { create } from "zustand";
import { persist, type PersistStorage } from "zustand/middleware";
import { getCurrentUser } from "@/api/auth";
import {
  ACCESS_TOKEN_STORAGE_KEY,
  AUTH_TOKENS_CHANGED_EVENT,
  AUTH_UNAUTHORIZED_EVENT,
  REFRESH_TOKEN_STORAGE_KEY,
  clearTokens as clearStoredTokens,
  getAccessToken,
  getRefreshToken,
  setTokens as setStoredTokens,
} from "@/api/client";
import type { AuthTokensResponse, UserProfileDto } from "@/types/api-aliases";

export const CURRENT_USER_STORAGE_KEY = "currentUser";

export type AuthState = {
  user: UserProfileDto | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  setTokens: (tokens: AuthTokensResponse) => void;
  setUser: (user: UserProfileDto | null) => void;
  logout: () => void;
  initialize: () => Promise<void>;
};

type PersistedAuthState = Pick<AuthState, "accessToken" | "refreshToken">;

const initialState: Pick<
  AuthState,
  "user" | "accessToken" | "refreshToken" | "isAuthenticated"
> = {
  user: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
};

function readStoredTokens(): PersistedAuthState {
  return {
    accessToken: getAccessToken(),
    refreshToken: getRefreshToken(),
  };
}

const authTokenStorage: PersistStorage<PersistedAuthState> = {
  getItem: () => {
    const tokens = readStoredTokens();

    if (!tokens.accessToken && !tokens.refreshToken) {
      return null;
    }

    return { state: tokens, version: 0 };
  },
  setItem: (_name, value) => {
    const { accessToken, refreshToken } = value.state;

    if (accessToken) {
      localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, accessToken);
    } else {
      localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
    }

    if (refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, refreshToken);
    } else {
      localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
    }
  },
  removeItem: () => {
    localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
    localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
  },
};

let initializationPromise: Promise<void> | null = null;
let authListenersAttached = false;

function syncTokensFromStorage(): void {
  const tokens = readStoredTokens();

  useAuthStore.setState({
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    isAuthenticated: Boolean(tokens.accessToken),
  });
}

function attachAuthListeners(): void {
  if (authListenersAttached || typeof window === "undefined") {
    return;
  }

  authListenersAttached = true;

  window.addEventListener(AUTH_TOKENS_CHANGED_EVENT, syncTokensFromStorage);

  window.addEventListener(AUTH_UNAUTHORIZED_EVENT, () => {
    useAuthStore.getState().logout();
  });
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      ...initialState,

      setTokens: (tokens) => {
        setStoredTokens(tokens);

        const accessToken = tokens.accessToken ?? get().accessToken;
        const refreshToken = tokens.refreshToken ?? get().refreshToken;

        set({
          accessToken,
          refreshToken,
          isAuthenticated: Boolean(accessToken),
        });
      },

      setUser: (user) => {
        if (user) {
          localStorage.setItem(CURRENT_USER_STORAGE_KEY, JSON.stringify(user));
        } else {
          localStorage.removeItem(CURRENT_USER_STORAGE_KEY);
        }

        set({ user });
      },

      logout: () => {
        clearStoredTokens();
        localStorage.removeItem(CURRENT_USER_STORAGE_KEY);

        set({ ...initialState });
        initializationPromise = null;
      },

      initialize: async () => {
        if (initializationPromise) {
          return initializationPromise;
        }

        initializationPromise = (async () => {
          attachAuthListeners();

          const tokens = readStoredTokens();

          set({
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
            isAuthenticated: Boolean(tokens.accessToken),
          });

          if (!tokens.accessToken) {
            set({ user: null });
            return;
          }

          try {
            const user = await getCurrentUser();
            get().setUser(user);
          } catch {
            syncTokensFromStorage();

            if (!getAccessToken()) {
              set({ user: null });
            }
          }
        })();

        return initializationPromise;
      },
    }),
    {
      name: "auth-store",
      storage: authTokenStorage,
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
      }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as PersistedAuthState;

        return {
          ...currentState,
          ...persisted,
          isAuthenticated: Boolean(persisted.accessToken),
        };
      },
    },
  ),
);
