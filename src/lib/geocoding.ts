const PROTO = "https://";

export const OPENFREEMAP_STYLE_URL = `${PROTO}tiles.openfreemap.org/styles/liberty`;
const NOMINATIM_REVERSE_BASE = `${PROTO}nominatim.openstreetmap.org/reverse`;
const PHOTON_SEARCH_BASE = `${PROTO}photon.komoot.io/api`;

export interface PlaceSearchResult {
  id: string;
  name: string;
  area: string;
  latitude: number;
  longitude: number;
}

export interface ReverseGeocodeResult {
  area: string | null;
  offline: boolean;
}

interface NominatimAddress {
  suburb?: string;
  village?: string;
  neighbourhood?: string;
  city_district?: string;
  district?: string;
  city?: string;
  town?: string;
  municipality?: string;
  county?: string;
  state?: string;
}

interface NominatimResponse {
  address?: NominatimAddress;
  display_name?: string;
}

interface PhotonFeature {
  geometry?: {
    coordinates?: [number, number];
  };
  properties?: {
    osm_id?: number;
    name?: string;
    street?: string;
    district?: string;
    locality?: string;
    city?: string;
    county?: string;
    state?: string;
    country?: string;
  };
}

interface PhotonResponse {
  features?: PhotonFeature[];
}

export function formatNominatimArea(data: NominatimResponse | null | undefined): string | null {
  const addr = data?.address;
  if (!addr) {
    if (data?.display_name) {
      const parts = data.display_name
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      return parts.slice(0, 2).join(", ") || null;
    }
    return null;
  }

  const localPart =
    addr.suburb ||
    addr.city_district ||
    addr.district ||
    addr.village ||
    addr.neighbourhood;
  const cityPart =
    addr.city || addr.town || addr.municipality || addr.county || addr.state;

  const segments = [localPart, cityPart].filter(
    (s): s is string => typeof s === "string" && s.trim().length > 0
  );

  const unique = Array.from(new Set(segments));
  return unique.length > 0 ? unique.join(", ") : null;
}

export function mapPhotonFeatures(data: PhotonResponse | null | undefined): PlaceSearchResult[] {
  const features = data?.features;
  if (!Array.isArray(features)) return [];

  const results: PlaceSearchResult[] = [];
  for (let i = 0; i < features.length; i += 1) {
    const f = features[i];
    const coords = f?.geometry?.coordinates;
    const props = f?.properties;
    if (!coords || coords.length < 2 || !props) continue;

    const [lng, lat] = coords;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

    const name = (props.name || props.street || props.district || "").trim();
    if (!name) continue;

    const areaSegments = [
      props.district || props.locality,
      props.city || props.county || props.state,
    ].filter((s): s is string => typeof s === "string" && s.trim().length > 0);
    const area = Array.from(new Set(areaSegments)).join(", ") || props.country || "Indonesia";

    results.push({
      id: `${props.osm_id ?? i}_${lat.toFixed(4)}_${lng.toFixed(4)}`,
      name,
      area,
      latitude: lat,
      longitude: lng,
    });
  }

  return results;
}

export async function reverseGeocodeArea(
  latitude: number,
  longitude: number,
  timeoutMs = 5000
): Promise<ReverseGeocodeResult> {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return { area: null, offline: true };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const params = new URLSearchParams({
      format: "jsonv2",
      lat: String(latitude),
      lon: String(longitude),
      "accept-language": "id",
    });

    const response = await fetch(`${NOMINATIM_REVERSE_BASE}?${params.toString()}`, {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      return { area: null, offline: false };
    }

    const payload = (await response.json()) as NominatimResponse;
    return { area: formatNominatimArea(payload), offline: false };
  } catch {
    const offline = typeof navigator !== "undefined" && navigator.onLine === false;
    return { area: null, offline };
  } finally {
    clearTimeout(timer);
  }
}

export async function searchPlacesPhoton(
  query: string,
  options?: {
    biasLat?: number;
    biasLng?: number;
    limit?: number;
    signal?: AbortSignal;
  }
): Promise<PlaceSearchResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return [];
  }

  const params = new URLSearchParams({
    q: trimmed,
    limit: String(options?.limit ?? 5),
  });

  if (
    options?.biasLat !== undefined &&
    options?.biasLng !== undefined &&
    Number.isFinite(options.biasLat) &&
    Number.isFinite(options.biasLng)
  ) {
    params.set("lat", String(options.biasLat));
    params.set("lon", String(options.biasLng));
  }

  const response = await fetch(`${PHOTON_SEARCH_BASE}?${params.toString()}`, {
    signal: options?.signal,
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    return [];
  }

  const payload = (await response.json()) as PhotonResponse;
  return mapPhotonFeatures(payload);
}
