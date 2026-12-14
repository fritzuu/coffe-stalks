import {
  Bookmark,
  Coffee,
  Compass,
  MapPin,
  Plus,
  Share2,
  Star,
  WifiOff,
  X,
} from "lucide-react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { ResolvedImage } from "../../components/ResolvedImage";
import type { PlaceWithVisits } from "../../db/types";
import { OPENFREEMAP_STYLE_URL } from "../../lib/geocoding";
import {
  computeMapBounds,
  DEFAULT_MAP_CENTER,
  detectWebGLSupport,
  filterPlacesByStatus,
  formatCoordinates,
  type MapFilter,
} from "./mapUtils";

interface MapBookmarkViewProps {
  places: PlaceWithVisits[];
  onSelectPlace: (place: PlaceWithVisits) => void;
  onOpenShareCard: (place: PlaceWithVisits) => void;
  onOpenCapture: () => void;
}

function createPinElement(place: PlaceWithVisits, isSelected: boolean): HTMLButtonElement {
  const isWishlist = place.status === "wishlist";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.setAttribute("aria-label", `Pin ${place.name}`);
  btn.className = "kopi-map-pin";
  btn.style.width = isSelected ? "36px" : "30px";
  btn.style.height = isSelected ? "36px" : "30px";
  btn.style.borderRadius = "9999px";
  btn.style.border = isSelected ? "3px solid #241A15" : "2.5px solid #FAF6EE";
  btn.style.backgroundColor = isWishlist ? "#4F6D4F" : "#B84A39";
  btn.style.boxShadow = isSelected
    ? "0 6px 16px rgba(36, 26, 21, 0.35)"
    : "0 3px 10px rgba(36, 26, 21, 0.25)";
  btn.style.display = "flex";
  btn.style.alignItems = "center";
  btn.style.justifyContent = "center";
  btn.style.cursor = "pointer";
  btn.style.transition = "transform 150ms ease";

  const innerDot = document.createElement("span");
  innerDot.style.width = isSelected ? "10px" : "8px";
  innerDot.style.height = isSelected ? "10px" : "8px";
  innerDot.style.borderRadius = "9999px";
  innerDot.style.backgroundColor = "#FAF6EE";
  btn.appendChild(innerDot);

  return btn;
}

