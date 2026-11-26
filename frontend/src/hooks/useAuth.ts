import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import {
  deleteCurrentUser,
  getCurrentUser,
  login,
  logout,
  register,
  updateCurrentUser,
} from "@/api/auth";
import { getAccessToken, getRefreshToken } from "@/api/client";
import { CURRENT_USER_STORAGE_KEY, useAuthStore } from "@/store/authStore";
import type {
  AuthTokensResponse,
  LoginRequest,
  RegisterRequest,
  UpdateProfileRequest,
  UserProfileDto,
} from "@/types/api-aliases";

export { CURRENT_USER_STORAGE_KEY };

export const authQueryKeys = {
  currentUser: ["auth", "currentUser"] as const,
};

export function isAuthenticated(): boolean {
  return Boolean(useAuthStore.getState().accessToken ?? getAccessToken());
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
  useAuthStore.getState().setUser(user);
}

export function clearStoredUser(): void {
  useAuthStore.getState().setUser(null);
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
      useAuthStore.getState().setTokens(tokens);
      await persistCurrentUser(queryClient);
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();

  return useMutation<AuthTokensResponse, Error, RegisterRequest>({
    mutationFn: register,
    onSuccess: async (tokens) => {
      useAuthStore.getState().setTokens(tokens);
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
        useAuthStore.getState().logout();
      }
    },
    onSettled: () => {
      useAuthStore.getState().logout();
      queryClient.removeQueries({ queryKey: authQueryKeys.currentUser });
    },
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation<UserProfileDto, Error, UpdateProfileRequest>({
    mutationFn: updateCurrentUser,
    onSuccess: (user) => {
      useAuthStore.getState().setUser(user);
      queryClient.setQueryData(authQueryKeys.currentUser, user);
    },
  });
}

export function useDeleteAccount() {
  const queryClient = useQueryClient();

  return useMutation<void, Error, void>({
    mutationFn: deleteCurrentUser,
    onSuccess: () => {
      useAuthStore.getState().logout();
      queryClient.removeQueries({ queryKey: authQueryKeys.currentUser });
    },
  });
}

export function useCurrentUser() {
  const accessToken = useAuthStore((state) => state.accessToken);

  return useQuery<UserProfileDto, Error>({
    queryKey: authQueryKeys.currentUser,
    queryFn: async () => {
      const user = await getCurrentUser();
      useAuthStore.getState().setUser(user);
      return user;
    },
    enabled: Boolean(accessToken ?? getAccessToken()),
    initialData: () => useAuthStore.getState().user ?? getStoredUser() ?? undefined,
    initialDataUpdatedAt: 0,
  });
}
