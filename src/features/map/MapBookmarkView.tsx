import {
  ArrowSquareOut,
  BookmarkSimple,
  BookOpenText,
  Coffee,
  Compass,
  MapPin,
  Plus,
  Star,
  WifiSlash,
  X,
} from "@phosphor-icons/react";
import { AnimatePresence, motion } from "framer-motion";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { ResolvedImage } from "../../components/ResolvedImage";
import type { PlaceWithVisits } from "../../db/types";
import { OPENFREEMAP_STYLE_URL } from "../../lib/geocoding";
import { SPRING_SHEET } from "../../lib/motion";
import { openGoogleMapsNative, triggerHaptic } from "../../lib/native";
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
    : "0 4px 12px rgba(30, 22, 18, 0.28)";
  btn.style.display = "flex";
  btn.style.alignItems = "center";
  btn.style.justifyContent = "center";
  btn.style.overflow = "hidden";
  btn.style.cursor = "pointer";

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
  onOpenCapture,
}: MapBookmarkViewProps) {
  const [filter, setFilter] = useState<MapFilter>("all");
  const [activePlaceId, setActivePlaceId] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === "undefined" ? true : navigator.onLine
  );
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [resolvedThumbnails, setResolvedThumbnails] = useState<
    Record<string, string | null>
  >({});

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
        triggerHaptic("light");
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
        { padding: { top: 88, bottom: 168, left: 40, right: 40 }, duration: 420 }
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
      { padding: { top: 88, bottom: 168, left: 40, right: 40 }, duration: 420 }
    );
  };

  return (
    <section
      className="relative flex h-dvh min-h-[600px] w-full flex-col overflow-hidden bg-[var(--surface-parchment)]"
      aria-label="Peta Jejak Coffee Shop"
    >
      {/* Solid Paper Map Bar (Zero Frosted Glass) */}
      <div className="pointer-events-none absolute top-4 right-3 left-3 z-20 flex items-center justify-between gap-2">
        <div className="pointer-events-auto inline-flex border border-[var(--border-linen)] bg-[var(--canvas-cream)] shadow-md">
          {(
            [
              { key: "all", label: `Semua (${counts.all})` },
              { key: "visited", label: `Dicap (${counts.visited})` },
              { key: "wishlist", label: `Target (${counts.wishlist})` },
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
                className={`min-h-[38px] px-3 text-xs font-semibold transition-colors ${
                  active
                    ? chip.key === "wishlist"
                      ? "bg-[var(--brand-forest)] text-[var(--canvas-cream)]"
                      : "bg-[var(--ink-espresso)] text-[var(--canvas-cream)]"
                    : "text-[var(--ink-walnut)]"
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
            className="pointer-events-auto flex h-10 w-10 items-center justify-center border border-[var(--border-linen)] bg-[var(--canvas-cream)] text-[var(--ink-espresso)] shadow-md"
            aria-label="Tampilkan semua pin di peta"
          >
            <Compass size={18} weight="duotone" />
          </button>
        )}
      </div>

      {/* Map Canvas */}
      <div
        ref={mapContainerRef}
        className="h-full w-full flex-1"
        onClick={() => setActivePlaceId(null)}
      />

      {!mapReady && !mapError && isOnline && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[var(--surface-parchment)]/85">
          <div className="border border-[var(--border-linen)] bg-[var(--canvas-cream)] px-4 py-2 text-xs font-semibold text-[var(--ink-walnut)] shadow-sm">
            Memuat peta OpenFreeMap...
          </div>
        </div>
      )}

      {/* Offline / Fallback List */}
      {mapError && (
        <div className="absolute inset-x-3 top-18 bottom-20 z-10 flex flex-col overflow-hidden border border-[var(--border-linen)] bg-[var(--canvas-cream)] p-4 shadow-md">
          <div className="flex items-start gap-2.5 border-b border-[var(--border-linen)] pb-3">
            <WifiSlash
              size={18}
              weight="duotone"
              className="mt-0.5 shrink-0 text-[var(--accent-terracotta)]"
            />
            <div>
              <p className="text-xs font-bold text-[var(--ink-espresso)]">
                Mode Peta Cadangan
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-walnut)]">{mapError}</p>
            </div>
          </div>

          <div className="mt-2 flex-1 divide-y divide-[var(--border-linen)] overflow-y-auto">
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
                  className={`flex w-full items-center justify-between gap-3 py-3 text-left ${
                    activePlaceId === place.id ? "bg-[var(--surface-parchment)]/70" : ""
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-display truncate text-sm font-bold text-[var(--ink-espresso)]">
                      {place.name}
                    </p>
                    <p className="truncate text-xs text-[var(--ink-walnut)]">
                      {place.area}
                    </p>
                    <p className="font-mono-meta text-xs text-[var(--ink-walnut)]">
                      {formatCoordinates(place.latitude, place.longitude)}
                    </p>
                  </div>
                  <span
                    className={`font-mono-meta shrink-0 text-xs font-semibold ${
                      place.status === "wishlist"
                        ? "text-[var(--brand-forest)]"
                        : "text-[var(--accent-terracotta)]"
                    }`}
                  >
                    {place.status === "wishlist" ? "Target" : "Dicap"}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {filteredPlaces.length === 0 && !mapError && (
        <div className="absolute inset-x-4 bottom-24 z-20 border border-[var(--border-linen)] bg-[var(--canvas-cream)] p-4 text-center shadow-lg">
          <p className="font-display text-base font-bold text-[var(--ink-espresso)]">
            Belum ada pin di kategori ini
          </p>
          <button
            type="button"
            onClick={onOpenCapture}
            className="mt-3 inline-flex min-h-[42px] items-center gap-1.5 rounded-md bg-[var(--accent-terracotta)] px-5 text-xs font-semibold text-[var(--canvas-cream)]"
          >
            <Plus size={15} weight="bold" />
            <span>Tambah Pin Pertama</span>
          </button>
        </div>
      )}

      {/* Paper Folio Drawer Preview (Jump directly to Book Page or Google Maps) */}
      <AnimatePresence>
        {activePlace && (
          <motion.div
            key={activePlace.id}
            role="dialog"
            aria-label={`Preview ${activePlace.name}`}
            initial={{ y: 72, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 72, opacity: 0 }}
            transition={SPRING_SHEET}
            className="absolute inset-x-3 bottom-20 z-30 border border-[var(--border-linen)] bg-[var(--canvas-cream)] p-4 shadow-[0_16px_36px_-8px_rgba(30,22,18,0.3)]"
          >
            <div className="flex items-start gap-3">
              <div className="h-18 w-18 shrink-0 overflow-hidden border border-[var(--border-linen)] bg-[var(--surface-parchment)]">
                <ResolvedImage
                  path={activePlace.latestVisit?.coffeePhotoPath}
                  alt={activePlace.name}
                  className="h-full w-full object-cover"
                  fallback={
                    <div className="flex h-full w-full items-center justify-center text-[var(--ink-walnut)]">
                      {activePlace.status === "wishlist" ? (
                        <BookmarkSimple
                          size={22}
                          weight="duotone"
                          className="text-[var(--brand-forest)]"
                        />
                      ) : (
                        <Coffee
                          size={22}
                          weight="duotone"
                          className="text-[var(--accent-terracotta)]"
                        />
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
                    className="flex h-8 w-8 shrink-0 items-center justify-center text-[var(--ink-walnut)]"
                    aria-label="Tutup preview pin"
                  >
                    <X size={16} />
                  </button>
                </div>

                <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-[var(--ink-walnut)]">
                  <MapPin size={13} weight="duotone" className="shrink-0" />
                  <span className="truncate">{activePlace.area}</span>
                </p>

                <div className="mt-1.5 flex items-center gap-2 font-mono-meta text-xs text-[var(--ink-espresso)]">
                  <span>
                    {activePlace.status === "wishlist"
                      ? "Wishlist"
                      : `${activePlace.visitCount}x Dicap`}
                  </span>
                  {activePlace.averageRating !== null && (
                    <>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5 font-bold">
                        <Star
                          size={12}
                          weight="fill"
                          className="text-[var(--accent-crema)]"
                        />
                        {activePlace.averageRating.toFixed(1)}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-3.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("flip");
                  onSelectPlace(activePlace);
                }}
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-md bg-[var(--brand-forest)] px-3 text-xs font-semibold text-[var(--canvas-cream)]"
              >
                <BookOpenText size={16} weight="duotone" />
                <span>Buka Halaman</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  openGoogleMapsNative(
                    activePlace.latitude,
                    activePlace.longitude,
                    activePlace.name
                  )
                }
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-md border border-[var(--ink-espresso)]/30 px-3 text-xs font-semibold text-[var(--ink-espresso)]"
              >
                <ArrowSquareOut size={15} weight="duotone" />
                <span>Google Maps</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