export function MapBookmarkView({
  places,
  onSelectPlace,
  onOpenShareCard,
  onOpenCapture,
}: MapBookmarkViewProps) {
  const [filter, setFilter] = useState<MapFilter>("all");
  const [activePlaceId, setActivePlaceId] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === "undefined" ? true : navigator.onLine
  );
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);

  const filteredPlaces = useMemo(
    () => filterPlacesByStatus(places, filter),
    [places, filter]
  );

  const activePlace = useMemo(
    () => filteredPlaces.find((p) => p.id === activePlaceId) ?? null,
    [filteredPlaces, activePlaceId]
  );

  const counts = useMemo(() => {
    const visited = places.filter((p) => p.status === "visited").length;
    const wishlist = places.filter((p) => p.status === "wishlist").length;
    return { all: places.length, visited, wishlist };
  }, [places]);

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

  // Initialize MapLibre instance
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    if (!isOnline) {
      setMapReady(false);
      setMapError("Perangkat sedang offline. Menampilkan daftar pin lokal.");
      return;
    }

    if (!detectWebGLSupport()) {
      setMapReady(false);
      setMapError("WebGL tidak tersedia di perangkat ini. Menampilkan daftar pin lokal.");
      return;
    }

    setMapError(null);
    setMapReady(false);

    let map: maplibregl.Map | null = null;
    try {
      map = new maplibregl.Map({
        container,
        style: OPENFREEMAP_STYLE_URL,
        center: [DEFAULT_MAP_CENTER.longitude, DEFAULT_MAP_CENTER.latitude],
        zoom: DEFAULT_MAP_CENTER.zoom,
        attributionControl: false,
      });

      map.addControl(
        new maplibregl.AttributionControl({ compact: true }),
        "bottom-right"
      );

      map.on("load", () => {
        setMapReady(true);
        setMapError(null);
      });

      map.on("error", () => {
        setMapError(
          "Tile peta OpenFreeMap belum bisa dimuat. Kamu tetap bisa memilih coffee shop dari daftar di bawah."
        );
      });

      mapRef.current = map;
    } catch {
      setMapError("Gagal menginisialisasi peta. Menampilkan daftar pin lokal.");
    }

    return () => {
      for (const marker of markersRef.current) {
        marker.remove();
      }
      markersRef.current = [];
      if (map) {
        map.remove();
      }
      mapRef.current = null;
    };
  }, [isOnline]);

  // Sync markers and fit bounds when filteredPlaces or activePlaceId changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    for (const marker of markersRef.current) {
      marker.remove();
    }
    markersRef.current = [];

    for (const place of filteredPlaces) {
      const el = createPinElement(place, place.id === activePlaceId);
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        setActivePlaceId(place.id);
        map.flyTo({
          center: [place.longitude, place.latitude],
          zoom: Math.max(map.getZoom(), 14),
          duration: 380,
        });
      });

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([place.longitude, place.latitude])
        .addTo(map);
      markersRef.current.push(marker);
    }
  }, [filteredPlaces, activePlaceId]);

  // Fit bounds when filter changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || filteredPlaces.length === 0) return;

    if (filteredPlaces.length === 1) {
      const only = filteredPlaces[0];
      if (only) {
        map.flyTo({
          center: [only.longitude, only.latitude],
          zoom: 14,
          duration: 350,
        });
      }
      return;
    }

    const bounds = computeMapBounds(filteredPlaces);
    if (bounds) {
      map.fitBounds(
        [
          [bounds.west, bounds.south],
          [bounds.east, bounds.north],
        ],
        { padding: { top: 88, bottom: 140, left: 40, right: 40 }, duration: 400 }
      );
    }
  }, [filteredPlaces, mapReady]);

  const handleFitAll = () => {
    const map = mapRef.current;
    if (!map || filteredPlaces.length === 0) return;
    const bounds = computeMapBounds(filteredPlaces);
    if (!bounds) return;

    if (filteredPlaces.length === 1) {
      map.flyTo({
        center: [bounds.west, bounds.south],
        zoom: 14,
        duration: 350,
      });
      return;
    }

    map.fitBounds(
      [
        [bounds.west, bounds.south],
        [bounds.east, bounds.north],
      ],
      { padding: { top: 88, bottom: 140, left: 40, right: 40 }, duration: 400 }
    );
  };

  return (
    <section
      className="relative flex h-[calc(100dvh-72px)] min-h-[560px] w-full flex-col overflow-hidden bg-[var(--bg-surface)]"
      aria-label="Peta Bookmark Coffee Shop"
    >
      {/* Floating Filter Chips */}
      <div className="pointer-events-none absolute top-3 right-3 left-3 z-20 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto inline-flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]/95 p-1 shadow-sm backdrop-blur-md">
          {(
            [
              { key: "all", label: `Semua (${counts.all})` },
              { key: "visited", label: `Dicap (${counts.visited})` },
              { key: "wishlist", label: `Wishlist (${counts.wishlist})` },
            ] as const
          ).map((chip) => {
            const active = filter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => {
                  setFilter(chip.key);
                  setActivePlaceId(null);
                }}
                className={`min-h-[36px] rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                  active
                    ? chip.key === "wishlist"
                      ? "bg-[var(--accent-wishlist)] text-[var(--bg-canvas)]"
                      : "bg-[var(--ink-primary)] text-[var(--bg-canvas)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {mapReady && filteredPlaces.length > 0 && (
          <button
            type="button"
            onClick={handleFitAll}
            className="pointer-events-auto inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]/95 text-[var(--ink-primary)] shadow-sm backdrop-blur-md active:scale-95"
            aria-label="Tampilkan semua pin di peta"
            title="Tampilkan semua pin"
          >
            <Compass className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Map Canvas */}
      <div
        ref={mapContainerRef}
        className="h-full w-full flex-1"
        onClick={() => setActivePlaceId(null)}
      />

      {/* Loading Indicator */}
      {!mapReady && !mapError && isOnline && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[var(--bg-surface)]/80">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-2.5 text-xs font-medium text-[var(--ink-secondary)] shadow-sm">
            Memuat peta OpenFreeMap...
          </div>
        </div>
      )}

      {/* Offline / Map Fallback Panel */}
      {mapError && (
        <div className="absolute inset-x-3 top-16 bottom-6 z-10 flex flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/95 p-4 shadow-md backdrop-blur-sm">
          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
            <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-visited)]" />
            <div>
              <p className="text-xs font-semibold text-[var(--ink-primary)]">
                Mode Peta Cadangan
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                {mapError}
              </p>
            </div>
          </div>

          <div className="mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
            {filteredPlaces.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--ink-secondary)]">
                Belum ada lokasi pada filter ini.
              </p>
            ) : (
              filteredPlaces.map((place) => (
                <button
                  key={place.id}
                  type="button"
                  onClick={() => setActivePlaceId(place.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors ${
                    activePlaceId === place.id
                      ? "border-[var(--accent-visited)] bg-[var(--bg-elevated)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-elevated)]/80 hover:bg-[var(--bg-elevated)]"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-display truncate text-sm font-semibold text-[var(--ink-primary)]">
                      {place.name}
                    </p>
                    <p className="truncate text-xs text-[var(--ink-secondary)]">
                      {place.area}
                    </p>
                    <p className="font-mono-meta mt-0.5 text-[10px] text-[var(--ink-secondary)]">
                      {formatCoordinates(place.latitude, place.longitude)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      place.status === "wishlist"
                        ? "bg-[var(--accent-wishlist)]/15 text-[var(--accent-wishlist)]"
                        : "bg-[var(--accent-visited)]/15 text-[var(--accent-visited)]"
                    }`}
                  >
                    {place.status === "wishlist" ? "Wishlist" : "Dicap"}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Empty Map Banner (non-intrusive) */}
      {filteredPlaces.length === 0 && !mapError && (
        <div className="absolute inset-x-4 bottom-6 z-20 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)]/95 p-4 text-center shadow-lg backdrop-blur-md">
          <p className="font-display text-base font-semibold text-[var(--ink-primary)]">
            Belum ada pin di kategori ini
          </p>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Tandai coffee shop pertamamu agar muncul di peta paspor.
          </p>
          <button
            type="button"
            onClick={onOpenCapture}
            className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--accent-visited)] px-4 text-xs font-semibold text-[var(--bg-canvas)]"
          >
            <Plus className="h-4 w-4" />
            Tambah Pin Pertama
          </button>
        </div>
      )}

      {/* Pin Preview Bottom Sheet */}
      {activePlace && (
        <div
          role="dialog"
          aria-label={`Preview ${activePlace.name}`}
          className="absolute inset-x-3 bottom-4 z-30 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 shadow-[0_10px_30px_rgba(36,26,21,0.2)]"
        >
          <div className="flex items-start gap-3">
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
              <ResolvedImage
                path={activePlace.latestVisit?.coffeePhotoPath}
                alt={`Foto kopi ${activePlace.name}`}
                className="h-full w-full object-cover"
                fallback={
                  <div className="flex h-full w-full items-center justify-center text-[var(--ink-secondary)]">
                    {activePlace.status === "wishlist" ? (
                      <Bookmark className="h-5 w-5 text-[var(--accent-wishlist)]" />
                    ) : (
                      <Coffee className="h-5 w-5 text-[var(--accent-visited)]" />
                    )}
                  </div>
                }
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display truncate text-base font-bold text-[var(--ink-primary)]">
                  {activePlace.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setActivePlaceId(null)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)]"
                  aria-label="Tutup preview pin"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-[var(--ink-secondary)]">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--accent-visited)]" />
                <span className="truncate">{activePlace.area}</span>
              </p>

              <div className="mt-2 flex items-center gap-2">
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    activePlace.status === "wishlist"
                      ? "bg-[var(--accent-wishlist)]/15 text-[var(--accent-wishlist)]"
                      : "bg-[var(--accent-visited)]/15 text-[var(--accent-visited)]"
                  }`}
                >
                  {activePlace.status === "wishlist"
                    ? "Wishlist"
                    : `${activePlace.visitCount}x Dicap`}
                </span>
                {activePlace.averageRating !== null && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink-primary)]">
                    <Star className="h-3.5 w-3.5 fill-[var(--accent-highlight)] text-[var(--accent-highlight)]" />
                    {activePlace.averageRating.toFixed(1)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onSelectPlace(activePlace)}
              className="flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--ink-primary)] px-3 text-xs font-semibold text-[var(--bg-canvas)] active:scale-[0.99]"
            >
              Buka Memori
            </button>
            <button
              type="button"
              onClick={() => onOpenShareCard(activePlace)}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[var(--brand-forest)] px-3 text-xs font-semibold text-[var(--canvas-cream)] active:scale-[0.99]"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Kartu Share</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
