import { AnimatePresence, motion } from "framer-motion";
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
import { SPRING_SHEET, SPRING_SNAPPY } from "../../lib/motion";
import { resolvePhotoSrc } from "../../lib/photo";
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

function createPhotoPinElement(
  place: PlaceWithVisits,
  isSelected: boolean,
  photoUrl: string | null
): HTMLButtonElement {
  const isWishlist = place.status === "wishlist";
  const size = isSelected ? 46 : 38;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.setAttribute("aria-label", `Pin ${place.name}`);
  btn.className = "kopi-map-pin";
  btn.style.width = `${size}px`;
  btn.style.height = `${size}px`;
  btn.style.borderRadius = "9999px";
  btn.style.border = isSelected
    ? "3px solid #1E1612"
    : `3px solid ${isWishlist ? "#1E3F32" : "#B84A39"}`;
  btn.style.backgroundColor = isWishlist ? "#1E3F32" : "#B84A39";
  btn.style.boxShadow = isSelected
    ? "0 10px 24px rgba(30, 22, 18, 0.42)"
    : "0 4px 14px rgba(30, 22, 18, 0.28)";
  btn.style.display = "flex";
  btn.style.alignItems = "center";
  btn.style.justifyContent = "center";
  btn.style.overflow = "hidden";
  btn.style.cursor = "pointer";
  btn.style.transition = "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)";
  btn.style.transform = isSelected ? "scale(1.12)" : "scale(1)";

  if (photoUrl && !isWishlist) {
    const img = document.createElement("img");
    img.src = photoUrl;
    img.alt = "";
    img.style.width = "100%";
    img.style.height = "100%";
    img.style.objectFit = "cover";
    btn.appendChild(img);
  } else {
    const dot = document.createElement("span");
    dot.style.width = isSelected ? "12px" : "9px";
    dot.style.height = isSelected ? "12px" : "9px";
    dot.style.borderRadius = "9999px";
    dot.style.backgroundColor = "#FAF7F0";
    btn.appendChild(dot);
  }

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
  const [resolvedThumbnails, setResolvedThumbnails] = useState<Record<string, string | null>>({});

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
    let active = true;
    Promise.all(
      places.map(async (p) => {
        const resolved = await resolvePhotoSrc(p.latestVisit?.coffeePhotoPath);
        return [p.id, resolved] as const;
      })
    ).then((entries) => {
      if (!active) return;
      const mapObj: Record<string, string | null> = {};
      for (const [id, url] of entries) mapObj[id] = url;
      setResolvedThumbnails(mapObj);
    });
    return () => {
      active = false;
    };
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
      for (const marker of markersRef.current) marker.remove();
      markersRef.current = [];
      if (map) map.remove();
      mapRef.current = null;
    };
  }, [isOnline]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    for (const marker of markersRef.current) marker.remove();
    markersRef.current = [];

    for (const place of filteredPlaces) {
      const thumb = resolvedThumbnails[place.id] ?? null;
      const el = createPhotoPinElement(place, place.id === activePlaceId, thumb);
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        setActivePlaceId(place.id);
        map.flyTo({
          center: [place.longitude, place.latitude],
          zoom: Math.max(map.getZoom(), 14),
          duration: 420,
        });
      });

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([place.longitude, place.latitude])
        .addTo(map);
      markersRef.current.push(marker);
    }
  }, [filteredPlaces, activePlaceId, resolvedThumbnails]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || filteredPlaces.length === 0) return;

    if (filteredPlaces.length === 1) {
      const only = filteredPlaces[0];
      if (only) {
        map.flyTo({
          center: [only.longitude, only.latitude],
          zoom: 14,
          duration: 380,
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
        { padding: { top: 96, bottom: 180, left: 44, right: 44 }, duration: 420 }
      );
    }
  }, [filteredPlaces, mapReady]);

  const handleFitAll = () => {
    const map = mapRef.current;
    if (!map || filteredPlaces.length === 0) return;
    const bounds = computeMapBounds(filteredPlaces);
    if (!bounds) return;

    if (filteredPlaces.length === 1) {
      map.flyTo({ center: [bounds.west, bounds.south], zoom: 14, duration: 360 });
      return;
    }

    map.fitBounds(
      [
        [bounds.west, bounds.south],
        [bounds.east, bounds.north],
      ],
      { padding: { top: 96, bottom: 180, left: 44, right: 44 }, duration: 420 }
    );
  };

  return (
    <section
      className="relative flex h-dvh min-h-[600px] w-full flex-col overflow-hidden bg-[var(--surface-parchment)]"
      aria-label="Peta Bookmark Coffee Shop"
    >
      {/* Floating Filter Chips */}
      <div className="pointer-events-none absolute top-4 right-3 left-3 z-20 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto inline-flex rounded-full border border-[var(--border-linen)] bg-[var(--surface-elevated)]/92 p-1 shadow-md backdrop-blur-xl">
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
                className={`relative min-h-[34px] rounded-full px-3 text-[11px] font-semibold transition-colors ${
                  active ? "text-[var(--canvas-cream)]" : "text-[var(--ink-walnut)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="map-filter-pill"
                    transition={SPRING_SNAPPY}
                    className={`absolute inset-0 rounded-full ${
                      chip.key === "wishlist"
                        ? "bg-[var(--brand-forest)]"
                        : "bg-[var(--ink-espresso)]"
                    }`}
                  />
                )}
                <span className="relative z-10">{chip.label}</span>
              </button>
            );
          })}
        </div>

        {mapReady && filteredPlaces.length > 0 && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={handleFitAll}
            className="pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-linen)] bg-[var(--surface-elevated)]/92 text-[var(--ink-espresso)] shadow-md backdrop-blur-xl"
            aria-label="Tampilkan semua pin di peta"
          >
            <Compass className="h-4 w-4" />
          </motion.button>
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
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[var(--surface-parchment)]/80">
          <div className="rounded-full border border-[var(--border-linen)] bg-[var(--surface-elevated)] px-4 py-2 text-xs font-semibold text-[var(--ink-walnut)] shadow-sm">
            Memuat peta OpenFreeMap...
          </div>
        </div>
      )}

      {/* Offline / Map Fallback Panel */}
      {mapError && (
        <div className="absolute inset-x-3 top-18 bottom-24 z-10 flex flex-col overflow-hidden rounded-[24px] border border-[var(--border-linen)] bg-[var(--canvas-cream)]/95 p-4 shadow-md backdrop-blur-md">
          <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-linen)] bg-[var(--surface-parchment)] p-3">
            <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-terracotta)]" />
            <div>
              <p className="text-xs font-bold text-[var(--ink-espresso)]">
                Mode Peta Cadangan
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-walnut)]">{mapError}</p>
            </div>
          </div>

          <div className="mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
            {filteredPlaces.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--ink-walnut)]">
                Belum ada lokasi pada filter ini.
              </p>
            ) : (
              filteredPlaces.map((place) => (
                <button
                  key={place.id}
                  type="button"
                  onClick={() => setActivePlaceId(place.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3 text-left transition-colors ${
                    activePlaceId === place.id
                      ? "border-[var(--accent-terracotta)] bg-[var(--surface-elevated)]"
                      : "border-[var(--border-linen)] bg-[var(--surface-elevated)]/85"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-display truncate text-sm font-bold text-[var(--ink-espresso)]">
                      {place.name}
                    </p>
                    <p className="truncate text-xs text-[var(--ink-walnut)]">
                      {place.area}
                    </p>
                    <p className="font-mono-meta mt-0.5 text-[10px] text-[var(--ink-walnut)]">
                      {formatCoordinates(place.latitude, place.longitude)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      place.status === "wishlist"
                        ? "bg-[var(--brand-forest)]/15 text-[var(--brand-forest)]"
                        : "bg-[var(--accent-terracotta)]/15 text-[var(--accent-terracotta)]"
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

      {/* Empty Map Banner */}
      {filteredPlaces.length === 0 && !mapError && (
        <div className="absolute inset-x-4 bottom-24 z-20 rounded-[24px] border border-[var(--border-linen)] bg-[var(--surface-elevated)]/95 p-4 text-center shadow-lg backdrop-blur-md">
          <p className="font-display text-base font-bold text-[var(--ink-espresso)]">
            Belum ada pin di kategori ini
          </p>
          <p className="mt-1 text-xs text-[var(--ink-walnut)]">
            Tandai coffee shop pertamamu agar muncul di peta paspor.
          </p>
          <button
            type="button"
            onClick={onOpenCapture}
            className="mt-3 inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[var(--accent-terracotta)] px-5 text-xs font-bold text-[var(--canvas-cream)]"
          >
            <Plus className="h-4 w-4" />
            Tambah Pin Pertama
          </button>
        </div>
      )}

      {/* Framer Motion Spring Bottom Sheet Preview */}
      <AnimatePresence>
        {activePlace && (
          <motion.div
            key={activePlace.id}
            role="dialog"
            aria-label={`Preview ${activePlace.name}`}
            initial={{ y: 80, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 80, opacity: 0, scale: 0.96 }}
            transition={SPRING_SHEET}
            className="absolute inset-x-3 bottom-24 z-30 rounded-[26px] border border-[var(--border-linen)] bg-[var(--surface-elevated)]/96 p-4 shadow-[0_18px_40px_-10px_rgba(30,22,18,0.32)] backdrop-blur-xl"
          >
            <div className="flex items-start gap-3">
              <div className="h-18 w-18 shrink-0 overflow-hidden rounded-2xl border border-[var(--border-linen)] bg-[var(--surface-parchment)]">
                <ResolvedImage
                  path={activePlace.latestVisit?.coffeePhotoPath}
                  alt={`Foto kopi ${activePlace.name}`}
                  className="h-full w-full object-cover"
                  fallback={
                    <div className="flex h-full w-full items-center justify-center text-[var(--ink-walnut)]">
                      {activePlace.status === "wishlist" ? (
                        <Bookmark className="h-5 w-5 text-[var(--brand-forest)]" />
                      ) : (
                        <Coffee className="h-5 w-5 text-[var(--accent-terracotta)]" />
                      )}
                    </div>
                  }
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display truncate text-lg font-bold text-[var(--ink-espresso)]">
                    {activePlace.name}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActivePlaceId(null)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--ink-walnut)] hover:bg-[var(--surface-parchment)]"
                    aria-label="Tutup preview pin"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-[var(--ink-walnut)]">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--accent-terracotta)]" />
                  <span className="truncate">{activePlace.area}</span>
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      activePlace.status === "wishlist"
                        ? "bg-[var(--brand-forest)]/12 text-[var(--brand-forest)]"
                        : "bg-[var(--accent-terracotta)]/12 text-[var(--accent-terracotta)]"
                    }`}
                  >
                    {activePlace.status === "wishlist"
                      ? "Wishlist"
                      : `${activePlace.visitCount}x Dicap`}
                  </span>
                  {activePlace.averageRating !== null && (
                    <span className="font-mono-meta inline-flex items-center gap-1 text-xs font-bold text-[var(--ink-espresso)]">
                      <Star className="h-3 w-3 fill-[var(--accent-crema)] text-[var(--accent-crema)]" />
                      {activePlace.averageRating.toFixed(1)}
                    </span>
                  )}
                  {activePlace.latestVisit?.brewMethod && (
                    <span className="font-mono-meta text-[10px] text-[var(--ink-walnut)]">
                      · {activePlace.latestVisit.brewMethod}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-3.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onSelectPlace(activePlace)}
                className="flex min-h-[44px] items-center justify-center rounded-full bg-[var(--ink-espresso)] px-3 text-xs font-bold text-[var(--canvas-cream)] active:scale-95"
              >
                Buka Memori
              </button>
              <button
                type="button"
                onClick={() => onOpenShareCard(activePlace)}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[var(--brand-forest)] px-3 text-xs font-bold text-[var(--canvas-cream)] active:scale-95"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>Kartu Share</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
