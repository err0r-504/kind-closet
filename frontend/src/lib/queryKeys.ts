import type {
  ArticlesParams,
  ExchangePointsParams,
  ListingsParams,
  ModerationListingsParams,
  TransferStatus,
} from "@/types/api-aliases";

export const queryKeys = {
  listings: {
    all: () => ["listings"] as const,
    list: (params?: ListingsParams) =>
      ["listings", "list", params ?? {}] as const,
    detail: (id: string) => ["listings", "detail", id] as const,
  },
  articles: {
    all: () => ["articles"] as const,
    list: (params?: ArticlesParams) =>
      ["articles", "list", params ?? {}] as const,
    detail: (id: string) => ["articles", "detail", id] as const,
  },
  categories: {
    all: () => ["categories"] as const,
  },
  favorites: {
    all: () => ["favorites"] as const,
  },
  exchangePoints: {
    all: () => ["exchangePoints"] as const,
    list: (params?: ExchangePointsParams) =>
      ["exchangePoints", "list", params ?? {}] as const,
    detail: (id: string) => ["exchangePoints", "detail", id] as const,
  },
  transfers: {
    all: () => ["transfers"] as const,
    detail: (id: string) => ["transfers", "detail", id] as const,
  },
  moderation: {
    all: () => ["moderation"] as const,
    listings: (params?: ModerationListingsParams) =>
      ["moderation", "listings", params ?? {}] as const,
  },
  users: {
    all: () => ["users"] as const,
    me: () => ["users", "me"] as const,
    transfers: (status?: TransferStatus) =>
      ["users", "me", "transfers", status ?? "all"] as const,
    transfersAll: () => ["users", "me", "transfers"] as const,
    favorites: () => ["users", "me", "favorites"] as const,
    publicProfile: (id: string) => ["users", "public", id] as const,
  },
} as const;
