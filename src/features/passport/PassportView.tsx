import { Coffee, Compass, Plus, Sparkles, Star } from "lucide-react";
import appIconUrl from "../../assets/images/app-icon.png";
import emptyPassportArt from "../../assets/images/empty-passport.jpg";
import watermarkUrl from "../../assets/vectors/watermark-pattern.svg";
import { ResolvedImage } from "../../components/ResolvedImage";
import type { PassportStats, PlaceStatus, PlaceWithVisits } from "../../db/types";
import { StampCard } from "./StampCard";

export type DashboardFilter = "all" | PlaceStatus | "favorite";

interface PassportViewProps {
  places: PlaceWithVisits[];
  stats: PassportStats;
  filter: DashboardFilter;
  onFilterChange: (next: DashboardFilter) => void;
  onSelectPlace: (place: PlaceWithVisits) => void;
  onOpenCapture: () => void;
}

function getMilestone(visitedCount: number): {
  title: string;
  target: number;
  percent: number;
} {
  if (visitedCount < 5) {
    return {
      title: "First Sip Explorer",
      target: 5,
      percent: Math.min(100, Math.round((visitedCount / 5) * 100)),
    };
  }
  if (visitedCount < 15) {
    return {
      title: "Roastery Explorer",
      target: 15,
      percent: Math.min(100, Math.round((visitedCount / 15) * 100)),
    };
  }
  return {
    title: "Master Coffee Stalker",
    target: 30,
    percent: Math.min(100, Math.round((visitedCount / 30) * 100)),
  };
}

