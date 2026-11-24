import axios, {
  AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import type { AuthTokensResponse } from "@/types/api-aliases";

export const ACCESS_TOKEN_STORAGE_KEY = "accessToken";
export const REFRESH_TOKEN_STORAGE_KEY = "refreshToken";
export const AUTH_UNAUTHORIZED_EVENT = "auth:unauthorized";
export const AUTH_TOKENS_CHANGED_EVENT = "auth:tokens-changed";
const REFRESH_ENDPOINT = "/api/v1/auth/refresh";

const AUTH_ENDPOINTS_PATTERN =
  /\/api\/v1\/auth\/(login|register|refresh|logout|oauth)/;

type RetryableRequestConfig = InternalAxiosRequestConfig & { _retry?: boolean };

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
}

export function setTokens(tokens: AuthTokensResponse): void {
  if (tokens.accessToken) {
    localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, tokens.accessToken);
  }

  if (tokens.refreshToken) {
    localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, tokens.refreshToken);
  }

  notifyTokensChanged();
}

export function clearTokens(): void {
  localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
  localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);

  notifyTokensChanged();
}

function notifyTokensChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_TOKENS_CHANGED_EVENT));
  }
}

let isRefreshing = false;

type PendingRequest = {
  resolve: (accessToken: string) => void;
  reject: (reason: unknown) => void;
};

const pendingQueue: PendingRequest[] = [];

function enqueuePendingRequest(): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    pendingQueue.push({ resolve, reject });
  });
}

function flushPendingQueue(error: unknown, accessToken: string | null): void {
  const queue = pendingQueue.splice(0, pendingQueue.length);

  for (const pending of queue) {
    if (error !== null || !accessToken) {
      pending.reject(error);
    } else {
      pending.resolve(accessToken);
    }
  }
}

async function requestNewTokens(
  refreshToken: string,
): Promise<AuthTokensResponse> {
  const { data } = await axios.post<AuthTokensResponse>(
    REFRESH_ENDPOINT,
    { refreshToken },
    { baseURL: apiClient.defaults.baseURL },
  );

  return data;
}

function handleRefreshFailure(error: unknown): void {
  clearTokens();

  window.dispatchEvent(new Event(AUTH_UNAUTHORIZED_EVENT));

  if (window.location.pathname !== "/login") {
    window.location.assign("/login");
  }

  console.warn("Не удалось обновить токен, сессия сброшена", error);
}

function applyAccessToken(
  config: InternalAxiosRequestConfig,
  accessToken: string,
): void {
  config.headers.set("Authorization", `Bearer ${accessToken}`);
}

function isAuthEndpoint(url?: string): boolean {
  return url !== undefined && AUTH_ENDPOINTS_PATTERN.test(url);
}

apiClient.interceptors.request.use((config) => {
  const accessToken = getAccessToken();

  if (accessToken) {
    applyAccessToken(config, accessToken);
  }

  return config;
});

apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: AxiosError): Promise<AxiosResponse> => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;

    const shouldRefreshToken =
      error.response?.status === 401 &&
      originalRequest !== undefined &&
      originalRequest._retry !== true &&
      !isAuthEndpoint(originalRequest.url);

    if (!shouldRefreshToken) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    if (isRefreshing) {
      return enqueuePendingRequest().then((accessToken) => {
        applyAccessToken(originalRequest, accessToken);

        return apiClient(originalRequest);
      });
    }

    const refreshToken = getRefreshToken();

    if (!refreshToken) {
      handleRefreshFailure(error);

      return Promise.reject(error);
    }

    isRefreshing = true;

    try {
      const tokens = await requestNewTokens(refreshToken);
      const accessToken = tokens.accessToken;

      if (!accessToken) {
        throw new Error("Сервер не вернул accessToken при обновлении токена");
      }

      setTokens(tokens);
      flushPendingQueue(null, accessToken);

      applyAccessToken(originalRequest, accessToken);

      return await apiClient(originalRequest);
    } catch (refreshError) {
      flushPendingQueue(refreshError, null);
      handleRefreshFailure(refreshError);

      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);

export default apiClient;
