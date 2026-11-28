export type YandexMapsApi = typeof ymaps3;

const API_KEY = import.meta.env.VITE_YANDEX_MAPS_API_KEY?.trim() ?? "";
const SCRIPT_ID = "yandex-maps-jsapi-3";
const SCRIPT_BASE_URL = "https://api-maps.yandex.ru/v3/";

type YandexMapsWindow = Window & { ymaps3?: YandexMapsApi };

let apiPromise: Promise<YandexMapsApi | null> | null = null;

export function getYandexMapsApiKey(): string | null {
  return API_KEY || null;
}

export function isYandexMapsConfigured(): boolean {
  return API_KEY.length > 0;
}

export function loadYandexMaps(): Promise<YandexMapsApi | null> {
  if (!API_KEY) {
    return Promise.resolve(null);
  }

  apiPromise ??= loadYandexMapsScript();

  return apiPromise;
}

async function loadYandexMapsScript(): Promise<YandexMapsApi | null> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return null;
  }

  const runtimeWindow = window as YandexMapsWindow;

  if (runtimeWindow.ymaps3) {
    return waitForReady(runtimeWindow.ymaps3);
  }

  await injectScript();

  if (!runtimeWindow.ymaps3) {
    return null;
  }

  return waitForReady(runtimeWindow.ymaps3);
}

async function waitForReady(api: YandexMapsApi): Promise<YandexMapsApi | null> {
  try {
    await api.ready;

    return api;
  } catch {
    return null;
  }
}

function injectScript(): Promise<void> {
  return new Promise((resolve) => {
    const existing = document.getElementById(
      SCRIPT_ID,
    ) as HTMLScriptElement | null;

    if (existing) {
      if ((window as YandexMapsWindow).ymaps3) {
        resolve();
        return;
      }

      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => resolve(), { once: true });
      return;
    }

    const script = document.createElement("script");
    const params = new URLSearchParams({
      apikey: API_KEY,
      lang: "ru_RU",
    });

    script.id = SCRIPT_ID;
    script.src = `${SCRIPT_BASE_URL}?${params.toString()}`;
    script.async = true;
    script.addEventListener("load", () => resolve(), { once: true });
    script.addEventListener("error", () => resolve(), { once: true });

    document.head.appendChild(script);
  });
}
