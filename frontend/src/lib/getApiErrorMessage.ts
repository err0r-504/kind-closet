import { AxiosError } from "axios";

type ProblemDetails = {
  title?: string;
  detail?: string;
  message?: string;
  errors?: Record<string, string[]>;
};

const DEFAULT_FALLBACK = "Что-то пошло не так. Попробуйте ещё раз.";

const STATUS_MESSAGES: Record<number, string> = {
  400: "Проверьте правильность введённых данных.",
  401: "Неверный email или пароль.",
  403: "Недостаточно прав для выполнения действия.",
  409: "Пользователь с таким email уже зарегистрирован.",
  429: "Слишком много попыток. Попробуйте позже.",
  500: "На сервере произошла ошибка. Попробуйте позже.",
};

function extractBackendMessage(data: unknown): string | null {
  if (typeof data === "string" && data.trim()) {
    return data.trim();
  }

  if (data && typeof data === "object") {
    const problem = data as ProblemDetails;

    if (problem.errors) {
      const firstFieldError = Object.values(problem.errors)
        .flat()
        .find((message) => Boolean(message));

      if (firstFieldError) {
        return firstFieldError;
      }
    }

    return problem.detail ?? problem.title ?? problem.message ?? null;
  }

  return null;
}

export function getApiErrorMessage(
  error: unknown,
  fallback: string = DEFAULT_FALLBACK,
): string {
  if (error instanceof AxiosError) {
    const backendMessage = extractBackendMessage(error.response?.data);

    if (backendMessage) {
      return backendMessage;
    }

    if (!error.response) {
      return "Не удалось связаться с сервером. Проверьте подключение к интернету.";
    }

    return STATUS_MESSAGES[error.response.status] ?? fallback;
  }

  return fallback;
}
