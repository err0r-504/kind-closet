export type MapCoordinates = [longitude: number, latitude: number];

export const DEFAULT_CITY = "Москва";
export const DEFAULT_MAP_ZOOM = 11;
export const SELECTED_POINT_ZOOM = 15;
export const LOCATION_ZOOM = 14;

const CITY_CENTERS: Record<string, MapCoordinates> = {
  москва: [37.6173, 55.7558],
  пенза: [45.0, 53.1959],
  тверь: [35.9006, 56.8587],
  череповец: [37.9096, 59.1269],
  петрозаводск: [34.3469, 61.7891],
};

export function resolveCityCenter(city?: string | null): MapCoordinates {
  const normalized = city?.trim().toLowerCase();

  if (normalized && CITY_CENTERS[normalized]) {
    return CITY_CENTERS[normalized];
  }

  return (
    CITY_CENTERS[normalized ?? ""] ?? CITY_CENTERS[DEFAULT_CITY.toLowerCase()]
  );
}

const SIMULATED_COORDINATE_RADIUS = 0.02;

function hashSeed(value: string): number {
  let hash = 2166136261;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
}

export type ListingCoordinatesInput = {
  latitude?: number | null;
  longitude?: number | null;
  city?: string | null;
  seed?: string | null;
};

export function resolveListingCoordinates({
  latitude,
  longitude,
  city,
  seed,
}: ListingCoordinatesInput): MapCoordinates {
  const realCoordinates = toMapCoordinates(latitude, longitude);

  if (realCoordinates) {
    return realCoordinates;
  }

  const [baseLongitude, baseLatitude] = resolveCityCenter(city);
  const hash = hashSeed(seed ?? city ?? DEFAULT_CITY);
  const latitudeRatio = (hash & 0xffff) / 0xffff - 0.5;
  const longitudeRatio = ((hash >>> 16) & 0xffff) / 0xffff - 0.5;

  return [
    Number(
      (
        baseLongitude +
        longitudeRatio * 2 * SIMULATED_COORDINATE_RADIUS
      ).toFixed(6),
    ),
    Number(
      (baseLatitude + latitudeRatio * 2 * SIMULATED_COORDINATE_RADIUS).toFixed(
        6,
      ),
    ),
  ];
}

export function toMapCoordinates(
  latitude?: number | null,
  longitude?: number | null,
): MapCoordinates | null {
  if (
    latitude === undefined ||
    latitude === null ||
    longitude === undefined ||
    longitude === null ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return null;
  }

  return [longitude, latitude];
}
