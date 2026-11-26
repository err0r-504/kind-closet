import type {
  AuthTokensResponse,
  LoginRequest,
  OAuthLoginRequest,
  OAuthProvider,
  PublicUserDto,
  RefreshTokenRequest,
  RegisterRequest,
  UpdateProfileRequest,
  UserProfileDto,
} from "@/types/api-aliases";
import { apiClient, clearTokens, setTokens } from "./client";

const AUTH_ENDPOINT = "/api/v1/auth";
const USERS_ENDPOINT = "/api/v1/users";
const CURRENT_USER_ENDPOINT = `${USERS_ENDPOINT}/me`;

export async function register(
  data: RegisterRequest,
): Promise<AuthTokensResponse> {
  const { data: tokens } = await apiClient.post<AuthTokensResponse>(
    `${AUTH_ENDPOINT}/register`,
    data,
  );

  setTokens(tokens);

  return tokens;
}

export async function login(data: LoginRequest): Promise<AuthTokensResponse> {
  const { data: tokens } = await apiClient.post<AuthTokensResponse>(
    `${AUTH_ENDPOINT}/login`,
    data,
  );

  setTokens(tokens);

  return tokens;
}

export async function loginWithOAuth(
  provider: OAuthProvider,
  data: OAuthLoginRequest,
): Promise<AuthTokensResponse> {
  const { data: tokens } = await apiClient.post<AuthTokensResponse>(
    `${AUTH_ENDPOINT}/oauth/${provider}`,
    data,
  );

  setTokens(tokens);

  return tokens;
}

export async function refresh(
  data: RefreshTokenRequest,
): Promise<AuthTokensResponse> {
  const { data: tokens } = await apiClient.post<AuthTokensResponse>(
    `${AUTH_ENDPOINT}/refresh`,
    data,
  );

  setTokens(tokens);

  return tokens;
}

export async function logout(data: RefreshTokenRequest): Promise<void> {
  try {
    await apiClient.post<void>(`${AUTH_ENDPOINT}/logout`, data);
  } finally {
    clearTokens();
  }
}

export async function getCurrentUser(): Promise<UserProfileDto> {
  const { data } = await apiClient.get<UserProfileDto>(CURRENT_USER_ENDPOINT);

  return data;
}

export async function updateCurrentUser(
  data: UpdateProfileRequest,
): Promise<UserProfileDto> {
  const { data: user } = await apiClient.patch<UserProfileDto>(
    CURRENT_USER_ENDPOINT,
    data,
  );

  return user;
}

export async function deleteCurrentUser(): Promise<void> {
  await apiClient.delete<void>(CURRENT_USER_ENDPOINT);
}

export async function getPublicUser(id: string): Promise<PublicUserDto> {
  const { data } = await apiClient.get<PublicUserDto>(`${USERS_ENDPOINT}/${id}`);

  return data;
}
