import type {
  CategoryDto,
  ExchangeFormat,
  ListingsParams,
  PostType,
} from "@/types/api-aliases";

export const CATALOG_PAGE_SIZE = 12;

export const catalogParamNames = {
  search: "search",
  category: "category",
  condition: "condition",
  city: "city",
  format: "format",
  postType: "postType",
  page: "page",
  sort: "sort",
} as const;

export type CatalogSort = "newest" | "oldest" | "popular";

export type CatalogFilterOption = {
  value: string;
  label: string;
};

export const conditionOptions: CatalogFilterOption[] = [
  { value: "1", label: "Новое" },
  { value: "2", label: "Б/у (хорошее)" },
  { value: "3", label: "Б/у (отличное)" },
];

export const formatOptions: CatalogFilterOption[] = [
  { value: "1", label: "За баллы" },
  { value: "2", label: "Прямой обмен" },
  { value: "3", label: "Обмен или за баллы" },
];

export const postTypeOptions: CatalogFilterOption[] = [
  { value: "1", label: "Отдам" },
  { value: "2", label: "Обмен" },
  { value: "3", label: "Ищу" },
  { value: "4", label: "Одолжу" },
];

export const sortOptions: { value: CatalogSort; label: string }[] = [
  { value: "newest", label: "Сначала новые" },
  { value: "oldest", label: "Сначала старые" },
  { value: "popular", label: "Популярные" },
];

const itemConditionLabels: Record<number, string> = {
  1: "Новое",
  2: "Б/у (хорошее)",
  3: "Б/у (отличное)",
};

const exchangeFormatLabels: Record<number, string> = {
  1: "За баллы",
  2: "Прямой обмен",
  3: "Обмен или за баллы",
};

const postTypeLabels: Record<number, string> = {
  1: "Отдам",
  2: "Обмен",
  3: "Ищу",
  4: "Одолжу",
};

export function itemConditionLabel(value?: number): string | undefined {
  return value === undefined ? undefined : itemConditionLabels[value];
}

export function exchangeFormatLabel(value?: number): string | undefined {
  return value === undefined ? undefined : exchangeFormatLabels[value];
}

export function postTypeLabel(value?: number): string | undefined {
  return value === undefined ? undefined : postTypeLabels[value];
}

export function parseListParam(value: string | null): string[] {
  if (!value) {
    return [];
  }

  return value.split(",").filter(Boolean);
}

export function serializeListParam(values: string[]): string | null {
  const unique = Array.from(new Set(values.filter(Boolean)));

  return unique.length > 0 ? unique.join(",") : null;
}

export function parseNumberParam(value: string | null): number | undefined {
  if (!value) {
    return undefined;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : undefined;
}

export function buildCategorySlugMap(
  categories: CategoryDto[],
): Map<string, number> {
  const map = new Map<string, number>();

  const walk = (items: CategoryDto[]) => {
    for (const item of items) {
      if (item.slug && item.id !== undefined) {
        map.set(item.slug, item.id);
      }

      if (item.subCategories) {
        walk(item.subCategories);
      }
    }
  };

  walk(categories);

  return map;
}

export function resolveCategoryId(
  value: string | null,
  categorySlugToId?: Map<string, number>,
): number | undefined {
  if (!value) {
    return undefined;
  }

  return parseNumberParam(value) ?? categorySlugToId?.get(value);
}

export function parseSortParam(value: string | null): CatalogSort {
  return sortOptions.some((option) => option.value === value)
    ? (value as CatalogSort)
    : "newest";
}

export function formatPublishedAt(value?: string): string {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export type CatalogFilterValues = {
  search: string;
  category: string | null;
  city: string;
  condition: string[];
  format: string[];
  postType: string[];
  sort: CatalogSort;
};

export function buildListingsQuery(
  filters: CatalogFilterValues,
  categoryId?: number,
): NonNullable<ListingsParams> {
  const params: NonNullable<ListingsParams> = {
    PageSize: CATALOG_PAGE_SIZE,
  };

  const search = filters.search.trim();
  if (search) {
    params.SearchQuery = search;
  }

  const city = filters.city.trim();
  if (city) {
    params.City = city;
  }

  if (categoryId !== undefined) {
    params.CategoryId = categoryId;
  }

  const format = parseNumberParam(filters.format[0] ?? null);
  if (format !== undefined) {
    params.ExchangeFormat = format as ExchangeFormat;
  }

  const postType = parseNumberParam(filters.postType[0] ?? null);
  if (postType !== undefined) {
    params.PostType = postType as PostType;
  }

  return params;
}
