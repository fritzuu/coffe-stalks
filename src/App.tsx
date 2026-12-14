import { MapPin, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { BottomNav, type AppTab } from "./components/BottomNav";
import type { PlaceStatus, PlaceWithVisits } from "./db/types";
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
          <section className="px-4 pt-6 pb-28">
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[var(--accent-visited)]">
                <MapPin className="h-6 w-6" />
              </div>
              <p className="font-mono-meta mt-3 text-[11px] uppercase tracking-[0.16em] text-[var(--ink-secondary)]">
                FASE 3 · PREVIEW SLOT
              </p>
              <h2 className="font-display mt-1 text-xl font-bold text-[var(--ink-primary)]">
                Peta Bookmark MapLibre
              </h2>
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                Peta interaktif OpenFreeMap dengan pin Visited & Wishlist akan
                diaktifkan segera setelah Design Snapshot disetujui.
              </p>
            </div>
          </section>
        ) : (
          <section className="px-4 pt-6 pb-28">
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[var(--accent-visited)]">
                <Sparkles className="h-6 w-6" />
              </div>
              <p className="font-mono-meta mt-3 text-[11px] uppercase tracking-[0.16em] text-[var(--ink-secondary)]">
                FASE 3–4 · PREVIEW SLOT
              </p>
              <h2 className="font-display mt-1 text-xl font-bold text-[var(--ink-primary)]">
                Form Cap Passport
              </h2>
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                Location Picker (Auto-Detect GPS + Manual Pinpoint) dan 2 slot
                foto kopi & interior akan diaktifkan di fase berikutnya.
              </p>
            </div>
          </section>
        )}
      </main>

      <BottomNav activeTab={activeTab} onChangeTab={handleTabChange} />
    </div>
  );
}
