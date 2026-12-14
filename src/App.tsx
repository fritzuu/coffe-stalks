import { useCallback, useEffect, useMemo, useState } from "react";
import { BottomNav, type AppTab } from "./components/BottomNav";
import { getCoffeStalksStore } from "./db/localStore";
import type { PlaceWithVisits, UpdatePlaceInput } from "./db/types";
import { CaptureView, type CaptureSubmitPayload } from "./features/capture/CaptureView";
import { MapBookmarkView } from "./features/map/MapBookmarkView";
import { computeStats } from "./features/passport/mockData";
import { PassportView, type DashboardFilter } from "./features/passport/PassportView";
import { PlaceDetailView } from "./features/passport/PlaceDetailView";
import { CollectorCardModal } from "./features/share/CollectorCardModal";

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>("passport");
  const [filter, setFilter] = useState<DashboardFilter>("all");
  const [places, setPlaces] = useState<PlaceWithVisits[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [revisitPlace, setRevisitPlace] = useState<PlaceWithVisits | null>(null);
  const [sharePlace, setSharePlace] = useState<PlaceWithVisits | null>(null);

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

  return (
    <div className="paper-canvas min-h-dvh w-full">
      <main className="mx-auto min-h-dvh w-full max-w-[440px] border-x border-[var(--border-linen)]/60 bg-[var(--canvas-cream)]/95 shadow-[0_0_40px_rgba(35,26,21,0.06)]">
        {loadError && (
          <div
            role="alert"
            className="mx-4 mt-4 rounded-xl border border-[var(--state-danger)]/35 bg-[var(--state-danger)]/10 px-3.5 py-2.5 text-xs text-[var(--state-danger)]"
          >
            {loadError}
          </div>
        )}

        {loading ? (
          <div className="space-y-4 px-4 pt-6 pb-28" aria-busy="true">
            <div className="h-10 w-44 animate-pulse rounded-xl bg-[var(--surface-parchment)]" />
            <div className="h-44 w-full animate-pulse rounded-2xl bg-[var(--surface-parchment)]" />
            <div className="grid grid-cols-2 gap-3">
              <div className="h-44 animate-pulse rounded-2xl bg-[var(--surface-parchment)]" />
              <div className="h-44 animate-pulse rounded-2xl bg-[var(--surface-parchment)]" />
            </div>
          </div>
        ) : selectedPlace ? (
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
      </main>

      <BottomNav activeTab={activeTab} onChangeTab={handleTabChange} />

      {sharePlace && (
        <CollectorCardModal
          place={sharePlace}
          serialNumber={shareSerialNumber}
          onClose={() => setSharePlace(null)}
        />
      )}
    </div>
  );
}