export function PassportView({
  places,
  stats,
  filter,
  onFilterChange,
  onSelectPlace,
  onOpenCapture,
}: PassportViewProps) {
  const milestone = getMilestone(stats.visitedPlaces);

  const recentMemories = places
    .filter((p) => p.status === "visited" && p.latestVisit)
    .slice(0, 6);

  const visiblePlaces = places.filter((p) => {
    if (filter === "all") return true;
    if (filter === "favorite") return (p.averageRating ?? 0) >= 4.5;
    return p.status === filter;
  });

  return (
    <section className="animate-soft-reveal px-4 pt-5 pb-28">
      {/* Top Brand Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <img
            src={appIconUrl}
            alt="CoffeStalks"
            className="h-9 w-9 rounded-xl object-cover shadow-sm"
          />
          <div>
            <p className="font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--ink-walnut)]">
              COFFEE PASSPORT &amp; GALLERY
            </p>
            <h1 className="font-display text-xl font-bold leading-tight text-[var(--ink-espresso)]">
              CoffeStalks
            </h1>
          </div>
        </div>

        <span className="font-mono-meta rounded-full border border-[var(--border-linen)] bg-[var(--surface-elevated)] px-2.5 py-1 text-[10px] font-semibold text-[var(--brand-forest)]">
          NO. CS-2026
        </span>
      </div>

      {/* Roastery Forest Hero Card */}
      <header
        className="relative mt-4 overflow-hidden rounded-[22px] bg-[var(--brand-forest)] p-4 text-[var(--canvas-cream)] shadow-[0_10px_28px_rgba(30,63,50,0.22)]"
        style={{
          backgroundImage: `url("${watermarkUrl}")`,
          backgroundSize: "180px 180px",
        }}
      >
        <div className="relative z-10">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-editorial-italic text-sm text-[#DCE7E0]">
                Jejak seduhan &amp; memori ruang kopi
              </p>
              <h2 className="font-display mt-0.5 text-xl font-bold tracking-tight">
                {milestone.title}
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/12 px-2.5 py-1 font-mono-meta text-[11px] font-semibold text-[#F6E4C5]">
              <Sparkles className="h-3 w-3 text-[var(--accent-crema)]" />
              {stats.visitedPlaces}/{milestone.target}
            </span>
          </div>

          {/* Progress Bar */}
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-[var(--accent-crema)] transition-all duration-300"
              style={{ width: `${milestone.percent}%` }}
            />
          </div>

          {/* 3-Column Stats */}
          <div className="mt-4 grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-white/10 px-2.5 py-2 text-center backdrop-blur-xs">
              <p className="font-mono-meta text-lg font-bold text-white">
                {stats.visitedPlaces}
              </p>
              <p className="text-[11px] text-[#D7E4DC]">Spot</p>
            </div>
            <div className="rounded-xl bg-white/10 px-2.5 py-2 text-center backdrop-blur-xs">
              <p className="font-mono-meta text-lg font-bold text-[#F3D19C]">
                {stats.uniqueAreas}
              </p>
              <p className="text-[11px] text-[#D7E4DC]">Area/Kota</p>
            </div>
            <div className="rounded-xl bg-white/10 px-2.5 py-2 text-center backdrop-blur-xs">
              <p className="font-mono-meta text-lg font-bold text-white">
                {stats.totalStamps}
              </p>
              <p className="text-[11px] text-[#D7E4DC]">Total Cap</p>
            </div>
          </div>
        </div>
      </header>

      {/* Horizontal Recent Memories Strip */}
      {recentMemories.length > 0 && (
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-mono-meta text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-walnut)]">
              Memori Terbaru
            </h2>
            <span className="text-[11px] text-[var(--ink-walnut)]">
              Geser →
            </span>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-1">
            {recentMemories.map((place) => (
              <button
                key={place.id}
                type="button"
                onClick={() => onSelectPlace(place)}
                className="group w-[136px] shrink-0 overflow-hidden rounded-2xl border border-[var(--border-linen)] bg-[var(--surface-elevated)] p-1.5 text-left shadow-xs transition-transform active:scale-[0.98]"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[var(--surface-parchment)]">
                  <ResolvedImage
                    path={place.latestVisit?.coffeePhotoPath}
                    alt={place.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    fallback={
                      <div className="flex h-full w-full items-center justify-center text-[var(--ink-walnut)]">
                        <Coffee className="h-5 w-5 opacity-60" />
                      </div>
                    }
                  />
                  {place.averageRating !== null && (
                    <span className="font-mono-meta absolute right-1.5 bottom-1.5 inline-flex items-center gap-0.5 rounded-full bg-[#231A15]/80 px-1.5 py-0.5 text-[10px] font-semibold text-[#FAF7F0]">
                      <Star className="h-2.5 w-2.5 fill-[var(--accent-crema)] text-[var(--accent-crema)]" />
                      {place.averageRating.toFixed(1)}
                    </span>
                  )}
                </div>
                <p className="font-display mt-1.5 truncate px-1 text-xs font-semibold text-[var(--ink-espresso)]">
                  {place.name}
                </p>
                <p className="truncate px-1 text-[10px] text-[var(--ink-walnut)]">
                  {place.latestVisit?.menuOrdered ?? place.area}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Filter Pills */}
      <div className="mt-5 flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { key: "all", label: "Semua" },
            { key: "visited", label: "Dicap" },
            { key: "wishlist", label: "Wishlist" },
            { key: "favorite", label: "Favorit 4.5+" },
          ] as const
        ).map((item) => {
          const active = filter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onFilterChange(item.key)}
              className={`min-h-[38px] shrink-0 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                active
                  ? "border-[var(--brand-forest)] bg-[var(--brand-forest)] text-[var(--canvas-cream)]"
                  : "border-[var(--border-linen)] bg-[var(--surface-elevated)] text-[var(--ink-walnut)] hover:text-[var(--ink-espresso)]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Stamp Grid or Explicit Empty State */}
      {visiblePlaces.length === 0 ? (
        <div className="mt-5 flex flex-col items-center rounded-2xl border border-dashed border-[var(--border-linen)] bg-[var(--surface-elevated)] px-5 py-7 text-center">
          <div className="w-36 overflow-hidden rounded-2xl border border-[var(--border-linen)] bg-[var(--canvas-cream)] shadow-xs">
            <img
              src={emptyPassportArt}
              alt="Ilustrasi paspor kopi CoffeStalks"
              className="aspect-[4/5] w-full object-cover"
            />
          </div>
          <h3 className="font-display mt-4 text-lg font-semibold text-[var(--ink-espresso)]">
            {filter === "all"
              ? "Halaman Paspor Masih Kosong"
              : "Belum Ada Spot di Filter Ini"}
          </h3>
          <p className="mt-1.5 max-w-[260px] text-sm text-[var(--ink-walnut)]">
            Yuk tandai coffee shop pertamamu, simpan foto kopi &amp; suasananya,
            lalu koleksi stempelnya.
          </p>
          <button
            type="button"
            onClick={onOpenCapture}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--accent-terracotta)] px-5 py-2.5 text-sm font-semibold text-[var(--canvas-cream)] shadow-sm active:scale-[0.98]"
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

      {/* Subtle footer note */}
      <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-[var(--ink-walnut)]">
        <Compass className="h-3.5 w-3.5" />
        <span>CoffeStalks · Tersimpan 100% offline di perangkatmu</span>
      </div>
    </section>
  );
}
