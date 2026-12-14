import {
  Crosshair,
  GpsFix,
  MagnifyingGlass,
  MapPin,
  SpinnerGap,
  WifiSlash,
} from "@phosphor-icons/react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import {
  OPENFREEMAP_STYLE_URL,
  reverseGeocodeArea,
  searchPlacesPhoton,
  type PlaceSearchResult,
} from "../../lib/geocoding";
import { detectCurrentLocation, GeolocationError } from "../../lib/geolocation";
import {
  DEFAULT_MAP_CENTER,
  detectWebGLSupport,
  formatCoordinates,
} from "../map/mapUtils";

export type LocationMode = "auto" | "manual";

export interface PickedLocation {
  latitude: number;
  longitude: number;
  area: string;
  suggestedName?: string;
}

interface LocationPickerProps {
  value: PickedLocation;
  onChange: (next: PickedLocation) => void;
}

export function LocationPicker({ value, onChange }: LocationPickerProps) {
  const [mode, setMode] = useState<LocationMode>("manual");
  const [gpsStatus, setGpsStatus] = useState<"idle" | "locating" | "error" | "success">("idle");
  const [gpsMessage, setGpsMessage] = useState<string | null>(null);
  const [geocodingArea, setGeocodingArea] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<PlaceSearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  const [mapAvailable, setMapAvailable] = useState(true);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === "undefined" ? true : navigator.onLine
  );

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const latestValueRef = useRef(value);
  latestValueRef.current = value;

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Initialize interactive crosshair MapLibre map
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    if (!isOnline || !detectWebGLSupport()) {
      setMapAvailable(false);
      return;
    }

    setMapAvailable(true);
    let map: maplibregl.Map | null = null;

    try {
      map = new maplibregl.Map({
        container,
        style: OPENFREEMAP_STYLE_URL,
        center: [
          value.longitude || DEFAULT_MAP_CENTER.longitude,
          value.latitude || DEFAULT_MAP_CENTER.latitude,
        ],
        zoom: 15,
        attributionControl: false,
      });

      map.on("moveend", () => {
        if (!map) return;
        const center = map.getCenter();
        const prev = latestValueRef.current;
        if (
          Math.abs(center.lat - prev.latitude) > 0.00001 ||
          Math.abs(center.lng - prev.longitude) > 0.00001
        ) {
          onChange({
            ...prev,
            latitude: Number(center.lat.toFixed(6)),
            longitude: Number(center.lng.toFixed(6)),
          });
        }
      });

      map.on("error", () => {
        setMapAvailable(false);
      });

      mapRef.current = map;
    } catch {
      setMapAvailable(false);
    }

    return () => {
      if (map) map.remove();
      mapRef.current = null;
    };
    // Intentionally initialize once per online state toggle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline]);

  // Debounced Photon search
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2 || !isOnline) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const hits = await searchPlacesPhoton(trimmed, {
          biasLat: latestValueRef.current.latitude,
          biasLng: latestValueRef.current.longitude,
          limit: 5,
          signal: controller.signal,
        });
        setSearchResults(hits);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, isOnline]);

  const fillAreaFromCoords = async (lat: number, lng: number) => {
    setGeocodingArea(true);
    const res = await reverseGeocodeArea(lat, lng);
    setGeocodingArea(false);

    if (res.area) {
      onChange({
        ...latestValueRef.current,
        latitude: Number(lat.toFixed(6)),
        longitude: Number(lng.toFixed(6)),
        area: res.area,
      });
      return;
    }

    if (res.offline) {
      setGpsMessage("Sedang offline — koordinat tersimpan, silakan ketik nama area manual.");
    }
  };

  const handleAutoDetect = async () => {
    setMode("auto");
    setGpsStatus("locating");
    setGpsMessage("Mencari kunci lokasi GPS...");

    try {
      const coords = await detectCurrentLocation(10000);
      const lat = Number(coords.latitude.toFixed(6));
      const lng = Number(coords.longitude.toFixed(6));

      onChange({
        ...latestValueRef.current,
        latitude: lat,
        longitude: lng,
      });

      if (mapRef.current) {
        mapRef.current.flyTo({
          center: [lng, lat],
          zoom: 16,
          duration: 450,
        });
      }

      setGpsStatus("success");
      setGpsMessage("Lokasi ditemukan. Mengambil nama area...");
      await fillAreaFromCoords(lat, lng);
      setGpsMessage("Lokasi GPS terkunci.");
    } catch (err) {
      const message =
        err instanceof GeolocationError
          ? err.message
          : "Gagal mengambil GPS. Silakan geser pin manual di peta.";
      setGpsStatus("error");
      setGpsMessage(message);
      // Graceful fallback to manual pinpoint mode
      setMode("manual");
    }
  };

  const handleSelectSearchResult = (item: PlaceSearchResult) => {
    const lat = Number(item.latitude.toFixed(6));
    const lng = Number(item.longitude.toFixed(6));

    onChange({
      latitude: lat,
      longitude: lng,
      area: item.area,
      suggestedName: item.name,
    });

    if (mapRef.current) {
      mapRef.current.flyTo({
        center: [lng, lat],
        zoom: 16,
        duration: 400,
      });
    }

    setSearchQuery("");
    setSearchResults([]);
    setMode("manual");
  };

  return (
    <div className="space-y-3">
      {/* Mode Switcher: Auto-Detect vs Manual Pinpoint */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={handleAutoDetect}
          disabled={gpsStatus === "locating"}
          className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-colors ${
            mode === "auto"
              ? "border-[var(--accent-visited)] bg-[var(--accent-visited)] text-[var(--bg-canvas)]"
              : "border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]"
          }`}
        >
          {gpsStatus === "locating" ? (
            <SpinnerGap size={16} className="animate-spin" />
          ) : (
            <GpsFix size={16} weight="duotone" />
          )}
          <span>Saya di Sini</span>
        </button>

        <button
          type="button"
          onClick={() => setMode("manual")}
          className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-colors ${
            mode === "manual"
              ? "border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-canvas)]"
              : "border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]"
          }`}
        >
          <Crosshair size={16} weight="duotone" />
          <span>Manual Pinpoint</span>
        </button>
      </div>

      {/* Status / Error Banner */}
      {gpsMessage && (
        <div
          role="status"
          className={`rounded-xl border px-3 py-2 text-xs ${
            gpsStatus === "error"
              ? "border-[var(--state-danger)]/35 bg-[var(--state-danger)]/10 text-[var(--state-danger)]"
              : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
          }`}
        >
          {gpsMessage}
        </div>
      )}

      {/* Photon Search Input (Manual mode helper) */}
      <div className="relative">
        <div className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3">
          <MagnifyingGlass size={16} className="shrink-0 text-[var(--ink-secondary)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isOnline
                ? "Cari nama coffee shop / jalan (Photon)..."
                : "Offline — pencarian alamat tidak aktif"
            }
            disabled={!isOnline}
            className="min-h-[44px] w-full bg-transparent text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/70 focus:outline-none disabled:opacity-60"
            aria-label="Cari lokasi di peta"
          />
          {searching && (
            <SpinnerGap size={16} className="shrink-0 animate-spin text-[var(--ink-secondary)]" />
          )}
        </div>

        {searchResults.length > 0 && (
          <ul className="absolute right-0 left-0 z-30 mt-1 max-h-52 overflow-y-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] shadow-lg">
            {searchResults.map((item) => (
              <li key={item.id} className="border-b border-[var(--border-hairline)]/60 last:border-b-0">
                <button
                  type="button"
                  onClick={() => handleSelectSearchResult(item)}
                  className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left hover:bg-[var(--bg-surface)]"
                >
                  <MapPin size={16} weight="duotone" className="mt-0.5 shrink-0 text-[var(--accent-visited)]" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--ink-primary)]">
                      {item.name}
                    </p>
                    <p className="truncate text-[11px] text-[var(--ink-secondary)]">
                      {item.area}
                    </p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Interactive Crosshair Map OR Offline/Fallback Coordinate Editor */}
      {mapAvailable ? (
        <div className="relative h-[240px] w-full overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <div ref={mapContainerRef} className="h-full w-full" />

          {/* Fixed Center Crosshair (Ojol-style pinpoint) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
          >
            <div className="-mt-6 flex flex-col items-center">
              <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[var(--bg-canvas)] bg-[var(--accent-visited)] text-[var(--bg-canvas)] shadow-md">
                <MapPin size={16} weight="fill" />
              </div>
              <span className="mt-1 h-2 w-2 rounded-full bg-[var(--ink-primary)]/40" />
            </div>
          </div>

          <div className="pointer-events-none absolute right-2 bottom-2 left-2 z-10 flex items-center justify-between gap-2">
            <span className="font-mono-meta rounded-lg bg-[var(--ink-primary)]/85 px-2.5 py-1 text-[11px] text-[var(--bg-canvas)]">
              {formatCoordinates(value.latitude, value.longitude)}
            </span>

            <button
              type="button"
              onClick={() => fillAreaFromCoords(value.latitude, value.longitude)}
              disabled={geocodingArea || !isOnline}
              className="pointer-events-auto inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)]/95 px-2.5 text-[11px] font-semibold text-[var(--ink-primary)] shadow-sm disabled:opacity-60"
            >
              {geocodingArea ? (
                <SpinnerGap size={13} className="animate-spin" />
              ) : (
                <Crosshair size={13} weight="duotone" className="text-[var(--accent-visited)]" />
              )}
              <span>Deteksi Area</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-start gap-2">
            <WifiSlash size={16} weight="duotone" className="mt-0.5 shrink-0 text-[var(--accent-visited)]" />
            <p className="text-xs text-[var(--ink-secondary)]">
              Peta geser tidak tersedia (offline atau tanpa WebGL). Kamu tetap
              bisa memasukkan koordinat secara manual di bawah ini.
            </p>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <label className="block">
              <span className="font-mono-meta text-[11px] text-[var(--ink-secondary)]">
                Latitude
              </span>
              <input
                type="number"
                step="0.0001"
                value={value.latitude}
                onChange={(e) => {
                  const parsed = Number.parseFloat(e.target.value);
                  if (Number.isFinite(parsed)) {
                    onChange({ ...value, latitude: parsed });
                  }
                }}
                className="font-mono-meta mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--ink-primary)]"
              />
            </label>
            <label className="block">
              <span className="font-mono-meta text-[11px] text-[var(--ink-secondary)]">
                Longitude
              </span>
              <input
                type="number"
                step="0.0001"
                value={value.longitude}
                onChange={(e) => {
                  const parsed = Number.parseFloat(e.target.value);
                  if (Number.isFinite(parsed)) {
                    onChange({ ...value, longitude: parsed });
                  }
                }}
                className="font-mono-meta mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--ink-primary)]"
              />
            </label>
          </div>
        </div>
      )}

      {/* Editable Area Field */}
      <label className="block">
        <span className="text-xs font-semibold text-[var(--ink-primary)]">
          Area / Kota
        </span>
        <input
          type="text"
          value={value.area}
          onChange={(e) => onChange({ ...value, area: e.target.value })}
          placeholder="Contoh: Pasar Kliwon, Surakarta"
          className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/70 focus:border-[var(--accent-visited)] focus:outline-none"
        />
      </label>
    </div>
  );
}
