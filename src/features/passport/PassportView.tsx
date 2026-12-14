import { BookOpen, Coffee, Compass, Plus } from "lucide-react";
import type { PassportStats, PlaceStatus, PlaceWithVisits } from "../../db/types";
import { StampCard } from "./StampCard";

interface PassportViewProps {
  places: PlaceWithVisits[];
  stats: PassportStats;
  filter: "all" | PlaceStatus;
  onFilterChange: (next: "all" | PlaceStatus) => void;
  onSelectPlace: (place: PlaceWithVisits) => void;
  onOpenCapture: () => void;
  showEmptyPreview?: boolean;
  onToggleEmptyPreview?: () => void;
}

export function PassportView({
  places,
  stats,
  filter,
  onFilterChange,
  onSelectPlace,
  onOpenCapture,
  showEmptyPreview = false,
  onToggleEmptyPreview,
}: PassportViewProps) {
  const visiblePlaces = showEmptyPreview
    ? []
    : filter === "all"
      ? places
      : places.filter((p) => p.status === filter);

  return (
    <section className="px-4 pt-5 pb-28">
      {/* Passport Book Header */}
      <header className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 shadow-[0_2px_0_rgba(36,26,21,0.05)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono-meta text-[11px] uppercase tracking-[0.18em] text-[var(--ink-secondary)]">
              PASPOR KOPI · NO. KP-2026
            </p>
            <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
              Buku Stempel
            </h1>
          </div>

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--accent-visited)]">
            <BookOpen className="h-5 w-5" />
          </div>
        </div>

        {/* Stats Strip */}
        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-dashed border-[var(--border-hairline)] pt-3.5">
          <div className="rounded-xl bg-[var(--bg-elevated)] px-2.5 py-2 text-center">
            <p className="font-mono-meta text-lg font-semibold text-[var(--accent-visited)]">
              {showEmptyPreview ? 0 : stats.visitedPlaces}
            </p>
            <p className="text-[11px] text-[var(--ink-secondary)]">Tempat</p>
          </div>
          <div className="rounded-xl bg-[var(--bg-elevated)] px-2.5 py-2 text-center">
            <p className="font-mono-meta text-lg font-semibold text-[var(--accent-highlight)]">
              {showEmptyPreview ? 0 : stats.uniqueAreas}
            </p>
            <p className="text-[11px] text-[var(--ink-secondary)]">Area/Kota</p>
          </div>
          <div className="rounded-xl bg-[var(--bg-elevated)] px-2.5 py-2 text-center">
            <p className="font-mono-meta text-lg font-semibold text-[var(--ink-primary)]">
              {showEmptyPreview ? 0 : stats.totalStamps}
            </p>
            <p className="text-[11px] text-[var(--ink-secondary)]">Total Cap</p>
          </div>
        </div>
      </header>

      {/* Filter Bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1">
          {(
            [
              { key: "all", label: "Semua" },
              { key: "visited", label: "Dicap" },
              { key: "wishlist", label: "Wishlist" },
            ] as const
          ).map((item) => {
            const active = filter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onFilterChange(item.key)}
                className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[var(--ink-primary)] text-[var(--bg-canvas)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {onToggleEmptyPreview && (
          <button
            type="button"
            onClick={onToggleEmptyPreview}
            className="font-mono-meta min-h-[36px] rounded-lg border border-dashed border-[var(--border-hairline)] px-2.5 text-[11px] text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)]"
          >
            {showEmptyPreview ? "Tampilkan Contoh" : "Cek Empty State"}
          </button>
        )}
      </div>

      {/* Stamp Grid or Explicit Empty State */}
      {visiblePlaces.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-6 py-10 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-dashed border-[var(--accent-visited)]/50 bg-[var(--bg-surface)] text-[var(--accent-visited)]">
            <Coffee className="h-7 w-7" />
          </div>
          <h2 className="font-display mt-4 text-lg font-semibold text-[var(--ink-primary)]">
            Halaman Paspor Masih Kosong
          </h2>
          <p className="mt-1.5 max-w-[260px] text-sm text-[var(--ink-secondary)]">
            Belum ada cap. Yuk tandai kopi pertamamu dan simpan foto suasananya.
          </p>
          <button
            type="button"
            onClick={onOpenCapture}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-visited)] px-5 py-2.5 text-sm font-semibold text-[var(--bg-canvas)] shadow-sm active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            Cap Kopi Pertama
          </button>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3">
          {visiblePlaces.map((place, index) => (
            <StampCard
              key={place.id}
              place={place}
              index={index}
              onSelect={onSelectPlace}
            />
          ))}
        </div>
      )}

      {/* Subtle footer stamp note */}
      <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-[var(--ink-secondary)]">
        <Compass className="h-3.5 w-3.5" />
        <span>Tersimpan 100% lokal di perangkatmu</span>
      </div>
    </section>
  );
}
