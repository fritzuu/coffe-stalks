import { AnimatePresence, motion } from "framer-motion";
import {
  Bookmark,
  Coffee,
  LayoutGrid,
  MapPin,
  Plus,
  Search,
  Share2,
  Sparkles,
  Stamp,
  Star,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import appIconUrl from "../../assets/images/app-icon.png";
import emptyPassportArt from "../../assets/images/empty-passport.jpg";
import watermarkUrl from "../../assets/vectors/watermark-pattern.svg";
import { ResolvedImage } from "../../components/ResolvedImage";
import type { PassportStats, PlaceStatus, PlaceWithVisits } from "../../db/types";
import {
  EASE_EDITORIAL,
  SPRING_SNAPPY,
  staggerContainer,
  staggerItem,
} from "../../lib/motion";
import { StampCard } from "./StampCard";

export type DashboardFilter = "all" | PlaceStatus | "favorite";
type ViewMode = "editorial" | "stamps";

interface PassportViewProps {
  places: PlaceWithVisits[];
  stats: PassportStats;
  filter: DashboardFilter;
  onFilterChange: (next: DashboardFilter) => void;
  onSelectPlace: (place: PlaceWithVisits) => void;
  onOpenShareCard: (place: PlaceWithVisits) => void;
  onOpenCapture: () => void;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 11) return "Seduhan pagi yang tenang";
  if (hour < 15) return "Jeda kopi di tengah hari";
  if (hour < 19) return "Sore hangat & aroma sangrai";
  return "Catatan malam para penikmat kopi";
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

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function PassportView({
  places,
  stats,
  filter,
  onFilterChange,
  onSelectPlace,
  onOpenShareCard,
  onOpenCapture,
}: PassportViewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("editorial");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const milestone = getMilestone(stats.visitedPlaces);
  const greeting = useMemo(() => getGreeting(), []);

  const featuredPlace = useMemo(
    () => places.find((p) => p.status === "visited" && p.latestVisit?.coffeePhotoPath) ?? null,
    [places]
  );

  const visiblePlaces = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return places.filter((p) => {
      if (filter === "favorite" && (p.averageRating ?? 0) < 4.5) return false;
      if ((filter === "visited" || filter === "wishlist") && p.status !== filter) {
        return false;
      }
      if (!q) return true;
      const hay = [
        p.name,
        p.area,
        p.latestVisit?.menuOrdered ?? "",
        p.latestVisit?.brewMethod ?? "",
        ...(p.latestVisit?.tags ?? []),
        ...(p.latestVisit?.flavorNotes ?? []),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [places, filter, searchQuery]);

  return (
    <section className="px-4 pt-5 pb-32">
      {/* Editorial Top Header */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <motion.img
            whileTap={{ scale: 0.92, rotate: -4 }}
            src={appIconUrl}
            alt="CoffeStalks"
            className="h-10 w-10 rounded-2xl object-cover shadow-sm"
          />
          <div>
            <p className="font-editorial-italic text-sm leading-none text-[var(--ink-walnut)]">
              {greeting}
            </p>
            <h1 className="font-display mt-0.5 text-2xl font-bold leading-none tracking-tight text-[var(--ink-espresso)]">
              CoffeStalks
            </h1>
          </div>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => {
            setSearchOpen((v) => !v);
            if (searchOpen) setSearchQuery("");
          }}
          aria-label={searchOpen ? "Tutup pencarian" : "Cari kopi atau kedai"}
          className={`flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${
            searchOpen
              ? "border-[var(--brand-forest)] bg-[var(--brand-forest)] text-[var(--canvas-cream)]"
              : "border-[var(--border-linen)] bg-[var(--surface-elevated)] text-[var(--ink-espresso)]"
          }`}
        >
          {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
        </motion.button>
      </header>

      {/* Expandable Search Bar */}
      <AnimatePresence initial={false}>
        {searchOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
            className="overflow-hidden"
          >
            <div className="mt-3 flex items-center gap-2 rounded-2xl border border-[var(--border-linen)] bg-[var(--surface-elevated)] px-3.5 shadow-xs">
              <Search className="h-4 w-4 shrink-0 text-[var(--ink-walnut)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kedai, menu, rasa, atau kota..."
                autoFocus
                className="min-h-[44px] w-full bg-transparent text-sm text-[var(--ink-espresso)] placeholder:text-[var(--ink-walnut)]/70 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Hapus kata pencarian"
                  className="text-[var(--ink-walnut)]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Genesis-Inspired Featured Full-Bleed Hero Memory */}
      {featuredPlace && !searchQuery && (
        <motion.article
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_EDITORIAL }}
          className="group relative mt-4 overflow-hidden rounded-[28px] border border-[var(--border-linen)]/80 bg-[var(--surface-elevated)] editorial-shadow"
        >
          <button
            type="button"
            onClick={() => onSelectPlace(featuredPlace)}
            className="block w-full text-left"
          >
            <div className="relative h-[248px] w-full overflow-hidden bg-[var(--surface-parchment)]">
              <ResolvedImage
                path={featuredPlace.latestVisit?.coffeePhotoPath}
                alt={featuredPlace.name}
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                fallback={<div className="h-full w-full bg-[var(--surface-parchment)]" />}
              />
              {/* Soft Cream-to-Transparent Editorial Scrim Fade */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[var(--surface-elevated)] via-[var(--surface-elevated)]/70 to-transparent" />

              {/* Floating Top Pills */}
              <div className="absolute top-3 right-3 left-3 flex items-center justify-between">
                <span className="font-mono-meta rounded-full bg-[#1E1612]/72 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#FAF7F0] backdrop-blur-md">
                  MEMORI TERBARU
                </span>
                {featuredPlace.averageRating !== null && (
                  <span className="font-mono-meta inline-flex items-center gap-1 rounded-full bg-[#FAF7F0]/95 px-2.5 py-1 text-xs font-bold text-[#1E1612] shadow-sm">
                    <Star className="h-3 w-3 fill-[var(--accent-crema)] text-[var(--accent-crema)]" />
                    {featuredPlace.averageRating.toFixed(1)}
                  </span>
                )}
              </div>
            </div>

            <div className="relative -mt-8 px-4 pb-4">
              <p className="font-mono-meta text-[10px] uppercase tracking-[0.14em] text-[var(--accent-terracotta)]">
                {featuredPlace.latestVisit?.brewMethod ?? "Specialty Coffee"} ·{" "}
                {formatShortDate(
                  featuredPlace.latestVisit?.visitedAt ?? featuredPlace.createdAt
                )}
              </p>
              <h2 className="font-display mt-1 text-2xl font-bold leading-tight text-[var(--ink-espresso)]">
                {featuredPlace.name}
              </h2>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-[var(--ink-walnut)]">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--brand-forest)]" />
                <span className="truncate">{featuredPlace.area}</span>
              </p>

              {featuredPlace.latestVisit?.menuOrdered && (
                <p className="font-editorial-italic mt-2 text-base text-[var(--ink-espresso)]">
                  “{featuredPlace.latestVisit.menuOrdered}”
                </p>
              )}
            </div>
          </button>

          <div className="flex items-center justify-between border-t border-dashed border-[var(--border-linen)] bg-[var(--canvas-cream)]/60 px-4 py-2.5">
            <div className="flex items-center gap-3 font-mono-meta text-[11px] text-[var(--ink-walnut)]">
              <span>
                Kopi <strong className="text-[var(--ink-espresso)]">{featuredPlace.averageCoffeeRating?.toFixed(1) ?? "—"}</strong>
              </span>
              <span>·</span>
              <span>
                Tempat <strong className="text-[var(--ink-espresso)]">{featuredPlace.averagePlaceRating?.toFixed(1) ?? "—"}</strong>
              </span>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => onOpenShareCard(featuredPlace)}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[var(--brand-forest)] px-3.5 text-[11px] font-semibold text-[var(--canvas-cream)] shadow-xs"
            >
              <Share2 className="h-3 w-3" />
              <span>Kartu Share</span>
            </motion.button>
          </div>
        </motion.article>
      )}

      {/* Compact Roastery Forest Passport Strip */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, delay: 0.06, ease: EASE_EDITORIAL }}
        className="relative mt-4 overflow-hidden rounded-[22px] bg-[var(--brand-forest)] p-4 text-[var(--canvas-cream)] shadow-[0_12px_28px_-10px_rgba(30,63,50,0.4)]"
        style={{
          backgroundImage: `url("${watermarkUrl}")`,
          backgroundSize: "170px 170px",
        }}
      >
        <div className="relative z-10 flex items-center justify-between gap-2">
          <div>
            <p className="font-mono-meta text-[10px] uppercase tracking-[0.16em] text-[#C8D7CE]">
              PASPOR KOPI · NO. CS-2026
            </p>
            <p className="font-display mt-0.5 text-lg font-bold leading-snug">
              {milestone.title}
            </p>
          </div>
          <span className="font-mono-meta inline-flex items-center gap-1 rounded-full bg-white/12 px-2.5 py-1 text-[11px] font-semibold text-[#F5DDB6]">
            <Sparkles className="h-3 w-3 text-[var(--accent-crema)]" />
            {stats.visitedPlaces}/{milestone.target}
          </span>
        </div>

        <div className="relative z-10 mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${milestone.percent}%` }}
            transition={{ duration: 0.8, ease: EASE_EDITORIAL }}
            className="h-full rounded-full bg-[var(--accent-crema)]"
          />
        </div>

        <div className="relative z-10 mt-3 flex items-center justify-between border-t border-white/12 pt-2.5 text-center">
          <div className="flex-1">
            <p className="font-mono-meta text-base font-bold">{stats.visitedPlaces}</p>
            <p className="text-[10px] text-[#C8D7CE]">Spot</p>
          </div>
          <div className="h-6 w-px bg-white/12" />
          <div className="flex-1">
            <p className="font-mono-meta text-base font-bold text-[#F5DDB6]">
              {stats.uniqueAreas}
            </p>
            <p className="text-[10px] text-[#C8D7CE]">Area/Kota</p>
          </div>
          <div className="h-6 w-px bg-white/12" />
          <div className="flex-1">
            <p className="font-mono-meta text-base font-bold">{stats.totalStamps}</p>
            <p className="text-[10px] text-[#C8D7CE]">Total Cap</p>
          </div>
        </div>
      </motion.div>

      {/* Section Controls: Mode Switcher + Filter Pills */}
      <div className="mt-5 flex items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold text-[var(--ink-espresso)]">
          Koleksi Jejak
        </h2>

        <div className="inline-flex rounded-full border border-[var(--border-linen)] bg-[var(--surface-parchment)] p-0.5">
          {(
            [
              { id: "editorial", label: "Kartu", icon: LayoutGrid },
              { id: "stamps", label: "Stempel", icon: Stamp },
            ] as const
          ).map((mode) => {
            const Icon = mode.icon;
            const active = viewMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setViewMode(mode.id)}
                className={`relative inline-flex min-h-[34px] items-center gap-1 rounded-full px-3 text-[11px] font-semibold transition-colors ${
                  active ? "text-[var(--canvas-cream)]" : "text-[var(--ink-walnut)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="passport-view-mode"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-full bg-[var(--ink-espresso)]"
                  />
                )}
                <Icon className="relative z-10 h-3 w-3" />
                <span className="relative z-10">{mode.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter Pills */}
      <div className="no-scrollbar mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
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
              className={`relative min-h-[36px] shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                active
                  ? "text-[var(--canvas-cream)]"
                  : "border border-[var(--border-linen)] bg-[var(--surface-elevated)] text-[var(--ink-walnut)]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="passport-filter-pill"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-full bg-[var(--brand-forest)]"
                />
              )}
              <span className="relative z-10">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* List / Grid Content */}
      {visiblePlaces.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mt-5 flex flex-col items-center rounded-[26px] border border-dashed border-[var(--border-linen)] bg-[var(--surface-elevated)] px-5 py-8 text-center"
        >
          <img
            src={emptyPassportArt}
            alt="Ilustrasi paspor kopi CoffeStalks"
            className="aspect-[4/5] w-32 rounded-2xl border border-[var(--border-linen)] object-cover shadow-xs"
          />
          <h3 className="font-display mt-4 text-lg font-bold text-[var(--ink-espresso)]">
            {searchQuery
              ? "Tidak Ada yang Cocok"
              : filter === "all"
                ? "Paspor Kopimu Masih Kosong"
                : "Belum Ada Spot di Filter Ini"}
          </h3>
          <p className="mt-1 max-w-[260px] text-xs leading-relaxed text-[var(--ink-walnut)]">
            {searchQuery
              ? "Coba kata kunci nama tempat, menu, atau kota lain."
              : "Mulai tandai coffee shop pertamamu, simpan foto & rasanya, lalu koleksi stempelnya."}
          </p>
          {!searchQuery && (
            <button
              type="button"
              onClick={onOpenCapture}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--accent-terracotta)] px-5 text-xs font-bold text-[var(--canvas-cream)] shadow-sm active:scale-95"
            >
              <Plus className="h-4 w-4" />
              Cap Kopi Pertama
            </button>
          )}
        </motion.div>
      ) : viewMode === "editorial" ? (
        <motion.div
          key={`editorial-${filter}-${searchQuery}`}
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="mt-4 space-y-3"
        >
          {visiblePlaces.map((place) => {
            const isWishlist = place.status === "wishlist";
            return (
              <motion.article
                key={place.id}
                variants={staggerItem}
                whileTap={{ scale: 0.985 }}
                className="group overflow-hidden rounded-[22px] border border-[var(--border-linen)]/85 bg-[var(--surface-elevated)] p-2.5 editorial-shadow"
              >
                <button
                  type="button"
                  onClick={() => onSelectPlace(place)}
                  aria-label={`Buka detail ${place.name}`}
                  className="flex w-full items-center gap-3 text-left"
                >
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-[16px] bg-[var(--surface-parchment)]">
                    <ResolvedImage
                      path={place.latestVisit?.coffeePhotoPath}
                      alt={place.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      fallback={
                        <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-[var(--ink-walnut)]">
                          {isWishlist ? (
                            <Bookmark className="h-5 w-5 text-[var(--brand-forest)]" />
                          ) : (
                            <Coffee className="h-5 w-5 text-[var(--accent-terracotta)]" />
                          )}
                          <span className="font-mono-meta text-[9px] uppercase">
                            {isWishlist ? "Target" : "No Foto"}
                          </span>
                        </div>
                      }
                    />
                    {!isWishlist && (
                      <span className="font-mono-meta absolute bottom-1.5 left-1.5 rounded-full bg-[#1E1612]/78 px-2 py-0.5 text-[9px] font-semibold text-[#FAF7F0] backdrop-blur-xs">
                        {place.visitCount}x
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 py-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono-meta text-[10px] font-semibold uppercase tracking-wider ${
                          isWishlist
                            ? "text-[var(--brand-forest)]"
                            : "text-[var(--accent-terracotta)]"
                        }`}
                      >
                        {isWishlist
                          ? "WISHLIST"
                          : place.latestVisit?.brewMethod ?? "VISITED"}
                      </span>
                      {place.averageRating !== null && (
                        <span className="font-mono-meta inline-flex items-center gap-0.5 text-xs font-bold text-[var(--ink-espresso)]">
                          <Star className="h-3 w-3 fill-[var(--accent-crema)] text-[var(--accent-crema)]" />
                          {place.averageRating.toFixed(1)}
                        </span>
                      )}
                    </div>

                    <h3 className="font-display mt-0.5 truncate text-lg font-bold leading-snug text-[var(--ink-espresso)]">
                      {place.name}
                    </h3>
                    <p className="truncate text-xs text-[var(--ink-walnut)]">
                      {place.area}
                    </p>

                    {place.latestVisit?.menuOrdered && (
                      <p className="font-editorial-italic mt-1 truncate text-sm text-[var(--ink-espresso)]/85">
                        {place.latestVisit.menuOrdered}
                      </p>
                    )}
                  </div>
                </button>
              </motion.article>
            );
          })}
        </motion.div>
      ) : (
        <motion.div
          key={`stamps-${filter}-${searchQuery}`}
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="mt-4 grid grid-cols-2 gap-3"
        >
          {visiblePlaces.map((place, index) => (
            <StampCard
              key={place.id}
              place={place}
              index={index}
              onSelect={onSelectPlace}
            />
          ))}
        </motion.div>
      )}
    </section>
  );
}
