import type { components, paths } from "./api";

export type ApiPaths = paths;
export type ApiSchemas = components["schemas"];
export type ApiSchemaName = keyof ApiSchemas;
export type ApiSchema<Name extends ApiSchemaName> = ApiSchemas[Name];

type HttpMethod =
  | "get"
  | "post"
  | "put"
  | "patch"
  | "delete"
  | "options"
  | "head"
  | "trace";

/** HTTP-методы, реализованные для конкретного пути. */
export type ApiMethod<Path extends keyof ApiPaths> = {
  [Method in Extract<
    keyof ApiPaths[Path],
    HttpMethod
  >]: ApiPaths[Path][Method] extends never ? never : Method;
}[Extract<keyof ApiPaths[Path], HttpMethod>];

/** Описание конкретной операции API (путь + HTTP-метод) */
export type ApiOperation<
  Path extends keyof ApiPaths,
  Method extends ApiMethod<Path> & keyof ApiPaths[Path],
> = ApiPaths[Path][Method];

/** Параметры строки запроса операции */
export type ApiQuery<
  Path extends keyof ApiPaths,
  Method extends ApiMethod<Path> & keyof ApiPaths[Path],
> =
  ApiOperation<Path, Method> extends { parameters: { query?: infer Query } }
    ? Query
    : never;

/** Параметры пути операции */
export type ApiPathParams<
  Path extends keyof ApiPaths,
  Method extends ApiMethod<Path> & keyof ApiPaths[Path],
> =
  ApiOperation<Path, Method> extends { parameters: { path: infer Params } }
    ? Params
    : never;

/** Тело запроса операции */
export type ApiRequestBody<
  Path extends keyof ApiPaths,
  Method extends ApiMethod<Path> & keyof ApiPaths[Path],
> =
  ApiOperation<Path, Method> extends {
    requestBody?: { content: infer Content };
  }
    ? Content extends Record<string, infer Body>
      ? Body
      : never
    : never;

/** Тело успешного ответа операции */
export type ApiSuccessResponse<
  Path extends keyof ApiPaths,
  Method extends ApiMethod<Path> & keyof ApiPaths[Path],
> =
  ApiOperation<Path, Method> extends {
    responses: { 200: { content: infer Content } };
  }
    ? Content extends Record<string, infer Body>
      ? Body
      : never
    : never;

// Авторизация

/** Тело запроса регистрации (`POST /api/v1/auth/register`). */
export type RegisterRequest = ApiSchema<"RegisterRequest">;

/** Тело запроса входа (`POST /api/v1/auth/login`). */
export type LoginRequest = ApiSchema<"LoginRequest">;

/** Тело запроса OAuth-входа (`POST /api/v1/auth/oauth/{provider}`). */
export type OAuthLoginRequest = ApiSchema<"OAuthLoginRequest">;

/** Тело запроса обновления/отзыва токена (`/auth/refresh`, `/auth/logout`). */
export type RefreshTokenRequest = ApiSchema<"RefreshTokenRequest">;

/** Пара токенов доступа, возвращаемая всеми эндпоинтами авторизации. */
export type AuthTokensResponse = ApiSchema<"AuthTokensResponse">;

/** OAuth-провайдер (0 — Google, 1 — VK, 2 — Яндекс). */
export type OAuthProvider = ApiSchema<"OAuthProvider">;

/** Роль пользователя (1 — User, 2 — Organizer, 3 — Volunteer, 4 — Moderator, 5 — Admin, 6 — Partner). */
export type UserRole = ApiSchema<"UserRole">;

// Пользователи

/** Профиль текущего пользователя (`GET /api/v1/users/me`). */
export type UserProfileDto = ApiSchema<"UserProfileDto">;

/** Публичный профиль пользователя (`GET /api/v1/users/{id}`). */
export type PublicUserDto = ApiSchema<"PublicUserDto">;

/** Тело запроса обновления профиля (`PATCH /api/v1/users/me`). */
export type UpdateProfileRequest = ApiSchema<"UpdateProfileRequest">;

// Категории

/** Категория товара (дерево `subCategories`). */
export type CategoryDto = ApiSchema<"CategoryDto">;

// Объявления

/** Карточка объявления для списков и превью. */
export type ListingCardDto = ApiSchema<"ListingCardDto">;

/** Детальная информация об объявлении. */
export type ListingDetailsDto = ApiSchema<"ListingDetailsDto">;

/** Изображение объявления. */
export type ListingImageDto = ApiSchema<"ListingImageDto">;

/** Тело запроса создания объявления (`POST /api/v1/listings`). */
export type CreateListingRequest = ApiSchema<"CreateListingRequest">;

/** Тело запроса обновления объявления (`PATCH /api/v1/listings/{id}`). */
export type UpdateListingRequest = ApiSchema<"UpdateListingRequest">;

/** Тело запроса жалобы на объявление (`POST /api/v1/listings/{id}/report`). */
export type ReportRequest = ApiSchema<"ReportRequest">;

/** Статус объявления (1 — Draft, 2 — Published, …, 7 — OnModeration, 8 — Rejected). */
export type ListingStatus = ApiSchema<"ListingStatus">;

/** Тип объявления (1 — Give, 2 — Exchange, 3 — Wanted и т.д.). */
export type PostType = ApiSchema<"PostType">;

/** Состояние вещи (1 — New, 2 — Good, 3 — Used). */
export type ItemCondition = ApiSchema<"ItemCondition">;

/** Формат обмена (1 — Points, 2 — Direct, 3 — Both). */
export type ExchangeFormat = ApiSchema<"ExchangeFormat">;

