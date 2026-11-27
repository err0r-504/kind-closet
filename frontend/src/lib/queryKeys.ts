import type {
  ExchangePointsParams,
  ListingsParams,
  TransferStatus,
} from "@/types/api-aliases";

export const queryKeys = {
  listings: {
    all: () => ["listings"] as const,
    list: (params?: ListingsParams) =>
      ["listings", "list", params ?? {}] as const,
    detail: (id: string) => ["listings", "detail", id] as const,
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
  users: {
    all: () => ["users"] as const,
    me: () => ["users", "me"] as const,
    transfers: (status?: TransferStatus) =>
      ["users", "me", "transfers", status ?? "all"] as const,
    favorites: () => ["users", "me", "favorites"] as const,
  },
} as const;
