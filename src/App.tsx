import { AnimatePresence, motion } from "framer-motion";
import { Share2, Stamp } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BottomNav, type AppTab } from "./components/BottomNav";
import { getCoffeStalksStore } from "./db/localStore";
import type { PlaceWithVisits, UpdatePlaceInput } from "./db/types";
import { BookAlbumView } from "./features/album/BookAlbumView";
import { CaptureView, type CaptureSubmitPayload } from "./features/capture/CaptureView";
import { InsightsView } from "./features/insights/InsightsView";
import { MapBookmarkView } from "./features/map/MapBookmarkView";
import { computeStats } from "./features/passport/mockData";
import { PassportView, type DashboardFilter } from "./features/passport/PassportView";
import { PlaceDetailView } from "./features/passport/PlaceDetailView";
import { CollectorCardModal } from "./features/share/CollectorCardModal";
import { pageVariants, SPRING_STAMP } from "./lib/motion";

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>("passport");
  const [filter, setFilter] = useState<DashboardFilter>("all");
  const [places, setPlaces] = useState<PlaceWithVisits[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [revisitPlace, setRevisitPlace] = useState<PlaceWithVisits | null>(null);
  const [sharePlace, setSharePlace] = useState<PlaceWithVisits | null>(null);
  const [celebratedPlaceId, setCelebratedPlaceId] = useState<string | null>(null);

  const refreshData = useCallback(async () => {
    try {
      setLoadError(null);
      const store = await getCoffeStalksStore();
      const rows = await store.listPlacesWithVisits();
      setPlaces(rows);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Gagal memuat data CoffeStalks."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const stats = useMemo(() => computeStats(places), [places]);

  const selectedPlace = useMemo(
    () => places.find((p) => p.id === selectedPlaceId) ?? null,
    [places, selectedPlaceId]
  );

  const celebratedPlace = useMemo(
    () => places.find((p) => p.id === celebratedPlaceId) ?? null,
    [places, celebratedPlaceId]
  );

  const shareSerialNumber = useMemo(() => {
    if (!sharePlace) return 1;
    const idx = places.findIndex((p) => p.id === sharePlace.id);
    return idx >= 0 ? places.length - idx : 1;
  }, [places, sharePlace]);

  const handleTabChange = (tab: AppTab) => {
    setSelectedPlaceId(null);
    if (tab !== "capture") {
      setRevisitPlace(null);
    }
    setActiveTab(tab);
  };

  const handleCaptureSubmit = async (payload: CaptureSubmitPayload) => {
    const store = await getCoffeStalksStore();

    let targetPlaceId = payload.existingPlaceId;
    if (!targetPlaceId) {
      const created = await store.createPlace({
        name: payload.name,
        area: payload.area,
        latitude: payload.latitude,
        longitude: payload.longitude,
        status: payload.status,
      });
      targetPlaceId = created.id;
    }

    if (payload.status === "visited") {
      await store.createVisit({
        placeId: targetPlaceId,
        menuOrdered: payload.menuOrdered ?? null,
        brewMethod: payload.brewMethod ?? null,
        flavorNotes: payload.flavorNotes,
        priceIdr: payload.priceIdr ?? null,
        coffeeRating: payload.coffeeRating ?? null,
        placeRating: payload.placeRating ?? null,
        notes: payload.notes ?? null,
        tags: payload.tags,
        coffeePhotoPath: payload.coffeePhotoPath ?? null,
        interiorPhotoPath: payload.interiorPhotoPath ?? null,
      });
    }

    await refreshData();
    setRevisitPlace(null);
    setSelectedPlaceId(targetPlaceId);
    setActiveTab("passport");
    setCelebratedPlaceId(targetPlaceId);
  };

  const handleUpdatePlace = async (id: string, input: UpdatePlaceInput) => {
    const store = await getCoffeStalksStore();
    await store.updatePlace(id, input);
    await refreshData();
  };

  const handleDeletePlace = async (id: string) => {
    const store = await getCoffeStalksStore();
    await store.deletePlace(id);
    setSelectedPlaceId(null);
    await refreshData();
  };

  const pageKey = selectedPlace ? `detail-${selectedPlace.id}` : activeTab;

  return (
    <div className="paper-canvas min-h-dvh w-full">
      <main className="mx-auto min-h-dvh w-full max-w-[440px] border-x border-[var(--border-linen)]/60 bg-[var(--canvas-cream)] shadow-[0_0_50px_rgba(30,22,18,0.08)]">
        {loadError && (
          <div
            role="alert"
            className="mx-4 mt-4 rounded-2xl border border-[var(--state-danger)]/35 bg-[var(--state-danger)]/10 px-3.5 py-2.5 text-xs text-[var(--state-danger)]"
          >
            {loadError}
          </div>
        )}

        {loading ? (
          <div className="space-y-4 px-4 pt-6 pb-28" aria-busy="true">
            <div className="h-10 w-44 animate-pulse rounded-2xl bg-[var(--surface-parchment)]" />
            <div className="h-64 w-full animate-pulse rounded-[28px] bg-[var(--surface-parchment)]" />
            <div className="h-32 w-full animate-pulse rounded-[22px] bg-[var(--surface-parchment)]" />
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={pageKey}
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              {selectedPlace ? (
                <PlaceDetailView
                  place={selectedPlace}
                  onBack={() => setSelectedPlaceId(null)}
                  onAddRevisit={(place) => {
                    setSelectedPlaceId(null);
                    setRevisitPlace(place);
                    setActiveTab("capture");
                  }}
                  onOpenShareCard={(place) => setSharePlace(place)}
                  onUpdatePlace={handleUpdatePlace}
                  onDeletePlace={handleDeletePlace}
                />
              ) : activeTab === "passport" ? (
                <PassportView
                  places={places}
                  stats={stats}
                  filter={filter}
                  onFilterChange={setFilter}
                  onSelectPlace={(place) => setSelectedPlaceId(place.id)}
                  onOpenShareCard={(place) => setSharePlace(place)}
                  onOpenCapture={() => {
                    setRevisitPlace(null);
                    setActiveTab("capture");
                  }}
                />
              ) : activeTab === "album" ? (
                <BookAlbumView
                  places={places}
                  onSelectPlace={(place) => setSelectedPlaceId(place.id)}
                  onOpenShareCard={(place) => setSharePlace(place)}
                  onOpenCapture={() => {
                    setRevisitPlace(null);
                    setActiveTab("capture");
                  }}
                />
              ) : activeTab === "map" ? (
                <MapBookmarkView
                  places={places}
                  onSelectPlace={(place) => setSelectedPlaceId(place.id)}
                  onOpenShareCard={(place) => setSharePlace(place)}
                  onOpenCapture={() => {
                    setRevisitPlace(null);
                    setActiveTab("capture");
                  }}
                />
              ) : activeTab === "insights" ? (
                <InsightsView
                  places={places}
                  onSelectPlace={(place) => setSelectedPlaceId(place.id)}
                />
              ) : (
                <CaptureView
                  key={revisitPlace?.id ?? "new"}
                  revisitPlace={revisitPlace}
                  onCancelRevisit={() => {
                    setRevisitPlace(null);
                    setActiveTab("passport");
                  }}
                  onSubmit={handleCaptureSubmit}
                />
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      <BottomNav activeTab={activeTab} onChangeTab={handleTabChange} />

      {/* Artistic Stamp Thud Celebration Overlay */}
      <AnimatePresence>
        {celebratedPlace && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1612]/65 p-5 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 1.25, rotate: -6, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={SPRING_STAMP}
              className="w-full max-w-[340px] rounded-[28px] border border-[var(--border-linen)] bg-[var(--canvas-cream)] p-6 text-center shadow-2xl"
            >
              <motion.div
                initial={{ scale: 1.6, rotate: -18 }}
                animate={{ scale: 1, rotate: -4 }}
                transition={{ ...SPRING_STAMP, delay: 0.08 }}
                className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-2 border-dashed border-[var(--accent-terracotta)] bg-[var(--accent-terracotta)]/10 text-[var(--accent-terracotta)]"
              >
                <Stamp className="h-9 w-9" />
              </motion.div>
              <p className="font-mono-meta mt-4 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--accent-terracotta)]">
                STAMPED IN COFFESTALKS
              </p>
              <h2 className="font-display mt-1 text-2xl font-bold text-[var(--ink-espresso)]">
                {celebratedPlace.name}
              </h2>
              <p className="mt-1 text-xs text-[var(--ink-walnut)]">
                Memori baru berhasil dicap ke paspormu. Mau langsung bikin Collector Card?
              </p>

              <div className="mt-5 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = celebratedPlace;
                    setCelebratedPlaceId(null);
                    setSharePlace(target);
                  }}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[var(--brand-forest)] text-xs font-bold text-[var(--canvas-cream)] shadow-sm"
                >
                  <Share2 className="h-4 w-4" />
                  <span>Buat Collector Card</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCelebratedPlaceId(null)}
                  className="min-h-[42px] w-full rounded-full border border-[var(--border-linen)] bg-[var(--surface-elevated)] text-xs font-semibold text-[var(--ink-espresso)]"
                >
                  Lihat Detail Memori
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Collector Card Studio Modal */}
      <AnimatePresence>
        {sharePlace && (
          <CollectorCardModal
            place={sharePlace}
            serialNumber={shareSerialNumber}
            onClose={() => setSharePlace(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