// Точки обмена

/** Маркер точки обмена для карты (`GET /api/v1/exchange-points`). */
export type ExchangePointMarkerDto = ApiSchema<"ExchangePointMarkerDto">;

/** Детальная информация о точке обмена (`GET /api/v1/exchange-points/{id}`). */
export type ExchangePointDetailsDto = ApiSchema<"ExchangePointDetailsDto">;

/** Тело запроса обновления точки обмена (`PATCH /api/v1/exchange-points/{id}`). */
export type UpdatePointRequest = ApiSchema<"UpdatePointRequest">;

/** Тело запроса приёмки/выдачи вещей (`.../inventory/accept|issue`). */
export type InventoryOperationRequest = ApiSchema<"InventoryOperationRequest">;

/** Статус точки обмена (1 — Active, 2 — Paused, 3 — Closed). */
export type PointStatus = ApiSchema<"PointStatus">;

// Передачи

/** Передача вещи от одного пользователя другому. */
export type TransferDto = ApiSchema<"TransferDto">;

/** Тело запроса отклика на объявление (`POST /api/v1/listings/{listingId}/respond`). */
export type RespondToListingRequest = ApiSchema<"RespondToListingRequest">;

/** Тело запроса отзыва о передаче (`POST /api/v1/transfers/{id}/reviews`). */
export type ReviewRequest = ApiSchema<"ReviewRequest">;

/** Статус передачи (1 — Created, 2 — InProgress, 3 — Completed, 4 — Cancelled). */
export type TransferStatus = ApiSchema<"TransferStatus">;

// Модерация

/** Тело запроса отклонения объявления (`PATCH .../moderation/listings/{id}/reject`). */
export type RejectListingRequest = ApiSchema<"RejectListingRequest">;

/**
 * Карточка объявления в очереди модерации (`GET /api/v1/moderation/listings`).
 * Ответ пока не описан в Swagger, поэтому структура зафиксирована здесь
 * на основе `ListingCardDto` с дополнительными полями модерации.
 */
export type ModerationListingDto = ListingCardDto & {
  authorName?: string | null;
  moderationComment?: string | null;
};

/** Параметры строки запроса очереди модерации (`GET /api/v1/moderation/listings`). */
export type ModerationListingsParams = ApiQuery<
  "/api/v1/moderation/listings",
  "get"
>;

/** Список объявлений в очереди модерации (`GET /api/v1/moderation/listings`). */
export type ModerationListingsResponse = ModerationListingDto[];

// Избранное

/** Тело запроса добавления в избранное (`POST /api/v1/favorites`). */
export type AddFavoriteRequest = ApiSchema<"AddFavoriteRequest">;

// Медиа

/** Результат загрузки файла (`POST /api/v1/media/upload`). */
export type UploadedMediaDto = ApiSchema<"UploadedMediaDto">;

// Параметры запросов и составные ответы

/** Параметры строки запроса каталога объявлений (`GET /api/v1/listings`). */
export type ListingsParams = ApiQuery<"/api/v1/listings", "get">;

/**
 * Страница объявлений в ответе `GET /api/v1/listings`.
 * Бэкенд отдаёт объект-обёртку с массивом `items`, а не «голый» массив,
 * поэтому тип зафиксирован здесь вручную (ответ не описан в Swagger).
 */
export type PaginatedListingsResponse = {
  /** Format: int32 */
  totalCount?: number;
  /** Format: int32 */
  page?: number;
  /** Format: int32 */
  pageSize?: number;
  /** Format: int32 */
  totalPages?: number;
  items?: ListingCardDto[] | null;
};

/** Список карточек объявлений каталога (`GET /api/v1/listings`). */
export type ListingsResponse = ListingCardDto[];

/** Параметры строки запроса списка точек обмена (`GET /api/v1/exchange-points`). */
export type ExchangePointsParams = ApiQuery<"/api/v1/exchange-points", "get">;

/**
 * Элемент избранного (`GET /api/v1/favorites`, `GET /api/v1/users/me/favorites`).
 * Ответ пока не описан в Swagger, поэтому структура зафиксирована здесь.
 */
export type FavoriteDto = {
  entityType?: string | null;
  /** Format: uuid */
  entityId?: string;
  title?: string | null;
  thumbnailUrl?: string | null;
  /** Format: date-time */
  createdAt?: string;
};

/** Список избранного пользователя. */
export type FavoritesResponse = FavoriteDto[];

// Инфо-модуль (статьи)

/**
 * Карточка статьи для списка инфо-модуля.
 * Ответы `GET /api/v1/articles` пока не описаны в Swagger,
 * поэтому структура зафиксирована здесь.
 */
export type ArticleCardDto = {
  /** Format: uuid */
  id?: string;
  title?: string | null;
  summary?: string | null;
  coverImageUrl?: string | null;
  /** Format: date-time */
  publishedAt?: string | null;
  tags?: string[] | null;
};

/**
 * Детальная статья инфо-модуля (`GET /api/v1/articles/{id}`).
 * Ответы пока не описаны в Swagger, поэтому структура зафиксирована здесь.
 */
export type ArticleDetailsDto = ArticleCardDto & {
  content?: string | null;
  /** Формат контента: "markdown" (по умолчанию) или "text". */
  contentFormat?: string | null;
};

/** Параметры строки запроса списка статей (`GET /api/v1/articles`). */
export type ArticlesParams = {
  SearchQuery?: string;
  Tag?: string;
  Page?: number;
  PageSize?: number;
};

/** Список карточек статей инфо-модуля (`GET /api/v1/articles`). */
export type ArticlesResponse = ArticleCardDto[];
