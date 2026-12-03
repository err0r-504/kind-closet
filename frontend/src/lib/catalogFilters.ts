import type {
  CategoryDto,
  ExchangeFormat,
  ItemCondition,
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

// (1 — New, 2 — Excellent, 3 — Good)
export const conditionOptions: CatalogFilterOption[] = [
  { value: "1", label: "Новое" },
  { value: "2", label: "Отличное" },
  { value: "3", label: "Хорошее" },
];

// (1 — Free, 2 — Points, 3 — Charity)
export const formatOptions: CatalogFilterOption[] = [
  { value: "1", label: "Бесплатно" },
  { value: "2", label: "По балльной системе" },
  { value: "3", label: "На благотворительной основе" },
];

// (1 — Give, 2 — Seek, 3 — Lend, 4 — Borrow)
export const postTypeOptions: CatalogFilterOption[] = [
  { value: "1", label: "Отдам" },
  { value: "2", label: "Ищу" },
  { value: "3", label: "Одолжу" },
  { value: "4", label: "Возьму" },
];

export const sortOptions: { value: CatalogSort; label: string }[] = [
  { value: "newest", label: "Сначала новые" },
  { value: "oldest", label: "Сначала старые" },
  { value: "popular", label: "Популярные" },
];

function toLabelMap(options: CatalogFilterOption[]): Record<number, string> {
  return options.reduce<Record<number, string>>((acc, option) => {
    const value = Number(option.value);

    if (Number.isFinite(value)) {
      acc[value] = option.label;
    }

    return acc;
  }, {});
}

const itemConditionLabels = toLabelMap(conditionOptions);
const exchangeFormatLabels = toLabelMap(formatOptions);
const postTypeLabels = toLabelMap(postTypeOptions);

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

function parseNumericList(values: string[]): number[] {
  return values
    .map((value) => parseNumberParam(value))
    .filter((value): value is number => value !== undefined);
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

  const exchangeFormats = parseNumericList(filters.format);
  if (exchangeFormats.length > 0) {
    params.ExchangeFormat = exchangeFormats as ExchangeFormat[];
  }

  const postTypes = parseNumericList(filters.postType);
  if (postTypes.length > 0) {
    params.PostType = postTypes as PostType[];
  }

  const conditions = parseNumericList(filters.condition);
  if (conditions.length > 0) {
    params.Condition = conditions as ItemCondition[];
  }

  return params;
}
