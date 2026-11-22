import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { getCurrentUser, login, logout, register } from "@/api/auth";
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setTokens,
} from "@/api/client";
import type {
  AuthTokensResponse,
  LoginRequest,
  RegisterRequest,
  UserProfileDto,
} from "@/types/api-aliases";

export const CURRENT_USER_STORAGE_KEY = "currentUser";

export const authQueryKeys = {
  currentUser: ["auth", "currentUser"] as const,
};

export function isAuthenticated(): boolean {
  return getAccessToken() !== null;
}

export function getStoredUser(): UserProfileDto | null {
  const raw = localStorage.getItem(CURRENT_USER_STORAGE_KEY);

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as UserProfileDto;
  } catch {
    return null;
  }
}

export function setStoredUser(user: UserProfileDto): void {
  localStorage.setItem(CURRENT_USER_STORAGE_KEY, JSON.stringify(user));
}

export function clearStoredUser(): void {
  localStorage.removeItem(CURRENT_USER_STORAGE_KEY);
}

async function persistCurrentUser(
  queryClient: QueryClient,
): Promise<UserProfileDto | null> {
  try {
    const user = await getCurrentUser();

    setStoredUser(user);
    queryClient.setQueryData(authQueryKeys.currentUser, user);

    return user;
  } catch (error) {
    console.warn("Не удалось загрузить профиль после авторизации", error);

    return null;
  }
}

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation<AuthTokensResponse, Error, LoginRequest>({
    mutationFn: login,
    onSuccess: async (tokens) => {
      setTokens(tokens);
      await persistCurrentUser(queryClient);
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();

  return useMutation<AuthTokensResponse, Error, RegisterRequest>({
    mutationFn: register,
    onSuccess: async (tokens) => {
      setTokens(tokens);
      await persistCurrentUser(queryClient);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation<void, Error, void>({
    mutationFn: async () => {
      const refreshToken = getRefreshToken();

      if (refreshToken) {
        await logout({ refreshToken });
      } else {
        clearTokens();
      }
    },
    onSettled: () => {
      clearTokens();
      clearStoredUser();
      queryClient.removeQueries({ queryKey: authQueryKeys.currentUser });
    },
  });
}

export function useCurrentUser() {
  return useQuery<UserProfileDto, Error>({
    queryKey: authQueryKeys.currentUser,
    queryFn: getCurrentUser,
    enabled: isAuthenticated(),
    initialData: () => getStoredUser() ?? undefined,
    initialDataUpdatedAt: 0,
  });
}
