import { z } from "zod";

const passwordSchema = z
  .string()
  .min(1, "Введите пароль")
  .min(8, "Пароль должен содержать минимум 8 символов")
  .max(128, "Пароль не должен превышать 128 символов")
  .regex(/[A-Za-zА-Яа-яЁё]/, "Пароль должен содержать хотя бы одну букву")
  .regex(/\d/, "Пароль должен содержать хотя бы одну цифру");

const emailSchema = z
  .string()
  .trim()
  .min(1, "Введите email")
  .email("Введите корректный email");

export const loginSchema = z.object({
  emailOrPhone: emailSchema,
  password: z.string().min(1, "Введите пароль"),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    emailOrPhone: emailSchema,
    password: passwordSchema,
    passwordConfirm: z.string().min(1, "Повторите пароль"),
  })
  .refine((values) => values.password === values.passwordConfirm, {
    path: ["passwordConfirm"],
    message: "Пароли не совпадают",
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z
  .object({
    password: passwordSchema,
    passwordConfirm: z.string().min(1, "Повторите пароль"),
  })
  .refine((values) => values.password === values.passwordConfirm, {
    path: ["passwordConfirm"],
    message: "Пароли не совпадают",
  });

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export const verifyCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Введите код из письма")
    .regex(/^\d{4,8}$/, "Код состоит только из цифр (4–8 знаков)"),
});

export type VerifyCodeFormValues = z.infer<typeof verifyCodeSchema>;
