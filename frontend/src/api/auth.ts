import type {
  AuthTokensResponse,
  LoginRequest,
  RefreshTokenRequest,
  RegisterRequest,
  UserProfileDto,
} from "@/types/api-aliases";
import { apiClient, clearTokens, setTokens } from "./client";

const AUTH_ENDPOINT = "/api/v1/auth";
const CURRENT_USER_ENDPOINT = "/api/v1/users/me";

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
