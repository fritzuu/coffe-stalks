import { useMemo, useState } from "react";
import { BottomNav, type AppTab } from "./components/BottomNav";
import type { PlaceStatus, PlaceWithVisits } from "./db/types";
import { CaptureView } from "./features/capture/CaptureView";
import { MapBookmarkView } from "./features/map/MapBookmarkView";
import { computeStats, SNAPSHOT_PLACES } from "./features/passport/mockData";
import { PassportView } from "./features/passport/PassportView";
import { PlaceDetailView } from "./features/passport/PlaceDetailView";

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>("passport");
  const [filter, setFilter] = useState<"all" | PlaceStatus>("all");
  const [selectedPlace, setSelectedPlace] = useState<PlaceWithVisits | null>(null);
  const [showEmptyPreview, setShowEmptyPreview] = useState(false);

  const stats = useMemo(() => computeStats(SNAPSHOT_PLACES), []);

  const handleTabChange = (tab: AppTab) => {
    setSelectedPlace(null);
    setActiveTab(tab);
  };

  return (
    <div className="paper-canvas min-h-dvh w-full">
      <main className="mx-auto min-h-dvh w-full max-w-[440px] border-x border-[var(--border-hairline)]/60 bg-[var(--bg-canvas)]/90 shadow-[0_0_40px_rgba(36,26,21,0.06)]">
        {selectedPlace ? (
          <PlaceDetailView
            place={selectedPlace}
            onBack={() => setSelectedPlace(null)}
            onAddRevisit={() => {
              setSelectedPlace(null);
              setActiveTab("capture");
            }}
          />
        ) : activeTab === "passport" ? (
          <PassportView
            places={SNAPSHOT_PLACES}
            stats={stats}
            filter={filter}
            onFilterChange={setFilter}
            onSelectPlace={(place) => setSelectedPlace(place)}
            onOpenCapture={() => setActiveTab("capture")}
            showEmptyPreview={showEmptyPreview}
            onToggleEmptyPreview={() => setShowEmptyPreview((v) => !v)}
          />
        ) : activeTab === "map" ? (
          <MapBookmarkView
            places={SNAPSHOT_PLACES}
            onSelectPlace={(place) => setSelectedPlace(place)}
            onOpenCapture={() => setActiveTab("capture")}
          />
        ) : (
          <CaptureView />
        )}
      </main>

      <BottomNav activeTab={activeTab} onChangeTab={handleTabChange} />
    </div>
  );
}
