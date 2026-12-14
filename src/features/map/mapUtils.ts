import type { PlaceStatus, PlaceWithVisits } from "../../db/types";

export const DEFAULT_MAP_CENTER = {
  latitude: -7.5755,
  longitude: 110.8243,
  zoom: 12,
} as const;

export type MapFilter = "all" | PlaceStatus;

export interface MapBounds {
  west: number;
  south: number;
  east: number;
  north: number;
}

export function filterPlacesByStatus(
  places: PlaceWithVisits[],
  filter: MapFilter
): PlaceWithVisits[] {
  if (filter === "all") return places;
  return places.filter((place) => place.status === filter);
}

export function computeMapBounds(places: PlaceWithVisits[]): MapBounds | null {
  if (places.length === 0) return null;

  let west = Infinity;
  let east = -Infinity;
  let south = Infinity;
  let north = -Infinity;

  for (const place of places) {
    if (!Number.isFinite(place.latitude) || !Number.isFinite(place.longitude)) {
      continue;
    }
    if (place.longitude < west) west = place.longitude;
    if (place.longitude > east) east = place.longitude;
    if (place.latitude < south) south = place.latitude;
    if (place.latitude > north) north = place.latitude;
  }

  if (!Number.isFinite(west) || !Number.isFinite(south)) {
    return null;
  }

  return { west, south, east, north };
}

export function formatCoordinates(latitude: number, longitude: number): string {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return "--, --";
  }
  return `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
}

export function detectWebGLSupport(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false });
    return Boolean(gl);
  } catch {
    return false;
  }
}
