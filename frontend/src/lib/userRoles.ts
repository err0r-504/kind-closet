import type { UserRole } from "@/types/api-aliases";

export const USER_ROLE_USER = 1;
export const USER_ROLE_POINT_ORGANIZER = 2;
export const USER_ROLE_VOLUNTEER = 3;
export const USER_ROLE_MODERATOR = 4;
export const USER_ROLE_ADMIN = 5;
export const USER_ROLE_PARTNER = 6;

export const userRoleLabels: Record<number, string> = {
  [USER_ROLE_USER]: "Пользователь",
  [USER_ROLE_POINT_ORGANIZER]: "Организатор пункта",
  [USER_ROLE_VOLUNTEER]: "Волонтёр",
  [USER_ROLE_MODERATOR]: "Модератор",
  [USER_ROLE_ADMIN]: "Администратор",
  [USER_ROLE_PARTNER]: "Партнёр",
};

export function userRoleLabel(role?: UserRole | null): string | undefined {
  if (role === undefined || role === null) {
    return undefined;
  }

  return userRoleLabels[role];
}

export function isModeratorRole(role?: UserRole | null): boolean {
  return role === USER_ROLE_MODERATOR || role === USER_ROLE_ADMIN;
}

export function isPointStaffRole(role?: UserRole | null): boolean {
  return role === USER_ROLE_POINT_ORGANIZER || role === USER_ROLE_VOLUNTEER;
}

export function isPointOrganizerRole(role?: UserRole | null): boolean {
  return role === USER_ROLE_POINT_ORGANIZER;
}
