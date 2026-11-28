import {
  catalogParamNames,
  parseNumberParam,
  type CatalogFilterOption,
} from "@/lib/catalogFilters";
import type {
  ExchangeFormat,
  ExchangePointsParams,
  PointStatus,
} from "@/types/api-aliases";

export const mapParamNames = {
  ...catalogParamNames,
  status: "status",
  point: "point",
} as const;

export const pointStatusOptions: CatalogFilterOption[] = [
  { value: "1", label: "Активен" },
  { value: "2", label: "На паузе" },
  { value: "3", label: "Закрыт" },
];

const pointStatusLabels: Record<number, string> = {
  1: "Активен",
  2: "На паузе",
  3: "Закрыт",
};

export function pointStatusLabel(value?: number): string | undefined {
  return value === undefined ? undefined : pointStatusLabels[value];
}

export type MapFilterValues = {
  category: string | null;
  city: string;
  format: string | null;
  status: string | null;
};

export function buildExchangePointsQuery(
  filters: MapFilterValues,
  categoryId?: number,
): NonNullable<ExchangePointsParams> {
  const params: NonNullable<ExchangePointsParams> = {};

  const city = filters.city.trim();
  if (city) {
    params.City = city;
  }

  if (categoryId !== undefined) {
    params.CategoryId = categoryId;
  }

  const format = parseNumberParam(filters.format);
  if (format !== undefined) {
    params.ExchangeFormat = format as ExchangeFormat;
  }

  const status = parseNumberParam(filters.status);
  if (status !== undefined) {
    params.Status = status as PointStatus;
  }

  return params;
}

export function countActiveMapFilters(filters: MapFilterValues): number {
  return [
    filters.category,
    filters.city.trim(),
    filters.format,
    filters.status,
  ].filter(Boolean).length;
}